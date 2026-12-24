// A stop-frame animation as the screenshot tools hold it: its frames, each a whole picture
// of the same size, laid side by side in rows as one picture, the strip. The strip is what
// a run takes, compares and keeps, as it does any picture; the frames are cut out of it
// again for the animation's file (scripts/lib/webp.mjs).
//
//   stripOf(frames, columns)          -> { width, height, rgba }
//   framesOf(strip, count, columns)   -> [{ width, height, rgba }]
//   scaled(picture, factor)           -> the picture at another size
//   laidOver(base, picture, left, top) -> `base` with the picture drawn over it
//
// The last two put a running program's window into a frame of the IDE: the window is
// captured as Windows draws it, at the desktop's scale, and a frame is at the page's.
//
// A picture is `{ width, height, rgba }`, four bytes a pixel, rows from the top. The frames
// stand in reading order, `columns` to a row, with nothing between them, and a place of the
// last row that has no frame is transparent.
//
// The module uses nothing of Node, so that a page can load it as it is.

/**
 * @param {{ width: number, height: number, rgba: Uint8Array }[]} frames all of one size
 * @param {number} columns how many frames stand in a row
 */
export function stripOf(frames, columns) {
  if (!frames.length) throw new Error("a strip needs a frame");
  if (!Number.isInteger(columns) || columns < 1) throw new Error(`a strip cannot have ${columns} frames to a row`);
  const { width, height } = frames[0];
  for (const [n, f] of frames.entries()) {
    if (f.width !== width || f.height !== height)
      throw new Error(`frame ${n + 1} is ${f.width} by ${f.height} pixels, and the first is ${width} by ${height}`);
  }
  const across = Math.min(columns, frames.length);
  const down = Math.ceil(frames.length / columns);
  const rgba = new Uint8Array(across * width * down * height * 4);
  const row = width * 4;
  for (const [n, f] of frames.entries()) {
    const left = (n % columns) * row;
    const top = Math.floor(n / columns) * height;
    for (let y = 0; y < height; y++) rgba.set(f.rgba.subarray(y * row, (y + 1) * row), (top + y) * across * row + left);
  }
  return { width: across * width, height: down * height, rgba };
}

/**
 * @param {{ width: number, height: number, rgba: Uint8Array }} strip
 * @param {number} count how many frames the strip holds
 * @param {number} columns how many frames stand in a row
 */
export function framesOf(strip, count, columns) {
  if (!Number.isInteger(count) || count < 1) throw new Error(`a strip cannot hold ${count} frames`);
  const across = Math.min(columns, count);
  const down = Math.ceil(count / columns);
  const width = strip.width / across;
  const height = strip.height / down;
  if (!Number.isInteger(width) || !Number.isInteger(height))
    throw new Error(
      `a strip of ${strip.width} by ${strip.height} pixels is not ${count} frames, ${columns} to a row, of one size`,
    );
  const row = width * 4;
  const frames = [];
  for (let n = 0; n < count; n++) {
    const left = (n % columns) * row;
    const top = Math.floor(n / columns) * height;
    const rgba = new Uint8Array(row * height);
    for (let y = 0; y < height; y++) {
      const at = (top + y) * across * row + left;
      rgba.set(strip.rgba.subarray(at, at + row), y * row);
    }
    frames.push({ width, height, rgba });
  }
  return frames;
}

/**
 * A picture at `factor` times its size, each pixel weighed from the four nearest of the
 * picture, a transparent one counting for nothing.
 *
 * @param {{ width: number, height: number, rgba: Uint8Array }} picture
 * @param {number} factor
 */
export function scaled(picture, factor) {
  if (!(factor > 0)) throw new Error(`a picture cannot be made ${factor} times its size`);
  const width = Math.max(1, Math.round(picture.width * factor));
  const height = Math.max(1, Math.round(picture.height * factor));
  if (width === picture.width && height === picture.height) return picture;
  const src = picture.rgba;
  const rgba = new Uint8Array(width * height * 4);
  const part = [0, 0, 0, 0];
  for (let y = 0, o = 0; y < height; y++) {
    // the middle of the pixel, in the picture's own pixels
    const sy = Math.min(picture.height - 1, Math.max(0, ((y + 0.5) * picture.height) / height - 0.5));
    const y0 = Math.floor(sy);
    const y1 = Math.min(picture.height - 1, y0 + 1);
    const fy = sy - y0;
    for (let x = 0; x < width; x++, o += 4) {
      const sx = Math.min(picture.width - 1, Math.max(0, ((x + 0.5) * picture.width) / width - 0.5));
      const x0 = Math.floor(sx);
      const x1 = Math.min(picture.width - 1, x0 + 1);
      const fx = sx - x0;
      const at = [y0 * picture.width + x0, y0 * picture.width + x1, y1 * picture.width + x0, y1 * picture.width + x1];
      part[0] = (1 - fx) * (1 - fy);
      part[1] = fx * (1 - fy);
      part[2] = (1 - fx) * fy;
      part[3] = fx * fy;
      let alpha = 0;
      let red = 0;
      let green = 0;
      let blue = 0;
      for (let k = 0; k < 4; k++) {
        const i = at[k] * 4;
        const a = src[i + 3] * part[k];
        alpha += a;
        red += src[i] * a;
        green += src[i + 1] * a;
        blue += src[i + 2] * a;
      }
      if (alpha > 0) {
        rgba[o] = Math.round(red / alpha);
        rgba[o + 1] = Math.round(green / alpha);
        rgba[o + 2] = Math.round(blue / alpha);
        rgba[o + 3] = Math.round(alpha);
      }
    }
  }
  return { width, height, rgba };
}

/**
 * `base` with `picture` drawn over it, its top left pixel at `left`, `top` of `base`; what
 * reaches outside `base` is left out. `base` is not changed.
 *
 * @param {{ width: number, height: number, rgba: Uint8Array }} base
 * @param {{ width: number, height: number, rgba: Uint8Array }} picture
 * @param {number} left
 * @param {number} top
 */
export function laidOver(base, picture, left, top) {
  if (!Number.isInteger(left) || !Number.isInteger(top)) throw new Error(`a picture cannot be laid at ${left}, ${top}`);
  const rgba = Uint8Array.from(base.rgba);
  for (let y = Math.max(0, -top); y < picture.height && top + y < base.height; y++) {
    for (let x = Math.max(0, -left); x < picture.width && left + x < base.width; x++) {
      const s = (y * picture.width + x) * 4;
      const d = ((top + y) * base.width + left + x) * 4;
      const sa = picture.rgba[s + 3] / 255;
      if (sa === 0) continue;
      const da = (rgba[d + 3] / 255) * (1 - sa);
      const alpha = sa + da;
      for (let k = 0; k < 3; k++) rgba[d + k] = Math.round((picture.rgba[s + k] * sa + rgba[d + k] * da) / alpha);
      rgba[d + 3] = Math.round(alpha * 255);
    }
  }
  return { width: base.width, height: base.height, rgba };
}
