// Choose -- and check -- the accessibility scan's page sample.
//
// The scan is a sample of a dozen pages out of ~1,160, so what it can possibly
// report is decided entirely by which dozen.  That choice was made once, by hand,
// against a site that has since grown; by the time anyone looked, SAMPLE_PAGES
// spanned 2,175-2,694 elements against a site maximum of 5,231 and contained no
// page with a table, an image, a disclosure widget or a video card.  Rules for
// those constructs were in the run options and had nothing to run on.  The scan
// reported "0 violations" and was not wrong -- it was answering a narrower
// question than anyone reading it believed.
//
// Nothing about that failure announces itself.  A construct added to the docs
// today is simply never audited, and the gate stays green.  So the sample is
// derived from the built tree rather than maintained by hand:
//
//   --check    (default) every construct family the site uses is covered by at
//              least one sample page, or exit 1 naming the gaps.  No browser,
//              ~1 s; check.bat runs it before the scan itself.
//   --propose  greedy set cover -- cheapest page that covers the most
//              still-uncovered families, until everything is covered.  Seeds
//              from the current SAMPLE_PAGES, so it proposes what to *add*;
//              --fresh ignores the current set and covers from scratch, which
//              is the way to ask whether the existing pages still earn their
//              place.  Prints a SAMPLE_PAGES block for lib/axe-scan.mjs.
//   --census   what each family is, how many pages use it, and which page uses
//              it most.
//
// Cost matters to --propose because audit cost is super-linear in element count
// (k = 2.73; builder/PLAN-axe-perf.md §Phase 1), so the cheapest cover is not
// the smallest one.  Measured per-page costs come from a sweep
// (scripts/sweep_a11y.mjs) when one has been run; otherwise the fitted curve
// stands in, which is good enough to rank candidates.
//
// Usage:
//   node scripts/pick_a11y_sample.mjs              # --check
//   node scripts/pick_a11y_sample.mjs --propose
//   node scripts/pick_a11y_sample.mjs --census
//   node scripts/pick_a11y_sample.mjs --propose --sweep perf/results/a11y-sweep.jsonl
//   node scripts/pick_a11y_sample.mjs --propose --fresh   # ignore the current set
//
// Also parsed:
//   --root-dir DIR   tree to take the census from (default docs/_site-offline)
//   --budget MS      audit-time budget --propose may spend on the sample

import { readFileSync, existsSync } from "node:fs";
import { resolve, join, relative, sep } from "node:path";
import {
  DEFAULT_ROOT_DIR,
  REPO_ROOT,
  SAMPLE_PAGES,
  assertStateAudits,
  discoverPages,
  median,
  pad,
  splitStubs,
} from "./lib/axe-scan.mjs";
import { exitOnCrash, numberOption, parseCli, printHelpAndExit, refuseTogether, withUsageError } from "../lib/cli.mjs";

// A crash exits 2, where 1 is a coverage gap.
exitOnCrash();

