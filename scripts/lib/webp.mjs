// Lossless WebP, read and written, for the screenshot tools' animations: a stop-frame
// animation is a list of whole pictures with the time each is shown, and its file is an
// animated WebP in which each frame holds only what changed since the one before.
//
//   webpInfo(bytes)          -> { width, height, animated, frames, lossless } | null
//   decodeWebp(bytes)        -> { width, height, rgba }               a still picture
//   encodeWebp(image)        -> Uint8Array                            a still picture
//   decodeAnimation(bytes)   -> { width, height, loop, frames: [{ rgba, duration }] }
//   encodeAnimation(anim)    -> Uint8Array
//
// A picture is `{ width, height, rgba }`, four bytes a pixel, rows from the top, as
// scripts/lib/png.mjs gives one. A frame's `rgba` is the whole picture as the viewer
// shows it while the frame lasts, and `duration` is in milliseconds.
//
// The same input gives the same bytes: nothing is taken from the clock or the machine, so
// a file can be checked by writing it again.
//
// WHAT IT READS. Lossless data of any encoder: all four transforms, the colour cache and
// codes chosen by an entropy image. WHAT IT REFUSES: lossy data (a VP8 chunk), which is
// another format in the same container, and a file whose data does not decode to the size
// its header says. Each refusal says which it was.
//
// WHAT IT WRITES. Backward references found with a hash of three pixels, the colour cache,
// and the subtract-green transform, each kept only where the result is smaller. No
// predictor, no palette: an IDE's picture is flat colour and text, where repeats do the
// work. An animation's frame after the first is the smallest rectangle that holds every
// changed pixel, with the unchanged pixels in it transparent, drawn over the frame before.
//
// The module uses no Buffer and nothing of Node, so that a page can load it as it is.
//
// The format: https://developers.google.com/speed/webp/docs/riff_container and
// https://developers.google.com/speed/webp/docs/webp_lossless_bitstream_specification

// A backward reference's distance, as a code from 1 to 120, names a pixel near the
// current one: this is where, a byte each, the high half the rows up and the low half 8
// less the columns to the left.
// biome-ignore format: the table as the specification lays it out, ten to a row
const NEAR = [
  0x18, 0x07, 0x17, 0x19, 0x28, 0x06, 0x27, 0x29, 0x16, 0x1a,
  0x26, 0x2a, 0x38, 0x05, 0x37, 0x39, 0x15, 0x1b, 0x36, 0x3a,
  0x25, 0x2b, 0x48, 0x04, 0x47, 0x49, 0x14, 0x1c, 0x35, 0x3b,
  0x46, 0x4a, 0x24, 0x2c, 0x58, 0x45, 0x4b, 0x34, 0x3c, 0x03,
  0x57, 0x59, 0x13, 0x1d, 0x56, 0x5a, 0x23, 0x2d, 0x44, 0x4c,
  0x55, 0x5b, 0x33, 0x3d, 0x68, 0x02, 0x67, 0x69, 0x12, 0x1e,
  0x66, 0x6a, 0x22, 0x2e, 0x54, 0x5c, 0x43, 0x4d, 0x65, 0x6b,
  0x32, 0x3e, 0x78, 0x01, 0x77, 0x79, 0x53, 0x5d, 0x11, 0x1f,
  0x64, 0x6c, 0x42, 0x4e, 0x76, 0x7a, 0x21, 0x2f, 0x75, 0x7b,
  0x31, 0x3f, 0x63, 0x6d, 0x52, 0x5e, 0x00, 0x74, 0x7c, 0x41,
  0x4f, 0x10, 0x20, 0x62, 0x6e, 0x30, 0x73, 0x7d, 0x51, 0x5f,
  0x40, 0x72, 0x7e, 0x61, 0x6f, 0x50, 0x71, 0x7f, 0x60, 0x70,
];
// The code of each such place, by the same byte; 0 where there is none.
const NEAR_CODE = new Uint8Array(128);
for (const [i, place] of NEAR.entries()) NEAR_CODE[place] = i + 1;

// The order in which the lengths of the code that codes code lengths are stored.
const LENGTH_ORDER = [17, 18, 0, 1, 2, 3, 4, 5, 16, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const MAX_CODE_LENGTH = 15;
const LENGTH_CODES = 24;
const DISTANCE_CODES = 40;
const MAX_COPY = 4096;
// The furthest back a reference may reach: the largest distance a code can hold.
const WINDOW = (1 << 20) - 120;
const HASH_MUL = 0x1e35a7bd;
const MAX_SIDE = 1 << 14;

const PREDICTOR = 0;
const CROSS_COLOUR = 1;
const SUBTRACT_GREEN = 2;
const COLOUR_INDEXING = 3;

const text = (bytes, at) => String.fromCharCode(bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]);
const u16 = (b, i) => b[i] | (b[i + 1] << 8);
const u24 = (b, i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
const u32 = (b, i) => u24(b, i) + b[i + 3] * 0x1000000;
// The size of an image of `size` pixels in blocks of 2^bits.
const blocks = (size, bits) => (size + (1 << bits) - 1) >> bits;

// ---- pixels: a Uint32Array of alpha, red, green and blue, alpha highest, as the format codes them

function argbOf(rgba, count) {
  const out = new Uint32Array(count);
  for (let i = 0, j = 0; i < count; i++, j += 4)
    out[i] = ((rgba[j + 3] << 24) | (rgba[j] << 16) | (rgba[j + 1] << 8) | rgba[j + 2]) >>> 0;
  return out;
}

function rgbaOf(argb) {
  const out = new Uint8Array(argb.length * 4);
  for (let i = 0, j = 0; i < argb.length; i++, j += 4) {
    const p = argb[i];
    out[j] = (p >>> 16) & 0xff;
    out[j + 1] = (p >>> 8) & 0xff;
    out[j + 2] = p & 0xff;
    out[j + 3] = p >>> 24;
  }
  return out;
}

// Two pixels added, each channel by itself, a carry lost.
const addPixels = (a, b) =>
  ((((a & 0xff00ff00) + (b & 0xff00ff00)) & 0xff00ff00) | (((a & 0x00ff00ff) + (b & 0x00ff00ff)) & 0x00ff00ff)) >>> 0;

// ---- the container

// The chunks of a file's bytes from `start` to `end`: [{ type, data }].
function chunksIn(bytes, start, end) {
  const out = [];
  let at = start;
  while (at + 8 <= end) {
    const size = u32(bytes, at + 4);
    if (at + 8 + size > end) throw new Error(`the WebP is truncated inside its ${text(bytes, at)} chunk`);
    out.push({ type: text(bytes, at), data: bytes.subarray(at + 8, at + 8 + size) });
    at += 8 + size + (size & 1);
  }
  return out;
}

function fileChunks(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.length < 12 || text(bytes, 0) !== "RIFF" || text(bytes, 8) !== "WEBP")
    throw new Error("not a WebP: the signature is wrong");
  return chunksIn(bytes, 12, Math.min(bytes.length, 8 + u32(bytes, 4)));
}

