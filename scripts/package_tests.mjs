// Runs the package test projects, test/package-tests/<Package>/, and judges each case against
// the package's expect.json.
//
//     node scripts/package_tests.mjs <Package> [<Package> ...] [options]
//     node scripts/package_tests.mjs --all-packages [options]
//
//       <Package>         a package with a test project, matched to its folder without regard
//                         to case (tbregexp is tbRegExp)
//       --all-packages    every package with a test project but those in ALL_PACKAGES_SKIP
//                         (lib/package-tests.mjs), which run only when named; a run of all of
//                         them takes several minutes a package, so it is never the default
//       --arch <a>        win32, win64 or both (default both)
//       --timeout <secs>  how long one case may take (default 60)
//       --hang-timeout <secs>  how long a case expect.json says never returns is given (default 20)
//       --update          write expect.json from this run, for the architectures run
//       --package-from <path>  embed the one package named from a local tree instead of
//                         TWINSERV's: an exported package folder, or a .twinproj or .twinpack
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
// from a local tree, scripts/lib/local-package.mjs) and run with `tbrun
// --tests`. A case that does not return stops the IDE's compiler, so a case expect.json marks
// as never returning is run alone, and a case that unexpectedly does not return is judged, and
// the cases after it are run again in a new IDE.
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
// RunAll.twin, which the project's Sub Main runs, is generated from the cases and expect.json:
// the run writes it again when it is out of date, and says so.
//
// Needs Windows and a twinBASIC install, as tbrun does; outside every gate and outside CI.
//
// Exit: 0 every case documented, 1 a case fixed or changed, 2 the harness failed or the command
// line was refused.

import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
} from "../lib/cli.mjs";
import {
  ALL_PACKAGES_SKIP,
  CASES_PER_IDE,
  COMPILE_DIR,
  compileOnlyNames,
  compileSources,
  EXE_DIR,
  exeSources,
  RESOURCES_DIR,
  resourceFiles,
  EXPECT_JSON,
  packageTestNames,
  packageVersion,
  RUNALL_FILE,
  readExpect,
  templateSettings,
  testSettings,
  testSources,
} from "../lib/package-tests.mjs";
import { REPO_ROOT } from "../lib/repo-paths.mjs";
import { embeddedPackages } from "./lib/example-batches.mjs";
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
import { HarnessError, packageTimeoutArgs, readHarness } from "./lib/harness-settings.mjs";
import { stageLocalPackage } from "./lib/local-package.mjs";
import { cachePaths, ensurePackages, treeComplete, twinservCacheDir } from "./lib/twinserv-cache.mjs";

const ROOT = path.join(REPO_ROOT, "test", "package-tests");
const TEMPLATES = path.join(REPO_ROOT, "test", "example-projects");
const TBRUN = path.join(REPO_ROOT, "scripts", "tbrun.mjs");
const WORK = path.join(tmpdir(), "tb-package-tests");

