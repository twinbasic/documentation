// Inline SVG Gantt chart for the build timeline.
// Replaces the client-side Mermaid renderer — no JS runtime needed.

import { escapeMarkup } from "./escape.mjs";

const COLORS = {
  Seeds: { light: "#86c7a3", dark: "#3d8b5e" },
  Spine: { light: "#6eb5d9", dark: "#3c7db0" },
  Render: { light: "#b09cd8", dark: "#8066a8" },
  Write: { light: "#e8a756", dark: "#c08030" },
  Index: { light: "#5cbcb0", dark: "#2b8a80" },
  Check: { light: "#e59ac6", dark: "#b35c8c" },
  Book: { light: "#c9b04f", dark: "#9a822a" },
  Boot: { light: "#e57373", dark: "#c62828" },
  Cold: { light: "#5b7fb5", dark: "#2c4a7c" },
  Env: { light: "#e8a756", dark: "#c08030" },
};

// The bands a main-thread task can be drawn in, top to bottom; the
// worker lanes go between Spine and Write. Render's main-thread tasks
// (dispatch, prepDest, prepPageDirs) are drawn in Spine. Index is the
// search index's tasks (tbdocs.mjs: indexSlices ... searchIndex), on the
// lanes and on the main thread, with the two the lanes wait for before
// them (symbolPlace, searchEntries). Book is the PDF book's volumes
// (tbdocs.mjs: typesetPlan, bookBake, bookChart, and the bake, piece and
// join pieces).
const BANDS = ["Seeds", "Spine", "Write", "Index", "Check", "Book"];
const BAND_OF = { Render: "Spine" };

const SECTION_W = 24;

const BOOT_STYLE = {
  cold: { label: "cold", cls: "cold" },
  // The second stage of a lane's boot (cpu-worker.mjs, loadRest).
  cold2: { label: "load", cls: "cold" },
  warmInit: { label: "warm", cls: "boot" },
  renderEnvInit: { label: "env", cls: "env" },
};
const SVG_W = 900;
const ROW_H = 20;
const BAR_H = 14;
const AXIS_H = 28;
const CHAR_W = 6.2;
const BAR_PAD = 4;

// The section each task is charted in, by task id. A timing that names
// its own `ganttSection` is charted there instead.
// biome-ignore format: a table, one entry per line
export const GANTT_SECTION = {
  config: "Seeds", buildInfo: "Seeds", scssLight: "Seeds", scssDark: "Seeds", scss: "Write", dot: "Spine",
  highlighterInit: "Seeds", loadData: "Seeds",
  discoverList: "Spine", discover: "Spine", vendorAssets: "Spine", nav: "Spine", markdownInit: "Spine", buildInit: "Spine",
  resolveBookChapters: "Spine",
  deriveRedirects: "Spine", deriveSitemap: "Spine", packTests: "Spine", downloadSizes: "Spine", packageApi: "Spine",
  dispatch: "Render", prepDest: "Render", prepPageDirs: "Render",
  renderJoin: "Render", flushJoin: "Write",
  writeAssets: "Write", searchData: "Write", symbolIndex: "Write", packageTests: "Write", writeAux: "Write",
  symbolPlace: "Index", searchEntries: "Index",
  indexSlices: "Index", indexMerge: "Index", indexTerms: "Index", searchIndex: "Index",
  archivePlan: "Write", archiveMid: "Write", archiveLate: "Write", helpArchive: "Write",
  writeOffline: "Write", bookPayload: "Write", writePdf: "Write", bookAssemble: "Book",
  linkJoin: "Check", checkBook: "Check", checkReport: "Check",
  typesetPlan: "Book", bookBake: "Book", bookChart: "Book",
};
const GANTT_SECTION_ORDER = ["Seeds", "Spine", "Render", "Write", "Index", "Check", "Book"];

// A process the main thread started and does not wait for (tbdocs.mjs's
// buildInfo task, the twinBASIC plug-in's addinFiles), as a bar of its own in
// the chart and an entry in the timing line: the task that started it is over
// at once, and says nothing of how long the process took. The bar ends when the
// main thread hears the answer, which is later than the answer by whatever task
// it was in the middle of.
export function chartProcess(scheduler, id, pending, start) {
  const done = () => scheduler.timings.set(id, { start, end: Date.now(), ganttSection: "Seeds" });
  pending.then(done, done);
}
const CHECK_TASKS = new Set(["linkJoin", "checkBook", "checkReport"]);

