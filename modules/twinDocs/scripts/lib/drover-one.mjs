// One command under Drover (WIP.md, Lanes): a tool's --drover, and scripts/drover_one.mjs for any
// other command. The process started by hand stands in for the run: it starts Drover on
// jobs/one.job.json, whose one plain process is scripts/drover_one.mjs again, which runs the
// command and passes its exit code back through a file; the stand-in relays what the run prints
// and exits with that code.
//
// A tool that runs several IDEs at once takes jobs/one-wide.job.json instead, whose process claims
// a width of Warden: the tool's own option for how many it runs at once (`jobs.option`, --jobs) is
// then at most that width, so the lanes Warden counts are the ones the tool uses.
//
// The command goes to the inner process in DROVER_ONE_ARGS, not as the job's parameters, which
// would key Warden's history by every run's command line: every command run so is the one unit
// `one` of its job, whose times in Warden's history are therefore of no single command.

import { mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { REPO_ROOT } from "../../lib/repo-paths.mjs";
import { lanesRefusal, relayRun, startDroverRun } from "./lanes.mjs";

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
 * `jobs`, for a command that runs several IDEs at once: `{option, default}`, which takes the wide
 * job. `job`, for a tool with a job file of its own, names the file and the variable its process
 * finds `command` in: `{file, variable}`; that process writes its exit code itself. Refused (exit
 * 2, on stderr) without a usable Lanes clone. Never returns.
 */
export async function runUnderDrover(command, { jobs, job, cwd = process.cwd(), print = console.log } = {}) {
  const refusal = lanesRefusal();
  if (refusal) {
    console.error(`--drover: ${refusal}`);
    process.exit(2);
  }
  const jobFile = job?.file ?? (jobs ? "one-wide.job.json" : "one.job.json");
  const logs = path.join(tmpdir(), "tb-drover-one", `${process.pid}-${Date.now()}`);
  mkdirSync(logs, { recursive: true });
  const exitFile = path.join(logs, "exit-code");
  print(`under Drover: jobs/${jobFile}, its logs and result.json in ${logs}`);
  process.on("SIGINT", () => console.error("Drover ends the job; waiting for it"));
  let child;
  try {
    child = startDroverRun({
      job: path.join(REPO_ROOT, "jobs", jobFile),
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
 * `job` is runUnderDrover's: a job file of the tool's own, whose one process is drover_one.mjs.
 */
export async function droverOption(script, argv, { jobs, job, print } = {}) {
  if (!argv.includes("--drover")) return;
  await runUnderDrover([process.execPath, script, ...argv.filter((a) => a !== "--drover")], { jobs, job, print });
}

/** The book's job (jobs/book.job.json), for the typesetter and the tools that measure the book. */
export const BOOK_JOB = { file: "book.job.json" };

/**
 * The job of a command whose result is a time (jobs/one-timing.job.json): Warden's priority
 * timing, and lanes held idle beside it (job-file.md sections 6e and 6f).
 */
export const TIMING_JOB = { file: "one-timing.job.json" };
