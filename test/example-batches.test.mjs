// Runs check_examples.mjs's probes: the fence classifier, the markup, the
// batching, the splitting and crash isolation, the canaries and the report.
// Also runs vb6run.mjs's probes (scripts/lib/vb6.mjs): the Debug.Print rewrite,
// the generated modules, the reading of VB6's make log and the Windows-1252
// encoding. vb6run.mjs is the run side of the same samples, built in VB6, and
// shares check_run's fence reader and output comparison with check_examples.mjs.
// Also tests the TWINSERV package cache (scripts/lib/twinserv-cache.mjs) that
// check_examples takes a template's embedded packages from, and the local tree that
// package_tests --package-from takes in its place (scripts/lib/local-package.mjs).
//
// check_examples.mjs runs its probes before every run, but that needs a twinBASIC
// install to be worth starting, so it runs only by hand. The probes need no
// IDE -- crash isolation is driven through a fake lane -- and the VB6 ones need
// no VB6, so they run here too, where CI runs them.
//
// Runs with a bare `node --test test/example-batches.test.mjs`: no tree, no build.

import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { REPO_ROOT } from "../modules/twinDocs/lib/repo-paths.mjs";
import { PassThrough } from "node:stream";
import { test } from "node:test";
import { runProbes, TEMPLATE_ARCH, TEMPLATE_BASE } from "../scripts/lib/example-batches.mjs";
import {
  HarnessError,
  harnessProblems,
  OVERRIDES,
  optionSeconds,
  packageTimeoutArgs,
  readHarness,
  timeoutMs,
} from "../scripts/lib/harness-settings.mjs";
import {
  BUILD_FAILED,
  compileOutcome,
  LLVM_REFUSAL,
  linkedLog,
  orderSameNamedFiles,
  unlistedRows,
  waitForCompile,
} from "../scripts/lib/tb-ide.mjs";
import { waitRecordLines } from "../scripts/lib/tb-wait-record.mjs";
import { watchCompiles } from "../scripts/lib/tb-wire.mjs";
import { buildTimeoutMessage, checkCapture } from "../scripts/lib/tb-run.mjs";
import { reproAnswersBoxes, reproProblem, vb6Probes } from "../scripts/lib/vb6.mjs";
import { embeddedFolders, settingsVersion, stageLocalPackage } from "../scripts/lib/local-package.mjs";
import { APPLIES as BUG_REPRO_APPLIES, droverJobs, filedItem } from "../scripts/lib/bug-repro-cli.mjs";
import {
  commandJob,
  commandNames,
  exitOf as droverOneExit,
  innerCommand,
  LIMIT_MINUTES,
} from "../modules/twinDocs/scripts/lib/drover-one.mjs";
import { laneUnits, SETTINGS_RESOURCE } from "../scripts/lib/lane-runner.mjs";
import { relayRun } from "../modules/twinDocs/scripts/lib/lanes.mjs";
import { exitOf as packageTestsExit, fileSafe } from "../scripts/lib/package-tests-drover.mjs";
import {
  cachePaths,
  ensurePackage,
  treeComplete,
  treeFiles,
  twinservCacheDir,
} from "../scripts/lib/twinserv-cache.mjs";

test("check_examples' probes pass", async () => {
  const said = [];
  const passed = await runProbes((...a) => said.push(a.join(" ")));
  assert.ok(passed, said.join("\n"));
});

// What a build's log says, as compileProject reads it for check_examples: a line
// that matches BUILD_FAILED is a failed build (exit 5, isolated and reported
// against its samples), not a harness failure.
test("the failure lines of a build and a run are read as a failed build", () => {
  for (const line of [
    "[LINKER] FAILED to create output file",
    "[BUILD] failed",
    "[LINKER] compilation (codegen) error detected in 'Startup.Main' at line #3",
    "LLVM compilation error in 'StaticRegex.AppendStr': a feature used in your code is not yet supported with the LLVM compiler.",
    "[LLVM] codegen error occurred when compiling 'Bitmap.New': Call parameter type does not match function signature!",
  ]) {
    assert.ok(BUILD_FAILED.test(line), line);
  }
  for (const line of [
    "[BUILD] Starting...",
    "[LINKER] SUCCESS created output file 'C:\\x.exe'",
    "[LLVM] cache ready",
  ]) {
    assert.ok(!BUILD_FAILED.test(line), line);
  }
  // The BETA 1010 run: the build succeeds, the run starts, and the codegen error stops it.
  const captured = [
    "[BUILD] Starting...",
    "[LINKER] SUCCESS created output file 'C:\\x.exe'",
    "[BUILD] Executing 'P.tbxRun.tbxRunAll'...",
    "[LLVM] codegen error occurred when compiling 'Bitmap.New': Call parameter type does not match function signature!",
  ];
  assert.equal(checkCapture(captured, []).buildFailed, captured[3]);
});

