// How close the typesetter's light shaper comes to Chromium, on the widths
// perf/measure-widths.mjs measured: for each face, how many strings come out the same
// width, how far the others are off, and what the widths would be without kerning or
// without ligatures. Widths are in thousandths of an em.
//   node perf/compare-widths.mjs <widths.json> [--show 12]
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Font } from "../book/typeset/font.mjs";

const args = process.argv.slice(2);
const showAt = args.indexOf("--show");
const show = showAt >= 0 ? Number(args[showAt + 1]) : 12;
const { strings, widths } = JSON.parse(readFileSync(args[0], "utf8"));
const fontDir = join(dirname(fileURLToPath(import.meta.url)), "..", "book", "fonts");
const STEMS = { "Source Serif 4": ["source-serif-4", "otf"], Inter: ["inter", "ttf"], "Cascadia Mono": ["cascadia-mono", "ttf"] };

// Chromium keeps a width in sixty-fourths of a pixel and rounds each glyph's advance
// to that, so a string of n glyphs may be off by n/128 px before anything is wrong.
const tolerance = (glyphs) => 0.02 + glyphs / 128;

const totals = { strings: 0, same: 0, rounded: 0, uncovered: 0 };
const worst = [];
for (const [key, sets] of Object.entries(widths)) {
  const [family, style, weight] = key.split("|");
  const [stem, ext] = STEMS[family];
  const font = new Font(readFileSync(join(fontDir, `${stem}-${weight}${style === "italic" ? "-italic" : ""}.${ext}`)));
  const em = (units) => (units * 1000) / font.unitsPerEm;
  // A static instance holds each advance and each kerning value rounded to a whole font
  // unit. Chromium interpolates the variable font's kerning and does not round it: half
  // a unit a pair for each lookup that kerns it. It rounds an advance as the instance
  // does, but the two can round a value near a half to different sides: a unit a glyph.
  // On a long line this allowance is wide enough to hide a small real difference; the
  // words, which are short, are the sharper test.
  const rounding = (glyphs) =>
    ((glyphs + 0.5 * Math.max(1, font.kernLookups.length) * (glyphs - 1)) * 1000) / font.unitsPerEm;
  const row = { n: 0, same: 0, rounded: 0, uncovered: 0, sumAbs: 0, max: 0, sumNoKern: 0, sumNoLiga: 0, off: [] };
  for (const [set, measured] of Object.entries(sets)) {
    const list = set === "words" && measured.length < strings.words.length ? strings.words.slice(0, measured.length) : strings[set];
    list.forEach((s, i) => {
      if (!font.covers(s)) {
        row.uncovered++;
        return;
      }
      const shaped = font.shape(s);
      const d = em(shaped.width) - measured[i];
      row.n++;
      row.sumAbs += Math.abs(d);
      row.sumNoKern += Math.abs(em(font.shape(s, { kern: false }).width) - measured[i]);
      row.sumNoLiga += Math.abs(em(font.shape(s, { ligatures: false }).width) - measured[i]);
      if (Math.abs(d) <= tolerance(shaped.glyphs.length)) row.same++;
      else if (weight !== "400" && Math.abs(d) <= tolerance(shaped.glyphs.length) + rounding(shaped.glyphs.length)) row.rounded++;
      else {
        row.max = Math.max(row.max, Math.abs(d));
        row.off.push({ s, d, set });
      }
    });
  }
  totals.strings += row.n;
  totals.same += row.same;
  totals.rounded += row.rounded;
  totals.uncovered += row.uncovered;
  const mean = (sum) => (sum / row.n).toFixed(2);
  console.log(
    `${key.padEnd(28)} ${String(row.n).padStart(6)} strings  same ${String(row.same).padStart(6)}  within rounding ${String(row.rounded).padStart(6)}  off ${String(row.off.length).padStart(5)}  ` +
      `worst ${row.max.toFixed(1).padStart(6)}  mean error ${mean(row.sumAbs).padStart(5)}  (no kerning ${mean(row.sumNoKern).padStart(6)}, no ligatures ${mean(row.sumNoLiga).padStart(6)})  not covered ${row.uncovered}`,
  );
  row.off.sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
  for (const o of row.off.slice(0, show)) worst.push(`  ${key}  ${o.d > 0 ? "+" : ""}${o.d.toFixed(1)}  [${o.set}] ${JSON.stringify(o.s.slice(0, 70))}`);
  if (row.off.length) worst.push("");
}
console.log(
  `\n${totals.strings} strings compared: ${totals.same} the same width, ${totals.rounded} within the rounding of a static instance, ` +
    `${totals.strings - totals.same - totals.rounded} off; ${totals.uncovered} left out for a character the face does not have`,
);
if (worst.length) console.log(`\nfurthest off, by face (ours minus Chromium's, thousandths of an em):\n${worst.join("\n")}`);
