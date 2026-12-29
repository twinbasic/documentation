#!/usr/bin/env node
// Runs the gates, several at a time, and prints each gate's output whole when
// it ends. test.bat runs the test set with it (--set test), check.bat the check
// set (--set check), and CI both, in one step of
// .github/actions/run-gates/action.yml.
//
// The site's twindocs.site.mjs is the list, read through gate-roster.mjs's setGates,
// so a gate added there runs here, from both wrappers and in CI, with nothing
// else to change. check_ci_workflows.mjs reads a step that runs this tool as
// the gates of the sets its --set names. The tool takes no other option that
// chooses gates, which is what lets that gate read it so.
//
// Where the gates run:
//
//   - On CI (lib/ci.mjs), on as many lanes of its own as the runner has
//     logical CPUs. A gate that passed is a folded group in the log.
//   - On a dev machine whose Lanes clone is usable (WIP.md, Lanes), under
//     Drover: this process stands in for a run of jobs/gates.job.json and
//     relays it, and Drover starts this script again, which speaks Droverish,
//     each gate a unit. Warden decides how many run at once, beside every
//     other job on the machine, and keeps each gate's times.
//   - Otherwise, or with --no-drover, on lanes of its own, as on CI.
//
// PRECONDITIONS run first, and if one fails no other gate starts:
// check_tree_fresh.mjs, since every gate that reads the built tree would
// otherwise read a stale one and pass. FIRST are started next, in this order,
// and after them the site's `gates.longest`,
// because they are the longest, and a long gate started last makes the whole
// run as long as it; the summary names each run's longest gates, so the list
// can be kept in step. Under Drover they are listed first, which orders them
// until Warden has their times. A name in FIRST or `longest` that is no gate is
// refused; an engine's gate the site does not list, or one whose set was not
// chosen, is passed over.
//
// Every gate runs to its end even when another fails, so one run reports every
// failure (WIP.Build.md, "The gate runner").