function chunk(type, data) {
  const out = new Uint8Array(8 + data.length + (data.length & 1));
  for (let i = 0; i < 4; i++) out[i] = type.charCodeAt(i);
  put32(out, 4, data.length);
  out.set(data, 8);
  return out;
}

function put24(out, at, value) {
  out[at] = value & 0xff;
  out[at + 1] = (value >>> 8) & 0xff;
  out[at + 2] = (value >>> 16) & 0xff;
}

function put32(out, at, value) {
  put24(out, at, value);
  out[at + 3] = (value >>> 24) & 0xff;
}

function file(chunks) {
  const size = chunks.reduce((n, c) => n + c.length, 4);
  const out = new Uint8Array(8 + size);
  out.set([0x52, 0x49, 0x46, 0x46]);
  put32(out, 4, size);
  out.set([0x57, 0x45, 0x42, 0x50], 8);
  let at = 12;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

// The size a chunk of picture data says it has, and whether it is lossless.
function dataSize(c) {
  const d = c.data;
  if (c.type === "VP8L") {
    if (d.length < 5 || d[0] !== 0x2f) throw new Error("the lossless data does not begin with its signature");
    const bits = u32(d, 1);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1, lossless: true };
  }
  if (d.length < 10 || d[3] !== 0x9d || d[4] !== 0x01 || d[5] !== 0x2a)
    throw new Error("the lossy data does not begin with its start code");
  return { width: u16(d, 6) & 0x3fff, height: u16(d, 8) & 0x3fff, lossless: false };
}

/**
 * What a WebP file is, from its headers alone: its size in pixels, whether it is an
 * animation, how many frames it has (1 for a still picture) and whether every one of them
 * is lossless. Null for bytes that are not a WebP.
 *
 * @param {Uint8Array} input the file's bytes
 * @returns {{ width: number, height: number, animated: boolean, frames: number, lossless: boolean } | null}
 */
export function webpInfo(input) {
  let chunks;
  try {
    chunks = fileChunks(input);
  } catch {
    return null;
  }
  const extended = chunks.find((c) => c.type === "VP8X");
  const frames = chunks.filter((c) => c.type === "ANMF");
  const picture = (list) => list.find((c) => c.type === "VP8L" || c.type === "VP8 ");
  try {
    if (extended && extended.data.length >= 10 && extended.data[0] & 0x02) {
      const lossless = frames.every((f) => picture(chunksIn(f.data, 16, f.data.length))?.type === "VP8L");
      return {
        width: u24(extended.data, 4) + 1,
        height: u24(extended.data, 7) + 1,
        animated: true,
        frames: frames.length,
        lossless,
      };
    }
    const data = picture(chunks);
    if (!data) return null;
    const { width, height, lossless } = dataSize(data);
    return { width, height, animated: false, frames: 1, lossless };
  } catch {
    return null;
  }
}

// ---- reading lossless data

class BitReader {
  constructor(bytes, at) {
    this.bytes = bytes;
    this.pos = at * 8;
    this.end = bytes.length * 8;
  }

  // The next `count` bits, 24 at most, without taking them. Bits past the end are 0.
  peek(count) {
    const b = this.bytes;
    const i = this.pos >>> 3;
    const word = ((b[i] | (b[i + 1] << 8) | (b[i + 2] << 16)) >>> 0) + (b[i + 3] ?? 0) * 0x1000000;
    return (word / (1 << (this.pos & 7))) & ((1 << count) - 1);
  }

  read(count) {
    const value = this.peek(count);
    this.pos += count;
    return value;
  }

  check() {
    if (this.pos > this.end) throw new Error("the lossless data ends before its picture does");
  }
}

const reversed = (code, length) => {
  let out = 0;
  for (let i = 0; i < length; i++) out |= ((code >> i) & 1) << (length - 1 - i);
  return out;
};

// The canonical code of each symbol from the symbols' code lengths, written first bit
// first: [codes, the count of symbols that have one, the last such symbol].
function canonical(lengths) {
  const perLength = new Uint32Array(MAX_CODE_LENGTH + 2);
  let used = 0;
  let last = -1;
  for (let s = 0; s < lengths.length; s++) {
    if (!lengths[s]) continue;
    perLength[lengths[s]]++;
    used++;
    last = s;
  }
  const next = new Uint32Array(MAX_CODE_LENGTH + 2);
  let code = 0;
  let space = 0;
  for (let length = 1; length <= MAX_CODE_LENGTH; length++) {
    code = (code + perLength[length - 1]) << 1;
    next[length] = code;
    space += perLength[length] * (1 << (MAX_CODE_LENGTH - length));
  }
  const codes = new Uint16Array(lengths.length);
  for (let s = 0; s < lengths.length; s++) if (lengths[s]) codes[s] = next[lengths[s]]++;
  return { codes, used, last, complete: space === 1 << MAX_CODE_LENGTH };
}