// test/harness.md: an LLVM refusal fails the build wherever it is printed, with or
// without [LLVM], before the link line or after Executing, an exe linked or not.
test("an LLVM refusal is a failed build wherever it is", () => {
  const refusals = [
    "LLVM compilation error in 'StaticRegex.AppendStr': a feature used in your code is not yet supported with the LLVM compiler.",
    "[LLVM] LLVM compilation error in 'StaticRegex.AppendStr': a feature used in your code is not yet supported.",
    "[LLVM] codegen error occurred when compiling 'Bitmap.New': Call parameter type does not match function signature!",
    "codegen error occurred when compiling 'Img.New': Call parameter type does not match function signature!",
  ];
  for (const line of refusals) {
    assert.ok(LLVM_REFUSAL.test(line), line);
    assert.ok(BUILD_FAILED.test(line), line);
  }
  assert.ok(!LLVM_REFUSAL.test("[BUILD] failed"));
  assert.ok(!LLVM_REFUSAL.test("note: LLVM compilation error in 'X' quoted"));
  const linked = ["[BUILD] Starting...", "[LINKER] SUCCESS created output file 'C:\\x.exe'"];
  const executing = "[BUILD] Executing 'P.tbxRun.tbxRunAll'...";
  // Erased by the run's Debug.Cls, before the link line: the build's own lines.
  const before = ["[BUILD] Starting...", refusals[3], linked[1], executing];
  assert.equal(checkCapture(["the run's output"], before).lost, refusals[3]);
  // Erased after Executing, as BETA 1010 prints tbRegExp's.
  const after = [...linked, executing, refusals[0]];
  assert.equal(checkCapture(["the run's output"], after).lost, refusals[0]);
  // A build log with no refusal, and a clean run, is not a failure.
  const clean = checkCapture(["the run's output"], [...linked, executing]);
  assert.equal(clean.lost, undefined);
  assert.equal(clean.buildFailed, undefined);
  // A build-timeout capture says so as a timeout; any other ending says nothing.
  assert.match(buildTimeoutMessage({ ended: "build-timeout", limitMs: 1500 }), /^timeout: .* within 1\.5 s /);
  assert.equal(buildTimeoutMessage({ ended: "run-timeout", limitMs: 60000 }), undefined);
});

// buildProject follows a [RunAfterBuild] run's compile after the link (linkedLog): the
// BETA 1010 tbRegExp log, where LLVM refuses only after Executing, fails the build.
// orderSameNamedFiles (tb-ide.mjs): files of one base name in the order of their full names, every other row
// as the panel had it. WinReg embeds WinDevLib twice, so two files are named wdAPIComCtl.twin.
test("rows of files that share a base name are ordered by full name", () => {
  const top = "twinbasic:/P/Packages/WinDevLib/Sources/wdAPIComCtl.twin";
  const nested = "twinbasic:/P/Packages/WinReg/Packages/WinDevLib/Sources/wdAPIComCtl.twin";
  const row = (file, line, text = "TB0003 x") => `{ERROR} ${file} [${line},1]: ${text}`;
  const a = row("twinbasic:/P/Sources/a.twin", 1);
  const z = row("twinbasic:/P/Sources/z.twin", 2);
  const panel = [a, row(nested, 5), row(nested, 9), row(top, 5), row(top, 7), z];
  assert.deepEqual(orderSameNamedFiles(panel), [a, row(top, 5), row(top, 7), row(nested, 5), row(nested, 9), z]);
  // Either arrival order gives the same rows.
  assert.deepEqual(
    orderSameNamedFiles([a, row(top, 5), row(top, 7), row(nested, 5), row(nested, 9), z]),
    orderSameNamedFiles(panel),
  );
  // Files of different names keep the panel's order, even out of name order; so does a name that comes back
  // after another file, and a row of another shape.
  const other = "Some row the IDE's copy helper wrote";
  const kept = [z, a, row(nested, 1), z, row(top, 1), other, a];
  assert.deepEqual(orderSameNamedFiles(kept), kept);
  assert.deepEqual(orderSameNamedFiles([]), []);
});

// waitForCompile's early ending (tb-ide.mjs), on Generics' compile project as BETA 1042 compiles it: three listed
// sources, a compile that also publishes the embedded package's Tuple.twin (4 errors), and WinDevLib's rows, which
// it published at load and not again. The page shows 15 rows. A fake connection plays the page and its traffic.
function genericsPage() {
  const handlers = [];
  const c = { on: (f) => handlers.push(f) };
  const emit = (m) => {
    for (const f of handlers) f(m);
  };
  const frame = (o) =>
    emit({
      method: "Network.webSocketFrameReceived",
      params: { requestId: "lang", response: { opcode: 1, payloadData: JSON.stringify(o) } },
    });
  const publish = (uri, errors) =>
    frame({
      method: "textDocument/publishDiagnostics",
      params: { uri, errorCount: errors, warningCount: 0, hintCount: 0, infoCount: 0 },
    });
  c.wire = watchCompiles(c);
  emit({ method: "Network.webSocketCreated", params: { requestId: "lang", url: "ws://127.0.0.1/language" } });
  const P = "/GenericsTests";
  const src = ["CompileTests", "PackageTests", "TbRun"].map((n) => `twinbasic:${P}/Sources/${n}.twin`);
  const tuple = `twinbasic:${P}/Packages/Generics/Sources/Tuple.twin`;
  const wdl = `${P}/Packages/Generics/Packages/WinDevLibImpl/Packages/WinDevLib/Sources/wdGDIP.twin`;
  const row = (file, n) => `{ERROR} ${file} [${n},1]: <span>TB0000</span>x`;
  const rows = [
    ...[1, 2, 3, 4, 5].map((n) => row(`${P}/Sources/CompileTests.twin`, n)),
    ...[1, 2, 3, 4].map((n) => row(tuple.replace(/^twinbasic:/, ""), n)),
    ...[1, 2, 3, 4, 5, 6].map((n) => row(wdl, n)),
  ];
  return { c, frame, publish, src, tuple, rows };
}

test("the wire counts only the files the page lists, and the package rows once", () => {
  const { c, frame, publish, src, tuple, rows } = genericsPage();
  frame({ event: "compilationStarted", body: { compileId: "1" } });
  publish(src[1], 0);
  publish(src[2], 0);
  publish(src[0], 5);
  publish(tuple, 4);
  const w = c.wire.check(src);
  // Summed over Tuple.twin as well, the wire said 9, and with the 10 unlisted rows 19 against the page's 15:
  // the early ending never came, and every Generics compile waited out the five seconds of standing still.
  assert.deepEqual(w.counts, [5, 0, 0, 0]);
  const extra = unlistedRows(rows, src);
  assert.deepEqual(extra, { n: 10, counts: [10, 0, 0, 0] });
  assert.equal(w.counts[0] + extra.counts[0], 15);
  assert.equal(w.counts[0] + extra.n, rows.length);
  // `last` is the compile's latest publish of any file, Tuple.twin's here, which the quiet period runs from.
  assert.ok(w.last >= w.at);
});

