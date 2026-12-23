// What the assembled book uses: its tags, classes, attributes, inline styles, what its
// tables, lists and code blocks hold, and the characters of its text. This is the whole
// vocabulary a layout engine for the book has to know. Run build.bat first, then:
//   node perf/inventory-book.mjs docs/_site-pdf/book.html
import { readFileSync } from "node:fs";
import { parseDocument } from "htmlparser2";

const html = readFileSync(process.argv[2], "utf8");
const doc = parseDocument(html, { recognizeSelfClosing: false });

const bump = (map, key, n = 1) => map.set(key, (map.get(key) ?? 0) + n);
const top = (map, n = 1e9) => [...map].sort((a, b) => b[1] - a[1]).slice(0, n);
const show = (title, map, n) => {
  console.log(`\n## ${title}`);
  for (const [k, v] of top(map, n)) console.log(`${String(v).padStart(8)}  ${k}`);
};

const tags = new Map();
const svgTags = new Map();
const svgAttrs = new Map();
const classes = new Map();
const attrs = new Map();
const styles = new Map();
const childOf = new Map(); // "parent > child" for block containers
const imgExt = new Map();
const imgAttrs = new Map();
const codepoints = new Map();
const codepointsCode = new Map();
const linkKinds = new Map();
const tableCols = new Map();
const tableRows = new Map();
const cellBlocks = new Map();
const olAttrs = new Map();
const preLang = new Map();

const BLOCK_PARENTS = new Set(["td", "th", "li", "dd", "dt", "blockquote", "summary", "details", "figure"]);
let maxListDepth = 0;
let maxTableDepth = 0;
let maxBlockquoteDepth = 0;
let preCount = 0;
let preLines = 0;
let preMaxLine = 0;
let preLongLines = 0; // > 88 columns
let preMaxLines = 0;
let ids = 0;
let textChars = 0;
let svgRoots = 0;
const svgRootParents = new Map();
const tablesWide = [];
let maxCellChars = 0;

const text = (node) => {
  if (node.type === "text") return node.data;
  if (!node.children) return "";
  let s = "";
  for (const c of node.children) s += text(c);
  return s;
};

