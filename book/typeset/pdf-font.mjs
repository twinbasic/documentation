// A font as a PDF holds it: the font program, cut down to the glyphs the book draws,
// with the widths of those glyphs and the text each stands for.
//
// Every font is a composite (Type 0) font with the Identity-H encoding, so a character
// code in a page's content is a glyph index, two bytes (but in a font merged from the
// pieces of a volume, whose codes its CIDToGIDMap maps to glyphs), and its descendant is a
// CIDFontType2 holding a TrueType program. Every font of the book has TrueType outlines:
// scripts/build_book_fonts.py converts the one family that is drawn otherwise.

import { createHash } from "node:crypto";
import { name, num, ref } from "./pdf-syntax.mjs";

const u16 = (b, o) => b.readUInt16BE(o);
const u32 = (b, o) => b.readUInt32BE(o);

// ---- a TrueType program with only the glyphs in use ---------------------------

// Flags of a component of a composite glyph.
const ARGS_ARE_WORDS = 0x1;
const HAS_SCALE = 0x8;
const MORE_COMPONENTS = 0x20;
const HAS_XY_SCALE = 0x40;
const HAS_2X2 = 0x80;

function checksum(bytes) {
  let sum = 0;
  const whole = bytes.length & ~3;
  for (let i = 0; i < whole; i += 4) sum = (sum + u32(bytes, i)) >>> 0;
  if (whole < bytes.length) {
    const tail = Buffer.alloc(4);
    bytes.copy(tail, 0, whole);
    sum = (sum + u32(tail, 0)) >>> 0;
  }
  return sum;
}

// An sfnt file of the given tables, with the checksums a font file carries.
function buildSfnt(tables) {
  const tags = Object.keys(tables).sort();
  const count = tags.length;
  const log = Math.floor(Math.log2(count));
  const header = Buffer.alloc(12 + 16 * count);
  header.writeUInt32BE(0x00010000, 0);
  header.writeUInt16BE(count, 4);
  header.writeUInt16BE(16 * 2 ** log, 6);
  header.writeUInt16BE(log, 8);
  header.writeUInt16BE(16 * count - 16 * 2 ** log, 10);
  const parts = [header];
  let offset = header.length;
  let headAt = -1;
  tags.forEach((tag, i) => {
    const data = tables[tag];
    const o = 12 + 16 * i;
    header.write(tag, o, 4, "latin1");
    header.writeUInt32BE(checksum(data), o + 4);
    header.writeUInt32BE(offset, o + 8);
    header.writeUInt32BE(data.length, o + 12);
    if (tag === "head") headAt = offset;
    const padded = (data.length + 3) & ~3;
    parts.push(data);
    if (padded > data.length) parts.push(Buffer.alloc(padded - data.length));
    offset += padded;
  });
  const file = Buffer.concat(parts);
  // head's checkSumAdjustment makes the whole file sum to a fixed value. It was written
  // as 0, which is what it counts as in head's own checksum.
  file.writeUInt32BE((0xb1b0afba - checksum(file)) >>> 0, headAt + 8);
  return file;
}

/**
 * Where a composite glyph names each glyph it is composed of: the offsets, in the
 * glyph's bytes, of the two bytes that hold a component's number.
 *
 * @param {Buffer} data one glyph of a glyf table, whose count of contours is negative
 */
export function* componentOffsets(data) {
  for (let p = 10; ; ) {
    const flags = u16(data, p);
    yield p + 2;
    p += 4 + (flags & ARGS_ARE_WORDS ? 4 : 2);
    p += flags & HAS_SCALE ? 2 : flags & HAS_XY_SCALE ? 4 : flags & HAS_2X2 ? 8 : 0;
    if (!(flags & MORE_COMPONENTS)) break;
  }
}

