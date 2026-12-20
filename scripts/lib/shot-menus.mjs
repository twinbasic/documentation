// Operating the IDE's own menus and dialogs, with real input: opening a menu and its submenus,
// waiting for a dialog and for it to be still, closing what is open.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"): `c` is a connection to
// the page, with evaluate and send.

import { frames, mouseMove, parkMouse, rectOf } from "./shot-page.mjs";
import { clickAt, pressKey, waitFor } from "./tb-input.mjs";

export const TOP = {
  File: "rootMenuFile",
  Edit: "rootMenuEdit",
  View: "rootMenuView",
  Project: "rootMenuProject",
  Format: "rootMenuFormat",
  Debug: "rootMenuDebug",
  Run: "rootMenuRun",
  Tools: "rootMenuTools",
  "Add-Ins": "rootMenuAddins",
  Window: "rootMenuWindows",
  Help: "rootMenuHelp",
};

// Items of the open drop-down (or of its submenu): text, rectangle.
export const menuItems = (c, sub = false) =>
  c.evaluate(`(() => [...document.querySelectorAll(${JSON.stringify(sub ? "#contextMenuSUB > *" : "#contextMenu > *")})].map((e) => {
    const r = e.getBoundingClientRect();
    return { tag: e.tagName, text: e.innerText.trim(), x: r.x, y: r.y, width: r.width, height: r.height };
  }))()`);

export async function closeMenus(c) {
  if (await rectOf(c, "#contextMenu")) {
    await pressKey(c, "Escape");
    // a closed menu leaves its box in the page, 2 by 8 pixels and empty: the menu is
    // closed once it holds no item
    await waitFor(c, async () => (await menuItems(c)).length === 0, { timeout: 2000, interval: 50 });
  }
  await parkMouse(c);
  await frames(c);
}

// Waits for a menu to open (the box a closed one leaves holds no item), and for it to be
// drawn; false when none opened.
export async function menuOpened(c) {
  if (!(await waitFor(c, async () => (await menuItems(c)).length > 0, { timeout: 5000, interval: 50 }))) return false;
  await frames(c);
  return true;
}

// Opens a top-level menu with a real press on its title (the IDE opens on mousedown). With
// `close: false` the Escape that closeMenus may press is left out, for a state Escape would
// undo (a selection in the designer); the caller has closed every menu.
export async function openMenu(c, name, { close = true } = {}) {
  if (close) await closeMenus(c);
  const r = await rectOf(c, `#${TOP[name]}`);
  if (!r) throw new Error(`there is no ${name} menu`);
  await clickAt(c, r.x + r.width / 2, r.y + r.height / 2);
  if (!(await menuOpened(c))) throw new Error(`the ${name} menu did not open`);
  return rectOf(c, "#contextMenu");
}

// Moves the mouse onto an item of the open drop-down and waits until its submenu
// is showing: the IDE opens it 500 ms after the hover, and until its items are in,
// #contextMenuSUB is an empty box. Returns the submenu's rectangle.
export async function hoverItem(c, text) {
  const items = await menuItems(c);
  const it = items.find((i) => i.text === text || i.text.startsWith(text));
  if (!it) throw new Error(`no menu item "${text}" in ${JSON.stringify(items.map((i) => i.text))}`);
  await mouseMove(c, it.x + 8, it.y + it.height / 2);
  await mouseMove(c, it.x + it.width / 2, it.y + it.height / 2);
  const sub = await waitFor(
    c,
    async () => {
      const n = await c.evaluate(`document.querySelectorAll("#contextMenuSUB > .contextMenuItem").length`);
      return n > 0 ? rectOf(c, "#contextMenuSUB") : null;
    },
    { timeout: 4000, interval: 100 },
  );
  if (!sub) {
    const seen = await c.evaluate(`(() => {
  const m = document.getElementById("contextMenuSUB");
  return {
    submenu: m ? [...m.children].map((e) => e.className + ": " + e.innerText.trim()).slice(0, 8) : null,
    selected: typeof fs === "undefined" ? null : (fs.tree?.selectedItem?.name ?? null),
  };
})()`);
    throw new Error(`the submenu of "${text}" did not open: ${JSON.stringify(seen)}`);
  }
  await frames(c);
  return sub;
}

// Every modal dialog showing, top one last.
export const modals = (c) =>
  c.evaluate(`(() => [...document.querySelectorAll(".modalDialogContainer")].map((m) => {
    const r = m.getBoundingClientRect();
    const bar = m.querySelector(".modalTitleBar");
    return { title: bar ? bar.innerText.trim() : "", x: r.x, y: r.y, width: r.width, height: r.height };
  }).filter((m) => m.width && m.height))()`);

