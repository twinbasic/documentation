// What the book's SVG pictures (the screenshots drawn as SVG) ask of something that
// draws them: the forms their attributes take, their style rules, their filters by what
// each is on, and their embedded fonts, each of which is unpacked and read as the
// typesetter reads a font. perf/inventory-assets.mjs counts the tags and attributes; this
// looks inside them. Run build.bat first, then:
//   node perf/inventory-pictures.mjs docs/_site-pdf [--fonts-to <dir>]
// --fonts-to writes each distinct font as <sha1>.woff2, and unpacked as <sha1>.ttf, for
// perf/check-woff2.py to compare with what fontTools unpacks.
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseDocument } from "htmlparser2";
import { Font } from "../book/typeset/font.mjs";
import { woff2Directory, woff2ToSfnt } from "../book/typeset/woff2.mjs";

const args = process.argv.slice(2);
const root = args[0];
const fontsTo = args.includes("--fonts-to") ? args[args.indexOf("--fonts-to") + 1] : null;
if (!root) {
  console.error("usage: node perf/inventory-pictures.mjs <site-pdf-dir> [--fonts-to <dir>]");
  process.exit(2);
}

const bump = (map, key, n = 1) => map.set(key, (map.get(key) ?? 0) + n);
const show = (title, map, most = 60) => {
  console.log(`\n## ${title}`);
  const rows = [...map].sort((a, b) => b[1] - a[1]);
  for (const [k, v] of rows.slice(0, most)) console.log(`${String(v).padStart(8)}  ${k}`);
  if (rows.length > most) console.log(`          ... and ${rows.length - most} more`);
};

const files = [];
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) walk(join(dir, e.name));
    else if (e.name.endsWith(".svg")) files.push(join(dir, e.name));
  }
};
walk(root);

