// Unit tests for the book's typesetter (book/typeset/): the font reader and its light
// shaper on the committed static fonts, PDF's value syntax, the PDF writer, whose file
// is checked by its own cross-reference stream and read back with pdf-lib, and the reader
// of book.html, on small books written here, and the layout: lines, rows, pages and the
// whole of a small book.
//   node --test test/typeset.test.mjs

import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "node:test";
import { brotliCompressSync, crc32, deflateSync, inflateSync } from "node:zlib";
import { parseDocument } from "htmlparser2";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream } from "pdf-lib";
import {
  bakeOrder,
  bookChunks,
  bookIds,
  newBakeShare,
  readBakeShare,
  takePictures,
  withPaperChart,
  writeBakeShare,
} from "../builder/book-typeset.mjs";
import { groupGanttTimings, renderGantt } from "../builder/gantt.mjs";
import { readGif, readPng } from "../book/typeset/bitmap.mjs";
import { BlockSetter, columnWidths } from "../book/typeset/blocks.mjs";
import { assembleBook, bookCoverage, bookFiles, bookSiteFolder, resolveBookChapters } from "../builder/book.mjs";
import { bookPageSource, hasBookSource, markdownCopy } from "../builder/markdown-copy.mjs";
import { withStandIns } from "../builder/pdf.mjs";
import { applyPreRenderRewrites, createMarkdownIt } from "../builder/render.mjs";
import { bookVolumes, typesetBook } from "../book/typeset/book.mjs";
import { Faces } from "../book/typeset/faces.mjs";
import { Font } from "../book/typeset/font.mjs";
import { JoinedFonts } from "../book/typeset/joined-font.mjs";
import { TextSetter } from "../book/typeset/lines.mjs";
import { paginate } from "../book/typeset/paginate.mjs";
import { Content, PdfDocument, xmpPacket } from "../book/typeset/pdf.mjs";
import { componentOffsets } from "../book/typeset/pdf-font.mjs";
import { name, num, ser, str } from "../book/typeset/pdf-syntax.mjs";
import { PictureDrawer } from "../book/typeset/picture.mjs";
import { blur, chained, colourFilter, coverage, mapPixels } from "../book/typeset/picture-bake.mjs";
import { BookReadError, readBook } from "../book/typeset/read.mjs";
import { element, HeadingLevels } from "../book/typeset/structure.mjs";
import { STYLE, syntaxColours } from "../book/typeset/style.mjs";
import { parsePath, readDrawing } from "../book/typeset/svg.mjs";
import { concludeBook, REPORT_FILE } from "../book/typeset/volumes.mjs";
import { woff2Directory, woff2ToSfnt } from "../book/typeset/woff2.mjs";

const faces = new Faces();

// A page's content, its streams inflated and joined: Contents is one stream, or an array of
// them where the join drew the page's furniture as a stream of its own (book.mjs).
function pageContent(page) {
  const contents = page.node.lookup(PDFName.of("Contents"));
  const streams =
    contents instanceof PDFArray
      ? Array.from({ length: contents.size() }, (_, i) => contents.lookup(i, PDFRawStream))
      : [contents];
  return streams.map((s) => inflateSync(Buffer.from(s.contents)).toString("latin1")).join("\n");
}

test("a font gives glyphs, advances, ligatures and kerning", () => {
  const serif = faces.get("Source Serif 4", 400);
  assert.equal(serif.psName, "SourceSerif4-Regular");
  assert.equal(serif.unitsPerEm, 1000);
  // Every font of the book has TrueType outlines, the one kind the typesetter embeds.
  assert.ok(serif.tables.has("glyf") && !serif.tables.has("CFF "));

  const office = serif.shape("office");
  assert.deepEqual(office.chars, ["o", "ffi", "c", "e"]);
  assert.equal(office.glyphs.length, 4);
  assert.equal(
    office.width,
    office.advances.reduce((a, b) => a + b, 0),
  );
  assert.deepEqual(serif.shape("office", { ligatures: false }).chars, ["o", "f", "f", "i", "c", "e"]);

  const [a, v] = [serif.glyphOf(0x41), serif.glyphOf(0x56)];
  assert.ok(serif.kern(a, v) < 0, "A and V are kerned together");
  assert.equal(serif.shape("AV").width, serif.advances[a] + serif.advances[v] + serif.kern(a, v));
  assert.equal(serif.shape("AV", { kern: false }).width, serif.advances[a] + serif.advances[v]);
});

test("a monospaced font advances every glyph alike, and a missing character is glyph 0", () => {
  const mono = faces.get("Cascadia Mono", 400);
  const shaped = mono.shape("If x -> y");
  assert.equal(new Set(shaped.advances).size, 1);
  assert.equal(shaped.glyphs.length, 9);

  const serif = faces.get("Source Serif 4", 400);
  assert.equal(serif.covers("plain text"), true);
  assert.equal(serif.covers("box \u{2500}"), false);
  assert.equal(serif.glyphOf(0x2500), 0);
});

test("a face the book has no instance of is refused, naming the script that makes one", () => {
  assert.throws(() => faces.get("Inter", 500), /no instance of Inter at weight 500.*build_book_fonts\.py/);
  assert.throws(() => faces.get("Cascadia Mono", 700, true), /weight 700 italic/);
  assert.throws(() => faces.get("Georgia"), /no font family "Georgia"/);
});

test("a WOFF2 file is unpacked as the font file it packs", () => {
  // A few glyphs of the book's Inter, with glyf, loca and hmtx in their packed forms
  // (perf/make-woff2-fixture.py writes it).
  const packed = readFileSync(new URL("./fixtures/typeset/inter-few.woff2", import.meta.url));
  const listed = woff2Directory(packed).tables;
  assert.deepEqual(
    listed
      .filter((t) => t.transformed)
      .map((t) => t.tag)
      .sort(),
    ["glyf", "hmtx", "loca"],
  );
  const sfnt = woff2ToSfnt(packed);
  assert.ok(sfnt.equals(woff2ToSfnt(packed)), "two runs differ");
  // A font file's four-byte words sum to this.
  let sum = 0;
  for (let i = 0; i < sfnt.length; i += 4) sum = (sum + sfnt.readUInt32BE(i)) >>> 0;
  assert.equal(sum, 0xb1b0afba);

  // It is the same font as the one it was cut from: the same advances and kerning, and
  // each glyph's box.
  const few = new Font(sfnt);
  const whole = faces.get("Inter", 400);
  assert.equal(few.psName, whole.psName);
  assert.equal(few.numGlyphs, 10);
  assert.equal(few.covers("A\u{E9} fi"), true);
  assert.equal(few.covers("B"), false);
  for (const ch of "A\u{E9} fi") {
    const cp = ch.codePointAt(0);
    assert.equal(few.advances[few.glyphOf(cp)], whole.advances[whole.glyphOf(cp)], ch);
  }
  const pair = (font) => font.kern(font.glyphOf(0x66), font.glyphOf(0x41));
  assert.equal(pair(few), pair(whole));
  assert.ok(pair(few) < 0, "f and A are kerned together");

  const glyphOf = (font, ch) => {
    const loca = font.tables.get("loca");
    const long = font.tables.get("head").readInt16BE(50) === 1;
    const at = (g) => (long ? loca.readUInt32BE(4 * g) : 2 * loca.readUInt16BE(2 * g));
    const g = font.glyphOf(ch.codePointAt(0));
    return font.tables.get("glyf").subarray(at(g), at(g + 1));
  };
  // The count of contours and the box: the first ten bytes of a glyph.
  for (const ch of "A\u{E9}fi")
    assert.deepEqual(glyphOf(few, ch).subarray(0, 10), glyphOf(whole, ch).subarray(0, 10), ch);
  assert.equal(glyphOf(few, "A").readInt16BE(0), 2);
  assert.equal(glyphOf(few, "\u{E9}").readInt16BE(0), -1, "an accented letter is composed of two glyphs");
  assert.equal(glyphOf(few, " ").length, 0);
  // A left side bearing that the file left out is the left edge of the glyph's box.
  const a = few.glyphOf(0x41);
  assert.equal(few.tables.get("hmtx").readInt16BE(4 * a + 2), glyphOf(few, "A").readInt16BE(2));

  // The PDF's font program can be cut from it: the composed letter brings its parts.
  const doc = new PdfDocument();
  const content = new Content(100);
  content.text(doc.font(few), 10, 10, 50, few.shape("\u{E9}"), [0, 0, 0]);
  doc.addPage(content, 100);
  assert.ok(doc.finish().length > 0);

  assert.throws(() => woff2ToSfnt(Buffer.from("this is not a font file, whatever its name says")), /not a WOFF2 file/);
  assert.throws(() => woff2ToSfnt(packed.subarray(0, packed.length - 40)), /end too soon/);
});

test("values are written as PDF syntax", () => {
  assert.equal(num(12), "12");
  assert.equal(num(0.5), "0.5");
  assert.equal(num(1 / 3), "0.333");
  assert.equal(num(-0.0001), "0");
  assert.equal(num(1e-7), "0");
  assert.equal(num(595.276), "595.276");
  assert.throws(() => num(Number.NaN), /cannot hold the number/);
  assert.equal(name("Type"), "/Type");
  assert.equal(name("A B#(c)"), "/A#20B#23#28c#29");
  assert.equal(str("plain (text) \\"), "(plain \\(text\\) \\\\)");
  assert.equal(str("caf\u{E9}"), "<FEFF00630061006600E9>");
  assert.equal(
    ser({ Type: "/Page", Box: [0, 0, 1.5], Skip: undefined, On: true }),
    "<< /Type /Page /Box [0 0 1.5] /On true >>",
  );
});

// A document with every kind of thing the writer writes.
function sample() {
  const doc = new PdfDocument({
    title: "A test \u{2014} of the writer",
    lang: "en",
    date: new Date(Date.UTC(2026, 11, 23, 9, 30, 0)),
  });
  const serif = faces.get("Source Serif 4", 400);
  const sans = faces.get("Inter", 700);
  const first = new Content(800);
  first.text(doc.font(sans), 20, 50, 60, sans.shape("Heading"), [0, 0, 0]);
  first.text(doc.font(serif), 10, 50, 90, serif.shape("An office, AVATAR."), [0.1, 0.1, 0.1]);
  first.fillRect(50, 100, 100, 10, [0.9, 0.9, 0.9]);
  first.line(50, 120, 150, 120, [0.5, 0.5, 0.5], 0.5);
  // Two by two pixels, one of them half transparent.
  const pixels = () => ({
    width: 2,
    height: 2,
    rgba: Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 9, 9, 9, 128]),
  });
  first.image(doc.image("pixels", pixels), 50, 130, 20, 20);
  first.image(
    doc.image("pixels", () => assert.fail("a picture already in the document is not read again")),
    80,
    130,
    20,
    20,
  );
  doc.addPage(first, 600, [
    { x: 50, y: 80, width: 80, height: 12, uri: "https://example.com/a b" },
    { x: 50, y: 50, width: 80, height: 20, to: { page: 1, y: 40 } },
  ]);
  const second = new Content(800);
  second.text(doc.font(serif), 10, 50, 60, serif.shape("Second page"), [0, 0, 0]);
  doc.addPage(second, 600);
  doc.setDestinations(
    new Map([
      ["second page", { page: 1, y: 40 }],
      ["first (top)", { page: 0 }],
    ]),
  );
  doc.setOutline([
    { title: "Heading", to: { page: 0, y: 40 }, children: [{ title: "Inside", to: { page: 0, y: 80 } }] },
    {
      title: "Second \u{2014} folded",
      to: { page: 1 },
      closed: true,
      children: [{ title: "Hidden", to: { page: 1, y: 60 } }],
    },
  ]);
  return doc.finish();
}

// A file's objects, found as a viewer finds them, from the end: the cross-reference
// stream, read here by its own rules, must say where every object is. Returns how many
// objects are streams in the body, how many are inside object streams, and how many
// object streams hold them.
function crossReferenced(bytes) {
  const text = bytes.toString("latin1");
  assert.ok(text.startsWith("%PDF-1.7\n"));
  assert.ok(text.endsWith("%%EOF\n"));
  // A stream object at an offset: its number, its dictionary and its data, inflated.
  const streamAt = (at) => {
    const m = /^(\d+) 0 obj\n(<< .* >>)\nstream\n/.exec(text.slice(at, at + 4000));
    assert.ok(m, `no stream object begins at ${at}`);
    const length = Number(/\/Length (\d+)/.exec(m[2])[1]);
    const from = at + m[0].length;
    assert.equal(text.slice(from + length, from + length + 18), "\nendstream\nendobj\n");
    const stored = bytes.subarray(from, from + length);
    return { n: Number(m[1]), dict: m[2], data: m[2].includes("/FlateDecode") ? inflateSync(stored) : stored };
  };
  const startxref = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(text)[1]);
  const xref = streamAt(startxref);
  assert.match(xref.dict, /\/Type \/XRef /);
  assert.match(xref.dict, /\/Root \d+ 0 R /);
  assert.match(xref.dict, /\/ID \[<[0-9A-F]{32}> <[0-9A-F]{32}>\]/);
  const size = Number(/\/Size (\d+)/.exec(xref.dict)[1]);
  const widths = /\/W \[(\d+) (\d+) (\d+)\]/.exec(xref.dict).slice(1).map(Number);
  const columns = widths[0] + widths[1] + widths[2];
  assert.match(xref.dict, new RegExp(`/DecodeParms << /Predictor 12 /Columns ${columns} >>`));
  assert.equal(xref.data.length, size * (1 + columns));
  // Each row is the filter's byte, 2, and its difference from the row above.
  const row = Buffer.alloc(columns);
  const entries = [];
  for (let i = 0; i < size; i++) {
    const at = i * (1 + columns);
    assert.equal(xref.data[at], 2);
    for (let k = 0; k < columns; k++) row[k] = (row[k] + xref.data[at + 1 + k]) & 255;
    entries.push([
      row.readUIntBE(0, widths[0]),
      row.readUIntBE(widths[0], widths[1]),
      row.readUIntBE(widths[0] + widths[1], widths[2]),
    ]);
  }
  assert.deepEqual(entries[0], [0, 0, 65535]);
  assert.equal(xref.n, size - 1, "the cross-reference stream is the last object");
  const packs = new Map();
  let inBody = 0;
  let packed = 0;
  entries.forEach(([type, a, b], n) => {
    if (n === 0) return;
    if (type === 1) {
      assert.equal(b, 0);
      assert.equal(streamAt(a).n, n, `object ${n} is not at the offset the stream gives`);
      inBody++;
      return;
    }
    assert.equal(type, 2, `object ${n} has an entry of the type ${type}`);
    if (!packs.has(a)) {
      assert.equal(entries[a][0], 1, "an object stream is in the body");
      const pack = streamAt(entries[a][1]);
      assert.match(pack.dict, /\/Type \/ObjStm /);
      const first = Number(/\/First (\d+)/.exec(pack.dict)[1]);
      const index = pack.data.toString("latin1", 0, first).trim().split(" ").map(Number);
      assert.equal(index.length, 2 * Number(/\/N (\d+)/.exec(pack.dict)[1]));
      packs.set(a, { index, body: pack.data.toString("latin1", first) });
    }
    const { index, body } = packs.get(a);
    assert.equal(index[2 * b], n, `object ${n} is not at the place in the object stream that its entry gives`);
    // An object in an object stream is a value with no "obj" round it, and no stream.
    const value = body.slice(index[2 * b + 1], index[2 * b + 3] ?? body.length);
    assert.match(value, /^(<< .* >>|\[.*\])\n$/s, `object ${n}`);
    packed++;
  });
  // Nothing in the body but streams: every other object is in an object stream.
  assert.equal(text.match(/\d+ 0 obj\n/g).length, inBody);
  return { inBody, packed, packs: packs.size };
}

test("the file's cross-reference stream finds every object, and the same input gives the same bytes", () => {
  const bytes = sample();
  assert.ok(bytes.equals(sample()), "two runs differ");
  // A picture's colour and its transparency, two pages' content, each of two fonts'
  // program and map to Unicode, and the XMP packet; then the one object stream and the
  // cross-reference stream.
  const found = crossReferenced(bytes);
  assert.equal(found.packs, 1);
  assert.equal(found.inBody, 2 + 2 + 4 + 1 + 1 + 1);
  // Three dictionaries to a font, the two pages and their two links, the two nodes of
  // the page tree, the outline and its four entries, the names, the information and
  // the catalog.
  assert.equal(found.packed, 6 + 4 + 2 + 5 + 3);
});

test("more objects than an object stream holds are in several, and another reader finds them all", async () => {
  const doc = new PdfDocument({}, { objectsPerStream: 200 });
  const serif = faces.get("Source Serif 4", 400);
  const content = new Content(800);
  content.text(doc.font(serif), 10, 50, 60, serif.shape("x"), [0, 0, 0]);
  // Each link is an object.
  const links = Array.from({ length: 450 }, (_, i) => ({ x: i, y: 0, width: 1, height: 10, to: { page: 0, y: i } }));
  doc.addPage(content, 600, links);
  const bytes = doc.finish();
  const found = crossReferenced(bytes);
  assert.equal(found.packs, 3);
  assert.ok(found.packed > 450);
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
  const annots = pdf.getPages()[0].node.lookup(PDFName.of("Annots"), PDFArray);
  assert.equal(annots.size(), 450);
  for (const i of [0, 199, 200, 449])
    assert.equal(annots.lookup(i, PDFDict).lookup(PDFName.of("Dest"), PDFArray).lookup(3).asNumber(), 800 - i);
});

// The named destinations another reader finds, in the order the tree holds them: each
// name with the array that says its place. Every node but the root must say the first
// and the last name under it.
function destinationsOf(pdf) {
  const found = [];
  const said = (limits, i) => limits.lookup(i).decodeText();
  const visit = (node, root) => {
    const names = node.lookupMaybe(PDFName.of("Names"), PDFArray);
    const kids = node.lookupMaybe(PDFName.of("Kids"), PDFArray);
    const limits = node.lookupMaybe(PDFName.of("Limits"), PDFArray);
    assert.equal(limits == null, root, "a node's limits");
    const from = found.length;
    for (let i = 0; names && i < names.size(); i += 2)
      found.push([names.lookup(i).decodeText(), names.lookup(i + 1, PDFArray)]);
    for (let i = 0; kids && i < kids.size(); i++) visit(kids.lookup(i, PDFDict), false);
    if (limits) assert.deepEqual([said(limits, 0), said(limits, 1)], [found[from][0], found.at(-1)[0]]);
  };
  const names = pdf.catalog.lookupMaybe(PDFName.of("Names"), PDFDict);
  if (names) visit(names.lookup(PDFName.of("Dests"), PDFDict), true);
  return found;
}

