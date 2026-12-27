// A PDF writer for the book, and nothing more general than the book needs: pages of
// text in embedded fonts, filled and stroked rectangles and lines, links, an outline,
// named destinations, the logical structure, and the document's information. The layout
// hands it positions in points measured from the top left of the page, y downwards; a
// PDF's own origin is the bottom left, and the conversion is made here and nowhere else.
//
// Where the document is given a structure (setStructure; structure.mjs), the file is a
// tagged PDF: each page's content is marked, as an element's or as an artifact, by
// Content.mark and Content.artifact; the structure tree holds the elements, each naming
// its pieces of content and a link's rectangle; and the parent tree goes back from a
// piece, and from a rectangle, to its element. The document's information is written as
// XMP as well (xmpPacket), which then says the file is PDF/UA-1.
//
// The file is written as PDF 1.5 packs one: the streams in the body, every other object
// deflated in object streams, and a cross-reference stream in place of the table. A
// book's links, named destinations, pages and bookmarks are tens of thousands of small
// objects, a quarter of the file where each is written plainly. Nothing is taken from
// the clock or the machine, so the same input gives the same bytes.

import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";
import { JoinedFont, MergedFont } from "./joined-font.mjs";
import { EmbeddedFont } from "./pdf-font.mjs";
import { name, num, ref, refsIn, renumberRefs, resolveRefs, ser, str } from "./pdf-syntax.mjs";
import { isElement } from "./structure.mjs";

// ---- objects and the file ---------------------------------------------------

// The objects one object stream holds. More deflate a little better; a viewer inflates
// the whole of a stream to read any object in it, about 50 KB for a stream of 1,000. The
// tagged book of 2026-12-24 was 35.73 MB at 200, 35.59 at 1,000 and 35.48 at 5,000: what
// deflate cannot shrink is each stream's table of its objects' numbers and places.
const OBJECTS_PER_STREAM = 1000;

export class PdfWriter {
  #objects = [];
  #perStream;
  // The objects that another document may hold the same: a picture, a form, a graphics
  // state. Where a volume is set in pieces, the join keeps one of each (adopt).
  #shared = new Set();

  /** @param {{ objectsPerStream?: number }} [options] how many objects an object stream holds */
  constructor({ objectsPerStream = OBJECTS_PER_STREAM } = {}) {
    this.#perStream = objectsPerStream;
  }

  /** Reserves an object number, for an object that others refer to before it is written. */
  alloc() {
    this.#objects.push(null);
    return this.#objects.length;
  }

  put(n, value) {
    const body = ser(value);
    // biome-ignore lint/suspicious/noControlCharactersInRegex: a reference's mark is two control characters (pdf-syntax.mjs's ref)
    if (/[^\t\n\r\x01\x02 -~]/.test(body))
      throw new Error(`object ${n} holds a character that is not ASCII: use str() or name()`);
    this.#objects[n - 1] = { body };
    return n;
  }

  /** An object; `shared` notes it as one another document may hold the same (#shared). */
  add(value, { shared = false } = {}) {
    const n = this.put(this.alloc(), value);
    if (shared) this.#shared.add(n);
    return n;
  }

  /**
   * A stream object. `data` is a Buffer, or a string of ASCII; it is deflated unless
   * `compress` is false, or `deflated` says it is deflated already (baked.mjs).
   */
  putStream(n, dict, data, { compress = true, deflated = false, shared = false } = {}) {
    if (shared) this.#shared.add(n);
    let bytes = Buffer.isBuffer(data) ? data : Buffer.from(data, "latin1");
    const entries = { ...dict };
    if (compress) {
      if (!deflated) bytes = deflateSync(bytes);
      entries.Filter = "/FlateDecode";
    }
    entries.Length = bytes.length;
    this.#objects[n - 1] = { body: ser(entries), stream: bytes };
    return n;
  }

  addStream(dict, data, options) {
    return this.putStream(this.alloc(), dict, data, options);
  }

