#!/usr/bin/env node
// The gate that both CI workflows run the gates test.bat and check.bat run.
//
// Nothing else reads a workflow. A step dropped from one, a gate added to a
// wrapper and never to CI, or a lost --check-audit-index would leave CI green
// over a check it had stopped making. This reads the two sets of gates of
// scripts/lib/gates.mjs, which the wrappers run through scripts/run_gates.mjs,
// build.bat, and the build job of each workflow, and requires:
//
//   1. each workflow runs every gate of both sets, with the same arguments,
//      and in each set's own order. A step that runs run_gates.mjs runs the
//      gates of the sets its --set names, in their order; a workflow could
//      also run gates as steps of their own, and interleave the two sets;
//   2. the two workflows run the same gate steps, in the same order;
//   3. each workflow's build passes every argument build.bat passes, and
//      --no-fetch-assets, and nothing else unless ALLOWED records it; and it
//      never passes --no-offline-archive, because the project file CI publishes as
//      a download carries the help archive the flag would leave out, nor
//      --no-pdf or --no-book, because the build sets the PDF book, which the
//      deploy publishes and a pull request must find its refusals in;
//   4. each workflow's build job sets the environment ALLOWED.requiredJobEnv
//      names: NODE_OPTIONS=--test-reporter=dot, so that `node --test` prints
//      its failures and not a TAP line for each test that passed.
//
// ALLOWED lists the recorded differences, each with where it is recorded. A
// difference not on it is a finding, and so is an allowance that matches
// nothing: one nobody needs is one waiting to hide a real gap.
//
// The probes ride along in every run. Each plants one defect in a small
// synthetic set of wrappers and workflows and requires exactly the findings it
// should produce, so a green run cannot be a gate that has stopped looking.
//
//   node scripts/check_ci_workflows.mjs
//
// Exit codes: 0 clean, 1 a finding or a failed probe, 2 a refused command line or a crash.

import { readFileSync } from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { SETS, buildArgs, filterGates, gateSteps, setGates, workflowSteps } from "./lib/gate-roster.mjs";
import { exitOnCrash, parseCli, printHelpAndExit, withUsageError } from "../lib/cli.mjs";
import { REPO_ROOT } from "../lib/repo-paths.mjs";

exitOnCrash();

const USAGE = `usage: node scripts/check_ci_workflows.mjs [-h, --help]

Checks that both CI workflows run every gate the wrappers run, with the same
arguments and in the same order.

  -h, --help  print this text and exit

Exit codes:
  0  both workflows run every gate the wrappers run, and its own probes pass
  1  a workflow differs from the wrappers: a finding is listed, or one of the
     gate's own probes failed
  2  the gate could not run: a refused command line, or a crash`;

if (
  withUsageError(() =>
    parseCli(process.argv.slice(2), {
      options: { help: { type: "boolean", short: "h" } },
      stopAt: ["help"],
    }),
  ).values.help
)
  printHelpAndExit(USAGE);

const JOB = "build";
const WORKFLOWS = ["checks.yml", "tbdocs-gh-pages.yml"];

const ALLOWED = {
  // A wrapper gate CI leaves out. None: CI runs the gates through
  // run_gates.mjs, which runs every one, check_tree_fresh.mjs included, which
  // passes there since CI builds the tree in the same job.
  localOnly: {},
  ciOnly: [
    {
      script: "check_links_diff.mjs",
      args: "--case fixture --a script --b index",
      workflows: ["checks.yml", "tbdocs-gh-pages.yml"],
      why: "the standalone link checker against its fixture; no wrapper runs it (the step's comment in each workflow)",
    },
    {
      script: "check_links_diff.mjs",
      args: "--case fixture-built --case fixture-built-offline --a script --b fused",
      workflows: ["checks.yml"],
      why: "costs two builds, so it runs before a merge and not on every deploy (PLAN-REVIEW-c9f2dfe0-1b6922b.md, decision 1)",
    },
  ],
  buildFlags: {
    "tbdocs-gh-pages.yml": {
      "--url": "the Pages origin the deploy publishes to",
      "--baseurl": "the Pages base path the deploy publishes under",
    },
  },
  requiredBuildFlags: {
    "--no-fetch-assets": "CI must never download an asset (vendor-assets.mjs)",
  },
  forbiddenBuildFlags: {
    "--no-offline-archive":
      "the help add-in's project file, which the site publishes as a download, carries the archive of the offline " +
      "tree, and without it the add-in built from the download shows the pages from the website only " +
      "(offline-archive-step.mjs, addin-project.mjs)",
    "--no-pdf":
      "the build sets the PDF book from the PDF tree: the deploy publishes its volumes, and a pull request meets the " +
      "typesetter's refusals in the build (WIP.BookTypeset.md, Rules)",
    "--no-book":
      "the build sets the PDF book: the deploy publishes its volumes, and a pull request meets the typesetter's " +
      "refusals in the build (WIP.BookTypeset.md, Rules)",
  },
  requiredJobEnv: {
    NODE_OPTIONS: {
      value: "--test-reporter=dot",
      why:
        "node --test writes TAP, some twenty lines for each test that passed, when its output is not a terminal; " +
        "GitHub refuses NODE_OPTIONS through $GITHUB_ENV, so the job sets it (WIP.Build.md, A gate on CI prints what failed)",
    },
  },
};

