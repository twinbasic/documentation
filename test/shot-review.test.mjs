// Tests for the screenshot review tool, scripts/shot_review.mjs (WIP.ShotReview.md), that need
// no IDE and no browser: lib/shot-session.mjs, the session and its lock, its runs, its archive;
// lib/shot-review.mjs and lib/shot-pages.mjs, what the pages show of the runs' verdicts, the
// queue, the chips (a picture's allowances among them), the loupes, the commit's plan and
// message; lib/shot-verdicts.mjs, the verdicts applied under a scratch docs folder as they
// arrive and judged again after a review; lib/shot-runs.mjs, a run made from a request; and
// lib/shot-server.mjs, the server, with a stand-in run in place of shoot_docs.mjs and replay.mjs,
// in a scratch repository: the pages, the actions, the runs page and the commit. The decisions
// and writes the tool shares with the command-line tools (shot-policy.mjs, shot-apply.mjs,
// shot-manifest.mjs, shot-queue.mjs, shot-stage.mjs) are tested in test/svgshot.test.mjs.
// Last, lib/shot-journal.mjs: what a killed run of shoot_docs.mjs leaves, put back by the next,
// on a registry and folders of the test's own.
//
// Runs with a bare `node --test test/shot-review.test.mjs`: no tree, no build; git for the
// scratch repositories.

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { describe, test } from "node:test";
import { pathToFileURL } from "node:url";
import { REPO_ROOT } from "../lib/repo-paths.mjs";
import { pngHash, readBundle, writeBundle } from "../scripts/svgshot/bundle.mjs";
import { decodePng, encodePng } from "../scripts/lib/png.mjs";
import { animationOf } from "../scripts/lib/shot-pictures.mjs";
import { reviewPicture } from "../scripts/lib/shot-queue.mjs";
import {
  ANIMATION_WHY,
  pngVerdict,
  readReviewed,
  stageCapture,
  stagedFiles,
  stageSvg,
  svgVerdict,
  WINDOW_WHY,
  writeVerdict,
} from "../scripts/lib/shot-stage.mjs";
import { hashOf, openManifest } from "../scripts/lib/shot-manifest.mjs";
import { openJournal, recoverDead, regexOf, removable, sameSnap } from "../scripts/lib/shot-journal.mjs";
import { exitOf, relayDrover } from "../scripts/lib/shot-drover.mjs";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { registrationPlan, registrationRoot } from "../scripts/lib/sample-host.mjs";
import { fileHolders, holderText } from "../scripts/lib/file-holders.mjs";
import { strengthOf } from "../scripts/lib/shot-change.mjs";
import { findTblaunch, MIN_CONTRACT, tblaunchInstalls } from "../scripts/lib/tblaunch-install.mjs";
import { changeMap, strengthPicture } from "../scripts/lib/shot-change-png.mjs";
import {
  acquireLock,
  appendEvent,
  archiveRoot,
  commandOf,
  listArchived,
  newestBuild,
  openSession,
  parseSession,
  readEvents,
  reviewRoots,
  runPaths,
  sessionPaths,
  STAGED_TOOLS,
  sharedRootOf,
} from "../scripts/lib/shot-session.mjs";
import { ledgerFile, readLedger, recordPictures, runGit, unrecordedPictures } from "../scripts/lib/shot-ledger.mjs";
import {
  allPictures,
  appliedVerdict,
  commitMessage,
  commitPlan,
  filterPictures,
  groupOf,
  hasSvg,
  neighbours,
  pinnedByPath,
  pinnedList,
  noSvgReason,
  reviewPictures,
  runFacts,
  undecidedRefusal,
  verdictOfEvent,
  wroteOf,
} from "../scripts/lib/shot-review.mjs";
import {
  allHtml,
  chipsOf,
  detailHtml,
  encodePath,
  hrefs,
  loupesHtml,
  outsideHtml,
  plainHtml,
} from "../scripts/lib/shot-pages.mjs";
import { pngRule, svgRule } from "../scripts/lib/shot-policy.mjs";
import { againstOf, createApplier } from "../scripts/lib/shot-verdicts.mjs";
import { browserTable, kindOf, onlyOf, runArgs, runOf, terminalRunOf } from "../scripts/lib/shot-runs.mjs";
import { announceServer, handToTool, openTool } from "../scripts/lib/shot-front.mjs";
import { createReviewServer, kept } from "../scripts/lib/shot-server.mjs";
import { startGitReader } from "../scripts/lib/shot-git-worker.mjs";
import { openRevision } from "../scripts/lib/shot-revision.mjs";

