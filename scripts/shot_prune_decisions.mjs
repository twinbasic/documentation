#!/usr/bin/env node
// Removes the PNG decisions of test/shots/manifest.json that can no longer apply
// (WIP.ShotReview.md, Open: stale decisions).
//
// A decision a review made keeps the old picture, or takes the new one, for one capture's bytes
// (its SHA-1). It applies again only to a capture with those bytes. Once the IDE draws the
// picture otherwise, it never does, and it sends the picture to Needs a look as "decided before,
// other bytes" the next time the picture changes. A decision is kept while its capture is the
// file under docs/ or the last capture of the picture that any archived review session holds;
// any other is listed, and removed with --write. SVG decisions and allowances are left alone.
//
//   node scripts/shot_prune_decisions.mjs [--write] [--archive <dir>]
//
// Refuses while a review session is open with runs, or holds its lock: what it decides is in
// the manifest it would change.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { REPO_ROOT } from "../lib/repo-paths.mjs";
import { hashOf, openManifest } from "./lib/shot-manifest.mjs";
import { listArchived, readEvents, reviewRoots, runPaths, sessionPaths } from "./lib/shot-session.mjs";

process.on("uncaughtException", (e) => {
  console.error(`shot_prune_decisions: ${e.message}`);
  process.exit(2);
});

const { values: opts } = parseArgs({
  options: {
    write: { type: "boolean", default: false },
    archive: { type: "string" },
  },
});

const roots = reviewRoots();
const shared = opts.archive ? path.dirname(path.resolve(opts.archive)) : roots.shared;

// A session open with runs, or a review tool holding the lock, may be deciding right now.
for (const root of new Set([roots.root, roots.shared])) {
  const s = sessionPaths(root);
  if (existsSync(s.lock)) throw new Error(`a review tool holds ${s.lock}; close it first`);
  if (existsSync(s.runs) && readdirSync(s.runs).length)
    throw new Error(`the review session in ${s.dir} has runs; commit or close it first`);
}

// The last capture of each picture the archive holds: the newest closed session first, its
// runs and their events last first.
const last = new Map();
for (const a of listArchived(shared)) {
  const session = JSON.parse(readFileSync(sessionPaths(a.root).file, "utf8"));
  for (const run of [...session.runs].sort((x, y) => y.n - x.n)) {
    const rp = runPaths(a.root, run.n);
    for (const e of readEvents(rp.events).reverse()) {
      if (e.type !== "picture" || !e.capture || last.has(e.out)) continue;
      const file = path.join(rp.stage, e.capture);
      if (existsSync(file)) last.set(e.out, hashOf(readFileSync(file)));
    }
  }
}

const manifest = openManifest();
const pictures = JSON.parse(manifest.text()).pictures;
const stale = [];
let kept = 0;
for (const [out, e] of Object.entries(pictures)) {
  const d = e?.png?.decision;
  if (!d) continue;
  const file = path.join(REPO_ROOT, "docs", ...out.split("/"));
  const onDisk = existsSync(file) ? hashOf(readFileSync(file)) : null;
  if (d.capture === onDisk || d.capture === last.get(out)) kept++;
  else stale.push({ out, keep: d.keep, lastKnown: last.has(out) });
}

for (const s of stale)
  console.log(`${s.out}: keep ${s.keep}${s.lastKnown ? "" : " (no capture of it in the archive)"}`);
const byKeep = (k) => stale.filter((s) => s.keep === k).length;
console.log(
  `${stale.length} stale (${byKeep("old")} keep old, ${byKeep("new")} keep new), ${kept} kept; archive: ${last.size} pictures captured`,
);
if (opts.write) {
  for (const s of stale) manifest.setPart(s.out, "png", "decision", undefined);
  console.log(manifest.save() ? `removed them from ${manifest.file}` : "nothing to write");
} else if (stale.length) console.log("listed only; --write removes them");