const keyOf = (s) => (s.args ? `${s.script} ${s.args}` : s.script);

// Remove one occurrence of each of `drop` from `list`; return the rest and
// whatever in `drop` was not found.
function removeEach(list, drop) {
  const rest = [...list];
  const absent = [];
  for (const k of drop) {
    const at = rest.indexOf(k);
    if (at < 0) absent.push(k);
    else rest.splice(at, 1);
  }
  return { rest, absent };
}

/**
 * The findings for one set of inputs, as {kind, where, text}. Pure, so that the
 * probes can run it on synthetic sets. `sets` maps each set of gates.mjs (test,
 * check) to its gates, as `{script, args}`. `workflows` maps a file name to its
 * parsed YAML, and `actions` maps a local action's `uses:` path to its parsed
 * action.yml; a workflow step that uses one is read as that action's steps.
 */
function findings({ sets, buildBat, workflows, actions = {}, allowed }) {
  const out = [];
  const add = (kind, where, text) => out.push({ kind, where, text });

  const wrappers = Object.entries(sets).map(([name, gates]) => ({
    name: `the ${name} set`,
    keys: gates.filter((s) => !(s.script in allowed.localOnly)).map(keyOf),
  }));
  const roster = wrappers.flatMap((w) => w.keys);
  // What scripts/run_gates.mjs runs for the sets its --set names: every gate of
  // them, a local-only one included, narrowed by its --only and --except. A
  // step with --only does run check_tree_fresh.mjs again, the runner's
  // precondition; that repeat is not a gate of the step.
  const runnerGates = (names, filter) =>
    filterGates(
      names.flatMap((n) => sets[n] ?? []),
      filter,
    );
  const wantBuild = buildArgs(buildBat) ?? [];
  const names = Object.keys(workflows);
  const shared = new Set(allowed.ciOnly.filter((e) => names.every((n) => e.workflows.includes(n))).map(keyOf));
  const compared = {};

  for (const wf of names) {
    // A step that runs scripts/run_gates.mjs runs every gate of the wrappers.
    const steps = workflowSteps(workflows[wf], JOB, (uses) => actions[uses] ?? null, runnerGates);
    for (const s of steps.filter((x) => x.unreadable)) {
      add("action", wf, `uses \`${s.unreadable}\`, which is not a composite action this gate can read`);
    }
    const all = steps.flatMap((s) => s.gates.map(keyOf));
    const mine = allowed.ciOnly.filter((e) => e.workflows.includes(wf));
    const { rest: core, absent } = removeEach(all, mine.map(keyOf));
    for (const k of absent) {
      add("stale", wf, `the allowance for \`${k}\` matches no step`);
    }

    // 1. The wrappers' gates, each once, with its arguments, in its wrapper's order.
    const missing = removeEach(roster, core).rest;
    const extra = removeEach(core, roster).rest;
    for (const k of missing) add("missing", wf, `\`${k}\` is in a wrapper and not in this workflow`);
    for (const k of extra) add("extra", wf, `\`${k}\` is in this workflow and in neither wrapper, nor allowed`);
    for (const w of wrappers) {
      const inWrapper = new Set(w.keys);
      const inCore = new Set(core);
      const want = w.keys.filter((k) => inCore.has(k));
      const got = core.filter((k) => inWrapper.has(k));
      if (want.join("\n") !== got.join("\n")) {
        add("order", wf, `runs ${w.name}'s gates in another order: ${got.join(", ")}`);
      }
    }

    // 2. What the workflows must have in common: everything but an allowance
    //    that only some of them have.
    compared[wf] = all.filter((k) => roster.includes(k) || shared.has(k));

    // 4. The job's environment. Checked before the build, which may end this
    //    workflow's turn.
    const env = workflows[wf]?.jobs?.[JOB]?.env ?? {};
    for (const [name, { value, why }] of Object.entries(allowed.requiredJobEnv ?? {})) {
      if (env[name] !== value) {
        const now = name in env ? `sets it to \`${env[name]}\`` : "does not set it";
        add("env", wf, `the ${JOB} job must set \`${name}: ${value}\` and ${now} (${why})`);
      }
    }

    // 3. The build.
    const build = steps.find((s) => s.build)?.build;
    if (!build) {
      add("build", wf, "runs no `node builder/tbdocs.mjs` build");
      continue;
    }
    for (const t of removeEach(wantBuild, build).rest) {
      add("build", wf, `the build does not pass \`${t}\`, which build.bat does`);
    }
    for (const flag of Object.keys(allowed.requiredBuildFlags)) {
      if (!build.includes(flag))
        add("build", wf, `the build does not pass \`${flag}\` (${allowed.requiredBuildFlags[flag]})`);
    }
    // A forbidden flag is reported once, here, and not again as an unknown one.
    const forbidden = Object.keys(allowed.forbiddenBuildFlags ?? {});
    for (const flag of forbidden) {
      if (build.includes(flag)) {
        add("build", wf, `the build passes \`${flag}\`, which CI must not: ${allowed.forbiddenBuildFlags[flag]}`);
      }
    }
    const flagsHere = allowed.buildFlags[wf] ?? {};
    const expected = removeEach(build, [...wantBuild, ...Object.keys(allowed.requiredBuildFlags)]).rest.filter(
      (t) => !forbidden.includes(t),
    );
    const used = new Set();
    for (let i = 0; i < expected.length; i++) {
      const t = expected[i];
      if (t in flagsHere) {
        used.add(t);
        if (i + 1 < expected.length && !expected[i + 1].startsWith("--")) i++;
        continue;
      }
      add("build", wf, `the build passes \`${t}\`, which build.bat does not and nothing allows`);
    }
    for (const flag of Object.keys(flagsHere)) {
      if (!used.has(flag)) add("stale", wf, `the allowance for the build's \`${flag}\` matches nothing`);
    }
  }

  for (let i = 1; i < names.length; i++) {
    const a = compared[names[0]];
    const b = compared[names[i]];
    if (a.join("\n") === b.join("\n")) continue;
    let at = 0;
    while (at < a.length && a[at] === b[at]) at++;
    add(
      "differ",
      `${names[0]} / ${names[i]}`,
      `the gate steps part at step ${at + 1}: \`${a[at] ?? "(none)"}\` against \`${b[at] ?? "(none)"}\``,
    );
  }
  return out;
}

