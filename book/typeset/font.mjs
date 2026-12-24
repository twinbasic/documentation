// One static font, read for what the typesetter needs of it: which glyph draws a
// character, how far each glyph advances, the kerning between two glyphs and the
// standard ligatures. The files are the instances scripts/build_book_fonts.py writes
// under book/fonts/.
//
// Shaping is light on purpose (owner, 2026-12-23). The book's text is Latin with a
// little Greek and some symbols, set left to right, so a run is shaped in three steps:
// characters to glyphs (cmap), standard ligatures (GSUB `liga`, ligature lookups only),
// then pair kerning (GPOS `kern`, pair lookups only). Nothing else of OpenType layout is
// read: no contextual alternates, no mark positioning, no script or language other than
// Latin's default. describeLayout says what a font has that is left unread.

const u16 = (b, o) => b.readUInt16BE(o);
const i16 = (b, o) => b.readInt16BE(o);
const u32 = (b, o) => b.readUInt32BE(o);
const tagAt = (b, o) => b.toString("latin1", o, o + 4);

// The fields of a GPOS ValueRecord, in order, by their bit in the value format.
const X_PLACEMENT = 0x1;
const X_ADVANCE = 0x4;
const bitCount = (n) => {
  let c = 0;
  for (let v = n; v; v &= v - 1) c++;
  return c;
};
const valueSize = (format) => 2 * bitCount(format & 0xff);
// The value of one field, or 0 where the format leaves it out. The fields before it in
// the record are those whose bits are lower.
const valueField = (b, o, format, bit) => (format & bit ? i16(b, o + 2 * bitCount(format & (bit - 1))) : 0);

function tableDirectory(buf) {
  const tables = new Map();
  const count = u16(buf, 4);
  for (let i = 0; i < count; i++) {
    const o = 12 + 16 * i;
    tables.set(tagAt(buf, o), buf.subarray(u32(buf, o + 8), u32(buf, o + 8) + u32(buf, o + 12)));
  }
  return tables;
}

// The font's PostScript name (name 6), which is what a PDF calls the font.
function readPostScriptName(t) {
  const strings = u16(t, 4);
  for (let i = 0; i < u16(t, 2); i++) {
    const o = 6 + 12 * i;
    if (u16(t, o + 6) !== 6) continue;
    const raw = t.subarray(strings + u16(t, o + 10), strings + u16(t, o + 10) + u16(t, o + 8));
    // Windows and Unicode names are UTF-16, big end first; a Macintosh one is a byte a character.
    return u16(t, o) === 1 ? raw.toString("latin1") : Buffer.from(raw).swap16().toString("utf16le");
  }
  throw new Error("font has no PostScript name");
}

// Character to glyph, from the best Unicode subtable: the full repertoire (format 12)
// where the font has one, else the Basic Multilingual Plane (format 4).
function readCmap(cmap) {
  const count = u16(cmap, 2);
  let best = null;
  for (let i = 0; i < count; i++) {
    const o = 4 + 8 * i;
    const platform = u16(cmap, o);
    const encoding = u16(cmap, o + 2);
    const at = u32(cmap, o + 4);
    const format = u16(cmap, at);
    const unicode = platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
    if (!unicode || (format !== 4 && format !== 12)) continue;
    if (!best || format > best.format) best = { format, at };
  }
  if (!best) throw new Error("font has no Unicode cmap of format 4 or 12");
  const map = new Map();
  const t = cmap.subarray(best.at);
  if (best.format === 12) {
    const groups = u32(t, 12);
    for (let g = 0; g < groups; g++) {
      const o = 16 + 12 * g;
      const start = u32(t, o);
      const end = u32(t, o + 4);
      const glyph = u32(t, o + 8);
      for (let c = start; c <= end; c++) map.set(c, glyph + c - start);
    }
    return map;
  }
  const segs = u16(t, 6) / 2;
  const ends = 14;
  const starts = ends + 2 * segs + 2;
  const deltas = starts + 2 * segs;
  const offsets = deltas + 2 * segs;
  for (let s = 0; s < segs; s++) {
    const start = u16(t, starts + 2 * s);
    const end = u16(t, ends + 2 * s);
    const delta = u16(t, deltas + 2 * s);
    const rangeOffset = u16(t, offsets + 2 * s);
    for (let c = start; c <= end && c !== 0xffff; c++) {
      let glyph;
      if (rangeOffset === 0) glyph = (c + delta) & 0xffff;
      else {
        glyph = u16(t, offsets + 2 * s + rangeOffset + 2 * (c - start));
        if (glyph !== 0) glyph = (glyph + delta) & 0xffff;
      }
      if (glyph !== 0) map.set(c, glyph);
    }
  }
  return map;
}