// A prefix code for reading: `single` where only one symbol has a code, which then takes
// no bits; otherwise a table by the next `bits` bits, each entry a symbol and its length.
function readingCode(lengths) {
  const { codes, used, last, complete } = canonical(lengths);
  if (used === 0) throw new Error("a prefix code in the lossless data has no symbol");
  if (used === 1) return { single: last, bits: 0, table: null };
  if (!complete) throw new Error("a prefix code in the lossless data is not a whole code");
  let bits = 0;
  for (const length of lengths) if (length > bits) bits = length;
  const table = new Uint32Array(1 << bits);
  for (let s = 0; s < lengths.length; s++) {
    const length = lengths[s];
    if (!length) continue;
    const entry = (s << 4) | length;
    for (let at = reversed(codes[s], length); at < table.length; at += 1 << length) table[at] = entry;
  }
  return { single: -1, bits, table };
}

function symbol(r, code) {
  if (code.table === null) return code.single;
  const entry = code.table[r.peek(code.bits)];
  r.pos += entry & 15;
  return entry >>> 4;
}

// A prefix code as the data stores it, for an alphabet of `size` symbols.
function readCode(r, size) {
  const lengths = new Uint8Array(size);
  if (r.read(1)) {
    // one or two symbols, named
    const two = r.read(1);
    lengths[r.read(r.read(1) ? 8 : 1)] = 1;
    if (two) lengths[r.read(8)] = 1;
    return readingCode(lengths);
  }
  const ofLengths = new Uint8Array(19);
  const stored = 4 + r.read(4);
  for (let i = 0; i < stored; i++) ofLengths[LENGTH_ORDER[i]] = r.read(3);
  const lengthCode = readingCode(ofLengths);
  let most = size;
  if (r.read(1)) {
    most = 2 + r.read(2 + 2 * r.read(3));
    if (most > size) throw new Error("a prefix code in the lossless data names more symbols than its alphabet has");
  }
  let previous = 8;
  for (let s = 0; s < size && most > 0; most--) {
    const v = symbol(r, lengthCode);
    if (v < 16) {
      lengths[s++] = v;
      if (v) previous = v;
      continue;
    }
    const repeat = v === 16 ? 3 + r.read(2) : v === 17 ? 3 + r.read(3) : 11 + r.read(7);
    if (s + repeat > size) throw new Error("a prefix code in the lossless data repeats past its alphabet");
    if (v === 16) lengths.fill(previous, s, s + repeat);
    s += repeat;
  }
  r.check();
  return readingCode(lengths);
}

// A length or a distance from its prefix symbol and the bits after it.
function prefixed(r, code) {
  if (code < 4) return code + 1;
  const extra = (code - 2) >> 1;
  return ((2 + (code & 1)) << extra) + r.read(extra) + 1;
}

// One image of the lossless data: the picture itself (`top`), whose transforms are read
// and undone, or an image a transform or the choice of codes is stored as.
function readImage(r, width, height, top) {
  const transforms = [];
  let coded = width;
  if (top) {
    let seen = 0;
    while (r.read(1)) {
      const type = r.read(2);
      if (seen & (1 << type)) throw new Error("the lossless data has one transform twice");
      seen |= 1 << type;
      if (type === PREDICTOR || type === CROSS_COLOUR) {
        const bits = r.read(3) + 2;
        const data = readImage(r, blocks(coded, bits), blocks(height, bits), false);
        transforms.push({ type, bits, data, width: coded });
      } else if (type === COLOUR_INDEXING) {
        const count = r.read(8) + 1;
        const bits = count > 16 ? 0 : count > 4 ? 1 : count > 2 ? 2 : 3;
        const table = readImage(r, count, 1, false);
        for (let i = 1; i < count; i++) table[i] = addPixels(table[i], table[i - 1]);
        transforms.push({ type, bits, table, width: coded });
        coded = blocks(coded, bits);
      } else transforms.push({ type });
    }
  }

  let cacheBits = 0;
  if (r.read(1)) {
    cacheBits = r.read(4);
    if (cacheBits < 1 || cacheBits > 11) throw new Error(`the lossless data has a colour cache of ${cacheBits} bits`);
  }
  let groupBits = 0;
  let groupOf = null;
  let groups = 1;
  if (top && r.read(1)) {
    groupBits = r.read(3) + 2;
    groupOf = readImage(r, blocks(coded, groupBits), blocks(height, groupBits), false);
    for (let i = 0; i < groupOf.length; i++) {
      groupOf[i] = (groupOf[i] >>> 8) & 0xffff;
      if (groupOf[i] >= groups) groups = groupOf[i] + 1;
    }
  }
  const sizes = [256 + LENGTH_CODES + (cacheBits ? 1 << cacheBits : 0), 256, 256, 256, DISTANCE_CODES];
  const codes = [];
  for (let g = 0; g < groups; g++) for (const size of sizes) codes.push(readCode(r, size));

  const count = coded * height;
  const out = new Uint32Array(count);
  const cache = cacheBits ? new Uint32Array(1 << cacheBits) : null;
  const shift = 32 - cacheBits;
  const perRow = groupOf ? blocks(coded, groupBits) : 0;
  let base = 0;
  let i = 0;
  while (i < count) {
    if (groupOf) base = 5 * groupOf[(((i / coded) | 0) >> groupBits) * perRow + ((i % coded) >> groupBits)];
    const s = symbol(r, codes[base]);
    if (s < 256) {
      const red = symbol(r, codes[base + 1]);
      const blue = symbol(r, codes[base + 2]);
      const p = ((symbol(r, codes[base + 3]) << 24) | (red << 16) | (s << 8) | blue) >>> 0;
      out[i++] = p;
      if (cache) cache[Math.imul(p, HASH_MUL) >>> shift] = p;
    } else if (s < 256 + LENGTH_CODES) {
      const length = prefixed(r, s - 256);
      const code = prefixed(r, symbol(r, codes[base + 4]));
      let distance = code - 120;
      if (code <= 120) {
        const place = NEAR[code - 1];
        distance = Math.max(1, (place >> 4) * coded + 8 - (place & 15));
      }
      if (distance > i || i + length > count)
        throw new Error("a reference in the lossless data reaches outside its picture");
      for (let k = 0; k < length; k++, i++) {
        const p = out[i - distance];
        out[i] = p;
        if (cache) cache[Math.imul(p, HASH_MUL) >>> shift] = p;
      }
    } else {
      if (s - 256 - LENGTH_CODES >= (cache?.length ?? 0))
        throw new Error("the lossless data names a colour its cache has not");
      out[i++] = cache[s - 256 - LENGTH_CODES];
    }
    if (r.pos > r.end) r.check();
  }
  r.check();

  let pixels = out;
  for (let t = transforms.length - 1; t >= 0; t--) pixels = undo(transforms[t], pixels, height);
  return pixels;
}

