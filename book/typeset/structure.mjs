// The book's logical structure, which a tagged PDF holds beside its pages: a tree of
// elements (a section, a heading, a paragraph, a list and its items, a table and its
// cells, a figure, a link), each saying which of the pages' content is its own. A screen
// reader reads the book by it, and a tool that copies or reflows text takes the order
// and the kind of each piece from it.
//
// The layout (blocks.mjs, book.mjs) makes the elements as it sets the blocks, and names
// on each thing it places the element that thing is content of. The painter (paint.mjs)
// marks the content as it draws it, which is what gives an element its content, and
// makes the elements only a line knows of: a link, and a picture in a line of text. The
// writer (pdf.mjs) writes the tree.
//
//   element   { type, parent, kids, alt?, scope?, numbering?, box? }
//     type        a standard structure type of PDF 1.7: Document, Part, Sect, Div,
//                 BlockQuote, H1 to H6, P, L, LI, Lbl, LBody, Table, THead, TBody, TR,
//                 TH, TD, Figure, Code, Link
//     kids        in reading order: elements, and what the painter and the writer add,
//                 { page, mcid } for marked content of a page and { annotation, page }
//                 for a link's rectangle
//     alt         a figure's description
//     scope       "Column" or "Row": what a table's heading cell is the heading of
//     numbering   a list's markers: "Decimal", "Disc", "Circle" or "Square"
//     box         { page, left, top, right, bottom }: where on its page a figure is,
//                 which the painter works out
//
// An element that comes to hold no content, in itself or in what is under it, is not
// written: a paragraph of no lines, or what the layout made for rows that were never
// placed.

export const TYPES = new Set([
  "Document",
  "Part",
  "Sect",
  "Div",
  "BlockQuote",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "P",
  "L",
  "LI",
  "Lbl",
  "LBody",
  "Table",
  "THead",
  "TBody",
  "TR",
  "TH",
  "TD",
  "Figure",
  "Code",
  "Link",
]);

/**
 * A new element, the last of its parent's kids so far.
 *
 * @param {string} type
 * @param {object | null} parent null for the tree's root
 * @param {{ alt?: string, scope?: string, numbering?: string }} [props]
 */
export function element(type, parent, props = {}) {
  if (!TYPES.has(type)) throw new Error(`"${type}" is no structure type the book uses`);
  const made = { type, parent, kids: [], ...props };
  parent?.kids.push(made);
  return made;
}

/**
 * The headings' types, in the order the book has them. A heading of the structure is
 * one level under the nearest heading before it that the book's HTML puts at a higher
 * level, whatever the difference between the two: the book's build puts a chapter's
 * title at the level of its divider and leaves the sections of the same page two levels
 * down, and a structure whose levels skip one is at fault. The first heading is H1.
 */
export class HeadingLevels {
  #open = [];

  /** @param {number} level the heading's level in the book's HTML, from 1 */
  type(level) {
    while (this.#open.length && this.#open.at(-1).level >= level) this.#open.pop();
    const depth = Math.min((this.#open.at(-1)?.depth ?? 0) + 1, 6);
    this.#open.push({ level, depth });
    return `H${depth}`;
  }

  /** The headings open now, each `{ level, depth }`: what seed takes. */
  state() {
    return this.#open.map((h) => ({ ...h }));
  }

  /**
   * Begins after the headings `open` (state): a piece of a volume (book.mjs's setChunk)
   * gives its headings the types they have in the whole volume.
   */
  seed(open) {
    this.#open = open.map((h) => ({ ...h }));
  }
}

/** Whether a kid of an element is an element itself. */
export const isElement = (kid) => kid.kids !== undefined;

// The element of each link, by the link a line names (lines.mjs): one for a link
// however many lines, and pages, its text is on.
const LINKS = new WeakMap();

/**
 * The element of a link whose text is content of `parent`: made where the link is first
 * met, which is where it stands among its parent's kids.
 *
 * @param {object | null} parent the element the line is content of
 * @param {object} link a line's link, `{ uri }` or `{ to }`
 * @returns {object | null} none where the line is content of no element
 */
export function linkElement(parent, link) {
  let made = LINKS.get(link);
  if (!made && parent) {
    made = element("Link", parent);
    LINKS.set(link, made);
  }
  return made ?? null;
}

/**
 * Makes a figure's box take in a rectangle of a page (a Content's `page`), measured from
 * the page's top left.
 */
export function growBox(figure, page, x, y, width, height) {
  const box = figure.box;
  if (!box) figure.box = { page, left: x, top: y, right: x + width, bottom: y + height };
  else if (box.page === page) {
    box.left = Math.min(box.left, x);
    box.top = Math.min(box.top, y);
    box.right = Math.max(box.right, x + width);
    box.bottom = Math.max(box.bottom, y + height);
  }
}
