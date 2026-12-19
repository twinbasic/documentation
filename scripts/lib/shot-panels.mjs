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

// The IDE flashes a panel it shows (its flashDiv): a class for a second, whose animation
// the quiet style sheet turns off. The panel is laid out at its size once the class has
// gone and two frames are drawn.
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
  const flashing = () =>
    c.evaluate(`!!document.querySelector(${JSON.stringify(`${sel}.flashElement, ${sel} .flashElement`)})`);
  if (!(await waitFor(c, async () => !(await flashing()), { timeout: 5000, interval: 50 }))) {
    throw new Error(`the ${id} panel never stopped flashing`);
  }
  await frames(c);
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
