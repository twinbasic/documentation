// A block's inline content as lines: the text shaped in the book's fonts, cut where a
// line may end, and set greedily into lines of a given width. The book is neither
// justified nor hyphenated, so a line is as long as its words are.
//
// It is done in two steps, since a table needs the first without the second to find how
// wide its columns are:
//
//   prepare(inlines, base)  -> elements: words, the spaces between them, forced breaks
//   breakLines(elements, base, width) -> lines
//
// A line of code is prepared by prepareCode, which keeps its white space: such a line
// ends only after white space, or where a word wider than the line is cut. indentOf
// gives the width of the white space it begins with.
//
// A word is what stays on one line: boxes with no place between them where a line may
// end. A box is a run of glyphs in one font, or code in its tinted box (a "chip"), or a
// picture. A line may end at a space, after a hyphen or a dash between letters, and
// after a slash before a letter. A word wider than a whole line is cut wherever the line
// is full, since nothing may reach outside the text's column.
//
// A line (the result) is plain data, placed from its own top left corner:
//
//   { width, height, baseline, texts, rects, links, anchors, images }
//   text    { seg, from, to, x, y, link }    glyphs from..to of a shaped run, baseline
//                                           at y; link where it is a link's text
//   seg     { font, size, colour, spacing, glyphs, advances, chars }
//   rect    { x, y, width, height, fill, stroke, strokeWidth, radius }
//   link    { x, y, width, height, link }     link is { uri, text } or { to: an id, text }:
//                                           one object for a link, on every line it is on
//   anchor  an id that a link may go to
//   image   { x, y, width, height, src, alt, link }   a picture in a line of text: `alt`
//                                           says what it shows, and is "" where it shows nothing to say

const EPS = 0.001;
const LETTER = /\p{L}/u;
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
const HYPHEN = "-";
const EN_DASH = "\u{2013}";
const EM_DASH = "\u{2014}";
// A CSS pixel, the unit a picture's size is given in.
const PX = 0.75;

// Whether a line may end after glyph i of a shaped run.
function breaksAfter(chars, i) {
  if (i === 0 || i + 1 >= chars.length) return false;
  const ch = chars[i];
  const next = chars[i + 1];
  if (ch === HYPHEN || ch === EN_DASH) return LETTER.test(chars[i - 1].at(-1)) && LETTER.test(next[0]);
  if (ch === EM_DASH) return next !== " ";
  if (ch === "/") return LETTER_OR_DIGIT.test(chars[i - 1].at(-1)) && LETTER.test(next[0]);
  return false;
}

