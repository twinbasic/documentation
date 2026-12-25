// The production accessibility scan run with N workers, for how far parallel
// work speeds it up, and a check that it finds exactly what one worker finds.
// It calls what check_a11y.mjs calls: newAuditPages and runMatrix.
//
// A timing measurement: run it through jobs/axe-parallel-timing.job.json
// (WIP.md, Lanes), never by hand on a busy machine. Run build.bat first.
//
//   node perf/axe-parallel.mjs --mode contexts|browsers [--workers N] --out-dir DIR
//   node perf/axe-parallel.mjs --compare DIR
//
// --mode      contexts: one browser, a browser context per worker, which
//             Chromium gives a renderer process of its own (what check_a11y.mjs
//             does). browsers: N browsers.
//             Tabs of one context are not offered: on 2026-12-25 two of them
//             hung an audit until puppeteer's 180 s protocol timeout, most
//             likely because only one tab of a context counts as visible and
//             gotoPage's image decode() never settles in the other.
// --workers   default DROVER_WIDTH, which Drover sets to the lanes it gave
//             the unit, else 1.
// --out-dir   writes <mode>-<workers>-<time>.json there: the wall time, each
//             audit's axe.run time and its findings fingerprint (axe-scan.mjs).
// --compare   reads every such file in DIR, checks each run's fingerprints
//             against a run with one worker, and prints the median wall time
//             of each mode and width with its speedup over one worker.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  buildMatrix,
  fingerprint,
  getScheme,
  newAuditPage,
  newAuditPages,
  readAxeSource,
  runMatrix,
} from "../scripts/lib/axe-scan.mjs";
import { launchBrowser } from "../scripts/lib/browser.mjs";

const { values } = parseArgs({
  options: {
    mode: { type: "string", default: "contexts" },
    workers: { type: "string" },
    "out-dir": { type: "string" },
    compare: { type: "string" },
  },
});

if (values.compare) {
  compare(values.compare);
  process.exit(0);
}

const MODES = ["contexts", "browsers"];
if (!MODES.includes(values.mode)) throw new Error(`--mode: one of ${MODES.join(", ")}`);
if (!values["out-dir"]) throw new Error("--out-dir is required");
const workers = Number(values.workers ?? process.env.DROVER_WIDTH ?? 1);
if (!Number.isInteger(workers) || workers < 1) throw new Error("--workers: a whole number, 1 or more");

const prod = getScheme("production");
const axeSource = readAxeSource({ minified: false, patches: prod.patches });
const matrix = buildMatrix();

const t0 = performance.now();
const browsers = [];
try {
  let pages;
  if (values.mode === "browsers") {
    for (let i = 0; i < workers; i++) browsers.push(await launchBrowser());
    pages = await Promise.all(browsers.map((b) => newAuditPage(b)));
  } else {
    browsers.push(await launchBrowser());
    pages = await newAuditPages(browsers[0], workers);
  }
  const startupMs = performance.now() - t0;
  const records = await runMatrix(pages, { matrix, axeSource, runOptions: prod.runOptions });
  const wallMs = performance.now() - t0;
  const audits = records.map((r) => ({ label: r.label, runMs: r.timings.run, fingerprint: fingerprint(r) }));
  const record = {
    mode: values.mode,
    workers,
    droverWidth: process.env.DROVER_WIDTH ?? null,
    startupMs,
    wallMs,
    auditMs: audits.reduce((s, a) => s + a.runMs, 0),
    audits,
  };
  mkdirSync(values["out-dir"], { recursive: true });
  const file = join(values["out-dir"], `${values.mode}-${workers}-${Date.now()}.json`);
  writeFileSync(file, JSON.stringify(record, null, 1));
  console.log(
    `${values.mode} x${workers}: ${audits.length} audits, wall ${(wallMs / 1000).toFixed(1)} s ` +
      `(startup ${(startupMs / 1000).toFixed(1)} s), axe.run summed ${(record.auditMs / 1000).toFixed(1)} s -> ${file}`,
  );
} finally {
  for (const b of browsers) await b.close();
}

function compare(dir) {
  const runs = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => ({ file: f, ...JSON.parse(readFileSync(join(dir, f), "utf8")) }));
  if (!runs.length) throw new Error(`${dir}: no runs`);
  // The findings are compared with a run of one worker, or, in a folder
  // without one (an A/B of two widths), with the earliest run.
  const ref = runs.find((r) => r.workers === 1) ?? [...runs].sort((a, b) => a.file.localeCompare(b.file))[0];
  const refPrints = new Map(ref.audits.map((a) => [a.label, a.fingerprint]));
  let mismatches = 0;
  for (const r of runs) {
    for (const a of r.audits) {
      if (refPrints.get(a.label) !== a.fingerprint) {
        mismatches++;
        console.log(`MISMATCH ${r.file} ${a.label}\n  ref  ${refPrints.get(a.label)}\n  this ${a.fingerprint}`);
      }
    }
    if (r.audits.length !== ref.audits.length) {
      mismatches++;
      console.log(`MISMATCH ${r.file}: ${r.audits.length} audits against ${ref.audits.length}`);
    }
  }
  const median = (xs) => {
    const s = [...xs].sort((a, b) => a - b);
    return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  };
  const groups = new Map();
  for (const r of runs) {
    const k = `${r.mode} x${r.workers}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  const ones = runs.filter((r) => r.workers === 1);
  const base = ones.length ? median(ones.map((r) => r.wallMs)) : Number.NaN;
  console.log(
    `\n${"run".padEnd(14)} ${"n".padStart(2)} ${"wall s".padStart(7)} ${"speedup".padStart(7)} ${"axe.run summed s".padStart(16)}`,
  );
  for (const [k, rs] of [...groups].sort()) {
    const wall = median(rs.map((r) => r.wallMs));
    const sum = median(rs.map((r) => r.auditMs));
    console.log(
      `${k.padEnd(14)} ${String(rs.length).padStart(2)} ${(wall / 1000).toFixed(1).padStart(7)} ` +
        `${(Number.isNaN(base) ? "-" : (base / wall).toFixed(2)).padStart(7)} ${(sum / 1000).toFixed(1).padStart(16)}` +
        `   (${rs.map((r) => (r.wallMs / 1000).toFixed(1)).join(", ")})`,
    );
  }
  console.log(
    mismatches ? `\n${mismatches} mismatch(es) against ${ref.file}` : `\nevery run found what ${ref.file} found`,
  );
}
