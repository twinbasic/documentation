// The datasheet of the DatasheetProbe add-in (probes/datasheet) in an IDE whose page does not fix
// copyevent-no-target-typeerror: BETA 1052's copyEvent reads the event's target before it tests
// that there is one, and a datasheet's request has none, so the load fails with a TypeError in the
// page and the add-in's onGetInfo handler is never called. datasheet.test.mjs runs with the fix
// (IDE_FIXES in scripts/lib/tb-defaults.mjs), and tests the datasheet behind it.
//
// The tests not named `control` assert the defect: they fail once it is fixed. Then remove the
// entry in BUGS-TO-REPORT.md, its fix from IDE_FIXES, and this file.
//
// Run it with addin-test.bat, which gives it a lane; on its own it is skipped.

import assert from "node:assert/strict";
import path from "node:path";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { consoleMark, linesSince } from "../../scripts/lib/tb-ide-console.mjs";
import { click, toolWindow, waitFor } from "../../scripts/lib/tb-operate.mjs";
import { scenario } from "./scenario.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HOST = path.join(HERE, "host");
const PROBE = path.join(HERE, "probes", "datasheet");
const W = "DatasheetProbeData";
const ROOT = `toolWindowsById[${JSON.stringify(W)}].bodyElement`;
const CTL = `${ROOT}.controller`;
const probeLines = (c, mark) => linesSince(c, mark, { prefix: "[DatasheetProbe] " });

async function cmd(c, text) {
  const mark = await consoleMark(c);
  await c.evaluate(`(() => { const r = ${ROOT}; r.probeCmd = ${JSON.stringify(text)};
    r.querySelector("#dscmd").click(); })()`);
  const head = `cmd ${text} -> `;
  const line = await waitFor(c, async (c) => (await probeLines(c, mark)).find((l) => l.startsWith(head)), {
    timeout: 15 * 1000,
  });
  assert.ok(line, `the add-in did not answer "${text}": ${JSON.stringify(await probeLines(c, mark))}`);
  return line.slice(head.length);
}

scenario("the datasheet with BETA 1052's copyEvent, unfixed", (lane) => {
  let c;
  before(async () => {
    await lane.addAddin(PROBE);
    c = await lane.open(HOST, { unfixed: ["copyevent-no-target-typeerror"] });
  });

  test("control: the page has the defect, and the hook left it alone", async () => {
    assert.match(await c.evaluate("String(copyEvent)"), /if\([\w$]+\.target\.id===""\)/);
    assert.ok(!(await c.evaluate("window.__tbDefaults.fixes")).includes("copyevent-no-target-typeerror"));
  });

  test("Ready and a load: the load fails with a TypeError reading 'id', and onGetInfo never reaches the add-in", async (t) => {
    // copyevent-no-target-typeerror
    await click(c, "addinButton-DatasheetProbeShow");
    assert.ok(await waitFor(c, async (c) => (await toolWindow(c, W))?.visible), "the tool window did not appear");
    assert.equal(await cmd(c, "ready"), "done");
    const mark = await consoleMark(c);
    await cmd(c, "load");
    const state = await waitFor(
      c,
      async (c) => ((await c.evaluate(`${CTL}.getState()`)) === "error" ? "error" : null),
      {
        timeout: 10000,
        interval: 50,
      },
    );
    const error = await c.evaluate(`${CTL}.getLastError()`);
    const lines = await probeLines(c, mark);
    t.diagnostic(JSON.stringify({ state, error, lines }));
    assert.equal(state, "error");
    assert.equal(error, "Cannot read properties of undefined (reading 'id')");
    assert.ok(!lines.some((l) => l.startsWith("info asked")), JSON.stringify(lines));
  });
});
