// Runs the package test projects, test/package-tests/<Package>/, and judges each case against
// the package's expect.json.
//
//     node scripts/package_tests.mjs <Package> [<Package> ...] [options]
//     node scripts/package_tests.mjs --all-packages [options]
//
//       <Package>         a package with a test project, matched to its folder without regard
//                         to case (tbregexp is tbRegExp)
//       --all-packages    every package with a test project but those in ALL_PACKAGES_SKIP
//                         (plugins/twinbasic/package-test-projects.mjs), which run only when named; a run of all of
//                         them takes several minutes a package, so it is never the default
//       --arch <a>        win32, win64 or both (default both)
//       --timeout <secs>  how long one case may take (default 60)
//       --hang-timeout <secs>  how long a case expect.json says never returns is given (default 20)
//       --update          write expect.json from this run, for the architectures run
//       --package-from <path>  embed the one package named from a local tree instead of
//                         TWINSERV's: an exported package folder, or a .twinproj or .twinpack
//       --drover          run under Drover (WIP.md, Lanes), jobs/package-tests.job.json
//       --ide <path>      as tbrun's
//       --json            one JSON object instead of text
//
// Each case is written to check what is correct, so a defect of the package is a failing case,
// and expect.json records how each case fails, or that it never returns, on the version the
// section documents. A case is then one of: documented (as expect.json says), fixed (expected
// to fail or never return, and passes) or changed (anything else). Fixed means the page's
// callout goes; changed means a claim of the page is no longer true.
//
// For each package and architecture the project is staged with the package embedded (from
// %LOCALAPPDATA%\tb-twinserv, the TWINSERV package cache of scripts/lib/twinserv-cache.mjs that
// check_examples shares, downloaded from TWINSERV when it is not there; or, with --package-from,
// from a local tree, scripts/lib/local-package.mjs) and run with `tbrun --tests`. A case that does
// not return stops the IDE's compiler, so a case expect.json marks as never returning is run
// alone, and a case that unexpectedly does not return is judged, and the cases after it are run
// again in a new IDE.
//
// A compile case that expects an error is in the package folder's compile/, a project of compile
// cases only, because the compiler runs no [TestCase] in a project with errors; it is staged with
// the package embedded too, and its cases are judged with the rest. A package that does not compile
// has that folder and no project: its cases name the rows of the package's own sources. A compile
// case that names an architecture is run on that one, whatever expect.json's arches says.
//
// A [TestCase] that needs a process of its own, because the IDE's has already started something it
// tests, is in the package folder's exe/: the project is built and run with `tbrun --exe`, every
// case in order in one process, and judged with the rest. A server.mjs there is started first,
// prints its port, and is named to the exe by PACKAGE_TEST_PORT. A prepare.mjs there is imported
// and its default export awaited with the architecture before that; the variables it returns are
// added to the exe's environment (tbKMode: the path of a user-mode stand-in for ntoskrnl.exe).
//
// An environment.mjs in the package folder is imported, and its default export awaited with the
// architecture, before the package's first tbrun on it: the variables it returns are added to the
// environment of every tbrun of the package's cases, in the IDE and in an exe (libgit2tB: the
// folder of the DLL the package declares its functions in, since each IDE has a TEMP of its own).
//
// RunAll.twin, which the project's Sub Main runs, is generated from the cases and expect.json:
// the run writes it again when it is out of date, and says so.
//
// The work is a list of units, each one tbrun: a package's compile/ and exe/ projects and its
// run-time cases, on each architecture, and each case expect.json says never returns. Without
// --drover they run one after another, the run-time cases of an architecture in one tbrun. With
// --drover (lib/package-tests-drover.mjs) this process, started by hand, writes what the run writes
// in the checkout, starts Drover on jobs/package-tests.job.json and relays it; Drover starts this
// script again, which speaks Droverish: its units are the same work with the run-time cases split
// by fixture module, after a `prepare` unit that makes the package's trees ready, and before a
// `report` unit that judges every case and writes the verdicts for the process started by hand.
//
// Needs Windows and a twinBASIC install, as tbrun does; outside every gate and outside CI.
//
// Exit: 0 every case documented, 1 a case fixed or changed, 2 the harness failed or the command
// line was refused.

