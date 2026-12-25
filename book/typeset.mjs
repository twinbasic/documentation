// Makes the PDF book: reads the book.html a build wrote and writes the PDF with the
// typesetter in book/typeset/. No browser takes part. book.bat and the deploy workflow
// run it on docs/_site-pdf/book.html.
//
//   node book/typeset.mjs <book.html> -o <folder> [--volume <n>] [--sections <n>|<from>-<to>]
//                         [--jobs <n>] [--report <file.json>] [--drover]
//   node book/typeset.mjs <book.html> --list
//
//   -o, --output  the folder to write the book into, made where it is missing. The book is
//                 in volumes, each beginning at a title page that names its file; each is
//                 written as a PDF of its own, under that name (book.pdf where the title
//                 page names none). A link to a place in another volume opens that
//                 volume's file at the place, so the files are kept together.
//   --volume      set only this volume, counted from 1. Its links to the others are made
//                 all the same.
//   --sections    set only these sections, counted from 1 as --list shows them, in the
//                 volumes they are in. Links to places outside them in the same volume are
//                 left out.
//   --jobs        how many volumes are set at once, each in a process of its own: by
//                 default one for each processor, and never more than there are volumes
//                 to set. With 1 they are set one after another in this process. Under
//                 Drover, at most this many units of the job run at once.
//   --list        print the book's sections with their numbers, and set nothing
//   --report      write a JSON file of every problem, of each volume's file and pages, and
//                 of each section's pages
//   --drover      run under Drover, each volume a unit (below)
//
// Setting volumes at once, this process reads the book, checks it, and starts this script
// again for each volume with --volume and --result <file.json>, at most --jobs at a time.
// Each writes what it set into its result file: its pages, problems and sections, its
// links to other files and its named destinations. This process relays what each prints,
// and from the results checks the links between the volumes and writes the report, as it
// does when it sets them itself.
//
// Under Drover (--drover; WIP.md, Lanes) the run is the job jobs/typeset.job.json. This
// process reads and checks the book, then stands in for the run. Drover starts this script
// again, which finds the command line and the volumes to set in TYPESET_ARGS and
// TYPESET_UNITS and speaks Droverish: each volume is a unit, `volume-<n>`, which sets it in
// a process of its own as above, and a unit `check` after them all checks the links between
// the volumes, writes the report, prints the summary and writes the run's exit code to
// TYPESET_EXIT, which the stand-in exits with. Warden decides how many volumes are set at
// once, beside every other project's work.
//
// A picture the book names as SVG is drawn from its SVG (book/typeset/picture.mjs), and
// any other from its PNG: the tree build.bat makes names the SVGs.
//
// Exit codes: 0 the PDFs were written and the layout reported no problem; 1 the book holds
// something the reader has no rule for (nothing is written), or the layout reported
// problems (the PDFs are written all the same); 2 a refused command line, an input that
// cannot be read, a fault of Drover's run, or a crash.

import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { loadHighlightTheme } from "../builder/highlight-theme.mjs";
import { CliError, die, exitOnCrash, parseCli, printHelpAndExit, withUsageError } from "../lib/cli.mjs";
import { REPO_ROOT } from "../lib/repo-paths.mjs";
import { exitOf } from "../scripts/lib/drover-one.mjs";
import { droverNodeModule, lanesRefusal, relayRun, startDroverRun } from "../scripts/lib/lanes.mjs";
import { decodePng } from "../scripts/lib/png.mjs";
import { plainText } from "./typeset/blocks.mjs";
import { bookVolumes, typesetBook } from "./typeset/book.mjs";
import { Faces } from "./typeset/faces.mjs";
import { BookReadError, readBook } from "./typeset/read.mjs";

exitOnCrash();

const USAGE =
  "usage: node book/typeset.mjs <book.html> -o <folder> [--volume <n>] [--sections <n>|<from>-<to>] [--jobs <n>] [--report <file.json>] [--drover]\n" +
  "       node book/typeset.mjs <book.html> --list\n" +
  "       [-h, --help]";
