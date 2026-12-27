// A screenshot drawn as SVG, as a form of the PDF: the picture's own shapes, text and
// pictures, drawn by the PDF's own operators, in place of the PNG beside it.
//
// The SVG is the one scripts/svgshot/snapshot-svg.mjs writes, so what it may hold is a
// closed list (perf/inventory-pictures.mjs counts it), and this reads no more of SVG
// than that. What it has no rule for is reported, and left out.
//
//   new PictureDrawer(doc).draw(svg, report) -> { resource, ref, width, height }
//
// which Content.image draws as it draws a PNG. How each construct is drawn:
//
//   - A picture holds the whole page it was taken from and shows a part of it. Whatever
//     lies outside that part, or outside the clips round it, is left out of the PDF:
//     text above all, which a search would otherwise find.
//   - Text is text, in the fonts the picture embeds (WOFF2, woff2.mjs), shaped as the
//     book's own text is. `textLength` is the width the run had where the picture was
//     taken: the difference is shared among the gaps between the glyphs. A face asked
//     to be bold or italic that is neither is thickened or slanted, as Chromium does.
//     Each picture has a subset of its own of each font; the subsets of one face are
//     one font of the PDF (joined-font.mjs).
//   - Everything is drawn with y downwards, as SVG has it: the form's matrix turns the
//     picture over, and each run of text and each bitmap is turned back.
//   - A group that is part transparent, blended or masked is a form of its own, composed
//     as one. Opacity round a single thing that is drawn in one go is given to that thing.
//   - A picture nested as SVG is a form too, kept by its text, so an icon the IDE shows
//     in every picture is in the book once.
//   - A filter that changes colours is applied to the colours and pixels under it, and a
//     blurred shape becomes a picture of the blur (picture-bake.mjs). A PDF has no filters.

import { createHash } from "node:crypto";
import { parseDocument } from "htmlparser2";
import { readGif, readPng } from "./bitmap.mjs";
import { Faces } from "./faces.mjs";
import { Font } from "./font.mjs";
import { JoinedFonts } from "./joined-font.mjs";
import { Resources, shownText } from "./pdf.mjs";
import { num, ref } from "./pdf-syntax.mjs";
import { blur, chained, colourFilter, coverage, mapPixels } from "./picture-bake.mjs";
import { MONO, SANS, SERIF } from "./style.mjs";
import { parsePath } from "./svg.mjs";
import { woff2ToSfnt } from "./woff2.mjs";

// ---- matrices and boxes ---------------------------------------------------------

// A matrix [a, b, c, d, e, f] takes (x, y) to (a x + c y + e, b x + d y + f).
const IDENTITY = [1, 0, 0, 1, 0, 0];
const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
// The matrix that does `inner` and then `outer`.
const concat = (o, i) => [
  o[0] * i[0] + o[2] * i[1],
  o[1] * i[0] + o[3] * i[1],
  o[0] * i[2] + o[2] * i[3],
  o[1] * i[2] + o[3] * i[3],
  o[0] * i[4] + o[2] * i[5] + o[4],
  o[1] * i[4] + o[3] * i[5] + o[5],
];
function invert(m) {
  const det = m[0] * m[3] - m[1] * m[2];
  if (!det) return null;
  const [a, b, c, d] = [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det];
  return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])];
}
// A box is [left, top, right, bottom]. The box round a box that a matrix has moved:
function moved(m, [x0, y0, x1, y1]) {
  const xs = [];
  const ys = [];
  for (const [x, y] of [apply(m, x0, y0), apply(m, x1, y0), apply(m, x0, y1), apply(m, x1, y1)]) {
    xs.push(x);
    ys.push(y);
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
function overlap(a, b) {
  const box = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
  return box[0] < box[2] && box[1] < box[3] ? box : null;
}
const grown = ([x0, y0, x1, y1], by) => [x0 - by, y0 - by, x1 + by, y1 + by];
const matrixOps = (m) => `${m.map((v) => num(v, 6)).join(" ")} cm`;

// ---- what is read of SVG ----------------------------------------------------------

const elements = (node) => (node.children ?? []).filter((c) => c.type === "tag" || c.type === "style");
const words = (text) =>
  (text ?? "")
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean);

// The properties an element hands down to what it holds.
const INHERITED = new Set([
  "fill",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-dasharray",
  "stroke-opacity",
  "fill-opacity",
  "fill-rule",
  "clip-rule",
  "color",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "text-anchor",
]);
// The properties of the element itself.
const OWN = new Set([
  "opacity",
  "clip-path",
  "mask",
  "filter",
  "mix-blend-mode",
  "isolation",
  "display",
  "overflow",
  "dominant-baseline",
  "stop-color",
  "stop-opacity",
  "mask-type",
]);
// What says nothing a PDF's page would show differently.
const IGNORED_STYLE = new Set([
  "white-space",
  "shape-rendering",
  "text-rendering",
  "image-rendering",
  "enable-background",
  "vertical-align",
  "width",
  "height",
  "color-interpolation-filters",
]);
const ATTRIBUTES = new Set([
  "id",
  "class",
  "style",
  "transform",
  "x",
  "y",
  "width",
  "height",
  "rx",
  "ry",
  "cx",
  "cy",
  "r",
  "d",
  "points",
  "x1",
  "y1",
  "x2",
  "y2",
  "href",
  "xlink:href",
  "viewBox",
  "preserveAspectRatio",
  "textLength",
  "lengthAdjust",
  "version",
  "xml:space",
  "role",
  "focusable",
  "xlink:title",
  "target",
  "maskUnits",
  "maskContentUnits",
  "clipPathUnits",
]);
const NOT_DRAWN = new Set([
  "defs",
  "style",
  "title",
  "desc",
  "metadata",
  "clipPath",
  "mask",
  "filter",
  "linearGradient",
  "radialGradient",
  "symbol",
]);
const SHAPES = new Set(["rect", "path", "polygon", "polyline", "circle", "ellipse", "line"]);

const NAMED = {
  black: [0, 0, 0],
  white: [1, 1, 1],
  gray: [128 / 255, 128 / 255, 128 / 255],
  grey: [128 / 255, 128 / 255, 128 / 255],
  silver: [192 / 255, 192 / 255, 192 / 255],
  red: [1, 0, 0],
  green: [0, 128 / 255, 0],
  blue: [0, 0, 1],
  yellow: [1, 1, 0],
  orange: [1, 165 / 255, 0],
};

// A colour as [r, g, b, a], each from 0 to 1; null for none; undefined for one not read.
function colourOf(value) {
  const v = value.trim().toLowerCase();
  if (v === "none") return null;
  if (v === "transparent") return [0, 0, 0, 0];
  if (v in NAMED) return [...NAMED[v], 1];
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(v)?.[1];
  if (hex) {
    const full = hex.length <= 4 ? [...hex].map((c) => c + c).join("") : hex;
    const out = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
    out.push(full.length === 8 ? parseInt(full.slice(6), 16) / 255 : 1);
    return out;
  }
  const m = /^rgba?\(([^)]*)\)$/.exec(v);
  if (m) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 3) return undefined;
    const channel = (p) => (p.endsWith("%") ? parseFloat(p) / 100 : parseFloat(p) / 255);
    const alpha =
      parts[3] === undefined ? 1 : parts[3].endsWith("%") ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
    const out = [channel(parts[0]), channel(parts[1]), channel(parts[2]), alpha];
    return out.some(Number.isNaN) ? undefined : out.map((c) => Math.min(1, Math.max(0, c)));
  }
  return undefined;
}

function declarations(text) {
  const out = {};
  for (const decl of text.split(";")) {
    const at = decl.indexOf(":");
    if (at < 0) continue;
    const prop = decl.slice(0, at).trim();
    const value = decl
      .slice(at + 1)
      .replace(/!important/i, "")
      .trim();
    if (prop && value) out[prop] = value;
  }
  return out;
}

