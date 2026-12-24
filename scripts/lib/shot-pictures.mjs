// A picture file's pixels and size, whatever kind of file it is (shot-kinds.mjs): a PNG, or
// a stop-frame animation, whose pixels are the strip of its frames. What the screenshot
// tools compare, measure and draw maps of is read here, so that none of them asks whether
// a picture is a PNG. The kind is told by the file's first bytes, not by a name.
//
//   decodePicture(bytes)       -> { width, height, rgba }, an animation's with `frames`
//   pictureSize(bytes)         -> [width, height] of those pixels, from the headers | null
//   shownPixels(bytes)         -> [width, height] a page shows: an animation's is a frame's
//   picturesNear(a, b, rule)   -> withinNoise of two files, and the same frames' times
//   animationOf(frames, loop)  -> an animation's file, every frame kept
//
// It needs png.mjs and so Node.

import { decodePng, pngSize } from "./png.mjs";
import { stripOf } from "./shot-animation.mjs";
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
 * withinNoise of two picture files (bytes), `rule` its limits and rectangles: the `near`
 * that decidePicture and cleanupResets (shot-policy.mjs) take. Two animations whose frames
 * are shown for other times, or that play another number of times, are not near, alike
 * though their pixels may be, and neither is an animation that cannot be read (readPicture).
 */
export function picturesNear(a, b, rule = {}) {
  const A = readPicture(a);
  const B = readPicture(b);
  if (!A || !B) return false;
  if (!A.frames !== !B.frames) return false;
  if (A.frames && (A.frames.loop !== B.frames.loop || A.frames.durations.join() !== B.frames.durations.join()))
    return false;
  return withinNoise(A, B, rule);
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