const HELP = `${USAGE}

Makes the PDF book from the book.html a build wrote, with no browser. The book is in
volumes, each beginning at a title page that names its file, and each is written as a
PDF of its own. A link to a place in another volume opens that volume's file there.

  -o, --output <folder>       the folder to write the volumes into; made where it is missing
  --volume <n>                set only this volume, counted from 1
  --sections <n>|<from>-<to>  set only these sections, numbered as --list shows them
  --jobs <n>                  set this many volumes at once, each in a process of its own;
                              by default one for each processor, at most one for each volume
  --list                      print the book's sections with their numbers, and set nothing
  --report <file.json>        write every problem, each volume's pages and each section's
                              pages as JSON
  --drover                    run under Drover, as jobs/typeset.job.json (WIP.md, Lanes),
                              each volume a unit; book.bat passes it where a Lanes clone
                              is usable

Exit codes:
  0  the PDFs were written and the layout reported no problem, or the list was printed
  1  the book holds something the reader has no rule for, and nothing was written;
     or the layout reported problems, and the PDFs were written all the same
  2  the run could not start or end: a refused command line, an input that cannot
     be read, a fault of Drover's run, or a crash`;
const MAX_PROBLEMS = 40;
// The file of a volume whose title page names none.
const DEFAULT_FILE = "book.pdf";
const JOB_FILE = "typeset.job.json";
// Under Drover: the stand-in's command line, a JSON array; the volumes to set, a JSON array
// of { v, file }; and the file the check unit writes the run's exit code to.
const ARGS_VARIABLE = "TYPESET_ARGS";
const UNITS_VARIABLE = "TYPESET_UNITS";
const EXIT_VARIABLE = "TYPESET_EXIT";
const CHECK_UNIT = "check";
// A volume's unit is ended after this long, and the check unit after a minute.
const VOLUME_WALL_S = 900;

// Started by Drover from jobs/typeset.job.json, the process finds the stand-in's command line
// in TYPESET_ARGS.
const INNER = !!process.env.DROVER_SPEC && process.env[ARGS_VARIABLE] !== undefined;
const ARGV = INNER ? JSON.parse(process.env[ARGS_VARIABLE]) : process.argv.slice(2);

const usageError = (err) => `${err.message}\n${USAGE}`;
const cli = withUsageError(
  () => {
    const parsed = parseCli(ARGV, {
      options: {
        output: { type: "string", short: "o" },
        volume: { type: "string" },
        sections: { type: "string" },
        jobs: { type: "string" },
        report: { type: "string" },
        // What a volume set for a run that sets several at once writes for that run.
        result: { type: "string" },
        list: { type: "boolean" },
        drover: { type: "boolean" },
        help: { type: "boolean", short: "h" },
      },
      positionals: 1,
      stopAt: ["help"],
    });
    if (parsed.stopped === "help") return parsed;
    const { values } = parsed;
    if (!values.list && !values.output) throw new CliError("missing-value", "-o <folder> or --list is needed");
    if (values.volume && !/^[1-9]\d*$/.test(values.volume)) {
      throw new CliError("bad-value", `--volume expects a volume's number, counted from 1, got: ${values.volume}`);
    }
    if (values.sections && !/^\d+(?:-\d+)?$/.test(values.sections)) {
      throw new CliError(
        "bad-value",
        `--sections expects a section's number or a range of them, as 12 or 12-40, got: ${values.sections}`,
      );
    }
    if (values.jobs && !/^[1-9]\d*$/.test(values.jobs)) {
      throw new CliError("bad-value", `--jobs expects how many at once, from 1, got: ${values.jobs}`);
    }
    if (values.result && !values.volume) throw new CliError("bad-value", "--result is for one volume: give --volume");
    return parsed;
  },
  { format: usageError },
);
if (cli.stopped === "help") printHelpAndExit(HELP);

const input = cli.positionals[0];
const { output, report: reportFile, result: resultFile, list } = cli.values;
const range = cli.values.sections ? /^(\d+)(?:-(\d+))?$/.exec(cli.values.sections) : null;
const only = cli.values.volume ? Number(cli.values.volume) : null;
const asked = cli.values.jobs ? Number(cli.values.jobs) : availableParallelism();

const started = performance.now();
let read = started;
let book = null;
let volumes = [];
let jobs = 1;