// Runs an IDE command as the menu does.
export const command = (c, id) => c.evaluate(`executeIdeCommand(${JSON.stringify(id)})`);

// Waits for a modal whose title contains `title`; returns its rectangle.
export const waitModal = (c, title, { timeout = 10000 } = {}) =>
  waitFor(c, async () => (await modals(c)).filter((m) => m.title.includes(title)).pop() ?? null, {
    timeout,
    interval: 150,
  });

// A real click on the smallest element of the top modal whose text is `text`
// (and that matches `selector`).
export async function clickInModal(c, text, selector = "*") {
  const p = await c.evaluate(`(() => {
    const ms = [...document.querySelectorAll(".modalDialogContainer")].filter((m) => m.getBoundingClientRect().width);
    const m = ms[ms.length - 1];
    if (!m) return null;
    const area = (e) => e.getBoundingClientRect().width * e.getBoundingClientRect().height;
    const e = [...m.querySelectorAll(${JSON.stringify(selector)})]
      .filter((e) => e.textContent.trim() === ${JSON.stringify(text)} && e.getBoundingClientRect().width)
      .sort((a, b) => area(a) - area(b))[0];
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
  if (!p) throw new Error(`nothing in the top dialog reads "${text}"`);
  await clickAt(c, p.x, p.y);
}

// Closes the top modal with a real click on a button.
export async function closeModal(c, caption) {
  const before = (await modals(c)).length;
  if (!before) return;
  await clickInModal(c, caption, ".msgBoxButton");
  if (!(await waitFor(c, async () => (await modals(c)).length < before, { timeout: 5000, interval: 100 }))) {
    throw new Error(`the dialog did not close on "${caption}"`);
  }
  await frames(c);
}

// Nothing open: no menu, no dialog, the mouse out of the way.
export async function resetUi(c) {
  await closeMenus(c);
  for (let n = (await modals(c)).length; n > 0; n--) {
    await pressKey(c, "Escape");
    await waitFor(c, async () => (await modals(c)).length < n, { timeout: 2000, interval: 50 });
  }
  await parkMouse(c);
}

// The dialog on top, as an expression for the page.
export const TOP_MODAL = `[...document.querySelectorAll(".modalDialogContainer")].filter((m) => m.getBoundingClientRect().width).pop()`;

// Waits until nothing in the top dialog has changed for `ms` milliseconds, its images are
// decoded and the page's fonts loaded, and two frames are drawn: a dialog that fills itself
// in (Project Settings asks the compiler for its lists) is then done. Tells `report` when the
// dialog was still changing after `timeout`, and goes on. `root`, an expression for another
// element, waits for that one instead, and `what` names it.
export async function dialogStill(
  c,
  { ms = 250, timeout = 5000, root = TOP_MODAL, what = null, report = () => {} } = {},
) {
  const r = await c.evaluate(
    `(async () => {
  const root = ${root};
  if (!root) return "gone";
  const r = await new Promise((done) => {
    let quiet;
    const finish = (v) => { obs.disconnect(); clearTimeout(quiet); clearTimeout(cap); done(v); };
    const obs = new MutationObserver(() => { clearTimeout(quiet); quiet = setTimeout(() => finish("still"), ${ms}); });
    obs.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
    quiet = setTimeout(() => finish("still"), ${ms});
    const cap = setTimeout(() => finish("moving"), ${timeout});
  });
  await document.fonts.ready;
  await Promise.all([...root.querySelectorAll("img")].map((i) => i.decode().catch(() => {})));
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  return r;
})()`,
    { awaitPromise: true, timeout: timeout + 10000 },
  );
  if (r === "moving")
    report(`the ${what ?? (root === TOP_MODAL ? "dialog" : "designer")} was still changing after ${timeout / 1000} s`);
}

// Opens a dialog by its command and waits until its title is in and `settle(c)` is done, which is
// dialogStill unless the caller has a wait of its own; `run` takes the picture, and the dialog
// is closed with `close` however that goes.
export async function inDialog(c, { command: id, title, close, timeout = 10000, settle = dialogStill }, run) {
  await resetUi(c);
  await command(c, id);
  if (!(await waitModal(c, title, { timeout }))) throw new Error(`the dialog "${title}" did not open`);
  await settle(c);
  try {
    return await run();
  } finally {
    await closeModal(c, close).catch(async () => {
      const n = (await modals(c)).length;
      await pressKey(c, "Escape");
      await waitFor(c, async () => (await modals(c)).length < n, { timeout: 2000, interval: 50 });
    });
  }
}
