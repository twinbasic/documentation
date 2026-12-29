// What a PDF cannot draw of an SVG picture, worked out here instead of drawn:
//
//   - a filter that changes colours (feComponentTransfer, feColorMatrix), as a function
//     of a colour, which the picture's drawer (picture.mjs) applies to every colour and
//     every pixel under the filter;
//   - a blurred shape (feGaussianBlur on a shape of one colour: a shadow), as a picture
//     of how opaque the blurred shape is at each place.
//
// A PDF has no filters. Chromium's PDF writer draws a filtered group as a bitmap, text
// and all; here only the blur becomes a bitmap, and it holds no more than the shadow.

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const numbers = (text) =>
  (text ?? "")
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number);
const number = (text, fallback) => (text == null || text === "" ? fallback : Number(text));
const elements = (node) => (node.children ?? []).filter((c) => c.type === "tag");

// The function of one channel that a feFunc element gives, or null for a kind not read.
function transfer(el) {
  const a = el.attribs;
  switch (a.type) {
    case "identity":
      return (c) => c;
    case "linear": {
      const slope = number(a.slope, 1);
      const intercept = number(a.intercept, 0);
      return (c) => slope * c + intercept;
    }
    case "gamma": {
      const amplitude = number(a.amplitude, 1);
      const exponent = number(a.exponent, 1);
      const offset = number(a.offset, 0);
      return (c) => amplitude * c ** exponent + offset;
    }
    case "table": {
      const v = numbers(a.tableValues);
      if (v.length === 0) return (c) => c;
      const n = v.length - 1;
      if (n === 0) return () => v[0];
      return (c) => {
        const k = Math.min(n - 1, Math.floor(c * n));
        return v[k] + (c * n - k) * (v[k + 1] - v[k]);
      };
    }
    case "discrete": {
      const v = numbers(a.tableValues);
      if (v.length === 0) return (c) => c;
      return (c) => v[Math.min(v.length - 1, Math.floor(c * v.length))];
    }
    default:
      return null;
  }
}

/**
 * A filter as a function of a colour, where every step of it is one: a chain of
 * feComponentTransfer and feColorMatrix, each taking the result of the one before.
 *
 * @param {object} filter the filter element (htmlparser2's node)
 * @returns {{ apply: (rgba: number[]) => number[], key: string } | null} the function, on
 *   [r, g, b, a] each from 0 to 1 with the colour not multiplied by a, and a text that
 *   is the same for the same function; null for a filter that does anything else
 */
export function colourFilter(filter) {
  const steps = [];
  const key = [];
  let before = null;
  for (const el of elements(filter)) {
    const a = el.attribs;
    // A step works on the picture as drawn, or on the step before it.
    const input = a.in ?? (before === null ? "SourceGraphic" : before);
    if (input !== (before === null ? "SourceGraphic" : before)) return null;
    before = a.result ?? `step ${steps.length}`;
    if (el.name === "feComponentTransfer") {
      const fn = [null, null, null, null];
      for (const func of elements(el)) {
        const at = ["feFuncR", "feFuncG", "feFuncB", "feFuncA"].indexOf(func.name);
        const f = at < 0 ? null : transfer(func);
        if (!f) return null;
        fn[at] = f;
        key.push(`${func.name} ${Object.entries(func.attribs).sort().join(" ")}`);
      }
      steps.push((c) => {
        for (let i = 0; i < 4; i++) if (fn[i]) c[i] = clamp(fn[i](c[i]));
      });
    } else if (el.name === "feColorMatrix") {
      if ((a.type ?? "matrix") !== "matrix") return null;
      const m = numbers(a.values);
      if (m.length !== 20 || m.some(Number.isNaN)) return null;
      key.push(`matrix ${m.join(" ")}`);
      steps.push((c) => {
        const [r, g, b, al] = c;
        for (let i = 0; i < 4; i++)
          c[i] = clamp(m[5 * i] * r + m[5 * i + 1] * g + m[5 * i + 2] * b + m[5 * i + 3] * al + m[5 * i + 4]);
      });
    } else return null;
  }
  // A filter works on linear light unless it says that it works on the colours as written.
  const linear = (filter.attribs["color-interpolation-filters"] ?? "linearRGB") !== "sRGB";
  if (linear) key.push("linear");
  return {
    key: key.join("; "),
    apply(rgba) {
      const c = linear ? [toLinear(rgba[0]), toLinear(rgba[1]), toLinear(rgba[2]), rgba[3]] : [...rgba];
      for (const step of steps) step(c);
      return linear ? [clamp(toSrgb(c[0])), clamp(toSrgb(c[1])), clamp(toSrgb(c[2])), c[3]] : c;
    },
  };
}

/** Two colour functions as one: `inner` first, then `outer`. Either may be null. */
export function chained(outer, inner) {
  if (!outer) return inner;
  if (!inner) return outer;
  return { key: `${inner.key} | ${outer.key}`, apply: (rgba) => outer.apply(inner.apply(rgba)) };
}

/** A picture's pixels with a colour function applied to each: `rgba` is changed in place. */
export function mapPixels(rgba, map) {
  // A picture of the IDE's has few colours, so each is worked out once.
  const known = new Map();
  for (let p = 0; p < rgba.length; p += 4) {
    const packed = ((rgba[p] << 24) | (rgba[p + 1] << 16) | (rgba[p + 2] << 8) | rgba[p + 3]) >>> 0;
    let out = known.get(packed);
    if (!out) {
      out = map
        .apply([rgba[p] / 255, rgba[p + 1] / 255, rgba[p + 2] / 255, rgba[p + 3] / 255])
        .map((v) => Math.round(255 * v));
      known.set(packed, out);
    }
    rgba[p] = out[0];
    rgba[p + 1] = out[1];
    rgba[p + 2] = out[2];
    rgba[p + 3] = out[3];
  }
}