import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  choiceOption,
  die,
  exitOnCrash,
  numberOption,
  parseCli,
  printHelpAndExit,
  withUsageError,
} from "../modules/twinDocs/lib/cli.mjs";
import {
  ALL_PACKAGES_SKIP,
  CASES_PER_IDE,
  COMPILE_DIR,
  compileOnlyNames,
  compileSources,
  EXE_DIR,
  EXPECT_JSON,
  exeSources,
  packageTestNames,
  packageVersion,
  RESOURCES_DIR,
  RUNALL_FILE,
  readExpect,
  resourceFiles,
  templateSettings,
  testSettings,
  testSources,
} from "../plugins/twinbasic/package-test-projects.mjs";
import { REPO_ROOT } from "../modules/twinDocs/lib/repo-paths.mjs";
import { embeddedPackages } from "./lib/example-batches.mjs";
import { HarnessError, packageTimeoutArgs, readHarness } from "./lib/harness-settings.mjs";
import { droverNodeModule, lanesRefusal, relayRun, startDroverRun } from "../modules/twinDocs/scripts/lib/lanes.mjs";
import { stageLocalPackage } from "./lib/local-package.mjs";
import {
  ARCHES,
  archesOf,
  exeOutcomes,
  expectationFor,
  expectFrom,
  judge,
  outcomeOf,
  projectCases,
  runAllText,
  runExeText,
} from "./lib/package-test-cases.mjs";
import {
  ARGS_VARIABLE,
  CWD_VARIABLE,
  exitOf,
  fileSafe,
  JOB_FILE,
  JOBDIR_VARIABLE,
  REPORT_VARIABLE,
} from "./lib/package-tests-drover.mjs";
import { cachePaths, ensurePackages, treeComplete, twinservCacheDir } from "./lib/twinserv-cache.mjs";

const ROOT = path.join(REPO_ROOT, "test", "package-tests");
const TEMPLATES = path.join(REPO_ROOT, "test", "example-projects");
const TBRUN = path.join(REPO_ROOT, "scripts", "tbrun.mjs");
// What each package's environment.mjs returned, by package and architecture (packageEnvironment).
const environments = new Map();

// Started by Drover from jobs/package-tests.job.json, the process is `--drover` alone, and its
// command line is in PACKAGE_TESTS_ARGS, where the process started by hand put it.
const INNER = !!process.env.DROVER_SPEC && process.env[ARGS_VARIABLE] !== undefined;
const ARGV = INNER
  ? [...JSON.parse(process.env[ARGS_VARIABLE]).filter((a) => a !== "--drover"), "--drover"]
  : process.argv.slice(2);
// A path on the command line is the folder's it was given in, which under Drover is not this one.
const CALLER_CWD = INNER ? (process.env[CWD_VARIABLE] ?? process.cwd()) : process.cwd();
// Under Drover the work is in the job's own folder, which every copy of the process shares and
// Drover removes with the job; TEMP there is a copy's own.
const WORK =
  INNER && process.env[JOBDIR_VARIABLE]
    ? path.join(process.env[JOBDIR_VARIABLE], "work")
    : path.join(tmpdir(), "tb-package-tests");

const USAGE = `usage: node scripts/package_tests.mjs (<Package> ... | --all-packages) [--arch win32|win64|both] [--timeout S] [--hang-timeout S] [--update] [--package-from <path>] [--drover] [--ide <path>] [--json] [-h, --help]

Runs package test projects under test/package-tests/ with tbrun --tests, each
with its package embedded, and judges every case against the package's
expect.json: documented (as it says), fixed (expected to fail or never return,
and passes) or changed. Name one or more packages (in any case), or pass
--all-packages to run every project but GdiPlus, which runs only when named.

  --all-packages          run every package's test project but GdiPlus
  --arch <a>              win32, win64 or both (default both)
  --timeout <secs>        how long one case may take (default 60)
  --hang-timeout <secs>   how long a case that never returns is given (default 20)
  --update                write expect.json from this run, for the architectures run
  --package-from <path>   embed the one package named from a local tree instead of
                          the TWINSERV copy of the version its section documents:
                          the package's exported folder (beside its .twinproj),
                          or a .twinproj or .twinpack file; not with --update
  --drover                run under Drover, as jobs/package-tests.job.json: the
                          work in units that Warden shares out (WIP.md, Lanes)
  --ide <path>            as tbrun's
  --json                  emit one JSON object instead of text
  -h, --help              print this text and exit

Exit codes:
  0  every case did what expect.json says
  1  a case was fixed or changed
  2  a refused command line (no package named and no --all-packages, a package
     with no test project, --package-from that is not the package named), or the
     harness failed`;