const KAPPA = 0.5522847498;

// An ellipse as four curves.
function ellipse(cx, cy, rx, ry) {
  const [kx, ky] = [KAPPA * rx, KAPPA * ry];
  return [
    ["M", cx + rx, cy],
    ["C", cx + rx, cy + ky, cx + kx, cy + ry, cx, cy + ry],
    ["C", cx - kx, cy + ry, cx - rx, cy + ky, cx - rx, cy],
    ["C", cx - rx, cy - ky, cx - kx, cy - ry, cx, cy - ry],
    ["C", cx + kx, cy - ry, cx + rx, cy - ky, cx + rx, cy],
    ["Z"],
  ];
}

function roundedRect(x, y, w, h, rx, ry) {
  if (!rx && !ry) return [["M", x, y], ["L", x + w, y], ["L", x + w, y + h], ["L", x, y + h], ["Z"]];
  const [kx, ky] = [KAPPA * rx, KAPPA * ry];
  return [
    ["M", x + rx, y],
    ["L", x + w - rx, y],
    ["C", x + w - rx + kx, y, x + w, y + ry - ky, x + w, y + ry],
    ["L", x + w, y + h - ry],
    ["C", x + w, y + h - ry + ky, x + w - rx + kx, y + h, x + w - rx, y + h],
    ["L", x + rx, y + h],
    ["C", x + rx - kx, y + h, x, y + h - ry + ky, x, y + h - ry],
    ["L", x, y + ry],
    ["C", x, y + ry - ky, x + rx - kx, y, x + rx, y],
    ["Z"],
  ];
}

function boxOf(segments) {
  let box = null;
  for (const s of segments) {
    for (let i = 1; i + 1 < s.length; i += 2) {
      if (!box) box = [s[i], s[i + 1], s[i], s[i + 1]];
      else {
        box[0] = Math.min(box[0], s[i]);
        box[1] = Math.min(box[1], s[i + 1]);
        box[2] = Math.max(box[2], s[i]);
        box[3] = Math.max(box[3], s[i + 1]);
      }
    }
  }
  return box;
}

const movedSegments = (segments, m) =>
  segments.map((s) => {
    const out = [s[0]];
    for (let i = 1; i + 1 < s.length; i += 2) out.push(...apply(m, s[i], s[i + 1]));
    return out;
  });

function pathOps(segments) {
  const ops = [];
  for (const s of segments) {
    if (s[0] === "M") ops.push(`${num(s[1])} ${num(s[2])} m`);
    else if (s[0] === "L") ops.push(`${num(s[1])} ${num(s[2])} l`);
    else if (s[0] === "C")
      ops.push(
        `${s
          .slice(1)
          .map((v) => num(v))
          .join(" ")} c`,
      );
    else ops.push("h");
  }
  return ops.join(" ");
}

// What a content stream draws, and what it draws with.
class Stream {
  ops = [];
  resources = new Resources();

  push(...ops) {
    this.ops.push(...ops);
  }

  text() {
    return this.ops.join("\n");
  }
}

// The SVG's own skew for a face slanted by the viewer, and the two sizes between which
// the width of a thickened face's outline goes from a 24th of the size to a 32nd (Skia's
// figures, which Chromium draws with).
const SLANT = 0.25;
const BOLD_SMALL = [9, 1 / 24];
const BOLD_LARGE = [36, 1 / 32];
function boldWidth(size) {
  const t = Math.min(1, Math.max(0, (size - BOLD_SMALL[0]) / (BOLD_LARGE[0] - BOLD_SMALL[0])));
  return size * (BOLD_SMALL[1] + t * (BOLD_LARGE[1] - BOLD_SMALL[1]));
}

// How many pixels of a blurred shape's picture go to a unit of the picture: a blur of a
// few units has nothing finer in it than that.
const blurScale = (sigma) => (sigma < 2 ? 2 : sigma < 8 ? 1 : 0.5);
// A blur fades to nothing within this many standard deviations.
const BLUR_REACH = 3;
const MAX_BLUR_PIXELS = 6e6;
// The blur, in the picture's units, up to which a shadow of text or of a group is drawn
// as the thing itself in the shadow's colour.
const SHARP_SHADOW = 1;
// A tile of a gradient that starts again is this many times as tall as one turn of the
// gradient is long: its height is the viewer's to choose, and a taller tile is laid less often.
const TILE_TURNS = 16;
const MAX_DEPTH = 24;

// The kinds of face a text may ask for without naming one, and the book's face of each.
const GENERIC = { monospace: MONO, "sans-serif": SANS, serif: SERIF, "system-ui": SANS };

export class PictureDrawer {
  #doc;
  #faces;
  // Each font a picture embeds, by its packed bytes: the same subset in two pictures is
  // read once. The subsets of one face are one font of the PDF (joined-font.mjs), and
  // each font read has its place in that one.
  #fonts = new Map();
  #joined;
  #parts = new Map();
  // Each nested picture read, by its text; and its form, by its text and the colour
  // function it is drawn under.
  #nestedDocs = new Map();
  #nestedForms = new Map();
  #shades = new Map();
  #report = () => {};
  #said = new Set();
  #accepted = new Set();

  /**
   * @param {import("./pdf.mjs").PdfDocument} doc
   * @param {Faces} [faces] the book's own fonts, for a text that names none of its picture's
   * @param {{ base: number, limit: number }} [codes] the codes the joined fonts draw with
   *   (joined-font.mjs): a piece of a volume has a range of its own
   */
  constructor(doc, faces = new Faces(), codes = undefined) {
    this.#doc = doc;
    this.#faces = faces;
    this.#joined = new JoinedFonts(codes);
  }

