// Syntax-highlight theme loader. Takes the site's colours, which a module the
// site names reads from its theme files, and derives a palette of classes,
// and emits both the renderer's scope -> class lookup and the matching
// CSS stylesheet. Phase 3's highlight.mjs consumes classForScope to
// translate Shiki's per-token scope chains to palette class names;
// the same palette drives the build-time-generated stylesheet (outputs.mjs, highlightCssRel)
// that styles those classes in light and dark mode.
//
// _config.yml's `highlight:` names the two, relative to the project root; a site
// that names neither gets no colours:
//
//   themes: plugins/twinbasic/themes                the folder of its theme files
//   theme_reader: plugins/twinbasic/ide-theme.mjs   what reads them
//
// The reader default-exports `async (dir) => theme`, `dir` the folder, absolute:
//
//   name     whose colours they are, for the stylesheet's heading
//   files    the names of the files it read, for the same
//   scopes   [[scope, kind]]: a TextMate scope, which stands for the scopes below
//            it too, and the kind of code it is; the first that matches decides
//   light, dark   Map: each kind's CSS properties, of PROPS below

import path from "node:path";
import { pathToFileURL } from "node:url";
import { PROJECT_ROOT } from "./project-root.mjs";

// A site with no themes: no token has a class, and there is no stylesheet.
const NO_THEME = Object.freeze({
  classForScope: () => null,
  css: "",
  lightPalette: Object.freeze({}),
});

// The properties a class's rule may have, in the order it gives them.
const PROPS = ["color", "font-style", "font-weight", "text-decoration"];

// WCAG 1.4.3 contrast clamp.
//
// A site's theme files may be another program's, as the twinBASIC IDE's are,
// where several token colours fall below the 4.5:1 body-text threshold against
// the code-block background. Rather than edit them -- they should keep matching
// that program -- the emit step nudges only the failing colours,
// moving lightness away from the background until the ratio is met. Hue and
// saturation are preserved, so a clamped token still reads as the same colour.
const MIN_CONTRAST = 4.5;