const { values, positionals } = withUsageError(
  () =>
    parseCli(ARGV, {
      options: {
        arch: { type: "string" },
        timeout: { type: "string" },
        "hang-timeout": { type: "string" },
        update: { type: "boolean", default: false },
        "all-packages": { type: "boolean", default: false },
        "package-from": { type: "string" },
        drover: { type: "boolean", default: false },
        ide: { type: "string" },
        json: { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
      positionals: { min: 0, max: Infinity },
      stopAt: ["help"],
    }),
  { format: (err) => `${err.message}\n${USAGE}` },
);
if (values.help) printHelpAndExit(USAGE);

const opts = withUsageError(
  () => ({
    arches:
      choiceOption(values.arch ?? "both", { option: "--arch", choices: [...ARCHES, "both"] }) === "both"
        ? ARCHES
        : [values.arch],
    timeout: numberOption(values.timeout ?? "60", { option: "--timeout", above: 0 }),
    hangTimeout: numberOption(values.hangTimeout ?? "20", { option: "--hang-timeout", above: 0 }),
  }),
  { format: (err) => `${err.message}\n${USAGE}` },
);
const ide = values.ide === undefined ? undefined : path.resolve(CALLER_CWD, values.ide);
const packageFrom = values.packageFrom === undefined ? undefined : path.resolve(CALLER_CWD, values.packageFrom);

exitOnCrash();

// test/harness.json, whose per-package timeouts reach tbrun as options (packageTimeoutArgs): a
// fault in it is exit 2, before anything starts.
try {
  readHarness();
} catch (e) {
  if (!(e instanceof HarnessError)) throw e;
  die(2, e.message);
}

// The packages to run: those named, each matched to its folder without regard to case, or all
// of them with --all-packages. Neither is refused, and so are both, before anything starts.
const known = [...packageTestNames(ROOT), ...compileOnlyNames(ROOT)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
const knownList = known.length ? known.join(", ") : "none";
if (values.allPackages && positionals.length) die(2, `name packages or pass --all-packages, not both\n${USAGE}`);
if (!values.allPackages && !positionals.length) {
  die(2, `name a package, or pass --all-packages; packages with a test project: ${knownList}\n${USAGE}`);
}
const byLower = new Map(known.map((p) => [p.toLowerCase(), p]));
const missing = positionals.filter((p) => !byLower.has(p.toLowerCase()));
if (missing.length) {
  die(2, `no test project for ${missing.join(", ")}; packages with a test project: ${knownList}\n${USAGE}`);
}
const packages = values.allPackages
  ? known.filter((p) => !ALL_PACKAGES_SKIP.has(p))
  : [...new Set(positionals.map((p) => byLower.get(p.toLowerCase())))];
if (!packages.length) die(2, "test/package-tests/ holds no test project");
const skipped = values.allPackages ? known.filter((p) => ALL_PACKAGES_SKIP.has(p)) : [];
if (packageFrom !== undefined) {
  if (packages.length !== 1 || values.allPackages) die(2, `--package-from takes exactly one package named\n${USAGE}`);
  // expect.json records the version the section documents; a local build is not that version.
  if (values.update) die(2, `--package-from and --update together: expect.json is for the published version\n${USAGE}`);
}
if (values.drover) {
  const refusal = lanesRefusal();
  if (refusal) die(2, `--drover: ${refusal}`);
}

// What the run says. Under Drover it is a unit's output, which the process started by hand relays
// (and leaves out for --json, whose object it prints itself).
const say = (s) => {
  if (INNER || !values.json) console.log(s);
};
if (skipped.length && !INNER) say(`left out of --all-packages: ${skipped.join(", ")} (name it to run it)`);

// ---------------------------------------------------------------- the process started by hand, under Drover

if (values.drover && !INNER) {
  // What the run writes in the checkout is written here, before Drover starts: RunAll.twin now,
  // expect.json from the inner process's verdicts afterwards. The inner process writes nothing
  // there.
  const plans = packages.map((pkg) => planPackage(pkg, { refresh: true }));
  const logs = path.join(tmpdir(), "tb-package-tests-drover", `${process.pid}-${Date.now()}`);
  mkdirSync(logs, { recursive: true });
  const reportFile = path.join(logs, "verdicts.json");
  say(`under Drover: jobs/${JOB_FILE}, its logs and result.json in ${logs}`);
  process.on("SIGINT", () => console.error("Drover ends the job; waiting for it"));
  let child;
  try {
    child = startDroverRun({
      job: path.join(REPO_ROOT, "jobs", JOB_FILE),
      logs,
      env: {
        [ARGS_VARIABLE]: JSON.stringify(process.argv.slice(2)),
        [CWD_VARIABLE]: process.cwd(),
        [REPORT_VARIABLE]: reportFile,
      },
    });
  } catch (e) {
    die(2, e.message);
  }
  child.on("error", (e) => die(2, `Drover could not be started: ${e.message}`));
  const code = await relayRun(child, {
    print: (line) => say(line),
    printErr: (line) => console.error(line),
    stdin: process.stdin,
  });
  let verdicts = null;
  try {
    verdicts = JSON.parse(readFileSync(reportFile, "utf8"));
  } catch {
    console.error(`the run wrote no verdicts (Drover's exit code ${code}); its logs are in ${logs}`);
  }
  if (verdicts && values.update) {
    for (const plan of plans) {
      const r = verdicts.packages.find((p) => p.package === plan.pkg);
      if (r) writeExpect(plan, outcomesFrom(r.cases));
    }
  }
  if (verdicts && values.json) console.log(JSON.stringify({ packages: verdicts.packages, skipped }, null, 2));
  process.exit(exitOf(code, verdicts ? (verdicts.failed ? 1 : 0) : null));
}

// ---------------------------------------------------------------- the run

// --package-from: the one package named, staged from the local tree, by its reference's key: once
// here without Drover; under Drover by the `prepare` unit, into the job's folder, where every copy
// of this process finds it (localTrees).
const LOCAL_FILE = path.join(WORK, "local.json");
const localRef = () => {
  const [pkg] = packages;
  const ref = embeddedPackages(templateSettings(TEMPLATES, pkg)).find((p) => p.folder === pkg);
  if (!ref) throw new Error(`the ${pkg} template embeds no package in Packages/${pkg}`);
  return { pkg, ref };
};
function stageLocal() {
  const { pkg, ref } = localRef();
  const work = path.join(WORK, `local-${pkg}-${process.pid}`);
  const staged = stageLocalPackage(packageFrom, { id: ref.id, name: pkg, work });
  return { [ref.key]: { ...staged, from: packageFrom } };
}
let localCache = null;
function localTrees() {
  if (packageFrom === undefined) return {};
  // A `prepare` that failed wrote none: then the units that follow it are not run, and `report`
  // judges their cases as having no result.
  if (!localCache && INNER && existsSync(LOCAL_FILE)) localCache = JSON.parse(readFileSync(LOCAL_FILE, "utf8"));
  return localCache ?? {};
}

if (!INNER) {
  if (packageFrom !== undefined) {
    try {
      localCache = stageLocal();
    } catch (e) {
      die(2, e.message);
    }
  }
  for (const pkg of packages) await ensurePackage(templateSettings(TEMPLATES, pkg));
  const report = [];
  let failed = false;
  for (const pkg of packages) {
    const plan = planPackage(pkg, { refresh: true });
    sayPlan(plan);
    const outcomes = new Map(plan.names.map((n) => [n, {}]));
    for (const arch of opts.arches)
      for (const unit of unitsOf(plan, arch, { split: false }))
        for (const [n, o] of await runUnit(unit)) outcomes.get(n)[arch] = o;
    const r = judgePackage(plan, outcomes);
    report.push(r);
    if (r.cases.some((c) => c.verdict !== "documented")) failed = true;
    if (values.update) writeExpect(plan, outcomes);
  }
  if (values.json) console.log(JSON.stringify({ packages: report, skipped }, null, 2));
  process.exit(failed ? 1 : 0);
}

// ---------------------------------------------------------------- under Drover: the units

{
  const plans = packages.map((pkg) => planPackage(pkg, { refresh: false }));
  const work = new Map();
  for (const plan of plans)
    for (const arch of opts.arches) for (const unit of unitsOf(plan, arch, { split: true })) work.set(unit.name, unit);
  const OUTCOMES = path.join(WORK, "outcomes");
  const units = [
    { name: "prepare", wall: 1800 },
    ...[...work.values()].map((u) => ({ name: u.name, after: ["prepare"], wall: u.wall })),
    { name: "report", after: "all", wall: 300 },
  ];
  const { serve } = await import(pathToFileURL(droverNodeModule()).href);
  const code = await serve(
    units,
    async (name, unit) => {
      if (name === "prepare") {
        mkdirSync(WORK, { recursive: true });
        if (packageFrom !== undefined) {
          const staged = stageLocal();
          writeFileSync(LOCAL_FILE, JSON.stringify(staged), "utf8");
          localCache = staged;
        }
        for (const plan of plans) await ensurePackage(plan.template);
        return "pass";
      }
      if (name === "report") return writeVerdicts(plans, OUTCOMES);
      const u = work.get(name);
      const got = await runUnit(u, unit.signal);
      mkdirSync(OUTCOMES, { recursive: true });
      writeFileSync(
        path.join(OUTCOMES, `${fileSafe(name)}.json`),
        JSON.stringify({ pkg: u.pkg, arch: u.arch, outcomes: got }),
        "utf8",
      );
      // The unit passes when each of its cases did what expect.json says.
      const plan = plans.find((p) => p.pkg === u.pkg);
      const off = got.filter(([n, o]) => judge(expectationFor(plan.expect, n, u.arch), o) !== "documented");
      for (const [n, o] of off) say(`  ${n}: ${describe(o)}`);
      return off.length ? ["fail", `${off.length} of ${got.length} not as expect.json says`] : "pass";
    },
    { slots: 4 },
  );
  process.exit(code);
}

// ---------------------------------------------------------------- one package

// A package's cases and what is known of them, from its folder; RunAll.twin is written first when
// it is out of date and `refresh` allows it.
function planPackage(pkg, { refresh }) {
  const template = templateSettings(TEMPLATES, pkg);
  const version = packageVersion(template, pkg);
  const expect = readExpect(ROOT, pkg);
  const hasProject = existsSync(path.join(ROOT, pkg, "Sources"));
  let files = hasProject ? testSources(ROOT, pkg) : [];
  const { tests, compiles, problems } = projectCases(files);
  const compileFiles = compileSources(ROOT, pkg);
  const compileProject = projectCases(compileFiles);
  problems.push(...compileProject.problems.map((p) => `${COMPILE_DIR}/: ${p}`));
  if (compileProject.tests.length) problems.push(`${COMPILE_DIR}/ holds a [TestCase]: it holds compile cases only`);
  const exeFiles = exeSources(ROOT, pkg);
  const exeProject = projectCases(exeFiles);
  problems.push(...exeProject.problems.map((p) => `${EXE_DIR}/: ${p}`));
  if (exeProject.compiles.length) problems.push(`${EXE_DIR}/ holds a compile case: they go in ${COMPILE_DIR}/`);
  if (problems.length) die(2, `${pkg}:\n${problems.map((p) => `  ${p}`).join("\n")}`);
  if (hasProject && refresh) {
    refreshRunAll(pkg, version, tests, expect);
    files = testSources(ROOT, pkg);
  }

  const compileNames = compileProject.compiles.map((c) => c.name);
  const exeNames = exeProject.tests.map((t) => `${t.fixture}.${t.name}`);
  const names = [
    ...compiles.map((c) => c.name),
    ...compileNames,
    ...tests.map((t) => `${t.fixture}.${t.name}`),
    ...exeNames,
  ];
  const twice = names.filter((n, i) => names.indexOf(n) !== i);
  if (twice.length) die(2, `${pkg}: two cases are named ${[...new Set(twice)].join(", ")}`);
  // A package tested on one architecture only (expect.json's arches) is run on that one.
  const arches = opts.arches.filter((a) => archesOf(expect).includes(a));
  // A compile case that names an architecture is for that one alone.
  const pinned = new Map(compileProject.compiles.map((c) => [c.name, c.arch]));
  const runsOn = (name, arch) => (pinned.get(name) ? pinned.get(name) === arch : arches.includes(arch));
  // The fixture module of each run-time case, by which the cases are split under Drover; a compile
  // case of the run-time project is in none.
  const fixtureOf = new Map(tests.map((t) => [`${t.fixture}.${t.name}`, t.fixture]));
  return {
    pkg,
    template,
    version,
    expect,
    hasProject,
    files,
    compileFiles,
    exeFiles,
    exeTests: exeProject.tests,
    names,
    compileNames,
    exeNames,
    arches,
    runsOn,
    fixtureOf,
  };
}

function sayPlan(plan) {
  say(`${plan.pkg} ${plan.version}: ${plan.names.length} case${plan.names.length === 1 ? "" : "s"}`);
  for (const l of Object.values(localTrees())) say(`  the package is the local tree ${l.from}, version ${l.version}`);
  if (plan.arches.length < opts.arches.length) say(`  tested on ${archesOf(plan.expect).join(", ")} only`);
}

// The work of a package on one architecture, as units, each one tbrun: the compile/ project, the
// exe/ project, the run-time cases (all at once, or with `split` by fixture module, the run-time
// project's compile cases as one more), and each case expect.json says never returns, alone.
function unitsOf(plan, arch, { split }) {
  const base = `${plan.pkg}/${arch}`;
  const out = [];
  const compileHere = plan.compileNames.filter((n) => plan.runsOn(n, arch));
  if (compileHere.length) out.push({ kind: "compile", name: `${base}/compile`, names: compileHere, wall: 1800 });
  if (plan.exeNames.length && plan.arches.includes(arch))
    out.push({ kind: "exe", name: `${base}/exe`, names: plan.exeNames, wall: 1800 });
  if (plan.hasProject && plan.arches.includes(arch)) {
    const own = plan.names.filter((n) => !plan.compileNames.includes(n) && !plan.exeNames.includes(n));
    const hangs = own.filter((n) => expectationFor(plan.expect, n, arch).kind === "hang");
    const rest = own.filter((n) => !hangs.includes(n));
    if (!split) {
      if (rest.length) out.push({ kind: "cases", name: `${base}/cases`, names: rest, wall: 3600 });
    } else {
      const groups = new Map();
      for (const n of rest) {
        const g = plan.fixtureOf.get(n) ?? "compile-cases";
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g).push(n);
      }
      for (const [g, names] of groups) out.push({ kind: "cases", name: `${base}/cases/${g}`, names, wall: 1800 });
    }
    for (const n of hangs) out.push({ kind: "hang", name: `${base}/hang/${n}`, names: [n], wall: 600 });
  }
  for (const u of out) Object.assign(u, { pkg: plan.pkg, arch, plan });
  return out;
}

// One unit's work: each of its cases' outcome, as [name, outcome] pairs. `signal`, when Drover
// ends the process, ends the tbrun it waits on.
async function runUnit(u, signal) {
  const { plan, arch, pkg } = u;
  if (u.kind === "compile") {
    const tree = stageTree(u.name, pkg, plan.template, plan.compileFiles);
    return (await tbrunCases(tree, arch, u.names, opts.timeout, pkg, signal)).map((r) => [r.name, outcomeOf(r)]);
  }
  if (u.kind === "exe") {
    const runner = { name: "RunExe.twin", text: runExeText(plan.exeTests) };
    const tree = stageTree(u.name, pkg, plan.template, [...plan.exeFiles, runner]);
    const prepared = await prepareExe(pkg, arch);
    const server = await startServer(pkg);
    try {
      return await exeCases(tree, arch, u.names, server?.port, pkg, prepared, signal);
    } finally {
      server?.child.kill();
    }
  }
  const tree = stageTree(u.name, pkg, plan.template, plan.files, resourceFiles(ROOT, pkg));
  if (u.kind === "hang") {
    const [r] = await tbrunCases(tree, arch, u.names, opts.hangTimeout, pkg, signal);
    return [[r.name, outcomeOf(r)]];
  }
  // A case that does not return keeps the compiler busy, so tbrun reports the cases it did not
  // send as "not run", and those are run again in a new IDE: by name, whatever order tbrun ran
  // the files in. A package in CASES_PER_IDE gets a new IDE every so many cases.
  const got = [];
  const perIde = CASES_PER_IDE.get(pkg) ?? Number.POSITIVE_INFINITY;
  let rest = u.names;
  while (rest.length) {
    if (signal?.aborted) throw new Error("Drover is ending the process");
    const later = rest.slice(perIde);
    const results = await tbrunCases(tree, arch, rest.slice(0, perIde), opts.timeout, pkg, signal);
    const next = [];
    let stalled = null;
    for (const r of results) {
      if (/^not run: /.test(r.detail ?? "") && !r.pass) {
        next.push(r.name);
        continue;
      }
      const o = outcomeOf(r);
      got.push([r.name, o]);
      if (o.kind === "hang") stalled = r.name;
    }
    if (next.length) say(`  ${arch}: ${stalled ?? "a case"} did not return; running the ${next.length} not run again`);
    if (next.length && !stalled)
      throw new Error(`tbrun left ${next.length} cases not run, and no case that did not return`);
    rest = [...next, ...later];
  }
  return got;
}

// Each case judged against expect.json, and what is not as it says said.
function judgePackage(plan, outcomes) {
  const cases = [];
  for (const name of plan.names) {
    for (const arch of opts.arches.filter((a) => plan.runsOn(name, a))) {
      const expected = expectationFor(plan.expect, name, arch);
      const got = outcomes.get(name)?.[arch] ?? { kind: "fail", detail: "no result" };
      const verdict = judge(expected, got);
      cases.push({ name, arch, verdict, expected, got });
      if (verdict !== "documented") {
        say(`  ${verdict.toUpperCase()} ${arch} ${name}`);
        say(`    expected: ${describe(expected)}`);
        say(`    got:      ${describe(got)}`);
      }
    }
  }
  const documented = cases.filter((c) => c.verdict === "documented").length;
  say(`  ${documented} of ${cases.length} as documented (${plan.arches.join(", ")})`);
  return { package: plan.pkg, version: plan.version, cases };
}

// The `report` unit: every unit's outcomes, from the job's folder, judged; the verdicts written
// to the file the process started by hand named.
function writeVerdicts(plans, dir) {
  const report = [];
  let failed = false;
  for (const plan of plans) {
    sayPlan(plan);
    const outcomes = new Map(plan.names.map((n) => [n, {}]));
    for (const f of existsSync(dir) ? readdirSync(dir) : []) {
      const o = JSON.parse(readFileSync(path.join(dir, f), "utf8"));
      if (o.pkg !== plan.pkg) continue;
      for (const [n, out] of o.outcomes) if (outcomes.has(n)) outcomes.get(n)[o.arch] = out;
    }
    const r = judgePackage(plan, outcomes);
    report.push(r);
    if (r.cases.some((c) => c.verdict !== "documented")) failed = true;
  }
  const file = process.env[REPORT_VARIABLE];
  if (file) writeFileSync(file, JSON.stringify({ packages: report, failed }), "utf8");
  return failed ? ["fail", "a case was fixed or changed"] : "pass";
}

// The outcomes of a package's judged cases, by name and architecture, as judgePackage takes them.
function outcomesFrom(cases) {
  const outcomes = new Map();
  for (const c of cases) {
    if (!outcomes.has(c.name)) outcomes.set(c.name, {});
    outcomes.get(c.name)[c.arch] = c.got;
  }
  return outcomes;
}

function writeExpect(plan, outcomes) {
  const next = expectFrom({ version: plan.version, names: plan.names, outcomes, previous: plan.expect });
  const file = path.join(ROOT, plan.pkg, EXPECT_JSON);
  writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  say(`  wrote ${path.relative(REPO_ROOT, file).replaceAll(path.sep, "/")}`);
  if (plan.hasProject) {
    const { tests } = projectCases(plan.files);
    refreshRunAll(plan.pkg, plan.version, tests, next);
  }
}

function describe(o) {
  return o.kind === "pass" ? "pass" : o.kind === "hang" ? "does not return" : `fails: ${o.detail}`;
}

// RunAll.twin follows the cases and expect.json; it is written only when it changes.
function refreshRunAll(pkg, version, tests, expect) {
  const file = path.join(ROOT, pkg, "Sources", RUNALL_FILE);
  const text = runAllText({ pkg, version, tests, expect });
  const old = existsSync(file) ? readFileSync(file, "utf8").replace(/\r\n/g, "\n") : null;
  if (old === text) return;
  writeFileSync(file, text, "utf8");
  say(`  wrote ${path.relative(REPO_ROOT, file).replaceAll(path.sep, "/")}`);
}

// ---------------------------------------------------------------- staging and running

// The package's trees, made complete in the TWINSERV package cache (twinserv-cache.mjs); one that
// --package-from gives is not taken from there.
async function ensurePackage(settings) {
  const local = localTrees();
  const list = embeddedPackages(settings).filter((p) => !local[p.key]);
  await ensurePackages(list, { log: (line) => say(`  ${line}`) });
}

// The project staged as WORK/<label>-<pid>, with the package embedded, and with the resources
// given (the run-time project's Resources/, byte for byte). The label is the unit's, and the pid
// keeps runs at once apart; each tbrun takes a slot (a desktop and its work folder) of its own
// from tbbroker.
function stageTree(label, pkg, template, files, resources = []) {
  const settings = testSettings(template, pkg);
  const tree = path.join(WORK, `${fileSafe(label)}-${process.pid}`);
  rmSync(tree, { recursive: true, force: true });
  mkdirSync(path.join(tree, "Sources"), { recursive: true });
  writeFileSync(path.join(tree, "Settings"), `${JSON.stringify(settings, null, "\t")}\n`, "utf8");
  const local = localTrees();
  for (const p of embeddedPackages(settings)) {
    if (local[p.key]) {
      cpSync(local[p.key].tree, path.join(tree, "Packages", p.folder), { recursive: true });
      continue;
    }
    const { tree: from, manifest } = cachePaths(p.key);
    if (!treeComplete(from, manifest)) throw new Error(`${p.folder} is not complete in ${twinservCacheDir()}`);
    cpSync(from, path.join(tree, "Packages", p.folder), { recursive: true });
  }
  for (const f of files) {
    const out = path.join(tree, "Sources", ...f.name.split("/"));
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, f.text.replace(/\n/g, "\r\n"), "utf8");
  }
  for (const r of resources) {
    const out = path.join(tree, RESOURCES_DIR, ...r.name.split("/"));
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, r.bytes);
  }
  return tree;
}

