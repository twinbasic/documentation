// The gates, and what a text or a CI workflow runs of them.
//
// The site's twindocs.site.mjs lists the gates in two sets, `test` and `check`,
// each gate what follows `node` on its command line; `setGates` reads them. test.bat
// and check.bat run their set through scripts/run_gates.mjs (`--set test`,
// `--set check`), and CI runs both sets with it.
//
// A text -- a workflow step's `run:`, a page's command block, a probe's
// synthetic wrapper -- is read for the gates it runs one per line: an
// invocation at the start of a line, so a commented line (`@rem`, `rem`, `#`)
// or a continuation never counts. A gate is a script, `node
// scripts/<name>.mjs`, named by its file name, or a test file that Node's test
// runner runs, `node --test test/<name>.mjs`, named by its path from the folder
// that holds that `test/`. Either may be in a folder, as the engine's are
// (modules/twinDocs/scripts/<name>.mjs), which is no part of its name. A line that runs the runner is not a gate: a step that runs
// it is read as the gates of the sets it names.
//
// check_gate_lists.mjs compares the sets with Tools.md's numbered lists, and
// check_ci_workflows.mjs compares them with the two workflows.

import { SITE, SITE_FILE } from "./site.mjs";

const GATE_LINE =
  /^\s*@?node\s+(?:(?:[\w.-]+[\\/])*scripts[\\/]([A-Za-z0-9_-]+\.mjs)|--test\s+(?:[\w.-]+[\\/])*test[\\/]([A-Za-z0-9_.-]+\.mjs))[ \t]*(.*?)\s*$/;
const BUILD_LINE = /^\s*@?node\s+(?:[\w.-]+[\\/])*builder[\\/]tbdocs\.mjs[ \t]*(.*?)\s*$/;
const RUNNER = "run_gates.mjs";

/** The two sets, each with the wrapper that runs it. */
export const SETS = { test: "test.bat", check: "check.bat" };

/** A gate's name from the two captures every gate pattern has: a script's file name, or a test file's. */
export const gateName = (script, testFile) => script ?? `test/${testFile}`;

function matchLines(text, re) {
  const out = [];
  for (const line of String(text).split(/\r?\n/)) {
    const m = re.exec(line);
    if (m) out.push(m);
  }
  return out;
}

/** The gates a text runs, in order, as `{script, args}`, `script` the gate's name. */
export function gateSteps(text) {
  return matchLines(text, GATE_LINE)
    .map((m) => ({ script: gateName(m[1], m[2]), args: m[3] }))
    .filter((s) => s.script !== RUNNER);
}

/** The gates a text runs, in order: the names alone. */
export function gatesFromBat(src) {
  return gateSteps(src).map((s) => s.script);
}

/**
 * The gates of the sets named, in their order, each as `{script, args, argv,
 * set}`: `argv` is what follows `node`, split on white space. `gates` is the
 * list, the site's by default.
 */
export function setGates(sets = Object.keys(SETS), gates = SITE.gates) {
  return sets.flatMap((set) =>
    (gates[set] ?? []).map((command) => {
      const [step] = gateSteps(`node ${command}`);
      if (!step) throw new Error(`${SITE_FILE}: gates.${set}: \`${command}\` is not a gate's command line`);
      return { ...step, argv: command.split(/\s+/), set };
    }),
  );
}

/**
 * The arguments of the first tbdocs build a text runs, split into tokens, or
 * null if it runs none. A quoted token keeps its spaces, which a workflow's
 * `'${{ steps.pages.outputs.origin }}'` needs; a batch file's `%*` is dropped.
 */
export function buildArgs(text) {
  const m = matchLines(text, BUILD_LINE)[0];
  if (!m) return null;
  const out = [];
  const re = /'([^']*)'|"([^"]*)"|(\S+)/g;
  let t;
  while ((t = re.exec(m[1]))) {
    const token = t[1] ?? t[2] ?? t[3];
    if (token !== "%*") out.push(token);
  }
  return out;
}

// The gate runner at the start of a line, and what follows it.
const RUNNER_LINE = /^\s*@?node\s+(?:[\w.-]+[\\/])*scripts[\\/]run_gates\.mjs\b(.*)$/m;

/**
 * The sets the gate runner runs in a text, or null when the text does not run
 * it: those its `--set` names (test, check or all), all when it names none.
 * The runner's only other options that choose gates are `--only` and
 * `--except`, which `runnerFilter` reads; a step that runs it is read by both.
 */
export function runnerSets(text) {
  const m = RUNNER_LINE.exec(String(text));
  if (!m) return null;
  const set = /(?:^|\s)--set(?:=|\s+)(\S+)/.exec(m[1])?.[1] ?? "all";
  return set === "all" ? Object.keys(SETS) : [set];
}

/**
 * The gates the runner's `--only` and `--except` name in a text that runs it,
 * as `{only, except}`, each a list of gate names (a script's file name, or a
 * test file's path from the repository root) and empty when the option is not
 * given. The option repeats, and takes `=` or a space before its value.
 */
export function runnerFilter(text) {
  const m = RUNNER_LINE.exec(String(text));
  const named = (option) => {
    const out = [];
    const re = new RegExp(`(?:^|\\s)--${option}(?:=|\\s+)(\\S+)`, "g");
    let t;
    while ((t = re.exec(m?.[1] ?? ""))) out.push(t[1]);
    return out;
  };
  return { only: named("only"), except: named("except") };
}

/** `gates`, each `{script}`, narrowed by a `runnerFilter` result: only the ones `only` names, if it names any, and none `except` names. */
export function filterGates(gates, { only = [], except = [] } = {}) {
  return gates.filter((g) => (only.length === 0 || only.includes(g.script)) && !except.includes(g.script));
}

function stepOf(s, via = null, runnerGates = null) {
  const run = s.run ?? "";
  const sets = runnerSets(run);
  return {
    name: s.name ?? s.uses ?? "",
    via,
    gates: sets ? (runnerGates?.(sets, runnerFilter(run)) ?? []) : gateSteps(run),
    build: buildArgs(run),
    runner: !!sets,
  };
}

/**
 * One job's steps from a parsed workflow, each with the gates and the build it
 * runs: `{name, via, gates, build}`. A step that uses a local composite action
 * (`uses: ./path`) is replaced by that action's own steps, with `via` naming
 * the action; `resolveAction(uses)` returns the parsed `action.yml`, or null
 * when it cannot be read, which leaves a step with `unreadable` set rather
 * than one that quietly runs nothing. A step that runs scripts/run_gates.mjs
 * runs the gates `runnerGates(sets, filter)` returns for the sets it names, narrowed by its `--only` and `--except`, as
 * `{script, args}`, and has `runner` set.
 */
export function workflowSteps(workflow, job, resolveAction = () => null, runnerGates = null) {
  const steps = workflow?.jobs?.[job]?.steps ?? [];
  return steps.flatMap((s) => {
    if (typeof s.uses !== "string" || !s.uses.startsWith("./")) return [stepOf(s, null, runnerGates)];
    const action = resolveAction(s.uses);
    if (action?.runs?.using !== "composite") return [{ ...stepOf(s), unreadable: s.uses }];
    return (action.runs.steps ?? []).map((a) => stepOf(a, s.uses, runnerGates));
  });
}