const average = (a, b) => ((((a ^ b) & 0xfefefefe) >>> 1) + (a & b)) >>> 0;
const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
const channels = (fn) => (a, b, c) =>
  ((fn(a >>> 24, b >>> 24, c >>> 24) << 24) |
    (fn((a >>> 16) & 0xff, (b >>> 16) & 0xff, (c >>> 16) & 0xff) << 16) |
    (fn((a >>> 8) & 0xff, (b >>> 8) & 0xff, (c >>> 8) & 0xff) << 8) |
    fn(a & 0xff, b & 0xff, c & 0xff)) >>>
  0;
const addSubtract = channels((a, b, c) => clamp(a + b - c));
const addSubtractHalf = channels((a, b) => clamp(a + Math.trunc((a - b) / 2)));
// Of the pixel to the left and the one above, the one nearer to left + above - above left.
function select(left, above, corner) {
  let d = 0;
  for (let s = 0; s < 32; s += 8) {
    const c = (corner >>> s) & 0xff;
    d += Math.abs(((left >>> s) & 0xff) - c) - Math.abs(((above >>> s) & 0xff) - c);
  }
  return d <= 0 ? above : left;
}

const BLACK = 0xff000000;
// What a pixel is guessed to be from those before it, by the block's mode: L the pixel to
// its left, T the one above, TL and TR those above to the left and to the right.
// biome-ignore format: one mode to a line, as the specification lists them
function guessed(mode, L, T, TL, TR) {
  switch (mode) {
    case 1: return L;
    case 2: return T;
    case 3: return TR;
    case 4: return TL;
    case 5: return average(average(L, TR), T);
    case 6: return average(L, TL);
    case 7: return average(L, T);
    case 8: return average(TL, T);
    case 9: return average(T, TR);
    case 10: return average(average(L, TL), average(T, TR));
    case 11: return select(L, T, TL);
    case 12: return addSubtract(L, T, TL);
    case 13: return addSubtractHalf(average(L, T), TL);
    // mode 0, and the two numbers that name no mode
    default: return BLACK;
  }
}

// The signed product of two bytes, as the cross-colour transform scales it.
const scaled = (t, c) => (((t << 24) >> 24) * ((c << 24) >> 24)) >> 5;

// A transform undone: `pixels` as the data holds them, the result as the picture has
// them. `transform.width` is how wide the picture was where the transform was read: a
// transform read after the one that packs several pixels into one works on the packed rows.
function undo(transform, pixels, height) {
  const { type, bits, width } = transform;
  if (type === SUBTRACT_GREEN) {
    for (let i = 0; i < pixels.length; i++) {
      const p = pixels[i];
      const green = (p >>> 8) & 0xff;
      pixels[i] = ((p & 0xff00ff00) | ((((p >>> 16) + green) & 0xff) << 16) | ((p + green) & 0xff)) >>> 0;
    }
    return pixels;
  }
  if (type === COLOUR_INDEXING) {
    const { table } = transform;
    const out = new Uint32Array(width * height);
    const coded = blocks(width, bits);
    const each = 8 >> bits;
    const mask = (1 << each) - 1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const packed = (pixels[y * coded + (x >> bits)] >>> 8) & 0xff;
        const index = (packed >> ((x & ((1 << bits) - 1)) * each)) & mask;
        out[y * width + x] = index < table.length ? table[index] : 0;
      }
    }
    return out;
  }
  const perRow = blocks(width, bits);
  if (type === CROSS_COLOUR) {
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i++) {
        const m = transform.data[(y >> bits) * perRow + (x >> bits)];
        const p = pixels[i];
        const green = (p >>> 8) & 0xff;
        const red = (((p >>> 16) & 0xff) + scaled(m & 0xff, green)) & 0xff;
        const blue = ((p & 0xff) + scaled((m >>> 8) & 0xff, green) + scaled((m >>> 16) & 0xff, red)) & 0xff;
        pixels[i] = ((p & 0xff00ff00) | (red << 16) | blue) >>> 0;
      }
    }
    return pixels;
  }
  // The predictor: the first pixel is guessed black, the rest of the first row from the
  // left, the first of each row from above, and every other by its block's mode.
  pixels[0] = addPixels(pixels[0], BLACK);
  for (let x = 1; x < width; x++) pixels[x] = addPixels(pixels[x], pixels[x - 1]);
  for (let y = 1, i = width; y < height; y++) {
    pixels[i] = addPixels(pixels[i], pixels[i - width]);
    i++;
    for (let x = 1; x < width; x++, i++) {
      const mode = (transform.data[(y >> bits) * perRow + (x >> bits)] >>> 8) & 15;
      const guess = guessed(mode, pixels[i - 1], pixels[i - width], pixels[i - width - 1], pixels[i - width + 1]);
      pixels[i] = addPixels(pixels[i], guess);
    }
  }
  return pixels;
}

