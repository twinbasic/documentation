// How shoot_docs.mjs's `capture` settles on one capture of a page: the captures go on until
// one equals a picture wanted, or two in a row agree byte for byte, and when none have by the
// end of the budget, the last two in a row that agree but for a capture's noise
// (withinNoise) are taken instead of failing the picture (owner, 2026-12-12). The captures and
// the clock are the caller's, so that the rule can be tested without a page.

import { decodePng } from "./png.mjs";
import { inRects, pngsNear } from "./shot-change.mjs";

/** Whether two captures (PNG files) are the same picture outside `rects`: byte for byte when there are none. */
export function sameCapture(a, b, rects) {
  if (a.equals(b)) return true;
  if (!rects.length) return false;
  const A = decodePng(a);
  const B = decodePng(b);
  if (A.width !== B.width || A.height !== B.height) return false;
  for (let i = 0; i < A.rgba.length; i += 4) {
    if (
      A.rgba[i] === B.rgba[i] &&
      A.rgba[i + 1] === B.rgba[i + 1] &&
      A.rgba[i + 2] === B.rgba[i + 2] &&
      A.rgba[i + 3] === B.rgba[i + 3]
    )
      continue;
    if (!inRects(rects, (i / 4) % A.width, Math.floor(i / 4 / A.width))) return false;
  }
  return true;
}

/**
 * Takes captures from `next()` (each a PNG file, as a Buffer) until one is settled on, and
 * returns {png, how}:
 *
 *   wanted   a capture equal to one of `wants` (the revision's picture, the file's): that
 *            picture's bytes, at once
 *   prefer   with no picture wanted, a capture equal to `prefer` (the dark picture, for a new
 *            light one) while every capture since the first is within noise of it: its bytes
 *   agreed   the last of two captures in a row that are equal. With no picture wanted and
 *            nothing preferred, the first such capture, at once; else the captures go on,
 *            `gaps` apart, until one is wanted or the budget is spent, and the last agreed is
 *            taken
 *   noise    no two in a row equal by the end of the budget, but two within a capture's noise
 *            of each other (pngsNear, `rects` left out): the later of the last such two
 *
 * `rects` are left out of every comparison (the shot's unsteady regions and the picture's own
 * rectangles). `budgetMs` is how long the captures go on, by `now()`; `sleep(ms)` rests
 * between them once two have agreed. `onDiffer(before, after, i)` is told of each two
 * captures in a row that are not equal. Throws when no two in a row agree even within noise.
 */
export async function settleCapture({
  next,
  wants = [],
  prefer = null,
  rects = [],
  budgetMs,
  gaps,
  now = Date.now,
  sleep,
  onDiffer = () => {},
}) {
  const want = wants.length > 0;
  let preferred = want ? null : prefer;
  const t0 = now();
  let last = null;
  let agreed = null;
  let near = null;
  let gap = 0;
  for (let i = 0; ; i++) {
    const png = await next();
    const equal = wants.find((w) => sameCapture(w, png, rects));
    if (equal) return { png: equal, how: "wanted" };
    if (preferred && i === 0 && !pngsNear(preferred, png, { rects })) preferred = null;
    if (preferred && sameCapture(preferred, png, rects)) return { png: preferred, how: "prefer" };
    if (last) {
      if (sameCapture(last, png, rects)) {
        agreed = png;
        if (!want && !preferred) return { png: agreed, how: "agreed" };
      } else {
        onDiffer(last, png, i);
        if (pngsNear(last, png, { rects })) near = png;
      }
    }
    if (now() - t0 >= budgetMs) break;
    if (agreed) await sleep(gaps[Math.min(gap++, gaps.length - 1)]);
    last = png;
  }
  if (agreed) return { png: agreed, how: "agreed" };
  if (near) return { png: near, how: "noise" };
  throw new Error("no two captures in a row were equal, nor within a capture's noise");
}
