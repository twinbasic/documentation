// A picture file's pixels and size, whatever kind of file it is (shot-kinds.mjs): a PNG, or
// a stop-frame animation, whose pixels are the strip of its frames. What the screenshot
// tools compare, measure and draw maps of is read here, so that none of them asks whether
// a picture is a PNG. The kind is told by the file's first bytes, not by a name.
//
//   decodePicture(bytes)       -> { width, height, rgba }, an animation's with `frames`
//   pictureSize(bytes)         -> [width, height] of those pixels, from the headers | null
//   shownPixels(bytes)         -> [width, height] a page shows: an animation's is a frame's
//   picturesNear(a, b, rule)   -> withinNoise of two files, an animation's frame by frame
//   frameChanges(A, B, rule, names) -> which frames of two animations differ, and how
//   animationOf(frames, loop)  -> an animation's file, every frame kept
//
// It needs png.mjs and so Node.

import { decodePng, pngSize } from "./png.mjs";
import { framesOf, stripOf } from "./shot-animation.mjs";
import { withinNoise } from "./shot-change.mjs";
import { stripColumns } from "./shot-kinds.mjs";
import { decodeAnimation, encodeAnimation, webpInfo } from "./webp.mjs";

/** Whether `bytes` begin as a WebP file does. */
export const isWebp = (bytes) =>
  bytes.length >= 12 &&
  bytes[0] === 0x52 &&
  bytes[1] === 0x49 &&
  bytes[2] === 0x46 &&
  bytes[3] === 0x46 &&
  bytes[8] === 0x57 &&
  bytes[9] === 0x45 &&
  bytes[10] === 0x42 &&
  bytes[11] === 0x50;

/**
 * The pixels of a picture file. An animation's are the strip of its frames,
 * stripColumns of them to a row, and `frames` says what the strip does not: how many
 * there are, how many to a row, a frame's size, how long each is shown and how many times
 * the animation plays.
 *
 * @param {Uint8Array} bytes the file
 * @returns {{ width: number, height: number, rgba: Uint8Array, frames?: { count: number, columns: number,
 *   width: number, height: number, durations: number[], loop: number } }}
 */
export function decodePicture(bytes) {
  if (!isWebp(bytes)) return decodePng(bytes);
  const { width, height, loop, frames } = decodeAnimation(bytes);
  const columns = stripColumns(frames.length);
  const strip = stripOf(
    frames.map((f) => ({ width, height, rgba: f.rgba })),
    columns,
  );
  return {
    ...strip,
    frames: { count: frames.length, columns, width, height, durations: frames.map((f) => f.duration), loop },
  };
}

/**
 * decodePicture, or null for an animation this module cannot read: a lossy one, which no
 * tool here writes (webp.mjs reads and writes lossless WebP only). The animation that the
 * tool's first one replaces is such a file. What compares a capture with a picture takes a
 * null as a picture that cannot be measured, and so as another picture.
 */
export function readPicture(bytes) {
  if (!isWebp(bytes)) return decodePng(bytes);
  try {
    return decodePicture(bytes);
  } catch {
    return null;
  }
}

/**
 * The size of a picture file's pixels as decodePicture gives them, [width, height], from
 * its headers alone; null for bytes that are no picture.
 */
export function pictureSize(bytes) {
  if (!isWebp(bytes)) return pngSize(bytes);
  const info = webpInfo(bytes);
  if (!info) return null;
  const columns = stripColumns(info.frames);
  return [Math.min(columns, info.frames) * info.width, Math.ceil(info.frames / columns) * info.height];
}

/**
 * The pixels of a picture as a page shows it, [width, height]: a PNG's own, and one frame's
 * of an animation; null for bytes that are no picture.
 */
export function shownPixels(bytes) {
  if (!isWebp(bytes)) return pngSize(bytes);
  const info = webpInfo(bytes);
  return info ? [info.width, info.height] : null;
}

/**
 * The rectangles `rects` ({x0, y0, x1, y1}, places in an animation's strip) that reach into
 * its frame `n` (from 0), each cut to the frame and given as a place in it. `frames` is
 * decodePicture's.
 */
export function frameRects(frames, rects, n) {
  const left = (n % frames.columns) * frames.width;
  const top = Math.floor(n / frames.columns) * frames.height;
  const inFrame = [];
  for (const r of rects ?? []) {
    const cut = {
      x0: Math.max(0, r.x0 - left),
      y0: Math.max(0, r.y0 - top),
      x1: Math.min(frames.width, r.x1 - left),
      y1: Math.min(frames.height, r.y1 - top),
    };
    if (cut.x0 < cut.x1 && cut.y0 < cut.y1) inFrame.push(cut);
  }
  return inFrame;
}

/**
 * The names `list` of an animation's `count` frames when they can tell its frames apart: a
 * list as long as the animation, with no name twice. Else null.
 */
export const frameNames = (list, count) =>
  Array.isArray(list) && list.length === count && new Set(list).size === list.length ? list : null;

/** What the frame `n` (from 0) is called: its name in `names` (frameNames', or null), else "frame <n + 1>". */
export const frameLabel = (names, n) => names?.[n] ?? `frame ${n + 1}`;

/** The frame `n` (from 0) of an animation `picture` (decodePicture's), as a picture of its own. */
export function frameOf(picture, n) {
  const { count, columns, width, height } = picture.frames;
  if (!Number.isInteger(n) || n < 0 || n >= count) throw new Error(`the animation has no frame ${n + 1}`);
  const left = (n % columns) * width;
  const top = Math.floor(n / columns) * height;
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const at = ((top + y) * picture.width + left) * 4;
    rgba.set(picture.rgba.subarray(at, at + width * 4), y * width * 4);
  }
  return { width, height, rgba };
}