// The pixels of a VP8L chunk's data.
function readLossless(data) {
  const { width, height } = dataSize({ type: "VP8L", data });
  const r = new BitReader(data, 1);
  r.read(14);
  r.read(14);
  r.read(1);
  if (r.read(3) !== 0) throw new Error("the lossless data is of a version this reader does not know");
  return { width, height, argb: readImage(r, width, height, true) };
}

// The picture data among `chunks`, read; lossy data is refused.
function readPicture(chunks) {
  const data = chunks.find((c) => c.type === "VP8L" || c.type === "VP8 ");
  if (!data) throw new Error("the WebP has no picture data");
  if (data.type !== "VP8L") throw new Error("the WebP is lossy, and only lossless WebP is read");
  return readLossless(data.data);
}

/**
 * The pixels of a still lossless WebP.
 *
 * @param {Uint8Array} input the file's bytes
 * @returns {{ width: number, height: number, rgba: Uint8Array }} four bytes a pixel, rows from the top
 * @throws {Error} with a message that says what is wrong with the file
 */
export function decodeWebp(input) {
  const chunks = fileChunks(input);
  if (chunks.some((c) => c.type === "ANMF")) throw new Error("the WebP is an animation: decodeAnimation reads it");
  const { width, height, argb } = readPicture(chunks);
  return { width, height, rgba: rgbaOf(argb) };
}

/**
 * The frames of an animated lossless WebP, each as the whole picture a viewer shows while
 * it lasts. A still picture is an animation of one frame that lasts no time.
 *
 * @param {Uint8Array} input the file's bytes
 * @returns {{ width: number, height: number, loop: number, frames: { rgba: Uint8Array, duration: number }[] }}
 *   `loop` is how many times the animation plays, 0 for without end; `duration` is in milliseconds
 * @throws {Error} with a message that says what is wrong with the file
 */
export function decodeAnimation(input) {
  const chunks = fileChunks(input);
  const extended = chunks.find((c) => c.type === "VP8X");
  const parts = chunks.filter((c) => c.type === "ANMF");
  if (!extended || !parts.length) {
    const { width, height, argb } = readPicture(chunks);
    return { width, height, loop: 0, frames: [{ rgba: rgbaOf(argb), duration: 0 }] };
  }
  const width = u24(extended.data, 4) + 1;
  const height = u24(extended.data, 7) + 1;
  const loop = u16(chunks.find((c) => c.type === "ANIM")?.data ?? new Uint8Array(6), 4);
  const canvas = new Uint32Array(width * height);
  const frames = [];
  let clear = null;
  for (const part of parts) {
    const d = part.data;
    if (d.length < 16) throw new Error("a frame of the WebP is shorter than its header");
    const left = 2 * u24(d, 0);
    const top = 2 * u24(d, 3);
    const picture = readPicture(chunksIn(d, 16, d.length));
    if (picture.width !== u24(d, 6) + 1 || picture.height !== u24(d, 9) + 1)
      throw new Error("a frame of the WebP is not the size its header says");
    if (left + picture.width > width || top + picture.height > height)
      throw new Error("a frame of the WebP reaches outside the picture");
    if (clear)
      for (let y = clear.top; y < clear.bottom; y++) canvas.fill(0, y * width + clear.left, y * width + clear.right);
    const blend = !(d[15] & 2);
    for (let y = 0, i = 0; y < picture.height; y++) {
      const row = (top + y) * width + left;
      for (let x = 0; x < picture.width; x++, i++) {
        const p = picture.argb[i];
        const alpha = p >>> 24;
        canvas[row + x] = !blend || alpha === 255 ? p : alpha === 0 ? canvas[row + x] : over(p, canvas[row + x]);
      }
    }
    frames.push({ rgba: rgbaOf(canvas), duration: u24(d, 12) });
    clear = d[15] & 1 ? { left, top, right: left + picture.width, bottom: top + picture.height } : null;
  }
  return { width, height, loop, frames };
}

// A pixel that is neither opaque nor transparent drawn over another, neither with its
// colours multiplied by its alpha: in whole numbers as libwebp's own reader of animations
// does it, so that a frame comes out as libwebp shows it. Over a transparent pixel it is
// itself.
function over(src, dst) {
  if (dst >>> 24 === 0) return src;
  const sa = src >>> 24;
  const da = ((dst >>> 24) * (256 - sa)) >> 8;
  const alpha = sa + da;
  const scale = Math.floor(0x1000000 / alpha);
  let out = alpha << 24;
  for (let s = 0; s < 24; s += 8)
    out |= Math.floor(((((src >>> s) & 0xff) * sa + ((dst >>> s) & 0xff) * da) * scale) / 0x1000000) << s;
  return out >>> 0;
}

// ---- writing lossless data

class BitWriter {
  constructor() {
    this.bytes = new Uint8Array(1 << 14);
    this.length = 0;
    this.pending = 0;
    this.count = 0;
  }

  // Writes the low `count` bits of `value`, 24 at most.
  write(value, count) {
    this.pending |= value << this.count;
    this.count += count;
    while (this.count >= 8) {
      if (this.length === this.bytes.length) {
        const more = new Uint8Array(this.bytes.length * 2);
        more.set(this.bytes);
        this.bytes = more;
      }
      this.bytes[this.length++] = this.pending & 0xff;
      this.pending >>>= 8;
      this.count -= 8;
    }
  }

  finish() {
    if (this.count) this.write(0, 8 - this.count);
    return this.bytes.slice(0, this.length);
  }
}

