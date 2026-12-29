#!/usr/bin/env node
// Compare the raw results of two runs of sweep_attributes.mjs (its --dump-results files) and say
// where they differ.
//
//     node scripts/compare_sweeps.mjs <a.json> <b.json>
//
// It is how a run over the IDE automation protocol (sweep_attributes --protocol) is held against a
// run over CDP: the port is behind its flag until the two agree (WIP.md, The IDE automation
// protocol). jobs/sweep-protocol.job.json runs both ways on each target and this on each pair.
//
// The two agree when every member of the files is the same: the build, the target, the forms, the
// voided sites, each site's control, every name's answer at every site in every form with its codes
// and messages, the crashes, hangs, interferences, stray rows, harness failures and the verify
// result. The Markdown reports are not compared, since they also count builds and splits, which
// depend on how the shuffled batches fell. Lists whose order is the order the lanes finished in
// (crashes, hung, interferes, comboCrashes, strays, harness) are compared as sets.
//
// Exit codes: 0 the two agree, 1 they differ, 2 a refused command line or a file that cannot be
// read.

import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { die, exitOnCrash } from "../modules/twinDocs/lib/cli.mjs";

exitOnCrash();

const USAGE = `usage: node scripts/compare_sweeps.mjs <a.json> <b.json>

Compares two --dump-results files of sweep_attributes.mjs and prints each
member where they differ.

Exit codes:
  0  the two agree
  1  they differ
  2  a refused command line, or a file that cannot be read`;

const words = process.argv.slice(2);
if (words.includes("-h") || words.includes("--help")) {
  console.log(USAGE);
  process.exit(0);
}
if (words.length !== 2 || words.some((w) => w.startsWith("-"))) die(2, USAGE);

const read = (f) => {
  try {
    return JSON.parse(readFileSync(f, "utf8"));
  } catch (e) {
    return die(2, `${f}: ${e.message}`);
  }
};
const [a, b] = words.map(read);

// Lists in the order the lanes happened to finish in.
const UNORDERED = new Set(["crashes", "hung", "interferes", "comboCrashes", "strays", "harness"]);
const sorted = (list) => (Array.isArray(list) ? list.map((x) => JSON.stringify(x)).sort() : list);

const diffs = [];
function walk(x, y, at) {
  if (isDeepStrictEqual(x, y)) return;
  const plain = (v) => v && typeof v === "object" && !Array.isArray(v);
  if (plain(x) && plain(y)) {
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], [...at, k]);
    return;
  }
  diffs.push({ at: at.join("."), a: x, b: y });
}
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
  if (UNORDERED.has(k)) {
    if (!isDeepStrictEqual(sorted(a[k]), sorted(b[k]))) diffs.push({ at: k, a: a[k], b: b[k] });
  } else walk(a[k], b[k], [k]);
}

const show = (v) => (v === undefined ? "(absent)" : JSON.stringify(v));
for (const d of diffs) console.log(`${d.at}:\n  ${words[0]}: ${show(d.a)}\n  ${words[1]}: ${show(d.b)}`);
console.log(diffs.length ? `${diffs.length} member(s) differ` : "the two agree");
process.exit(diffs.length ? 1 : 0);
