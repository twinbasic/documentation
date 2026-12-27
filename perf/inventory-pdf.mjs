// What is in a PDF of the book: its catalog, its objects by type, where its bytes are,
// its fonts by family, its structure elements, annotations and images.
//   node --max-old-space-size=8192 perf/inventory-pdf.mjs docs/_site-pdf/twinBASIC-Book-1.pdf
import { readFileSync } from "node:fs";
import { PDFDict, PDFDocument, PDFName, PDFRawStream, PDFStream, ParseSpeeds } from "pdf-lib";

const bytes = readFileSync(process.argv[2]);
const t0 = Date.now();
const doc = await PDFDocument.load(bytes, { parseSpeed: ParseSpeeds.Fastest, updateMetadata: false });
console.log(`loaded ${(bytes.length / 1e6).toFixed(1)} MB in ${((Date.now() - t0) / 1000).toFixed(1)} s; ${doc.getPageCount()} pages`);

const bump = (map, key, n = 1) => map.set(key, (map.get(key) ?? 0) + n);
const show = (title, map, n = 40) => {
  console.log(`\n## ${title}`);
  for (const [k, v] of [...map].sort((a, b) => b[1] - a[1]).slice(0, n)) console.log(`${String(v).padStart(12)}  ${k}`);
};
const name = (d, k) => {
  const v = d.get(PDFName.of(k));
  return v instanceof PDFName ? v.asString() : v === undefined ? "" : v.constructor.name;
};

console.log("\n## catalog keys");
console.log("  " + doc.catalog.keys().map((k) => k.asString()).join(" "));
const markInfo = doc.catalog.lookup(PDFName.of("MarkInfo"));
if (markInfo) console.log("  MarkInfo: " + markInfo.toString());

const types = new Map();
const streamBytes = new Map();
const streamCount = new Map();
const fonts = new Map();
const structTypes = new Map();
const annotKinds = new Map();
const imageKinds = new Map();
let objects = 0;
for (const [, obj] of doc.context.enumerateIndirectObjects()) {
  objects++;
  const dict = obj instanceof PDFDict ? obj : obj instanceof PDFStream ? obj.dict : null;
  if (!dict) {
    bump(types, obj.constructor.name);
    continue;
  }
  const type = name(dict, "Type");
  const subtype = name(dict, "Subtype");
  const s = name(dict, "S");
  let kind = `${type || "-"} ${subtype || ""}`.trim();
  if (type === "/StructElem" || (!type && s && dict.has(PDFName.of("P")) && dict.has(PDFName.of("K")))) {
    kind = "/StructElem";
    bump(structTypes, s);
  }
  if (type === "/Annot" || subtype === "/Link") bump(annotKinds, subtype + (dict.has(PDFName.of("A")) ? " +A" : "") + (dict.has(PDFName.of("Dest")) ? " +Dest" : ""));
  if (type === "/Font" || type === "/FontDescriptor") {
    bump(fonts, `${type} ${subtype} ${name(dict, "BaseFont") || name(dict, "FontName")}`);
  }
  bump(types, kind);
  if (obj instanceof PDFRawStream) {
    let cat = kind;
    if (subtype === "/Image") {
      cat = "/XObject /Image";
      bump(imageKinds, `${name(dict, "Filter")} ${name(dict, "ColorSpace")} ${dict.has(PDFName.of("SMask")) ? "+SMask" : ""}`);
    } else if (dict.has(PDFName.of("Length1")) || subtype === "/CIDFontType0C" || subtype === "/OpenType" || subtype === "/Type1C") cat = "font program";
    else if (kind === "-") cat = "untyped stream (page contents, CMaps, ...)";
    bump(streamBytes, cat, obj.contents.length);
    bump(streamCount, cat);
  }
}
console.log(`\n${objects} indirect objects`);
show("objects by /Type /Subtype", types);
show("stream bytes (as stored) by kind", streamBytes);
show("stream count by kind", streamCount);
const families = new Map();
for (const [k, n] of fonts) bump(families, k.replace(/\/[A-Z]{6}\+/, ""), n);
show("fonts by family (subset prefix dropped)", families, 200);
show("structure element types", structTypes);
show("annotations", annotKinds);
show("images", imageKinds);

const dests = doc.catalog.lookup(PDFName.of("Dests"));
if (dests instanceof PDFDict) console.log(`\n/Dests dict with ${dests.keys().length} names`);
const names = doc.catalog.lookup(PDFName.of("Names"));
if (names) console.log(`/Names present: ${names.keys().map((k) => k.asString()).join(" ")}`);
const info = doc.context.lookup(doc.context.trailerInfo.Info);
if (info) console.log("\nInfo: " + info.toString().slice(0, 600));
