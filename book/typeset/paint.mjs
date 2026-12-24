// A page's rows as what the PDF writer draws: the frames behind the rows first, then
// each row's lines. It also gives the page's links and the places of its ids, for the
// book (book.mjs) to join once every page is known.
//
// Everything drawn is marked, as a tagged PDF asks: as content of the element of the
// book's structure (structure.mjs) that the layout named on it, or as an artifact, which
// is what a frame, a border, a box behind code, a mark and a table's head placed again
// on a later page are. A link's text is content of the link's element, and a picture in
// a line of text of a figure, both made here under the line's own element.

import { Content } from "./pdf.mjs";
import { element, growBox, linkElement } from "./structure.mjs";

/**
 * @param {import("./pdf.mjs").PdfDocument} doc
 * @param {{ row: object, y: number, repeated?: boolean }[]} placed a page's rows (paginate.mjs)
 * @param {{ width: number, height: number, top: number, left: number }} page the page's
 *   size, and where its text's top left corner is
 * @param {(src: string) => object} picture the picture of a file, as PdfDocument.image gives it
 * @returns {{ content: Content, links: object[], anchors: { id: string, y: number }[], outline: object[] }}
 *   links have `uri` or `to` (an id), and `element`, the link's element in the structure;
 *   an anchor's and an outline entry's y is from the top of the page
 */
export function paintPage(doc, placed, page, picture) {
  const content = new Content(page.height);
  const links = [];
  const anchors = [];
  const outline = [];

  // Each frame's piece on this page: from the top of its first row here to the bottom of
  // its last. A frame round another is met first, and so is drawn first.
  const pieces = new Map();
  for (const { row, y } of placed) {
    for (const frame of row.frames) {
      const piece = pieces.get(frame);
      if (piece) piece.bottom = y + row.height;
      else pieces.set(frame, { top: y, bottom: y + row.height, starts: frame.first === row, ends: false });
      if (frame.last === row) pieces.get(frame).ends = true;
    }
  }
  if (pieces.size) content.artifact();
  for (const [frame, piece] of pieces) {
    const x = page.left + frame.x;
    const y = page.top + piece.top;
    const height = piece.bottom - piece.top;
    if (height <= 0) continue;
    // Corners are rounded only where the frame itself begins and ends.
    const r = frame.radius ?? 0;
    const radius = [piece.starts ? r : 0, piece.starts ? r : 0, piece.ends ? r : 0, piece.ends ? r : 0];
    if (frame.fill) content.rect(x, y, frame.width, height, { fill: frame.fill, radius });
    if (frame.rule) content.fillRect(x, y, frame.rule.width, height, frame.rule.colour);
  }

  for (const { row, y: rowY, repeated } of placed) {
    const top = page.top + rowY;
    for (const id of row.anchors) anchors.push({ id, y: top });
    if (row.outline) outline.push({ ...row.outline, y: top });
    for (const item of row.items) {
      const x = page.left + item.x;
      const y = top + item.y;
      const line = item.line;
      // A row placed again (a table's head on the page the table goes on to) is content
      // once, where it was first placed. Its links work here too.
      paintLine(doc, content, line, x, y, picture, repeated ? null : item.node);
      for (const l of line.links) {
        links.push({
          x: x + l.x,
          y: y + l.y,
          width: l.width,
          height: l.height,
          ...l.link,
          element: linkElement(item.node ?? null, l.link),
        });
      }
      for (const id of line.anchors) anchors.push({ id, y });
    }
  }
  return { content, links, anchors, outline };
}

/**
 * Draws a line (lines.mjs) with its top left corner at x, y: its boxes, its pictures and
 * its text. Its links and anchors are the caller's to place.
 *
 * @param {object | null} [node] the element of the structure the line is content of.
 *   With none, all of the line is an artifact
 * @param {string} [kind] the kind of artifact, where the line is one: "Header" or "Footer"
 */
export function paintLine(doc, content, line, x, y, picture, node = null, kind = "") {
  const mark = (target) => {
    if (target) content.mark(target);
    else content.artifact(kind);
  };
  // What a link's text and pictures are content of: the link's own element.
  const within = (link) => (node && link ? linkElement(node, link) : node);
  // A figure says where on its page it is.
  if (node?.type === "Figure") growBox(node, content.page, x, y, line.width, line.height);

  // The boxes are backgrounds and borders. Paths are a diagram where the line is a
  // figure's, and a mark otherwise.
  if (line.rects.length) content.artifact(kind);
  for (const r of line.rects) content.rect(x + r.x, y + r.y, r.width, r.height, r);
  if (line.paths?.length) mark(node?.type === "Figure" ? node : null);
  for (const p of line.paths ?? []) content.path(p.segments, p, x, y);

  // Pictures and text, from left to right where a line has both, so that a picture in
  // a line of text stands in the structure where it stands in the line.
  const pieces = [...line.images.map((image) => ({ x: image.x, image })), ...line.texts.map((t) => ({ x: t.x, t }))];
  if (line.images.length && line.texts.length) pieces.sort((a, b) => a.x - b.x);
  for (const { image, t } of pieces) {
    if (image) {
      const drawn = picture(image.src);
      if (!drawn) continue;
      const [left, top] = [x + image.x, y + image.y];
      if (image.alt === undefined) mark(node);
      else {
        // A picture in a line of text is a figure of its own where it has a
        // description, and an artifact where it has none.
        const figure = node && image.alt ? element("Figure", within(image.link), { alt: image.alt }) : null;
        if (figure) growBox(figure, content.page, left, top, image.width, image.height);
        mark(figure);
      }
      content.image(drawn, left, top, image.width, image.height);
      continue;
    }
    mark(within(t.link));
    const seg = t.seg;
    const shaped =
      t.from === 0 && t.to === seg.glyphs.length
        ? seg
        : {
            glyphs: seg.glyphs.slice(t.from, t.to),
            advances: seg.advances.slice(t.from, t.to),
            chars: seg.chars.slice(t.from, t.to),
          };
    content.text(doc.font(seg.font), seg.size, x + t.x, y + t.y, shaped, seg.colour, seg.spacing);
  }
}