  /**
   * The objects, for a join to adopt: each `{ body, stream }` with its references still
   * marks, or null where a number was reserved and not written; and the shared ones.
   */
  export() {
    return { objects: this.#objects, shared: [...this.#shared] };
  }

  /**
   * Takes the objects another writer exported (export) as objects of this one. `given`
   * numbers in this writer what the other reserved and left unwritten: a font the join
   * writes once for every piece, say. A shared object that this writer holds already,
   * the same bytes with its references renumbered, is not written again. Gives the number
   * here of each number there.
   *
   * @param {{ objects: ({ body: string, stream?: Buffer } | null)[], shared: number[] }} exported
   * @param {Map<number, number>} given
   * @param {Map<string, number>} seen the shared objects this writer holds, by their bytes
   * @returns {(n: number) => number}
   */
  adopt({ objects, shared }, given, seen) {
    const shareable = new Set(shared);
    const to = new Map(given);
    const later = [];
    // A shared object is numbered once what it refers to is; any other object as it is met,
    // and written once every number is known. Only shared objects refer to shared ones.
    const number = (n) => {
      let here = to.get(n);
      if (here !== undefined) return here;
      const object = objects[n - 1];
      if (!object) throw new Error(`object ${n} of a piece was reserved and never written`);
      if (!shareable.has(n)) {
        here = this.alloc();
        to.set(n, here);
        later.push(n);
        return here;
      }
      for (const kid of refsIn(object.body)) number(kid);
      const body = renumberRefs(object.body, (k) => to.get(k));
      const hash = createHash("sha1").update(body);
      if (object.stream) hash.update("\0").update(object.stream);
      const key = hash.digest("hex");
      here = seen.get(key);
      if (here === undefined) {
        here = this.alloc();
        this.#objects[here - 1] = { body, stream: object.stream };
        this.#shared.add(here);
        seen.set(key, here);
      }
      to.set(n, here);
      return here;
    };
    objects.forEach((object, i) => {
      if (object) number(i + 1);
    });
    for (let at = 0; at < later.length; at++) {
      const n = later[at];
      const object = objects[n - 1];
      this.#objects[to.get(n) - 1] = { body: renumberRefs(object.body, number), stream: object.stream };
    }
    return (n) => {
      const here = to.get(n);
      if (here === undefined) throw new Error(`no object ${n} in the piece`);
      return here;
    };
  }

  /** The whole file. `root` is the catalog's object number, `info` the information dictionary's. */
  build({ root, info }) {
    const chunks = [];
    let offset = 0;
    const push = (chunk) => {
      const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, "latin1");
      chunks.push(b);
      offset += b.length;
    };
    // The second line is four bytes above 127, which tells a tool that the file is binary.
    push("%PDF-1.7\n%\xE2\xE3\xCF\xD3\n");
    const stream = (n, dict, bytes) => {
      push(`${n} 0 obj\n${dict}\nstream\n`);
      push(bytes);
      push("\nendstream\nendobj\n");
    };
    // Where each object is, as the cross-reference stream says it: [1, its offset in the
    // file, 0], or [2, the object stream it is in, its place in that stream]. Object 0 is
    // the head of the list of free numbers, which is otherwise empty.
    const entries = [[0, 0, 65535]];
    const plain = [];
    this.#objects.forEach((object, i) => {
      if (!object) throw new Error(`object ${i + 1} was reserved and never written`);
      if (!object.stream) plain.push(i + 1);
      else {
        entries[i + 1] = [1, offset, 0];
        stream(i + 1, resolveRefs(object.body), object.stream);
      }
    });
    // The objects that are no streams, in the order of their numbers, in object streams
    // numbered after them. An object stream begins with each object's number and where
    // it starts, counted from the first object.
    let next = this.#objects.length + 1;
    for (let at = 0; at < plain.length; at += this.#perStream) {
      const group = plain.slice(at, at + this.#perStream);
      let index = "";
      let bodies = "";
      group.forEach((n, k) => {
        index += `${n} ${bodies.length} `;
        bodies += `${resolveRefs(this.#objects[n - 1].body)}\n`;
        entries[n] = [2, next, k];
      });
      const bytes = deflateSync(Buffer.from(index + bodies, "latin1"));
      entries[next] = [1, offset, 0];
      const dict = { Type: "/ObjStm", N: group.length, First: index.length, Filter: "/FlateDecode" };
      stream(next++, ser({ ...dict, Length: bytes.length }), bytes);
    }
    const hash = createHash("md5");
    for (const chunk of chunks) hash.update(chunk);
    const id = `<${hash.digest("hex").toUpperCase()}>`;

    // The cross-reference stream: an entry for each object, itself included, each of the
    // same few bytes. A row is stored as its difference from the row above (PNG's "up"
    // filter), since the offsets rise slowly and most of the other bytes repeat.
    const startxref = offset;
    entries[next] = [1, offset, 0];
    let wide = 1;
    while (offset >= 2 ** (8 * wide)) wide++;
    const widths = [1, wide, 2];
    const columns = 1 + wide + 2;
    const rows = Buffer.alloc(entries.length * (1 + columns));
    const above = Buffer.alloc(columns);
    const row = Buffer.alloc(columns);
    entries.forEach((entry, i) => {
      row[0] = entry[0];
      row.writeUIntBE(entry[1], 1, wide);
      row.writeUInt16BE(entry[2], 1 + wide);
      const at = i * (1 + columns);
      rows[at] = 2;
      for (let k = 0; k < columns; k++) rows[at + 1 + k] = row[k] - above[k];
      row.copy(above);
    });
    const packed = deflateSync(rows);
    const trailer = {
      Type: "/XRef",
      Size: entries.length,
      W: widths,
      Root: ref(root),
      Info: info ? ref(info) : undefined,
      ID: [id, id],
      Filter: "/FlateDecode",
      DecodeParms: { Predictor: 12, Columns: columns },
      Length: packed.length,
    };
    stream(next, resolveRefs(ser(trailer)), packed);
    push(`startxref\n${startxref}\n%%EOF\n`);
    return Buffer.concat(chunks);
  }
}

// ---- a page's content -------------------------------------------------------

const colour = ([r, g, b]) => `${num(r)} ${num(g)} ${num(b)}`;

/**
 * A run of shaped text (Font.shape's result) as the operand of the operator that shows
 * it: the glyphs, with a number between two of them wherever the layout's advance is not
 * the width the font gives the glyph. It marks the glyphs as in use.
 *
 * @param {EmbeddedFont} font
 * @param {number} size
 * @param {{ glyphs: number[], advances: number[], chars: string[] }} shaped
 * @param {number} [spacing] added after every glyph, in the units of the size
 */
export function shownText(font, size, shaped, spacing = 0) {
  font.use(shaped);
  // A number in the array moves the next glyph left by that many thousandths of the
  // font size: the kerning, and any spacing, are the difference between the advance
  // the layout gave a glyph and the width the font gives it.
  const perEm = 1000 / font.font.unitsPerEm;
  const extra = (spacing * 1000) / size;
  let array = "";
  let hex = "";
  for (let i = 0; i < shaped.glyphs.length; i++) {
    const glyph = shaped.glyphs[i];
    hex += glyph.toString(16).padStart(4, "0");
    const adjust = (shaped.advances[i] - font.font.advances[glyph]) * perEm + extra;
    if (Math.abs(adjust) >= 0.0005 && i + 1 < shaped.glyphs.length) {
      array += `<${hex}>${num(-adjust)}`;
      hex = "";
    }
  }
  if (hex) array += `<${hex}>`;
  return `[${array}]`;
}

/**
 * What a content stream draws with, by the names it calls them: fonts, pictures and
 * forms, graphics states, shadings. Each is `{ resource, ref }` as the document gave it.
 */
export class Resources {
  #kinds = new Map();

  /** Notes that the stream uses `item`, of the kind a resource dictionary files it under. */
  add(kind, item) {
    let named = this.#kinds.get(kind);
    if (!named) {
      named = new Map();
      this.#kinds.set(kind, named);
    }
    named.set(item.resource, item.ref);
    return item.resource;
  }

  /** The resource dictionary. */
  dict() {
    const out = {};
    for (const [kind, named] of this.#kinds) {
      out[kind] = {};
      for (const [resource, n] of named) out[kind][resource] = ref(n);
    }
    return out;
  }
}

/**
 * What one page draws. Positions and sizes are in points from the page's top left.
 * A colour is [r, g, b], each from 0 to 1.
 */
export class Content {
  #ops = [];
  #inText = false;
  #font = null;
  #size = 0;
  #fill = "";
  #stroke = "";
  #lineWidth = -1;
  // What the content being drawn is marked as: a structure element, an artifact's kind,
  // or null where nothing is marked.
  #marked = null;

  constructor(height) {
    this.height = height;
    /** The embedded fonts this page draws with. */
    this.fonts = new Set();
    /** The pictures this page draws. */
    this.images = new Set();
    /**
     * The page this content is drawn on, which PdfDocument.addPage fills in. Its `marks`
     * are the structure element of each piece of marked content, by the piece's number.
     */
    this.page = { marks: [] };
  }

