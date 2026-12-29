// Builds the programs of the Windows service check, and runs the checks that need no
// administrator rights. run.mjs, started as administrator, runs the rest. See README.md.
//
//   node test/services/build.mjs [--dir <folder>] [--ide <twinBASIC.exe>]
import { spawnSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { exitOnCrash, parseCli, printHelpAndExit, withUsageError } from "../../modules/twinDocs/lib/cli.mjs";
import { buildNumber, findIde } from "../../scripts/lib/tb-install.mjs";
import { packTree, unpackProject } from "../../scripts/lib/tb-project.mjs";
import { DEFAULT_DIR, EXES, Report, runExe } from "./lib.mjs";

const USAGE = `usage: node test/services/build.mjs [--dir <folder>] [--ide <twinBASIC.exe>] [-h, --help]

Builds the programs of the Windows service check into <folder>\\bin: the tutorial's
service, from the fences of docs/Tutorials/Services/First-Service.md; Samples 21 and 22,
each with switches to install and remove its services; and a service that raises an error.
Then runs the checks that need no administrator rights, and writes them to
<folder>\\unelevated.json. Start run.mjs as administrator after it.

  --dir <folder>  where to build (default ${DEFAULT_DIR}); emptied first
  --ide <path>    twinBASIC.exe (default $TB_IDE, else the newest on the Desktop)
  -h, --help      print this text and exit

Exit codes:
  0  everything built, and every check passed
  1  a check failed
  2  the command line was refused, or something could not be built`;

exitOnCrash();
const { values } = withUsageError(
  () =>
    parseCli(process.argv.slice(2), {
      options: { dir: { type: "string" }, ide: { type: "string" }, help: { type: "boolean", short: "h" } },
      stopAt: ["help"],
    }),
  { format: (err) => `${err.message}\n${USAGE}` },
);
if (values.help) printHelpAndExit(USAGE);

const here = import.meta.dirname;
const repo = path.resolve(here, "..", "..");
const dir = path.resolve(values.dir ?? DEFAULT_DIR);
const ide = findIde(values.ide);
if (!ide || !existsSync(ide)) {
  console.error("build.mjs: no twinBASIC IDE: pass --ide, or set TB_IDE");
  process.exit(2);
}
const projects = path.join(path.dirname(ide), "projects");
const ideArgs = values.ide ? ["--ide", values.ide] : [];

function fail(message) {
  console.error(`build.mjs: ${message}`);
  process.exit(2);
}

// The one folder of the IDE's projects whose name starts "Sample <n>.".
function sampleProject(n) {
  const name = readdirSync(projects).find((d) => new RegExp(`^Sample ${n}\\.\\s`).test(d));
  if (!name) fail(`no Sample ${n} in ${projects}`);
  return path.join(projects, name, "projectName.twinproj");
}

// The tutorial's files, from the page's fences marked projname=first-service: each fence
// is one file, named after the Module or Class it declares.
function tutorialFiles() {
  const page = readFileSync(path.join(repo, "docs", "Tutorials", "Services", "First-Service.md"), "utf8");
  const files = {};
  for (const m of page.matchAll(/^```tb ([^\n]*)\n([\s\S]*?)^```$/gm)) {
    if (!/\bprojname=first-service\b/.test(m[1])) continue;
    const name = /^(?:Module|Class)\s+(\w+)/m.exec(m[2])?.[1];
    if (!name) fail(`a first-service fence declares no Module or Class:\n${m[2].slice(0, 200)}`);
    files[`${name}.twin`] = m[2];
  }
  for (const want of ["Startup.twin", "Heartbeat.twin", "HeartbeatService.twin"]) {
    if (!files[want]) fail(`First-Service.md has no first-service fence for ${want}`);
  }
  return files;
}

// A tree for a project of the kit: Sample 21's settings and package reference, with the
// project's own name, and only the given sources. Sample 21's manifest, which asks for
// administrator rights, is left out, so that build.mjs can start the program unelevated.
function treeFrom(base, name, sources) {
  const tree = path.join(dir, "src", name);
  rmSync(tree, { recursive: true, force: true });
  cpSync(base, tree, { recursive: true });
  rmSync(path.join(tree, "Sources"), { recursive: true, force: true });
  rmSync(path.join(tree, "Resources", "MANIFEST"), { recursive: true, force: true });
  mkdirSync(path.join(tree, "Sources"), { recursive: true });
  for (const [file, text] of Object.entries(sources)) writeFileSync(path.join(tree, "Sources", file), text, "utf8");
  const settingsFile = path.join(tree, "Settings");
  const settings = JSON.parse(readFileSync(settingsFile, "utf8"));
  Object.assign(settings, { "project.name": name, "project.appTitle": name, "project.description": name });
  writeFileSync(settingsFile, JSON.stringify(settings, null, "\t"), "utf8");
  return tree;
}

// A sample's own tree, with its Startup.twin replaced by the kit's.
function sampleTree(n, name) {
  const tree = path.join(dir, "src", name);
  rmSync(tree, { recursive: true, force: true });
  unpackProject(sampleProject(n), tree);
  copyFileSync(path.join(here, "src", `sample${n}`, "Startup.twin"), path.join(tree, "Sources", "Startup.twin"));
  return tree;
}

const srcFiles = (sub) =>
  Object.fromEntries(
    readdirSync(path.join(here, "src", sub)).map((f) => [f, readFileSync(path.join(here, "src", sub, f), "utf8")]),
  );

// Packs a tree and builds it with tbbuild --build, then copies the exe to <dir>\bin.
function build(tree, exeName) {
  const project = path.join(dir, "projects", `${path.basename(tree)}.twinproj`);
  mkdirSync(path.dirname(project), { recursive: true });
  packTree(project, tree);
  const log = path.join(dir, "logs", `tbbuild-${path.basename(tree)}.log`);
  mkdirSync(path.dirname(log), { recursive: true });
  console.log(`building ${path.basename(tree)}...`);
  const r = spawnSync(process.execPath, [path.join(repo, "scripts", "tbbuild.mjs"), project, "--build", ...ideArgs], {
    cwd: repo,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  const text = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  writeFileSync(log, text, "utf8");
  const built = /^built: (.+)$/m.exec(text)?.[1]?.trim();
  if (r.status !== 0 || !built) fail(`${path.basename(tree)} did not build (exit ${r.status}); see ${log}`);
  const exe = path.join(dir, "bin", exeName);
  mkdirSync(path.dirname(exe), { recursive: true });
  copyFileSync(built, exe);
  return exe;
}

rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
console.log(`IDE: ${ide} (BETA ${buildNumber(ide)})\nfolder: ${dir}`);

const s21 = sampleTree(21, "Sample21");
const s22 = sampleTree(22, "Sample22");
const tutorial = tutorialFiles();
const first = treeFrom(s21, "FirstService", tutorial);
const errorProbe = treeFrom(s21, "ErrorProbe", srcFiles("error-probe"));
const ideProbe = treeFrom(s21, "IdeProbe", { ...tutorial, ...srcFiles("ide-probe") });

const exes = {
  first: build(first, EXES.first),
  sample21: build(s21, EXES.sample21),
  sample22: build(s22, EXES.sample22),
  errorProbe: build(errorProbe, EXES.errorProbe),
};
writeFileSync(
  path.join(dir, "manifest.json"),
  `${JSON.stringify({ beta: buildNumber(ide), exes }, null, 2)}\n`,
  "utf8",
);

// The checks that need no administrator rights.
const report = new Report(path.join(dir, "unelevated.json"));
const FIRST = "Tutorials/Services/First-Service.md";
const DEBUG = "Tutorials/Services/Debugging.md";

const usage = await runExe(exes.first);
report.add(
  "first.no-switch",
  FIRST,
  "started with no switch outside the IDE, the program shows how to use it",
  usage.dialogs.some((d) => /-install/.test(d.text) && /-uninstall/.test(d.text)),
  usage,
);

const install = await runExe(exes.first, "-install");
report.add(
  "first.install-unelevated",
  FIRST,
  "-install without administrator rights fails with InstallAll's error 5",
  install.dialogs.some((d) => /Unable to open the Service manager/.test(d.text)),
  install,
);

const dispatcher = await runExe(exes.first, "-service");
report.add(
  "first.service-by-hand",
  DEBUG,
  "-service started by a person fails: RunServiceDispatcher raises error 5 with error code 1063",
  dispatcher.dialogs.some((d) => /Unable to start the service dispatcher, error code 1063/.test(d.text)),
  dispatcher,
);

// The tutorial's code in the IDE, through tbrun.
console.log("running the IDE probe...");
const probe = spawnSync(process.execPath, [path.join(repo, "scripts", "tbrun.mjs"), ideProbe, ...ideArgs], {
  cwd: repo,
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
});
const probeText = `${probe.stdout ?? ""}${probe.stderr ?? ""}`;
writeFileSync(path.join(dir, "logs", "tbrun-IdeProbe.log"), probeText, "utf8");
const keys = {};
for (const m of probeText.matchAll(/^([a-z.]+): (.*)$/gm)) (keys[m[1]] ??= []).push(m[2].trim());
const one = (k) => keys[k]?.[0];
report.add("ide.isinide", FIRST, "App.IsInIDE is True in the IDE", one("isinide") === "True", keys.isinide);
report.add(
  "ide.app-path",
  FIRST,
  "in the IDE, App.Path is the folder of the .twinproj file (tbrun's staged project)",
  null,
  keys["app.path"],
);
report.add(
  "ide.dowork",
  FIRST,
  "DoWork runs in the IDE without the SCM, and writes started, a beat and stopped",
  one("dowork.error") === "0" &&
    JSON.stringify(keys["dowork.log"]) === JSON.stringify(["started", "beat 1", "stopped"]),
  { error: keys["dowork.error"], log: keys["dowork.log"] },
);
report.add(
  "ide.reportstatus",
  DEBUG,
  "ReportStatus outside a running service raises error 5, Can't update the service state until the service has started",
  /^5 Can't update the service state until the service has started/.test(one("reportstatus.error") ?? ""),
  keys["reportstatus.error"],
);
report.add(
  "ide.dispatcher",
  DEBUG,
  "RunServiceDispatcher in the IDE raises error 5 with error code 1063",
  /^5 Unable to start the service dispatcher, error code 1063/.test(one("dispatcher.error") ?? ""),
  keys["dispatcher.error"],
);

console.log(`\nbuilt into ${path.join(dir, "bin")}`);
console.log("Now start a command prompt as administrator, change to this repository's folder, and run:");
console.log(`  node test\\services\\run.mjs --dir "${dir}"`);
if (report.failed.length) {
  console.log(`\n${report.failed.length} check(s) failed: ${report.failed.map((c) => c.id).join(", ")}`);
  process.exit(1);
}