test("the early ending comes after the quiet period, timed from when the sample was read", async () => {
  const { c, frame, publish, src, tuple, rows } = genericsPage();
  const project = path.resolve("GenericsTests.twinproj");
  const page = {
    st: "tB Services: OPERATIONAL",
    e: "15",
    w: "0",
    h: "0",
    i: "0",
    p: project,
    safe: false,
    src,
    crash: null,
    rows,
  };
  let lastPublish = 0;
  let reads = 0;
  // The first read takes 400 ms, as a busy page's did (480 ms measured), and the compile ends during it, its
  // package file last. An agreement timed from before the read was already older than the quiet period.
  c.evaluate = async () => {
    if (reads++ === 0) {
      frame({ event: "compilationStarted", body: { compileId: "1" } });
      setTimeout(() => {
        publish(src[1], 0);
        publish(src[2], 0);
        publish(src[0], 5);
      }, 100);
      setTimeout(() => {
        publish(tuple, 4);
        lastPublish = Date.now();
      }, 200);
      await new Promise((r) => setTimeout(r, 400));
    }
    return JSON.stringify(page);
  };
  const waited = await waitForCompile(c, { project, timeout: 10000 });
  const end = Date.now();
  assert.equal(waited.early, true, "the wait stood still for five seconds instead of agreeing with the wire");
  assert.ok(lastPublish > 0);
  assert.ok(end - lastPublish >= 300, `ended ${end - lastPublish} ms after the compile's last publish`);
  assert.ok(end - lastPublish < 2000, `ended ${end - lastPublish} ms after the compile's last publish`);
});

// A wait that meets its limit (tb-wait-record.mjs): the verdict stays a timeout, and the message says whether the
// IDE finished afterwards. The page has the project open and lists no files until the compile comes, as a starved
// IDE's does.
function starvedPage() {
  const { c, frame, publish, src } = genericsPage();
  const project = path.resolve("GenericsTests.twinproj");
  const page = { st: "tB Services: LIMITED", e: "0", w: "0", h: "0", i: "0", p: project, src: null, rows: [] };
  c.evaluate = async () => JSON.stringify(page);
  const compile = () => {
    frame({ event: "compilationStarted", body: { compileId: "1" } });
    for (const u of src) publish(u, 0);
    Object.assign(page, { st: "tB Services: OPERATIONAL", src });
  };
  return { c, project, compile };
}

test("a compile that finishes after its limit is still a timeout, recorded as slow", async () => {
  const { c, project, compile } = starvedPage();
  // After the limit, which runs from the first sample, 1 s in: 1.3 s.
  setTimeout(compile, 1800);
  const waited = await waitForCompile(c, { project, timeout: 300, recordMs: 8000 });
  assert.equal(waited.timedOut, "compile");
  const { record } = waited;
  assert.equal(record.first.state.files, null);
  assert.equal(record.finished, true);
  assert.equal(record.later.state.files, 3);
  assert.ok(record.later.at < 5000, "the record ends once the compile has finished");
  assert.equal(record.compiles.length, 1);
  assert.equal(record.compiles[0].files, 3);
  const outcome = compileOutcome(waited, { name: "Slow" });
  assert.equal(outcome.code, 3);
  assert.match(outcome.message, /^timeout: the compile of Slow did not settle within 0\.3 s/);
  assert.match(outcome.message, /its files not listed/);
  assert.match(outcome.message, /slow, not stuck/);
  // The message can reach a committed file, and the path can hold a user name.
  assert.ok(!waitRecordLines(record).join().includes("GenericsTests"));
});

test("a compile that never comes, and a connection that closes, are recorded as not finished", async () => {
  const stuck = starvedPage();
  const gone = starvedPage();
  setTimeout(() => {
    gone.c.evaluate = async () => {
      throw new Error("the DevTools connection is closed");
    };
  }, 1100);
  const [waited, closed] = await Promise.all([
    waitForCompile(stuck.c, { project: stuck.project, timeout: 300, recordMs: 1200 }),
    waitForCompile(gone.c, { project: gone.project, timeout: 300, recordMs: 60000 }),
  ]);
  assert.equal(waited.record.finished, false);
  assert.deepEqual(waited.record.compiles, []);
  assert.match(compileOutcome(waited, { name: "Stuck" }).message, /compiles: none seen\n.*not seen to finish/);
  assert.equal(closed.record.later, null, "a closed connection is not read again");
  assert.match(compileOutcome(closed, { name: "Gone" }).message, /not read: the DevTools connection is closed/);
});

test("a wait that ends in time has no record", async () => {
  const { c, project, compile } = starvedPage();
  setTimeout(compile, 500);
  const waited = await waitForCompile(c, { project, timeout: 10000 });
  assert.equal(waited.timedOut, null);
  assert.equal(waited.record, null);
  assert.equal(compileOutcome(waited, { name: "Fine" }).ok, true);
});

test("a build that links reads on through the run's compile", () => {
  const start = "[BUILD] Starting...";
  const linked = "[LINKER] SUCCESS created output file 'C:\\x.exe'";
  const executing = "[BUILD] Executing 'DocSamples0.tbxRun.tbxRunAll'...";
  const refused =
    "LLVM compilation error in 'StaticRegex.AppendStr': a feature used in your code is not yet supported with the LLVM compiler.";
  assert.equal(linkedLog([start]), null);
  assert.equal(linkedLog([start, refused]), null, "not linked yet: the build's own wait decides");
  assert.equal(linkedLog([start, linked, "[LINKER]    Launch EXE  Open Folder"]), "linked");
  assert.equal(linkedLog([start, linked, executing]), "executing");
  assert.equal(linkedLog([start, linked, executing, ""]), "executing", "a blank line is no output");
  assert.equal(linkedLog([start, linked, executing, refused, ""]), "refused");
  assert.equal(linkedLog([start, refused, linked]), "refused", "a refusal before the link");
  assert.equal(linkedLog([start, linked, executing, "probe ran"]), "ran");
});

