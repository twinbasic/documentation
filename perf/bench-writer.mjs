// How fast the typesetter's font reader and PDF writer are on the book's own volume of
// text, with no layout: all of book.html's text, cut into lines of about ninety characters,
// shaped in the body face and written fifty lines to a page. It says what shaping and
// writing cost before any layout exists; it is not a picture of the book.
//   node perf/bench-writer.mjs docs/_site-pdf/book.html [<out.pdf>]
import { readFileSync, writeFileSync } from "node:fs";
import { parseDocument } from "htmlparser2";
import { Faces } from "../book/typeset/faces.mjs";
import { Content, PdfDocument } from "../book/typeset/pdf.mjs";

const [input, out] = process.argv.slice(2);
if (!input) {
  console.error("usage: node perf/bench-writer.mjs <book.html> [<out.pdf>]");
  process.exit(2);
}
const ms = (since) => `${(performance.now() - since).toFixed(0)} ms`;

let at = performance.now();
const words = [];
const walk = (node) => {
  if (node.type === "text") words.push(...node.data.split(/\s+/).filter(Boolean));
  else if (node.name !== "button" && node.name !== "svg" && node.name !== "head") for (const c of node.children ?? []) walk(c);
};
walk(parseDocument(readFileSync(input, "utf8")));
const lines = [];
for (let i = 0, line = ""; i < words.length; i++) {
  line = line ? `${line} ${words[i]}` : words[i];
  if (line.length >= 90 || i === words.length - 1) {
    lines.push(line);
    line = "";
  }
}
const chars = lines.reduce((n, l) => n + l.length, 0);
console.log(`read and cut: ${ms(at)}  (${words.length} words, ${lines.length} lines, ${chars} characters)`);

const faces = new Faces();
const serif = faces.get("Source Serif 4", 400);
const sans = faces.get("Inter", 400);
at = performance.now();
const shaped = lines.map((line) => (serif.covers(line) ? [serif, serif.shape(line)] : [sans, sans.shape(line)]));
console.log(`shape:        ${ms(at)}`);

at = performance.now();
const doc = new PdfDocument({ title: "Writer benchmark" });
for (let i = 0; i < shaped.length; i += 50) {
  const page = new Content(841.89);
  shaped.slice(i, i + 50).forEach(([font, run], row) => page.text(doc.font(font), 10.5, 56, 70 + row * 15, run, [0.1, 0.1, 0.1]));
  doc.addPage(page, 595.276);
}
const bytes = doc.finish();
console.log(`write:        ${ms(at)}  (${doc.pageCount} pages, ${(bytes.length / 1e6).toFixed(1)} MB)`);
if (out) writeFileSync(out, bytes);
