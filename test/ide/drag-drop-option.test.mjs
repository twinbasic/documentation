// The Drag And Drop Selection option of BETA 1048: its row in IDE Options (monaco.dragAndDrop) and
// its item at the end of the code editor's menu, the ... icon in the EDITOR panel's header. The item
// turns the option off and on, and the code editor's own dragAndDrop option follows it; its tick is
// read from the project's settings rather than from the option, so it stays ticked
// (bugs/drag-drop-menu-tick-stays).
//
// Each test states what BETA 1052 does. If one fails after an IDE update, the IDE has changed:
// update docs/IDE/Customising/IDE-Options.md, then this file. A test whose comment names an IDE
// defect asserts the defect: it fails once it is fixed.
//
// Run it with ide-test.bat, which gives it a lane; on its own it is skipped.

import assert from "node:assert/strict";
import path from "node:path";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { sleep } from "../../scripts/lib/tb-ide.mjs";
import { clickAt, openFile, waitFor } from "../../scripts/lib/tb-operate.mjs";
import { scenario } from "../addin/scenario.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HOST = path.join(HERE, "..", "addin", "host");
const MAIN = "/AddinHost/Sources/Main.twin";
const ITEM = "Drag And Drop Selection";
const J = JSON.stringify;

// The centre of the ... icon in the EDITOR panel's header.
const ICON_JS = `(() => {
  const i = [...document.querySelectorAll(".ellipsesIcon2")].find((e) => {
    const h = e.parentElement;
    return h && /^EDITOR/.test(h.innerText.trim()) && e.getBoundingClientRect().width > 0;
  });
  if (!i) return null;
  const r = i.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
})()`;

// The open menu's items: text, ticked, centre.
const ITEMS_JS = `(() => {
  const m = document.querySelector("#contextMenu");
  if (!m || !m.getBoundingClientRect().width) return [];
  return [...m.children].filter((e) => e.tagName !== "HR").map((e) => {
    const r = e.getBoundingClientRect();
    return { text: e.innerText.trim(), ticked: !!e.querySelector(".tickIcon"), x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
})()`;

// The option as the IDE holds it, and the code editor's own.
const STATE_JS = `({ option: liveIDEOptions["monaco.dragAndDrop"], editor: editor.getRawOptions().dragAndDrop })`;

scenario("the Drag And Drop Selection option and its menu item (BETA 1048 to 1052)", (lane) => {
  let c;
  const states = [];

  before(async () => {
    c = await lane.open(HOST);
    await openFile(c, MAIN);
  });

  async function openMenu() {
    const icon = await c.evaluate(ICON_JS);
    assert.ok(icon, "no ... icon in the EDITOR panel's header");
    await clickAt(c, icon.x, icon.y);
    const items = await waitFor(c, async () => ((await c.evaluate(ITEMS_JS)).length ? c.evaluate(ITEMS_JS) : null), {
      timeout: 5000,
    });
    assert.ok(items, "the menu did not open");
    return items;
  }
  async function closeMenu() {
    await c.evaluate("try { hideContextMenu() } catch {}");
    await sleep(300);
  }

  test("the option is on by default, and so is the code editor's dragAndDrop", async () => {
    assert.deepEqual(await c.evaluate(STATE_JS), { option: true, editor: true });
  });

  test("the item is the last of the editor's menu, after Show CodeLens Run Procedure, and ticked", async (t) => {
    const items = await openMenu();
    t.diagnostic(J(items.map((i) => `${i.ticked ? "+" : "-"} ${i.text}`)));
    await closeMenu();
    assert.equal(items.at(-1).text, ITEM);
    assert.equal(items.at(-2).text, "Show CodeLens Run Procedure");
    assert.equal(items.at(-1).ticked, true);
  });

  test("clicking the item turns the option off, and the code editor's dragAndDrop with it; clicking it again turns both on", async (t) => {
    for (let i = 0; i < 2; i++) {
      const items = await openMenu();
      const it = items.find((x) => x.text === ITEM);
      states.push({ tickedBefore: it.ticked });
      await clickAt(c, it.x, it.y);
      await sleep(800);
      states.at(-1).after = await c.evaluate(STATE_JS);
      await closeMenu();
    }
    t.diagnostic(J(states));
    assert.deepEqual(states[0].after, { option: false, editor: false });
    assert.deepEqual(states[1].after, { option: true, editor: true });
  });

  test("the item stays ticked while the option is off (an IDE defect)", (t) => {
    // drag-drop-menu-tick-stays: the tick is read from g_CachedProjectSettings, not liveIDEOptions
    t.diagnostic(J(states));
    assert.equal(states[1].tickedBefore, true);
  });
});