  /**
   * @param {string} svg the picture's file
   * @param {(message: string) => void} report called once for each thing the picture
   *   holds that is not drawn as it means
   * @param {string[]} [accepted] what is accepted of this picture and so not reported
   *   (style.mjs's `acceptedPictures`): "colours" for text in a font whose glyphs have
   *   colours, "variable" for text in a variable font
   * @returns {{ resource: string, ref: number, width: number, height: number }} a form
   *   whose box is the unit square, with the picture's size in its own units
   */
  draw(svg, report, accepted = []) {
    this.#accepted = new Set(accepted);
    this.#said = new Set();
    this.#report = (message) => {
      if (this.#said.has(message)) return;
      this.#said.add(message);
      report(message);
    };
    const scope = this.#scope(svg, true);
    const root = scope.root;
    const view = words(root.attribs.viewBox).map(Number);
    if (view.length !== 4 || view.some(Number.isNaN) || !(view[2] > 0) || !(view[3] > 0))
      throw new Error("the picture's viewBox is not four numbers");
    const [vx, vy, width, height] = view;
    const out = new Stream();
    const style = this.#style(root, {}, scope);
    this.#children(root, style.inherited, {
      scope,
      out,
      toRoot: IDENTITY,
      toForm: IDENTITY,
      visible: [vx, vy, vx + width, vy + height],
      alpha: 1,
      map: null,
      depth: 0,
    });
    // The picture's box becomes the unit square, turned over: a PDF's y goes upwards.
    return {
      ...this.#doc.form(out.text(), {
        bbox: [vx, vy, vx + width, vy + height],
        matrix: [1 / width, 0, 0, -1 / height, -vx / width, 1 + vy / height],
        resources: out.resources,
        group: { isolated: true },
      }),
      width,
      height,
    };
  }

  // ---- a document: its ids, its style rules, its fonts ---------------------------------

  #scope(text, fonts) {
    const doc = parseDocument(text, { xmlMode: true });
    const root = doc.children.find((c) => c.type === "tag" && c.name === "svg");
    if (!root) throw new Error("the picture is not an SVG document");
    const scope = { root, ids: new Map(), rules: new Map(), faces: new Map(), fontKeys: new Map() };
    const visit = (node) => {
      if (node.attribs?.id) scope.ids.set(node.attribs.id, node);
      if (node.name === "style") this.#rules(node, scope, fonts);
      for (const child of node.children ?? []) visit(child);
    };
    visit(root);
    return scope;
  }

  #rules(node, scope, fonts) {
    // The rules may be written inside a CDATA section, which the parser gives as a node of its own.
    const written = (n) => (n.data !== undefined ? n.data : (n.children ?? []).map(written).join(""));
    let css = written(node);
    css = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@font-face\s*\{([^}]*)\}/g, (_, body) => {
      const family = /font-family:\s*["']?([^"';]+)["']?/.exec(body)?.[1];
      const data = /src:\s*url\(\s*["']?data:font\/woff2;base64,([^"')]*)["']?\s*\)/.exec(body)?.[1];
      if (!fonts || !family || !data) this.#report("a font face that is not an embedded WOFF2 file");
      else scope.faces.set(family, data);
      return "";
    });
    for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
      const decls = declarations(body);
      for (const selector of selectors.split(",")) {
        const s = selector.trim();
        const cls = /^\.([\w-]+)$/.exec(s)?.[1];
        if (cls) scope.rules.set(cls, { ...(scope.rules.get(cls) ?? {}), ...decls });
        // Every text of a picture keeps its white space, which is how it is drawn here.
        else if (s !== "text") this.#report(`a style rule for "${s}"`);
      }
    }
  }

  // The font of a face's name, unpacked and read the first time a text asks for it. Its key
  // is worked out once for each face of a picture, not for each text: hashing the packed
  // bytes for every text was a quarter of a piece's time.
  #font(scope, family) {
    const data = scope.faces.get(family);
    if (data === undefined) return null;
    let key = scope.fontKeys.get(family);
    if (key === undefined) {
      key = createHash("sha1").update(data).digest("hex");
      scope.fontKeys.set(family, key);
    }
    let read = this.#fonts.get(key);
    if (read === undefined) {
      try {
        read = { font: new Font(woff2ToSfnt(Buffer.from(data, "base64"))), fault: null };
        this.#parts.set(read.font, this.#joined.part(read.font));
      } catch (e) {
        read = { font: null, fault: e.message };
      }
      this.#fonts.set(key, read);
    }
    // What a PDF cannot hold of a font is said of each picture that draws with it,
    // unless it is accepted of that picture.
    const font = read.font;
    if (!font) this.#report(`a font that cannot be read: ${read.fault}`);
    else {
      if (font.tables.has("gvar") && !this.#accepted.has("variable"))
        this.#report(`text in ${font.psName}, a variable font, which is drawn as it is by default`);
      if (font.tables.has("COLR") && !this.#accepted.has("colours"))
        this.#report(`text in ${font.psName}, whose glyphs have colours, drawn in one`);
    }
    return font;
  }

  // An element's style: what it hands down, and what is its own.
  #style(el, parent, scope) {
    const own = {};
    const a = el.attribs;
    for (const name in a) {
      if (INHERITED.has(name) || OWN.has(name)) own[name] = a[name];
      else if (
        !ATTRIBUTES.has(name) &&
        !IGNORED_STYLE.has(name) &&
        !/^(xmlns|data-|aria-)/.test(name) &&
        !(el.name.startsWith("fe") || el.name === "stop" || /Gradient$/.test(el.name))
      )
        this.#report(`the attribute ${name} of a ${el.name}`);
    }
    if (a.class) for (const cls of a.class.split(/\s+/)) Object.assign(own, scope.rules.get(cls));
    if (a.style) Object.assign(own, declarations(a.style));
    const inherited = Object.create(parent);
    for (const name in own) {
      const value = own[name];
      if (value === "inherit" || value === "") delete own[name];
      else if (INHERITED.has(name)) inherited[name] = value;
      else if (!OWN.has(name) && !IGNORED_STYLE.has(name)) this.#report(`the style ${name}`);
    }
    return { inherited, own };
  }

  #length(value, fallback = 0) {
    if (value == null || value === "") return fallback;
    const n = parseFloat(value);
    if (Number.isNaN(n)) {
      this.#report(`the length "${value}"`);
      return fallback;
    }
    if (/em$/.test(value)) return n * 16;
    if (/%$/.test(value)) this.#report(`the length "${value}"`);
    return n;
  }

  #transform(value) {
    let m = IDENTITY;
    for (const [, name, inside] of value.matchAll(/([a-zA-Z]+)\s*\(([^)]*)\)/g)) {
      const n = words(inside).map(Number);
      let t = null;
      if (name === "translate") t = [1, 0, 0, 1, n[0], n[1] ?? 0];
      else if (name === "scale") t = [n[0], 0, 0, n[1] ?? n[0], 0, 0];
      else if (name === "matrix" && n.length === 6) t = n;
      else if (name === "rotate") {
        const angle = (n[0] * Math.PI) / 180;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        t = [cos, sin, -sin, cos, 0, 0];
        // A turn about a point is a move to it, the turn, and the move back.
        if (n.length === 3) t = concat([1, 0, 0, 1, n[1], n[2]], concat(t, [1, 0, 0, 1, -n[1], -n[2]]));
      }
      if (!t || t.some(Number.isNaN)) this.#report(`the transform ${name}(${inside})`);
      else m = concat(m, t);
    }
    return m;
  }

  // The element a url(#id) names, of one of the kinds given.
  #named(value, scope, ...kinds) {
    const id = /^url\(\s*["']?#([^"')]+)["']?\s*\)$/.exec((value ?? "").trim())?.[1];
    const el = id === undefined ? undefined : scope.ids.get(id);
    return el && kinds.includes(el.name) ? el : null;
  }

  // A colour of the style, as [r, g, b, a] with the colour function over it applied,
  // or { gradient }, or null for none.
  #paint(value, style, ctx) {
    let v = value.trim();
    if (/^url\(/.test(v)) {
      const gradient = this.#named(v.split(/\s+/)[0], ctx.scope, "linearGradient", "radialGradient");
      if (gradient) return { gradient };
      this.#report(`the paint ${v}`);
      return null;
    }
    if (v.toLowerCase() === "currentcolor") v = style.color ?? "black";
    const c = colourOf(v);
    if (c === undefined) {
      this.#report(`the colour "${value}"`);
      return null;
    }
    return c && ctx.map ? ctx.map.apply(c) : c;
  }

  // ---- shapes -------------------------------------------------------------------------

  // An element's outline as a path, in its own coordinates, or null where it has none.
  #outline(el) {
    const a = el.attribs;
    const n = (name) => this.#length(a[name]);
    switch (el.name) {
      case "rect": {
        const [w, h] = [n("width"), n("height")];
        if (!(w > 0) || !(h > 0)) return null;
        let rx = a.rx == null ? null : n("rx");
        let ry = a.ry == null ? null : n("ry");
        rx = Math.min(w / 2, Math.max(0, rx ?? ry ?? 0));
        ry = Math.min(h / 2, Math.max(0, ry ?? rx));
        return roundedRect(n("x"), n("y"), w, h, rx, ry);
      }
      case "circle":
        return n("r") > 0 ? ellipse(n("cx"), n("cy"), n("r"), n("r")) : null;
      case "ellipse":
        return n("rx") > 0 && n("ry") > 0 ? ellipse(n("cx"), n("cy"), n("rx"), n("ry")) : null;
      case "line":
        return [
          ["M", n("x1"), n("y1")],
          ["L", n("x2"), n("y2")],
        ];
      case "polygon":
      case "polyline": {
        const p = words(a.points).map(Number);
        if (p.length < 4 || p.some(Number.isNaN)) return null;
        const out = [];
        for (let i = 0; i + 1 < p.length; i += 2) out.push([i ? "L" : "M", p[i], p[i + 1]]);
        if (el.name === "polygon") out.push(["Z"]);
        return out;
      }
      case "path":
        try {
          return a.d ? parsePath(a.d) : null;
        } catch (e) {
          this.#report(e.message);
          return null;
        }
      default:
        return null;
    }
  }

  // The operator that sets how opaque what follows is drawn, or none where it is wholly so.
  #alpha(out, fill, stroke = 1) {
    if (fill >= 1 && stroke >= 1) return [];
    const state = this.#doc.graphicsState({ ca: num(Math.max(0, fill)), CA: num(Math.max(0, stroke)) });
    return [`/${out.resources.add("ExtGState", state)} gs`];
  }

  #shape(el, style, ctx, blurSigma) {
    const segments = this.#outline(el);
    if (!segments?.length) return;
    const box = boxOf(segments);
    const fill = el.name === "line" ? null : this.#paint(style.fill ?? "black", style, ctx);
    let stroke = this.#paint(style.stroke ?? "none", style, ctx);
    // An outline drawn with a gradient is drawn in the gradient's middle colour: an
    // outline is a few units wide, and the one picture that has such is a small mark.
    if (stroke?.gradient) {
      const { stops } = this.#gradient(stroke.gradient, ctx);
      const mean = (of) => stops.reduce((sum, s) => sum + of(s), 0) / stops.length;
      stroke = stops.length
        ? [mean((s) => s.rgb[0]), mean((s) => s.rgb[1]), mean((s) => s.rgb[2]), mean((s) => s.a)]
        : null;
    }
    const width = stroke ? this.#length(style["stroke-width"], 1) : 0;
    const reach = blurSigma ? BLUR_REACH * blurSigma : width;
    if (!overlap(moved(ctx.toRoot, grown(box, reach)), ctx.visible)) return;
    const evenOdd = (style["fill-rule"] ?? "nonzero") === "evenodd";
    const fillAlpha = ctx.alpha * this.#length(style["fill-opacity"], 1);
    const strokeAlpha = ctx.alpha * this.#length(style["stroke-opacity"], 1);
    const out = ctx.out;

    if (blurSigma) {
      if (stroke || !fill || fill.gradient) this.#report("a blurred shape that is not one of a plain fill");
      else this.#blurred(segments, box, fill, fillAlpha, blurSigma, evenOdd, ctx);
      return;
    }
    const path = pathOps(segments);
    if (fill?.gradient) this.#shaded(fill.gradient, path, box, evenOdd, fillAlpha, ctx);
    const flat = fill && !fill.gradient && fill[3] * fillAlpha > 0 ? fill : null;
    const line = stroke && stroke[3] * strokeAlpha > 0 && width > 0 ? stroke : null;
    if (!flat && !line) return;
    const colour = (c) => `${num(c[0])} ${num(c[1])} ${num(c[2])}`;
    const ops = this.#alpha(out, flat ? flat[3] * fillAlpha : 1, line ? line[3] * strokeAlpha : 1);
    const alpha = ops.length > 0;
    if (flat) ops.push(`${colour(flat)} rg`);
    if (line) {
      ops.push(`${colour(line)} RG ${num(width)} w`);
      const cap = { butt: 0, round: 1, square: 2 }[style["stroke-linecap"] ?? "butt"];
      const join = { miter: 0, round: 1, bevel: 2 }[style["stroke-linejoin"] ?? "miter"];
      if (cap === undefined || join === undefined) this.#report("an outline's ends or corners of a kind not read");
      ops.push(`${cap ?? 0} J ${join ?? 0} j ${num(this.#length(style["stroke-miterlimit"], 4))} M`);
      const dash = style["stroke-dasharray"];
      if (dash && dash !== "none") {
        const lengths = words(dash).map(parseFloat);
        if (lengths.some((v) => Number.isNaN(v) || v < 0)) this.#report(`the dashes "${dash}"`);
        else if (lengths.some((v) => v > 0)) ops.push(`[${lengths.map((v) => num(v)).join(" ")}] 0 d`);
      }
    }
    const paint = flat && line ? (evenOdd ? "B*" : "B") : flat ? (evenOdd ? "f*" : "f") : "S";
    // An outline's width, ends and dashes, and any opacity, are this shape's alone.
    if (line || alpha) out.push("q", ...ops, `${path} ${paint}`, "Q");
    else out.push(...ops, `${path} ${paint}`);
  }

  // A blurred shape: a picture of how opaque the blur is, seen through its colour.
  #blurred(segments, box, fill, alpha, sigma, evenOdd, ctx) {
    const here = invert(ctx.toRoot);
    const seen = here ? overlap(grown(box, BLUR_REACH * sigma), moved(here, ctx.visible)) : null;
    if (!seen) return;
    const scale = blurScale(sigma);
    const x = Math.floor(seen[0]);
    const y = Math.floor(seen[1]);
    const width = Math.ceil((seen[2] - x) * scale);
    const height = Math.ceil((seen[3] - y) * scale);
    if (width * height > MAX_BLUR_PIXELS) {
      this.#report("a blurred shape too large to work out");
      return;
    }
    // The shape is cut to what the blur can reach of it: the picture shows a part of a page.
    const reach = Math.ceil(BLUR_REACH * sigma * scale);
    const grid = {
      x: x - reach / scale,
      y: y - reach / scale,
      width: width + 2 * reach,
      height: height + 2 * reach,
      scale,
    };
    // The blur is the slowest work of a picture, and depends on these alone: where the
    // pictures' work is done ahead (baked.mjs), its shade is found by them.
    const baked = this.#doc.baked;
    const asked = baked
      ? createHash("sha1")
          .update(JSON.stringify([segments, evenOdd, grid, sigma, fill, alpha]))
          .digest("hex")
      : null;
    let known = asked ? baked.blur(asked) : undefined;
    // A shade recorded and not seen here is taken from the baked work; one missing there too
    // is worked out again.
    if (known && !this.#shades.has(known) && !baked.shade(known)) known = undefined;
    const rgb = fill.slice(0, 3);
    let key;
    let bytes = null;
    if (known !== undefined) {
      if (known === null) return;
      key = known;
    } else {
      const soft = blur(coverage(segments, evenOdd, grid), grid.width, grid.height, sigma * scale);
      bytes = new Uint8Array(width * height);
      const strength = 255 * fill[3] * alpha;
      let any = false;
      for (let row = 0; row < height; row++) {
        for (let col = 0; col < width; col++) {
          const v = Math.round(strength * Math.min(1, soft[(row + reach) * grid.width + col + reach]));
          bytes[row * width + col] = v;
          any ||= v > 0;
        }
      }
      if (!any) {
        if (asked) baked.recordBlur(asked, null);
        return;
      }
      key = createHash("sha1")
        .update(`${rgb.join(",")}:${width}x${height}:`)
        .update(bytes)
        .digest("hex");
      if (asked) baked.recordBlur(asked, key);
    }
    let shade = this.#shades.get(key);
    if (!shade) {
      shade = this.#doc.shade(rgb, { width, height, alpha: bytes, key });
      this.#shades.set(key, shade);
    }
    const [w, h] = [width / scale, height / scale];
    ctx.out.push(
      `q ${num(w)} 0 0 ${num(-h)} ${num(x)} ${num(y + h)} cm /${ctx.out.resources.add("XObject", shade)} Do Q`,
    );
  }

  // ---- gradients ------------------------------------------------------------------------

  // A gradient with what it takes from the gradients it names: its attributes, and its
  // stops in order.
  #gradient(el, ctx) {
    const scope = ctx.scope;
    const chain = [];
    for (let g = el; g && chain.length < 8; ) {
      chain.push(g);
      const href = g.attribs.href ?? g.attribs["xlink:href"];
      g = href ? scope.ids.get(href.slice(1)) : null;
    }
    const attr = (name) => chain.find((g) => g.attribs[name] != null)?.attribs[name];
    const stopsOf = chain.find((g) => elements(g).some((c) => c.name === "stop"));
    const stops = [];
    for (const stop of stopsOf ? elements(stopsOf) : []) {
      if (stop.name !== "stop") continue;
      const { own } = this.#style(stop, {}, scope);
      const c = this.#paint(own["stop-color"] ?? "black", {}, ctx) ?? [0, 0, 0, 0];
      if (c.gradient) continue;
      const text = stop.attribs.offset ?? "0";
      const offset = Math.min(1, Math.max(0, text.endsWith("%") ? parseFloat(text) / 100 : parseFloat(text) || 0));
      const opacity = this.#length(own["stop-opacity"], 1);
      stops.push({ offset: Math.max(offset, stops.at(-1)?.offset ?? 0), rgb: c.slice(0, 3), a: c[3] * opacity });
    }
    return { attr, stops };
  }

  // A shape filled with a gradient: the shape as a clip, and the gradient drawn in it.
  #shaded(el, path, box, evenOdd, alpha, ctx) {
    const { attr, stops } = this.#gradient(el, ctx);
    if (stops.length === 0) return;
    const boxUnits = (attr("gradientUnits") ?? "objectBoundingBox") === "objectBoundingBox";
    const part = (name, fallback) => {
      const v = attr(name);
      if (v == null) return fallback;
      if (v.endsWith("%")) {
        if (!boxUnits) this.#report("a gradient placed by percentages of the picture");
        return parseFloat(v) / 100;
      }
      return parseFloat(v);
    };
    let matrix = boxUnits ? [box[2] - box[0], 0, 0, box[3] - box[1], box[0], box[1]] : IDENTITY;
    if (attr("gradientTransform")) matrix = concat(matrix, this.#transform(attr("gradientTransform")));
    const back = invert(matrix);
    if (!back) return;
    const radial = el.name === "radialGradient";
    const spread = attr("spreadMethod") ?? "pad";
    // The gradient drawn over a box of its own coordinates, into a stream: where it is
    // part transparent, how opaque it is at each place is a gradient too, of greys, which
    // the PDF reads as a mask.
    const drawn = (to, coords, inside) => {
      if (coords.some(Number.isNaN)) return;
      const shadingOf = (space, value) =>
        this.#doc.shading({
          ShadingType: radial ? 3 : 2,
          ColorSpace: space,
          Coords: coords.map((v) => num(v, 5)),
          Function: stitched(stops, value),
          Extend: [true, true],
        });
      if (stops.some((s) => s.a < 1)) {
        const mask = new Stream();
        const greys = shadingOf("/DeviceGray", (s) => [s.a]);
        mask.push(`/${mask.resources.add("Shading", greys)} sh`);
        const form = this.#doc.form(mask.text(), {
          bbox: grown(inside, 1).map((v) => num(v, 5)),
          resources: mask.resources,
          group: { isolated: true, colour: "/DeviceGray" },
        });
        const state = this.#doc.graphicsState({ SMask: { Type: "/Mask", S: "/Luminosity", G: ref(form.ref) } });
        to.push(`/${to.resources.add("ExtGState", state)} gs`);
      }
      const colours = shadingOf("/DeviceRGB", (s) => s.rgb);
      to.push(`/${to.resources.add("Shading", colours)} sh`);
    };
    const out = ctx.out;
    if (radial) {
      const [cx, cy, r] = [part("cx", 0.5), part("cy", 0.5), part("r", 0.5)];
      if (spread !== "pad") this.#report(`a radial gradient that is to ${spread}`);
      out.push("q", `${path} ${evenOdd ? "W*" : "W"} n`);
      if (matrix !== IDENTITY) out.push(matrixOps(matrix));
      out.push(...this.#alpha(out, alpha));
      drawn(out, [part("fx", cx), part("fy", cy), 0, cx, cy, r], moved(back, box));
      out.push("Q");
      return;
    }
    const [x1, y1, x2, y2] = [part("x1", 0), part("y1", 0), part("x2", 1), part("y2", 0)];
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (spread !== "repeat" || !(length > 0)) {
      if (spread !== "pad" && length > 0) this.#report(`a gradient that is to ${spread}`);
      out.push("q", `${path} ${evenOdd ? "W*" : "W"} n`);
      if (matrix !== IDENTITY) out.push(matrixOps(matrix));
      out.push(...this.#alpha(out, alpha));
      drawn(out, [x1, y1, x2, y2], moved(back, box));
      out.push("Q");
      return;
    }
    // A gradient that starts again where it ends is a pattern of the PDF: one turn of
    // the gradient as a tile, laid side by side along the gradient's line. A function
    // that held every turn would not do: a viewer reads a gradient's colours at a few
    // hundred places along it, whatever its length.
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const along = [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), x1, y1];
    const height = length * TILE_TURNS;
    const tile = new Stream();
    drawn(tile, [0, 0, length, 0], [0, 0, length, height]);
    if (tile.ops.length === 0) return;
    const pattern = this.#doc.pattern(tile.text(), {
      bbox: [0, 0, num(length, 5), num(height, 5)],
      xStep: length,
      yStep: height,
      // A pattern is placed in the coordinates of the form it is in, not in those of
      // the shape it fills.
      matrix: concat(ctx.toForm, concat(matrix, along)),
      resources: tile.resources,
    });
    out.push(
      "q",
      ...this.#alpha(out, alpha),
      `/Pattern cs /${out.resources.add("Pattern", pattern)} scn`,
      `${path} ${evenOdd ? "f*" : "f"}`,
      "Q",
    );
  }

  // ---- text -----------------------------------------------------------------------------

  #text(el, style, own, ctx) {
    const a = el.attribs;
    // A line's end or a tab in a text is a space: a text of SVG is one line.
    const text = el.children
      .map((c) => (c.type === "text" ? c.data : ""))
      .join("")
      .replace(/[\n\r\t]/g, " ");
    if (el.children.some((c) => c.type === "tag")) this.#report("a text that holds elements");
    // A text of spaces alone has nothing to draw, whatever its font.
    if (!text.trim()) return;
    const size = this.#length(style["font-size"], 16);
    const families = (style["font-family"] ?? "").split(",").map((f) => f.trim().replace(/^["']|["']$/g, ""));
    const fonts = families.map((f) => this.#font(ctx.scope, f)).filter(Boolean);
    const weight = style["font-weight"] ?? "normal";
    let bold = weight === "bold" || weight === "bolder" || Number(weight) >= 600;
    let slanted = /^(italic|oblique)/.test(style["font-style"] ?? "normal");
    if (fonts.length === 0) {
      // A text that asks for any face of a kind, as an icon's may, is set in the book's
      // own face of that kind, which has the weight and the slant itself where the book has them.
      const kind = families.map((f) => GENERIC[f.toLowerCase()]).find(Boolean);
      if (!kind) {
        this.#report("text in a font the picture does not hold");
        return;
      }
      const heavy = bold && this.#faces.has(kind, 700, false);
      const italic = slanted && this.#faces.has(kind, heavy ? 700 : 400, true);
      fonts.push(this.#faces.get(kind, heavy ? 700 : 400, italic));
      if (heavy) bold = false;
      if (italic) slanted = false;
    }
    // Each character goes to the first face that has it; the runs are shaped apart.
    const runs = [];
    for (const ch of text) {
      const cp = ch.codePointAt(0);
      let font = fonts.find((f) => f.cmap.has(cp));
      if (!font) {
        this.#report(
          `the character U+${cp.toString(16).toUpperCase().padStart(4, "0")}, which no face of its text has`,
        );
        font = fonts[0];
      }
      if (runs.at(-1)?.font === font) runs.at(-1).text += ch;
      else runs.push({ font, text: ch });
    }
    let natural = 0;
    let glyphs = 0;
    for (const run of runs) {
      run.shaped = run.font.shape(run.text);
      run.width = (run.shaped.width * size) / run.font.unitsPerEm;
      natural += run.width;
      glyphs += run.shaped.glyphs.length;
    }
    // The width the run had where the picture was taken: the gaps make up the difference.
    const meant = a.textLength == null ? null : this.#length(a.textLength);
    if (meant != null && (a.lengthAdjust ?? "spacing") !== "spacing")
      this.#report("a text fitted by stretching its glyphs");
    const gap = meant != null && glyphs > 1 ? (meant - natural) / (glyphs - 1) : 0;
    const total = natural + gap * (glyphs - 1);
    const anchor = style["text-anchor"] ?? "start";
    let x = this.#length(a.x) - (anchor === "middle" ? total / 2 : anchor === "end" ? total : 0);
    let y = this.#length(a.y);
    const first = runs[0].font;
    const perEm = size / first.unitsPerEm;
    const baseline = own["dominant-baseline"] ?? "auto";
    // "central" puts the middle of the face's height at y, as Chromium reads it.
    if (baseline === "central") y += ((first.ascent - first.descent) / 2) * perEm;
    else if (baseline === "middle") y += (first.xHeight / 2) * perEm;
    else if (baseline !== "auto" && baseline !== "alphabetic") this.#report(`the baseline "${baseline}"`);
    const box = [x, y - first.ascent * perEm, x + total, y + first.descent * perEm];
    if (!overlap(moved(ctx.toRoot, grown(box, size / 4)), ctx.visible)) return;

    const fill = this.#paint(style.fill ?? "black", style, ctx);
    if (fill?.gradient) this.#report("text filled with a gradient");
    if ((style.stroke ?? "none") !== "none") this.#report("text with an outline");
    if (!fill || fill.gradient) return;
    const alpha = fill[3] * ctx.alpha * this.#length(style["fill-opacity"], 1);
    if (alpha <= 0) return;
    const out = ctx.out;
    const colour = `${num(fill[0])} ${num(fill[1])} ${num(fill[2])}`;
    // A face thickened by the viewer is its outline drawn as well as filled. So is the
    // text of a shadow, whose soft edge is an outline half as strong as the text.
    const halo = ctx.halo ?? 0;
    const outline = (bold ? boldWidth(size) : 0) + 2 * halo;
    const scoped = alpha < 1 || outline > 0;
    if (scoped) out.push("q");
    out.push(...this.#alpha(out, alpha, halo ? alpha / 2 : alpha), "BT", `${colour} rg`);
    if (outline > 0) out.push(`${colour} RG ${num(outline)} w 1 j 2 Tr`);
    for (const run of runs) {
      // A font of the picture's own is drawn as the font its face's subsets share, its
      // glyphs numbered as that one's; a face of the book's is drawn as it is.
      const part = this.#parts.get(run.font);
      const font = this.#doc.font(part ? part.font : run.font);
      out.push(
        `/${out.resources.add("Font", font)} ${num(size)} Tf`,
        `1 0 ${slanted ? num(SLANT) : 0} -1 ${num(x)} ${num(y)} Tm`,
        `${shownText(font, size, part ? part.shaped(run.shaped) : run.shaped, gap)} TJ`,
      );
      x += run.width + gap * run.shaped.glyphs.length;
    }
    out.push("ET");
    if (scoped) out.push("Q");
  }

  // ---- pictures in the picture ----------------------------------------------------------

  #image(el, ctx) {
    const a = el.attribs;
    const [x, y] = [this.#length(a.x), this.#length(a.y)];
    const [w, h] = [this.#length(a.width), this.#length(a.height)];
    if (!(w > 0) || !(h > 0)) return;
    if (!overlap(moved(ctx.toRoot, [x, y, x + w, y + h]), ctx.visible)) return;
    if ((a.preserveAspectRatio ?? "none") !== "none") this.#report("a nested picture that keeps its own proportions");
    const href = a.href ?? a["xlink:href"] ?? "";
    const m = /^data:([^;,]*)((?:;[^;,]*)*),/.exec(href);
    if (!m) {
      this.#report("a nested picture that is a file of its own");
      return;
    }
    const body = href.slice(m[0].length);
    // A picture of no bytes shows nothing: the converter writes one for a canvas it could not read.
    if (!body) return;
    const bytes = () => (/;base64/.test(m[2]) ? Buffer.from(body, "base64") : Buffer.from(unescaped(body), "latin1"));
    const out = ctx.out;
    const draw = (item, flipped) => {
      out.push("q", ...this.#alpha(out, ctx.alpha));
      // A bitmap's rows go upwards from the bottom of its square; a form is drawn as it is.
      const matrix = flipped ? [w, 0, 0, -h, x, y + h] : [w, 0, 0, h, x, y];
      out.push(matrixOps(matrix), `/${out.resources.add("XObject", item)} Do`, "Q");
    };
    const key = `${createHash("sha1").update(href).digest("hex")}${ctx.map ? `:${ctx.map.key}` : ""}`;
    try {
      if (m[1] === "image/png" || m[1] === "image/gif") {
        draw(
          this.#doc.image(`bitmap:${key}`, () => {
            const pixels = m[1] === "image/png" ? readPng(bytes()) : readGif(bytes());
            if (ctx.map) mapPixels(pixels.rgba, ctx.map);
            return pixels;
          }),
          true,
        );
      } else if (m[1] === "image/jpeg") {
        if (ctx.map) this.#report("a JPEG under a filter that changes colours");
        draw(this.#doc.jpeg(`jpeg:${key}`, bytes), true);
      } else if (m[1] === "image/svg+xml") {
        const text = /;base64/.test(m[2]) ? bytes().toString("utf8") : unescaped(body);
        const form = this.#nested(text, key, ctx);
        if (form) draw(form, false);
      } else this.#report(`a nested picture of the kind ${m[1]}`);
    } catch (e) {
      this.#report(`a nested picture that cannot be drawn: ${e.message}`);
    }
  }

  // A picture nested as SVG, as a form whose box is the unit square. It is a document of
  // its own: nothing of the picture round it reaches its styles.
  #nested(text, key, ctx) {
    if (this.#nestedForms.has(key)) return this.#nestedForms.get(key);
    if (ctx.depth > MAX_DEPTH) return null;
    let scope = this.#nestedDocs.get(text);
    if (!scope) {
      scope = this.#scope(text, false);
      this.#nestedDocs.set(text, scope);
    }
    const root = scope.root;
    let view = words(root.attribs.viewBox).map(Number);
    if (view.length !== 4 || view.some(Number.isNaN)) {
      // With no viewBox the picture's own size is what is stretched over the square.
      const { own } = this.#style(root, {}, scope);
      view = [0, 0, this.#length(root.attribs.width ?? own.width), this.#length(root.attribs.height ?? own.height)];
    }
    const [vx, vy, vw, vh] = view;
    let form = null;
    if (vw > 0 && vh > 0) {
      const out = new Stream();
      const style = this.#style(root, {}, scope);
      this.#children(root, style.inherited, {
        scope,
        out,
        toRoot: IDENTITY,
        toForm: IDENTITY,
        visible: [vx, vy, vx + vw, vy + vh],
        alpha: 1,
        map: ctx.map,
        depth: ctx.depth + 1,
      });
      form = this.#doc.form(out.text(), {
        bbox: [vx, vy, vx + vw, vy + vh],
        matrix: [1 / vw, 0, 0, 1 / vh, -vx / vw, -vy / vh],
        resources: out.resources,
        group: { isolated: true },
      });
    } else this.#report("a nested picture with no size");
    this.#nestedForms.set(key, form);
    return form;
  }

  // An <svg> inside the picture: a window onto coordinates of its own.
  #window(el, style, own, ctx) {
    const a = el.attribs;
    const [x, y] = [this.#length(a.x), this.#length(a.y)];
    const view = words(a.viewBox).map(Number);
    const sized = view.length === 4 && !view.some(Number.isNaN);
    const w = a.width == null ? (sized ? view[2] : 0) : this.#length(a.width);
    const h = a.height == null ? (sized ? view[3] : 0) : this.#length(a.height);
    if (!(w > 0) || !(h > 0)) return;
    let matrix = [1, 0, 0, 1, x, y];
    if (sized && view[2] > 0 && view[3] > 0) {
      const [vx, vy, vw, vh] = view;
      const fit = /^(none|x(Min|Mid|Max)Y(Min|Mid|Max))(?:\s+(meet|slice))?$/.exec(a.preserveAspectRatio ?? "xMidYMid");
      if (!fit) this.#report(`the proportions "${a.preserveAspectRatio}"`);
      let [sx, sy] = [w / vw, h / vh];
      if (fit?.[1] !== "none") sx = sy = fit?.[4] === "slice" ? Math.max(sx, sy) : Math.min(sx, sy);
      const place = { Min: 0, Mid: 0.5, Max: 1 };
      const tx = x + (w - vw * sx) * (place[fit?.[2]] ?? 0.5) - vx * sx;
      const ty = y + (h - vh * sy) * (place[fit?.[3]] ?? 0.5) - vy * sy;
      matrix = [sx, 0, 0, sy, tx, ty];
    }
    const out = ctx.out;
    const mark = out.ops.length;
    out.push("q");
    let visible = ctx.visible;
    if ((own.overflow ?? "hidden") !== "visible") {
      visible = overlap(moved(ctx.toRoot, [x, y, x + w, y + h]), visible);
      if (!visible) {
        out.ops.length = mark;
        return;
      }
      out.push(`${num(x)} ${num(y)} ${num(w)} ${num(h)} re W n`);
    }
    out.push(matrixOps(matrix));
    const inner = out.ops.length;
    this.#children(el, style, {
      ...ctx,
      toRoot: concat(ctx.toRoot, matrix),
      toForm: concat(ctx.toForm, matrix),
      visible,
    });
    if (out.ops.length === inner) out.ops.length = mark;
    else out.push("Q");
  }

  // ---- clips, masks, filters ------------------------------------------------------------

  // A clip as the path that cuts, in the coordinates of the element it is on.
  #clip(el, ctx) {
    const { inherited, own } = this.#style(el, {}, ctx.scope);
    if (own["clip-path"]) this.#report("a clip that is itself clipped");
    if (el.attribs.clipPathUnits === "objectBoundingBox") this.#report("a clip placed by the box of what it clips");
    const paths = [];
    let box = null;
    let rule = null;
    for (let child of elements(el)) {
      let matrix = child.attribs.transform ? this.#transform(child.attribs.transform) : IDENTITY;
      const childStyle = this.#style(child, inherited, ctx.scope).inherited;
      if (child.name === "use") {
        const target = ctx.scope.ids.get((child.attribs.href ?? child.attribs["xlink:href"] ?? "").slice(1));
        if (!target) continue;
        if (target.attribs.transform) matrix = concat(matrix, this.#transform(target.attribs.transform));
        child = target;
      }
      let segments = this.#outline(child);
      if (!segments) {
        if (!SHAPES.has(child.name)) this.#report(`a clip that holds a ${child.name}`);
        continue;
      }
      if (matrix !== IDENTITY) segments = movedSegments(segments, matrix);
      const evenOdd = (childStyle["clip-rule"] ?? "nonzero") === "evenodd";
      if (rule !== null && rule !== evenOdd) this.#report("a clip whose shapes are cut by different rules");
      rule ??= evenOdd;
      paths.push(pathOps(segments));
      const b = boxOf(segments);
      box = box ? [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])] : b;
    }
    // A clip of nothing shows nothing.
    return box ? { ops: `${paths.join(" ")} ${rule ? "W*" : "W"} n`, box } : null;
  }

  // What an element's filter is: a function of colours, a blur, a shadow, or not read.
  #filter(value, scope) {
    const filter = this.#named(value, scope, "filter");
    if (!filter) return { unread: `the filter ${value}` };
    const steps = elements(filter);
    const names = steps.map((s) => s.name).join(" > ");
    if (names === "feGaussianBlur") {
      const sigma = words(steps[0].attribs.stdDeviation).map(Number);
      if (sigma.length > 1 && sigma[0] !== sigma[1]) return { unread: "a blur that differs across and down" };
      return sigma[0] > 0 ? { blur: sigma[0] } : {};
    }
    if (names === "feGaussianBlur > feOffset > feFlood > feComposite") {
      const [soft, offset, flood] = steps;
      const colour = colourOf(flood.attribs["flood-color"] ?? "black");
      if (!colour) return { unread: "a shadow of a colour not read" };
      colour[3] *= this.#length(flood.attribs["flood-opacity"], 1);
      return {
        shadow: {
          sigma: words(soft.attribs.stdDeviation).map(Number)[0] || 0,
          dx: this.#length(offset.attribs.dx),
          dy: this.#length(offset.attribs.dy),
          colour,
        },
      };
    }
    const colour = colourFilter(filter);
    return colour ? { colour } : { unread: `a filter of ${names}` };
  }

  #mask(el, ctx) {
    const a = el.attribs;
    const { inherited, own } = this.#style(el, {}, ctx.scope);
    if ((a.maskUnits ?? "objectBoundingBox") !== "userSpaceOnUse" || a.maskContentUnits === "objectBoundingBox") {
      this.#report("a mask placed by the box of what it masks");
      return null;
    }
    const box = [this.#length(a.x), this.#length(a.y), 0, 0];
    box[2] = box[0] + this.#length(a.width);
    box[3] = box[1] + this.#length(a.height);
    const out = new Stream();
    this.#children(el, inherited, { ...ctx, out, alpha: 1, toForm: IDENTITY });
    const form = this.#doc.form(out.text(), {
      bbox: box.map((v) => num(v)),
      resources: out.resources,
      group: { isolated: true },
    });
    const kind = own["mask-type"] === "alpha" ? "/Alpha" : "/Luminosity";
    return { state: this.#doc.graphicsState({ SMask: { Type: "/Mask", S: kind, G: ref(form.ref) } }), box };
  }

  // ---- elements -------------------------------------------------------------------------

  #children(el, style, ctx) {
    for (const child of elements(el)) this.#element(child, style, ctx);
  }

  // Whether an element is drawn in one go, so that opacity round it can be its own.
  #single(el, style, scope, depth = 0) {
    if (depth > MAX_DEPTH) return false;
    if (el.name === "text" || el.name === "image") return true;
    const mine = this.#style(el, style, scope);
    if (mine.own.mask || mine.own["mix-blend-mode"] || mine.own.filter) return false;
    if (SHAPES.has(el.name)) {
      const fill = el.name !== "line" && (mine.inherited.fill ?? "black") !== "none";
      const stroke = (mine.inherited.stroke ?? "none") !== "none";
      return !(fill && stroke);
    }
    if (el.name === "use") {
      const target = scope.ids.get((el.attribs.href ?? el.attribs["xlink:href"] ?? "").slice(1));
      return target ? this.#single(target, mine.inherited, scope, depth + 1) : true;
    }
    if (el.name === "g" || el.name === "a") {
      const drawn = elements(el).filter((c) => !NOT_DRAWN.has(c.name));
      return drawn.length === 0 || (drawn.length === 1 && this.#single(drawn[0], mine.inherited, scope, depth + 1));
    }
    return false;
  }

  #element(el, parentStyle, ctx) {
    const name = el.name;
    if (NOT_DRAWN.has(name)) return;
    if (ctx.depth > MAX_DEPTH) {
      this.#report("elements nested too deep to draw");
      return;
    }
    const { inherited: style, own } = this.#style(el, parentStyle, ctx.scope);
    if (own.display === "none") return;
    const opacity = Math.min(1, Math.max(0, this.#length(own.opacity, 1)));
    if (opacity === 0) return;

    const before = [];
    // `toRoot` leads to the picture's own coordinates, where what shows is known;
    // `toForm` to those of the form being written, where a pattern is placed.
    let { toRoot, toForm, visible, map } = ctx;
    if (el.attribs.transform && name !== "svg") {
      const matrix = this.#transform(el.attribs.transform);
      before.push(matrixOps(matrix));
      toRoot = concat(toRoot, matrix);
      toForm = concat(toForm, matrix);
    }
    if (own["clip-path"] && own["clip-path"] !== "none") {
      const clipEl = this.#named(own["clip-path"], ctx.scope, "clipPath");
      if (!clipEl) this.#report(`the clip ${own["clip-path"]}`);
      else {
        const clip = this.#clip(clipEl, ctx);
        visible = clip && overlap(moved(toRoot, clip.box), visible);
        if (!visible) return;
        before.push(clip.ops);
      }
    }
    let blurSigma = 0;
    let halo = ctx.halo;
    if (own.filter && own.filter !== "none") {
      const filter = this.#filter(own.filter, ctx.scope);
      if (filter.unread) this.#report(filter.unread);
      // A shadow's filter leaves only the shadow of what it is on. A shadow blurred by
      // no more than SHARP_SHADOW is what it is on, in the shadow's colour, with a soft
      // edge round its text; a softer one is left out, since nothing here works out the
      // blur of text and pictures.
      if (filter.shadow) {
        const { sigma, dx, dy, colour } = filter.shadow;
        if (sigma > SHARP_SHADOW) return;
        const shape = {
          key: `shadow ${colour.join(" ")}`,
          apply: (c) => [colour[0], colour[1], colour[2], c[3] * colour[3]],
        };
        map = chained(shape, map);
        halo = sigma;
        if (dx || dy) {
          const matrix = [1, 0, 0, 1, dx, dy];
          before.push(matrixOps(matrix));
          toRoot = concat(toRoot, matrix);
          toForm = concat(toForm, matrix);
        }
      }
      if (filter.colour) map = chained(filter.colour, map);
      if (filter.blur) {
        if (!SHAPES.has(name)) {
          this.#report(`a blurred ${name}, drawn sharp`);
        } else blurSigma = filter.blur;
      }
    }
    const blend = own["mix-blend-mode"] && own["mix-blend-mode"] !== "normal" ? own["mix-blend-mode"] : null;
    const BLENDS = { "hard-light": "/HardLight", multiply: "/Multiply", screen: "/Screen", overlay: "/Overlay" };
    if (blend && !BLENDS[blend]) this.#report(`the blend "${blend}"`);
    const maskEl = own.mask && own.mask !== "none" ? this.#named(own.mask, ctx.scope, "mask") : null;
    if (own.mask && own.mask !== "none" && !maskEl) this.#report(`the mask ${own.mask}`);

    const inner = { ...ctx, toRoot, toForm, visible, map, halo, depth: ctx.depth + 1 };
    const content = (to) => {
      if (name === "g" || name === "a") this.#children(el, style, to);
      else if (name === "svg") this.#window(el, style, own, to);
      else if (name === "use") this.#use(el, style, to);
      else if (name === "image") this.#image(el, to);
      else if (name === "text") this.#text(el, style, own, to);
      else if (SHAPES.has(name)) this.#shape(el, style, to, blurSigma);
      else this.#report(`a ${name} element`);
    };
    const out = ctx.out;
    const grouped = maskEl || (blend && BLENDS[blend]) || (opacity < 1 && !this.#single(el, parentStyle, ctx.scope));
    if (!grouped) {
      const mark = out.ops.length;
      if (before.length) out.push("q", ...before);
      const start = out.ops.length;
      content({ ...inner, alpha: ctx.alpha * opacity });
      if (out.ops.length === start) out.ops.length = mark;
      else if (before.length) out.push("Q");
      return;
    }
    // Composed as one: the element's content is a form, drawn part transparent, blended
    // or through a mask.
    const here = invert(toRoot);
    if (!here) return;
    const sub = new Stream();
    content({ ...inner, out: sub, alpha: 1, toForm: IDENTITY });
    if (sub.ops.length === 0) return;
    const mask = maskEl ? this.#mask(maskEl, { ...inner, out: sub }) : null;
    const form = this.#doc.form(sub.text(), {
      bbox: grown(moved(here, visible), 1).map((v) => num(v)),
      resources: sub.resources,
      group: { isolated: true },
    });
    out.push("q", ...before);
    if (mask) out.push(`/${out.resources.add("ExtGState", mask.state)} gs`);
    const entries = {};
    if (ctx.alpha * opacity < 1) entries.ca = num(ctx.alpha * opacity);
    if (blend && BLENDS[blend]) entries.BM = BLENDS[blend];
    if (Object.keys(entries).length)
      out.push(`/${out.resources.add("ExtGState", this.#doc.graphicsState(entries))} gs`);
    out.push(`/${out.resources.add("XObject", form)} Do`, "Q");
  }

  #use(el, style, ctx) {
    const a = el.attribs;
    const target = ctx.scope.ids.get((a.href ?? a["xlink:href"] ?? "").slice(1));
    if (!target) {
      this.#report("a use of nothing");
      return;
    }
    const [x, y] = [this.#length(a.x), this.#length(a.y)];
    const out = ctx.out;
    const mark = out.ops.length;
    let to = ctx;
    if (x || y) {
      out.push("q", matrixOps([1, 0, 0, 1, x, y]));
      const matrix = [1, 0, 0, 1, x, y];
      to = { ...ctx, toRoot: concat(ctx.toRoot, matrix), toForm: concat(ctx.toForm, matrix) };
    }
    const start = out.ops.length;
    if (target.name === "symbol") {
      if (target.attribs.viewBox && (a.width || a.height)) this.#report("a symbol drawn at a size of its own");
      this.#children(target, this.#style(target, style, ctx.scope).inherited, to);
    } else if (NOT_DRAWN.has(target.name)) this.#report(`a use of a ${target.name}`);
    else this.#element(target, style, to);
    if (out.ops.length === start) out.ops.length = mark;
    else if (x || y) out.push("Q");
  }
}

