// The bitmaps a picture embeds, as pixels: a PNG of any kind, and a GIF.
//
// scripts/lib/png.mjs reads the PNGs the screenshot tools write, 8 bits to the channel,
// and refuses the rest on purpose. An icon the IDE or a web page shows may be any PNG
// there is: one bit to a pixel, a palette of four colours, 16 bits to the channel. So the
// pictures have a reader of their own. It does not check a chunk's checksum, since the
// picture was checked when it was taken; the pixel data's own checksum is checked as it
// inflates.
//
//   readPng(bytes) -> { width, height, rgba }   four bytes a pixel, rows from the top
//   readGif(bytes) -> the same, of the file's first picture

import { inflateSync } from "node:zlib";

const PNG_SIGNATURE = "89504e470d0a1a0a";
// The samples a pixel has, by PNG's colour type.
const SAMPLES = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
const DEPTHS = { 0: [1, 2, 4, 8, 16], 2: [8, 16], 3: [1, 2, 4, 8], 4: [8, 16], 6: [8, 16] };
const MAX_PIXELS = 100_000_000;

/**
 * @param {Buffer} bytes a PNG file
 * @returns {{ width: number, height: number, rgba: Uint8Array }}
 */
export function readPng(bytes) {
  if (bytes.length < 8 || bytes.subarray(0, 8).toString("hex") !== PNG_SIGNATURE)
    throw new Error("not a PNG: the signature is wrong");
  let header = null;
  let palette = null;
  let key = null;
  const data = [];
  for (let at = 8; at + 12 <= bytes.length; ) {
    const length = bytes.readUInt32BE(at);
    const type = bytes.toString("latin1", at + 4, at + 8);
    const body = bytes.subarray(at + 8, at + 8 + length);
    if (body.length < length) throw new Error(`the PNG ends inside its ${type} chunk`);
    if (type === "IHDR") header = body;
    else if (type === "PLTE") palette = body;
    else if (type === "tRNS") key = body;
    else if (type === "IDAT") data.push(body);
    else if (type === "IEND") break;
    at += 12 + length;
  }
  if (!header || header.length < 13) throw new Error("the PNG has no header");
  const width = header.readUInt32BE(0);
  const height = header.readUInt32BE(4);
  const depth = header[8];
  const colour = header[9];
  if (!DEPTHS[colour]?.includes(depth)) throw new Error(`a PNG of colour type ${colour} at ${depth} bits is not one`);
  if (header[12] !== 0) throw new Error("an interlaced PNG is not read");
  if (!width || !height || width * height > MAX_PIXELS)
    throw new Error(`a PNG of ${width} by ${height} pixels is not read`);
  if (colour === 3 && !palette) throw new Error("the PNG has no palette");

  const samples = SAMPLES[colour];
  const stride = Math.ceil((width * samples * depth) / 8);
  // A filter looks back one pixel, or one byte where a pixel is less than a byte.
  const step = Math.max(1, (samples * depth) >> 3);
  const raw = inflateSync(Buffer.concat(data));
  if (raw.length < height * (stride + 1)) throw new Error("the PNG has fewer pixels than its header says");
  const rows = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const kind = raw[y * (stride + 1)];
    if (kind > 4) throw new Error(`a PNG's row is filtered in the unknown way ${kind}`);
    const line = y * (stride + 1) + 1;
    const cur = y * stride;
    const prev = cur - stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= step ? rows[cur + x - step] : 0;
      const b = y > 0 ? rows[prev + x] : 0;
      const c = x >= step && y > 0 ? rows[prev + x - step] : 0;
      let predicted = 0;
      if (kind === 1) predicted = a;
      else if (kind === 2) predicted = b;
      else if (kind === 3) predicted = (a + b) >> 1;
      else if (kind === 4) {
        const p = a + b - c;
        const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
        predicted = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      rows[cur + x] = (raw[line + x] + predicted) & 0xff;
    }
  }

  // A sample of a row, whatever its depth, and the same as a byte.
  const sample = (y, i) => {
    const row = y * stride;
    if (depth === 8) return rows[row + i];
    if (depth === 16) return rows.readUInt16BE(row + 2 * i);
    const bit = i * depth;
    return (rows[row + (bit >> 3)] >> (8 - depth - (bit & 7))) & ((1 << depth) - 1);
  };
  const most = 2 ** depth - 1;
  const byte = (v) => (depth === 8 ? v : depth === 16 ? v >> 8 : Math.round((v * 255) / most));
  const read = (b, at) => (b.length >= at + 2 ? b.readUInt16BE(at) : -1);
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0, o = 0; y < height; y++) {
    for (let x = 0; x < width; x++, o += 4) {
      if (colour === 3) {
        const index = sample(y, x);
        if (3 * index + 2 >= palette.length) throw new Error("a PNG's pixel names a colour its palette lacks");
        rgba[o] = palette[3 * index];
        rgba[o + 1] = palette[3 * index + 1];
        rgba[o + 2] = palette[3 * index + 2];
        rgba[o + 3] = key && index < key.length ? key[index] : 255;
      } else if (colour === 0 || colour === 4) {
        const v = sample(y, samples * x);
        rgba[o] = rgba[o + 1] = rgba[o + 2] = byte(v);
        // One grey may be named as the transparent one.
        rgba[o + 3] = colour === 4 ? byte(sample(y, 2 * x + 1)) : key && v === read(key, 0) ? 0 : 255;
      } else {
        const [r, g, b] = [sample(y, samples * x), sample(y, samples * x + 1), sample(y, samples * x + 2)];
        rgba[o] = byte(r);
        rgba[o + 1] = byte(g);
        rgba[o + 2] = byte(b);
        if (colour === 6) rgba[o + 3] = byte(sample(y, 4 * x + 3));
        else rgba[o + 3] = key && r === read(key, 0) && g === read(key, 2) && b === read(key, 4) ? 0 : 255;
      }
    }
  }
  return { width, height, rgba };
}

