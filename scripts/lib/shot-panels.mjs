// The IDE's panels as floating windows, for shoot_docs.mjs: shown, sized and hidden again.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"): `c` is a connection to
// the page, with evaluate and send.

import { command } from "./shot-menus.mjs";
import { frames, rectOf } from "./shot-page.mjs";
import { waitFor } from "./tb-input.mjs";

// A panel shows as a floating window when it is not in the layout, as View > <panel> does
// it. A docked one is hidden first so that it floats too: the picture is then the panel
// on its own, with its border, whatever the layout. Floating panels are 300 by 500 until
// sized, and the one just shown flashes for a second.
export const panelSel = (id) => `.floatingPanel[id="${id}"]`;
const PANEL_COMMANDS = {
  "PROJECT EXPLORER": "ProjectExplorer",
  "OPEN EDITORS": "OpenEditors",
  HISTORY: "History",
  OUTLINE: "Outline",
  VARIABLES: "Variables",
  WATCHES: "Watches",
  "DEBUG CONSOLE": "DebugConsole",
  "CALL STACK": "CallStack",
  TOOLBOX: "Toolbox",
  PROBLEMS: "Problems",
  "PACKAGE PUBLISHING": "PackagePublishing",
  PROPERTIES: "Properties",
};

// "Show" or "Hide". The Memory pane has no command of its own: its View entry runs showToolWindow.
export function panelCommand(c, id, what) {
  if (id === "MEMORY 1") {
    return c.evaluate(
      what === "Show"
        ? "showToolWindow(hexEditorPanel)"
        : "closePanelBySectionHeader(hexEditorPanel._this.sectionHeader)",
    );
  }
  return command(c, `tb${PANEL_COMMANDS[id]}_${what}Panel`);
}

// The IDE flashes a panel it shows (its flashDiv): a class that a timer takes off after a second,
// and whose animation the quiet style sheet turns off. Nothing else waits on the class, so it is
// taken off here at once; the timer then finds it gone. `el` is the panel's element, as an
// expression in the page.
export async function endFlash(c, el) {
  await c.evaluate(`(() => {
  const p = ${el};
  for (const e of p ? [p, ...p.querySelectorAll(".flashElement")] : []) e.classList.remove("flashElement");
})()`);
  await frames(c);
}

// Takes a panel out of the layout if it is docked there.
export async function undock(c, id) {
  const docked = () => c.evaluate(`isPanelIdDocked(${JSON.stringify(id)})`);
  if (!(await docked())) return;
  await panelCommand(c, id, "Hide");
  if (!(await waitFor(c, async () => !(await docked()), { timeout: 5000, interval: 50 }))) {
    throw new Error(`the ${id} panel would not leave the layout`);
  }
}

export async function floatPanel(c, id, { width, height, left = 140, top = 120 }) {
  await undock(c, id);
  await panelCommand(c, id, "Show");
  const sel = panelSel(id);
  if (!(await waitFor(c, () => rectOf(c, sel), { timeout: 5000, interval: 50 }))) {
    throw new Error(`the ${id} panel did not appear`);
  }
  await c.evaluate(`(() => {
  const p = document.querySelector(${JSON.stringify(sel)});
  Object.assign(p.style, { left: "${left}px", top: "${top}px", width: "${width}px", height: "${height}px" });
})()`);
  await endFlash(c, `document.querySelector(${JSON.stringify(sel)})`);
  return rectOf(c, sel);
}

export async function unfloatPanel(c, id) {
  const sel = panelSel(id);
  if (await rectOf(c, sel)) {
    await panelCommand(c, id, "Hide");
    await waitFor(c, async () => !(await rectOf(c, sel)), { timeout: 5000, interval: 50 });
  }
  await frames(c);
}

// The window's own layout, the default one, as Window > Panel Layouts > Default sets it (in
// the page: the layout's name is saved through a call that does nothing).
export async function defaultLayout(c) {
  await command(c, "tbPanels_SetActiveLayoutDefault");
  if (!(await waitFor(c, () => c.evaluate(`isPanelIdDocked("TOOLBOX")`), { timeout: 5000, interval: 50 }))) {
    throw new Error("the default layout did not dock the Toolbox");
  }
  await frames(c);
}

// The box of the element `css` matches in the docked panel headed `title`, or the panel's.
export const dockedRect = (c, title, css = null) =>
  c.evaluate(`(() => {
  const h = [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === ${JSON.stringify(title)});
  const p = h?.closest(".toolWindowContainer");
  const e = p && ${css === null ? "p" : `p.querySelector(${JSON.stringify(css)})`};
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);

// The toolbar: the first ancestor of the Preview button that spans the window.
export async function toolbarRect(c) {
  const bar = await c.evaluate(`(() => {
  let e = document.getElementById("toolbarPreviewBtn");
  while (e && e.getBoundingClientRect().width < innerWidth - 2) e = e.parentElement;
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);
  if (!bar || bar.height > 60) throw new Error(`no toolbar found: ${JSON.stringify(bar)}`);
  return bar;
}
