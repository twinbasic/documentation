// Blurring a part of a picture, so that what it shows cannot be read (owner, 2026-12-08: the start
// of a path, through the Windows user name, where a picture must show a path that holds it).
//
// A blur is for a PNG only, never an SVG (owner): an SVG carries its text as text, which a blur
// drawn over it would not remove. A take that blurs marks its result `blurred`, and shoot_docs.mjs
// refuses an SVG of such a picture.
//
// The blur reads only the pixels inside the rectangle and writes only those: a box blur, run
// `passes` times along each axis (three passes approach a Gaussian), its radius at least the
// rectangle's height, so that a letter's shape spreads over more than the line it is on.

/**
 * Blurs `box` ([left, top, right, bottom), in pixels) of `picture` ({width, height, rgba}) in
 * place, and returns the picture. `radius` defaults to the box's height.
 */
export function blurRect(picture, box, { radius = null, passes = 3 } = {}) {
  const { width, height, rgba } = picture;
  const l = Math.max(0, Math.floor(box[0]));
  const t = Math.max(0, Math.floor(box[1]));
  const r = Math.min(width, Math.ceil(box[2]));
  const b = Math.min(height, Math.ceil(box[3]));
  if (r <= l || b <= t) throw new Error(`the blur's rectangle ${JSON.stringify(box)} is empty`);
  const w = r - l;
  const h = b - t;
  const rad = Math.max(1, Math.round(radius ?? h));
  // the rectangle's pixels as floats, channel by channel
  const px = new Float64Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let c = 0; c < 4; c++) px[(y * w + x) * 4 + c] = rgba[((t + y) * width + (l + x)) * 4 + c];
  const line = new Float64Array(Math.max(w, h) * 4);
  // one box pass along a row or a column of `n` pixels, `at(i)` the index of its i-th pixel; the
  // window is clamped to the rectangle, so nothing outside it is read
  const pass = (n, at) => {
    for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) line[i * 4 + c] = px[at(i) + c];
    for (let i = 0; i < n; i++) {
      const lo = Math.max(0, i - rad);
      const hi = Math.min(n - 1, i + rad);
      for (let c = 0; c < 4; c++) {
        let sum = 0;
        for (let j = lo; j <= hi; j++) sum += line[j * 4 + c];
        px[at(i) + c] = sum / (hi - lo + 1);
      }
    }
  };
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) pass(w, (i) => (y * w + i) * 4);
    for (let x = 0; x < w; x++) pass(h, (i) => (i * w + x) * 4);
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let c = 0; c < 4; c++) rgba[((t + y) * width + (l + x)) * 4 + c] = Math.round(px[(y * w + x) * 4 + c]);
  return picture;
}

/**
 * The prefix of `text` that ends with the user name `user` as a folder of the path (the
 * characters up to and including it, as in C:\Users\name), or null when the path holds no such
 * folder.
 */
export function userPrefix(text, user) {
  if (!user) return null;
  const i = text.toLowerCase().indexOf(`\\${user.toLowerCase()}`);
  if (i < 0) return null;
  const end = i + 1 + user.length;
  // a whole folder name, not the start of a longer one
  if (end < text.length && text[end] !== "\\") return null;
  return text.slice(0, end);
}