// Code-block backgrounds the emitted rules sit on. Light is
// $code-background-color ($grey-lt-000); dark is the `.language-tb` override
// in themes/docs/sass/docs/docs.scss.
const CODE_BG = { light: "#f5f6fa", dark: "#212121" };

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function parseHex(value) {
  const m = HEX_RE.exec(value.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function toHex(rgb) {
  const c = (n) =>
    Math.round(Math.min(255, Math.max(0, n)))
      .toString(16)
      .padStart(2, "0");
  return "#" + c(rgb[0]) + c(rgb[1]) + c(rgb[2]);
}

function relativeLuminance([r, g, b]) {
  const lin = (v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function rgbToHsl([r, g, b]) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return [h, sat, l];
}

function hslToRgb([h, sat, l]) {
  if (sat === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat;
  const pp = 2 * l - q;
  const channel = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return pp + (q - pp) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return pp + (q - pp) * (2 / 3 - t) * 6;
    return pp;
  };
  return [channel(h + 1 / 3) * 255, channel(h) * 255, channel(h - 1 / 3) * 255];
}

// Returns { value, note }. `note` is empty when nothing was needed, and
// otherwise says what happened -- including the two cases where the clamp
// cannot do its job: a value that is not a plain hex literal (so the ratio
// cannot be computed at all) and one that does not reach the threshold even
// at pure black or white. Neither is reachable with the twinBASIC IDE's
// themes, and returning the colour unchanged with no warning and nothing in
// the emitted CSS would let a below-threshold token look exactly like a
// passing one.
function clampContrast(value, bgHex) {
  const fg = parseHex(value);
  const bg = parseHex(bgHex);
  if (!fg || !bg) {
    console.warn(
      `highlight-theme: cannot check contrast of "${value}" on ${bgHex} -- ` +
        `not a plain hex literal; emitting it unchanged`,
    );
    return { value, note: ` -- NOT CONTRAST-CHECKED (${value} is not a plain hex literal)` };
  }
  if (contrastRatio(fg, bg) >= MIN_CONTRAST) return { value, note: "" };

  const [h, sat, l0] = rgbToHsl(fg);
  // Move away from the background: darken on a light ground, lighten on a
  // dark one. 1/255 steps are finer than any perceptible colour change.
  const darken = relativeLuminance(bg) > relativeLuminance(fg);
  const step = darken ? -1 / 255 : 1 / 255;
  for (let l = l0 + step; l >= 0 && l <= 1; l += step) {
    // Measure the rounded hex, not the float triple -- rounding can drop a
    // candidate that measured just over the threshold back under it.
    const candidate = toHex(hslToRgb([h, sat, l]));
    if (contrastRatio(parseHex(candidate), bg) >= MIN_CONTRAST) {
      return { value: candidate, note: ` -- ${value} raised to ${MIN_CONTRAST}:1 on ${bg}` };
    }
  }
  const got = contrastRatio(fg, bg).toFixed(2);
  console.warn(
    `highlight-theme: ${value} on ${bgHex} is ${got}:1 and cannot reach ` +
      `${MIN_CONTRAST}:1 at any lightness with this hue -- emitting it unchanged`,
  );
  return { value, note: ` -- ${got}:1 on ${bg}, BELOW ${MIN_CONTRAST}:1 (unreachable at this hue)` };
}

function propsKey(props) {
  // `~` sorts after every property's name, so a kind a theme lacks comes last.
  if (!props) return "~";
  return PROPS.map((k) => `${k}=${props[k] || ""}`).join("|");
}

/**
 * The site's theme, or no theme when it names none.
 *
 * @param {{ themes?: string, theme_reader?: string } | null | undefined} highlight
 *   _config.yml's `highlight:`
 * @param {string} [root] the folder its paths are relative to
 */
export async function loadHighlightTheme(highlight, root = PROJECT_ROOT) {
  const { themes, theme_reader: reader } = highlight ?? {};
  if (!themes && !reader) return NO_THEME;
  if (!themes || !reader) {
    throw new Error("_config.yml: highlight: themes and theme_reader are given together, or neither is");
  }
  const themesDir = path.resolve(root, themes);
  const { default: read } = await import(pathToFileURL(path.resolve(root, reader)).href);
  if (typeof read !== "function") throw new Error(`highlight.theme_reader ${reader}: it default-exports no function`);
  const { name, files, scopes: scopeKinds, light, dark } = await read(themesDir);

  // Deduped list of the kinds the renderer can land on.
  const referenced = [];
  const seen = new Set();
  for (const [, sym] of scopeKinds) {
    if (seen.has(sym)) continue;
    seen.add(sym);
    referenced.push(sym);
  }

  // Group kinds by their (light props, dark props) tuple so any two
  // kinds that share BOTH palettes' properties collapse to one
  // class. The grouping key is a deterministic string suitable for
  // sort -- the assigned classId stays stable across builds because
  // the sort key is property-derived, not insertion-order-derived.
  const symbolTuple = new Map();
  for (const sym of referenced) {
    symbolTuple.set(sym, propsKey(light.get(sym)) + "##" + propsKey(dark.get(sym)));
  }
  const uniqueTuples = [...new Set(symbolTuple.values())].sort();
  const tupleToClass = new Map(uniqueTuples.map((t, i) => [t, `c${i + 1}`]));

  const symbolToClass = new Map();
  for (const sym of referenced) {
    symbolToClass.set(sym, tupleToClass.get(symbolTuple.get(sym)));
  }

  // Representative kind per class -- any one in the group works
  // since group members share both palettes' properties.
  const classToSample = new Map();
  for (const sym of referenced) {
    const cls = symbolToClass.get(sym);
    if (!classToSample.has(cls)) classToSample.set(cls, sym);
  }
  // For human-readable rule comments: list every kind in each group.
  const classToSymbols = new Map();
  for (const sym of referenced) {
    const cls = symbolToClass.get(sym);
    if (!classToSymbols.has(cls)) classToSymbols.set(cls, []);
    classToSymbols.get(cls).push(sym);
  }

  const scopeToClass = scopeKinds.map(([scope, sym]) => [scope, symbolToClass.get(sym)]);

  // The class of a token, from its chain of scopes: the innermost scope that
  // `scopes` names decides.
  function classForScope(scopes) {
    for (let i = scopes.length - 1; i >= 0; i--) {
      const scope = scopes[i];
      for (const [prefix, cls] of scopeToClass) {
        if (scope === prefix || scope.startsWith(prefix + ".")) return cls;
      }
    }
    return null;
  }

  // CSS emit. One rule per (palette, classId). The dark palette is emitted
  // under both `@media (prefers-color-scheme: dark) html:not([data-theme="light"])`
  // (the no-JS system default) and `html[data-theme="dark"]` (an explicit toggle
  // choice), so the syntax highlight flips in lockstep with the rest of the page.
  const orderedClasses = uniqueTuples.map((t) => tupleToClass.get(t));
  const symbolListComment = (cls) => classToSymbols.get(cls).join(", ");

  const renderRule = (selector, props, comment, bg) => {
    if (!props) return "";
    const lines = [];
    let note = "";
    for (const k of PROPS) {
      if (!props[k]) continue;
      let value = props[k];
      if (k === "color") {
        const clamped = clampContrast(value, bg);
        value = clamped.value;
        note = clamped.note;
      }
      lines.push(`  ${k}: ${value};`);
    }
    if (lines.length === 0) return "";
    const c = comment ? `  /* ${comment}${note} */` : "";
    return `${selector} {${c}\n${lines.join("\n")}\n}\n`;
  };

  // One palette's rules, one class at a time -- shared by the light pass
  // and the two dark passes below, which differ only in the selector
  // template and which palette / background they read.
  const renderPalette = (selectorFor, palette, bg) => {
    let out = "";
    for (const cls of orderedClasses) {
      const sym = classToSample.get(cls);
      out += renderRule(selectorFor(cls), palette.get(sym), symbolListComment(cls), bg);
    }
    return out;
  };

  const shownDir = path.relative(root, themesDir).replaceAll(path.sep, "/");
  let css =
    `/* ${name} syntax-highlight palette. Generated from\n` +
    `   ${files.map((file) => `${shownDir}/${file}`).join(" + ")} by\n` +
    "   builder/highlight-theme.mjs. Do not hand-edit; regenerate by\n" +
    "   running the build. */\n\n" +
    "/* Light palette (root). */\n";
  css += renderPalette((cls) => `.highlight .${cls}`, light, CODE_BG.light);

  // Dark palette, emitted under both the no-JS system default
  // (prefers-color-scheme, unless the toggle forced light) and an explicit
  // [data-theme="dark"] choice -- mirroring builder/themes/docs/sass/docs/_theme.scss.
  css += "\n/* Dark palette (system default via prefers-color-scheme). */\n";
  const darkSystem = renderPalette((cls) => `html:not([data-theme="light"]) .highlight .${cls}`, dark, CODE_BG.dark);
  if (darkSystem) {
    css += `@media (prefers-color-scheme: dark) {\n${darkSystem}}\n`;
  }
  css += "\n/* Dark palette (explicit [data-theme=dark] override). */\n";
  css += renderPalette((cls) => `html[data-theme="dark"] .highlight .${cls}`, dark, CODE_BG.dark);

  // The light palette as data, for the book's typesetter, which reads no CSS: each class
  // with the properties its rule has above, the colour as the rule gives it.
  const lightPalette = {};
  for (const cls of orderedClasses) {
    const props = light.get(classToSample.get(cls));
    if (!props) continue;
    const entry = {};
    for (const k of PROPS) {
      if (props[k]) entry[k] = k === "color" ? clampContrast(props[k], CODE_BG.light).value : props[k];
    }
    lightPalette[cls] = entry;
  }

  return { classForScope, css, lightPalette };
}
