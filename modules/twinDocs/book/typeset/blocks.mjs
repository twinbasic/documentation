// A section's blocks as a column of rows: the pieces, top to bottom, that a page break
// may fall between and never inside. A line of a paragraph is a row, and so are a whole
// heading and the padding at the top of a code block. The paginator (paginate.mjs) cuts
// the column into pages, and the painter (paint.mjs) draws the rows.
//
//   row     { height, before, after, keep, frames, items, baseline, anchors, outline }
//     before, after   the space the row asks for above and below; between two rows the
//                     larger of the two is left, and none at the top of a page
//     keep            2: the next row must be on the same page; 1: it should be, where
//                     the rows so joined fit on one page; 0: a page may end here
//     items           [{ x, y, line, node }]: lines (lines.mjs) placed from the row's top,
//                     x from the left edge of the text's column. `node` is the element
//                     of the book's structure (structure.mjs) the line is content of,
//                     and is absent where it is none: a border, a mark
//     baseline        of the row's first line of text, from its top
//     anchors         ids on the row, which a link may go to
//     outline         { level, title, closed } on a heading the bookmarks list
//   frame   { x, width, fill, rule, radius, first, last }: a background or a rule down
//           the left side behind the rows that name it in `frames`, outermost first. It
//           is drawn anew on each page its rows are on.
//
// A block nested in another (an item of a list, a quotation, a callout) is set in a
// narrower column: the context carries the column's left edge and width, the style its
// text is set in, the frames round it, and the element of the structure its blocks are
// kids of (`node`).
//
// The structure follows the blocks: a heading is H1 to H6 by its nesting, a paragraph P,
// a list L of LI, each a Lbl (its marker) and an LBody; a definition list is a list
// whose terms are the labels; a table is Table, THead and TBody, TR, TH and TD; a code
// block is Code; a quotation BlockQuote; a callout and a box with a title are each a Div
// whose title is a P; a picture and a diagram are each a Figure.

import { element, HeadingLevels } from "./structure.mjs";
import { parsePath, readDrawing } from "./svg.mjs";

const KEEP = 2;
const TOGETHER = 1;
// A CSS pixel, the unit a picture's size is given in.
const PX = 0.75;
// What the structure calls a list's markers, by the marker the design draws.
const BULLETS = { "\u{2022}": "Disc", "\u{25E6}": "Circle", "\u{25AA}": "Square" };

export function plainText(inlines) {
  let s = "";
  for (const n of inlines)
    s += n.type === "text" || n.type === "code" ? n.text : n.children ? plainText(n.children) : "";
  return s;
}

// Whether a block is a paragraph all in italics.
const isCaption = (block) =>
  block?.type === "paragraph" && block.inlines.length === 1 && block.inlines[0].type === "em";

export class BlockSetter {
  #text;
  #style;
  #syntax;
  #report;
  #width;
  #page = null;
  // Each drawing read (svg.mjs), by its tree.
  #drawings = new Map();
  // The levels of the structure's headings, which follow from the headings before.
  #levels = new HeadingLevels();

  /**
   * @param {import("./lines.mjs").TextSetter} text
   * @param {typeof import("./style.mjs").STYLE} style
   * @param {{ syntax: number[][], report: (message: string) => void }} options the colours
   *   of syntax classes (style.mjs's syntaxColours), and what is called for content the
   *   layout cannot set
   */
  constructor(text, style, { syntax, report }) {
    this.#text = text;
    this.#style = style;
    this.#syntax = syntax;
    this.#report = report;
    this.#width = style.page.width - style.page.left - style.page.right;
  }

  /**
   * Begins after the headings `open` (structure.mjs's HeadingLevels.state): a piece of a
   * volume (book.mjs's setChunk) gives its headings the types they have in the whole volume.
   */
  seedHeadings(open) {
    this.#levels.seed(open);
  }

  /** The width of the column the text is set in. */
  get width() {
    return this.#width;
  }

