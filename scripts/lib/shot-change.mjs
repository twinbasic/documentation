// How two versions of a screenshot differ, as numbers: the rule that shoot_docs.mjs uses to
// tell a new capture from the file on disk only by a capture's noise (withinNoise), and the
// strength map, its share at a level and its regions. What needs a PNG file read or written is
// in shot-change-png.mjs.
//
// Images are decoded ones, as png.mjs's decodePng returns them: {width, height, rgba}, the alpha
// not multiplied in. Usable outside Node: test/svgshot.test.mjs ("modules usable outside Node")
// follows the imports.

import { captionTextRects } from "./shot-caption.mjs";

/** The most grey levels a channel of a pixel may differ by, in a capture's noise. */
export const NOISE_LEVELS = 16;
/** The most pixels, as a share of all, that may differ at all, in a capture's noise. */
export const NOISE_SHARE = 0.005;
/** A pixel this many levels apart or fewer is no difference: the raster's rounding. */
export const NOISE_FLOOR = 1;
/** How many device pixels wide the band along a picture's four edges is (NOISE_RIM_LEVELS). */
export const NOISE_RIM = 4;
/** The most levels a pixel of the band along the edges may differ by, in a capture's noise. */
export const NOISE_RIM_LEVELS = 48;

// The pixels a region of change's gaps are closed by and it is eroded by (changeRegions).
// Closing first joins a word's strokes into one block: a stroke of the IDE's text at 2x is 2 or 3
// pixels thick, and the erosion alone takes every one of them (Designer_Zoom50's SVG, its text
// drawn at the wrong size, keeps no core without the closing, and ten regions with it). The
// review's queue (shot-queue.mjs) and the thin-change rule (thinHolds) measure with them.
export const QUEUE_CLOSE = 2;
export const QUEUE_ERODE = 2;

/**
 * The fewest pixels of core that make a region survive: a block of 4 by 4 device pixels, 2 by
 * 2 CSS pixels. Where two fringes cross, the closing leaves a few pixels of core (1 to 15
 * in the SVGs of the 476 bundles of 2026-10-31, none of them a part missing).
 */
export const SURVIVES = 16;

/**
 * The most pixels, as a share of all, more than NOISE_FLOOR levels off in a thin change, unless
 * none is more than the rule's levels off (thinHolds). A small icon redrawn whole has strokes too
 * thin to survive the erosion and changes 8 to 24% of its pixels.
 */
export const THIN_SHARE = 0.02;

/** Whether the pixel (x, y) is inside one of `rects`, each {x0, y0, x1, y1} (x1 and y1 not included). */
export const inRects = (rects, x, y) => rects.some((r) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1);

// The largest difference of any colour channel of two pixels, by index into each rgba, as
// seen over black and over white, the two backgrounds that set them furthest apart: the
// colour of a pixel nearly transparent is rounding (a shadow's last pixels, alpha 1, are
// 255,255,255 in one capture and 0,0,0 in another), and compared alone it put 255 levels
// between two pixels that differ by 1 of opacity. Between opaque pixels it is the channels'
// own difference; between transparent ones, none. Rounded to a whole level.
export const pixelDiff = (A, i, B, j) => {
  const a = A.rgba[i + 3];
  const b = B.rgba[j + 3];
  let d = 0;
  for (let k = 0; k < 3; k++) {
    const black = (A.rgba[i + k] * a - B.rgba[j + k] * b) / 255;
    d = Math.max(d, Math.abs(black), Math.abs(black - (a - b)));
  }
  return Math.round(d);
};

// The noise rule over a picture `width` by `height`, `diffAt(p)` the difference of its pixel
// p (row by row) as pixelDiff measures it.
function noiseHolds(
  width,
  height,
  diffAt,
  {
    levels = NOISE_LEVELS,
    share = NOISE_SHARE,
    rects = [],
    floor = NOISE_FLOOR,
    rim = NOISE_RIM,
    rimLevels = NOISE_RIM_LEVELS,
  },
) {
  const most = Math.max(1, Math.floor(width * height * share));
  const edgeLevels = Math.max(levels, rimLevels);
  let apart = 0;
  for (let p = 0; p < width * height; p++) {
    const d = diffAt(p);
    if (d <= floor) continue;
    const x = p % width;
    const y = (p - x) / width;
    if (rects.length && inRects(rects, x, y)) continue;
    const edge = Math.min(x, y, width - 1 - x, height - 1 - y);
    if (d > (edge < rim ? edgeLevels : levels) || ++apart > most) return false;
  }
  return true;
}