// The font's TrueType program holding the outlines of `glyphs` and of the glyphs those
// are composed of. Every glyph keeps its index; one that is not kept has no outline.
function subsetTrueType(font, glyphs) {
  const t = (tag) => font.tables.get(tag);
  const head = Buffer.from(t("head"));
  const loca = t("loca");
  const glyf = t("glyf");
  const long = head.readInt16BE(50) === 1;
  const at = (g) => (long ? u32(loca, 4 * g) : 2 * u16(loca, 2 * g));

  const keep = new Set([0, ...glyphs]);
  const pending = [...keep];
  while (pending.length) {
    const g = pending.pop();
    const start = at(g);
    if (at(g + 1) === start || glyf.readInt16BE(start) >= 0) continue;
    const data = glyf.subarray(start, at(g + 1));
    for (const o of componentOffsets(data)) {
      const component = u16(data, o);
      if (!keep.has(component)) {
        keep.add(component);
        pending.push(component);
      }
    }
  }

  const newLoca = Buffer.alloc(4 * (font.numGlyphs + 1));
  const parts = [];
  let length = 0;
  for (let g = 0; g < font.numGlyphs; g++) {
    newLoca.writeUInt32BE(length, 4 * g);
    if (!keep.has(g) || at(g + 1) === at(g)) continue;
    const data = glyf.subarray(at(g), at(g + 1));
    parts.push(data);
    length += data.length;
    const pad = (4 - (length % 4)) % 4;
    if (pad) parts.push(Buffer.alloc(pad));
    length += pad;
  }
  newLoca.writeUInt32BE(length, 4 * font.numGlyphs);
  head.writeInt16BE(1, 50);
  head.writeUInt32BE(0, 8);

  // The tables a PDF viewer draws a CIDFontType2 from. The hinting programs go with the
  // outlines where the font has them.
  const tables = { glyf: Buffer.concat(parts), head, hhea: t("hhea"), hmtx: t("hmtx"), loca: newLoca, maxp: t("maxp") };
  for (const tag of ["cvt ", "fpgm", "prep"]) if (t(tag)) tables[tag] = t(tag);
  return buildSfnt(tables);
}

// ---- the text a glyph stands for ------------------------------------------------

const utf16Hex = (s) => {
  let hex = "";
  for (let i = 0; i < s.length; i++) hex += s.charCodeAt(i).toString(16).padStart(4, "0").toUpperCase();
  return hex;
};

// The ToUnicode CMap: for each glyph in use, the characters a reader gets when copying
// or searching the text it draws.
function toUnicodeCMap(glyphText) {
  const entries = [...glyphText].filter(([, text]) => text.length > 0).sort((a, b) => a[0] - b[0]);
  const lines = [
    "/CIDInit /ProcSet findresource begin",
    "12 dict begin",
    "begincmap",
    "/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def",
    "/CMapName /Adobe-Identity-UCS def",
    "/CMapType 2 def",
    "1 begincodespacerange",
    "<0000> <FFFF>",
    "endcodespacerange",
  ];
  for (let i = 0; i < entries.length; i += 100) {
    const block = entries.slice(i, i + 100);
    lines.push(`${block.length} beginbfchar`);
    for (const [glyph, text] of block)
      lines.push(`<${glyph.toString(16).padStart(4, "0").toUpperCase()}> <${utf16Hex(text)}>`);
    lines.push("endbfchar");
  }
  lines.push("endcmap", "CMapName currentdict /CMap defineresource pop", "end", "end");
  return lines.join("\n");
}

// ---- the font in the document -----------------------------------------------------

// Bits of a font descriptor's Flags.
const FIXED_PITCH = 1;
const SERIF = 2;
const SYMBOLIC = 4;
const ITALIC = 64;

export class EmbeddedFont {
  // glyph -> the characters it stands for
  #glyphText = new Map([[0, ""]]);

  /**
   * @param {import("./font.mjs").Font | import("./joined-font.mjs").JoinedFont} font a
   *   font, or the font several subsets of one face are joined as, which has the same
   *   name, measures, advances and tables
   * @param {string} resource the name pages refer to it by, such as F1
   * @param {number} objectNumber the number reserved for its font dictionary
   */
  constructor(font, resource, objectNumber) {
    this.font = font;
    this.resource = resource;
    this.ref = objectNumber;
  }

