// The book as a PDF: each section's rows (blocks.mjs) cut into pages (paginate.mjs) and
// drawn (paint.mjs), with what belongs to the book as a whole: the running head and the
// page number of each page, the links from one place in the book to another, the
// bookmarks, and a named destination for every id.
//
// The title page and each divider have pages of their own. The page sections that follow
// one another with the same role (a chapter's pages, say) are a run: their rows are one
// column, so a section begins on the page the one before it ends on, below a space
// (style.mjs's `section`). A page's running head is that of the section its first row
// belongs to.
//
// Nothing in the text names a page number, so the runs are set one after another in a
// single pass. A link into the book is joined to its place once every page is known.
//
// The book is in volumes, each from a title page to the next (bookVolumes), and each is
// set as a PDF of its own: typesetBook sets the sections it is given, and a link to a
// place in another volume opens that volume's file at the destination its id names.

import { BlockSetter, plainText } from "./blocks.mjs";
import { Faces } from "./faces.mjs";
import { TextSetter } from "./lines.mjs";
import { paginate } from "./paginate.mjs";
import { paintLine, paintPage } from "./paint.mjs";
import { PdfDocument } from "./pdf.mjs";
import { PictureDrawer } from "./picture.mjs";
import { element } from "./structure.mjs";
import { STYLE, syntaxColours } from "./style.mjs";

const EPS = 0.01;
// A link into the book shows its place this far below the top of the window.
const ABOVE = 6;
// An id that can name a destination (pdf.mjs's setDestinations).
const NAMEABLE = /^[ -~]+$/;

// The bookmarks as a tree, from the listed headings in the book's order: a heading is
// under the nearest one before it of a higher level.
function outlineTree(entries) {
  const root = { level: 0, children: [] };
  const open = [root];
  for (const entry of entries) {
    while (open.at(-1).level >= entry.level) open.pop();
    const node = { level: entry.level, title: entry.title, to: entry.to, closed: entry.closed, children: [] };
    open.at(-1).children.push(node);
    open.push(node);
  }
  return root.children;
}

/**
 * The book's volumes: each begins at a title page and runs to the next. A book whose first
 * section is no title page is one volume. `file` is the name the title page gives, or null.
 *
 * @param {{ title: string, sections: object[] }} book read.mjs's readBook result
 * @returns {{ file: string | null, title: string, from: number, to: number }[]} each volume's
 *   sections, counted from 1 as typesetBook's `sections` counts them
 */
export function bookVolumes(book) {
  const volumes = [];
  book.sections.forEach((section, at) => {
    if (section.type === "title-page" || volumes.length === 0) {
      const title =
        section.type === "title-page"
          ? [plainText(section.title), plainText(section.subtitle)].filter(Boolean).join(", ")
          : book.title;
      volumes.push({ file: section.file ?? null, title, from: at + 1, to: at + 1 });
    }
    volumes.at(-1).to = at + 1;
  });
  return volumes;
}

/**
 * @param {{ lang: string, title: string, sections: object[] }} book read.mjs's readBook result
 * @param {object} options
 * @param {Record<string, object>} options.lightPalette the syntax colours (builder/highlight-theme.mjs)
 * @param {(src: string) => { width: number, height: number, rgba: Uint8Array }} options.pixels
 *   the pixels of a picture, by the address the book gives it
 * @param {(src: string) => string} options.svg the text of a picture that is SVG, by its address
 * @param {{ from: number, to: number }} [options.sections] the sections to set, counted
 *   from 1, where not the whole book: one volume, say (bookVolumes).
 * @param {boolean} [options.partial] whether a link to a place in a section not set, and
 *   in no other file, is expected and left out; otherwise it is a problem. It is, where
 *   only some sections are set and the caller says nothing.
 * @param {(id: string) => string | null} [options.elsewhere] the file of another volume
 *   that has the id, or null: a link to it opens that file at the destination the id
 *   names there
 * @param {string} [options.title] the file's title, where not the book's
 * @param {typeof STYLE} [options.style]
 * @param {Faces} [options.faces]
 * @param {{ objectsPerStream?: number }} [options.writer] how the file is written (pdf.mjs's PdfWriter)
 * @param {import("./baked.mjs").Baked | null} [options.baked] the pictures' work done ahead,
 *   taken in place of doing it; the file is the same bytes either way
 * @returns {{ bytes: Buffer, pageCount: number, problems: string[], sections: object[],
 *   remote: { id: string, file: string }[], named: Set<string> }}
 *   `problems` lists what the layout could not set as the book means it; the file is
 *   written all the same, for looking at. `remote` lists the ids the links to other
 *   files go to, and `named` the file's own named destinations, so that a caller that
 *   sets every volume can see each link find its place.
 */
