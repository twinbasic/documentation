// Unit tests for scripts/run_gates.mjs's parts: which gates it runs and in what
// order it starts them (gate-runner.mjs's planGates, from gate-roster.mjs's
// setGates; runnerSets, which reads a line that runs the runner, as the
// wrapper and workflow checks do), and running them several at a time
// (runGates): each gate's
// output kept whole and handed over when it ends, failures and the timeout
// reported, and no more running at once than asked. The gates are small
// scripts written to a temp folder; nothing here runs a real gate. And which
// folder is the root the gates run from (siteRootOf in lib/repo-paths.mjs).

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, test } from "node:test";
import { SITE_FILE, siteRootOf } from "../lib/repo-paths.mjs";
import { filterGates, gateSteps, runnerFilter, runnerSets, setGates } from "../scripts/lib/gate-roster.mjs";
import { planGates, runGates } from "../scripts/lib/gate-runner.mjs";

const dir = mkdtempSync(path.join(tmpdir(), "run-gates-test-"));
after(() => rmSync(dir, { recursive: true, force: true }));

// A gate that prints, waits `ms`, prints again and exits with `code`; `err`
// goes to its standard error.
function gate(name, { ms = 0, code = 0, out = `${name} says hello`, err = "" } = {}) {
  const file = path.join(dir, `${name}.mjs`);
  writeFileSync(
    file,
    `process.stdout.write(${JSON.stringify(`${out}\n`)});\n` +
      (err ? `process.stderr.write(${JSON.stringify(`${err}\n`)});\n` : "") +
      `setTimeout(() => { process.stdout.write("${name} ends\\n"); process.exit(${code}); }, ${ms});\n`,
  );
  return { script: name, args: "", argv: [file] };
}

const run = (gates, opts = {}) => {
  const finished = [];
  const handle = runGates(gates, {
    jobs: 2,
    timeoutMs: 20_000,
    cwd: dir,
    onFinish: (r) => finished.push(r),
    ...opts,
  });
  return { handle, finished };
};

describe("siteRootOf", () => {
  const folder = (...parts) => {
    const made = path.join(dir, ...parts);
    mkdirSync(made, { recursive: true });
    return made;
  };
  const withSite = (made) => {
    writeFileSync(path.join(made, SITE_FILE), "export default {};\n");
    return made;
  };

  test("the repository that holds the engine, though the engine has a site module too", () => {
    const site = withSite(folder("site"));
    assert.equal(siteRootOf(withSite(folder("site", "modules", "twinDocs"))), site);
  });

  test("the engine's own folder in its own repository, and in a repository that states nothing", () => {
    const own = withSite(folder("twinDocs"));
    assert.equal(siteRootOf(own), own);
    const held = folder("silent", "modules", "twinDocs");
    assert.equal(siteRootOf(held), held);
  });

  test("a worktree inside the main checkout is its own root", () => {
    withSite(folder("main"));
    const worktree = withSite(folder("main", "worktrees", "step"));
    assert.equal(siteRootOf(worktree), worktree);
  });
});

