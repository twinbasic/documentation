// The drawings of the book as what a page can draw: a callout's icon and the Graphviz
// diagrams, which the reader (read.mjs) keeps as trees of { name, attrs, children }.
//
// Their vocabulary is small and this reads no more of SVG than they use: groups with a
// transform of scaling and moving, paths, polygons, text, and links round them. An
// element, a transform or a colour beyond that is reported, and left out.
//
//   parsePath(d)        -> segments: ["M", x, y], ["L", x, y], ["C", x1, y1, x2, y2, x, y], ["Z"]
//   readDrawing(tree)   -> { width, height, paths, texts, links }, in the drawing's own
//                          units from its top left corner
//     path   { segments, fill, stroke, strokeWidth, dash }
//     text   { x, y, anchor, size, bold, italic, colour, text }   y is the baseline
//     link   { x, y, width, height, to, text }    to: an id in the book; text: the text
//                                                 drawn inside the link

const NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;
const SPACE = /[\s,]*/y;
// How many numbers each command takes.
const ARITY = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

// An arc of an ellipse as curves, each a quarter turn at most: SVG gives an arc by its
// two ends, and a curve needs the ellipse's centre and the angles between.
function arcToCurves(x1, y1, rx, ry, rotation, large, sweep, x2, y2) {
  if (rx === 0 || ry === 0) return [["L", x2, y2]];
  const phi = (rotation * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const px = cos * dx + sin * dy;
  const py = -sin * dx + cos * dy;
  let a = Math.abs(rx);
  let b = Math.abs(ry);
  // Radii too small to join the two ends are made just large enough.
  const lambda = (px * px) / (a * a) + (py * py) / (b * b);
  if (lambda > 1) {
    a *= Math.sqrt(lambda);
    b *= Math.sqrt(lambda);
  }
  const num = a * a * b * b - a * a * py * py - b * b * px * px;
  const den = a * a * py * py + b * b * px * px;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cxp = (k * a * py) / b;
  const cyp = (-k * b * px) / a;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const angle = (ux, uy) => Math.atan2(uy, ux);
  const start = angle((px - cxp) / a, (py - cyp) / b);
  let turn = angle((-px - cxp) / a, (-py - cyp) / b) - start;
  if (sweep && turn < 0) turn += 2 * Math.PI;
  if (!sweep && turn > 0) turn -= 2 * Math.PI;
  const pieces = Math.max(1, Math.ceil(Math.abs(turn) / (Math.PI / 2) - 1e-9));
  const step = turn / pieces;
  const t = (4 / 3) * Math.tan(step / 4);
  const point = (theta) => {
    const ex = a * Math.cos(theta);
    const ey = b * Math.sin(theta);
    return [cos * ex - sin * ey + cx, sin * ex + cos * ey + cy];
  };
  const tangent = (theta) => {
    const ex = -a * Math.sin(theta);
    const ey = b * Math.cos(theta);
    return [cos * ex - sin * ey, sin * ex + cos * ey];
  };
  const out = [];
  for (let i = 0; i < pieces; i++) {
    const from = start + i * step;
    const to = from + step;
    const [fx, fy] = point(from);
    const [tx, ty] = point(to);
    const [d1x, d1y] = tangent(from);
    const [d2x, d2y] = tangent(to);
    // The last curve ends at the arc's own end, not where the arithmetic puts it.
    const end = i === pieces - 1 ? [x2, y2] : [tx, ty];
    out.push(["C", fx + t * d1x, fy + t * d1y, tx - t * d2x, ty - t * d2y, end[0], end[1]]);
  }
  return out;
}

/**
 * The data of an SVG path as moves, lines, curves and closings, every point given from
 * the drawing's origin: relative commands, the short forms and arcs are worked out.
 *
 * @param {string} d
 * @returns {(string | number)[][]}
 */
export function parsePath(d) {
  const out = [];
  let at = 0;
  const skip = () => {
    SPACE.lastIndex = at;
    SPACE.exec(d);
    at = SPACE.lastIndex;
  };
  const number = () => {
    skip();
    NUMBER.lastIndex = at;
    const m = NUMBER.exec(d);
    if (!m) throw new Error(`a path's data has no number where one is due, at "${d.slice(at, at + 12)}"`);
    at = NUMBER.lastIndex;
    return Number(m[0]);
  };
  // An arc's two flags are one digit each, and may be written with nothing between them.
  const flag = () => {
    skip();
    const ch = d[at++];
    if (ch !== "0" && ch !== "1") throw new Error(`an arc's flag is "${ch}", neither 0 nor 1`);
    return ch === "1";
  };
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  // The second control point of the curve before, which a short form continues from.
  let control = null;
  let last = "";
  for (skip(); at < d.length; skip()) {
    let command = d[at];
    if (/[a-zA-Z]/.test(command)) at++;
    // Numbers that follow a command's own are the same command again; after a move, lines.
    else if (last) command = last === "M" ? "L" : last === "m" ? "l" : last;
    else throw new Error("a path's data begins with no command");
    const upper = command.toUpperCase();
    const relative = command !== upper;
    if (!(upper in ARITY)) throw new Error(`a path's data has the unknown command "${command}"`);
    const args = [];
    if (upper === "A") args.push(number(), number(), number(), flag(), flag(), number(), number());
    else for (let i = 0; i < ARITY[upper]; i++) args.push(number());
    const ox = relative ? x : 0;
    const oy = relative ? y : 0;
    let curve = null;
    switch (upper) {
      case "M":
        x = startX = args[0] + ox;
        y = startY = args[1] + oy;
        out.push(["M", x, y]);
        break;
      case "L":
        x = args[0] + ox;
        y = args[1] + oy;
        out.push(["L", x, y]);
        break;
      case "H":
        x = args[0] + ox;
        out.push(["L", x, y]);
        break;
      case "V":
        y = args[0] + oy;
        out.push(["L", x, y]);
        break;
      case "C":
        curve = [args[0] + ox, args[1] + oy, args[2] + ox, args[3] + oy, args[4] + ox, args[5] + oy];
        break;
      case "S": {
        const first = control && /[CS]/i.test(last) ? [2 * x - control[0], 2 * y - control[1]] : [x, y];
        curve = [first[0], first[1], args[0] + ox, args[1] + oy, args[2] + ox, args[3] + oy];
        break;
      }
      case "Q":
      case "T": {
        // A curve with one control point is the curve with two at two thirds of the way to it.
        const q =
          upper === "Q"
            ? [args[0] + ox, args[1] + oy]
            : control && /[QT]/i.test(last)
              ? [2 * x - control[0], 2 * y - control[1]]
              : [x, y];
        const ex = args[upper === "Q" ? 2 : 0] + ox;
        const ey = args[upper === "Q" ? 3 : 1] + oy;
        out.push([
          "C",
          x + (2 / 3) * (q[0] - x),
          y + (2 / 3) * (q[1] - y),
          ex + (2 / 3) * (q[0] - ex),
          ey + (2 / 3) * (q[1] - ey),
          ex,
          ey,
        ]);
        x = ex;
        y = ey;
        control = q;
        break;
      }
      case "A": {
        const ex = args[5] + ox;
        const ey = args[6] + oy;
        for (const piece of arcToCurves(x, y, args[0], args[1], args[2], args[3], args[4], ex, ey)) out.push(piece);
        x = ex;
        y = ey;
        break;
      }
      default:
        x = startX;
        y = startY;
        out.push(["Z"]);
    }
    if (curve) {
      out.push(["C", ...curve]);
      control = [curve[2], curve[3]];
      x = curve[4];
      y = curve[5];
    } else if (upper !== "Q" && upper !== "T") control = null;
    last = command;
  }
  return out;
}

const NAMED = { black: [0, 0, 0], white: [1, 1, 1] };

// A colour as the writer takes it, null for none, undefined for one this does not read.
function colourOf(value) {
  if (value === undefined) return undefined;
  const v = value.trim().toLowerCase();
  if (v === "none" || v === "transparent") return null;
  if (v in NAMED) return NAMED[v];
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(v);
  if (!m) return undefined;
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
}

// A transform of scaling and moving: a point goes to (sx * x + tx, sy * y + ty).
const IDENTITY = { sx: 1, sy: 1, tx: 0, ty: 0 };
const then = (m, n) => ({ sx: m.sx * n.sx, sy: m.sy * n.sy, tx: m.sx * n.tx + m.tx, ty: m.sy * n.ty + m.ty });

function transformOf(value, report) {
  let m = IDENTITY;
  for (const [, name, inside] of value.matchAll(/([a-z]+)\s*\(([^)]*)\)/gi)) {
    const n = inside
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);
    if (name === "translate") m = then(m, { ...IDENTITY, tx: n[0], ty: n[1] ?? 0 });
    else if (name === "scale") m = then(m, { ...IDENTITY, sx: n[0], sy: n[1] ?? n[0] });
    else if (name !== "rotate" || n[0] !== 0)
      report(`a drawing has the transform ${name}(${inside}), which is not read`);
  }
  return m;
}