export function typesetBook(
  book,
  {
    lightPalette,
    pixels,
    svg,
    sections = null,
    partial = sections != null,
    elsewhere = () => null,
    title = book.title,
    style = STYLE,
    faces = new Faces(),
    writer = {},
    baked = null,
  },
) {
  const problems = [];
  let where = "";
  const report = (message) => problems.push(where ? `${message} (${where})` : message);
  const text = new TextSetter(faces, style, report);
  const blocks = new BlockSetter(text, style, { syntax: syntaxColours(lightPalette), report });
  const doc = new PdfDocument(
    {
      title,
      lang: book.lang,
      creator: "twinBASIC documentation",
      producer: "tbdocs book typesetter",
    },
    writer,
    { baked },
  );
  // A picture that cannot be read is reported, and its place on the page is left empty.
  // A picture that is SVG is drawn by the PDF's own operators (picture.mjs), once however
  // many pages show it; what it holds that is not drawn as it means is reported.
  const unreadable = new Set();
  const drawer = new PictureDrawer(doc, faces);
  const drawn = new Map();
  const picture = (src) => {
    if (unreadable.has(src)) return null;
    try {
      if (!/\.svg$/i.test(src)) return doc.image(src, () => pixels(src));
      if (!drawn.has(src))
        drawn.set(
          src,
          drawer.draw(svg(src), (message) => report(`the picture ${src}: ${message}`), style.acceptedPictures?.[src]),
        );
      return drawn.get(src);
    } catch (e) {
      unreadable.add(src);
      report(`the picture ${src} cannot be drawn: ${e.message}`);
      return null;
    }
  };

  const P = style.page;
  const F = style.furniture;
  const column = { width: P.width - P.left - P.right, height: P.height - P.top - P.bottom };
  const places = new Map();
  const pending = [];
  const listed = [];
  const summary = [];
  let part = "";
  let number = 0;

  // The book's structure (structure.mjs): the document, under it the title page, the
  // front matter's pages and the parts, under a part its foreword and its chapters, and
  // under a chapter its pages. A part's and a chapter's divider are the first content
  // of the part and of the chapter.
  const root = element("Document", null);
  let partNode = null;
  let chapterNode = null;

  // What a section is set as, and which furniture its pages have. A title is a heading
  // of the structure at the level the bookmarks list it at; a silent divider's is none.
  const rowsOf = (section) => {
    if (section.type === "page") {
      return {
        rows: blocks.page(section, element("Sect", chapterNode ?? partNode ?? root)),
        head: section.role === "chapter" ? section.running : "",
        foot: section.role === "front-matter" ? "number" : "part",
      };
    }
    if (section.type === "title-page") {
      const T = style.titlePage;
      const title = { level: 1, title: plainText(section.title), closed: false };
      return {
        rows: blocks.titles(
          [
            T.top,
            { inlines: section.title, style: T.title, level: 1, outline: title },
            { inlines: section.subtitle, style: T.subtitle },
            T.footerTop,
            ...section.footer.map((inlines) => ({ inlines, style: T.footer })),
          ],
          section.id,
          element("Sect", root),
        ),
      };
    }
    const isPart = section.type === "part";
    if (isPart) {
      partNode = element("Part", root);
      chapterNode = null;
    } else chapterNode = element("Sect", partNode ?? root);
    const S = isPart ? style.part : style.chapter;
    const title = section.title;
    const outline = section.silent
      ? null
      : { level: isPart ? 1 : 2, title: plainText(title.inlines), closed: title.closed };
    const level = section.silent ? undefined : isPart ? 1 : 2;
    const entries = [S.top];
    if (isPart) entries.push({ inlines: section.number, style: S.number });
    entries.push({ inlines: title.inlines, style: S.title, level, id: title.id, outline });
    if (section.subtitle) entries.push({ inlines: section.subtitle, style: S.subtitle, width: S.subtitleWidth });
    return { rows: blocks.titles(entries, section.id, isPart ? partNode : chapterNode), foot: isPart ? "" : "part" };
  };

  // The running head and the page number: one line each, set flush right. Neither is
  // content of the book's structure: each is marked as what a page repeats.
  const furnish = (content, head, foot) => {
    const right = P.width - P.right;
    for (const [words, baseline, kind] of [
      [head, F.head, "Header"],
      [foot, P.height - F.foot, "Footer"],
    ]) {
      if (!words) continue;
      const line = text.line(words, F);
      paintLine(doc, content, line, right - line.width, baseline - line.baseline, picture, null, kind);
    }
  };

  // The run being gathered: the sections whose rows share pages. `owner` gives the
  // section each row belongs to.
  let run = null;

  // Cuts the run into pages and draws them.
  const setRun = () => {
    if (!run) return;
    const { rows, foot, parts, owner } = run;
    run = null;
    const pages = paginate(rows, column.height, (message, row) => {
      where = owner.get(row).where;
      report(message);
    });
    const start = doc.pageCount;

    for (const placed of pages) {
      number++;
      const at = doc.pageCount;
      // The section the page's first row belongs to, which the running head names.
      let top = null;
      for (const { row, y, repeated } of placed) {
        const own = owner.get(row);
        where = own.where;
        if (!repeated) {
          top ??= own;
          own.first ??= at;
          own.last = at;
        }
        if (y < -EPS || y + row.height > column.height + EPS) report("a row lies outside the page's text");
        for (const item of row.items) {
          const reach = Math.max(item.line.width, ...item.line.rects.map((r) => r.x + r.width));
          if (item.x < -EPS || item.x + reach > column.width + EPS)
            report(`a line reaches ${(item.x + reach - column.width).toFixed(1)}pt outside the text's column`);
        }
      }
      top ??= parts[0];
      where = top.where;
      const painted = paintPage(doc, placed, { width: P.width, height: P.height, top: P.top, left: P.left }, picture);
      // Before the first part there is no part to name beside the number.
      const numbered = foot === "number" || !part ? String(number) : `${part}${F.separator}${number}`;
      furnish(painted.content, top.head, foot ? numbered : "");
      const links = [];
      for (const link of painted.links) {
        if (link.uri != null) links.push(link);
        else {
          const { x, y, width, height, element: of, text: says } = link;
          const joined = { x, y, width, height, to: null, element: of, text: says };
          links.push(joined);
          pending.push({ links, link: joined, id: link.to, where });
        }
      }
      const index = doc.addPage(painted.content, P.width, links);
      for (const { id, y } of painted.anchors) {
        if (!places.has(id)) places.set(id, { page: index, y: Math.max(0, y - ABOVE) });
      }
      for (const entry of painted.outline)
        listed.push({ ...entry, to: { page: index, y: Math.max(0, entry.y - ABOVE) } });
    }
    where = parts[0].where;
    const placedRows = pages.reduce((n, page) => n + page.filter((p) => !p.repeated).length, 0);
    if (placedRows !== rows.length) report(`${rows.length} rows were set and ${placedRows} placed`);
    // A section's pages are those its rows are on: the first and the last may be shared
    // with its neighbours. One with no rows alone in its run has the run's empty page.
    for (const own of parts) {
      const alone = own.first == null && parts.length === 1;
      summary.push({
        index: own.index,
        type: own.type,
        running: own.running,
        firstPage: (own.first ?? start) + 1,
        pages: own.first == null ? (alone ? pages.length : 0) : own.last - own.first + 1,
      });
    }
  };

  book.sections.forEach((section, at) => {
    // A part's pages are numbered from 1; its divider is the page before, and shows no number.
    const skipped = sections && (at + 1 < sections.from || at + 1 > sections.to);
    if (section.type === "part" || skipped) setRun();
    if (section.type === "part") {
      part = section.running;
      number = skipped ? 0 : -1;
    }
    if (skipped) return;
    // Where the section is, for a problem's message. Kept apart from `where`, which setting
    // the run before this one moves to that run's sections.
    const here = section.type === "page" ? `in "${section.running}"` : `on a ${section.type}`;
    where = here;
    const { rows, head = "", foot = "" } = rowsOf(section);
    const role = section.type === "page" ? section.role : null;
    // A page section goes on from the one before it where both have the same role.
    const joins = run != null && role != null && run.role === role;
    if (!joins) {
      setRun();
      run = { role, foot, rows: [], parts: [], owner: new Map() };
    } else if (rows.length) {
      rows[0].before = Math.max(rows[0].before, style.section.before);
      rows[0].room = style.section.room;
    }
    const own = {
      index: at + 1,
      type: section.type,
      running: section.running ?? "",
      head,
      where: here,
      first: null,
      last: null,
    };
    run.parts.push(own);
    for (const row of rows) {
      run.rows.push(row);
      run.owner.set(row, own);
    }
  });
  setRun();

  where = "";
  const remote = [];
  for (const { links, link, id, where: from } of pending) {
    const place = places.get(id);
    const file = place ? null : elsewhere(id);
    if (place) link.to = place;
    else if (file) {
      // A place in another volume: the link opens that file at the destination its id
      // names there, which only a printable ASCII id has.
      link.remote = { file, name: id };
      remote.push({ id, file });
      if (!NAMEABLE.test(id)) problems.push(`a link goes to "#${id}" in ${file}, which no address can open (${from})`);
    } else {
      links.splice(links.indexOf(link), 1);
      // With only some sections set, a link may well go to one that is not among them.
      if (!partial) problems.push(`a link goes to "#${id}", which the layout placed nowhere (${from})`);
    }
  }
  // Every id placed is a named destination too, so that an address can open the book at
  // it. An id the writer cannot name is reported and has none; the links to it hold good.
  const named = new Map();
  for (const [id, place] of places) {
    if (NAMEABLE.test(id)) named.set(id, place);
    else problems.push(`the id "${id}" is not printable ASCII, so no address can open the book at it`);
  }
  doc.setDestinations(named);
  doc.setOutline(outlineTree(listed));
  doc.setStructure(root);
  return {
    bytes: doc.finish(),
    pageCount: doc.pageCount,
    problems,
    sections: summary,
    remote,
    named: new Set(named.keys()),
  };
}