describe("the screenshot review's session (shot-session.mjs)", () => {
  const baseline = () => ({ hash: "a".repeat(40), short: "aaaaaaaa", build: 1500 });

  test("is made with its baseline, numbers its runs, and marks one left running as interrupted", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-session-"));
    try {
      const s = openSession(root, baseline, () => "t0");
      assert.deepEqual(s.data, { format: 1, created: "t0", baseline: baseline(), runs: [], place: null });
      const one = s.addRun({ tool: "shoot_docs", args: ["--svg", "--only", "Menu_File|Close"] });
      const two = s.addRun({ tool: "replay", args: [] });
      assert.deepEqual([one.n, two.n], [1, 2]);
      s.endRun(1, { exit: 0, stopped: false });
      s.setPlace("IDE/Images/A.png");
      s.setPlace("IDE/Images/B.png", "updated");
      assert.deepEqual([s.data.place, s.data.updatedPlace], ["IDE/Images/A.png", "IDE/Images/B.png"]);
      assert.throws(() => s.addRun({ tool: "rm", args: [] }), /no such tool/);
      const again = openSession(
        root,
        () => assert.fail("a session there is not made again"),
        () => "t1",
      );
      assert.deepEqual(
        again.data.runs.map((r) => [r.n, r.ended, r.interrupted]),
        [
          [1, "t0", false],
          [2, "t1", true],
        ],
      );
      assert.equal(again.data.place, "IDE/Images/A.png");
      assert.equal(runPaths(root, 2).stage, path.join(root, "session", "runs", "2", "stage"));
      assert.equal(commandOf(one), 'node scripts/shoot_docs.mjs --svg --only "Menu_File|Close"');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("is archived by the commit that closes it, without its lock, opened from the archive, and listed newest first", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-session-"));
    try {
      const commit = { hash: "c".repeat(40), short: "cccccccc", message: "Screenshots retaken" };
      const s = openSession(root, baseline, () => "t1");
      s.addRun({ tool: "replay", args: [] });
      acquireLock(sessionPaths(root).lock);
      assert.equal(s.archive(commit), "cccccccc");
      assert.equal(fs.existsSync(sessionPaths(root).dir), false);
      assert.equal(fs.existsSync(sessionPaths(archiveRoot(root, "cccccccc")).lock), false);
      const archived = openSession(archiveRoot(root, "cccccccc"), () => assert.fail("an archived session is not made"));
      assert.deepEqual([archived.data.closed, archived.data.runs.length], [{ ...commit, at: "t1" }, 1]);
      // a second session closed by a commit of the same short hash
      openSession(root, baseline, () => "t2").archive(commit);
      fs.mkdirSync(path.join(sessionPaths(root).archive, "empty"));
      assert.deepEqual(
        listArchived(root).map((a) => [a.id, a.closed.at, a.baseline.short, a.runs]),
        [
          ["cccccccc-2", "t2", "aaaaaaaa", 0],
          ["cccccccc", "t1", "aaaaaaaa", 1],
        ],
      );
      assert.deepEqual(listArchived(path.join(root, "none")), []);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("refuses a file that is not a session", () => {
    assert.throws(() => parseSession("{"), /not JSON/);
    assert.throws(() => parseSession('{"format":2}'), /format 1/);
    assert.throws(() => parseSession(JSON.stringify({ format: 1, baseline: baseline(), runs: [{ n: 1 }] })), /a run/);
  });

  test("is held by one tool: a lock of a process still running refuses, one of a process ended is taken", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-session-"));
    try {
      const lock = sessionPaths(root).lock;
      const release = acquireLock(lock, 100, () => true);
      assert.throws(() => acquireLock(lock, 200, () => true), /process 100/);
      const taken = acquireLock(lock, 200, () => false);
      release();
      assert.equal(fs.readFileSync(lock, "utf8"), "200");
      taken();
      assert.equal(fs.existsSync(lock), false);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("reads a run's events, a last line cut short left out, and the newest build", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shot-session-"));
    try {
      const file = path.join(dir, "events.jsonl");
      assert.deepEqual(readEvents(file), []);
      fs.writeFileSync(file, '{"type":"run"}\n{"type":"picture","out":"a.png"}\n{"type":"sv');
      assert.deepEqual(
        readEvents(file).map((e) => e.type),
        ["run", "picture"],
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    assert.equal(newestBuild({ "a.png": { build: 1010 }, "b.png": {}, "c.png": { build: 1034 } }), 1034);
    assert.equal(newestBuild({}), null);
  });

  test("makes a run's arguments from a request, the pictures as a pattern that matches each alone, and refuses one that is not a run", () => {
    const base = baseline();
    const h = base.hash;
    assert.deepEqual(runOf({ kind: "retake", only: "Menu_File", jobs: "2", ide: "C:/tb/twinBASIC.exe" }, base), {
      tool: "shoot_docs",
      args: ["--svg", "--only", "Menu_File", "--against", h, "--jobs", "2", "--ide", "C:/tb/twinBASIC.exe"],
    });
    assert.deepEqual(runOf({ kind: "retake", svg: false }, base), { tool: "shoot_docs", args: ["--against", h] });
    assert.deepEqual(runOf({ kind: "replay", only: " ", recheck: true }, base), {
      tool: "replay",
      args: ["--recheck", "--against", h],
    });
    const pictures = ["IDE/Images/A.png", "IDE/Images/A (1).light.png"];
    const cleanup = runOf({ kind: "cleanup", dryRun: true, pictures }, base);
    assert.deepEqual(cleanup, {
      tool: "cleanup",
      args: [
        "--cleanup",
        "--dry-run",
        "--only",
        "^(?:IDE/Images/A\\.png|IDE/Images/A \\(1\\)\\.light\\.png)$",
        "--against",
        h,
      ],
    });
    const pattern = new RegExp(cleanup.args[3]);
    assert.deepEqual(
      [...pictures, "IDE/Images/AxPng", "IDE/Images/A.png.svg"].map((p) => pattern.test(p)),
      [true, true, false, false],
    );
    assert.equal(onlyOf(["a.png"]), "^(?:a\\.png)$");
    assert.equal(
      commandOf({ tool: "cleanup", args: ["--cleanup", "--against", h] }),
      `node scripts/shoot_docs.mjs --cleanup --against ${h}`,
    );
    assert.deepEqual(
      ["shoot_docs", "replay", "cleanup", "chromeshot"].map((tool) => kindOf({ tool })),
      ["retake", "replay", "cleanup", "browser"],
    );
    for (const [request, refusal] of [
      [{ kind: "rm" }, /no such kind of run: rm/],
      [{ kind: "retake", only: "(" }, /--only expects a regular expression/],
      [{ kind: "retake", jobs: "17" }, /--jobs/],
      [{ kind: "retake", recheck: true }, /a retake takes no --recheck/],
      [{ kind: "replay", ide: "C:/tb/twinBASIC.exe" }, /a replay takes no IDE/],
      [{ kind: "replay", svg: false }, /a replay takes no --svg/],
      [{ kind: "cleanup", jobs: "2" }, /a clean-up takes no --jobs/],
      [{ kind: "replay", dryRun: true }, /a replay takes no --dry-run/],
      [{ kind: "retake", only: "A", pictures: ["A.png"] }, /a pattern or the pictures, not both/],
      [{ kind: "retake", pictures: [] }, /no picture was given/],
      [{ kind: "replay", drover: true }, /a replay takes no --drover/],
      [{ kind: "cleanup", drover: true }, /a clean-up takes no --drover/],
      [{ kind: "replay", shareIde: false }, /a replay takes no --no-share-ide/],
      [{ kind: "cleanup", pipeLauncher: "C:/l/tblaunch64.exe" }, /a clean-up takes no --pipe-launcher/],
    ])
      assert.throws(() => runOf(request, base), refusal);
    assert.deepEqual(runOf({ kind: "retake", svg: false, drover: true }, base), {
      tool: "shoot_docs",
      args: ["--against", h, "--drover"],
    });
    assert.deepEqual(
      runOf({ kind: "retake", svg: false, shareIde: false, pipeLauncher: "C:/l/tblaunch64.exe" }, base),
      {
        tool: "shoot_docs",
        args: ["--against", h, "--no-share-ide", "--pipe-launcher", "C:/l/tblaunch64.exe"],
      },
    );
    // shared IDEs are shoot_docs's default, so a retake that shares says nothing of it
    assert.deepEqual(runOf({ kind: "retake", svg: false, shareIde: true }, base), {
      tool: "shoot_docs",
      args: ["--against", h],
    });
  });
});

describe("a browser retake of the screenshot review", () => {
  const base = { hash: "c".repeat(40) };
  const RUN = "Documentation/Images/run-workflow.png";
  const MERGE = "Documentation/Images/merge-pull-request.light.png";

  test("is what a retake of a browser's picture is, whichever page asks for it", () => {
    // The light picture stands for its shot, and each shot is taken once.
    const run = runOf({ kind: "retake", pictures: [RUN, RUN.replace(".png", ".light.png"), MERGE] }, base);
    assert.equal(run.tool, "chromeshot");
    assert.deepEqual(run.args.slice(2), ["--against", base.hash]);
    const only = new RegExp(run.args[1]);
    assert.deepEqual(
      [RUN, "Documentation/Images/merge-pull-request.png", "Documentation/Images/confirm-merge.png"].map((p) =>
        only.test(p),
      ),
      [true, true, false],
    );
    // What the runs page's retake form sends with it is the IDE's, and goes with the IDE.
    assert.equal(
      runOf({ kind: "retake", pictures: [RUN], ide: "C:/tb/twinBASIC.exe", jobs: "2" }, base).tool,
      "chromeshot",
    );
    // Where it works comes from the tool's own options.
    const placed = runOf({ kind: "browser", only: "run-workflow" }, base, {
      captures: "D:/c",
      extension: "D:/e",
      noOpen: true,
    });
    assert.deepEqual(placed.args, [
      "--take",
      "run-workflow",
      "--against",
      base.hash,
      "--captures",
      "D:/c",
      "--extension",
      "D:/e",
      "--no-open",
    ]);
    assert.deepEqual(runOf({ kind: "browser" }, base).args.slice(0, 2), ["--take", "."]);
    // An IDE's picture is the IDE's, and the two do not share a run.
    assert.equal(runOf({ kind: "retake", pictures: ["IDE/Images/Menu_File.png"] }, base).tool, "shoot_docs");
    assert.throws(
      () => runOf({ kind: "retake", pictures: [RUN, "IDE/Images/Menu_File.png"] }, base),
      /runs of their own/,
    );
    assert.throws(() => runOf({ kind: "browser", only: "(" }, base), /--take expects a regular expression/);
  });

  test("is staged, its stage and events given as a retake's are", () => {
    assert.ok(STAGED_TOOLS.has("chromeshot"));
    assert.deepEqual(runArgs("chromeshot", ["--take", "x"], "S"), ["--take", "x", "--stage", "S", "--events"]);
    assert.equal(
      commandOf({ tool: "chromeshot", args: ["--take", "x"] }),
      "node scripts/svgshot/chromeshot.mjs --take x",
    );
  });

  test("says which picture it waits for, why the last capture was refused, and when it is done", () => {
    const start = [
      {
        type: "run",
        svg: true,
        build: null,
        captures: "D:/c",
        extension: { folder: "D:/e", step: "press reload" },
        jobs: [{ name: "run-workflow", pictures: [RUN] }],
      },
      { type: "job", job: "run-workflow", state: "started" },
      { type: "await", job: "run-workflow", out: RUN, url: "https://x/y", shows: "Open it." },
    ];
    const waiting = runFacts("chromeshot", start);
    assert.deepEqual(waiting.awaiting, { job: "run-workflow", out: RUN, url: "https://x/y", shows: "Open it." });
    assert.equal(waiting.refused, null);
    assert.deepEqual(waiting.extension, { folder: "D:/e", step: "press reload" });
    assert.equal(waiting.captures, "D:/c");
    assert.ok(waiting.svg);
    const refused = [...start, { type: "refused", job: "run-workflow", out: RUN, error: "no marks" }];
    assert.equal(runFacts("chromeshot", refused).refused, "no marks");
    // A later wait starts clean, and a job ended waits for nothing.
    const next = [...refused, { type: "await", job: "b", out: "b.png", url: "u", shows: "s" }];
    assert.equal(runFacts("chromeshot", next).refused, null);
    const done = [...refused, { type: "job", job: "run-workflow", state: "done" }];
    assert.equal(runFacts("chromeshot", done).awaiting, null);
    assert.equal(runFacts("chromeshot", [...start, { type: "summary", stopped: true }]).awaiting, null);
  });

  test("lists its pictures in the table of every picture, as a setup of their own", () => {
    const table = browserTable();
    assert.equal(table.length, 6);
    assert.ok(table.every((s) => s.setup === "browser" && !s.once && !s.window));
    assert.ok(table.some((s) => s.out === RUN));
  });
});

describe("what the screenshot review shows (shot-review.mjs, shot-pages.mjs)", () => {
  const A = "IDE/Images/A.png";
  const B = "IDE/Images/B.png";
  const C = "IDE/Images/C.png";
  const D = "IDE/Images/D.light.png";
  const E = "IDE/Images/E.png";
  const run = (n, tool, live, events, verdicts) => ({
    n,
    tool,
    live,
    facts: runFacts(tool, events),
    verdicts: new Map(Object.entries(verdicts).map(([out, v]) => [out, { png: null, svg: null, ...v }])),
  });
  const jobs = (...pictures) => ({ type: "run", svg: true, jobs: [{ name: "j", pictures }] });

  test("a run's events say what it lists, its jobs, its failures and what it did not take", () => {
    const f = runFacts("shoot_docs", [
      jobs(A, B),
      { type: "job", job: "j", state: "started" },
      { type: "failed", out: A, error: "boom" },
      { type: "stopping" },
      { type: "skipped", out: B },
    ]);
    assert.deepEqual(f.listed, [A, B]);
    assert.equal(f.svg, true);
    assert.deepEqual(f.jobs.get("j"), { pictures: 2, state: "started", error: null });
    assert.equal(f.jobOf.get(B), "j");
    assert.equal(f.failed.get(A), "boom");
    assert.deepEqual([...f.skipped], [B]);
    assert.equal(f.stopping, true);
    // the build the run event names, which Retake what failed takes when the run named no IDE
    assert.equal(f.build, null);
    assert.equal(runFacts("shoot_docs", [{ ...jobs(A), build: 1033 }]).build, 1033);
    const r = runFacts("replay", [
      { type: "run", pictures: [C] },
      { type: "retake", out: C, why: "no bundle" },
    ]);
    assert.deepEqual([r.listed, r.svg, r.retakes.get(C)], [[C], true, "no bundle"]);
    assert.deepEqual(verdictOfEvent({ type: "svg", job: "j", out: A, state: "new" }), ["svg", { state: "new" }]);
  });

  test("a job that fails before it reaches a picture fails the picture, with the job's error", () => {
    const events = [
      jobs(A, B),
      { type: "job", job: "j", state: "started" },
      { type: "job", job: "j", state: "failed", error: "no hook" },
      { type: "job", job: "j", state: "done" },
    ];
    assert.deepEqual(runFacts("shoot_docs", events).jobs.get("j"), { pictures: 2, state: "failed", error: "no hook" });
    const { pictures } = reviewPictures([run(1, "shoot_docs", false, events, { [A]: { png: { state: "new" } } })]);
    const at = (out) => pictures.find((p) => p.out === out);
    assert.deepEqual([at(A).group, at(A).failed], ["added", null]);
    assert.deepEqual([at(B).group, at(B).failed], ["failed", { run: 1, error: "its job, j, failed: no hook" }]);
  });

  test("a picture takes the newest verdicts, and a retake's PNG drops an older run's SVG", () => {
    const runs = [
      run(1, "shoot_docs", false, [jobs(A, B, C), { type: "failed", out: C, error: "boom" }], {
        [A]: { png: { state: "updated" }, svg: { state: "new" } },
        [B]: { png: { state: "noise" }, svg: { state: "unchanged" } },
      }),
      run(2, "replay", false, [{ type: "run", pictures: [A, D] }], {
        [A]: { svg: { state: "updated" } },
        [D]: { svg: { state: "removed" } },
      }),
      run(3, "shoot_docs", true, [jobs(A, E)], { [A]: { png: { state: "unchanged" } } }),
    ];
    const { pictures, groups } = reviewPictures(runs);
    const at = (out) => pictures.find((p) => p.out === out);
    assert.deepEqual([at(A).png, at(A).svg, at(A).progress], [{ run: 3, state: "unchanged" }, null, true]);
    assert.deepEqual([at(E).progress, at(E).group], [true, "progress"]);
    assert.deepEqual(
      [B, C, D].map((out) => at(out).group),
      ["noise", "failed", "changed"],
    );
    assert.equal(at(C).failed.error, "boom");
    assert.deepEqual(
      groups.map((g) => g.key),
      [
        "progress",
        "look",
        "untaken",
        "changed",
        "noise",
        "outside",
        "unchanged",
        "windows",
        "animations",
        "added",
        "deleted",
        "retake",
        "failed",
      ],
    );
    assert.deepEqual(
      pictures.map((p) => p.out),
      [A, E, D, B, C],
    );
    // the same runs once the third has ended: A's PNG is unchanged, and it has no SVG verdict
    const ended = reviewPictures(runs.map((r) => ({ ...r, live: false })));
    assert.equal(ended.pictures.find((p) => p.out === A).group, "unchanged");
  });

  test("a picture a replay passed on for a retake is in Needs a retake, not in progress, whatever its PNG", () => {
    const runs = [
      run(1, "shoot_docs", false, [jobs(A, B)], {
        [A]: { png: { state: "unchanged" }, svg: { state: "unchanged" } },
        [B]: { png: { state: "unchanged" }, svg: { state: "unchanged" } },
      }),
      run(
        2,
        "replay",
        true,
        [
          { type: "run", pictures: [A, B, C] },
          { type: "retake", out: A, why: "no bundle" },
        ],
        {},
      ),
    ];
    const at = (pictures, out) => pictures.find((p) => p.out === out);
    const live = reviewPictures(runs).pictures;
    assert.deepEqual([at(live, A).group, at(live, A).progress], ["retake", false]);
    assert.deepEqual([at(live, B).group, at(live, C).group], ["progress", "progress"]);
    const ended = reviewPictures(runs.map((r) => ({ ...r, live: false }))).pictures;
    assert.deepEqual([at(ended, A).group, at(ended, A).retake], ["retake", { run: 2, why: "no bundle" }]);
    // a later run's verdict on it takes it out of the group
    const retaken = reviewPictures([
      ...runs.map((r) => ({ ...r, live: false })),
      run(3, "shoot_docs", false, [jobs(A)], { [A]: { png: { state: "unchanged" }, svg: { state: "updated" } } }),
    ]).pictures;
    assert.deepEqual([at(retaken, A).group, at(retaken, A).retake], ["changed", null]);
  });

  test("the Changed group is ordered by how much each changed, and a look comes first", () => {
    const runs = [
      run(1, "shoot_docs", false, [jobs(A, B, C)], {
        [A]: { png: { state: "updated" } },
        [B]: { png: { state: "updated" } },
        [C]: { png: { state: "updated", look: { why: "small", text: "small" } } },
      }),
    ];
    const share = { [A]: 0.5, [B]: 3 };
    const { groups } = reviewPictures(runs, { measure: (p) => share[p.out] });
    const by = Object.fromEntries(groups.map((g) => [g.key, g.pictures.map((p) => p.out)]));
    assert.deepEqual([by.look, by.changed], [[C], [B, A]]);
  });

  test("a picture the table no longer names, with no file, is left out unless it changed outside the runs", () => {
    const runs = [
      run(1, "shoot_docs", false, [jobs(A, B, C), { type: "failed", out: A, error: "boom" }], {
        [B]: { png: { state: "failed" } },
        [C]: { png: { state: "failed" } },
      }),
    ];
    const gone = (out) => out !== C;
    const outside = [{ out: B, status: "deleted" }];
    const { pictures } = reviewPictures(runs, { gone, outside });
    // A is gone; B is gone too, but its file was deleted outside the runs, which the commit has to know
    assert.deepEqual(
      pictures.map((p) => [p.out, p.group]),
      [
        [B, "outside"],
        [C, "failed"],
      ],
    );
  });

  test("a picture the table names with no file is Not taken yet until a run reports it", () => {
    const runs = [run(1, "shoot_docs", false, [jobs(A)], { [A]: { png: { state: "failed" } } })];
    const { pictures, groups } = reviewPictures(runs, { untaken: [A, B] });
    const at = (out) => pictures.find((p) => p.out === out);
    // B no run reported; A's run failed, which its own group says
    assert.deepEqual([at(B).group, at(B).untaken, at(A).group, at(A).untaken], ["untaken", true, "failed", false]);
    assert.deepEqual(
      groups.find((g) => g.key === "untaken").pictures.map((p) => p.out),
      [B],
    );
    assert.match(chipsOf(at(B)), /not taken yet/);
    assert.doesNotMatch(chipsOf(at(B)), /no verdict/);
  });

  test("a picture no run reported is changed outside the runs, and a verdict judged against another baseline needs a look", () => {
    const runs = [
      run(1, "shoot_docs", false, [jobs(A, B)], {
        [A]: { png: { state: "noise", against: "revision", baseline: "old" } },
        [B]: { png: { state: "updated", against: "disk", baseline: "old" } },
      }),
    ];
    const outside = [
      { out: B, status: "modified" },
      { out: C, status: "added" },
    ];
    const { pictures } = reviewPictures(runs, { outside, baseline: "new" });
    const at = (out) => pictures.find((p) => p.out === out);
    // C no run reported; B's PNG a run wrote, so the change is the session's
    assert.deepEqual(
      [at(C).group, at(C).outside, at(C).outsideParts, at(B).outside],
      ["outside", "added", ["png"], null],
    );
    assert.deepEqual([at(A).group, at(A).png.look.why], ["look", "baseline"]);
    assert.deepEqual([at(B).group, at(B).png.look], ["changed", undefined]);
    assert.equal(reviewPictures(runs, { baseline: "old" }).pictures.find((p) => p.out === A).group, "noise");
    // a commit that did not change A's picture leaves its verdict as it was
    const kept = reviewPictures(runs, { baseline: "new", stale: (out, hash) => !(out === A && hash === "old") });
    assert.deepEqual([kept.pictures.find((p) => p.out === A).group], ["noise"]);
    assert.match(chipsOf(at(C)), /changed outside the runs: added/);
  });

  test("a file no layer of the session wrote is changed outside the runs, whether a run reported its picture or not", () => {
    const F = "IDE/Images/F.png";
    // what a layer decides: a PNG written, put back or removed takes its SVG with it
    assert.deepEqual(
      ["updated", "new", "restored", "dark", "once", "noise", "unchanged", "failed"].map(
        (state) => wroteOf({ png: { state } }).png,
      ),
      [true, true, true, true, true, false, false, false],
    );
    assert.deepEqual(wroteOf({ png: { state: "updated" }, svg: { state: "unchanged" } }), { png: true, svg: true });
    assert.deepEqual(wroteOf({ png: { state: "noise" }, svg: { state: "unchanged" } }), { png: false, svg: false });
    assert.deepEqual(wroteOf({ svg: { state: "removed" } }), { png: false, svg: true });
    const runs = [
      run(1, "shoot_docs", false, [jobs(A, B, C, D, E)], {
        // the PNG and its SVG stayed: whatever they hold is what the run found
        [A]: { png: { state: "noise" }, svg: { state: "unchanged", why: "its PNG is not written" } },
        // the PNG stayed, and the run wrote the SVG (its bundle could not draw it again)
        [B]: { png: { state: "unchanged" }, svg: { state: "updated" } },
        // the PNG written, its SVG the same as the file's: the session judged both
        [C]: { png: { state: "updated" }, svg: { state: "unchanged" } },
        // the PNG put back as the baseline has it, with its SVG
        [D]: { png: { state: "restored" }, svg: { state: "updated" } },
        [E]: { png: { state: "unchanged" }, svg: { state: "unchanged" } },
      }),
      // a later run that leaves A as it is does not make its files the session's
      run(2, "shoot_docs", false, [jobs(A)], { [A]: { png: { state: "unchanged" }, svg: { state: "unchanged" } } }),
    ];
    const outside = [
      { out: A, status: "SVG modified", parts: { png: null, svg: "modified" } },
      { out: B, status: "SVG modified", parts: { png: null, svg: "modified" } },
      { out: C, status: "modified", parts: { png: "modified", svg: "modified" } },
      { out: D, status: "SVG modified", parts: { png: null, svg: "modified" } },
      { out: E, status: "modified", parts: { png: "modified", svg: "added" } },
      { out: F, status: "SVG added", parts: { png: null, svg: "added" } },
    ];
    const kept = { [E]: ["png", "svg"] };
    const { pictures, groups } = reviewPictures(runs, {
      outside,
      outsideKept: (out, parts) => JSON.stringify(kept[out]) === JSON.stringify(parts),
    });
    const at = (out) => pictures.find((p) => p.out === out);
    assert.deepEqual(
      [A, B, C, D, E, F].map((out) => [at(out).outside, at(out).outsideParts, at(out).outsideKept]),
      [
        ["SVG modified", ["svg"], false],
        [null, [], false],
        [null, [], false],
        [null, [], false],
        ["PNG modified, SVG added", ["png", "svg"], true],
        ["SVG added", ["svg"], false],
      ],
    );
    assert.deepEqual(
      groups.find((g) => g.key === "outside").pictures.map((p) => p.out),
      [A, E, F],
    );
    assert.match(chipsOf(at(E)), /kept from outside the runs: PNG modified, SVG added/);
    assert.match(chipsOf(at(A)), /changed outside the runs: SVG modified/);
  });

  test("a picture changed outside the runs is compared side by side, by a swipe, by blinking and by a map", () => {
    const baseline = { short: "abcd1234" };
    const pager = { filter: "all", place: { index: 0, total: 1 }, prev: null, next: null };
    const svg = {
      head: { src: "/file/head/x.svg", size: [800, 600] },
      docs: { src: "/file/docs/x.svg", size: [800, 600] },
    };
    const modes = (html) => [...html.matchAll(/data-set="(\w+)"/g)].map((m) => m[1]);
    // an SVG changed alone: its two versions compared, the map drawn by the page; the PNG shown once
    const svgOnly = outsideHtml({
      p: { out: A, outside: "SVG modified", outsideParts: ["svg"], outsideKept: false },
      ...pager,
      files: {
        head: { src: "/file/head/x.png", size: [800, 600] },
        docs: { src: "/file/docs/x.png", size: [800, 600] },
        svg,
      },
      map: "/map/outside/x.png",
      baseline,
    });
    assert.equal(svgOnly.match(/class="compare"/g).length, 1);
    assert.deepEqual(modes(svgOnly), ["side", "swipe", "blink", "map"]);
    assert.match(
      svgOnly,
      /<canvas class="diffmap" data-a="\/file\/head\/x.svg" data-b="\/file\/docs\/x.svg" width="800" height="600"/,
    );
    assert.match(svgOnly, /The PNG, as HEAD has it/);
    // a PNG changed: compared with HEAD's, the map the server's
    const pngToo = outsideHtml({
      p: { out: A, outside: "modified", outsideParts: ["png", "svg"], outsideKept: false },
      ...pager,
      files: {
        head: { src: "/file/head/x.png", size: [800, 600] },
        docs: { src: "/file/docs/x.png", size: [800, 600] },
        svg,
      },
      map: "/map/outside/x.png",
      baseline,
    });
    assert.equal(pngToo.match(/class="compare"/g).length, 2);
    assert.match(pngToo, /<div class="view mapview"><figure><span class="pic"><img src="\/map\/outside\/x.png"/);
    // an SVG with no version at HEAD: nothing to compare it with
    const added = outsideHtml({
      p: { out: A, outside: "SVG added", outsideParts: ["svg"], outsideKept: false },
      ...pager,
      files: { head: null, docs: { src: "/file/docs/x.png", size: [800, 600] }, svg: { ...svg, head: null } },
      map: null,
      baseline,
    });
    assert.doesNotMatch(added, /class="compare"/);
    assert.match(added, /HEAD has no SVG/);
  });

  test("a commit waits for every file changed outside the runs to be kept or put back, and takes the kept ones", () => {
    const pictures = [
      {
        out: A,
        png: { state: "noise" },
        svg: { state: "unchanged" },
        outside: "SVG modified",
        outsideParts: ["svg"],
        outsideKept: false,
      },
      { out: B, png: null, svg: null, outside: "modified", outsideParts: ["png"], outsideKept: true },
      {
        out: C,
        png: { state: "updated", by: "rule", build: 1501 },
        svg: { state: "updated" },
        outside: null,
        outsideParts: [],
      },
    ];
    const changes = [A.replace(/\.png$/, ".svg"), B, C, C.replace(/\.png$/, ".svg")].map((out) => ({
      path: `docs/${out}`,
      status: "modified",
    }));
    const plan = commitPlan({ pictures, changes, docsPrefix: "docs/", manifestPath: "m.json" });
    assert.deepEqual(plan.undecided, [A]);
    assert.deepEqual(
      plan.files.map((f) => [f.path, f.why]),
      [
        [`docs/${B}`, "changed outside the runs, kept by review"],
        [`docs/${C}`, "changed by the tool's verdict"],
        [`docs/${C.replace(/\.png$/, ".svg")}`, "written"],
      ],
    );
    assert.deepEqual(
      plan.leftOut.map((c) => c.path),
      [`docs/${A.replace(/\.png$/, ".svg")}`],
    );
    assert.equal(plan.counts.outsideKept, 1);
    assert.match(undecidedRefusal(plan), /1 picture changed outside the session's runs needs Keep or Put back first/);
    assert.equal(undecidedRefusal({ ...plan, undecided: [] }), null);
    assert.match(commitMessage(plan), /1 kept from outside the runs/);
  });

  test("a Needs a look chip names an earlier decision about other bytes in words, and other reasons by their key", () => {
    const earlier = { why: "earlier", text: "a review kept the new picture of other bytes" };
    const p = {
      out: A,
      png: { state: "updated", by: "rule", look: earlier },
      svg: { state: "updated", by: "rule", look: { why: "earlier", text: "a review accepted an SVG of other bytes" } },
    };
    const chips = chipsOf(p);
    assert.match(
      chips,
      /<span class="chip look" title="a review kept the new picture of other bytes">PNG: decided before, other bytes<\/span>/,
    );
    assert.match(
      chips,
      /<span class="chip look" title="a review accepted an SVG of other bytes">SVG: decided before, other bytes<\/span>/,
    );
    assert.doesNotMatch(chips, /: earlier</);
    const noise = chipsOf({
      out: A,
      png: { state: "updated", by: "rule", look: { why: "noise", text: "x" } },
      svg: null,
    });
    assert.match(noise, />PNG: noise<\/span>/);
  });

  test("a picture's allowances are chips, with the rule each makes as their tooltip", () => {
    const p = { out: A, png: { state: "unchanged", by: "rule" }, svg: null };
    assert.doesNotMatch(chipsOf(p), /allowance/);
    assert.doesNotMatch(chipsOf(p, { build: 1501 }), /allowance/);
    const chips = chipsOf(p, { png: { noise: { levels: 24 } }, svg: { ignore: [[0, 0, 2, 2]] } });
    assert.match(
      chips,
      /<span class="chip review" title="PNG allowance: within noise when no pixel is more than 24 levels off[^"]*">PNG: allowance<\/span>/,
    );
    assert.match(
      chips,
      /<span class="chip review" title="SVG allowance: [^"]*1 rectangle left out">SVG: allowance<\/span>/,
    );
  });

  test("a picture the run takes once, or the dark one's light picture, is deleted only when its file is there", () => {
    const p = { out: D, png: { state: "dark" }, svg: null, progress: false, failed: null };
    assert.equal(
      groupOf(p, () => true),
      "deleted",
    );
    assert.equal(
      groupOf(p, () => false),
      "unchanged",
    );
    assert.equal(
      groupOf({ ...p, png: { state: "new" } }, () => false),
      "added",
    );
  });

  test("the filters: no SVG after the verdicts are applied, and a picture's neighbours in a list", () => {
    const pictures = [
      { out: A, svg: { state: "new" } },
      { out: B, svg: { state: "not written" } },
      { out: C, svg: null },
      { out: E, svg: { state: "unchanged" }, group: "look" },
    ];
    const exists = (f) => f === "IDE/Images/E.svg";
    assert.deepEqual(
      pictures.map((p) => hasSvg(p, exists)),
      [true, false, false, true],
    );
    assert.deepEqual(
      filterPictures(pictures, "nosvg", { exists }).map((p) => p.out),
      [B, C],
    );
    assert.deepEqual(
      filterPictures(pictures, "look").map((p) => p.out),
      [E],
    );
    assert.deepEqual(
      filterPictures(pictures, "overridden", { overridden: (out) => out === A }).map((p) => p.out),
      [A],
    );
    assert.equal(filterPictures(pictures, "nonsense").length, 4);
    // PNG updated: the pictures whose PNG verdict is "updated", by the tool or a review, in path
    // order whatever their group
    const updated = [
      { out: E, png: { state: "updated" }, group: "changed" },
      { out: C, png: { state: "updated", by: "decision" }, group: "look" },
      { out: B, png: { state: "restored" }, group: "noise" },
      { out: A, png: { state: "new" }, group: "added" },
      { out: D, png: null, svg: { state: "updated" }, group: "changed" },
    ];
    assert.deepEqual(
      filterPictures(updated, "updated").map((p) => p.out),
      [C, E],
    );
    assert.deepEqual(
      updated.map((p) => p.out),
      [E, C, B, A, D],
      "the list it is given stays in its order",
    );
    const { index, prev, next } = neighbours(pictures, B);
    assert.deepEqual([index, prev.out, next.out], [1, A, C]);
    assert.deepEqual(neighbours(pictures, "x.png"), { index: -1, prev: null, next: null });
  });

  test("an error writing a picture names the processes that hold it, when its code says one may", () => {
    const err = (code, message) => Object.assign(new Error(message), { code, path: "D:\\docs\\A.png" });
    const busy = err("UNKNOWN", "UNKNOWN: unknown error, open 'D:\\docs\\A.png'");
    const asked = [];
    const held = (file) => {
      asked.push(file);
      return [
        { pid: 12, app: "Windows PowerShell", name: "powershell" },
        { pid: 34, app: "Some App", name: null },
      ];
    };
    assert.equal(
      holderText(busy, { holders: held }),
      "UNKNOWN: unknown error, open 'D:\\docs\\A.png'; held by powershell.exe (pid 12), Some App (pid 34)",
    );
    assert.deepEqual(asked, ["D:\\docs\\A.png"]);
    assert.match(
      holderText(err("EBUSY", "EBUSY: busy"), { holders: () => [] }),
      /^EBUSY: busy; no process holds it now$/,
    );
    assert.match(
      holderText(err("EPERM", "EPERM: no"), {
        holders: () => {
          throw new Error("RmStartSession: 5\nmore");
        },
      }),
      /^EPERM: no; who holds it could not be asked: RmStartSession: 5$/,
    );
    // any other error, and one with no path, as it is, and nobody asked
    assert.equal(holderText(err("ENOENT", "ENOENT: gone"), { holders: held }), "ENOENT: gone");
    assert.equal(holderText(new Error("plain"), { holders: held }), "plain");
    assert.equal(asked.length, 1);
    // the PowerShell's answer read: a BOM dropped, an error thrown
    const run = (answer) => () => answer;
    assert.deepEqual(
      fileHolders("D:\\docs\\A.png", { run: run('\u{FEFF}{"result":[{"pid":1,"app":"a","name":"b"}]}') }),
      [{ pid: 1, app: "a", name: "b" }],
    );
    assert.deepEqual(fileHolders("D:\\docs\\A.png", { run: run('{"result":null}') }), []);
    assert.throws(() => fileHolders("D:\\docs\\A.png", { run: run('{"error":"RmGetList: 5"}') }), /RmGetList: 5/);
  });

  test("a picture page keeps the list it was opened from: the picture back in its group, by path, or in Changed by measure", () => {
    const pic = (out, group, measure = 0) => ({ out, group, measure });
    const list = [
      pic("a.png", "look"),
      pic("c.png", "look"),
      pic("x.png", "changed", 9),
      pic("y.png", "changed", 1),
      pic("b.png", "noise"),
      pic("d.png", "noise"),
    ];
    const outs = (l) => l.map((p) => `${p.out}:${p.group}`);
    // b, decided out of Needs a look into Only noise, goes back between a and c
    assert.deepEqual(outs(pinnedList(list, list[4], "look")), [
      "a.png:look",
      "b.png:look",
      "c.png:look",
      "x.png:changed",
      "y.png:changed",
      "d.png:noise",
    ]);
    // the filtered list of Needs a look, which no longer holds it
    assert.deepEqual(outs(pinnedList(list.slice(0, 2), list[4], "look")), ["a.png:look", "b.png:look", "c.png:look"]);
    // in Changed by measure, most first
    assert.deepEqual(outs(pinnedList(list, pic("m.png", "noise", 5), "changed")).slice(2, 5), [
      "x.png:changed",
      "m.png:changed",
      "y.png:changed",
    ]);
    // a group the list has none of comes where GROUPS puts it: Not taken yet, before Changed
    assert.deepEqual(outs(pinnedList(list, list[5], "untaken")).slice(2, 4), ["d.png:untaken", "x.png:changed"]);
    // and after every group of the list
    assert.equal(outs(pinnedList(list, list[0], "failed")).at(-1), "a.png:failed");
    // a picture in its group already: the list itself
    assert.equal(pinnedList(list, list[1], "look"), list);
    // PNG updated keeps a picture a decision took out of it in its place by path
    const byPath = [pic("a.png", "changed"), pic("c.png", "look"), pic("e.png", "changed")];
    assert.deepEqual(outs(pinnedByPath(byPath, pic("d.png", "noise"))), [
      "a.png:changed",
      "c.png:look",
      "d.png:noise",
      "e.png:changed",
    ]);
    assert.equal(outs(pinnedByPath(byPath, pic("z.png", "noise"))).at(-1), "z.png:noise");
    assert.equal(outs(pinnedByPath(byPath, pic("0.png", "noise")))[0], "0.png:noise");
    assert.equal(pinnedByPath(byPath, byPath[1]), byPath);
    assert.equal(hrefs.picture(A, "updated", "changed"), `/picture/${A}?filter=updated`);
    // a picture page's address: its filter, or with none, the group it was opened in
    assert.equal(hrefs.picture(A, "all", "look"), `/picture/${A}?group=look`);
    assert.equal(hrefs.picture(A, "look", "noise"), `/picture/${A}?filter=look`);
    assert.equal(hrefs.picture(A), `/picture/${A}`);
  });

  test("a picture of program windows is a group of its own, PNG only, unless its PNG changed", () => {
    const why = WINDOW_WHY;
    const svg = svgVerdict({ state: "not written", why, window: true });
    assert.equal(svg.window, true);
    assert.equal("window" in svgVerdict({ state: "not written", why: "refused" }), false);
    const exists = () => true;
    const at = (png, part = svg) => ({ out: A, png: { state: png, look: null }, svg: part });
    assert.equal(groupOf(at("unchanged"), exists), "windows");
    assert.equal(groupOf(at("noise"), exists), "windows");
    assert.equal(groupOf(at("updated"), exists), "changed");
    assert.equal(groupOf(at("new"), exists), "added");
    // and so is an animation, which has no SVG either
    const film = (png) => ({
      out: "IDE/Images/V.light.webp",
      png: { state: png, look: null },
      svg: svgVerdict({ state: "not written", why: ANIMATION_WHY }),
    });
    assert.equal(groupOf(film("unchanged"), exists), "animations");
    assert.equal(groupOf(film("noise"), exists), "animations");
    assert.equal(groupOf(film("updated"), exists), "changed");
    assert.equal(groupOf(film("new"), exists), "added");
    assert.deepEqual(filterPictures([film("unchanged"), at("unchanged", null)], "nosvg", { exists: () => false }), [
      at("unchanged", null),
    ]);
    // its chips call it an animation, say which frames differ, and say nothing of an SVG
    const chips = chipsOf({
      ...film("updated"),
      png: {
        state: "updated",
        look: null,
        live: [[1, 2, 3, 4]],
        frameChanges: { changed: ["draw"], retimed: [], added: [], removed: [], loop: false, reordered: false },
      },
    });
    assert.match(chips, /Animation: /);
    assert.match(chips, /frames: 1 frame changed \(draw\)/);
    assert.match(chips, /live page left out/);
    assert.doesNotMatch(chips, /PNG:|SVG:/);
    // a run before the mark said the same of References_Detail, whose shot turned its SVG off:
    // that is no mark
    assert.equal(
      groupOf(at("unchanged", { state: "not written", why: "the picture is not a single capture" }), exists),
      "unchanged",
    );
    assert.equal(groupOf(at("unchanged", { state: "not written", why: "refused" }), exists), "unchanged");
    // the No SVG filter leaves them out, and their chip says why there is none
    assert.deepEqual(filterPictures([at("unchanged")], "nosvg", { exists: () => false }), []);
    assert.match(chipsOf(at("unchanged")), /SVG: PNG only: a program's window/);
  });

  test("a commit takes the session's own files that git reports changed, and says what it did to each", () => {
    const I = "IDE/Images/";
    const pictures = [
      {
        out: `${I}A.png`,
        png: { state: "updated", by: "rule", build: 1501 },
        svg: { state: "updated", by: "rule", stats: { pct96: 0.1 } },
      },
      { out: `${I}B.light.png`, png: { state: "dark", by: "rule" }, svg: null },
      { out: `${I}C.png`, png: { state: "restored", by: "decision" }, svg: null },
      // written by the rule, but only with its allowance: 0.4% is past the default bar
      {
        out: `${I}D.png`,
        png: { state: "new", by: "rule", build: 1502 },
        svg: { state: "new", by: "rule", stats: { pct96: 0.4 } },
      },
      {
        out: `${I}E.png`,
        png: { state: "updated", by: "decision", build: 1501 },
        svg: { state: "new", by: "decision" },
      },
      { out: `${I}F.png`, png: null, svg: null, outside: "modified" },
      { out: `${I}G.png`, png: null, svg: { state: "removed", by: "rule" } },
      // a retake whose picture is as HEAD has it: nothing to commit, and not counted
      { out: `${I}H.png`, png: { state: "unchanged", by: "rule" }, svg: { state: "unchanged" } },
      // a review took a capture that HEAD now has: judged by that decision, but nothing kept against the tool
      { out: `${I}J.png`, png: { state: "unchanged", by: "decision" }, svg: null },
    ];
    const changes = [
      ["docs/IDE/Images/A.png", "modified"],
      ["docs/IDE/Images/A.svg", "modified"],
      ["docs/IDE/Images/B.light.png", "deleted"],
      ["docs/IDE/Images/B.light.svg", "deleted"],
      ["docs/IDE/Images/D.png", "added"],
      ["docs/IDE/Images/D.svg", "added"],
      ["docs/IDE/Images/E.png", "modified"],
      ["docs/IDE/Images/E.svg", "added"],
      ["docs/IDE/Images/F.png", "modified"],
      ["docs/IDE/Images/G.svg", "deleted"],
      ["README.md", "modified"],
      ["test/shots/manifest.json", "modified"],
    ].map(([p, status]) => ({ path: p, status }));
    const plan = commitPlan({
      pictures,
      changes,
      docsPrefix: "docs/",
      manifestPath: "test/shots/manifest.json",
      entry: (out) =>
        ({
          [`${I}C.png`]: { png: { decision: { keep: "old", capture: "c" } } },
          [`${I}D.png`]: { svg: { bar: { share: 1 } } },
          [`${I}J.png`]: { png: { decision: { keep: "new", capture: "j" } } },
        })[out] ?? null,
    });
    assert.deepEqual(
      plan.files.map((f) => [f.path.replace("docs/IDE/Images/", ""), f.status, f.part, f.why]),
      [
        ["A.png", "modified", "png", "changed by the tool's verdict"],
        ["A.svg", "modified", "svg", "written"],
        ["B.light.png", "deleted", "png", "removed: the dark picture's pixels"],
        ["B.light.svg", "deleted", "svg", "removed"],
        ["D.png", "added", "png", "new"],
        ["D.svg", "added", "svg", "written: accepted by its allowance"],
        ["E.png", "modified", "png", "taken by review, against the tool's verdict"],
        ["E.svg", "added", "svg", "written: accepted by review"],
        ["G.svg", "deleted", "svg", "removed"],
        ["test/shots/manifest.json", "modified", "manifest", "the review's decisions and allowances, and the builds"],
      ],
    );
    assert.equal(plan.files[0].out, `${I}A.png`);
    assert.deepEqual(
      plan.leftOut.map((c) => c.path),
      ["docs/IDE/Images/F.png", "README.md"],
    );
    assert.deepEqual(plan.counts, {
      changed: 2,
      created: 1,
      taken: 1,
      kept: 1,
      dropped: 1,
      svgWritten: 3,
      svgByAllowance: 1,
      svgByReview: 1,
      svgRemoved: 2,
      outsideKept: 0,
      pages: 0,
      manifest: true,
    });
    // F, changed outside the runs and not decided, holds the commit back
    assert.deepEqual(plan.undecided, [`${I}F.png`]);
    assert.equal(plan.build, 1502);
    assert.equal(
      commitMessage(plan),
      "Screenshots retaken on BETA 1502: 2 pictures changed (1 new), 1 taken by review, 1 kept at HEAD by review, 1 light picture removed; 3 SVGs written (1 by allowance, 1 by review), 2 removed",
    );

    // the plan's own example, a replay alone, the manifest alone, and nothing
    const none = Object.fromEntries(Object.keys(plan.counts).map((k) => [k, k === "manifest" ? false : 0]));
    const counts = (c) => ({ ...none, ...c });
    assert.equal(
      commitMessage({
        counts: counts({ changed: 39, kept: 3, svgWritten: 35, svgByAllowance: 2, svgRemoved: 1 }),
        build: 1501,
      }),
      "Screenshots retaken on BETA 1501: 39 pictures changed, 3 kept at HEAD by review; 35 SVGs written (2 by allowance), 1 removed",
    );
    assert.equal(
      commitMessage({ counts: counts({ svgWritten: 1, manifest: true }), build: null }),
      "Screenshot SVGs drawn again: 1 SVG written",
    );
    assert.equal(
      commitMessage({ counts: counts({ svgRemoved: 2 }), build: null }),
      "Screenshot SVGs drawn again: 2 SVGs removed",
    );
    assert.equal(
      commitMessage({ counts: counts({ kept: 1, manifest: true }), build: null }),
      "Screenshots reviewed: 1 kept at HEAD by review",
    );
    assert.equal(
      commitMessage({ counts: counts({ manifest: true }), build: null }),
      "Screenshot review: the manifest's decisions and allowances",
    );
    assert.equal(commitMessage({ counts: counts({}), build: null }), null);
    assert.deepEqual(commitPlan({ pictures, changes: [], docsPrefix: "docs/", manifestPath: "m.json" }).files, []);
  });

  test("a commit takes the size of each dark picture committed on the pages that show it, without their other changes", () => {
    const I = "IDE/Images/";
    const pictures = [
      { out: `${I}A.png`, png: { state: "updated", by: "rule", build: 1501 }, svg: null },
      { out: `${I}A.light.png`, png: { state: "updated", by: "rule", build: 1501 }, svg: null },
      { out: `${I}B.light.png`, png: { state: "dark", by: "rule" }, svg: null },
    ];
    const changes = [
      ["docs/IDE/Images/A.png", "modified"],
      ["docs/IDE/Images/A.light.png", "modified"],
      ["docs/IDE/Images/B.light.png", "deleted"],
      ["docs/IDE/One.md", "modified"],
      ["docs/IDE/Two.md", "modified"],
    ].map(([p, status]) => ({ path: p, status }));
    const asked = [];
    const plan = commitPlan({
      pictures,
      changes,
      docsPrefix: "docs/",
      manifestPath: "test/shots/manifest.json",
      pages: (outs) => {
        asked.push(outs);
        return [
          { path: "docs/IDE/One.md", outs: [`${I}A.png`], partial: false },
          { path: "docs/IDE/Two.md", outs: [`${I}A.png`], partial: true },
          // HEAD's sizes are wrong, but the working tree has not changed the page: not the session's
          { path: "docs/IDE/Three.md", outs: [`${I}A.png`], partial: false },
        ];
      },
    });
    // only the dark picture committed is asked about: a light one is not shown by name, a removed one not at all
    assert.deepEqual(asked, [[`${I}A.png`]]);
    assert.deepEqual(
      plan.files.filter((f) => f.part === "page").map((f) => [f.path, f.why]),
      [
        ["docs/IDE/One.md", "the size of A.png"],
        ["docs/IDE/Two.md", "the size of A.png, without the page's other changes"],
      ],
    );
    // a page whose other changes stay is listed as left out too
    assert.deepEqual(
      plan.leftOut.map((c) => c.path),
      ["docs/IDE/Two.md"],
    );
    assert.equal(plan.counts.pages, 2);
    assert.equal(
      commitMessage(plan),
      "Screenshots retaken on BETA 1501: 2 pictures changed, 1 light picture removed; their sizes set on 2 pages",
    );
  });

  test("an address encodes each segment of a path, and a loupe crops and enlarges its region", () => {
    assert.equal(hrefs.picture("IDE/Images/A b#.png", "look"), "/picture/IDE/Images/A%20b%23.png?filter=look");
    assert.equal(hrefs.picture(A, "all"), `/picture/${A}`);
    assert.equal(encodePath("a/b c"), "a/b%20c");
    const html = loupesHtml(
      [{ x0: 100, y0: 50, x1: 130, y1: 60, pixels: 300, core: 40 }],
      [400, 200],
      { src: "/o", label: "HEAD" },
      { src: "/n", label: "new" },
    );
    // 30 x 10 px with 6 px round it, enlarged 4 times
    assert.match(
      html,
      /width:168px;height:88px;background-image:url\('\/o'\);background-size:1600px 800px;background-position:-376px -176px/,
    );
    assert.match(html, /HEAD \| new: 30 x 10 px at 100, 50/);
    assert.equal(loupesHtml([], [400, 200], {}, {}), "");
  });

  test("a capture that is HEAD's picture byte for byte offers no choice of picture, only the way back from a decision", () => {
    const page = (png, against = "revision") =>
      detailHtml({
        p: { out: A, group: "look", png: { run: 1, regions: [], regionCount: 0, ...png, against }, svg: null },
        filter: "all",
        place: { index: 0, total: 1, group: "look" },
        prev: null,
        next: null,
        files: { head: { src: "/h", size: [4, 4] }, capture: { src: "/c", size: [4, 4] } },
        maps: {},
        rules: { png: pngRule(null), svg: svgRule(null) },
        build: null,
        baseline: { hash: "a".repeat(40), short: "aaaaaaaa" },
      });
    const same = page({ state: "unchanged", by: "rule" });
    assert.match(same, /nothing to keep or take/);
    assert.doesNotMatch(same, /Take the new capture|Back to the rule/);
    assert.match(page({ state: "unchanged", by: "decision" }), /Back to the rule/);
    // the file is the capture and differs from HEAD's: keeping the old picture puts HEAD's back
    assert.match(page({ state: "unchanged", by: "rule" }, "disk"), /Keep the old picture/);
  });

  test("an SVG that stays with its PNG can be accepted in place of the file's, and not refused", () => {
    const page = (svg) =>
      detailHtml({
        p: {
          out: A,
          group: "look",
          png: { run: 1, state: "unchanged", by: "rule", against: "revision", regions: [], regionCount: 0 },
          svg: { run: 1, svg: "pictures/A.svg", regions: [], faithful: true, by: "rule", share: 0, ...svg },
        },
        filter: "all",
        place: { index: 0, total: 1, group: "look" },
        prev: null,
        next: null,
        files: { head: { src: "/h", size: [4, 4] }, capture: { src: "/c", size: [4, 4] } },
        maps: {},
        rules: { png: pngRule(null), svg: svgRule(null) },
        build: null,
        baseline: { hash: "a".repeat(40), short: "aaaaaaaa" },
      });
    const stays = page({ state: "unchanged", why: "its PNG is not written" });
    assert.match(stays, />Accept this SVG in place of the file's</);
    assert.doesNotMatch(stays, />No SVG</);
    assert.match(page({ state: "updated", why: null }), />No SVG</);
  });

  test("the SVG's pictures zoom on a click, each at its device size", () => {
    const html = detailHtml({
      p: {
        out: A,
        group: "look",
        png: null,
        svg: { run: 1, state: "unchanged", svg: "pictures/A.svg", regions: [], faithful: true, by: "rule", share: 0 },
      },
      filter: "all",
      place: { index: 0, total: 1, group: "look" },
      prev: null,
      next: null,
      files: { svgPng: { src: "/p", size: [380, 674] }, svg: { src: "/s", size: [380, 674] } },
      maps: { svg: "/m" },
      rules: { png: pngRule(null), svg: svgRule(null) },
      build: null,
      baseline: { hash: "a".repeat(40), short: "aaaaaaaa" },
    });
    // the three pictures in a group that zooms, its panel after it, closed, with its levels
    assert.match(html, /<div class="trio zoomable" data-zoom-w="380" data-zoom-h="674"/);
    assert.match(html, /<div class="zoom" hidden>/);
    for (const k of [2, 4, 8, 16]) assert.match(html, new RegExp(`data-zoom-level="${k}"`));
    // the page's script draws each picture at its device size, an SVG rasterised there
    assert.match(html, /drawImage\(img, 0, 0, w, h\)/);
  });

  test("a picture's page offers no replay without a bundle, and fetches itself again when the runs change", () => {
    const page = (bundled) =>
      detailHtml({
        p: { out: A, group: "look", png: null, svg: null },
        filter: "all",
        place: { index: 0, total: 1, group: "look" },
        prev: null,
        next: null,
        files: { head: { src: "/h", size: [4, 4] } },
        maps: {},
        rules: { png: pngRule(null), svg: svgRule(null) },
        build: null,
        baseline: { hash: "a".repeat(40), short: "aaaaaaaa" },
        bundled,
      });
    const replay = (html) => /<button[^>]*>Replay its SVG</.exec(html)[0];
    assert.match(replay(page(false)), / disabled title="the bundle cache has no bundle of this picture/);
    assert.doesNotMatch(replay(page(true)), /disabled/);
    assert.doesNotMatch(replay(page(null)), /disabled/);
    // an update that names no picture of the page but says the runs changed: the run buttons
    assert.match(page(true), /if \(me && !d\.runs && !\(d\.outs \|\| \[\]\)\.includes\(me\)\) return;/);
  });

  test("a strength map is drawn as changeMap draws the two pictures it was measured on", () => {
    const img = (shade) => {
      const rgba = new Uint8Array(30 * 20 * 4);
      for (let i = 0; i < 600; i++) rgba.set([i % 7 === 0 ? shade : 40, 60, 80, 255], i * 4);
      return decodePng(Buffer.from(encodePng({ width: 30, height: 20, rgba })));
    };
    const [a, b] = [img(40), img(200)];
    assert.deepEqual(Buffer.from(strengthPicture(strengthOf(a, b), b)), Buffer.from(changeMap(a, b)));
    assert.throws(() => strengthPicture(strengthOf(a, b), { ...b, width: 29 }), /30 x 20 px/);
  });

  test("a run's verdict as the review applied it takes each part the review applied", () => {
    const v = { png: { state: "updated" }, svg: { state: "new" } };
    assert.equal(appliedVerdict(v, null), v);
    assert.equal(appliedVerdict(null, { done: ["png"] }), null);
    assert.deepEqual(appliedVerdict(v, { done: ["png"], png: { state: "noise" }, svg: null }), {
      png: { state: "noise" },
      svg: { state: "new" },
    });
  });

  test("every picture of the table, with why one has no SVG from the newest verdict that says", () => {
    const shots = [
      { out: "IDE/Images/W.png", setup: "programs", once: true, window: true },
      { out: A, setup: "s", once: false, window: false },
      { out: B, setup: "s", once: false, window: false },
      { out: C, setup: "s", once: false, window: false },
      { out: E, setup: "s", once: false, window: false },
      { out: "IDE/Images/Gone.png", setup: "s", once: false, window: false },
    ];
    const files = new Set([
      "IDE/Images/W.png",
      A,
      "IDE/Images/A.light.png",
      "IDE/Images/A.svg",
      B,
      "IDE/Images/B.light.png",
      C,
      E,
      "IDE/Images/E.svg",
    ]);
    const refused = { state: "not written", faithful: false, share: 0.4 };
    const unjudged = { state: "unchanged", why: "its PNG is not written", faithful: null };
    const verdicts = {
      // the newest verdict says nothing, the one before it does
      "IDE/Images/A.light.png": [
        { svg: unjudged, where: { session: null, run: 3 } },
        { svg: refused, where: { session: "abc1234", run: 2 } },
      ],
      [B]: [{ svg: { state: "unchanged", faithful: true }, where: { session: null, run: 1 } }],
    };
    const { pictures, groups } = allPictures({
      shots,
      exists: (p) => files.has(p),
      entry: (out) => (out === E ? { build: 1034, svg: { bar: { levels: 96, share: 1 } } } : null),
      verdicts: (out) => verdicts[out] ?? [],
    });
    const at = (out) => pictures.find((p) => p.out === out);
    assert.deepEqual(
      groups.map((g) => [g.key, g.pictures.map((p) => p.out)]),
      [
        ["windows", ["IDE/Images/W.png"]],
        ["animations", []],
        // by reason, then path: accepted, refused, unknown
        ["nosvg", ["IDE/Images/B.png", "IDE/Images/A.light.png", "IDE/Images/B.light.png", C]],
        ["missing", ["IDE/Images/Gone.png"]],
        ["overridden", [E]],
        ["uncaptured", []],
        ["svg", [A]],
      ],
    );
    assert.deepEqual(at("IDE/Images/A.light.png").reason, {
      why: "refused",
      text: "refused: 0.4% of its pixels strongly off its PNG",
      where: { session: "abc1234", run: 2 },
    });
    assert.equal(at(B).reason.why, "accepted");
    assert.match(at(B).reason.text, /^drawn and accepted, but not written: its PNG was not written$/);
    assert.deepEqual(at(C).reason, { why: "unknown", text: "no verdict of any session says why", where: null });
    assert.equal(at("IDE/Images/W.png").reason.why, "window");
    // a light picture not under docs is the dark one's pixels: the dark one is shown in both themes
    assert.equal(at(C).bothThemes, true);
    assert.equal(at(A).bothThemes, false);
    assert.equal(
      pictures.some((p) => p.out === "IDE/Images/C.light.png"),
      false,
    );
    assert.equal(at(E).build, 1034);
    assert.equal(noSvgReason(unjudged), null);
    assert.deepEqual(noSvgReason({ state: "not written", why: "its shot draws no SVG of it" }), {
      why: "none",
      text: "its shot draws no SVG of it",
    });
  });

  test("an image no shot takes is listed, unless a script makes it or it is the favicon", () => {
    const hand = ["Features/Hand.png", "Tutorials/Hand.webp"];
    const images = [
      A,
      "IDE/Images/A.light.png",
      "IDE/Images/A.svg",
      "IDE/Images/A.light.svg",
      ...hand,
      "Tutorials/Diagram.svg",
      "assets/images/gantt.svg",
      "assets/thumbnails/yt-x.jpg",
      "favicon.png",
    ];
    const files = new Set([...images, "Tutorials/Diagram.dot"]);
    const { pictures, groups } = allPictures({
      shots: [{ out: A, setup: "s", once: false, window: false }],
      exists: (p) => files.has(p),
      images,
    });
    assert.deepEqual(
      groups.find((g) => g.key === "uncaptured").pictures.map((p) => p.out),
      hand,
    );
    assert.deepEqual(
      pictures.filter((p) => p.uncaptured).map((p) => p.out),
      hand,
    );
    assert.deepEqual(
      pictures.find((p) => p.out === hand[1]),
      {
        out: hand[1],
        setup: null,
        window: false,
        once: false,
        png: true,
        svg: false,
        bothThemes: false,
        build: null,
        reason: null,
        group: "uncaptured",
        uncaptured: true,
      },
    );
    // one with an SVG of its own that no shot takes is listed as well, and neither is a diagram
    assert.deepEqual(
      allPictures({ shots: [], exists: () => false, images: ["Hand.svg"] }).pictures.map((p) => p.out),
      ["Hand.svg"],
    );
  });

  test("an image no shot takes can be looked at, and offers nothing a run would do", () => {
    const p = {
      out: "Features/Hand.webp",
      setup: null,
      window: false,
      once: false,
      png: true,
      svg: false,
      bothThemes: false,
      build: null,
      reason: null,
      group: "uncaptured",
      uncaptured: true,
    };
    const all = allHtml({
      groups: [{ key: "uncaptured", title: "No automated capture", pictures: [p] }],
      baseline: { short: "abc" },
    });
    assert.match(all, /No automated capture \(1\)/);
    assert.match(all, /no automated capture<\/span>/);
    assert.ok(all.includes(`src="${hrefs.docs(p.out)}"`));
    assert.doesNotMatch(all, /<input[^>]*data-pick/);
    const plain = plainHtml({
      p,
      place: { index: 0, total: 1 },
      files: { head: null, docs: { src: hrefs.docs(p.out), size: null }, svg: null },
      baseline: { short: "abc" },
    });
    assert.match(plain, /No tool takes this image/);
    assert.doesNotMatch(plain, /Retake|Replay|size unknown|HEAD \(abc\)/);
    assert.ok(plain.includes(`<img src="${hrefs.docs(p.out)}" alt="The file">`));
  });

  test("the page of every picture says why each has no SVG, offers their replay, and a picture's plain page its runs", () => {
    const p = {
      out: C,
      setup: "s",
      window: false,
      once: false,
      png: true,
      svg: false,
      bothThemes: true,
      build: null,
      reason: {
        why: "refused",
        text: "refused: 0.4% of its pixels strongly off its PNG",
        where: { session: "abc1234", run: 2 },
      },
      group: "nosvg",
    };
    const html = allHtml({
      groups: [{ key: "nosvg", title: "No SVG", pictures: [p] }],
      baseline: { short: "aaaaaaaa" },
      bundled: () => true,
    });
    assert.match(html, /<a href="\/all" aria-current="page">All pictures<\/a>/);
    assert.match(html, /no SVG: refused/);
    assert.match(html, /refused: 0\.4% of its pixels strongly off its PNG \(run 2 of session abc1234\)/);
    assert.match(html, /one picture for both themes/);
    assert.match(html, /build unknown/);
    const replay = /data-act="([^"]*)"[^>]*>Judge their SVGs again from their bundles \(1\)/.exec(html);
    assert.deepEqual(JSON.parse(replay[1].replace(/&quot;/g, '"')), { kind: "replay", pictures: [C], recheck: true });
    assert.deepEqual(runOf({ kind: "replay", pictures: [C], recheck: true }, { hash: "a".repeat(40) }), {
      tool: "replay",
      args: ["--only", onlyOf([C]), "--recheck", "--against", "a".repeat(40)],
    });
    // with no bundle, no replay, and the card says so
    const none = allHtml({
      groups: [{ key: "nosvg", title: "No SVG", pictures: [p] }],
      baseline: { short: "aaaaaaaa" },
      bundled: () => false,
    });
    assert.doesNotMatch(none, /Judge their SVGs again/);
    assert.match(none, /no bundle/);
    const plain = plainHtml({
      p,
      place: { index: 0, total: 1 },
      prev: null,
      next: null,
      files: { head: null, docs: { src: hrefs.docs(C), size: [80, 60] }, svg: null },
      baseline: { short: "aaaaaaaa" },
      bundled: true,
    });
    assert.match(plain, /<body data-out="IDE\/Images\/C\.png">/);
    assert.match(plain, />Retake this picture</);
    assert.match(plain, />Replay its SVG</);
    assert.match(plain, /1 of 1 · All pictures/);
    // a program's window offers a retake only
    const windowPage = plainHtml({
      p: { ...p, window: true, reason: { why: "window", text: "a window", where: null } },
      place: { index: 0, total: 1 },
      prev: null,
      next: null,
      files: { head: null, docs: null, svg: null },
      baseline: { short: "aaaaaaaa" },
    });
    assert.doesNotMatch(windowPage, />Replay its SVG</);
  });
});

describe("the screenshot review's writes under docs (shot-verdicts.mjs)", () => {
  const A = "IDE/Images/A.png";
  // A grey picture 40 x 30, with a bright block when `block`.
  const grey = (block) => {
    const rgba = new Uint8Array(40 * 30 * 4);
    for (let i = 0; i < 1200; i++) {
      const [x, y] = [i % 40, Math.floor(i / 40)];
      const s = block && x >= 10 && x < 30 && y >= 8 && y < 22 ? 250 : 40;
      rgba.set([s, s, s, 255], i * 4);
    }
    return Buffer.from(encodePng({ width: 40, height: 30, rgba }));
  };
  const OLD = grey(false);
  const NEW = grey(true);
  const QUIET = { width: 40, height: 30, data: new Uint8Array(1200) };

  test("a verdict read while the run writes it is not applied, and is applied when called again", (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-verdicts-read-"));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const docs = path.join(root, "docs");
    fs.mkdirSync(path.join(docs, "IDE", "Images"), { recursive: true });
    fs.writeFileSync(path.join(docs, A), OLD);
    const base = "a".repeat(40);
    const session = openSession(root, () => ({ hash: base, short: "aaaaaaaa", build: 1010 }));
    const revision = { hash: base, short: "aaaaaaaa", bytes: () => OLD, read: () => new Map() };
    const applier = createApplier({
      session,
      docsRoot: docs,
      bundlesRoot: null,
      revision: () => revision,
      manifest: () => openManifest(path.join(root, "manifest.json")),
    });
    session.addRun({ tool: "shoot_docs", args: ["--against", base] });
    const stage = runPaths(root, 1).stage;
    const fate = {
      state: "updated",
      write: NEW,
      against: "revision",
      size: { w: 40, h: 30 },
      dark: null,
      by: "rule",
      earlier: null,
    };
    writeVerdict(
      stage,
      A,
      "png",
      pngVerdict({ decision: fate, review: null, build: 1501, staged: stageCapture(stage, A, NEW, null) }),
    );
    // the file as a reader met it while the run wrote it in place: empty
    const file = stagedFiles(stage, A).verdict;
    const whole = fs.readFileSync(file);
    fs.writeFileSync(file, "");
    assert.equal(applier.arrive(1, A, "png"), false);
    assert.match(applier.errors.get(A), /run 1's verdict could not be read/);
    assert.deepEqual(fs.readFileSync(path.join(docs, A)), OLD);
    fs.writeFileSync(file, whole);
    assert.equal(applier.arrive(1, A, "png"), true);
    assert.equal(applier.errors.has(A), false);
    assert.deepEqual(fs.readFileSync(path.join(docs, A)), NEW);
    // a staged file is renamed into place: no temporary file is left beside it
    assert.deepEqual(
      fs.readdirSync(path.dirname(file)).filter((f) => f.endsWith(".tmp")),
      [],
    );
  });

  test("the pages that show a picture declare the size its file has, at the scale its capture records, as each layer is applied and undone", (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-verdicts-sizes-"));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const docs = path.join(root, "docs");
    fs.mkdirSync(path.join(docs, "IDE", "Images"), { recursive: true });
    fs.writeFileSync(path.join(docs, A), OLD);
    const page = path.join(docs, "IDE", "Page.md");
    const text = (w, h) => `# Page\r\n\r\n![A](Images/A.png){:width="${w}" height="${h}"}\r\n\r\nOther text.\r\n`;
    fs.writeFileSync(page, text(20, 15));
    const base = "a".repeat(40);
    const session = openSession(root, () => ({ hash: base, short: "aaaaaaaa", build: 1010 }));
    const revision = { hash: base, short: "aaaaaaaa", bytes: () => OLD, read: () => new Map() };
    const manifestFile = path.join(root, "manifest.json");
    const applier = createApplier({
      session,
      docsRoot: docs,
      bundlesRoot: null,
      revision: () => revision,
      manifest: () => openManifest(manifestFile),
    });
    // a program's window taken at 150%: 60 x 45 device pixels, shown at 40 x 30
    const WIDE = Buffer.from(encodePng({ width: 60, height: 45, rgba: new Uint8Array(60 * 45 * 4).fill(90) }));
    session.addRun({ tool: "shoot_docs", args: ["--against", base] });
    const stage = runPaths(root, 1).stage;
    const fate = {
      state: "updated",
      write: WIDE,
      against: "revision",
      size: { w: 60, h: 45 },
      dark: null,
      by: "rule",
      earlier: null,
    };
    writeVerdict(
      stage,
      A,
      "png",
      pngVerdict({ decision: fate, review: null, build: 1501, scale: 1.5, staged: stageCapture(stage, A, WIDE, null) }),
    );
    assert.equal(applier.arrive(1, A, "png"), true);
    assert.equal(fs.readFileSync(page, "utf8"), text(40, 30));
    assert.deepEqual(openManifest(manifestFile).entry(A), { build: 1501, scale: 1.5 });
    // the run undone: the picture, its scale and the page as they were
    const { failed } = applier.undo(1);
    assert.equal(failed.size, 0);
    assert.deepEqual(fs.readFileSync(path.join(docs, A)), OLD);
    assert.equal(fs.readFileSync(page, "utf8"), text(20, 15));
    // (an entry left with nothing in it is not written)
    assert.equal(openManifest(manifestFile).entry(A), null);
  });

  // An animation's first take applied: three frames of 40 x 30 device pixels, named, over a file
  // the tools cannot read, with a page that shows it and another picture's SVG beside it.
  function firstTake(t) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-verdicts-animation-"));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const V = "IDE/Images/V.webp";
    const docs = path.join(root, "docs");
    fs.mkdirSync(path.join(docs, "IDE", "Images"), { recursive: true });
    // what was there before: a file the tools cannot read as an animation, as the first one replaced is
    const BEFORE = Buffer.from("RIFF\x04\x00\x00\x00WEBP", "latin1");
    fs.writeFileSync(path.join(docs, V), BEFORE);
    // a PNG of the same name, with its SVG, is another picture
    fs.writeFileSync(path.join(docs, "IDE/Images/V.svg"), "<svg/>");
    const page = path.join(docs, "IDE", "Page.md");
    const text = (w, h) => `# Page\n\n![V](Images/V.webp){:width="${w}" height="${h}"}\n`;
    fs.writeFileSync(page, text(1000, 530));
    const base = "a".repeat(40);
    const session = openSession(root, () => ({ hash: base, short: "aaaaaaaa", build: 1010 }));
    const revision = {
      hash: base,
      short: "aaaaaaaa",
      bytes: (out) => (out === V ? BEFORE : null),
      read: () => new Map(),
    };
    const manifestFile = path.join(root, "manifest.json");
    const applier = createApplier({
      session,
      docsRoot: docs,
      bundlesRoot: null,
      revision: () => revision,
      manifest: () => openManifest(manifestFile),
    });
    // three frames of 40 x 30 device pixels, shown at 20 x 15
    const frame = (v) => ({ width: 40, height: 30, rgba: new Uint8Array(40 * 30 * 4).fill(v), duration: 100 });
    const FILE = animationOf([frame(40), frame(90), frame(200)]);
    session.addRun({ tool: "shoot_docs", args: ["--against", base] });
    const stage = runPaths(root, 1).stage;
    const fate = {
      state: "updated",
      write: FILE,
      against: "revision",
      size: { w: 40, h: 30 },
      dark: null,
      by: "rule",
      earlier: null,
    };
    writeVerdict(
      stage,
      V,
      "png",
      pngVerdict({
        decision: fate,
        review: null,
        build: 1501,
        scale: 2,
        frames: ["start", "draw", "run"],
        staged: stageCapture(stage, V, FILE, null),
      }),
    );
    writeVerdict(stage, V, "svg", svgVerdict({ state: "not written", why: ANIMATION_WHY }));
    assert.equal(applier.arrive(1, V, "png"), true);
    assert.equal(applier.arrive(1, V, "svg"), true);
    assert.equal(applier.errors.has(V), false);
    assert.deepEqual(fs.readFileSync(path.join(docs, V)), FILE);
    assert.equal(fs.readFileSync(page, "utf8"), text(20, 15), "the page declares a frame's size, not the strip's");
    assert.deepEqual(openManifest(manifestFile).entry(V), { build: 1501, frames: ["start", "draw", "run"] });
    return { root, docs, V, BEFORE, FILE, base, session, applier, manifestFile, frame, fate };
  }

  test("an animation is written as its file, the page sized to a frame, with no SVG looked for, and undone", (t) => {
    const { docs, V, BEFORE, applier, manifestFile } = firstTake(t);
    assert.equal(fs.readFileSync(path.join(docs, "IDE/Images/V.svg"), "utf8"), "<svg/>", "another picture's SVG stays");
    assert.deepEqual(
      fs.readdirSync(path.join(docs, "IDE", "Images")).sort(),
      ["V.svg", "V.webp"],
      "nothing is written beside the animation",
    );
    const { failed } = applier.undo(1);
    assert.equal(failed.size, 0);
    assert.deepEqual(fs.readFileSync(path.join(docs, V)), BEFORE);
    assert.deepEqual(fs.readdirSync(path.join(docs, "IDE", "Images")).sort(), ["V.svg", "V.webp"]);
    assert.equal(openManifest(manifestFile).entry(V), null, "its frames' names go with it");
  });

  test("an animation's second take is judged frame by frame, with the place of a live page left out", (t) => {
    const { root, docs, V, FILE, base, session, applier, manifestFile, frame, fate } = firstTake(t);
    // A second take: its frames are held against the first's, each as a picture of its own.
    // Its middle frame is another, where a live page is (the verdict's `live`, a place in the
    // strip, whose second frame is at 40, 0): judged again, the file stays.
    const second = (frames, live) => {
      const n = session.addRun({ tool: "shoot_docs", args: ["--against", base] }).n;
      const bytes = animationOf(frames);
      const at = runPaths(root, n).stage;
      writeVerdict(
        at,
        V,
        "png",
        pngVerdict({
          decision: { ...fate, write: bytes, against: "disk" },
          review: null,
          build: 1502,
          scale: 2,
          frames: ["start", "draw", "run"],
          live,
          staged: stageCapture(at, V, bytes, null),
        }),
      );
      assert.equal(applier.arrive(n, V, "png"), true);
      applier.rejudge(V, n);
      return { n, bytes, png: applier.reviewed(n, V).png };
    };
    const live = second([frame(40), frame(250), frame(200)], [[40, 0, 80, 30]]);
    assert.equal(live.png.state, "noise");
    assert.deepEqual(live.png.live, [[40, 0, 80, 30]]);
    assert.deepEqual(live.png.frameChanges.changed, []);
    assert.deepEqual(fs.readFileSync(path.join(docs, V)), FILE, "the file stays");
    assert.equal(openManifest(manifestFile).entry(V).build, 1501);
    // with no such place the same change is one frame's, named by its step, and the file is the take's
    const changed = second([frame(40), frame(250), frame(200)], null);
    assert.equal(changed.png.state, "updated");
    assert.deepEqual(changed.png.frameChanges.changed, ["draw"]);
    assert.deepEqual(changed.png.frameChanges.added, []);
    assert.deepEqual(fs.readFileSync(path.join(docs, V)), changed.bytes);
    assert.deepEqual(openManifest(manifestFile).entry(V), { build: 1502, frames: ["start", "draw", "run"] });
    // Both undone: the first take's file and its record again. (The applier applies a later run's
    // layer again after an undo, so the later one is undone last.)
    applier.undo(live.n);
    applier.undo(changed.n);
    assert.deepEqual(fs.readFileSync(path.join(docs, V)), FILE);
    assert.deepEqual(openManifest(manifestFile).entry(V), { build: 1501, frames: ["start", "draw", "run"] });
  });

  test("an SVG a run found the same picture as the baseline's goes back to its bytes, one the same as the file's stays, while that still holds", (t) => {
    const repo = fs.mkdtempSync(path.join(os.tmpdir(), "shot-verdicts-same-"));
    t.after(() => fs.rmSync(repo, { recursive: true, force: true }));
    const git = (...args) => execFileSync("git", args, { cwd: repo, stdio: ["ignore", "pipe", "ignore"] }).toString();
    try {
      git("init", "-q");
    } catch {
      t.skip("no git");
      return;
    }
    for (const [k, v] of [
      ["core.autocrlf", "false"],
      ["user.name", "t"],
      ["user.email", "t@t"],
      ["commit.gpgsign", "false"],
    ])
      git("config", k, v);
    const docs = path.join(repo, "docs");
    const SVG = A.replace(/\.png$/, ".svg");
    const at = (out) => path.join(docs, out);
    fs.mkdirSync(path.dirname(at(A)), { recursive: true });
    fs.writeFileSync(at(A), OLD);
    fs.writeFileSync(at(SVG), "<svg>baseline</svg>");
    git("add", ".");
    git("commit", "-q", "-m", "x");
    // a terminal rewrote the SVG in bytes no one sees
    fs.writeFileSync(at(SVG), "<svg>same picture, other bytes</svg>");
    const revision = openRevision(docs, "HEAD");
    const session = openSession(path.join(repo, ".review"), () => ({
      hash: revision.hash,
      short: revision.short,
      build: 1010,
    }));
    const applier = createApplier({
      session,
      docsRoot: docs,
      bundlesRoot: null,
      revision: () => revision,
      manifest: () => openManifest(path.join(repo, "manifest.json")),
    });
    const replayOf = (same) => {
      const n = session.addRun({ tool: "replay", args: [] }).n;
      writeVerdict(runPaths(session.root, n).stage, A, "svg", svgVerdict({ state: "restored", why: "the same", same }));
      return n;
    };
    // as the file is: it stays
    const kept = replayOf({ as: "file", file: hashOf("<svg>same picture, other bytes</svg>") });
    assert.equal(applier.arrive(kept, A, "svg"), true);
    assert.equal(applier.reviewed(kept, A).svg.state, "unchanged");
    assert.equal(fs.readFileSync(at(SVG), "utf8"), "<svg>same picture, other bytes</svg>");
    // the same picture as another baseline's: not applied, and it says why
    const elsewhere = replayOf({ as: "baseline", baseline: "f".repeat(40) });
    assert.equal(applier.arrive(elsewhere, A, "svg"), true);
    assert.deepEqual(
      [applier.reviewed(elsewhere, A).svg.state, fs.readFileSync(at(SVG), "utf8")],
      ["unchanged", "<svg>same picture, other bytes</svg>"],
    );
    assert.match(applier.reviewed(elsewhere, A).svg.why, /draw it again/);
    // the same picture as this baseline's: its bytes go back, and the session wrote the file
    const back = replayOf({ as: "baseline", baseline: revision.hash });
    assert.equal(applier.arrive(back, A, "svg"), true);
    assert.equal(applier.reviewed(back, A).svg.state, "restored");
    assert.equal(fs.readFileSync(at(SVG), "utf8"), "<svg>baseline</svg>");
    assert.deepEqual(wroteOf(applier.reviewed(back, A)), { png: false, svg: true });
    assert.equal(git("status", "--porcelain", "--", "docs"), "");
  });

  test("puts back a picture changed outside the runs, and judges the run that found the change again, against the baseline", (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-verdicts-putback-"));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const docs = path.join(root, "docs");
    const at = (out) => path.join(docs, out);
    const SVG = A.replace(/\.png$/, ".svg");
    fs.mkdirSync(path.dirname(at(A)), { recursive: true });
    // a run from a terminal left NEW and an SVG; the baseline has OLD and no SVG
    fs.writeFileSync(at(A), NEW);
    fs.writeFileSync(at(SVG), "<svg>from a terminal</svg>");
    const base = "a".repeat(40);
    const session = openSession(root, () => ({ hash: base, short: "aaaaaaaa", build: 1010 }));
    const revision = {
      hash: base,
      short: "aaaaaaaa",
      bytes: (out) => (out === A ? OLD : null),
      read: (outs) => new Map(outs.map((out) => [out, out === A ? OLD : null])),
    };
    const applier = createApplier({
      session,
      docsRoot: docs,
      bundlesRoot: null,
      revision: () => revision,
      manifest: () => openManifest(path.join(root, "manifest.json")),
    });
    session.addRun({ tool: "shoot_docs", args: ["--against", base] });
    const stage = runPaths(root, 1).stage;
    // the session's run captures NEW: the file is the capture, so it stays
    const fate = {
      state: "unchanged",
      write: null,
      against: "disk",
      size: { w: 40, h: 30 },
      dark: null,
      by: "rule",
      earlier: null,
    };
    writeVerdict(
      stage,
      A,
      "png",
      pngVerdict({ decision: fate, review: null, build: 1501, staged: stageCapture(stage, A, NEW, QUIET) }),
    );
    assert.equal(applier.arrive(1, A, "png"), true);
    assert.equal(applier.reviewed(1, A).png.state, "unchanged");
    assert.deepEqual(wroteOf(applier.reviewed(1, A)), { png: false, svg: false });

    applier.putBack(A, ["png", "svg"]);
    assert.equal(applier.errors.has(A), false);
    // the run found the baseline's picture, and its capture is now a change it wrote
    assert.deepEqual(applier.heldPng(1, A), OLD);
    assert.equal(applier.reviewed(1, A).png.state, "updated");
    assert.deepEqual(wroteOf(applier.reviewed(1, A)), { png: true, svg: true });
    assert.deepEqual(fs.readFileSync(at(A)), NEW);
    // the baseline has no SVG: the one from the terminal is gone
    assert.equal(fs.existsSync(at(SVG)), false);
  });

  test("undoes a run: each picture it changed put back, a later run's layer judged again on it, and its number not given again", (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-verdicts-undo-"));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const docs = path.join(root, "docs");
    const B = "IDE/Images/B.png";
    const at = (out) => path.join(docs, out);
    fs.mkdirSync(path.dirname(at(A)), { recursive: true });
    fs.writeFileSync(at(A), OLD);
    fs.writeFileSync(at(B), OLD);
    // a third picture, unlike both
    const rgba = new Uint8Array(1200 * 4).fill(200);
    const OTHER = Buffer.from(encodePng({ width: 40, height: 30, rgba }));
    const base = "a".repeat(40);
    const session = openSession(root, () => ({ hash: base, short: "aaaaaaaa", build: 1010 }));
    const revision = { hash: base, short: "aaaaaaaa", bytes: () => OLD, read: () => new Map() };
    const applier = createApplier({
      session,
      docsRoot: docs,
      bundlesRoot: null,
      revision: () => revision,
      manifest: () => openManifest(path.join(root, "manifest.json")),
    });
    const take = (n, out, png) => {
      const stage = runPaths(root, n).stage;
      const fate = {
        state: "updated",
        write: png,
        against: "revision",
        size: { w: 40, h: 30 },
        dark: null,
        by: "rule",
        earlier: null,
      };
      writeVerdict(
        stage,
        out,
        "png",
        pngVerdict({ decision: fate, review: null, build: 1501, staged: stageCapture(stage, out, png, null) }),
      );
      assert.equal(applier.arrive(n, out, "png"), true);
    };
    // run 1 changes A and B; run 2 takes A again
    session.addRun({ tool: "shoot_docs", args: ["--against", base] });
    take(1, A, NEW);
    take(1, B, NEW);
    session.addRun({ tool: "shoot_docs", args: ["--against", base] });
    take(2, A, OTHER);
    assert.deepEqual([fs.readFileSync(at(A)), fs.readFileSync(at(B))], [OTHER, NEW]);
    assert.deepEqual(applier.heldPng(2, A), NEW);

    const { outs, later, failed } = applier.undo(1);
    assert.deepEqual([outs, later, failed.size], [[A, B], [A], 0]);
    // B as it was before run 1; A run 2's capture, judged again against what it now finds
    assert.deepEqual([fs.readFileSync(at(A)), fs.readFileSync(at(B))], [OTHER, OLD]);
    assert.deepEqual(applier.heldPng(2, A), OLD);
    assert.equal(applier.reviewed(2, A).png.state, "updated");

    assert.equal(session.removeRun(1), true);
    assert.equal(fs.existsSync(runPaths(root, 1).dir), false);
    assert.deepEqual(
      session.data.runs.map((r) => r.n),
      [2],
    );
    assert.deepEqual(
      session.data.removed.map((r) => r.n),
      [1],
    );
    // a removed run's number is not given again
    assert.equal(session.addRun({ tool: "shoot_docs", args: [] }).n, 3);
    session.removeRun(3);
    assert.equal(session.addRun({ tool: "shoot_docs", args: [] }).n, 4);
    assert.throws(() => session.removeRun(1), /no run 1/);
  });

  test("judging again keeps the scale of a picture whose build is not known (021f6cbf)", (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-verdicts-"));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const docs = path.join(root, "docs");
    const manifestFile = path.join(root, "manifest.json");
    fs.mkdirSync(path.dirname(path.join(docs, A)), { recursive: true });
    fs.writeFileSync(path.join(docs, A), OLD);
    // a program window's picture, its file of a build not known
    const m0 = openManifest(manifestFile);
    m0.setScale(A, 1.5);
    m0.save();
    assert.deepEqual(openManifest(manifestFile).entry(A), { scale: 1.5 });
    const base = "a".repeat(40);
    const session = openSession(root, () => ({ hash: base, short: "aaaaaaaa", build: 1010 }));
    const revision = { hash: base, short: "aaaaaaaa", bytes: (out) => (out === A ? OLD : null), read: () => new Map() };
    const applier = createApplier({
      session,
      docsRoot: docs,
      bundlesRoot: path.join(root, "bundles"),
      revision: () => revision,
      manifest: () => openManifest(manifestFile),
      staleOf: () => null,
    });
    session.addRun({ tool: "shoot_docs", args: ["--against", base] });
    const stage1 = runPaths(root, 1).stage;
    // the capture is the file: nothing is written, and only putting back what was held can
    // change the entry
    const fate = {
      state: "noise",
      write: null,
      against: "revision",
      size: { w: 40, h: 30 },
      dark: null,
      by: "rule",
      earlier: null,
    };
    writeVerdict(
      stage1,
      A,
      "png",
      pngVerdict({ decision: fate, review: null, build: 1501, scale: 1.5, staged: stageCapture(stage1, A, OLD, null) }),
    );
    assert.equal(applier.arrive(1, A, "png"), true);
    assert.deepEqual(openManifest(manifestFile).entry(A), { scale: 1.5 });
    for (let k = 0; k < 2; k++) {
      applier.rejudge(A, 1);
      assert.equal(applier.errors.size, 0);
      assert.deepEqual(openManifest(manifestFile).entry(A), { scale: 1.5 });
    }
    assert.ok(fs.readFileSync(path.join(docs, A)).equals(OLD));
  });

  test("applies a run's verdicts as they arrive, judges them again after a review, and drops a replay's SVG of another PNG", (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-verdicts-"));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const docs = path.join(root, "docs");
    const bundles = path.join(root, "bundles");
    const manifestFile = path.join(root, "manifest.json");
    const at = (out) => path.join(docs, out);
    fs.mkdirSync(path.dirname(at(A)), { recursive: true });
    fs.writeFileSync(at(A), OLD);
    fs.writeFileSync(at("IDE/Images/A.svg"), "<svg>old</svg>");
    const m0 = openManifest(manifestFile);
    m0.setBuild(A, 1010);
    m0.save();
    const base = "a".repeat(40);
    const session = openSession(root, () => ({ hash: base, short: "aaaaaaaa", build: 1010 }));
    const revision = { hash: base, short: "aaaaaaaa", bytes: (out) => (out === A ? OLD : null), read: () => new Map() };
    const applier = createApplier({
      session,
      docsRoot: docs,
      bundlesRoot: bundles,
      revision: () => revision,
      manifest: () => openManifest(manifestFile),
      // the cache's bundles, not drawable, taken as able to draw the picture again
      staleOf: () => null,
    });

    // run 1, a retake: the capture differs from the file, and its SVG is faithful
    const run1 = session.addRun({ tool: "shoot_docs", args: ["--svg", "--against", base] });
    assert.equal(againstOf(run1), base);
    const stage1 = runPaths(root, 1).stage;
    const fate = {
      state: "updated",
      write: NEW,
      against: "disk",
      size: { w: 40, h: 30 },
      dark: null,
      by: "rule",
      earlier: null,
    };
    writeVerdict(
      stage1,
      A,
      "png",
      pngVerdict({ decision: fate, review: null, build: 1501, staged: stageCapture(stage1, A, NEW, null) }),
    );
    const judged = { faithful: true, by: "rule", share: 0, earlier: null };
    writeVerdict(
      stage1,
      A,
      "svg",
      svgVerdict({
        state: "updated",
        verdict: judged,
        measures: "0% off",
        staged: stageSvg(stage1, A, "<svg>new</svg>", QUIET),
      }),
    );
    writeBundle(path.join(stage1, "bundles"), A, { v: 1 }, NEW, []);
    assert.equal(applier.arrive(1, A, "png"), true);
    assert.equal(applier.arrive(1, A, "png"), false);
    assert.ok(fs.readFileSync(at(A)).equals(NEW));
    assert.equal(openManifest(manifestFile).entry(A).build, 1501);
    assert.equal(applier.arrive(1, A, "svg"), true);
    assert.equal(fs.readFileSync(at("IDE/Images/A.svg"), "utf8"), "<svg>new</svg>");
    assert.equal(readBundle(bundles, A).png, pngHash(NEW));
    assert.deepEqual(readReviewed(stage1, A).done, ["png", "svg"]);
    assert.equal(readReviewed(stage1, A).png.baseline, base);

    // a review keeps the old picture: it and its SVG go back, and so does the build
    const m = openManifest(manifestFile);
    m.setPart(A, "png", "decision", { keep: "old", capture: hashOf(NEW) });
    m.save();
    applier.rejudge(A, 1);
    assert.equal(applier.errors.size, 0);
    assert.ok(fs.readFileSync(at(A)).equals(OLD));
    assert.equal(fs.readFileSync(at("IDE/Images/A.svg"), "utf8"), "<svg>old</svg>");
    assert.equal(openManifest(manifestFile).entry(A).build, 1010);
    assert.equal(readBundle(bundles, A), null);
    const kept = applier.reviewed(1, A);
    assert.deepEqual(
      [kept.png.state, kept.png.by, kept.svg.state, kept.svg.why],
      ["noise", "decision", "unchanged", "its PNG is not written"],
    );

    // accepts the run's SVG though the PNG stays: it takes the file's SVG's place, its bundle
    // naming the PNG the file holds
    const ma = openManifest(manifestFile);
    ma.setPart(A, "svg", "decision", { accept: true, svg: hashOf("<svg>new</svg>"), png: hashOf(NEW) });
    ma.save();
    applier.rejudge(A, 1);
    assert.equal(applier.errors.size, 0);
    assert.ok(fs.readFileSync(at(A)).equals(OLD));
    assert.equal(fs.readFileSync(at("IDE/Images/A.svg"), "utf8"), "<svg>new</svg>");
    assert.deepEqual([applier.reviewed(1, A).svg.state, applier.reviewed(1, A).svg.by], ["updated", "decision"]);
    assert.equal(readBundle(bundles, A).png, pngHash(OLD));

    // then takes the new capture, and refuses its SVG
    const m2 = openManifest(manifestFile);
    m2.setPart(A, "png", "decision", { keep: "new", capture: hashOf(NEW) });
    m2.setPart(A, "svg", "decision", { accept: false, svg: hashOf("<svg>new</svg>"), png: hashOf(NEW) });
    m2.save();
    applier.rejudge(A, 1);
    assert.ok(fs.readFileSync(at(A)).equals(NEW));
    assert.equal(fs.existsSync(at("IDE/Images/A.svg")), false);
    assert.deepEqual([applier.reviewed(1, A).svg.state, applier.reviewed(1, A).svg.by], ["removed", "decision"]);

    // run 2, a replay, draws an SVG of the new PNG; a review then keeps the old picture, and
    // the replay's SVG, of a PNG no longer the file's, is dropped
    session.addRun({ tool: "replay", args: [] });
    const stage2 = runPaths(root, 2).stage;
    writeVerdict(
      stage2,
      A,
      "svg",
      svgVerdict({
        state: "new",
        verdict: judged,
        measures: "0% off",
        staged: stageSvg(stage2, A, "<svg>replayed</svg>", QUIET),
      }),
    );
    // the review refused another SVG: this one is judged by the bar
    assert.equal(applier.pending(), 1);
    assert.equal(fs.readFileSync(at("IDE/Images/A.svg"), "utf8"), "<svg>replayed</svg>");
    assert.equal(applier.reviewed(2, A).svg.earlier, false);
    const m3 = openManifest(manifestFile);
    m3.setPart(A, "png", "decision", { keep: "old", capture: hashOf(NEW) });
    m3.save();
    applier.rejudge(A, 1);
    assert.ok(fs.readFileSync(at(A)).equals(OLD));
    assert.equal(fs.readFileSync(at("IDE/Images/A.svg"), "utf8"), "<svg>old</svg>");
    assert.deepEqual([applier.reviewed(2, A).svg, applier.reviewed(2, A).done], [null, ["svg"]]);
    assert.equal(readReviewed(stage2, A).svg, null);
  });

  test("caches the bundle of an SVG that stays with its PNG only when it is the file's SVG, writes the SVG when the cache's bundle is stale, and puts both back when a run is undone", (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-verdicts-bundle-"));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const docs = path.join(root, "docs");
    const bundles = path.join(root, "bundles");
    const at = (out) => path.join(docs, out);
    fs.mkdirSync(path.dirname(at(A)), { recursive: true });
    fs.writeFileSync(at(A), OLD);
    fs.writeFileSync(at("IDE/Images/A.svg"), "<svg>same</svg>\r\n");
    // the cache's bundle, taken before the converter asked what the run's bundle answers
    writeBundle(bundles, A, { v: 0 }, OLD, []);
    const base = "a".repeat(40);
    const session = openSession(root, () => ({ hash: base, short: "aaaaaaaa", build: 1010 }));
    const revision = { hash: base, short: "aaaaaaaa", bytes: () => OLD, read: () => new Map() };
    // whether the cache's bundle can draw the picture again (staleBundle), as the test says
    let stale = null;
    const applier = createApplier({
      session,
      docsRoot: docs,
      bundlesRoot: bundles,
      revision: () => revision,
      manifest: () => openManifest(path.join(root, "manifest.json")),
      staleOf: () => stale,
    });
    const svgFile = () => fs.readFileSync(at("IDE/Images/A.svg"), "utf8");
    // a retake whose capture is the file's PNG, its SVG `svg`, its bundle { v: n }
    const retake = (n, svg) => {
      session.addRun({ tool: "shoot_docs", args: ["--svg", "--against", base] });
      const stage = runPaths(root, n).stage;
      const fate = {
        state: "unchanged",
        write: null,
        against: "revision",
        size: { w: 40, h: 30 },
        dark: null,
        by: "rule",
        earlier: null,
      };
      writeVerdict(
        stage,
        A,
        "png",
        pngVerdict({ decision: fate, review: null, build: 1501, staged: stageCapture(stage, A, OLD, null) }),
      );
      writeVerdict(
        stage,
        A,
        "svg",
        svgVerdict({
          state: "unchanged",
          why: "its PNG is not written",
          verdict: { faithful: true, by: "rule", share: 0, earlier: null },
          measures: "0% off",
          staged: stageSvg(stage, A, svg, QUIET),
        }),
      );
      writeBundle(path.join(stage, "bundles"), A, { v: n }, OLD, []);
      assert.equal(applier.arrive(n, A, "png"), true);
      assert.equal(applier.arrive(n, A, "svg"), true);
      assert.equal(applier.errors.size, 0);
    };

    // the same SVG: the run's bundle takes the old one's place, naming the file's PNG
    retake(1, "<svg>same</svg>\n");
    assert.equal(applier.reviewed(1, A).svg.why, "its PNG is not written");
    assert.equal(svgFile(), "<svg>same</svg>\r\n");
    assert.deepEqual([readBundle(bundles, A).v, readBundle(bundles, A).png], [1, pngHash(OLD)]);
    // another SVG: the cache keeps the bundle the file's SVG was drawn from
    retake(2, "<svg>other</svg>\n");
    assert.equal(svgFile(), "<svg>same</svg>\r\n");
    assert.equal(readBundle(bundles, A).v, 1);
    // undoing run 1 puts the cache's bundle back as run 1 found it
    applier.undo(1);
    assert.equal(applier.errors.size, 0);
    assert.equal(readBundle(bundles, A).v, 0);

    // the cache's bundle cannot draw the picture again: the run's SVG is written though its PNG
    // stays, and its bundle cached naming the file's PNG
    stale = { retake: "the bundle is of format 2, the converter reads 3" };
    retake(3, "<svg>newer</svg>\n");
    assert.deepEqual([applier.reviewed(3, A).svg.state, svgFile()], ["updated", "<svg>newer</svg>\n"]);
    assert.deepEqual([readBundle(bundles, A).v, readBundle(bundles, A).png], [3, pngHash(OLD)]);
    // and undoing it puts the file's SVG and the cache's bundle back
    stale = null;
    applier.undo(3);
    assert.equal(applier.errors.size, 0);
    assert.deepEqual([svgFile(), readBundle(bundles, A).v], ["<svg>same</svg>\r\n", 0]);
  });
});

describe("the screenshot review's server (shot-server.mjs)", () => {
  const A = "IDE/Images/A.png";
  const B = "IDE/Images/B.light.png";
  // A flat grey picture 40 x 30, with a bright block in it when `block`: the capture of A,
  // against HEAD's without it. The stand-in run below has its own copy, from its source.
  const flat = (block) => {
    const rgba = new Uint8Array(40 * 30 * 4);
    for (let i = 0; i < 1200; i++) {
      const [x, y] = [i % 40, Math.floor(i / 40)];
      const s = block && x >= 10 && x < 30 && y >= 8 && y < 22 ? 250 : 40;
      rgba.set([s, s, s, 255], i * 4);
    }
    return Buffer.from(encodePng({ width: 40, height: 30, rgba }));
  };
  const lib = (name) => JSON.stringify(pathToFileURL(path.join(REPO_ROOT, "scripts", "lib", name)).href);
  // A run as shoot_docs.mjs --stage --events makes one: A taken and its SVG accepted, then a
  // wait for the stop line, after which B is not taken.
  const FAKE = `import { onStop, writeRecord } from ${lib("record-lines.mjs")};
import { pngVerdict, stageCapture, stageSvg, svgVerdict, writeVerdict } from ${lib("shot-stage.mjs")};
import { reviewPicture, reviewSvg } from ${lib("shot-queue.mjs")};
import { encodePng } from ${lib("png.mjs")};
const flat = ${flat.toString()};
const args = process.argv.slice(2);
const stage = args[args.indexOf("--stage") + 1];
if (!args.includes("--only") || !args.includes("--events")) process.exit(2);
const ev = (type, v = {}) => writeRecord("shot-event", { type, ...v });
const [A, B] = ${JSON.stringify([A, B])};
ev("run", { tool: "shoot_docs", svg: true, jobs: [{ name: "j", setup: "s", pictures: [A, B] }] });
ev("job", { job: "j", state: "started" });
console.log("taking " + A);
const cap = flat(true);
const fate = { state: "updated", write: cap, against: "revision", size: { w: 40, h: 30 }, dark: null, by: "rule", earlier: null };
const review = reviewPicture(fate, cap, flat(false), null);
const part = pngVerdict({ decision: fate, review, build: 1501, staged: stageCapture(stage, A, cap, review.strength) });
writeVerdict(stage, A, "png", part);
ev("picture", { job: "j", out: A, ...part });
const strength = { width: 40, height: 30, data: new Uint8Array(1200) };
const judged = { faithful: true, by: "rule", share: 0, earlier: null };
const svg = svgVerdict({ state: "new", verdict: judged, review: reviewSvg(judged, strength), stats: { pct8: 0, pct32: 0, pct96: 0 }, measures: "0% off", staged: stageSvg(stage, A, "<svg xmlns='http://www.w3.org/2000/svg' width='20' height='15'/>", strength) });
writeVerdict(stage, A, "svg", svg);
ev("svg", { job: "j", out: A, ...svg });
onStop(process.stdin, () => {
  ev("stopping");
  ev("skipped", { job: "j", out: B });
  ev("job", { job: "j", state: "done" });
  ev("summary", { stopped: true, exit: 0 });
  process.exit(0);
});
`;

  // A revision as openRevision gives one, of the commit "<c>" repeated, holding `files`.
  const stubRevision = (c, files) => ({
    hash: c.repeat(40),
    short: c.repeat(8),
    bytes: (out) => files[out] ?? null,
    read: (outs) => new Map(outs.map((out) => [out, files[out] ?? null])),
  });

  const until = async (what, ok) => {
    for (const t0 = Date.now(); !ok(); ) {
      if (Date.now() - t0 > 15000) assert.fail(`timed out waiting for ${what}`);
      await new Promise((r) => setTimeout(r, 20));
    }
  };

  test("runs a browser retake, and its page says what to do in the browser", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-"));
    const docs = path.join(root, "docs");
    fs.mkdirSync(docs);
    const script = path.join(root, "fake-take.mjs");
    const OUT = "Documentation/Images/run-workflow.png";
    const record = (value) => `console.log(${JSON.stringify(`@@shot-event ${JSON.stringify(value)}`)});`;
    fs.writeFileSync(
      script,
      [
        `import { writeFileSync } from "node:fs";`,
        `writeFileSync(${JSON.stringify(path.join(root, "args.json"))}, JSON.stringify(process.argv.slice(2)));`,
        record({
          type: "run",
          svg: true,
          build: null,
          captures: "D:/captures",
          extension: { folder: "D:/ext", step: "press reload on svgshot" },
          jobs: [{ name: "run-workflow", setup: "browser", pictures: [OUT] }],
        }),
        record({ type: "job", job: "run-workflow", state: "started" }),
        record({
          type: "await",
          job: "run-workflow",
          out: OUT,
          url: "https://example.com/page",
          shows: "Press <Run>.",
        }),
        record({ type: "refused", job: "run-workflow", out: OUT, error: "it has no marks" }),
        // A person's take takes a while: until the tool stops it.
        `process.stdin.on("data", () => process.exit(0)); setTimeout(() => {}, 60000);`,
      ].join("\n"),
    );
    const revision = stubRevision("a", {});
    const app = createReviewServer({
      session: openSession(root, () => ({ hash: revision.hash, short: revision.short, build: 1500 })),
      revision,
      manifest: () => openManifest(path.join(root, "manifest.json")),
      docsRoot: docs,
      command: { script },
      browser: { captures: "D:/captures", noOpen: true },
    });
    try {
      const base = `http://127.0.0.1:${await app.listen(0)}`;
      // The retake button of the picture's page: a retake, of a picture a browser takes.
      const started = await fetch(base + hrefs.startRun, {
        method: "POST",
        headers: { origin: base, "content-type": "application/json" },
        body: JSON.stringify({ kind: "retake", pictures: [OUT] }),
      });
      assert.equal(started.status, 200, await started.clone().text());
      const page = async () => (await fetch(base + hrefs.runs)).text();
      const until = async (pattern) => {
        for (let k = 0; k < 100; k++) {
          const text = await page();
          if (pattern.test(text)) return text;
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
        throw new Error(`the runs page never said ${pattern}`);
      };
      const text = await until(/Its last capture was refused: it has no marks/);
      assert.match(text, /Run 1: Browser retake, running/);
      assert.match(text, /Take <code>run-workflow<\/code> in the browser/);
      assert.match(text, /Press &lt;Run&gt;\./);
      assert.match(text, /href="https:\/\/example\.com\/page"/);
      assert.match(text, /press reload on svgshot/);
      assert.match(text, /D:\/captures/);
      const args = JSON.parse(fs.readFileSync(path.join(root, "args.json"), "utf8"));
      assert.equal(args[0], "--take");
      assert.ok(args.includes("--no-open") && args.includes("D:/captures") && args.includes("--events"));
      // Stopping it leaves no instruction behind.
      await Promise.all(app.live().map((h) => (h.stop(), h.exited)));
      const ended = await until(/Run 1: Browser retake, (?:stopped|ended)/);
      assert.doesNotMatch(ended, /in the browser<\/h4>/);
    } finally {
      for (const h of app.live()) h.kill();
      await app.close();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("takes a run typed in a terminal and streams it there (shot-front.mjs's handToTool)", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-"));
    const docs = path.join(root, "docs");
    fs.mkdirSync(docs);
    const script = path.join(root, "fake-run.mjs");
    fs.writeFileSync(script, FAKE);
    const revision = stubRevision("a", { [A]: flat(false) });
    const session = openSession(root, () => ({ hash: revision.hash, short: revision.short, build: 1500 }));
    const app = createReviewServer({
      session,
      revision,
      manifest: () => openManifest(path.join(root, "manifest.json")),
      docsRoot: docs,
      command: { script },
    });
    let forget = () => {};
    try {
      // where the tool listens, for a terminal to find; a tool whose process has ended is none
      assert.equal(openTool(root), null);
      forget = announceServer(await app.listen(0), root);
      const open = openTool(root);
      assert.equal(open.pid, process.pid);
      assert.equal(
        openTool(root, () => false),
        null,
      );
      const lines = [];
      const said = [];
      const hand = (args) =>
        handToTool({
          name: "shoot_docs",
          open,
          tool: "shoot_docs",
          args,
          interrupt: false,
          out: (l) => lines.push(l),
          err: (l) => said.push(l),
        });
      // an option the session gives is refused, and no run is made
      assert.equal(await hand(["--only", "A|B", "--diffs", "d"]), 2);
      assert.match(said.pop(), /refused the run: --diffs is not for a run of the session/);
      assert.equal(session.data.runs.length, 0);
      // a run: started with the session's baseline, its lines streamed, stopped as Ctrl+C stops it
      const code = hand(["--only", "A|B"]);
      await until("the run's SVG verdict", () => app.model().pictures.find((p) => p.out === A)?.svg);
      assert.deepEqual(session.data.runs[0].args, ["--only", "A|B", "--against", revision.hash]);
      for (const h of app.live()) h.stop();
      assert.equal(await code, 0);
      assert.ok(lines.includes(`taking ${A}`), lines.join("\n"));
      assert.match(lines[0], /^shoot_docs: run 1 of the session, handed to the review tool/);
      assert.ok(fs.existsSync(path.join(docs, A)), "its verdict applied under docs before the terminal returns");
      // following a run that has ended sends its log and its exit at once
      const after = [];
      const ended = await new Promise((resolve) => {
        http.get(`http://127.0.0.1:${open.port}/api/run/1/follow`, (res) => {
          let text = "";
          res.on("data", (d) => {
            text += d;
          });
          res.on("end", () => resolve(text));
        });
      });
      after.push(...ended.trim().split("\n"));
      assert.equal(after.at(-1), '@@shot-exit {"exit":0}');
    } finally {
      forget();
      for (const h of app.live()) h.kill();
      await app.close();
      fs.rmSync(root, { recursive: true, force: true });
    }
    assert.ok(!fs.existsSync(path.join(root, "server.json")));
  });

  test("a terminal's run keeps its command line, its --against the session's baseline (terminalRunOf)", () => {
    const baseline = { hash: "c".repeat(40), short: "cccccccc" };
    assert.deepEqual(terminalRunOf("replay", ["--only", "x"], baseline), {
      tool: "replay",
      args: ["--only", "x", "--against", baseline.hash],
    });
    assert.deepEqual(terminalRunOf("cleanup", ["--cleanup", "--against=cccccccc"], baseline).args, [
      "--cleanup",
      "--against=cccccccc",
    ]);
    assert.throws(
      () => terminalRunOf("replay", ["--against", "HEAD~1"], baseline),
      /compared with the session's baseline, cccccccc/,
    );
    for (const option of ["--stage", "--events", "--diffs", "--bundles", "--out", "--against-disk"])
      assert.throws(
        () => terminalRunOf("shoot_docs", [`${option}=x`], baseline),
        new RegExp(`^Error: ${option} is not for`),
      );
    assert.throws(() => terminalRunOf("nope", [], baseline), /no such tool/);
  });

  test("follows a run as it reports, serves its pages and files to the loopback host only, and reads the run back", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-"));
    const docs = path.join(root, "docs");
    fs.mkdirSync(docs);
    const script = path.join(root, "fake-run.mjs");
    fs.writeFileSync(script, FAKE);
    const head = flat(false);
    const revision = stubRevision("a", { [A]: head });
    const manifestFile = path.join(root, "manifest.json");
    const make = (more = {}) =>
      createReviewServer({
        session: openSession(root, () => ({ hash: revision.hash, short: revision.short, build: 1500 })),
        revision,
        manifest: () => openManifest(manifestFile),
        docsRoot: docs,
        command: { script },
        ...more,
      });
    const app = make();
    let app2 = null;
    try {
      const port = await app.listen(0);
      const base = `http://127.0.0.1:${port}`;
      const get = async (p) => {
        const res = await fetch(base + p);
        return {
          status: res.status,
          type: res.headers.get("content-type"),
          body: Buffer.from(await res.arrayBuffer()),
        };
      };
      const events = [];
      const stream = await fetch(`${base}/events`);
      const reader = stream.body.getReader();
      (async () => {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          events.push(Buffer.from(value).toString());
        }
      })().catch(() => {});

      const handle = app.start({ tool: "shoot_docs", args: ["--only", "A|B"] });
      const pic = (out) => app.model().pictures.find((p) => p.out === out);
      await until("A's SVG verdict", () => pic(A)?.svg);
      assert.equal(pic(A).group, "look");
      assert.equal(pic(A).png.look.why, "small");
      assert.equal(pic(B).group, "progress");
      const removeLive = await fetch(base + hrefs.runAct(1), {
        method: "POST",
        headers: { origin: base, "content-type": "application/json" },
        body: JSON.stringify({ action: "remove" }),
      });
      assert.deepEqual(
        [removeLive.status, (await removeLive.json()).error],
        [400, "run 1 is running: stop it first, then remove it"],
      );

      const overview = await get("/");
      assert.equal(overview.status, 200);
      const html = overview.body.toString();
      assert.match(html, /In progress \(1\)/);
      assert.match(html, /Needs a look \(1\)/);
      // each group selects its pictures, or none (the page's script keeps its mixed state)
      assert.match(
        html,
        /<input type="checkbox" data-pick-group="look" aria-label="Select every picture in Needs a look/,
      );
      assert.match(html, /<div class="cards" data-group="look">/);
      assert.match(html, /g\.indeterminate = n > 0 && n < outs\.length;/);
      // a page fetches itself once in 400 ms while updates keep coming, not put off by each
      assert.match(html, /timer \?\?= setTimeout\(fetchNow, 400\);/);
      assert.doesNotMatch(html, /clearTimeout\(timer\)/);
      assert.match(html, /Resume at 1 of 1/);
      assert.match(html, /<code>node scripts\/shoot_docs\.mjs --only &quot;A\|B&quot;<\/code>/);
      const detail = await get(`/picture/${A}?filter=look`);
      assert.equal(detail.status, 200);
      assert.match(detail.body.toString(), /<body data-out="IDE\/Images\/A\.png">/);
      assert.match(detail.body.toString(), /1 of 1 · Needs a look/);
      assert.equal(app.model().pictures.length, 2);
      const capture = await get(hrefs.run(1, pic(A).png.capture));
      assert.deepEqual([capture.status, capture.type], [200, "image/png"]);
      assert.deepEqual(decodePng(capture.body).width, 40);
      assert.deepEqual((await get(hrefs.reference(1, A))).body, head);
      assert.deepEqual((await get(hrefs.head(A))).body, head);
      // a file the browser holds is not sent again
      const tagged = await fetch(base + hrefs.head(A));
      const etag = tagged.headers.get("etag");
      await tagged.arrayBuffer();
      assert.match(etag, /^"[0-9a-f]{40}"$/);
      const held = await fetch(base + hrefs.head(A), { headers: { "if-none-match": etag } });
      assert.deepEqual([held.status, (await held.arrayBuffer()).byteLength], [304, 0]);
      const other = await fetch(base + hrefs.head(A), { headers: { "if-none-match": '"0"' } });
      assert.deepEqual([other.status, Buffer.from(await other.arrayBuffer())], [200, head]);
      // the pages' one event stream is held by the page that holds the lock, only while it is shown,
      // and taken over by a shown page that has heard nothing, not even the server's ping, for 15 s
      assert.match(html, /navigator\.locks\s*\.request\("shot-review-events"/);
      assert.match(html, /if \(held \|\| document\.visibilityState !== "visible"\) return;/);
      assert.match(html, /es\.addEventListener\("ping"/);
      assert.match(html, /ask\(\{ steal: true \}\)/);
      assert.match(html, /another tab of this tool held the connection to the server and passed nothing on/);
      const map = await get(hrefs.map(1, "png", A));
      assert.deepEqual([map.status, decodePng(map.body).height], [200, 30]);
      assert.equal((await get(hrefs.map(1, "svg", A))).status, 200);
      assert.equal((await get(hrefs.run(1, pic(A).svg.svg))).type, "image/svg+xml");
      assert.equal((await get("/file/run/1/%2E%2E/%2E%2E/session.json")).status, 404);
      assert.equal((await get("/picture/IDE/Images/Nothing.png")).status, 404);
      assert.equal((await get("/file/docs/x.txt")).status, 404);
      const forged = await new Promise((resolve, reject) => {
        import("node:http").then(({ request }) =>
          request({ port, path: "/", headers: { host: `docs.example:${port}` } }, (res) => {
            res.resume();
            resolve(res.statusCode);
          })
            .on("error", reject)
            .end(),
        );
      });
      assert.equal(forged, 403);

      handle.stop();
      assert.equal(await handle.exited, 0);
      await until("the run's end", () => !app.live().length);
      assert.equal(pic(B).group, "failed");
      assert.equal(pic(B).skipped, 1);
      assert.match(events.join(""), /event: update\ndata: \{"outs":\["IDE\/Images\/A\.png"\]\}/);
      const files = runPaths(root, 1);
      assert.match(fs.readFileSync(files.log, "utf8"), /^taking IDE\/Images\/A\.png$/m);
      assert.equal(readEvents(files.events).at(-1).type, "summary");
      const state = JSON.parse((await get("/api/state")).body);
      assert.deepEqual(
        [state.runs[0].stopped, state.runs[0].exit, state.runs[0].done, state.runs[0].listed],
        [true, 0, 2, 2],
      );

      // The session opened again: its run read back from the stage and the events.
      // B's capture failed, as shoot_docs.mjs stages that: a verdict with no regions
      await app.close();
      writeVerdict(runPaths(root, 1).stage, B, "png", { state: "failed", error: "boom" });
      app2 = make();
      const again = app2.model().pictures;
      assert.deepEqual(
        again.map((p) => [p.out, p.group]),
        [
          [A, "look"],
          [B, "failed"],
        ],
      );
      const port2 = await app2.listen(0);
      const failedPage = await fetch(`http://127.0.0.1:${port2}/picture/${B}`);
      assert.equal(failedPage.status, 200);
      assert.match(await failedPage.text(), /Regions of change<\/dt><dd>not measured/);

      const base2 = `http://127.0.0.1:${port2}`;
      const runsPage = await (await fetch(base2 + hrefs.runs)).text();
      // a failed picture counts as done, and the job says how many failed
      assert.match(runsPage, /<code>j<\/code> <progress[^>]*><\/progress>2 of 2, <span class="fail">1 failed<\/span>/);
      // Retake what failed: a new retake of the picture run 1 failed on, with its --svg (none) and
      // its shared IDEs (no --no-share-ide)
      const retake =
        /<button type="button" data-url="\/api\/runs" data-act="([^"]*)"[^>]*>Retake what failed \(1\)<\/button>/.exec(
          runsPage,
        );
      assert.ok(retake, "run 1 offers Retake what failed");
      const act = JSON.parse(retake[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
      assert.deepEqual(act, { kind: "retake", pictures: [B], svg: false, shareIde: true });
      assert.deepEqual(runOf(act, { hash: "a".repeat(40) }), {
        tool: "shoot_docs",
        args: ["--only", onlyOf([B]), "--against", "a".repeat(40)],
      });
      // a run that named no IDE is retaken on the build its run event names, not the newest
      // install; with that build gone, the button says so
      await app2.close();
      const eventsFile = runPaths(root, 1).events;
      const [first, ...rest] = fs.readFileSync(eventsFile, "utf8").split("\n");
      fs.writeFileSync(eventsFile, [JSON.stringify({ ...JSON.parse(first), build: 1501 }), ...rest].join("\n"));
      const retakeOn = async (ides) => {
        const probe = make({ ides });
        try {
          const page = await (await fetch(`http://127.0.0.1:${await probe.listen(0)}${hrefs.runs}`)).text();
          return /<button[^>]*>Retake what failed \(1\)<\/button>/.exec(page)[0].replace(/&quot;/g, '"');
        } finally {
          await probe.close();
        }
      };
      const newer = { build: 1600, exe: "C:/tb1600/twinBASIC.exe" };
      assert.match(await retakeOn([newer, { build: 1501, exe: "C:/tb1501/twinBASIC.exe" }]), /"ide":1501/);
      assert.match(await retakeOn([newer]), /disabled title="the IDE run 1 used, BETA 1501, is no longer found"/);
      // a run that went through Drover is retaken through it, and one that did not is not, whatever
      // the tool was started with; where the Lanes clone is not there, nothing is said of it
      const sessionFile = sessionPaths(root).file;
      const through = async (drover, argsMore) => {
        const before = fs.readFileSync(sessionFile, "utf8");
        const data = JSON.parse(before);
        data.runs[0].args.push(...argsMore);
        fs.writeFileSync(sessionFile, JSON.stringify(data));
        const probe = make({ ides: [{ build: 1501, exe: "C:/tb1501/twinBASIC.exe" }], drover });
        try {
          const page = await (await fetch(`http://127.0.0.1:${await probe.listen(0)}${hrefs.runs}`)).text();
          return /<button[^>]*>Retake what failed \(1\)<\/button>/.exec(page)[0].replace(/&quot;/g, '"');
        } finally {
          await probe.close();
          fs.writeFileSync(sessionFile, before);
        }
      };
      assert.match(await through({ available: true, checked: false }, ["--drover"]), /"drover":true.*through Drover:/s);
      assert.match(await through({ available: true, checked: true }, []), /"drover":false/);
      assert.doesNotMatch(await through({ available: false, checked: false }, ["--drover"]), /drover/i);
      app2 = make();
      await app2.listen(port2);

      // Removed: what it wrote under docs undone, its record and folder gone.
      assert.match(
        runsPage,
        /data-confirm="Remove run 1\? Every picture it changed goes back to how it was before it ran\./,
      );
      assert.equal(fs.existsSync(path.join(docs, A)), true);
      const removed = await fetch(base2 + hrefs.runAct(1), {
        method: "POST",
        headers: { origin: base2, "content-type": "application/json" },
        body: JSON.stringify({ action: "remove" }),
      });
      assert.deepEqual(await removed.json(), { ok: true, pictures: 1, later: 0 });
      assert.equal(fs.existsSync(path.join(docs, A)), false);
      assert.deepEqual(app2.model().pictures, []);
      assert.equal(fs.existsSync(runPaths(root, 1).dir), false);
      assert.doesNotMatch(await (await fetch(base2 + hrefs.runs)).text(), /Run 1:/);
    } finally {
      // a run left waiting for its stop line would keep the test's process alive
      for (const h of app.live()) h.kill();
      await app.close();
      await app2?.close();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("serves every picture of the table as the working tree has it, with why one has no SVG from an archived session, and a plain page for one", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-all-"));
    const docs = path.join(root, "docs");
    const C = "IDE/Images/C.png";
    fs.mkdirSync(path.join(docs, "IDE", "Images"), { recursive: true });
    fs.writeFileSync(path.join(docs, C), flat(false));
    fs.writeFileSync(path.join(docs, A), flat(false));
    fs.writeFileSync(path.join(docs, "IDE/Images/A.svg"), "<svg/>");
    // images no shot takes: one to look at, a poster frame and the favicon
    const HAND = "Features/Hand.webp";
    fs.mkdirSync(path.join(docs, "Features"), { recursive: true });
    fs.mkdirSync(path.join(docs, "assets/thumbnails"), { recursive: true });
    fs.writeFileSync(path.join(docs, HAND), "RIFF");
    fs.writeFileSync(path.join(docs, "assets/thumbnails/yt-x.jpg"), "jpeg");
    fs.writeFileSync(path.join(docs, "favicon.png"), flat(false));
    const revision = stubRevision("a", { [C]: flat(false), [HAND]: Buffer.from("RIFF") });
    const base = () => ({ hash: revision.hash, short: revision.short, build: 1500 });
    // a closed session whose replay refused C's SVG
    const closed = openSession(archiveRoot(root, "abc1234"), base);
    closed.addRun({ tool: "replay", args: [] });
    writeVerdict(
      runPaths(archiveRoot(root, "abc1234"), 1).stage,
      C,
      "svg",
      svgVerdict({ state: "not written", verdict: { faithful: false, share: 0.4 } }),
    );
    const UNTAKEN = "IDE/Images/Untaken.png";
    let table = [
      { out: A, setup: "s", once: true, window: false },
      { out: C, setup: "s", once: false, window: false },
      { out: UNTAKEN, setup: "s", once: false, window: false },
    ];
    let reads = 0;
    const app = createReviewServer({
      session: openSession(root, base),
      revision,
      manifest: () => openManifest(path.join(root, "manifest.json")),
      docsRoot: docs,
      archived: () => listArchived(root),
      shots: async () => {
        reads++;
        if (!table) throw new Error("no table");
        return table;
      },
    });
    try {
      const at = `http://127.0.0.1:${await app.listen(0)}`;
      const all = await (await fetch(at + hrefs.all)).text();
      assert.match(all, /No SVG \(1\)/);
      assert.match(all, /refused: 0\.4% of its pixels strongly off its PNG \(run 1 of session abc1234\)/);
      assert.match(all, /With an SVG \(1\)/);
      // the table is read once while it is fresh
      await fetch(at + hrefs.all);
      assert.equal(reads, 1);
      // C, which no run of this session reported, has a plain page; a picture the table does not name has none
      const plain = await fetch(at + hrefs.picture(C));
      assert.equal(plain.status, 200);
      const text = await plain.text();
      assert.match(text, /<body data-out="IDE\/Images\/C\.png">/);
      assert.match(text, /No run of this session reported this picture/);
      assert.equal((await fetch(at + hrefs.picture("IDE/Images/Nope.png"))).status, 404);
      // an image no shot takes is listed and shown, alone when the baseline has the same bytes; a
      // poster frame and the favicon are not listed; and no action reaches it
      assert.match(all, /No automated capture \(1\)/);
      assert.doesNotMatch(all, /yt-x\.jpg|favicon/);
      const hand = await (await fetch(at + hrefs.picture(HAND))).text();
      assert.match(hand, /No tool takes this image/);
      assert.doesNotMatch(hand, /HEAD \(/);
      const file = await fetch(at + hrefs.docs(HAND));
      assert.equal(file.headers.get("content-type").split(";")[0], "image/webp");
      assert.equal((await fetch(at + hrefs.picture("assets/thumbnails/yt-x.jpg"))).status, 404);
      const acted = await fetch(at + hrefs.act(HAND), {
        method: "POST",
        headers: { origin: at, "content-type": "application/json" },
        body: "{}",
      });
      assert.equal(acted.status, 404);
      // the overview links to the page, and lists the picture the table names with no file under
      // docs, whose page is the plain one, with its retake
      const overview = await (await fetch(`${at}/`)).text();
      assert.match(overview, /<a href="\/all">All pictures<\/a>/);
      assert.match(overview, /Not taken yet \(1\)/);
      assert.match(overview, /IDE\/Images\/Untaken\.png<\/a><\/h3>\n<p class="chips">[^\n]*not taken yet/);
      const untakenPage = await (await fetch(at + hrefs.picture(UNTAKEN))).text();
      assert.match(untakenPage, /No run of this session reported this picture/);
      assert.match(untakenPage, /Retake this picture/);
      // a table that cannot be read is said so, on a server that has none yet
      table = null;
      const app2 = createReviewServer({
        session: openSession(root, base),
        revision,
        manifest: () => openManifest(path.join(root, "manifest.json")),
        docsRoot: docs,
        shots: async () => {
          throw new Error("shoot_docs.mjs --list exited 2");
        },
      });
      try {
        const at2 = `http://127.0.0.1:${await app2.listen(0)}`;
        assert.match(
          await (await fetch(at2 + hrefs.all)).text(),
          /The table of shots could not be read: shoot_docs\.mjs --list exited 2/,
        );
      } finally {
        await app2.close();
      }
    } finally {
      await app.close();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("offers a replay that ended with pictures it could not draw again a retake of them", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-replay-"));
    const docs = path.join(root, "docs");
    fs.mkdirSync(docs);
    const revision = stubRevision("a", {});
    const session = openSession(root, () => ({ hash: revision.hash, short: revision.short, build: 1500 }));
    session.addRun({ tool: "replay", args: ["--only", "A|B"] });
    const { dir, events } = runPaths(root, 1);
    fs.mkdirSync(dir, { recursive: true });
    appendEvent(events, { type: "run", tool: "replay", pictures: [A, B] });
    appendEvent(events, { type: "retake", out: B, why: "no answer for 1 question" });
    appendEvent(events, { type: "summary", counts: {}, retakes: [{ out: B, why: "no answer for 1 question" }] });
    session.endRun(1, { exit: 1, stopped: false });
    const app = createReviewServer({
      session,
      revision,
      manifest: () => openManifest(path.join(root, "manifest.json")),
      docsRoot: docs,
    });
    try {
      const page = await (await fetch(`http://127.0.0.1:${await app.listen(0)}${hrefs.runs}`)).text();
      const retake =
        /<button type="button" data-url="\/api\/runs" data-act="([^"]*)"[^>]*>Retake what failed \(1\)<\/button>/.exec(
          page,
        );
      assert.ok(retake, "the replay offers Retake what failed");
      assert.deepEqual(JSON.parse(retake[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&")), {
        kind: "retake",
        pictures: [B],
        svg: true,
      });
      assert.match(page, /title="a new retake of the picture run 1 failed on or could not draw again:/);
    } finally {
      await app.close();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("a retake that says nothing of Drover goes as the box stands: as the newest retake went, or by --drover", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-through-"));
    const docs = path.join(root, "docs");
    fs.mkdirSync(docs);
    const script = path.join(root, "tool.mjs");
    fs.writeFileSync(script, "process.exit(0);\n");
    const revision = stubRevision("a", {});
    const make = (drover) =>
      createReviewServer({
        session: openSession(root, () => ({ hash: revision.hash, short: revision.short, build: 1500 })),
        revision,
        manifest: () => openManifest(path.join(root, "manifest.json")),
        docsRoot: docs,
        command: { script },
        drover,
      });
    const opened = async (drover, act) => {
      const app = make(drover);
      try {
        const base = `http://127.0.0.1:${await app.listen(0)}`;
        const ticked = async () =>
          /name="drover"( checked)?/.exec(await (await fetch(base + hrefs.runs)).text())?.[1] !== undefined;
        // starts a retake, and says whether its command line has --drover
        const retake = async (more = {}) => {
          const res = await fetch(base + hrefs.startRun, {
            method: "POST",
            headers: { origin: base, "content-type": "application/json" },
            body: JSON.stringify({ kind: "retake", pictures: [A], ...more }),
          });
          assert.equal(res.status, 200);
          await until("the run's end", () => !app.live().length);
          const { runs } = JSON.parse(await (await fetch(`${base}/api/state`)).text());
          return runs.at(-1).args.includes("--drover");
        };
        await act({ ticked, retake });
      } finally {
        await app.close();
      }
    };
    try {
      await opened({ available: true, checked: false }, async ({ ticked, retake }) => {
        assert.deepEqual([await ticked(), await retake()], [false, false]);
        assert.deepEqual([await retake({ drover: true }), await ticked(), await retake()], [true, true, true]);
      });
      // the choice outlives the tool, and the form's unticked box undoes it
      await opened({ available: true, checked: false }, async ({ ticked, retake }) => {
        assert.deepEqual([await ticked(), await retake({ drover: false })], [true, false]);
        assert.deepEqual([await ticked(), await retake()], [false, false]);
      });
      await opened({ available: true, checked: true }, async ({ ticked, retake }) => {
        assert.deepEqual([await ticked(), await retake()], [true, true]);
      });
      // with no Lanes clone there is no box, and no run goes through it
      await opened({ available: false, checked: false }, async ({ ticked, retake }) => {
        assert.deepEqual([await ticked(), await retake()], [false, false]);
      });
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("a retake that says nothing of a shared IDE or the pipe goes as the newest retake went", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-share-"));
    const docs = path.join(root, "docs");
    fs.mkdirSync(docs);
    const script = path.join(root, "tool.mjs");
    fs.writeFileSync(script, "process.exit(0);\n");
    const revision = stubRevision("a", {});
    const launcher = path.join(root, "tblaunch64.exe");
    const make = (pipe) =>
      createReviewServer({
        session: openSession(root, () => ({ hash: revision.hash, short: revision.short, build: 1500 })),
        revision,
        manifest: () => openManifest(path.join(root, "manifest.json")),
        docsRoot: docs,
        command: { script },
        pipe,
      });
    const opened = async (pipe, act) => {
      const app = make(pipe);
      try {
        const base = `http://127.0.0.1:${await app.listen(0)}`;
        const page = async () => (await (await fetch(base + hrefs.runs)).text()).replace(/&quot;/g, '"');
        const ticked = async (name) => new RegExp(`name="${name}" checked`).test(await page());
        // starts a retake, and gives the options of its command line this test is about
        const retake = async (more = {}) => {
          const res = await fetch(base + hrefs.startRun, {
            method: "POST",
            headers: { origin: base, "content-type": "application/json" },
            body: JSON.stringify({ kind: "retake", pictures: [A], ...more }),
          });
          assert.equal(res.status, 200);
          await until("the run's end", () => !app.live().length);
          const { runs } = JSON.parse(await (await fetch(`${base}/api/state`)).text());
          const args = runs.at(-1).args;
          return [
            !args.includes("--no-share-ide"),
            args.includes("--pipe-launcher") ? args[args.indexOf("--pipe-launcher") + 1] : null,
          ];
        };
        await act({ ticked, retake, page });
      } finally {
        await app.close();
      }
    };
    try {
      const pipe = { available: true, launcher, version: "52.0", checked: false };
      await opened(pipe, async ({ ticked, retake, page }) => {
        assert.match(await page(), /tblaunch 52\.0/);
        // shared IDEs ticked at the start, the pipe not
        assert.deepEqual([await ticked("shareIde"), await ticked("pipe"), await retake()], [true, false, [true, null]]);
        assert.deepEqual(await retake({ shareIde: false, pipe: true }), [false, launcher]);
        assert.deepEqual(
          [await ticked("shareIde"), await ticked("pipe"), await retake()],
          [false, true, [false, launcher]],
        );
        assert.deepEqual(await retake({ shareIde: true, pipe: false }), [true, null]);
        assert.deepEqual([await ticked("shareIde"), await ticked("pipe")], [true, false]);
      });
      // with no install found the box is shown disabled with the reason, and no retake goes through the pipe
      await opened(
        { available: false, refusal: "no installed tblaunch was found", checked: false },
        async ({ page, retake }) => {
          assert.match(
            await page(),
            /name="pipe" disabled> Through the pipe launcher: no installed tblaunch was found/,
          );
          assert.deepEqual(await retake({ shareIde: false }), [false, null]);
        },
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("shows an animation as its frames: playing, a filmstrip with what the verdict says of each, and one frame beside the one it is held against", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-film-"));
    const docs = path.join(root, "docs");
    const V = "IDE/Images/V.webp";
    fs.mkdirSync(path.join(docs, "IDE", "Images"), { recursive: true });
    // frames of 40 x 30 device pixels: three before, and after them a step added and one changed
    const frame = (v) => ({ width: 40, height: 30, rgba: new Uint8Array(40 * 30 * 4).fill(v), duration: 100 });
    const OLD = animationOf([frame(40), frame(90), frame(200)]);
    const NEW = animationOf([frame(40), frame(150), frame(250), frame(200)]);
    const names = { before: ["start", "draw", "run"], after: ["start", "pick", "draw", "run"] };
    fs.writeFileSync(path.join(docs, V), OLD);
    const manifestFile = path.join(root, "manifest.json");
    const manifest = openManifest(manifestFile);
    manifest.setBuild(V, 1400);
    manifest.setFrames(V, names.before);
    manifest.save();
    const revision = stubRevision("a", { [V]: OLD });
    const session = openSession(root, () => ({ hash: revision.hash, short: revision.short, build: 1500 }));
    session.addRun({ tool: "shoot_docs", args: ["--svg"] });
    const { dir, events, stage } = runPaths(root, 1);
    fs.mkdirSync(dir, { recursive: true });
    appendEvent(events, { type: "run", svg: true, jobs: [{ name: "j", pictures: [V] }] });
    const fate = {
      state: "updated",
      write: NEW,
      against: "revision",
      size: { w: 40, h: 30 },
      dark: null,
      by: "rule",
      earlier: null,
    };
    const review = reviewPicture(fate, NEW, OLD, null, names);
    assert.deepEqual(review.frameChanges.pairs, [0, -1, 1, 2]);
    writeVerdict(
      stage,
      V,
      "png",
      pngVerdict({
        decision: fate,
        review,
        build: 1501,
        scale: 2,
        frames: names.after,
        staged: stageCapture(stage, V, NEW, review.strength),
      }),
    );
    writeVerdict(stage, V, "svg", svgVerdict({ state: "not written", why: ANIMATION_WHY }));
    appendEvent(events, { type: "summary", counts: {} });
    session.endRun(1, { exit: 0, stopped: false });
    const app = createReviewServer({
      session,
      revision,
      manifest: () => openManifest(manifestFile),
      docsRoot: docs,
      shots: async () => [{ out: V, setup: "s", once: false, window: false }],
    });
    try {
      const at = `http://127.0.0.1:${await app.listen(0)}`;
      // as the tool does when it opens a session whose run staged a verdict it has not applied
      app.applyPending();
      assert.deepEqual(
        app.model().pictures.map((p) => [p.out, p.group]),
        [[V, "changed"]],
      );
      assert.deepEqual(fs.readFileSync(path.join(docs, V)), NEW, "the verdict was applied");
      assert.deepEqual(openManifest(manifestFile).entry(V).frames, names.after);
      const capture = hrefs.run(1, `pictures/${V}`);
      const page = await (await fetch(at + hrefs.picture(V))).text();
      assert.match(page, /<h2>Animation: 4 frames<\/h2>/);
      assert.match(page, /<h2>Animation: updated<\/h2>/);
      assert.doesNotMatch(page, /<h2>PNG:/);
      // both play, each as the file it is
      assert.ok(page.includes(`src="${hrefs.reference(1, V)}?play=1"`), "the one it was judged against plays");
      assert.ok(page.includes(`src="${capture}?play=1"`), "the capture plays");
      // a frame a link, with its name, its time and what the verdict says of it
      const items = [
        ...page.matchAll(/<li(?: class="(\w+)")?[^>]*><a href="([^"]*)"[^>]*>.*?<span class="step">([^<]*)<\/span>/g),
      ];
      // (the page was opened from no list, so its links keep the group the picture is in)
      const link = (n) => `${hrefs.frame(V, "all", "changed", n).replace("&", "&amp;")}#frame`;
      assert.deepEqual(
        items.map((m) => [m[1], m[2], m[3]]),
        [
          ["same", link(0), "1. start"],
          ["added", link(1), "2. pick"],
          ["changed", link(2), "3. draw"],
          ["same", link(3), "4. run"],
        ],
      );
      assert.match(page, /All the frames as one picture/);
      assert.doesNotMatch(page, /<h3 id="frame">Frame \d/);
      // a frame's page keeps the filter it was opened with
      assert.equal(hrefs.frame(V, "look", null, 2), `${hrefs.picture(V, "look")}&frame=3`);
      // the frame changed, beside the frame of the same name: the third after, the second before
      const third = await (await fetch(at + hrefs.frame(V, "all", null, 2))).text();
      assert.match(third, /<h3 id="frame">Frame 3 of 4: draw<\/h3>/);
      assert.ok(third.includes(`src="${hrefs.reference(1, V)}?frame=1"`));
      assert.ok(third.includes(`src="${capture}?frame=2"`));
      assert.match(third, /<canvas class="diffmap"/);
      assert.match(third, /aria-current="true"/);
      // the frame added has none to stand beside
      const second = await (await fetch(at + hrefs.frame(V, "all", null, 1))).text();
      assert.match(second, /<h3 id="frame">Frame 2 of 4: pick<\/h3>/);
      assert.match(second, /there is no frame to hold it against/);
      assert.doesNotMatch(second, /<canvas class="diffmap"/);
      // a frame that is none shows the page with none chosen
      assert.doesNotMatch(await (await fetch(`${at}${hrefs.picture(V)}?frame=9`)).text(), /<h3 id="frame">/);

      // the files: a frame as a PNG, the animation as it is, and else the strip of its frames
      const got = async (url) => {
        const r = await fetch(at + url);
        return {
          status: r.status,
          type: r.headers.get("content-type")?.split(";")[0],
          bytes: Buffer.from(await r.arrayBuffer()),
        };
      };
      const one = await got(`${capture}?frame=2`);
      assert.equal(one.type, "image/png");
      const drawn = decodePng(one.bytes);
      assert.deepEqual([drawn.width, drawn.height, drawn.rgba[0]], [40, 30, 250]);
      const before = decodePng((await got(`${hrefs.reference(1, V)}?frame=1`)).bytes);
      assert.equal(before.rgba[0], 90);
      const played = await got(`${capture}?play=1`);
      assert.equal(played.type, "image/webp");
      assert.deepEqual(played.bytes, NEW);
      const strip = await got(capture);
      assert.equal(strip.type, "image/png");
      assert.deepEqual([decodePng(strip.bytes).width, decodePng(strip.bytes).height], [80, 60]);
      assert.equal((await got(`${capture}?frame=4`)).status, 404);
      assert.equal((await got(`${capture}?frame=x`)).status, 404);
    } finally {
      await app.close();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("leaves a failed picture the table no longer names out of the overview and of Retake what failed", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-gone-"));
    const docs = path.join(root, "docs");
    fs.mkdirSync(docs);
    const GONE = "IDE/Images/Gone.png";
    const GONE_LIGHT = "IDE/Images/Gone.light.png";
    const revision = stubRevision("a", {});
    const session = openSession(root, () => ({ hash: revision.hash, short: revision.short, build: 1500 }));
    session.addRun({ tool: "shoot_docs", args: ["--svg"] });
    const { dir, events } = runPaths(root, 1);
    fs.mkdirSync(dir, { recursive: true });
    appendEvent(events, { type: "run", svg: true, jobs: [{ name: "j", pictures: [A, GONE, GONE_LIGHT] }] });
    for (const out of [A, GONE, GONE_LIGHT]) appendEvent(events, { type: "failed", job: "j", out, error: "boom" });
    appendEvent(events, { type: "summary", counts: {} });
    session.endRun(1, { exit: 1, stopped: false });
    const app = createReviewServer({
      session,
      revision,
      manifest: () => openManifest(path.join(root, "manifest.json")),
      docsRoot: docs,
      shots: async () => [{ out: A, setup: "s", once: false, window: false }],
    });
    try {
      const at = `http://127.0.0.1:${await app.listen(0)}`;
      // before the table is read nothing is gone
      assert.deepEqual(
        app.model().pictures.map((p) => p.out),
        [A, GONE_LIGHT, GONE],
      );
      await fetch(at + hrefs.all);
      assert.deepEqual(
        app.model().pictures.map((p) => [p.out, p.group]),
        [[A, "failed"]],
      );
      assert.doesNotMatch(await (await fetch(`${at}/`)).text(), /Gone/);
      const retake =
        /<button type="button" data-url="\/api\/runs" data-act="([^"]*)"[^>]*>Retake what failed \(1\)<\/button>/.exec(
          await (await fetch(at + hrefs.runs)).text(),
        );
      assert.ok(retake, "run 1 offers a retake of A alone");
      assert.deepEqual(JSON.parse(retake[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&")).pictures, [A]);
    } finally {
      await app.close();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("applies a verdict as it arrives, takes a review's decisions and allowances, lists what changed outside its runs, and moves to HEAD", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-act-"));
    const docs = path.join(root, "docs");
    const Z = "IDE/Images/Z.png";
    fs.mkdirSync(path.join(docs, "IDE", "Images"), { recursive: true });
    fs.writeFileSync(path.join(docs, Z), flat(true));
    const script = path.join(root, "fake-run.mjs");
    fs.writeFileSync(script, FAKE);
    const head = flat(false);
    const capture = flat(true);
    const manifestFile = path.join(root, "manifest.json");
    const app = createReviewServer({
      session: openSession(root, () => ({ hash: "a".repeat(40), short: "aaaaaaaa", build: 1500 })),
      revision: stubRevision("a", { [A]: head, [Z]: head }),
      manifest: () => openManifest(manifestFile),
      docsRoot: docs,
      // a commit made outside the tool, whose A is the capture
      head: () => ({ hash: "b".repeat(40), short: "bbbbbbbb", build: 1501 }),
      baselineOf: (rev) => (rev.startsWith("a") ? { hash: "a".repeat(40), short: "aaaaaaaa", build: 1500 } : null),
      revisionAt: (hash) => stubRevision(hash[0], { [A]: capture }),
      // the commit changed A's picture
      changedBetween: () => new Set([A]),
      changed: () => [
        { out: Z, status: "modified" },
        { out: A, status: "added" },
      ],
      command: { script },
    });
    try {
      const port = await app.listen(0);
      const base = `http://127.0.0.1:${port}`;
      const get = async (p) => {
        const res = await fetch(base + p);
        return { status: res.status, text: await res.text() };
      };
      const post = async (p, body, headers = {}) => {
        const res = await fetch(base + p, {
          method: "POST",
          headers: { origin: base, "content-type": "application/json", ...headers },
          body: JSON.stringify(body),
        });
        return [res.status, await res.json()];
      };
      const docsA = () => fs.readFileSync(path.join(docs, A));
      const svgA = path.join(docs, "IDE/Images/A.svg");
      const pic = (out) => app.model().pictures.find((p) => p.out === out);
      const handle = app.start({ tool: "shoot_docs", args: ["--only", "A|B"] });
      // the verdict is recorded as its event arrives and applied a turn or more later (shot-host's
      // queue), so wait for its SVG under docs, which is written last
      await until("A's SVG verdict applied", () => pic(A)?.svg && fs.existsSync(svgA));

      // applied as it arrived: the capture and its SVG
      assert.ok(docsA().equals(capture));
      assert.ok(fs.existsSync(svgA));
      assert.equal(openManifest(manifestFile).entry(A).build, 1501);

      // Z, which no run reported, is changed outside the runs; A, which one did, is not
      assert.deepEqual([pic(Z).group, pic(A).outside], ["outside", null]);
      const overview = await get("/");
      assert.match(overview.text, /Changed outside the session's runs \(1\)/);
      assert.match(overview.text, /Move the session to bbbbbbbb/);
      assert.match((await get(`/picture/${Z}`)).text, /No run of this session reported this picture/);
      assert.equal((await get(hrefs.outsideMap(Z))).status, 200);
      // Z kept as it is: recorded against its bytes, and its page says the commit takes it
      assert.match((await get(`/picture/${Z}`)).text, /The commit takes nothing of this picture until/);
      assert.deepEqual(await post(hrefs.act(Z), { action: "keep-outside" }), [200, { ok: true }]);
      assert.deepEqual([pic(Z).outsideKept, Object.keys(app.session().data.outside)], [true, [Z]]);
      assert.match((await get(`/picture/${Z}`)).text, /A review kept it as it is, and the commit takes it/);
      // then put back as the baseline has it: the record goes
      assert.deepEqual(await post(hrefs.act(Z), { action: "put-back" }), [200, { ok: true }]);
      assert.ok(fs.readFileSync(path.join(docs, Z)).equals(head));
      assert.deepEqual(app.session().data.outside, {});
      // A has no file changed outside the runs to keep
      assert.equal((await post(hrefs.act(A), { action: "keep-outside" }))[0], 400);

      // a POST from another origin, or not of JSON, changes nothing
      assert.equal(
        (await post(hrefs.act(A), { action: "png", keep: "old" }, { origin: "http://docs.example" }))[0],
        403,
      );
      assert.equal(
        (await post(hrefs.act(A), { action: "png", keep: "old" }, { "content-type": "text/plain" }))[0],
        415,
      );
      assert.equal(openManifest(manifestFile).entry(A).png, undefined);

      // the queue of PNGs updated: A alone, its filter beside Needs a look, its own Resume, one
      // group on the overview, and its place kept in the session apart from Needs a look's
      assert.equal(pic(A).png.state, "updated");
      const updatedView = (await get("/?filter=updated")).text;
      assert.match(
        updatedView,
        /<a href="\/\?filter=look">Needs a look \(\d+\)<\/a><a href="\/\?filter=updated" aria-current="page">PNG updated \(1\)<\/a>/,
      );
      assert.match(updatedView, /<div class="cards" data-group="updated">\n<article class="card" id="[^"]+">/);
      assert.match(
        updatedView,
        new RegExp(`href="/picture/${A}\\?filter=updated">Resume at 1 of 1</a> in PNG updated`),
      );
      assert.doesNotMatch(updatedView, /data-group="changed"/);
      const lookPlace = app.session().data.place;
      assert.match(
        (await get(`/picture/${A}?filter=updated`)).text,
        /<span class="where">1 of 1 · PNG updated<\/span>/,
      );
      assert.deepEqual([app.session().data.updatedPlace, app.session().data.place], [A, lookPlace]);

      // keep the old picture: HEAD's goes back, its SVG with it (HEAD has none)
      assert.deepEqual(await post(hrefs.act(A), { action: "png", keep: "old" }), [200, { ok: true }]);
      assert.ok(docsA().equals(head));
      assert.equal(fs.existsSync(svgA), false);
      assert.deepEqual([pic(A).png.state, pic(A).png.by, pic(A).group], ["restored", "decision", "noise"]);
      assert.deepEqual(openManifest(manifestFile).entry(A).png.decision, { keep: "old", capture: hashOf(capture) });
      assert.match((await get(`/picture/${A}`)).text, /aria-pressed="true">Keep the old picture/);
      // a page opened in another group keeps its pager there after the decision moved A to Only
      // noise: from Needs a look, by its filter or the overview's group, and from any other group
      const where = async (q) => /<span class="where">([^<]*)<\/span>/.exec((await get(`/picture/${A}${q}`)).text)[1];
      assert.match(await where(""), / · Only noise$/);
      assert.match(await where("?filter=look"), / · Needs a look$/);
      assert.match(await where("?group=look"), / · Needs a look$/);
      assert.match(await where("?group=changed"), / · Changed, most changed first$/);
      // out of PNG updated, which counts none now, and still in its place there
      assert.match(await where("?filter=updated"), /^1 of 1 · PNG updated$/);
      assert.match((await get("/")).text, /PNG updated \(0\)/);
      assert.doesNotMatch((await get("/")).text, /in PNG updated/);
      // a group that is no group is the picture's own
      assert.equal(await where("?group=nonsense"), await where(""));
      // its neighbours' links keep the group each is in
      assert.match(
        (await get(`/picture/${A}?group=look`)).text,
        /rel="(?:prev|next)" href="\/picture\/[^"?]+\?group=[a-z]+"/,
      );

      // moved to HEAD: the verdict judged against the old baseline's picture needs a look,
      // and judged again it is against the new one's, which is the capture
      assert.deepEqual((await post(hrefs.moveBaseline, { action: "move" }))[0], 200);
      assert.equal(app.model().pictures.find((p) => p.out === A).png.look.why, "baseline");
      assert.doesNotMatch((await get("/")).text, /Move the session to/);
      // moved back, which changes no file: the verdict is compared with its own baseline again
      assert.match((await get("/")).text, /Move back to aaaaaaaa/);
      assert.deepEqual((await post(hrefs.moveBaseline, { action: "back" }))[0], 200);
      assert.deepEqual([app.session().data.baseline.short, pic(A).group], ["aaaaaaaa", "noise"]);
      assert.equal(app.session().data.baseline.moved.fromHash, "b".repeat(40));
      assert.ok(docsA().equals(head));
      assert.deepEqual((await post(hrefs.moveBaseline, { action: "move" }))[0], 200);
      assert.equal(pic(A).png.look.why, "baseline");
      assert.equal((await post(hrefs.act(A), { action: "judge" }))[0], 200);
      assert.deepEqual([pic(A).png.state, pic(A).png.look], ["restored", null]);
      assert.ok(docsA().equals(capture));
      // every picture judged again at once, as each one's Judge again does: the same verdict; of a
      // program's window (a scale in the manifest) only, none here; and a scope that is none refused
      assert.match((await get("/")).text, /Judge the program windows again/);
      const [allStatus, all] = await post(hrefs.judgeAll, { scope: "all" });
      assert.equal(allStatus, 200);
      assert.ok(all.judged >= 1);
      assert.deepEqual([pic(A).png.state, pic(A).png.look], ["restored", null]);
      assert.deepEqual(await post(hrefs.judgeAll, { scope: "windows" }), [200, { ok: true, judged: 0 }]);
      const [badStatus, bad] = await post(hrefs.judgeAll, { scope: "some" });
      assert.notEqual(badStatus, 200);
      assert.match(bad.error, /scope must be/);

      // stale decisions removed from the overview (shot-prune.mjs): A's is about the session's own
      // last capture of it, so it stays; one about bytes no session holds goes, and only it
      assert.match((await get("/")).text, /The manifest holds 1 review decision /);
      assert.deepEqual(await post(hrefs.pruneDecisions, {}), [200, { ok: true, removed: 0, kept: 1 }]);
      assert.match((await get("/")).text, /No review decision was stale, at [^;]+; 1 kept\./);
      const stale = openManifest(manifestFile);
      stale.setPart("Other.png", "png", "decision", { keep: "old", capture: "0".repeat(40) });
      stale.setPart("Other.png", "png", "ignore", [[0, 0, 2, 2]]);
      stale.save();
      assert.deepEqual(await post(hrefs.pruneDecisions, {}), [200, { ok: true, removed: 1, kept: 1 }]);
      assert.deepEqual(openManifest(manifestFile).entry("Other.png"), { png: { ignore: [[0, 0, 2, 2]] } });
      assert.deepEqual(openManifest(manifestFile).entry(A).png.decision, { keep: "old", capture: hashOf(capture) });
      assert.match((await get("/")).text, /Removed 1 review decision that could no longer apply, at [^;]+; 1 kept\./);

      // an allowance refused, then applied; back to the defaults and to the rule
      const [status, refused] = await post(hrefs.act(A), { action: "allowance", png: { levels: "300" } });
      assert.equal(status, 400);
      assert.match(refused.error, /noise levels must be a whole number from 0 to 255/);
      const allowance = {
        action: "allowance",
        png: { levels: "255", share: "100", ignore: "[0, 0, 4, 4]" },
        svg: { share: "1" },
      };
      assert.equal((await post(hrefs.act(A), allowance))[0], 200);
      // (the file is HEAD's picture, put back: its build is not known)
      assert.deepEqual(openManifest(manifestFile).entry(A), {
        png: {
          noise: { levels: 255, share: 100 },
          ignore: [[0, 0, 4, 4]],
          decision: { keep: "old", capture: hashOf(capture) },
        },
        svg: { bar: { share: 1 } },
      });
      // The overview's card shows both allowances.
      const cards = (await get("/")).text;
      assert.match(cards, />PNG: allowance</);
      assert.match(cards, />SVG: allowance</);
      assert.equal((await post(hrefs.act(A), { action: "allowance", png: {}, svg: {} }))[0], 200);
      assert.doesNotMatch((await get("/")).text, />PNG: allowance</);
      assert.equal((await post(hrefs.act(A), { action: "rule" }))[0], 200);
      assert.equal(openManifest(manifestFile).entry(A), null);
      assert.deepEqual([pic(A).png.by, pic(A).png.state], ["rule", "restored"]);

      handle.stop();
      assert.equal(await handle.exited, 0);
    } finally {
      for (const h of app.live()) h.kill();
      await app.close();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  // A clean-up as shoot_docs.mjs --cleanup makes one, put before the stand-in run: its list,
  // and, when it is not a dry run, a wait for the file "go" beside it before it ends.
  const CLEANUP = `const cleanupArgs = process.argv.slice(2);
if (cleanupArgs.includes("--cleanup")) {
  const { existsSync } = await import("node:fs");
  if (cleanupArgs.includes("--stage") || cleanupArgs.includes("--events")) process.exit(2);
  const dry = cleanupArgs.includes("--dry-run");
  console.log("IDE/Images/Z.png: " + (dry ? "would be put back" : "put back") + " as aaaaaaaa has it");
  if (!dry) while (!existsSync(new URL("./go", import.meta.url))) await new Promise((r) => setTimeout(r, 20));
  process.exit(0);
}
`;

  test("moves to HEAD read in another thread, as the tool reads it, and says so when HEAD cannot be read", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-move-"));
    const docs = path.join(root, "docs");
    fs.mkdirSync(docs, { recursive: true });
    let headNow = async () => ({ hash: "b".repeat(40), short: "bbbbbbbb", build: 1501 });
    const app = createReviewServer({
      session: openSession(root, () => ({ hash: "a".repeat(40), short: "aaaaaaaa", build: 1500 })),
      revision: stubRevision("a", {}),
      manifest: () => openManifest(path.join(root, "manifest.json")),
      docsRoot: docs,
      // as shot-git-worker.mjs answers: a promise
      head: () => headNow(),
      revisionAt: (hash) => stubRevision(hash[0], {}),
      changedBetween: () => new Set(),
      changed: async () => [],
    });
    try {
      const port = await app.listen(0);
      const base = `http://127.0.0.1:${port}`;
      const move = async () => {
        const res = await fetch(base + hrefs.moveBaseline, {
          method: "POST",
          headers: { origin: base, "content-type": "application/json" },
          body: JSON.stringify({ action: "move" }),
        });
        return [res.status, await res.json()];
      };
      const [status, moved] = await move();
      assert.equal(status, 200, JSON.stringify(moved));
      assert.equal(app.session().data.baseline.short, "bbbbbbbb");
      headNow = async () => {
        throw new Error("git failed");
      };
      assert.deepEqual(await move(), [400, { error: "HEAD cannot be read" }]);
      assert.equal(app.session().data.baseline.short, "bbbbbbbb");
    } finally {
      await app.close();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("starts, stops and lists runs from its runs page, one at a time, and holds a review's actions while a clean-up runs", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-runs-"));
    const docs = path.join(root, "docs");
    const Z = "IDE/Images/Z.png";
    fs.mkdirSync(path.join(docs, "IDE", "Images"), { recursive: true });
    fs.writeFileSync(path.join(docs, Z), flat(true));
    const script = path.join(root, "fake-run.mjs");
    fs.writeFileSync(script, CLEANUP + FAKE);
    const hash = "a".repeat(40);
    let changed = [{ out: Z, status: "modified" }];
    const app = createReviewServer({
      session: openSession(root, () => ({ hash, short: "aaaaaaaa", build: 1500 })),
      revision: stubRevision("a", { [A]: flat(false), [Z]: flat(false) }),
      manifest: () => openManifest(path.join(root, "manifest.json")),
      docsRoot: docs,
      changed: () => changed,
      ides: [{ build: 1501, exe: "C:/tb/twinBASIC.exe" }],
      command: { script },
    });
    try {
      const port = await app.listen(0);
      const base = `http://127.0.0.1:${port}`;
      const get = async (p) => (await fetch(base + p)).text();
      const post = async (p, body) => {
        const res = await fetch(base + p, {
          method: "POST",
          headers: { origin: base, "content-type": "application/json" },
          body: JSON.stringify(body),
        });
        return [res.status, await res.json()];
      };
      const ended = (n) => until(`run ${n}'s end`, () => !app.live().length);

      const empty = await get(hrefs.runs);
      assert.match(empty, /No run yet\./);
      assert.match(empty, /<option value="1501" selected>BETA 1501: newer than the baseline's BETA 1500<\/option>/);
      for (const kind of ["retake", "replay", "cleanup"])
        assert.match(empty, new RegExp(`id="start-${kind}" data-kind="${kind}"`));
      assert.match(await get("/"), /No run yet: start one on the <a href="\/runs">runs page<\/a>/);

      // a clean-up's list first, with the button that puts them back
      assert.deepEqual(await post(hrefs.startRun, { kind: "cleanup", dryRun: true, only: "Z" }), [
        200,
        { ok: true, run: 1 },
      ]);
      await ended(1);
      let page = await get(hrefs.runs);
      assert.match(page, /Run 1: Clean-up, a dry run, ended, exit 0/);
      assert.match(page, /<pre class="log">IDE\/Images\/Z\.png: would be put back as aaaaaaaa has it<\/pre>/);
      assert.match(page, new RegExp(`node scripts/shoot_docs\\.mjs --cleanup --dry-run --only Z --against ${hash}`));
      assert.match(
        page,
        /data-act="\{&quot;kind&quot;:&quot;cleanup&quot;,&quot;only&quot;:&quot;Z&quot;\}"[^>]*>Put them back</,
      );

      // the clean-up itself: nothing else starts and a review's actions wait until it ends
      assert.equal((await post(hrefs.startRun, { kind: "cleanup", only: "Z" }))[0], 200);
      assert.equal(app.model().pictures.find((p) => p.out === Z).group, "outside");
      const [busy, refused] = await post(hrefs.startRun, { kind: "replay" });
      assert.deepEqual([busy, refused.error], [400, "run 2 is running: a new run starts once it has ended"]);
      assert.match(
        (await post(hrefs.act(Z), { action: "judge" }))[1].error,
        /run 2, a clean-up, is putting pictures back/,
      );
      assert.match((await post(hrefs.moveBaseline, {}))[1].error, /run 2, a clean-up/);
      assert.match((await post(hrefs.runAct(2), { action: "stop" }))[1].error, /a clean-up cannot be stopped/);
      assert.match(await get(hrefs.runs), /Run 2, a clean-up, is running/);
      changed = [];
      fs.writeFileSync(path.join(root, "go"), "");
      await ended(2);
      // what it put back has left the outside group at once, not once git is read again a second later
      assert.equal(app.model().pictures.length, 0);
      assert.doesNotMatch(await get(hrefs.runs), /Put them back/);

      // a retake of the pictures selected, on the install chosen by its build
      assert.match(
        (await post(hrefs.startRun, { kind: "retake", ide: "999" }))[1].error,
        /no install of BETA 999 was found/,
      );
      assert.deepEqual(await post(hrefs.startRun, { kind: "retake", pictures: [A], ide: "1501" }), [
        200,
        { ok: true, run: 3 },
      ]);
      await until("A's SVG verdict", () => app.model().pictures.find((p) => p.out === A)?.svg);
      const [state] = JSON.parse(await get("/api/state")).runs.slice(-1);
      assert.deepEqual(state.args, [
        "--svg",
        "--only",
        "^(?:IDE/Images/A\\.png)$",
        "--against",
        hash,
        "--ide",
        "C:/tb/twinBASIC.exe",
      ]);
      assert.deepEqual(state.jobs, [{ name: "j", state: "started", error: null, pictures: 2, done: 1, failed: 0 }]);
      page = await get(hrefs.runs);
      assert.match(page, /<li><code>j<\/code> <progress max="2" value="1"><\/progress>1 of 2<\/li>/);
      assert.match(page, /<pre class="log">taking IDE\/Images\/A\.png<\/pre>/);
      assert.match(page, />Stop</);
      assert.match(
        await get(`/picture/${A}`),
        /<button[^>]*disabled title="run 3 is running[^"]*">Retake this picture</,
      );
      assert.match((await post(hrefs.runAct(3), { action: "kill" }))[1].error, /stop run 3 first/);
      assert.deepEqual(await post(hrefs.runAct(3), { action: "stop" }), [200, { ok: true }]);
      await ended(3);
      page = await get(hrefs.runs);
      assert.match(page, /Run 3: Retake, stopped, exit 0/);
      assert.doesNotMatch(page, />Stop<|>Kill</);
      assert.match((await post(hrefs.runAct(3), { action: "stop" }))[1].error, /run 3 is not running/);
      assert.match(await get(`/picture/${A}`), /<button[^>]*>Retake this picture</);
      assert.doesNotMatch(await get(`/picture/${A}`), /disabled title="run/);
    } finally {
      for (const h of app.live()) h.kill();
      await app.close();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("commits the session's own files and nothing else, closes the session, and serves the next one", async (t) => {
    const repo = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-commit-"));
    const reviewRoot = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-session-"));
    // the file the test's pre-commit hook waits for; written here too, so a failed test lets git end
    const gate = path.join(reviewRoot, "gate");
    t.after(() => {
      fs.writeFileSync(gate, "");
      fs.rmSync(repo, { recursive: true, force: true });
      fs.rmSync(reviewRoot, { recursive: true, force: true });
    });
    const git = (...args) => execFileSync("git", args, { cwd: repo, stdio: ["ignore", "pipe", "ignore"] }).toString();
    try {
      git("init", "-q");
    } catch {
      t.skip("no git");
      return;
    }
    for (const [k, v] of [
      ["core.autocrlf", "false"],
      ["user.name", "t"],
      ["user.email", "t@t"],
      ["commit.gpgsign", "false"],
    ])
      git("config", k, v);
    const docs = path.join(repo, "docs");
    fs.mkdirSync(path.join(docs, "IDE", "Images"), { recursive: true });
    fs.mkdirSync(path.join(repo, "test", "shots"), { recursive: true });
    fs.writeFileSync(path.join(docs, A), flat(false));
    fs.writeFileSync(path.join(repo, "other.txt"), "o\n");
    // a page that declares a wrong size for A: the run's verdict on A sets it, and the commit takes that
    const pageFile = path.join(docs, "IDE", "Page.md");
    const pageText = (size, line) => `![A](Images/A.png){:width="${size[0]}" height="${size[1]}"}\n\n${line}\n`;
    fs.writeFileSync(pageFile, pageText([1, 1], "Old line."));
    git("add", ".");
    git("commit", "-q", "-m", "x");
    const script = path.join(reviewRoot, "fake-run.mjs");
    fs.writeFileSync(script, FAKE);
    const manifestFile = path.join(repo, "test", "shots", "manifest.json");
    const baselineOf = (hash) => ({ hash, short: hash.slice(0, 8), build: null });
    const headHash = () => git("rev-parse", "HEAD").trim();
    let committed = null;
    const app = createReviewServer({
      session: openSession(reviewRoot, () => baselineOf(headHash())),
      revision: openRevision(docs, "HEAD"),
      manifest: () => openManifest(manifestFile),
      docsRoot: docs,
      repoRoot: repo,
      head: () => baselineOf(headHash()),
      revisionAt: (hash) => openRevision(docs, hash),
      command: { script },
      onCommit(commit) {
        committed = commit;
        const archive = app.session().archive(commit);
        return {
          session: openSession(reviewRoot, () => baselineOf(commit.hash)),
          revision: openRevision(docs, commit.hash),
          archive,
        };
      },
      archived: () => listArchived(reviewRoot),
    });
    let archivedApp = null;
    try {
      const port = await app.listen(0);
      const base = `http://127.0.0.1:${port}`;
      const get = async (p) => (await fetch(base + p)).text();
      const post = async (p, body) => {
        const res = await fetch(base + p, {
          method: "POST",
          headers: { origin: base, "content-type": "application/json" },
          body: JSON.stringify(body),
        });
        return [res.status, await res.json()];
      };
      const handle = app.start({ tool: "shoot_docs", args: ["--only", "A|B"] });
      // recorded as its event arrives, applied a turn or more later: wait for the SVG under docs
      await until(
        "A's SVG verdict applied",
        () =>
          app.model().pictures.find((p) => p.out === A)?.svg &&
          fs.existsSync(path.join(docs, "IDE", "Images", "A.svg")),
      );
      fs.writeFileSync(path.join(repo, "other.txt"), "changed\n");
      // A is 40 x 30 device pixels, shown at 20 x 15
      assert.equal(fs.readFileSync(pageFile, "utf8"), pageText([20, 15], "Old line."));
      const files = ["docs/IDE/Images/A.png", "docs/IDE/Images/A.svg", "docs/IDE/Page.md", "test/shots/manifest.json"];
      const message = "Screenshots retaken on BETA 1501: 1 picture changed; 1 SVG written; their sizes set on 1 page";

      // nothing is committed while a run runs
      let page = await get(hrefs.commitPage);
      assert.match(
        page,
        /<button type="submit" disabled title="run 1 is running: commit once it has ended">Commit 4 files</,
      );
      assert.match((await post(hrefs.commit, { message, files }))[1].error, /run 1 is running/);
      handle.stop();
      await handle.exited;
      await until("the run's end", () => !app.live().length);
      // the page edited besides: the commit takes its size alone
      fs.writeFileSync(pageFile, pageText([20, 15], "Edited line."));

      // the files the session changed, its default message, and the other change left out
      page = await get(hrefs.commitPage);
      assert.ok(page.includes(`data-files="${JSON.stringify(files).replace(/"/g, "&quot;")}"`));
      // While the commit runs, its status says so, not the "applying..." of every other action.
      assert.match(page, /<form class="commit" id="commit" data-keep data-busy="committing\.\.\."/);
      assert.ok(page.includes('from.closest("[data-busy]")?.dataset.busy || "applying..."'));
      assert.ok(page.includes(`data-default="${message}">${message}</textarea>`));
      assert.match(page, /<button type="submit">Commit 4 files</);
      assert.ok(
        page.includes(
          "<tr><td><code>docs/IDE/Page.md</code></td><td>modified</td><td>the size of A.png, without the page's other changes</td></tr>",
        ),
      );
      assert.ok(
        page.includes(
          `<tr><td><code><a href="/picture/IDE/Images/A.png">docs/IDE/Images/A.png</a></code></td><td>modified</td><td>changed by the tool's verdict</td></tr>`,
        ),
      );
      assert.match(
        page,
        /<h2>Left out \(2\)<\/h2>[\s\S]*<li><code>docs\/IDE\/Page\.md<\/code> modified<\/li><li><code>other\.txt<\/code> modified<\/li>/,
      );
      assert.match(await get("/"), /<a href="\/commit">Commit<\/a>/);

      // refused: another list of files than the session's, and an empty message
      assert.match(
        (await post(hrefs.commit, { message, files: files.slice(1) }))[1].error,
        /has changed since the page was drawn/,
      );
      assert.match((await post(hrefs.commit, { message: "  ", files }))[1].error, /the message is empty/);
      assert.equal(headHash(), app.session().data.baseline.hash);

      // While git and the hooks run, the server answers, every page says the commit is under
      // way, and nothing can change: a pre-commit hook holds the commit until the gate is there.
      const hook = path.join(repo, ".git", "hooks", "pre-commit");
      fs.writeFileSync(hook, `#!/bin/sh\nwhile [ ! -e "${gate.replace(/\\/g, "/")}" ]; do sleep 0.05; done\n`);
      fs.chmodSync(hook, 0o755);
      const pending = post(hrefs.commit, { message: "Screenshots: A", files: [...files].reverse() });
      await until("the commit to be under way", () => app.committing() !== null);
      page = await get(hrefs.commitPage);
      assert.match(page, /<span class="status" role="status">committing\.\.\.<\/span>/);
      assert.match(page, /Committing the session: <q>Screenshots: A<\/q>/);
      assert.match(page, /data-default="Screenshots: A" readonly>Screenshots: A<\/textarea>/);
      assert.match(page, /<button type="submit" disabled title="the session is being committed">Commit 4 files</);
      // the page holds its size-only text while git commits it (the hook holds git)
      await until(
        "the page to hold its size-only text",
        () => fs.readFileSync(pageFile, "utf8") === pageText([20, 15], "Old line."),
      );
      assert.match(await get("/"), /Committing the session: <q>Screenshots: A<\/q>/);
      assert.match(await get(hrefs.runs), /<p class="notice">Committing the session/);
      assert.match(await get(`/picture/${A}`), /disabled title="the session is being committed: a new run starts/);
      assert.match((await post(hrefs.act(A), { action: "png", keep: "old" }))[1].error, /being committed/);
      assert.match((await post(hrefs.startRun, { kind: "replay", only: "A" }))[1].error, /being committed/);
      assert.match((await post(hrefs.commit, { message, files }))[1].error, /being committed/);
      assert.equal(headHash(), app.session().data.baseline.hash);
      fs.writeFileSync(gate, "");

      // committed: those files and nothing else, the session archived and the next one served
      const [status, done] = await pending;
      fs.rmSync(hook);
      assert.equal(app.committing(), null);
      assert.equal(status, 200, done.error);
      assert.deepEqual([done.hash, done.short, done.archive], [headHash(), committed.short, committed.short]);
      assert.equal(git("log", "-1", "--format=%B").trim(), "Screenshots: A");
      assert.equal(
        git("show", "--name-status", "--format=", "HEAD"),
        "M\tdocs/IDE/Images/A.png\nA\tdocs/IDE/Images/A.svg\nM\tdocs/IDE/Page.md\nA\ttest/shots/manifest.json\n",
      );
      // the ledger holds the commit's pictures at the blobs it committed, the page and the manifest not
      const ledger = fs.readFileSync(path.join(reviewRoot, "committed.jsonl"), "utf8").trim().split("\n");
      const last = JSON.parse(ledger.at(-1));
      assert.deepEqual(
        [last.message, last.checkout, last.files],
        [
          "Screenshots: A",
          null,
          ["A.png", "A.svg"].map((f) => [`docs/IDE/Images/${f}`, git("rev-parse", `HEAD:docs/IDE/Images/${f}`).trim()]),
        ],
      );
      assert.equal(git("show", "HEAD:docs/IDE/Page.md"), pageText([20, 15], "Old line."));
      assert.equal(fs.readFileSync(pageFile, "utf8"), pageText([20, 15], "Edited line."));
      assert.equal(git("status", "--porcelain"), " M docs/IDE/Page.md\n M other.txt\n");
      assert.deepEqual([app.session().data.baseline.hash, app.session().data.runs], [done.hash, []]);
      assert.deepEqual(app.model().pictures, []);
      page = await get(hrefs.commitPage);
      assert.match(
        page,
        new RegExp(
          `Committed ${done.short}: Screenshots: A\\. The session it closed is archived as <code>${done.short}</code>`,
        ),
      );
      assert.match(page, /The session has changed nothing to commit\./);
      assert.match(
        page,
        new RegExp(`<code>node scripts/shot_review\\.mjs --archived ${done.short} --port 4181</code>`),
      );
      assert.doesNotMatch(await get("/"), /HEAD is now/);

      // the archived session, read-only
      const archived = openSession(archiveRoot(reviewRoot, done.short), () => assert.fail("it is there"));
      assert.equal(archived.data.closed.message, "Screenshots: A");
      archivedApp = createReviewServer({
        session: archived,
        revision: openRevision(docs, archived.data.baseline.hash),
        manifest: () => openManifest(manifestFile),
        docsRoot: docs,
        repoRoot: repo,
        readOnly: true,
      });
      const aPort = await archivedApp.listen(0);
      const aBase = `http://127.0.0.1:${aPort}`;
      assert.match(await (await fetch(`${aBase}/`)).text(), new RegExp(`An archived session, closed by ${done.short}`));
      assert.deepEqual(
        archivedApp.model().pictures.map((p) => p.out),
        [A, B],
      );
      const refused = await fetch(`${aBase}${hrefs.act(A)}`, {
        method: "POST",
        headers: { origin: aBase, "content-type": "application/json" },
        body: JSON.stringify({ action: "judge" }),
      });
      assert.deepEqual(
        [refused.status, (await refused.json()).error],
        [403, "this session is archived: nothing in it can be changed"],
      );
      assert.match(await (await fetch(`${aBase}${hrefs.commitPage}`)).text(), /this session is archived/);
    } finally {
      for (const h of app.live()) h.kill();
      await app.close();
      await archivedApp?.close();
    }
  });
});

describe("what the screenshot review reads from git while it serves its pages (kept, shot-git-worker.mjs)", () => {
  const settle = () => new Promise((r) => setImmediate(r));

  test("a read that answers at once is read again once it is a second old, or at once after again()", () => {
    let reads = 0;
    const get = kept(
      () => ++reads,
      0,
      () => assert.fail("no change is told for a read that answers at once"),
    );
    assert.equal(get(), 1);
    assert.equal(get(), 1);
    get.again();
    assert.equal(get(), 2);
    const thrown = kept(
      () => {
        throw new Error("no git");
      },
      "fallback",
      () => {},
    );
    assert.equal(thrown(), "fallback");
  });

  test("a read that answers with a promise gives the value kept meanwhile, and tells of another once it settles", async () => {
    let answer = ["A"];
    let resolveNext = null;
    let changes = 0;
    const get = kept(
      () => new Promise((r) => (resolveNext = () => r(answer))),
      [],
      () => changes++,
    );
    // the page is drawn at once with what is kept, while git is read
    assert.deepEqual(get(), []);
    assert.deepEqual(get(), [], "one read at a time");
    resolveNext();
    await settle();
    assert.deepEqual(get(), ["A"]);
    assert.equal(changes, 1);
    // the same answer again tells of nothing
    get.again();
    get();
    resolveNext();
    await settle();
    assert.equal(changes, 1);
    // again() while a read is under way: that read is not kept, and git is read again
    get.again();
    get();
    const stale = resolveNext;
    get.again();
    answer = ["B"];
    stale();
    await settle();
    await settle();
    assert.deepEqual(get(), ["A"], "the read from before again() is not kept");
    resolveNext();
    await settle();
    assert.deepEqual(get(), ["B"]);
    assert.equal(changes, 2);
    // a read that fails gives the fallback
    const failing = kept(
      () => Promise.reject(new Error("no git")),
      "none",
      () => {},
    );
    failing();
    await settle();
    assert.equal(failing(), "none");
  });

  test("the worker reads HEAD's baseline and the pictures changed from it in this working tree", async () => {
    const git = startGitReader({ docsDir: path.join(REPO_ROOT, "docs"), repoRoot: REPO_ROOT });
    try {
      const hash = execFileSync("git", ["rev-parse", "HEAD"], { cwd: REPO_ROOT, encoding: "utf8" }).trim();
      const head = await git.head();
      assert.equal(head.hash, hash);
      assert.equal(head.short, hash.slice(0, head.short.length));
      assert.ok(head.build === null || Number.isInteger(head.build), JSON.stringify(head));
      assert.ok(Array.isArray(await git.changed(hash)));
      await assert.rejects(git.changed("no-such-revision"), /no revision no-such-revision/);
    } finally {
      await git.close();
    }
  });
});

describe("the event channel's ping (lib/sse.mjs)", () => {
  test("sends a ping event as often as asked, and none when not asked", async () => {
    const { createServer } = await import("node:http");
    const { createSseChannel } = await import("../lib/sse.mjs");
    const read = async (channel, ms) => {
      const server = createServer((req, res) => channel.handle(req, res));
      await new Promise((r) => server.listen(0, "127.0.0.1", r));
      const ac = new AbortController();
      const res = await fetch(`http://127.0.0.1:${server.address().port}/`, { signal: ac.signal });
      let text = "";
      const reader = res.body.getReader();
      const until = Date.now() + ms;
      const decoder = new TextDecoder();
      while (Date.now() < until) {
        const next = await Promise.race([
          reader.read(),
          new Promise((r) => setTimeout(() => r(null), until - Date.now())),
        ]);
        if (!next || next.done) break;
        text += decoder.decode(next.value);
      }
      ac.abort();
      channel.close();
      await new Promise((r) => server.close(r));
      return text;
    };
    const pinged = await read(createSseChannel({ ping: 40 }), 150);
    assert.ok((pinged.match(/event: ping\ndata: \{\}\n\n/g) ?? []).length >= 2, JSON.stringify(pinged));
    assert.doesNotMatch(await read(createSseChannel(), 150), /event: ping/);
  });
});

describe("the review folder every checkout shares, and the ledger that guards staging", () => {
  test("a worktree's session is in the main checkout's folder, under checkouts/<name>; the archive and the ledger are the shared folder's", () => {
    const top = fs.mkdtempSync(path.join(os.tmpdir(), "shot-review-roots-"));
    try {
      const main = path.join(top, "main");
      fs.mkdirSync(path.join(main, ".git", "worktrees", "wt"), { recursive: true });
      const wt = path.join(top, "wt");
      fs.mkdirSync(wt);
      fs.writeFileSync(path.join(wt, ".git"), `gitdir: ${path.join(main, ".git", "worktrees", "wt")}\n`);
      const shared = path.join(main, ".shot-review");
      const wtRoot = path.join(shared, "checkouts", "wt");
      assert.deepEqual(reviewRoots(main), { shared, root: shared });
      assert.deepEqual(reviewRoots(wt), { shared, root: wtRoot });
      assert.equal(sharedRootOf(wtRoot), shared);
      assert.equal(sharedRootOf(shared), shared);
      assert.equal(sessionPaths(wtRoot).dir, path.join(wtRoot, "session"));
      assert.equal(sessionPaths(wtRoot).archive, path.join(shared, "archive"));
      assert.equal(ledgerFile(wtRoot), path.join(shared, "committed.jsonl"));
      assert.equal(ledgerFile(shared), path.join(shared, "committed.jsonl"));
      // no git, or a .git file naming a submodule's folder: the checkout's own
      const plain = path.join(top, "plain");
      fs.mkdirSync(plain);
      const own = path.join(plain, ".shot-review");
      assert.deepEqual(reviewRoots(plain), { shared: own, root: own });
      const sub = path.join(top, "sub");
      fs.mkdirSync(sub);
      fs.writeFileSync(path.join(sub, ".git"), `gitdir: ${path.join(main, ".git", "modules", "sub")}\n`);
      assert.equal(reviewRoots(sub).root, path.join(sub, ".shot-review"));

      // a worktree's session, committed, is archived in the shared archive, which any checkout lists
      const base = () => ({ hash: "a".repeat(40), short: "aaaaaaaa", build: null });
      const session = openSession(wtRoot, base);
      assert.equal(session.archive({ hash: "b".repeat(40), short: "bbbbbbbb", message: "m" }), "bbbbbbbb");
      assert.ok(fs.existsSync(path.join(shared, "archive", "bbbbbbbb", "session", "session.json")));
      assert.deepEqual(
        listArchived(shared).map((a) => a.id),
        ["bbbbbbbb"],
      );
      assert.deepEqual(
        listArchived(wtRoot).map((a) => a.id),
        ["bbbbbbbb"],
      );
    } finally {
      fs.rmSync(top, { recursive: true, force: true });
    }
  });

  // The hook end to end, in a scratch repository holding copies of the files it runs: a branch
  // with a screenshot no commit of the tool recorded does not reach staging; on record, it does,
  // after a rebase too; a commit made on staging is checked the same way.
  test("the reference-transaction hook refuses a move of staging that brings in an unrecorded screenshot", async (t) => {
    const repo = fs.mkdtempSync(path.join(os.tmpdir(), "shot-ledger-"));
    t.after(() => fs.rmSync(repo, { recursive: true, force: true }));
    // git's exit and everything it and the hook said, stdout and stderr
    const run = (args, env = {}) => {
      const r = spawnSync("git", args, { cwd: repo, encoding: "utf8", env: { ...process.env, ...env } });
      return { ok: r.status === 0, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
    };
    // the steps that only set the scene run without hooks: each run of one costs a shell
    const git = (...args) => {
      const r = run(["-c", "core.hooksPath=.no-hooks", ...args]);
      assert.ok(r.ok, `git ${args.join(" ")}: ${r.out}`);
      return r.out;
    };
    if (!run(["init", "-q", "-b", "staging"]).ok) {
      t.skip("no git");
      return;
    }
    for (const [k, v] of [
      ["core.autocrlf", "false"],
      ["user.name", "t"],
      ["user.email", "t@t"],
      ["commit.gpgsign", "false"],
      ["core.hooksPath", ".githooks"],
    ])
      git("config", k, v);
    for (const f of [
      ".githooks/reference-transaction",
      "scripts/shot_ledger.mjs",
      "scripts/lib/shot-ledger.mjs",
      "scripts/lib/shot-session.mjs",
      "lib/cli.mjs",
      "lib/repo-paths.mjs",
    ]) {
      fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true });
      fs.copyFileSync(path.join(REPO_ROOT, f), path.join(repo, f));
    }
    fs.mkdirSync(path.join(repo, "test", "shots"), { recursive: true });
    fs.writeFileSync(
      path.join(repo, "test", "shots", "manifest.json"),
      JSON.stringify({ format: 1, pictures: { "IDE/Images/A.png": { build: 1045 } } }),
    );
    fs.writeFileSync(path.join(repo, ".gitignore"), ".shot-review/\n");
    git("add", ".");
    git("commit", "-q", "-m", "tools");
    const images = path.join(repo, "docs", "IDE", "Images");
    fs.mkdirSync(images, { recursive: true });
    const tip = (ref) => git("rev-parse", ref).trim();
    const review = path.join(repo, ".shot-review");
    const A = ["docs/IDE/Images/A.png", "docs/IDE/Images/A.svg"];

    // a branch that takes A, and a picture the manifest does not name
    git("switch", "-q", "-c", "work");
    fs.writeFileSync(path.join(images, "A.png"), "png one");
    fs.writeFileSync(path.join(images, "A.svg"), "<svg/>");
    fs.writeFileSync(path.join(images, "Other.png"), "not a screenshot");
    git("add", ".");
    git("commit", "-q", "-m", "A taken outside the tool");
    assert.deepEqual(
      unrecordedPictures({ repo, from: "staging", to: "work", recorded: readLedger(review) }).map((f) => f.path),
      A,
    );
    git("switch", "-q", "staging");
    const before = tip("staging");
    let r = run(["merge", "-q", "--ff-only", "work"]);
    assert.equal(r.ok, false, "the fast-forward went through");
    assert.match(r.out, /brings in 2 screenshot file\(s\) that no commit of the review tool recorded/);
    assert.match(r.out, /docs\/IDE\/Images\/A\.png/);
    assert.doesNotMatch(r.out, /Other\.png/);
    assert.equal(tip("staging"), before);

    // on record, as the tool records it before committing, it goes through, after a rebase too
    git("switch", "-q", "work");
    const recorded = await recordPictures(review, { repo, paths: [...A, "docs/IDE/Page.md"], message: "A" });
    assert.deepEqual(
      recorded,
      A.map((f) => [f, tip(`HEAD:${f}`)]),
    );
    git("switch", "-q", "staging");
    fs.writeFileSync(path.join(repo, "other.txt"), "o\n");
    git("add", "other.txt");
    git("commit", "-q", "-m", "staging moves on");
    git("rebase", "-q", "staging", "work");
    git("switch", "-q", "staging");
    r = run(["merge", "-q", "--ff-only", "work"]);
    assert.ok(r.ok, r.out);
    assert.equal(tip("staging"), tip("work"));

    // a commit on staging is checked too
    fs.writeFileSync(path.join(images, "A.png"), "png two");
    git("add", ".");
    r = run(["commit", "-q", "-m", "A retaken outside the tool"]);
    assert.equal(r.ok, false, "the commit went through");
    assert.match(r.out, /A\.png/);
    await recordPictures(review, { repo, paths: [A[0]], message: "A again" });
    r = run(["commit", "-q", "-m", "A retaken"]);
    assert.ok(r.ok, r.out);

    // a removal needs a line that records it as removed; the owner's way through lets one move pass
    git("rm", "-q", A[1]);
    git("commit", "-q", "-m", "A's SVG removed outside the tool");
    git("branch", "-q", "removed");
    git("reset", "-q", "--hard", "HEAD~1");
    assert.deepEqual(unrecordedPictures({ repo, from: "staging", to: "removed", recorded: readLedger(review) }), [
      { path: A[1], blob: null, commit: tip("removed") },
    ]);
    r = run(["merge", "-q", "--ff-only", "removed"], { SHOT_LEDGER_ALLOW: "1" });
    assert.ok(r.ok, r.out);
    assert.match(r.out, /A\.svg {2}\(removed\)/);
    assert.match(r.out, /let through, since SHOT_LEDGER_ALLOW=1 is set/);
    assert.deepEqual(await recordPictures(review, { repo, paths: [A[1]], message: "A's SVG removed" }), [[A[1], null]]);
    assert.deepEqual(unrecordedPictures({ repo, from: "HEAD~1", to: "HEAD", recorded: readLedger(review) }), []);
    assert.equal(fs.readFileSync(ledgerFile(review), "utf8").trim().split("\n").length, 3);

    // a commit of more pictures than a command line can name (on Windows, 32767 characters)
    const many = Array.from({ length: 400 }, (_, k) => `docs/IDE/Images/${"Long-Name-".repeat(8)}${k}.png`);
    for (const [k, f] of many.entries()) fs.writeFileSync(path.join(repo, f), `png ${k}`);
    assert.ok(many.join(" ").length > 32767);
    const big = await recordPictures(review, { repo, paths: many, message: "many" });
    assert.deepEqual(
      big.map(([f, blob]) => [f, blob === runGit(["hash-object", f], repo).stdout.trim()]),
      many.map((f) => [f, true]),
    );
  });
});

describe("what a killed run of shoot_docs leaves, put back by the next (shot-journal.mjs)", () => {
  // A registry of the test's own: key path to snap, as snapshotKeys gives it.
  const fakeOps = (keys = {}, folders = new Set()) => ({
    keys,
    folders,
    snapshotKeys: (paths) => paths.map((p) => ({ path: p, snap: keys[p] ?? null })),
    restoreKeys: (snapshot) => {
      for (const e of snapshot) keys[e.path] = e.snap;
    },
    exists: (p) => folders.has(p),
    remove: (p) => folders.delete(p),
    removable: (p) => p.startsWith("T:\\tool"),
  });
  const KEY = "Software\\VB and VBA Program Settings\\tbDocsHelp";
  const USERS = { values: [{ name: "Theme", kind: "String", data: "mine" }], keys: [] };
  const RUNS = { values: [{ name: "Theme", kind: "String", data: "the run's" }], keys: [] };
  const LATER = { values: [{ name: "Theme", kind: "String", data: "written since" }], keys: [] };
  const scratch = () => fs.mkdtempSync(path.join(os.tmpdir(), "shot-journal-test-"));
  const dead = () => false;

  test("a journal holds the entries the run has not put back, and goes when it holds none", () => {
    const dir = scratch();
    const j = openJournal({ dir, pid: 7 });
    const a = j.note({ kind: "remove", path: "T:\\tool\\x" });
    const b = j.note({ kind: "settings", snapshot: [{ path: KEY, snap: USERS }] });
    j.update(b, { left: [{ path: KEY, snap: RUNS }] });
    const saved = JSON.parse(fs.readFileSync(j.file, "utf8"));
    assert.deepEqual(
      saved.entries.map((e) => [e.id, e.kind, !!e.left]),
      [
        [a, "remove", false],
        [b, "settings", true],
      ],
    );
    j.done(a);
    j.close();
    assert.ok(fs.existsSync(j.file), "a journal with an entry left stays");
    j.done(b);
    j.close();
    assert.ok(!fs.existsSync(j.file), "and goes when it holds none");
  });

  test("a dead run's settings go back when the key holds nothing, or what the run left there", () => {
    for (const [now, left, expect] of [
      [null, null, USERS],
      [{ values: [], keys: [] }, null, USERS],
      [RUNS, RUNS, USERS],
      [LATER, RUNS, LATER],
      [RUNS, null, RUNS],
    ]) {
      const dir = scratch();
      const j = openJournal({ dir, pid: 11 });
      const id = j.note({ kind: "settings", snapshot: [{ path: KEY, snap: USERS }] });
      if (left) j.update(id, { left: [{ path: KEY, snap: left }] });
      const ops = fakeOps({ [KEY]: now });
      const r = recoverDead({ dir, self: 12, isAlive: dead, ops });
      assert.deepEqual(ops.keys[KEY], expect, JSON.stringify({ now, left }));
      assert.equal(r.recovered.length, 1);
      assert.ok(!fs.existsSync(j.file), "the journal goes once its entries are dealt with");
    }
  });

  test("the same content in another order is the same", () => {
    const a = { values: [{ name: "a" }, { name: "b" }], keys: [{ name: "k", snap: null }] };
    const b = { values: [{ name: "b" }, { name: "a" }], keys: [] };
    assert.ok(sameSnap(a, b));
    assert.ok(sameSnap(null, { values: [], keys: [] }));
    assert.ok(!sameSnap(USERS, RUNS));
  });

  test("a dead run's folders go, only those a run may remove, and a refused one is kept for later", () => {
    const dir = scratch();
    const j = openJournal({ dir, pid: 21 });
    j.note({ kind: "remove", path: "T:\\tool\\made" });
    j.note({ kind: "remove", path: "T:\\tool\\gone" });
    j.note({ kind: "remove", path: "C:\\Users\\someone\\Documents" });
    const ops = fakeOps({}, new Set(["T:\\tool\\made", "C:\\Users\\someone\\Documents"]));
    const r = recoverDead({ dir, self: 22, isAlive: dead, ops });
    assert.ok(!ops.folders.has("T:\\tool\\made"));
    assert.ok(ops.folders.has("C:\\Users\\someone\\Documents"), "a folder outside the tool's is never removed");
    assert.equal(r.failed.length, 1);
    assert.match(r.failed[0], /refusing to remove/);
    const kept = JSON.parse(fs.readFileSync(j.file, "utf8"));
    assert.deepEqual(
      kept.entries.map((e) => e.path),
      ["C:\\Users\\someone\\Documents"],
      "the refused entry is kept",
    );
  });

  test("nothing is put back while another run is alive, and a run's own journal is never touched", () => {
    const dir = scratch();
    openJournal({ dir, pid: 31 }).note({ kind: "remove", path: "T:\\tool\\a" });
    openJournal({ dir, pid: 32 }).note({ kind: "remove", path: "T:\\tool\\b" });
    const ops = fakeOps({}, new Set(["T:\\tool\\a", "T:\\tool\\b"]));
    const r = recoverDead({ dir, self: 33, isAlive: (pid) => pid === 32, ops });
    assert.deepEqual(r.waiting, [32]);
    assert.equal(ops.folders.size, 2, "nothing removed");
    const own = recoverDead({ dir, self: 32, isAlive: (pid) => pid === 32, ops });
    assert.deepEqual(own.waiting, []);
    assert.ok(!ops.folders.has("T:\\tool\\a"), "the dead run's is put back");
    assert.ok(ops.folders.has("T:\\tool\\b"), "the run's own is not");
  });

  test("a dead run may remove a folder in a temp folder, and nothing else", () => {
    const temp = path.join(os.tmpdir(), "shot-journal-temp");
    const checkout = path.join(os.tmpdir(), "elsewhere", "wt");
    for (const [p, ok] of [
      [path.join(checkout, ".claude", "tbshots"), false],
      [path.join(checkout, ".claude"), false],
      [path.join(temp, "tbshots", "4120"), true],
      [path.join(temp, "tbshots", "MyCOMAddin"), true],
      [temp, false],
      [path.dirname(temp), false],
      [path.join(path.parse(temp).root, "Users"), false],
    ])
      assert.equal(removable(p, [temp]), ok, p);
  });

  // A .reg export's blocks, as sampleRegistry() gives them for one view.
  const C = "HKEY_CURRENT_USER\\Software\\Classes\\";
  const reg = (...blocks) => blocks.join("\r\n\r\n");
  const block = (key, ...lines) => [`[${C}${key}]`, ...lines].join("\r\n");
  const TEMP_DLL = '@="C:\\\\Users\\\\u\\\\AppData\\\\Local\\\\Temp\\\\tbbuild\\\\3\\\\out\\\\Sample5_win64.dll"';
  const CLSID = "{EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA01}";
  const LIB = "{11111111-2222-3333-4444-555555555555}";
  const FOLDERS = ["C:\\Users\\u\\AppData\\Local\\Temp"];

  test("a dead run's registration: the keys it added that name its folders, and what they lead to", () => {
    const other = block("SomeApp.Thing\\CLSID", '@="{99999999-9999-9999-9999-999999999999}"');
    const kept = block("MyCOMAddin.MyCOMAddin", '@="was here"');
    const before = { 64: reg(other, kept), 32: "" };
    const now = {
      64: reg(
        other,
        block("MyCOMAddin.MyCOMAddin", '@="was here"', '"Added"="by the run"'),
        block("MyCOMAddin.MyCOMAddin\\CLSID", `@="${CLSID}"`),
        block(`CLSID\\${CLSID}`, '@="MyCOMAddin"'),
        block(`CLSID\\${CLSID}\\InprocServer32`, TEMP_DLL),
        block(`CLSID\\${CLSID}\\TypeLib`, `@="${LIB}"`),
        block(`TypeLib\\${LIB}`),
        block(`TypeLib\\${LIB}\\1.0\\0\\win64`, TEMP_DLL),
        block(`Interface\\{22222222-2222-2222-2222-222222222222}\\TypeLib`, `@="${LIB}"`),
        // another program's registration, made since, naming a folder that is not the run's
        block("CLSID\\{33333333-3333-3333-3333-333333333333}\\InprocServer32", '@="C:\\\\Program Files\\\\X\\\\x.dll"'),
      ),
      32: "",
    };
    const plan = registrationPlan(before, now, FOLDERS);
    assert.deepEqual(plan["64"].remove.toSorted(), [
      `HKCU\\Software\\Classes\\CLSID\\${CLSID}`,
      "HKCU\\Software\\Classes\\Interface\\{22222222-2222-2222-2222-222222222222}",
      "HKCU\\Software\\Classes\\MyCOMAddin.MyCOMAddin\\CLSID",
      `HKCU\\Software\\Classes\\TypeLib\\${LIB}`,
    ]);
    assert.equal(
      plan["64"].restore,
      `${kept}\r\n"Added"=-`,
      "a key that was there before gets its own block back, and loses the value the run added",
    );
    assert.deepEqual(plan["32"], { remove: [], restore: "" });
  });

  test("a registration that names no folder of the run's is not the run's", () => {
    const now = { 64: reg(block(`CLSID\\${CLSID}\\InprocServer32`, TEMP_DLL)), 32: "" };
    const plan = registrationPlan({ 64: "", 32: "" }, now, ["C:\\Users\\u\\AppData\\Local\\Tem"]);
    assert.deepEqual(plan["64"].remove, [], "a folder is matched whole, not as the start of a name");
    assert.equal(
      registrationRoot(`${C}WOW6432Node\\CLSID\\${CLSID}\\InprocServer32`),
      `${C}WOW6432Node\\CLSID\\${CLSID}`,
    );
    assert.equal(registrationRoot(`${C}MyCOMAddin.MyCOMAddin\\CLSID`), `${C}MyCOMAddin.MyCOMAddin`);
    assert.equal(registrationRoot("HKEY_CURRENT_USER\\Software\\Microsoft\\Office"), null);
  });

  test("an Office entry waits while another run of the harness is alive, and is kept for later", () => {
    const dir = scratch();
    const j = openJournal({ dir, pid: 51 });
    j.note({ kind: "key", key: "HKCU\\Software\\Microsoft\\VBA", what: "the VBA editor's settings" }, "before");
    j.note({ kind: "traces", pattern: regexOf(/MyCOMAddin/i), roots: null, before: ["kept"] });
    const calls = [];
    const ops = {
      ...fakeOps(),
      othersAlive: () => [77],
      restoreKey: (key, before) => calls.push(["key", key, before]),
      removeNewTraces: (pattern, before) => {
        calls.push(["traces", pattern.source, [...before]]);
        return [];
      },
    };
    const waiting = recoverDead({ dir, self: 52, isAlive: dead, ops });
    assert.equal(calls.length, 0);
    assert.equal(waiting.failed.length, 2);
    assert.match(waiting.failed[0], /process 77/);
    assert.ok(fs.existsSync(j.file), "the journal is kept");
    const done = recoverDead({ dir, self: 52, isAlive: dead, ops: { ...ops, othersAlive: () => [] } });
    assert.deepEqual(calls, [
      ["traces", "MyCOMAddin", ["kept"]],
      ["key", "HKCU\\Software\\Microsoft\\VBA", "before"],
    ]);
    assert.equal(done.failed.length, 0);
    assert.deepEqual(fs.readdirSync(dir), [], "the journal and its side file go");
  });

  test("entries are put back last first", () => {
    const dir = scratch();
    const j = openJournal({ dir, pid: 41 });
    j.note({ kind: "remove", path: "T:\\tool\\first" });
    j.note({ kind: "remove", path: "T:\\tool\\second" });
    const order = [];
    const ops = { ...fakeOps({}, new Set(["T:\\tool\\first", "T:\\tool\\second"])), remove: (p) => order.push(p) };
    recoverDead({ dir, self: 42, isAlive: dead, ops });
    assert.deepEqual(order, ["T:\\tool\\second", "T:\\tool\\first"]);
  });
});

describe("a retake through Drover, as its stand-in relays it (shot-drover.mjs)", () => {
  // Drover as the stand-in sees it: its --echo json on stdout, its stdin for stop lines.
  function fakeDrover() {
    const child = new EventEmitter();
    child.stdout = new PassThrough();
    child.stderr = new PassThrough();
    child.stdin = new PassThrough();
    const said = [];
    child.stdin.on("data", (d) => said.push(...String(d).split("\n").filter(Boolean)));
    child.said = said;
    child.echo = (o) => child.stdout.write(`${JSON.stringify(o)}\n`);
    child.end = (code) => {
      child.echo({ t: "end", code, result: "result.json" });
      child.stdout.end();
      child.stderr.end();
      setImmediate(() => child.emit("close", code));
    };
    return child;
  }
  const event = (value) => `@@shot-event ${JSON.stringify(value)}`;
  const RUN = {
    type: "run",
    jobs: [
      { name: "help", setup: "help", pictures: ["IDE/A.png", "IDE/A.light.png"] },
      { name: "sample", setup: "sample", pictures: ["IDE/B.png"] },
    ],
  };
  const SUMMARY = { type: "summary", stopped: false, exit: 0 };

  test("the inner process's lines come out as they were printed, its records among them", async () => {
    const child = fakeDrover();
    const lines = [];
    const done = relayDrover(child, { print: (l) => lines.push(l), printErr: () => {}, stdin: null });
    child.echo({ t: "say", text: "drover: under Warden as J-1" });
    child.echo({ t: "out", process: "shoot_docs", text: event(RUN) });
    child.echo({ t: "start", unit: "shoot_docs/help", try: 1 });
    child.echo({ t: "out", unit: "shoot_docs/help", text: "[help] starting (1 pictures)" });
    child.echo({ t: "out", process: "shoot_docs", text: event(RUN) });
    child.echo({ t: "out", process: "shoot_docs", text: event(SUMMARY) });
    child.end(0);
    assert.equal(await done, 0);
    assert.deepEqual(lines, [
      "drover: under Warden as J-1",
      event(RUN),
      "[help] starting (1 pictures)",
      event(SUMMARY),
    ]);
  });

  test("the summaries of several copies come out as one, added up", async () => {
    const child = fakeDrover();
    const lines = [];
    const done = relayDrover(child, { print: (l) => lines.push(l), printErr: () => {}, stdin: null });
    child.echo({ t: "out", process: "shoot_docs", text: event(RUN) });
    child.echo({ t: "out", process: "shoot_docs", text: event(RUN) });
    const one = {
      ...SUMMARY,
      tally: { dark: { unchanged: 2 }, light: { unchanged: 1 } },
      svg: { written: 0, left: 0 },
      seconds: 30,
      problems: [],
    };
    const two = {
      ...SUMMARY,
      tally: { dark: { unchanged: 1, updated: 1 } },
      svg: { written: 0, left: 0 },
      seconds: 40,
      problems: ["x could not be removed"],
      exit: 3,
    };
    child.echo({ t: "out", process: "shoot_docs", text: event(one) });
    child.echo({ t: "out", process: "shoot_docs", text: event(two) });
    child.end(0);
    assert.equal(await done, 3, "the worse copy's exit");
    assert.deepEqual(lines, [
      event(RUN),
      event({
        ...SUMMARY,
        tally: { dark: { unchanged: 3, updated: 1 }, light: { unchanged: 1 } },
        svg: { written: 0, left: 0 },
        seconds: 40,
        stopped: false,
        problems: ["x could not be removed"],
        exit: 3,
      }),
    ]);
  });

  test("a stop goes to Drover, and the pictures of the jobs it left unstarted are reported skipped", async () => {
    const child = fakeDrover();
    const stdin = new PassThrough();
    const lines = [];
    const done = relayDrover(child, { print: (l) => lines.push(l), printErr: () => {}, stdin });
    child.echo({ t: "out", process: "shoot_docs", text: event(RUN) });
    child.echo({ t: "start", unit: "shoot_docs/help", try: 1 });
    stdin.write("stop\n");
    await new Promise(setImmediate);
    assert.deepEqual(child.said, ["stop"], "the stop reached Drover");
    for (const out of ["IDE/A.png", "IDE/A.light.png"])
      child.echo({ t: "out", unit: "shoot_docs/help", text: event({ type: "picture", job: "help", out }) });
    child.echo({ t: "out", process: "shoot_docs", text: event(SUMMARY) });
    child.end(5);
    assert.equal(await done, 0, "a run stopped exits as for the pictures it took");
    assert.deepEqual(lines.slice(3), [
      event({ type: "skipped", job: "sample", out: "IDE/B.png" }),
      event({ ...SUMMARY, stopped: true }),
    ]);
  });

  test("a run ended at once: every picture with no verdict skipped, and a summary that says so", async () => {
    const child = fakeDrover();
    const stdin = new PassThrough();
    const lines = [];
    const done = relayDrover(child, { print: (l) => lines.push(l), printErr: () => {}, stdin });
    child.echo({ t: "out", process: "shoot_docs", text: event(RUN) });
    child.echo({ t: "start", unit: "shoot_docs/help", try: 1 });
    child.echo({ t: "out", unit: "shoot_docs/help", text: event({ type: "picture", job: "help", out: "IDE/A.png" }) });
    stdin.write("stop\nstop\n");
    await new Promise(setImmediate);
    assert.deepEqual(child.said, ["stop", "stop"]);
    child.end(5);
    assert.equal(await done, 1, "with no summary of its own, a stopped run has not taken its pictures");
    assert.deepEqual(lines.slice(2), [
      event({ type: "skipped", job: "help", out: "IDE/A.light.png" }),
      event({ type: "skipped", job: "sample", out: "IDE/B.png" }),
      event({
        type: "summary",
        stopped: true,
        problems: ["the run was ended at once: its own summary was not received"],
        exit: 1,
      }),
    ]);
  });

  test("the exit code: the inner process's, against Drover's", () => {
    assert.equal(exitOf(0, 0), 0);
    assert.equal(exitOf(0, 1), 1, "a picture failed");
    assert.equal(exitOf(1, 0), 1, "a unit failed or was not run");
    assert.equal(exitOf(5, null), 1, "stopped with no summary");
    assert.equal(exitOf(3, 0), 2, "Warden lost");
    assert.equal(exitOf(2, 3), 3, "the registry was not put back");
  });
});

// A fake checkout under `root`'s .claude/<name>, as the pipe launcher's install is: its install
// record, program and client module as `parts` says ({record, exe, client}, each on unless false).
function fakeLauncher(root, name, contract, parts = {}) {
  const top = path.join(root, ".claude", name);
  const dir = path.join(top, "out", "launcher");
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(top, "tools"), { recursive: true });
  if (parts.record !== false)
    fs.writeFileSync(path.join(dir, "installed.json"), JSON.stringify({ version: `${contract}.0`, contract }));
  if (parts.exe !== false) fs.writeFileSync(path.join(dir, "tblaunch64.exe"), "");
  if (parts.client !== false) fs.writeFileSync(path.join(top, "tools", "tb-control.mjs"), "");
  return { exe: path.join(dir, "tblaunch64.exe"), client: path.join(top, "tools", "tb-control.mjs") };
}

describe("the installed pipe launcher a retake can go through (tblaunch-install.mjs)", () => {
  test("is the newest contract whose program and client are both there", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "tblaunch-install-"));
    try {
      fakeLauncher(root, "old", MIN_CONTRACT - 1);
      const mid = fakeLauncher(root, "mid", MIN_CONTRACT + 1);
      fakeLauncher(root, "noclient", MIN_CONTRACT + 5, { client: false });
      fakeLauncher(root, "noexe", MIN_CONTRACT + 6, { exe: false });
      fakeLauncher(root, "norecord", MIN_CONTRACT + 7, { record: false });
      const found = findTblaunch([root]);
      assert.equal(found.exe, mid.exe);
      assert.equal(found.client, mid.client);
      assert.equal(found.version, `${MIN_CONTRACT + 1}.0`);
      assert.deepEqual(
        tblaunchInstalls([root]).map((i) => i.contract),
        [MIN_CONTRACT + 1, MIN_CONTRACT - 1],
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("is refused, with the reason, when none is found or the newest is too old", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "tblaunch-install-"));
    try {
      assert.match(findTblaunch([root]).refusal, /no installed tblaunch was found/);
      fakeLauncher(root, "old", MIN_CONTRACT - 1);
      assert.match(findTblaunch([root]).refusal, new RegExp(`older than contract ${MIN_CONTRACT}`));
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
