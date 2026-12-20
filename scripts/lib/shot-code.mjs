// Places in the file open in the IDE's code editor, found by their text: the caret put there, a
// breakpoint set; and the editor's find widget closed. For shoot_docs.mjs.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"): `c` is a connection to
// the page, with evaluate and send.

import { frames } from "./shot-page.mjs";
import { setCursor, waitForEditAnswer } from "./tb-editor.mjs";
import { pressKey, waitFor } from "./tb-input.mjs";

// The line and column (1-based) of the `nth` line of the open file holding `text`, `offset`
// characters into it; throws when there is none.
export async function codePlace(c, text, { nth = 1, offset = 0 } = {}) {
  const at = await c.evaluate(`(() => {
  const ls = editor.getModel().getLinesContent();
  let k = 0;
  for (let i = 0; i < ls.length; i++) {
    const j = ls[i].indexOf(${JSON.stringify(text)});
    if (j >= 0 && ++k === ${nth}) return { line: i + 1, column: j + 1 + ${offset} };
  }
  return null;
})()`);
  if (!at) throw new Error(`the open file has no line holding ${JSON.stringify(text)}`);
  return at;
}

// The caret on `text` in the open file (see codePlace), the focus in the code, and the view
// scrolled so that `top` is the first line shown (1 by default).
export async function caretOn(c, text, { nth = 1, offset = 0, top = 1 } = {}) {
  const at = await codePlace(c, text, { nth, offset });
  await setCursor(c, at.line, at.column);
  await c.evaluate(`editor.setScrollTop(editor.getTopForLineNumber(${top}))`);
  await frames(c);
  return at;
}

// Monaco's find widget closed, as Esc in it closes it (the editor is one for every file, so a
// widget left open shows over the next file's code), and its marks with it.
export async function closeFindWidget(c) {
  const open = `!!editor.getDomNode().querySelector(".find-widget.visible")`;
  if (!(await c.evaluate(open))) return;
  await c.evaluate(`editor.getContribution("editor.contrib.findController").closeFindWidget()`);
  if (!(await waitFor(c, async () => !(await c.evaluate(open)), { timeout: 3000, interval: 50 }))) {
    throw new Error("the find widget would not close");
  }
  await frames(c);
}

// A breakpoint on the line of the open file holding `text`, set with F9 as a person sets it.
export async function breakpointOn(c, text) {
  const { line } = await codePlace(c, text);
  if (!(await waitForEditAnswer(c))) throw new Error("the compiler never answered the last edit");
  await setCursor(c, line, 9);
  await pressKey(c, "F9");
  const set = await waitFor(
    c,
    () =>
      c.evaluate(
        `editor.getModel().getAllDecorations().some((d) => d.range.startLineNumber === ${line} && /breakpointActiveGlyph/.test(d.options.glyphMarginClassName || ""))`,
      ),
    { timeout: 5000, interval: 50 },
  );
  if (!set) throw new Error(`F9 set no breakpoint on ${JSON.stringify(text)}`);
  return line;
}
