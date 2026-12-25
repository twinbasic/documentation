// Makes the PDF book: reads the book.html a build wrote and writes the PDF with the
// typesetter in book/typeset/. No browser takes part. book.bat and the deploy workflow
// run it on docs/_site-pdf/book.html.
//
//   node book/typeset.mjs <book.html> -o <folder> [--volume <n>] [--sections <n>|<from>-<to>]
//                         [--report <file.json>]
//   node book/typeset.mjs <book.html> --list
//
//   -o, --output  the folder to write the book into, made where it is missing. The book is
//                 in volumes, each beginning at a title page that names its file; each is
//                 written as a PDF of its own, under that name (book.pdf where the title
//                 page names none). A link to a place in another volume opens that
//                 volume's file at the place, so the files are kept together.
//   --volume      set only this volume, counted from 1. Its links to the others are made
//                 all the same.
//   --sections    set only these sections, counted from 1 as --list shows them, in the
//                 volumes they are in. Links to places outside them in the same volume are
//                 left out.
//   --list        print the book's sections with their numbers, and set nothing
//   --report      write a JSON file of every problem, of each volume's file and pages, and
//                 of each section's pages
//
// A picture the book names as SVG is drawn from its SVG (book/typeset/picture.mjs), and
// any other from its PNG: the tree build.bat makes names the SVGs.
//
// Exit codes: 0 the PDFs were written and the layout reported no problem; 1 the book holds
// something the reader has no rule for (nothing is written), or the layout reported
// problems (the PDFs are written all the same); 2 a refused command line, an input that
// cannot be read, or a crash.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { loadHighlightTheme } from "../builder/highlight-theme.mjs";
import { CliError, die, exitOnCrash, parseCli, printHelpAndExit, withUsageError } from "../lib/cli.mjs";
import { BOOK_JOB, droverOption } from "../scripts/lib/drover-one.mjs";
import { decodePng } from "../scripts/lib/png.mjs";
import { plainText } from "./typeset/blocks.mjs";
import { bookVolumes, typesetBook } from "./typeset/book.mjs";
import { Faces } from "./typeset/faces.mjs";
import { BookReadError, readBook } from "./typeset/read.mjs";

exitOnCrash();

const USAGE =
  "usage: node book/typeset.mjs <book.html> -o <folder> [--volume <n>] [--sections <n>|<from>-<to>] [--report <file.json>] [--drover]\n" +
  "       node book/typeset.mjs <book.html> --list\n" +
  "       [-h, --help]";
const HELP = `${USAGE}

Makes the PDF book from the book.html a build wrote, with no browser. The book is in
volumes, each beginning at a title page that names its file, and each is written as a
PDF of its own. A link to a place in another volume opens that volume's file there.

  -o, --output <folder>       the folder to write the volumes into; made where it is missing
  --volume <n>                set only this volume, counted from 1
  --sections <n>|<from>-<to>  set only these sections, numbered as --list shows them
  --list                      print the book's sections with their numbers, and set nothing
  --report <file.json>        write every problem, each volume's pages and each section's
                              pages as JSON
  --drover                    run under Drover, as jobs/book.job.json (WIP.md, Lanes);
                              book.bat passes it where a Lanes clone is usable

Exit codes:
  0  the PDFs were written and the layout reported no problem, or the list was printed
  1  the book holds something the reader has no rule for, and nothing was written;
     or the layout reported problems, and the PDFs were written all the same
  2  the run could not start or end: a refused command line, an input that cannot
     be read, or a crash`;
const MAX_PROBLEMS = 40;
// The file of a volume whose title page names none.
const DEFAULT_FILE = "book.pdf";