// Code lengths, none over `limit`, for symbols seen `counts` times each: a Huffman code,
// built again with the rare symbols counted as less rare until it is shallow enough. The
// one symbol of an alphabet with one gets length 1, and takes no bits when written.
function codeLengths(counts, limit) {
  const lengths = new Uint8Array(counts.length);
  const used = [];
  for (let s = 0; s < counts.length; s++) if (counts[s]) used.push(s);
  if (used.length === 1) lengths[used[0]] = 1;
  if (used.length < 2) return lengths;
  const leaves = used.length;
  for (let least = 1; ; least *= 2) {
    // Leaves in order of weight, then the nodes made of two, which come out in that order
    // too: the two lightest of all are always at the front of one list or the other.
    const order = used.map((s) => [Math.max(counts[s], least), s]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const weight = new Float64Array(2 * leaves - 1);
    const parent = new Int32Array(2 * leaves - 1);
    for (let i = 0; i < leaves; i++) weight[i] = order[i][0];
    let leaf = 0;
    let node = leaves;
    for (let made = leaves; made < 2 * leaves - 1; made++) {
      for (let k = 0; k < 2; k++) {
        const pick = leaf < leaves && (node >= made || weight[leaf] <= weight[node]) ? leaf++ : node++;
        weight[made] += weight[pick];
        parent[pick] = made;
      }
    }
    const depth = new Uint8Array(2 * leaves - 1);
    let deepest = 0;
    for (let i = 2 * leaves - 3; i >= 0; i--) {
      depth[i] = depth[parent[i]] + 1;
      if (i < leaves && depth[i] > deepest) deepest = depth[i];
    }
    if (deepest > limit) continue;
    for (let i = 0; i < leaves; i++) lengths[order[i][1]] = depth[i];
    return lengths;
  }
}

// A prefix code for writing: each symbol's code, last bit first as the data takes it, and
// its length; `none` where the alphabet has one symbol, which is written as nothing.
function writingCode(lengths) {
  const { codes, used } = canonical(lengths);
  const bits = new Uint16Array(lengths.length);
  for (let s = 0; s < lengths.length; s++) bits[s] = reversed(codes[s], lengths[s]);
  return { bits, lengths, none: used < 2 };
}

function put(w, code, s) {
  if (!code.none) w.write(code.bits[s], code.lengths[s]);
}

// A prefix code's lengths as the data stores them.
function writeCode(w, lengths) {
  const used = [];
  for (let s = 0; s < lengths.length && used.length < 3; s++) if (lengths[s]) used.push(s);
  if (used.length < 3 && used.every((s) => s < 256)) {
    // one or two symbols, named; an alphabet no symbol of which is used names symbol 0
    const first = used[0] ?? 0;
    w.write(1, 1);
    w.write(used.length === 2 ? 1 : 0, 1);
    if (first < 2) w.write(first << 1, 2);
    else w.write(1 | (first << 1), 9);
    if (used.length === 2) w.write(used[1], 8);
    return;
  }
  // The lengths as runs: a length, 16 to repeat the last length that was not 0 three to
  // six times, 17 and 18 for three to ten and eleven to 138 zeros.
  const tokens = [];
  for (let s = 0; s < lengths.length; ) {
    const v = lengths[s];
    let run = 1;
    while (s + run < lengths.length && lengths[s + run] === v) run++;
    s += run;
    if (v === 0) {
      for (; run >= 11; run -= Math.min(run, 138)) tokens.push([18, Math.min(run, 138) - 11, 7]);
      for (; run >= 3; run -= Math.min(run, 10)) tokens.push([17, Math.min(run, 10) - 3, 3]);
    } else {
      tokens.push([v, 0, 0]);
      for (run--; run >= 3; run -= Math.min(run, 6)) tokens.push([16, Math.min(run, 6) - 3, 2]);
    }
    for (; run > 0; run--) tokens.push([v, 0, 0]);
  }
  const counts = new Uint32Array(19);
  for (const [t] of tokens) counts[t]++;
  const ofLengths = codeLengths(counts, 7);
  let stored = 19;
  while (stored > 4 && !ofLengths[LENGTH_ORDER[stored - 1]]) stored--;
  w.write(0, 1);
  w.write(stored - 4, 4);
  for (let i = 0; i < stored; i++) w.write(ofLengths[LENGTH_ORDER[i]], 3);
  w.write(0, 1);
  const code = writingCode(ofLengths);
  for (const [t, extra, extraBits] of tokens) {
    put(w, code, t);
    w.write(extra, extraBits);
  }
}

// A length or a distance as its prefix symbol, with the bits that follow it and how many.
function prefixOf(value) {
  const v = value - 1;
  if (v < 2) return [v, 0, 0];
  const high = 31 - Math.clz32(v);
  const extraBits = high - 1;
  return [2 * high + ((v >> extraBits) & 1), v & ((1 << extraBits) - 1), extraBits];
}

// A distance as the code that stands for it in a picture `width` wide: one of the 120
// for a pixel near the current one, where it is one.
function distanceCode(distance, width) {
  const rows = (distance / width) | 0;
  const columns = distance - rows * width;
  if (columns <= 8 && rows < 8) return NEAR_CODE[rows * 16 + 8 - columns];
  if (columns > width - 8 && rows < 7) return NEAR_CODE[(rows + 1) * 16 + 8 + width - columns];
  return distance + 120;
}

const MIN_COPY = 3;
const HASH_BITS = 17;
const CHAIN = 48;
// A repeat this long found beside or above is taken without looking further back.
const LONG_ENOUGH = 64;

// The picture as steps: at each, `lengths` is 0 for one pixel as it is, or how many
// pixels are the same as those `distances` back.
function references(px, width) {
  const count = px.length;
  const lengths = new Uint16Array(count);
  const distances = new Uint32Array(count);
  const head = new Int32Array(1 << HASH_BITS).fill(-1);
  const before = new Int32Array(count);
  const hash = (i) =>
    (Math.imul(px[i], 0x9e3779b1) ^ Math.imul(px[i + 1], 0x85ebca6b) ^ Math.imul(px[i + 2], 0xc2b2ae35)) >>>
    (32 - HASH_BITS);
  const note = (i) => {
    if (i + 2 >= count) return;
    const h = hash(i);
    before[i] = head[h];
    head[h] = i;
  };
  const same = (a, b, most) => {
    let k = 0;
    while (k < most && px[a + k] === px[b + k]) k++;
    return k;
  };
  let steps = 0;
  for (let i = 0; i < count; ) {
    const most = Math.min(MAX_COPY, count - i);
    let best = 0;
    let distance = 0;
    if (most >= MIN_COPY) {
      if (i >= 1) {
        best = same(i - 1, i, most);
        distance = 1;
      }
      if (i >= width && best < most) {
        const k = same(i - width, i, most);
        if (k > best) {
          best = k;
          distance = width;
        }
      }
      if (best < LONG_ENOUGH && best < most) {
        for (
          let at = head[hash(i)], tries = CHAIN;
          at >= 0 && tries > 0 && i - at <= WINDOW;
          at = before[at], tries--
        ) {
          if (px[at + best] !== px[i + best]) continue;
          const k = same(at, i, most);
          if (k > best) {
            best = k;
            distance = i - at;
            if (k === most) break;
          }
        }
      }
    }
    if (best >= MIN_COPY) {
      lengths[steps] = best;
      distances[steps++] = distance;
      // every place of a short repeat can begin a later one; of a long one, its ends
      if (best <= 2 * LONG_ENOUGH) for (let k = 0; k < best; k++) note(i + k);
      else {
        for (let k = 0; k < LONG_ENOUGH; k++) note(i + k);
        for (let k = best - LONG_ENOUGH; k < best; k++) note(i + k);
      }
      i += best;
    } else {
      steps++;
      note(i++);
    }
  }
  return { lengths, distances, steps };
}

// The steps as the symbols the data holds, with a colour cache of `cacheBits` bits: for
// each step `kinds` says what it is, 0 a pixel, 1 a colour of the cache, 2 a repeat, and
// `values` holds the pixel, the cache's index or the place in `copies`. `counts` is how
// often each symbol of the five alphabets is used, and `bits` the bits written beside
// the symbols.
function symbolsOf(px, width, refs, cacheBits) {
  const { lengths, distances, steps } = refs;
  const kinds = new Uint8Array(steps);
  const values = new Uint32Array(steps);
  const copies = [];
  const counts = [
    new Uint32Array(256 + LENGTH_CODES + (cacheBits ? 1 << cacheBits : 0)),
    new Uint32Array(256),
    new Uint32Array(256),
    new Uint32Array(256),
    new Uint32Array(DISTANCE_CODES),
  ];
  const cache = cacheBits ? new Uint32Array(1 << cacheBits) : null;
  // a place nothing was put in is never named, whatever a reader's cache starts as
  const filled = cacheBits ? new Uint8Array(1 << cacheBits) : null;
  const shift = 32 - cacheBits;
  let bits = 0;
  for (let step = 0, i = 0; step < steps; step++) {
    const length = lengths[step];
    if (length) {
      const l = prefixOf(length);
      const d = prefixOf(distanceCode(distances[step], width));
      kinds[step] = 2;
      values[step] = copies.length;
      copies.push(l, d);
      counts[0][256 + l[0]]++;
      counts[4][d[0]]++;
      bits += l[2] + d[2];
      if (cache)
        for (let k = 0; k < length; k++) {
          const at = Math.imul(px[i + k], HASH_MUL) >>> shift;
          cache[at] = px[i + k];
          filled[at] = 1;
        }
      i += length;
      continue;
    }
    const p = px[i++];
    if (cache) {
      const at = Math.imul(p, HASH_MUL) >>> shift;
      if (filled[at] && cache[at] === p) {
        kinds[step] = 1;
        values[step] = at;
        counts[0][256 + LENGTH_CODES + at]++;
        continue;
      }
      cache[at] = p;
      filled[at] = 1;
    }
    values[step] = p;
    counts[0][(p >>> 8) & 0xff]++;
    counts[1][(p >>> 16) & 0xff]++;
    counts[2][p & 0xff]++;
    counts[3][p >>> 24]++;
  }
  const codes = counts.map((c) => codeLengths(c, MAX_CODE_LENGTH));
  for (let a = 0; a < 5; a++) {
    let used = 0;
    let sum = 0;
    for (let s = 0; s < counts[a].length; s++) {
      if (!counts[a][s]) continue;
      used++;
      sum += counts[a][s] * codes[a][s];
    }
    // a code's own cost, roughly: what it takes to say a length for each symbol used
    bits += used > 1 ? sum + 5 * used : 0;
  }
  return { kinds, values, copies, codes, bits, cacheBits };
}

function writeSymbols(w, stream) {
  const { kinds, values, copies } = stream;
  for (const lengths of stream.codes) writeCode(w, lengths);
  const [green, red, blue, alpha, far] = stream.codes.map(writingCode);
  for (let step = 0; step < kinds.length; step++) {
    const v = values[step];
    if (kinds[step] === 0) {
      put(w, green, (v >>> 8) & 0xff);
      put(w, red, (v >>> 16) & 0xff);
      put(w, blue, v & 0xff);
      put(w, alpha, v >>> 24);
    } else if (kinds[step] === 1) put(w, green, 256 + LENGTH_CODES + v);
    else {
      const [l, d] = [copies[v], copies[v + 1]];
      put(w, green, 256 + l[0]);
      w.write(l[1], l[2]);
      put(w, far, d[0]);
      w.write(d[1], d[2]);
    }
  }
}

// The cache sizes tried, in bits; 0 is none.
const CACHES = [0, 4, 7, 10];

// A picture's pixels as a VP8L chunk's data.
function writeLossless(argb, width, height) {
  if (width < 1 || height < 1 || width > MAX_SIDE || height > MAX_SIDE)
    throw new Error(`a WebP of ${width} by ${height} pixels cannot be written: a side is 1 to ${MAX_SIDE}`);
  if (argb.length !== width * height) throw new Error("the picture's pixels are not its width by its height");
  let opaque = true;
  for (let i = 0; i < argb.length && opaque; i++) opaque = argb[i] >>> 24 === 255;
  // The same repeats serve with and without the transform, which changes each pixel by
  // itself: equal pixels stay equal.
  const refs = references(argb, width);
  const less = new Uint32Array(argb.length);
  for (let i = 0; i < argb.length; i++) {
    const p = argb[i];
    const green = (p >>> 8) & 0xff;
    less[i] = ((p & 0xff00ff00) | ((((p >>> 16) - green) & 0xff) << 16) | ((p - green) & 0xff)) >>> 0;
  }
  let best = null;
  for (const [px, subtract] of [
    [argb, false],
    [less, true],
  ]) {
    for (const cacheBits of CACHES) {
      const stream = symbolsOf(px, width, refs, cacheBits);
      if (!best || stream.bits < best.bits) best = { ...stream, subtract };
    }
  }
  const w = new BitWriter();
  w.write(0x2f, 8);
  w.write(width - 1, 14);
  w.write(height - 1, 14);
  w.write(opaque ? 0 : 1, 1);
  w.write(0, 3);
  if (best.subtract) w.write(1 | (SUBTRACT_GREEN << 1), 3);
  w.write(0, 1);
  if (best.cacheBits) w.write(1 | (best.cacheBits << 1), 5);
  else w.write(0, 1);
  // one group of codes for the whole picture
  w.write(0, 1);
  writeSymbols(w, best);
  return w.finish();
}

function checked(image, what) {
  const { width, height, rgba } = image;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1)
    throw new Error(`${what} is ${width} by ${height} pixels`);
  if (rgba.length !== width * height * 4) throw new Error(`${what} has ${rgba.length} bytes, not four a pixel`);
  return argbOf(rgba, width * height);
}

