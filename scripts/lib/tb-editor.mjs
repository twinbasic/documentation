// The IDE's code editor: what it holds and where its cursor is, a file opened in it, the cursor
// put at a place for good. tb-operate.mjs passes these on with its own.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"): `c` is a connection to
// the page, with evaluate and send.

import { sleep, waitFor } from "./tb-input.mjs";

// The IDE has one Monaco code editor, window.editor, and gives it the model of
// whichever file's tab is selected; openEditors.selectedEditorNode is that
// tab, and its name is the file's path in the project.
// monaco.editor.getEditors() is no substitute: it also returns the editors
// add-ins create.
const EDITOR_JS = `(() => {
  const ed = typeof editor === "undefined" ? null : editor;
  const m = ed && ed.getModel ? ed.getModel() : null;
  if (!m) return null;
  const tab = typeof openEditors === "undefined" ? null : openEditors.selectedEditorNode;
  const p = ed.getPosition(), s = ed.getSelection();
  return {
    file: tab && tab.type === "CodeEditor" ? tab.name : null,
    line: p.lineNumber, column: p.column,
    selection: { startLine: s.startLineNumber, startColumn: s.startColumn,
                 endLine: s.endLineNumber, endColumn: s.endColumn },
    selectedText: m.getValueInRange(s), lineText: m.getLineContent(p.lineNumber),
    lines: m.getLineCount(), focused: ed.hasTextFocus(),
  };
})()`;

/**
 * Where the code editor stands: `{ file, line, column, selection, selectedText,
 * lineText, lines, focused }`, lines and columns counted from 1 as the IDE
 * shows them, `file` the path in the project ("/<Project>/Sources/<file>") or
 * null when no code file's tab is selected. Null when there is no editor.
 */
export const editorState = (c) => c.evaluate(EDITOR_JS);

/** The whole text of the file in the code editor. */
export const editorText = (c) =>
  c.evaluate("typeof editor !== 'undefined' && editor.getModel() ? editor.getModel().getValue() : null");

// The IDE sends an edit to the compiler from a setTimeout(0) and marks the file
// pendingChangeConfirmation until the answer arrives. That answer goes to
// parseDocumentDecorations, which redraws every breakpoint glyph from the
// answer's own list: a breakpoint set with F9 before it arrives loses its glyph,
// and the next F9 in the file sends a list without it. So a script that edits
// and then sets a breakpoint waits for this first. The answer takes 20--60 ms.
const EDIT_ANSWERED_JS = `new Promise((done) => setTimeout(() => {
  const tab = typeof openEditors === "undefined" ? null : openEditors.selectedEditorNode;
  done(!tab || !tab.fileNode || !tab.fileNode.pendingChangeConfirmation);
}, 0))`;

/**
 * Wait until the compiler has answered the last edit of the file in the code
 * editor. True once it has, false when `timeout` runs out first.
 */
export async function waitForEditAnswer(c, { timeout = 5 * 1000 } = {}) {
  const ok = await waitFor(c, (cc) => cc.evaluate(EDIT_ANSWERED_JS, { awaitPromise: true }), { timeout, interval: 10 });
  return ok === true;
}

// How long the IDE may still put the cursor back where it last revealed a
// line, in milliseconds. Opening a file at a place calls revealLineInEditor,
// and whenever the compiler's decorations for the document arrive less than
// 700 ms after the last such call, parseDocumentDecorations calls it again:
// the cursor goes back to that place, and the 700 ms start over (main.js,
// BETA 1010). Every edit brings new decorations. Measured: with Haystack.twin
// opened at 4:9, the cursor moved to 3:1 and "xyz" typed a key every 150 ms,
// "x" went in at 3:1 and "y" and "z" both at 4:9, as "zy". A time the IDE has
// cleared (undefined) never matches, and neither does its starting 0.
const REVEAL_LEFT_JS = `typeof revealedLineTime !== "number" || !revealedLineTime ? 0
  : Math.max(0, 700 - (performance.now() - revealedLineTime))`;

/**
 * Wait until the IDE can no longer put the cursor back where it last opened a
 * file (REVEAL_LEFT_JS says why): 700 ms after its last reveal. openFile,
 * setCursor and select wait for it themselves, and throw when it times out;
 * call it before typing into the code editor after anything else that opens a
 * file at a place, such as an add-in's Editors.Open. Returns false when
 * reveals were still going on after `timeout` milliseconds.
 */
export async function afterReveal(c, { timeout = 10 * 1000 } = {}) {
  const until = Date.now() + timeout;
  for (;;) {
    const left = await c.evaluate(REVEAL_LEFT_JS);
    if (!left) return true;
    if (Date.now() >= until) return false;
    await sleep(left + 50);
  }
}

