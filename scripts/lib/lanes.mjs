// Lanes (WIP.md, Lanes): PicoLanes, Drover and Warden, the submodule in modules/PicoLanes, and
// running a job file through Drover. A checkout that has not run `git submodule update --init`
// has the submodule's folder empty, and a worktree may too, so the main checkout's is used from
// one. A tool works without Lanes, and reaches here only when asked to run under Drover.

import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "../../lib/repo-paths.mjs";
import { STOP_LINE } from "./record-lines.mjs";

// The oldest Lanes release the tools run with (owner, 2026-12-14). It moves only on the owner's
// word, not with the clone, which can be newer (WIP.md, Lanes).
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

/** The Lanes clone: this checkout's modules/PicoLanes, else the main checkout's; null when neither has it checked out. */
export function lanesRoot() {
  for (const root of [REPO_ROOT, mainCheckout()].filter(Boolean)) {
    const lanes = path.join(root, "modules", "PicoLanes");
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
  if (!root)
    return "no Lanes clone in modules/PicoLanes, here or in the main checkout: run `git submodule update --init modules/PicoLanes` (WIP.md, Lanes)";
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

/**
 * Relays a Drover run (`child`, as startDroverRun returns it) as this process's
 * output: `print(line)` for each line the job's process printed and each of Drover's own,
 * `printErr(line)` for Drover's standard error; `stdin`, this process's standard input, passes
 * each `stop` line on. Resolves to Drover's exit code, from its `end` line.
 */
export function relayRun(child, { print, printErr, stdin }) {
  let end = null;
  const take = (line) => {
    let o;
    try {
      o = JSON.parse(line);
    } catch {
      print(line);
      return;
    }
    if (o.t === "out" || o.t === "say") print(o.text);
    else if (o.t === "end") end = o;
  };
  const lines = (stream, each) => {
    let rest = "";
    stream.on("data", (d) => {
      const all = (rest + d).split("\n");
      rest = all.pop();
      for (const line of all) each(line.replace(/\r$/, ""));
    });
    return () => {
      if (rest) each(rest.replace(/\r$/, ""));
    };
  };
  const outRest = lines(child.stdout, (line) => {
    if (line.trim()) take(line);
  });
  const errRest = lines(child.stderr, printErr);
  let inRest = "";
  const passStop = (d) => {
    const all = (inRest + d).split("\n");
    inRest = all.pop();
    for (const line of all)
      if (line.replace(/\r$/, "").trim() === STOP_LINE && child.stdin?.writable) child.stdin.write(`${STOP_LINE}\n`);
  };
  stdin?.on("data", passStop);
  return new Promise((resolve) => {
    child.on("close", (exit) => {
      stdin?.off("data", passStop);
      stdin?.pause?.();
      outRest();
      errRest();
      resolve(end?.code ?? exit ?? 2);
    });
  });
}
