// The book's design, as one table: the page, the faces and sizes of each kind of text, the
// space around each kind of block, and the colours. The layout reads this and no
// stylesheet. Every length is in points, except where a comment says it is a part of the
// text's size.
//
// It began as what docs/assets/css/print.css gave the book Chromium made, and is the
// place to change the book's look: nothing in the layout holds a size or a colour of
// its own.

const mm = (v) => (v * 72) / 25.4;

/** A colour as the PDF writer takes it, [r, g, b] each from 0 to 1, from "#rrggbb". */
export function rgb(hex) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) throw new Error(`"${hex}" is not a colour written #rrggbb`);
  return [m[1], m[2], m[3]].map((h) => parseInt(h, 16) / 255);
}

export const SERIF = "Source Serif 4";
export const SANS = "Inter";
export const MONO = "Cascadia Mono";

const INK = rgb("#1a1a1a");
const BODY_SIZE = 10.5;
const em = (n, size = BODY_SIZE) => n * size;

// A heading's look. `before` and `after` are the space around it; `rule` is a line under it.
const heading = (size, weight, before, after, more = {}) => ({
  size,
  weight,
  before: em(before, size),
  after: em(after, size),
  ...more,
});

export const STYLE = {
  // A4, with the margins the text keeps clear of.
  page: { width: 595.276, height: 841.89, top: mm(18), right: mm(18), bottom: mm(18), left: mm(18) },

  // The families tried, in order, for a character the text's own family lacks.
  fallback: [SERIF, SANS, MONO],

  // The characters no face has that a page shows on purpose: Authoring Pages prints them
  // as examples of such characters. Each is drawn as the font's mark for a missing glyph,
  // which is what the page says of them, and is not reported. Any other is.
  missing: ["\u{2714}", "\u{22EE}"],

  // The pictures whose text a PDF cannot hold as the picture means, accepted as they are
  // drawn (owner, 2026-12-23), each by the address the book gives it: "colours" where
  // the text is in a font whose glyphs have colours, which is drawn in the text's one
  // colour, and "variable" where it is in a variable font, which is drawn as the font is
  // by default. The same in any other picture is reported.
  acceptedPictures: {
    "Features/Images/IDE-FeatureMap.light.svg": ["colours"],
    "IDE/Code/Images/Hints.light.svg": ["colours"],
    "IDE/Code/Images/Object_Browser.light.svg": ["colours"],
    "IDE/Debugging/Images/Breakpoint_Glyphs.light.svg": ["colours"],
    "IDE/Debugging/Images/Console_Menu.light.svg": ["colours"],
    "IDE/Debugging/Images/Console_Run.light.svg": ["colours"],
    "IDE/Debugging/Images/Paused_Line.light.svg": ["colours"],
    "IDE/Debugging/Images/Paused_Panels.light.svg": ["colours"],
    "IDE/Debugging/Images/Variables_Edit.light.svg": ["colours"],
    "IDE/Debugging/Images/Variables_Tooltip.light.svg": ["colours"],
    "IDE/Menu/Images/Menu_Window_KeyboardShortcuts_ManageKeyboardShortcuts.light.svg": ["colours"],
    "IDE/Menu/Images/Menu_Window_KeyboardShortcuts_ManageKeyboardShortcuts_1.light.svg": ["colours"],
    "Miscellaneous/Images/94490c87-fafe-4d5b-ae39-d3cedba1c21d.svg": ["variable"],
  },

  body: { family: SERIF, weight: 400, italic: false, size: BODY_SIZE, leading: 1.45, colour: INK },
  strongWeight: 700,
  link: rgb("#1d4ed8"),

  // Code and keys in a line of text: a tinted box with a hairline round it. `scale`,
  // `pad`, `top` and `bottom` are parts of the size of the text the code stands in;
  // `top` and `bottom` are how far the box reaches above and below the baseline.
  chip: {
    family: MONO,
    scale: 0.9,
    pad: 0.2,
    top: 0.8,
    bottom: 0.25,
    fill: rgb("#f4f4f6"),
    border: rgb("#e0e0e4"),
    borderWidth: 0.5,
    radius: 2,
  },

  // Superscript and subscript: `scale` and the rise of the baseline, parts of the text's size.
  raised: { scale: 0.75, sup: 0.36, sub: -0.16 },

  // The running head and the page number. `head` and `foot` are the distances of their
  // baselines from the top and the bottom edge of the page.
  furniture: {
    family: SANS,
    weight: 400,
    italic: false,
    size: 9,
    leading: 1.2,
    colour: rgb("#555555"),
    head: mm(9) + 3,
    foot: mm(9) - 3,
    separator: " - ",
  },

  // A section that goes on from the one before it, on the same page: the space `before`
  // its first row, and the `room` the page must still have below that space, without
  // which the section begins the next page.
  section: { before: em(2.4), room: mm(30) },

  paragraph: { space: em(0.6) },

  heading: {
    family: SANS,
    leading: 1.25,
    colour: rgb("#111111"),
    // A page's own title, and the title of a page that is a chapter's sub-page.
    title: heading(24, 700, 0, 0.5),
    subTitle: heading(20, 700, 0, 0.5),
    // The headings under the title, by how deep they are. The deepest look serves any deeper.
    ranks: [
      heading(18, 700, 1, 0.3, { rule: { colour: rgb("#bbbbbb"), width: 0.5, gap: em(0.2, 18) } }),
      heading(14, 600, 1, 0.3),
      heading(12, 600, 1, 0.3),
      heading(11, 600, 1, 0.3),
      heading(10.5, 600, 1, 0.3, { colour: rgb("#444444") }),
    ],
  },

  // `indent` is how far an item's text stands in from the list's left edge, and `gap` the
  // space between a marker and the text. `bullets` are the markers by depth of nesting.
  list: {
    space: em(0.5),
    item: em(0.15),
    indent: em(1.8),
    gap: em(0.5),
    bullets: ["\u{2022}", "\u{25E6}", "\u{25AA}"],
  },

  definitions: {
    space: em(0.6),
    termWeight: 600,
    termBefore: em(0.4),
    indent: em(1.8),
    before: em(0.1),
    after: em(0.4),
  },

  code: {
    family: MONO,
    size: 9,
    leading: 1.4,
    colour: INK,
    space: em(0.6, 9),
    padX: em(0.8, 9),
    padY: em(0.6, 9),
    fill: rgb("#f6f8fa"),
    radius: 3,
    // A tab goes to the next column that is a multiple of this.
    tab: 3,
    // A line too long for the block goes on in further lines, each begun where the line's
    // own text begins by a hooked arrow, with the space `gap` after it. `mark` is the
    // arrow as the data of an SVG path, in a square of one unit whose foot is the text's
    // baseline. It is drawn `size` wide, as a line `stroke` thick, both parts of the
    // code's size, in `colour`. It is a shape and no text, so that code copied out of the
    // book has nothing added to it. The line's own indent counts for no more than `most`
    // of the block's width.
    wrap: {
      mark: "M0.42 0.3H0.3C0.16 0.3 0.06 0.39 0.06 0.51S0.16 0.72 0.3 0.72H0.92M0.71 0.5L0.93 0.72L0.71 0.94",
      size: 1,
      stroke: 0.085,
      colour: rgb("#8a8a8a"),
      gap: em(0.4, 9),
      most: 0.5,
    },
  },

  quote: {
    space: em(0.6),
    padY: em(0.2),
    indent: em(0.8),
    colour: rgb("#444444"),
    rule: { colour: rgb("#bbbbbb"), width: 2 },
  },

  alert: {
    space: em(0.8),
    padTop: em(0.4),
    padBottom: em(0.5),
    padX: em(0.8),
    fill: rgb("#f6f8fa"),
    ruleWidth: 3,
    titleWeight: 700,
    titleAfter: em(0.3),
    icon: 11,
    iconGap: em(0.3),
    // The label beside a callout's title: a pill, its sizes parts of the title's.
    label: { scale: 0.8, weight: 500, padX: 0.35, gap: 0.5, borderWidth: 0.5 },
    kinds: {
      note: rgb("#0969da"),
      important: rgb("#8250df"),
      warning: rgb("#bf8700"),
      caution: rgb("#cf222e"),
      tip: rgb("#1a7f37"),
    },
  },

  rule: { space: em(0.8), colour: rgb("#bbbbbb"), width: 0.5 },

  // A table is as wide as its column. `scale` is its text's size as a part of the size of
  // the text round it; `padX` and `padY` are the space inside a cell.
  table: {
    scale: 0.95,
    space: em(0.8, 0.95 * BODY_SIZE),
    padX: em(0.5, 0.95 * BODY_SIZE),
    padY: em(0.3, 0.95 * BODY_SIZE),
    border: 0.5,
    borderColour: rgb("#cccccc"),
    headFill: rgb("#f4f4f6"),
    headWeight: 600,
  },

  // A picture is shown at the size the website shows it, a CSS pixel being 0.75pt, and
  // smaller where the column or the page is.
  // A diagram is drawn at `zoom` of its size, which makes its labels, 12pt as Graphviz
  // sets them, the size of the text round it; its text is in `family`.
  figure: { space: em(0.6), zoom: BODY_SIZE / 12, family: SANS, bold: 700 },

  // What an add-in adds to the IDE: a tinted box with a title.
  addin: {
    space: em(0.8),
    padTop: em(0.4),
    padBottom: em(0.5),
    padX: em(0.8),
    fill: rgb("#f3f3f3"),
    radius: 3,
    titleWeight: 700,
    titleAfter: em(0.3),
  },

  // The line that, on the website, unfolds what follows it.
  summary: { weight: 600, before: em(0.8), after: em(0.2) },

  // The pages that hold a title and little else, their lines centred. `top` is the space
  // above the first line; each line is a text style with the space `after` it.
  titlePage: {
    top: mm(60),
    title: {
      family: SANS,
      weight: 700,
      italic: false,
      size: 36,
      leading: 1.1,
      colour: rgb("#111111"),
      after: em(0.4, 36),
    },
    subtitle: { family: SERIF, weight: 400, italic: true, size: 16, leading: 1.45, colour: rgb("#444444"), after: 0 },
    // The lines at the foot of the title page, and the space between the subtitle and them.
    footerTop: mm(130),
    footer: {
      family: SERIF,
      weight: 400,
      italic: false,
      size: 9,
      leading: 1.45,
      colour: rgb("#555555"),
      after: em(0.6, 9),
    },
  },
  part: {
    top: 168,
    number: {
      family: SERIF,
      weight: 600,
      italic: false,
      size: 14,
      leading: 1.45,
      colour: rgb("#555555"),
      spacing: em(0.2, 14),
      upper: true,
      after: em(1.2, 14),
    },
    title: {
      family: SANS,
      weight: 700,
      italic: false,
      size: 32,
      leading: 1.15,
      colour: rgb("#111111"),
      after: em(0.4, 32),
    },
    subtitle: { family: SERIF, weight: 400, italic: true, size: 14, leading: 1.45, colour: rgb("#444444"), after: 0 },
  },
  chapter: {
    top: 144,
    title: {
      family: SANS,
      weight: 700,
      italic: false,
      size: 24,
      leading: 1.2,
      colour: rgb("#111111"),
      after: em(0.5, 24),
    },
    subtitle: { family: SERIF, weight: 400, italic: true, size: 13, leading: 1.45, colour: rgb("#444444"), after: 0 },
    // A subtitle is set no wider than this.
    subtitleWidth: em(28, 13),
  },
};

/**
 * The colours of syntax classes, from the light palette that builder/highlight-theme.mjs
 * gives: an array indexed by a class's number (c1 is at 1). A class that sets anything
 * but a colour is refused, since the layout draws code in one weight and upright.
 *
 * @param {Record<string, Record<string, string>>} lightPalette
 * @returns {number[][]}
 */
export function syntaxColours(lightPalette) {
  const colours = [];
  for (const [cls, props] of Object.entries(lightPalette)) {
    const n = Number(/^c(\d+)$/.exec(cls)?.[1]);
    if (!n) throw new Error(`"${cls}" is not the name of a syntax class`);
    for (const [prop, value] of Object.entries(props)) {
      if (prop === "color") colours[n] = rgb(value);
      else if (value !== "normal" && value !== "none")
        throw new Error(`the syntax class ${cls} sets ${prop}: ${value}, and the book's code is drawn in colour only`);
    }
  }
  return colours;
}