// A Coverage table as glyph -> coverage index, -1 for a glyph it does not cover.
function readCoverage(b, o, numGlyphs) {
  const index = new Int32Array(numGlyphs).fill(-1);
  const count = u16(b, o + 2);
  if (u16(b, o) === 1) {
    for (let i = 0; i < count; i++) index[u16(b, o + 4 + 2 * i)] = i;
  } else {
    for (let r = 0; r < count; r++) {
      const at = o + 4 + 6 * r;
      const start = u16(b, at);
      const end = u16(b, at + 2);
      const first = u16(b, at + 4);
      for (let g = start; g <= end; g++) index[g] = first + g - start;
    }
  }
  return index;
}

// A ClassDef table as glyph -> class, 0 for a glyph it does not name.
function readClassDef(b, o, numGlyphs) {
  const cls = new Uint16Array(numGlyphs);
  if (u16(b, o) === 1) {
    const start = u16(b, o + 2);
    const count = u16(b, o + 4);
    for (let i = 0; i < count; i++) cls[start + i] = u16(b, o + 6 + 2 * i);
  } else {
    const count = u16(b, o + 2);
    for (let r = 0; r < count; r++) {
      const at = o + 4 + 6 * r;
      const value = u16(b, at + 4);
      for (let g = u16(b, at); g <= u16(b, at + 2); g++) cls[g] = value;
    }
  }
  return cls;
}

// The features of a GSUB or GPOS table that apply to Latin text in its default
// language: the script `latn`, or `DFLT` where the font has no `latn`. Returns
// feature tag -> lookup indices, in the order the table lists them.
function latinFeatures(t) {
  const scripts = u16(t, 4);
  const features = u16(t, 6);
  const count = u16(t, scripts);
  let script = -1;
  for (let i = 0; i < count; i++) {
    const o = scripts + 2 + 6 * i;
    const tag = tagAt(t, o);
    if (tag === "latn" || (tag === "DFLT" && script < 0)) script = scripts + u16(t, o + 4);
    if (tag === "latn") break;
  }
  const byTag = new Map();
  if (script < 0 || u16(t, script) === 0) return byTag;
  const langSys = script + u16(t, script);
  const indices = [];
  const required = u16(t, langSys + 2);
  if (required !== 0xffff) indices.push(required);
  for (let i = 0; i < u16(t, langSys + 4); i++) indices.push(u16(t, langSys + 6 + 2 * i));
  for (const index of indices) {
    const rec = features + 2 + 6 * index;
    const feature = features + u16(t, rec + 4);
    const lookups = [];
    for (let i = 0; i < u16(t, feature + 2); i++) lookups.push(u16(t, feature + 4 + 2 * i));
    const tag = tagAt(t, rec);
    byTag.set(tag, [...(byTag.get(tag) ?? []), ...lookups]);
  }
  return byTag;
}

// A lookup's type and its subtables' offsets, each extension subtable resolved to
// the subtable it points to and that subtable's type.
function lookupSubtables(t, index, extensionType) {
  const list = u16(t, 8);
  const lookup = list + u16(t, list + 2 + 2 * index);
  let type = u16(t, lookup);
  const subtables = [];
  for (let i = 0; i < u16(t, lookup + 4); i++) {
    let at = lookup + u16(t, lookup + 6 + 2 * i);
    if (u16(t, lookup) === extensionType) {
      type = u16(t, at + 2);
      at += u32(t, at + 4);
    }
    subtables.push(at);
  }
  return { type, flag: u16(t, lookup + 2), subtables };
}

const GPOS_PAIR = 2;
const GPOS_EXTENSION = 9;
const GSUB_LIGATURE = 4;
const GSUB_EXTENSION = 7;

// One pair-adjustment subtable. `unread` counts the values the shaper does not apply:
// anything but an advance on the first glyph of the pair.
function readPairSubtable(t, at, numGlyphs, unread) {
  const format = u16(t, at);
  const coverage = readCoverage(t, at + u16(t, at + 2), numGlyphs);
  const format1 = u16(t, at + 4);
  const format2 = u16(t, at + 6);
  const size1 = valueSize(format1);
  const size2 = valueSize(format2);
  const note = (o) => {
    if (valueField(t, o, format1, X_PLACEMENT) !== 0) unread.placement++;
    if (format2 && (valueField(t, o + size1, format2, X_PLACEMENT) || valueField(t, o + size1, format2, X_ADVANCE)))
      unread.second++;
  };
  if (format2) unread.secondFormat++;
  if (format === 1) {
    const sets = [];
    for (let s = 0; s < u16(t, at + 8); s++) {
      const set = at + u16(t, at + 10 + 2 * s);
      const pairs = new Map();
      for (let p = 0; p < u16(t, set); p++) {
        const o = set + 2 + p * (2 + size1 + size2);
        pairs.set(u16(t, o), valueField(t, o + 2, format1, X_ADVANCE));
        note(o + 2);
      }
      sets.push(pairs);
    }
    return { format, coverage, sets };
  }
  const class1 = readClassDef(t, at + u16(t, at + 8), numGlyphs);
  const class2 = readClassDef(t, at + u16(t, at + 10), numGlyphs);
  const class1Count = u16(t, at + 12);
  const class2Count = u16(t, at + 14);
  const values = new Int16Array(class1Count * class2Count);
  for (let i = 0; i < values.length; i++) {
    const o = at + 16 + i * (size1 + size2);
    values[i] = valueField(t, o, format1, X_ADVANCE);
    note(o);
  }
  return { format, coverage, class1, class2, class1Count, class2Count, values };
}