test("another reader finds the pages, links, outline, fonts and picture", async () => {
  const pdf = await PDFDocument.load(sample(), { updateMetadata: false });
  assert.equal(pdf.getPageCount(), 2);
  assert.equal(pdf.getTitle(), "A test \u{2014} of the writer");
  const [first, second] = pdf.getPages();
  assert.deepEqual(first.getSize(), { width: 600, height: 800 });

  const annots = first.node.lookup(PDFName.of("Annots"), PDFArray);
  assert.equal(annots.size(), 2);
  const [web, inner] = [annots.lookup(0, PDFDict), annots.lookup(1, PDFDict)];
  // A rectangle is given from the top of the page and written from the bottom.
  assert.equal(web.lookup(PDFName.of("Rect")).toString(), "[ 50 708 130 720 ]");
  assert.equal(
    web.lookup(PDFName.of("A"), PDFDict).lookup(PDFName.of("URI")).decodeText(),
    "https://example.com/a%20b",
  );
  const dest = inner.lookup(PDFName.of("Dest"), PDFArray);
  assert.equal(dest.get(0), second.ref);
  assert.equal(dest.get(3).toString(), "760");

  const outlines = pdf.catalog.lookup(PDFName.of("Outlines"), PDFDict);
  // Two entries at the top, one shown under the first; the second is folded.
  assert.equal(outlines.lookup(PDFName.of("Count")).asNumber(), 3);
  const top = outlines.lookup(PDFName.of("First"), PDFDict);
  assert.equal(top.lookup(PDFName.of("Title")).decodeText(), "Heading");
  assert.equal(top.lookup(PDFName.of("Count")).asNumber(), 1);
  const folded = top.lookup(PDFName.of("Next"), PDFDict);
  assert.equal(folded.lookup(PDFName.of("Title")).decodeText(), "Second \u{2014} folded");
  assert.equal(folded.lookup(PDFName.of("Count")).asNumber(), -1);

  // The named destinations, in the order of their names.
  const named = destinationsOf(pdf);
  assert.deepEqual(
    named.map(([name]) => name),
    ["first (top)", "second page"],
  );
  assert.equal(named[0][1].get(0), first.ref);
  assert.equal(named[1][1].get(0), second.ref);
  assert.equal(named[1][1].get(3).toString(), "760");

  const resources = first.node.lookup(PDFName.of("Resources"), PDFDict);
  const fonts = resources.lookup(PDFName.of("Font"), PDFDict);
  const byBase = {};
  for (const [, value] of fonts.entries()) {
    const font = pdf.context.lookup(value, PDFDict);
    assert.equal(font.lookup(PDFName.of("Encoding")).asString(), "/Identity-H");
    const descendant = font.lookup(PDFName.of("DescendantFonts"), PDFArray).lookup(0, PDFDict);
    byBase[
      font
        .lookup(PDFName.of("BaseFont"))
        .asString()
        .replace(/^\/[A-Z]{6}\+/, "/")
    ] = { font, descendant };
  }
  assert.deepEqual(Object.keys(byBase).sort(), ["/Inter-Bold", "/SourceSerif4-Regular"]);

  const inflated = (stream) => inflateSync(Buffer.from(stream.contents));
  // The ligature's glyph stands for its three letters.
  const cmap = inflated(byBase["/SourceSerif4-Regular"].font.lookup(PDFName.of("ToUnicode"), PDFRawStream)).toString(
    "latin1",
  );
  assert.match(cmap, /<[0-9A-F]{4}> <006600660069>/);
  assert.equal(byBase["/SourceSerif4-Regular"].descendant.lookup(PDFName.of("Subtype")).asString(), "/CIDFontType2");

  // The TrueType program sums to the value a font file must, keeps the outlines of the
  // glyphs drawn, and has none for a glyph that is not.
  const inter = byBase["/Inter-Bold"].descendant;
  assert.equal(inter.lookup(PDFName.of("Subtype")).asString(), "/CIDFontType2");
  const program = inflated(
    inter.lookup(PDFName.of("FontDescriptor"), PDFDict).lookup(PDFName.of("FontFile2"), PDFRawStream),
  );
  let sum = 0;
  for (let i = 0; i < program.length; i += 4) sum = (sum + program.readUInt32BE(i)) >>> 0;
  assert.equal(sum, 0xb1b0afba);
  const tables = {};
  for (let i = 0; i < program.readUInt16BE(4); i++) {
    const o = 12 + 16 * i;
    tables[program.toString("latin1", o, o + 4)] = program.subarray(
      program.readUInt32BE(o + 8),
      program.readUInt32BE(o + 8) + program.readUInt32BE(o + 12),
    );
  }
  assert.deepEqual(Object.keys(tables), ["glyf", "head", "hhea", "hmtx", "loca", "maxp"]);
  const sans = faces.get("Inter", 700);
  const outline = (glyph) => tables.loca.readUInt32BE(4 * glyph + 4) - tables.loca.readUInt32BE(4 * glyph);
  assert.ok(outline(sans.glyphOf(0x48)) > 0, "H is drawn and has no outline");
  assert.equal(outline(sans.glyphOf(0x5a)), 0, "Z is not drawn and has an outline");
  assert.ok(tables.glyf.length < sans.tables.get("glyf").length / 10);

  const image = resources.lookup(PDFName.of("XObject"), PDFDict);
  assert.equal(image.entries().length, 1, "the picture drawn twice is in the file once");
  const picture = pdf.context.lookup(image.entries()[0][1], PDFRawStream);
  assert.equal(picture.dict.lookup(PDFName.of("Width")).asNumber(), 2);
  // Each row is a filter byte and three bytes a pixel; the second row is its difference from the first.
  assert.deepEqual([...inflated(picture)], [2, 255, 0, 0, 0, 255, 0, 2, 1, 0, 255, 9, 10, 9]);
  const mask = picture.dict.lookup(PDFName.of("SMask"), PDFRawStream);
  assert.deepEqual([...inflated(mask)], [2, 255, 255, 2, 0, 129]);
});

test("a link to a page the book does not have is an error", () => {
  const doc = new PdfDocument();
  const serif = faces.get("Source Serif 4", 400);
  const content = new Content(800);
  content.text(doc.font(serif), 10, 50, 60, serif.shape("x"), [0, 0, 0]);
  doc.addPage(content, 600, [{ x: 0, y: 0, width: 10, height: 10, to: { page: 3 } }]);
  assert.throws(() => doc.finish(), /goes to page 4, and the book has 1/);
  assert.throws(() => new PdfDocument().finish(), /no pages/);
});

test("many named destinations are a tree whose nodes say what names they hold", async () => {
  const build = (count) => {
    const doc = new PdfDocument();
    const serif = faces.get("Source Serif 4", 400);
    for (let page = 0; page < 2; page++) {
      const content = new Content(800);
      content.text(doc.font(serif), 10, 50, 60, serif.shape("x"), [0, 0, 0]);
      doc.addPage(content, 600);
    }
    // The names are given in no order: 0, 1, 2 ... sort as 0, 1, 10, 100.
    doc.setDestinations(new Map(Array.from({ length: count }, (_, i) => [`ch-${i}`, { page: i % 2, y: i % 700 }])));
    return PDFDocument.load(doc.finish(), { updateMetadata: false });
  };
  const sorted = (count) => Array.from({ length: count }, (_, i) => `ch-${i}`).sort();

  const pdf = await build(5000);
  const named = destinationsOf(pdf);
  assert.deepEqual(
    named.map(([name]) => name),
    sorted(5000),
  );
  const pages = pdf.getPages();
  for (const [name, dest] of named) {
    const i = Number(name.slice(3));
    assert.equal(dest.get(0), pages[i % 2].ref, name);
    assert.equal(dest.lookup(3).asNumber(), 800 - (i % 700), name);
  }
  // 5,000 names are 79 leaves, more than a node holds, so the root has two nodes of leaves.
  const root = pdf.catalog.lookup(PDFName.of("Names"), PDFDict).lookup(PDFName.of("Dests"), PDFDict);
  assert.equal(root.lookup(PDFName.of("Kids"), PDFArray).size(), 2);

  // A few names are in the root itself, and a book with none has no tree.
  const few = await build(3);
  assert.deepEqual(
    destinationsOf(few).map(([name]) => name),
    sorted(3),
  );
  assert.equal(
    few.catalog.lookup(PDFName.of("Names"), PDFDict).lookup(PDFName.of("Dests"), PDFDict).has(PDFName.of("Kids")),
    false,
  );
  assert.equal((await build(0)).catalog.has(PDFName.of("Names")), false);

  assert.throws(
    () => new PdfDocument().setDestinations(new Map([["gr\u{F6}\u{DF}e", { page: 0 }]])),
    /a name is printable ASCII/,
  );
});

// ---- the reader ------------------------------------------------------------------

// A book of one page that holds `body`, with the least a book has around it.
const bookOf = (body) =>
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>A book</title>' +
  '</head><body><article class="page" id="ch-a">' +
  `<span class="header-string">Running head</span>${body}</article></body></html>`;
const blocksOf = (body) => readBook(bookOf(body)).sections[0].blocks;
const text = (s) => ({ type: "text", text: s });
// Every fault the reader finds in a book it refuses.
function problemsOf(html) {
  try {
    readBook(html);
  } catch (e) {
    assert.ok(e instanceof BookReadError, String(e));
    return e.problems;
  }
  return assert.fail("the book was read");
}

test("the reader gives a book's sections", () => {
  const book = readBook(`<html lang="en-GB"><head><title> My book </title></head><body>
    <section class="title-page" id="title-page"><div class="title-block"><h1 class="book-title">Book</h1>
      <p class="book-subtitle">Sub &amp; title</p></div>
      <div class="title-footer"><p class="build-info">Built today</p><p class="copyright-line">Copyright</p></div></section>
    <article class="part-divider" id="pt-1"><span class="part-title-string">Features</span>
      <p class="part-number">Part I</p><h1 id="pt-1-title" data-pdf-bookmark-closed>Features</h1>
      <p class="part-subtitle">Things</p></article>
    <article class="part-divider silent" id="pt-2"><span class="part-title-string">FAQ</span>
      <p class="part-number">Part II</p><p class="part-title-silent">FAQ</p></article>
    <article class="chapter-divider" id="chd-x"><h2 id="chd-x-title">Chapter</h2></article>
    <article class="chapter-divider silent" id="chd-y"><p class="chapter-title-silent">Quiet</p>
      <p class="chapter-subtitle">About it</p></article>
    <article class="front-matter" id="ch-intro"><span class="header-string">Welcome</span><p>Hello.</p></article>
    <article class="page sub-chapter chaptered" id="ch-b" data-pdf-bookmark-closed>
      <span class="header-string"> A  -  B </span><h4 id="ch-b-t">Title</h4></article>
    </body></html>`);
  assert.equal(book.lang, "en-GB");
  assert.equal(book.title, "My book");
  const [title, part, silentPart, divider, silentDivider, front, page] = book.sections;
  assert.equal(book.sections.length, 7);
  assert.deepEqual(title, {
    type: "title-page",
    id: "title-page",
    file: null,
    lang: null,
    title: [text("Book")],
    subtitle: [text("Sub & title")],
    footer: [[text("Built today")], [text("Copyright")]],
  });
  assert.deepEqual(part, {
    type: "part",
    id: "pt-1",
    silent: false,
    running: "Features",
    number: [text("Part I")],
    title: { id: "pt-1-title", closed: true, inlines: [text("Features")] },
    subtitle: [text("Things")],
  });
  // A silent divider's title is no heading: it has no id, and the outline does not list it.
  assert.deepEqual(silentPart.title, { id: null, closed: false, inlines: [text("FAQ")] });
  assert.equal(silentPart.subtitle, null);
  assert.deepEqual(divider.title, { id: "chd-x-title", closed: false, inlines: [text("Chapter")] });
  assert.deepEqual(silentDivider.subtitle, [text("About it")]);
  assert.deepEqual(
    [front.type, front.role, front.running, front.subChapter, front.closed],
    ["page", "front-matter", "Welcome", false, false],
  );
  assert.deepEqual(
    [page.role, page.running, page.subChapter, page.chaptered, page.closed, page.id],
    ["chapter", "A - B", true, true, true, "ch-b"],
  );
  assert.deepEqual(page.blocks, [
    { type: "heading", level: 4, id: "ch-b-t", closed: false, divider: false, inlines: [text("Title")] },
  ]);
});

test("the reader settles white space as HTML does, and keeps it in code", () => {
  const [p] = blocksOf(
    '<p>  Some   <strong> bold </strong>  text<br>  next <code class="language-plaintext highlighter-rouge">a  b</code> ' +
      "<em></em> end  </p>",
  );
  assert.deepEqual(p.inlines, [
    text("Some "),
    { type: "strong", id: null, children: [text("bold ")] },
    text("text"),
    { type: "break" },
    text("next "),
    { type: "code", text: "a  b", hidden: "" },
    text(" "),
    text("end"),
  ]);
  // An element with nothing in it stays where a link goes to it.
  const [anchor] = blocksOf('<p><strong id="ch-a-here"></strong>x <a href="#ch-a-here">there</a></p>');
  assert.equal(anchor.inlines[0].id, "ch-a-here");
});

test("the reader gives inline content: links, code, keys, pictures", () => {
  const [p] = blocksOf(
    '<p id="ch-a-p"><a href="#ch-a-p">in</a> <a href="https://example.com/x" download>out</a> <a href="#">top</a> ' +
      '<a href="#ch-a-fn" class="footnote" rel="footnote" role="doc-noteref">1</a> ' +
      "<kbd>Ctrl</kbd>+<kbd>S</kbd> H<sub>2</sub>O x<sup>2</sup> <b>b</b> " +
      '<code><span class="command-prefix">tbBuild_</span>Clean</code> ' +
      '<img src="a/b.png" alt="A picture" width="16" height="12" /></p><p id="ch-a-fn">note</p>',
  );
  const links = p.inlines.filter((n) => n.type === "link");
  assert.deepEqual(
    links.map((l) => [l.href, l.to, l.note]),
    [
      ["#ch-a-p", "ch-a-p", null],
      ["https://example.com/x", null, null],
      // A page's link to its own top goes to the page.
      ["#", "ch-a", null],
      ["#ch-a-fn", "ch-a-fn", "reference"],
    ],
  );
  assert.deepEqual(
    p.inlines.filter((n) => n.type === "kbd").map((k) => k.children),
    [[text("Ctrl")], [text("S")]],
  );
  assert.deepEqual(
    p.inlines.filter((n) => ["sub", "sup", "strong"].includes(n.type)).map((n) => n.type),
    ["sub", "sup", "strong"],
  );
  assert.deepEqual(
    p.inlines.find((n) => n.type === "code"),
    { type: "code", text: "Clean", hidden: "tbBuild_" },
  );
  assert.deepEqual(p.inlines.at(-1), { type: "image", src: "a/b.png", alt: "A picture", width: 16, height: 12 });
});

test("the reader gives each kind of block", () => {
  const blocks = blocksOf(
    '<h2 data-divider-heading id="ch-a-t" data-pdf-bookmark-closed class="no_toc">A <em>title</em></h2>' +
      '<span id="ch-a-q"><b>A question?</b></span>' +
      '<ul id="ch-a-list"><li>one <ul><li>inner</li></ul> after</li><li id="ch-a-two"><p>two</p></li></ul>' +
      "<ol><li>first</li></ol>" +
      '<dl><dt id="ch-a-term"><em>path</em></dt><dd><em>required</em> The path.<p>More.</p></dd></dl>' +
      '<table><thead><tr><th scope="col" style="text-align: left">Name</th><th scope="col">Value</th></tr></thead>' +
      '<tbody><tr id="ch-a-row"><td style="text-align: left">a</td><td style="text-align: right">1<br>2</td></tr></tbody></table>' +
      "<blockquote><p>Quoted.</p></blockquote><hr>" +
      '<div class="markdown-alert markdown-alert-warning" role="alert"><p class="markdown-alert-title">' +
      '<svg class="octicon octicon-alert" viewBox="0 0 16 16"><path d="M0 0h1z"></path></svg> Warning ' +
      '<span class="markdown-alert-label">1.0.2.0</span><span class="w"> </span><span class="markdown-alert-label">BETA 1064</span></p>' +
      "<p>Careful.</p><ul><li>x</li></ul></div>" +
      '<div class="fig-wrap" data-kind="picture" data-tall data-scale="0.75"><div class="fig-controls"><span class="fig-group" ' +
      'data-format="raster"><button type="button" class="btn-reset">x</button></span></div><div class="fig-container">' +
      '<img src="Images/a.light.png" alt="A menu" width="219" height="362" /></div></div>' +
      '<div class="fig-wrap" data-kind="diagram"><div class="fig-controls"></div><div class="fig-container" ' +
      'data-svg-src="a.svg" role="img" aria-label="Boxes"><!-- drawn by Graphviz --><svg viewBox="0 0 10 10"><g id="ch-a-g">' +
      '<text x="1">Label</text></g></svg></div></div>' +
      '<div class="ide-addin"><span><span class="ide-addin-title">With the add-in</span></span><p>It helps.</p></div>' +
      '<div class="command-index"><ul><li><a href="#ch-a-t">tb_</a></li></ul></div>' +
      '<div class="footnotes" role="doc-endnotes"><ol><li id="ch-a-fn:1"><p>A note. ' +
      '<a href="#ch-a-t" class="reversefootnote" role="doc-backlink">back</a></p></li></ol></div>',
  );
  assert.deepEqual(
    blocks.map((b) => b.type),
    [
      "heading",
      "summary",
      "list",
      "list",
      "definitions",
      "table",
      "quote",
      "rule",
      "alert",
      "figure",
      "figure",
      "box",
      "list",
      "footnotes",
    ],
  );
  const [heading, summary, list, ordered, definitions, table, quote, , alert, picture, diagram, addin, index, notes] =
    blocks;
  assert.deepEqual([heading.level, heading.id, heading.closed, heading.divider], [2, "ch-a-t", true, true]);
  assert.deepEqual(heading.inlines, [text("A "), { type: "em", id: null, children: [text("title")] }]);
  assert.deepEqual(summary, {
    type: "summary",
    id: "ch-a-q",
    inlines: [{ type: "strong", id: null, children: [text("A question?")] }],
  });

  // Text beside a block in a list item is a paragraph of its own, on each side of the block.
  assert.deepEqual([list.ordered, list.id, list.role, ordered.ordered], [false, "ch-a-list", null, true]);
  assert.deepEqual(
    list.items[0].blocks.map((b) => [b.type, b.implicit ?? null]),
    [
      ["paragraph", true],
      ["list", null],
      ["paragraph", true],
    ],
  );
  assert.deepEqual(list.items[0].blocks[0].inlines, [text("one")]);
  assert.deepEqual(list.items[0].blocks[2].inlines, [text("after")]);
  assert.deepEqual(list.items[1], {
    id: "ch-a-two",
    blocks: [{ type: "paragraph", id: null, implicit: false, inlines: [text("two")] }],
  });

  assert.deepEqual(definitions.entries[0], {
    term: true,
    id: "ch-a-term",
    inlines: [{ type: "em", id: null, children: [text("path")] }],
  });
  assert.deepEqual(
    definitions.entries[1].blocks.map((b) => b.implicit),
    [true, false],
  );

  assert.deepEqual(
    table.head[0].cells.map((c) => [c.header, c.align]),
    [
      [true, "left"],
      [true, null],
    ],
  );
  assert.equal(table.body[0].id, "ch-a-row");
  assert.deepEqual(table.body[0].cells[1], {
    header: false,
    align: "right",
    inlines: [text("1"), { type: "break" }, text("2")],
  });
  assert.equal(quote.blocks[0].type, "paragraph");

  assert.deepEqual([alert.kind, alert.title, alert.labels], ["warning", "Warning", ["1.0.2.0", "BETA 1064"]]);
  assert.equal(alert.icon.children[0].attrs.d, "M0 0h1z");
  assert.deepEqual(
    alert.blocks.map((b) => b.type),
    ["paragraph", "list"],
  );

  // The website's buttons round a figure and over a code block are passed over.
  assert.deepEqual([picture.kind, picture.tall, picture.scale], ["picture", true, 0.75]);
  assert.deepEqual(picture.image, { type: "image", src: "Images/a.light.png", alt: "A menu", width: 219, height: 362 });
  assert.deepEqual([diagram.kind, diagram.tall, diagram.scale, diagram.label], ["diagram", false, null, "Boxes"]);
  assert.equal(diagram.svg.source, "a.svg");
  assert.deepEqual(diagram.svg.tree.children[0].children[0], {
    name: "text",
    attrs: { x: "1" },
    children: [{ text: "Label" }],
  });

  assert.deepEqual(addin.title, [text("With the add-in")]);
  assert.equal(addin.blocks.length, 1);
  assert.equal(index.role, "command-index");
  assert.equal(notes.items[0].id, "ch-a-fn:1");
  assert.equal(notes.items[0].blocks[0].inlines.at(-1).note, "back");
});

test("the reader gives a code block as lines of coloured pieces", () => {
  const [code] = blocksOf(
    '<div class="language-tb highlighter-rouge"><button type="button" class="copy-code" aria-label="Copy">' +
      '<svg class="copy-icon"><use href="#x"></use></svg></button><div class="highlight" tabindex="0">' +
      '<pre class="highlight"><code><span class="code-line"><span class="c1">Dim</span><span class="w"> </span>x' +
      '<span class="w">\n</span></span><span class="code-line">    y<span class="w"></span><span class="w">\n</span></span>' +
      '<span class="code-line"><span class="w">\n</span></span><span class="code-line"><span class="c12">End</span></span>' +
      "</code></pre></div></div>",
  );
  assert.equal(code.language, "tb");
  assert.deepEqual(code.lines, [
    [
      { text: "Dim", cls: 1 },
      { text: " ", cls: null },
      { text: "x", cls: null },
    ],
    [{ text: "    y", cls: null }],
    [],
    [{ text: "End", cls: 12 }],
  ]);
});

