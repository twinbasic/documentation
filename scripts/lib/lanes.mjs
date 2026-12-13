// Lanes (WIP.md, Lanes): the clone of Drover and Warden in modules/Warden, and running a job file
// through Drover. The clone is on the owner's machine only, and git ignores it; a worktree has
// none, so the main checkout's is used from one. A tool works without Lanes, and reaches here only
// when asked to run under Drover.

import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "../../lib/repo-paths.mjs";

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

/** The Droverish module for Node.js, node/drover.mjs, of the Lanes clone; null without one. */
export function droverNodeModule() {
  const root = lanesRoot();
  return root ? path.join(root, "node", "drover.mjs") : null;
}

/**
 * Starts `python -m drover run <job> --echo json --logs <logs>` from the repository's root, with
 * the clone's package on PYTHONPATH and `env` added to its environment, which Drover hands to the
 * job's processes: its stdin piped, for `stop` lines (job-file.md section 10), and its stdout a JSON
 * object a line (section 11). Throws when there is no clone.
 */
export function startDroverRun({ job, logs, env = {} }) {
  const root = lanesRoot();
  if (!root) throw new Error("no Lanes clone in modules/Warden, here or in the main checkout (WIP.md, Lanes)");
  // PYTHONUNBUFFERED: Drover's stdout to a pipe is otherwise flushed in blocks (release 0.19.0), so
  // its lines, a unit's start among them, would arrive late, and a `stop` sent on one too late to act
  return spawn("python", ["-m", "drover", "run", job, "--echo", "json", "--logs", logs], {
    cwd: REPO_ROOT,
    env: { ...process.env, PYTHONPATH: path.join(root, "python"), PYTHONUNBUFFERED: "1", ...env },
    stdio: ["pipe", "pipe", "pipe"],
    windowsHide: true,
  });
}
