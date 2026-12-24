// A stop-frame animation as the screenshot tools hold it: its frames, each a whole picture
// of the same size, laid side by side in rows as one picture, the strip. The strip is what
// a run takes, compares and keeps, as it does any picture; the frames are cut out of it
// again for the animation's file (scripts/lib/webp.mjs).
//
//   stripOf(frames, columns)          -> { width, height, rgba }
//   framesOf(strip, count, columns)   -> [{ width, height, rgba }]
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
