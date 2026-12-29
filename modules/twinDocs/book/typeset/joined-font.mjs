// The subsets of one face that the pictures embed, joined as one font of the PDF.
//
// A picture's SVG embeds a subset of each font its text is drawn in, cut for the
// characters of that picture (scripts/subset_font.py), and a subset numbers its glyphs
// anew. Embedded as they come, the same glyph is in the book once for each picture that
// draws it, and the face's hinting programs are beside it each time. Here the subsets
// of a face share one font. A glyph of it is an outline with its advance and its left
// side bearing, and the text it stands for, whichever subset brought it; each subset's
// glyphs are numbered again as the shared font's when a picture draws them.
//
// - Two subsets are of one face when they have the same name, the same measures and the
//   same hinting programs (fpgm, prep, cvt). A glyph's own instructions call those, so a
//   glyph is moved only into a font that has the programs it was written for. The box
//   round the font's glyphs is not one of the measures: the shared font's holds each
//   subset's.
// - A glyph is known by its bytes, as the subsetter leaves them. A glyph composed of
//   others names them by number: its bytes are first written with the shared font's
//   numbers, which are the same whichever subset it came from.
// - Two glyphs of a face that are drawn alike (a Latin and a Cyrillic letter of one
//   shape) are two glyphs of the shared font, so that each gives back its own character
//   when the text is copied or searched. One glyph that a subset draws several
//   characters with stands for the plainest of them, as in a font of the book's own.
// - A no-break space stands for a space: a picture of code or of a screen writes its
//   spaces as no-break spaces so that they are kept, and a reader who copies the text
//   wants spaces. Whether a subset holds a space as well then changes nothing.
// - Only a glyph a picture draws is taken, with the glyphs it is composed of: a subset
//   holds the characters of its whole page, and a picture shows a part.
//
// A JoinedFont stands where a Font does for the PDF's writer (pdf-font.mjs): it has the
// face's name and measures, each code's advance, and the tables a font program is cut
// from, which it builds when asked from the glyphs it holds by then.
//
// Where a volume is set in pieces (book.mjs), each piece joins the subsets it meets, and
// the volume's join merges the pieces' fonts of one face into one (MergedFont). A piece's
// content is written before the join, so the codes it draws with are its own: each piece
// numbers its codes from a base of its own (bookChunks gives each piece a range of the
// two-byte codes), and the merged font maps every piece's codes to its glyphs
// (CIDToGIDMap), each outline kept once.

import { createHash } from "node:crypto";
import { componentOffsets } from "./pdf-font.mjs";

const u16 = (b, o) => b.readUInt16BE(o);
const i16 = (b, o) => b.readInt16BE(o);
const u32 = (b, o) => b.readUInt32BE(o);

// The tables a glyph's instructions rely on.
const HINTING = ["cvt ", "fpgm", "prep"];
// Where maxp's limits begin and end, each a number of two bytes: what the font's
// largest glyph and its programs need of a viewer.
const MAXP_LIMITS = 6;
const MAXP_END = 32;
const SPACE = 0x20;
const NO_BREAK_SPACE = 0xa0;

// The larger of each of maxp's limits, written into `into`.
function raiseLimits(into, maxp) {
  const end = Math.min(MAXP_END, maxp.length, into.length);
  for (let o = MAXP_LIMITS; o + 2 <= end; o += 2) {
    if (u16(maxp, o) > u16(into, o)) into.writeUInt16BE(u16(maxp, o), o);
  }
}

const widen = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];