// The package's exe/server.mjs, when it has one, once it has printed its port.
function startServer(pkg) {
  const file = path.join(ROOT, pkg, EXE_DIR, "server.mjs");
  if (!existsSync(file)) return null;
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [file], { stdio: ["ignore", "pipe", "inherit"], windowsHide: true });
    child.on("error", reject);
    child.on("exit", (code) => reject(new Error(`${file} exited with code ${code} before it printed a port`)));
    child.stdout.once("data", (d) => resolve({ child, port: String(d).trim() }));
  });
}

// The package's environment.mjs, when it has one: its default export, awaited with the
// architecture, returns the variables to add to the environment of every tbrun of the package's
// cases, in the IDE and in an exe. libgit2tB's names the folder of the DLL the package declares its
// functions in, which the cases cannot find from the TEMP each IDE is given, and builds the DLL
// there when it is missing.
async function packageEnvironment(pkg, arch) {
  const key = `${pkg}/${arch}`;
  if (!environments.has(key)) {
    const file = path.join(ROOT, pkg, "environment.mjs");
    let env = {};
    if (existsSync(file)) {
      const { default: environment } = await import(pathToFileURL(file).href);
      env = (await environment(arch)) ?? {};
    }
    environments.set(key, env);
  }
  return environments.get(key);
}

