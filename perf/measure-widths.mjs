// How wide Chromium sets the book's own text in each of the book's faces: the reference
// the typesetter's light shaper is compared with (perf/compare-widths.mjs). The strings
// are the book's distinct words, a sample of its lines of prose, and a sample of its
// lines of code. Each is measured at 1000px in the variable webfont at each weight the
// book uses, so a width is in thousandths of an em whatever the font's own units.
// Run build.bat first, then:
//   node perf/measure-widths.mjs docs/_site-pdf/book.html --out <widths.json>
//        [--words 25000] [--lines 2000] [--code 400]
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseDocument } from "htmlparser2";
import { LAUNCH_ARGS, withBrowser } from "../scripts/lib/browser.mjs";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : fallback;
};
const input = args[0];
const out = option("out", null);
if (!input || !out) {
  console.error("usage: node perf/measure-widths.mjs <book.html> --out <widths.json> [--words n] [--lines n] [--code n]");
  process.exit(2);
}
const maxWords = Number(option("words", 25000));
const maxLines = Number(option("lines", 2000));
const maxCode = Number(option("code", 400));

// The faces print.css sets text in (perf/census-faces.mjs lists them).
const FACES = {
  "Source Serif 4": { file: "source-serif-4-variable", normal: [400, 500, 600, 700], italic: [400, 600, 700] },
  Inter: { file: "inter-variable", normal: [400, 600, 700], italic: [400, 600, 700] },
  "Cascadia Mono": { file: "cascadia-mono-variable", normal: [400, 600, 700], italic: [400] },
};

// ---- the strings --------------------------------------------------------
const doc = parseDocument(readFileSync(input, "utf8"));
const wordCount = new Map();
const lines = [];
const code = [];
const CODE = new Set(["pre", "code", "kbd", "samp"]);
const SKIP = new Set(["button", "svg", "script", "style", "head"]);
const BLOCK = new Set(["p", "li", "td", "th", "dd", "dt", "h1", "h2", "h3", "h4", "h5", "h6"]);
const text = (node) => {
  if (node.type === "text") return node.data;
  if (node.name && SKIP.has(node.name)) return "";
  let s = "";
  for (const c of node.children ?? []) s += text(c);
  return s;
};
const walk = (node, inCode) => {
  if (node.type === "text") {
    if (!inCode) for (const w of node.data.split(/\s+/)) if (w) wordCount.set(w, (wordCount.get(w) ?? 0) + 1);
    return;
  }
  if (node.name && SKIP.has(node.name)) return;
  if (node.name === "pre") {
    for (const line of text(node).split("\n")) if (line.trim()) code.push(line.replace(/\t/g, "   "));
    return;
  }
  if (node.name && BLOCK.has(node.name)) {
    const line = text(node).replace(/\s+/g, " ").trim();
    if (line.length > 20) lines.push(line.slice(0, 100).trim());
  }
  for (const c of node.children ?? []) walk(c, inCode || CODE.has(node.name));
};
walk(doc, false);
const every = (list, n) => {
  const step = Math.max(1, Math.floor(list.length / n));
  return list.filter((_, i) => i % step === 0).slice(0, n);
};
const strings = {
  words: [...wordCount].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, maxWords).map(([w]) => w),
  lines: every([...new Set(lines)], maxLines),
  code: every([...new Set(code)], maxCode),
};
console.log(`${wordCount.size} distinct words in the book, measuring ${strings.words.length}; ${strings.lines.length} lines of prose; ${strings.code.length} lines of code`);

// ---- the page -----------------------------------------------------------
const fonts = resolve("docs/assets/fonts");
const faceRules = Object.entries(FACES)
  .flatMap(([family, f]) =>
    ["normal", "italic"].map(
      (style) =>
        `@font-face { font-family: "${family}"; font-style: ${style}; font-weight: 100 900; src: url("${pathToFileURL(join(fonts, `${f.file}${style === "italic" ? "-italic" : ""}.woff2`)).href}") format("woff2"); }`,
    ),
  )
  .join("\n");
const dir = mkdtempSync(join(tmpdir(), "tbdocs-widths-"));
const pagePath = join(dir, "measure.html");
writeFileSync(
  pagePath,
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><style>${faceRules}
#box { position: absolute; left: 0; top: 0; white-space: pre; font-size: 1000px; line-height: 1; }
#box span { display: block; width: max-content; }</style></head><body><div id="box"></div></body></html>`,
);

const widths = {};
try {
  await withBrowser(
    async (browser) => {
      const page = await browser.newPage();
      page.setDefaultTimeout(0);
      await page.goto(pathToFileURL(pagePath).href, { waitUntil: "load" });
      for (const [family, f] of Object.entries(FACES)) {
        for (const style of ["normal", "italic"]) {
          for (const weight of f[style]) {
            const key = `${family}|${style}|${weight}`;
            const mono = family === "Cascadia Mono";
            const sets = mono ? ["code", "words"] : ["words", "lines"];
            widths[key] = {};
            for (const set of sets) {
              const list = mono && set === "words" ? strings.words.slice(0, 2000) : strings[set];
              const result = [];
              for (let at = 0; at < list.length; at += 2000) {
                const part = await page.evaluate(
                  async (family, style, weight, batch) => {
                    const box = document.getElementById("box");
                    box.style.fontFamily = `"${family}"`;
                    box.style.fontStyle = style;
                    box.style.fontWeight = String(weight);
                    const loaded = await document.fonts.load(`${style} ${weight} 1000px "${family}"`);
                    if (loaded.length !== 1 || loaded[0].status !== "loaded") throw new Error(`font not loaded: ${family} ${style} ${weight}`);
                    box.textContent = "";
                    const spans = batch.map((s) => {
                      const span = document.createElement("span");
                      span.textContent = s;
                      box.appendChild(span);
                      return span;
                    });
                    return spans.map((span) => span.getBoundingClientRect().width);
                  },
                  family,
                  style,
                  weight,
                  list.slice(at, at + 2000),
                );
                result.push(...part);
              }
              widths[key][set] = result;
            }
            console.log(`measured ${key}`);
          }
        }
      }
    },
    { args: [...LAUNCH_ARGS, "--allow-file-access-from-files"] },
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}

writeFileSync(out, JSON.stringify({ strings, widths }));
console.log(`wrote ${out}`);
