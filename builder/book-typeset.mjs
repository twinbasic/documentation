// What the build needs to set the book's volumes on its lanes (tbdocs.mjs: writePdf,
// typesetPlan, bookChart, the typesetVolume pieces and bookJoin; book/typeset/volumes.mjs
// sets a volume). Pure functions over the book.html the build writes.
//
//   bookPlan(html)              how many volumes the book has, and which of them holds
//                               the Build Info page's chart
//   withPaperChart(html, svg)   book.html with the chart for paper in place of the
//                               placeholder
//   bookPictures(html)          the addresses of the pictures book.html shows
//   bakeGroups(pictures, n)     the pictures shared among n bake pieces
//   joinPacks(packs)            the bake pieces' records in one shared buffer, for
//                               every lane (bookBake)
//   unpackPacks(sab)            the records again, as views of the shared buffer
//
// The chart is the build's own timings, so the volume that shows it is set last: once
// every task but the book's own has ended (bookChart). The other volumes are set as soon
// as book.html is written.

/** The chart's file in each tree; the sources hold a placeholder there. */
export const GANTT_SVG_REL = "assets/images/gantt.svg";
const GANTT_MARKER = `data-svg-src="${GANTT_SVG_REL}"`;
// A title page begins a volume (book.mjs's renderTitlePage, read.mjs's titlePage).
const TITLE_PAGE = /<section class="title-page"/g;
// A picture of the book, and its address (read.mjs's image).
const PICTURE = /<img\b[^>]*?\ssrc="([^"]*)"/g;

/**
 * @param {string} html book.html
 * @returns {{ volumes: number, chartVolume: number }} the volumes, at least one, and the
 *   one the chart is in, counted from 0; -1 where the book has no chart
 */
export function bookPlan(html) {
  const starts = [...html.matchAll(TITLE_PAGE)].map((m) => m.index);
  // Sections before the first title page are a volume of their own (bookVolumes).
  if (starts.length === 0 || /<section\b/.exec(html)?.index < starts[0]) starts.unshift(0);
  const marker = html.indexOf(GANTT_MARKER);
  const chartVolume =
    marker < 0
      ? -1
      : Math.max(
          0,
          starts.findLastIndex((at) => at < marker),
        );
  return { volumes: starts.length, chartVolume };
}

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
  for (const m of html.matchAll(PICTURE)) seen.add(m[1].replaceAll("&quot;", '"').replaceAll("&amp;", "&"));
  return [...seen];
}

/**
 * The pictures shared among `n` groups of about the same work, by their files' sizes: each
 * picture, largest first, goes to the group with the least so far. Empty groups are left out.
 *
 * @param {{ src: string, bytes: number }[]} pictures
 * @param {number} n
 * @returns {string[][]}
 */
export function bakeGroups(pictures, n) {
  const groups = Array.from({ length: Math.max(1, n) }, () => ({ bytes: 0, srcs: [] }));
  for (const { src, bytes } of [...pictures].sort((a, b) => b.bytes - a.bytes || (a.src < b.src ? -1 : 1))) {
    const least = groups.reduce((a, b) => (b.bytes < a.bytes ? b : a));
    least.srcs.push(src);
    least.bytes += bytes;
  }
  return groups.filter((g) => g.srcs.length).map((g) => g.srcs);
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