import { availableParallelism, tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { inCi } from "../lib/ci.mjs";
import { choiceOption, exitOnCrash, numberOption, parseCli, printHelpAndExit, withUsageError } from "../lib/cli.mjs";
import { REPO_ROOT, engineRel } from "../lib/repo-paths.mjs";
import { A11Y_WORKERS } from "./lib/a11y-workers.mjs";
import { SETS, filterGates, setGates } from "./lib/gate-roster.mjs";
import { planGates, runGates } from "./lib/gate-runner.mjs";
import { ENGINE_GATES } from "./lib/gates.mjs";
import { droverNodeModule, lanesRefusal, relayRun, startDroverRun } from "./lib/lanes.mjs";
import { SITE, SITE_FILE } from "./lib/site.mjs";

exitOnCrash();

const PRECONDITIONS = ["check_tree_fresh.mjs"];
const FIRST = ["check_a11y.mjs", "check_cli.mjs"];
const DEFAULT_TIMEOUT_S = 900;
const JOB_FILE = "gates.job.json";
// Under Drover: the stand-in's command line, a JSON array, for the process Drover starts.
const ARGS_VARIABLE = "RUN_GATES_ARGS";
const SUMMARY_UNIT = "summary";

const USAGE = `usage: node ${engineRel("scripts/run_gates.mjs")} [--set test|check|all] [--only <gate>] [--except <gate>] [--jobs <n>] [--timeout <seconds>] [--no-drover] [--list] [-h, --help]

Runs the gates of twindocs.site.mjs, several at a time, and prints the
output of each gate whole when it ends: test.bat runs the test set, check.bat
the check set. check_tree_fresh.mjs, of the check set, runs first; if it fails,
no other gate runs. Every other gate runs to its end, so a run reports every
gate that fails. The check set needs a built site, from build.bat, and both
need a browser.

On a machine with a usable Lanes clone (WIP.md, Lanes) the gates run under
Drover, as jobs/${JOB_FILE}, and Warden decides how many run at once. On CI, or
without the clone, they run here, as many at once as --jobs says.

  --set <set>          the gates to run: test, check or all (default all)
  --only <gate>        run only this gate, a script's file name (check_a11y.mjs)
                       or a test file's path (test/x.test.mjs); repeats.
                       A precondition of the set still runs first
  --except <gate>      leave this gate out; repeats. CI runs the axe scan
                       apart from the others with these two, so that its
                       audits have the processors to themselves
  --jobs <n>           gates run at once here (default: the logical CPUs,
                       ${availableParallelism()} on this machine); under Drover, at most this many
  --timeout <seconds>  a gate still running after this long is ended and
                       fails (default ${DEFAULT_TIMEOUT_S})
  --no-drover          run the gates here even when Drover could run them
  --list               print the gates in the order they start, and run none
  -h, --help           print this text and exit

Exit codes:
  0  every gate passed
  1  a gate failed, was ended at the timeout, or did not run because
     check_tree_fresh.mjs failed
  2  the gates could not run: a refused command line, a gate list the tool
     cannot read as it expects, a fault of Drover's run, or a crash`;

// Started by Drover from jobs/gates.job.json, the process finds the stand-in's
// command line in RUN_GATES_ARGS.
const INNER = !!process.env.DROVER_SPEC && process.env[ARGS_VARIABLE] !== undefined;
const ARGV = INNER ? JSON.parse(process.env[ARGS_VARIABLE]) : process.argv.slice(2);

const { values } = withUsageError(() =>
  parseCli(ARGV, {
    options: {
      set: { type: "string", default: "all" },
      only: { type: "string", multiple: true },
      except: { type: "string", multiple: true },
      jobs: { type: "string" },
      timeout: { type: "string" },
      "no-drover": { type: "boolean" },
      list: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
    stopAt: ["help"],
  }),
);
if (values.help) printHelpAndExit(USAGE);
const { set, jobs, timeoutS } = withUsageError(() => ({
  set: choiceOption(values.set, { option: "--set", choices: [...Object.keys(SETS), "all"] }),
  jobs: numberOption(values.jobs ?? String(availableParallelism()), { option: "--jobs", integer: true, min: 1 }),
  timeoutS: numberOption(values.timeout ?? String(DEFAULT_TIMEOUT_S), { option: "--timeout", above: 0 }),
}));

let plan;
try {
  const known = setGates().map((g) => g.script);
  for (const name of [...(values.only ?? []), ...(values.except ?? [])]) {
    if (!known.includes(name))
      throw new Error(`run_gates: --only and --except name ${name}, which is no gate of ${SITE_FILE}`);
  }
  // A precondition is not narrowed: the gates after it read what it checks.
  const chosen = setGates(set === "all" ? Object.keys(SETS) : [set]);
  const narrowed = filterGates(chosen, { only: values.only, except: values.except });
  plan = planGates([...chosen.filter((g) => PRECONDITIONS.includes(g.script) && !narrowed.includes(g)), ...narrowed], {
    preconditions: PRECONDITIONS,
    first: [...FIRST, ...(SITE.gates.longest ?? [])],
    // The engine's gates too, since a site need not run them all.
    known: [...known, ...setGates(Object.keys(ENGINE_GATES), ENGINE_GATES).map((g) => g.script)],
  });
} catch (err) {
  console.error(err.message);
  process.exit(2);
}

if (values.list) {
  for (const g of plan.pre) console.log(`${g.script}  (precondition)`);
  for (const g of plan.rest) console.log(label(g));
  process.exit(0);
}

const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;
function label(g) {
  return g.script + (g.args ? ` ${g.args}` : "");
}

// Why a gate failed, in a few words.
function why(r) {
  if (r.timedOut) return `ended at the timeout, ${timeoutS} s`;
  if (r.code === null) return `ended by ${r.signal ?? "an error"}, ${seconds(r.ms)}`;
  return `exit ${r.code}, ${seconds(r.ms)}`;
}

// A gate's report: its line, then all it printed. On GitHub a gate that passed
// is a group, folded in the log; one that failed is printed open, under an
// error annotation that names it.
function reportOf(r, { github = false } = {}) {
  const output = r.output && !r.output.endsWith("\n") ? `${r.output}\n` : r.output;
  if (r.ok) {
    const head = `ok    ${label(r.gate)}  (${seconds(r.ms)})`;
    return github ? `::group::${head}\n${output}::endgroup::\n` : `${head}\n${output}`;
  }
  const head = `FAIL  ${label(r.gate)}  (${why(r)})`;
  return `${github ? `::error title=Gate failed::${label(r.gate)} (${why(r)})\n` : ""}${head}\n${output}`;
}

// The closing lines of a run, from its results; `planned` gates were to run.
function summaryOf(results, planned, wallMs) {
  const failed = results.filter((r) => !r.ok);
  const serial = results.reduce((t, r) => t + r.ms, 0);
  const longest = [...results]
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 4)
    .map((r) => `${r.gate.script} ${seconds(r.ms)}`);
  const lines = [
    `run_gates: ${results.length} of ${planned} gates ran` +
      (wallMs === null ? "" : ` in ${seconds(wallMs)}`) +
      ` (${seconds(serial)} one after another); longest ${longest.join(", ")}`,
  ];
  if (failed.length) lines.push(`run_gates: ${failed.length} failed: ${failed.map((r) => label(r.gate)).join(", ")}`);
  else if (results.length === planned) lines.push("run_gates: every gate passed");
  return lines.join("\n");
}

// A gate's process gets none of this run's own variables, nor the DROVER_ ones
// Drover gives the process that serves the units: a gate that runs a tool of
// its own under test would otherwise take itself for a process Drover started.
const gateEnv = () => {
  const env = { ...process.env };
  delete env[ARGS_VARIABLE];
  for (const name of Object.keys(env)) if (name.startsWith("DROVER_")) delete env[name];
  return env;
};

const planned = plan.pre.length + plan.rest.length;

// ---------------------------------------------------------------- under Drover: the units

if (INNER) {
  const gates = new Map([...plan.pre, ...plan.rest].map((g) => [label(g), g]));
  const preNames = plan.pre.map(label);
  // A unit's wall limit is a little above the gate's own timeout, so that the
  // runner's own ending, which says why, comes first.
  const wall = timeoutS + 30;
  // check_a11y.mjs runs A11Y_WORKERS audits at once, so its unit holds that
  // many lanes; every other gate holds one.
  const lanes = (g) => (g.script === "check_a11y.mjs" ? { w: A11Y_WORKERS } : {});
  const units = [
    ...plan.pre.map((g) => ({ name: label(g), wall, ...lanes(g) })),
    ...plan.rest.map((g) => ({ name: label(g), wall, after: preNames, ...lanes(g) })),
    { name: SUMMARY_UNIT, after: "all", wall: 60 },
  ];
  const results = new Map();
  const { serve } = await import(pathToFileURL(droverNodeModule()).href);
  process.exitCode = await serve(
    units,
    async (name, unit) => {
      if (name === SUMMARY_UNIT) {
        const ran = [...results.values()];
        unit.log(summaryOf(ran, planned, null));
        return "pass";
      }
      const gate = gates.get(name);
      if (!gate) return ["error", `no gate is named ${name}`];
      const handle = runGates([gate], { jobs: 1, timeoutMs: timeoutS * 1000, cwd: REPO_ROOT, env: gateEnv() });
      unit.signal.addEventListener("abort", () => handle.stop(), { once: true });
      const [r] = await handle.done;
      if (!r) return ["error", "Drover is ending the process"];
      results.set(name, r);
      unit.log(reportOf(r));
      return r.ok ? "pass" : ["fail", why(r)];
    },
    { slots: Math.min(jobs, gates.size) },
  );
} else if (!inCi() && !values.noDrover && !lanesRefusal()) {
  // ---------------------------------------------------------------- the stand-in, under Drover
  const logs = path.join(tmpdir(), "tb-run-gates-drover", `${process.pid}-${Date.now()}`);
  console.log(`under Drover: jobs/${JOB_FILE}, its logs and result.json in ${logs}`);
  process.on("SIGINT", () => console.error("Drover ends the job; waiting for it"));
  let child;
  try {
    child = startDroverRun({
      job: path.join(REPO_ROOT, "jobs", JOB_FILE),
      logs,
      env: { [ARGS_VARIABLE]: JSON.stringify(ARGV) },
    });
  } catch (e) {
    console.error(e.message);
    process.exit(2);
  }
  child.on("error", (e) => {
    console.error(`Drover could not be started: ${e.message}`);
    process.exit(2);
  });
  const code = await relayRun(child, {
    print: (line) => console.log(line),
    printErr: (line) => console.error(line),
    stdin: process.stdin,
  });
  // Drover's exit code: 0 every unit passed, 1 a unit failed or did not run;
  // any other is a fault of the job or its Warden, or a stop.
  process.exit(code === 0 || code === 1 ? code : 2);
} else {
  // ---------------------------------------------------------------- here, on lanes of its own
  const github = process.env.GITHUB_ACTIONS === "true";
  if (!inCi() && !values.noDrover) console.log(`run_gates: ${lanesRefusal()}; the gates run here, ${jobs} at a time`);
  let current = null;
  let interrupted = false;
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      interrupted = true;
      current?.stop();
    });
  }
  const run = async (gates, width) => {
    current = runGates(gates, {
      jobs: width,
      timeoutMs: timeoutS * 1000,
      cwd: REPO_ROOT,
      env: gateEnv(),
      onFinish: (r) => process.stdout.write(reportOf(r, { github })),
    });
    const results = await current.done;
    current = null;
    return results;
  };

  const began = performance.now();
  const pre = await run(plan.pre, 1);
  const preFailed = pre.filter((r) => !r.ok);
  if (interrupted) process.exit(130);
  if (preFailed.length) {
    console.log(`run_gates: ${preFailed.map((r) => r.gate.script).join(", ")} failed, so no other gate ran`);
    process.exit(1);
  }
  const all = [...pre, ...(await run(plan.rest, jobs))];
  if (interrupted) {
    console.log(`run_gates: stopped, after ${all.length} of ${planned} gates`);
    process.exit(130);
  }
  console.log(summaryOf(all, planned, performance.now() - began));
  process.exit(all.every((r) => r.ok) ? 0 : 1);
}