function walk(node, ctx) {
  if (node.type === "text") {
    textChars += node.data.length;
    const target = ctx.inCode ? codepointsCode : codepoints;
    for (const ch of node.data) {
      const cp = ch.codePointAt(0);
      if (cp > 0x7e) bump(target, cp);
    }
    return;
  }
  if (node.type !== "tag" && node.type !== "script" && node.type !== "style" && node.type !== "root") return;
  let next = ctx;
  if (node.type !== "root") {
    const name = node.name;
    if (ctx.inSvg || name === "svg") {
      bump(svgTags, name);
      for (const a of Object.keys(node.attribs)) bump(svgAttrs, `${name}@${a}`);
      if (name === "svg" && !ctx.inSvg) {
        svgRoots++;
        const p = node.parent;
        bump(svgRootParents, `${p?.name ?? "?"}.${p?.attribs?.class ?? ""}`);
      }
      next = { ...ctx, inSvg: true };
    } else {
      bump(tags, name);
      for (const [a, v] of Object.entries(node.attribs)) {
        if (a === "class") {
          for (const c of v.split(/\s+/).filter(Boolean)) bump(classes, c);
        } else if (a === "style") {
          bump(styles, v.replace(/\d+(\.\d+)?/g, "N"));
        } else if (a === "id") {
          ids++;
        } else {
          bump(attrs, `${name}@${a}`);
        }
      }
      const parent = node.parent?.name;
      if (parent && BLOCK_PARENTS.has(parent)) bump(childOf, `${parent} > ${name}`);
      if (name === "img") {
        const src = node.attribs.src ?? "";
        bump(imgExt, src.startsWith("data:") ? "data:" : (src.match(/\.([a-z0-9]+)(?:[?#].*)?$/i)?.[1] ?? "?"));
        for (const a of Object.keys(node.attribs)) bump(imgAttrs, a);
      }
      if (name === "a") {
        const href = node.attribs.href;
        bump(linkKinds, href == null ? "no href" : href.startsWith("#") ? "#internal" : href.split(":")[0] + ":");
      }
      if (name === "ol") for (const a of Object.keys(node.attribs)) bump(olAttrs, a);
      if (name === "ul" || name === "ol") {
        next = { ...next, listDepth: ctx.listDepth + 1 };
        maxListDepth = Math.max(maxListDepth, next.listDepth);
      }
      if (name === "blockquote") {
        next = { ...next, bqDepth: ctx.bqDepth + 1 };
        maxBlockquoteDepth = Math.max(maxBlockquoteDepth, next.bqDepth);
      }
      if (name === "table") {
        next = { ...next, tableDepth: ctx.tableDepth + 1 };
        maxTableDepth = Math.max(maxTableDepth, next.tableDepth);
        const rows = [];
        const collect = (n) => {
          for (const c of n.children ?? []) {
            if (c.name === "tr") rows.push(c);
            else if (c.name !== "table") collect(c);
          }
        };
        collect(node);
        const cols = Math.max(0, ...rows.map((r) => r.children.filter((c) => c.name === "td" || c.name === "th").length));
        bump(tableCols, cols);
        bump(tableRows, rows.length >= 200 ? "200+" : rows.length >= 50 ? "50-199" : rows.length >= 20 ? "20-49" : "<20");
        if (cols >= 6) tablesWide.push(`${cols} cols x ${rows.length} rows: ${text(rows[0]).replace(/\s+/g, " ").slice(0, 80)}`);
        for (const r of rows) {
          for (const c of r.children) {
            if (c.name !== "td" && c.name !== "th") continue;
            maxCellChars = Math.max(maxCellChars, text(c).length);
            const kinds = new Set();
            const scan = (n) => {
              for (const k of n.children ?? []) {
                if (k.type !== "tag") continue;
                if (["pre", "ul", "ol", "p", "img", "table", "div", "br", "blockquote", "dl", "svg"].includes(k.name)) kinds.add(k.name);
                scan(k);
              }
            };
            scan(c);
            for (const k of kinds) bump(cellBlocks, k);
          }
        }
      }
      if (name === "pre") {
        preCount++;
        const t = text(node);
        const lines = t.replace(/\n$/, "").split("\n");
        preLines += lines.length;
        preMaxLines = Math.max(preMaxLines, lines.length);
        for (const l of lines) {
          const cols = l.replace(/\t/g, "   ").length;
          preMaxLine = Math.max(preMaxLine, cols);
          if (cols > 88) preLongLines++;
        }
        const wrap = node.parent?.parent;
        bump(preLang, (wrap?.attribs?.class ?? node.attribs.class ?? "(plain)").replace(/\s+/g, " "));
      }
      if (name === "pre" || name === "code" || name === "kbd" || name === "samp") next = { ...next, inCode: true };
    }
  }
  for (const c of node.children ?? []) walk(c, next);
}

walk(doc, { inSvg: false, inCode: false, listDepth: 0, tableDepth: 0, bqDepth: 0 });

// --grammar prints, instead of the rest, which element holds which: each element as its tag
// and classes (a syntax class as c*, a code block's language as language-*), with the kinds
// of its children and how many of each. What is inside an <svg> is left out.
if (process.argv.includes("--grammar")) {
  const sig = (node) => {
    if (node.type === "text") return node.data.trim() ? "#text" : null;
    if (node.type !== "tag" && node.type !== "script" && node.type !== "style") return null;
    const cls = (node.attribs.class ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .map((c) => (/^c\d+$/.test(c) ? "c*" : c.startsWith("language-") ? "language-*" : c))
      .sort();
    return [node.name, ...new Set(cls)].join(".");
  };
  const grammar = new Map();
  const count = new Map();
  const visit = (node) => {
    const parent = node.type === "root" ? "#root" : sig(node);
    if (node.type !== "root") bump(count, parent);
    if (node.name === "svg") return;
    const kids = (grammar.get(parent) ?? grammar.set(parent, new Map()).get(parent));
    for (const c of node.children ?? []) {
      const s = sig(c);
      if (!s) continue;
      bump(kids, s);
      if (c.type !== "text") visit(c);
    }
  };
  visit(doc);
  for (const [parent, kids] of [...grammar].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    console.log(`\n${parent}  (${count.get(parent) ?? 1})`);
    for (const [k, n] of top(kids)) console.log(`${String(n).padStart(9)}  ${k}`);
  }
  process.exit(0);
}

console.log(`book.html: ${(html.length / 1e6).toFixed(2)} MB, ${textChars} text chars, ${ids} ids`);
show("HTML tags", tags);
show("classes (top 80)", classes, 80);
show("non-class attributes", attrs);
show("inline style values (numbers folded)", styles, 40);
show("children of block containers", childOf);
show("img extensions", imgExt);
show("img attributes", imgAttrs);
show("link kinds", linkKinds);
show("table column counts", tableCols);
show("table row counts", tableRows);
show("block kinds found inside table cells (cells)", cellBlocks);
show("ol attributes", olAttrs);
show("pre wrappers", preLang, 30);
console.log(`\nmax list depth ${maxListDepth}, max table depth ${maxTableDepth}, max blockquote depth ${maxBlockquoteDepth}`);
console.log(`max cell text ${maxCellChars} chars`);
console.log(`pre: ${preCount} blocks, ${preLines} lines, longest block ${preMaxLines} lines, longest line ${preMaxLine} cols, ${preLongLines} lines over 88 cols`);
console.log(`\n## wide tables (6+ columns): ${tablesWide.length}`);
for (const t of tablesWide.slice(0, 40)) console.log("  " + t);
console.log(`\n## inline SVG: ${svgRoots} roots`);
show("svg root parents", svgRootParents);
show("svg tags", svgTags);
show("svg attributes", svgAttrs, 80);

const blockName = (cp) => {
  const ranges = [
    [0x7f, 0xff, "Latin-1"], [0x100, 0x24f, "Latin Ext"], [0x250, 0x2ff, "IPA/modifiers"], [0x300, 0x36f, "Combining"],
    [0x370, 0x3ff, "Greek"], [0x400, 0x52f, "Cyrillic"], [0x590, 0x5ff, "Hebrew"], [0x600, 0x6ff, "Arabic"],
    [0x900, 0xdff, "Indic"], [0xe00, 0xe7f, "Thai"], [0x2000, 0x206f, "General Punctuation"], [0x2070, 0x209f, "Super/subscripts"],
    [0x20a0, 0x20cf, "Currency"], [0x2100, 0x214f, "Letterlike"], [0x2150, 0x218f, "Number forms"], [0x2190, 0x21ff, "Arrows"],
    [0x2200, 0x22ff, "Math operators"], [0x2300, 0x23ff, "Misc technical"], [0x2400, 0x24ff, "Control pictures/enclosed"],
    [0x2500, 0x257f, "Box drawing"], [0x2580, 0x259f, "Block elements"], [0x25a0, 0x25ff, "Geometric shapes"],
    [0x2600, 0x27bf, "Misc symbols/dingbats"], [0x27c0, 0x2bff, "Supplemental arrows/math"], [0x3000, 0x30ff, "CJK punct/kana"],
    [0x3400, 0x9fff, "CJK ideographs"], [0xac00, 0xd7af, "Hangul"], [0xe000, 0xf8ff, "Private use"], [0xfe00, 0xfe0f, "Variation selectors"],
    [0xff00, 0xffef, "Fullwidth"], [0x1f000, 0x1faff, "Emoji"],
  ];
  for (const [lo, hi, n] of ranges) if (cp >= lo && cp <= hi) return n;
  return "other";
};
for (const [title, map] of [["prose", codepoints], ["code", codepointsCode]]) {
  const byBlock = new Map();
  const distinct = new Map();
  for (const [cp, n] of map) {
    const b = blockName(cp);
    bump(byBlock, b, n);
    bump(distinct, b);
  }
  console.log(`\n## non-ASCII codepoints in ${title}, by block (occurrences / distinct)`);
  for (const [b, n] of top(byBlock)) console.log(`${String(n).padStart(8)} / ${String(distinct.get(b)).padStart(4)}  ${b}`);
  const rare = [...map].filter(([cp]) => !["Latin-1", "General Punctuation"].includes(blockName(cp))).sort((a, b) => b[1] - a[1]);
  console.log(`   outside Latin-1 and General Punctuation: ${rare.slice(0, 60).map(([cp, n]) => `U+${cp.toString(16).toUpperCase().padStart(4, "0")}x${n}`).join(" ")}`);
}
