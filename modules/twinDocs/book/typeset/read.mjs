// book.html as the document the typesetter sets: the one closed vocabulary of sections,
// blocks and inline content that the book's build writes, and nothing else. The reader
// knows no CSS and no HTML beyond this. A tag, a class, an attribute or a nesting it has
// no rule for is a fault, reported with where it is, and the book is not read: what the
// layout was never told about must not reach a page by accident.
//
// The document (readBook's result):
//
//   book      { lang, title, sections, ids }   ids: each id under its section's number, from 0
//   section   { type: "title-page", id, file, lang, title, subtitle, footer }
//               a title page begins a volume; file is the PDF it is set as, or null; lang is
//               its language where it is not the book's, or null
//             { type: "part", id, silent, running, number, title, subtitle }
//             { type: "chapter-divider", id, silent, title, subtitle }
//             { type: "page", role, subChapter, chaptered, id, closed, running, blocks }
//               role is "front-matter", "part-foreword" or "chapter"
//   a divider's title is { id, closed, inlines }; a silent divider's has no id, and is
//   no heading: the outline does not list it
//
//   block     { type: "heading", level, id, closed, divider, inlines }
//             { type: "paragraph", id, implicit, inlines }
//             { type: "summary", id, inlines }
//             { type: "list", ordered, id, role, items: [{ id, blocks }] }
//               role is null, "command-index", or "contents": the list of a page's own
//               headings, which the build writes where the page asks for one, whether
//               or not it is also a command index
//             { type: "definitions", entries: [{ term: true, id, inlines } | { term: false, blocks }] }
//             { type: "table", head: [row], body: [row] }, row { id, cells: [{ header, align, inlines }] }
//             { type: "code", language, lines: [[{ text, cls }]] }
//             { type: "quote", blocks }
//             { type: "alert", kind, title, labels, icon, blocks }
//             { type: "box", title, blocks }
//               a box with a title: a <div> of one class, whatever it is, that begins with a
//               <span> holding a <span> of that class with "-title" added (builder/render.mjs,
//               titledBox)
//             { type: "figure", kind, tall, scale, label, image | svg }
//             { type: "footnotes", items: [{ id, blocks }] }
//             { type: "rule" }
//             { type: "page-break" }    what follows it begins a page
//   an implicit paragraph is text that stood beside blocks in a list item or a definition
//
//   inline    { type: "text", text }
//             { type: "strong" | "em" | "kbd" | "sup" | "sub", id, children }
//             { type: "link", href, to, id, note, children }   to: the id an internal link goes to
//             { type: "code", text, hidden }                   hidden: a prefix that is not shown
//             { type: "image", src, alt, width, height }
//             { type: "break" }
//
// White space is settled here, as HTML settles it: outside code a run of it is one space,
// none at the start or the end of a block or beside a line break; inside code it is kept.

import { parseDocument } from "htmlparser2";

const SPACES = /[ \t\n\r\f]+/g;
const isBlank = (s) => !/[^ \t\n\r\f]/.test(s);
const classesOf = (node) => (node.attribs.class ?? "").split(/[ \t\n\r\f]+/).filter(Boolean);
// A comment or a declaration (a drawing's <!DOCTYPE>) is no content, and is passed over.
const isAside = (node) => node.type === "comment" || node.type === "directive";
// A child that is content: not an aside, and not the white space between elements.
const isContent = (node) => !isAside(node) && (node.type !== "text" || !isBlank(node.data));

// The title of a <div> of the class `cls` that is a box (the document's "box"), or null.
const boxTitle = (node, cls) => {
  const head = node.children.find(isContent);
  const title = head?.type === "tag" && head.name === "span" && head.children.find((c) => c.type === "tag");
  return title && title.name === "span" && classesOf(title).includes(`${cls}-title`) ? title : null;
};

// The tags that are inline content. A <span> is not among them: each use of it has a rule of its own.
const INLINE = new Set(["a", "strong", "b", "em", "code", "kbd", "sup", "sub", "br", "img"]);
const HEADING = /^h([1-6])$/;
// The id of the list of a page's headings (builder/render.mjs), before the book's build
// puts the page's id in front of it.
const CONTENTS_ID = "markdown-toc";
const ALERT_KINDS = { note: "info", tip: "light-bulb", important: "report", warning: "alert", caution: "stop" };
// Classes a page gives a heading for the website's sake, which mean nothing on paper.
const HEADING_CLASSES = ["no_toc", "toc", "la-aware", "dep-aware", "ts-aware"];
const MAX_PROBLEMS = 40;