describe("setGates", () => {
  const list = { test: ["scripts/a.mjs", "--test test/b.test.mjs"], check: ["scripts/c.mjs --check"] };

  test("reads the sets named, in their order, each gate with what follows node", () => {
    assert.deepEqual(setGates(["test", "check"], list), [
      { script: "a.mjs", args: "", argv: ["scripts/a.mjs"], set: "test" },
      { script: "test/b.test.mjs", args: "", argv: ["--test", "test/b.test.mjs"], set: "test" },
      { script: "c.mjs", args: "--check", argv: ["scripts/c.mjs", "--check"], set: "check" },
    ]);
    assert.deepEqual(
      setGates(["check"], list).map((g) => g.script),
      ["c.mjs"],
    );
  });

  test("refuses an entry that is not a gate's command line", () => {
    assert.throws(() => setGates(["test"], { test: ["builder/tbdocs.mjs"] }), /not a gate's command line/);
  });

  test("the real list reads whole, and neither set runs the runner", () => {
    const all = setGates();
    assert.ok(all.length > 0);
    assert.ok(!all.some((g) => g.script === "run_gates.mjs"));
  });
});

describe("runnerSets", () => {
  test("reads the sets a line that runs the runner names", () => {
    assert.deepEqual(runnerSets("node scripts/run_gates.mjs --set test %*"), ["test"]);
    assert.deepEqual(runnerSets("@pushd x\nnode scripts/run_gates.mjs --set=check\n"), ["check"]);
    assert.deepEqual(runnerSets("node scripts/run_gates.mjs"), ["test", "check"]);
    assert.deepEqual(runnerSets("node scripts/run_gates.mjs --set all --jobs 4"), ["test", "check"]);
    assert.equal(runnerSets("node scripts/check_lint.mjs"), null);
  });

  test("a line that runs the runner is not a gate", () => {
    assert.deepEqual(gateSteps("node scripts/run_gates.mjs --set test\nnode scripts/a.mjs\n"), [
      { script: "a.mjs", args: "" },
    ]);
  });
});

describe("runnerFilter and filterGates", () => {
  test("reads --only and --except, repeated, with a space or an =", () => {
    assert.deepEqual(runnerFilter("node scripts/run_gates.mjs --except a.mjs --except=b.mjs --set check"), {
      only: [],
      except: ["a.mjs", "b.mjs"],
    });
    assert.deepEqual(runnerFilter("node scripts/run_gates.mjs --only check_a11y.mjs"), {
      only: ["check_a11y.mjs"],
      except: [],
    });
    assert.deepEqual(runnerFilter("node scripts/run_gates.mjs"), { only: [], except: [] });
  });

  test("keeps the gates --only names, or all of them, less those --except names", () => {
    const gates = ["a.mjs", "b.mjs", "c.mjs"].map((script) => ({ script }));
    const names = (f) => filterGates(gates, f).map((g) => g.script);
    assert.deepEqual(names({}), ["a.mjs", "b.mjs", "c.mjs"]);
    assert.deepEqual(names({ only: ["b.mjs"] }), ["b.mjs"]);
    assert.deepEqual(names({ except: ["b.mjs"] }), ["a.mjs", "c.mjs"]);
    assert.deepEqual(names({ only: ["a.mjs", "b.mjs"], except: ["b.mjs"] }), ["a.mjs"]);
  });
});

describe("planGates", () => {
  const gates = ["a.mjs", "b.mjs", "fresh.mjs", "long.mjs", "c.mjs"].map((script) => ({ script, args: "" }));

  test("preconditions apart, the first ones next, then the list's order", () => {
    const { pre, rest } = planGates(gates, { preconditions: ["fresh.mjs"], first: ["long.mjs"] });
    assert.deepEqual(
      pre.map((g) => g.script),
      ["fresh.mjs"],
    );
    assert.deepEqual(
      rest.map((g) => g.script),
      ["long.mjs", "a.mjs", "b.mjs", "c.mjs"],
    );
  });

  test("a name no set lists is refused, so a stale list cannot pass unnoticed", () => {
    assert.throws(() => planGates(gates, { first: ["gone.mjs"] }), /run_gates names gone\.mjs, which is not a gate/);
    assert.throws(() => planGates(gates, { preconditions: ["gone.mjs"] }), /gone\.mjs/);
  });

  test("a known name whose set was not chosen is passed over", () => {
    const known = [...gates.map((g) => g.script), "other.mjs"];
    const { pre, rest } = planGates(gates, { preconditions: ["other.mjs"], first: ["other.mjs", "long.mjs"], known });
    assert.deepEqual(pre, []);
    assert.equal(rest[0].script, "long.mjs");
    assert.equal(rest.length, gates.length);
  });
});

describe("runGates", () => {
  test("hands each gate's output over whole when it ends, in the order they end", async () => {
    const { handle, finished } = run([gate("slow", { ms: 600 }), gate("quick", { ms: 50, err: "a warning" })]);
    const results = await handle.done;
    assert.deepEqual(
      finished.map((r) => r.gate.script),
      ["quick", "slow"],
    );
    assert.equal(results.length, 2);
    const quick = finished[0];
    assert.equal(quick.ok, true);
    assert.match(quick.output, /^quick says hello\n/);
    assert.match(quick.output, /a warning\n/);
    assert.match(quick.output, /quick ends\n$/);
  });

  test("runs no more than `jobs` at once, and starts the next as one ends", async () => {
    const began = performance.now();
    const { handle, finished } = run([gate("j1", { ms: 400 }), gate("j2", { ms: 400 }), gate("j3", { ms: 400 })], {
      jobs: 2,
    });
    await handle.done;
    const wall = performance.now() - began;
    assert.equal(finished.length, 3);
    // Two at once, then the third: about two gates' time, never one.
    assert.ok(wall >= 750, `three 400 ms gates two at a time took ${wall.toFixed(0)} ms`);
    assert.equal(finished.at(-1).gate.script, "j3");
  });

  test("a gate that exits non-zero fails and the others still run", async () => {
    const { handle, finished } = run([gate("bad", { code: 3, out: "it broke" }), gate("good")]);
    await handle.done;
    const bad = finished.find((r) => r.gate.script === "bad");
    assert.equal(bad.ok, false);
    assert.equal(bad.code, 3);
    assert.match(bad.output, /it broke/);
    assert.equal(finished.find((r) => r.gate.script === "good").ok, true);
  });

  test("a gate still running at the timeout is ended and fails as timed out", async () => {
    const { handle, finished } = run([gate("hang", { ms: 60_000 })], { timeoutMs: 300 });
    const began = performance.now();
    await handle.done;
    assert.ok(performance.now() - began < 10_000, "the timeout ended the gate");
    assert.equal(finished[0].ok, false);
    assert.equal(finished[0].timedOut, true);
    assert.match(finished[0].output, /hang says hello/);
  });

  test("stop() ends what runs and starts nothing more", async () => {
    const { handle, finished } = run([gate("s1", { ms: 60_000 }), gate("s2", { ms: 60_000 }), gate("s3")], {
      jobs: 2,
    });
    setTimeout(() => handle.stop(), 200);
    await handle.done;
    assert.deepEqual(finished.map((r) => r.gate.script).sort(), ["s1", "s2"]);
    assert.ok(finished.every((r) => !r.ok));
  });

  test("no gates is a run that ends at once", async () => {
    const { handle } = run([]);
    assert.deepEqual(await handle.done, []);
  });
});