test("the reader refuses what it has no rule for, and says where each fault is", () => {
  const problems = problemsOf(
    bookOf(
      '<h3 id="ch-a-h">A heading</h3>' +
        '<p class="lead">x</p>' +
        '<p onclick="go()">y</p>' +
        "<video></video>" +
        "loose text" +
        '<p id="ch-a-dup">a</p><p id="ch-a-dup">b</p>' +
        '<p><a href="#ch-a-nowhere">gone</a> <a href="ftp://a.example/">post</a> <em><span>z</span></em></p>' +
        '<table><thead><tr><th>h</th></tr></thead><tbody><tr><td style="color: red">c</td></tr></tbody></table>' +
        '<div class="language-tb highlighter-rouge"><div class="highlight"><pre class="highlight"><code>' +
        '<span class="code-line">a\nb<span class="w">\n</span></span></code></pre></div></div>' +
        '<div class="markdown-alert markdown-alert-danger"><p>d</p></div>' +
        '<div class="fig-wrap" data-kind="chart"><div class="fig-container"><img src="x.png" alt="" width="1" height="1" /></div></div>',
    ),
  );
  const found = (pattern) =>
    assert.ok(
      problems.some((p) => pattern.test(p)),
      `no fault like ${pattern}:\n${problems.join("\n")}`,
    );
  found(/^class "lead" is not known here: <p class="lead"> "x" \(in "Running head", after the heading "A heading"\)$/);
  found(/^attribute onclick is not known here: <p> "y"/);
  found(/^an element there is no rule for: <video>/);
  found(/^text where <article> holds only blocks: "loose text"/);
  found(/^the id "ch-a-dup" is on more than one element: <p> "b"/);
  found(/^the link goes to "#ch-a-nowhere", which no element has as its id: <a> "gone" \(in "Running head"/);
  found(/^a link to "ftp:\/\/a.example\/", which is neither in the book nor on the web/);
  found(/^an element a line of text has no rule for: <span> "z"/);
  found(/^the style "color: red" is not an alignment: <td> "c"/);
  found(/^a line of code that holds a line break/);
  found(/^a callout of no known kind: <div class="markdown-alert markdown-alert-danger">/);
  found(/^a figure of the unknown kind "chart"/);
  assert.equal(problems.length, 12, problems.join("\n"));

  // A page says first what its running head is.
  assert.match(
    problemsOf('<html><head></head><body><article class="page" id="ch-a"><p>x</p></article></body></html>')[0],
    /^the article does not begin with its running head/,
  );
  // The message lists the faults, and no more than fit a screen.
  const many = bookOf(Array.from({ length: 60 }, (_, i) => `<p class="k${i}">x</p>`).join(""));
  assert.throws(
    () => readBook(many),
    /book\.html holds what the typesetter has no rule for:\n {2}class "k0"[\s\S]*and 20 more$/,
  );
});

// ---- lines -----------------------------------------------------------------------

const BODY = STYLE.body;
// A text setter, and the list its reports go to.
function setter() {
  const problems = [];
  return { problems, set: new TextSetter(faces, STYLE, (message) => problems.push(message)) };
}
// What a line's pieces of text say, a "|" between two pieces.
const said = (line) => line.texts.map((t) => t.seg.chars.slice(t.from, t.to).join("")).join("|");
const code = (s) => ({ type: "code", text: s, hidden: "" });

test("text is set in lines no wider than asked, which end at spaces", () => {
  const { set } = setter();
  const sentence = "The quick brown fox jumps over the lazy dog and then runs far away from it.";
  const elements = set.prepare([text(sentence)], BODY);
  const [whole] = set.breakLines(elements, BODY, 1000);
  assert.equal(said(whole), sentence, "a line of one style is one piece of text, its spaces in it");
  assert.equal(whole.height, 10.5 * 1.45);
  assert.ok(whole.baseline > 10.5 * 0.9 && whole.baseline < whole.height);

  const limit = whole.width / 3;
  const lines = set.breakLines(elements, BODY, limit);
  assert.ok(lines.length === 3 || lines.length === 4, String(lines.length));
  for (const line of lines) assert.ok(line.width <= limit, `${line.width} is wider than ${limit}`);
  // The space a line ends at is kept at its end, past its width, so that its text read
  // back has its words apart.
  assert.equal(lines.map(said).join(""), sentence);
  for (const line of lines.slice(0, -1)) assert.ok(said(line).endsWith(" "));

  // How narrow and how wide: the widest word, and the whole on one line.
  const { min, max } = set.measure(elements);
  assert.ok(Math.abs(max - whole.width) < 0.001);
  assert.ok(min > 10 && min < 40, String(min));
  assert.deepEqual(set.breakLines(set.prepare([], BODY), BODY, 100), []);
});

test("a line may end after a hyphen between letters, and a word too wide is cut", () => {
  const { set } = setter();
  const narrowest = (s) => set.measure(set.prepare([text(s)], BODY));
  assert.ok(narrowest("well-known").min < narrowest("well-known").max);
  assert.ok(narrowest("either/or").min < narrowest("either/or").max);
  // Not before a number, and not where the hyphen begins or ends the word.
  for (const s of ["x-1", "-known", "well-", "1/2"]) assert.equal(narrowest(s).min, narrowest(s).max, s);

  const word = "Pneumonoultramicroscopicsilicovolcanoconiosis";
  const lines = set.breakLines(set.prepare([text(word)], BODY), BODY, 60);
  assert.ok(lines.length > 2);
  for (const line of lines) assert.ok(line.width <= 60.001);
  assert.equal(lines.map(said).join(""), word);

  // A forced break ends a line, and two of them leave an empty one.
  const broken = set.breakLines(
    set.prepare([text("a"), { type: "break" }, { type: "break" }, text("b")], BODY),
    BODY,
    100,
  );
  // The line a break ends has a space at its end too, past its width.
  assert.deepEqual(broken.map(said), ["a| ", "", "b"]);
  assert.equal(broken[0].width, set.breakLines(set.prepare([text("a")], BODY), BODY, 100)[0].width);
});

test("code in a line of text is a tinted box, in the weight of the text round it", () => {
  const { set } = setter();
  const inlines = [text("call "), code("Foo Bar"), text(" now")];
  const [line] = set.breakLines(set.prepare(inlines, BODY), BODY, 1000);
  assert.equal(said(line), "call |Foo Bar| now");
  const [, chip] = line.texts;
  assert.equal(chip.seg.font.psName, "CascadiaMono-Regular");
  assert.equal(chip.seg.size, 10.5 * STYLE.chip.scale);
  assert.equal(line.rects.length, 1);
  const [box] = line.rects;
  // The box holds its text with the padding to either side of it.
  assert.ok(Math.abs(chip.x - box.x - STYLE.chip.pad * chip.seg.size) < 0.001);
  assert.ok(box.y < line.baseline && box.y + box.height > line.baseline);

  // A line does not end inside the box while the box fits on a line.
  const narrow = set.breakLines(set.prepare(inlines, BODY), BODY, box.width + 2);
  assert.deepEqual(narrow.map(said), ["call ", "Foo Bar| ", "now"]);
  // Where it does not fit, it is cut after a space, into two boxes.
  const cut = set.breakLines(set.prepare([code("Foo Bar")], BODY), BODY, box.width - 2);
  assert.deepEqual(cut.map(said), ["Foo ", "Bar"]);
  assert.deepEqual(
    cut.map((l) => l.rects.length),
    [1, 1],
  );

  const strong = [{ type: "strong", id: null, children: [text("a "), code("b")] }];
  const [bold] = set.breakLines(set.prepare(strong, BODY), BODY, 1000);
  assert.deepEqual(
    bold.texts.map((t) => t.seg.font.psName),
    ["SourceSerif4-Bold", "CascadiaMono-Bold"],
  );
});

test("a character the text's face lacks is drawn in another, and one no face has is reported", () => {
  const { set, problems } = setter();
  const [line] = set.breakLines(set.prepare([text("A \u{2194} B")], BODY), BODY, 1000);
  assert.deepEqual(
    line.texts.map((t) => t.seg.font.psName),
    ["SourceSerif4-Regular", "Inter-Regular", "SourceSerif4-Regular"],
  );
  assert.deepEqual(problems, []);
  set.prepare([text("at \u{1F551}")], BODY);
  assert.deepEqual(problems, ["no face of the book has the character U+1F551"]);
  // A character the design names as shown on purpose is drawn as the mark for a missing
  // glyph, and is not reported.
  const [shown] = set.breakLines(set.prepare([text(STYLE.missing[0])], BODY), BODY, 1000);
  assert.deepEqual(shown.texts[0].seg.glyphs, [0]);
  assert.ok(shown.width > 0);
  assert.equal(problems.length, 1);
});

test("a line gives its links, the ids on it and the look of raised text", () => {
  const { set } = setter();
  const inlines = [
    text("See "),
    { type: "link", href: "https://example.com/", to: null, id: null, note: null, children: [text("the site")] },
    text(" or "),
    { type: "link", href: "#ch-b", to: "ch-b", id: "ch-a-ref", note: null, children: [text("B")] },
    { type: "sup", id: null, children: [text("2")] },
  ];
  const [line] = set.breakLines(set.prepare(inlines, BODY), BODY, 1000);
  assert.deepEqual(
    line.links.map((l) => l.link),
    [
      { uri: "https://example.com/", text: "the site" },
      { to: "ch-b", text: "B" },
    ],
  );
  const site = line.texts[1];
  assert.equal(said({ texts: [site] }), "the site");
  assert.deepEqual(site.seg.colour, STYLE.link);
  assert.ok(Math.abs(line.links[0].x - site.x) < 0.001);
  assert.deepEqual(line.anchors, ["ch-a-ref"]);
  const raised = line.texts.at(-1);
  assert.equal(raised.seg.size, 10.5 * STYLE.raised.scale);
  assert.ok(raised.y < line.baseline);
});

test("a line of code keeps its white space, and a tab goes to the next stop", () => {
  const { set } = setter();
  const base = { family: "Cascadia Mono", weight: 400, italic: false, size: 9, leading: 1.4, colour: [0, 0, 0] };
  const red = [1, 0, 0];
  const pieces = [
    { text: "\tDim", colour: red },
    { text: "  x\t= 1", colour: [0, 0, 0] },
  ];
  const [line] = set.breakLines(set.prepareCode(pieces, base, 3), base, 1000);
  assert.equal(said(line), "   Dim|  x   = 1");
  assert.deepEqual(line.texts[0].seg.colour, red);
  // Every glyph of a monospaced font is as wide as the next.
  const column = line.width / 15;
  const wrapped = set.breakLines(set.prepareCode(pieces, base, 3), base, 12.5 * column);
  assert.deepEqual(wrapped.map(said), ["   Dim|  x   ", "= 1"]);
  // The space a line of code ends with hangs outside its width.
  assert.ok(Math.abs(wrapped[0].width - 9 * column) < 0.001);

  // The white space a line begins with, whatever pieces it is in; a line with none has 0.
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.001, `${a} is not ${b}`);
  near(set.indentOf(set.prepareCode(pieces, base, 3)), 3 * column);
  const split = [
    { text: "  ", colour: red },
    { text: "  x", colour: red },
  ];
  near(set.indentOf(set.prepareCode(split, base, 3)), 4 * column);
  assert.equal(set.indentOf(set.prepareCode([{ text: "x  y", colour: red }], base, 3)), 0);
  // The lines after the first are narrower by what the block keeps to set them in.
  const words = [{ text: "aaaa bbbb cccc dddd eeee", colour: red }];
  const lines = (hang) => set.breakLines(set.prepareCode(words, base, 3), base, 14.5 * column, hang).map(said);
  assert.deepEqual(lines(0), ["aaaa bbbb cccc ", "dddd eeee"]);
  assert.deepEqual(lines(5 * column), ["aaaa bbbb cccc ", "dddd eeee"]);
  assert.deepEqual(lines(6 * column), ["aaaa bbbb cccc ", "dddd ", "eeee"]);
});

// ---- pages -----------------------------------------------------------------------

const row = (height, more = {}) => ({ height, before: 0, after: 0, keep: 0, ...more });
const placesOf = (pages) => pages.map((page) => page.map((p) => p.y));

test("rows are placed with the larger of the two spaces between them, and none at a page's top", () => {
  assert.deepEqual(placesOf(paginate([row(10, { after: 4 }), row(10, { before: 6 }), row(10)], 100)), [[0, 16, 26]]);
  assert.deepEqual(placesOf(paginate([row(60), row(60, { before: 10 })], 100)), [[0], [0]]);
  assert.deepEqual(paginate([], 100), [[]]);
});

test("rows that must stay together move to the next page together", () => {
  // A heading stays with what follows it.
  assert.deepEqual(placesOf(paginate([row(50), row(30, { keep: 2 }), row(30)], 100)), [[0], [0, 30]]);
  // A callout goes to the next page whole where it fits on one.
  const callout = (h) => [row(h, { keep: 1 }), row(h, { keep: 1 }), row(10)];
  assert.deepEqual(placesOf(paginate([row(50), ...callout(40)], 100)), [[0], [0, 40, 80]]);
  // One taller than a page is cut where a page is full.
  assert.deepEqual(placesOf(paginate([row(30), ...callout(60)], 100)), [
    [0, 30],
    [0, 60],
  ]);
  // Rows that must stay together and are taller than a page are placed one by one.
  const problems = [];
  const tall = [row(70, { keep: 2 }), row(70, { keep: 2 }), row(120)];
  assert.deepEqual(placesOf(paginate(tall, 100, (m) => problems.push(m))), [[0], [0], [0]]);
  assert.deepEqual(problems, ["a row 120.0pt tall does not fit in a page's 100.0pt"]);
});

test("a table's head is placed again where the table goes on to a new page", () => {
  const head = row(10, { keep: 2 });
  const body = [1, 2, 3].map(() => row(40, { repeat: [head] }));
  const pages = paginate([head, ...body], 100);
  assert.deepEqual(placesOf(pages), [
    [0, 10, 50],
    [0, 10],
  ]);
  assert.equal(pages[1][0].row, head);
  assert.equal(pages[1][0].repeated, true);
  assert.equal(pages[0][0].repeated, undefined);
});

test("a row that asks for room begins a page where this one has less left", () => {
  const section = (room) => [row(50), row(10, { before: 10, room }), row(10)];
  assert.deepEqual(placesOf(paginate(section(40), 100)), [[0, 60, 70]]);
  assert.deepEqual(placesOf(paginate(section(41), 100)), [[0], [0, 10]]);
  // At the top of a page it has all the room there is.
  assert.deepEqual(placesOf(paginate([row(10, { room: 500 })], 100)), [[0]]);
});

// ---- rows ------------------------------------------------------------------------

const RED = [1, 0, 0];
// The rows of a page that holds `body`, and what the layout reported.
function rowsOf(body, pageClass = "page") {
  const { set, problems } = setter();
  const blocks = new BlockSetter(set, STYLE, { syntax: [undefined, RED], report: (m) => problems.push(m) });
  const html = bookOf(body).replace('class="page"', `class="${pageClass}"`);
  return { rows: blocks.page(readBook(html).sections[0]), problems, width: blocks.width };
}
const sizeOf = (r) => r.items[0].line.texts[0].seg.size;

test("a heading looks as its place in the page says, and stays with what follows", () => {
  const body =
    '<h2 id="ch-a-t">Title</h2><h3 id="ch-a-s">Section</h3><h4 id="ch-a-u">Under</h4><h5 id="ch-a-v">Deep</h5>';
  const { rows } = rowsOf(body);
  assert.deepEqual(rows.map(sizeOf), [24, 18, 14, 12]);
  assert.deepEqual(
    rows.map((r) => r.keep),
    [2, 2, 2, 2],
  );
  assert.deepEqual(rows[0].anchors, ["ch-a-t", "ch-a"]);
  // A section's heading has a rule under it, as wide as the column.
  assert.equal(rows[0].items.length, 1);
  assert.equal(rows[1].items[1].line.rects[0].width, STYLE.page.width - STYLE.page.left - STYLE.page.right);
  // The bookmarks list the first four levels.
  assert.deepEqual(
    rows.map((r) => r.outline),
    [
      { level: 2, title: "Title", closed: false },
      { level: 3, title: "Section", closed: false },
      { level: 4, title: "Under", closed: false },
      null,
    ],
  );
  // The same tags one level deeper, in a part that has chapters and on a chapter's sub-page.
  const deeper = '<h4 id="ch-a-t">Title</h4><h5 id="ch-a-s">Section</h5>';
  assert.deepEqual(rowsOf(deeper, "page chaptered sub-chapter").rows.map(sizeOf), [20, 14]);
  assert.deepEqual(rowsOf('<h3 id="ch-a-t">Title</h3>', "page chaptered").rows.map(sizeOf), [24]);
});

test("a paragraph's first two lines and last two stay together", () => {
  const words = Array.from({ length: 120 }, (_, i) => `word${i}`).join(" ");
  const { rows } = rowsOf(`<p>${words}</p><p>Short.</p>`);
  const long = rows.slice(0, -1);
  assert.ok(long.length >= 4);
  assert.deepEqual(
    long.map((r) => r.keep),
    long.map((_, i) => (i === 0 || i === long.length - 2 ? 2 : 0)),
  );
  assert.equal(rows.at(-1).keep, 0);
  assert.equal(rows[0].before, STYLE.paragraph.space);
  assert.equal(long.at(-1).after, STYLE.paragraph.space);
});

test("a paragraph stays with the figure that follows it, and with nothing else", () => {
  const words = Array.from({ length: 120 }, (_, i) => `word${i}`).join(" ");
  const figure =
    '<div class="fig-wrap" data-kind="picture"><div class="fig-container">' +
    '<img src="a.png" alt="A" width="40" height="20" /></div></div>';
  const { rows, problems } = rowsOf(`<p>${words}</p>${figure}<p>After.</p><p>Last.</p>`);
  assert.deepEqual(problems, []);
  const [picture] = rows.filter((r) => r.items[0]?.line.images.length);
  const at = rows.indexOf(picture);
  // The paragraph's last two lines go with the figure; a paragraph after it goes with nothing.
  assert.equal(rows[at - 1].keep, 2);
  assert.equal(rows[at - 2].keep, 2);
  assert.deepEqual(
    rows.slice(at).map((r) => r.keep),
    [0, 0, 0],
  );
});

test("a list's items stand in from their markers", () => {
  const { rows } = rowsOf('<ul><li>One</li><li id="ch-a-two">Two<ol><li>Inner</li></ol></li></ul>');
  assert.equal(rows.length, 3);
  const [one, two, inner] = rows.map((r) => r.items);
  // An item's text, then its marker to the left of it.
  assert.deepEqual(
    one.map((i) => said(i.line)),
    ["One", "\u{2022}"],
  );
  assert.equal(one[0].x, STYLE.list.indent);
  assert.ok(one[1].x + one[1].line.width <= one[0].x - STYLE.list.gap + 0.001);
  assert.deepEqual(
    inner.map((i) => said(i.line)),
    ["Inner", "1."],
  );
  assert.equal(inner[0].x, 2 * STYLE.list.indent);
  assert.deepEqual(rows[1].anchors, ["ch-a-two"]);
  assert.equal(two.length, 2);
});

test("a page's own list of contents is read as one, and left out of the book", () => {
  // The build gives the list the page's id and "markdown-toc", and each link an id.
  const contents =
    '<ul id="ch-a-markdown-toc"><li><a href="#ch-a-one" id="ch-a-markdown-toc-one">One</a>' +
    '<ul><li><a href="#ch-a-two" id="ch-a-markdown-toc-two">Two</a></li></ul></li></ul>';
  const body = `<p>Before.</p>${contents}<h2 id="ch-a-one">One</h2><h3 id="ch-a-two">Two</h3>`;
  const blocks = blocksOf(body);
  assert.deepEqual(
    blocks.map((b) => [b.type, b.role ?? null]),
    [
      ["paragraph", null],
      ["list", "contents"],
      ["heading", null],
      ["heading", null],
    ],
  );
  // Its links are read and checked like any other: one that goes nowhere is a fault.
  assert.match(problemsOf(bookOf(body.replace("#ch-a-one", "#ch-a-none"))).join("\n"), /goes to "#ch-a-none"/);
  // Any other list of links, and a list with that id in another page's name, is a list.
  for (const other of ['<ul id="ch-a-list">', '<ul id="ch-b-markdown-toc">', "<ul>"])
    assert.equal(
      blocksOf(
        `${contents.replace('<ul id="ch-a-markdown-toc">', other)}<p id="ch-a-one">x</p><p id="ch-a-two">y</p>`,
      )[0].role,
      null,
    );
  // It is the same list where the website wraps it to set it in columns.
  const wrapped = `<div class="command-index">${contents}</div><p id="ch-a-one">x</p><p id="ch-a-two">y</p>`;
  assert.equal(blocksOf(wrapped)[0].role, "contents");

  const { rows, problems } = rowsOf(body);
  assert.deepEqual(problems, []);
  assert.deepEqual(
    rows.map((r) => said(r.items[0].line)),
    ["Before.", "One", "Two"],
  );
  // None of its ids is on a row, so none is a place in the book.
  assert.deepEqual(
    rows.flatMap((r) => r.anchors),
    ["ch-a", "ch-a-one", "ch-a-two"],
  );
});