// lib/harness-settings.mjs, the reader of test/harness.json (test/harness.md).
test("test/harness.json is read as its contract says", () => {
  const good = readHarness();
  assert.equal(good.version, 2);
  assert.deepEqual(harnessProblems(good), []);
  const copy = () => JSON.parse(JSON.stringify(good));
  const problems = (mutate) => {
    const d = copy();
    mutate(d);
    return harnessProblems(d);
  };
  // The version: missing, newer or not a whole number is refused.
  assert.equal(problems((d) => delete d.version).length, 1);
  assert.match(problems((d) => (d.version = 3)).join(), /newer than this reader knows/);
  assert.equal(problems((d) => (d.version = "1")).length, 1);
  // Unknown keys at every level, and a missing timeout.
  assert.match(problems((d) => (d.extra = 1)).join(), /extra: not a known key/);
  assert.match(problems((d) => (d.timeouts.complie = 30)).join(), /timeouts\.complie: not a known key/);
  assert.match(problems((d) => delete d.timeouts.exeRun).join(), /timeouts\.exeRun: missing/);
  assert.match(problems((d) => (d.exclusions.fast = {})).join(), /exclusions: fast: not a mode/);
  assert.match(problems((d) => (d.exclusions.llvm.X = { run: "*" })).join(), /llvm\.X\.run: not a stage/);
  assert.match(problems((d) => (d.exclusions.compile = { X: { "compiler-run": "*" } })).join(), /no stage but build/);
  // A timeout that is not a number of seconds greater than 0; decimals are allowed.
  for (const bad of [0, -1, "30", null]) {
    assert.equal(problems((d) => (d.timeouts.build = bad)).length, 1, String(bad));
  }
  assert.deepEqual(
    problems((d) => (d.timeouts.build = 0.5)),
    [],
  );
  assert.equal(harnessProblems([]).length, 1);
  // The overrides: option, then variable, then file; seconds in, ms out.
  const harness = copy();
  harness.timeouts.compile = 30;
  harness.timeouts.projectOpen = 15;
  assert.equal(timeoutMs("compile", undefined, { env: {}, harness }), 30000);
  assert.equal(timeoutMs("compile", undefined, { env: { TB_COMPILE_TIMEOUT: "2.5" }, harness }), 2500);
  assert.equal(timeoutMs("compile", 0.25, { env: { TB_COMPILE_TIMEOUT: "2.5" }, harness }), 250);
  assert.equal(timeoutMs("projectOpen", undefined, { env: { TB_PROJECT_OPEN_TIMEOUT: "1" }, harness }), 15000);
  // A package's entry in packageTimeouts (version 2) comes after the variable and before the
  // file's timeouts, for that package only, and for the phases it sets only.
  harness.packageTimeouts = { Big: { compile: 45, build: 20 } };
  assert.equal(timeoutMs("compile", undefined, { env: {}, harness, pkg: "Big" }), 45000);
  assert.equal(timeoutMs("compile", undefined, { env: {}, harness, pkg: "Small" }), 30000);
  assert.equal(timeoutMs("compile", undefined, { env: {}, harness }), 30000);
  assert.equal(timeoutMs("exeRun", undefined, { env: {}, harness, pkg: "Big" }), harness.timeouts.exeRun * 1000);
  assert.equal(timeoutMs("compile", undefined, { env: { TB_COMPILE_TIMEOUT: "2.5" }, harness, pkg: "Big" }), 2500);
  assert.equal(timeoutMs("compile", 0.25, { env: {}, harness, pkg: "Big" }), 250);
  // As tool options for a tool that takes a tree: the phases the entry sets, a variable winning,
  // the skipped ones left out, and nothing for a package with no entry.
  assert.deepEqual(packageTimeoutArgs("Big", { env: {}, harness }), [
    "--compile-timeout",
    "45",
    "--build-timeout",
    "20",
  ]);
  assert.deepEqual(packageTimeoutArgs("Big", { env: { TB_BUILD_TIMEOUT: "3" }, harness, skip: ["compile"] }), [
    "--build-timeout",
    "3",
  ]);
  assert.deepEqual(packageTimeoutArgs("Small", { env: {}, harness }), []);
  // Its shape: an object keyed by package, each a non-empty object of the phases a person can
  // override, each a number of seconds; and none in a file of version 1.
  assert.deepEqual(
    problems((d) => (d.packageTimeouts = { Big: { compile: 60 } })),
    [],
  );
  assert.match(
    problems((d) => (d.packageTimeouts = [])).join(),
    /packageTimeouts: it is not an object keyed by package/,
  );
  assert.match(problems((d) => (d.packageTimeouts = { Big: {} })).join(), /packageTimeouts: Big: not an object keyed/);
  assert.match(
    problems((d) => (d.packageTimeouts = { Big: { projectOpen: 20 } })).join(),
    /Big\.projectOpen: not a phase a package may set/,
  );
  assert.match(problems((d) => (d.packageTimeouts = { Big: { compile: 0 } })).join(), /Big\.compile: not a number/);
  assert.match(
    problems((d) => {
      d.version = 1;
      d.packageTimeouts = { Big: { compile: 60 } };
    }).join(),
    /version 1 has no packageTimeouts/,
  );
  for (const bad of ["0", "-3", "abc", " "]) {
    assert.throws(
      () => timeoutMs("build", undefined, { env: { TB_BUILD_TIMEOUT: bad }, harness }),
      (e) =>
        e instanceof HarnessError && /^TB_BUILD_TIMEOUT expects a number of seconds greater than 0/.test(e.message),
      bad,
    );
  }
  // Every override key has its option and its variable, as the contract names them.
  assert.deepEqual(
    Object.entries(OVERRIDES).map(([k, o]) => `${k} --${o.option} ${o.variable}`),
    [
      "compile --compile-timeout TB_COMPILE_TIMEOUT",
      "build --build-timeout TB_BUILD_TIMEOUT",
      "compilerRun --compiler-run-timeout TB_COMPILER_RUN_TIMEOUT",
      "compilerRunQuiet --compiler-run-quiet TB_COMPILER_RUN_QUIET",
      "exeRun --exe-run-timeout TB_EXE_RUN_TIMEOUT",
    ],
  );
  // An option is parsed by the tool, its first given name winning.
  assert.equal(optionSeconds({ timeout: "4" }, ["compile-timeout", "timeout"]), 4);
  assert.equal(optionSeconds({ compileTimeout: "1.5", timeout: "4" }, ["compile-timeout", "timeout"]), 1.5);
  assert.equal(optionSeconds({}, ["compile-timeout"]), undefined);
  assert.throws(
    () => optionSeconds({ buildTimeout: "0" }, ["build-timeout"]),
    /--build-timeout expects a number greater than 0/,
  );
});

