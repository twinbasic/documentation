// Running and debugging in the IDE's page, for shoot_docs.mjs: the project run and stopped, the
// DEBUG CONSOLE read, cleared and typed into, the program paused and waited for, and the states the
// "Running and debugging" chapter's pictures start from.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node").
//
// The chapter's states are of the `debugging` setup's project: FeatureTour (the "Writing code"
// chapter's project, `CHAPTER_FILE`) with test/shots/debugging's Checks module as well. Main calls
// Inventory.Total, whose loop line (`LOOP_LINE`) takes the breakpoint; the program prints one line
// on the loop's first pass. Checks' WaitAWhile is a loop of a minute at most.

import { command, resetUi } from "./shot-menus.mjs";
import { frames, parkMouse, rectOf } from "./shot-page.mjs";
import { defaultLayout } from "./shot-panels.mjs";
import { closeTabs } from "./shot-tabs.mjs";
import { breakpointOn, caretOn, codePlace } from "./shot-code.mjs";
import { openFile } from "./tb-editor.mjs";
import { clickAt, pressKey, typeText, waitFor } from "./tb-input.mjs";

/** A file of FeatureTour, the project of the "Writing code" and "Running and debugging" chapters. */
export const CHAPTER_FILE = (name) => `/FeatureTour/Sources/${name}`;
/** The line of Inventory.Total's loop, where the debugging pictures' breakpoint goes. */
export const LOOP_LINE = "subtotal = subtotal + items(i).Quantity * price";

/** Whether the IDE is running the project (Start pressed, not yet ended). */
export const codeExecuting = (c) => c.evaluate("!!context.codeExecuting?.value");
/** Whether the program is paused. */
export const isPaused = (c) => c.evaluate("!!context.atBreakpoint?.value");

/** The project run, as Start does, once the IDE says it is running. */
export async function startRun(c) {
  await command(c, "tbDebug_StartOrContinue");
  if (!(await waitFor(c, () => codeExecuting(c), { timeout: 60000, interval: 100 }))) {
    throw new Error("the IDE never started running the project");
  }
  await frames(c);
}

/** The project ended, as Stop does; nothing when it is not running. */
export async function stopRun(c) {
  if (!(await codeExecuting(c))) return;
  await command(c, "tbDebug_Stop");
  if (!(await waitFor(c, async () => !(await codeExecuting(c)), { timeout: 30000, interval: 100 }))) {
    throw new Error("the IDE did not stop running the project");
  }
  await frames(c);
}

/** The value a panel's tree shows for the row at `names` (from the top), or null. */
export const treeValue = (c, panel, names) =>
  c.evaluate(`(() => {
  let f = ${panel}.tree.rootFolder;
  for (const n of ${JSON.stringify(names)}) f = f && Object.values(f.entries || {}).find((e) => e.name === n);
  return f ? ((f.customRenderData || {}).value ?? null) : null;
})()`);

/** The text of the DEBUG CONSOLE. */
export const consoleText = (c) => c.evaluate(`document.querySelector(".debugConsoleOuter")?.innerText ?? ""`);

/** The DEBUG CONSOLE emptied with its own button. */
export async function clearConsole(c) {
  if (await c.evaluate("debugConsoleContent.dataNodes.length === 0")) return;
  const clear = await rectOf(c, '[title="Clear Debug Console"]');
  if (!clear) throw new Error("the DEBUG CONSOLE has no Clear button");
  await clickAt(c, clear.x + clear.width / 2, clear.y + clear.height / 2);
  if (!(await waitFor(c, () => c.evaluate("debugConsoleContent.dataNodes.length === 0"), { timeout: 5000 }))) {
    throw new Error("the DEBUG CONSOLE was not cleared");
  }
  await parkMouse(c);
}

/**
 * A line typed into the DEBUG CONSOLE's input row and entered, once the console shows the time it
 * took. The text is put in the row whole: a space typed while the row's completion list is open
 * accepts the list's first entry.
 */