test("a code block and a callout are framed, their padding rows of its own", () => {
  const codeBlock =
    '<div class="language-tb highlighter-rouge"><div class="highlight"><pre class="highlight"><code>' +
    '<span class="code-line"><span class="c1">Dim</span> x\n</span><span class="code-line">\n</span>' +
    '<span class="code-line">y\n</span></code></pre></div></div>';
  const { rows, problems } = rowsOf(codeBlock);
  assert.deepEqual(problems, []);
  assert.deepEqual(
    rows.map((r) => r.height),
    [STYLE.code.padY, 12.6, 12.6, 12.6, STYLE.code.padY],
  );
  const [frame] = rows[0].frames;
  assert.deepEqual(frame.fill, STYLE.code.fill);
  assert.equal(frame.first, rows[0]);
  assert.equal(frame.last, rows[4]);
  for (const r of rows) assert.deepEqual(r.frames, [frame]);
  assert.deepEqual(rows[1].items[0].line.texts[0].seg.colour, RED);
  assert.equal(rows[1].items[0].x, STYLE.code.padX);
  // The padding stays with the code, and the block's three lines stay together.
  assert.deepEqual(
    rows.map((r) => r.keep),
    [2, 2, 2, 2, 0],
  );

  // A line too long for the block goes on in lines that begin with a mark where the
  // line's own text begins, their text after the mark; the lines round it are as before.
  const long = `    Call ${Array.from({ length: 30 }, (_, i) => `argument${i},`).join(" ")} last`;
  const wrapping =
    '<div class="language-tb highlighter-rouge"><div class="highlight"><pre class="highlight"><code>' +
    `<span class="code-line">Sub A()\n</span><span class="code-line">${long}\n</span>` +
    '<span class="code-line">End Sub\n</span><span class="code-line">\n</span><span class="code-line">x\n</span>' +
    "</code></pre></div></div>";
  const wrappedRows = rowsOf(wrapping).rows.slice(1, -1);
  const texts = wrappedRows.map((r) => r.items.map((i) => said(i.line)));
  const W = STYLE.code.wrap;
  // The mark is a shape and no text, so the text a reader copies is the code's alone.
  const goesOn = wrappedRows.map((r) => r.items[1]?.line.paths?.length === 1);
  assert.ok(goesOn.filter(Boolean).length >= 2, "the line goes on more than once");
  assert.ok(texts.every((t) => t.length === 1 || t[1] === ""));
  assert.deepEqual(
    goesOn,
    texts.map((_, i) => i >= 2 && i < texts.length - 3),
  );
  assert.deepEqual(texts[0], ["Sub A()"]);
  assert.equal(texts[1][0].replace(/\|/g, "").slice(0, 9), "    Call ");
  assert.deepEqual(texts.slice(-3), [["End Sub"], [""], ["x"]]);
  // Nothing of the line is lost or said twice.
  const whole = texts.slice(1, -3).map((t) => t[0].replace(/\|/g, ""));
  assert.equal(whole.join(""), long);
  const column = wrappedRows[0].items[0].line.width / 7;
  const first = wrappedRows[1].items[0];
  for (const row of wrappedRows.slice(2, -3)) {
    const [textItem, markItem] = row.items;
    // The mark stands under the first letter of the line, four columns in.
    assert.ok(Math.abs(markItem.x - (first.x + 4 * column)) < 0.001);
    assert.ok(Math.abs(textItem.x - (markItem.x + markItem.line.width + W.gap)) < 0.001);
    // An arrow drawn as a line in the mark's colour, inside its square, whose foot is
    // the text's baseline.
    const [arrow] = markItem.line.paths;
    assert.deepEqual([arrow.stroke, arrow.fill], [W.colour, undefined]);
    assert.equal(arrow.strokeWidth, W.stroke * STYLE.code.size);
    const size = W.size * STYLE.code.size;
    assert.equal(markItem.line.width, size);
    assert.ok(Math.abs(markItem.y + size - row.baseline) < 0.001, "the mark stands on the baseline");
    const points = arrow.segments.flatMap((s) => s.slice(1));
    assert.ok(points.length > 10 && points.every((v) => v >= 0 && v <= size));
    // What goes on reaches no further right than the first line may.
    assert.ok(
      textItem.x + textItem.line.width <=
        first.x + (STYLE.page.width - STYLE.page.left - STYLE.page.right - 2 * STYLE.code.padX) + 0.001,
    );
  }
  // A line and the lines it goes on as stay on one page.
  assert.ok(wrappedRows.slice(1, -4).every((r) => r.keep === 2));

  const callout =
    '<div class="markdown-alert markdown-alert-warning" role="note"><p class="markdown-alert-title">' +
    '<svg class="octicon octicon-alert" viewBox="0 0 16 16"><path d="M0 0h16z"/></svg>Warning' +
    '<span class="markdown-alert-label">BETA 1</span></p><p>Take care.</p></div><p>After.</p>';
  const alert = rowsOf(callout).rows;
  assert.deepEqual(alert[0].frames[0].rule, { colour: STYLE.alert.kinds.warning, width: STYLE.alert.ruleWidth });
  // Every row of the callout but its last asks to stay with the next.
  assert.deepEqual(
    alert.map((r) => r.keep),
    [2, 2, 2, 0, 0],
  );
  const title = alert[1].items;
  assert.deepEqual(
    title.map((i) => said(i.line)),
    ["", "Warning", "", "BETA 1"],
  );
  // The icon, drawn in the callout's colour at its size on paper, then the title beside it.
  const [icon, name, pill] = title;
  assert.deepEqual(icon.line.paths[0].fill, STYLE.alert.kinds.warning);
  assert.deepEqual(icon.line.paths[0].segments, [["M", 0, 0], ["L", STYLE.alert.icon, 0], ["Z"]]);
  assert.equal(name.x - icon.x, STYLE.alert.icon + STYLE.alert.iconGap);
  assert.equal(pill.line.rects[0].stroke, STYLE.alert.kinds.warning);
  assert.deepEqual(alert[4].frames, []);
});

test("a table's columns share its width, and its head is repeated", () => {
  const table =
    "<table><thead><tr><th>Name</th><th>What it is</th></tr></thead><tbody>" +
    '<tr id="ch-a-r"><td>A</td><td style="text-align: right">Something a good deal longer than a name</td></tr>' +
    "<tr><td>B</td><td>Short</td></tr></tbody></table>";
  const { rows, width } = rowsOf(table);
  assert.equal(rows.length, 3);
  const [head, first, second] = rows;
  assert.equal(head.keep, 2);
  assert.deepEqual(first.repeat, [head]);
  assert.deepEqual(second.repeat, [head]);
  assert.deepEqual(first.anchors, ["ch-a-r"]);
  assert.equal(head.items[1].line.texts[0].seg.font.psName, "SourceSerif4-SemiBold");
  // The borders: one line over and one under the row, one before each column and one after the last.
  const rects = first.items[0].line.rects;
  assert.equal(rects.length, 5);
  assert.equal(rects[0].width, width);
  assert.ok(Math.abs(rects.at(-1).x + STYLE.table.border - width) < 0.001);
  // Text set to the right ends at the cell's padding.
  const long = first.items[2];
  assert.ok(Math.abs(long.x + long.line.width - (width - STYLE.table.border - STYLE.table.padX)) < 0.001);
  // Only the last row holds the line under it.
  assert.ok(Math.abs(second.height - first.height - STYLE.table.border) < 0.001);

  assert.deepEqual(columnWidths([10, 10], [20, 60], 160), [40, 120]);
  assert.deepEqual(columnWidths([10, 10], [20, 60], 50), [15, 35]);
  assert.deepEqual(columnWidths([30, 10], [50, 60], 20), [15, 5]);
});

test("the layout reports a block it has no rule for", () => {
  const { set, problems } = setter();
  const blocks = new BlockSetter(set, STYLE, { syntax: [], report: (m) => problems.push(m) });
  const rows = blocks.page({ type: "page", role: "chapter", id: "ch-a", blocks: [{ type: "mystery" }] });
  assert.deepEqual(problems, ['the layout has no rule yet for a block of the kind "mystery"']);
  assert.equal(rows.length, 1, "the page's own id still has a row to be on");
});

// ---- drawings --------------------------------------------------------------------

// A path's segments with each number rounded to three decimals.
const rounded = (segments) =>
  segments.map((s) => s.map((v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 + 0 : v)));

test("a path's data is read as moves, lines, curves and closings from the origin", () => {
  assert.deepEqual(parsePath("M1 2h10v10H1z"), [["M", 1, 2], ["L", 11, 2], ["L", 11, 12], ["L", 1, 12], ["Z"]]);
  // Numbers after a move are lines; signs and points separate numbers as well as spaces do.
  assert.deepEqual(parsePath("m1,1 2,0-1.5.5"), [
    ["M", 1, 1],
    ["L", 3, 1],
    ["L", 1.5, 1.5],
  ]);
  // A short curve continues from the mirror image of the control point before it.
  assert.deepEqual(parsePath("M10 10c1 0 2 1 2 2s1 2 2 2"), [
    ["M", 10, 10],
    ["C", 11, 10, 12, 11, 12, 12],
    ["C", 12, 13, 13, 14, 14, 14],
  ]);
  assert.deepEqual(parsePath("M0 0q3 3 6 0"), [
    ["M", 0, 0],
    ["C", 2, 2, 4, 2, 6, 0],
  ]);
  // Half a circle is two curves, by way of the top when it turns clockwise on the page.
  const half = rounded(parsePath("M0 8a8 8 0 1 1 16 0"));
  assert.equal(half.length, 3);
  assert.deepEqual(half[1].slice(5), [8, 0]);
  assert.deepEqual(half[2].slice(5), [16, 8]);
  assert.deepEqual(half[1].slice(1, 3), [0, 3.582]);
  // An arc's flags may be written with nothing between them.
  assert.deepEqual(rounded(parsePath("M0 0a1 1 0 012 0")).at(-1).slice(5), [2, 0]);
  assert.throws(() => parsePath("M0 0x1"), /unknown command "x"/);
  assert.throws(() => parsePath("M0"), /no number where one is due/);
});

const el = (name, attrs = {}, children = []) => ({ name, attrs, children });

test("a drawing is read as paths, text and links from its top left corner", () => {
  const problems = [];
  const tree = el("svg", { viewbox: "0 -10 100 50" }, [
    el("title", {}, [{ text: "ignored" }]),
    el("g", { transform: "scale(2 2) rotate(0) translate(5 0)" }, [
      el("polygon", { points: "0,0 10,0 10,5", fill: "#ff0000", stroke: "none" }),
      el("a", { href: "#ch-b" }, [
        el("path", { d: "M0 0L10 10", fill: "none", stroke: "#000", "stroke-dasharray": "5,2" }),
      ]),
      el("text", { x: "5", y: "4", "text-anchor": "middle", "font-size": "12", "font-weight": "bold" }, [
        { text: "Label" },
      ]),
      el("circle", { r: "1" }),
      el("path", { d: "M0 0", fill: "url(#g)" }),
    ]),
  ]);
  const drawing = readDrawing(tree, (m) => problems.push(m));
  assert.deepEqual([drawing.width, drawing.height], [100, 50]);
  // A point is moved by 5, doubled, and then counted from the corner the drawing shows.
  assert.deepEqual(drawing.paths[0], {
    segments: [["M", 10, 10], ["L", 30, 10], ["L", 30, 20], ["Z"]],
    fill: [1, 0, 0],
    stroke: null,
    strokeWidth: 2,
    dash: undefined,
  });
  assert.deepEqual(drawing.paths[1].dash, [10, 4]);
  assert.deepEqual(drawing.paths[1].stroke, [0, 0, 0]);
  assert.deepEqual(drawing.links, [{ x: 10, y: 10, width: 20, height: 20, to: "ch-b", text: "" }]);
  assert.deepEqual(drawing.texts, [
    { x: 20, y: 18, anchor: "middle", size: 24, bold: true, italic: false, colour: [0, 0, 0], text: "Label" },
  ]);
  assert.deepEqual(problems, [
    "a drawing has the element <circle>, which is not read",
    'a drawing has the colour "url(#g)", which is not read',
  ]);
});

test("a path is written moved to its place, and its dashes are its own", () => {
  const content = new Content(100);
  const segments = [["M", 0, 0], ["L", 10, 0], ["C", 10, 5, 5, 10, 0, 10], ["Z"]];
  content.path(segments, { fill: [1, 0, 0] }, 5, 20);
  content.path(segments, { stroke: [0, 0, 1], strokeWidth: 2, dash: [3, 1] });
  assert.deepEqual(content.toString().split("\n"), [
    "1 0 0 rg",
    "5 80 m 15 80 l 15 75 10 70 5 70 c h f",
    "0 0 1 RG",
    "2 w",
    "q [3 1] 0 d 0 100 m 10 100 l 10 95 5 90 0 90 c h S Q",
  ]);
});

test("the build's Gantt chart, in its form for paper, is read whole and in the light palette", () => {
  const at = (start, end, more = {}) => ({ start: 1000 + start, end: 1000 + end, ...more });
  const lane = (n, start, end, ganttSection) =>
    at(start, end, { workerStart: 1000 + start, workerEnd: 1000 + end, lane: n, ganttSection });
  const timings = new Map(
    Object.entries({
      config: at(0, 10),
      markdownInit: at(100, 200),
      writeOffline: at(300, 400, { t3: 1600 }),
      "renderEnvInit:0": lane(0, 400, 500, "Boot"),
      "render:0": lane(0, 500, 4000, "Render"),
      searchIndex: at(6000, 6500),
    }),
  );
  const paper = renderGantt(groupGanttTimings(timings), { paper: true });
  assert.doesNotMatch(paper, /class=|<style|<rect|<line|transform=|opacity=/);
  const tree = parseDocument(paper, { xmlMode: true }).children.find((n) => n.name === "svg");
  const plain = (node) =>
    node.type === "text"
      ? { text: node.data }
      : { name: node.name, attrs: { ...node.attribs }, children: (node.children ?? []).map(plain) };
  const problems = [];
  const drawing = readDrawing(plain(tree), (message) => problems.push(message));
  assert.deepEqual(problems, []);
  assert.equal(drawing.width, 900);
  // Every band's name is set across its margin, in bold.
  const bands = drawing.texts.filter((t) => t.bold).map((t) => t.text);
  assert.deepEqual(bands, ["Seeds", "Spine", "Workers", "Write", "Index"]);
  // A bar is a path filled with its band's light colour; the part of writeOffline that
  // waited is that colour over white.
  const fills = new Set(
    drawing.paths.filter((p) => p.fill).map((p) => p.fill.map((v) => Math.round(v * 255)).join(",")),
  );
  assert.ok(fills.has("232,167,86"), "Write's light colour");
  assert.ok(fills.has("239,193,137"), "Write's light colour, faded");
});

test("a diagram is drawn in the middle of the column, its text in the book's font", () => {
  const diagram =
    '<div class="fig-wrap" data-kind="diagram"><div class="fig-container" data-svg-src="a.svg">' +
    '<svg width="200pt" height="100pt" viewBox="0 0 200 100"><g transform="translate(0 100)">' +
    '<a href="#ch-a"><path fill="none" stroke="#7a8090" d="M10,-90C10,-90 190,-90 190,-90"/></a>' +
    '<text text-anchor="middle" x="100" y="-50" font-family="Inter" font-size="12.00">Label</text>' +
    "</g></svg></div></div>";
  const { rows, problems, width } = rowsOf(diagram);
  assert.deepEqual(problems, []);
  const [row] = rows;
  const zoom = STYLE.figure.zoom;
  assert.ok(Math.abs(row.height - 100 * zoom) < 0.001);
  const [paths, label, links] = row.items;
  assert.ok(Math.abs(paths.x - (width - 200 * zoom) / 2) < 0.001);
  assert.deepEqual(rounded(paths.line.paths[0].segments)[0], ["M", 8.75, 8.75]);
  // The label is as large as the text round it, and its middle is where the drawing says.
  assert.equal(label.line.texts[0].seg.font.psName, "Inter-Regular");
  assert.ok(Math.abs(label.line.texts[0].seg.size - 10.5) < 0.001);
  assert.ok(Math.abs(label.x + label.line.width / 2 - (paths.x + 100 * zoom)) < 0.001);
  assert.ok(Math.abs(label.y + label.line.baseline - 50 * zoom) < 0.001);
  assert.deepEqual(links.line.links[0].link, { to: "ch-a", text: "" });
});

// ---- the book --------------------------------------------------------------------

test("the syntax colours are read from the palette, which may set a colour and nothing else", () => {
  const colours = syntaxColours({ c2: { color: "#ff0000", "font-style": "normal", "text-decoration": "none" } });
  assert.deepEqual(colours[2], [1, 0, 0]);
  assert.equal(colours[1], undefined);
  assert.throws(
    () => syntaxColours({ c1: { color: "#000000", "font-style": "oblique" } }),
    /c1 sets font-style: oblique/,
  );
});

const SMALL_BOOK = `<html lang="en"><head><title>Small book</title></head><body>
  <section class="title-page" id="title-page"><div class="title-block"><h1 class="book-title">Small book</h1>
    <p class="book-subtitle">A test</p></div><div class="title-footer"><p class="build-info">Built today</p></div></section>
  <article class="front-matter" id="ch-intro"><span class="header-string">Welcome</span>
    <h2 id="ch-intro-t">Welcome</h2><p>Go to <a href="#ch-b-s">the section</a> or <a href="https://example.com/">out</a>.</p></article>
  <article class="part-divider" id="pt-1"><span class="part-title-string">Features</span>
    <p class="part-number">Part I</p><h1 id="pt-1-t" data-pdf-bookmark-closed>Features</h1></article>
  <article class="chapter-divider silent" id="chd-a"><p class="chapter-title-silent">Quiet</p></article>
  <article class="page" id="ch-b"><span class="header-string">Chapter B</span><h2 id="ch-b-t">Chapter B</h2>
    ${Array.from({ length: 40 }, (_, i) => `<p>Paragraph ${i}.</p>`).join("")}
    <h3 id="ch-b-s">A section</h3><p>The end.</p></article>
  </body></html>`;
const PALETTE = { c1: { color: "#385ba9" } };

test("a small book is set whole: its pages, its bookmarks and its links", async () => {
  const set = (options) =>
    typesetBook(readBook(SMALL_BOOK), { lightPalette: PALETTE, pixels: () => assert.fail("no picture"), ...options });
  const result = set({});
  assert.deepEqual(result.problems, []);
  assert.deepEqual(
    result.sections.map((s) => [s.type, s.firstPage, s.pages]),
    [
      ["title-page", 1, 1],
      ["page", 2, 1],
      ["part", 3, 1],
      ["chapter-divider", 4, 1],
      ["page", 5, 2],
    ],
  );
  assert.equal(result.pageCount, 6);
  assert.ok(result.bytes.equals(set({}).bytes), "the same book gives the same bytes");

  const pdf = await PDFDocument.load(result.bytes, { updateMetadata: false });
  assert.equal(pdf.getPageCount(), 6);
  assert.equal(pdf.getTitle(), "Small book");
  const pages = pdf.getPages();

  // The link into the book goes to the page its section is on; the other opens its address.
  const annots = pages[1].node.lookup(PDFName.of("Annots"), PDFArray);
  assert.equal(annots.size(), 2);
  assert.equal(annots.lookup(0, PDFDict).lookup(PDFName.of("Dest"), PDFArray).get(0), pages[5].ref);
  assert.equal(
    annots.lookup(1, PDFDict).lookup(PDFName.of("A"), PDFDict).lookup(PDFName.of("URI")).decodeText(),
    "https://example.com/",
  );

  // The bookmarks: the book's title with the front matter under it, then the part, folded,
  // with the chapter under it and the section under that. A silent divider is not listed.
  const titleOf = (entry) => entry.lookup(PDFName.of("Title")).decodeText();
  const outlines = pdf.catalog.lookup(PDFName.of("Outlines"), PDFDict);
  const book = outlines.lookup(PDFName.of("First"), PDFDict);
  assert.equal(titleOf(book), "Small book");
  assert.equal(titleOf(book.lookup(PDFName.of("First"), PDFDict)), "Welcome");
  const part = book.lookup(PDFName.of("Next"), PDFDict);
  assert.equal(titleOf(part), "Features");
  assert.equal(part.lookup(PDFName.of("Count")).asNumber(), -2);
  assert.equal(part.lookup(PDFName.of("Dest"), PDFArray).get(0), pages[2].ref);
  const chapter = part.lookup(PDFName.of("First"), PDFDict);
  assert.equal(titleOf(chapter), "Chapter B");
  assert.equal(titleOf(chapter.lookup(PDFName.of("First"), PDFDict)), "A section");
  assert.equal(chapter.lookup(PDFName.of("First"), PDFDict).lookup(PDFName.of("Dest"), PDFArray).get(0), pages[5].ref);

  // Every id of the book names a destination, at the place a link to it goes to.
  const named = new Map(destinationsOf(pdf));
  assert.deepEqual(
    [...named.keys()],
    ["ch-b", "ch-b-s", "ch-b-t", "ch-intro", "ch-intro-t", "chd-a", "pt-1", "pt-1-t", "title-page"],
  );
  assert.equal(named.get("ch-b").get(0), pages[4].ref);
  assert.equal(
    named.get("ch-b-s").toString(),
    annots.lookup(0, PDFDict).lookup(PDFName.of("Dest"), PDFArray).toString(),
  );

  // An id that is not ASCII names none, and is reported; a link to it goes there all the same.
  const odd = typesetBook(readBook(SMALL_BOOK.replaceAll("ch-b-s", "ch-b-gr\u{F6}\u{DF}e")), {
    lightPalette: PALETTE,
    pixels: () => assert.fail("no picture"),
  });
  assert.deepEqual(odd.problems, [
    'the id "ch-b-gr\u{F6}\u{DF}e" is not printable ASCII, so no address can open the book at it',
  ]);
  const oddPdf = await PDFDocument.load(odd.bytes, { updateMetadata: false });
  assert.equal(destinationsOf(oddPdf).length, named.size - 1);
  assert.equal(oddPdf.getPages()[1].node.lookup(PDFName.of("Annots"), PDFArray).size(), annots.size());

  // The running head and the page number are text of the page: a chapter's pages draw
  // with Inter for them and for the headings; the title page has neither.
  const text = pageContent;
  assert.equal(text(pages[0]).match(/ Tf/g).length, 3, "the title, the subtitle and the footer");
  assert.ok(text(pages[4]).match(/ Tm/g).length > text(pages[0]).match(/ Tm/g).length);

  // Some sections alone: a link to a place outside them is left out.
  const some = set({ sections: { from: 2, to: 2 } });
  assert.deepEqual(some.problems, []);
  assert.equal(some.pageCount, 1);
  const alone = await PDFDocument.load(some.bytes, { updateMetadata: false });
  assert.equal(alone.getPages()[0].node.lookup(PDFName.of("Annots"), PDFArray).size(), 1);
});