// ---- a shape as a picture of how much of each pixel it covers ---------------------

// The straight pieces of a path: each curve as so many chords.
const CHORDS = 12;
// The rows a pixel's height is sampled at.
const SAMPLES = 4;

function edgesOf(segments, x0, y0, scale) {
  const edges = [];
  let start = null;
  let at = null;
  const px = (x) => (x - x0) * scale;
  const py = (y) => (y - y0) * scale;
  const line = (to) => {
    if (at[1] !== to[1]) edges.push([at[0], at[1], to[0], to[1]]);
    at = to;
  };
  // A shape that is filled is closed, whether or not its path says so.
  const close = () => {
    if (at && start && (at[0] !== start[0] || at[1] !== start[1])) line(start);
  };
  for (const s of segments) {
    if (s[0] === "M") {
      close();
      start = [px(s[1]), py(s[2])];
      at = start;
    } else if (s[0] === "L") line([px(s[1]), py(s[2])]);
    else if (s[0] === "C") {
      const [ax, ay] = at;
      const [bx, by, cx, cy, dx, dy] = [px(s[1]), py(s[2]), px(s[3]), py(s[4]), px(s[5]), py(s[6])];
      for (let i = 1; i <= CHORDS; i++) {
        const t = i / CHORDS;
        const u = 1 - t;
        line([
          u * u * u * ax + 3 * u * u * t * bx + 3 * u * t * t * cx + t * t * t * dx,
          u * u * u * ay + 3 * u * u * t * by + 3 * u * t * t * cy + t * t * t * dy,
        ]);
      }
    } else close();
  }
  close();
  return edges;
}

/**
 * How much of each pixel a filled path covers, from 0 to 1.
 *
 * @param {(string | number)[][]} segments the path, as svg.mjs's parsePath gives it
 * @param {boolean} evenOdd the fill rule: even-odd, or non-zero
 * @param {{ x: number, y: number, width: number, height: number, scale: number }} grid
 *   the pixels: `width` by `height` of them, `scale` to a unit of the path, the top left
 *   one's corner at x, y
 * @returns {Float32Array} a value a pixel, rows from the top
 */
export function coverage(segments, evenOdd, { x, y, width, height, scale }) {
  const edges = edgesOf(segments, x, y, scale);
  const out = new Float32Array(width * height);
  const part = 1 / SAMPLES;
  const crossings = [];
  for (let row = 0; row < height; row++) {
    for (let s = 0; s < SAMPLES; s++) {
      const ys = row + (s + 0.5) * part;
      crossings.length = 0;
      for (const [ax, ay, bx, by] of edges) {
        if ((ay <= ys && by > ys) || (by <= ys && ay > ys))
          crossings.push([ax + ((ys - ay) / (by - ay)) * (bx - ax), by > ay ? 1 : -1]);
      }
      if (crossings.length < 2) continue;
      crossings.sort((p, q) => p[0] - q[0]);
      let winding = 0;
      for (let i = 0; i + 1 < crossings.length; i++) {
        winding += crossings[i][1];
        if (evenOdd ? (i & 1) !== 0 : winding === 0) continue;
        // The span between two crossings is inside: each pixel gets the part of it the span covers.
        const from = Math.max(0, crossings[i][0]);
        const to = Math.min(width, crossings[i + 1][0]);
        if (to <= from) continue;
        const first = Math.floor(from);
        const last = Math.min(width - 1, Math.floor(to));
        const base = row * width;
        if (first === last) out[base + first] += (to - from) * part;
        else {
          out[base + first] += (first + 1 - from) * part;
          for (let col = first + 1; col < last; col++) out[base + col] += part;
          out[base + last] += (to - last) * part;
        }
      }
    }
  }
  return out;
}

/**
 * A Gaussian blur of a picture of one value a pixel. What lies outside the picture
 * counts as 0.
 *
 * @param {Float32Array} values
 * @param {number} width
 * @param {number} height
 * @param {number} sigma the blur's standard deviation, in pixels
 */
export function blur(values, width, height, sigma) {
  if (!(sigma > 0)) return values;
  const radius = Math.max(1, Math.ceil(3 * sigma));
  const kernel = new Float32Array(2 * radius + 1);
  let sum = 0;
  for (let i = -radius; i <= radius; i++) {
    kernel[i + radius] = Math.exp(-(i * i) / (2 * sigma * sigma));
    sum += kernel[i + radius];
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= sum;
  // Along the rows, then along the columns: a Gaussian is the same done one way then the other.
  const rows = new Float32Array(values.length);
  for (let y = 0; y < height; y++) {
    const base = y * width;
    for (let x = 0; x < width; x++) {
      let v = 0;
      const lo = Math.max(0, x - radius);
      const hi = Math.min(width - 1, x + radius);
      for (let k = lo; k <= hi; k++) v += values[base + k] * kernel[k - x + radius];
      rows[base + x] = v;
    }
  }
  const out = new Float32Array(values.length);
  for (let y = 0; y < height; y++) {
    const lo = Math.max(0, y - radius);
    const hi = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x++) {
      let v = 0;
      for (let k = lo; k <= hi; k++) v += rows[k * width + x] * kernel[k - y + radius];
      out[y * width + x] = v;
    }
  }
  return out;
}