  /** The glyphs in use, each with the text it stands for, as [glyph, text] pairs. */
  glyphEntries() {
    return [...this.#glyphText];
  }

  /** Records glyphs another document of the same face uses (glyphEntries). */
  useEntries(entries) {
    this.use({ glyphs: entries.map(([g]) => g), chars: entries.map(([, t]) => t) });
  }

  /** Records the glyphs of a shaped run as in use, with the text each stands for. */
  use(shaped) {
    for (let i = 0; i < shaped.glyphs.length; i++) {
      const glyph = shaped.glyphs[i];
      const text = shaped.chars[i];
      const known = this.#glyphText.get(glyph);
      // A glyph that draws more than one character (a space and a no-break space) stands
      // for the plainer one: the shorter text, then the lower code.
      if (known === undefined || text.length < known.length || (text.length === known.length && text < known)) {
        this.#glyphText.set(glyph, text);
      }
    }
  }

  /** Writes the font's objects. Called once, after the last page that draws with it. */
  write(writer) {
    const font = this.font;
    const scale = 1000 / font.unitsPerEm;
    const glyphs = [...this.#glyphText.keys()].sort((a, b) => a - b);

    // Widths, in thousandths of an em, as runs of consecutive glyphs.
    const widths = [];
    for (let i = 0; i < glyphs.length; ) {
      let j = i;
      while (j + 1 < glyphs.length && glyphs[j + 1] === glyphs[j] + 1) j++;
      widths.push(
        glyphs[i],
        `[${glyphs
          .slice(i, j + 1)
          .map((g) => num(font.advances[g] * scale))
          .join(" ")}]`,
      );
      i = j + 1;
    }

    // A font merged from the pieces of a volume (joined-font.mjs's MergedFont) draws with
    // codes of its own, each mapped to a glyph; any other draws with its glyphs' numbers.
    const cidToGid = font.cidToGid;
    let map = "/Identity";
    if (cidToGid) {
      const table = Buffer.alloc(2 * (glyphs.at(-1) + 1));
      for (const code of glyphs) table.writeUInt16BE(cidToGid.get(code) ?? 0, 2 * code);
      map = ref(writer.addStream({}, table));
    }

    // A font that holds some of its glyphs is named with a tag of six letters, which
    // here follows from the program: two cuts of one face that differ have two names,
    // whichever glyphs each numbers.
    const file = subsetTrueType(font, cidToGid ? glyphs.map((code) => cidToGid.get(code) ?? 0) : glyphs);
    const digest = createHash("md5").update(font.psName).update(file).digest();
    const tag = [...digest.subarray(0, 6)].map((b) => String.fromCharCode(65 + (b % 26))).join("");
    const baseFont = name(`${tag}+${font.psName}`);

    const flags =
      SYMBOLIC | (font.fixedPitch ? FIXED_PITCH : 0) | (font.serif ? SERIF : 0) | (font.italicAngle !== 0 ? ITALIC : 0);
    const descriptor = writer.add({
      Type: "/FontDescriptor",
      FontName: baseFont,
      Flags: flags,
      FontBBox: font.bbox.map((v) => Math.round(v * scale)),
      ItalicAngle: font.italicAngle,
      Ascent: Math.round(font.ascent * scale),
      Descent: -Math.round(font.descent * scale),
      CapHeight: Math.round(font.capHeight * scale),
      // A viewer uses StemV only when it must imitate the font; this is the usual estimate from the weight.
      StemV: Math.round(50 + (font.weight / 65) ** 2),
      FontFile2: ref(writer.addStream({ Length1: file.length }, file)),
    });
    const descendant = writer.add({
      Type: "/Font",
      Subtype: "/CIDFontType2",
      BaseFont: baseFont,
      CIDSystemInfo: { Registry: "(Adobe)", Ordering: "(Identity)", Supplement: 0 },
      FontDescriptor: ref(descriptor),
      W: widths,
      CIDToGIDMap: map,
    });
    writer.put(this.ref, {
      Type: "/Font",
      Subtype: "/Type0",
      BaseFont: baseFont,
      Encoding: "/Identity-H",
      DescendantFonts: [ref(descendant)],
      ToUnicode: ref(writer.addStream({}, toUnicodeCMap(this.#glyphText))),
    });
  }
}
