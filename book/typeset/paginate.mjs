// A column of rows (blocks.mjs) cut into pages of a given height.
//
// Rows are placed top to bottom. Between two rows the larger of the first's `after` and
// the second's `before` is left, and nothing above the first row of a page. A page ends
// only after a row whose `keep` allows it:
//
//   - rows joined by `keep` of 1 or more are placed together, on the next page if they do
//     not fit on this one, where they fit on a page at all (a callout);
//   - where they do not, the rows joined by `keep` of 2 are placed together in the same
//     way (a heading and what follows it, two lines at a paragraph's start and end);
//   - where even those are taller than a page, the rows are placed one by one.
//
// A row that begins a page brings the rows its `repeat` names, placed before it and
// marked `repeated`: the head of a table that goes on from the page before.
//
// A row with `room` begins a page where less than that is left for it on this one: the
// first row of a section that goes on from the section before it.
//
// A row taller than a whole page cannot be placed inside one. It is put on a page of its
// own and reported: the layout must not make such a row.

const EPS = 0.001;

/**
 * @param {object[]} rows
 * @param {number} height the height of a page's text
 * @param {(message: string, row: object) => void} [report] called for a row taller than a page
 * @returns {{ row: object, y: number }[][]} the pages, each its rows with the distance of
 *   each from the top of the page's text
 */
export function paginate(rows, height, report = () => {}) {
  const pages = [];
  let page;
  let y;
  let last;
  const open = () => {
    page = [];
    pages.push(page);
    y = 0;
    last = null;
  };
  const gap = (above, row) => (above ? Math.max(above.after, row.before) : 0);
  // The height rows i to j take below the row `above`, or at the top of a page.
  const extent = (i, j, above) => {
    let h = 0;
    for (let k = i, prev = above; k <= j; prev = rows[k++]) h += gap(prev, rows[k]) + rows[k].height;
    return h;
  };
  // The last of the rows joined to row i by a `keep` of at least `strength`.
  const joined = (i, strength) => {
    let j = i;
    while (j + 1 < rows.length && rows[j].keep >= strength) j++;
    return j;
  };
  const put = (row, repeated) => {
    y += gap(last, row);
    page.push(repeated ? { row, y, repeated } : { row, y });
    y += row.height;
    last = row;
  };
  const place = (i, j) => {
    // A row that begins a page brings the rows it repeats: a table's head.
    if (page.length === 0) for (const row of rows[i].repeat ?? []) put(row, true);
    for (let k = i; k <= j; k++) put(rows[k], false);
  };
  // The height rows i to j take at the top of a page, with the rows row i repeats.
  const fresh = (i, j) => {
    let h = 0;
    let prev = null;
    for (const row of rows[i].repeat ?? []) {
      h += gap(prev, row) + row.height;
      prev = row;
    }
    return h + extent(i, j, prev);
  };

  open();
  for (let i = 0; i < rows.length; ) {
    if (page.length && rows[i].room && y + gap(last, rows[i]) + rows[i].room > height + EPS) open();
    let j = -1;
    for (const strength of [1, 2]) {
      const end = joined(i, strength);
      if ((page.length ? y + extent(i, end, last) : fresh(i, end)) <= height + EPS) j = end;
      else if (page.length && fresh(i, end) <= height + EPS) {
        open();
        j = end;
      }
      if (j >= 0) break;
    }
    if (j < 0) {
      // Not even the rows that must stay together fit on a page: this row goes alone.
      j = i;
      if (page.length && y + extent(i, i, last) > height + EPS) open();
      if (rows[i].height > height + EPS)
        report(`a row ${rows[i].height.toFixed(1)}pt tall does not fit in a page's ${height.toFixed(1)}pt`, rows[i]);
    }
    place(i, j);
    i = j + 1;
  }
  return pages;
}