// The text of a picture written into an address with only some characters escaped.
function unescaped(body) {
  try {
    return decodeURIComponent(body);
  } catch {
    // A percent sign that escapes nothing (a width of 100%) stands for itself.
    try {
      return decodeURIComponent(body.replace(/%(?![0-9a-fA-F]{2})/g, "%25"));
    } catch {
      return body;
    }
  }
}

// A gradient's stops as a PDF function of how far along the gradient a place is, from 0
// to 1: straight lines between the stops. `value` gives the numbers of a stop.
function stitched(stops, value) {
  const all = [...stops];
  if (all[0].offset > 0) all.unshift({ ...all[0], offset: 0 });
  if (all.at(-1).offset < 1) all.push({ ...all.at(-1), offset: 1 });
  const pieces = [];
  for (let i = 0; i + 1 < all.length; i++) {
    if (all[i + 1].offset <= all[i].offset) continue;
    pieces.push({ from: all[i].offset, to: all[i + 1].offset, c0: value(all[i]), c1: value(all[i + 1]) });
  }
  if (pieces.length === 0) pieces.push({ from: 0, to: 1, c0: value(all.at(-1)), c1: value(all.at(-1)) });
  const line = (p) => ({
    FunctionType: 2,
    Domain: [0, 1],
    C0: p.c0.map((v) => num(v, 4)),
    C1: p.c1.map((v) => num(v, 4)),
    N: 1,
  });
  if (pieces.length === 1) return line(pieces[0]);
  return {
    FunctionType: 3,
    Domain: [0, 1],
    Functions: pieces.map(line),
    Bounds: pieces.slice(0, -1).map((p) => num(p.to, 6)),
    Encode: pieces.flatMap(() => [0, 1]),
  };
}