export class BookReadError extends Error {
  constructor(problems) {
    const shown = problems.slice(0, MAX_PROBLEMS);
    const more = problems.length > shown.length ? `\n  ... and ${problems.length - shown.length} more` : "";
    super(`book.html holds what the typesetter has no rule for:\n  ${shown.join("\n  ")}${more}`);
    this.name = "BookReadError";
    this.problems = problems;
  }
}

class Reader {
  problems = [];
  // Each id, under the number of the section it is in, counted from 0.
  ids = new Map();
  at = 0;
  targets = [];
  running = "";
  heading = "";
  sectionId = null;

  // ---- faults ---------------------------------------------------------------

  text(node) {
    if (node.type === "text") return node.data;
    let s = "";
    for (const c of node.children ?? []) s += this.text(c);
    return s;
  }

  describe(node) {
    if (node.type === "text") return JSON.stringify(node.data.replace(SPACES, " ").trim().slice(0, 50));
    if (!node.name) return `a ${node.type} node`;
    const cls = node.attribs?.class ? ` class="${node.attribs.class}"` : "";
    const inside = this.text(node).replace(SPACES, " ").trim().slice(0, 40);
    return `<${node.name}${cls}>${inside ? ` ${JSON.stringify(inside)}` : ""}`;
  }

  // Where the reader is, for a fault's message: the page's running head and the last heading read.
  place() {
    return [this.running && `in "${this.running}"`, this.heading && `after the heading "${this.heading}"`]
      .filter(Boolean)
      .join(", ");
  }

  problem(node, message, place = this.place()) {
    this.problems.push(`${message}: ${this.describe(node)}${place ? ` (${place})` : ""}`);
  }

  // Refuses a class or an attribute the element's rule does not name. `classes` are the
  // classes it may have, `attrs` the attributes besides class.
  check(node, { classes = [], attrs = [] } = {}) {
    for (const c of classesOf(node)) if (!classes.includes(c)) this.problem(node, `class "${c}" is not known here`);
    for (const a of Object.keys(node.attribs)) {
      if (a !== "class" && !attrs.includes(a)) this.problem(node, `attribute ${a} is not known here`);
    }
  }

  // The element's id, noted as a place a link can go to, with the section it is in.
  id(node) {
    const id = node.attribs.id;
    if (id === undefined) return null;
    if (this.ids.has(id)) this.problem(node, `the id "${id}" is on more than one element`);
    else this.ids.set(id, this.at);
    return id;
  }

  // The element children of a node that holds no text of its own.
  elements(node) {
    const out = [];
    for (const c of node.children) {
      if (c.type === "tag") out.push(c);
      else if (isContent(c)) this.problem(c, `text where <${node.name}> holds only elements`);
    }
    return out;
  }

  // The one child of a node with the given tag and class, or null with a fault.
  only(node, name, cls) {
    const kids = this.elements(node);
    const ok = kids.length === 1 && kids[0].name === name && (!cls || classesOf(kids[0]).includes(cls));
    if (!ok) this.problem(node, `expected one <${name}${cls ? ` class="${cls}"` : ""}> inside`);
    return ok ? kids[0] : null;
  }

  // ---- the book and its sections ----------------------------------------------

