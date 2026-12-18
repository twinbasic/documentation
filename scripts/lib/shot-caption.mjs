// The title text of a program's window, found in its picture, so that a comparison can leave it
// out (owner, 2026-12-18: on this machine the title bar's font comes out at another size from one
// take to the next, with nothing else changed). A picture of a program's window is captured by
// Windows at the display's DPI, so its manifest entry has a scale that is not SHOT_SCALE
// (shot-manifest.mjs); pngRule (shot-policy.mjs) marks its rule `captions`, and withinNoise
// (shot-change.mjs) then leaves out what captionTextRects finds in either picture. Nothing is
// recorded at the capture: a picture already taken is judged again with it.
//
// A picture is one window, cropped to its visible frame, or several on a transparent ground
// (an anchoring picture's two, a dialog's windows in rows). Each window is found by the
// transparency between them (windowsOf), and each is looked at alone. A window has a caption when
// the rows under its top border are one colour at its left end for at least CAPTION_MIN rows, and
// at its right end in the first, and the last mark in that band is the close button: an X near
// the right edge, or a tool window's filled square. The text is then the band from the left
// border, the icon with it (a window with no icon starts its text there), to the leftmost caption
// button (the marks one button's width apart, leftwards from the close button). A crop of one
// control, a window with no caption, and a dropped-down list's top find no close button, and
// leave nothing out. Run over the 209 pictures of program windows of 2026-12-18: a caption found
// in 172, the composites' windows each on its own and their borderless ones left alone; the 37 with
// none are crops of a control, and of Office's and Access's windows below their title bars.
//
// Measured on Windows 10 at 144 DPI (scale 1.5): the caption is 44 rows under a 1-px border, the
// icon spans x 12 to 34, the text starts at 41, and the buttons are 70 px wide, the close X 15 px
// square and centred 35 px from the right edge. A message box drawn at 96 DPI (scale 1): the icon
// spans 4 to 18, and the close X, 11 px, is centred 17 px from the right edge.

// sizes in pixels at 96 DPI, multiplied by the picture's scale
const CAPTION_MIN = 20;
const CAPTION_MAX = 30;
const INK = 24; // a pixel more than this many levels off the caption's colour is a mark
const CLOSE_FROM_RIGHT = [6, 30]; // the X's right edge, from the window's
const GLYPH = [5, 18]; // a caption button's glyph, wide and high
const SQUARE_MOST = 26; // a tool window's filled close square, wide and high
const BOX_LEAST = 8; // the maximize button's box, high
const GLYPH_GAP = 3; // the text left out ends this far before the leftmost button's glyph

/**
 * The windows in `img` ({width, height, rgba}): the boxes of what is not transparent, split where
 * a whole column or row between them is transparent. A picture with no transparency is one.
 *
 * @returns {{x0: number, y0: number, x1: number, y1: number}[]}  x1 and y1 not included
 */
export function windowsOf(img) {
  const { width, rgba } = img;
  const clear = (x, y) => rgba[(y * width + x) * 4 + 3] === 0;
  const out = [];
  // the box cut at its transparent columns, else at its transparent rows, each part cut again;
  // a part neither cuts is a window, trimmed to what is not transparent
  const cut = (box, depth) => {
    const colFull = (x) => {
      for (let y = box.y0; y < box.y1; y++) if (!clear(x, y)) return false;
      return true;
    };
    const runs = (from, to, full) => {
      const list = [];
      let start = -1;
      for (let i = from; i < to; i++) {
        if (!full(i) && start < 0) start = i;
        if (full(i) && start >= 0) {
          list.push([start, i]);
          start = -1;
        }
      }
      if (start >= 0) list.push([start, to]);
      return list;
    };
    const cols = runs(box.x0, box.x1, colFull);
    if (cols.length > 1 && depth < 16) {
      for (const [a, b] of cols) cut({ ...box, x0: a, x1: b }, depth + 1);
      return;
    }
    if (!cols.length) return;
    const inner = { ...box, x0: cols[0][0], x1: cols[0][1] };
    const rows = runs(inner.y0, inner.y1, (y) => {
      for (let x = inner.x0; x < inner.x1; x++) if (!clear(x, y)) return false;
      return true;
    });
    if (rows.length > 1 && depth < 16) {
      for (const [a, b] of rows) cut({ ...inner, y0: a, y1: b }, depth + 1);
      return;
    }
    if (rows.length) out.push({ ...inner, y0: rows[0][0], y1: rows[0][1] });
  };
  cut({ x0: 0, y0: 0, x1: width, y1: img.height }, 0);
  return out;
}

/**
 * The title text of the window `win` of `img`, as a rectangle {x0, y0, x1, y1}, or null when the
 * window has no caption to find. `scale` is the picture's device pixels to a pixel at 96 DPI.
 */