// afterReveal for openFile, setCursor and select, which place the cursor: when
// the wait times out, the IDE could still move the cursor under whatever comes
// next, so it throws. `file` is null where the caller does not know the file.
async function settledAt(c, file, place) {
  if (await afterReveal(c)) return;
  file ??= (await editorState(c).catch(() => null))?.file ?? "the code editor";
  throw new Error(`the IDE was still revealing lines 10 s later, so the cursor could still move: ${file} at ${place}`);
}

// Whether the reveal of an openFile is over before its 700 ms are: the reveal
// is the one at `t`, made after the language requests numbered from `seq` on
// were sent. Opening a file asks the compiler for its decorations, once on
// selecting the tab and once more when a file not open yet has been read, and
// the answer that arrives within the 700 ms reveals the line again, which gives
// revealedLineTime a new value. Once it has a new value and none of those
// requests is still unanswered, no answer of the open can move the cursor; a
// later one would come from an edit, so the time is cleared, as the IDE itself
// does before it places the cursor (main.js, BETA 1063: the insertEvent
// message, and an event procedure added from the form designer). Waiting for
// the new value as well as for the answers keeps an answer that arrived before
// the reveal from passing for one that came after it: then nothing proves the
// reveal over, and the 700 ms decide.
const OPEN_SETTLED_JS = (seq, t) => `(() => {
  if (revealedLineTime === ${t}) return false;
  const waiting = Object.keys(lspSocket.requestsAwaitingResponse).some((id) => Number(id) >= ${seq});
  if (waiting) return false;
  revealedLineTime = undefined;
  return true;
})()`;

/**
 * Open a file of the project in the code editor, with the cursor at a place,
 * the way the IDE's own Find in Files results do it. The path is the file's in
 * the project, "/<Project>/Sources/<file>", with or without "twinbasic:" in
 * front. Throws when the project has no such file.
 *
 * Returns once the cursor is at that place for good. A file not open yet is
 * read from the compiler first, and the IDE calls openFile's eighth argument
 * once it has been; then the IDE may still put the cursor back there for 700 ms
 * (afterReveal), which would undo a setCursor made in the meantime. The wait
 * ends sooner when the compiler has answered every request of the open
 * (OPEN_SETTLED_JS says how that is known). Throws when the IDE is still
 * revealing lines 10 s later.
 */
export async function openFile(c, file, { line = 1, column = 1 } = {}) {
  const uri = file.startsWith("twinbasic:") ? file : `twinbasic:${file}`;
  const r = await c.evaluate(
    `new Promise((resolve) => {
    const node = fs.tree.resolvePath(${JSON.stringify(uri)});
    if (!node) return resolve({ state: "missing" });
    const seq = lspSocket.sequenceId;
    setTimeout(() => resolve({ state: "timeout" }), 10000);
    openEditors.openFile(node, false, false, false, ${Number(line)}, ${Number(column)}, undefined,
                         () => resolve({ state: "open", seq, t: revealedLineTime }));
  })`,
    { awaitPromise: true },
  );
  if (r?.state === "missing") throw new Error(`the project has no file ${file}`);
  if (r?.state !== "open") throw new Error(`the IDE did not report ${file} open within 10 s`);
  if (typeof r.t === "number" && r.t) {
    const settled = await waitFor(
      c,
      async (cc) => (await cc.evaluate(OPEN_SETTLED_JS(r.seq, r.t))) || !(await cc.evaluate(REVEAL_LEFT_JS)),
      { timeout: 1000, interval: 10 },
    );
    if (settled) return;
  }
  await settledAt(c, file, `${line}:${column}`);
}

/**
 * Put the code editor's cursor at a line and column, and give it the focus.
 * Waits for afterReveal first, so that the IDE cannot put it back, and throws
 * when that times out.
 */
export async function setCursor(c, line, column) {
  await settledAt(c, null, `${line}:${column}`);
  await c.evaluate(`(() => {
    const p = { lineNumber: ${Number(line)}, column: ${Number(column)} };
    editor.setPosition(p);
    editor.revealPositionInCenter(p);
    editor.focus();
  })()`);
}

/**
 * Select a range in the code editor and give it the focus; the cursor ends at
 * the range's end. Waits for afterReveal first, as setCursor does.
 */
export async function select(c, { startLine, startColumn, endLine, endColumn }) {
  await settledAt(c, null, `${startLine}:${startColumn}-${endLine}:${endColumn}`);
  await c.evaluate(`(() => {
    editor.setSelection({ startLineNumber: ${Number(startLine)}, startColumn: ${Number(startColumn)},
                          endLineNumber: ${Number(endLine)}, endColumn: ${Number(endColumn)} });
    editor.revealLineInCenter(${Number(endLine)});
    editor.focus();
  })()`);
}
