// The review decisions of test/shots/manifest.json that can no longer apply (WIP.ShotReview.md,
// Open: stale decisions), for scripts/shot_prune_decisions.mjs and the review tool's overview
// (shot-server.mjs), which share it.
//
// A PNG decision keeps the old picture, or takes the new one, for one capture's bytes (its
// SHA-1), and applies again only to a capture with those bytes. Once the IDE draws the picture
// otherwise it never does, and it sends the picture to Needs a look as "decided before, other
// bytes" the next time the picture changes. A decision is kept while its capture is the file
// under docs/ or the picture's last capture in a review session: the one open first, then the
// archived ones, the newest closed first. SVG decisions and allowances are left alone.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { hashOf } from "./shot-manifest.mjs";
import { readEvents, runPaths, sessionPaths } from "./shot-session.mjs";

/**
 * The last capture of each picture in the session under `root` (a session root, as openSession
 * and listArchived give it): a Map of the picture's path under docs/ to the SHA-1 of the capture
 * its last run that took it staged. Empty when the session has no runs.
 */
export function capturesOf(root) {
  const found = new Map();
  const file = sessionPaths(root).file;
  if (!existsSync(file)) return found;
  const runs = JSON.parse(readFileSync(file, "utf8")).runs ?? [];
  for (const run of [...runs].sort((x, y) => y.n - x.n)) {
    const rp = runPaths(root, run.n);
    for (const e of readEvents(rp.events).reverse()) {
      if (e.type !== "picture" || !e.capture || found.has(e.out)) continue;
      const capture = path.join(rp.stage, e.capture);
      if (existsSync(capture)) found.set(e.out, hashOf(readFileSync(capture)));
    }
  }
  return found;
}

/** The last capture of each picture over the session roots `roots`, the newest first (capturesOf). */
export function lastCaptures(roots) {
  const last = new Map();
  for (const root of roots) for (const [out, hash] of capturesOf(root)) if (!last.has(out)) last.set(out, hash);
  return last;
}

/**
 * The PNG decisions of `pictures` (a manifest's `pictures`) that can no longer apply: those whose
 * capture is neither the file under `docsRoot` nor `last.get(out)` (lastCaptures). Returns
 * {stale: [{out, keep, known}], kept}, `known` whether a session holds a capture of the picture,
 * `kept` how many decisions stay.
 */
export function staleDecisions(pictures, { docsRoot, last }) {
  const stale = [];
  let kept = 0;
  for (const [out, e] of Object.entries(pictures)) {
    const d = e?.png?.decision;
    if (!d) continue;
    const file = path.join(docsRoot, ...out.split("/"));
    const onDisk = existsSync(file) ? hashOf(readFileSync(file)) : null;
    if (d.capture === onDisk || d.capture === last.get(out)) kept++;
    else stale.push({ out, keep: d.keep, known: last.has(out) });
  }
  return { stale, kept };
}

/**
 * Removes the stale decisions from the manifest `manifest` (openManifest) and saves it, finding
 * them as staleDecisions does over the session roots `roots`, the newest first. Returns
 * {stale, kept, saved}.
 */
export function pruneDecisions(manifest, { docsRoot, roots }) {
  const pictures = JSON.parse(manifest.text()).pictures;
  const { stale, kept } = staleDecisions(pictures, { docsRoot, last: lastCaptures(roots) });
  for (const s of stale) manifest.setPart(s.out, "png", "decision", undefined);
  return { stale, kept, saved: stale.length ? manifest.save() : false };
}
