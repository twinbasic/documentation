// Unit tests for scripts/vba_host_test.mjs: what it decides from the lines a hosted run
// writes, where it looks for the main checkout, and that the module it imports exists.
// Nothing here starts Access.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { judge, mainCheckout } from "../scripts/vba_host_test.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("judge: a run passes when it has results and none fails", () => {
  assert.equal(judge(["access 16.0 64-bit", "RESULT form: PASS", "RESULT MonacoReady: PASS"]).passed, true);
});

test("judge: a failed or errored result fails the run", () => {
  assert.equal(judge(["RESULT form: PASS", "RESULT MonacoReady: FAIL"]).passed, false);
  assert.equal(judge(["RESULT error: 2683 There is no object in this control"]).passed, false);
});

test("judge: a run with no result lines does not pass", () => {
  assert.equal(judge([]).passed, false);
  assert.equal(judge(["CreateControl failed: 2683 x"]).passed, false);
});

test("mainCheckout: has a .git entry, also from a worktree", () => {
  assert.ok(existsSync(path.join(mainCheckout(ROOT), ".git")));
});

test("the sample's module is in the repository", () => {
  assert.ok(existsSync(path.join(ROOT, "test", "vba-host", "Sample9.bas")));
});