const USAGE = `usage: node scripts/package_tests.mjs (<Package> ... | --all-packages) [--arch win32|win64|both] [--timeout S] [--hang-timeout S] [--update] [--package-from <path>] [--ide <path>] [--json] [-h, --help]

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
    parseCli(process.argv.slice(2), {
      options: {
        arch: { type: "string" },
        timeout: { type: "string" },
        "hang-timeout": { type: "string" },
        update: { type: "boolean", default: false },
        "all-packages": { type: "boolean", default: false },
        "package-from": { type: "string" },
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
if (values.packageFrom !== undefined) {
  if (packages.length !== 1 || values.allPackages) die(2, `--package-from takes exactly one package named\n${USAGE}`);
  // expect.json records the version the section documents; a local build is not that version.
  if (values.update) die(2, `--package-from and --update together: expect.json is for the published version\n${USAGE}`);
}

const say = (s) => {
  if (!values.json) console.log(s);
};
if (skipped.length) say(`left out of --all-packages: ${skipped.join(", ")} (name it to run it)`);

// --package-from: the one package named, staged from the local tree, by its reference's key.
const local = new Map();
if (values.packageFrom !== undefined) {
  const [pkg] = packages;
  const ref = embeddedPackages(templateSettings(TEMPLATES, pkg)).find((p) => p.folder === pkg);
  if (!ref) die(2, `the ${pkg} template embeds no package in Packages/${pkg}`);
  try {
    const work = path.join(WORK, `local-${pkg}-${process.pid}`);
    local.set(ref.key, {
      ...stageLocalPackage(values.packageFrom, { id: ref.id, name: pkg, work }),
      from: values.packageFrom,
    });
  } catch (e) {
    die(2, e.message);
  }
}

for (const pkg of packages) await ensurePackage(templateSettings(TEMPLATES, pkg));

const report = [];
let failed = false;
for (const pkg of packages) {
  const r = await runPackage(pkg);
  report.push(r);
  if (r.cases.some((c) => c.verdict !== "documented")) failed = true;
}
if (values.json) console.log(JSON.stringify({ packages: report, skipped }, null, 2));
process.exit(failed ? 1 : 0);

// ---------------------------------------------------------------- one package

async function runPackage(pkg) {
  const template = templateSettings(TEMPLATES, pkg);
  const version = packageVersion(template, pkg);
  const expect = readExpect(ROOT, pkg);
  if (expect.version && expect.version !== version) {
    say(`${pkg}: expect.json is for version ${expect.version}, the template for ${version}`);
  }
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
  if (hasProject) {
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
  say(`${pkg} ${version}: ${names.length} case${names.length === 1 ? "" : "s"}`);
  for (const l of local.values()) say(`  the package is the local tree ${l.from}, version ${l.version}`);
  const outcomes = new Map(names.map((n) => [n, {}]));
  // A package tested on one architecture only (expect.json's arches) is run on that one.
  const arches = opts.arches.filter((a) => archesOf(expect).includes(a));
  if (arches.length < opts.arches.length) say(`  tested on ${archesOf(expect).join(", ")} only`);
  // A compile case that names an architecture is for that one alone.
  const pinned = new Map(compileProject.compiles.map((c) => [c.name, c.arch]));
  const runsOn = (name, arch) => (pinned.get(name) ? pinned.get(name) === arch : arches.includes(arch));
  for (const arch of opts.arches) {
    const compileHere = compileNames.filter((n) => runsOn(n, arch));
    if (compileHere.length) {
      const compileTree = stageTree(`${pkg}-${COMPILE_DIR}`, pkg, arch, template, compileFiles);
      for (const r of tbrunCases(compileTree, arch, compileHere, opts.timeout, pkg))
        outcomes.get(r.name)[arch] = outcomeOf(r);
    }
    if (exeNames.length && arches.includes(arch)) {
      const runner = { name: "RunExe.twin", text: runExeText(exeProject.tests) };
      const exeTree = stageTree(`${pkg}-${EXE_DIR}`, pkg, arch, template, [...exeFiles, runner]);
      const prepared = await prepareExe(pkg, arch);
      const server = await startServer(pkg);
      try {
        for (const [name, o] of exeCases(exeTree, arch, exeNames, server?.port, pkg, prepared))
          outcomes.get(name)[arch] = o;
      } finally {
        server?.child.kill();
      }
    }
    if (!hasProject || !arches.includes(arch)) continue;
    const tree = stageTree(pkg, pkg, arch, template, files, resourceFiles(ROOT, pkg));
    const own = names.filter((n) => !compileNames.includes(n) && !exeNames.includes(n));
    const hangs = own.filter((n) => expectationFor(expect, n, arch).kind === "hang");
    let rest = own.filter((n) => !hangs.includes(n));
    // A case that does not return keeps the compiler busy, so tbrun reports the cases it did not
    // send as "not run", and those are run again in a new IDE: by name, whatever order tbrun ran
    // the files in. A package in CASES_PER_IDE gets a new IDE every so many cases.
    const perIde = CASES_PER_IDE.get(pkg) ?? Number.POSITIVE_INFINITY;
    while (rest.length) {
      const later = rest.slice(perIde);
      const results = tbrunCases(tree, arch, rest.slice(0, perIde), opts.timeout, pkg);
      const next = [];
      let stalled = null;
      for (const r of results) {
        if (/^not run: /.test(r.detail ?? "") && !r.pass) {
          next.push(r.name);
          continue;
        }
        const o = outcomeOf(r);
        outcomes.get(r.name)[arch] = o;
        if (o.kind === "hang") stalled = r.name;
      }
      if (next.length)
        say(`  ${arch}: ${stalled ?? "a case"} did not return; running the ${next.length} not run again`);
      if (next.length && !stalled)
        throw new Error(`tbrun left ${next.length} cases not run, and no case that did not return`);
      rest = [...next, ...later];
    }
    for (const name of hangs) {
      const [r] = tbrunCases(tree, arch, [name], opts.hangTimeout, pkg);
      outcomes.get(name)[arch] = outcomeOf(r);
    }
  }

  const cases = [];
  for (const name of names) {
    for (const arch of opts.arches.filter((a) => runsOn(name, a))) {
      const expected = expectationFor(expect, name, arch);
      const got = outcomes.get(name)[arch] ?? { kind: "fail", detail: "no result" };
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
  say(`  ${documented} of ${cases.length} as documented (${arches.join(", ")})`);

  if (values.update) {
    const next = expectFrom({ version, names, outcomes, previous: expect });
    const file = path.join(ROOT, pkg, EXPECT_JSON);
    writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`, "utf8");
    say(`  wrote ${path.relative(REPO_ROOT, file).replaceAll(path.sep, "/")}`);
    if (hasProject) refreshRunAll(pkg, version, tests, next);
  }
  return { package: pkg, version, cases };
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
  const list = embeddedPackages(settings).filter((p) => !local.has(p.key));
  await ensurePackages(list, { log: (line) => say(`  ${line}`) });
}

