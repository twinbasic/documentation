// Reads book.html with the typesetter's reader and says what it found: how long it took,
// how many of each kind of section, block and inline it holds, or every construct the
// reader has no rule for.
//   node perf/read-book.mjs docs/_site-pdf/book.html
import { readFileSync } from "node:fs";
import { BookReadError, readBook } from "../book/typeset/read.mjs";

const input = process.argv[2];
if (!input) {
  console.error("usage: node perf/read-book.mjs <book.html>");
  process.exit(2);
}
const html = readFileSync(input, "utf8");
const started = performance.now();
let book;
try {
  book = readBook(html);
} catch (e) {
  if (!(e instanceof BookReadError)) throw e;
  console.error(e.message);
  console.error(`\n${e.problems.length} in all`);
  process.exit(1);
}
const ms = performance.now() - started;

const counts = new Map();
const bump = (key) => counts.set(key, (counts.get(key) ?? 0) + 1);
let chars = 0;
const inlines = (list) => {
  for (const n of list) {
    bump(`inline ${n.type}`);
    if (n.type === "text" || n.type === "code") chars += n.text.length;
    if (n.children) inlines(n.children);
  }
};
const blocks = (list) => {
  for (const b of list) {
    bump(`block ${b.type}${b.implicit ? " (implicit)" : ""}`);
    if (b.inlines) inlines(b.inlines);
    if (b.blocks) blocks(b.blocks);
    if (b.type === "addin") inlines(b.title);
    for (const item of b.items ?? []) blocks(item.blocks);
    for (const e of b.entries ?? []) e.term ? inlines(e.inlines) : blocks(e.blocks);
    for (const row of [...(b.head ?? []), ...(b.body ?? [])]) for (const cell of row.cells) inlines(cell.inlines);
    for (const line of b.lines ?? []) for (const t of line) chars += t.text.length;
  }
};
for (const s of book.sections) {
  bump(`section ${s.type}${s.type === "page" ? `, ${s.role}` : ""}`);
  if (s.blocks) blocks(s.blocks);
}
console.log(`read ${(html.length / 1e6).toFixed(1)} MB in ${ms.toFixed(0)} ms: "${book.title}" (${book.lang}), ${chars} characters of text and code`);
for (const [key, n] of [...counts].sort((a, b) => (a[0] < b[0] ? -1 : 1))) console.log(`${String(n).padStart(8)}  ${key}`);