if (INNER) {
  await serveUnits(JSON.parse(process.env[UNITS_VARIABLE]));
} else {
  let html;
  try {
    html = readFileSync(input, "utf8");
  } catch (e) {
    die(2, `typeset: cannot read ${input}: ${e.message}\n  Run build.bat first: it writes docs/_site-pdf/book.html.`);
  }
  try {
    book = readBook(html);
  } catch (e) {
    if (!(e instanceof BookReadError)) throw e;
    die(1, e.message);
  }
  html = null;
  read = performance.now();
  volumes = bookVolumes(book).map((v) => ({ ...v, file: v.file ?? DEFAULT_FILE }));
  if (only && only > volumes.length) die(2, `typeset: --volume ${only}, and the book has ${volumes.length}`);
  const files = new Set(volumes.map((v) => v.file.toLowerCase()));
  if (files.size < volumes.length) die(1, "typeset: two volumes of the book name the same file");

  if (list) {
    book.sections.forEach((s, i) => {
      const name = s.type === "page" ? s.running : plainText(s.type === "title-page" ? s.title : s.title.inlines);
      const volume = s.type === "title-page" ? `  (${s.file ?? DEFAULT_FILE})` : "";
      console.log(`${String(i + 1).padStart(5)}  ${s.type.padEnd(16)} ${name}${volume}`);
    });
    process.exit(0);
  }

  // The volumes to set, each with the sections of it to set, counted from 1.
  const todo = [];
  volumes.forEach((volume, v) => {
    if (only && only !== v + 1) return;
    const from = Math.max(volume.from, range ? Number(range[1]) : 1);
    const to = Math.min(volume.to, range ? Number(range[2] ?? range[1]) : volume.to);
    if (from <= to) todo.push({ v, volume, from, to });
  });
  if (todo.length === 0) die(2, "typeset: the sections asked for are in no volume asked for");
  if (cli.values.drover) await standIn(todo);
  jobs = Math.min(todo.length, asked);
  mkdirSync(output, { recursive: true });

  // What each volume set gives: its number and file, its pages, problems and sections, the
  // ids its links to other files go to, and the names of its own destinations.
  const written = jobs > 1 ? await setApart(todo) : await setHere(todo);
  // A volume set for a run that sets several at once: its result goes to that run.
  if (resultFile) {
    const [w] = written;
    writeFileSync(resultFile, JSON.stringify({ ...w, named: [...w.named] }));
    process.exit(0);
  }
  const { code, out, err } = conclude(written);
  for (const line of out) console.log(line);
  for (const line of err) console.error(line);
  process.exit(code);
}

// Sets the volumes one after another, in this process.
async function setHere(todo) {
  // The volume a section is in, counted from 0, by its number counted from 0.
  const volumeOf = (at) => volumes.findIndex((v) => at + 1 >= v.from && at + 1 <= v.to);
  const theme = await loadHighlightTheme();
  // A picture's address in the book is relative to book.html.
  const root = dirname(input);
  const faces = new Faces();
  const out = [];
  for (const { v, volume, from, to } of todo) {
    const whole = from === volume.from && to === volume.to;
    const setAt = performance.now();
    const result = typesetBook(book, {
      lightPalette: theme.lightPalette,
      pixels: (src) => decodePng(readFileSync(join(root, decodeURIComponent(src)))),
      svg: (src) => readFileSync(join(root, decodeURIComponent(src)), "utf8"),
      sections: whole && volumes.length === 1 ? null : { from, to },
      partial: !whole,
      elsewhere: (id) => {
        const at = book.ids.get(id);
        const other = at == null ? -1 : volumeOf(at);
        return other >= 0 && other !== v ? volumes[other].file : null;
      },
      title: volume.title,
      faces,
    });
    const path = join(output, volume.file);
    writeFileSync(path, result.bytes);
    const label = volumes.length > 1 ? `${volume.file}: ` : "";
    out.push({
      volume: v + 1,
      file: volume.file,
      pages: result.pageCount,
      problems: result.problems.map((p) => label + p),
      sections: result.sections.map((s) => ({ ...s, volume: v + 1 })),
      remote: result.remote,
      named: result.named,
    });
    console.log(
      `wrote ${path}: ${result.pageCount} pages from ${result.sections.length} sections, ` +
        `${(result.bytes.length / 1e6).toFixed(2)} MB; set in ${((performance.now() - setAt) / 1000).toFixed(1)} s`,
    );
  }
  return out;
}

