// Turning one of the IntegrationProbe add-in's Integration objects (probes/integration) off and on
// again, one IDE for each: the source command, the CodeLens provider and a hover provider. The
// add-in is told which by the environment variable INTEG_ONE. Each is turned off and on three
// times, and after each time it is on it is used: the command run through Monaco's command
// service, the mouse rested on the code for the hover, the lenses refreshed.
//
// Turning the three back on together has twice ended the IDE's page in integration.test.mjs (its
// DevTools connection closed, with no alert); one at a time, as here, it has not (WIP.BugHunt.md).
// A command run through Monaco that does not exist rejects a promise, which the IDE reports as an
// "IDE startup failure" alert and which ends the page, so every run here catches it.
//
// Each test states what BETA 1052 does. If one fails after an IDE update, the IDE has changed:
// update docs/Reference/Built-In/tbIDE/SourceCommand.md, SourceHoverProvider.md and
// SourceCodeLensProvider.md, then this file.
//
// Run it with addin-test.bat, which gives it a lane; on its own it is skipped.

import assert from "node:assert/strict";
import path from "node:path";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { sleep } from "../../scripts/lib/tb-ide.mjs";
import { consoleMark, linesSince } from "../../scripts/lib/tb-ide-console.mjs";
import { click, openFile, waitFor } from "../../scripts/lib/tb-operate.mjs";
import { mouseAway, restMouse } from "./hover.mjs";
import { scenario } from "./scenario.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HOST = path.join(HERE, "host");
const PROBE = path.join(HERE, "probes", "integration");
const MAIN = "/AddinHost/Sources/Main.twin";
const PREFIX = "[IntegProbe] ";
const CYCLES = 3;
const J = JSON.stringify;

scenario("tbIDE Integration objects turned off and on again (BETA 1052)", (lane) => {
  before(async () => {
    await lane.addAddin(PROBE);
  });

  // Off and on CYCLES times in one IDE; after each time on, whether the object did its work.
  async function cycle(which) {
    const c = await lane.open(HOST, { env: { INTEG_ONE: which }, timeout: 60 * 1000 });
    const lines = (mark) => linesSince(c, mark, { prefix: PREFIX });
    const waitLine = (mark, re, timeout = 10 * 1000) =>
      waitFor(c, async () => (await lines(mark)).find((l) => re.test(l)) ?? null, { timeout });
    const seen = [];
    try {
      await waitLine(null, /^loaded/, 30 * 1000);
      const commandId = (await lines(null)).find((l) => l.startsWith("command ")).split(" ")[2];
      await openFile(c, MAIN);
      await sleep(1500);
      for (let i = 0; i < CYCLES; i++) {
        for (const id of ["IntegOneOff", "IntegOneOn"]) {
          const mark = await consoleMark(c);
          await click(c, `addinButton-${id}`);
          await waitLine(mark, /^one /);
          await sleep(1500);
          if (id === "IntegOneOff") continue;
          const m2 = await consoleMark(c);
          if (which === "cmd") {
            // caught: an unhandled rejection is the IDE's "IDE startup failure", which ends the page
            const ran = await c.evaluate(
              `Promise.resolve(editor._commandService.executeCommand(${J(commandId)}, "again")).then(() => "ran", (e) => String(e))`,
              { awaitPromise: true },
            );
            const ids = await c.evaluate(`g_CustomCommandDisposables.map((d) => d.fullCommandId).join(" ")`);
            const id = (await lines(mark)).find((l) => l.startsWith("one "));
            seen.push(ran === "ran" ? ((await waitLine(m2, /^execute /)) ?? "no execute") : `${ran} [${ids}] ${id}`);
          } else if (which === "hover") {
            await restMouse(c, 4, 18);
            seen.push((await waitLine(m2, /^hover1 /)) ? "hover1" : "no hover1");
            await mouseAway(c);
          } else if (await waitLine(m2, /^lens \//, 5000)) {
            seen.push("lens");
          } else {
            await click(c, "addinButton-IntegRefresh");
            seen.push((await waitLine(m2, /^lens \//)) ? "lens after Refresh" : "no lens");
          }
        }
      }
    } catch (e) {
      seen.push(`stopped: ${e.message}`);
    }
    await lane.closeProject().catch((e) => seen.push(`close: ${e.message}`));
    return seen;
  }

  test("SourceCommand: once Enabled = False has removed the command, Enabled = True does not add it again, and Enabled reads True throughout (an IDE defect)", async (t) => {
    // sourcecommand-enabled-reads-true: the Property Get answers True whatever was set, and the
    // Let of True does nothing, so a command turned off stays off
    const seen = await cycle("cmd");
    t.diagnostic(J(seen));
    assert.deepEqual(
      seen,
      Array(CYCLES).fill(
        "Error: command 'tbaddin.probeCmd.1' not found [tbaddin.probeCmd.1] one cmd True tbaddin.probeCmd.1 True",
      ),
    );
  });

  test("SourceHoverProvider: Enabled off and on again, three times; each time on, the provider is called again", async (t) => {
    const seen = await cycle("hover");
    t.diagnostic(J(seen));
    assert.deepEqual(seen, Array(CYCLES).fill("hover1"));
  });

  test("SourceCodeLensProvider: Enabled off and on again, three times; each time on, GetResults is not called until Refresh, and then is", async (t) => {
    const seen = await cycle("lens");
    t.diagnostic(J(seen));
    assert.deepEqual(seen, Array(CYCLES).fill("lens after Refresh"));
  });
});
