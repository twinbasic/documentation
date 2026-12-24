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
//   characters with (a space and a no-break space) stands for the plainest of them, as
//   in a font of the book's own.
// - Only a glyph a picture draws is taken, with the glyphs it is composed of: a subset
//   holds the characters of its whole page, and a picture shows a part.
//
// A JoinedFont stands where a Font does for the PDF's writer (pdf-font.mjs): it has the
// face's name and measures, each glyph's advance, and the tables a font program is cut
// from, which it builds when asked from the glyphs it holds by then.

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

  /** @param {import("./font.mjs").Font} first the subset the face is first met in */
  constructor(first) {
    this.#first = first;
    this.#maxp = Buffer.from(first.tables.get("maxp"));
    this.psName = first.psName;
    this.unitsPerEm = first.unitsPerEm;
    /** The box round every glyph: the one that holds each subset's. */
    this.bbox = [...first.bbox];
    this.ascent = first.ascent;
    this.descent = first.descent;
    this.capHeight = first.capHeight;
    this.weight = first.weight;
    this.italicAngle = first.italicAngle;
    this.serif = first.serif;
    this.fixedPitch = first.fixedPitch;
    /** Each glyph's advance, in the font's units. */
    this.advances = [];
    // Glyph 0 is the mark for a missing glyph in every font, and stands for no text.
    this.glyph(new Part(first, this).outline(0), "");
  }

  get numGlyphs() {
    return this.#glyphs.length;
  }

  /** The place of one of the face's subsets in this font. */
  part(font) {
    // The font must allow what its largest glyph needs, whichever subset has that glyph.
    const maxp = font.tables.get("maxp");
    const end = Math.min(MAXP_END, maxp.length, this.#maxp.length);
    for (let o = MAXP_LIMITS; o + 2 <= end; o += 2) {
      if (u16(maxp, o) > u16(this.#maxp, o)) this.#maxp.writeUInt16BE(u16(maxp, o), o);
    }
    // A subset's box is the whole font's where the subsetter keeps it, and its own
    // glyphs' where it works the box out again.
    const [x0, y0, x1, y1] = font.bbox;
    this.bbox = [
      Math.min(this.bbox[0], x0),
      Math.min(this.bbox[1], y0),
      Math.max(this.bbox[2], x1),
      Math.max(this.bbox[3], y1),
    ];
    this.#built = null;
    return new Part(font, this);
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
      this.#glyphs.push(outline);
      this.#text.push(null);
      this.advances.push(outline.advance);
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
    const count = this.#glyphs.length;
    const first = (tag) => this.#first.tables.get(tag);
    const loca = Buffer.alloc(4 * (count + 1));
    const hmtx = Buffer.alloc(4 * count);
    const parts = [];
    let length = 0;
    this.#glyphs.forEach((glyph, g) => {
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
    for (let i = 0; i < 4; i++) head.writeInt16BE(this.bbox[i], 36 + 2 * i);
    const hhea = Buffer.from(first("hhea"));
    hhea.writeUInt16BE(count, 34);
    const maxp = Buffer.from(this.#maxp);
    maxp.writeUInt16BE(count, 4);
    const tables = new Map([
      ["glyf", Buffer.concat(parts)],
      ["head", head],
      ["hhea", hhea],
      ["hmtx", hmtx],
      ["loca", loca],
      ["maxp", maxp],
    ]);
    for (const tag of HINTING) if (first(tag)) tables.set(tag, first(tag));
    return tables;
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
  // The plainest character the subset draws with each glyph: the lowest.
  #plain = new Map();

  constructor(font, joined) {
    this.#font = font;
    this.#joined = joined;
    for (const [code, g] of font.cmap) {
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
   * A run the subset shaped (Font.shape's result) with its glyphs numbered as the
   * shared font's, which takes those it does not have yet.
   */
  shaped(shaped) {
    return {
      ...shaped,
      glyphs: shaped.glyphs.map((g, i) => this.#joined.glyph(this.outline(g), this.#textOf(g, shaped.chars[i]))),
    };
  }
}

/** The fonts the pictures' subsets are joined as, one for each face. */
export class JoinedFonts {
  #faces = new Map();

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
      joined = new JoinedFont(font);
      this.#faces.set(key, joined);
    }
    return joined.part(font);
  }
}
