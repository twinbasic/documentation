// The Find / Replace panel, tested against five entries in BUGS-TO-REPORT.md:
//
//   "Find with Whole Word Only never finds a match at the very start of the file"
//   (bugs/find-whole-word-file-start)
//   "Find with Regular Expressions finds nothing when the pattern holds a capital letter"
//   (bugs/find-regex-capital-letter)
//   "A regular-expression match that spans a line break is shown as an empty selection, and Find
//   Next does not move past it" (bugs/find-regex-line-break)
//   "The Find / Replace panel's *Invalid RegExp:* alert leaves out the reason"
//   (bugs/find-regex-alert-reason)
//   "After a search in Selected Text, the scope stays on a greyed Selected Text, and Find Next stops
//   at once" (bugs/find-scope-stuck-selected-text)
//
// Then it checks Replace All in Current Project, as docs/IDE/Code/Finding.md describes it under
// "Search the whole project" (BETA 1036 made it work; it changes both files of the project).
//
// Last, it checks regular expressions in the Quick Find widget (Monaco's find widget, Alt+F and
// Alt+H), as Finding.md describes them under "Regular expressions in Quick Find": a pattern is
// written without slashes; a match spans a line break only when the pattern holds \n, \r or \W
// (Monaco's isMultilineRegexSource), and then the file is searched with every line ending as \n;
// \s and [\s\S] alone keep the search on one line, while \s matches a line break once the pattern
// holds \n; and the replace row reads $1, $2 and \n. These work on the lines of Second, which the
// Replace All before them leaves as they are.
//
// The project in probes/code-find holds Finder.twin, whose first word, Module, is at line 1,
// column 1, and Sums.twin, a second file for the Replace All. Each test starts the search from a place it sets, with the options it needs
// set by clicking their boxes, and records what each press of Find Next gives: the selection, an
// IDE message box (answered No when it has a No, else OK) or a javascript alert.
//
// THE IDE IS STARTED WITH --no-save-ide-settings and --no-update-recent-files (IDE_FLAGS in
// scripts/lib/tb-ide.mjs), so it writes none of its options, the Find What history or the panel's
// place among them to the user's own registry (HKCU\Software\VB and VBA Program
// Settings\twinBASIC_IDE\IDESettings). The flags do not guard the Window key or the removals from
// the recent list. So, as soon as the project is open, the page's hostAppObject is replaced by a
// proxy whose ChangeWindowSetting and RemoveRecentsList calls do nothing, as customising.test.mjs
// does. Nothing here reaches SaveSetting, so lanes.mjs names no settings for this lane.
//
// The tests share the lane's IDE in order. Each test states what BETA 1034 does; the tests named
// "control" pass whether or not the defects are fixed. If another fails after an IDE update, the
// IDE has changed: update the entry in BUGS-TO-REPORT.md, or its report in bugs/filed/, the
// callout on the page of docs/IDE/Code/ that carries it, and then this file.
//
// Run it with ide-test.bat, which gives it a lane; on its own it is skipped.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { sleep } from "../../scripts/lib/tb-ide.mjs";
import {
  answerMessageBox,
  clickAt,
  editorState,
  editorText,
  messageBoxes,
  openFile,
  pressKey,
  select,
  setCursor,
  typeText,
  waitFor,
} from "../../scripts/lib/tb-operate.mjs";
import { scenario } from "../addin/scenario.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.join(HERE, "probes", "code-find");
const FILE = "/CodeFindProbe/Sources/Finder.twin";
const SOURCE = readFileSync(path.join(PROJECT, "Sources", "Finder.twin"), "utf8").split(/\r?\n/);
const lineOf = (text) => {
  const n = SOURCE.findIndex((l) => l.includes(text)) + 1;
  assert.ok(n > 0, `Finder.twin has no line holding ${JSON.stringify(text)}`);
  return n;
};
const END_MODULE = lineOf("End Module");
const FIRST_END_SUB = lineOf("End Sub");
const MAIN_DIM = lineOf("Dim total As Long");
const MAIN_PRINT = lineOf('Debug.Print "total is "');
const SECOND_PRINT = lineOf('Debug.Print "second"');
// where "second" starts on its line, and where End Sub on the next line ends
const SECOND_QUOTE = SOURCE[SECOND_PRINT - 1].indexOf('"second"') + 1;
const SECOND_END = SOURCE[SECOND_PRINT].indexOf("End Sub") + "End Sub".length + 1;