// Sets volume `v` (counted from 0) in a process of its own: this script again, writing what
// it set to a file in `folder`. What it prints goes to `print` and `printErr` as it comes.
// Resolves to its result, or to null with a line on `printErr` when it ends without one.
function setVolume(v, folder, { print, printErr, env = process.env }) {
  return new Promise((done) => {
    const result = join(folder, `volume-${v + 1}.json`);
    const args = [process.argv[1], input, "-o", output, "--volume", String(v + 1), "--result", result];
    if (cli.values.sections) args.push("--sections", cli.values.sections);
    const child = spawn(process.execPath, args, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true, env });
    createInterface({ input: child.stdout }).on("line", print);
    createInterface({ input: child.stderr }).on("line", printErr);
    child.on("error", (e) => {
      printErr(`typeset: volume ${v + 1} could not be started: ${e.message}`);
      done(null);
    });
    child.on("close", (code) => {
      try {
        const w = JSON.parse(readFileSync(result, "utf8"));
        done({ ...w, named: new Set(w.named) });
      } catch {
        printErr(`typeset: volume ${v + 1} ended (exit code ${code}) without its result`);
        done(null);
      }
    });
  });
}

// Sets the volumes in processes of their own, `jobs` at a time. A volume whose process ends
// without its result ends the run with 2 once the others are done.
async function setApart(todo) {
  book = null; // each process reads the book itself; this one needs it no more
  const folder = mkdtempSync(join(tmpdir(), "tb-typeset-"));
  const out = [];
  let failed = false;
  const queue = [...todo];
  const print = (line) => console.log(line);
  const printErr = (line) => console.error(line);
  const lane = async () => {
    while (queue.length) {
      const w = await setVolume(queue.shift().v, folder, { print, printErr });
      if (w) out.push(w);
      else failed = true;
    }
  };
  try {
    await Promise.all(Array.from({ length: jobs }, lane));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  if (failed) die(2, "typeset: a volume was not set");
  return out.sort((a, b) => a.volume - b.volume);
}

// Checks the links between the volumes and writes the report: what every run does once its
// volumes are set, wherever they were set. Gives the exit code, and the lines of the summary
// and of the problems.
function conclude(written) {
  const problems = written.flatMap((w) => w.problems);
  const pageCount = written.reduce((n, w) => n + w.pages, 0);
  // Where every volume was set whole, each link to another file must find its destination there.
  if (!only && !range && written.length > 1) {
    const namedIn = new Map(written.map((w) => [w.file, w.named]));
    for (const w of written) {
      for (const { id, file } of w.remote) {
        if (!namedIn.get(file)?.has(id))
          problems.push(`${w.file}: a link goes to "#${id}" in ${file}, which has no such destination`);
      }
    }
  }

  if (reportFile) {
    const report = {
      pages: pageCount,
      volumes: written.map(({ volume, file, pages }) => ({ volume, file, pages })),
      problems,
      sections: written.flatMap((w) => w.sections),
    };
    writeFileSync(reportFile, `${JSON.stringify(report, null, 1)}\n`);
  }

  const out = [
    `${written.length > 1 ? `${pageCount} pages in ${written.length} volumes; ` : ""}` +
      (INNER ? "" : `read in ${((read - started) / 1000).toFixed(1)} s, `) +
      `all in ${((performance.now() - started) / 1000).toFixed(1)} s` +
      `${jobs > 1 ? `, ${jobs} at once` : ""}`,
  ];
  const err = [];
  if (problems.length) {
    const counts = new Map();
    for (const p of problems) counts.set(p, (counts.get(p) ?? 0) + 1);
    const shown = [...counts].slice(0, MAX_PROBLEMS);
    err.push("", `${problems.length} problems:`);
    for (const [problem, n] of shown) err.push(`  ${problem}${n > 1 ? `  (${n} times)` : ""}`);
    if (counts.size > shown.length) err.push(`  ... and ${counts.size - shown.length} more kinds`);
    if (!reportFile) err.push("  --report <file.json> writes them all.");
  }
  return { code: problems.length ? 1 : 0, out, err };
}

// --drover: stands in for the run of jobs/typeset.job.json, relays what it prints, and exits
// with the code its check unit wrote, or 2 for a fault of the run. Without a usable Lanes
// clone it is refused (exit 2), so a caller that may have none asks drover_one.mjs --available.
// The paths go to the job whole, since it runs in the repository's root.
async function standIn(todo) {
  const refusal = lanesRefusal();
  if (refusal) die(2, `--drover: ${refusal}`);
  const args = [resolve(input), "-o", resolve(output)];
  if (reportFile) args.push("--report", resolve(reportFile));
  if (cli.values.sections) args.push("--sections", cli.values.sections);
  if (cli.values.volume) args.push("--volume", cli.values.volume);
  if (cli.values.jobs) args.push("--jobs", cli.values.jobs);
  const logs = join(tmpdir(), "tb-typeset-drover", `${process.pid}-${Date.now()}`);
  mkdirSync(logs, { recursive: true });
  const exitFile = join(logs, "exit-code");
  console.log(`under Drover: jobs/${JOB_FILE}, its logs and result.json in ${logs}`);
  process.on("SIGINT", () => console.error("Drover ends the job; waiting for it"));
  let child;
  try {
    child = startDroverRun({
      job: join(REPO_ROOT, "jobs", JOB_FILE),
      logs,
      env: {
        [ARGS_VARIABLE]: JSON.stringify(args),
        [UNITS_VARIABLE]: JSON.stringify(todo.map(({ v, volume }) => ({ v, file: volume.file }))),
        [EXIT_VARIABLE]: exitFile,
      },
    });
  } catch (e) {
    die(2, e.message);
  }
  child.on("error", (e) => die(2, `Drover could not be started: ${e.message}`));
  const code = await relayRun(child, {
    print: (line) => console.log(line),
    printErr: (line) => console.error(line),
    stdin: process.stdin,
  });
  let own = null;
  try {
    own = Number(readFileSync(exitFile, "utf8").trim());
    if (!Number.isInteger(own)) own = null;
  } catch {
    // the check unit never ran, or its code was not written
  }
  if (own === null) console.error(`the run's exit code was not written (Drover's exit code ${code}); logs in ${logs}`);
  process.exit(exitOf(code, own));
}

// Started by Drover: serves a unit for each volume, which sets it in a process of its own,
// and the unit `check` after them, which concludes the run and writes its exit code.
async function serveUnits(todo) {
  jobs = Math.min(todo.length, asked);
  const folder = mkdtempSync(join(tmpdir(), "tb-typeset-"));
  // A volume's process gets none of the variables that say Drover started it: it would
  // otherwise take itself for this process.
  const env = { ...process.env };
  for (const name of [ARGS_VARIABLE, UNITS_VARIABLE, EXIT_VARIABLE]) delete env[name];
  for (const name of Object.keys(env)) if (name.startsWith("DROVER_")) delete env[name];
  const written = new Map();
  const writeExit = (code) => writeFileSync(process.env[EXIT_VARIABLE], String(code));
  const units = [
    ...todo.map(({ v }) => ({ name: `volume-${v + 1}`, wall: VOLUME_WALL_S })),
    { name: CHECK_UNIT, after: "all", wall: 60 },
  ];
  const { serve } = await import(pathToFileURL(droverNodeModule()).href);
  try {
    process.exitCode = await serve(
      units,
      async (name, unit) => {
        if (name === CHECK_UNIT) {
          if (written.size < todo.length) {
            writeExit(2);
            return ["error", `${todo.length - written.size} of the volumes were not set`];
          }
          const { code, out, err } = conclude([...written.values()].sort((a, b) => a.volume - b.volume));
          for (const line of [...out, ...err]) unit.log(`${line}\n`);
          writeExit(code);
          return code ? ["fail", "the layout reported problems"] : "pass";
        }
        const { v } = todo.find((t) => `volume-${t.v + 1}` === name) ?? {};
        if (v === undefined) return ["error", `no volume is named ${name}`];
        const log = (line) => unit.log(`${line}\n`);
        const w = await setVolume(v, folder, { print: log, printErr: log, env });
        if (!w) return ["error", "the volume was not set"];
        written.set(v, w);
        return w.problems.length ? ["fail", `${w.problems.length} problems`] : "pass";
      },
      { slots: jobs },
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
