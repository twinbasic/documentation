// What each of the book's static fonts holds for the typesetter, and how much of its
// OpenType layout the light shaper reads: metrics, the features that apply to Latin text
// with the types of their lookups, and the values of pair kerning that are not applied.
//   node perf/describe-fonts.mjs
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Font } from "../book/typeset/font.mjs";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "book", "fonts");
const GSUB_TYPES = { 1: "single", 2: "multiple", 3: "alternate", 4: "ligature", 5: "context", 6: "chained", 8: "reverse" };
const GPOS_TYPES = { 1: "single", 2: "pair", 3: "cursive", 4: "mark-base", 5: "mark-lig", 6: "mark-mark", 7: "context", 8: "chained" };
// The features HarfBuzz applies to horizontal Latin text without being asked.
const DEFAULT_ON = new Set(["ccmp", "locl", "rlig", "rvrn", "calt", "clig", "liga", "rclt", "kern", "mark", "mkmk", "curs", "dist", "abvm", "blwm"]);

for (const name of readdirSync(dir).sort()) {
  if (!/\.(ttf|otf)$/.test(name)) continue;
  const font = new Font(readFileSync(join(dir, name)));
  const em = font.unitsPerEm;
  console.log(`\n${name}  (${font.isCff ? "CFF" : "glyf"}, ${font.numGlyphs} glyphs, ${font.cmap.size} characters, ${em} units per em)`);
  console.log(`  ascent ${font.ascent}  descent ${font.descent}  line gap ${font.lineGap}  x-height ${font.xHeight}  cap height ${font.capHeight}  weight ${font.weight}  italic angle ${font.italicAngle}`);
  const layout = font.describeLayout();
  for (const [table, types] of [
    ["GSUB", GSUB_TYPES],
    ["GPOS", GPOS_TYPES],
  ]) {
    const on = [];
    const off = [];
    for (const [tag, lookups] of Object.entries(layout[table])) {
      const kinds = [...new Set(lookups.map((t) => types[t] ?? `type ${t}`))].join("+");
      (DEFAULT_ON.has(tag) ? on : off).push(`${tag}(${kinds})`);
    }
    console.log(`  ${table} on by default: ${on.join(" ") || "-"}`);
    console.log(`  ${table} on request:    ${off.map((s) => s.split("(")[0]).join(" ") || "-"}`);
  }
  const pairSubtables = font.kernLookups.reduce((n, l) => n + l.length, 0);
  const ligatures = font.ligatureLookups.flatMap((l) => l.flatMap((st) => [...st.values()].flat()));
  console.log(`  read: ${font.kernLookups.length} kern lookups (${pairSubtables} subtables), ${ligatures.length} ligatures`);
  console.log(`  kern values not applied: ${JSON.stringify(font.unread)}`);
  const sample = "Office waffle AVATAR To. fjord";
  const shaped = font.shape(sample);
  const plain = font.shape(sample, { kern: false, ligatures: false });
  console.log(`  "${sample}": ${shaped.glyphs.length} glyphs, ${shaped.width} units; unkerned and unligated ${plain.glyphs.length} glyphs, ${plain.width} units`);
  console.log(`  ligatures formed: ${shaped.chars.filter((c) => c.length > 1).join(" ") || "none"}`);
}
