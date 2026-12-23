// Sets the book, or some of its sections, as a PDF with the typesetter in book/typeset/:
// no browser takes part. It is not yet how the book is made (book.bat is); it is for
// looking at what the typesetter does so far.
//
//   node book/typeset.mjs <book.html> -o <out.pdf> [--sections <n>|<from>-<to>] [--list]
//
//   --sections  set only these sections, counted from 1 as --list shows them. Links to
//               places outside them are left out.
//   --list      print the book's sections with their numbers, and set nothing
//   --report    write a JSON file of every problem and of each section's pages
//
// A picture the book names as SVG is drawn from its SVG (book/typeset/picture.mjs), and
// any other from its PNG: the tree build.bat makes names the SVGs.
//
// It exits with 1 when the layout reports problems, having written the file all the same.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { loadHighlightTheme } from "../builder/highlight-theme.mjs";
import { decodePng } from "../scripts/lib/png.mjs";
import { plainText } from "./typeset/blocks.mjs";
import { typesetBook } from "./typeset/book.mjs";
import { BookReadError, readBook } from "./typeset/read.mjs";

const USAGE =
  "usage: node book/typeset.mjs <book.html> -o <out.pdf> [--sections <n>|<from>-<to>] [--report <file.json>] [--list]";
const MAX_PROBLEMS = 40;

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      output: { type: "string", short: "o" },
      sections: { type: "string" },
      report: { type: "string" },
      list: { type: "boolean" },
    },
  });
} catch (e) {
  console.error(`${e.message}\n${USAGE}`);
  process.exit(2);
}
const input = args.positionals[0];
const range = args.values.sections ? /^(\d+)(?:-(\d+))?$/.exec(args.values.sections) : null;
if (
  !input ||
  args.positionals.length > 1 ||
  (!args.values.list && !args.values.output) ||
  (args.values.sections && !range)
) {
  console.error(USAGE);
  process.exit(2);
}

const started = performance.now();
let book;
try {
  book = readBook(readFileSync(input, "utf8"));
} catch (e) {
  if (!(e instanceof BookReadError)) throw e;
  console.error(e.message);
  process.exit(1);
}
const read = performance.now();

if (args.values.list) {
  book.sections.forEach((s, i) => {
    const name = s.type === "page" ? s.running : plainText(s.type === "title-page" ? s.title : s.title.inlines);
    console.log(`${String(i + 1).padStart(5)}  ${s.type.padEnd(16)} ${name}`);
  });
  process.exit(0);
}

const theme = await loadHighlightTheme();
// A picture's address in the book is relative to book.html.
const root = dirname(input);
const result = typesetBook(book, {
  lightPalette: theme.lightPalette,
  pixels: (src) => decodePng(readFileSync(join(root, decodeURIComponent(src)))),
  svg: (src) => readFileSync(join(root, decodeURIComponent(src)), "utf8"),
  sections: range ? { from: Number(range[1]), to: Number(range[2] ?? range[1]) } : null,
});
writeFileSync(args.values.output, result.bytes);
const done = performance.now();
if (args.values.report) {
  const report = { pages: result.pageCount, problems: result.problems, sections: result.sections };
  writeFileSync(args.values.report, `${JSON.stringify(report, null, 1)}\n`);
}

console.log(
  `wrote ${args.values.output}: ${result.pageCount} pages from ${result.sections.length} sections, ` +
    `${(result.bytes.length / 1e6).toFixed(2)} MB; read in ${((read - started) / 1000).toFixed(1)} s, set in ${((done - read) / 1000).toFixed(1)} s`,
);
if (result.problems.length) {
  const counts = new Map();
  for (const p of result.problems) counts.set(p, (counts.get(p) ?? 0) + 1);
  const shown = [...counts].slice(0, MAX_PROBLEMS);
  console.error(`\n${result.problems.length} problems:`);
  for (const [problem, n] of shown) console.error(`  ${problem}${n > 1 ? `  (${n} times)` : ""}`);
  if (counts.size > shown.length) console.error(`  ... and ${counts.size - shown.length} more kinds`);
  process.exit(1);
}