const codePoint = (ch) => `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;

// The words of a block as they are found: boxes join the word that is open, and a space,
// a break, or a place where a line may end closes it.
class Elements {
  list = [];
  #word = null;

  #open() {
    this.#word ??= { boxes: [], width: 0, narrowest: 0, trail: 0, anchors: [] };
    return this.#word;
  }

  box(box) {
    // White space kept at a word's end (in code) closes it: the next box starts a word.
    if (this.#word?.trail) this.endWord();
    const word = this.#open();
    word.boxes.push(box);
    word.width += box.width;
    // A chip can be cut at its spaces where a line is narrower than it.
    word.narrowest += box.narrowest ?? box.width;
  }

  // White space that is kept, and hangs past the line's end when the line is full.
  kept(box) {
    const word = this.#open();
    box.hangs = true;
    word.boxes.push(box);
    word.trail += box.width;
  }

  anchor(id) {
    this.#open().anchors.push(id);
  }

  endWord() {
    if (this.#word) this.list.push(this.#word);
    this.#word = null;
  }

  space(box) {
    this.endWord();
    this.list.push({ space: box });
  }

  lineBreak() {
    this.endWord();
    this.list.push({ lineBreak: true });
  }
}

export class TextSetter {
  #faces;
  #style;
  #report;
  #chains = new Map();
  #metrics = new Map();

  /**
   * @param {import("./faces.mjs").Faces} faces
   * @param {typeof import("./style.mjs").STYLE} style
   * @param {(message: string) => void} report called for a character no face of the book has
   */
  constructor(faces, style, report) {
    this.#faces = faces;
    this.#style = style;
    this.#report = report;
  }

  // The fonts tried for each character of text in a face: the face itself, which the book
  // must have an instance of, then the other families at the nearest weight and style
  // they have.
  #chain(family, weight, italic, exact = true) {
    const key = `${family}|${weight}|${italic}|${exact}`;
    let chain = this.#chains.get(key);
    if (!chain) {
      const nearest = (fam) => {
        for (const [w, i] of [
          [weight, italic],
          [400, italic],
          [weight, false],
          [400, false],
        ])
          if (this.#faces.has(fam, w, i)) return this.#faces.get(fam, w, i);
        throw new Error(`the book has no instance of ${fam} at all`);
      };
      chain = [exact ? this.#faces.get(family, weight, italic) : nearest(family)];
      for (const fam of this.#style.fallback) if (fam !== family) chain.push(nearest(fam));
      this.#chains.set(key, chain);
    }
    return chain;
  }

  // Text as runs that one font each can draw. A character none can draw is reported, and
  // drawn as the first font's mark for a missing glyph.
  #segments(text, chain) {
    if (chain[0].covers(text)) return [{ font: chain[0], text }];
    const out = [];
    let last = null;
    for (const ch of text) {
      const cp = ch.codePointAt(0);
      let font = chain.find((f) => f.cmap.has(cp));
      if (!font) {
        if (!this.#style.missing.includes(ch)) this.#report(`no face of the book has the character ${codePoint(ch)}`);
        font = chain[0];
      }
      if (last?.font === font) last.text += ch;
      else {
        last = { font, text: ch };
        out.push(last);
      }
    }
    return out;
  }

  #shape(font, text, ctx) {
    const shaped = font.shape(text);
    return {
      font,
      size: ctx.size,
      colour: ctx.colour,
      spacing: ctx.spacing,
      rise: ctx.rise,
      glyphs: shaped.glyphs,
      advances: shaped.advances,
      chars: shaped.chars,
    };
  }

  // The context text is set in, from a block's base style.
  #context(base) {
    return {
      family: base.family,
      weight: base.weight,
      italic: base.italic,
      size: base.size,
      colour: base.colour,
      spacing: base.spacing ?? 0,
      upper: base.upper ?? false,
      rise: 0,
      link: null,
      mono: false,
    };
  }

  // Text in one context, as boxes and spaces. Where `pre`, white space is kept, and a line
  // may end only after it.
  #text(text, ctx, out, pre) {
    const chain = this.#chain(ctx.family, ctx.weight, ctx.italic, !ctx.mono);
    for (const run of this.#segments(ctx.upper ? text.toUpperCase() : text, chain)) {
      const seg = this.#shape(run.font, run.text, ctx);
      const { advances, chars } = seg;
      const scale = ctx.size / run.font.unitsPerEm;
      let from = 0;
      let width = 0;
      const flush = (to, kept = false) => {
        if (to > from) {
          const box = { parts: [{ seg, from, to, width }], width, link: ctx.link };
          if (kept) out.kept(box);
          else out.box(box);
        }
        from = to;
        width = 0;
      };
      for (let i = 0; i < chars.length; i++) {
        const w = advances[i] * scale + ctx.spacing;
        const blank = chars[i] === " ";
        if (pre) {
          // A run of spaces ends the box before it, and is itself a box that is kept.
          if (i > from && blank !== (chars[i - 1] === " ")) flush(i, !blank);
          width += w;
        } else if (blank) {
          flush(i);
          out.space({ parts: [{ seg, from: i, to: i + 1, width: w }], width: w, link: ctx.link });
          from = i + 1;
        } else {
          width += w;
          if (breaksAfter(chars, i)) {
            flush(i + 1);
            out.endWord();
          }
        }
      }
      flush(chars.length, pre && chars.at(-1) === " ");
    }
  }

  // Code in a line of text: one box, tinted, that a line does not end inside.
  #chip(text, ctx, out) {
    const chip = this.#style.chip;
    const inner = { ...ctx, family: chip.family, size: ctx.size * chip.scale, mono: true, rise: 0, upper: false };
    const pad = chip.pad * inner.size;
    const parts = [];
    let width = 2 * pad;
    // The widest piece between two spaces, each piece with the space after it: how narrow
    // a line the chip can be cut to fit.
    let piece = 0;
    let widest = 0;
    // A line break inside code in a line of text is a space, as it is on the website.
    const chain = this.#chain(inner.family, inner.weight, inner.italic, false);
    for (const run of this.#segments(text.replace(/[\n\r\t]/g, " "), chain)) {
      const seg = this.#shape(run.font, run.text, inner);
      const scale = inner.size / run.font.unitsPerEm;
      let w = 0;
      for (let i = 0; i < seg.advances.length; i++) {
        w += seg.advances[i] * scale;
        piece += seg.advances[i] * scale;
        if (seg.chars[i] === " ") {
          widest = Math.max(widest, piece);
          piece = 0;
        }
      }
      parts.push({ seg, from: 0, to: seg.glyphs.length, width: w });
      width += w;
    }
    if (!parts.length) return;
    const narrowest = 2 * pad + Math.max(widest, piece);
    out.box({ parts, width, narrowest, link: ctx.link, chip: { pad, size: inner.size, rise: ctx.rise } });
  }

  #inlines(list, ctx, out) {
    const raised = this.#style.raised;
    for (const n of list) {
      if (n.id != null) out.anchor(n.id);
      switch (n.type) {
        case "text":
          this.#text(n.text, ctx, out, false);
          break;
        case "strong":
          this.#inlines(n.children, { ...ctx, weight: this.#style.strongWeight }, out);
          break;
        case "em":
          this.#inlines(n.children, { ...ctx, italic: true }, out);
          break;
        case "sup":
        case "sub":
          this.#inlines(
            n.children,
            { ...ctx, size: ctx.size * raised.scale, rise: ctx.rise + ctx.size * raised[n.type] },
            out,
          );
          break;
        case "link":
          this.#inlines(
            n.children,
            {
              ...ctx,
              colour: this.#style.link,
              link: { ...(n.to != null ? { to: n.to } : { uri: n.href }), text: plainText(n.children) },
            },
            out,
          );
          break;
        case "code":
          this.#chip(n.text, ctx, out);
          break;
        case "kbd":
          this.#chip(plainText(n.children), ctx, out);
          break;
        case "image":
          out.box({ parts: [], width: n.width * PX, link: ctx.link, image: n });
          break;
        case "break":
          // The line a break ends has a space at its end, which breakLines keeps past
          // the line's end: the words on either side are apart to a reader of the text.
          this.#text(" ", ctx, out, false);
          out.lineBreak();
          break;
        default:
          throw new Error(`the layout has no rule for inline content of the kind "${n.type}"`);
      }
    }
  }

  /**
   * A block's inline content as words, spaces and forced breaks, shaped in the block's
   * base style: `{ family, weight, italic, size, leading, colour }`, with `spacing`
   * (points added after each glyph) and `upper` (set in capitals) where a block has them.
   */
  prepare(inlines, base) {
    const out = new Elements();
    this.#inlines(inlines, this.#context(base), out);
    out.endWord();
    return out.list;
  }

  /**
   * A line of code as elements: its pieces of text, each with the colour it is drawn in.
   * White space is kept, a tab going to the next column that is a multiple of `tab`.
   *
   * @param {{ text: string, colour: number[] }[]} pieces
   */
  prepareCode(pieces, base, tab) {
    const out = new Elements();
    const ctx = { ...this.#context(base), mono: true };
    let column = 0;
    for (const piece of pieces) {
      let text = "";
      for (const ch of piece.text) {
        const fill = ch === "\t" ? tab - (column % tab) : 0;
        text += fill ? " ".repeat(fill) : ch;
        column += fill || 1;
      }
      this.#text(text, { ...ctx, colour: piece.colour }, out, true);
    }
    out.endWord();
    return out.list;
  }

  /** How wide the white space is that a line of code (prepareCode's elements) begins with. */
  indentOf(elements) {
    let indent = 0;
    for (const el of elements) {
      // A word of kept white space alone has no width of its own, only what trails.
      if (!el.boxes || el.width > 0) break;
      indent += el.trail;
    }
    return indent;
  }

  /** Plain text in a style as one line, however long: a marker, a label, a running head. */
  line(text, base) {
    const elements = this.prepare([{ type: "text", text }], base);
    return this.breakLines(elements, base, Number.POSITIVE_INFINITY)[0] ?? this.emptyLine(base);
  }

  /** How wide the elements are at their narrowest (the widest word) and on one line. */
  measure(elements) {
    let min = 0;
    let max = 0;
    let line = 0;
    let space = 0;
    for (const el of elements) {
      if (el.lineBreak) {
        max = Math.max(max, line);
        line = 0;
        space = 0;
      } else if (el.space) space = el.space.width;
      else {
        min = Math.max(min, el.narrowest);
        line += (line > 0 ? space : 0) + el.width + el.trail;
        space = 0;
      }
    }
    return { min, max: Math.max(max, line) };
  }

  // The height of a line in a style and where its baseline is: the font's ascent and
  // descent, with what is left of the line's height shared equally above and below.
  metrics(base) {
    const key = `${base.family}|${base.weight}|${base.italic}|${base.size}|${base.leading}`;
    let m = this.#metrics.get(key);
    if (!m) {
      const font = this.#faces.get(base.family, base.weight, base.italic);
      const ascent = (font.ascent * base.size) / font.unitsPerEm;
      const descent = (font.descent * base.size) / font.unitsPerEm;
      const height = base.size * base.leading;
      m = { height, ascent, descent, baseline: (height - ascent - descent) / 2 + ascent };
      this.#metrics.set(key, m);
    }
    return m;
  }

  /** A line with nothing on it, as tall as a line of text in the style. */
  emptyLine(base) {
    const m = this.metrics(base);
    return {
      width: 0,
      height: m.height,
      baseline: m.baseline,
      texts: [],
      rects: [],
      links: [],
      anchors: [],
      images: [],
    };
  }

  // The first part of a box that fits in `room`, and the rest. A chip is cut after a space
  // where it has one that fits. With `force` the first part holds a glyph at least.
  #split(box, room, force) {
    const pad = box.chip ? box.chip.pad : 0;
    const glyphs = [];
    for (const part of box.parts) {
      const scale = part.seg.size / part.seg.font.unitsPerEm;
      for (let i = part.from; i < part.to; i++)
        glyphs.push({ part, i, width: part.seg.advances[i] * scale + part.seg.spacing });
    }
    let fit = 0;
    let width = 2 * pad;
    while (fit < glyphs.length && width + glyphs[fit].width <= room + EPS) width += glyphs[fit++].width;
    if (fit === 0 && force) fit = 1;
    if (fit === 0 || fit === glyphs.length) return fit === 0 ? [null, box] : [box, null];
    if (box.chip) {
      for (let k = fit; k > 1; k--) {
        if (glyphs[k - 1].part.seg.chars[glyphs[k - 1].i] === " ") {
          fit = k;
          break;
        }
      }
    }
    const piece = (list) => {
      const parts = [];
      let w = 2 * pad;
      for (const g of list) {
        const last = parts.at(-1);
        if (last && last.seg === g.part.seg && last.to === g.i) {
          last.to = g.i + 1;
          last.width += g.width;
        } else parts.push({ seg: g.part.seg, from: g.i, to: g.i + 1, width: g.width });
        w += g.width;
      }
      return { ...box, parts, width: w };
    };
    return [piece(glyphs.slice(0, fit)), piece(glyphs.slice(fit))];
  }

  #line(boxes, anchors, m) {
    // White space kept at the line's end hangs: it is not part of the line's width.
    let end = boxes.length;
    while (end > 0 && boxes[end - 1].hangs) end--;
    const line = {
      width: 0,
      height: m.height,
      baseline: m.baseline,
      texts: [],
      rects: [],
      links: [],
      anchors,
      images: [],
    };
    const chip = this.#style.chip;
    let x = 0;
    let run = null;
    let link = null;
    let tall = 0;
    boxes.forEach((box, at) => {
      if (box.image) {
        const height = (box.image.height * box.width) / box.image.width;
        line.images.push({
          x,
          y: -height,
          width: box.width,
          height,
          src: box.image.src,
          alt: box.image.alt ?? "",
          link: box.link,
        });
        tall = Math.max(tall, height);
        run = null;
      } else if (box.chip) {
        line.rects.push({
          x,
          y: m.baseline - box.chip.rise - chip.top * box.chip.size,
          width: box.width,
          height: (chip.top + chip.bottom) * box.chip.size,
          fill: chip.fill,
          stroke: chip.border,
          strokeWidth: chip.borderWidth,
          radius: chip.radius,
        });
      }
      let px = x + (box.chip ? box.chip.pad : 0);
      for (const part of box.parts) {
        // Glyphs that follow one another in a shaped run are drawn as one piece of text.
        if (run && run.seg === part.seg && run.to === part.from && !box.chip) run.to = part.to;
        else {
          run = {
            seg: part.seg,
            from: part.from,
            to: part.to,
            x: px,
            y: m.baseline - (box.chip?.rise ?? part.seg.rise),
            link: box.link,
          };
          line.texts.push(run);
        }
        px += part.width;
      }
      if (box.chip) run = null;
      // A link's rectangle does not take in the space that hangs past the line's end.
      if (!box.link || at >= end) link = null;
      else if (link && link.link === box.link) link.width = x + box.width - link.x;
      else {
        link = { x, y: m.baseline - m.ascent, width: box.width, height: m.ascent + m.descent, link: box.link };
        line.links.push(link);
      }
      x += box.width;
      if (at === end - 1) line.width = x;
    });
    // A picture stands on the baseline, and a line it is taller than grows upwards.
    const above = Math.max(0, tall - m.baseline);
    line.height += above;
    line.baseline += above;
    for (const image of line.images) image.y += line.baseline;
    if (above) {
      for (const t of line.texts) t.y += above;
      for (const r of line.rects) r.y += above;
      for (const l of line.links) l.y += above;
    }
    return line;
  }

  /**
   * Elements set into lines no wider than `first`.
   *
   * @param {number} [hang] how much narrower than that every line after the first is: the
   *   room a block keeps to set those lines in from the first (a line of code that goes on)
   * @returns {object[]} the lines, top to bottom; none for a block with no content
   */
  breakLines(elements, base, first, hang = 0) {
    const m = this.metrics(base);
    const lines = [];
    let boxes = [];
    let anchors = [];
    let used = 0;
    let space = null;
    let width = first;
    const flush = () => {
      // The space a line ends at is kept past the line's end, where it takes no room:
      // a reader of the text finds the words apart by it, as a tagged PDF asks.
      if (space && boxes.length) boxes.push({ ...space, hangs: true });
      lines.push(this.#line(boxes, anchors, m));
      boxes = [];
      anchors = [];
      used = 0;
      space = null;
      width = first - hang;
    };
    const add = (box) => {
      boxes.push(box);
      used += box.width;
    };
    // A picture wider than the line is made as wide as the line.
    const fitted = (box) => (box.image && box.width > width ? { ...box, width } : box);
    for (const el of elements) {
      if (el.lineBreak) {
        flush();
        continue;
      }
      if (el.space) {
        if (boxes.length) space = el.space;
        continue;
      }
      if (el.boxes.length === 0) {
        anchors.push(...el.anchors);
        continue;
      }
      const lead = boxes.length && space ? space.width : 0;
      if (boxes.length && used + lead + el.width > width + EPS) flush();
      else if (lead) add(space);
      space = null;
      anchors.push(...el.anchors);
      if (el.width <= width + EPS) {
        for (const box of el.boxes) add(fitted(box));
        continue;
      }
      // A word wider than a whole line: its boxes fill lines one after another, and a box
      // that is itself too wide is cut where each line is full.
      for (const whole of el.boxes) {
        if (whole.hangs) {
          add(whole);
          continue;
        }
        let box = fitted(whole);
        while (box) {
          if (used + box.width <= width + EPS) {
            add(box);
            break;
          }
          if (box.width <= width + EPS || box.image) {
            flush();
            continue;
          }
          const [head, rest] = this.#split(box, width - used, boxes.length === 0);
          if (head) add(head);
          if (rest) flush();
          box = rest;
        }
      }
    }
    if (boxes.length || anchors.length) flush();
    return lines;
  }
}

function plainText(inlines) {
  let s = "";
  for (const n of inlines)
    s += n.type === "text" || n.type === "code" ? n.text : n.children ? plainText(n.children) : "";
  return s;
}
