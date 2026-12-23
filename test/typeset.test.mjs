// Unit tests for the book's typesetter (book/typeset/): the font reader and its light
// shaper on the committed static fonts, PDF's value syntax, the PDF writer, whose file
// is checked by its own cross-reference table and read back with pdf-lib, and the reader
// of book.html, on small books written here.
//   node --test test/typeset.test.mjs

import assert from "node:assert/strict";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { Faces } from "../book/typeset/faces.mjs";
import { Content, PdfDocument } from "../book/typeset/pdf.mjs";
import { name, num, ser, str } from "../book/typeset/pdf-syntax.mjs";
import { BookReadError, readBook } from "../book/typeset/read.mjs";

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
