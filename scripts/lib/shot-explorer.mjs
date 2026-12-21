// The Project Explorer's tree read and operated with the mouse, for shoot_docs.mjs.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"): `c` is a connection to
// the page, with evaluate and send.

import { menuOpened } from "./shot-menus.mjs";
import { frames } from "./shot-page.mjs";
import { panelSel } from "./shot-panels.mjs";
import { clickAt, rightClickAt, waitFor } from "./tb-input.mjs";

const PE = panelSel("PROJECT EXPLORER");

// A row of the Project Explorer's tree, floating or docked: its box, its name's box, its
// expander's box and whether it is open. With `after`, the first row named `text` below the
// row named `after` (a package's Miscellaneous, not the project's).
export const PE_SCOPE = `(document.querySelector(${JSON.stringify(PE)}) ||
  [...document.querySelectorAll(".sectionHeaderInner")].find((e) => e.textContent === "PROJECT EXPLORER")?.closest(".toolWindowContainer"))`;
export const peNode = (c, text, after = null) =>
  c.evaluate(`(() => {
  const rows = [...${PE_SCOPE}.querySelectorAll(".itemNode")];
  const from = ${JSON.stringify(after)} === null ? 0 : rows.findIndex((e) => e.textContent.trim() === ${JSON.stringify(after)}) + 1;
  const n = from > 0 || ${JSON.stringify(after)} === null ? rows.slice(from).find((e) => e.textContent.trim() === ${JSON.stringify(text)}) : null;
  if (!n) return null;
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
  const icon = n.parentElement.querySelector(".treeNodeIcon");
  return { row: box(n.parentElement), name: box(n), icon: icon && box(icon), open: !!icon && icon.className.includes("iconCollapse") };
})()`);

export async function peFind(c, text, after = null) {
  const n = await peNode(c, text, after);
  if (!n) throw new Error(`the Project Explorer has no row "${text}"${after ? ` below "${after}"` : ""}`);
  return n;
}

// Opens or closes a folder of the tree with a real click on its expander, and waits for
// the tree to show it. The row has to be in the panel's view: the click lands on what is
// drawn there. `after` as peNode takes it.
export async function peOpen(c, text, want, after = null) {
  // the row is there once the tree has drawn
  const n = await waitFor(c, () => peNode(c, text, after).catch(() => null), { timeout: 5000, interval: 50 });
  if (!n) throw new Error(`the Project Explorer has no row "${text}"`);
  if (n.open === want) return;
  await clickAt(c, n.icon.x + n.icon.width / 2, n.icon.y + n.icon.height / 2);
  if (!(await waitFor(c, async () => (await peFind(c, text, after)).open === want, { timeout: 3000, interval: 50 }))) {
    throw new Error(`the click on the expander of "${text}" did not ${want ? "open" : "close"} it`);
  }
  await frames(c);
}

// Whether the Project Explorer is shown, docked or floating.
const PE_SHOWN = `(() => { const s = ${PE_SCOPE}; return !!s && s.getBoundingClientRect().width > 0; })()`;

// The folders the Project Explorer shows, top to bottom: each row with an expander, its name,
// which of the rows of that name it is, and whether it is open. Null when the panel is not shown.
const FOLDER_ROWS = `(() => {
  if (!${PE_SHOWN}) return null;
  const scope = ${PE_SCOPE};
  const seen = {};
  return [...scope.querySelectorAll(".itemNode")].flatMap((n) => {
    const text = n.textContent.trim();
    const nth = (seen[text] = (seen[text] ?? -1) + 1);
    const icon = n.parentElement.querySelector(".treeNodeIcon");
    return icon ? [{ text, nth, open: icon.className.includes("iconCollapse") }] : [];
  });
})()`;
export const peFolderStates = (c) => c.evaluate(FOLDER_ROWS);

// The folders as `peFolderStates` reads them, each opened or closed again with a click on its
// expander, top to bottom: a folder opened again shows the rows below it that the list holds.
// Nothing when the panel is not shown now: its folders show in no picture until a shot shows
// it, and such a shot sets the folders it shows (the panel was gone after sample6's dark pass).
export async function peFolderStatesBack(c, folders) {
  if (!folders || !(await c.evaluate(PE_SHOWN))) return;
  for (const f of folders) {
    const where = `(() => {
  const n = [...${PE_SCOPE}.querySelectorAll(".itemNode")].filter((e) => e.textContent.trim() === ${JSON.stringify(f.text)})[${f.nth}];
  const icon = n?.parentElement.querySelector(".treeNodeIcon");
  if (!icon) return null;
  icon.scrollIntoView({ block: "nearest" });
  const r = icon.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height, open: icon.className.includes("iconCollapse") };
})()`;
    const n = await waitFor(c, () => c.evaluate(where), { timeout: 5000, interval: 50 });
    if (!n) throw new Error(`the Project Explorer has no folder "${f.text}" (${f.nth + 1}) to put back`);
    if (n.open === f.open) continue;
    await clickAt(c, n.x + n.width / 2, n.y + n.height / 2);
    if (!(await waitFor(c, async () => (await c.evaluate(where))?.open === f.open, { timeout: 3000, interval: 50 }))) {
      throw new Error(`the click on the expander of "${f.text}" did not ${f.open ? "open" : "close"} it`);
    }
  }
  await frames(c);
}

// Right click on a row of the Project Explorer, on the middle of its name or, `atEnd`, on
// its last letters: its menu opens at the pointer.
export async function peRightClick(c, text, { atEnd = false } = {}) {
  const n = await peFind(c, text);
  const x = atEnd ? n.name.x + n.name.width - 6 : n.name.x + n.name.width / 2;
  const y = n.name.y + n.name.height / 2;
  await rightClickAt(c, x, y);
  if (!(await menuOpened(c))) throw new Error(`the context menu of "${text}" did not open`);
}

// The icon in front of a Project Explorer row.
export const treeIcon = (text) => (c) =>
  c.evaluate(`(() => {
  const n = [...document.querySelectorAll(".itemNode")].find((e) => e.textContent.trim() === ${JSON.stringify(text)});
  const e = n?.previousElementSibling;
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);