// One ligature subtable as first glyph -> its ligatures, in the font's order, which
// is the order of preference: the longer ligature of a glyph comes first.
function readLigatureSubtable(t, at, numGlyphs) {
  const coverage = readCoverage(t, at + u16(t, at + 2), numGlyphs);
  const byFirst = new Map();
  for (let g = 0; g < numGlyphs; g++) {
    if (coverage[g] < 0) continue;
    const set = at + u16(t, at + 6 + 2 * coverage[g]);
    const ligatures = [];
    for (let l = 0; l < u16(t, set); l++) {
      const lig = set + u16(t, set + 2 + 2 * l);
      const rest = [];
      for (let c = 0; c < u16(t, lig + 2) - 1; c++) rest.push(u16(t, lig + 4 + 2 * c));
      ligatures.push({ glyph: u16(t, lig), rest });
    }
    byFirst.set(g, ligatures);
  }
  return byFirst;
}

export class Font {
  constructor(bytes) {
    const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
    this.bytes = buf;
    this.tables = tableDirectory(buf);
    const need = (tag) => {
      const t = this.tables.get(tag);
      if (!t) throw new Error(`font has no ${tag.trim()} table`);
      return t;
    };
    const head = need("head");
    const hhea = need("hhea");
    const os2 = need("OS/2");
    this.unitsPerEm = u16(head, 18);
    this.bbox = [i16(head, 36), i16(head, 38), i16(head, 40), i16(head, 42)];
    this.numGlyphs = u16(need("maxp"), 4);
    // The line metrics of hhea, or OS/2's typographic ones where the font says to use them.
    const typo = (u16(os2, 62) & 0x80) !== 0;
    this.ascent = typo ? i16(os2, 68) : i16(hhea, 4);
    this.descent = typo ? -i16(os2, 70) : -i16(hhea, 6);
    this.lineGap = typo ? i16(os2, 72) : i16(hhea, 8);
    this.weight = u16(os2, 4);
    this.xHeight = u16(os2, 0) >= 2 ? i16(os2, 86) : 0;
    this.capHeight = u16(os2, 0) >= 2 ? i16(os2, 88) : 0;
    this.italicAngle = u32(need("post"), 4) / 65536;
    if (this.italicAngle > 32768) this.italicAngle -= 65536;
    // What the font says of itself, which a subset still says when it has lost the
    // letters a guess would measure.
    this.fixedPitch = u32(need("post"), 12) !== 0;
    // The typesetter embeds TrueType outlines and no other kind.
    if (!this.tables.has("glyf")) {
      throw new Error("font has no glyf table: the book's fonts have TrueType outlines (scripts/build_book_fonts.py)");
    }
    this.psName = readPostScriptName(need("name"));
    // OS/2's family class: classes 1 to 7 are the serif ones.
    const familyClass = os2[30];
    this.serif = familyClass >= 1 && familyClass <= 7;

    const hmtx = need("hmtx");
    const metrics = u16(hhea, 34);
    this.advances = new Uint16Array(this.numGlyphs);
    for (let g = 0; g < this.numGlyphs; g++) this.advances[g] = u16(hmtx, 4 * Math.min(g, metrics - 1));

    this.cmap = readCmap(need("cmap"));

    this.unread = { placement: 0, second: 0, secondFormat: 0 };
    this.kernLookups = [];
    this.ligatureLookups = [];
    this.features = { GSUB: new Map(), GPOS: new Map() };
    const gpos = this.tables.get("GPOS");
    if (gpos) {
      this.features.GPOS = latinFeatures(gpos);
      for (const index of [...new Set(this.features.GPOS.get("kern") ?? [])].sort((a, b) => a - b)) {
        const { type, subtables } = lookupSubtables(gpos, index, GPOS_EXTENSION);
        if (type !== GPOS_PAIR) continue;
        this.kernLookups.push(subtables.map((at) => readPairSubtable(gpos, at, this.numGlyphs, this.unread)));
      }
    }
    const gsub = this.tables.get("GSUB");
    if (gsub) {
      this.features.GSUB = latinFeatures(gsub);
      for (const index of [...new Set(this.features.GSUB.get("liga") ?? [])].sort((a, b) => a - b)) {
        const { type, subtables } = lookupSubtables(gsub, index, GSUB_EXTENSION);
        if (type !== GSUB_LIGATURE) continue;
        this.ligatureLookups.push(subtables.map((at) => readLigatureSubtable(gsub, at, this.numGlyphs)));
      }
    }
    this.pairCache = new Map();
  }