// ---------------------------------------------------------------- probes

const P_TEST = [
  '@pushd "%~dp0"',
  "node scripts/a.mjs",
  "@if errorlevel 1 goto :fail",
  "@rem node scripts/commented.mjs",
  "node scripts/b.mjs",
].join("\r\n");
const P_CHECK = "node scripts/fresh.mjs\nnode scripts/c.mjs --check\n";
const P_BUILD = "node builder\\tbdocs.mjs --src docs --check-audit-index %*\n";
const P_ALLOWED = {
  localOnly: { "fresh.mjs": "probe" },
  ciOnly: [{ script: "ci.mjs", args: "", workflows: ["one.yml"], why: "probe" }],
  buildFlags: { "two.yml": { "--url": "probe" } },
  requiredBuildFlags: { "--no-fetch-assets": "probe" },
  forbiddenBuildFlags: { "--no-offline-archive": "probe" },
  requiredJobEnv: { NODE_OPTIONS: { value: "--test-reporter=dot", why: "probe" } },
};
const JOB_ENV = { NODE_OPTIONS: "--test-reporter=dot" };
const BUILD_ONE = "node builder/tbdocs.mjs --src docs --no-fetch-assets --check-audit-index";
const BUILD_TWO =
  "node builder/tbdocs.mjs --src docs --url '${{ steps.pages.outputs.origin }}' --no-fetch-assets --check-audit-index";
