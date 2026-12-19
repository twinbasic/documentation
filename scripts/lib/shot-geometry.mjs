// The rectangles of shoot_docs.mjs's captures: the size the IDE's page is given, clips in CSS
// pixels, and what a capture's comparison leaves out, in device pixels.
//
// Usable outside Node: test/svgshot.test.mjs ("modules usable outside Node") follows the imports.

import { resolveAnchors } from "../svgshot/annotate.mjs";

/** The IDE page's size in CSS pixels. */
export const IDE_SIZE = { width: 1280, height: 880 };
/** Device pixels to a CSS pixel in every picture of a page. */
export const SCALE = 2;

export const clamp = (r, vw, vh) => {
  const x0 = Math.max(0, Math.floor(r.x));
  const y0 = Math.max(0, Math.floor(r.y));
  const x1 = Math.min(vw, Math.ceil(r.x + r.width));
  const y1 = Math.min(vh, Math.ceil(r.y + r.height));
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
};
// The whole CSS pixels inside a rectangle: a capture of the pane's own box, with
// none of what is under its fractional edge (a few pixels of it change with the timing).
export const inside = (r) => {
  const x0 = Math.ceil(r.x);
  const y0 = Math.ceil(r.y);
  return { x: x0, y: y0, width: Math.floor(r.x + r.width) - x0, height: Math.floor(r.y + r.height) - y0 };
};
export const grow = (r, m) => ({ x: r.x - m, y: r.y - m, width: r.width + 2 * m, height: r.height + 2 * m });
export const union = (a, b) => {
  const x0 = Math.min(a.x, b.x);
  const y0 = Math.min(a.y, b.y);
  const x1 = Math.max(a.x + a.width, b.x + b.width);
  const y1 = Math.max(a.y + a.height, b.y + b.height);
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
};
// A rectangle snapped outward to whole device pixels (a CSS pixel is SCALE of them),
// inside the page: the capture is then exactly SCALE times the rectangle's size.
export const snapOut = (r, vw = IDE_SIZE.width, vh = IDE_SIZE.height) => {
  const x0 = Math.max(0, Math.floor(r.x * SCALE) / SCALE);
  const y0 = Math.max(0, Math.floor(r.y * SCALE) / SCALE);
  const x1 = Math.min(vw, Math.ceil((r.x + r.width) * SCALE) / SCALE);
  const y1 = Math.min(vh, Math.ceil((r.y + r.height) * SCALE) / SCALE);
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
};

// Where in a capture of `clip` the page draws differently from frame to frame of its own accord,
// which no comparison of captures counts: a shot's `unsteady` regions, each `{on, pad}`, an
// annotation anchor (svgshot/annotate.mjs) and how far round its box, in CSS pixels (1 by
// default, an edge's anti-aliasing), as device-pixel rects of the capture. A clip is in the
// document's coordinates; a capture of the whole window, in the window's.
export async function unsteadyRects(conn, clip, unsteady) {
  if (!unsteady?.length) return [];
  const boxes = await resolveAnchors(conn, Object.fromEntries(unsteady.map((u, k) => [`u${k}`, u.on])));
  const scroll = clip ? await conn.evaluate("({ x: scrollX, y: scrollY })") : { x: 0, y: 0 };
  const ox = (clip?.x ?? 0) - scroll.x;
  const oy = (clip?.y ?? 0) - scroll.y;
  return unsteady.map((u, k) => {
    const b = boxes[`u${k}`];
    const pad = u.pad ?? 1;
    return {
      x0: Math.floor((b.x - pad - ox) * SCALE),
      y0: Math.floor((b.y - pad - oy) * SCALE),
      x1: Math.ceil((b.x + b.width + pad - ox) * SCALE),
      y1: Math.ceil((b.y + b.height + pad - oy) * SCALE),
    };
  });
}