// ---------------------------------------------------------------------------
// Construct families
// ---------------------------------------------------------------------------
//
// A family is a markup construct that some axe rule keys on, counted on the
// built HTML.  `min` is how many instances a page needs before it counts as
// covering the family -- one stray <sup> in a footer is not coverage of
// footnotes, and every page carries some of the shared chrome's constructs.
//
// The chrome contributes a fixed floor to several of these (every page has the
// nav's ~92 inline SVG icons), so counts are taken *above the site-wide
// minimum* for that family.  What is left is the page's own content.
//
// `why` is the rule, or rule group, that has nothing to run on when no sample
// page covers the family.  It is the reason the family is in this list, and it
// is what a --check failure prints -- so it must name a rule the scan actually
// runs.  AXE_RUN_OPTIONS selects by WCAG tag and enables exactly one
// best-practice rule (heading-order), so naming a best-practice-only rule here
// tells a maintainer to feed a rule that is switched off.
// biome-ignore format: a table, one entry per line
const FAMILIES = {
  img: { re: /<img[\s>]/g, min: 1, why: "image-alt" },
  table: { re: /<table[\s>]/g, min: 1, why: "th-has-data-cells, td-headers-attr" },
  th: { re: /<th[\s>]/g, min: 2, why: "th-has-data-cells -- header/data-cell association" },
  pre: { re: /<pre[\s>]/g, min: 1, why: "scrollable-region-focusable; the contrast stress case" },
  dl: { re: /<dl[\s>]/g, min: 1, why: "definition-list, dlitem" },
  details: { re: /<details[\s>]/g, min: 1, why: "summary naming and disclosure semantics" },
  // A second family for the same tag, at a count only one page reaches.
  // target-size on a <summary> is a question about the gap between two
  // CONSECUTIVE ones at the mobile type scale, so a page with a single
  // disclosure does not exercise it -- and a page with four does not
  // either. FAQ.html has 30; the next most is 4. With the site-wide
  // min-height reverted, FAQ reports target-size x16 and no other page
  // in the site reports anything.
  detailsStacked: { re: /<details[\s>]/g, min: 8, why: "target-size between consecutive <summary> elements at the mobile scale" },
  video: { re: /class="[^"]*video-link/g, min: 1, why: "link-name and image-alt on video cards" },
  downloadCard: {
    re: /class="[^"]*download-card/g,
    min: 1,
    why: "color-contrast on the theme's .btn, target-size between a card's buttons",
  },
  // One family per admonition variant, not one for all of them.  Each
  // variant has its own tint and its own title colour in each theme, so a
  // page carrying two NOTEs is not coverage of IMPORTANT.  Keying on the
  // full emitted prefix (render.mjs's markdown-alert block) is what makes
  // that possible: the previous `(?:note|important|warning)` also matched
  // `class="footnote"` and `class="reversefootnote"`, and the only page
  // reaching min: 2 did so on three footnote hits and zero callouts -- so
  // --check printed full coverage while `important` and `tip` had never been
  // colour-contrast-audited anywhere.
  //
  // min: 1 because the class is unambiguous: one real admonition exercises
  // that variant's background and title colour exactly as fifty would.
  calloutNote: { re: /class="markdown-alert markdown-alert-note/g, min: 1, why: "color-contrast on the NOTE tint and title" },
  calloutImportant: { re: /class="markdown-alert markdown-alert-important/g, min: 1, why: "color-contrast on the IMPORTANT tint and title" },
  calloutWarning: { re: /class="markdown-alert markdown-alert-warning/g, min: 1, why: "color-contrast on the WARNING tint and title" },
  calloutTip: { re: /class="markdown-alert markdown-alert-tip/g, min: 1, why: "color-contrast on the TIP tint and title" },
  calloutCaution: { re: /class="markdown-alert markdown-alert-caution/g, min: 1, why: "color-contrast on the CAUTION tint and title" },
  // A label is a smaller tag in its title's colour, which only stays so while
  // it out-ranks the stylesheets' bare `span { color }` in both themes.
  calloutLabel: { re: /class="markdown-alert-label"/g, min: 1, why: "color-contrast on a callout's label tag" },
  // `> [!ADDIN]` (render.mjs's titledBox): text, links and key caps on the box's
  // grey tint, and a summary whose title is a span of its own.
  addinBox: { re: /class="ide-addin"/g, min: 1, why: "color-contrast on the add-in box's tint, summary naming" },
  blockquote: { re: /<blockquote[\s>]/g, min: 1, why: "color-contrast on quoted text" },
  kbd: { re: /<kbd[\s>]/g, min: 2, why: "color-contrast on inline key caps" },
  footnote: { re: /class="footnote/g, min: 1, why: "footnote back-reference link names" },
  sup: { re: /<sup[\s>]/g, min: 1, why: "color-contrast at small type sizes" },
  deepHeadings: { re: /<h3[\s>]/g, min: 4, why: "heading-order across a real h2/h3 nesting" },
  svgDiagram: { re: /class="fig-container" data-svg-src=/g, min: 1, why: "role-img-alt on an inlined diagram" },
  svgDiagramLinked: {
    re: /class="fig-container" data-svg-src="[^"]*" role="group"/g,
    min: 1,
    why: "nested-interactive and link-name on a diagram whose boxes link",
  },
  codeDense: { re: /<code[\s>]/g, min: 200, why: "color-contrast at the density that dominates audit cost" },
  listDense: { re: /<li[\s>]/g, min: 150, why: "list, listitem at scale" },
};

// Pages that stay in the sample whatever the cover says, each for a reason the
// construct census cannot see.
const ANCHORS = {
  "/index.html": "the home layout -- no sidebar-driven content, its own hero",
  "/404.html": "the error layout, and the site's cheapest real page",
};

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const cli = withUsageError(() =>
  parseCli(process.argv.slice(2), {
    options: {
      check: { type: "boolean" },
      propose: { type: "boolean" },
      census: { type: "boolean" },
      fresh: { type: "boolean", default: false },
      "root-dir": { type: "string", default: DEFAULT_ROOT_DIR },
      sweep: { type: "string", default: join(REPO_ROOT, "perf/results/a11y-sweep.jsonl") },
      budget: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
    stopAt: ["help"],
  }),
);
if (cli.stopped === "help") {
  printHelpAndExit(
    "usage: node scripts/pick_a11y_sample.mjs [--check|--propose|--census] [--fresh]\n" +
      "                                        [--root-dir DIR] [--sweep FILE] [--budget MS] [-h, --help]\n\n" +
      "Exit codes:\n" +
      "  0  the mode ran; with --check, every construct family in use is covered\n" +
      "  1  with --check, a construct family has no sample page, or a SAMPLE_PAGES entry\n" +
      "     is not in the built tree\n" +
      "  2  a refused command line, no built tree (run build.bat first), or a crash",
  );
}
const budget = withUsageError(() => {
  refuseTogether(cli.values, ["check", "propose", "census"]);
  return cli.values.budget !== undefined ? numberOption(cli.values.budget, { option: "--budget", above: 0 }) : Infinity;
});
const mode = ["check", "propose", "census"].find((m) => cli.values[m]) ?? "check";
// The check is what check.bat runs to guard the sample, and STATE_AUDITS is
// part of it: a state audit on a page outside SAMPLE_PAGES is a coverage fault.
if (mode === "check") assertStateAudits();
let rootDir = cli.values.rootDir;
let sweepPath = cli.values.sweep;
let fresh = cli.values.fresh;
rootDir = resolve(rootDir);

// ---------------------------------------------------------------------------
// Scan the built tree
// ---------------------------------------------------------------------------

const count = (html, re) => (html.match(re) || []).length;

// Redirect stubs are left out: a stub in the sample would audit its target
// again, not a new layout (STUB_TAG_CEILING in axe-scan.mjs says why).
const pages = discoverPages(rootDir, (html) => ({
  raw: Object.fromEntries(Object.entries(FAMILIES).map(([name, f]) => [name, count(html, f.re)])),
}));
const { content, stubs } = splitStubs(pages);

if (content.length === 0) {
  console.error(`no content pages under ${rootDir} -- has build.bat run?`);
  process.exit(2);
}

// Subtract the chrome floor so a page's numbers are its own content.
const floor = {};
for (const name of Object.keys(FAMILIES)) {
  floor[name] = Math.min(...content.map((p) => p.raw[name]));
}
for (const p of content) {
  p.own = {};
  for (const name of Object.keys(FAMILIES)) p.own[name] = p.raw[name] - floor[name];
}

const covers = (p, name) => p.own[name] >= FAMILIES[name].min;

// A family the site itself does not use cannot be covered, and is not a gap.
const present = Object.keys(FAMILIES).filter((name) => content.some((p) => covers(p, name)));
const absent = Object.keys(FAMILIES).filter((name) => !present.includes(name));

// ---------------------------------------------------------------------------
// Cost
// ---------------------------------------------------------------------------
//
// Measured, when a sweep has been run.  Otherwise the fitted curve from
// §Phase 1 -- cost is super-linear in element count, so a page's own size, not
// the page count, is what a widened scan pays for.
const EXPONENT = 2.73;
const measured = new Map();
if (existsSync(sweepPath)) {
  for (const line of readFileSync(sweepPath, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      const r = JSON.parse(line);
      if (!measured.has(r.filePath)) measured.set(r.filePath, []);
      measured.get(r.filePath).push(r.runMs);
    } catch {
      // torn line from an interrupted sweep
    }
  }
}

// Anchor the fitted curve on the sweep's own median page when there is one, so
// modelled and measured costs are on the same scale.
let refTags = 2400;
let refMs = 240;
if (measured.size) {
  const known = content.filter((p) => measured.has(p.filePath));
  if (known.length) {
    const mid = known.sort((a, b) => a.tags - b.tags)[Math.floor(known.length / 2)];
    refTags = mid.tags;
    refMs = median(measured.get(mid.filePath));
  }
}
const costOf = (p) =>
  measured.has(p.filePath) ? median(measured.get(p.filePath)) : refMs * Math.pow(p.tags / refTags, EXPONENT);

const costSource = measured.size
  ? `measured (${measured.size} pages from ${relative(REPO_ROOT, sweepPath).split(sep).join("/")})`
  : `modelled (k=${EXPONENT}); run scripts/sweep_a11y.mjs for measured costs`;

// ---------------------------------------------------------------------------
// Modes
// ---------------------------------------------------------------------------

if (mode === "census") {
  console.log(`construct census over ${content.length} content pages (+${stubs.length} redirect stubs)`);
  console.log(`cost: ${costSource}`);
  console.log("");
  console.log(
    "  family".padEnd(18) + pad("min", 5) + pad("floor", 7) + pad("pages", 7) + pad("max", 6) + "  heaviest page",
  );
  for (const name of Object.keys(FAMILIES)) {
    const hits = content.filter((p) => covers(p, name)).sort((a, b) => b.own[name] - a.own[name]);
    console.log(
      "  " +
        name.padEnd(16) +
        pad(FAMILIES[name].min, 5) +
        pad(floor[name], 7) +
        pad(hits.length, 7) +
        pad(hits[0]?.own[name] ?? 0, 6) +
        "  " +
        (hits[0]?.filePath ?? "-- none --"),
    );
  }
  if (absent.length) {
    console.log("");
    console.log("families the site does not currently use: " + absent.join(", "));
  }
  process.exit(0);
}

if (mode === "check") {
  const sample = content.filter((p) => SAMPLE_PAGES.includes(p.filePath));
  const missingPages = SAMPLE_PAGES.filter((f) => !pages.some((p) => p.filePath === f));

  const gaps = present.filter((name) => !sample.some((p) => covers(p, name)));

  console.log(`a11y sample coverage: ${SAMPLE_PAGES.length} pages, ${present.length} construct families in use`);

  if (missingPages.length) {
    console.log("");
    console.log("SAMPLE_PAGES entries that are not in the built tree:");
    for (const f of missingPages) console.log("  " + f);
  }

  if (gaps.length) {
    console.log("");
    console.log("UNCOVERED -- the site uses these constructs and no sample page has one:");
    for (const name of gaps) {
      const best = content.filter((p) => covers(p, name)).sort((a, b) => costOf(a) - costOf(b));
      console.log(`  ${name.padEnd(16)} ${FAMILIES[name].why}`);
      console.log(
        `  ${"".padEnd(16)} cheapest page that covers it: ${best[0].filePath} (${costOf(best[0]).toFixed(0)}ms)`,
      );
    }
    console.log("");
    console.log("Run --propose for a set that covers everything, or widen FAMILIES if a");
    console.log("construct no longer needs its own sample page.");
    process.exit(1);
  }

  if (missingPages.length) process.exit(1);
  console.log("every construct family in use is covered.");
  process.exit(0);
}

// --propose
const chosen = [];
const take = (p, reason) => {
  if (chosen.some((c) => c.page.filePath === p.filePath)) return;
  chosen.push({ page: p, reason });
};

// Seed from what is already there, unless asked for a clean sheet.  Widening
// an existing sample and designing one from scratch are different questions,
// and the first is almost always the one being asked: the current pages have
// history, and dropping one silently retires whatever it was covering.
if (!fresh) {
  for (const filePath of SAMPLE_PAGES) {
    const p = content.find((c) => c.filePath === filePath);
    if (p) take(p, "already in the sample");
  }
}
for (const [filePath, reason] of Object.entries(ANCHORS)) {
  const p = content.find((c) => c.filePath === filePath);
  if (p) take(p, reason);
}

// The largest page in the site earns a place on size alone: it is the worst
// case for anything that degrades with page size, and it is the page a
// size-blind sample is guaranteed to miss.
const largest = content.reduce((a, b) => (b.tags > a.tags ? b : a));
take(largest, "the site's largest page -- the size worst case");

const uncovered = new Set(present.filter((name) => !chosen.some((c) => covers(c.page, name))));

while (uncovered.size) {
  let best = null;
  for (const p of content) {
    if (chosen.some((c) => c.page.filePath === p.filePath)) continue;
    const gained = [...uncovered].filter((name) => covers(p, name));
    if (!gained.length) continue;
    const cost = costOf(p);
    if (cost > budget) continue;
    const score = gained.length / cost;
    if (!best || score > best.score) best = { p, gained, cost, score };
  }
  if (!best) break;
  take(best.p, `covers ${best.gained.join(", ")}`);
  for (const name of best.gained) uncovered.delete(name);
}

const totalMs = chosen.reduce((s, c) => s + costOf(c.page), 0);

console.log(`proposed sample: ${chosen.length} pages`);
console.log(`cost: ${costSource}`);
console.log("");
console.log("  page".padEnd(52) + pad("tags", 7) + pad("ms", 8) + "  why");
for (const c of chosen) {
  console.log(
    "  " + c.page.filePath.padEnd(50) + pad(c.page.tags, 7) + pad(costOf(c.page).toFixed(0), 8) + "  " + c.reason,
  );
}
console.log("");
console.log(
  `  one audit each: ${(totalMs / 1000).toFixed(1)}s; x2 themes x2 viewports: ${((totalMs * 4) / 1000).toFixed(1)}s of audit`,
);
if (uncovered.size) console.log(`  STILL UNCOVERED: ${[...uncovered].join(", ")}`);
console.log("");
console.log("export const SAMPLE_PAGES = [");
for (const c of chosen) console.log(`  ${JSON.stringify(c.page.filePath)},`);
console.log("];");
