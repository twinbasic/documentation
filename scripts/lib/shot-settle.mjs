// How shoot_docs.mjs's `capture` settles on one capture of a page: the captures go on until
// one equals a picture wanted, or two in a row agree byte for byte on a picture within a wanted
// one's noise (owner, 2026-12-20), and when none have by the end of the budget, the last two in a row that agree but for a capture's noise
// (withinNoise) are taken instead of failing the picture (owner, 2026-12-12). The captures, the
// clock and what decodes a PNG are the caller's, so that the rule can be tested without a page,
// and used outside Node: test/svgshot.test.mjs ("modules usable outside Node") follows the
// imports.

import { inRects, withinNoise } from "./shot-change.mjs";

// The pauses between captures, in milliseconds, once two agree on a picture that is beyond noise
// of the one wanted: a raster's other version turns over in the idle time between captures, not
// under captures back to back, and a state still on its way settles.
export const CAPTURE_GAPS = [150, 150, 300, 600, 1500, 1500];
// How long `capture` goes on for a picture that has not settled, or that has settled on
// another picture than the one wanted.
export const CAPTURE_BUDGET_MS = 5500;

/** Whether two files (Uint8Arrays, a Buffer being one) hold the same bytes. */
export function sameBytes(a, b) {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** Whether two decoded captures ({width, height, rgba}) are the same picture outside `rects`. */
export function samePixels(A, B, rects) {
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
 * Takes captures from `next()` (each a PNG file, as a Uint8Array or a Buffer) until one is settled on, and
 * returns {png, how}:
 *
 *   wanted   a capture equal to one of `wants` (the revision's picture, the file's): that
 *            picture's bytes, at once
 *   prefer   with no picture wanted, a capture equal to `prefer` (the dark picture, for a new
 *            light one) while every capture since the first is within noise of it: its bytes
 *   near     the second of two captures in a row that are equal, when it is within `noise`, the
 *            picture's noise rule, of a picture wanted: at once. The rule is the one the capture is
 *            judged by afterwards (pngRule), and not `rects`, so that what stops the captures here is
 *            not found to differ there. Without `noise`, never
 *   agreed   the last of two captures in a row that are equal. With no picture wanted and
 *            nothing preferred, the first such capture, at once; else the captures go on,
 *            `gaps` apart, until one is wanted or the budget is spent, and the last agreed is
 *            taken
 *   noise    no two in a row equal by the end of the budget, but two within a capture's noise
 *            of each other (withinNoise, `rects` left out): the later of the last such two
 *
 * `decode(png)` gives a file's pixels, {width, height, rgba} with the alpha not multiplied in,
 * at once or as a promise. Each file is decoded once at most, and only when its bytes do not
 * settle the question.
 *
 * `rects` are left out of every comparison (the shot's unsteady regions and the picture's own
 * rectangles). `budgetMs` is how long the captures go on, by `now()`; `sleep(ms)` rests
 * between them once two have agreed. `onDiffer(before, after, i)` is told of each two
 * captures in a row that are not equal. Throws when no two in a row agree even within noise.
 */
export async function settleCapture({
  next,
  decode,
  wants = [],
  prefer = null,
  rects = [],
  noise = null,
  budgetMs,
  gaps,
  now = Date.now,
  sleep,
  onDiffer = () => {},
}) {
  const want = wants.length > 0;
  let preferred = want ? null : prefer;
  const images = new WeakMap();
  const pixels = async (png) => {
    if (!images.has(png)) images.set(png, await decode(png));
    return images.get(png);
  };
  const same = async (a, b) =>
    sameBytes(a, b) || (rects.length > 0 && samePixels(await pixels(a), await pixels(b), rects));
  const isNear = async (a, b) => withinNoise(await pixels(a), await pixels(b), { rects });
  const t0 = now();
  let last = null;
  let agreed = null;
  let near = null;
  let gap = 0;
  let taken = 0;
  for (let i = 0; ; i++) {
    const png = await next();
    taken++;
    for (const w of wants) if (await same(w, png)) return { png: w, how: "wanted" };
    if (preferred && i === 0 && !(await isNear(preferred, png))) preferred = null;
    if (preferred && (await same(preferred, png))) return { png: preferred, how: "prefer" };
    if (last) {
      if (await same(last, png)) {
        agreed = png;
        if (!want && !preferred) return { png: agreed, how: "agreed" };
        if (noise)
          for (const w of wants)
            if (withinNoise(await pixels(w), await pixels(png), noise)) return { png, how: "near" };
      } else {
        onDiffer(last, png, i);
        if (await isNear(last, png)) near = png;
      }
    }
    if (now() - t0 >= budgetMs) break;
    if (agreed) await sleep(gaps[Math.min(gap++, gaps.length - 1)]);
    last = png;
  }
  if (agreed) return { png: agreed, how: "agreed" };
  if (near) return { png: near, how: "noise" };
  // one capture slower than the budget leaves nothing to compare: say so, since it is not a page that moves
  throw new Error(
    `no two captures in a row were equal, nor within a capture's noise (${taken} capture${taken === 1 ? "" : "s"} in ${now() - t0} ms)`,
  );
}