// The scheduler's timings, relative to the first start and grouped by
// section, as renderGantt takes them.
export function groupGanttTimings(timings, { check = false } = {}) {
  if (timings.size === 0) return null;
  const t0 = Math.min(...[...timings.values()].map((t) => t.start));

  const grouped = new Map(GANTT_SECTION_ORDER.map((s) => [s, []]));
  for (const [id, { start, end, t3, workerStart, workerEnd, lane, consolidate, ganttSection }] of [
    ...timings.entries(),
  ].sort((a, b) => a[1].start - b[1].start)) {
    if (id.endsWith("Join")) continue;
    // Without --check these are no-ops; charting three zero-width bars
    // would only make a plain build's Gantt harder to read.
    if (!check && CHECK_TASKS.has(id)) continue;
    const section = ganttSection ?? GANTT_SECTION[id];
    if (!section) throw new Error(`gantt: task ${id} has no section; add it to GANTT_SECTION`);
    if (!grouped.has(section)) grouped.set(section, []);
    const entry = { id, start: start - t0, end: end - t0 };
    if (t3 != null) entry.t3 = t3 - t0;
    if (workerStart != null) {
      entry.workerStart = workerStart - t0;
      entry.workerEnd = workerEnd - t0;
    }
    if (lane != null) entry.lane = lane;
    if (consolidate) entry.consolidate = true;
    grouped.get(section).push(entry);
  }
  return grouped;
}

// The chart's marks, in the two forms it is written in. On screen they are elements with
// classes, which the style element colours for either theme. On paper (the PDF book,
// whose typesetter reads paths, text and colours given on each element, and no class,
// style or rotation; book/typeset/svg.mjs) a bar and a grid line are paths, every
// colour is the light palette's, a faded bar is its colour mixed with white, and a band's
// name is set across its margin, which is wider for it.
const LIGHT = {
  gl: "#333333",
  gs: "#333333",
  ga: "#666666",
  gg: "#e0e0e0",
  ...Object.fromEntries(Object.entries(COLORS).map(([s, c]) => [`gb-${s.toLowerCase()}`, c.light])),
};
const PAPER_SECTION_W = 60;

// A colour as hexadecimal, `share` of it over white.
function overWhite(hex, share) {
  const mix = (i) => Math.round(share * parseInt(hex.slice(i, i + 2), 16) + (1 - share) * 255);
  return `#${[1, 3, 5].map((i) => mix(i).toString(16).padStart(2, "0")).join("")}`;
}

function marks(paper) {
  const sectionW = paper ? PAPER_SECTION_W : SECTION_W;
  return {
    sectionW,
    line(x1, y1, x2, y2) {
      return paper
        ? `<path d="M${x1},${y1}L${x2},${y2}" fill="none" stroke="${LIGHT.gg}" stroke-width=".5"/>`
        : `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="gg" stroke-width=".5"/>`;
    },
    bar(x, y, w, h, cls, faded = false) {
      if (!paper)
        return `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}" rx="2"${faded ? ' opacity="0.7"' : ""}/>`;
      const fill = faded ? overWhite(LIGHT[cls], 0.7) : LIGHT[cls];
      const r = Math.min(2, w / 2, h / 2);
      const d =
        `M${rd(x + r)},${y}H${rd(x + w - r)}A${r},${r} 0 0 1 ${rd(x + w)},${rd(y + r)}` +
        `V${rd(y + h - r)}A${r},${r} 0 0 1 ${rd(x + w - r)},${rd(y + h)}H${rd(x + r)}` +
        `A${r},${r} 0 0 1 ${x},${rd(y + h - r)}V${rd(y + r)}A${r},${r} 0 0 1 ${rd(x + r)},${y}Z`;
      return `<path d="${d}" fill="${fill}"/>`;
    },
    text(x, y, cls, size, label, anchor = "start") {
      const at = anchor === "start" ? "" : ` text-anchor="${anchor}"`;
      return paper
        ? `<text x="${x}" y="${y}"${at} fill="${LIGHT[cls]}" font-size="${size}">${escapeMarkup(label)}</text>`
        : `<text x="${x}" y="${y}"${at} class="${cls}" font-size="${size}">${escapeMarkup(label)}</text>`;
    },
    // A band's name, at the middle of its rows (`ly`).
    band(name, ly) {
      if (paper)
        return `<text x="4" y="${rd(ly + 4)}" fill="${LIGHT.gs}" font-size="11" font-weight="bold">${escapeMarkup(name)}</text>`;
      const lx = Math.round(SECTION_W / 2);
      return `<text x="${lx}" y="${ly}" class="gs" font-size="12" text-anchor="middle" dominant-baseline="central" transform="rotate(-90,${lx},${ly})">${escapeMarkup(name)}</text>`;
    },
  };
}