const usageError = (err) => `${err.message}\n${USAGE}`;
const cli = withUsageError(
  () => {
    const parsed = parseCli(process.argv.slice(2), {
      options: {
        output: { type: "string", short: "o" },
        volume: { type: "string" },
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
    if (!values.list && !values.output) throw new CliError("missing-value", "-o <folder> or --list is needed");
    if (values.volume && !/^[1-9]\d*$/.test(values.volume)) {
      throw new CliError("bad-value", `--volume expects a volume's number, counted from 1, got: ${values.volume}`);
    }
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
const only = cli.values.volume ? Number(cli.values.volume) : null;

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
const volumes = bookVolumes(book).map((v) => ({ ...v, file: v.file ?? DEFAULT_FILE }));
if (only && only > volumes.length) die(2, `typeset: --volume ${only}, and the book has ${volumes.length}`);
const files = new Set(volumes.map((v) => v.file.toLowerCase()));
if (files.size < volumes.length) die(1, "typeset: two volumes of the book name the same file");

if (list) {
  book.sections.forEach((s, i) => {
    const name = s.type === "page" ? s.running : plainText(s.type === "title-page" ? s.title : s.title.inlines);
    const volume = s.type === "title-page" ? `  (${s.file ?? DEFAULT_FILE})` : "";
    console.log(`${String(i + 1).padStart(5)}  ${s.type.padEnd(16)} ${name}${volume}`);
  });
  process.exit(0);
}

// The volume a section is in, counted from 0, by its number counted from 0.
const volumeOf = (at) => volumes.findIndex((v) => at + 1 >= v.from && at + 1 <= v.to);

const theme = await loadHighlightTheme();
// A picture's address in the book is relative to book.html.
const root = dirname(input);
const faces = new Faces();
mkdirSync(output, { recursive: true });
const problems = [];
const sections = [];
const written = [];
let pageCount = 0;
volumes.forEach((volume, v) => {
  if (only && only !== v + 1) return;
  const from = Math.max(volume.from, range ? Number(range[1]) : 1);
  const to = Math.min(volume.to, range ? Number(range[2] ?? range[1]) : volume.to);
  if (from > to) return;
  const whole = from === volume.from && to === volume.to;
  const setAt = performance.now();
  const result = typesetBook(book, {
    lightPalette: theme.lightPalette,
    pixels: (src) => decodePng(readFileSync(join(root, decodeURIComponent(src)))),
    svg: (src) => readFileSync(join(root, decodeURIComponent(src)), "utf8"),
    sections: whole && volumes.length === 1 ? null : { from, to },
    partial: !whole,
    elsewhere: (id) => {
      const at = book.ids.get(id);
      const other = at == null ? -1 : volumeOf(at);
      return other >= 0 && other !== v ? volumes[other].file : null;
    },
    title: volume.title,
    faces,
  });
  const path = join(output, volume.file);
  writeFileSync(path, result.bytes);
  const label = volumes.length > 1 ? `${volume.file}: ` : "";
  problems.push(...result.problems.map((p) => label + p));
  for (const s of result.sections) sections.push({ ...s, volume: v + 1 });
  written.push({
    volume: v + 1,
    file: volume.file,
    pages: result.pageCount,
    remote: result.remote,
    named: result.named,
  });
  pageCount += result.pageCount;
  console.log(
    `wrote ${path}: ${result.pageCount} pages from ${result.sections.length} sections, ` +
      `${(result.bytes.length / 1e6).toFixed(2)} MB; set in ${((performance.now() - setAt) / 1000).toFixed(1)} s`,
  );
});
if (written.length === 0) die(2, "typeset: the sections asked for are in no volume asked for");

// Where every volume was set whole, each link to another file must find its destination there.
if (!only && !range && written.length > 1) {
  const namedIn = new Map(written.map((w) => [w.file, w.named]));
  for (const w of written) {
    for (const { id, file } of w.remote) {
      if (!namedIn.get(file)?.has(id))
        problems.push(`${w.file}: a link goes to "#${id}" in ${file}, which has no such destination`);
    }
  }
}

if (reportFile) {
  const report = {
    pages: pageCount,
    volumes: written.map(({ volume, file, pages }) => ({ volume, file, pages })),
    problems,
    sections,
  };
  writeFileSync(reportFile, `${JSON.stringify(report, null, 1)}\n`);
}

console.log(
  `${written.length > 1 ? `${pageCount} pages in ${written.length} volumes; ` : ""}` +
    `read in ${((read - started) / 1000).toFixed(1)} s, all in ${((performance.now() - started) / 1000).toFixed(1)} s`,
);
if (problems.length) {
  const counts = new Map();
  for (const p of problems) counts.set(p, (counts.get(p) ?? 0) + 1);
  const shown = [...counts].slice(0, MAX_PROBLEMS);
  console.error(`\n${problems.length} problems:`);
  for (const [problem, n] of shown) console.error(`  ${problem}${n > 1 ? `  (${n} times)` : ""}`);
  if (counts.size > shown.length) console.error(`  ... and ${counts.size - shown.length} more kinds`);
  if (!reportFile) console.error("  --report <file.json> writes them all.");
  process.exit(1);
}