  book(root) {
    const html = root.children.find((c) => c.type === "tag" && c.name === "html");
    if (!html) throw new BookReadError(["there is no <html> element"]);
    this.check(html, { attrs: ["lang"] });
    const [head, body] = ["head", "body"].map((n) => html.children.find((c) => c.type === "tag" && c.name === n));
    if (!head || !body) throw new BookReadError(["<html> lacks its <head> or its <body>"]);
    let title = "";
    for (const c of this.elements(head)) {
      if (c.name === "title") title = this.text(c).trim();
      else if (c.name === "meta") this.check(c, { attrs: ["charset"] });
      else this.problem(c, "an element the head has no rule for");
    }
    this.check(body);
    const sections = [];
    for (const c of this.elements(body)) {
      this.at = sections.length;
      const section = this.section(c);
      if (section) sections.push(section);
    }
    // A part of the book (readBook's `fragment`) gives back the links it cannot judge,
    // each with the problem it is where no part of the book has the id.
    const unresolved = [];
    for (const { node, to, place } of this.targets) {
      if (this.ids.has(to)) continue;
      const message = `the link goes to "#${to}", which no element has as its id`;
      if (this.fragment)
        unresolved.push({ to, problem: `${message}: ${this.describe(node)}${place ? ` (${place})` : ""}` });
      else this.problem(node, message, place);
    }
    return { lang: html.attribs.lang ?? "", title, sections, ids: this.ids, unresolved };
  }

  section(node) {
    const cls = classesOf(node);
    this.running = "";
    this.heading = "";
    this.sectionId = node.attribs.id ?? null;
    if (node.name === "section" && cls.includes("title-page")) return this.titlePage(node);
    if (node.name !== "article") {
      this.problem(node, "an element the book's body has no rule for");
      return null;
    }
    if (cls.includes("part-divider")) return this.partDivider(node);
    if (cls.includes("chapter-divider")) return this.chapterDivider(node);
    const role = cls.includes("front-matter")
      ? "front-matter"
      : cls.includes("part-foreword")
        ? "part-foreword"
        : cls.includes("page")
          ? "chapter"
          : null;
    if (!role) {
      this.problem(node, "an article of no known kind");
      return null;
    }
    this.check(node, {
      classes: role === "chapter" ? ["page", "sub-chapter", "chaptered"] : [role],
      attrs: ["id", "data-pdf-bookmark-closed"],
    });
    const section = {
      type: "page",
      role,
      subChapter: cls.includes("sub-chapter"),
      chaptered: cls.includes("chaptered"),
      id: this.id(node),
      closed: "data-pdf-bookmark-closed" in node.attribs,
      running: "",
      blocks: [],
    };
    const kids = node.children.filter(isContent);
    const first = kids[0];
    if (first?.type === "tag" && first.name === "span" && classesOf(first).includes("header-string")) {
      this.check(first, { classes: ["header-string"] });
      section.running = this.text(first).replace(SPACES, " ").trim();
      this.running = section.running;
      kids.shift();
    } else this.problem(node, "the article does not begin with its running head");
    section.blocks = this.flow(kids, node, false);
    return section;
  }

