// Lanes (WIP.md, Lanes): the clone of Drover and Warden in modules/Warden, and running a job file
// through Drover. The clone is on the owner's machine only, and git ignores it; a worktree has
// none, so the main checkout's is used from one. A tool works without Lanes, and reaches here only
// when asked to run under Drover.

import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "../../lib/repo-paths.mjs";

// The oldest Lanes release the tools run with (owner, 2026-12-14: the clone is pinned to the
// release the machine's Warden runs). Raised with the clone when the owner moves it (WIP.md, Lanes).
export const MIN_RELEASE = "0.20.1";

// The main checkout's folder, the parent of git's common directory; null outside git.
function mainCheckout() {
  try {
    const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      windowsHide: true,
    }).trim();
    return path.dirname(common);
  } catch {
    return null;
  }
}

/** The Lanes clone: this checkout's modules/Warden, else the main checkout's; null when neither has one. */
export function lanesRoot() {
  for (const root of [REPO_ROOT, mainCheckout()].filter(Boolean)) {
    const lanes = path.join(root, "modules", "Warden");
    if (existsSync(path.join(lanes, "python", "drover"))) return lanes;
  }
  return null;
}

/** The release the clone at `root` says it is, from python/lanebase/__init__.py; null when it says none. */
export function lanesRelease(root) {
  try {
    const text = readFileSync(path.join(root, "python", "lanebase", "__init__.py"), "utf8");
    return text.match(/^VERSION\s*=\s*"(\d+(?:\.\d+)*)"/m)?.[1] ?? null;
  } catch {
    return null;
  }
}

/** Whether release `a` is older than release `b`, both dotted numbers ("0.20.1"). */
export function olderRelease(a, b) {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return d < 0;
  }
  return false;
}

/**
 * Why the Lanes clone cannot be used, or null when it can: there is none, it says no release, or
 * its release is older than MIN_RELEASE.
 */
export function lanesRefusal() {
  const root = lanesRoot();
  if (!root) return "no Lanes clone in modules/Warden, here or in the main checkout (WIP.md, Lanes)";
  const release = lanesRelease(root);
  if (!release) return `the Lanes clone in ${root} says no release (python/lanebase/__init__.py)`;
  if (olderRelease(release, MIN_RELEASE))
    return `the Lanes clone in ${root} is at release ${release}, older than ${MIN_RELEASE}: move it to spec-${MIN_RELEASE} or later, which is the owner's word (WIP.md, Lanes)`;
  return null;
}

/** The Droverish module for Node.js, node/drover.mjs, of the Lanes clone; null without one. */
export function droverNodeModule() {
  const root = lanesRoot();
  return root ? path.join(root, "node", "drover.mjs") : null;
}

/**
 * Starts `python -m drover run <job> --echo json --logs <logs>` from the repository's root, with
 * the clone's package on PYTHONPATH and `env` added to its environment, which Drover hands to the
 * job's processes: its stdin piped, for `stop` lines (job-file.md section 10), and its stdout a JSON
 * object a line (section 11). Throws when the clone cannot be used (lanesRefusal).
 */
export function startDroverRun({ job, logs, env = {} }) {
  const refusal = lanesRefusal();
  if (refusal) throw new Error(refusal);
  const root = lanesRoot();
  // Drover's stdout is line-buffered since release 0.19.1, so each line arrives as it is said and
  // a `stop` sent on one acts in time; MIN_RELEASE is later than that
  return spawn("python", ["-m", "drover", "run", job, "--echo", "json", "--logs", logs], {
    cwd: REPO_ROOT,
    env: { ...process.env, PYTHONPATH: path.join(root, "python"), ...env },
    stdio: ["pipe", "pipe", "pipe"],
    windowsHide: true,
  });
}