test("a reproducer's VB6 project may call MsgBox only with the dialog harness", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "repro-boxes-"));
  try {
    writeFileSync(path.join(dir, "Probe.vbp"), "Type=Exe\r\nModule=Module1; Module1.bas\r\n");
    const main = 'Sub Main()\r\n    MsgBox "x"\r\nEnd Sub\r\n';
    writeFileSync(path.join(dir, "Module1.bas"), `Attribute VB_Name = "Module1"\r\n${main}`);
    assert.equal(reproAnswersBoxes(dir), false);
    assert.match(reproProblem(dir) ?? "", /calls MsgBox/);
    writeFileSync(
      path.join(dir, "Module1.bas"),
      `Attribute VB_Name = "Module1"\r\nPrivate Sub dialog_Begin()\r\nEnd Sub\r\n${main}`,
    );
    assert.equal(reproAnswersBoxes(dir), true);
    assert.equal(reproProblem(dir), null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("vb6run's probes pass", () => {
  const probes = vb6Probes();
  assert.ok(probes.length > 0, "vb6Probes() returned no probes");
  const failed = probes.filter((p) => !p.ok);
  assert.deepEqual(
    failed.map((p) => `${p.name}: ${p.detail ?? ""}`),
    [],
  );
});

// The TWINSERV package cache (scripts/lib/twinserv-cache.mjs) that check_examples takes a
// template's embedded packages from: its folder, and a tree checked against its manifest and
// unpacked again, or downloaded again, when it is not complete. TWINSERV is a stand-in that
// serves indexer/sample.twinpack.
test("the TWINSERV package cache is %LOCALAPPDATA%\\tb-twinserv", () => {
  assert.equal(twinservCacheDir({ LOCALAPPDATA: "C:\\Local" }), path.join("C:\\Local", "tb-twinserv"));
  assert.throws(() => twinservCacheDir({}), /LOCALAPPDATA is not set/);
  const at = cachePaths("AB-12_1.0.0.0", "C:\\cache");
  assert.deepEqual(at, {
    tree: path.join("C:\\cache", "AB-12_1.0.0.0"),
    twinpack: path.join("C:\\cache", "AB-12_1.0.0.0.twinpack"),
    manifest: path.join("C:\\cache", "AB-12_1.0.0.0.files.json"),
  });
});

test("a cached package's tree is checked against its manifest, and unpacked or downloaded again", async () => {
  const cache = mkdtempSync(path.join(tmpdir(), "twinserv-cache-test-"));
  try {
    const sample = readFileSync(path.join(import.meta.dirname, "..", "indexer", "sample.twinpack"));
    let downloads = 0;
    let serve = sample;
    const said = [];
    const o = {
      cache,
      log: (line) => said.push(line),
      download: async () => {
        downloads++;
        return serve;
      },
    };
    const p = { id: "{AB-12}", key: "AB-12_1.0.0.0", folder: "Sample", version: {} };
    const at = cachePaths(p.key, cache);
    const step = async () => {
      said.length = 0;
      const tree = await ensurePackage(p, o);
      assert.equal(tree, at.tree);
      assert.ok(treeComplete(at.tree, at.manifest), "the tree is complete afterwards");
      return said.some((l) => l.startsWith("unpacking"));
    };

    // First use: downloaded, unpacked, its manifest beside the tree and not in it.
    assert.equal(await step(), true);
    assert.equal(downloads, 1);
    const m = JSON.parse(readFileSync(at.manifest, "utf8"));
    assert.equal(m.format, 1);
    assert.ok(m.files.Settings > 0, "the manifest lists Settings with its size");
    assert.ok(!Object.keys(m.files).some((f) => f.includes("\\")), "paths use forward slashes");
    assert.deepEqual(m.files, treeFiles(at.tree));
    assert.deepEqual(readdirSync(cache).sort(), [p.key, `${p.key}.files.json`, `${p.key}.twinpack`]);

    // A complete tree is used as it is.
    assert.equal(await step(), false);
    assert.equal(downloads, 1);

    // A file gone with Settings kept, as an age-based cleaner leaves it: unpacked again.
    const other = Object.keys(m.files).find((f) => f !== "Settings");
    rmSync(path.join(at.tree, other));
    assert.equal(treeComplete(at.tree, at.manifest), false);
    assert.equal(await step(), true);
    assert.equal(downloads, 1);

    // Every file gone and the folders kept, as Storage Sense left 18 trees on 2026-12-17.
    for (const f of Object.keys(m.files)) rmSync(path.join(at.tree, f));
    assert.equal(await step(), true);

    // A file of another size, a file the manifest does not list, no manifest, a manifest of
    // another format: each unpacked again.
    writeFileSync(path.join(at.tree, "Settings"), "{}");
    assert.equal(await step(), true);
    writeFileSync(path.join(at.tree, "stray.txt"), "x");
    assert.equal(await step(), true);
    rmSync(at.manifest);
    assert.equal(await step(), true);
    writeFileSync(at.manifest, JSON.stringify({ format: 99, files: m.files }));
    assert.equal(await step(), true);
    assert.equal(downloads, 1);

    // The .twinpack gone too: downloaded again.
    rmSync(at.twinpack);
    rmSync(path.join(at.tree, "Settings"));
    assert.equal(await step(), true);
    assert.equal(downloads, 2);

    // A .twinpack that does not unpack: downloaded again, once.
    writeFileSync(at.twinpack, "not a twinpack");
    rmSync(at.manifest);
    assert.equal(await step(), true);
    assert.equal(downloads, 3);

    // TWINSERV serving what does not unpack either: an error, and the tree left as it was.
    writeFileSync(at.twinpack, "not a twinpack");
    rmSync(at.manifest);
    serve = Buffer.from("still not a twinpack");
    await assert.rejects(ensurePackage(p, o), /cannot unpack Sample \(AB-12_1\.0\.0\.0\)/);
    assert.equal(downloads, 4);
    assert.equal(treeComplete(at.tree, at.manifest), false);
    assert.ok(!readdirSync(cache).some((f) => f.endsWith(".unpacking")), "no unpacking folder is left");

    // TWINSERV failing: an error that names the package.
    rmSync(at.twinpack);
    o.download = async () => {
      throw new Error("HTTP 500");
    };
    await assert.rejects(ensurePackage(p, o), /cannot download Sample \(AB-12_1\.0\.0\.0\) from TWINSERV: HTTP 500/);
  } finally {
    rmSync(cache, { recursive: true, force: true });
  }
});

// package_tests --package-from (scripts/lib/local-package.mjs): a package's tree from a local
// checkout, in place of the TWINSERV cache's.
test("a local package tree is staged as the cache holds one", () => {
  const root = mkdtempSync(path.join(tmpdir(), "local-package-test-"));
  try {
    const settings = {
      "project.id": "{AB-12}",
      "project.name": "Sample",
      "project.versionMajor": 1,
      "project.versionMinor": 2,
      "project.versionRevision": 3,
      "project.versionBuild": 0,
      "project.references": [
        { name: "Nested", path32: "/Packages/Nested" },
        { name: "stdole", path32: "C:\\Windows\\SysWow64\\stdole2.tlb" },
      ],
    };
    assert.equal(settingsVersion(settings), "1.2.0.3");
    assert.deepEqual([...embeddedFolders(settings)], ["Nested"]);

    // An exported tree: the IDE's export of VBA and its Build/ output are left out, a package
    // the Settings embeds is kept.
    const src = path.join(root, "Sample");
    const put = (rel, text) => {
      const f = path.join(src, ...rel.split("/"));
      mkdirSync(path.dirname(f), { recursive: true });
      writeFileSync(f, text);
    };
    put("Settings", JSON.stringify(settings));
    put("Sources/Sample.twin", "Module Sample\r\nEnd Module\r\n");
    put("Packages/VBA/Settings", "{}");
    put("Packages/Nested/Settings", "{}");
    put("Build/Sample.twinpack", "x");
    const work = path.join(root, "work");
    const got = stageLocalPackage(src, { id: "{ab-12}", name: "Sample", work });
    assert.equal(got.version, "1.2.0.3");
    assert.deepEqual(Object.keys(treeFiles(got.tree)).sort(), [
      "Packages/Nested/Settings",
      "Settings",
      "Sources/Sample.twin",
    ]);

    // Another package's tree is refused, by its project id.
    assert.throws(
      () => stageLocalPackage(src, { id: "{CD-34}", name: "Other", work }),
      /is the project \{AB-12\} \(Sample\), not Other, \{CD-34\}/,
    );
    assert.ok(!existsSync(work), "a refused source leaves no work folder");
    // A folder that is no package, a file that is no project, and a path that is not there.
    assert.throws(
      () => stageLocalPackage(path.join(src, "Sources"), { id: "{AB-12}", name: "Sample", work }),
      /holds no Settings file/,
    );
    assert.throws(
      () => stageLocalPackage(path.join(src, "Settings"), { id: "{AB-12}", name: "Sample", work }),
      /neither a folder nor a \.twinproj or \.twinpack/,
    );
    assert.throws(
      () => stageLocalPackage(path.join(root, "nothing"), { id: "{AB-12}", name: "Sample", work }),
      /does not exist/,
    );

    // A .twinproj is unpacked first, then staged as a folder is.
    const proj = path.join(root, "Sample.twinproj");
    writeFileSync(proj, "packed");
    const unpack = (from, to) => {
      assert.equal(from, proj);
      cpSync(src, to, { recursive: true });
    };
    const fromProj = stageLocalPackage(proj, { id: "{AB-12}", name: "Sample", work, unpack });
    assert.ok(existsSync(path.join(fromProj.tree, "Sources", "Sample.twin")));
    assert.ok(!existsSync(path.join(fromProj.tree, "Packages", "VBA")));
    const broken = () => {
      throw new Error("not a project");
    };
    assert.throws(
      () => stageLocalPackage(proj, { id: "{AB-12}", name: "Sample", work, unpack: broken }),
      /cannot unpack .*Sample\.twinproj: not a project/,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// package_tests --drover (scripts/lib/package-tests-drover.mjs): the process started by hand
// relays Drover's --echo json, and takes its exit code from the inner process's verdicts.
test("package_tests under Drover: the relay and the exit code", async () => {
  assert.equal(packageTestsExit(0, 0), 0);
  assert.equal(packageTestsExit(1, 1), 1, "a case fixed or changed");
  assert.equal(packageTestsExit(1, 0), 0, "a unit off expect.json, every case as documented in the end");
  assert.equal(packageTestsExit(5, 0), 1, "stopped on request");
  assert.equal(packageTestsExit(0, null), 2, "no verdicts written");
  assert.equal(packageTestsExit(3, 0), 2, "Warden lost");
  assert.equal(fileSafe("GdiPlus/win32/hang/Im_CodecTests.X"), "GdiPlus_win32_hang_Im_CodecTests.X");

  const child = new EventEmitter();
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  child.stdin = new PassThrough();
  const sent = [];
  child.stdin.on("data", (d) => sent.push(String(d)));
  const stdin = new PassThrough();
  const lines = [];
  const errs = [];
  const done = relayRun(child, { print: (l) => lines.push(l), printErr: (l) => errs.push(l), stdin });
  const echo = (o) => child.stdout.write(`${JSON.stringify(o)}\r\n`);
  echo({ t: "say", text: "under Warden as J-1" });
  echo({ t: "start", unit: "package_tests/prepare", try: 1 });
  echo({ t: "out", unit: "package_tests/report", text: "  420 of 420 as documented" });
  child.stdout.write("not JSON\n");
  child.stderr.write("a warning\npart");
  stdin.write("stop\nother\n");
  await new Promise((r) => setImmediate(r));
  echo({ t: "end", code: 5, result: "result.json" });
  child.stdout.end();
  child.stderr.end();
  setImmediate(() => child.emit("close", 5));
  assert.equal(await done, 5);
  assert.deepEqual(lines, ["under Warden as J-1", "  420 of 420 as documented", "not JSON"]);
  assert.deepEqual(errs, ["a warning", "part"]);
  assert.deepEqual(sent, ["stop\n"], "only a stop line goes to Drover");
});

// The lanes of addin-test and ide-test under Drover (scripts/lib/lane-runner.mjs).
test("a lane that clears saved settings, and no other, holds the machine's one settings resource", () => {
  const lanes = [
    { name: "keys", settings: [] },
    { name: "help", settings: ["tbDocsHelp"] },
  ];
  assert.deepEqual(laneUnits(lanes, 600_000), [
    { name: "keys", wall: 660 },
    { name: "help", wall: 660, needs: [SETTINGS_RESOURCE] },
  ]);
  for (const tool of ["addin", "ide"]) {
    const job = JSON.parse(readFileSync(path.join(REPO_ROOT, "jobs", `${tool}-test.job.json`), "utf8"));
    assert.deepEqual(job.resources, [{ name: SETTINGS_RESOURCE, count: 1, scope: "machine" }], tool);
    const [p] = job.processes;
    assert.deepEqual(p.run, ["node", `scripts/${tool}_test.mjs`, "--drover"], tool);
    assert.ok(p.leave >= 30, `${tool}: time to put the settings and the registry back`);
  }
});

// One command under Drover (modules/twinDocs/scripts/lib/drover-one.mjs): a tool's --drover and drover_one.mjs.
test("one command under Drover: its --jobs within the width, and its own exit code", () => {
  const cmd = ["node", "scripts/check_examples.mjs", "--only", "Core", "--jobs", "6"];
  const jobs = { option: "--jobs", default: 4 };
  assert.deepEqual(innerCommand(cmd), cmd, "no jobs option: as given");
  assert.deepEqual(innerCommand(cmd, { jobs }), cmd, "no width: as given");
  assert.deepEqual(innerCommand(cmd, { jobs, width: 3 }), [...cmd.slice(0, 4), "--jobs", "3"], "capped at the width");
  assert.deepEqual(innerCommand(cmd, { jobs, width: 8 }), [...cmd.slice(0, 4), "--jobs", "6"], "its own, within it");
  assert.deepEqual(
    innerCommand(["x", "--jobs=2"], { jobs, width: 8 }),
    ["x", "--jobs", "2"],
    "the = form is read, and written out as two",
  );
  assert.deepEqual(innerCommand(["x"], { jobs, width: 2 }), ["x", "--jobs", "2"], "the default, capped");
  assert.deepEqual(innerCommand(["x"], { jobs, width: 8 }), ["x", "--jobs", "4"], "the default");

  assert.equal(droverOneExit(0, 0), 0);
  assert.equal(droverOneExit(1, 5), 5, "the command's own code, not Drover's 1");
  assert.equal(droverOneExit(1, null), 2, "no code written");
  assert.equal(droverOneExit(5, 0), 2, "stopped on request");
  assert.equal(droverOneExit(3, 6), 6, "Warden lost after the command ended badly: its own, as it is higher");
});

// Warden keeps a unit's times by its job's name and its own (WIP.md, Lanes), so the names say what
// the command does, and are the same from run to run.
test("one command under Drover: a job named by its tool, and a unit by its command line", () => {
  const node = "C:\\Program Files\\nodejs\\node.exe";
  const names = (command, options) => {
    const { job, unit } = commandNames(command, options);
    return [job, unit];
  };
  assert.deepEqual(names([node, "D:\\a\\scripts\\compare_trees.mjs"]), ["compare-trees", "compare-trees"]);
  assert.deepEqual(names(["node", "modules/twinDocs/builder/tbdocs.mjs", "--src", "docs", "--no-book"]), [
    "tbdocs",
    "tbdocs --src docs --no-book",
  ]);
  assert.deepEqual(
    names(["node", "scripts/tbbuild.mjs", "C:\\Temp\\run-1\\Thing.twinproj"]),
    names(["node", "scripts/tbbuild.mjs", "C:/Temp/run-2/Thing.twinproj"]),
    "one project in two temp folders is one unit",
  );
  assert.deepEqual(names(["x", "--out=C:/Temp/run-1/r.md"]), ["x", "x --out=r.md"]);
  assert.deepEqual(names(["node", "--test", "test/png.test.mjs"]), ["png.test", "png.test"]);
  assert.deepEqual(names(["python", "-m", "drover", "status"]), ["drover", "drover status"]);
  assert.deepEqual(names(["build.bat", "--no-book"]), ["build", "build --no-book"]);
  assert.equal(names(["node", "-e", "import './x.mjs'"])[0], "node", "code is no script");
  assert.deepEqual(names(["x", "a|b", 'c"d']), ["x", "x a-b c-d"], "a log file is named by the unit");

  const jobs = { option: "--jobs", default: 4 };
  const plain = names(["x", "--only", "Core"], { jobs });
  assert.deepEqual(names(["x", "--jobs", "6", "--only", "Core"], { jobs }), plain, "the width decides --jobs");
  assert.deepEqual(names(["x", "--jobs=6", "--only", "Core"], { jobs }), plain);

  const long = (end) => names(["x", "y".repeat(300) + end])[1];
  assert.ok(long("1").length <= 120);
  assert.notEqual(long("1"), long("2"), "two long command lines are two units");
});

test("one command under Drover: its job file, with a width or as a timing job", () => {
  const cmd = ["node", "scripts/check_examples.mjs", "--only", "Core"];
  const plain = commandJob(cmd);
  const committed = JSON.parse(readFileSync(path.join(REPO_ROOT, "jobs/gates.job.json"), "utf8"));
  assert.equal(plain.project, committed.project, "one project in Warden's history");
  assert.equal(plain.job, "check-examples");
  assert.equal(plain.priority, undefined);
  const [p] = plain.processes;
  assert.equal(p.plain, true);
  assert.equal(p.width, undefined);
  assert.equal(p.defaults.wall, LIMIT_MINUTES * 60, "a command that hangs is ended");
  assert.equal(commandJob(cmd, { limit: 90 }).processes[0].defaults.wall, 5400, "or later, when asked");
  assert.ok(existsSync(p.run[1]), "the process is drover_one.mjs");

  const wide = commandJob(cmd, { jobs: { option: "--jobs", default: 4 } });
  assert.equal(wide.job, plain.job);
  assert.deepEqual(wide.processes, [{ ...p, width: [1, 8] }]);

  const timing = commandJob(cmd, { timing: true });
  assert.equal(timing.job, "check-examples-timing", "a history apart from its other runs");
  assert.equal(timing.priority, "timing");
  assert.ok(timing.processes[0].backstop > 0, "lanes held idle beside it");
});

// bug_repro's --drover: only a command that takes --jobs claims a width, so no other is
// handed a --jobs it refuses ("--jobs does not apply to run", 2026-12-23).
test("bug_repro --drover: only verify claims a width, and every other command line is as given", () => {
  assert.deepEqual(droverJobs("verify"), { option: "--jobs", default: 1 });
  for (const command of Object.keys(BUG_REPRO_APPLIES)) {
    const cmd = ["node", "scripts/bug_repro.mjs", command, "some-slug"];
    const inner = innerCommand(cmd, { jobs: droverJobs(command), width: 4 });
    if (BUG_REPRO_APPLIES[command].includes("jobs")) {
      assert.deepEqual(inner, [...cmd, "--jobs", "1"], `${command}: its --jobs, within the width`);
    } else {
      assert.equal(droverJobs(command), undefined, `${command}: no width`);
      assert.deepEqual(inner, cmd, `${command}: as given`);
    }
  }
  assert.equal(droverJobs("nonsense"), undefined, "an unknown command is refused by the tool itself");
  assert.equal(droverJobs("toString"), undefined, "not a command because Object has it");
});

// bug_repro file: a number below 1000 is an item of twinbasic/samples (owner, 2026-12-26), where
// sample22-event-log-wrong-button is pull request 13; twinbasic/twinbasic#13 is another issue. An
// existing issue stays twinbasic/twinbasic: two filed reproducers are covered by its #841.
test("bug_repro file: a number below 1000 names twinbasic/samples, any other or an existing one twinbasic/twinbasic", () => {
  assert.deepEqual(filedItem(13), {
    repo: "twinbasic/samples",
    name: "twinbasic/samples#13",
    url: "https://github.com/twinbasic/samples/issues/13",
  });
  assert.equal(filedItem(999).repo, "twinbasic/samples");
  assert.deepEqual(filedItem(1000), {
    repo: "twinbasic/twinbasic",
    name: "twinbasic/twinbasic#1000",
    url: "https://github.com/twinbasic/twinbasic/issues/1000",
  });
  assert.equal(filedItem(2632).name, "twinbasic/twinbasic#2632");
  assert.deepEqual(filedItem(841, true), {
    repo: "twinbasic/twinbasic",
    name: "twinbasic/twinbasic#841",
    url: "https://github.com/twinbasic/twinbasic/issues/841",
  });
  assert.equal(filedItem(2632, true).repo, "twinbasic/twinbasic");
});

test("a template built for one target is a template, and the target is one the IDE offers", () => {
  // A name that is no template, or a misspelt one, would leave its samples built for win32,
  // where tbSkiaPackage's #Error stops every batch.
  assert.equal(TEMPLATE_ARCH["contributed-tbSkiaPackage"], "win64");
  for (const [name, arch] of Object.entries(TEMPLATE_ARCH)) {
    assert.ok(name in TEMPLATE_BASE, `${name} is a template (TEMPLATE_BASE)`);
    assert.ok(["win32", "win64"].includes(arch), `${name}'s target ${arch} is win32 or win64`);
  }
});