  // What the font's layout tables hold for Latin text, and how much of it the shaper
  // reads: each feature with the types of its lookups.
  describeLayout() {
    const out = {};
    for (const [name, extension] of [
      ["GSUB", GSUB_EXTENSION],
      ["GPOS", GPOS_EXTENSION],
    ]) {
      const t = this.tables.get(name);
      out[name] = {};
      for (const [tag, lookups] of this.features[name]) {
        out[name][tag] = lookups.map((index) => lookupSubtables(t, index, extension).type);
      }
    }
    return out;
  }

  /** The glyph that draws a code point, or 0 when the font has none. */
  glyphOf(codePoint) {
    return this.cmap.get(codePoint) ?? 0;
  }

  /** Whether the font can draw every character of the text. */
  covers(text) {
    for (const ch of text) if (!this.cmap.has(ch.codePointAt(0))) return false;
    return true;
  }

  // The kerning between two glyphs, in font units: what every pair lookup adds to
  // the first glyph's advance. In each lookup the first subtable that holds the
  // pair decides, as in HarfBuzz: a class subtable holds a pair whose second glyph
  // has a class of its own, even where the value it gives is 0.
  kern(left, right) {
    const key = left * 65536 + right;
    let total = this.pairCache.get(key);
    if (total !== undefined) return total;
    total = 0;
    for (const lookup of this.kernLookups) {
      for (const st of lookup) {
        const covered = st.coverage[left];
        if (covered < 0) continue;
        if (st.format === 1) {
          const value = st.sets[covered].get(right);
          if (value === undefined) continue;
          total += value;
          break;
        }
        const c2 = st.class2[right];
        if (c2 === 0) continue;
        const c1 = st.class1[left];
        if (c1 >= st.class1Count || c2 >= st.class2Count) continue;
        total += st.values[c1 * st.class2Count + c2];
        break;
      }
    }
    this.pairCache.set(key, total);
    return total;
  }

  /**
   * A run of text as glyphs. Each glyph has its advance in font units, kerning
   * included, and the characters it stands for (more than one for a ligature).
   * A character the font cannot draw becomes glyph 0; the caller decides before
   * shaping which font draws which characters (covers).
   *
   * @param {string} text
   * @param {{ kern?: boolean, ligatures?: boolean }} [options] both on by default
   * @returns {{ glyphs: number[], advances: number[], chars: string[], width: number }}
   */
  shape(text, { kern = true, ligatures = true } = {}) {
    let glyphs = [];
    let chars = [];
    for (const ch of text) {
      glyphs.push(this.glyphOf(ch.codePointAt(0)));
      chars.push(ch);
    }
    if (ligatures) {
      for (const lookup of this.ligatureLookups) {
        const outGlyphs = [];
        const outChars = [];
        for (let i = 0; i < glyphs.length; ) {
          let taken = 1;
          let glyph = glyphs[i];
          let text1 = chars[i];
          search: for (const st of lookup) {
            for (const lig of st.get(glyph) ?? []) {
              if (i + lig.rest.length >= glyphs.length) continue;
              let match = true;
              for (let k = 0; k < lig.rest.length && match; k++) match = glyphs[i + 1 + k] === lig.rest[k];
              if (!match) continue;
              taken = 1 + lig.rest.length;
              glyph = lig.glyph;
              text1 = chars.slice(i, i + taken).join("");
              break search;
            }
          }
          outGlyphs.push(glyph);
          outChars.push(text1);
          i += taken;
        }
        glyphs = outGlyphs;
        chars = outChars;
      }
    }
    const advances = new Array(glyphs.length);
    let width = 0;
    for (let i = 0; i < glyphs.length; i++) {
      let advance = this.advances[glyphs[i]];
      if (kern && i + 1 < glyphs.length) advance += this.kern(glyphs[i], glyphs[i + 1]);
      advances[i] = advance;
      width += advance;
    }
    return { glyphs, advances, chars, width };
  }
}
