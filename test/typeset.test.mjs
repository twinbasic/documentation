// Unit tests for the book's typesetter (book/typeset/): the font reader and its light
// shaper on the committed static fonts, PDF's value syntax, the PDF writer, whose file
// is checked by its own cross-reference table and read back with pdf-lib, and the reader
// of book.html, on small books written here, and the layout: lines, rows, pages and the
// whole of a small book.
//   node --test test/typeset.test.mjs

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { BlockSetter, columnWidths } from "../book/typeset/blocks.mjs";
import { typesetBook } from "../book/typeset/book.mjs";
import { Faces } from "../book/typeset/faces.mjs";
import { Font } from "../book/typeset/font.mjs";
import { TextSetter } from "../book/typeset/lines.mjs";
import { paginate } from "../book/typeset/paginate.mjs";
import { Content, PdfDocument } from "../book/typeset/pdf.mjs";
import { name, num, ser, str } from "../book/typeset/pdf-syntax.mjs";
import { BookReadError, readBook } from "../book/typeset/read.mjs";
import { STYLE, syntaxColours } from "../book/typeset/style.mjs";
import { parsePath, readDrawing } from "../book/typeset/svg.mjs";
import { woff2Directory, woff2ToSfnt } from "../book/typeset/woff2.mjs";

const faces = new Faces();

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

test("the file's cross-reference table finds every object, and the same input gives the same bytes", () => {
  const bytes = sample();
  assert.ok(bytes.equals(sample()), "two runs differ");
  const text = bytes.toString("latin1");
  assert.ok(text.startsWith("%PDF-1.7\n"));
  assert.ok(text.endsWith("%%EOF\n"));
  const startxref = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(text)[1]);
  assert.equal(text.slice(startxref, startxref + 5), "xref\n");
  const [, count] = /^xref\n0 (\d+)\n/.exec(text.slice(startxref));
  const entries = text
    .slice(startxref)
    .split("\n")
    .slice(2, 2 + Number(count));
  assert.equal(entries[0], "0000000000 65535 f ");
  entries.slice(1).forEach((entry, i) => {
    const at = Number(entry.slice(0, 10));
    assert.ok(text.startsWith(`${i + 1} 0 obj\n`, at), `object ${i + 1} is not at the offset the table gives`);
  });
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
  '<link rel="stylesheet" href="x.css"></head><body><article class="page" id="ch-a">' +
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
      "addin",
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
        '<p><a href="#ch-a-nowhere">gone</a> <a href="mailto:a@example.com">post</a> <em><span>z</span></em></p>' +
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
  found(/^a link to "mailto:a@example.com", which is neither in the book nor on the web/);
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
  // The space a line ends at is not on either line.
  assert.equal(lines.map(said).join(" "), sentence);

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
  assert.deepEqual(broken.map(said), ["a", "", "b"]);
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
  assert.deepEqual(narrow.map(said), ["call", "Foo Bar", "now"]);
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
    [{ uri: "https://example.com/" }, { to: "ch-b" }],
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
  assert.deepEqual(drawing.links, [{ x: 10, y: 10, width: 20, height: 20, to: "ch-b" }]);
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
  assert.deepEqual(links.line.links[0].link, { to: "ch-a" });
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
  const text = (page) =>
    inflateSync(Buffer.from(page.node.lookup(PDFName.of("Contents"), PDFRawStream).contents)).toString("latin1");
  assert.equal(text(pages[0]).match(/ Tf/g).length, 3, "the title, the subtitle and the footer");
  assert.ok(text(pages[4]).match(/ Tm/g).length > text(pages[0]).match(/ Tm/g).length);

  // Some sections alone: a link to a place outside them is left out.
  const some = set({ sections: { from: 2, to: 2 } });
  assert.deepEqual(some.problems, []);
  assert.equal(some.pageCount, 1);
  const alone = await PDFDocument.load(some.bytes, { updateMetadata: false });
  assert.equal(alone.getPages()[0].node.lookup(PDFName.of("Annots"), PDFArray).size(), 1);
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