  #mark(what, operator) {
    if (what === this.#marked) return;
    // A piece of marked content holds whole text objects, so the text is ended first.
    this.#endText();
    if (this.#marked !== null) this.#ops.push("EMC");
    this.#marked = what;
    if (what !== null) this.#ops.push(operator());
  }

  /** The structure element whose content is being drawn, or null: an artifact, or nothing marked. */
  get marking() {
    return this.#marked !== null && typeof this.#marked === "object" ? this.#marked : null;
  }

  /**
   * What is drawn from here on is content of a structure element (structure.mjs), until
   * the next call of `mark` or `artifact`. Content of the same element as the content
   * before it goes on as the same piece.
   */
  mark(element) {
    this.#mark(element, () => {
      const mcid = this.page.marks.length;
      this.page.marks.push(element);
      element.kids.push({ page: this.page, mcid });
      return `/${element.type} <</MCID ${mcid}>> BDC`;
    });
  }

  /**
   * What is drawn from here on is no content of the book: a background, a border, a
   * mark. `kind` is "Header" or "Footer" for what a page repeats at its top or its foot.
   */
  artifact(kind = "") {
    this.#mark(`artifact ${kind}`, () =>
      kind ? `/Artifact <</Type /Pagination /Subtype /${kind}>> BDC` : "/Artifact BMC",
    );
  }

  #endText() {
    if (this.#inText) {
      this.#ops.push("ET");
      this.#inText = false;
    }
  }

  #setFill(rgb) {
    const c = colour(rgb);
    if (c !== this.#fill) {
      this.#ops.push(`${c} rg`);
      this.#fill = c;
    }
  }

  #setStroke(rgb, width) {
    const c = colour(rgb);
    if (c !== this.#stroke) {
      this.#ops.push(`${c} RG`);
      this.#stroke = c;
    }
    if (width !== this.#lineWidth) {
      this.#ops.push(`${num(width)} w`);
      this.#lineWidth = width;
    }
  }

  /** A filled rectangle. */
  fillRect(x, y, width, height, rgb) {
    this.#endText();
    this.#setFill(rgb);
    this.#ops.push(`${num(x)} ${num(this.height - y - height)} ${num(width)} ${num(height)} re f`);
  }

  /**
   * A rectangle that is filled, outlined, or both. The outline lies inside the rectangle.
   * `radius` rounds the corners: one number for all four, or four, clockwise from the top
   * left.
   *
   * @param {{ fill?: number[], stroke?: number[], strokeWidth?: number, radius?: number | number[] }} look
   */
  rect(x, y, width, height, { fill, stroke, strokeWidth = 1, radius = 0 }) {
    if (!fill && !stroke) return;
    this.#endText();
    if (fill) this.#setFill(fill);
    if (stroke) this.#setStroke(stroke, strokeWidth);
    const paint = fill && stroke ? "B" : fill ? "f" : "S";
    // An outline is drawn half its width to either side of the path, so the path is
    // moved in by that much.
    const inset = stroke ? strokeWidth / 2 : 0;
    const [l, t, r, b] = [x + inset, y + inset, x + width - inset, y + height - inset];
    const most = Math.min(r - l, b - t) / 2;
    const radii = (Array.isArray(radius) ? radius : [radius, radius, radius, radius]).map((v) =>
      Math.max(0, Math.min(v - inset, most)),
    );
    if (radii.every((v) => v === 0)) {
      this.#ops.push(`${num(l)} ${num(this.height - b)} ${num(r - l)} ${num(b - t)} re ${paint}`);
      return;
    }
    const [tl, tr, br, bl] = radii;
    // A quarter of a circle as one curve: its control points lie this part of the radius
    // from its ends.
    const K = 0.5523;
    const p = (px, py) => `${num(px)} ${num(this.height - py)}`;
    const curve = (x1, y1, x2, y2, x3, y3) => `${p(x1, y1)} ${p(x2, y2)} ${p(x3, y3)} c`;
    const path = [`${p(l + tl, t)} m`, `${p(r - tr, t)} l`];
    if (tr) path.push(curve(r - tr + K * tr, t, r, t + tr - K * tr, r, t + tr));
    path.push(`${p(r, b - br)} l`);
    if (br) path.push(curve(r, b - br + K * br, r - br + K * br, b, r - br, b));
    path.push(`${p(l + bl, b)} l`);
    if (bl) path.push(curve(l + bl - K * bl, b, l, b - bl + K * bl, l, b - bl));
    path.push(`${p(l, t + tl)} l`);
    if (tl) path.push(curve(l, t + tl - K * tl, l + tl - K * tl, t, l + tl, t));
    this.#ops.push(`${path.join(" ")} h ${paint}`);
  }

  /**
   * A path that is filled, outlined, or both. Its segments are ["M", x, y], ["L", x, y],
   * ["C", x1, y1, x2, y2, x, y] and ["Z"], as svg.mjs's parsePath gives them, and are
   * drawn moved by dx and dy. `dash` is the lengths of an outline's dashes and gaps.
   *
   * @param {{ fill?: number[], stroke?: number[], strokeWidth?: number, dash?: number[] }} look
   */
  path(segments, { fill, stroke, strokeWidth = 1, dash }, dx = 0, dy = 0) {
    if ((!fill && !stroke) || segments.length === 0) return;
    this.#endText();
    if (fill) this.#setFill(fill);
    if (stroke) this.#setStroke(stroke, strokeWidth);
    const p = (x, y) => `${num(x + dx)} ${num(this.height - y - dy)}`;
    const ops = segments.map((s) =>
      s[0] === "M"
        ? `${p(s[1], s[2])} m`
        : s[0] === "L"
          ? `${p(s[1], s[2])} l`
          : s[0] === "C"
            ? `${p(s[1], s[2])} ${p(s[3], s[4])} ${p(s[5], s[6])} c`
            : "h",
    );
    const drawn = `${ops.join(" ")} ${fill && stroke ? "B" : fill ? "f" : "S"}`;
    // The dashes are set for this path alone: the state before it is put back after.
    this.#ops.push(stroke && dash?.length ? `q [${dash.map(num).join(" ")}] 0 d ${drawn} Q` : drawn);
  }

  /** A picture (PdfDocument.image's result) scaled to fill a rectangle. */
  image(picture, x, y, width, height) {
    this.#endText();
    this.images.add(picture);
    this.#ops.push(
      `q ${num(width)} 0 0 ${num(height)} ${num(x)} ${num(this.height - y - height)} cm /${picture.resource} Do Q`,
    );
  }

  /** A straight line. */
  line(x1, y1, x2, y2, rgb, width) {
    this.#endText();
    this.#setStroke(rgb, width);
    this.#ops.push(`${num(x1)} ${num(this.height - y1)} m ${num(x2)} ${num(this.height - y2)} l S`);
  }

  /**
   * A run of shaped text (Font.shape's result) with its left end at x and its baseline
   * at y. `spacing` is added after every glyph, in points (letter-spacing).
   *
   * @param {EmbeddedFont} font
   */
  text(font, size, x, y, shaped, rgb, spacing = 0) {
    if (shaped.glyphs.length === 0) return;
    if (!this.#inText) {
      this.#ops.push("BT");
      this.#inText = true;
      this.#font = null;
    }
    this.#setFill(rgb);
    if (font !== this.#font || size !== this.#size) {
      this.#ops.push(`/${font.resource} ${num(size)} Tf`);
      this.#font = font;
      this.#size = size;
      this.fonts.add(font);
    }
    this.#ops.push(`1 0 0 1 ${num(x)} ${num(this.height - y)} Tm`);
    this.#ops.push(`${shownText(font, size, shaped, spacing)} TJ`);
  }

  toString() {
    this.#mark(null);
    this.#endText();
    return this.#ops.join("\n");
  }
}