const move = (segments, m) =>
  segments.map((s) => {
    const out = [s[0]];
    for (let i = 1; i < s.length; i += 2) out.push(m.sx * s[i] + m.tx, m.sy * s[i + 1] + m.ty);
    return out;
  });

function plain(node) {
  return node.text !== undefined ? node.text : node.children.map(plain).join("");
}

/**
 * A drawing as paths, text and links, placed from its top left corner in its own units.
 *
 * @param {{ name: string, attrs: object, children: object[] }} tree an <svg> element
 * @param {(message: string) => void} report called for what is not read
 */
export function readDrawing(tree, report) {
  const a = tree.attrs;
  const box = (a.viewbox ?? a.viewBox ?? "")
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number);
  if (box.length !== 4 || box.some(Number.isNaN)) {
    report("a drawing does not say which part of its plane it shows");
    return { width: 0, height: 0, paths: [], texts: [], links: [] };
  }
  const drawing = { width: box[2], height: box[3], paths: [], texts: [], links: [] };
  const shape = (segments, attrs, m) => {
    const fill = colourOf(attrs.fill ?? "black");
    const stroke = colourOf(attrs.stroke ?? "none");
    if (fill === undefined || stroke === undefined) {
      report(`a drawing has the colour "${fill === undefined ? attrs.fill : attrs.stroke}", which is not read`);
      return null;
    }
    const dash = attrs["stroke-dasharray"]
      ?.split(/[\s,]+/)
      .filter(Boolean)
      .map((v) => Number(v) * m.sx);
    const path = {
      segments: move(segments, m),
      fill,
      stroke,
      strokeWidth: Number(attrs["stroke-width"] ?? 1) * m.sx,
      dash,
    };
    drawing.paths.push(path);
    return path;
  };
  // What is drawn inside a link, for the rectangle the link covers.
  let linked = null;
  const walk = (node, m) => {
    if (node.text !== undefined) return;
    const at = node.attrs;
    const inner = at.transform ? then(m, transformOf(at.transform, report)) : m;
    switch (node.name) {
      case "svg":
      case "g":
        for (const child of node.children) walk(child, inner);
        break;
      case "a": {
        const outer = linked;
        linked = [];
        const texts = drawing.texts.length;
        for (const child of node.children) walk(child, inner);
        const href = at.href ?? at["xlink:href"] ?? "";
        const xs = linked.filter((_, i) => i % 2 === 0);
        const ys = linked.filter((_, i) => i % 2 === 1);
        if (href.startsWith("#") && xs.length) {
          const x = Math.min(...xs);
          const y = Math.min(...ys);
          drawing.links.push({
            x,
            y,
            width: Math.max(...xs) - x,
            height: Math.max(...ys) - y,
            to: href.slice(1),
            // What the link says: the text drawn inside it.
            text: drawing.texts
              .slice(texts)
              .map((t) => t.text)
              .join(" "),
          });
        } else if (href) report(`a drawing links to "${href}", which is not a place in the book`);
        linked = outer;
        break;
      }
      case "path":
      case "polygon": {
        let segments;
        if (node.name === "path") segments = parsePath(at.d ?? "");
        else {
          const n = (at.points ?? "")
            .split(/[\s,]+/)
            .filter(Boolean)
            .map(Number);
          segments = [];
          for (let i = 0; i + 1 < n.length; i += 2) segments.push([i ? "L" : "M", n[i], n[i + 1]]);
          segments.push(["Z"]);
        }
        const path = shape(segments, at, inner);
        if (path && linked) for (const s of path.segments) for (let i = 1; i < s.length; i++) linked.push(s[i]);
        break;
      }
      case "text": {
        const colour = colourOf(at.fill ?? "black");
        if (!colour) {
          report(`a drawing's text has the colour "${at.fill}", which is not read`);
          break;
        }
        drawing.texts.push({
          x: inner.sx * Number(at.x ?? 0) + inner.tx,
          y: inner.sy * Number(at.y ?? 0) + inner.ty,
          anchor: at["text-anchor"] ?? "start",
          size: Number(at["font-size"] ?? 14) * inner.sy,
          bold: at["font-weight"] === "bold",
          italic: at["font-style"] === "italic",
          colour,
          text: plain(node),
        });
        break;
      }
      case "title":
        break;
      default:
        report(`a drawing has the element <${node.name}>, which is not read`);
    }
  };
  walk(tree, { ...IDENTITY, tx: -box[0], ty: -box[1] });
  return drawing;
}
