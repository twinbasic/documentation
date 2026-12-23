// The pixels of a PNG, decoded where there is no node:zlib: in the IDE's page as well as in Node.
// png.mjs keeps its synchronous decoder for everything else. This one is for the screenshot code
// that runs in a page, which gets a capture from Page.captureScreenshot as base64, and for a
// caller that passes it to settleCapture as its `decode`.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"): it needs only
// DecompressionStream, Blob, Response and atob, which every page and Node 18 and later have.
//
// What it takes: 8 bits to the channel, greyscale, greyscale with alpha, RGB and RGBA, not
// interlaced, rows in any of the five filters. Anything else, and bytes that are not a whole PNG,
// give null, so that a caller tells "not a picture I can read" from a picture. Chunk CRCs are not
// checked: a page has no crc32, and the inflate's own checksum covers the pixels.

// Colour types decoded, and the channels each stores per pixel.
const CHANNELS = { 0: 1, 2: 3, 4: 2, 6: 4 };
const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const MAX_PIXELS = 100_000_000;

const u32 = (b, at) => ((b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]) >>> 0;
const type = (b, at) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);

/** The bytes of base64 text. */
function fromBase64(text) {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/** `data` inflated (zlib format, as IDAT is), or null when it does not inflate. */
async function inflate(data) {
  try {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
}

/**
 * The pixels of a PNG.
 *
 * @param {Uint8Array | ArrayBuffer | string} input  the file's bytes, or them as base64
 * @returns {Promise<{width: number, height: number, rgba: Uint8Array} | null>}  four bytes a
 *   pixel, rows from the top, the alpha not multiplied in; null for a PNG of another kind and for
 *   bytes that are not a whole PNG
 */
export async function decodePng(input) {
  const b =
    typeof input === "string" ? fromBase64(input) : input instanceof ArrayBuffer ? new Uint8Array(input) : input;
  if (!(b instanceof Uint8Array) || b.length < 8 || SIGNATURE.some((v, i) => b[i] !== v)) return null;
  let pos = 8;
  let header = null;
  let ended = false;
  const idat = [];
  while (pos + 12 <= b.length && !ended) {
    const length = u32(b, pos);
    const kind = type(b, pos + 4);
    if (pos + 12 + length > b.length) return null;
    const data = b.subarray(pos + 8, pos + 8 + length);
    if (!header && kind !== "IHDR") return null;
    if (kind === "IHDR") {
      if (header || length !== 13) return null;
      header = {
        width: u32(data, 0),
        height: u32(data, 4),
        depth: data[8],
        colour: data[9],
        compression: data[10],
        filter: data[11],
        interlace: data[12],
      };
    } else if (kind === "IDAT") idat.push(data);
    else if (kind === "IEND") ended = true;
    pos += 12 + length;
  }
  if (!header || !ended) return null;
  const { width, height, depth, colour } = header;
  if (depth !== 8 || !(colour in CHANNELS) || header.interlace || header.compression || header.filter) return null;
  if (!width || !height || width * height > MAX_PIXELS) return null;

  let size = 0;
  for (const d of idat) size += d.length;
  const joined = new Uint8Array(size);
  let at = 0;
  for (const d of idat) {
    joined.set(d, at);
    at += d.length;
  }
  const raw = await inflate(joined);
  const channels = CHANNELS[colour];
  const stride = width * channels;
  if (!raw || raw.length !== height * (stride + 1)) return null;

  // The rows unfiltered, in place of their filtered bytes.
  const rows = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    if (filter > 4) return null;
    const line = y * (stride + 1) + 1;
    const cur = y * stride;
    const prev = cur - stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? rows[cur + x - channels] : 0;
      const up = y > 0 ? rows[prev + x] : 0;
      let predict = 0;
      if (filter === 1) predict = a;
      else if (filter === 2) predict = up;
      else if (filter === 3) predict = (a + up) >> 1;
      else if (filter === 4) {
        const c = y > 0 && x >= channels ? rows[prev + x - channels] : 0;
        const p = a + up - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - c);
        predict = pa <= pb && pa <= pc ? a : pb <= pc ? up : c;
      }
      rows[cur + x] = (raw[line + x] + predict) & 0xff;
    }
  }

  if (colour === 6) return { width, height, rgba: rows };
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0, o = 0; o < rgba.length; i += channels, o += 4) {
    if (colour === 2) {
      rgba[o] = rows[i];
      rgba[o + 1] = rows[i + 1];
      rgba[o + 2] = rows[i + 2];
      rgba[o + 3] = 255;
    } else {
      rgba[o] = rgba[o + 1] = rgba[o + 2] = rows[i];
      rgba[o + 3] = colour === 4 ? rows[i + 1] : 255;
    }
  }
  return { width, height, rgba };
}