// ---- the document -----------------------------------------------------------

// A JPEG file's size in pixels and its number of colour components, from the frame
// header, which is the first marker of its kind.
function jpegSize(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error("not a JPEG: the signature is wrong");
  for (let at = 2; at + 9 < bytes.length; ) {
    if (bytes[at] !== 0xff) throw new Error("the JPEG's markers are out of step");
    const marker = bytes[at + 1];
    // A frame header is one of C0 to CF, less the three that are tables.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc)
      return { height: bytes.readUInt16BE(at + 5), width: bytes.readUInt16BE(at + 7), components: bytes[at + 9] };
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  throw new Error("the JPEG has no frame header");
}

const xmlText = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * The document's information as an XMP packet: what the information dictionary says, in
 * the XMP properties that stand for its entries, and `pdfuaid:part` 1 where `ua`. A date
 * is written only where one is given, as in the dictionary, so the same input gives the
 * same bytes.
 *
 * @param {{ title?: string, author?: string, subject?: string, keywords?: string,
 *   creator?: string, producer?: string, date?: Date, lang?: string, ua?: boolean }} info
 */
export function xmpPacket({ title, author, subject, keywords, creator, producer, date, lang, ua }) {
  const alt = (s) => `<rdf:Alt><rdf:li xml:lang="x-default">${xmlText(s)}</rdf:li></rdf:Alt>`;
  const when = date ? `${date.toISOString().slice(0, 19)}Z` : null;
  const properties = [
    "<dc:format>application/pdf</dc:format>",
    title && `<dc:title>${alt(title)}</dc:title>`,
    author && `<dc:creator><rdf:Seq><rdf:li>${xmlText(author)}</rdf:li></rdf:Seq></dc:creator>`,
    subject && `<dc:description>${alt(subject)}</dc:description>`,
    lang && `<dc:language><rdf:Bag><rdf:li>${xmlText(lang)}</rdf:li></rdf:Bag></dc:language>`,
    keywords && `<pdf:Keywords>${xmlText(keywords)}</pdf:Keywords>`,
    producer && `<pdf:Producer>${xmlText(producer)}</pdf:Producer>`,
    creator && `<xmp:CreatorTool>${xmlText(creator)}</xmp:CreatorTool>`,
    when && `<xmp:CreateDate>${when}</xmp:CreateDate>`,
    when && `<xmp:ModifyDate>${when}</xmp:ModifyDate>`,
    ua && "<pdfuaid:part>1</pdfuaid:part>",
  ].filter(Boolean);
  return [
    '<?xpacket begin="\u{FEFF}" id="W5M0MpCehiHzreSzNTczkc9d"?>',
    '<x:xmpmeta xmlns:x="adobe:ns:meta/">',
    '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
    '<rdf:Description rdf:about=""',
    ' xmlns:dc="http://purl.org/dc/elements/1.1/"',
    ' xmlns:pdf="http://ns.adobe.com/pdf/1.3/"',
    ' xmlns:xmp="http://ns.adobe.com/xap/1.0/"',
    ' xmlns:pdfuaid="http://www.aiim.org/pdfua/ns/id/">',
    ...properties,
    "</rdf:Description>",
    "</rdf:RDF>",
    "</x:xmpmeta>",
    '<?xpacket end="w"?>',
  ].join("\n");
}

// A link's action that opens a web address. A URI is ASCII: whatever else an address
// holds is percent-encoded.
const uriAction = (uri) => ({ S: "/URI", URI: str(uri.replace(/[^!-~]+/g, encodeURIComponent)) });

// A link's action that opens another PDF file at one of its named destinations: a
// go-to-remote action, whose file is relative to this one, so the volumes of the book
// find each other where they are kept together. The destination is named by a string, as
// the other file's name tree holds it.
const remoteAction = ({ file, name }) => ({
  S: "/GoToR",
  F: { Type: "/Filespec", F: str(file), UF: str(file) },
  D: str(name),
  NewWindow: false,
});

const PAGES_PER_NODE = 32;
// The names in a leaf of the tree of named destinations, and the nodes under one above it.
const NAMES_PER_NODE = 64;

export class PdfDocument {
  #writer;
  #pages = [];
  #fonts = new Map();
  #images = new Map();
  #outline = [];
  #destinations = new Map();
  #structure = null;
  #states = new Map();
  #shadings = new Map();
  #forms = 0;
  #shades = 0;
  #patterns = 0;
  #prefix;
  // The shared objects adopted from pieces, by their bytes (PdfWriter.adopt).
  #seen = new Map();
  // The pieces' fonts of the pictures' faces, merged, by the face (importChunk).
  #merged = new Map();

  /**
   * @param {{ title?: string, author?: string, subject?: string, keywords?: string,
   *   creator?: string, producer?: string, date?: Date, lang?: string }} [info]
   * @param {{ objectsPerStream?: number }} [writer] how the file is written (PdfWriter)
   * @param {{ baked?: import("./baked.mjs").Baked | null, prefix?: string }} [options]
   *   `baked`: the pictures' work done ahead, which image() and shade() take in place of
   *   doing it, or record; `prefix`: put before the names this document gives its fonts,
   *   so that they differ from those of the pieces it joins (importChunk)
   */
  constructor(info = {}, writer = {}, { baked = null, prefix = "" } = {}) {
    this.info = info;
    this.#writer = new PdfWriter(writer);
    this.baked = baked;
    this.#prefix = prefix;
  }

  get pageCount() {
    return this.#pages.length;
  }

  /**
   * The embedded form of a font: one for each Font, however many pages draw with it, and
   * one for each of the book's faces (Font.face, faces.mjs), whichever Font it comes as.
   */
  font(font) {
    const key = font.face ?? font;
    let embedded = this.#fonts.get(key);
    if (!embedded) {
      embedded = new EmbeddedFont(font, `${this.#prefix}F${this.#fonts.size + 1}`, this.#writer.alloc());
      this.#fonts.set(key, embedded);
    }
    return embedded;
  }

  /**
   * What a piece of a volume holds, for the join to take (importChunk), in place of the
   * file finish() writes: its objects, still numbered as its own, with each font written
   * but those of the book's faces and the pictures' faces (JoinedFont), which the join
   * writes once with the glyphs of every piece; and its pages, which the join numbers. The pieces' structure, links and
   * bookmarks are the join's to write.
   */
  exportChunk() {
    const faceFonts = [];
    const pictureFonts = [];
    for (const embedded of this.#fonts.values()) {
      const font = embedded.font;
      if (font.face) faceFonts.push({ n: embedded.ref, face: font.face, glyphs: embedded.glyphEntries() });
      else if (font instanceof JoinedFont)
        pictureFonts.push({ n: embedded.ref, font: font.export(), glyphs: embedded.glyphEntries() });
      else embedded.write(this.#writer);
    }
    return { ...this.#writer.export(), faceFonts, pictureFonts, pages: this.#pages };
  }

  /**
   * Takes a piece's pages and objects (exportChunk) as this document's, after the pages
   * it has. The fonts of the book's faces are this document's own, with the piece's
   * glyphs added; so are the pictures' faces, each merged from the pieces' fonts of it
   * (MergedFont). Returns the index here of the piece's first page.
   *
   * @param {ReturnType<PdfDocument["exportChunk"]>} chunk
   * @param {import("./faces.mjs").Faces} faces the faces a face key names
   */
  importChunk({ objects, shared, faceFonts, pictureFonts = [], pages }, faces) {
    const given = new Map();
    for (const { n, face, glyphs } of faceFonts) {
      const embedded = this.font(faces.byKey(face));
      embedded.useEntries(glyphs);
      given.set(n, embedded.ref);
    }
    for (const { n, font, glyphs } of pictureFonts) {
      let merged = this.#merged.get(font.key);
      if (!merged) {
        merged = new MergedFont(font);
        this.#merged.set(font.key, merged);
      }
      merged.add(font);
      const embedded = this.font(merged);
      embedded.useEntries(glyphs);
      given.set(n, embedded.ref);
    }
    const to = this.#writer.adopt({ objects, shared }, given, this.#seen);
    const first = this.#pages.length;
    for (const page of pages) {
      page.contents = [to(page.contents)];
      for (const named of Object.values(page.resources))
        for (const [resource, r] of Object.entries(named)) named[resource] = ref(to(refsIn(r)[0]));
      this.#pages.push(page);
    }
    return first;
  }

  /**
   * Draws `content` on page `index` as well, after what it holds: a second content stream,
   * with the fonts and pictures it draws with added to the page's.
   */
  addToPage(index, content) {
    const page = this.#pages[index];
    page.contents.push(this.#writer.addStream({}, content.toString()));
    for (const f of content.fonts) (page.resources.Font ??= {})[f.resource] = ref(f.ref);
    for (const p of content.images) (page.resources.XObject ??= {})[p.resource] = ref(p.ref);
  }

  /**
   * A picture in the document, from its pixels: `{ width, height, rgba }`, four bytes a
   * pixel, rows from the top, as scripts/lib/png.mjs decodes a PNG. The same `key` (the
   * picture's path) gives the same picture, stored once however many pages draw it;
   * `pixels` is called only the first time.
   *
   * @param {string} key
   * @param {() => { width: number, height: number, rgba: Uint8Array }} pixels
   * @returns {{ resource: string, ref: number, width: number, height: number }}
   */
  image(key, pixels) {
    let picture = this.#images.get(key);
    if (!picture) {
      const { width, height, rgb, alpha } = this.baked?.image(key) ?? this.#imageStreams(key, pixels());
      const common = { Type: "/XObject", Subtype: "/Image", Width: width, Height: height, BitsPerComponent: 8 };
      const parms = (colours) => ({ Predictor: 15, Colors: colours, BitsPerComponent: 8, Columns: width });
      const mask = alpha
        ? this.#writer.addStream({ ...common, ColorSpace: "/DeviceGray", DecodeParms: parms(1) }, alpha, {
            deflated: true,
            shared: true,
          })
        : undefined;
      const n = this.#writer.addStream(
        { ...common, ColorSpace: "/DeviceRGB", DecodeParms: parms(3), SMask: mask ? ref(mask) : undefined },
        rgb,
        { deflated: true, shared: true },
      );
      picture = { resource: `Im${this.#images.size + 1}`, ref: n, width, height };
      this.#images.set(key, picture);
    }
    return picture;
  }

  // A picture's colour and transparency as the streams store them, deflated; no
  // transparency where every pixel is opaque. Recorded where `baked` records.
  #imageStreams(key, { width, height, rgba }) {
    // Colour and transparency are separate images in a PDF. Each row is stored as its
    // difference from the row above (PNG's "up" filter), which is what makes a
    // screenshot's flat areas deflate to little.
    const rgb = Buffer.alloc(height * (1 + 3 * width));
    const alpha = Buffer.alloc(height * (1 + width));
    let opaque = true;
    for (let y = 0, c = 0, a = 0, p = 0; y < height; y++) {
      rgb[c++] = 2;
      alpha[a++] = 2;
      for (let x = 0; x < width; x++, p += 4) {
        const up = y > 0 ? p - 4 * width : -1;
        rgb[c++] = rgba[p] - (up < 0 ? 0 : rgba[up]);
        rgb[c++] = rgba[p + 1] - (up < 0 ? 0 : rgba[up + 1]);
        rgb[c++] = rgba[p + 2] - (up < 0 ? 0 : rgba[up + 2]);
        alpha[a++] = rgba[p + 3] - (up < 0 ? 0 : rgba[up + 3]);
        if (rgba[p + 3] !== 255) opaque = false;
      }
    }
    const streams = { width, height, rgb: deflateSync(rgb), alpha: opaque ? null : deflateSync(alpha) };
    this.baked?.recordImage(key, streams);
    return streams;
  }

  /**
   * A JPEG picture, stored as the file is: a PDF reads that form itself. The same `key`
   * gives the same picture.
   *
   * @param {string} key
   * @param {() => Buffer} file the JPEG file's bytes
   */
  jpeg(key, file) {
    let picture = this.#images.get(key);
    if (!picture) {
      const bytes = file();
      const { width, height, components } = jpegSize(bytes);
      const space = components === 1 ? "/DeviceGray" : components === 3 ? "/DeviceRGB" : null;
      if (!space) throw new Error(`a JPEG of ${components} colour components is not drawn`);
      const n = this.#writer.addStream(
        {
          Type: "/XObject",
          Subtype: "/Image",
          Width: width,
          Height: height,
          BitsPerComponent: 8,
          ColorSpace: space,
          Filter: "/DCTDecode",
        },
        bytes,
        { compress: false, shared: true },
      );
      picture = { resource: `Im${this.#images.size + 1}`, ref: n, width, height };
      this.#images.set(key, picture);
    }
    return picture;
  }

  /**
   * One colour seen through a picture of how opaque it is at each place: a blurred
   * shape, a shadow. `alpha` is a byte a pixel, rows from the top.
   *
   * `key` names the shade in `baked`: where `alpha` is null, the deflated picture is taken
   * from there; otherwise it is recorded there, where `baked` records.
   *
   * @param {number[]} rgb
   * @param {{ width: number, height: number, alpha: Uint8Array | null, key?: string }} cover
   */
  shade(rgb, { width, height, alpha, key }) {
    let packed = alpha ? null : this.baked?.shade(key);
    if (!packed) {
      if (!alpha) throw new Error(`no picture of the shade ${key}`);
      packed = deflateSync(Buffer.from(alpha.buffer, alpha.byteOffset, alpha.byteLength));
      if (key) this.baked?.recordShade(key, packed);
    }
    const mask = this.#writer.addStream(
      {
        Type: "/XObject",
        Subtype: "/Image",
        Width: width,
        Height: height,
        BitsPerComponent: 8,
        ColorSpace: "/DeviceGray",
      },
      packed,
      { deflated: true, shared: true },
    );
    // The colour is a picture of one pixel; a mask may be of any size.
    const n = this.#writer.addStream(
      {
        Type: "/XObject",
        Subtype: "/Image",
        Width: 1,
        Height: 1,
        BitsPerComponent: 8,
        ColorSpace: "/DeviceRGB",
        SMask: ref(mask),
      },
      Buffer.from(rgb.map((v) => Math.round(255 * v))),
      { shared: true },
    );
    return { resource: `Sd${++this.#shades}`, ref: n, width, height };
  }

  /**
   * A graphics state a content stream sets by name: how opaque what is drawn is, how it
   * blends with what is under it, a soft mask. The same entries give the same state.
   *
   * @param {object} entries the entries of an ExtGState dictionary
   */
  graphicsState(entries) {
    const key = ser(entries);
    let state = this.#states.get(key);
    if (!state) {
      state = {
        resource: `GS${this.#states.size + 1}`,
        ref: this.#writer.add({ Type: "/ExtGState", ...entries }, { shared: true }),
      };
      this.#states.set(key, state);
    }
    return state;
  }

  /** A shading (a gradient), by its dictionary. The same dictionary gives the same shading. */
  shading(dict) {
    const key = ser(dict);
    let shading = this.#shadings.get(key);
    if (!shading) {
      shading = { resource: `Sh${this.#shadings.size + 1}`, ref: this.#writer.add(dict, { shared: true }) };
      this.#shadings.set(key, shading);
    }
    return shading;
  }

  /**
   * A pattern: a tile of content that fills a shape, laid side by side and row on row.
   *
   * @param {string} content the tile's content stream
   * @param {object} options
   * @param {(number | string)[]} options.bbox the tile's box
   * @param {number} options.xStep how far apart tiles are laid, across
   * @param {number} options.yStep and down
   * @param {number[]} options.matrix from the tile's coordinates to those of the page or
   *   form whose content fills with the pattern
   * @param {Resources} options.resources what the tile draws with
   */
  pattern(content, { bbox, xStep, yStep, matrix, resources }) {
    const n = this.#writer.addStream(
      {
        Type: "/Pattern",
        PatternType: 1,
        PaintType: 1,
        TilingType: 1,
        BBox: bbox,
        XStep: num(xStep, 5),
        YStep: num(yStep, 5),
        Matrix: matrix.map((v) => num(v, 8)),
        Resources: resources.dict(),
      },
      content,
      { shared: true },
    );
    return { resource: `Pt${++this.#patterns}`, ref: n };
  }

  /**
   * A form: content of its own that a page, or another form, draws by name, any number
   * of times. Content.image draws one whose `matrix` brings its box to the unit square.
   *
   * @param {string} content the form's content stream
   * @param {object} options
   * @param {number[]} options.bbox [left, bottom, right, top], which the content is cut to
   * @param {number[]} [options.matrix] from the form's coordinates to those it is drawn in
   * @param {Resources} options.resources what the content draws with
   * @param {{ isolated?: boolean, colour?: string }} [options.group] given where the form
   *   is composed as one: drawn part transparent, blended, or used as a mask
   */
  form(content, { bbox, matrix, resources, group }) {
    const n = this.#writer.addStream(
      {
        Type: "/XObject",
        Subtype: "/Form",
        BBox: bbox,
        Matrix: matrix ? matrix.map((v) => num(v, 8)) : undefined,
        Resources: resources.dict(),
        Group: group
          ? { S: "/Transparency", CS: group.colour ?? "/DeviceRGB", I: group.isolated ? true : undefined }
          : undefined,
      },
      content,
      { shared: true },
    );
    return { resource: `Fm${++this.#forms}`, ref: n };
  }

  /**
   * Adds a page and returns its index.
   *
   * @param {Content} content
   * @param {number} width in points
   * @param {{ x: number, y: number, width: number, height: number, uri?: string,
   *   to?: { page: number, x?: number, y?: number }, remote?: { file: string, name: string } }[]} [links]
   *   each a rectangle on the page that opens a web address, goes to a place in the book,
   *   or opens another PDF file, beside this one, at the destination it names
   */
  addPage(content, width, links = []) {
    const resources = {};
    for (const f of content.fonts) (resources.Font ??= {})[f.resource] = ref(f.ref);
    for (const p of content.images) (resources.XObject ??= {})[p.resource] = ref(p.ref);
    const contents = this.#writer.addStream({}, content.toString());
    // The page's own object is numbered when the file is written (finish), so that a
    // piece's pages are numbered by the document that joins them.
    const page = Object.assign(content.page, {
      width,
      height: content.height,
      contents,
      resources,
      links,
    });
    this.#pages.push(page);
    return this.#pages.length - 1;
  }

  /**
   * The book's logical structure (structure.mjs): the root of the tree of elements whose
   * content the pages mark. With it the file is a tagged PDF.
   *
   * @param {object} root an element of the type Document
   */
  setStructure(root) {
    this.#structure = root;
  }

  /**
   * The bookmarks, as a tree: each entry has a title, the place it goes to, whether it
   * shows its children folded, and its children.
   *
   * @param {{ title: string, to: { page: number, x?: number, y?: number }, closed?: boolean, children?: object[] }[]} entries
   */
  setOutline(entries) {
    this.#outline = entries;
  }

  /**
   * The named destinations: the places in the book that something outside the file can
   * ask for by name, as an address does that ends `#nameddest=<name>`. A link of the book
   * itself does not go through them; it holds its place.
   *
   * @param {Map<string, { page: number, x?: number, y?: number }>} places each place under
   *   its name, which is printable ASCII
   */
  setDestinations(places) {
    for (const name of places.keys())
      if (!/^[ -~]+$/.test(name)) throw new Error(`a destination cannot be named "${name}": a name is printable ASCII`);
    this.#destinations = places;
  }

  // A place in the book as an explicit destination: the page, with its top left corner
  // at the place.
  #dest({ page, x = 0, y = 0 }) {
    const target = this.#pages[page];
    if (!target) throw new Error(`a link goes to page ${page + 1}, and the book has ${this.#pages.length}`);
    return [ref(target.n), "/XYZ", x, target.height - y, "null"];
  }

  #writeOutline(entries, parent) {
    const numbers = entries.map(() => this.#writer.alloc());
    let shown = 0;
    entries.forEach((entry, i) => {
      const kids = entry.children?.length ? this.#writeOutline(entry.children, numbers[i]) : null;
      // Count is the number of entries shown under this one when it is open, and the
      // same number negated when it is folded.
      const open = kids && !entry.closed;
      shown += 1 + (open ? kids.shown : 0);
      this.#writer.put(numbers[i], {
        Title: str(entry.title),
        Parent: ref(parent),
        Prev: i > 0 ? ref(numbers[i - 1]) : undefined,
        Next: i + 1 < entries.length ? ref(numbers[i + 1]) : undefined,
        First: kids ? ref(kids.first) : undefined,
        Last: kids ? ref(kids.last) : undefined,
        Count: kids ? (open ? kids.shown : -kids.shown) : undefined,
        Dest: this.#dest(entry.to),
      });
    });
    return { first: numbers[0], last: numbers[numbers.length - 1], shown };
  }

  // The named destinations as a name tree, and its root's object number: the names in
  // the order of their bytes, in leaves that each say the first and the last name they
  // hold, under nodes that say the same of their leaves. A viewer finds a name without
  // reading them all.
  #writeDestinations() {
    const w = this.#writer;
    // A name is ASCII, so the order of its characters is the order of its bytes.
    const names = [...this.#destinations.keys()].sort();
    if (names.length === 0) return undefined;
    const leaf = (group) => group.flatMap((name) => [str(name), this.#dest(this.#destinations.get(name))]);
    // The root says no limits, and holds the names itself where one node has room for them.
    if (names.length <= NAMES_PER_NODE) return w.add({ Names: leaf(names) });
    const groups = (list) =>
      Array.from({ length: Math.ceil(list.length / NAMES_PER_NODE) }, (_, i) =>
        list.slice(i * NAMES_PER_NODE, (i + 1) * NAMES_PER_NODE),
      );
    let nodes = groups(names).map((group) => {
      const limits = [group[0], group.at(-1)];
      return { n: w.add({ Limits: limits.map(str), Names: leaf(group) }), limits };
    });
    while (nodes.length > NAMES_PER_NODE) {
      nodes = groups(nodes).map((group) => {
        const limits = [group[0].limits[0], group.at(-1).limits[1]];
        return { n: w.add({ Limits: limits.map(str), Kids: group.map((node) => ref(node.n)) }), limits };
      });
    }
    return w.add({ Kids: nodes.map((node) => ref(node.n)) });
  }

  // The structure tree, and its root's object number. `parents` is what the parent tree
  // says: under a page's key the element of each piece of the page's marked content, and
  // under a link's key the link's element; `nextKey` is the first key not given.
  #writeStructure(parents, nextKey) {
    const w = this.#writer;
    // An element is written where it holds content, in itself or in what is under it.
    const live = new Set();
    const visit = (element) => {
      let any = false;
      for (const kid of element.kids) if (!isElement(kid) || visit(kid)) any = true;
      if (any) live.add(element);
      return any;
    };
    visit(this.#structure);
    const tree = w.alloc();
    if (!live.size) throw new Error("the book's structure holds no content");

    const numbers = new Map();
    const number = (element) => {
      numbers.set(element, w.alloc());
      for (const kid of element.kids) if (live.has(kid)) number(kid);
    };
    number(this.#structure);

    const pageOf = (kid) => {
      if (kid.page.n === undefined) throw new Error("content is marked on a page that was never added");
      return kid.page;
    };
    const write = (element, parent) => {
      const n = numbers.get(element);
      // An element names the page its first content is on. A piece of content on that
      // page is its number alone; one on another page says which.
      const own = element.kids.find((kid) => !isElement(kid));
      const page = own ? pageOf(own) : null;
      const kids = [];
      for (const kid of element.kids) {
        if (isElement(kid)) {
          if (live.has(kid)) kids.push(ref(numbers.get(kid)));
        } else if (kid.annotation !== undefined) {
          kids.push({
            Type: "/OBJR",
            Obj: ref(kid.annotation),
            Pg: kid.page === page ? undefined : ref(pageOf(kid).n),
          });
        } else kids.push(kid.page === page ? kid.mcid : { Type: "/MCR", Pg: ref(pageOf(kid).n), MCID: kid.mcid });
      }
      const attributes = [];
      if (element.scope) attributes.push({ O: "/Table", Scope: name(element.scope) });
      if (element.numbering) attributes.push({ O: "/List", ListNumbering: name(element.numbering) });
      if (element.box) {
        const { left, top, right, bottom } = element.box;
        const height = pageOf(element.box).height;
        attributes.push({ O: "/Layout", BBox: [left, height - bottom, right, height - top] });
      }
      // The dictionary's own type is left out, which the format allows: a kid that is a
      // dictionary with no type is an element.
      w.put(n, {
        S: name(element.type),
        P: ref(parent),
        Pg: page ? ref(page.n) : undefined,
        K: kids.length === 1 ? kids[0] : kids,
        Alt: element.alt ? str(element.alt) : undefined,
        A: attributes.length > 1 ? attributes : attributes[0],
      });
      for (const kid of element.kids) if (live.has(kid)) write(kid, n);
    };
    write(this.#structure, tree);

    // The parent tree: a number tree, its keys in order, in leaves that each say the
    // first and the last key they hold.
    parents.sort((a, b) => a.key - b.key);
    const value = (entry) =>
      entry.marks
        ? ref(w.add(entry.marks.map((element) => ref(numbers.get(element)))))
        : ref(numbers.get(entry.element));
    const groups = (list) =>
      Array.from({ length: Math.ceil(list.length / NAMES_PER_NODE) }, (_, i) =>
        list.slice(i * NAMES_PER_NODE, (i + 1) * NAMES_PER_NODE),
      );
    let nodes = groups(parents).map((group) => {
      const limits = [group[0].key, group.at(-1).key];
      return { n: w.add({ Limits: limits, Nums: group.flatMap((entry) => [entry.key, value(entry)]) }), limits };
    });
    while (nodes.length > NAMES_PER_NODE) {
      nodes = groups(nodes).map((group) => {
        const limits = [group[0].limits[0], group.at(-1).limits[1]];
        return { n: w.add({ Limits: limits, Kids: group.map((node) => ref(node.n)) }), limits };
      });
    }
    const parentTree = w.add({ Kids: nodes.map((node) => ref(node.n)) });
    return w.put(tree, {
      Type: "/StructTreeRoot",
      K: ref(numbers.get(this.#structure)),
      ParentTree: ref(parentTree),
      ParentTreeNextKey: nextKey,
    });
  }

  /** Writes everything that waited for the last page, and returns the file. */
  finish() {
    const w = this.#writer;
    if (this.#pages.length === 0) throw new Error("the book has no pages");
    for (const font of this.#fonts.values()) font.write(w);
    for (const page of this.#pages) page.n = w.alloc();

    // The page tree: the pages in groups, so that a viewer finds a page without reading them all.
    const root = w.alloc();
    const kids = [];
    // What the structure's parent tree says, by key: for a page, the element of each
    // piece of its marked content; for a link's rectangle, the link's element. The pages
    // have the first keys, a page's being its index.
    const tagged = this.#structure != null;
    const parents = [];
    let nextKey = this.#pages.length;
    for (let at = 0; at < this.#pages.length; at += PAGES_PER_NODE) {
      const group = this.#pages.slice(at, at + PAGES_PER_NODE);
      const node = w.alloc();
      kids.push(ref(node));
      for (const [k, page] of group.entries()) {
        const index = at + k;
        const annots = page.links.map((link) => {
          // A link of a tagged book is a kid of its element, which the rectangle names
          // by a key, and says in words where it goes.
          const element = tagged ? link.element : null;
          const key = element ? nextKey++ : undefined;
          const n = w.add({
            Type: "/Annot",
            Subtype: "/Link",
            Rect: [link.x, page.height - link.y - link.height, link.x + link.width, page.height - link.y],
            Border: [0, 0, 0],
            A: link.uri ? uriAction(link.uri) : link.remote ? remoteAction(link.remote) : undefined,
            Dest: link.to ? this.#dest(link.to) : undefined,
            StructParent: key,
            Contents: tagged && link.text ? str(link.text) : undefined,
          });
          if (element) {
            element.kids.push({ annotation: n, page });
            parents.push({ key, element });
          }
          return ref(n);
        });
        const marked = tagged && page.marks.length > 0;
        if (marked) parents.push({ key: index, marks: page.marks });
        w.put(page.n, {
          Type: "/Page",
          Parent: ref(node),
          MediaBox: [0, 0, page.width, page.height],
          Resources: page.resources,
          Contents: Array.isArray(page.contents) ? page.contents.map(ref) : ref(page.contents),
          Annots: annots.length ? annots : undefined,
          StructParents: marked ? index : undefined,
          // The links are gone through in the order of the structure.
          Tabs: tagged && annots.length ? "/S" : undefined,
        });
      }
      w.put(node, { Type: "/Pages", Parent: ref(root), Kids: group.map((p) => ref(p.n)), Count: group.length });
    }
    w.put(root, { Type: "/Pages", Kids: kids, Count: this.#pages.length });

    let outlines;
    if (this.#outline.length) {
      outlines = w.alloc();
      const { first, last, shown } = this.#writeOutline(this.#outline, outlines);
      w.put(outlines, { Type: "/Outlines", First: ref(first), Last: ref(last), Count: shown });
    }

    const destinations = this.#writeDestinations();
    const structure = tagged ? this.#writeStructure(parents, nextKey) : undefined;

    const { title, author, subject, keywords, creator, producer, date, lang } = this.info;
    const stamp = date ? str(`D:${date.toISOString().replace(/[-:T]/g, "").slice(0, 14)}Z`) : undefined;
    const text = (s) => (s ? str(s) : undefined);
    const info = w.add({
      Title: text(title),
      Author: text(author),
      Subject: text(subject),
      Keywords: text(keywords),
      Creator: text(creator),
      Producer: text(producer),
      CreationDate: stamp,
      ModDate: stamp,
    });
    // The same information as XMP, which PDF/UA asks for, with the identifier that says
    // the file meets PDF/UA-1 where the book has its structure. Not deflated, so that a
    // tool that looks for the packet in the file's bytes finds it.
    const metadata = w.addStream(
      { Type: "/Metadata", Subtype: "/XML" },
      Buffer.from(xmpPacket({ ...this.info, ua: structure != null }), "utf8"),
      { compress: false },
    );
    const catalog = w.add({
      Type: "/Catalog",
      Pages: ref(root),
      Metadata: ref(metadata),
      Outlines: outlines ? ref(outlines) : undefined,
      Names: destinations ? { Dests: ref(destinations) } : undefined,
      PageMode: outlines ? "/UseOutlines" : undefined,
      MarkInfo: structure ? { Marked: true } : undefined,
      StructTreeRoot: structure ? ref(structure) : undefined,
      Lang: text(lang),
      ViewerPreferences: title ? { DisplayDocTitle: true } : undefined,
    });
    return w.build({ root: catalog, info });
  }
}