const TWO_VOLUMES = `<html lang="en"><head><title>Two volumes</title></head><body>
  <section class="title-page" id="title-page-1" data-file="one.pdf"><div class="title-block">
    <h1 class="book-title">Book</h1><p class="book-subtitle">Volume 1: First</p></div></section>
  <article class="front-matter" id="ch-a"><span class="header-string">A</span>
    <h2 id="ch-a-t">A</h2><p>See <a href="#ch-b-t">B</a>, or <a href="#ch-a-t">this</a>.</p></article>
  <section class="title-page" id="title-page-2" data-file="two.pdf"><div class="title-block">
    <h1 class="book-title">Book</h1><p class="book-subtitle">Volume 2: Second</p></div></section>
  <article class="front-matter" id="ch-b"><span class="header-string">B</span>
    <h2 id="ch-b-t">B</h2><p>Back to <a href="#title-page-1">the first</a>.</p></article>
  </body></html>`;

test("a book in volumes: each from its title page, its links to another volume opening that file", async () => {
  const book = readBook(TWO_VOLUMES);
  assert.deepEqual(bookVolumes(book), [
    { file: "one.pdf", lang: null, title: "Book, Volume 1: First", from: 1, to: 2 },
    { file: "two.pdf", lang: null, title: "Book, Volume 2: Second", from: 3, to: 4 },
  ]);
  // Each id is noted with the section it is in.
  assert.equal(book.ids.get("ch-b-t"), 3);
  assert.equal(book.ids.get("title-page-1"), 0);
  // A book with no title page is one volume, with the book's title and no file.
  assert.deepEqual(bookVolumes(readBook(bookOf("<p>x</p>"))), [
    { file: null, lang: null, title: "A book", from: 1, to: 1 },
  ]);

  const elsewhere = (files) => (id) => files[book.ids.get(id) < 2 ? 0 : 1];
  const first = typesetBook(book, {
    lightPalette: PALETTE,
    pixels: () => assert.fail("no picture"),
    sections: { from: 1, to: 2 },
    partial: false,
    elsewhere: (id) => (book.ids.get(id) >= 2 ? "two.pdf" : null),
    title: "Book, Volume 1: First",
  });
  assert.deepEqual(first.problems, []);
  assert.deepEqual(first.remote, [{ id: "ch-b-t", file: "two.pdf" }]);
  assert.deepEqual([...first.named].sort(), ["ch-a", "ch-a-t", "title-page-1"]);
  const pdf = await PDFDocument.load(first.bytes, { updateMetadata: false });
  assert.equal(pdf.getTitle(), "Book, Volume 1: First");
  const annots = pdf.getPages()[1].node.lookup(PDFName.of("Annots"), PDFArray);
  assert.equal(annots.size(), 2);
  // The link to the other volume is a go-to-remote action: the file beside this one, and
  // the destination by its name there. The link within the volume holds its place.
  const action = annots.lookup(0, PDFDict).lookup(PDFName.of("A"), PDFDict);
  assert.equal(action.lookup(PDFName.of("S")).toString(), "/GoToR");
  assert.equal(action.lookup(PDFName.of("D")).decodeText(), "ch-b-t");
  const spec = action.lookup(PDFName.of("F"), PDFDict);
  assert.equal(spec.lookup(PDFName.of("F")).decodeText(), "two.pdf");
  assert.equal(spec.lookup(PDFName.of("UF")).decodeText(), "two.pdf");
  assert.equal(annots.lookup(0, PDFDict).lookup(PDFName.of("Dest")), undefined);
  assert.ok(annots.lookup(1, PDFDict).lookup(PDFName.of("Dest"), PDFArray));

  // The second volume's link to the first's title page opens the first file.
  const second = typesetBook(book, {
    lightPalette: PALETTE,
    pixels: () => assert.fail("no picture"),
    sections: { from: 3, to: 4 },
    partial: false,
    elsewhere: elsewhere(["one.pdf", null]),
  });
  assert.deepEqual(second.problems, []);
  assert.deepEqual(second.remote, [{ id: "title-page-1", file: "one.pdf" }]);

  // A link to another volume's place that no other file has is a problem where the
  // volume is set whole, and is left out where only some sections are.
  const set = (partial) =>
    typesetBook(book, {
      lightPalette: PALETTE,
      pixels: () => assert.fail("no picture"),
      sections: { from: 1, to: 2 },
      partial,
    });
  assert.deepEqual(set(false).problems, [`a link goes to "#ch-b-t", which the layout placed nowhere (in "A")`]);
  assert.deepEqual(set(true).problems, []);

  // A title page's file is a PDF's name in a folder, with no path.
  assert.throws(
    () => readBook(TWO_VOLUMES.replace('data-file="two.pdf"', 'data-file="../two.pdf"')),
    /the volume's file "..\/two.pdf" is not the name of a PDF file in a folder/,
  );
});

test("content is marked as an element's or as an artifact, each piece holding whole text objects", () => {
  const content = new Content(100);
  const font = new PdfDocument().font(faces.get("Inter", 400, false));
  const shaped = font.font.shape("Hi");
  const p = element("P", null);
  content.mark(p);
  content.text(font, 10, 0, 20, shaped, [0, 0, 0]);
  content.text(font, 10, 0, 40, shaped, [0, 0, 0]);
  content.artifact("Header");
  content.text(font, 10, 0, 60, shaped, [0, 0, 0]);
  content.artifact();
  content.fillRect(0, 0, 5, 5, [1, 0, 0]);
  content.mark(p);
  content.text(font, 10, 0, 80, shaped, [0, 0, 0]);
  const ops = content.toString().split("\n");
  // The same element's content goes on as one piece; another mark ends the text first.
  assert.deepEqual(
    ops.filter((op) => /BDC|BMC|EMC|^BT|^ET/.test(op)),
    [
      "/P <</MCID 0>> BDC",
      "BT",
      "ET",
      "EMC",
      "/Artifact <</Type /Pagination /Subtype /Header>> BDC",
      "BT",
      "ET",
      "EMC",
      "/Artifact BMC",
      "EMC",
      "/P <</MCID 1>> BDC",
      "BT",
      "ET",
      "EMC",
    ],
  );
  assert.deepEqual(content.page.marks, [p, p]);
  assert.deepEqual(
    p.kids.map((kid) => kid.mcid),
    [0, 1],
  );
});

test("the document's information is XMP too, with the PDF/UA identifier where the book is tagged", async () => {
  const info = { title: "A & B <book>", creator: "maker", producer: "setter", lang: "en" };
  const packet = xmpPacket({ ...info, ua: true });
  assert.ok(packet.startsWith('<?xpacket begin="\u{FEFF}" id="W5M0MpCehiHzreSzNTczkc9d"?>'));
  assert.ok(packet.endsWith('<?xpacket end="w"?>'));
  assert.match(packet, /<dc:title><rdf:Alt><rdf:li xml:lang="x-default">A &amp; B &lt;book&gt;<\/rdf:li>/);
  assert.match(packet, /<pdf:Producer>setter<\/pdf:Producer>/);
  assert.match(packet, /<xmp:CreatorTool>maker<\/xmp:CreatorTool>/);
  assert.match(packet, /<pdfuaid:part>1<\/pdfuaid:part>/);
  assert.doesNotMatch(packet, /Date>/, "no date where none is given");
  assert.doesNotMatch(xmpPacket(info), /pdfuaid:part/, "no identifier where the book has no structure");
  assert.match(xmpPacket({ date: new Date("2026-12-24T10:20:30.456Z") }), /<xmp:CreateDate>2026-12-24T10:20:30Z</);

  // The catalog names the packet, which is stored as it is, not deflated.
  const doc = new PdfDocument(info);
  doc.addPage(new Content(100), 100);
  const pdf = await PDFDocument.load(doc.finish(), { updateMetadata: false });
  const stream = pdf.catalog.lookup(PDFName.of("Metadata"), PDFRawStream);
  assert.equal(stream.dict.lookup(PDFName.of("Subtype")).toString(), "/XML");
  assert.equal(stream.dict.lookup(PDFName.of("Filter")), undefined);
  assert.equal(Buffer.from(stream.contents).toString("utf8"), xmpPacket(info));
});

test("a heading of the structure is one level under the heading before it that the HTML puts higher", () => {
  const levels = new HeadingLevels();
  // A part's title, a chapter's, the chapter's landing page at its divider's level and
  // its sections two levels down, then the next part.
  assert.deepEqual(
    [1, 2, 2, 4, 5, 4, 1, 3].map((level) => levels.type(level)),
    ["H1", "H2", "H2", "H3", "H4", "H3", "H1", "H2"],
  );
  assert.throws(() => element("Span", null), /no structure type the book uses/);
});

// The structure of a tagged PDF that pdf-lib read, as { type, alt, attrs, kids }; a kid
// that is marked content is its number, and a link's rectangle is "link".
function structureOf(pdf) {
  const root = pdf.catalog.lookup(PDFName.of("StructTreeRoot"), PDFDict);
  const read = (dict) => {
    const kids = [];
    const k = dict.lookup(PDFName.of("K"));
    for (const kid of k instanceof PDFArray ? k.asArray().map((_, i) => k.lookup(i)) : [k]) {
      if (kid instanceof PDFNumber) kids.push(kid.asNumber());
      else if (kid.lookup(PDFName.of("S"))) kids.push(read(kid));
      else if (kid.lookup(PDFName.of("Type"))?.toString() === "/OBJR") kids.push("link");
      else kids.push(kid.lookup(PDFName.of("MCID")).asNumber());
    }
    const alt = dict.lookup(PDFName.of("Alt"));
    return { type: dict.lookup(PDFName.of("S")).toString().slice(1), alt: alt?.decodeText(), kids };
  };
  return { root, document: read(root.lookup(PDFName.of("K"), PDFDict)) };
}

test("a tagged book: its structure, its marked content, its artifacts and its links", async () => {
  const html = SMALL_BOOK.replace(
    "<p>The end.</p>",
    `<p>The end.</p><ul><li>One</li><li>Two</li></ul>
    <table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>A</td></tr></tbody></table>
    <div class="fig-wrap" data-kind="picture"><div class="fig-container"><img src="a.png" alt="A red square"
      width="8" height="8" /></div></div>`,
  );
  const result = typesetBook(readBook(html), {
    lightPalette: PALETTE,
    pixels: () => ({ width: 1, height: 1, rgba: new Uint8Array([255, 0, 0, 255]) }),
  });
  assert.deepEqual(result.problems, []);
  const pdf = await PDFDocument.load(result.bytes, { updateMetadata: false });
  assert.equal(pdf.catalog.lookup(PDFName.of("MarkInfo"), PDFDict).lookup(PDFName.of("Marked")).asBoolean(), true);
  const xmp = Buffer.from(pdf.catalog.lookup(PDFName.of("Metadata"), PDFRawStream).contents).toString("utf8");
  assert.match(xmp, /<pdfuaid:part>1<\/pdfuaid:part>/);
  assert.match(xmp, /<dc:title><rdf:Alt><rdf:li xml:lang="x-default">Small book</);
  const { root, document } = structureOf(pdf);
  assert.equal(document.type, "Document");

  // The title page, the front matter's page, then the part with its silent chapter.
  const types = (node) => node.kids.filter((kid) => typeof kid === "object").map((kid) => kid.type);
  assert.deepEqual(types(document), ["Sect", "Sect", "Part"]);
  assert.deepEqual(types(document.kids[0]), ["H1", "P", "P"]);
  const part = document.kids[2];
  // The part's number and title; a silent divider's title is a paragraph and no heading.
  assert.deepEqual(types(part), ["P", "H1", "Sect"]);
  const chapter = part.kids[2];
  assert.deepEqual(types(chapter), ["P", "Sect"]);
  const page = chapter.kids[1];
  // The page's title is H2 under the part's H1, and its section H3, whatever their levels in the HTML.
  assert.deepEqual(types(page).slice(0, 2), ["H2", "P"]);
  assert.deepEqual(types(page).slice(-5), ["H3", "P", "L", "Table", "Figure"]);
  const [list, table, figure] = page.kids.slice(-3);
  assert.deepEqual(types(list), ["LI", "LI"]);
  assert.deepEqual(types(list.kids[0]), ["Lbl", "LBody"]);
  assert.deepEqual(types(table), ["THead", "TBody"]);
  assert.deepEqual(types(table.kids[0].kids[0]), ["TH"]);
  assert.equal(figure.alt, "A red square");

  // The link in the front matter is its text and its rectangle, which says where it goes.
  const link = document.kids[1].kids.find((kid) => kid.type === "P").kids.find((kid) => kid.type === "Link");
  assert.equal(link.kids.length, 2);
  assert.equal(link.kids[1], "link");
  const annot = pdf.getPages()[1].node.lookup(PDFName.of("Annots"), PDFArray).lookup(0, PDFDict);
  assert.equal(annot.lookup(PDFName.of("Contents")).decodeText(), "the section");
  assert.ok(annot.lookup(PDFName.of("StructParent")) instanceof PDFNumber);

  // Each page's marked content: the parent tree names an element for each piece, and the
  // running head and the page number are artifacts of the page.
  const leaves = root.lookup(PDFName.of("ParentTree"), PDFDict).lookup(PDFName.of("Kids"), PDFArray);
  const nums = leaves.lookup(0, PDFDict).lookup(PDFName.of("Nums"), PDFArray);
  const text = pageContent;
  pdf.getPages().forEach((p, i) => {
    const key = p.node.lookup(PDFName.of("StructParents"));
    const pieces = (text(p).match(/<<\/MCID \d+>> BDC/g) ?? []).length;
    const at = nums.asArray().findIndex((v, j) => j % 2 === 0 && v.asNumber() === key?.asNumber());
    assert.equal(at < 0 ? 0 : nums.lookup(at + 1, PDFArray).size(), pieces, `page ${i + 1}`);
  });
  const chapterPage = text(pdf.getPages()[4]);
  assert.match(chapterPage, /\/Artifact <<\/Type \/Pagination \/Subtype \/Header>> BDC/);
  assert.match(chapterPage, /\/Artifact <<\/Type \/Pagination \/Subtype \/Footer>> BDC/);
  // What lies under the text (the table's borders and head) is drawn first, as one
  // artifact, so that the text after it is not cut into more pieces than its elements.
  const lastPage = text(pdf.getPages().at(-1));
  assert.equal(lastPage.match(/\/Artifact BMC/g).length, 1);
  assert.ok(lastPage.indexOf("/Artifact BMC") < lastPage.indexOf("/MCID"));
  // The picture is the book's one figure.
  const figures = [];
  const find = (node) => {
    if (node.type === "Figure") figures.push(node);
    for (const kid of node.kids) if (typeof kid === "object") find(kid);
  };
  find(document);
  assert.equal(figures.length, 1);
});

test("a chapter's pages follow one another on a page, and a divider has a page of its own", async () => {
  const page = (id, body) =>
    `<article class="page" id="${id}"><span class="header-string">${id}</span><h2 id="${id}-t">${id}</h2>${body}</article>`;
  const paragraphs = (n) => Array.from({ length: n }, (_, i) => `<p>Paragraph ${i}.</p>`).join("");
  const html = `<html lang="en"><head><title>Flow</title></head><body>
    ${page("ch-a", '<p><a href="#ch-b">B</a> <a href="#ch-c">C</a> <a href="#ch-d">D</a></p>')}
    ${page("ch-b", paragraphs(20))}${page("ch-c", paragraphs(20))}
    <article class="chapter-divider silent" id="chd-x"><p class="chapter-title-silent">Quiet</p></article>
    ${page("ch-d", paragraphs(1))}</body></html>`;
  const result = typesetBook(readBook(html), { lightPalette: PALETTE, pixels: () => assert.fail("no picture") });
  assert.deepEqual(result.problems, []);
  // A section's pages are those it has rows on: C begins on the page A and B are on.
  assert.deepEqual(
    result.sections.map((s) => [s.running, s.firstPage, s.pages]),
    [
      ["ch-a", 1, 1],
      ["ch-b", 1, 1],
      ["ch-c", 1, 2],
      ["", 3, 1],
      ["ch-d", 4, 1],
    ],
  );
  assert.equal(result.pageCount, 4);

  // A link to a section goes to where the section begins: below the one before it by
  // the space between sections at least, or on the page after the divider.
  const pdf = await PDFDocument.load(result.bytes, { updateMetadata: false });
  const pages = pdf.getPages();
  const annots = pages[0].node.lookup(PDFName.of("Annots"), PDFArray);
  const dest = (i) => annots.lookup(i, PDFDict).lookup(PDFName.of("Dest"), PDFArray);
  const top = (i) => dest(i).lookup(3).asNumber();
  assert.deepEqual(
    [0, 1, 2].map((i) => dest(i).get(0)),
    [pages[0].ref, pages[0].ref, pages[3].ref],
  );
  assert.ok(top(0) < STYLE.page.height - STYLE.page.top - STYLE.section.before);
  assert.ok(top(1) < top(0) - STYLE.section.before);
  assert.ok(top(2) >= STYLE.page.height - STYLE.page.top, "a section that begins a page is linked at its text's top");
});

// ---- the bitmaps a picture embeds ---------------------------------------------------

const pngChunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};
// A PNG of rows that are already filtered: each begins with the byte that says how.
function pngOf(width, height, depth, colour, rows, extra = [], interlace = 0) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([depth, colour, 0, 0, interlace], 8);
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    pngChunk("IHDR", header),
    ...extra,
    pngChunk("IDAT", deflateSync(Buffer.concat(rows.map((r) => Buffer.from(r))))),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

test("a PNG of any kind is read: few bits to a pixel, a palette, 16 bits, a colour that is see-through", () => {
  // Two bits a pixel, each the number of a colour; the palette's first three have an opacity.
  const palette = pngChunk("PLTE", Buffer.from([255, 0, 0, 0, 255, 0, 0, 0, 255, 9, 9, 9]));
  const opacities = pngChunk("tRNS", Buffer.from([255, 128, 0]));
  const four = readPng(
    pngOf(
      4,
      2,
      2,
      3,
      [
        [0, 0b00011011],
        [0, 0b11100100],
      ],
      [palette, opacities],
    ),
  );
  assert.deepEqual([four.width, four.height], [4, 2]);
  // biome-ignore format: a pixel to a line
  assert.deepEqual([...four.rgba], [
    255, 0, 0, 255,   0, 255, 0, 128,   0, 0, 255, 0,     9, 9, 9, 255,
    9, 9, 9, 255,     0, 0, 255, 0,     0, 255, 0, 128,   255, 0, 0, 255,
  ]);
  // One bit a pixel, black or white, the row's last byte part used.
  assert.deepEqual(
    [...readPng(pngOf(3, 1, 1, 0, [[0, 0b10100000]])).rgba],
    [255, 255, 255, 255, 0, 0, 0, 255, 255, 255, 255, 255],
  );
  // Sixteen bits a sample: the upper byte is the one kept.
  const deep = readPng(pngOf(1, 1, 16, 6, [[0, 0x12, 0x34, 0xab, 0xcd, 0xff, 0xff, 0x80, 0x00]]));
  assert.deepEqual([...deep.rgba], [0x12, 0xab, 0xff, 0x80]);
  // One colour of a picture without opacity may be named as the see-through one.
  const key = pngChunk("tRNS", Buffer.from([0, 255, 0, 0, 0, 0]));
  assert.deepEqual(
    [...readPng(pngOf(2, 1, 8, 2, [[0, 255, 0, 0, 1, 2, 3]], [key])).rgba],
    [255, 0, 0, 0, 1, 2, 3, 255],
  );

  // Each way a row may be filtered gives back the pixels that were filtered.
  const [w, h] = [5, 5];
  const pixels = Buffer.from(Array.from({ length: w * h * 4 }, (_, i) => (i * 37 + (i >> 3) * 11) & 0xff));
  const rows = [];
  for (let y = 0; y < h; y++) {
    const row = [y];
    for (let x = 0; x < 4 * w; x++) {
      const at = y * 4 * w + x;
      const a = x >= 4 ? pixels[at - 4] : 0;
      const b = y > 0 ? pixels[at - 4 * w] : 0;
      const c = x >= 4 && y > 0 ? pixels[at - 4 * w - 4] : 0;
      const p = a + b - c;
      const paeth =
        Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c)
          ? a
          : Math.abs(p - b) <= Math.abs(p - c)
            ? b
            : c;
      row.push((pixels[at] - [0, a, b, (a + b) >> 1, paeth][y]) & 0xff);
    }
    rows.push(row);
  }
  assert.deepEqual(Buffer.from(readPng(pngOf(w, h, 8, 6, rows)).rgba), pixels);

  assert.throws(() => readPng(Buffer.from("GIF89a and so on")), /not a PNG/);
  assert.throws(() => readPng(pngOf(1, 1, 8, 6, [[0, 1, 2, 3, 4]], [], 1)), /interlaced/);
  assert.throws(() => readPng(pngOf(1, 1, 4, 6, [[0, 1, 2]])), /colour type 6 at 4 bits/);
});

