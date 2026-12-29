// One command under Drover (WIP.md, Lanes): a tool's --drover, and scripts/drover_one.mjs for any
// other command. The process started by hand stands in for the run: it writes a job file for the
// command beside the run's logs and starts Drover on it. The job's one plain process is
// scripts/drover_one.mjs again, which runs the command and passes its exit code back through a
// file; the stand-in relays what the run prints and exits with that code.
//
// **Each command is a job and a unit of its own** (owner, 2026-12-29), so that Warden's history
// says how long it takes: Warden keeps the times of a unit by its job's name and its own. The job
// is named by the tool and the unit by the command line (commandNames). The names have to be the
// same from run to run, so a path in them is its last part alone: a folder under the temp folder
// differs in every run.
//
// A tool that runs several IDEs at once claims a width of Warden: the tool's own option for how
// many it runs at once (`jobs.option`, --jobs) is then at most that width, so the lanes Warden
// counts are the ones the tool uses.
//
// The command goes to the inner process in DROVER_ONE_ARGS, whole, since the names have not all of it.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REPO_ROOT } from "../../lib/repo-paths.mjs";
import { lanesRefusal, relayRun, startDroverRun } from "./lanes.mjs";

// The project in Warden's history: the one the repository's own job file of the gates names.
const projectName = () => JSON.parse(readFileSync(path.join(REPO_ROOT, "jobs", "gates.job.json"), "utf8")).project;

/**
 * How long a command may run, in minutes, unless the caller says otherwise (owner, 2026-12-29): one
 * that hangs holds its lanes until then. The longest that passed before that day took under 14.
 */
export const LIMIT_MINUTES = 30;

/** The command, a JSON array: the program and its arguments. */
export const ARGS_VARIABLE = "DROVER_ONE_ARGS";
/** The folder the command runs in. */
export const CWD_VARIABLE = "DROVER_ONE_CWD";
/** The file the inner process writes the command's exit code to. */
export const EXIT_VARIABLE = "DROVER_ONE_EXIT";
/** For a wide run: the option that says how many at once, and its value when the command has none. */
export const JOBS_VARIABLE = "DROVER_ONE_JOBS";

/**
 * The command the inner process runs: `args`, with the option `jobs.option` (`--jobs <n>` or
 * `--jobs=<n>`) set to the smaller of its own value (or `jobs.default`) and `width`, the width
 * Drover gave the process. Without `jobs`, or without a width, the command is as it was given.
 */
export function innerCommand(args, { jobs, width } = {}) {
  if (!jobs || !Number.isInteger(width) || width < 1) return [...args];
  const out = [];
  let asked = jobs.default;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === jobs.option && i + 1 < args.length) {
      asked = Number(args[++i]);
      continue;
    }
    if (a.startsWith(`${jobs.option}=`)) {
      asked = Number(a.slice(jobs.option.length + 1));
      continue;
    }
    out.push(a);
  }
  const n = Number.isInteger(asked) && asked > 0 ? Math.min(asked, width) : width;
  return [...out, jobs.option, String(n)];
}

const INTERPRETER = /^(node|python\d*|py|java)$/i;
const SCRIPT = /\.(mjs|cjs|js|py|jar)$/i;
// The last part of a path, whichever slashes it has, and the text itself when it is none.
const lastPart = (s) =>
  s
    .replace(/[\\/]+$/, "")
    .split(/[\\/]/)
    .pop() || s;
const NAME_LENGTH = 120;

/**
 * The names `command` (program and arguments) has in Warden's history: `{ job, unit }`. The job is
 * the tool, `compare-trees` for `node scripts/compare_trees.mjs --keep`; the unit is the tool with
 * its arguments, `compare-trees --keep`, each path as its last part, and without `jobs.option`,
 * whose value the width decides. A `timing` run is a job apart, since less runs beside it. A
 * process's name takes no slash, and names a log file, so what a file's name cannot hold is a dash.
 */
