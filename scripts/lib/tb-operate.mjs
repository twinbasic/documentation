// Operating a running twinBASIC IDE the way a person does, and reading what it
// shows: the calls the add-in harness in WIP.HelpAddin.md (Stage 1, item 5)
// writes its scenarios with. Every call takes a connection from attachIde in
// tb-ide.mjs, which records and dismisses the page's javascript dialogs.
//
// Input goes in as real CDP input events, never as element.click() or a
// synthetic DOM event. The IDE's own controls ignore a JavaScript click
// (tbrun learned that on #buildIcon), and an add-in's shortcut is matched on
// the real key-down and key-up pair (main.js, document.onkeyup), so anything
// less than what a keyboard sends would test something the IDE never sees.
//
// Reading, on the other hand, goes straight to the page's own data where the
// view would lie: the DEBUG CONSOLE is a virtual list (readConsole in
// tb-ide.mjs says why), and a tool window lives in a shadow root that
// document.querySelector cannot see into.

import { click, clickAt, targetJs } from "./tb-click.mjs";
import { pressKey, typeText, waitFor } from "./tb-input.mjs";
import { awaitNewCompiler, compilerPid, waitForCompile } from "./tb-ide.mjs";
import { linesSince } from "./tb-ide-console.mjs";

// ------------------------------------------------------------------ finding

// What a target is (targetJs), and the click, are in tb-click.mjs, since
// tb-ide.mjs presses the Build button with the same click. The scenarios take
// the click from here, with the rest, and the keys and the wait, which are in
// tb-input.mjs.
export { click, clickAt, pressKey, typeText, waitFor };

// The code editor, read and operated, is in tb-editor.mjs.
export {
  afterReveal,
  editorState,
  editorText,
  openFile,
  select,
  setCursor,
  waitForEditAnswer,
} from "./tb-editor.mjs";

/**
 * Where a target is on screen, in the viewport coordinates input events
 * use; null when there is no such element or it has no size, which is what a
 * hidden tool window's elements have.
 */
export async function elementRect(c, target) {
  return c.evaluate(`(() => {
    const e = ${targetJs(target)};
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return r.width && r.height ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
  })()`);
}

// ------------------------------------------------------------------ tool windows

const TOOL_WINDOWS_JS = `(() => {
  if (typeof toolWindowsById === "undefined") return [];
  return Object.entries(toolWindowsById).map(([id, w]) => {
    const host = w.shadowDom && w.shadowDom.host;
    const r = host ? host.getBoundingClientRect() : null;
    return {
      id, title: w.titleElement ? w.titleElement.textContent : null,
      visible: !!(r && r.width && r.height),
      text: w.bodyElement ? w.bodyElement.innerText : "",
    };
  });
})()`;

/**
 * The add-ins' tool windows: `{ id, title, visible, text }` each, where `id`
 * is the one the add-in gave ToolWindows.Add and `text` is the body's text as
 * rendered. A tool window an add-in created but has not shown is in the list,
 * with `visible` false: its elements exist and have no size.
 */
export const toolWindows = (c) => c.evaluate(TOOL_WINDOWS_JS);

/** One tool window by its id, as toolWindows describes it, or null. */
export async function toolWindow(c, id) {
  return (await toolWindows(c)).find((w) => w.id === id) ?? null;
}

// ------------------------------------------------------------------ list views

/**
 * Every item of a list view, from its data rather than its rows: `{ text,
 * html }` each, in order. A list view (an add-in's "listview" element, or the
 * DEBUG CONSOLE) draws only the rows that fit, so reading its rows returns
 * part of a long list and looks complete. The target is the list view's
 * element, `{ toolWindow, css: "#resultsList" }` for Sample 15's results; null
 * when it is not a list view.
 */
export async function listViewItems(c, target) {
  return c.evaluate(`(() => {
    const e = ${targetJs(target)};
    const lv = e && e.listview;
    if (!lv || !Array.isArray(lv.dataNodes)) return null;
    const d = document.createElement("div");      // never attached, so text is not re-laid out
    return lv.dataNodes.slice(0, lv.itemCount).map((html) => {
      d.innerHTML = html;
      return { text: d.textContent, html };
    });
  })()`);
}