test("a GIF's first picture is read, its see-through colour included", () => {
  // The picture's codes, three bits each, a clearing code before every colour number so
  // that no code grows: clear is 4 and the end is 5 where the colours need two bits.
  const codes = [4, 0, 4, 1, 4, 2, 4, 3, 5];
  const packed = [];
  let bits = 0;
  let held = 0;
  for (const code of codes) {
    bits |= code << held;
    held += 3;
    while (held >= 8) {
      packed.push(bits & 0xff);
      bits >>= 8;
      held -= 8;
    }
  }
  if (held) packed.push(bits & 0xff);
  const gif = Buffer.from([
    ...Buffer.from("GIF89a", "latin1"),
    ...[2, 0, 2, 0, 0x81, 0, 0],
    ...[255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255],
    // The colour numbered 3 is see-through.
    ...[0x21, 0xf9, 4, 1, 0, 0, 3, 0],
    ...[0x2c, 0, 0, 0, 0, 2, 0, 2, 0, 0],
    ...[2, packed.length, ...packed, 0],
    0x3b,
  ]);
  const picture = readGif(gif);
  assert.deepEqual([picture.width, picture.height], [2, 2]);
  assert.deepEqual([...picture.rgba], [255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 0, 0, 0, 0]);
  assert.throws(() => readGif(Buffer.from("not a GIF at all")), /not a GIF/);
});

// ---- what a picture's filters come to ----------------------------------------------------

const svgElement = (text) => parseDocument(text, { xmlMode: true }).children.find((c) => c.type === "tag");

test("a filter that changes colours is a function of a colour; any other is none", () => {
  const filter = svgElement(`<filter color-interpolation-filters="sRGB">
    <feComponentTransfer in="SourceGraphic" result="a"><feFuncR type="table" tableValues="1 0"/>
      <feFuncG type="table" tableValues="1 0"/><feFuncB type="table" tableValues="1 0"/></feComponentTransfer>
    <feComponentTransfer in="a" result="b"><feFuncR type="linear" slope="0.5" intercept="0.25"/>
      <feFuncG type="linear" slope="0.5"/><feFuncB type="linear" slope="2"/></feComponentTransfer>
    <feColorMatrix in="b" type="matrix" values="0 1 0 0 0  1 0 0 0 0  0 0 1 0 0  0 0 0 0.5 0"/></filter>`);
  const colour = colourFilter(filter);
  // Turned over, then scaled, then red and green changed places and the opacity halved.
  const close = (got, want) => {
    for (let i = 0; i < 4; i++) assert.ok(Math.abs(got[i] - want[i]) < 1e-9, `${got} is not ${want}`);
  };
  close(colour.apply([1, 0.5, 0, 1]), [0.25, 0.25, 1, 0.5]);
  close(colour.apply([0, 0, 0.75, 0.5]), [0.5, 0.75, 0.5, 0.25]);
  assert.equal(colourFilter(filter).key, colour.key);

  // On linear light unless it says otherwise: half of white is not the grey written 0.5.
  const half = colourFilter(
    svgElement('<filter><feComponentTransfer><feFuncR type="linear" slope="0.5"/></feComponentTransfer></filter>'),
  );
  assert.ok(Math.abs(half.apply([1, 1, 1, 1])[0] - 0.7354) < 1e-3);
  assert.notEqual(half.key, colour.key);

  assert.equal(colourFilter(svgElement('<filter><feGaussianBlur stdDeviation="2"/></filter>')), null);
  assert.equal(colourFilter(svgElement('<filter><feColorMatrix type="hueRotate" values="90"/></filter>')), null);
  // A step that works on anything but the step before it is no chain.
  const split =
    '<filter><feColorMatrix result="a" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0"/><feComponentTransfer in="SourceGraphic"/></filter>';
  assert.equal(colourFilter(svgElement(split)), null);

  const twice = chained(half, half);
  assert.ok(twice.apply([1, 1, 1, 1])[0] < half.apply([1, 1, 1, 1])[0]);
  assert.equal(chained(null, half), half);
  const rgba = Uint8Array.from([255, 128, 0, 255, 0, 0, 0, 0, 255, 128, 0, 255]);
  mapPixels(rgba, colour);
  assert.deepEqual([...rgba], [64, 64, 255, 128, 128, 191, 255, 0, 64, 64, 255, 128]);
});

test("a shape is worked out as the part of each pixel it covers, and blurred", () => {
  const square = [["M", 1, 1], ["L", 3, 1], ["L", 3, 2.5], ["L", 1, 2.5], ["Z"]]; // biome-ignore format: a path
  const grid = { x: 0, y: 0, width: 4, height: 4, scale: 1 };
  // biome-ignore format: a row to a line
  assert.deepEqual([...coverage(square, false, grid)], [
    0, 0, 0, 0,
    0, 1, 1, 0,
    0, 0.5, 0.5, 0,
    0, 0, 0, 0,
  ]);
  // Two pixels to a unit, from another corner: the same square is twice the size.
  const fine = coverage(square, false, { x: 1, y: 1, width: 4, height: 4, scale: 2 });
  assert.deepEqual([...fine.subarray(0, 4), ...fine.subarray(12, 16)], [1, 1, 1, 1, 0, 0, 0, 0]);
  // A square inside a square, drawn the same way round: a hole by one rule, none by the other.
  const ring = [["M", 0, 0], ["L", 4, 0], ["L", 4, 4], ["L", 0, 4], ["Z"], ["M", 1, 1], ["L", 3, 1], ["L", 3, 3], ["L", 1, 3], ["Z"]]; // biome-ignore format: a path
  assert.equal(coverage(ring, true, grid)[5], 0);
  assert.equal(coverage(ring, false, grid)[5], 1);
  assert.equal(coverage(ring, true, grid)[0], 1);
  // A curve is covered where it bulges: a circle of radius 2 covers about pi times 4.
  const k = 0.5523 * 2;
  const circle = [["M", 4, 2], ["C", 4, 2 + k, 2 + k, 4, 2, 4], ["C", 2 - k, 4, 0, 2 + k, 0, 2], ["C", 0, 2 - k, 2 - k, 0, 2, 0], ["C", 2 + k, 0, 4, 2 - k, 4, 2], ["Z"]]; // biome-ignore format: a path
  const area = coverage(circle, false, grid).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(area - Math.PI * 4) < 0.2, `the circle covers ${area}`);

  // A blur spreads a dot and keeps how much there is of it, where it stays inside.
  const dot = new Float32Array(81);
  dot[40] = 1;
  const soft = blur(dot, 9, 9, 1);
  assert.ok(soft[40] < 0.2 && soft[40] > soft[41] && soft[41] > soft[42]);
  assert.equal(soft[39], soft[41]);
  assert.equal(soft[31], soft[49]);
  assert.ok(Math.abs(soft.reduce((a, b) => a + b, 0) - 1) < 0.01);
  assert.equal(blur(dot, 9, 9, 0), dot);
});

// ---- a picture drawn as SVG ---------------------------------------------------------------

const FEW = readFileSync(new URL("./fixtures/typeset/inter-few.woff2", import.meta.url)).toString("base64");
const FACE = `@font-face{font-family:"f0";src:url(data:font/woff2;base64,${FEW})}`;
const pictureOf = (inside, view = "0 0 100 50") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50" viewBox="${view}" data-clip="${view}">${inside}</svg>`;

// A picture drawn on a page of its size: what the drawer said of it, and the PDF as
// another reader finds it, with each form's content as text, the picture's own last.
async function drawnPicture(svg) {
  const doc = new PdfDocument();
  const said = [];
  const form = new PictureDrawer(doc, faces).draw(svg, (message) => said.push(message));
  const content = new Content(form.height);
  content.image(form, 0, 0, form.width, form.height);
  doc.addPage(content, form.width);
  const pdf = await PDFDocument.load(doc.finish(), { updateMetadata: false });
  const forms = [];
  const kinds = {};
  for (const [, object] of pdf.context.enumerateIndirectObjects()) {
    const dict = object instanceof PDFRawStream ? object.dict : object instanceof PDFDict ? object : null;
    const kind = dict?.get(PDFName.of("Subtype"))?.toString() ?? dict?.get(PDFName.of("Type"))?.toString();
    if (!kind) continue;
    kinds[kind] = (kinds[kind] ?? 0) + 1;
    if (kind === "/Form" || kind === "/Pattern")
      forms.push({ dict, kind, text: inflateSync(Buffer.from(object.contents)).toString("latin1") });
  }
  return { said, form, pdf, forms, kinds, own: forms.at(-1) };
}

test("a picture is a form of its own size, and what its view does not show is left out", async () => {
  const svg = pictureOf(
    `<style>text{white-space:pre}${FACE}.t0{font-family:"f0";font-weight:normal;font-style:normal;font-size:10px;fill:rgb(255, 0, 0)}</style>
     <defs><clipPath id="c"><rect x="0" y="0" width="5" height="5"/></clipPath><clipPath id="far"><rect x="900" y="0" width="5" height="5"/></clipPath></defs>
     <rect x="110" y="20" width="10" height="10" fill="rgb(0, 0, 255)"/>
     <rect x="900" y="20" width="10" height="10" fill="rgb(1, 1, 1)"/>
     <text class="t0" x="112" y="40" textLength="30" lengthAdjust="spacing">fi A</text>
     <text class="t0" x="900" y="40">A</text>
     <g clip-path="url(#far)"><rect x="100" y="10" width="100" height="50" fill="rgb(2, 2, 2)"/></g>
     <g clip-path="url(#c)" transform="translate(150 20)"><path d="M0 0h20v20h-20Z" fill="#0f0" stroke="black" stroke-width="2" stroke-dasharray="3 1" stroke-linecap="round"/></g>`,
    "100 10 100 50",
  );
  const { said, form, own, kinds } = await drawnPicture(svg);
  assert.deepEqual(said, []);
  assert.deepEqual([form.width, form.height], [100, 50]);
  // The form's box is the view, and its matrix makes that the unit square, turned over.
  assert.equal(own.dict.get(PDFName.of("BBox")).toString(), "[ 100 10 200 60 ]");
  assert.equal(own.dict.get(PDFName.of("Matrix")).toString(), "[ 0.01 0 0 -0.02 -1 1.2 ]");
  assert.equal(kinds["/Form"], 1);

  // The rect and the text inside the view are drawn; those far from it, and the group
  // whose clip is far from it, are not: one rect, one run of text.
  assert.match(own.text, /0 0 1 rg\n110 20 m 120 20 l 120 30 l 110 30 l h f/);
  assert.equal(own.text.match(/ rg/g).length, 3);
  assert.equal(own.text.match(/BT/g).length, 1);
  assert.doesNotMatch(own.text, /900/);
  // Text is upright in a picture drawn upside down, in the picture's own font, and the
  // gaps between its glyphs make up the width it is to have.
  assert.match(
    own.text,
    /BT\n1 0 0 rg\n\/F1 10 Tf\n1 0 0 -1 112 40 Tm\n\[<[0-9a-f]{4}>-?[\d.]+<[0-9a-f]{4}>.*\] TJ\nET/,
  );
  assert.equal(kinds["/CIDFontType2"], 1);
  // A group that is moved and clipped: the move, the clip, then the shape with its outline.
  assert.match(
    own.text,
    /q\n1 0 0 1 150 20 cm\n0 0 m 5 0 l 5 5 l 0 5 l h W n\nq\n0 1 0 rg\n0 0 0 RG 2 w\n1 J 0 j 4 M\n\[3 1\] 0 d\n0 0 m 20 0 l 20 20 l 0 20 l h B\nQ\nQ/,
  );
});

test("a picture's text is thickened or slanted where its class asks that of a plain face", async () => {
  const rule = (name, more) => `.${name}{font-family:"f0","f9";font-size:12px;fill:#000;${more}}`;
  const { said, own } = await drawnPicture(
    pictureOf(`<style>${FACE}${rule("b", "font-weight:bold;font-style:normal")}${rule("i", "font-weight:normal;font-style:italic")}</style>
      <text class="b" x="5" y="20">A</text><text class="i" x="5" y="40">A</text>
      <g opacity="0.4"><text class="i" x="50" y="40" text-anchor="end" dominant-baseline="central">A</text></g>
      <text class="b" x="50" y="20"> </text><text class="b" x="60" y="20">fi\nA</text>`),
  );
  assert.deepEqual(said, []);
  // Bold is the outline drawn as well as the fill, a 24th of the size wide at this size.
  assert.match(own.text, /q\nBT\n0 0 0 rg\n0 0 0 RG 0\.\d+ w 1 j 2 Tr\n\/F1 12 Tf\n1 0 0 -1 5 20 Tm/);
  assert.match(own.text, /1 0 0\.25 -1 5 40 Tm/);
  // A group's opacity round one text is the text's own; the text ends at its x, with
  // the middle of the face's height on its y.
  assert.match(own.text, /q\n\/GS1 gs\nBT\n0 0 0 rg\n\/F1 12 Tf\n1 0 0\.25 -1 (4\d\.\d+) (4\d\.\d+) Tm/);
  // A text of spaces draws nothing, and a line's end in a text is a space.
  assert.equal(own.text.match(/BT/g).length, 4);
});

test("a picture reports what it has no rule for, once, and a text with no font of its own", async () => {
  const { said, own } = await drawnPicture(
    pictureOf(`<style>.t{font-family:"Segoe UI";font-size:12px}.m{font-family:monospace;font-size:12px;font-weight:bold}
        div{fill:red}</style>
      <foreignObject x="0" y="0" width="5" height="5"/><foreignObject x="0" y="0" width="5" height="5"/>
      <rect x="0" y="0" width="5" height="5" fill="rebeccapurple" wobble="1" transform="skewX(10)"/>
      <rect x="0" y="0" width="5" height="5" filter="url(#none)"/>
      <text class="t" x="5" y="20">A</text><text class="m" x="5" y="40">A</text>`),
  );
  assert.deepEqual(said, [
    'a style rule for "div"',
    "a foreignObject element",
    "the attribute wobble of a rect",
    "the transform skewX(10)",
    'the colour "rebeccapurple"',
    "the filter url(#none)",
    "text in a font the picture does not hold",
  ]);
  // A text that asks for any monospaced face is set in the book's, at its own bold weight.
  assert.match(own.text, /BT\n0 0 0 rg\n\/F1 12 Tf\n1 0 0 -1 5 40 Tm/);
});

// A font's tables as a WOFF2 file with every table as it is: the plain form, which a
// file may use for glyf, loca and hmtx as well.
function packedPlain(tables) {
  const entries = [];
  for (const [tag, body] of tables) {
    // The number 63 says the tag follows; glyf and loca are as they are at version 3.
    const version = tag === "glyf" || tag === "loca" ? 3 : 0;
    const length = [];
    for (let v = body.length; ; v = Math.floor(v / 128)) {
      length.unshift((v % 128) | (length.length ? 0x80 : 0));
      if (v < 128) break;
    }
    entries.push(Buffer.from([(version << 6) | 63]), Buffer.from(tag, "latin1"), Buffer.from(length));
  }
  const data = brotliCompressSync(Buffer.concat([...tables.values()]));
  const header = Buffer.alloc(48);
  header.writeUInt32BE(0x774f4632, 0);
  header.writeUInt32BE(0x00010000, 4);
  header.writeUInt16BE(tables.size, 12);
  header.writeUInt32BE(data.length, 20);
  return Buffer.concat([header, ...entries, data]);
}

test("what a PDF cannot hold of a picture's font is reported of each picture, unless accepted of it", async () => {
  const few = new Font(woff2ToSfnt(readFileSync(new URL("./fixtures/typeset/inter-few.woff2", import.meta.url))));
  // The same font unpacked from the plain form is the same font.
  const plain = new Font(woff2ToSfnt(packedPlain(few.tables)));
  assert.equal(plain.psName, few.psName);
  assert.deepEqual([...plain.advances], [...few.advances]);
  assert.ok(plain.tables.get("glyf").equals(few.tables.get("glyf")));

  const pictureIn = (extra) => {
    const tables = new Map([...few.tables, [extra, Buffer.alloc(16)]]);
    const face = `@font-face{font-family:"f0";src:url(data:font/woff2;base64,${packedPlain(tables).toString("base64")})}`;
    return pictureOf(
      `<style>${face}.t{font-family:"f0";font-size:12px;fill:#000}</style><text class="t" x="5" y="20">A</text>`,
    );
  };
  const drawer = new PictureDrawer(new PdfDocument(), faces);
  const saidOf = (svg, accepted) => {
    const said = [];
    drawer.draw(svg, (message) => said.push(message), accepted);
    return said;
  };
  const colours = [`text in ${few.psName}, whose glyphs have colours, drawn in one`];
  const variable = [`text in ${few.psName}, a variable font, which is drawn as it is by default`];
  assert.deepEqual(saidOf(pictureIn("COLR")), colours);
  // A second picture with the same font is told the same, though the font is read once.
  assert.deepEqual(saidOf(pictureIn("COLR")), colours);
  assert.deepEqual(saidOf(pictureIn("COLR"), ["colours"]), []);
  assert.deepEqual(saidOf(pictureIn("COLR"), ["variable"]), colours);
  assert.deepEqual(saidOf(pictureIn("gvar")), variable);
  assert.deepEqual(saidOf(pictureIn("gvar"), ["variable"]), []);

  // The book accepts it of the pictures the design names, and of no other.
  const figure = (src) =>
    `<div class="fig-wrap" data-kind="picture"><div class="fig-container"><img src="${src}" alt="A picture" width="100" height="50"></div></div>`;
  const result = typesetBook(
    readBook(bookOf(`<h2 id="ch-a-t">A</h2>${figure("a/named.svg")}${figure("a/other.svg")}`)),
    {
      lightPalette: PALETTE,
      pixels: () => assert.fail("no bitmap"),
      svg: () => pictureIn("COLR"),
      style: { ...STYLE, acceptedPictures: { "a/named.svg": ["colours"] } },
    },
  );
  assert.deepEqual(result.problems, [`the picture a/other.svg: ${colours[0]} (in "Running head")`]);
  // The pictures the owner accepted are named by the addresses the book gives them, each
  // with what is accepted of it in the words the drawer knows.
  for (const [src, accepted] of Object.entries(STYLE.acceptedPictures)) {
    assert.match(src, /^[^\\]+\/Images\/[^/]+\.svg$/, src);
    assert.ok(accepted.length > 0 && accepted.every((what) => what === "colours" || what === "variable"), src);
  }
});