const GOOD = ["a.mjs", "b.mjs", "c.mjs --check"];
const TEST_FILE = "--test test/d.test.mjs";

// A gate as the probes spell it: a script's file name and arguments, or
// `--test <path>` for a test file.
const runOf = (g) => (g.startsWith("--test ") ? `node ${g}` : `node scripts/${g}`);

function wf(gates, build, env = JOB_ENV) {
  const steps = [{ name: "Checkout", uses: "actions/checkout@v5" }];
  if (build) steps.push({ name: "Build", run: build });
  for (const g of gates) steps.push({ name: g, run: runOf(g) });
  return { jobs: { [JOB]: env ? { env, steps } : { steps } } };
}

function pair(one, two) {
  return { "one.yml": one, "two.yml": two };
}

// A workflow whose gates are in a shared composite action, and the action.
function wfAction(build, extra = []) {
  const steps = [
    { name: "Checkout", uses: "actions/checkout@v5" },
    { name: "Build", run: build },
  ];
  steps.push({ name: "Run the gates", uses: "./gates" });
  for (const g of extra) steps.push({ name: g, run: runOf(g) });
  return { jobs: { [JOB]: { env: JOB_ENV, steps } } };
}

// A shared action whose one step is the gate runner.
const RUNNER_ACTION = {
  runs: { using: "composite", steps: [{ name: "Run the gates", shell: "bash", run: "node scripts/run_gates.mjs" }] },
};

// A shared action that runs the gate runner in steps, each with the options it is given.
const runnerSteps = (...options) => ({
  runs: {
    using: "composite",
    steps: options.map((o) => ({ name: `Run the gates ${o}`, shell: "bash", run: `node scripts/run_gates.mjs ${o}` })),
  },
});

function actionOf(gates) {
  return { runs: { using: "composite", steps: gates.map((g) => ({ name: g, shell: "bash", run: runOf(g) })) } };
}