// The machine's lines (machine.mjs) in the top right corner, under the axis: the
// first band's tasks are all near the start, so the corner is empty.
const MACHINE_LINE_H = 13;

/**
 * The chart as SVG. `paper` writes it for the PDF book (marks, above), which
 * tbdocs.mjs's injectGanttChart puts into book.html. `machine` is the lines that
 * say what the build ran on (machine.mjs's machineLines), set in the top right
 * corner.
 */
export function renderGantt(grouped, { paper = false, machine = [] } = {}) {
  const m = marks(paper);
  const all = [...grouped.values()].flat();
  if (all.length === 0) return "";
  const maxT = Math.max(...all.map((t) => t.end));
  if (maxT <= 0) return "";

  // Any task with a lane ran on a worker — pull it into the Workers
  // section, tagged with its original section for bar colour. Any other
  // task goes in its section's band. A task the chart has no place for
  // fails the build rather than vanishing from the chart, as the Check
  // tasks and vendorAssets once did.
  const bands = new Map(BANDS.map((s) => [s, []]));
  const laneTasks = [];
  for (const [section, tasks] of grouped) {
    for (const t of tasks) {
      const band = t.lane == null ? bands.get(BAND_OF[section] ?? section) : null;
      if (t.lane != null && COLORS[section]) {
        t._color = section;
        laneTasks.push(t);
      } else if (band) band.push(t);
      else throw new Error(`gantt: the chart has no place for task ${t.id} in section "${section}"`);
    }
  }
  const mainSections = [...bands];

  const lanes = new Map();
  for (const t of laneTasks) {
    if (!lanes.has(t.lane)) lanes.set(t.lane, []);
    lanes.get(t.lane).push(t);
  }
  for (const tasks of lanes.values()) tasks.sort((a, b) => a.workerStart - b.workerStart);
  const sortedLanes = [...lanes.entries()].sort((a, b) => a[0] - b[0]);

  let rows = sortedLanes.length;
  for (const [, tasks] of mainSections) rows += tasks.length;
  const h = AXIS_H + rows * ROW_H + 5;
  const chartW = SVG_W - m.sectionW - 20;
  const xOf = (t) => m.sectionW + (t / maxT) * chartW;

  const tick = niceInterval(maxT);
  const ticks = [];
  for (let t = 0; t <= maxT + 0.5; t += tick) ticks.push(t);

  const o = [];
  // Its own width and height, in px, as a Graphviz diagram has them in pt: the
  // figure it is shown in (render.mjs, figurePlugin) shrinks to its figure, so
  // an SVG with only a percentage width has no size of its own to shrink to,
  // and the stylesheet's `max-width: 100%` already fits it to the column.
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SVG_W} ${h}" width="${SVG_W}" height="${h}">`);
  o.push(`<title>Build task timeline</title>`);

  // Dark palette rule bodies (theme-neutral selectors); emitted below under
  // both the no-JS system default and an explicit [data-theme="dark"] choice,
  // mirroring the dark-theme mixin in docs/_sass/custom/_theme.scss.
  const darkRules = [
    `.gl{fill:#e6e1e8}`,
    `.gs{fill:#e6e1e8}`,
    `.ga{fill:#959396}`,
    `.gg{stroke:#44434d}`,
    ...Object.entries(COLORS).map(([s, c]) => `.gb-${s.toLowerCase()}{fill:${c.dark}}`),
  ];
  const darkScoped = (prefix) => darkRules.map((r) => `${prefix} ${r}`).join("");
  const css = [
    // Same stack the page uses (docs/_sass/custom/_fonts.scss). The chart
    // is inlined into the DOM, not loaded through <img>, so the
    // self-hosted face applies here as it does to surrounding prose.
    `.gantt{font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}`,
    `.gl{fill:#333}.gs{fill:#333;font-weight:600}.ga{fill:#666}.gg{stroke:#e0e0e0}`,
    ...Object.entries(COLORS).map(([s, c]) => `.gb-${s.toLowerCase()}{fill:${c.light}}`),
    `@media (prefers-color-scheme:dark){${darkScoped("html:not([data-theme=light])")}}`,
    darkScoped("html[data-theme=dark]"),
  ];
  if (!paper) {
    o.push(`<style>${css.join("")}</style>`);
    o.push(`<g class="gantt">`);
  } else o.push(`<g>`);

  for (const t of ticks) {
    const x = rd(xOf(t));
    o.push(m.line(x, AXIS_H, x, h - 5));
    o.push(m.text(x, AXIS_H - 10, "ga", 10, fmtMs(t), "middle"));
  }

  machine.forEach((line, i) => {
    o.push(m.text(SVG_W - 8, AXIS_H + 14 + i * MACHINE_LINE_H, "ga", 10, line, "end"));
  });

  let y = AXIS_H;

  // Seeds, Spine (with dispatch / prepDest folded in)
  for (const [section, tasks] of mainSections.slice(0, 2)) {
    if (tasks.length === 0) continue;
    y = renderMainSection(o, m, section, tasks, y, xOf);
  }

  // Workers — one row per lane, individual task bars
  if (sortedLanes.length > 0) {
    o.push(m.line(0, y, SVG_W, y));
    o.push(m.band("Workers", rd(y + (sortedLanes.length * ROW_H) / 2)));
    for (let li = 0; li < sortedLanes.length; li++) {
      const [, tasks] = sortedLanes[li];
      const ty = rd(y + ROW_H / 2 + 3.5);
      const by = rd(y + (ROW_H - BAR_H) / 2);
      for (const t of tasks) {
        const bx = rd(xOf(t.workerStart));
        const bw = rd(Math.max(xOf(t.workerEnd) - xOf(t.workerStart), 1));
        let cls;
        if (t._color === "Boot") {
          const base = t.id.replace(/:.*/, "");
          cls = `gb-${BOOT_STYLE[base]?.cls ?? "boot"}`;
        } else {
          cls = `gb-${(t._color || "render").toLowerCase()}`;
        }
        o.push(m.bar(bx, by, bw, BAR_H, cls));
        const lbl = workerLabel(t);
        if (lbl.length * CHAR_W + BAR_PAD * 2 <= bw) o.push(m.text(rd(bx + BAR_PAD), ty, "gl", 11, lbl));
      }
      y += ROW_H;
    }
  }

  // Write, Index, Check, Book
  for (const [section, tasks] of mainSections.slice(2)) {
    if (tasks.length === 0) continue;
    y = renderMainSection(o, m, section, tasks, y, xOf);
  }

  o.push(`</g></svg>`);
  return o.join("\n");
}

