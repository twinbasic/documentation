// Every SVG picture of the book drawn by the typesetter (book/typeset/picture.mjs), each on
// a page of its own that is the picture's size, with a list that says which page is which
// picture and where the PNG it stands for is. perf/compare-pictures.py renders the pages
// and compares each with its PNG. Run build.bat first, then:
//   node perf/pictures-pdf.mjs docs/_site-pdf docs -o <out.pdf> --list <out.json> [--only <text>] [--drover]
// --only keeps the pictures whose path holds the text, or one of several texts with
// commas between them. A picture is an .svg of the built tree that has a .png of the same
// name in the sources. --drover runs it under Drover as the book's job (WIP.md, Lanes).
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { parseArgs } from "node:util";
import { Content, PdfDocument } from "../book/typeset/pdf.mjs";
import { PictureDrawer } from "../book/typeset/picture.mjs";
import { STYLE } from "../book/typeset/style.mjs";
import { BOOK_JOB, droverOption } from "../scripts/lib/drover-one.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    output: { type: "string", short: "o" },
    list: { type: "string" },
    only: { type: "string" },
    drover: { type: "boolean" },
  },
});
await droverOption(process.argv[1], process.argv.slice(2), { job: BOOK_JOB });
const [site, sources] = positionals;
if (!site || !sources || !values.output || !values.list) {
  console.error("usage: node perf/pictures-pdf.mjs <site-pdf-dir> <docs-dir> -o <out.pdf> --list <out.json> [--only <text>]");
  process.exit(2);
}

const only = values.only ? values.only.split(",") : null;
// A CSS pixel, the unit of a picture's size, in points.
const PX = 0.75;
const files = [];
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) walk(join(dir, e.name));
    else if (e.name.endsWith(".svg")) files.push(join(dir, e.name));
  }
};
walk(site);
files.sort();

const doc = new PdfDocument({ title: "The book's SVG pictures" });
const drawer = new PictureDrawer(doc);
const list = [];
const started = performance.now();
let slowest = { ms: 0, svg: "" };
for (const file of files) {
  const name = relative(site, file).replaceAll("\\", "/");
  const png = join(sources, name.replace(/\.svg$/, ".png"));
  if (!existsSync(png) || (only && !only.some((text) => name.includes(text)))) continue;
  const problems = [];
  const before = performance.now();
  let form = null;
  try {
    // What the book accepts of a picture is not a problem here either.
    form = drawer.draw(readFileSync(file, "utf8"), (message) => problems.push(message), STYLE.acceptedPictures[name]);
  } catch (e) {
    problems.push(`not drawn: ${e.message}`);
  }
  const ms = performance.now() - before;
  if (ms > slowest.ms) slowest = { ms, svg: name };
  if (!form) {
    list.push({ svg: name, png: png.replaceAll("\\", "/"), page: null, problems });
    continue;
  }
  const content = new Content(form.height * PX);
  content.image(form, 0, 0, form.width * PX, form.height * PX);
  const page = doc.addPage(content, form.width * PX);
  list.push({ svg: name, png: png.replaceAll("\\", "/"), page, width: form.width, height: form.height, problems });
}
const bytes = doc.finish();
writeFileSync(values.output, bytes);
writeFileSync(values.list, `${JSON.stringify(list, null, 1)}\n`);

const kinds = new Map();
for (const entry of list) for (const p of entry.problems) kinds.set(p, (kinds.get(p) ?? 0) + 1);
console.log(
  `${list.length} pictures, ${list.filter((e) => e.page === null).length} not drawn; ` +
    `${(bytes.length / 1e6).toFixed(2)} MB in ${((performance.now() - started) / 1000).toFixed(1)} s; ` +
    `slowest ${slowest.svg} at ${slowest.ms.toFixed(0)} ms`,
);
for (const [problem, n] of [...kinds].sort((a, b) => b[1] - a[1])) console.log(`${String(n).padStart(6)}  ${problem}`);