// A value with its numbers written #, so that values of one form count together.
const form = (v) =>
  v
    .trim()
    .replace(/-?\d*\.?\d+(e-?\d+)?/g, "#")
    .replace(/(# ?,? ?){3,}/g, "#... ");
const elements = (node) => (node.children ?? []).filter((c) => c.type === "tag" || c.type === "style");

const tallies = {
  transforms: new Map(),
  paints: new Map(),
  styleProps: new Map(),
  rules: new Map(),
  ruleProps: new Map(),
  textForms: new Map(),
  textKids: new Map(),
  nestedSvg: new Map(),
  useTargets: new Map(),
  hrefOther: new Map(),
  filters: new Map(),
  funcs: new Map(),
  matrices: new Map(),
  blurs: new Map(),
  masks: new Map(),
  gradients: new Map(),
  clips: new Map(),
  blends: new Map(),
  rootForms: new Map(),
  strokes: new Map(),
  fontFamilies: new Map(),
  fontTables: new Map(),
  fontFaults: new Map(),
  fontNames: new Map(),
  fontLayout: new Map(),
  missingFaces: new Map(),
};
const fonts = new Map();
let pictures = 0;
let fontUses = 0;
let fontBytes = 0;

const PAINTED = ["fill", "stroke", "stop-color", "flood-color", "color"];

function readFont(base64, file) {
  const packed = Buffer.from(base64, "base64");
  const sha = createHash("sha1").update(packed).digest("hex");
  fontUses++;
  if (fonts.has(sha)) return;
  fontBytes += packed.length;
  const entry = { file, packed: packed.length };
  fonts.set(sha, entry);
  try {
    const listed = woff2Directory(packed).tables;
    bump(
      tallies.fontTables,
      listed
        .map((t) => t.tag.trim())
        .sort()
        .join(" "),
    );
    const sfnt = woff2ToSfnt(packed);
    entry.sfnt = sfnt.length;
    if (fontsTo) {
      writeFileSync(join(fontsTo, `${sha}.woff2`), packed);
      writeFileSync(join(fontsTo, `${sha}.ttf`), sfnt);
    }
    const font = new Font(sfnt);
    bump(tallies.fontNames, font.psName);
    const layout = font.describeLayout();
    bump(
      tallies.fontLayout,
      `GSUB ${Object.keys(layout.GSUB).sort().join(",") || "-"}; GPOS ${Object.keys(layout.GPOS).sort().join(",") || "-"}`,
    );
  } catch (e) {
    bump(tallies.fontFaults, e.message);
  }
}

function visit(node, ctx) {
  const a = node.attribs ?? {};
  if (a.transform) bump(tallies.transforms, `${node.name}: ${form(a.transform)}`);
  for (const p of PAINTED) if (a[p] != null) bump(tallies.paints, `${p}=${form(a[p])}`);
  if (a.style)
    for (const decl of a.style.split(";")) {
      const [prop, ...rest] = decl.split(":");
      if (prop.trim()) bump(tallies.styleProps, `${node.name} style ${prop.trim()}: ${form(rest.join(":"))}`);
    }
  for (const p of ["stroke-dasharray", "stroke-linecap", "stroke-linejoin", "shape-rendering"])
    if (a[p] != null) bump(tallies.strokes, `${node.name} ${p}=${form(a[p])}`);

  if (node.name === "style") {
    const css = node.children.map((c) => c.data ?? "").join("");
    for (const m of css.matchAll(/@font-face\{[^}]*?src:url\(data:font\/woff2;base64,([^)]*)\)[^}]*\}/g))
      readFont(m[1], ctx.file);
    const rest = css.replace(/@font-face\{[^}]*\}/g, "");
    if (/@font-face/.test(rest)) bump(tallies.rules, "@font-face of another form");
    for (const m of rest.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
      bump(tallies.rules, `${ctx.nested ? "nested " : ""}${form(m[1]).replace(/t#/, "t#")}`);
      for (const decl of m[2].split(";")) {
        const [prop, ...value] = decl.split(":");
        if (!prop.trim()) continue;
        const p = prop.trim();
        if (p === "font-family") {
          bump(tallies.fontFamilies, form(value.join(":")).replace(/f#/g, "f#"));
          const defined = new Set([...css.matchAll(/font-family:"(f\d+)";src/g)].map((x) => x[1]));
          const named = [...value.join(":").matchAll(/"(f\d+)"/g)].map((x) => x[1]);
          bump(tallies.missingFaces, named.every((n) => defined.has(n)) ? "every face named is in the file" : "a face named is not in the file");
        } else bump(tallies.ruleProps, `${ctx.nested ? "nested " : ""}${p}: ${form(value.join(":"))}`);
      }
    }
    return;
  }
  if (node.name === "svg") {
    const keys = Object.keys(a)
      .filter((k) => !k.startsWith("xmlns"))
      .sort()
      .join(" ");
    if (ctx.depth === 0) bump(tallies.rootForms, keys);
    else bump(tallies.nestedSvg, `${keys}${a.overflow ? ` (overflow ${a.overflow})` : ""}${a.viewBox ? ` viewBox ${form(a.viewBox)}` : ""}`);
  }
  if (node.name === "text") {
    const keys = Object.keys(a).sort().join(" ");
    bump(tallies.textForms, keys);
    const kids = node.children.map((c) => (c.type === "text" ? "text" : c.name)).join(",");
    bump(tallies.textKids, kids || "(empty)");
  }
  if (node.name === "use") {
    const target = ctx.ids.get((a.href ?? a["xlink:href"] ?? "").slice(1));
    const kids = target ? elements(target).map((c) => c.name) : [];
    const inside = target?.name === "g" ? ` holding ${[...new Set(kids)].join(",")}` : "";
    const filter = target?.attribs.filter ? " filtered" : "";
    bump(tallies.useTargets, target ? `${target.name}${filter}${inside}` : "nothing");
  }
  if (node.name === "image") {
    const href = a.href ?? a["xlink:href"] ?? "";
    if (!href.startsWith("data:")) bump(tallies.hrefOther, href.slice(0, 60));
  }
  if (a.filter) {
    const filter = ctx.ids.get(/url\(#([^)]+)\)/.exec(a.filter)?.[1]);
    const chain = filter ? elements(filter).map((c) => c.name) : ["?"];
    const kids = [...new Set(elements(node).map((c) => c.name))];
    // What a filtered group that holds a use draws: the kind of image the use names.
    let draws = "";
    if (node.name === "g" && kids.length === 1 && kids[0] === "use") {
      const target = ctx.ids.get((elements(node)[0].attribs.href ?? "").slice(1));
      const href = target?.attribs.href ?? "";
      draws = ` of ${target?.name === "image" ? (/^data:image\/([a-z+]+)/.exec(href)?.[1] ?? "?") : (target?.name ?? "?")}`;
    }
    bump(tallies.filters, `${node.name}${kids.length ? ` holding ${kids.join(",")}` : ""}${draws}: ${chain.join(" > ")}`);
    if (chain.includes("feGaussianBlur") && chain.length === 1) {
      const blur = elements(filter)[0].attribs.stdDeviation;
      const shape = node.name === "rect" ? `rect${a.rx ? " rounded" : ""}` : node.name;
      bump(tallies.blurs, `${shape} fill=${form(a.fill ?? "")} stroke=${a.stroke ? "yes" : "no"} blur ${blur}`);
    }
  }
  if (/^feFunc/.test(node.name)) bump(tallies.funcs, `${Object.keys(a).sort().join(" ")} type=${a.type}`);
  if (node.name === "feColorMatrix") bump(tallies.matrices, `type=${a.type} values=${form(a.values ?? "")}`);
  if (node.name === "feFlood" || node.name === "feComposite" || node.name === "feOffset")
    bump(tallies.matrices, `${node.name} ${Object.entries(a).map(([k, v]) => `${k}=${form(v)}`).join(" ")}`);
  if (node.name === "mask")
    bump(
      tallies.masks,
      `${Object.entries(a)
        .filter(([k]) => k !== "id")
        .map(([k, v]) => `${k}=${form(v)}`)
        .join(" ")} holding ${elements(node)
        .map((c) => c.name + (c.attribs.filter ? "(filtered)" : ""))
        .join(",")}`,
    );
  if (node.name === "linearGradient" || node.name === "radialGradient")
    bump(
      tallies.gradients,
      `${ctx.nested ? "nested " : ""}${node.name} ${Object.keys(a)
        .filter((k) => k !== "id")
        .sort()
        .join(" ")}${a.gradientUnits ? ` units=${a.gradientUnits}` : ""}${a.spreadMethod ? ` spread=${a.spreadMethod}` : ""}`,
    );
  if (node.name === "clipPath")
    bump(
      tallies.clips,
      `${ctx.nested ? "nested " : ""}holding ${elements(node)
        .map((c) => c.name + (c.attribs["clip-rule"] ? "(clip-rule)" : "") + (c.attribs.transform ? "(transform)" : ""))
        .join(",")}`,
    );
  if (a["clip-path"]) bump(tallies.clips, `on ${node.name}`);
  if (a.mask) bump(tallies.masks, `on ${node.name}`);
  if (a.opacity != null) bump(tallies.blends, `opacity on ${node.name}`);
  if (/mix-blend-mode/.test(a.style ?? ""))
    bump(tallies.blends, `${form(a.style)} on ${node.name} holding ${[...new Set(elements(node).map((c) => c.name))].join(",")}`);

  for (const child of elements(node)) visit(child, { ...ctx, depth: ctx.depth + 1 });
}

function idsOf(node, ids = new Map()) {
  if (node.attribs?.id) ids.set(node.attribs.id, node);
  for (const child of node.children ?? []) idsOf(child, ids);
  return ids;
}

if (fontsTo) mkdirSync(fontsTo, { recursive: true });
const nestedSeen = new Set();
for (const file of files) {
  const source = readFileSync(file, "utf8");
  const doc = parseDocument(source, { xmlMode: true });
  const svg = doc.children.find((c) => c.name === "svg");
  // A picture says what part of the page it shows; a diagram does not.
  if (!svg?.attribs["data-clip"]) continue;
  pictures++;
  visit(svg, { file, depth: 0, nested: false, ids: idsOf(svg) });
  // The pictures a picture holds as SVG of their own.
  for (const m of source.matchAll(/href="data:image\/svg\+xml,([^"]*)"/g)) {
    const text = m[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
    let inner = text;
    try {
      inner = decodeURIComponent(text);
    } catch {
      // Written as it is, with only the characters XML needs escaped.
    }
    if (nestedSeen.has(inner)) continue;
    nestedSeen.add(inner);
    const innerDoc = parseDocument(inner, { xmlMode: true });
    const innerSvg = innerDoc.children.find((c) => c.name === "svg");
    if (!innerSvg) {
      bump(tallies.fontFaults, "a nested picture that is not read as SVG");
      continue;
    }
    visit(innerSvg, { file, depth: 1, nested: true, ids: idsOf(innerSvg) });
  }
}

console.log(`# ${pictures} pictures of ${files.length} svg files; ${nestedSeen.size} distinct pictures nested in them`);
console.log(
  `# fonts: ${fontUses} embedded, ${fonts.size} distinct, ${(fontBytes / 1e6).toFixed(2)} MB packed, ` +
    `${([...fonts.values()].reduce((n, f) => n + (f.sfnt ?? 0), 0) / 1e6).toFixed(2)} MB unpacked`,
);
show("fonts: the tables of each distinct font", tallies.fontTables);
show("fonts: what could not be read (distinct fonts)", tallies.fontFaults);
show("fonts: names (distinct fonts)", tallies.fontNames);
show("fonts: layout features for Latin (distinct fonts)", tallies.fontLayout);
show("font-family of a text class", tallies.fontFamilies);
show("text classes whose faces are all in the file", tallies.missingFaces);
show("the root svg's attributes", tallies.rootForms);
show("a nested svg element's attributes", tallies.nestedSvg);
show("style rules (selectors)", tallies.rules);
show("style rules (declarations other than font-family)", tallies.ruleProps);
show("style= declarations", tallies.styleProps);
show("transforms", tallies.transforms);
show("paints", tallies.paints);
show("strokes", tallies.strokes);
show("text: attributes", tallies.textForms);
show("text: children", tallies.textKids);
show("use: what it names", tallies.useTargets);
show("image addresses that are not data:", tallies.hrefOther);
show("filters, by what they are on", tallies.filters);
show("blurs", tallies.blurs);
show("colour functions", tallies.funcs);
show("colour matrices and the shadow's steps", tallies.matrices);
show("masks", tallies.masks);
show("gradients", tallies.gradients);
show("clips", tallies.clips);
show("opacity and blending", tallies.blends);