function renderMainSection(o, m, section, tasks, y, xOf) {
  o.push(m.line(0, y, SVG_W, y));
  const cls = `gb-${section.toLowerCase()}`;
  o.push(m.band(section, rd(y + (tasks.length * ROW_H) / 2)));
  for (let i = 0; i < tasks.length; i++) {
    const t = tasks[i];
    const bx = rd(xOf(t.start));
    const bw = rd(Math.max(xOf(t.end) - xOf(t.start), 1));
    const by = rd(y + (ROW_H - BAR_H) / 2);
    const ty = rd(y + ROW_H / 2 + 3.5);
    o.push(m.bar(bx, by, bw, BAR_H, cls));
    if (t.t3 != null) {
      const t3x = rd(xOf(t.t3));
      const t3w = rd(Math.max(t3x - (bx + bw), 1));
      const t3h = Math.round(BAR_H / 2);
      const t3by = rd(by + BAR_H - t3h);
      o.push(m.bar(rd(bx + bw), t3by, t3w, t3h, cls, true));
    }
    const lbl = taskLabel(t);
    const textW = lbl.length * CHAR_W;
    if (textW + BAR_PAD * 2 <= bw) o.push(m.text(rd(bx + BAR_PAD), ty, "gl", 11, lbl));
    else if (bx + bw + 4 + textW <= SVG_W) o.push(m.text(rd(bx + bw + 4), ty, "gl", 11, lbl));
    else o.push(m.text(rd(bx - 4), ty, "gl", 11, lbl, "end"));
    y += ROW_H;
  }
  return y;
}

function niceInterval(max) {
  for (const c of [100, 200, 250, 500, 1000, 2000, 2500, 5000]) if (max / c <= 10) return c;
  return Math.ceil(max / 10000) * 1000;
}

function fmtMs(ms) {
  return `${Math.floor(ms / 1000)}.${String(ms % 1000).padStart(3, "0")}`;
}

function taskLabel(t) {
  let s = t.id.replace(":", " ");
  if (t.workerStart != null) {
    const d = t.end - t.start;
    if (d > 0) {
      const a = Math.round(((t.workerStart - t.start) / d) * 100);
      const b = Math.round(((t.workerEnd - t.workerStart) / d) * 100);
      s += ` (${a}%+${b}%)`;
    }
  }
  return s;
}

function workerLabel(t) {
  const base = t.id.replace(/:.*/, "").replace(/ w\d+$/, "");
  return BOOT_STYLE[base]?.label ?? base;
}

function rd(n) {
  return Math.round(n * 10) / 10;
}
