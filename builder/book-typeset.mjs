// What the build needs to set the book's volumes on its lanes (tbdocs.mjs: writePdf,
// typesetPlan, the bake, piece and join pieces, bookBake, bookChart and bookJoin;
// book/typeset/volumes.mjs does their work): functions over the book.html the build writes,
// and over the buffers the lanes share.
//
//   withPaperChart(html, svg)   book.html with the chart for paper in place of the
//                               placeholder
//   bookPictures(html)          the addresses of the pictures book.html shows
//   bakeOrder(pictures)         the order the bake pieces take the pictures in
//   newBakeShare()              the shared buffer the assembly's lane writes what the
//   writeBakeShare(sab, share)  bake pieces need into, and reads it on theirs, and
//   readBakeShare(sab)          from which each bake takes the next picture when it is
//   takePictures(sab, order)    free
//   joinPacks(packs)            the bake pieces' records in one shared buffer, for
//                               every lane (bookBake)
//   unpackPacks(sab)            the records again, as views of the shared buffer
//   bookChunks(html, options)   each volume's pieces: the sections each sets, where they
//                               are in book.html, and what the piece needs of the
//                               sections before it (book.mjs's setChunk)
//   bookIds(html)               every id of the book, with the volume it is in, and the
//                               ids that more than one element has
//
// The chart is the build's own timings, so the piece that shows it is set last: once
// every task but the book's own has ended (bookChart). The other pieces are set as soon
// as the pictures' work done ahead is.

import { HeadingLevels } from "../book/typeset/structure.mjs";

/** The chart's file in each tree; the sources hold a placeholder there. */
export const GANTT_SVG_REL = "assets/images/gantt.svg";
const GANTT_MARKER = `data-svg-src="${GANTT_SVG_REL}"`;
// A title page begins a volume (book.mjs's renderTitlePage, read.mjs's titlePage).
const TITLE_PAGE = /<section class="title-page"/g;
// A picture of the book, and its address (read.mjs's image).
const PICTURE = /<img\b[^>]*?\ssrc="([^"]*)"/g;
// A section of the book: a child of <body>, which is a title page or an article (read.mjs's
// book and section). No article holds another.
const SECTION = /<(?:section class="title-page"|article class="([^"]*)")/g;
// A heading of a page, and its level (read.mjs's block).
const HEADING_TAG = /<h([1-6])\b|<h7-stub\b/g;
// An id, and a title page's file.
const ID = /<[a-zA-Z][\w-]*\b[^>]*?\sid="([^"]*)"/g;
const FILE = /<section class="title-page"[^>]*\sdata-file="([^"]*)"/;
// An attribute's text, its entities read, as the reader has it.
// The weight of the book a piece is cut at (bookChunks): characters of book.html and bytes of
// pictures, about a tenth of the first volume, the largest.
const CHUNK_WEIGHT = 2_000_000;
const attribute = (text) => text.replaceAll("&quot;", '"').replaceAll("&amp;", "&");

/**
 * book.html with `svg` in place of the drawing after the chart's marker, which is the
 * placeholder's. A book with no Build Info page is given back as it is.
 */
export function withPaperChart(html, svg) {
  const idx = html.indexOf(GANTT_MARKER);
  const svgStart = idx < 0 ? -1 : html.indexOf("<svg", idx);
  const svgEnd = svgStart < 0 ? -1 : html.indexOf("</svg>", svgStart);
  if (svgEnd < 0) return html;
  return html.slice(0, svgStart) + svg + html.slice(svgEnd + 6);
}

/**
 * The addresses of the pictures book.html shows, each once, as the typesetter's reader
 * gives them: the attribute with its entities read. An address read otherwise than the
 * reader reads it costs only the work done ahead for it (baked.mjs), never a byte.
 *
 * @param {string} html
 * @returns {string[]}
 */
export function bookPictures(html) {
  const seen = new Set();
  for (const m of html.matchAll(PICTURE)) seen.add(attribute(m[1]));
  return [...seen];
}

/**
 * The order the bakes take the pictures in: the largest file first. A picture's work is
 * not in proportion to its file's size (a blur or a large bitmap costs more than its bytes
 * say), so the bakes do not share the pictures out ahead: each takes the next one when it is
 * free (takePictures), and the size only puts the long ones first, where they cannot be
 * left until last.
 *
 * @param {{ src: string, bytes: number }[]} pictures
 * @returns {string[]}
 */
export function bakeOrder(pictures) {
  return [...pictures].sort((a, b) => b.bytes - a.bytes || (a.src < b.src ? -1 : 1)).map((p) => p.src);
}

// The most the bake share may hold: some hundreds of kilobytes of addresses and paths.
const BAKE_SHARE_MAX = 64 * 1024 * 1024;
// The bake share: the next picture to take (Atomics), the JSON's length, then the JSON.
const SHARE_NEXT = 0;
const SHARE_LENGTH = 4;
const SHARE_JSON = 8;

