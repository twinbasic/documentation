// A two-page PDF that exercises the book's PDF writer: a line in each of the book's
// faces with a rule under it as long as the typesetter says the line is, the same words
// with and without kerning and ligatures, a web link, a link to the second page, and an
// outline. It is for looking at in a viewer, and for the checks a viewer's tools make.
//   node perf/pdf-specimen.mjs <out.pdf>
import { writeFileSync } from "node:fs";
import { Faces } from "../book/typeset/faces.mjs";
import { Content, PdfDocument } from "../book/typeset/pdf.mjs";

const out = process.argv[2];
if (!out) {
  console.error("usage: node perf/pdf-specimen.mjs <out.pdf>");
  process.exit(2);
}

const A4 = [595.276, 841.89];
const INK = [0.1, 0.1, 0.1];
const GREY = [0.6, 0.6, 0.6];
const BLUE = [0.114, 0.306, 0.847];
const MARGIN = 56;

const faces = new Faces();
const doc = new PdfDocument({
  title: "Typesetter specimen — fonts, links, outline",
  author: "twinBASIC documentation",
  creator: "book/typeset",
  lang: "en",
});
const widthOf = (font, size, shaped) => (shaped.width * size) / font.unitsPerEm;

const page1 = new Content(A4[1]);
const links = [];
let y = MARGIN + 20;
const heading = faces.get("Inter", 700);
page1.text(doc.font(heading), 20, MARGIN, y, heading.shape("The book’s faces"), INK);
y += 26;

const SAMPLE = "Office waffle AVATAR To. fjord “quoted” 0123456789 → ½";
for (const [family, weights] of [
  ["Source Serif 4", [[400], [500], [600], [700], [400, true], [600, true], [700, true]]],
  ["Inter", [[400], [600], [700], [400, true], [600, true], [700, true]]],
  ["Cascadia Mono", [[400], [600], [700], [400, true]]],
]) {
  for (const [weight, italic = false] of weights) {
    const font = faces.get(family, weight, italic);
    const label = faces.get("Inter", 400);
    page1.text(doc.font(label), 7, MARGIN, y, label.shape(`${font.psName}${font.covers(SAMPLE) ? "" : "  (lacks a character of the sample)"}`), GREY);
    y += 13;
    const size = family === "Cascadia Mono" ? 9.5 : 11;
    const shaped = font.shape(SAMPLE);
    page1.text(doc.font(font), size, MARGIN, y, shaped, INK);
    // The rule is as long as the typesetter says the line is: the text should end where it ends.
    page1.line(MARGIN, y + 3, MARGIN + widthOf(font, size, shaped), y + 3, GREY, 0.4);
    page1.line(MARGIN + widthOf(font, size, shaped), y - 8, MARGIN + widthOf(font, size, shaped), y + 3, GREY, 0.4);
    y += 17;
  }
}

y += 14;
const serif = faces.get("Source Serif 4", 400);
for (const [label, options] of [
  ["kerning and ligatures", {}],
  ["no kerning", { kern: false }],
  ["no ligatures", { ligatures: false }],
]) {
  const shaped = serif.shape("AVATAR Type Toffee affluent fjord", options);
  page1.text(doc.font(serif), 22, MARGIN, y, shaped, INK);
  const end = MARGIN + widthOf(serif, 22, shaped);
  page1.line(end, y - 16, end, y + 5, GREY, 0.4);
  const small = faces.get("Inter", 400);
  page1.text(doc.font(small), 7, end + 6, y, small.shape(label), GREY);
  y += 30;
}

y += 6;
const linkFont = faces.get("Source Serif 4", 400);
const place = (text, colour, link) => {
  const shaped = linkFont.shape(text);
  page1.text(doc.font(linkFont), 11, x, y, shaped, colour);
  const width = widthOf(linkFont, 11, shaped);
  if (link) links.push({ x, y: y - 9, width, height: 12, ...link });
  x += width;
};
let x = MARGIN;
place("A web link: ", INK);
place("docs.twinbasic.com", BLUE, { uri: "https://docs.twinbasic.com/" });
place(", and a link to ", INK);
place("the second page", BLUE, { to: { page: 1, y: 200 } });
place(".", INK);
y += 22;
page1.fillRect(MARGIN, y, 120, 14, [0.957, 0.957, 0.965]);
const mono = faces.get("Cascadia Mono", 400);
page1.text(doc.font(mono), 9, MARGIN + 4, y + 10, mono.shape("Dim x As Long"), INK);
doc.addPage(page1, A4[0], links);

const page2 = new Content(A4[1]);
page2.text(doc.font(heading), 20, MARGIN, 220, heading.shape("The second page"), INK);
const body = faces.get("Source Serif 4", 400, true);
page2.text(doc.font(body), 11, MARGIN, 244, body.shape("The link on the first page comes here, with this heading near the top."), INK);
const spaced = faces.get("Inter", 600);
page2.text(doc.font(spaced), 14, MARGIN, 290, spaced.shape("PART ONE"), [0.333, 0.333, 0.333], 2.8);
// A picture of a web page's proportions, 219 by 362 CSS pixels, which are 0.75pt each. It is
// drawn twice, to show that the file holds it once. It is made here: bands of colour, each
// fading to white, with a dark edge that shows a row or column lost or smoothed.
const shot = "specimen picture";
const pixels = () => {
  const [width, height] = [438, 724];
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const edge = x < 2 || y < 2 || x >= width - 2 || y >= height - 2;
      const band = Math.floor((y * 6) / height) + 1;
      const fade = (x * 255) / width;
      const at = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) rgba[at + c] = edge ? 32 : band & (1 << c) ? 255 : fade;
      rgba[at + 3] = 255;
    }
  return { width, height, rgba };
};
const picture = doc.image(shot, pixels);
page2.fillRect(MARGIN - 6, 314, 2 * 219 * 0.75 + 32, 362 * 0.75 + 12, [0.9, 0.93, 0.97]);
page2.image(picture, MARGIN, 320, 219 * 0.75, 362 * 0.75);
page2.image(doc.image(shot, pixels), MARGIN + 219 * 0.75 + 20, 320, 219 * 0.75, 362 * 0.75);
doc.addPage(page2, A4[0]);

doc.setOutline([
  {
    title: "The book’s faces",
    to: { page: 0, y: MARGIN },
    children: [{ title: "Kerning and ligatures", to: { page: 0, y: 420 } }],
  },
  { title: "The second page", to: { page: 1, y: 200 }, closed: true, children: [{ title: "Folded entry", to: { page: 1, y: 270 } }] },
]);

const bytes = doc.finish();
writeFileSync(out, bytes);
console.log(`wrote ${out}: ${doc.pageCount} pages, ${(bytes.length / 1024).toFixed(1)} KB`);
