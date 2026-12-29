#!/usr/bin/env node
// Removes the PNG decisions of test/shots/manifest.json that can no longer apply
// (WIP.ShotReview.md, Open: stale decisions). The review tool's overview does the same with its
// Remove stale decisions button; both use scripts/lib/shot-prune.mjs, which says what is stale.
//
//   node scripts/shot_prune_decisions.mjs [--write] [--archive <dir>]
//
// Lists them; --write removes them. Refuses while the review tool holds its session's lock: the
// tool writes the same manifest, and has the button.

import { existsSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { DOCS_DIR } from "../modules/twinDocs/lib/repo-paths.mjs";
import { openManifest } from "./lib/shot-manifest.mjs";
import { lastCaptures, pruneDecisions, staleDecisions } from "./lib/shot-prune.mjs";
import { listArchived, reviewRoots, sessionPaths } from "./lib/shot-session.mjs";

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

const own = reviewRoots();
const shared = opts.archive ? path.dirname(path.resolve(opts.archive)) : own.shared;
for (const root of new Set([own.root, own.shared])) {
  const { lock } = sessionPaths(root);
  if (existsSync(lock))
    throw new Error(`the review tool holds ${lock}: use its Remove stale decisions button, or close it first`);
}

// this checkout's open session first, then the archived ones, the newest closed first
const roots = [own.root, ...listArchived(shared).map((a) => a.root)];
const manifest = openManifest();
const { stale, kept, saved } = opts.write
  ? pruneDecisions(manifest, { docsRoot: DOCS_DIR, roots })
  : {
      ...staleDecisions(JSON.parse(manifest.text()).pictures, { docsRoot: DOCS_DIR, last: lastCaptures(roots) }),
      saved: false,
    };

for (const s of stale) console.log(`${s.out}: keep ${s.keep}${s.known ? "" : " (no capture of it in any session)"}`);
const byKeep = (k) => stale.filter((s) => s.keep === k).length;
console.log(`${stale.length} stale (${byKeep("old")} keep old, ${byKeep("new")} keep new), ${kept} kept`);
if (opts.write) console.log(saved ? `removed them from ${manifest.file}` : "nothing to write");
else if (stale.length) console.log("listed only; --write removes them");