// The package's exe/prepare.mjs, when it has one: its default export, awaited with the
// architecture, builds what the exe needs (tbKMode: user-mode stand-ins for ntoskrnl.exe and
// hal.dll) and returns `{env, beside}`: the variables that name it to the exe, and the files tbrun
// copies into the exe's folder, where the loader finds a DLL the exe imports before System32's.
async function prepareExe(pkg, arch) {
  const file = path.join(ROOT, pkg, EXE_DIR, "prepare.mjs");
  if (!existsSync(file)) return {};
  const { default: prepare } = await import(pathToFileURL(file).href);
  return (await prepare(arch)) ?? {};
}

// node with `args`, its standard input empty (under Drover it carries the protocol); its exit
// status and what it printed. `signal` ends it.
function runNode(args, env, signal) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => {
      stdout += d;
    });
    child.stderr.on("data", (d) => {
      stderr += d;
    });
    const end = () => child.kill();
    signal?.addEventListener("abort", end, { once: true });
    child.on("error", reject);
    child.on("close", (status) => {
      signal?.removeEventListener("abort", end);
      resolve({ status, stdout, stderr });
    });
  });
}

// tbrun --exe --json on the exe project; each case's outcome, by name. Exit 6 is an exe that ended
// badly, which leaves the cases it did not reach with no line, and the reason in their detail.
async function exeCases(tree, arch, names, port, pkg, prepared = {}, signal) {
  const args = [TBRUN, tree, "--exe", "--json", "--arch", arch, ...packageTimeoutArgs(pkg)];
  if (ide) args.push("--ide", ide);
  if (prepared.beside?.length) args.push("--beside", prepared.beside.join(","));
  const env = {
    ...process.env,
    ...(await packageEnvironment(pkg, arch)),
    ...prepared.env,
    ...(port ? { PACKAGE_TEST_PORT: port } : {}),
  };
  const r = await runNode(args, env, signal);
  let run = null;
  try {
    run = JSON.parse(r.stdout).exeRun;
  } catch {
    // below
  }
  if (!run || (r.status !== 0 && r.status !== 6)) {
    throw new Error(`tbrun --exe exited ${r.status} on ${tree} (${arch}):\n${r.stderr || r.stdout}`);
  }
  const got = exeOutcomes(run.lines);
  const end = run.timedOut ? "the exe was ended at its limit" : `the exe exited with code ${run.exitCode}`;
  return names.map((n) => [n, got.get(n) ?? { kind: "fail", detail: `no result: ${end}` }]);
}