// The tables a font program is cut from (pdf-font.mjs), of these glyphs: `first` gives
// the tables a subset brings, `maxp` the limits, `bbox` the box round every glyph.
function buildTables(first, maxp, bbox, glyphs) {
  const count = glyphs.length;
  const loca = Buffer.alloc(4 * (count + 1));
  const hmtx = Buffer.alloc(4 * count);
  const parts = [];
  let length = 0;
  glyphs.forEach((glyph, g) => {
    loca.writeUInt32BE(length, 4 * g);
    hmtx.writeUInt16BE(glyph.advance, 4 * g);
    hmtx.writeInt16BE(glyph.bearing, 4 * g + 2);
    if (glyph.data.length === 0) return;
    parts.push(glyph.data);
    length += glyph.data.length;
    const pad = (4 - (length % 4)) % 4;
    if (pad) parts.push(Buffer.alloc(pad));
    length += pad;
  });
  loca.writeUInt32BE(length, 4 * count);
  // Offsets of four bytes, a full metric for every glyph, and the count of the glyphs.
  const head = Buffer.from(first("head"));
  head.writeInt16BE(1, 50);
  for (let i = 0; i < 4; i++) head.writeInt16BE(bbox[i], 36 + 2 * i);
  const hhea = Buffer.from(first("hhea"));
  hhea.writeUInt16BE(count, 34);
  const limits = Buffer.from(maxp);
  limits.writeUInt16BE(count, 4);
  const tables = new Map([
    ["glyf", Buffer.concat(parts)],
    ["head", head],
    ["hhea", hhea],
    ["hmtx", hmtx],
    ["loca", loca],
    ["maxp", limits],
  ]);
  for (const tag of HINTING) if (first(tag)) tables.set(tag, first(tag));
  return tables;
}

// The measures a font's descriptor gives, which every font of one face shares.
const MEASURES = [
  "psName",
  "unitsPerEm",
  "ascent",
  "descent",
  "capHeight",
  "weight",
  "italicAngle",
  "serif",
  "fixedPitch",
];

// What two subsets must share to be joined.
function faceKey(font) {
  const hash = createHash("sha1");
  for (const tag of HINTING) {
    const table = font.tables.get(tag);
    hash.update(`${tag}${table ? table.length : "none"}`);
    if (table) hash.update(table);
  }
  const head = font.tables.get("head");
  return [
    font.psName,
    font.unitsPerEm,
    // The font's revision and its flags, which say how its instructions are to be read.
    u32(head, 4),
    u16(head, 16),
    font.weight,
    font.italicAngle,
    font.ascent,
    font.descent,
    font.capHeight,
    font.serif,
    font.fixedPitch,
    hash.digest("hex"),
  ].join("|");
}

export class JoinedFont {
  // Each glyph: its bytes, its advance and its left side bearing.
  #glyphs = [];
  // The text each glyph stands for; null for one no text has asked for yet.
  #text = [];
  // The glyphs of each outline, by the outline's key.
  #slots = new Map();
  #first;
  #maxp;
  #built = null;
  #codes;

  /**
   * @param {import("./font.mjs").Font} first the subset the face is first met in
   * @param {string} key what the face's subsets share (faceKey)
   * @param {{ base: number, limit: number }} codes the codes this font draws with: from
   *   `base`, one for each glyph, fewer than `limit`
   */
  constructor(first, key = faceKey(first), codes = { base: 0, limit: 0x10000 }) {
    this.#first = first;
    this.#maxp = Buffer.from(first.tables.get("maxp"));
    this.#codes = codes;
    this.key = key;
    for (const m of MEASURES) this[m] = first[m];
    /** The box round every glyph: the one that holds each subset's. */
    this.bbox = [...first.bbox];
    /** Each code's advance, in the font's units. */
    this.advances = [];
    // Glyph 0 is the mark for a missing glyph in every font, and stands for no text.
    this.glyph(new Part(first, this).outline(0), "");
  }

  get numGlyphs() {
    return this.#glyphs.length;
  }

  /** The code a glyph is drawn with. */
  code(glyph) {
    return this.#codes.base + glyph;
  }