export async function consoleRun(c, line) {
  const taken = async () => ((await consoleText(c)).match(/\(time taken: /g) || []).length;
  const before = await taken();
  await c.evaluate(`(() => { const i = debugConsoleEntry; i.focus(); i.value = ${JSON.stringify(line)}; })()`);
  await pressKey(c, "Enter");
  if (!(await waitFor(c, async () => (await taken()) > before, { timeout: 15000, interval: 100 }))) {
    throw new Error(`the console never finished ${JSON.stringify(line)}`);
  }
  await frames(c);
}

/**
 * The time a run took, which the DEBUG CONSOLE's "time taken" line gives, set to `taken` in the
 * page. Each shot gives a time of its own, so the page's rewrite of what a picture shows does not.
 */
export const fixTimeTaken = (c, taken) =>
  c.evaluate(`(() => {
  const walk = document.createTreeWalker(document.querySelector(".debugConsoleOuter"), NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    n.nodeValue = n.nodeValue.replace(/time taken: [\\d.]+s/, ${JSON.stringify(`time taken: ${taken}`)});
  }
})()`);

/**
 * Nothing running, no breakpoint, no watch, no tab, the default layout and an empty console. A
 * pointer shoot_docs.mjs drew into the page (#tbShotPointer) goes too.
 */
export async function debugReset(c) {
  await resetUi(c);
  await c.evaluate(`document.getElementById("tbShotPointer")?.remove()`);
  for (let i = 0; i < 3 && (await codeExecuting(c)); i++) {
    await command(c, "tbDebug_Stop");
    await waitFor(c, async () => !(await codeExecuting(c)), { timeout: 15000, interval: 100 });
  }
  if (await codeExecuting(c)) throw new Error("the program would not end");
  await command(c, "tbDebug_BreakpointsClear");
  await command(c, "tbWatches_Clear");
  await closeTabs(c, [], { discard: true });
  await defaultLayout(c);
  await clearConsole(c);
  await frames(c);
}

/** A watch added with Debug > Add Watch..., its expression typed and entered. */
export async function addWatch(c, expression) {
  await command(c, "tbWatches_Add");
  const box = await waitFor(c, () => c.evaluate(`document.activeElement?.placeholder === "Expression to watch"`), {
    timeout: 5000,
    interval: 50,
  });
  if (!box) throw new Error("Add Watch... opened no box");
  await typeText(c, expression);
  await pressKey(c, "Enter");
  const added = await waitFor(
    c,
    () =>
      c.evaluate(
        `Object.values(watchPanel.tree.rootFolder.entries || {}).some((e) => e.name === ${JSON.stringify(expression)})`,
      ),
    { timeout: 5000, interval: 50 },
  );
  if (!added) throw new Error(`the watch ${expression} was not added`);
}

/** Waits for the program to be paused with `test()` true; throws naming `what` otherwise. */
export async function waitStop(c, test, what) {
  const ok = await waitFor(c, async () => (await isPaused(c)) && (await test()), { timeout: 60000, interval: 150 });
  if (!ok) throw new Error(`the program did not stop ${what}`);
  await frames(c);
}

/**
 * Main run with a breakpoint on Total's loop line (and on `also`, if given), stopped there on the
 * loop's first pass (`pass` 1, i = 0) or its second (`pass` 2, i = 1), when the first has printed
 * its line. Inventory is open; `before(c)` runs before Start.
 */
export async function pausedInTotal(c, { pass = 1, also = null, before = null } = {}) {
  await openFile(c, CHAPTER_FILE("Inventory.twin"));
  await breakpointOn(c, LOOP_LINE);
  if (also) await breakpointOn(c, also);
  if (before) await before(c);
  await clearConsole(c);
  await startRun(c);
  const iIs = (v) => async () => (await treeValue(c, "variablesPanel", ["Locals", "i"])) === v;
  await waitStop(c, iIs("0"), "at the breakpoint in Total");
  if (pass === 2) {
    await command(c, "tbDebug_StartOrContinue");
    // the console's text, whether or not the layout shows it
    const printed = async () =>
      (await c.evaluate(`document.querySelector(".debugConsoleOuter")?.textContent ?? ""`)).includes(": Widget") &&
      (await iIs("1")());
    await waitStop(c, printed, "on the loop's second pass");
  }
  // the panels fill in turn: wait for the call stack's two frames
  const frames2 = await waitFor(
    c,
    () =>
      c.evaluate(
        `Object.values(liveStackTraceInfo).some((t) => Object.values(t || {}).filter((f) => f && f.name).length >= 2)`,
      ),
    { timeout: 10000, interval: 100 },
  );
  if (!frames2) throw new Error("the Call Stack never showed Total and Main");
}

/**
 * The state the Debug and Run menus are shown in while a program is paused: from debugReset, Total
 * paused on the loop's first pass, the caret in the code and the code editor focused.
 */
export async function pausedForMenu(c) {
  await debugReset(c);
  await pausedInTotal(c);
  const top = (await codePlace(c, "Public Function Total")).line;
  await caretOn(c, LOOP_LINE, { offset: 4, top });
  if (!(await c.evaluate("editor.hasTextFocus()"))) throw new Error("the code editor does not have the focus");
}

/**
 * The state the Debug and Run menus are shown in while a program runs: from debugReset, Checks'
 * WaitAWhile run with F6 (Run or Preview) from a caret inside it.
 */
export async function runningForMenu(c) {
  await debugReset(c);
  await openFile(c, CHAPTER_FILE("Checks.twin"));
  await caretOn(c, "started = Timer", { offset: 4 });
  await command(c, "tbDebug_RunOrPreview");
  if (!(await waitFor(c, () => codeExecuting(c), { timeout: 30000, interval: 100 }))) {
    throw new Error("F6 never started WaitAWhile");
  }
  await frames(c);
}