// biome-ignore format: a table, one entry per line
const PROBES = [
  ["the recorded differences alone", {}, []],
  ["a gate missing from one workflow",
    { workflows: pair(wf(["a.mjs", "c.mjs --check", "ci.mjs"], BUILD_ONE), wf(GOOD, BUILD_TWO)) },
    ["missing", "differ"]],
  ["a step neither wrapper runs",
    { workflows: pair(wf([...GOOD, "ci.mjs", "x.mjs"], BUILD_ONE), wf([...GOOD, "x.mjs"], BUILD_TWO)) },
    ["extra"]],
  ["two gates reordered in both workflows",
    { workflows: pair(wf(["b.mjs", "a.mjs", "c.mjs --check", "ci.mjs"], BUILD_ONE), wf(["b.mjs", "a.mjs", "c.mjs --check"], BUILD_TWO)) },
    ["order"]],
  ["the two wrappers interleaved alike",
    { workflows: pair(wf(["a.mjs", "c.mjs --check", "b.mjs", "ci.mjs"], BUILD_ONE), wf(["a.mjs", "c.mjs --check", "b.mjs"], BUILD_TWO)) },
    []],
  ["the two workflows interleaved differently",
    { workflows: pair(wf(["a.mjs", "c.mjs --check", "b.mjs", "ci.mjs"], BUILD_ONE), wf(GOOD, BUILD_TWO)) },
    ["differ"]],
  ["a gate's arguments changed",
    { workflows: pair(wf(["a.mjs", "b.mjs", "c.mjs", "ci.mjs"], BUILD_ONE), wf(["a.mjs", "b.mjs", "c.mjs"], BUILD_TWO)) },
    ["missing", "extra"]],
  ["a gate added to test.bat and not to CI",
    { testBat: `${P_TEST}\r\nnode scripts/d.mjs\r\n` },
    ["missing"]],
  // test/search.test.mjs ran in test.bat and not in CI for as long as the
  // roster read only scripts/.
  ["a test file added to test.bat and not to CI",
    { testBat: `${P_TEST}\r\nnode ${TEST_FILE}\r\n` },
    ["missing"]],
  ["a test file in test.bat and in both workflows",
    { testBat: `${P_TEST}\r\nnode ${TEST_FILE}\r\n`,
      workflows: pair(wf([...GOOD, TEST_FILE, "ci.mjs"], BUILD_ONE), wf([...GOOD, TEST_FILE], BUILD_TWO)) },
    []],
  ["a build without --check-audit-index",
    { workflows: pair(wf([...GOOD, "ci.mjs"], BUILD_ONE), wf(GOOD, BUILD_TWO.replace(" --check-audit-index", ""))) },
    ["build"]],
  ["a build without --no-fetch-assets",
    { workflows: pair(wf([...GOOD, "ci.mjs"], BUILD_ONE.replace(" --no-fetch-assets", "")), wf(GOOD, BUILD_TWO)) },
    ["build"]],
  ["a build that skips the help archive",
    { workflows: pair(wf([...GOOD, "ci.mjs"], `${BUILD_ONE} --no-offline-archive`), wf(GOOD, BUILD_TWO)) },
    ["build"]],
  ["a build argument nothing allows",
    { workflows: pair(wf([...GOOD, "ci.mjs"], `${BUILD_ONE} --no-offline`), wf(GOOD, BUILD_TWO)) },
    ["build"]],
  ["a workflow with no build",
    { workflows: pair(wf([...GOOD, "ci.mjs"]), wf(GOOD, BUILD_TWO)) },
    ["build"]],
  ["allowances that match nothing",
    { workflows: pair(wf(GOOD, BUILD_ONE), wf(GOOD, BUILD_ONE)) },
    ["stale"]],
  ["the gates in a shared composite action",
    { workflows: pair(wfAction(BUILD_ONE, ["ci.mjs"]), wfAction(BUILD_TWO)), actions: { "./gates": actionOf(GOOD) } },
    []],
  ["a gate missing from the shared action",
    { workflows: pair(wfAction(BUILD_ONE, ["ci.mjs"]), wfAction(BUILD_TWO)), actions: { "./gates": actionOf(["a.mjs", "c.mjs --check"]) } },
    ["missing"]],
  ["a workflow that stops calling the action",
    { workflows: pair(wf(["ci.mjs"], BUILD_ONE), wfAction(BUILD_TWO)), actions: { "./gates": actionOf(GOOD) } },
    ["missing", "differ"]],
  // A step that put NODE_OPTIONS in $GITHUB_ENV was refused by GitHub, and the
  // tests went on writing TAP on a green run.
  ["a build job that does not set NODE_OPTIONS",
    { workflows: pair(wf([...GOOD, "ci.mjs"], BUILD_ONE, null), wf(GOOD, BUILD_TWO)) },
    ["env"]],
  ["a build job that sets NODE_OPTIONS to something else",
    { workflows: pair(wf([...GOOD, "ci.mjs"], BUILD_ONE), wf(GOOD, BUILD_TWO, { NODE_OPTIONS: "--max-old-space-size=4096" })) },
    ["env"]],
  // run_gates.mjs reads its gates from the wrappers, so a step that runs it
  // runs every one: none can be missing, and none left out.
  ["the wrappers' gates through the gate runner",
    { workflows: pair(wfAction(BUILD_ONE, ["ci.mjs"]), wfAction(BUILD_TWO)), actions: { "./gates": RUNNER_ACTION },
      allowed: { ...P_ALLOWED, localOnly: {} } },
    []],
  ["a gate allowed to stay local, which the gate runner runs anyway",
    { workflows: pair(wfAction(BUILD_ONE, ["ci.mjs"]), wfAction(BUILD_TWO)), actions: { "./gates": RUNNER_ACTION } },
    ["extra"]],
  ["one workflow through the gate runner, the other missing a gate",
    { workflows: pair(wf(["a.mjs", "fresh.mjs", "c.mjs --check", "ci.mjs"], BUILD_ONE), wfAction(BUILD_TWO)),
      actions: { "./gates": RUNNER_ACTION }, allowed: { ...P_ALLOWED, localOnly: {} } },
    ["missing", "differ"]],
  // The runner's --only and --except choose gates, so a step that has them is
  // read as the gates they leave: CI runs the axe scan apart from the others.
  ["the gate runner in two steps, one with --except and one with --only",
    { workflows: pair(wfAction(BUILD_ONE, ["ci.mjs"]), wfAction(BUILD_TWO)),
      actions: { "./gates": runnerSteps("--except c.mjs", "--only c.mjs") }, allowed: { ...P_ALLOWED, localOnly: {} } },
    []],
  ["the gate runner with --except and no step for the gate it leaves out",
    { workflows: pair(wfAction(BUILD_ONE, ["ci.mjs"]), wfAction(BUILD_TWO)),
      actions: { "./gates": runnerSteps("--except c.mjs") }, allowed: { ...P_ALLOWED, localOnly: {} } },
    ["missing"]],
  ["the gate runner with --only and nothing else",
    { workflows: pair(wfAction(BUILD_ONE, ["ci.mjs"]), wfAction(BUILD_TWO)),
      actions: { "./gates": runnerSteps("--only c.mjs") }, allowed: { ...P_ALLOWED, localOnly: {} } },
    ["missing"]],
  ["an action the gate cannot read",
    { workflows: pair(wfAction(BUILD_ONE, ["ci.mjs"]), wfAction(BUILD_TWO)), actions: {} },
    ["action", "missing"]],
];

