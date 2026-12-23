// Unit tests for the book's typesetter (book/typeset/): the font reader and its light
// shaper on the committed static fonts, PDF's value syntax, and the PDF writer, whose
// file is checked by its own cross-reference table and read back with pdf-lib.
//   node --test test/typeset.test.mjs

import assert from "node:assert/strict";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { Faces } from "../book/typeset/faces.mjs";
import { Content, PdfDocument } from "../book/typeset/pdf.mjs";
import { name, num, ser, str } from "../book/typeset/pdf-syntax.mjs";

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