test("the subsets of one face that pictures embed are one font, with each glyph once", async () => {
  // Two cuts of the book's Inter, as two pictures would embed (perf/make-woff2-fixture.py).
  const packed = (file) => readFileSync(new URL(`./fixtures/typeset/${file}`, import.meta.url));
  const few = new Font(woff2ToSfnt(packed("inter-few.woff2")));
  const more = new Font(woff2ToSfnt(packed("inter-more.woff2")));
  // They number the glyphs they share differently: i, and the parts of the accented e.
  assert.notEqual(few.glyphOf(0x69), more.glyphOf(0x69));
  // One glyph that draws two characters, as most fonts draw both spaces with one.
  few.cmap.set(0xa0, few.glyphOf(0x20));

  const fonts = new JoinedFonts();
  const [a, b] = [fonts.part(few), fonts.part(more)];
  const font = a.font;
  assert.equal(b.font, font);
  assert.equal(font.psName, few.psName);
  assert.deepEqual([font.unitsPerEm, font.ascent, font.fixedPitch], [few.unitsPerEm, few.ascent, false]);
  // Each of these cuts has the box of its own glyphs; the font's holds both.
  assert.notDeepEqual(few.bbox, more.bbox);
  assert.deepEqual(
    font.bbox,
    [0, 1]
      .map((i) => Math.min(few.bbox[i], more.bbox[i]))
      .concat([2, 3].map((i) => Math.max(few.bbox[i], more.bbox[i]))),
  );
  // Until a picture draws, the font holds the mark for a missing glyph alone.
  assert.equal(font.numGlyphs, 1);

  // A composed glyph brings its parts, which come first: the e and its accent, then the
  // accented e; the i without its dot, the dot, the i.
  const first = a.shaped(few.shape("\u{E9}i"));
  assert.deepEqual(first.glyphs, [3, 6]);
  // The second subset's glyphs are the first's where they are the same glyph, whatever
  // each subset calls them, and only the new one is taken.
  const shaped = more.shape("i\u{E9}B");
  const second = b.shaped(shaped);
  assert.deepEqual(second.glyphs, [6, 3, 7]);
  assert.deepEqual(second.advances, shaped.advances);
  assert.deepEqual(second.chars, shaped.chars);
  assert.equal(font.numGlyphs, 8);
  assert.deepEqual(
    second.glyphs.map((g) => font.advances[g]),
    shaped.glyphs.map((g) => more.advances[g]),
  );

  // The shared font's tables: each glyph's bytes as its subset has them, and a composed
  // glyph naming its parts by the shared font's numbers.
  const glyphsOf = (tables) => {
    const [loca, glyf] = [tables.get("loca"), tables.get("glyf")];
    const long = tables.get("head").readInt16BE(50) === 1;
    const at = (g) => (long ? loca.readUInt32BE(4 * g) : 2 * loca.readUInt16BE(2 * g));
    return (g) => glyf.subarray(at(g), at(g + 1));
  };
  const [ofFont, ofFew, ofMore] = [glyphsOf(font.tables), glyphsOf(few.tables), glyphsOf(more.tables)];
  assert.equal(font.tables.get("maxp").readUInt16BE(4), 8);
  assert.equal(font.tables.get("hhea").readUInt16BE(34), 8);
  assert.equal(font.tables.get("hmtx").length, 32);
  assert.ok(ofFont(0).equals(ofFew(0)));
  assert.ok(ofFont(7).subarray(0, ofMore(1).length).equals(ofMore(1)), "B, which the second subset alone has");
  const accented = ofFont(3);
  assert.equal(accented.readInt16BE(0), -1);
  assert.deepEqual(
    [...componentOffsets(accented)].map((o) => accented.readUInt16BE(o)),
    [1, 2],
  );
  assert.ok(ofFont(1).subarray(0, ofFew(2).length).equals(ofFew(2)));
  assert.equal(font.tables.get("hmtx").readUInt16BE(4 * 3), few.advances[3]);
  // A left side bearing goes with its glyph.
  assert.equal(font.tables.get("hmtx").readInt16BE(4 * 7 + 2), more.tables.get("hmtx").readInt16BE(4 * 1 + 2));

  // A glyph stands for the plainest character its subset draws with it, and a no-break
  // space stands for a space: drawn with the space's glyph, as the first subset draws
  // it, or with a glyph of its own drawn alike, as the second does.
  const space = b.shaped(more.shape(" ")).glyphs[0];
  assert.notEqual(more.glyphOf(0xa0), more.glyphOf(0x20));
  assert.deepEqual(a.shaped(few.shape("\u{A0} ")).glyphs, [space, space]);
  assert.equal(b.shaped(more.shape("\u{A0}")).glyphs[0], space);
  assert.equal(font.numGlyphs, 9);
  // A character its subset lacks is the mark for a missing glyph, which is not glyph 0:
  // that one stands for no text.
  const lacking = a.shaped(few.shape("Z")).glyphs[0];
  assert.notEqual(lacking, 0);
  // The tables are built again of the glyphs the font holds by now.
  const now = glyphsOf(font.tables);
  assert.ok(now(lacking).equals(now(0)));
  assert.equal(font.tables.get("maxp").readUInt16BE(4), 10);

  // A subset with other hinting programs is of another face: a glyph's own
  // instructions call the programs it was cut with.
  const hinted = new Font(woff2ToSfnt(packedPlain(new Map([...more.tables, ["fpgm", Buffer.from([0xb0, 0x00])]]))));
  assert.notEqual(fonts.part(hinted).font, font);

  // Two pictures, each with its own subset, drawn into one document: one font, which
  // holds what the two show and nothing they hold out of view.
  const doc = new PdfDocument();
  const drawer = new PictureDrawer(doc, faces);
  for (const [file, text] of [
    ["inter-few.woff2", "\u{E9}i"],
    ["inter-more.woff2", "i\u{E9}B"],
  ]) {
    const face = `@font-face{font-family:"f0";src:url(data:font/woff2;base64,${packed(file).toString("base64")})}`;
    const form = drawer.draw(
      pictureOf(`<style>${face}.t{font-family:"f0";font-size:10px;fill:#000}</style>
        <text class="t" x="5" y="20">${text}</text><text class="t" x="500" y="20">i i</text>`),
      (message) => assert.fail(message),
    );
    const content = new Content(form.height);
    content.image(form, 0, 0, form.width, form.height);
    doc.addPage(content, form.width);
  }
  const pdf = await PDFDocument.load(doc.finish(), { updateMetadata: false });
  const found = { fonts: [], programs: [], texts: [] };
  for (const [, object] of pdf.context.enumerateIndirectObjects()) {
    const dict = object instanceof PDFRawStream ? object.dict : object instanceof PDFDict ? object : null;
    if (dict?.get(PDFName.of("Subtype"))?.toString() === "/CIDFontType2") found.fonts.push(dict);
    // The XMP packet is the one stream stored as it is.
    if (!(object instanceof PDFRawStream) || dict.get(PDFName.of("Type"))?.toString() === "/Metadata") continue;
    const body = inflateSync(Buffer.from(object.contents));
    if (dict.has(PDFName.of("Length1"))) found.programs.push(body);
    else if (body.includes("beginbfchar")) found.texts.push(body.toString("latin1"));
  }
  assert.equal(found.fonts.length, 1);
  assert.equal(found.programs.length, 1);
  assert.match(found.fonts[0].get(PDFName.of("BaseFont")).toString(), /^\/[A-Z]{6}\+Inter-Regular$/);
  const tables = new Map();
  const program = found.programs[0];
  for (let i = 0; i < program.readUInt16BE(4); i++) {
    const o = 12 + 16 * i;
    const [at, length] = [program.readUInt32BE(o + 8), program.readUInt32BE(o + 12)];
    tables.set(program.toString("latin1", o, o + 4), program.subarray(at, at + length));
  }
  assert.equal(tables.get("maxp").readUInt16BE(4), 8);
  // Each glyph gives its character back: the accented e is 3, the i 6 and the B 7.
  assert.match(found.texts[0], /<0003> <00E9>\n<0006> <0069>\n<0007> <0042>/);
  // The two pictures' forms draw with the one font, in the glyphs' shared numbers.
  const drawn = [];
  for (const [, object] of pdf.context.enumerateIndirectObjects()) {
    if (object instanceof PDFRawStream && object.dict.get(PDFName.of("Subtype"))?.toString() === "/Form")
      drawn.push(/\[(<.*>)\] TJ/.exec(inflateSync(Buffer.from(object.contents)).toString("latin1"))[1]);
  }
  assert.deepEqual(drawn, ["<00030006>", "<000600030007>"]);
});

test("opacity, blending and masks compose a group as one; opacity round one thing is its own", async () => {
  const { said, own, forms, pdf } = await drawnPicture(
    pictureOf(`<defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" style="mask-type:alpha">
        <circle cx="10" cy="10" r="8"/></mask></defs>
      <g opacity="0.5"><rect x="0" y="0" width="10" height="10" fill="rgba(255, 0, 0, 0.5)"/></g>
      <g opacity="0.5"><rect x="20" y="0" width="10" height="10" fill="#f00"/><rect x="25" y="5" width="10" height="10" fill="#00f"/></g>
      <g style="isolation:isolate;mix-blend-mode:hard-light"><rect x="40" y="0" width="10" height="10" fill="#0f0"/></g>
      <g mask="url(#m)"><rect x="0" y="0" width="20" height="20" fill="#0ff"/></g>
      <g opacity="0"><rect x="60" y="0" width="10" height="10"/></g>`),
  );
  assert.deepEqual(said, []);
  const states = {};
  const resources = own.dict.lookup(PDFName.of("Resources"), PDFDict);
  for (const [name, value] of resources.lookup(PDFName.of("ExtGState"), PDFDict).entries())
    states[name.toString()] = pdf.context.lookup(value, PDFDict);
  const stateOf = (pattern) => states[pattern.exec(own.text)[1]];
  // One thing in a group: its fill is as opaque as the two say together, and no form is made.
  assert.equal(
    stateOf(/q\n(\/GS\d+) gs\n1 0 0 rg\n0 0 m/)
      .get(PDFName.of("ca"))
      .toString(),
    "0.25",
  );
  // Two things that overlap are a form, drawn half opaque as one.
  const [, twoState] = /q\n(\/GS\d+) gs\n\/Fm\d+ Do\nQ/.exec(own.text);
  assert.equal(states[twoState].get(PDFName.of("ca")).toString(), "0.5");
  assert.equal(forms.length, 5, "a form for each group composed as one, the mask's, and the picture's own");
  const two = forms.find((f) => /20 0 m/.test(f.text));
  assert.match(two.text, /^1 0 0 rg\n20 0 m .* f\n0 0 1 rg\n25 5 m .* f$/);
  assert.equal(two.dict.lookup(PDFName.of("Group"), PDFDict).get(PDFName.of("S")).toString(), "/Transparency");
  // A blended group is a form drawn in the blend's mode; a masked one is drawn through
  // the mask's form, whose own opacity is what masks.
  assert.ok(Object.values(states).some((s) => s.get(PDFName.of("BM"))?.toString() === "/HardLight"));
  const masked = Object.values(states).find((s) => s.has(PDFName.of("SMask")));
  const mask = masked.lookup(PDFName.of("SMask"), PDFDict);
  assert.equal(mask.get(PDFName.of("S")).toString(), "/Alpha");
  assert.match(
    inflateSync(Buffer.from(mask.lookup(PDFName.of("G"), PDFRawStream).contents)).toString("latin1"),
    /^0 0 0 rg\n18 10 m .* c h f$/,
  );
  // What is wholly transparent is not drawn.
  assert.doesNotMatch(own.text, /60 0 m/);
});

test("a nested picture is a form kept by its text; a filter of colours is applied to what is under it", async () => {
  const icon =
    "data:image/svg+xml,&lt;svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 4'&gt;&lt;style&gt;&lt;![CDATA[.a{fill:%23ff0000}]]&gt;&lt;/style&gt;&lt;rect class='a' width='8' height='2'/&gt;&lt;rect y='2' width='8' height='2' fill='currentColor'/&gt;&lt;/svg&gt;";
  const dot = pngOf(1, 1, 8, 6, [[0, 255, 255, 255, 255]]).toString("base64");
  const svg = pictureOf(`<defs>
      <image id="i" width="1" height="1" preserveAspectRatio="none" href="${icon}"/>
      <image id="p" width="1" height="1" preserveAspectRatio="none" href="data:image/png;base64,${dot}"/>
      <image id="e" width="1" height="1" preserveAspectRatio="none" href="data:image/png;base64,"/>
      <filter id="f" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope="0.5"/></feComponentTransfer></filter>
      <g id="g" filter="url(#f)"><use href="#i"/></g><g id="q" filter="url(#f)"><use href="#p"/></g>
    </defs>
    <use href="#i" transform="translate(10 10) scale(16 8)"/><use href="#i" transform="translate(40 10) scale(16 8)"/>
    <use href="#g" transform="translate(70 10) scale(16 8)"/>
    <use href="#p" transform="translate(10 30) scale(4 4)"/><use href="#q" transform="translate(20 30) scale(4 4)"/>
    <use href="#e" transform="translate(30 30) scale(4 4)"/>
    <rect x="50" y="30" width="4" height="4" fill="#ffffff" filter="url(#f)"/>`);
  const { said, own, forms, kinds, pdf } = await drawnPicture(svg);
  assert.deepEqual(said, []);
  // The icon is in the PDF once as it is and once under the filter, however often it is drawn.
  assert.equal(forms.length, 3);
  const [plain, filtered] = forms;
  assert.equal(plain.dict.get(PDFName.of("BBox")).toString(), "[ 0 0 8 4 ]");
  assert.equal(plain.dict.get(PDFName.of("Matrix")).toString(), "[ 0.125 0 0 0.25 0 0 ]");
  // Its rules are its own, read from inside the CDATA, and currentColor is black there.
  assert.equal(plain.text, "1 0 0 rg\n0 0 m 8 0 l 8 2 l 0 2 l h f\n0 0 0 rg\n0 2 m 8 2 l 8 4 l 0 4 l h f");
  assert.match(filtered.text, /^0\.5 0 0 rg/);
  assert.equal(own.text.match(/\/Fm1 Do/g).length, 2);
  assert.match(own.text, /q\n16 0 0 8 10 10 cm\nq\n1 0 0 1 0 0 cm\n\/Fm1 Do\nQ\nQ/);
  // A bitmap is turned back the right way up; under the filter it is another bitmap,
  // its pixels changed. A picture of no bytes is nothing.
  assert.match(own.text, /q\n1 0 0 -1 0 1 cm\n\/Im1 Do\nQ/);
  assert.equal(kinds["/Image"], 2, "the bitmap as it is, and under the filter");
  const images = [];
  for (const [, object] of pdf.context.enumerateIndirectObjects())
    if (object instanceof PDFRawStream && object.dict.get(PDFName.of("ColorSpace"))?.toString() === "/DeviceRGB")
      images.push([...inflateSync(Buffer.from(object.contents))]);
  assert.deepEqual(images, [[2, 255, 255, 255], [2, 128, 255, 255]]); // biome-ignore format: a picture to a pair
  // The filter is applied to a plain colour too.
  assert.match(own.text, /0\.5 1 1 rg\n50 30 m/);
});

test("a blurred shape is a picture of the blur, and a shadow of text is the text with a soft edge", async () => {
  const { said, own, kinds, pdf } = await drawnPicture(
    pictureOf(`<style>${FACE}.t{font-family:"f0";font-size:12px;fill:rgb(255, 255, 255)}</style><defs>
        <filter id="b" filterUnits="userSpaceOnUse" x="0" y="0" width="60" height="50"><feGaussianBlur stdDeviation="3"/></filter>
        <filter id="s"><feGaussianBlur in="SourceAlpha" stdDeviation="0.5" result="b"/><feOffset in="b" dx="1" dy="2" result="o"/>
          <feFlood flood-color="rgb(0, 0, 255)"/><feComposite in2="o" operator="in"/></filter>
        <filter id="wide"><feGaussianBlur in="SourceAlpha" stdDeviation="4" result="b"/><feOffset in="b" dx="1" dy="2" result="o"/>
          <feFlood flood-color="rgb(0, 255, 0)"/><feComposite in2="o" operator="in"/></filter></defs>
      <rect x="20" y="20" width="20" height="10" fill="rgba(255, 0, 0, 0.5)" filter="url(#b)"/>
      <g filter="url(#s)"><text class="t" x="70" y="20">A</text></g>
      <g filter="url(#wide)"><text class="t" x="70" y="40">A</text></g>`),
  );
  assert.deepEqual(said, []);
  // The blur reaches three times its measure beyond the shape, one pixel to a unit at this
  // measure: a picture of 38 by 28, placed 9 units out from the shape and turned back.
  assert.match(own.text, /q 38 0 0 -28 11 39 cm \/Sd1 Do Q/);
  assert.equal(kinds["/Image"], 2, "the colour, of one pixel, and how opaque it is");
  let cover = null;
  for (const [, object] of pdf.context.enumerateIndirectObjects())
    if (object instanceof PDFRawStream && object.dict.get(PDFName.of("ColorSpace"))?.toString() === "/DeviceGray")
      cover = object;
  assert.deepEqual(
    [cover.dict.get(PDFName.of("Width")).toString(), cover.dict.get(PDFName.of("Height")).toString()],
    ["38", "28"],
  );
  const alpha = inflateSync(Buffer.from(cover.contents));
  // The shape is half opaque, and ten units high under a blur of three: nine tenths of
  // it are left at its middle. Nothing at the picture's corner.
  assert.ok(Math.abs(alpha[14 * 38 + 19] - 115) <= 2, `the middle is ${alpha[14 * 38 + 19]}`);
  assert.equal(alpha[0], 0);
  assert.ok(alpha[9 * 38 + 9] > 20 && alpha[9 * 38 + 9] < 50, "a quarter of the fill at the shape's corner");
  // The shadow is the text in the shadow's colour, moved, with an outline for the soft edge;
  // one too soft for that is left out.
  assert.match(
    own.text,
    /q\n1 0 0 1 1 2 cm\nq\n\/GS\d+ gs\nBT\n0 0 1 rg\n0 0 1 RG 1 w 1 j 2 Tr\n\/F1 12 Tf\n1 0 0 -1 70 20 Tm/,
  );
  assert.equal(own.text.match(/BT/g).length, 1);
});

test("a gradient fills a shape as a shading, a mask where it is part transparent, a pattern where it starts again", async () => {
  const { said, own, forms, kinds } = await drawnPicture(
    pictureOf(`<defs>
        <linearGradient id="a" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="10" y2="0">
          <stop offset="0" stop-color="rgb(255, 0, 0)"/><stop offset="0.5" stop-color="#00ff00"/><stop offset="100%" style="stop-color:#0000ff"/></linearGradient>
        <linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient>
        <linearGradient id="r" gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="43" y2="4" spreadMethod="repeat">
          <stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
        <radialGradient id="c" href="#a" gradientUnits="userSpaceOnUse" cx="80" cy="10" fx="78" fy="8" r="10"/></defs>
      <rect x="0" y="0" width="10" height="10" fill="url(#a)"/>
      <rect x="20" y="0" width="10" height="20" fill="url(#t)"/>
      <g transform="translate(1 2)"><rect x="40" y="0" width="30" height="30" fill="url(#r)"/></g>
      <circle cx="80" cy="10" r="10" fill="url(#c)"/>`),
  );
  assert.deepEqual(said, []);
  const resources = own.dict.lookup(PDFName.of("Resources"), PDFDict);
  const shadings = resources.lookup(PDFName.of("Shading"), PDFDict);
  const shadingOf = (pattern) => shadings.lookup(PDFName.of(pattern.exec(own.text)[1]), PDFDict);
  // The shape is the clip, and the gradient is drawn in it: two straight pieces between three stops.
  const plain = shadingOf(/q\n0 0 m 10 0 l 10 10 l 0 10 l h W n\n\/(Sh\d+) sh\nQ/);
  assert.equal(plain.get(PDFName.of("Coords")).toString(), "[ 0 0 10 0 ]");
  const fn = plain.lookup(PDFName.of("Function"), PDFDict);
  assert.equal(fn.get(PDFName.of("Bounds")).toString(), "[ 0.5 ]");
  assert.equal(
    fn.lookup(PDFName.of("Functions"), PDFArray).lookup(1, PDFDict).get(PDFName.of("C1")).toString(),
    "[ 0 0 1 ]",
  );
  // One placed by its shape's box, part transparent: a mask of greys under the colours.
  assert.match(own.text, /q\n20 0 m 30 0 l 30 20 l 20 20 l h W n\n10 0 0 20 20 0 cm\n\/GS\d+ gs\n\/Sh\d+ sh\nQ/);
  const greys = forms.find(
    (f) => f.dict.lookup(PDFName.of("Group"), PDFDict)?.get(PDFName.of("CS"))?.toString() === "/DeviceGray",
  );
  assert.match(greys.text, /^\/Sh\d+ sh$/);
  // A radial one takes its stops from the gradient it names, and begins at its focus.
  assert.equal(
    shadingOf(/c h W n\n\/(Sh\d+) sh\nQ/)
      .get(PDFName.of("Coords"))
      .toString(),
    "[ 78 8 0 80 10 10 ]",
  );
  // One that starts again is a tile of one turn, five units long, laid along the gradient's
  // line from where the gradient begins, in the picture's coordinates whatever moved the shape.
  assert.equal(kinds["/Pattern"], 1);
  const tile = forms.find((f) => f.kind === "/Pattern");
  assert.equal(tile.dict.get(PDFName.of("XStep")).toString(), "5");
  assert.equal(tile.dict.get(PDFName.of("Matrix")).toString(), "[ 0.6 0.8 -0.8 0.6 41 2 ]");
  assert.match(own.text, /q\n1 0 0 1 1 2 cm\nq\n\/Pattern cs \/Pt1 scn\n40 0 m 70 0 l 70 30 l 40 30 l h f\nQ\nQ/);
});