/**
 * The shared buffer through which the bake pieces get what they need of the assembly
 * (bookPayload broadcasts it, bookAssemble's lane writes it, each bake reads it): growable,
 * since its size is known only once the book is assembled. Through it a bake depends on the
 * assembly lane to lane, with no step on the main thread between them, and the bakes take
 * the pictures from it one at a time.
 *
 * @returns {SharedArrayBuffer}
 */
export function newBakeShare() {
  return new SharedArrayBuffer(SHARE_JSON, { maxByteLength: BAKE_SHARE_MAX });
}

/**
 * Writes the pictures, in the order the bakes take them (bakeOrder), and their files into
 * the bake share. A share left unwritten holds a length of 0. The lane writes it before its
 * task is marked done, and a bake reads it only after, so the scheduler's atomic count
 * orders them.
 *
 * @param {SharedArrayBuffer} sab
 * @param {{ pictures: { src: string, bytes: number }[], files: [string, string][] }} share
 */
export function writeBakeShare(sab, { pictures, files }) {
  const json = Buffer.from(JSON.stringify({ order: bakeOrder(pictures), files }), "utf8");
  sab.grow(SHARE_JSON + json.length);
  new Uint8Array(sab).set(json, SHARE_JSON);
  new DataView(sab).setUint32(SHARE_LENGTH, json.length, true);
}

/**
 * What writeBakeShare wrote, or null where the assembly wrote nothing.
 *
 * @param {SharedArrayBuffer} sab
 * @returns {{ order: string[], files: [string, string][] } | null}
 */
export function readBakeShare(sab) {
  const length = new DataView(sab).getUint32(SHARE_LENGTH, true);
  if (length === 0) return null;
  return JSON.parse(Buffer.from(new Uint8Array(sab, SHARE_JSON, length)).toString("utf8"));
}

/**
 * The pictures one bake takes: each time it is ready for another, the next of `order` that
 * no bake has taken, until none is left. Every bake iterates over its own, at the same time.
 *
 * @param {SharedArrayBuffer} sab the bake share
 * @param {string[]} order readBakeShare's
 * @returns {Generator<string>}
 */
export function* takePictures(sab, order) {
  const next = new Int32Array(sab, SHARE_NEXT, 1);
  for (;;) {
    const i = Atomics.add(next, 0, 1);
    if (i >= order.length) return;
    yield order[i];
  }
}

/**
 * The bake pieces' records (Baked.pack) in one SharedArrayBuffer, which bookBake sends to
 * every lane: the number of packs, each one's length, then the packs.
 *
 * @param {Uint8Array[]} packs
 * @returns {SharedArrayBuffer}
 */
export function joinPacks(packs) {
  const head = 4 * (1 + packs.length);
  const sab = new SharedArrayBuffer(head + packs.reduce((n, p) => n + p.byteLength, 0));
  const words = new DataView(sab);
  const bytes = new Uint8Array(sab);
  words.setUint32(0, packs.length, true);
  let at = head;
  packs.forEach((p, i) => {
    words.setUint32(4 * (1 + i), p.byteLength, true);
    bytes.set(p, at);
    at += p.byteLength;
  });
  return sab;
}

/** The packs joinPacks put together, as views of its buffer. */
export function unpackPacks(sab) {
  const words = new DataView(sab);
  const count = words.getUint32(0, true);
  const packs = [];
  let at = 4 * (1 + count);
  for (let i = 0; i < count; i++) {
    const length = words.getUint32(4 * (1 + i), true);
    packs.push(new Uint8Array(sab, at, length));
    at += length;
  }
  return packs;
}

/**
 * Each volume's pieces (book.mjs's setChunk), from the book.html the build wrote. A volume
 * runs from a title page to the next. A piece begins where a page does, at a title page or
 * a divider, and runs to the divider where its weight reaches `target`: the length of its
 * text and the sizes of the pictures it shows. A piece also begins at the title page or
 * divider before the Build Info page's chart, whatever the weight before it, so that the
 * piece that waits for the chart is short. So the pieces follow from the book alone,
 * and the volumes are the same bytes whatever the machine's lanes.
 *
 * Each piece says what it needs of the sections before it in its volume: whether a part has
 * begun (`partOpen`), and the headings open (`headings`), worked out as the typesetter
 * types them: a title page's title and a part's are of level 1, a chapter divider's of
 * level 2, a silent divider has none, and a page's headings are its <h1> to <h6>, and
 * <h7-stub> of level 7, in their order.
 *
 * @param {string} html book.html
 * @param {{ pictureBytes?: Map<string, number>, target?: number }} [options] the sizes of
 *   the pictures' files, by the address book.html gives
 * @returns {{ headEnd: number, tailStart: number, volumes: { chunks: object[], startPart:
 *   { start: number, end: number } | null }[] }} where book.html's head ends and its tail
 *   begins; for each volume the last part divider before it, whose name its pages show
 *   beside their numbers until a part of its own begins; each chunk `{ from, to, start, end, partOpen,
 *   headings, chart, weight, codes }`: its sections, counted from 0 in the book, where they are in
 *   book.html, whether it holds the Build Info page's chart, and the codes its pictures'
 *   text is drawn with
 */