// tbrun --tests --json on some of the cases; its cases in the order asked.
async function tbrunCases(tree, arch, names, timeoutSecs, pkg, signal) {
  // --timeout is the case's limit (compilerRun and exeRun); the package's entry gives the rest.
  const args = [TBRUN, tree, "--tests", "--json", "--arch", arch];
  args.push(...packageTimeoutArgs(pkg, { skip: ["compilerRun", "exeRun"] }));
  args.push("--timeout", String(timeoutSecs), "--only", names.join(","));
  if (ide) args.push("--ide", ide);
  const r = await runNode(args, { ...process.env, ...(await packageEnvironment(pkg, arch)) }, signal);
  let json = null;
  try {
    json = JSON.parse(r.stdout);
  } catch {
    // below
  }
  if (!json || (r.status !== 0 && r.status !== 7)) {
    throw new Error(`tbrun exited ${r.status} on ${tree} (${arch}):\n${r.stderr || r.stdout}`);
  }
  // A run-time project that does not compile ran nothing: that is the project's fault, never a
  // verdict on a case, so it is not judged (nor written to expect.json by --update).
  if (json.cases.some((c) => /^not run: the project has compile errors/.test(c.detail ?? ""))) {
    const errors = (json.diagnostics ?? []).filter((d) => String(d).startsWith("{ERROR}"));
    throw new Error(
      `${tree} (${arch}) does not compile, so no case ran; a compile case that expects an error goes in ` +
        `${COMPILE_DIR}/:\n${errors.map((d) => `  ${d}`).join("\n")}`,
    );
  }
  const byName = new Map(json.cases.map((c) => [c.name, c]));
  return names.map((n) => ({ name: n, ...(byName.get(n) ?? { pass: false, detail: "tbrun gave no result" }) }));
}
