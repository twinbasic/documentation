// What the build needs to set the book's volumes on its lanes (tbdocs.mjs: writePdf,
// typesetPlan, bookChart, the typesetVolume pieces and bookJoin; book/typeset/volumes.mjs
// sets a volume). Pure functions over the book.html the build writes.
//
//   bookPlan(html)              how many volumes the book has, and which of them holds
//                               the Build Info page's chart
//   withPaperChart(html, svg)   book.html with the chart for paper in place of the
//                               placeholder
//
// The chart is the build's own timings, so the volume that shows it is set last: once
// every task but the book's own has ended (bookChart). The other volumes are set as soon
// as book.html is written.

/** The chart's file in each tree; the sources hold a placeholder there. */
export const GANTT_SVG_REL = "assets/images/gantt.svg";
const GANTT_MARKER = `data-svg-src="${GANTT_SVG_REL}"`;
// A title page begins a volume (book.mjs's renderTitlePage, read.mjs's titlePage).
const TITLE_PAGE = /<section class="title-page"/g;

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
