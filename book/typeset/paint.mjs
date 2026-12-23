// A page's rows as what the PDF writer draws: the frames behind the rows first, then
// each row's lines. It also gives the page's links and the places of its ids, for the
// book (book.mjs) to join once every page is known.

import { Content } from "./pdf.mjs";

/**
 * @param {import("./pdf.mjs").PdfDocument} doc
 * @param {{ row: object, y: number }[]} placed a page's rows (paginate.mjs)
 * @param {{ width: number, height: number, top: number, left: number }} page the page's
 *   size, and where its text's top left corner is
 * @param {(src: string) => object} picture the picture of a file, as PdfDocument.image gives it
 * @returns {{ content: Content, links: object[], anchors: { id: string, y: number }[], outline: object[] }}
 *   links have `uri` or `to` (an id); an anchor's and an outline entry's y is from the top of the page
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

  for (const { row, y: rowY } of placed) {
    const top = page.top + rowY;
    for (const id of row.anchors) anchors.push({ id, y: top });
    if (row.outline) outline.push({ ...row.outline, y: top });
    for (const item of row.items) {
      const x = page.left + item.x;
      const y = top + item.y;
      const line = item.line;
      paintLine(doc, content, line, x, y, picture);
      for (const l of line.links) links.push({ x: x + l.x, y: y + l.y, width: l.width, height: l.height, ...l.link });
      for (const id of line.anchors) anchors.push({ id, y });
    }
  }
  return { content, links, anchors, outline };
}

/**
 * Draws a line (lines.mjs) with its top left corner at x, y: its boxes, its pictures and
 * its text. Its links and anchors are the caller's to place.
 */
export function paintLine(doc, content, line, x, y, picture) {
  for (const r of line.rects) content.rect(x + r.x, y + r.y, r.width, r.height, r);
  for (const p of line.paths ?? []) content.path(p.segments, p, x, y);
  for (const image of line.images) {
    const drawn = picture(image.src);
    if (drawn) content.image(drawn, x + image.x, y + image.y, image.width, image.height);
  }
  for (const t of line.texts) {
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
