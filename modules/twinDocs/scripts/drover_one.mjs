// Runs one command under Drover (WIP.md, Lanes), as a job of its own: for an ad-hoc probe that no
// tool's --drover covers. The job is named by the tool and its one unit by the command line, so that
// Warden's history has the command's own times (lib/drover-one.mjs, commandNames).
//
//     node scripts/drover_one.mjs [--limit <minutes>] [--wide [--jobs-option <opt>] [--jobs-default <n>] | --timing] -- <program> [<arg> ...]
//
// It prints what the command prints, and exits with the command's own exit code; 2 when Drover
// could not run it (no Lanes clone, a fault of the job or its Warden), or when it was stopped.
// A command still running after --limit minutes (LIMIT_MINUTES) is ended, with exit code 2.
// --wide is for a command that runs several IDEs at once: its option that says how many
// (--jobs-option, default --jobs) is set to at most the width Warden gives. --timing is for a
// command whose result is a time (WIP.md, Lanes): Warden's priority timing, with lanes held idle
// beside it. A `stop` line on standard input stops the
// job, as Drover's own does.
//
//     node scripts/drover_one.mjs --available
//
// prints --drover when a tool started now can run under Drover, and nothing when it cannot: there is
// no usable Lanes clone (lanesRefusal), or a Drover job is what started it. The wrappers addin-test.bat
// and ide-test.bat pass on what it prints.
//
// Started by Drover, the same script is the job's process: it runs the command it finds in
// DROVER_ONE_ARGS, in DROVER_ONE_CWD, with an empty standard input, and writes its exit code to the
// file DROVER_ONE_EXIT names. A program that is a .cmd or .bat is started through cmd.exe.

import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { die, exitOnCrash } from "../lib/cli.mjs";
import { engineRel } from "../lib/repo-paths.mjs";
import {
  ARGS_VARIABLE,
  CWD_VARIABLE,
  EXIT_VARIABLE,
  innerCommand,
  JOBS_VARIABLE,
  LIMIT_MINUTES,
  runUnderDrover,
} from "./lib/drover-one.mjs";
import { lanesRefusal } from "./lib/lanes.mjs";

const USAGE = `usage: node ${engineRel("scripts/drover_one.mjs")} [--limit <minutes>] [--wide [--jobs-option <opt>] [--jobs-default <n>] | --timing] -- <program> [<arg> ...]
       node ${engineRel("scripts/drover_one.mjs")} --available

Runs one command under Drover, as a job named by its tool, prints what it
prints and exits with its exit code (2 when Drover could not run it).

  --limit <minutes>      end the command when it has run this long, with exit
                         code 2 (default ${LIMIT_MINUTES})
  --wide                 the command runs several IDEs at once, and its --jobs is
                         set to at most the width Warden gives
  --timing               the command's result is a time, so it runs at Warden's
                         priority timing, with lanes held idle beside it, as a
                         job apart from its other runs
  --jobs-option <opt>    with --wide: the command's option for how many at once
                         (default --jobs)
  --jobs-default <n>     with --wide: its value when the command gives none
                         (default 1)
  --available            run nothing: print --drover when a tool can run under
                         Drover here, and nothing when it cannot
  -h, --help             print this text and exit`;

exitOnCrash();

if (process.env.DROVER_SPEC && process.env[ARGS_VARIABLE] !== undefined) {
  // The job's process: run the command, and pass its exit code back.
  const jobs = process.env[JOBS_VARIABLE] ? JSON.parse(process.env[JOBS_VARIABLE]) : undefined;
  const width = Number(process.env.DROVER_WIDTH);
  const [program, ...args] = innerCommand(JSON.parse(process.env[ARGS_VARIABLE]), { jobs, width });
  const child = spawn(program, args, {
    cwd: process.env[CWD_VARIABLE] || process.cwd(),
    stdio: ["ignore", "inherit", "inherit"],
    shell: /\.(cmd|bat)$/i.test(program),
    windowsHide: true,
  });
  child.on("error", (e) => {
    console.error(`${program} could not be started: ${e.message}`);
    process.exit(2);
  });
  child.on("close", (code) => {
    const own = code ?? 2;
    if (process.env[EXIT_VARIABLE]) writeFileSync(process.env[EXIT_VARIABLE], String(own), "utf8");
    process.exit(own);
  });
} else {
  const argv = process.argv.slice(2);
  const dash = argv.indexOf("--");
  const own = dash < 0 ? argv : argv.slice(0, dash);
  const command = dash < 0 ? [] : argv.slice(dash + 1);
  if (own.includes("-h") || own.includes("--help")) {
    console.log(USAGE);
    process.exit(0);
  }
  if (own.includes("--available")) {
    if (argv.length > 1) die(2, `--available takes nothing else\n${USAGE}`);
    if (!process.env.DROVER_SPEC && !lanesRefusal()) console.log("--drover");
    process.exit(0);
  }
  let wide = false;
  let timing = false;
  let limit = LIMIT_MINUTES;
  const jobs = { option: "--jobs", default: 1 };
  for (let i = 0; i < own.length; i++) {
    if (own[i] === "--wide") wide = true;
    else if (own[i] === "--timing") timing = true;
    else if (own[i] === "--limit" && i + 1 < own.length) limit = Number(own[++i]);
    else if (own[i] === "--jobs-option" && i + 1 < own.length) jobs.option = own[++i];
    else if (own[i] === "--jobs-default" && i + 1 < own.length) jobs.default = Number(own[++i]);
    else die(2, `unknown argument ${own[i]}\n${USAGE}`);
  }
  if (!command.length) die(2, `no command: give it after --\n${USAGE}`);
  if (!Number.isFinite(limit) || limit <= 0) die(2, `--limit takes a number of minutes above 0\n${USAGE}`);
  if (!Number.isInteger(jobs.default) || jobs.default < 1)
    die(2, `--jobs-default takes a whole number above 0\n${USAGE}`);
  if (wide && timing) die(2, `--wide and --timing exclude each other\n${USAGE}`);
  await runUnderDrover(command, wide ? { jobs, limit } : { timing, limit });
}