  /** The place of one of the face's subsets in this font. */
  part(font) {
    // The font must allow what its largest glyph needs, whichever subset has that glyph.
    raiseLimits(this.#maxp, font.tables.get("maxp"));
    // A subset's box is the whole font's where the subsetter keeps it, and its own
    // glyphs' where it works the box out again.
    this.bbox = widen(this.bbox, font.bbox);
    this.#built = null;
    return new Part(font, this);
  }

  /**
   * What the volume's join merges (MergedFont): the face's measures and the tables a
   * subset brings, the limits and box of every subset, and each glyph, by its number.
   */
  export() {
    const tables = {};
    for (const tag of ["head", "hhea", ...HINTING]) {
      const table = this.#first.tables.get(tag);
      if (table) tables[tag] = table;
    }
    const measures = {};
    for (const m of MEASURES) measures[m] = this[m];
    return {
      key: this.key,
      base: this.#codes.base,
      measures,
      bbox: this.bbox,
      maxp: this.#maxp,
      tables,
      glyphs: this.#glyphs.map(({ data, advance, bearing }) => ({ data, advance, bearing })),
    };
  }

  /**
   * The number of the glyph with this outline that stands for this text, taking it into
   * the font where it is new. With no text (null) it is the glyph a composed glyph
   * names: the first of that outline, whatever it stands for.
   */
  glyph(outline, text) {
    let slots = this.#slots.get(outline.key);
    if (!slots) {
      slots = [];
      this.#slots.set(outline.key, slots);
    }
    let slot =
      text === null
        ? slots[0]
        : (slots.find((s) => this.#text[s] === text) ?? slots.find((s) => this.#text[s] === null));
    if (slot === undefined) {
      slot = this.#glyphs.length;
      if (slot >= this.#codes.limit)
        throw new Error(`more glyphs of ${this.psName} than the ${this.#codes.limit} codes of this piece`);
      this.#glyphs.push(outline);
      this.#text.push(null);
      this.advances[this.code(slot)] = outline.advance;
      slots.push(slot);
    }
    if (text !== null) this.#text[slot] = text;
    return slot;
  }

  /** The tables a font program is cut from (pdf-font.mjs), of the glyphs held now. */
  get tables() {
    if (this.#built?.count !== this.#glyphs.length) {
      this.#built = { count: this.#glyphs.length, tables: this.#build() };
    }
    return this.#built.tables;
  }

  #build() {
    return buildTables((tag) => this.#first.tables.get(tag), this.#maxp, this.bbox, this.#glyphs);
  }
}

const asBuffer = (b) => (Buffer.isBuffer(b) ? b : Buffer.from(b.buffer, b.byteOffset, b.byteLength));

/**
 * The pieces' fonts of one face (JoinedFont.export), merged as one font of the volume:
 * each outline once, and each piece's codes mapped to them (`cidToGid`). It stands where
 * a Font does for the PDF's writer, with `advances` by code.
 */
export class MergedFont {
  #glyphs = [];
  #byKey = new Map();
  #tables;
  #maxp;
  #built = null;
  /** Each code the pieces draw with, to its glyph here. */
  cidToGid = new Map();
  /** Each code's advance, in the font's units. */
  advances = [];

  /** @param {ReturnType<JoinedFont["export"]>} first the first piece's font of the face */
  constructor(first) {
    this.key = first.key;
    Object.assign(this, first.measures);
    this.bbox = [...first.bbox];
    this.#tables = new Map(Object.entries(first.tables).map(([tag, t]) => [tag, asBuffer(t)]));
    this.#maxp = Buffer.from(asBuffer(first.maxp));
  }

  get numGlyphs() {
    return this.#glyphs.length;
  }

  /** Takes a piece's font of the face: its glyphs, and its codes from its base. */
  add(piece) {
    raiseLimits(this.#maxp, asBuffer(piece.maxp));
    this.bbox = widen(this.bbox, piece.bbox);
    this.#built = null;
    // A composed glyph names its parts by the piece's numbers, which are lower than its
    // own: they are written again as this font's before it is known by its bytes.
    const to = [];
    piece.glyphs.forEach(({ data, advance, bearing }, g) => {
      let bytes = asBuffer(data);
      if (bytes.length > 0 && i16(bytes, 0) < 0) {
        bytes = Buffer.from(bytes);
        for (const o of componentOffsets(bytes)) bytes.writeUInt16BE(to[u16(bytes, o)], o);
      }
      const key = `${advance} ${bearing} ${bytes.toString("latin1")}`;
      let gid = this.#byKey.get(key);
      if (gid === undefined) {
        gid = this.#glyphs.length;
        this.#glyphs.push({ data: bytes, advance, bearing });
        this.#byKey.set(key, gid);
      }
      to[g] = gid;
      this.cidToGid.set(piece.base + g, gid);
      this.advances[piece.base + g] = advance;
    });
    // Code 0 is the mark for a missing glyph in every font, whichever piece has it.
    if (!this.cidToGid.has(0)) {
      this.cidToGid.set(0, to[0]);
      this.advances[0] = piece.glyphs[0].advance;
    }
  }

  /** The tables a font program is cut from (pdf-font.mjs). */
  get tables() {
    if (this.#built?.count !== this.#glyphs.length) {
      const tables = buildTables((tag) => this.#tables.get(tag), this.#maxp, this.bbox, this.#glyphs);
      this.#built = { count: this.#glyphs.length, tables };
    }
    return this.#built.tables;
  }
}

// One subset's place in the font its face shares.
class Part {
  #font;
  #joined;
  #glyf;
  #at;
  #bearing;
  // Each glyph of the subset read so far, by its number there.
  #outlines = new Map();
  // The plainest character the subset draws with each glyph: the lowest, a no-break
  // space counted as a space.
  #plain = new Map();

  constructor(font, joined) {
    this.#font = font;
    this.#joined = joined;
    for (const [cp, g] of font.cmap) {
      const code = cp === NO_BREAK_SPACE ? SPACE : cp;
      const known = this.#plain.get(g);
      if (known === undefined || code < known) this.#plain.set(g, code);
    }
    const t = (tag) => font.tables.get(tag);
    this.#glyf = t("glyf");
    const loca = t("loca");
    const long = i16(t("head"), 50) === 1;
    this.#at = (g) => (long ? u32(loca, 4 * g) : 2 * u16(loca, 2 * g));
    // A glyph past the full metrics has a bearing alone, after them.
    const hmtx = t("hmtx");
    const metrics = u16(t("hhea"), 34);
    this.#bearing = (g) => i16(hmtx, g < metrics ? 4 * g + 2 : 4 * metrics + 2 * (g - metrics));
  }

  /** The shared font. */
  get font() {
    return this.#joined;
  }

  /**
   * A glyph of the subset as the shared font keeps one: its bytes, in which a composed
   * glyph names its parts by the shared font's numbers, its advance and its bearing.
   */
  outline(g) {
    let outline = this.#outlines.get(g);
    if (!outline) {
      let data = this.#glyf.subarray(this.#at(g), this.#at(g + 1));
      if (data.length > 0 && i16(data, 0) < 0) {
        data = Buffer.from(data);
        for (const o of componentOffsets(data)) {
          data.writeUInt16BE(this.#joined.glyph(this.outline(u16(data, o)), null), o);
        }
      }
      const advance = this.#font.advances[g];
      const bearing = this.#bearing(g);
      outline = { key: `${advance} ${bearing} ${data.toString("latin1")}`, data, advance, bearing };
      this.#outlines.set(g, outline);
    }
    return outline;
  }

  // The text a glyph stands for where it draws `chars`: the plainest character the
  // subset draws with it, or `chars` for a glyph no single character asks for (a
  // ligature, or the mark for a character the subset lacks).
  #textOf(g, chars) {
    const plain = this.#plain.get(g);
    const single = [...chars].length === 1 && this.#font.glyphOf(chars.codePointAt(0)) === g;
    return single && plain !== undefined ? String.fromCodePoint(plain) : chars;
  }

  /**
   * A run the subset shaped (Font.shape's result) with its glyphs as the codes of the
   * shared font's, which takes those it does not have yet, and each glyph's characters
   * as the text it stands for: what a reader gets on copying it does not hang on which
   * other characters the piece of the volume draws with that glyph.
   */
  shaped(shaped) {
    const joined = this.#joined;
    const chars = shaped.glyphs.map((g, i) => this.#textOf(g, shaped.chars[i]));
    return {
      ...shaped,
      chars,
      glyphs: shaped.glyphs.map((g, i) => joined.code(joined.glyph(this.outline(g), chars[i]))),
    };
  }
}

/** The fonts the pictures' subsets are joined as, one for each face. */
export class JoinedFonts {
  #faces = new Map();
  #codes;

  /** @param {{ base: number, limit: number }} [codes] the codes each font draws with (JoinedFont) */
  constructor(codes = undefined) {
    this.#codes = codes;
  }

  /**
   * The place of a subset in the font its face shares: `font`, the shared font, and
   * `shaped`, which numbers a shaped run's glyphs as that font's.
   *
   * @param {import("./font.mjs").Font} font
   */
  part(font) {
    const key = faceKey(font);
    let joined = this.#faces.get(key);
    if (!joined) {
      joined = new JoinedFont(font, key, this.#codes);
      this.#faces.set(key, joined);
    }
    return joined.part(font);
  }
}