/**
 * A picture as a still lossless WebP.
 *
 * @param {{ width: number, height: number, rgba: Uint8Array }} image
 * @returns {Uint8Array} the file's bytes
 */
export function encodeWebp(image) {
  return file([chunk("VP8L", writeLossless(checked(image, "the picture"), image.width, image.height))]);
}

/**
 * Frames as an animated lossless WebP. A frame that is the same picture as the one before
 * it adds its time to that one, so decodeAnimation may give fewer frames than were
 * written, the same pictures for the same times. With `every` such a frame is kept, as one
 * transparent pixel drawn over the picture, and the file has a frame for each given.
 *
 * @param {object} animation
 * @param {number} animation.width
 * @param {number} animation.height
 * @param {number} [animation.loop] how many times it plays; 0, the default, is without end
 * @param {boolean} [animation.every] keep a frame that changes nothing as a frame of its own
 * @param {{ rgba: Uint8Array, duration: number }[]} animation.frames each the whole
 *   picture, with how long it is shown in milliseconds
 * @returns {Uint8Array} the file's bytes
 */
export function encodeAnimation({ width, height, loop = 0, every = false, frames }) {
  if (!frames?.length) throw new Error("an animation needs a frame");
  if (!Number.isInteger(loop) || loop < 0 || loop > 0xffff) throw new Error(`an animation cannot play ${loop} times`);
  const parts = [];
  let shown = null;
  for (const [n, frame] of frames.entries()) {
    const { duration } = frame;
    if (!Number.isInteger(duration) || duration < 0 || duration > 0xffffff)
      throw new Error(`frame ${n + 1} lasts ${duration} ms: a whole number from 0 to ${0xffffff}`);
    const now = checked({ width, height, rgba: frame.rgba }, `frame ${n + 1}`);
    const part = shown
      ? changed(shown, now, width, height)
      : { left: 0, top: 0, width, height, blend: false, argb: now };
    if (part) parts.push({ ...part, duration });
    else if (every)
      parts.push({ left: 0, top: 0, width: 1, height: 1, blend: true, argb: new Uint32Array(1), duration });
    else parts.at(-1).duration += duration;
    shown = now;
  }
  for (const [n, part] of parts.entries())
    if (part.duration > 0xffffff) throw new Error(`frame ${n + 1} and the same pictures after it last too long`);
  const head = new Uint8Array(10);
  head[0] = 0x02 | (parts.some((p) => p.blend || p.argb.some((v) => v >>> 24 !== 255)) ? 0x10 : 0);
  put24(head, 4, width - 1);
  put24(head, 7, height - 1);
  const play = new Uint8Array(6);
  play[4] = loop & 0xff;
  play[5] = loop >>> 8;
  const chunks = [chunk("VP8X", head), chunk("ANIM", play)];
  for (const part of parts) {
    const picture = chunk("VP8L", writeLossless(part.argb, part.width, part.height));
    const data = new Uint8Array(16 + picture.length);
    put24(data, 0, part.left / 2);
    put24(data, 3, part.top / 2);
    put24(data, 6, part.width - 1);
    put24(data, 9, part.height - 1);
    put24(data, 12, part.duration);
    data[15] = part.blend ? 0 : 2;
    data.set(picture, 16);
    chunks.push(chunk("ANMF", data));
  }
  return file(chunks);
}

// What a frame changes of the picture shown before it: the smallest rectangle, begun on
// even pixels as the format asks, that holds every changed pixel, or null where the two
// are the same. Where every changed pixel is opaque the rectangle is drawn over the
// picture, with what did not change transparent in it; otherwise it takes the
// picture's place there.
function changed(before, now, width, height) {
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      if (before[i] === now[i]) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      bottom = y;
    }
  }
  if (right < 0) return null;
  left &= ~1;
  top &= ~1;
  const w = right + 1 - left;
  const h = bottom + 1 - top;
  const argb = new Uint32Array(w * h);
  let blend = true;
  for (let y = 0; y < h && blend; y++) {
    for (let x = 0; x < w; x++) {
      const i = (top + y) * width + left + x;
      if (before[i] === now[i]) continue;
      if (now[i] >>> 24 !== 255) {
        blend = false;
        break;
      }
      argb[y * w + x] = now[i];
    }
  }
  if (!blend)
    for (let y = 0; y < h; y++) argb.set(now.subarray((top + y) * width + left, (top + y) * width + left + w), y * w);
  return { left, top, width: w, height: h, blend, argb };
}
