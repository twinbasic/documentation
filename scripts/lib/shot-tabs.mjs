// The tabs of the IDE's editor read, and closed with the mouse, for shoot_docs.mjs.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"): `c` is a connection to
// the page, with evaluate and send.

import { closeModal, modals, TOP_MODAL } from "./shot-menus.mjs";
import { parkMouse } from "./shot-page.mjs";
import { clickAt, waitFor } from "./tb-input.mjs";

// The tabs of the editor, left to right: name and the boxes of the tab and its close icon. A tab
// whose file is loading or being saved shows a spinner in place of its close icon (the IDE gives
// the button the class progressSpinnerIcon, and its close icon's classes back once done): its
// `close` is null then. A module just added is such a tab for a moment.
export const editorTabs = (c) =>
  c.evaluate(`(() => [...document.querySelectorAll(".tabItem")].map((t) => {
    const box = (e) => e && (({ x, y, width, height }) => ({ x, y, width, height }))(e.getBoundingClientRect());
    return { name: t.querySelector(".tabItemText").textContent.trim(), tab: box(t), close: box(t.querySelector(".tabItemIconRight")) };
  }).filter((t) => t.tab.width))()`);

// Waits, in the page, for the tab named `name` to show its close icon: a MutationObserver on the
// tab bar settles the moment the IDE gives the button its classes back, whether a load or a save
// cleared the spinner. True once it shows it, or the tab is gone; false after `ms`.
const tabCloseIcon = (c, name, ms = 5000) =>
  c.evaluate(
    `new Promise((resolve) => {
  const tab = [...document.querySelectorAll(".tabItem")].find((t) => t.getBoundingClientRect().width && t.querySelector(".tabItemText")?.textContent.trim() === ${JSON.stringify(name)});
  const ready = () => !tab || !tab.isConnected || !!tab.querySelector(".tabItemIconRight");
  if (ready()) return resolve(true);
  const done = (value) => { obs.disconnect(); clearTimeout(timer); resolve(value); };
  const obs = new MutationObserver(() => { if (ready()) done(true); });
  obs.observe(tab.parentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  const timer = setTimeout(() => done(false), ${ms});
})`,
    { awaitPromise: true, timeout: ms + 5000 },
  );

// Closes the tabs whose names are not in `keep`, each with a real click on its close icon
// (a tab that is closed any other way is not in the Tabs List's Recently Closed). With
// `discard`, a tab that asks whether to save its changes is closed with Discard Changes: the
// changes are the page's own (after the Format menu's pictures the designer has marked
// frmControls changed, though no control has moved), and nothing is saved either way.
// The pointer is parked after a click (parkMouse): left on the tab bar, it is under the next tab
// to open there, which takes it for the pointer entering and shows its tooltip 1.5 s later in
// whatever picture is then being taken (main.js, BETA 1063: the tab's onmouseenter, setTooltip).
export async function closeTabs(c, keep = [], { discard = false } = {}) {
  let clicked = false;
  for (let n = 0; n < 20; n++) {
    const tabs = await editorTabs(c);
    const t = tabs.find((x) => !keep.includes(x.name));
    if (!t) {
      if (clicked) await parkMouse(c);
      return;
    }
    // a tab still loading or saving has no close icon yet: the tabs are read again once it has
    if (!t.close) {
      if (!(await tabCloseIcon(c, t.name)))
        throw new Error(`the tab ${t.name} showed no close icon in 5 s (still loading or saving)`);
      continue;
    }
    await clickAt(c, t.close.x + t.close.width / 2, t.close.y + t.close.height / 2);
    clicked = true;
    const closed = async () => (await editorTabs(c)).length < tabs.length;
    const asked = async () => (await modals(c)).some((m) => m.title === "twinBASIC");
    await waitFor(c, async () => (await closed()) || (discard && (await asked())), { timeout: 3000, interval: 50 });
    if (discard && !(await closed()) && (await asked())) {
      await closeModal(c, "Discard Changes");
      await waitFor(c, closed, { timeout: 3000, interval: 50 });
    }
  }
  const left = (await editorTabs(c)).map((t) => t.name);
  const asked = await c.evaluate(`${TOP_MODAL}?.innerText.replace(/\\s+/g, " ") ?? ""`);
  throw new Error(`the editor's tabs would not close: ${left.join(", ")}${asked ? `; a dialog: ${asked}` : ""}`);
}
