// Makes the PDF book: reads the book.html a build wrote and writes the PDF with the
// typesetter in book/typeset/. No browser takes part. book.bat and the deploy workflow
// run it on docs/_site-pdf/book.html.
//
//   node book/typeset.mjs <book.html> -o <out.pdf> [--sections <n>|<from>-<to>]
//                         [--report <file.json>]
//   node book/typeset.mjs <book.html> --list
//
//   -o, --output  the PDF to write; its folder is made where it is missing
//   --sections    set only these sections, counted from 1 as --list shows them. Links to
//                 places outside them are left out.
//   --list        print the book's sections with their numbers, and set nothing
//   --report      write a JSON file of every problem and of each section's pages
//
// A picture the book names as SVG is drawn from its SVG (book/typeset/picture.mjs), and
// any other from its PNG: the tree build.bat makes names the SVGs.
//
// Exit codes: 0 the PDF was written and the layout reported no problem; 1 the book holds
// something the reader has no rule for (nothing is written), or the layout reported
// problems (the PDF is written all the same); 2 a refused command line, an input that
// cannot be read, or a crash.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { loadHighlightTheme } from "../builder/highlight-theme.mjs";
import { CliError, die, exitOnCrash, parseCli, printHelpAndExit, withUsageError } from "../lib/cli.mjs";
import { BOOK_JOB, droverOption } from "../scripts/lib/drover-one.mjs";
import { decodePng } from "../scripts/lib/png.mjs";
import { plainText } from "./typeset/blocks.mjs";
import { typesetBook } from "./typeset/book.mjs";
import { BookReadError, readBook } from "./typeset/read.mjs";

exitOnCrash();

const USAGE =
  "usage: node book/typeset.mjs <book.html> -o <out.pdf> [--sections <n>|<from>-<to>] [--report <file.json>] [--drover]\n" +
  "       node book/typeset.mjs <book.html> --list\n" +
  "       [-h, --help]";
const HELP = `${USAGE}

Makes the PDF book from the book.html a build wrote, with no browser.

  -o, --output <out.pdf>      the PDF to write; its folder is made where it is missing
  --sections <n>|<from>-<to>  set only these sections, numbered as --list shows them
  --list                      print the book's sections with their numbers, and set nothing
  --report <file.json>        write every problem and each section's pages as JSON
  --drover                    run under Drover, as jobs/book.job.json (WIP.md, Lanes);
                              book.bat passes it where a Lanes clone is usable

Exit codes:
  0  the PDF was written and the layout reported no problem, or the list was printed
  1  the book holds something the reader has no rule for, and nothing was written;
     or the layout reported problems, and the PDF was written all the same
  2  the run could not start or end: a refused command line, an input that cannot
     be read, or a crash`;
const MAX_PROBLEMS = 40;

const usageError = (err) => `${err.message}\n${USAGE}`;
const cli = withUsageError(
  () => {
    const parsed = parseCli(process.argv.slice(2), {
      options: {
        output: { type: "string", short: "o" },
        sections: { type: "string" },
        report: { type: "string" },
        list: { type: "boolean" },
        drover: { type: "boolean" },
        help: { type: "boolean", short: "h" },
      },
      positionals: 1,
      stopAt: ["help"],
    });
    if (parsed.stopped === "help") return parsed;
    const { values } = parsed;
    if (!values.list && !values.output) throw new CliError("missing-value", "-o <out.pdf> or --list is needed");
    if (values.sections && !/^\d+(?:-\d+)?$/.test(values.sections)) {
      throw new CliError(
        "bad-value",
        `--sections expects a section's number or a range of them, as 12 or 12-40, got: ${values.sections}`,
      );
    }
    return parsed;
  },
  { format: usageError },
);
if (cli.stopped === "help") printHelpAndExit(HELP);
// --drover (WIP.md, Lanes): the same command line, but this option, run under Drover as the
// book's job; this process stands in for it and exits with its code. Without a usable Lanes
// clone it is refused (exit 2), so a caller that may have none asks drover_one.mjs --available.
await droverOption(process.argv[1], process.argv.slice(2), { job: BOOK_JOB });

const input = cli.positionals[0];
const { output, report: reportFile, list } = cli.values;
const range = cli.values.sections ? /^(\d+)(?:-(\d+))?$/.exec(cli.values.sections) : null;

const started = performance.now();
let html;
try {
  html = readFileSync(input, "utf8");
} catch (e) {
  die(2, `typeset: cannot read ${input}: ${e.message}\n  Run build.bat first: it writes docs/_site-pdf/book.html.`);
}
let book;
try {
  book = readBook(html);
} catch (e) {
  if (!(e instanceof BookReadError)) throw e;
  die(1, e.message);
}
const read = performance.now();

if (list) {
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
mkdirSync(dirname(resolve(output)), { recursive: true });
writeFileSync(output, result.bytes);
const done = performance.now();
if (reportFile) {
  const report = { pages: result.pageCount, problems: result.problems, sections: result.sections };
  writeFileSync(reportFile, `${JSON.stringify(report, null, 1)}\n`);
}

console.log(
  `wrote ${output}: ${result.pageCount} pages from ${result.sections.length} sections, ` +
    `${(result.bytes.length / 1e6).toFixed(2)} MB; read in ${((read - started) / 1000).toFixed(1)} s, set in ${((done - read) / 1000).toFixed(1)} s`,
);
if (result.problems.length) {
  const counts = new Map();
  for (const p of result.problems) counts.set(p, (counts.get(p) ?? 0) + 1);
  const shown = [...counts].slice(0, MAX_PROBLEMS);
  console.error(`\n${result.problems.length} problems:`);
  for (const [problem, n] of shown) console.error(`  ${problem}${n > 1 ? `  (${n} times)` : ""}`);
  if (counts.size > shown.length) console.error(`  ... and ${counts.size - shown.length} more kinds`);
  if (!reportFile) console.error("  --report <file.json> writes them all.");
  process.exit(1);
}