// The project staged as WORK/<label>-<arch>-<pid>, with the package embedded, and with the
// resources given (the run-time project's Resources/, byte for byte). The pid keeps runs at
// once apart; each tbrun takes a slot (a desktop and its work folder) of its own from tbbroker.
function stageTree(label, pkg, arch, template, files, resources = []) {
  const settings = testSettings(template, pkg);
  const tree = path.join(WORK, `${label}-${arch}-${process.pid}`);
  rmSync(tree, { recursive: true, force: true });
  mkdirSync(path.join(tree, "Sources"), { recursive: true });
  writeFileSync(path.join(tree, "Settings"), `${JSON.stringify(settings, null, "\t")}\n`, "utf8");
  for (const p of embeddedPackages(settings)) {
    if (local.has(p.key)) {
      cpSync(local.get(p.key).tree, path.join(tree, "Packages", p.folder), { recursive: true });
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

// tbrun --exe --json on the exe project; each case's outcome, by name. Exit 6 is an exe that ended
// badly, which leaves the cases it did not reach with no line, and the reason in their detail.
function exeCases(tree, arch, names, port, pkg, prepared = {}) {
  const args = [TBRUN, tree, "--exe", "--json", "--arch", arch, ...packageTimeoutArgs(pkg)];
  if (values.ide) args.push("--ide", values.ide);
  if (prepared.beside?.length) args.push("--beside", prepared.beside.join(","));
  const env = { ...process.env, ...prepared.env, ...(port ? { PACKAGE_TEST_PORT: port } : {}) };
  const r = spawnSync(process.execPath, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, env });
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
function tbrunCases(tree, arch, names, timeoutSecs, pkg) {
  // --timeout is the case's limit (compilerRun and exeRun); the package's entry gives the rest.
  const args = [TBRUN, tree, "--tests", "--json", "--arch", arch];
  args.push(...packageTimeoutArgs(pkg, { skip: ["compilerRun", "exeRun"] }));
  args.push("--timeout", String(timeoutSecs), "--only", names.join(","));
  if (values.ide) args.push("--ide", values.ide);
  const r = spawnSync(process.execPath, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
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