export function commandNames(command, { jobs, timing } = {}) {
  const [program, ...rest] = command;
  let tool = lastPart(program).replace(/\.(exe|cmd|bat)$/i, "");
  let args = rest;
  if (INTERPRETER.test(tool)) {
    const at = rest[0] === "-m" ? 1 : rest.findIndex((a) => SCRIPT.test(a));
    // `node -e <code>` has no script, though its code may end like one
    if (at >= 0 && at < rest.length && !rest.slice(0, at).some((a) => /^(-e|-p|-c|--eval|--print)$/.test(a))) {
      tool = lastPart(rest[at]).replace(SCRIPT, "");
      args = rest.slice(at + 1);
    }
  }
  tool =
    tool
      .toLowerCase()
      .replace(/[^a-z0-9.]+/g, "-")
      .replace(/^-+|-+$/g, "") || "command";
  const shown = [];
  for (let i = 0; i < args.length; i++) {
    if (jobs && args[i] === jobs.option) i++;
    else if (!jobs || !args[i].startsWith(`${jobs.option}=`)) {
      const eq = /^(--[\w-]+=)(.+)$/s.exec(args[i]);
      shown.push(eq ? eq[1] + lastPart(eq[2]) : lastPart(args[i]));
    }
  }
  let unit = [tool, ...shown]
    .join(" ")
    .replace(/[\p{Cc}<>:"/\\|?*]+/gu, "-")
    .trim();
  if (unit.length > NAME_LENGTH) {
    const hash = createHash("sha256").update(unit).digest("hex").slice(0, 8);
    unit = `${unit.slice(0, NAME_LENGTH - 9).trim()} ${hash}`;
  }
  return { job: timing ? `${tool}-timing` : tool, unit };
}

/**
 * The job file of `command`: one plain process, drover_one.mjs. `jobs` gives it a width;
 * `timing` is for a command whose result is a time: Warden's priority timing, and lanes held idle
 * beside it (job-file.md sections 6e and 6f). `limit`, in minutes, is when Drover ends it.
 */
export function commandJob(command, { jobs, timing, limit = LIMIT_MINUTES } = {}) {
  const { job, unit } = commandNames(command, { jobs, timing });
  return {
    project: projectName(),
    job,
    version: "0.19",
    ...(timing ? { priority: "timing" } : {}),
    processes: [
      {
        name: unit,
        cwd: REPO_ROOT,
        run: ["node", fileURLToPath(new URL("../drover_one.mjs", import.meta.url))],
        plain: true,
        defaults: { wall: limit * 60 },
        ...(jobs ? { width: [1, 8] } : {}),
        ...(timing ? { backstop: 7 } : {}),
      },
    ],
  };
}

/**
 * The exit code of a command run under Drover: the command's own (`own`, null when it wrote none)
 * when the job ran it; Drover's `code` 0 or 1 says it did (1: the command's code was not 0). Any
 * other code is a fault of the job, its Warden, or a stop: 2, or the command's own if it is higher.
 */
export function exitOf(code, own) {
  if ((code === 0 || code === 1) && own !== null) return own;
  return Math.max(own ?? 2, 2);
}

/**
 * Runs `command` (program and arguments) under Drover and exits with its exit code: the stand-in.
 * `jobs`, for a command that runs several IDEs at once: `{option, default}`, which claims a width.
 * `timing`, for a command whose result is a time. `limit`, in minutes, when not LIMIT_MINUTES. `job`, for a tool with a job file of its own,
 * names the file and the variable its process finds `command` in: `{file, variable}`; that process
 * writes its exit code itself. Refused (exit 2, on stderr) without a usable Lanes clone. Never
 * returns.
 */
export async function runUnderDrover(
  command,
  { jobs, job, timing, limit, cwd = process.cwd(), print = console.log } = {},
) {
  const refusal = lanesRefusal();
  if (refusal) {
    console.error(`--drover: ${refusal}`);
    process.exit(2);
  }
  const logs = path.join(tmpdir(), "tb-drover-one", `${process.pid}-${Date.now()}`);
  mkdirSync(logs, { recursive: true });
  const exitFile = path.join(logs, "exit-code");
  let jobFile;
  if (job) jobFile = path.join(REPO_ROOT, "jobs", job.file);
  else {
    const own = commandJob(command, { jobs, timing, limit });
    jobFile = path.join(logs, `${own.job}.job.json`);
    writeFileSync(jobFile, `${JSON.stringify(own, null, 2)}\n`, "utf8");
  }
  print(`under Drover: ${job ? `jobs/${job.file}` : path.basename(jobFile)}, its logs and result.json in ${logs}`);
  process.on("SIGINT", () => console.error("Drover ends the job; waiting for it"));
  let child;
  try {
    child = startDroverRun({
      job: jobFile,
      logs,
      env: {
        [job?.variable ?? ARGS_VARIABLE]: JSON.stringify(command),
        [CWD_VARIABLE]: cwd,
        [EXIT_VARIABLE]: exitFile,
        ...(jobs ? { [JOBS_VARIABLE]: JSON.stringify(jobs) } : {}),
      },
    });
  } catch (e) {
    console.error(e.message);
    process.exit(2);
  }
  child.on("error", (e) => {
    console.error(`Drover could not be started: ${e.message}`);
    process.exit(2);
  });
  const code = await relayRun(child, { print, printErr: (line) => console.error(line), stdin: process.stdin });
  let own = null;
  try {
    own = Number(readFileSync(exitFile, "utf8").trim());
    if (!Number.isInteger(own)) own = null;
  } catch {
    // the command never ran, or its code was not written
  }
  if (own === null)
    console.error(`the command's exit code was not written (Drover's exit code ${code}); logs in ${logs}`);
  process.exit(exitOf(code, own));
}

/**
 * A tool's --drover: when `argv` holds `--drover`, the tool at `script` is run again under Drover
 * with the same arguments but that one, and this process exits with its code. Returns otherwise.
 */
export async function droverOption(script, argv, { jobs, print } = {}) {
  if (!argv.includes("--drover")) return;
  await runUnderDrover([process.execPath, script, ...argv.filter((a) => a !== "--drover")], { jobs, print });
}