  #row(height, ctx) {
    return {
      height,
      before: 0,
      after: 0,
      keep: 0,
      frames: ctx.frames,
      items: [],
      baseline: null,
      anchors: [],
      outline: null,
    };
  }

  // Lines as rows, a line to a row, each the content of `node`. Where `orphans`, two
  // lines at least stay together at the start and at the end.
  #lineRows(lines, ctx, node, { align = "left", orphans = true } = {}) {
    const shift = align === "center" ? 0.5 : align === "right" ? 1 : 0;
    return lines.map((line, i) => {
      const row = this.#row(line.height, ctx);
      row.items.push({ x: ctx.left + shift * (ctx.width - line.width), y: 0, line, node });
      row.baseline = line.baseline;
      if (orphans && lines.length > 1 && (i === 0 || i === lines.length - 2)) row.keep = KEEP;
      return row;
    });
  }

  // Rows with a frame round them: its padding above and below as rows of their own, so
  // that the frame's piece on a page is what lies between its first and last row there.
  #framed(rows, inner, frame, padTop, padBottom, space) {
    const top = this.#row(padTop, inner);
    const bottom = this.#row(padBottom, inner);
    top.before = space;
    top.keep = KEEP;
    bottom.after = space;
    if (rows.length) {
      rows[0].before = 0;
      rows.at(-1).after = 0;
      rows.at(-1).keep = KEEP;
    }
    frame.first = top;
    frame.last = bottom;
    return [top, ...rows, bottom];
  }

  // The row an id is on: the first of a block's rows, or a row of no height where the
  // block has none.
  #anchor(rows, id, ctx) {
    if (id == null) return;
    if (!rows.length) rows.push(this.#row(0, ctx));
    rows[0].anchors.push(id);
  }

  /**
   * A page section's blocks as rows.
   *
   * @param {object} section a section of the type "page", as read.mjs gives it
   * @param {object} node the element of the structure the section's blocks are kids of
   */
  page(section, node) {
    this.#page = {
      base: section.chaptered ? 3 : 2,
      sub: section.subChapter,
      closed: section.closed,
      headings: 0,
      listed: 0,
    };
    const ctx = { left: 0, width: this.#width, base: this.#style.body, frames: [], depth: 0, node };
    const rows = this.#blocks(section.blocks, ctx);
    this.#anchor(rows, section.id, ctx);
    return rows;
  }

  /**
   * The rows of a page that holds a title and little else: the title page, and the
   * dividers of parts and chapters. Each entry is inline content with the style it is
   * set in (style.mjs's titlePage, part and chapter), or a number, which is space. An
   * entry with a `level` is a heading of the structure, of that level in the book's
   * HTML; any other is a paragraph.
   *
   * @param {(number | { inlines: object[], style: object, level?: number, id?: string, width?: number, outline?: object })[]} entries
   * @param {string | null} id the section's own id, which is the top of the page
   * @param {object} node the element of the structure the entries are kids of
   */
  titles(entries, id, node) {
    const rows = [];
    for (const entry of entries) {
      if (typeof entry === "number") {
        rows.push(this.#row(entry, { frames: [] }));
        continue;
      }
      const width = Math.min(entry.width ?? this.#width, this.#width);
      const ctx = { left: (this.#width - width) / 2, width, base: entry.style, frames: [], depth: 0 };
      const lines = this.#text.breakLines(this.#text.prepare(entry.inlines, entry.style), entry.style, width);
      const type = entry.level ? this.#levels.type(entry.level) : "P";
      const set = this.#lineRows(lines, ctx, element(type, node), { align: "center", orphans: false });
      if (!set.length) continue;
      for (const row of set) row.keep = KEEP;
      set.at(-1).after = entry.style.after;
      this.#anchor(set, entry.id, ctx);
      set[0].outline = entry.outline ?? null;
      rows.push(...set);
    }
    this.#anchor(rows, id, { frames: [] });
    return rows;
  }

  #blocks(list, ctx) {
    const rows = [];
    let breaks = false;
    list.forEach((block, i) => {
      // A page break: what follows has all the room a page has, or begins one, and what is
      // before holds on to nothing after it.
      if (block.type === "page-break") {
        if (rows.length) rows.at(-1).keep = 0;
        breaks = true;
        return;
      }
      const own = this.#block(block, ctx);
      if (breaks && own.length) {
        own[0].room = Number.POSITIVE_INFINITY;
        breaks = false;
      }
      // A paragraph stays with the figure that follows it, which it most often
      // introduces: its last row, and so its last two lines, go to the figure's page.
      // A caption is of the figure before it, and holds on to none after it.
      const caption = isCaption(block) && list[i - 1]?.type === "figure";
      if (block.type === "paragraph" && !caption && list[i + 1]?.type === "figure" && own.length)
        own.at(-1).keep = KEEP;
      // A picture stays with its caption: the paragraph after it that is all in italics.
      if (block.type === "figure" && isCaption(list[i + 1]) && own.length) own.at(-1).keep = KEEP;
      for (const row of own) rows.push(row);
    });
    return rows;
  }

  #block(b, ctx) {
    switch (b.type) {
      case "heading":
        return this.#heading(b, ctx);
      case "paragraph":
        return this.#paragraph(b, ctx);
      case "list":
        // A page's own list of contents is left out of the book, with the ids in it:
        // the bookmarks list the same headings beside every page, and nothing links
        // into the list (book.mjs reports a link that did).
        return b.role === "contents" ? [] : this.#list(b, ctx);
      case "definitions":
        return this.#definitions(b, ctx);
      case "code":
        return this.#code(b, ctx);
      case "quote":
        return this.#quote(b, ctx);
      case "alert":
        return this.#alert(b, ctx);
      case "rule":
        return this.#rule(ctx);
      case "table":
        return this.#table(b, ctx);
      case "figure":
        return this.#figure(b, ctx);
      case "box":
        return this.#box(b, ctx);
      case "summary":
        return this.#summary(b, ctx);
      case "footnotes":
        return this.#list({ ordered: true, id: null, items: b.items }, ctx);
      default:
        this.#report(`the layout has no rule yet for a block of the kind "${b.type}"`);
        return [];
    }
  }

  // The look of a heading: a page's title where it is the page's first heading and no
  // deeper than a title is, else by its depth under the title.
  #headingLook(b) {
    const H = this.#style.heading;
    const page = this.#page;
    const rank = b.level - page.base;
    const first = page.headings++ === 0;
    if (first && rank <= (page.sub ? 1 : 0)) return page.sub && rank === 1 ? H.subTitle : H.title;
    return H.ranks[Math.min(Math.max(rank, 1), H.ranks.length) - 1];
  }

  #heading(b, ctx) {
    const H = this.#style.heading;
    const look = this.#headingLook(b);
    const base = {
      family: H.family,
      weight: look.weight,
      italic: false,
      size: look.size,
      leading: H.leading,
      colour: look.colour ?? H.colour,
    };
    const lines = this.#text.breakLines(this.#text.prepare(b.inlines, base), base, ctx.width);
    const row = this.#row(0, ctx);
    const node = element(this.#levels.type(b.level), ctx.node);
    let y = 0;
    for (const line of lines) {
      row.items.push({ x: ctx.left, y, line, node });
      y += line.height;
    }
    row.baseline = lines[0]?.baseline ?? null;
    if (look.rule) {
      y += look.rule.gap;
      row.items.push({
        x: ctx.left,
        y,
        line: shapes([{ x: 0, y: 0, width: ctx.width, height: look.rule.width, fill: look.rule.colour }]),
      });
      y += look.rule.width;
    }
    row.height = y;
    row.before = look.before;
    row.after = look.after;
    row.keep = KEEP;
    if (b.id != null) row.anchors.push(b.id);
    // The bookmarks list headings of the first four levels. A page marked as folded folds
    // the first of its headings that is listed.
    if (b.level <= 4) {
      const page = this.#page;
      row.outline = {
        level: b.level,
        title: plainText(b.inlines),
        closed: b.closed || (page.closed && page.listed === 0),
      };
      page.listed++;
    }
    return [row];
  }

  // `node` is the paragraph's element where the caller has made it: a term's label. Text
  // that stood beside blocks in a list's item is content of the item's body itself.
  #paragraph(
    b,
    ctx,
    {
      base = ctx.base,
      space = b.implicit ? 0 : this.#style.paragraph.space,
      node = b.implicit ? ctx.node : element("P", ctx.node),
    } = {},
  ) {
    const lines = this.#text.breakLines(this.#text.prepare(b.inlines, base), base, ctx.width);
    const rows = this.#lineRows(lines, ctx, node);
    if (rows.length) {
      rows[0].before = space;
      rows.at(-1).after = space;
    }
    this.#anchor(rows, b.id, ctx);
    return rows;
  }

  #list(b, ctx) {
    const L = this.#style.list;
    const bullet = L.bullets[Math.min(ctx.depth, L.bullets.length - 1)];
    const markers = b.items.map((_, i) => this.#text.line(b.ordered ? `${i + 1}.` : bullet, ctx.base));
    // The items stand in by the list's indent, or by more where a number is too wide for it.
    const indent = Math.max(L.indent, L.gap + Math.max(0, ...markers.map((m) => m.width)));
    const numbering = b.ordered ? "Decimal" : (BULLETS[bullet] ?? "Disc");
    const list = element("L", ctx.node, { numbering });
    const rows = [];
    b.items.forEach((item, i) => {
      // An item is its marker and its body, in that order.
      const entry = element("LI", list);
      const label = element("Lbl", entry);
      const inner = {
        ...ctx,
        left: ctx.left + indent,
        width: ctx.width - indent,
        depth: ctx.depth + 1,
        node: element("LBody", entry),
      };
      const own = this.#blocks(item.blocks, inner);
      if (!own.length) own.push(...this.#lineRows([this.#text.emptyLine(ctx.base)], inner, inner.node));
      // The marker stands on the baseline of the item's first line of text.
      const marker = markers[i];
      const first = own.find((row) => row.baseline != null) ?? own[0];
      first.items.push({
        x: inner.left - L.gap - marker.width,
        y: (first.baseline ?? marker.baseline) - marker.baseline,
        line: marker,
        node: label,
      });
      own[0].before = Math.max(own[0].before, L.item);
      own.at(-1).after = Math.max(own.at(-1).after, L.item);
      this.#anchor(own, item.id, inner);
      for (const row of own) rows.push(row);
    });
    if (rows.length) {
      rows[0].before = Math.max(rows[0].before, L.space);
      rows.at(-1).after = Math.max(rows.at(-1).after, L.space);
    }
    this.#anchor(rows, b.id, ctx);
    return rows;
  }

  #definitions(b, ctx) {
    const D = this.#style.definitions;
    // A list in the structure: an item begins at a term that follows a definition, its
    // terms are its labels and each of its definitions a body.
    const list = element("L", ctx.node);
    let item = null;
    let defined = false;
    const rows = [];
    for (const entry of b.entries) {
      if (!item || (entry.term && defined)) {
        item = element("LI", list);
        defined = false;
      }
      let own;
      if (entry.term) {
        own = this.#paragraph(entry, ctx, {
          base: { ...ctx.base, weight: D.termWeight },
          space: 0,
          node: element("Lbl", item),
        });
        if (own.length) {
          own[0].before = D.termBefore;
          // A term stays with its definition.
          own.at(-1).keep = KEEP;
        }
      } else {
        defined = true;
        const inner = {
          ...ctx,
          left: ctx.left + D.indent,
          width: ctx.width - D.indent,
          node: element("LBody", item),
        };
        own = this.#blocks(entry.blocks, inner);
        if (own.length) {
          own[0].before = Math.max(own[0].before, D.before);
          own.at(-1).after = Math.max(own.at(-1).after, D.after);
        }
      }
      for (const row of own) rows.push(row);
    }
    if (rows.length) {
      rows[0].before = Math.max(rows[0].before, D.space);
      rows.at(-1).after = Math.max(rows.at(-1).after, D.space);
    }
    return rows;
  }

  #code(b, ctx) {
    const C = this.#style.code;
    const frame = { x: ctx.left, width: ctx.width, fill: C.fill, radius: C.radius };
    const inner = { ...ctx, left: ctx.left + C.padX, width: ctx.width - 2 * C.padX, frames: [...ctx.frames, frame] };
    const base = { family: C.family, weight: 400, italic: false, size: C.size, leading: C.leading, colour: C.colour };
    // A line of code too long for the block goes on in further lines. Each of those
    // begins where the line's own text begins, with a mark that it goes on, and its text
    // stands after the mark: so it cannot be taken for a line of the code.
    // The mark is drawn, an arrow of the size of a letter, and is no text.
    const size = C.wrap.size * C.size;
    const arrow = parsePath(C.wrap.mark).map((s) => [s[0], ...s.slice(1).map((v) => v * size)]);
    const mark = {
      ...shapes([]),
      width: size,
      height: size,
      paths: [{ segments: arrow, stroke: C.wrap.colour, strokeWidth: C.wrap.stroke * C.size }],
    };
    // In the structure each line of the code is a paragraph of the block's Code, so that
    // a reader of the structure gets the code line by line. A line that goes on is one
    // paragraph still.
    const block = element("Code", ctx.node);
    const lines = [];
    const marks = [];
    const nodes = [];
    for (const pieces of b.lines) {
      const node = element("P", block);
      const coloured = pieces.map((piece) => {
        const colour = piece.cls == null ? C.colour : this.#syntax[piece.cls];
        if (!colour) this.#report(`code has the syntax class c${piece.cls}, which the palette has no colour for`);
        return { text: piece.text, colour: colour ?? C.colour };
      });
      const elements = this.#text.prepareCode(coloured, base, C.tab);
      const indent = Math.min(this.#text.indentOf(elements), C.wrap.most * inner.width);
      const hang = indent + mark.width + C.wrap.gap;
      const set = this.#text.breakLines(elements, base, inner.width, hang);
      if (!set.length) set.push(this.#text.emptyLine(base));
      set.forEach((line, i) => {
        lines.push(line);
        marks.push(i > 0 ? { indent, hang } : null);
        nodes.push(node);
      });
    }
    const rows = this.#lineRows(lines, inner, block);
    rows.forEach((row, i) => {
      row.items[0].node = nodes[i];
      if (!marks[i]) return;
      row.items[0].x += marks[i].hang;
      row.items.push({ x: inner.left + marks[i].indent, y: row.baseline - size, line: mark });
      // A line and what it goes on as stay on one page.
      rows[i - 1].keep = KEEP;
    });
    return this.#framed(rows, inner, frame, C.padY, C.padY, C.space);
  }

  #quote(b, ctx) {
    const Q = this.#style.quote;
    const frame = { x: ctx.left, width: ctx.width, rule: Q.rule };
    const indent = Q.rule.width + Q.indent;
    const inner = {
      ...ctx,
      left: ctx.left + indent,
      width: ctx.width - indent,
      base: { ...ctx.base, colour: Q.colour },
      frames: [...ctx.frames, frame],
      node: element("BlockQuote", ctx.node),
    };
    return this.#framed(this.#blocks(b.blocks, inner), inner, frame, Q.padY, Q.padY, Q.space);
  }

  #alert(b, ctx) {
    const A = this.#style.alert;
    const colour = A.kinds[b.kind];
    const frame = { x: ctx.left, width: ctx.width, fill: A.fill, rule: { colour, width: A.ruleWidth } };
    const indent = A.ruleWidth + A.padX;
    const inner = {
      ...ctx,
      left: ctx.left + indent,
      width: ctx.width - indent - A.padX,
      frames: [...ctx.frames, frame],
      node: element("Div", ctx.node),
    };

    // The title: the callout's icon and its name in its colour, then its labels, each in a pill.
    // The name and each label are paragraphs of the structure; the icon says what the
    // name says, and is no content.
    const base = { ...ctx.base, weight: A.titleWeight, colour };
    const name = this.#text.line(b.title, base);
    const title = this.#row(name.height, inner);
    const node = element("P", inner.node);
    title.baseline = name.baseline;
    let x = inner.left;
    if (b.icon) {
      // The icon is drawn in the callout's colour, whatever its own, and stands at the
      // middle of the line's height.
      const icon = this.#drawingLine(b.icon, A.icon / (this.#drawingOf(b.icon).width || A.icon), colour);
      title.items.push({ x, y: (name.height - A.icon) / 2, line: icon });
      x += A.icon + A.iconGap;
    }
    title.items.push({ x, y: 0, line: name, node });
    x += name.width;
    const small = { ...base, weight: A.label.weight, size: base.size * A.label.scale };
    for (const label of b.labels) {
      const text = this.#text.line(label, small);
      const pad = A.label.padX * small.size;
      const m = this.#text.metrics(small);
      x += A.label.gap * small.size;
      const top = name.baseline - m.ascent;
      title.items.push({
        x,
        y: 0,
        line: shapes([
          {
            x: 0,
            y: top,
            width: text.width + 2 * pad,
            height: m.ascent + m.descent,
            stroke: colour,
            strokeWidth: A.label.borderWidth,
            radius: (m.ascent + m.descent) / 2,
          },
        ]),
      });
      title.items.push({ x: x + pad, y: name.baseline - text.baseline, line: text, node: element("P", inner.node) });
      x += text.width + 2 * pad;
    }
    title.after = A.titleAfter;
    title.keep = KEEP;

    const rows = this.#framed([title, ...this.#blocks(b.blocks, inner)], inner, frame, A.padTop, A.padBottom, A.space);
    // A callout stays on one page where it fits on one.
    for (const row of rows.slice(0, -1)) row.keep = Math.max(row.keep, TOGETHER);
    return rows;
  }

  #rule(ctx) {
    const R = this.#style.rule;
    const row = this.#row(R.width, ctx);
    row.items.push({
      x: ctx.left,
      y: 0,
      line: shapes([{ x: 0, y: 0, width: ctx.width, height: R.width, fill: R.colour }]),
    });
    row.before = R.space;
    row.after = R.space;
    return [row];
  }

  // A table: each of its rows is a row of the column, so a page never ends inside one,
  // and the rows of its head are repeated at the top of each page it goes on to.
  #table(b, ctx) {
    const T = this.#style.table;
    const base = { ...ctx.base, size: ctx.base.size * T.scale };
    const head = { ...base, weight: T.headWeight };
    const all = [...b.head, ...b.body];
    const columns = Math.max(0, ...all.map((row) => row.cells.length));
    if (!columns) return [];

    const cells = all.map((row) =>
      row.cells.map((cell) => {
        const style = cell.header ? head : base;
        const elements = this.#text.prepare(cell.inlines, style);
        return { cell, style, elements, ...this.#text.measure(elements) };
      }),
    );
    const min = new Array(columns).fill(0);
    const max = new Array(columns).fill(0);
    for (const row of cells) {
      row.forEach((c, j) => {
        min[j] = Math.max(min[j], c.min);
        max[j] = Math.max(max[j], c.max);
      });
    }
    // A column is its left border, the padding and the text; the table's right border closes it.
    const around = T.border + 2 * T.padX;
    const widths = columnWidths(min, max, ctx.width - T.border - columns * around);
    const lefts = [0];
    for (const w of widths) lefts.push(lefts.at(-1) + around + w);

    // The structure: the head's rows and the body's, each a row of cells. A heading
    // cell says what it is the heading of: its column in the head, its row in the body.
    const table = element("Table", ctx.node);
    const groups = [b.head.length ? element("THead", table) : null, element("TBody", table)];
    const rows = cells.map((row, r) => {
      const inHead = r < b.head.length;
      const tr = element("TR", groups[inHead ? 0 : 1]);
      const nodes = row.map((c) =>
        c.cell.header ? element("TH", tr, { scope: inHead ? "Column" : "Row" }) : element("TD", tr),
      );
      const set = row.map((c, j) => this.#text.breakLines(c.elements, c.style, widths[j]));
      const tallest = Math.max(0, ...set.map((lines) => lines.reduce((h, line) => h + line.height, 0)));
      // The line under a row is the line over the next, so only the last row holds its own.
      const height = T.border + 2 * T.padY + tallest;
      const out = this.#row(height + (r === cells.length - 1 ? T.border : 0), ctx);
      const rects = [];
      row.forEach((c, j) => {
        if (c.cell.header) rects.push({ x: lefts[j], y: 0, width: lefts[j + 1] - lefts[j], height, fill: T.headFill });
      });
      for (const y of [0, height]) rects.push({ x: 0, y, width: ctx.width, height: T.border, fill: T.borderColour });
      for (const x of lefts) rects.push({ x, y: 0, width: T.border, height: height + T.border, fill: T.borderColour });
      out.items.push({ x: ctx.left, y: 0, line: shapes(rects) });
      row.forEach((c, j) => {
        const shift = c.cell.align === "center" ? 0.5 : c.cell.align === "right" ? 1 : 0;
        let y = T.border + T.padY;
        for (const line of set[j]) {
          out.items.push({
            x: ctx.left + lefts[j] + T.border + T.padX + shift * (widths[j] - line.width),
            y,
            line,
            node: nodes[j],
          });
          out.baseline ??= y + line.baseline;
          y += line.height;
        }
      });
      if (all[r].id != null) out.anchors.push(all[r].id);
      return out;
    });

    const headRows = rows.slice(0, b.head.length);
    rows.forEach((row, r) => {
      if (r < b.head.length) row.keep = KEEP;
      else if (headRows.length) row.repeat = headRows;
    });
    rows[0].before = T.space;
    rows.at(-1).after = T.space;
    return rows;
  }

  // A drawing as svg.mjs reads it, read once for each tree.
  #drawingOf(tree) {
    let drawing = this.#drawings.get(tree);
    if (!drawing) {
      drawing = readDrawing(tree, this.#report);
      this.#drawings.set(tree, drawing);
    }
    return drawing;
  }

  // A drawing's paths as a line, at a scale, every path in one colour where `colour` is given.
  #drawingLine(tree, scale, colour = null) {
    const drawing = this.#drawingOf(tree);
    const paths = drawing.paths.map((p) => ({
      segments: p.segments.map((s) => [s[0], ...s.slice(1).map((v) => v * scale)]),
      fill: colour && p.fill ? colour : p.fill,
      stroke: colour && p.stroke ? colour : p.stroke,
      strokeWidth: p.strokeWidth * scale,
      dash: p.dash?.map((v) => v * scale),
    }));
    return { ...shapes([]), width: drawing.width * scale, height: drawing.height * scale, paths };
  }

  // A diagram: its paths, then its text set in the book's own font, then the links round
  // its boxes. It is drawn at `zoom` of its size, smaller where the column or the page is,
  // and stands in the middle of the column.
  #diagram(b, ctx) {
    const G = this.#style.figure;
    const P = this.#style.page;
    const drawing = this.#drawingOf(b.svg.tree);
    if (!(drawing.width > 0 && drawing.height > 0)) return [];
    const scale = Math.min(G.zoom, ctx.width / drawing.width, (P.height - P.top - P.bottom) / drawing.height);
    const row = this.#row(drawing.height * scale, ctx);
    const left = ctx.left + (ctx.width - drawing.width * scale) / 2;
    // All of it is one figure of the structure, which the diagram's label describes.
    const node = element("Figure", ctx.node, { alt: b.label ?? "" });
    row.items.push({ x: left, y: 0, line: this.#drawingLine(b.svg.tree, scale), node });
    for (const t of drawing.texts) {
      const style = {
        family: G.family,
        weight: t.bold ? G.bold : 400,
        italic: t.italic,
        size: t.size * scale,
        leading: 1,
        colour: t.colour,
      };
      const line = this.#text.line(t.text, style);
      const shift = t.anchor === "middle" ? 0.5 : t.anchor === "end" ? 1 : 0;
      row.items.push({ x: left + t.x * scale - shift * line.width, y: t.y * scale - line.baseline, line, node });
    }
    const links = drawing.links.map((l) => ({
      x: l.x * scale,
      y: l.y * scale,
      width: l.width * scale,
      height: l.height * scale,
      link: { to: l.to, text: l.text },
    }));
    if (links.length) row.items.push({ x: left, y: 0, line: { ...shapes([]), links }, node });
    row.before = G.space;
    row.after = G.space;
    return [row];
  }

  #figure(b, ctx) {
    const G = this.#style.figure;
    if (!b.image) return this.#diagram(b, ctx);
    // As large as the website shows it, and no larger than the column or a page.
    const P = this.#style.page;
    let width = b.image.width * PX * (b.scale ?? 1);
    let height = b.image.height * PX * (b.scale ?? 1);
    const fit = Math.min(1, ctx.width / width, (P.height - P.top - P.bottom) / height);
    width *= fit;
    height *= fit;
    const row = this.#row(height, ctx);
    row.items.push({
      x: ctx.left,
      y: 0,
      line: { ...shapes([]), width, height, images: [{ x: 0, y: 0, width, height, src: b.image.src }] },
      // The picture is a figure of the structure, described as the page describes it.
      node: element("Figure", ctx.node, { alt: b.image.alt || b.label || "" }),
    });
    row.before = G.space;
    row.after = G.space;
    return [row];
  }

  // A tinted box with a title: on the twinBASIC documentation, what an add-in adds to the IDE.
  #box(b, ctx) {
    const A = this.#style.box;
    const frame = { x: ctx.left, width: ctx.width, fill: A.fill, radius: A.radius };
    const inner = {
      ...ctx,
      left: ctx.left + A.padX,
      width: ctx.width - 2 * A.padX,
      frames: [...ctx.frames, frame],
      node: element("Div", ctx.node),
    };
    const title = this.#paragraph({ inlines: b.title, id: null }, inner, {
      base: { ...ctx.base, weight: A.titleWeight },
      space: 0,
    });
    if (title.length) {
      title.at(-1).after = A.titleAfter;
      title.at(-1).keep = KEEP;
    }
    return this.#framed([...title, ...this.#blocks(b.blocks, inner)], inner, frame, A.padTop, A.padBottom, A.space);
  }

  // The line a reader clicks on the website to unfold what follows: here, a line that
  // stays with what follows.
  #summary(b, ctx) {
    const S = this.#style.summary;
    const rows = this.#paragraph(b, ctx, { base: { ...ctx.base, weight: S.weight }, space: 0 });
    if (rows.length) {
      rows[0].before = S.before;
      rows.at(-1).after = S.after;
      rows.at(-1).keep = KEEP;
    }
    return rows;
  }
}

// How wide each column of a table is, from the narrowest each can be (its widest word)
// and the widest it need be (its longest line), in the room the columns share. Where
// every column can be as wide as it need be, what is left over is shared in proportion;
// where not, each gets its narrowest and a share of the rest in proportion to what it
// lacks; where even the narrowest do not fit, the room is shared in their proportion,
// and the words that are then too wide are cut.
export function columnWidths(min, max, room) {
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  const least = sum(min);
  const most = sum(max);
  if (most <= room) return max.map((m) => (most > 0 ? m + ((room - most) * m) / most : room / max.length));
  if (least <= room) return min.map((m, j) => m + ((room - least) * (max[j] - m)) / (most - least));
  return min.map((m) => (room * m) / least);
}

// Rectangles as a line, which is what a row's items are.
function shapes(rects) {
  return { width: 0, height: 0, baseline: 0, texts: [], rects, links: [], anchors: [], images: [] };
}