// ---- GIF --------------------------------------------------------------------------

// The codes of a GIF's picture as the colour numbers they stand for (LZW, with codes
// that grow from one bit more than the colours need up to twelve).
function gifPixels(data, minimum, count) {
  const out = new Uint8Array(count);
  const clear = 1 << minimum;
  const end = clear + 1;
  // Each code is the code before it and one more colour: a chain back to a first colour.
  const prefix = new Int32Array(4096);
  const suffix = new Uint8Array(4096);
  const stack = new Uint8Array(4097);
  let size = minimum + 1;
  let next = end + 1;
  let before = -1;
  let first = 0;
  let bits = 0;
  let held = 0;
  let written = 0;
  for (let at = 0; written < count; ) {
    while (held < size) {
      if (at >= data.length) return out;
      bits |= data[at++] << held;
      held += 8;
    }
    let code = bits & ((1 << size) - 1);
    bits >>>= size;
    held -= size;
    if (code === clear) {
      size = minimum + 1;
      next = end + 1;
      before = -1;
      continue;
    }
    if (code === end) break;
    if (before < 0) {
      if (code >= clear) throw new Error("the GIF's picture begins with a code that stands for nothing");
      out[written++] = code;
      before = code;
      first = code;
      continue;
    }
    const taken = code;
    let top = 0;
    // A code not yet in the table is the code before it and that code's first colour.
    if (code >= next) {
      stack[top++] = first;
      code = before;
    }
    while (code >= clear) {
      stack[top++] = suffix[code];
      code = prefix[code];
    }
    first = code;
    stack[top++] = first;
    while (top > 0 && written < count) out[written++] = stack[--top];
    if (next < 4096) {
      prefix[next] = before;
      suffix[next] = first;
      next++;
      if (next === 1 << size && size < 12) size++;
    }
    before = taken;
  }
  return out;
}

/**
 * The first picture of a GIF file, on the file's canvas; what it does not cover, and
 * its transparent colour, are transparent.
 *
 * @param {Buffer} bytes
 * @returns {{ width: number, height: number, rgba: Uint8Array }}
 */
export function readGif(bytes) {
  const signature = bytes.toString("latin1", 0, 6);
  if (signature !== "GIF87a" && signature !== "GIF89a") throw new Error("not a GIF: the signature is wrong");
  const width = bytes.readUInt16LE(6);
  const height = bytes.readUInt16LE(8);
  if (!width || !height || width * height > MAX_PIXELS)
    throw new Error(`a GIF of ${width} by ${height} pixels is not read`);
  let at = 13;
  let colours = null;
  if (bytes[10] & 0x80) {
    const size = 3 * 2 ** ((bytes[10] & 7) + 1);
    colours = bytes.subarray(at, at + size);
    at += size;
  }
  // Blocks of data are each a count and that many bytes, ended by a count of none.
  const blocks = () => {
    const parts = [];
    while (at < bytes.length && bytes[at] !== 0) {
      parts.push(bytes.subarray(at + 1, at + 1 + bytes[at]));
      at += 1 + bytes[at];
    }
    at++;
    return Buffer.concat(parts);
  };
  let transparent = -1;
  while (at < bytes.length) {
    const kind = bytes[at++];
    if (kind === 0x21) {
      const label = bytes[at++];
      // The graphic control block says which colour, if any, is see-through.
      if (label === 0xf9 && bytes[at] >= 4 && bytes[at + 1] & 1) transparent = bytes[at + 4];
      blocks();
    } else if (kind === 0x2c) {
      const [left, top] = [bytes.readUInt16LE(at), bytes.readUInt16LE(at + 2)];
      const [w, h] = [bytes.readUInt16LE(at + 4), bytes.readUInt16LE(at + 6)];
      const packed = bytes[at + 8];
      at += 9;
      let table = colours;
      if (packed & 0x80) {
        const size = 3 * 2 ** ((packed & 7) + 1);
        table = bytes.subarray(at, at + size);
        at += size;
      }
      if (!table) throw new Error("the GIF has no colours");
      const minimum = bytes[at++];
      if (minimum < 2 || minimum > 8) throw new Error("the GIF's codes are of a size that is not one");
      const pixels = gifPixels(blocks(), minimum, w * h);
      // Interlaced rows come in four passes: every eighth, the ones between, and so on.
      const order = [];
      if (packed & 0x40)
        for (const [from, step] of [
          [0, 8],
          [4, 8],
          [2, 4],
          [1, 2],
        ])
          for (let y = from; y < h; y += step) order.push(y);
      else for (let y = 0; y < h; y++) order.push(y);
      const rgba = new Uint8Array(width * height * 4);
      for (let row = 0; row < h; row++) {
        const y = top + order[row];
        if (y >= height) continue;
        for (let x = 0; x < w && left + x < width; x++) {
          const index = pixels[row * w + x];
          if (index === transparent || 3 * index + 2 >= table.length) continue;
          const o = 4 * (y * width + left + x);
          rgba[o] = table[3 * index];
          rgba[o + 1] = table[3 * index + 1];
          rgba[o + 2] = table[3 * index + 2];
          rgba[o + 3] = 255;
        }
      }
      return { width, height, rgba };
    } else break;
  }
  throw new Error("the GIF holds no picture");
}