const SEARCHED = "The specified region has been searched.";
const END_OF_SCOPE = "End of search scope has been reached; do you want to continue from the beginning?";
const isBox = (x, text) => typeof x === "string" && x.startsWith("BOX ") && x.includes(text);

// Blocks every call the flags do not guard that writes the user's registry (see the top of this file).
const GUARD_JS = `(() => {
  if (window.__guarded) return;
  window.__guarded = true;
  const blocked = new Set(["ChangeWindowSetting", "RemoveRecentsList"]);
  hostAppObject = new Proxy(hostAppObject, {
    get(target, key) {
      if (blocked.has(key)) return async () => undefined;
      return Reflect.get(target, key);
    },
  });
})()`;

const F = "findReplacePanel._this";
const ROOT = `${F}.sectionHeader.parentNode`;
const BOXES = {
  whole: "findWholeWordGroupInput",
  mcase: "findMatchCaseGroupInput",
  pattern: "findUsePatternMatchingInput",
  regex: "findUseRegExpInput",
  file: "findScopeFileButton",
  selected: "findScopeSelectedTextButton",
};

// Each option and scope as "x" (ticked) or "-", with "(off)" when it is greyed.
const PANEL_JS = `(() => {
  const t = ${F};
  const st = (e) => (e.checked ? "x" : "-") + (e.disabled ? "(off)" : "");
  return { find: t.findWhatInput.value, ${Object.entries(BOXES)
    .map(([k, v]) => `${k}: st(t.${v})`)
    .join(", ")} };
})()`;

// The centre of an element of the page, or null when it has no size.
const centreOf = (expr) => `(() => {
  const e = ${expr};
  if (!e) return null;
  const q = e.getBoundingClientRect();
  return q.width && q.height ? { x: q.x + q.width / 2, y: q.y + q.height / 2 } : null;
})()`;

// The Quick Find widget: its text, its toggles, the count of its matches, where the focus is, and
// the editor's selection with the text it holds.
const QUICK = `editor.getContribution("editor.contrib.findController")`;
const WIDGET = `editor.getDomNode().querySelector(".find-widget")`;
const QUICK_JS = `(() => {
  const s = ${QUICK}.getState();
  const w = ${WIDGET};
  const a = document.activeElement;
  const sel = editor.getSelection();
  return {
    open: !!w && w.classList.contains("visible"),
    replaceRow: !!w && w.classList.contains("replaceToggled"),
    focus: !w || !w.contains(a) ? "elsewhere" : a.closest(".replace-part") ? "replace" : a.closest(".find-part") ? "find" : "widget",
    search: s.searchString,
    replace: s.replaceString,
    regex: s.isRegex,
    mcase: s.matchCase,
    count: s.matchesCount,
    sel: sel.startLineNumber + ":" + sel.startColumn + "-" + sel.endLineNumber + ":" + sel.endColumn,
    text: editor.getModel().getValueInRange(sel, 1),
  };
})()`;

// A button of the panel by its caption.
const button = (caption) =>
  `[...${ROOT}.querySelectorAll("input[type=button], button, div, span")].find((b) => ((b.value || "") === ${JSON.stringify(caption)} || (b.children.length === 0 && b.textContent.trim() === ${JSON.stringify(caption)})) && b.getBoundingClientRect().width)`;