  // A title page begins a volume; `data-file` names the file the volume is set as.
  titlePage(node) {
    this.check(node, { classes: ["title-page"], attrs: ["id", "data-file", "data-lang"] });
    const file = node.attribs["data-file"] ?? null;
    if (file !== null && !/^[^\\/:*?"<>|]+\.pdf$/i.test(file))
      this.problem(node, `the volume's file "${file}" is not the name of a PDF file in a folder`);
    const lang = node.attribs["data-lang"] ?? null;
    const section = { type: "title-page", id: this.id(node), file, lang, title: [], subtitle: [], footer: [] };
    for (const div of this.elements(node)) {
      const cls = classesOf(div);
      this.check(div, { classes: ["title-block", "title-footer"] });
      for (const c of div.name === "div" ? this.elements(div) : []) {
        const kind = classesOf(c)[0];
        this.check(c, { classes: [kind] });
        const inlines = this.inlines(c.children);
        if (cls.includes("title-block") && c.name === "h1" && kind === "book-title") section.title = inlines;
        else if (cls.includes("title-block") && c.name === "p" && kind === "book-subtitle") section.subtitle = inlines;
        else if (cls.includes("title-footer") && c.name === "p" && ["build-info", "copyright-line"].includes(kind))
          section.footer.push(inlines);
        else this.problem(c, "an element the title page has no rule for");
      }
    }
    return section;
  }

  // The title of a divider page: a heading, which the outline lists, or on a silent
  // divider a paragraph, which it does not.
  dividerTitle(node, silentClass) {
    if (classesOf(node).includes(silentClass)) {
      this.check(node, { classes: [silentClass] });
      return { id: null, closed: false, inlines: this.inlines(node.children) };
    }
    this.check(node, { attrs: ["id", "data-pdf-bookmark-closed"] });
    return {
      id: this.id(node),
      closed: "data-pdf-bookmark-closed" in node.attribs,
      inlines: this.inlines(node.children),
    };
  }

  partDivider(node) {
    this.check(node, { classes: ["part-divider", "silent"], attrs: ["id"] });
    const silent = classesOf(node).includes("silent");
    const section = { type: "part", id: this.id(node), silent, running: "", number: [], title: null, subtitle: null };
    for (const c of this.elements(node)) {
      const cls = classesOf(c);
      if (c.name === "span" && cls.includes("part-title-string")) {
        this.check(c, { classes: ["part-title-string"] });
        section.running = this.text(c).replace(SPACES, " ").trim();
      } else if (c.name === "p" && cls.includes("part-number")) {
        this.check(c, { classes: ["part-number"] });
        section.number = this.inlines(c.children);
      } else if (c.name === "p" && cls.includes("part-subtitle")) {
        this.check(c, { classes: ["part-subtitle"] });
        section.subtitle = this.inlines(c.children);
      } else if ((c.name === "h1" && !silent) || (c.name === "p" && silent && cls.includes("part-title-silent"))) {
        section.title = this.dividerTitle(c, "part-title-silent");
      } else this.problem(c, "an element a part's divider has no rule for");
    }
    if (!section.title) this.problem(node, "the part's divider has no title");
    return section;
  }

  chapterDivider(node) {
    this.check(node, { classes: ["chapter-divider", "silent"], attrs: ["id"] });
    const silent = classesOf(node).includes("silent");
    const section = { type: "chapter-divider", id: this.id(node), silent, title: null, subtitle: null };
    for (const c of this.elements(node)) {
      const cls = classesOf(c);
      if (c.name === "p" && cls.includes("chapter-subtitle")) {
        this.check(c, { classes: ["chapter-subtitle"] });
        section.subtitle = this.inlines(c.children);
      } else if ((c.name === "h2" && !silent) || (c.name === "p" && silent && cls.includes("chapter-title-silent"))) {
        section.title = this.dividerTitle(c, "chapter-title-silent");
      } else this.problem(c, "an element a chapter's divider has no rule for");
    }
    if (!section.title) this.problem(node, "the chapter's divider has no title");
    return section;
  }

  // ---- blocks -----------------------------------------------------------------

  // The blocks among a node's children. Where `mixed`, inline content may stand beside
  // the blocks, as in a list item, and each run of it is a paragraph of its own.
  flow(children, parent, mixed) {
    const blocks = [];
    let run = [];
    const flush = () => {
      const inlines = this.inlines(run);
      if (inlines.length) blocks.push({ type: "paragraph", id: null, implicit: true, inlines });
      run = [];
    };
    for (const c of children) {
      if (isAside(c)) continue;
      if (c.type === "text") {
        if (mixed) run.push(c);
        else if (!isBlank(c.data)) this.problem(c, `text where <${parent.name}> holds only blocks`);
      } else if (c.type !== "tag") this.problem(c, "something that is neither text nor an element");
      else if (INLINE.has(c.name)) {
        if (mixed) run.push(c);
        else this.problem(c, `inline content where <${parent.name}> holds only blocks`);
      } else {
        flush();
        const block = this.block(c);
        if (block) blocks.push(block);
      }
    }
    flush();
    return blocks;
  }

  block(node) {
    const name = node.name;
    const cls = classesOf(node);
    const heading = HEADING.exec(name);
    if (heading || name === "h7-stub") {
      this.check(node, { classes: HEADING_CLASSES, attrs: ["id", "data-pdf-bookmark-closed", "data-divider-heading"] });
      const block = {
        type: "heading",
        level: heading ? Number(heading[1]) : 7,
        id: this.id(node),
        closed: "data-pdf-bookmark-closed" in node.attribs,
        divider: "data-divider-heading" in node.attribs,
        inlines: this.inlines(node.children),
      };
      this.heading = this.text(node).replace(SPACES, " ").trim();
      return block;
    }
    if (name === "p") {
      this.check(node, { attrs: ["id"] });
      return { type: "paragraph", id: this.id(node), implicit: false, inlines: this.inlines(node.children) };
    }
    if (name === "span") {
      // What is left of a <details> element's <summary>, which the book's build unwraps.
      this.check(node, { attrs: ["id"] });
      return { type: "summary", id: this.id(node), inlines: this.inlines(node.children) };
    }
    if (name === "ul" || name === "ol") return this.list(node, null);
    if (name === "dl") return this.definitions(node);
    if (name === "table") return this.table(node);
    if (name === "blockquote") {
      this.check(node);
      return { type: "quote", blocks: this.flow(node.children, node, false) };
    }
    if (name === "hr") {
      this.check(node);
      return { type: "rule" };
    }
    if (name === "div") {
      if (cls.includes("highlighter-rouge")) return this.code(node);
      if (cls.includes("markdown-alert")) return this.alert(node);
      if (cls.includes("fig-wrap")) return this.figure(node);
      if (cls.includes("footnotes")) return this.footnotes(node);
      if (cls.includes("page-break")) {
        this.check(node, { classes: ["page-break"] });
        if (node.children.some(isContent)) this.problem(node, "a page break holds nothing");
        return { type: "page-break" };
      }
      if (cls.includes("command-index")) {
        this.check(node, { classes: ["command-index"] });
        const list = this.only(node, "ul");
        return list ? this.list(list, "command-index") : null;
      }
      const title = cls.length === 1 ? boxTitle(node, cls[0]) : null;
      if (title) return this.box(node, cls[0], title);
    }
    this.problem(node, "an element there is no rule for");
    return null;
  }

  list(node, role) {
    this.check(node, { attrs: ["id"] });
    const list = { type: "list", ordered: node.name === "ol", id: this.id(node), role, items: [] };
    // The build gives the list it makes of a page's headings this id, under the page's
    // own. It is that list whatever the website wraps it in to set it in columns.
    if (list.id != null && list.id === `${this.sectionId}-${CONTENTS_ID}`) list.role = "contents";
    for (const li of this.elements(node)) {
      if (li.name !== "li") {
        this.problem(li, "a list holds only items");
        continue;
      }
      this.check(li, { attrs: ["id"] });
      list.items.push({ id: this.id(li), blocks: this.flow(li.children, li, true) });
    }
    return list;
  }

  definitions(node) {
    this.check(node);
    const entries = [];
    for (const c of this.elements(node)) {
      if (c.name === "dt") {
        this.check(c, { attrs: ["id"] });
        entries.push({ term: true, id: this.id(c), inlines: this.inlines(c.children) });
      } else if (c.name === "dd") {
        this.check(c);
        entries.push({ term: false, blocks: this.flow(c.children, c, true) });
      } else this.problem(c, "a definition list holds only terms and definitions");
    }
    return { type: "definitions", entries };
  }

  table(node) {
    this.check(node);
    const table = { type: "table", head: [], body: [] };
    for (const part of this.elements(node)) {
      if (part.name !== "thead" && part.name !== "tbody") {
        this.problem(part, "a table holds a head and a body");
        continue;
      }
      this.check(part);
      for (const tr of this.elements(part)) {
        if (tr.name !== "tr") {
          this.problem(tr, "a table's head and body hold only rows");
          continue;
        }
        this.check(tr, { attrs: ["id"] });
        const row = { id: this.id(tr), cells: [] };
        for (const cell of this.elements(tr)) {
          if (cell.name !== "th" && cell.name !== "td") {
            this.problem(cell, "a table's row holds only cells");
            continue;
          }
          this.check(cell, { attrs: cell.name === "th" ? ["scope", "style"] : ["style"] });
          // The one inline style the book has: how a column is aligned.
          const style = cell.attribs.style;
          const align = style === undefined ? null : /^text-align: (left|right|center)$/.exec(style)?.[1];
          if (align === undefined) this.problem(cell, `the style "${style}" is not an alignment`);
          row.cells.push({ header: cell.name === "th", align: align ?? null, inlines: this.inlines(cell.children) });
        }
        (part.name === "thead" ? table.head : table.body).push(row);
      }
    }
    return table;
  }

  code(node) {
    const language = classesOf(node).find((c) => c.startsWith("language-"));
    this.check(node, { classes: ["highlighter-rouge", language] });
    if (!language) this.problem(node, "a code block names no language");
    const block = { type: "code", language: language?.slice("language-".length) ?? "", lines: [] };
    let code = null;
    for (const c of this.elements(node)) {
      const cls = classesOf(c);
      // The button that copies the code is the website's.
      if (c.name === "button" && cls.includes("copy-code")) continue;
      if (c.name === "div" && cls.includes("highlight")) {
        this.check(c, { classes: ["highlight"], attrs: ["tabindex"] });
        const pre = this.only(c, "pre", "highlight");
        if (pre) this.check(pre, { classes: ["highlight"] });
        code = pre && this.only(pre, "code");
      } else this.problem(c, "an element a code block has no rule for");
    }
    if (!code) return block;
    this.check(code);
    for (const line of code.children) {
      if (line.type !== "tag" || line.name !== "span" || !classesOf(line).includes("code-line")) {
        this.problem(line, "code that is not in a line of its own");
        continue;
      }
      this.check(line, { classes: ["code-line"] });
      const tokens = [];
      for (const t of line.children) {
        if (t.type === "text") tokens.push({ text: t.data, cls: null });
        else if (t.type === "tag" && t.name === "span" && t.children.every((x) => x.type === "text")) {
          const kind = classesOf(t)[0] ?? "";
          const colour = /^c(\d+)$/.exec(kind);
          this.check(t, { classes: [colour ? kind : "w"] });
          tokens.push({ text: this.text(t), cls: colour ? Number(colour[1]) : null });
        } else this.problem(t, "an element a line of code has no rule for");
      }
      // A line ends with its line break, and holds no other.
      for (let i = tokens.length - 1; i >= 0; i--) {
        if (tokens[i].text === "") continue;
        if (tokens[i].text.endsWith("\n")) tokens[i].text = tokens[i].text.slice(0, -1);
        break;
      }
      const kept = tokens.filter((t) => t.text !== "");
      if (kept.some((t) => t.text.includes("\n"))) this.problem(line, "a line of code that holds a line break");
      block.lines.push(kept);
    }
    return block;
  }

  alert(node) {
    const kind = classesOf(node)
      .find((c) => c.startsWith("markdown-alert-"))
      ?.slice("markdown-alert-".length);
    if (!(kind in ALERT_KINDS)) {
      this.problem(node, "a callout of no known kind");
      return null;
    }
    this.check(node, { classes: ["markdown-alert", `markdown-alert-${kind}`], attrs: ["role"] });
    const block = { type: "alert", kind, title: "", labels: [], icon: null, blocks: [] };
    const kids = node.children.filter(isContent);
    const head = kids[0];
    if (head?.type === "tag" && head.name === "p" && classesOf(head).includes("markdown-alert-title")) {
      this.check(head, { classes: ["markdown-alert-title"] });
      for (const c of head.children) {
        if (isAside(c)) continue;
        if (c.type === "text") block.title += c.data;
        else if (c.type !== "tag") this.problem(c, "something that is neither text nor an element");
        else if (c.name === "svg" && classesOf(c).includes(`octicon-${ALERT_KINDS[kind]}`)) block.icon = plainTree(c);
        else if (c.name === "span" && classesOf(c).includes("markdown-alert-label")) {
          this.check(c, { classes: ["markdown-alert-label"] });
          block.labels.push(this.text(c).replace(SPACES, " ").trim());
        } else if (c.name === "span" && classesOf(c).includes("w") && isBlank(this.text(c))) {
          this.check(c, { classes: ["w"] });
        } else this.problem(c, "an element a callout's title has no rule for");
      }
      block.title = block.title.replace(SPACES, " ").trim();
      if (!block.icon) this.problem(head, "the callout's title lacks the icon of its kind");
      kids.shift();
    } else this.problem(node, "the callout does not begin with its title");
    block.blocks = this.flow(kids, node, false);
    return block;
  }

  figure(node) {
    this.check(node, { classes: ["fig-wrap"], attrs: ["data-kind", "data-tall", "data-scale"] });
    const kind = node.attribs["data-kind"];
    if (kind !== "picture" && kind !== "diagram") this.problem(node, `a figure of the unknown kind "${kind}"`);
    const scale = node.attribs["data-scale"];
    if (scale !== undefined && !(Number(scale) > 0)) this.problem(node, `the figure's scale "${scale}" is no number`);
    const block = {
      type: "figure",
      kind,
      tall: "data-tall" in node.attribs,
      scale: scale === undefined ? null : Number(scale),
      label: null,
      image: null,
      svg: null,
    };
    for (const c of this.elements(node)) {
      const cls = classesOf(c);
      // The buttons that zoom, copy and download a figure are the website's.
      if (c.name === "div" && cls.includes("fig-controls")) continue;
      if (c.name !== "div" || !cls.includes("fig-container")) {
        this.problem(c, "an element a figure has no rule for");
        continue;
      }
      this.check(c, { classes: ["fig-container"], attrs: ["data-svg-src", "role", "aria-label"] });
      block.label = c.attribs["aria-label"] ?? null;
      const kids = this.elements(c);
      if (kids.length === 1 && kids[0].name === "img") block.image = this.image(kids[0]);
      else if (kids.length === 1 && kids[0].name === "svg") {
        block.svg = { source: c.attribs["data-svg-src"] ?? null, tree: plainTree(kids[0]) };
      } else this.problem(c, "a figure holds one picture or one drawing");
    }
    if (!block.image && !block.svg) this.problem(node, "the figure holds nothing");
    return block;
  }

  box(node, cls, title) {
    const [head, ...kids] = node.children.filter(isContent);
    this.check(node, { classes: [cls] });
    this.check(head);
    this.check(title, { classes: [`${cls}-title`] });
    return { type: "box", title: this.inlines(title.children), blocks: this.flow(kids, node, false) };
  }

  footnotes(node) {
    this.check(node, { classes: ["footnotes"], attrs: ["role"] });
    const list = this.only(node, "ol");
    const block = { type: "footnotes", items: [] };
    if (!list) return block;
    this.check(list);
    for (const li of this.elements(list)) {
      if (li.name !== "li") {
        this.problem(li, "a list holds only items");
        continue;
      }
      this.check(li, { attrs: ["id"] });
      block.items.push({ id: this.id(li), blocks: this.flow(li.children, li, true) });
    }
    return block;
  }

  // ---- inline content ------------------------------------------------------------

  image(node) {
    this.check(node, { attrs: ["src", "alt", "width", "height"] });
    const { src, alt = "", width, height } = node.attribs;
    if (!src || !(Number(width) > 0) || !(Number(height) > 0))
      this.problem(node, "a picture needs a file and its size");
    return { type: "image", src: src ?? "", alt, width: Number(width), height: Number(height) };
  }

  inline(node) {
    if (node.type === "text") return { type: "text", text: node.data };
    if (isAside(node)) return null;
    if (node.type !== "tag") {
      this.problem(node, "something that is neither text nor an element");
      return null;
    }
    const name = node.name;
    if (name === "strong" || name === "b" || name === "em" || name === "kbd" || name === "sup" || name === "sub") {
      this.check(node, { attrs: ["id"] });
      return { type: name === "b" ? "strong" : name, id: this.id(node), children: this.tree(node.children) };
    }
    if (name === "br") {
      this.check(node);
      return { type: "break" };
    }
    if (name === "img") return this.image(node);
    if (name === "code") {
      const cls = classesOf(node);
      if (cls.includes("highlighter-rouge")) {
        this.check(node, { classes: ["highlighter-rouge", cls.find((c) => c.startsWith("language-"))] });
        if (node.children.some((c) => c.type !== "text")) this.problem(node, "code in a line of text holds only text");
        return { type: "code", text: this.text(node), hidden: "" };
      }
      // The commonmark dialect gives its code no class.
      if (node.children.every((c) => c.type === "text")) {
        this.check(node);
        return { type: "code", text: this.text(node), hidden: "" };
      }
      // A command's name on the Keyboard Shortcuts page: its prefix is there for a search and is not shown.
      this.check(node);
      const prefix = node.children[0];
      const rest = node.children.slice(1);
      const ok =
        prefix?.type === "tag" &&
        prefix.name === "span" &&
        classesOf(prefix).includes("command-prefix") &&
        rest.every((c) => c.type === "text");
      if (!ok) {
        this.problem(node, "code with no language is a command's name, with its prefix first");
        return { type: "code", text: this.text(node), hidden: "" };
      }
      this.check(prefix, { classes: ["command-prefix"] });
      return { type: "code", text: rest.map((c) => c.data).join(""), hidden: this.text(prefix) };
    }
    if (name === "a") {
      const cls = classesOf(node);
      this.check(node, { classes: ["footnote", "reversefootnote"], attrs: ["href", "id", "rel", "role", "download"] });
      const href = node.attribs.href;
      const link = {
        type: "link",
        href: href ?? "",
        to: null,
        id: this.id(node),
        note: cls.includes("footnote") ? "reference" : cls.includes("reversefootnote") ? "back" : null,
        children: this.tree(node.children),
      };
      if (href === undefined) this.problem(node, "a link with no address");
      else if (href === "#") {
        // A page's link to its own top, which on the website is the address "#".
        link.to = this.sectionId;
        if (!link.to) this.problem(node, "a link to the top of a page that has no id");
      } else if (href.startsWith("#")) {
        link.to = href.slice(1);
        this.targets.push({ node, to: link.to, place: this.place() });
      } else if (!/^(?:https?:\/\/|mailto:)/.test(href))
        this.problem(node, `a link to "${href}", which is neither in the book nor on the web`);
      return link;
    }
    this.problem(node, "an element a line of text has no rule for");
    return null;
  }

  tree(nodes) {
    const out = [];
    for (const n of nodes) {
      const inline = this.inline(n);
      if (inline) out.push(inline);
    }
    return out;
  }

  // The inline content of a block, with its white space settled.
  inlines(nodes) {
    return settleSpaces(this.tree(nodes));
  }
}

// An <svg> element as plain data: { name, attrs, children }, with text as { text }.
function plainTree(node) {
  if (node.type === "text") return { text: node.data };
  return {
    name: node.name,
    attrs: { ...node.attribs },
    children: node.children.filter((c) => c.type === "text" || c.type === "tag").map(plainTree),
  };
}

// White space in a block's inline content, as HTML collapses it: a run is one space, and
// there is none at the block's start or end, after another space, or on either side of
// a line break. Code keeps its own, and counts as text that is not space. Text left
// empty, and an element left with nothing in it that no link goes to, are dropped.
function settleSpaces(inlines) {
  let last = null;
  let afterSpace = true;
  const trim = () => {
    if (last?.text.endsWith(" ")) last.text = last.text.slice(0, -1);
    last = null;
  };
  const settle = (list) => {
    for (const n of list) {
      if (n.type === "text") {
        let text = n.text.replace(SPACES, " ");
        if (afterSpace && text.startsWith(" ")) text = text.slice(1);
        n.text = text;
        if (text) {
          afterSpace = text.endsWith(" ");
          last = n;
        }
      } else if (n.type === "break") {
        trim();
        afterSpace = true;
      } else if (n.type === "code" || n.type === "image") {
        afterSpace = false;
        last = null;
      } else settle(n.children);
    }
  };
  settle(inlines);
  trim();
  const prune = (list) =>
    list.filter((n) => {
      if (n.type === "text") return n.text !== "";
      if (!n.children) return true;
      n.children = prune(n.children);
      return n.children.length > 0 || n.id != null;
    });
  return prune(inlines);
}

/**
 * The book, from the text of book.html.
 *
 * @param {string} html
 * @param {{ fragment?: boolean }} [options] `fragment`: html holds some of the book's
 *   sections, as a piece of a volume reads them (volumes.mjs). A link to an id it does not
 *   hold is then given back in `unresolved`, with the problem it is where the whole book
 *   holds no such id, and an id two parts share is not seen.
 * @returns {{ lang: string, title: string, sections: object[], ids: Map<string, number>,
 *   unresolved: { to: string, problem: string }[] }}
 * @throws {BookReadError} listing every tag, class, attribute and nesting the reader has
 *   no rule for, every id two elements share, and every link into the book that goes nowhere
 */
export function readBook(html, { fragment = false } = {}) {
  const reader = new Reader();
  reader.fragment = fragment;
  const book = reader.book(parseDocument(html));
  if (reader.problems.length) throw new BookReadError(reader.problems);
  return book;
}