// ------------------------------------------------------------------ message boxes

// Host.ShowMessageBox is drawn in the page, not by Windows: a
// .modalDialogContainer holding a .modalTitleBar (the title, then a close
// button), a .simpleMsgBox with the message, and a .msgBoxButton per button.
const MESSAGE_BOXES_JS = `(() => [...document.querySelectorAll(".modalDialogContainer")]
  .filter((m) => { const r = m.getBoundingClientRect(); return r.width && r.height; })
  .map((m) => {
    const bar = m.querySelector(".modalTitleBar");
    const body = m.querySelector(".simpleMsgBox");
    return {
      title: bar ? [...bar.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent)
        .join("").trim() : null,
      text: body ? body.innerText : m.innerText,
      buttons: [...m.querySelectorAll(".msgBoxButton")].map((b) => b.textContent.trim()),
    };
  }))()`;

/**
 * The message boxes open in the IDE, the one on top last: `{ title, text,
 * buttons }` each. An add-in's Host.ShowMessageBox is one, and so are the
 * IDE's own modal dialogs, whose `text` is then the whole dialog's.
 */
export const messageBoxes = (c) => c.evaluate(MESSAGE_BOXES_JS);

/** Click a button of the message box on top, by its caption. */
export const answerMessageBox = (c, caption) =>
  click(c, { css: ".modalDialogContainer .msgBoxButton", text: caption, last: true });

/**
 * The notifications showing now, as their text. Host.ShowNotification draws
 * one in a box of the page's own, one of three fixed ones, #msgBox1 to
 * #msgBox3, each with its text in a .msgBoxText.
 */
export const notifications = (c) =>
  c.evaluate(`[...document.querySelectorAll(".msgBoxText")]
  .filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height; })
  .map((e) => e.innerText)`);

// ------------------------------------------------------------------ side effects

/**
 * The URLs the add-ins asked to open, in order. Under the harness an add-in
 * starts no browser: ADDIN_TEST_ENV (tb-ide.mjs) is set, and the add-in prints
 * `open <url>` to the DEBUG CONSOLE instead. A URL holds no white space, so a
 * line that only begins with the word is not taken for one.
 *
 * @param {object} [o]
 * @param {object} [o.since]  a mark from consoleMark in tb-ide-console.mjs: only what
 *                            was printed after it
 */
export async function openedUrls(c, { since = null } = {}) {
  return (await linesSince(c, since))
    .map((l) => /^open (\S+)$/.exec(l))
    .filter(Boolean)
    .map((m) => m[1]);
}

// ------------------------------------------------------------------ the compiler

/**
 * Restart the compiler with the toolbar's restart button, and wait for the new
 * one to compile the project again.
 *
 * The button ends the compiler's process with taskkill /F, so no add-in's
 * Class_Terminate runs, and the IDE starts another compiler, which loads the
 * add-ins again from their folders as it starts, from the files that are there
 * by then (P9 in WIP.HelpAddin.md). Before that the page removes every
 * add-in's toolbar buttons and shortcuts (removeAddinAlterations in main.js),
 * and hides each tool window's contents behind the text "(currently
 * unavailable)". The window stays on screen until an add-in adds one with the
 * same id, which empties it and shows it again.
 *
 * @param {object} c                  a tb-cdp connection
 * @param {object} o                  as for waitForCompile in tb-ide.mjs
 * @returns {Promise<{pid: number, waited: object}>} the new compiler's process
 *   id, and waitForCompile's result for its compile
 */
export async function restartCompiler(c, { project, timeout }) {
  const before = await compilerPid(c);
  if (!before) throw new Error("the IDE has no compiler process to restart");
  const since = c.wire?.mark();
  await click(c, "restartIcon");
  const pid = await awaitNewCompiler(c, before, { why: "clicking the restart button" });
  return { pid, waited: await waitForCompile(c, { project, timeout, since }) };
}
