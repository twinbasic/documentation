// Times the screenshot runs two ways, turn about: each IDE reached over its DevTools port (`port`),
// and through the named pipe of a launcher program (`pipe`, shoot_docs's --pipe-launcher). Every
// run is `shoot_docs --drover --timing` (WIP.md, Lanes: a run whose result is a time is a `timing`
// job), staged, on the same setups.
//
//   node scripts/shot_ab.mjs --out <dir> --setups <a,b,...> --pipe-launcher <exe> [--rounds <n>] [--hook <module>]
//
// Round 1 runs port then pipe, round 2 pipe then port, and so on, so that neither way always has
// the machine as the other left it. Each run is `<side>-<round>` in <dir>: its stage, its Drover
// logs beside it (`.drover`), what it printed (`.log`) and, with --hook, the records of a timing
// hook (`.time`): the module is preloaded into every run (NODE_OPTIONS=--import) and given the
// folder in SHOT_TIME_OUT. runs.jsonl gets a line as each run ends; the summary at the end gives
// each side's wall times.
//
// TB_PIPE_CLIENT must name the pipe's client module, as shoot_docs's --pipe-launcher needs.
// Exits 0 when every run exited 0, 1 when any did not, 2 when the command line is refused or the
// tool crashes. Ctrl+C lets the run in progress end as Drover ends it, and starts no other.

import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { die, exitOnCrash, numberOption, parseCli, printHelpAndExit, withUsageError } from "../lib/cli.mjs";
import { REPO_ROOT } from "../lib/repo-paths.mjs";

exitOnCrash();

const USAGE = `usage: node scripts/shot_ab.mjs --out <dir> --setups <a,b,...> --pipe-launcher <exe> [--rounds <n>] [--hook <module>]

Takes the pictures of the named setups with shoot_docs --drover --timing, staged,
over the DevTools port and through the launcher's pipe, turn about: round 1 port
then pipe, round 2 pipe then port, and so on.

  --out <dir>            a new or empty folder for every run's stage, logs and
                         records, and runs.jsonl
  --setups <a,b,...>     the setups, by the names shoot_docs --list gives
  --pipe-launcher <exe>  the launcher program for the pipe runs; TB_PIPE_CLIENT
                         names its client module
  --rounds <n>           how many runs each way (default 3)
  --hook <module>        a timing hook preloaded into every run, its records in
                         <dir>/<side>-<round>.time (SHOT_TIME_OUT)

Exit codes: 0 every run exited 0, 1 a run did not, 2 the command line refused,
or a crash.`;

const cli = withUsageError(() =>
  parseCli(process.argv.slice(2), {
    options: {
      out: { type: "string" },
      setups: { type: "string" },
      "pipe-launcher": { type: "string" },
      rounds: { type: "string", default: "3" },
      hook: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
    stopAt: ["help"],
  }),
);
if (cli.stopped === "help") printHelpAndExit(USAGE);
const { values } = cli;
for (const name of ["out", "setups", "pipeLauncher"])
  if (!values[name]) die(2, `--${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)} is required`);
const rounds = numberOption(values.rounds, { option: "--rounds", integer: true, min: 1 });
const out = path.resolve(values.out);
const launcher = path.resolve(values.pipeLauncher);
if (!existsSync(launcher)) die(2, `--pipe-launcher: ${launcher} does not exist`);
if (!process.env.TB_PIPE_CLIENT) die(2, "TB_PIPE_CLIENT must name the pipe's client module");
const hook = values.hook ? path.resolve(values.hook) : null;
if (hook && !existsSync(hook)) die(2, `--hook: ${hook} does not exist`);
if (existsSync(out) && readdirSync(out).length) die(2, `--out: ${out} is not empty`);

const SHOOT = path.join(REPO_ROOT, "scripts", "shoot_docs.mjs");

// The pictures of the setups, from shoot_docs --list: --only is matched against a picture's path
// under docs, and the dark picture's path without .png selects its light one too.
const listed = spawnSync(process.execPath, [SHOOT, "--list"], {
  cwd: REPO_ROOT,
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
  maxBuffer: 64 << 20,
});
if (listed.status !== 0) die(2, `shoot_docs --list failed:\n${listed.stderr}`);
const pictures = JSON.parse(listed.stdout);
const setups = values.setups
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const known = new Set(pictures.map((p) => p.setup));
const unknown = setups.filter((s) => !known.has(s));
if (unknown.length) die(2, `--setups: no such setup: ${unknown.join(", ")}`);
const literal = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const outs = pictures.filter((p) => setups.includes(p.setup)).map((p) => literal(p.out.replace(/[.]png$/, "")));
const only = `^(${outs.join("|")})[.]`;

mkdirSync(out, { recursive: true });
const ledger = path.join(out, "runs.jsonl");
console.log(`${setups.length} setups, ${outs.length} pictures, ${rounds} rounds each way, in ${out}`);

let stopping = false;
process.on("SIGINT", () => {
  stopping = true;
  console.error("stopping: the run in progress ends as Drover ends it, and no other starts");
});

/** Runs one side's round; resolves to its line in runs.jsonl. */
function runOne(side, round) {
  const name = `${side}-${round}`;
  const args = [SHOOT, "--drover", "--timing", "--stage", path.join(out, name), "--only", only];
  if (side === "pipe") args.push("--pipe-launcher", launcher);
  const env = { ...process.env };
  if (hook) {
    const time = path.join(out, `${name}.time`);
    mkdirSync(time, { recursive: true });
    env.NODE_OPTIONS = `${env.NODE_OPTIONS ? `${env.NODE_OPTIONS} ` : ""}--import ${pathToFileURL(hook).href}`;
    env.SHOT_TIME_OUT = time;
  }
  const log = openSync(path.join(out, `${name}.log`), "w");
  const start = Date.now();
  console.log(`${name}: started`);
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, {
      cwd: REPO_ROOT,
      env,
      stdio: ["ignore", log, log],
      windowsHide: true,
    });
    const done = (code) => {
      closeSync(log);
      const line = { name, side, round, code, wallMs: Date.now() - start, start: new Date(start).toISOString() };
      appendFileSync(ledger, `${JSON.stringify(line)}\n`);
      console.log(`${name}: exit ${code}, ${(line.wallMs / 1000).toFixed(1)} s`);
      resolve(line);
    };
    child.on("error", (e) => {
      console.error(`${name}: ${e.message}`);
      done(null);
    });
    child.on("exit", (code) => done(code));
  });
}

const lines = [];
for (let round = 1; round <= rounds && !stopping; round++) {
  const order = round % 2 ? ["port", "pipe"] : ["pipe", "port"];
  for (const side of order) {
    if (stopping) break;
    lines.push(await runOne(side, round));
  }
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
for (const side of ["port", "pipe"]) {
  const walls = lines.filter((l) => l.side === side && l.code === 0).map((l) => l.wallMs / 1000);
  console.log(
    `${side}: ${walls.map((w) => w.toFixed(1)).join(", ") || "no run passed"}${walls.length ? ` s; median ${median(walls).toFixed(1)} s` : ""}`,
  );
}
process.exit(lines.every((l) => l.code === 0) && !stopping ? 0 : 1);