/**
 * How two animations differ, `A` the one before and `B` the one after (decodePicture's, each
 * with `frames`), frame by frame: each frame of `B` is held against the same frame of `A` by
 * the noise rule `rule` (withinNoise), its rectangles those of the strip that reach into the
 * frame (frameRects). A frame is judged as a picture of its own, so that a change in one is
 * not measured as a share of all of them.
 *
 * The same frame is the one of the same name, when `names` gives each animation's frames
 * their names ({ before, after }, each a list as long as its animation and with no name
 * twice: the steps a take made the frames at); else the one at the same place.
 *
 * @returns {{ changed: string[], retimed: string[], added: string[], removed: string[], loop: boolean,
 *   reordered: boolean, pairs: number[] }}
 *   the frames whose pixels differ beyond noise, those shown for another time, those only
 *   `B` has and those only `A` has, each by its name or as "frame <n>" (frameLabel); whether
 *   the two play another number of times; whether the same names stand in another order; and
 *   for each frame of `B`, which frame of `A` (from 0) it was held against, -1 for one added
 */
export function frameChanges(A, B, rule = {}, names = null) {
  const before = frameNames(names?.before, A.frames.count);
  const after = frameNames(names?.after, B.frames.count);
  const byName = !!before && !!after;
  const label = (list, n) => frameLabel(list, n);
  const cut = (P) => framesOf(P, P.frames.count, P.frames.columns);
  const [fa, fb] = [cut(A), cut(B)];
  const changes = {
    changed: [],
    retimed: [],
    added: [],
    removed: [],
    loop: A.frames.loop !== B.frames.loop,
    reordered: false,
    pairs: [],
  };
  const seen = new Set();
  for (let n = 0; n < fb.length; n++) {
    const m = byName ? before.indexOf(after[n]) : n < fa.length ? n : -1;
    changes.pairs.push(m);
    if (m < 0) {
      changes.added.push(label(after, n));
      continue;
    }
    seen.add(m);
    if (!withinNoise(fa[m], fb[n], { ...rule, rects: frameRects(B.frames, rule.rects, n) }))
      changes.changed.push(label(after, n));
    if (A.frames.durations[m] !== B.frames.durations[n]) changes.retimed.push(label(after, n));
  }
  for (let m = 0; m < fa.length; m++) if (!seen.has(m)) changes.removed.push(label(before, m));
  // frames of the same names in another order are neither added nor removed, and are not near
  if (byName && !changes.added.length && !changes.removed.length && before.join("\n") !== after.join("\n"))
    changes.reordered = true;
  return changes;
}

/** Whether frameChanges found nothing: the two animations are the same but for a capture's noise. */
export const noFrameChanges = (c) =>
  !c.changed.length && !c.retimed.length && !c.added.length && !c.removed.length && !c.loop && !c.reordered;

/**
 * frameChanges as a line a person reads: "2 frames changed (the tile picked, the form
 * running); 1 added (the pointer on PREVIEW)", or that nothing differs.
 */
export function frameChangesText(c) {
  if (noFrameChanges(c)) return "every frame is the same, but for a capture's noise";
  const some = (list, what) =>
    list.length ? [`${list.length} frame${list.length === 1 ? "" : "s"} ${what} (${list.join(", ")})`] : [];
  return [
    ...some(c.changed, "changed"),
    ...some(c.retimed, "shown for another time"),
    ...some(c.added, "added"),
    ...some(c.removed, "removed"),
    ...(c.reordered ? ["the frames stand in another order"] : []),
    ...(c.loop ? ["it plays another number of times"] : []),
  ].join("; ");
}

/**
 * withinNoise of two picture files (bytes), `rule` its limits and rectangles: the `near`
 * that decidePicture and cleanupResets (shot-policy.mjs) take. Two animations are near when
 * each frame of one is within the rule of the same frame of the other, at the same place
 * (frameChanges), each is shown for the same time and both play the same number of times;
 * an animation that cannot be read (readPicture) is near nothing.
 */
export function picturesNear(a, b, rule = {}) {
  const A = readPicture(a);
  const B = readPicture(b);
  if (!A || !B) return false;
  if (!A.frames !== !B.frames) return false;
  if (!A.frames) return withinNoise(A, B, rule);
  if (A.frames.count !== B.frames.count || A.frames.width !== B.frames.width || A.frames.height !== B.frames.height)
    return false;
  return noFrameChanges(frameChanges(A, B, rule));
}

/**
 * Frames as an animation's file: every frame kept as one of the file's, one that changes
 * nothing too, so that the file has as many frames as the steps that made it whatever
 * each drew.
 *
 * @param {{ width: number, height: number, rgba: Uint8Array, duration: number }[]} frames
 *   each the whole picture, of one size, with how long it is shown in milliseconds
 * @param {number} [loop] how many times it plays; 0, the default, is without end
 * @returns {Buffer}
 */
export function animationOf(frames, loop = 0) {
  const { width, height } = frames[0];
  for (const [n, f] of frames.entries()) {
    if (f.width !== width || f.height !== height)
      throw new Error(`frame ${n + 1} is ${f.width} by ${f.height} pixels, and the first is ${width} by ${height}`);
  }
  return Buffer.from(encodeAnimation({ width, height, loop, every: true, frames }));
}