export function captionTextRect(img, win, scale) {
  const { width, rgba } = img;
  const s = (n) => Math.round(n * scale);
  const at = (x, y) => (y * width + x) * 4;
  const W = win.x1 - win.x0;
  const top = win.y0 + 1; // under the 1-px border
  if (W < s(80) || win.y1 - top < s(CAPTION_MIN)) return null;
  const left = win.x0 + 2;
  const right = win.x1 - 3;
  // the caption's colour, from its left end: a tool window's close square reaches its right end
  const bg = rgba.subarray(at(left, top), at(left, top) + 4);
  const same = (x, y) => {
    const i = at(x, y);
    return Math.max(Math.abs(rgba[i] - bg[0]), Math.abs(rgba[i + 1] - bg[1]), Math.abs(rgba[i + 2] - bg[2])) <= 2;
  };
  if (!same(right, top)) return null;
  let h = 0;
  while (top + h < win.y1 && h < s(CAPTION_MAX) && same(left, top + h)) h++;
  if (h < s(CAPTION_MIN)) return null;
  const ink = (x, y) => {
    const i = at(x, y);
    return Math.max(Math.abs(rgba[i] - bg[0]), Math.abs(rgba[i + 1] - bg[1]), Math.abs(rgba[i + 2] - bg[2])) > INK;
  };
  // the marks in the band, column runs, each with its rows
  const marks = [];
  for (let x = win.x0 + 1; x < win.x1 - 1; x++) {
    let y0 = -1;
    let y1 = -1;
    for (let y = top; y < top + h; y++)
      if (ink(x, y)) {
        if (y0 < 0) y0 = y;
        y1 = y;
      }
    if (y0 < 0) continue;
    const last = marks.at(-1);
    if (last && last.b === x - 1) {
      last.b = x;
      last.y0 = Math.min(last.y0, y0);
      last.y1 = Math.max(last.y1, y1);
    } else marks.push({ a: x, b: x, y0, y1 });
  }
  const glyph = (m) => {
    const w = m.b - m.a + 1;
    const hh = m.y1 - m.y0 + 1;
    return w >= s(GLYPH[0]) && w <= s(GLYPH[1]) && hh <= s(GLYPH[1]);
  };
  // the close button: the last mark, near the right edge, an X or a filled square (a tool
  // window's)
  const close = marks.at(-1);
  if (!close) return null;
  const cx = Math.round((close.a + close.b) / 2);
  const cy = Math.round((close.y0 + close.y1) / 2);
  const cw = close.b - close.a + 1;
  const ch = close.y1 - close.y0 + 1;
  const near = (x, y) => ink(x, y) || ink(x - 1, y) || ink(x + 1, y);
  const fromRight = win.x1 - 1 - close.b;
  // an X: square, drawn through its centre, and not along the middle of its sides
  const isX =
    glyph(close) &&
    Math.abs(cw - ch) <= s(3) &&
    fromRight >= s(CLOSE_FROM_RIGHT[0]) &&
    fromRight <= s(CLOSE_FROM_RIGHT[1]) &&
    near(cx, cy) &&
    !ink(cx, close.y0) &&
    !ink(close.a, cy);
  // a filled square, with its own X drawn through it: square, its corners and the middle of its
  // sides all marked
  const isSquare =
    cw >= s(GLYPH[0]) &&
    cw <= s(SQUARE_MOST) &&
    Math.abs(cw - ch) <= s(3) &&
    fromRight <= s(CLOSE_FROM_RIGHT[1]) &&
    ink(close.a + 1, close.y0 + 1) &&
    ink(close.b - 1, close.y0 + 1) &&
    ink(close.a + 1, close.y1 - 1) &&
    ink(close.b - 1, close.y1 - 1) &&
    ink(cx, close.y0) &&
    ink(close.a, cy) &&
    ink(close.b, cy);
  if (!isX && !isSquare) return null;
  // the other buttons, one button's width apart leftwards: maximize (or restore), an outline box,
  // hollow at its centre, then minimize, a line one or two pixels high. No more: the title's own
  // letters can come where a third would be (Form_BorderStyle's "vbSiz...", 2026-12-18), and a
  // letter taken for a button would end the text short of itself.
  const button = 2 * (win.x1 - cx);
  const box = (g) =>
    glyph(g) &&
    g.y1 - g.y0 + 1 >= s(BOX_LEAST) &&
    Math.abs(g.b - g.a - (g.y1 - g.y0)) <= s(3) &&
    !ink(Math.round((g.a + g.b) / 2), Math.round((g.y0 + g.y1) / 2));
  const line = (g) => glyph(g) && g.y1 - g.y0 + 1 <= Math.max(2, s(1.5));
  const buttonAt = (want, shape) => marks.find((g) => shape(g) && Math.abs((g.a + g.b) / 2 - want) <= s(4));
  let leftmost = close;
  const max = buttonAt(cx - button, box);
  if (max) leftmost = buttonAt(cx - 2 * button, line) ?? max;
  else leftmost = buttonAt(cx - button, line) ?? close;
  // to a little before the leftmost button's glyph, which is in the middle of its button: the
  // button's edge, worked out from the close glyph's centre, comes out a pixel or two out, and a
  // title Windows shortens with "..." ends right at it (Form_BorderStyle's)
  const textRight = leftmost.a - s(GLYPH_GAP);
  // from the left border: the icon, when there is one, is left out with the text, since a window
  // with none starts its text where an icon would be
  const textLeft = win.x0 + 1;
  if (textRight <= textLeft) return null;
  return { x0: textLeft, y0: top, x1: textRight, y1: top + h };
}

/**
 * The title text of every window in `img` that has a caption, as rectangles {x0, y0, x1, y1}.
 *
 * @param {{width: number, height: number, rgba: Uint8Array}} img
 * @param {number} scale  the picture's device pixels to a pixel at 96 DPI
 */
export const captionTextRects = (img, scale) =>
  windowsOf(img)
    .map((w) => captionTextRect(img, w, scale))
    .filter(Boolean);
