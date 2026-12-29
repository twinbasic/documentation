// A WOFF2 file as the font file it packs: the tables of an sfnt, which font.mjs reads.
// The fonts a picture draws its text with are in the picture as WOFF2 (its SVG embeds a
// subset of each), and a PDF holds a font as an sfnt's tables.
//
// WOFF2 (W3C, "WOFF File Format 2.0") is a table directory followed by every table in one
// Brotli stream. Three tables may be stored in a form of their own, which packs better:
// glyf, with loca left out since it follows from glyf, and hmtx. Each is put back here.
// A collection of fonts in one file is refused: no picture has one.

import { brotliDecompressSync } from "node:zlib";

// The tags a directory entry names by number.
// biome-ignore format: the table of the specification, in its order
const KNOWN_TAGS = [
  "cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca", "prep",
  "CFF ", "VORG", "EBDT", "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea", "vmtx", "BASE",
  "GDEF", "GPOS", "GSUB", "EBSC", "JSTF", "MATH", "CBDT", "CBLC", "COLR", "CPAL", "SVG ", "sbix", "acnt",
  "avar", "bdat", "bloc", "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar", "gvar", "hsty", "just", "lcar",
  "mort", "morx", "opbd", "prop", "trak", "Zapf", "Silf", "Glat", "Gloc", "Feat", "Sill",
];

const SIGNATURE = 0x774f4632; // "wOF2"
const COLLECTION = 0x74746366; // "ttcf"
const HEADER = 48;

// A reader of one stream of bytes, which fails where the stream ends too soon.
class Stream {
  constructor(bytes, what) {
    this.bytes = bytes;
    this.at = 0;
    this.what = what;
  }