test("a book's picture that is SVG is drawn once, however many pages show it", async () => {
  const figure =
    '<div class="fig-wrap" data-kind="picture"><div class="fig-container"><img src="a/b.svg" alt="A picture" width="100" height="50"></div></div>';
  const html = bookOf(`<h2 id="ch-a-t">A</h2>${figure}<p>Between.</p>${figure}`);
  const asked = [];
  const result = typesetBook(readBook(html), {
    lightPalette: PALETTE,
    pixels: () => assert.fail("no bitmap"),
    svg: (src) => {
      asked.push(src);
      return pictureOf(
        '<rect x="0" y="0" width="100" height="50" fill="#f00"/><rect x="0" y="0" width="5" height="5" wobble="1"/>',
      );
    },
  });
  assert.deepEqual(asked, ["a/b.svg"]);
  assert.deepEqual(result.problems, ['the picture a/b.svg: the attribute wobble of a rect (in "Running head")']);
  const pdf = await PDFDocument.load(result.bytes, { updateMetadata: false });
  const page = pdf.getPages()[0];
  const drawn = pageContent(page);
  // Shown at its size in the book's units, three quarters of a point to a pixel.
  assert.equal(drawn.match(/q 75 0 0 37\.5 [\d.]+ [\d.]+ cm \/Fm1 Do Q/g).length, 2);
  const forms = page.node.lookup(PDFName.of("Resources"), PDFDict).lookup(PDFName.of("XObject"), PDFDict);
  assert.equal(forms.entries().length, 1);
});

// The build's side of the volumes (builder/book-typeset.mjs, book/typeset/volumes.mjs).
const CHART = '<div class="fig-wrap" data-svg-src="assets/images/gantt.svg"><svg width="1"></svg></div>';
const titlePage = (n) => `<section class="title-page" id="title-page-${n}" data-file="v${n}.pdf"></section>`;

test("the build cuts each volume into pieces at its dividers, by weight, with what each needs of before", () => {
  const doc = (body) => `<!DOCTYPE html><html lang="en"><head><title>B</title></head><body>${body}</body></html>`;
  const page = (text) => `<article class="page" id="p${text.length}"><h2>${text}</h2><h3>x</h3></article>`;
  const part = (silent = "") => `<article class="part-divider${silent}" id="pt"></article>`;
  const chapter = (silent = "") => `<article class="chapter-divider${silent}" id="ch"></article>`;
  const html = doc(
    titlePage(1) +
      part() +
      page("a".repeat(50)) +
      chapter(" silent") +
      page("b".repeat(50)) +
      page("c".repeat(50)) +
      titlePage(2) +
      chapter() +
      page(`d${CHART}`),
  );
  const plan = bookChunks(html, { target: 1 });
  assert.equal(html.slice(0, plan.headEnd).endsWith("<body>"), true);
  assert.equal(html.slice(plan.tailStart), "</body></html>");
  // A piece begins at a title page or a divider, never at a page, which may share its first page.
  assert.deepEqual(
    plan.volumes.map((v) => v.chunks.map((c) => [c.from, c.to])),
    [
      [
        [0, 0],
        [1, 2],
        [3, 5],
      ],
      [
        [6, 6],
        [7, 8],
      ],
    ],
  );
  const [v1, v2] = plan.volumes;
  assert.deepEqual(
    v1.chunks.map((c) => c.partOpen),
    [false, false, true],
  );
  // The headings open: the title page's and the part's titles are of level 1, a silent
  // divider has none, a page's are its <hN>; the stack starts again at a volume.
  assert.deepEqual(v1.chunks[0].headings, []);
  assert.deepEqual(v1.chunks[1].headings, [{ level: 1, depth: 1 }]);
  assert.deepEqual(v1.chunks[2].headings, [
    { level: 1, depth: 1 },
    { level: 2, depth: 2 },
    { level: 3, depth: 3 },
  ]);
  assert.deepEqual(v2.chunks[1].headings, [{ level: 1, depth: 1 }]);
  // The chart's piece, and the part each volume's numbers begin under.
  assert.deepEqual(
    plan.volumes.flatMap((v) => v.chunks.map((c) => c.chart)),
    [false, false, false, false, true],
  );
  assert.equal(v1.startPart, null);
  assert.equal(html.slice(v2.startPart.start, v2.startPart.end), part());
  // With a large weight a volume is one piece, but for the chart's: a piece always begins
  // at the divider before the chart, so that the piece that waits for it is short.
  assert.deepEqual(
    bookChunks(html, { target: 1e9 }).volumes.map((v) => v.chunks.map((c) => [c.from, c.to])),
    [
      [[0, 5]],
      [
        [6, 6],
        [7, 8],
      ],
    ],
  );
});

test("the build knows each id's volume and file, and an id two elements have, but not text that looks like one", () => {
  const html = `<body>${titlePage(1)}<p id="a">x &lt;tab id=""a""</p>${titlePage(2)}<p id="b"></p><p id="b"></p></body>`;
  const { volumeOf, files, twice } = bookIds(html, "book.pdf");
  assert.equal(volumeOf.get("a"), 0);
  assert.equal(volumeOf.get("b"), 1);
  assert.deepEqual(files, ["v1.pdf", "v2.pdf"]);
  assert.deepEqual(twice, ["b"]);
});

test("the chart for paper takes the placeholder's place, and a book with none is left alone", () => {
  const html = `<p>x</p>${CHART}<p>y</p>`;
  const patched = withPaperChart(html, '<svg width="900"><path d="M0,0"/></svg>');
  assert.equal(
    patched,
    '<p>x</p><div class="fig-wrap" data-svg-src="assets/images/gantt.svg"><svg width="900"><path d="M0,0"/></svg></div><p>y</p>',
  );
  assert.equal(withPaperChart("<p>no chart</p>", "<svg/>"), "<p>no chart</p>");
});

test("the bake share gives the pictures, largest first, and their files; nothing when unwritten", () => {
  const sab = newBakeShare();
  assert.equal(readBakeShare(sab), null);
  const files = [
    ["a.svg", "/docs/a.svg"],
    ["b%20c.png", "/docs/b c.png"],
  ];
  const pictures = [
    { src: "d.svg", bytes: 10 },
    { src: "b%20c.png", bytes: 20 },
    { src: "e.svg", bytes: 20 },
    { src: "a.svg", bytes: 30 },
  ];
  writeBakeShare(sab, { pictures, files });
  assert.deepEqual(readBakeShare(sab), { order: ["a.svg", "b%20c.png", "e.svg", "d.svg"], files });
  assert.deepEqual(bakeOrder(pictures), ["a.svg", "b%20c.png", "e.svg", "d.svg"]);
});

test("the bakes take each picture once between them, in order, until none is left", () => {
  const sab = newBakeShare();
  const order = ["a", "b", "c", "d", "e"];
  writeBakeShare(sab, { pictures: order.map((src, i) => ({ src, bytes: 10 - i })), files: [] });
  const takers = [takePictures(sab, order), takePictures(sab, order), takePictures(sab, order)];
  const taken = takers.map(() => []);
  // Turn about, as lanes that end their pictures at different times would.
  for (let live = takers.length; live > 0; ) {
    live = 0;
    takers.forEach((t, k) => {
      const { value, done } = t.next();
      if (!done) {
        taken[k].push(value);
        live++;
      }
    });
  }
  assert.deepEqual(taken, [["a", "d"], ["b", "e"], ["c"]]);
  // A bake that starts after the others are done takes nothing.
  assert.deepEqual([...takePictures(sab, order)], []);
});

test("the volumes' links to one another are checked, and the report is written beside them", () => {
  const dir = mkdtempSync(join(tmpdir(), "typeset-volumes-"));
  try {
    const volume = (n, extra) => ({
      volume: n,
      file: `v${n}.pdf`,
      pages: 10,
      bytes: 1e6,
      ms: 1000,
      problems: [],
      sections: [{ title: `s${n}`, pages: 10 }],
      remote: [],
      named: [],
      ...extra,
    });
    const good = concludeBook(
      [volume(2, { named: ["there"] }), volume(1, { remote: [{ id: "there", file: "v2.pdf" }] })],
      { pdfRoot: dir },
    );
    assert.equal(good.failed, false);
    assert.match(good.lines[0], /^20 pages in 2 volumes, 2\.0 MB$/);
    const report = JSON.parse(readFileSync(join(dir, REPORT_FILE), "utf8"));
    assert.deepEqual(
      report.volumes.map((v) => v.file),
      ["v1.pdf", "v2.pdf"],
    );

    const broken = concludeBook([volume(1, { remote: [{ id: "gone", file: "v2.pdf" }] }), volume(2)], {
      pdfRoot: dir,
    });
    assert.equal(broken.failed, true);
    assert.ok(broken.lines.includes('  v1.pdf: a link goes to "#gone" in v2.pdf, which has no such destination'));

    // A book the reader refused is reported once, however many pieces read it.
    const refused = concludeBook(
      [
        { volume: 1, refused: "no rule for <blink>" },
        { volume: 2, refused: "no rule for <blink>" },
      ],
      { pdfRoot: dir },
    );
    assert.deepEqual(refused, {
      failed: true,
      lines: ["the reader refused the book; no volume was written", "no rule for <blink>"],
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a picture stays with its caption, and the caption holds on to no picture after it", () => {
  const figure =
    '<div class="fig-wrap" data-kind="picture"><div class="fig-container"><img src="a.png" alt="" width="600" height="560"></div></div>';
  const body = `${figure}<p><em>One</em></p>`.repeat(3);
  const { sections, pageCount } = typesetBook(readBook(bookOf(body)), {
    lightPalette: {},
    pixels: () => ({ width: 1, height: 1, rgba: new Uint8Array(4) }),
    svg: () => "",
    faces,
  });
  // Two pictures fit on a page without the second's caption, which takes the picture along.
  assert.equal(pageCount, 3);
  assert.equal(sections[0].pages, 3);
});

describe("text for the website alone, or for the book alone", () => {
  const md = createMarkdownIt({
    highlighter: { render: (code) => `<pre>${code}</pre>` },
    linkTables: null,
    staticFiles: new Set(),
  });
  const pageOf = (rawContent) => ({ rawContent, ext: ".md", frontmatter: {}, permalink: "/x", srcRel: "x.md" });
  const web = (src) => md.render(applyPreRenderRewrites(src, md), {}).trim();
  const book = (src) => md.render(applyPreRenderRewrites(bookPageSource(pageOf(src), md), md), {}).trim();

  // biome-ignore format: a table, one entry per line
  const CASES = [
    ["in a sentence", "Mail us<!-- web --> *here*<!-- /web --><!-- pdf: : `a@b.c` -->.", "Mail us *here*.", "Mail us: `a@b.c`."],
    ["at the start of a line", "One\n<!-- web -->**two**<!-- /web -->\n<!-- pdf: *three* -->\nfour", "One\n**two**\nfour", "One\n*three*\nfour"],
    ["over several lines", "One <!-- web -->two\nthree<!-- /web --><!-- pdf: four\nfive --> six", "One two\nthree six", "One four\nfive six"],
    ["round paragraphs", "a\n\n<!-- web -->\n\n## b\n\nc\n\n<!-- /web -->\n\n<!-- pdf:\n\n- d\n\n-->\n\ne", "a\n\n## b\n\nc\n\ne", "a\n\n- d\n\ne"],
    ["the website's alone", "a<!-- web --> b<!-- /web -->", "a b", "a"],
    ["the book's alone", "a<!-- pdf:  b -->", "a", "a b"],
  ];
  for (const [name, src, onWeb, inBook] of CASES) {
    test(name, () => {
      assert.equal(hasBookSource(pageOf(src), md), true);
      assert.equal(web(src), web(onWeb));
      assert.equal(book(src), web(inBook));
      // The markdown copy says what the website says.
      assert.equal(web(markdownCopy(pageOf(`# T\n\n${src}`), md)), web(`# T\n\n${onWeb}`));
    });
  }

  test("a marker in code is code, in every output", () => {
    const src = "`<!-- web -->` a\n\n```\n<!-- pdf: x -->\n<!-- /web -->\n```\n";
    assert.equal(web(src), md.render(src, {}).trim());
    assert.equal(book(src), web(src));
  });

  test("markers that do not pair, or are misspelt, are refused", () => {
    const refused = (src, why) => assert.throws(() => web(src), why);
    refused("<!-- web -->a", /<!-- web --> has no <!-- \/web --> after it/);
    refused("a<!-- /web -->", /<!-- \/web --> has no <!-- web --> before it/);
    refused("<!-- web -->a<!-- web -->b<!-- /web -->", /comes twice/);
    refused("<!--web-->a<!-- /web -->", /<!--web--> is no marker/);
    refused("a<!-- pdf b -->", /<!-- pdf b --> is no marker/);
    assert.equal(web("a<!-- webcam -->"), "<p>a</p>");
  });
});

describe("a page break the author asks for", () => {
  const md = createMarkdownIt({
    highlighter: { render: (code) => `<pre>${code}</pre>` },
    linkTables: null,
    staticFiles: new Set(),
  });
  const source = (rawContent) => bookPageSource({ rawContent, ext: ".md", frontmatter: { title: "T" } }, md);
  const BREAK = '<div class="page-break"></div>';

  test("is a comment on a line of its own, outside code, which the page and its copy have nothing of", () => {
    const rawContent = "a\n<!-- page-break -->\nb\n\n```\n<!-- page-break -->\n```\n";
    const page = { rawContent, ext: ".md", frontmatter: {}, permalink: "/x", srcRel: "x.md" };
    assert.equal(hasBookSource(page, md), true);
    assert.equal(hasBookSource({ ...page, rawContent: "a <!-- page-break --> b" }, md), false);
    const set = md.render(source(rawContent), {});
    assert.equal(set.split(BREAK).length, 2);
    assert.match(set, /<p>a<\/p>\s*<div class="page-break"><\/div>\s*<p>b<\/p>/);
    assert.equal(md.render(rawContent, {}).includes("page-break"), true); // the code alone
    assert.equal(markdownCopy(page, md).split("page-break").length, 2);
  });

  test("on a site with a copy, one that begins the page comes before the title made for it", () => {
    md.copyRewrites.push((text) => text);
    try {
      assert.equal(source("<!-- page-break -->\n\nx\n").trim(), `${BREAK}\n\n# T\n\nx`);
      assert.equal(source("x"), "# T\n\nx");
    } finally {
      md.copyRewrites.pop();
    }
  });

  test("begins a page, though a heading is before it, and at the start of a section as well", () => {
    const pages = (body) =>
      typesetBook(readBook(bookOf(body)), { lightPalette: {}, pixels: () => null, svg: () => "", faces });
    assert.equal(pages("<p>a</p><p>b</p>").pageCount, 1);
    assert.equal(pages(`<p>a</p>${BREAK}<p>b</p>`).pageCount, 2);
    assert.equal(pages(`<h2>a</h2>${BREAK}<p>b</p>`).pageCount, 2);
    // Nothing is before it, or nothing after it: no empty page.
    assert.equal(pages(`${BREAK}<p>a</p>${BREAK}`).pageCount, 1);
  });
});

describe("several books in one site (books: in _book.yml)", () => {
  const page = (permalink, renderedContent) => ({
    permalink,
    srcRel: `${permalink}x.md`,
    frontmatter: { title: `T ${permalink}` },
    renderedContent,
  });
  const PAGES = [
    page("/", '<h1>Hjem</h1><p><a href="/om/">om</a> <a href="/en/">en</a></p>'),
    page("/om/", "<h1>Om</h1><h2>To</h2>"),
    page("/en/", '<h1>Home</h1><p><a href="/">no</a> <a href="/f.zip">f</a></p>'),
  ];
  const book = (extra = {}) => ({ lang: "nb", title: "Bok", file: "no.pdf", chapters: ["/", "/om/"], ...extra });
  const manifest = (...books) => ({ books });
  const assemble = (bookData) => {
    resolveBookChapters(bookData, PAGES);
    const site = { bookData, config: { url: "https://e.test" }, buildInfo: { commit: "abc", commitDate: "d" } };
    return { ...assembleBook(site, PAGES), coverage: bookCoverage(bookData, PAGES) };
  };
  const two = () =>
    manifest(book({ build_line: "Bygget {date}, {commit}.", copyright: "©" }), {
      lang: "en-GB",
      title: "Book",
      subtitle: "S & T",
      file: "en.pdf",
      chapters: ["/en/"],
    });

  test("each has a title page of its own, in its language, and its pages in order with no divider", () => {
    const { bookHtml, coverage } = assemble(two());
    const read = readBook(bookHtml);
    assert.deepEqual(
      read.sections.map((s) => [s.type, s.id, s.lang ?? null]),
      [
        ["title-page", "title-page-1", "nb"],
        ["page", "ch-home", null],
        ["page", "ch-om", null],
        ["title-page", "title-page-2", "en-GB"],
        ["page", "ch-en", null],
      ],
    );
    assert.deepEqual(
      bookVolumes(read).map(({ file, lang, title }) => [file, lang, title]),
      [
        ["no.pdf", "nb", "Bok"],
        ["en.pdf", "en-GB", "Book, S & T"],
      ],
    );
    assert.match(bookHtml, new RegExp(`Bygget \\d+\\. [a-z]+ ${new Date().getFullYear()}, abc\\.`));
    assert.match(bookHtml, /<h1>Om<\/h1>/);
    assert.deepEqual(coverage.unlisted, []);
  });

  test("a link within a book stays in it, and one to another book or to no book goes to the website", () => {
    const { bookHtml } = assemble(two());
    assert.match(bookHtml, /<a href="#ch-om">om<\/a> <a href="https:\/\/e\.test\/en\/">en<\/a>/);
    assert.match(bookHtml, /<a href="https:\/\/e\.test\/">no<\/a> <a href="https:\/\/e\.test\/f\.zip">f<\/a>/);
  });

  test("a book that lacks a key, has another, or stands beside volumes is refused", () => {
    const refused = (data, why) => assert.throws(() => resolveBookChapters(data, PAGES), why);
    refused(manifest(book({ lang: undefined })), /book 1 needs a lang, a title, a file and chapters/);
    refused(manifest(book({ parts: [] })), /book 1 has parts, which is no key of a book/);
    refused(manifest(book({ chapters: ["om"] })), /the chapter "om" is not a page's URL/);
    refused({ ...manifest(book()), parts: [] }, /do not go beside books:/);
  });

  test("the files the site offers, and their folder", () => {
    assert.deepEqual(bookFiles(two()), ["no.pdf", "en.pdf"]);
    assert.deepEqual(bookFiles({ parts: [] }), []);
    assert.equal(bookSiteFolder({ site_folder: "a/b" }), "a/b");
    assert.equal(bookSiteFolder({}), null);
    for (const site_folder of ["/a", "a/", "../a", "a/../b", ""]) {
      assert.throws(() => bookSiteFolder({ site_folder }), /is not a folder's path in the site/);
    }
  });

  test("a picture the typesetter cannot read has a PNG that stands for it, and its size", () => {
    const dir = mkdtempSync(join(tmpdir(), "typeset-stand-ins-"));
    try {
      mkdirSync(join(dir, "print", "img"), { recursive: true });
      const png = join(dir, "print", "img", "a b.png");
      copyFileSync(new URL("fixtures/pictures/5x3.png", import.meta.url), png);
      const html = '<img src="img/a%20b.webp" alt=""><img src="img/c.webp" alt=""><img src="img/a%20b.svg" alt="">';
      const { bookHtml, standIns } = withStandIns(html, "print", dir);
      assert.deepEqual([...standIns], [["img/a%20b.webp", png]]);
      assert.equal(bookHtml, html.replace("<img", '<img width="5" height="3"'));
      assert.equal(withStandIns(html, undefined, dir).bookHtml, html);
      // One that states its density is that many pixels to the inch: 192 halves the web's size.
      const plain = readFileSync(png);
      const phys = Buffer.alloc(21);
      phys.writeUInt32BE(9, 0);
      phys.write("pHYs", 4, "latin1");
      phys.writeUInt32BE(Math.round(192 / 0.0254), 8);
      phys.writeUInt32BE(Math.round(192 / 0.0254), 12);
      phys[16] = 1;
      phys.writeUInt32BE(crc32(phys.subarray(4, 17)), 17);
      writeFileSync(png, Buffer.concat([plain.subarray(0, 33), phys, plain.subarray(33)]));
      assert.match(withStandIns(html, "print", dir).bookHtml, /^<img width="3" height="2"/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