scenario("the Find / Replace panel", (lane) => {
  let c;

  const panel = () => c.evaluate(PANEL_JS);

  async function clickElement(expr, what) {
    const at = await c.evaluate(centreOf(expr));
    assert.ok(at, `${what} is not on screen`);
    await clickAt(c, at.x, at.y);
    await sleep(300);
  }

  // Ticks or clears an option of the panel, by clicking it, until it reads as wanted: ticking Match
  // Case clears Regular Expressions and the reverse, so each is set by what it reads now.
  async function setOption(key, want) {
    if ((await panel())[key].startsWith("x") !== want) await clickElement(`${F}.${BOXES[key]}`, `the box ${key}`);
    assert.equal((await panel())[key].startsWith("x"), want, `the box ${key} did not change`);
  }

  async function setOptions(want) {
    for (const k of ["whole", "mcase", "pattern", "regex"]) await setOption(k, !!want[k]);
  }

  // Types into Find What, replacing what it holds.
  async function setFind(text) {
    await clickElement(`${F}.findWhatInput`, "Find What");
    await pressKey(c, "a", { ctrl: true });
    await typeText(c, text);
    assert.equal((await panel()).find, text, "Find What does not hold what was typed");
  }

  // Presses Find Next `n` times. Each press gives "<line>:<col>-<line>:<col> <selected text>", "BOX
  // <text>" for a message box, which is then answered, or "ALERT <message>" for a javascript alert.
  async function findNext(n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      await clickElement(button("Find Next"), "the Find Next button");
      await sleep(800);
      const alerts = c.dialogs.splice(0);
      for (const d of alerts) out.push(`ALERT ${d.message}`);
      const boxes = await messageBoxes(c);
      if (boxes.length) {
        const top = boxes[boxes.length - 1];
        out.push(`BOX ${top.text.replace(/\s+/g, " ").trim()}`);
        await answerMessageBox(c, top.buttons.includes("No") ? "No" : top.buttons[0]);
        await sleep(400);
        continue;
      }
      if (alerts.length) continue;
      const s = await editorState(c);
      out.push(
        `${s.selection.startLine}:${s.selection.startColumn}-${s.selection.endLine}:${s.selection.endColumn} ${s.selectedText}`,
      );
    }
    return out;
  }

  // A point in the code editor on `line`, right of its text, that no floating panel covers.
  async function pointOnLine(line) {
    const at = await c.evaluate(`(() => {
      editor.revealLineInCenter(${line});
      const p = editor.getScrolledVisiblePosition({ lineNumber: ${line}, column: 1 });
      const r = editor.getDomNode().getBoundingClientRect();
      const lines = editor.getDomNode().querySelector(".view-lines");
      if (!p) return null;
      const y = r.y + p.top + p.height / 2;
      for (let x = r.right - 40; x > r.x + 200; x -= 20) {
        const e = document.elementFromPoint(x, y);
        if (e && lines.contains(e)) return { x, y };
      }
      return null;
    })()`);
    assert.ok(at, `no point on line ${line} of the code editor is clear of the panel`);
    return at;
  }

  const quick = () => c.evaluate(QUICK_JS);
  async function quickUntil(check, what) {
    if (await waitFor(c, async () => check(await quick()), { timeout: 5000, interval: 100 })) return;
    assert.fail(`${what}: ${JSON.stringify(await quick())}`);
  }

  // Clicks a part of the Quick Find widget, once the widget's transitions have finished and
  // nothing covers the part. The widget slides down into view when it opens; a click aimed while
  // it moves lands in the code above the part (BETA 1052, where typing into the box no longer
  // outlasts the slide). An animation that repeats for ever is not waited for, and one cancelled
  // counts as finished.
  async function clickWidget(selector, what) {
    const part = `${WIDGET}.querySelector(${JSON.stringify(selector)})`;
    await c.evaluate(
      `Promise.all(${WIDGET}.getAnimations({ subtree: true })
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => null))).then(() => true)`,
      { awaitPromise: true },
    );
    const at = await c.evaluate(centreOf(part));
    assert.ok(at, `${what} of Quick Find is not on screen`);
    assert.ok(
      await c.evaluate(`${part}.contains(document.elementFromPoint(${at.x}, ${at.y}))`),
      `something covers ${what} of Quick Find`,
    );
    await clickAt(c, at.x, at.y);
  }

  // Empties the box of Quick Find that has the focus, "search" or "replace", with End and
  // Backspace: Ctrl+A does not select its text.
  async function emptyBox(field) {
    const n = (await quick())[field].length;
    await pressKey(c, "End");
    for (let i = 0; i < n; i++) await pressKey(c, "Backspace");
    await quickUntil((q) => q[field] === "", `the ${field} box of Quick Find was not emptied`);
  }

  // Opens Quick Replace (Alt+H) from line 1, column 1 of Finder.twin, types `pattern` over what its
  // box holds, and turns on Use Regular Expression by clicking its toggle when it is off: Alt+R,
  // Monaco's own key for it, is the panel's Replace in the IDE's keymap and does nothing here.
  // Returns what the widget holds once its count has settled.
  async function quickFind(pattern) {
    await openFile(c, FILE);
    await setCursor(c, 1, 1);
    await pressKey(c, "h", { alt: true });
    // Alt+H puts the focus in the replace box when the box to find already holds text
    await quickUntil(
      (q) => q.open && q.replaceRow && (q.focus === "find" || q.focus === "replace"),
      "Alt+H did not show Quick Find with its replace row and the focus in it",
    );
    if ((await quick()).focus === "replace") await pressKey(c, "Tab", { shift: true });
    await quickUntil((q) => q.focus === "find", "the focus is not in the box of Quick Find");
    await emptyBox("search");
    await typeText(c, pattern);
    await quickUntil((q) => q.search === pattern, "the box of Quick Find does not hold what was typed");
    if (!(await quick()).regex) {
      await clickWidget(".codicon-regex", "the Use Regular Expression toggle");
      await quickUntil((q) => q.regex, "a click on its toggle did not turn on Use Regular Expression in Quick Find");
    }
    await sleep(500);
    const q = await quick();
    assert.equal(q.mcase, false, "Match Case is on in Quick Find");
    assert.equal(q.focus, "find", "the focus left the box of Quick Find");
    return q;
  }

  before(async () => {
    c = await lane.open(PROJECT);
    await c.evaluate(GUARD_JS);
    await openFile(c, FILE, { line: MAIN_DIM, column: 13 });
    await setCursor(c, MAIN_DIM, 13);
    await pressKey(c, "f", { ctrl: true });
    assert.ok(
      await waitFor(c, () =>
        c.evaluate(`typeof findReplacePanel === "object" && !!${F} && !!(${centreOf(`${F}.findWhatInput`)})`),
      ),
      "Ctrl+F did not show the Find / Replace panel",
    );
    await sleep(500);
    const p = await panel();
    assert.equal(p.file, "x", `Ctrl+F did not tick Current File: ${JSON.stringify(p)}`);
  });

  test("control: without Whole Word Only, Find Next finds Module at line 1, column 1 after End Module", async (t) => {
    await setOptions({});
    await setFind("Module");
    await setCursor(c, 2, 1);
    const r = await findNext(2);
    t.diagnostic(JSON.stringify(r));
    assert.deepEqual(r, [`${END_MODULE}:5-${END_MODULE}:11 Module`, "1:1-1:7 Module"]);
  });

  test("with Whole Word Only, Find Next never finds Module at line 1, column 1", async (t) => {
    await setOptions({ whole: true });
    await setFind("Module");
    await setCursor(c, 2, 1);
    const r = await findNext(3);
    t.diagnostic(JSON.stringify(r));
    assert.equal(r[0], `${END_MODULE}:5-${END_MODULE}:11 Module`, "the first press did not find End Module");
    assert.ok(isBox(r[1], SEARCHED), "the second press did not end the search");
    assert.ok(!r.some((x) => x.startsWith("1:1-")), `a press found line 1, column 1: ${JSON.stringify(r)}`);
  });

  test("control: a regular expression in lower case, or with the i flag, finds End Sub", async (t) => {
    await setOptions({ regex: true });
    for (const re of ["/end sub/", "/End Sub/i"]) {
      await setFind(re);
      await setCursor(c, 1, 1);
      const r = await findNext(1);
      t.diagnostic(`${re}: ${JSON.stringify(r)}`);
      assert.deepEqual(r, [`${FIRST_END_SUB}:5-${FIRST_END_SUB}:12 End Sub`], `${re} did not find End Sub`);
    }
  });

  test("a regular expression with a capital letter, /End Sub/, finds nothing", async (t) => {
    await setOptions({ regex: true });
    const p = await panel();
    assert.equal(p.mcase, "-", "Match Case is ticked with Regular Expressions");
    await setFind("/End Sub/");
    await setCursor(c, 1, 1);
    const r = await findNext(1);
    t.diagnostic(JSON.stringify(r));
    assert.equal(r.length, 1);
    assert.ok(isBox(r[0], SEARCHED), `/End Sub/ found something: ${JSON.stringify(r)}`);
  });

  test("a match of /^\\s+end sub$/, which spans a line break, is an empty selection, and Find Next stays on it", async (t) => {
    await setOptions({ regex: true });
    await setFind("/^\\s+end sub$/");
    await setCursor(c, 1, 1);
    const r = await findNext(2);
    t.diagnostic(JSON.stringify(r));
    const before = FIRST_END_SUB - 1;
    const end = SOURCE[before - 1].length + 1;
    const empty = `${before}:${end}-${before}:${end} `;
    assert.deepEqual(r, [empty, empty]);
  });

  test("the alert for an invalid regular expression, /(/, reads only Invalid RegExp:", async (t) => {
    await setOptions({ regex: true });
    await setFind("/(/");
    await setCursor(c, 1, 1);
    const r = await findNext(1);
    t.diagnostic(JSON.stringify(r));
    assert.deepEqual(r, ["ALERT Invalid RegExp:"]);
  });

  test("after a search in Selected Text and a click in the code, Selected Text stays ticked but greyed, and Find Next stops at once", async (t) => {
    await setOptions({});
    await select(c, { startLine: MAIN_DIM, startColumn: 1, endLine: MAIN_PRINT, endColumn: 999 });
    await pressKey(c, "f", { ctrl: true });
    await sleep(500);
    await setFind("total");
    let p = await panel();
    t.diagnostic(`with the selection: ${JSON.stringify(p)}`);
    assert.equal(p.selected, "x", `a selection over three lines did not tick Selected Text: ${JSON.stringify(p)}`);
    const first = await findNext(1);
    t.diagnostic(`in the selection: ${JSON.stringify(first)}`);
    assert.match(
      first[0],
      new RegExp(`^${MAIN_DIM}:\\d+-${MAIN_DIM}:\\d+ total$`),
      "Find Next did not find total in the selection",
    );

    const at = await pointOnLine(SECOND_PRINT);
    await clickAt(c, at.x, at.y);
    await sleep(600);
    const s = await editorState(c);
    assert.equal(s.line, SECOND_PRINT, "the click did not put the caret on the line clicked");
    p = await panel();
    t.diagnostic(`after the click: ${JSON.stringify(p)}`);
    assert.equal(p.selected, "x(off)", `Selected Text is not ticked and greyed: ${JSON.stringify(p)}`);
    assert.equal(p.file, "-", `Current File is ticked: ${JSON.stringify(p)}`);
    const r = await findNext(1);
    t.diagnostic(`Find Next: ${JSON.stringify(r)}`);
    assert.equal(r.length, 1);
    assert.ok(isBox(r[0], END_OF_SCOPE), `Find Next did not stop at once: ${JSON.stringify(r)}`);
  });

  // Last, since it changes both files. Up to BETA 1034 Replace All in Current Project only said
  // "Sorry, Replace-All not yet supported in project-scope"; BETA 1036 made it work.
  test("Replace All in Current Project replaces in every file, each opened in a tab, and says how many in how many files", async (t) => {
    await setOptions({});
    await clickElement(`${F}.findScopeProjectButton`, "Current Project");
    await setFind("total");
    await clickElement(`${F}.replaceWithInput`, "Replace With");
    await pressKey(c, "a", { ctrl: true });
    await typeText(c, "sum");
    await clickElement(`${F}.replaceAllButton`, "the Replace All button");
    const boxes = await waitFor(c, async () => {
      const b = await messageBoxes(c);
      return b.length ? b : null;
    });
    assert.ok(boxes, "Replace All showed no message box");
    const said = boxes.at(-1).text.replace(/\s+/g, " ").trim();
    t.diagnostic(`the box: ${said}`);
    assert.equal(c.dialogs.splice(0).length, 0, "Replace All raised a javascript alert");
    // Finder.twin holds total five times, Sums.twin three times
    assert.equal(said, "The specified region has been searched. 8 replacements were made in 2 files.");
    await answerMessageBox(c, "OK");
    await sleep(400);
    for (const [file, n] of [
      [FILE, 5],
      ["/CodeFindProbe/Sources/Sums.twin", 3],
    ]) {
      await openFile(c, file);
      const text = await editorText(c);
      assert.doesNotMatch(text, /total/i, `${file} still holds total`);
      assert.equal(text.match(/\bsum\b/g)?.length, n, `${file} does not hold sum ${n} times`);
    }
    // the replacements are edits in the open file, undone with Ctrl+Z
    await setCursor(c, 1, 1);
    await pressKey(c, "z", { ctrl: true });
    await sleep(500);
    const undone = await editorText(c);
    t.diagnostic(`after Ctrl+Z in Sums.twin: ${(undone.match(/total/g) ?? []).length} total`);
    assert.equal(undone.match(/\btotal\b/g)?.length, 3, "Ctrl+Z did not undo the replacements in Sums.twin");
  });

  // Quick Find, after the Replace All above, which leaves Second as it is.
  const countOf = async (t, pattern) => {
    const q = await quickFind(pattern);
    t.diagnostic(`${pattern}: ${q.count}`);
    return q.count;
  };

  test("Quick Find: a regular expression has no slashes, and a capital letter finds text in any case", async (t) => {
    assert.equal(await countOf(t, '"Second"'), 1, '"Second" did not find "second"');
    assert.equal(await countOf(t, '/"second"/'), 0, '/"second"/ found something');
  });

  test("Quick Find: \\s and [\\s\\S] keep the search on one line, so a pattern across a line break finds nothing", async (t) => {
    assert.equal(
      await countOf(t, '"second"[\\s\\S]*'),
      1,
      '"second"[\\s\\S]* did not find "second" to the end of its line',
    );
    assert.equal(await countOf(t, '"second"\\s+End Sub'), 0, '"second"\\s+End Sub found something');
    assert.equal(await countOf(t, '"second"[\\s\\S]*End Sub'), 0, '"second"[\\s\\S]*End Sub found something');
  });

  test("Quick Find: a pattern with \\n or \\W spans a line break, which reads as \\n, so \\r\\n finds nothing", async (t) => {
    const q = await quickFind('"second"\\n\\s*End Sub');
    assert.equal(q.count, 1, '"second"\\n\\s*End Sub did not find one match');
    await pressKey(c, "Enter");
    await sleep(400);
    const found = await quick();
    t.diagnostic(`Enter: ${found.sel} ${JSON.stringify(found.text)}`);
    assert.equal(found.sel, `${SECOND_PRINT}:${SECOND_QUOTE}-${SECOND_PRINT + 1}:${SECOND_END}`);
    assert.equal(found.text, `"second"\n${SOURCE[SECOND_PRINT].slice(0, SECOND_END - 1)}`);
    assert.equal(await countOf(t, '"second"\\W+End Sub'), 1, '"second"\\W+End Sub did not find one match');
    // once the pattern holds \n, \s matches a line break too
    assert.equal(
      await countOf(t, '"second"\\n\\s*End Sub\\s+End Module'),
      1,
      '"second"\\n\\s*End Sub\\s+End Module did not find one match',
    );
    assert.equal(await countOf(t, '"second"\\r\\n\\s*End Sub'), 0, '"second"\\r\\n\\s*End Sub found something');
  });

  // The shape of the example on the page: (.*) takes the rest of one line, ([ \t]*) the next
  // line's indent, and the replace row puts them back with $1 and $2 around a new line.
  test("Quick Find: Replace All reads $1, $2 and \\n in the replace row", async (t) => {
    const q = await quickFind('Debug\\.Print( "second".*)\\n([ \\t]*)End Sub');
    assert.equal(q.count, 1, "the pattern did not find one match");
    const lines = (await editorText(c)).split(/\r?\n/);
    await pressKey(c, "Tab");
    await quickUntil((x) => x.focus === "replace", "Tab did not move the focus to the replace box");
    const replace = 'Debug.Print "2nd"\\n$2Debug.Print$1\\n$2End Sub';
    await emptyBox("replace");
    await typeText(c, replace);
    await quickUntil((x) => x.replace === replace, "the replace box does not hold what was typed");
    await clickWidget(".codicon-find-replace-all", "the Replace All button");
    const after = await waitFor(
      c,
      async () => {
        const text = (await editorText(c)).split(/\r?\n/);
        return text.length !== lines.length ? text : null;
      },
      { timeout: 5000, interval: 100 },
    );
    assert.ok(after, "Replace All did not replace");
    t.diagnostic(JSON.stringify(after.slice(SECOND_PRINT - 2, SECOND_PRINT + 3)));
    const indent = SOURCE[SECOND_PRINT].match(/^[ \t]*/)[0];
    assert.deepEqual(after.slice(SECOND_PRINT - 1, SECOND_PRINT + 2), [
      SOURCE[SECOND_PRINT - 1].replace('"second"', '"2nd"'),
      `${indent}Debug.Print "second"`,
      `${indent}End Sub`,
    ]);
    assert.equal(after.length, lines.length + 1);
    await pressKey(c, "Escape");
  });
});