  #take(n) {
    if (this.at + n > this.bytes.length) throw new Error(`the WOFF2 file's ${this.what} ends too soon`);
    const at = this.at;
    this.at += n;
    return at;
  }

  u8() {
    return this.bytes[this.#take(1)];
  }

  u16() {
    return this.bytes.readUInt16BE(this.#take(2));
  }

  i16() {
    return this.bytes.readInt16BE(this.#take(2));
  }

  u32() {
    return this.bytes.readUInt32BE(this.#take(4));
  }

  slice(n) {
    const at = this.#take(n);
    return this.bytes.subarray(at, at + n);
  }

  // A number of up to 32 bits, seven bits to a byte, the top bit saying another follows.
  base128() {
    let value = 0;
    for (let i = 0; i < 5; i++) {
      const byte = this.u8();
      if (i === 0 && byte === 0x80) break;
      if (value > 0x1ffffff) break;
      value = value * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return value;
    }
    throw new Error(`the WOFF2 file's ${this.what} holds a number that is not written as one`);
  }

  // A 16-bit number in one to three bytes, the small values in one.
  short255() {
    const code = this.u8();
    if (code === 253) return this.u16();
    if (code === 255) return this.u8() + 253;
    if (code === 254) return this.u8() + 506;
    return code;
  }
}

/**
 * The tables a WOFF2 file lists, without unpacking any: each tag with the length the
 * table has in the font file.
 *
 * @param {Buffer} bytes
 * @returns {{ flavor: number, tables: { tag: string, length: number, packed: number, transformed: boolean }[], data: Buffer }}
 */
export function woff2Directory(bytes) {
  const s = new Stream(bytes, "header");
  if (bytes.length < HEADER || s.u32() !== SIGNATURE) throw new Error("not a WOFF2 file: the signature is wrong");
  const flavor = s.u32();
  if (flavor === COLLECTION) throw new Error("the WOFF2 file is a collection of fonts, which is not read");
  s.u32(); // the file's length
  const count = s.u16();
  s.u16(); // reserved
  s.u32(); // the font file's length
  const compressed = s.u32();
  s.at = HEADER;
  s.what = "table directory";
  const tables = [];
  for (let i = 0; i < count; i++) {
    const flags = s.u8();
    const tag = (flags & 0x3f) === 0x3f ? s.slice(4).toString("latin1") : KNOWN_TAGS[flags & 0x3f];
    const version = flags >> 6;
    // glyf and loca are in their packed form at version 0, any other table at any other.
    const transformed = tag === "glyf" || tag === "loca" ? version === 0 : version !== 0;
    const length = s.base128();
    tables.push({ tag, length, packed: transformed ? s.base128() : length, transformed });
  }
  if (s.at + compressed > bytes.length) throw new Error("the WOFF2 file's tables end too soon");
  return { flavor, tables, data: bytes.subarray(s.at, s.at + compressed) };
}

// ---- glyf and loca -------------------------------------------------------------

// Flags of a glyph's point, and of a component of a composite glyph, as glyf holds them.
const ON_CURVE = 0x01;
const X_SHORT = 0x02;
const Y_SHORT = 0x04;
const X_SAME = 0x10;
const Y_SAME = 0x20;
const OVERLAP_SIMPLE = 0x40;
const ARGS_ARE_WORDS = 0x1;
const HAS_SCALE = 0x8;
const MORE_COMPONENTS = 0x20;
const HAS_XY_SCALE = 0x40;
const HAS_2X2 = 0x80;
const HAS_INSTRUCTIONS = 0x100;

const signed = (flag, value) => (flag & 1 ? value : -value);

// How far a point lies from the one before it, from its flag and the bytes that follow.
function readTriplet(flag, glyphs) {
  if (flag < 10) return [0, signed(flag, ((flag & 14) << 7) + glyphs.u8())];
  if (flag < 20) return [signed(flag, (((flag - 10) & 14) << 7) + glyphs.u8()), 0];
  if (flag < 84) {
    const b0 = flag - 20;
    const b1 = glyphs.u8();
    return [signed(flag, 1 + (b0 & 0x30) + (b1 >> 4)), signed(flag >> 1, 1 + ((b0 & 0x0c) << 2) + (b1 & 0x0f))];
  }
  if (flag < 120) {
    const b0 = flag - 84;
    const dx = 1 + (Math.floor(b0 / 12) << 8) + glyphs.u8();
    return [signed(flag, dx), signed(flag >> 1, 1 + (((b0 % 12) >> 2) << 8) + glyphs.u8())];
  }
  if (flag < 124) {
    const b1 = glyphs.u8();
    const b2 = glyphs.u8();
    return [signed(flag, (b1 << 4) + (b2 >> 4)), signed(flag >> 1, ((b2 & 0x0f) << 8) + glyphs.u8())];
  }
  const dx = glyphs.u16();
  return [signed(flag, dx), signed(flag >> 1, glyphs.u16())];
}

// A glyph of contours as glyf holds one: the header, the contours' last points, the
// instructions, then each point's flag and how far it lies from the one before.
function simpleGlyph(ends, points, instructions, bbox, overlap) {
  const flags = Buffer.alloc(points.length);
  const xs = [];
  const ys = [];
  points.forEach(([dx, dy, on], i) => {
    let flag = on ? ON_CURVE : 0;
    if (i === 0 && overlap) flag |= OVERLAP_SIMPLE;
    for (const [d, out, short, same] of [
      [dx, xs, X_SHORT, X_SAME],
      [dy, ys, Y_SHORT, Y_SAME],
    ]) {
      // A byte with its sign in the flag where the distance is short, none where it is 0.
      if (d === 0) flag |= same;
      else if (d > -256 && d < 256) {
        flag |= short | (d > 0 ? same : 0);
        out.push(Buffer.from([Math.abs(d)]));
      } else {
        const word = Buffer.alloc(2);
        word.writeInt16BE(d);
        out.push(word);
      }
    }
    flags[i] = flag;
  });
  const head = Buffer.alloc(10 + 2 * ends.length + 2);
  head.writeInt16BE(ends.length, 0);
  for (let i = 0; i < 4; i++) head.writeInt16BE(bbox[i], 2 + 2 * i);
  for (let i = 0; i < ends.length; i++) head.writeUInt16BE(ends[i], 10 + 2 * i);
  head.writeUInt16BE(instructions.length, 10 + 2 * ends.length);
  return Buffer.concat([head, instructions, flags, ...xs, ...ys]);
}

// glyf and loca from glyf's packed form: seven streams, one for each kind of thing a
// glyph holds, read side by side a glyph at a time.
function unpackGlyf(packed) {
  const h = new Stream(packed, "glyf table");
  h.u16(); // reserved
  const options = h.u16();
  const numGlyphs = h.u16();
  const indexFormat = h.u16();
  const sizes = Array.from({ length: 7 }, () => h.u32());
  const [contours, pointCounts, flags, glyphs, composites, bboxes, instructions] = sizes.map(
    (size) => new Stream(h.slice(size), "glyf table"),
  );
  // The boxes begin with a bit for each glyph that says whether its box is written.
  const bboxBits = bboxes.slice(4 * Math.ceil(numGlyphs / 32));
  const overlapBits = options & 1 ? h.slice(Math.ceil(numGlyphs / 8)) : null;
  const bit = (bits, g) => (bits[g >> 3] & (0x80 >> (g & 7))) !== 0;
  const explicitBox = () => [bboxes.i16(), bboxes.i16(), bboxes.i16(), bboxes.i16()];

  const parts = [];
  const offsets = [0];
  const xMins = new Int16Array(numGlyphs);
  let length = 0;
  for (let g = 0; g < numGlyphs; g++) {
    const count = contours.i16();
    let glyph = null;
    if (count > 0) {
      const ends = [];
      let total = 0;
      for (let c = 0; c < count; c++) {
        total += pointCounts.short255();
        ends.push(total - 1);
      }
      const points = [];
      let x = 0;
      let y = 0;
      const box = [0, 0, 0, 0];
      for (let p = 0; p < total; p++) {
        const flag = flags.u8();
        const [dx, dy] = readTriplet(flag & 0x7f, glyphs);
        points.push([dx, dy, !(flag & 0x80)]);
        x += dx;
        y += dy;
        if (p === 0) box.splice(0, 4, x, y, x, y);
        else {
          box[0] = Math.min(box[0], x);
          box[1] = Math.min(box[1], y);
          box[2] = Math.max(box[2], x);
          box[3] = Math.max(box[3], y);
        }
      }
      const code = instructions.slice(glyphs.short255());
      const bbox = bit(bboxBits, g) ? explicitBox() : box;
      glyph = simpleGlyph(ends, points, code, bbox, overlapBits ? bit(overlapBits, g) : false);
    } else if (count < 0) {
      // A glyph composed of others: its components as glyf holds them, and its box,
      // which is always written.
      const from = composites.at;
      let more = true;
      let instructed = false;
      while (more) {
        const flag = composites.u16();
        composites.slice(2 + (flag & ARGS_ARE_WORDS ? 4 : 2));
        composites.slice(flag & HAS_SCALE ? 2 : flag & HAS_XY_SCALE ? 4 : flag & HAS_2X2 ? 8 : 0);
        more = (flag & MORE_COMPONENTS) !== 0;
        instructed ||= (flag & HAS_INSTRUCTIONS) !== 0;
      }
      const components = composites.bytes.subarray(from, composites.at);
      const head = Buffer.alloc(10);
      head.writeInt16BE(-1, 0);
      const box = explicitBox();
      for (let i = 0; i < 4; i++) head.writeInt16BE(box[i], 2 + 2 * i);
      const tail = [];
      if (instructed) {
        const code = instructions.slice(glyphs.short255());
        const size = Buffer.alloc(2);
        size.writeUInt16BE(code.length);
        tail.push(size, code);
      }
      glyph = Buffer.concat([head, components, ...tail]);
    }
    if (glyph) {
      xMins[g] = glyph.readInt16BE(2);
      parts.push(glyph);
      length += glyph.length;
      // A glyph begins at a multiple of four bytes, which the short form of loca needs half of.
      const pad = (4 - (length % 4)) % 4;
      if (pad) parts.push(Buffer.alloc(pad));
      length += pad;
    }
    offsets.push(length);
  }
  const loca = Buffer.alloc((indexFormat ? 4 : 2) * (numGlyphs + 1));
  offsets.forEach((offset, i) => {
    if (indexFormat) loca.writeUInt32BE(offset, 4 * i);
    else loca.writeUInt16BE(offset / 2, 2 * i);
  });
  if (!indexFormat && length > 0x1fffe) throw new Error("the WOFF2 file's glyf table is too long for its loca");
  return { glyf: Buffer.concat(parts), loca, xMins, numGlyphs, indexFormat };
}

// hmtx from its packed form, which leaves out the left side bearings that are the left
// edges of the glyphs' boxes.
function unpackHmtx(packed, numGlyphs, numberOfHMetrics, xMins) {
  const s = new Stream(packed, "hmtx table");
  const flags = s.u8();
  const advances = Array.from({ length: numberOfHMetrics }, () => s.u16());
  const out = Buffer.alloc(4 * numberOfHMetrics + 2 * (numGlyphs - numberOfHMetrics));
  for (let g = 0; g < numGlyphs; g++) {
    const known = g < numberOfHMetrics ? flags & 1 : flags & 2;
    const bearing = known ? xMins[g] : s.i16();
    if (g < numberOfHMetrics) {
      out.writeUInt16BE(advances[g], 4 * g);
      out.writeInt16BE(bearing, 4 * g + 2);
    } else out.writeInt16BE(bearing, 4 * numberOfHMetrics + 2 * (g - numberOfHMetrics));
  }
  return out;
}

// ---- the font file ----------------------------------------------------------------

function checksum(bytes) {
  let sum = 0;
  const whole = bytes.length & ~3;
  for (let i = 0; i < whole; i += 4) sum = (sum + bytes.readUInt32BE(i)) >>> 0;
  for (let i = whole; i < bytes.length; i++) sum = (sum + bytes[i] * 2 ** (8 * (3 - (i - whole)))) >>> 0;
  return sum;
}

/**
 * The font file a WOFF2 file packs.
 *
 * @param {Buffer} bytes a WOFF2 file
 * @returns {Buffer} the same font as an sfnt: a TrueType or OpenType font file
 */
export function woff2ToSfnt(bytes) {
  const { flavor, tables: listed, data } = woff2Directory(bytes);
  const stream = new Stream(brotliDecompressSync(data), "tables");
  const packed = new Map();
  const tables = new Map();
  for (const t of listed) {
    const body = stream.slice(t.packed);
    if (t.transformed) packed.set(t.tag, body);
    else tables.set(t.tag, body);
  }
  let glyf = null;
  if (packed.has("glyf")) {
    glyf = unpackGlyf(packed.get("glyf"));
    tables.set("glyf", glyf.glyf);
    tables.set("loca", glyf.loca);
  }
  if (packed.has("hmtx")) {
    const hhea = tables.get("hhea");
    if (!glyf || !hhea) throw new Error("the WOFF2 file packs hmtx without the glyf and hhea it is read with");
    tables.set("hmtx", unpackHmtx(packed.get("hmtx"), glyf.numGlyphs, hhea.readUInt16BE(34), glyf.xMins));
  }
  for (const tag of packed.keys())
    if (!tables.has(tag)) throw new Error(`the WOFF2 file packs its ${tag.trim()} table in a form that is not read`);

  // head says which form loca has, and its checksum of the whole file is written last.
  const head = tables.get("head");
  if (head) {
    const copy = Buffer.from(head);
    copy.writeUInt32BE(0, 8);
    if (glyf) copy.writeInt16BE(glyf.indexFormat ? 1 : 0, 50);
    tables.set("head", copy);
  }
  const tags = [...tables.keys()].sort();
  const count = tags.length;
  const log = Math.floor(Math.log2(count));
  const header = Buffer.alloc(12 + 16 * count);
  header.writeUInt32BE(flavor, 0);
  header.writeUInt16BE(count, 4);
  header.writeUInt16BE(16 * 2 ** log, 6);
  header.writeUInt16BE(log, 8);
  header.writeUInt16BE(16 * count - 16 * 2 ** log, 10);
  const parts = [header];
  let offset = header.length;
  let headAt = -1;
  tags.forEach((tag, i) => {
    const body = tables.get(tag);
    const o = 12 + 16 * i;
    header.write(tag, o, 4, "latin1");
    header.writeUInt32BE(checksum(body), o + 4);
    header.writeUInt32BE(offset, o + 8);
    header.writeUInt32BE(body.length, o + 12);
    if (tag === "head") headAt = offset;
    const padded = (body.length + 3) & ~3;
    parts.push(body);
    if (padded > body.length) parts.push(Buffer.alloc(padded - body.length));
    offset += padded;
  });
  const file = Buffer.concat(parts);
  if (headAt >= 0) file.writeUInt32BE((0xb1b0afba - checksum(file)) >>> 0, headAt + 8);
  return file;
}