/**
 * Whether two images are the same picture but for a capture's noise: one size, and
 * - a pixel `floor` levels apart or fewer (NOISE_FLOOR) is no difference at all;
 * - in the band `rim` device pixels wide along the four edges (NOISE_RIM), no channel of
 *   any pixel more than `rimLevels` apart (NOISE_RIM_LEVELS; never fewer than `levels`);
 * - elsewhere no channel of any pixel more than `levels` grey levels apart (NOISE_LEVELS);
 * - and no more than `share` of the pixels apart by more than `floor`, the band's
 *   included (NOISE_SHARE; at least one pixel).
 * The pixels inside `rects` are left out. Identical images are within it.
 *
 * The noise seen: 1 to 14 levels, along a shadow's or an arrow's edge, at a rounded corner,
 * in a scaled bitmap (34 pixels; 81 on About's Close button; the most, 563 along a dialog's
 * top edge, 0.13% of it). On BETA 1055 the shipped IDE's Help > About, a box whose edges
 * fall between device pixels, comes out in versions up to 20,628 pixels apart from capture
 * to capture with the dialog unchanged (12 captures of each theme, 4 versions): every one of
 * those pixels inside the picture is 1 level apart, rounding in the raster, and the
 * differences of up to 48 levels are in its 1-px border, along the edge, blending with what
 * lies behind it. A change the IDE draws moves text or colour by far more than 16 levels.
 */
export function withinNoise(A, B, rule = {}) {
  if (A.width !== B.width || A.height !== B.height) return false;
  const r = withCaptions(rule, A, B);
  if (noiseHolds(A.width, A.height, (p) => pixelDiff(A, p * 4, B, p * 4), r)) return true;
  return !!r.thin && thinHolds(strengthOf(A, B), r);
}

/**
 * Whether a change the noise rule refuses is still only thin (owner, 2026-12-22; WIP.ShotReview.md,
 * Open): when `rule.thin` (THIN_SHARE, which pngRule sets) is given, no region of change survives
 * the closing and the erosion the review's queue measures with (QUEUE_CLOSE, QUEUE_ERODE,
 * SURVIVES), every pixel that differs at all counting and those inside `rule.rects` left out; and
 * either under `rule.thin` of the pixels are more than NOISE_FLOOR levels off, or none is more
 * than `rule.levels` off. Such a change is lines a pixel or two wide: antialiasing along an edge,
 * a dotted focus rectangle, a 1-px shift of a border. A picture that differs only so stays
 * representative, and taking it is churn in git. A renamed label, or text that changed, leaves a
 * block that survives.
 */
export function thinHolds(strength, rule) {
  if (!rule?.thin) return false;
  const rects = rule.rects ?? [];
  const regions = changeRegions(strength, { level: 1, close: QUEUE_CLOSE, erode: QUEUE_ERODE, rects });
  if (regions.length && regions[0].core >= SURVIVES) return false;
  const levels = rule.levels ?? NOISE_LEVELS;
  const { width, data } = strength;
  let off = 0;
  let most = 0;
  for (let i = 0; i < data.length; i++) {
    const d = data[i];
    if (d <= NOISE_FLOOR || (rects.length && inRects(rects, i % width, Math.floor(i / width)))) continue;
    off++;
    if (d > most) most = d;
  }
  return off < data.length * rule.thin || most <= levels;
}

/**
 * `rule` with the title text of each window of either image added to its rectangles, when it
 * says the pictures are of a program's windows (`captions`, the pictures' scale; pngRule in
 * shot-policy.mjs, captionTextRects in shot-caption.mjs); else `rule` as it is.
 */
export function withCaptions(rule, A, B) {
  if (!rule?.captions) return rule;
  const found = [A, B].flatMap((img) => captionTextRects(img, rule.captions));
  return { ...rule, rects: [...(rule.rects ?? []), ...found] };
}

/**
 * withinNoise of the two images a strength map (strengthOf) was measured on, from the map
 * alone: the same rule, the same answer.
 */
export const strengthWithinNoise = (strength, rule = {}) =>
  noiseHolds(strength.width, strength.height, (p) => strength.data[p], rule) || thinHolds(strength, rule);

// ---- the strength map and its regions ---------------------------------------------------
//
// A strength map is how far each pixel of one picture is from another's, a byte per pixel,
// row by row: {width, height, data}. strengthOf makes one of two PNG captures; diff.mjs's
// diffSvg returns one of an SVG against its PNG. The share at any level and the regions of
// change are worked out from it without comparing the pictures again.

/**
 * The strength map of two images of one size: each pixel's largest difference of any
 * channel, alpha included, as withinNoise measures it.
 */
export function strengthOf(A, B) {
  if (A.width !== B.width || A.height !== B.height)
    throw new Error(`the pictures are of two sizes, ${A.width} x ${A.height} and ${B.width} x ${B.height}`);
  const data = new Uint8Array(A.width * A.height);
  for (let i = 0; i < data.length; i++) data[i] = pixelDiff(A, i * 4, B, i * 4);
  return { width: A.width, height: A.height, data };
}