export function bookChunks(html, { pictureBytes = new Map(), target = CHUNK_WEIGHT } = {}) {
  const body = html.indexOf("<body");
  const headEnd = html.indexOf(">", body) + 1;
  const tailStart = html.lastIndexOf("</body>");
  const sections = [];
  for (const m of html.matchAll(SECTION)) {
    const classes = m[1] === undefined ? ["title-page"] : m[1].split(/\s+/);
    const kind =
      m[1] === undefined
        ? "title"
        : classes.includes("part-divider")
          ? "part"
          : classes.includes("chapter-divider")
            ? "chapter"
            : "page";
    sections.push({ start: m.index, kind, silent: classes.includes("silent") });
  }
  sections.forEach((section, i) => {
    section.end = i + 1 < sections.length ? sections[i + 1].start : tailStart;
    section.weight = section.end - section.start;
  });
  let at = 0;
  for (const m of html.matchAll(PICTURE)) {
    while (at + 1 < sections.length && sections[at + 1].start <= m.index) at++;
    if (sections[at]) sections[at].weight += pictureBytes.get(attribute(m[1])) ?? 0;
  }
  const marker = html.indexOf(GANTT_MARKER);
  // The title page or divider that begins the run of pages holding the chart: a piece
  // always begins there, so that the piece that waits for the chart (bookChart) holds
  // as little else as the book allows. _book.yml gives the Build Info page a chapter
  // of its own, so that piece is its divider and the page alone.
  let chartRun = -1;
  if (marker >= 0)
    sections.forEach((section, i) => {
      if (section.kind !== "page" && section.start <= marker) chartRun = i;
    });
  const volumes = [];
  let levels = null;
  let partOpen = false;
  let chunk = null;
  let lastPart = null;
  sections.forEach((section, i) => {
    if (section.kind === "title" || volumes.length === 0) {
      volumes.push({ chunks: [], startPart: lastPart });
      levels = new HeadingLevels();
      partOpen = false;
      chunk = null;
    }
    if (!chunk || (section.kind !== "page" && (chunk.weight >= target || i === chartRun))) {
      chunk = {
        from: i,
        to: i,
        start: section.start,
        end: section.end,
        partOpen,
        headings: levels.state(),
        chart: false,
        weight: 0,
      };
      volumes.at(-1).chunks.push(chunk);
    }
    chunk.to = i;
    chunk.end = section.end;
    chunk.weight += section.weight;
    if (marker >= section.start && marker < section.end) chunk.chart = true;
    if (section.kind === "title") levels.type(1);
    else if (section.kind === "part") {
      if (!section.silent) levels.type(1);
      partOpen = true;
      lastPart = { start: section.start, end: section.end };
    } else if (section.kind === "chapter") {
      if (!section.silent) levels.type(2);
    } else
      for (const m of html.slice(section.start, section.end).matchAll(HEADING_TAG))
        levels.type(m[1] ? Number(m[1]) : 7);
  });
  // Each piece of a volume draws the pictures' text with codes of its own, which the
  // join maps to the merged fonts' glyphs (joined-font.mjs): the two-byte codes, shared
  // out evenly.
  for (const { chunks } of volumes) {
    const limit = Math.floor(0x10000 / chunks.length);
    chunks.forEach((c, i) => {
      c.codes = { base: i * limit, limit };
    });
  }
  return { headEnd, tailStart, volumes };
}

/**
 * Every id of the book, with the volume it is in (counted from 0) and that volume's file,
 * and the ids more than one element has. A volume runs from a title page to the next.
 *
 * @param {string} html book.html
 * @param {string} fallback the file of a volume whose title page names none
 * @returns {{ volumeOf: Map<string, number>, files: string[], twice: string[] }}
 */
export function bookIds(html, fallback) {
  const starts = [...html.matchAll(TITLE_PAGE)].map((m) => m.index);
  if (starts.length === 0 || /<section\b|<article\b/.exec(html)?.index < starts[0]) starts.unshift(0);
  const files = starts.map((start) => FILE.exec(html.slice(start, start + 2000))?.[1] ?? fallback);
  const volumeOf = new Map();
  const twice = new Set();
  let v = 0;
  for (const m of html.matchAll(ID)) {
    while (v + 1 < starts.length && starts[v + 1] <= m.index) v++;
    const id = attribute(m[1]);
    if (volumeOf.has(id)) twice.add(id);
    else volumeOf.set(id, v);
  }
  return { volumeOf, files: files.map(attribute), twice: [...twice] };
}
