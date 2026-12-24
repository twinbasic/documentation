// What the book's pictures and fonts use: the SVG vocabulary of its pictures (their filters
// and the pictures nested in them included), the kinds of its PNGs, and the tables of its
// font files. Run build.bat first, then:
//   node perf/inventory-assets.mjs docs/_site-pdf
import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { parseDocument } from "htmlparser2";

const root = process.argv[2];
const bump = (map, key, n = 1) => map.set(key, (map.get(key) ?? 0) + n);
const top = (map) => [...map].sort((a, b) => b[1] - a[1]);
const show = (title, map) => {
  console.log(`\n## ${title}`);
  for (const [k, v] of top(map)) console.log(`${String(v).padStart(8)}  ${k}`);
};

const files = [];
const walkDir = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walkDir(p);
    else files.push(p);
  }
};
walkDir(root);

const byExt = new Map();
const bytesByExt = new Map();
for (const f of files) {
  const ext = extname(f).toLowerCase();
  bump(byExt, ext);
  bump(bytesByExt, ext, statSync(f).size);
}
show("files by extension", byExt);
show("bytes by extension", bytesByExt);

// ---- SVG pictures -------------------------------------------------------
const svgTags = new Map();
const svgAttrs = new Map();
const svgFilesWith = new Map();
const styleProps = new Map();
const fontFamilies = new Map();
const hrefKinds = new Map();
const filterUse = new Map();
const filesWithChain = new Map();
const blendUse = new Map();
const nestedDistinct = new Set();
let nestedBytes = 0;
let svgCount = 0;
let svgBytes = 0;
let biggest = [0, ""];
for (const f of files.filter((f) => f.toLowerCase().endsWith(".svg"))) {
  const src = readFileSync(f, "utf8");
  svgCount++;
  svgBytes += src.length;
  if (src.length > biggest[0]) biggest = [src.length, f];
  const doc = parseDocument(src, { xmlMode: true });
  const seen = new Set();
  const walk = (n) => {
    if (n.type === "tag" || n.type === "style" || n.type === "script") {
      bump(svgTags, n.name);
      seen.add(n.name);
      for (const [a, v] of Object.entries(n.attribs)) {
        bump(svgAttrs, `${n.name}@${a}`);
        if (a === "style") for (const d of v.split(";")) if (d.trim()) bump(styleProps, d.split(":")[0].trim());
        if (a === "font-family") bump(fontFamilies, v);
        if (a === "href" || a === "xlink:href") bump(hrefKinds, v.startsWith("data:") ? v.slice(0, v.indexOf(",")) : v.startsWith("#") ? "#fragment" : "other");
      }
      if (n.name === "style") {
        seen.add("<style> element");
      }
    }
    for (const c of n.children ?? []) walk(c);
  };
  walk(doc);
  for (const s of seen) bump(svgFilesWith, s);

  // Each filter as its chain of primitives, then who uses it.
  const chains = new Map();
  const collectFilters = (n) => {
    if (n.type === "tag" && n.name === "filter") {
      chains.set(
        n.attribs.id,
        n.children
          .filter((c) => c.type === "tag")
          .map((c) => c.name)
          .join(" > "),
      );
    }
    for (const c of n.children ?? []) collectFilters(c);
  };
  collectFilters(doc);
  const holds = (n, name) => (n.children ?? []).some((c) => c.type === "tag" && (c.name === name || holds(c, name)));
  const fileChains = new Set();
  const usage = (n) => {
    if (n.type === "tag") {
      const id = n.attribs.filter?.match(/#([^)]+)/)?.[1];
      if (id) {
        const chain = chains.get(id) ?? "(undefined filter)";
        const what = n.name === "g" ? `g holding ${["text", "image", "use"].filter((k) => holds(n, k)).join("+") || "shapes only"}` : n.name;
        bump(filterUse, `${chain}   on ${what}`);
        fileChains.add(chain);
      }
      if (/mix-blend-mode/.test(n.attribs.style ?? "")) {
        bump(blendUse, `${n.attribs.style.match(/mix-blend-mode:\s*([a-z-]+)/)[1]} on ${n.name}`);
      }
      const href = n.attribs.href ?? n.attribs["xlink:href"];
      if (href?.startsWith("data:image/svg+xml")) {
        const comma = href.indexOf(",");
        const body = href.slice(comma + 1);
        const inner = href.slice(0, comma).includes("base64")
          ? Buffer.from(body, "base64").toString("utf8")
          : decodeURIComponent(body);
        nestedBytes += inner.length;
        nestedDistinct.add(inner);
      }
    }
    for (const c of n.children ?? []) usage(c);
  };
  usage(doc);
  for (const c of fileChains) bump(filesWithChain, c);
}

// The SVG pictures nested in the pictures as data: URIs, each distinct one once.
const nestedTags = new Map();
const nestedFilesWith = new Map();
for (const src of nestedDistinct) {
  const seen = new Set();
  const walk = (n) => {
    if (n.type === "tag" || n.type === "style" || n.type === "script") {
      bump(nestedTags, n.name);
      seen.add(n.name);
      for (const a of Object.keys(n.attribs)) if (["filter", "mask", "clip-path", "transform", "style", "class"].includes(a)) seen.add(`@${a}`);
    }
    for (const c of n.children ?? []) walk(c);
  };
  walk(parseDocument(src, { xmlMode: true }));
  for (const s of seen) bump(nestedFilesWith, s);
}
console.log(`\n# ${svgCount} svg files, ${(svgBytes / 1e6).toFixed(1)} MB as text; biggest ${(biggest[0] / 1e6).toFixed(2)} MB ${biggest[1]}`);
show("svg files containing tag", svgFilesWith);
show("svg tags (all files)", svgTags);
show("svg attributes (all files)", svgAttrs);
show("svg style= properties", styleProps);
show("svg font-family values", fontFamilies);
show("svg href kinds", hrefKinds);
show("filter chains, by the element that uses them (uses)", filterUse);
show("filter chains (files)", filesWithChain);
show("mix-blend-mode (uses)", blendUse);
console.log(`\n# nested svg pictures: ${nestedDistinct.size} distinct, ${(nestedBytes / 1e6).toFixed(1)} MB over all uses`);
show("nested svg pictures containing (distinct pictures)", nestedFilesWith);
show("nested svg tags (distinct pictures)", nestedTags);

// ---- PNG pictures -------------------------------------------------------
const pngKinds = new Map();
let pngBytes = 0;
for (const f of files.filter((f) => f.toLowerCase().endsWith(".png"))) {
  const b = readFileSync(f);
  pngBytes += b.length;
  const colorType = b[25];
  const depth = b[24];
  const interlace = b[28];
  const names = { 0: "gray", 2: "rgb", 3: "palette", 4: "gray+alpha", 6: "rgba" };
  bump(pngKinds, `${names[colorType]} ${depth}-bit${interlace ? " interlaced" : ""}`);
}
console.log(`\n# png: ${(pngBytes / 1e6).toFixed(1)} MB`);
show("png kinds", pngKinds);

// ---- Fonts (WOFF2 table directory) -------------------------------------
const KNOWN = ["cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca", "prep", "CFF ", "VORG", "EBDT", "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea", "vmtx", "BASE", "GDEF", "GPOS", "GSUB", "EBSC", "JSTF", "MATH", "CBDT", "CBLC", "COLR", "CPAL", "SVG ", "sbix", "acnt", "avar", "bdat", "bloc", "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar", "gvar", "hsty", "just", "lcar", "mort", "morx", "opbd", "prop", "trak", "Zapf", "Silf", "Glat", "Gloc", "Feat", "Sill"];
const base128 = (b, pos) => {
  let v = 0;
  for (let i = 0; i < 5; i++) {
    const c = b[pos.i++];
    v = (v << 7) | (c & 0x7f);
    if (!(c & 0x80)) return v;
  }
  throw new Error("bad base128");
};
console.log("\n## fonts");
for (const f of files.filter((f) => f.toLowerCase().endsWith(".woff2"))) {
  const b = readFileSync(f);
  const numTables = b.readUInt16BE(12);
  const pos = { i: 48 };
  const tables = [];
  for (let t = 0; t < numTables; t++) {
    const flags = b[pos.i++];
    let tag;
    if ((flags & 0x3f) === 0x3f) {
      tag = b.toString("latin1", pos.i, pos.i + 4);
      pos.i += 4;
    } else tag = KNOWN[flags & 0x3f];
    const origLength = base128(b, pos);
    const transform = flags >> 6;
    if ((tag === "glyf" || tag === "loca") ? transform === 0 : transform !== 0) base128(b, pos);
    tables.push(`${tag.trim()}:${origLength}`);
  }
  console.log(`${(b.length / 1024).toFixed(0).padStart(6)} KB  ${f.split(/[\\/]/).pop()}\n          ${tables.join(" ")}`);
}