// A mask of the pixels of `strength` at `level` or more, those inside `rects` left out.
function maskAt({ width, data }, level, rects) {
  const mask = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++)
    if (data[i] >= level && !(rects.length && inRects(rects, i % width, Math.floor(i / width)))) mask[i] = 1;
  return mask;
}

/**
 * The share of the pixels of `strength` at `level` or more, as a percentage rounded to
 * three places, as diffSvg reports it. The pixels inside `rects` ({x0, y0, x1, y1}) are not
 * counted, and still count in the whole, as in withinNoise.
 */
export function shareOff(strength, { level, rects = [] }) {
  const mask = maskAt(strength, level, rects);
  let n = 0;
  for (let i = 0; i < mask.length; i++) n += mask[i];
  return +((100 * n) / mask.length).toFixed(3);
}

// One pass of a square window 2r + 1 wide along rows (dx 1) or columns: a pixel is set when
// every pixel of the window is (`all`, an erosion) or any is (a dilation). Outside the
// picture counts as not set.
function windowPass(mask, w, h, r, along, all) {
  const out = new Uint8Array(mask.length);
  const [lines, len] = along === "rows" ? [h, w] : [w, h];
  const at = along === "rows" ? (line, k) => line * w + k : (line, k) => k * w + line;
  const width = 2 * r + 1;
  for (let line = 0; line < lines; line++) {
    let n = 0;
    for (let k = 0; k < Math.min(r, len); k++) n += mask[at(line, k)];
    for (let k = 0; k < len; k++) {
      if (k + r < len) n += mask[at(line, k + r)];
      if (k - r - 1 >= 0) n -= mask[at(line, k - r - 1)];
      if (all ? n === width : n > 0) out[at(line, k)] = 1;
    }
  }
  return out;
}
const erodeMask = (mask, w, h, r) =>
  r ? windowPass(windowPass(mask, w, h, r, "rows", true), w, h, r, "cols", true) : mask;
const dilateMask = (mask, w, h, r) =>
  r ? windowPass(windowPass(mask, w, h, r, "rows", false), w, h, r, "cols", false) : mask;

/**
 * The three masks changeRegions works from, a byte per pixel (1 set, 0 not): `mask` the
 * pixels at `level` or more, `closed` with the gaps filled, and `core` what the erosion
 * leaves of `closed`. Options as changeRegions'.
 */
export function regionMasks(strength, { level, erode = 2, close = 2, rects = [] }) {
  const { width: w, height: h } = strength;
  const mask = maskAt(strength, level, rects);
  // Closing, the original pixels kept: the erosion after the dilation counts outside the
  // picture as not set, so it would take a closed region's pixels along the edge.
  const closed = close ? erodeMask(dilateMask(mask, w, h, close), w, h, close) : mask;
  if (close) for (let i = 0; i < mask.length; i++) closed[i] |= mask[i];
  return { mask, closed, core: erodeMask(closed, w, h, erode) };
}

/**
 * The regions of change in `strength`: its pixels at `level` or more (those inside `rects`
 * left out), with gaps of up to 2 * `close` pixels between them filled, grouped into
 * connected regions (a pixel touching another at a corner is connected to it). Each region
 * is eroded by `erode` pixels: a line up to 2 * `erode` pixels thick is gone after the
 * erosion, and a block keeps its middle. Returns [{x0, y0, x1, y1, pixels, core}], most core
 * first: the box of the region's changed pixels (x1 and y1 not included), how many there
 * are, and how many pixels of the region the erosion left.
 */
export function changeRegions(strength, options) {
  const { width: w, height: h } = strength;
  const { mask, closed, core } = regionMasks(strength, options);
  const label = new Int32Array(mask.length);
  const stack = new Int32Array(mask.length);
  const regions = [];
  for (let start = 0; start < mask.length; start++) {
    if (!closed[start] || label[start]) continue;
    const region = { x0: w, y0: h, x1: 0, y1: 0, pixels: 0, core: 0 };
    regions.push(region);
    label[start] = regions.length;
    let top = 0;
    stack[top++] = start;
    while (top) {
      const i = stack[--top];
      const x = i % w;
      const y = (i - x) / w;
      if (mask[i]) {
        region.pixels++;
        if (x < region.x0) region.x0 = x;
        if (y < region.y0) region.y0 = y;
        if (x + 1 > region.x1) region.x1 = x + 1;
        if (y + 1 > region.y1) region.y1 = y + 1;
      }
      region.core += core[i];
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          const j = yy * w + xx;
          if (closed[j] && !label[j]) {
            label[j] = regions.length;
            stack[top++] = j;
          }
        }
      }
    }
  }
  return regions.sort((a, b) => b.core - a.core || b.pixels - a.pixels || a.y0 - b.y0 || a.x0 - b.x0);
}