function runProbes() {
  const failures = [];
  for (const [name, override, want] of PROBES) {
    const { testBat = P_TEST, checkBat = P_CHECK, ...rest } = override;
    const input = {
      // The probes spell a set as a wrapper's lines, read as the runner reads its list.
      sets: { test: gateSteps(testBat), check: gateSteps(checkBat) },
      buildBat: P_BUILD,
      workflows: pair(wf([...GOOD, "ci.mjs"], BUILD_ONE), wf(GOOD, BUILD_TWO)),
      allowed: P_ALLOWED,
      ...rest,
    };
    const got = [...new Set(findings(input).map((f) => f.kind))].sort();
    const expected = [...want].sort();
    if (got.join(",") !== expected.join(",")) {
      failures.push(`${name}: expected [${expected.join(", ")}], got [${got.join(", ")}]`);
    }
  }
  return failures;
}

// ------------------------------------------------------------------ main

const probeFailures = runProbes();
if (probeFailures.length) {
  console.error(`check_ci_workflows: ${probeFailures.length} of ${PROBES.length} probes failed:`);
  for (const f of probeFailures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`check_ci_workflows: ${PROBES.length} probes, all pass`);

const read = (rel) => readFileSync(path.join(REPO_ROOT, rel), "utf8");
const workflows = {};
for (const name of WORKFLOWS) workflows[name] = yaml.load(read(`.github/workflows/${name}`));
// Every local action the workflows use; one that cannot be read is left out,
// and findings() reports the step that uses it.
const actions = {};
for (const w of Object.values(workflows)) {
  for (const s of w?.jobs?.[JOB]?.steps ?? []) {
    if (typeof s.uses !== "string" || !s.uses.startsWith("./") || s.uses in actions) continue;
    for (const file of ["action.yml", "action.yaml"]) {
      try {
        actions[s.uses] = yaml.load(read(path.join(s.uses, file)));
        break;
      } catch {
        // not this name; try the other
      }
    }
  }
}
const sets = Object.fromEntries(
  Object.keys(SETS).map((s) => [s, setGates([s]).map(({ script, args }) => ({ script, args }))]),
);
const found = findings({
  sets,
  buildBat: read("build.bat"),
  workflows,
  actions,
  allowed: ALLOWED,
});

if (found.length) {
  console.error(`check_ci_workflows: ${found.length} finding(s):`);
  for (const f of found) console.error(`  ${f.where}: ${f.kind}: ${f.text}`);
  process.exit(1);
}
const gateCount = Object.values(sets)
  .flat()
  .filter((s) => !(s.script in ALLOWED.localOnly)).length;
console.log(
  `check_ci_workflows: both workflows run the ${gateCount} gates of gates.mjs, build as build.bat does, ` +
    `and set ${Object.keys(ALLOWED.requiredJobEnv).join(", ")} for their build job`,
);
