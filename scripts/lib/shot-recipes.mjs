// The shot recipes of shoot_docs.mjs: each makes a shot, {out, setup, take}, whose take brings the
// IDE's page to a state and captures it. A menu, a dialog, a panel with annotations, the Project
// Settings dialog, an icon of the IDE, and the status bar's community links.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"). What needs Node is
// passed to shotRecipes: the runner's own `capture`, which takes the picture and judges it, a
// `report` for the lines a dialog's wait writes, and the Windows user name as a pattern, which
// Project Settings shows in a path and the pictures never do.

import { annotate as annotateOver, LAYER_ID, unannotate } from "../svgshot/annotate.mjs";
import { peOpen, peRightClick, treeIcon } from "./shot-explorer.mjs";
import { grow, snapOut, union } from "./shot-geometry.mjs";
import {
  closeMenus,
  hoverItem,
  menuItems,
  modals,
  inDialog as openedDialog,
  openMenu,
  resetUi,
  TOP,
  dialogStill as untilStill,
} from "./shot-menus.mjs";
import { frames, parkMouse, rectOf } from "./shot-page.mjs";
import { dockedRect, floatPanel, panelSel, unfloatPanel } from "./shot-panels.mjs";
import { waitFor } from "./tb-input.mjs";

/**
 * @typedef {(c: object, name: string, clip: object, options?: object) => Promise<any>} Capture
 *   the runner's capture of `clip` (CSS pixels): shoot_docs.mjs's `capture`, with its options
 *   `away`, `keep`, `solid` and `unsteady`
 */

// The menus carry a 1 px outline outside their border box, so the clip is grown by it, which is
// also what rounds their corners: the outline's corner is what fills the pixel the border's curve
// leaves.
export const OUTLINE = 1;

/**
 * The count of changed settings in Project Settings' footer, an `unsteady` region of every picture
 * that holds the footer (owner): BETA 1033 counts a setting changed as the dialog opens, and what
 * it counts is no matter to the reader.
 */
export const CHANGED_COUNT = { on: { css: ".tbps-changedCount" } };

/** The first element matching `css` that is drawn, as a rectangle. */
export const shownRect = (c, css) =>
  c.evaluate(`(() => {
  const e = [...document.querySelectorAll(${JSON.stringify(css)})].find((x) => x.getBoundingClientRect().width > 0);
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`);

/**
 * The expression that names the user "User" in place of the Windows user name (`pattern`, a
 * regular expression's source), in the page only, in the text and the text boxes of each element
 * `css` selects, or of the top dialog when `css` is null. A path in a dialog can hold the name: the
 * build path a project is staged with, a library registered under the profile folder.
 */
export const userAsUserJs = (pattern, css = null) => `(() => {
  const re = new RegExp(${JSON.stringify(pattern)}, "gi");
  const roots = ${css ? `[...document.querySelectorAll(${JSON.stringify(css)})]` : `[[...document.querySelectorAll(".modalDialogContainer")].pop()]`};
  for (const m of roots) {
    const walk = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) n.nodeValue = n.nodeValue.replace(re, "User");
    for (const i of m.querySelectorAll("input, textarea")) i.value = i.value.replace(re, "User");
  }
})()`;

/**
 * Project > References filters the dialog to the library references and marks their row with a
 * flash for 2.5 s (tbps_applyFilter), whose class stays on the row while it lasts, animations off
 * or not: it is taken off at once.
 */
export async function noFlash(c) {
  // a class that a timer takes off after 2.5 s, and nothing waits on
  await c.evaluate(
    `for (const e of document.querySelectorAll(".tbps-highlight")) e.classList.remove("tbps-highlight")`,
  );
  await frames(c);
}

/** The element matching `css` in the docked panel headed `title`. */
export const inDocked = (title, css) => (c) => dockedRect(c, title, css);

/**
 * The recipes, each taking its pictures with `capture`.
 *
 * @param {{capture: Capture, report?: (c: object, text: string) => void, userPattern?: string | null}} options
 *   `report` gets what a dialog's wait says when it gives up; `userPattern`, the Windows user name
 *   as a regular expression's source, is named "User" in Project Settings (none when null)
 */
export function shotRecipes({ capture, report = () => {}, userPattern = null }) {
  // A menu, as a cut-out: the bar item and its drop-down, and the submenu of an item when one is
  // hovered. `before(c)` brings the IDE to the state the menu is shown in, after every menu is
  // closed, and `after(c)`, when given, takes it out of that state once the menu is closed.
  // `check(c)`, when given, runs with the menu open and fails the picture by throwing. `out` is
  // the picture's path when it is not the Menu pages' folder.
  function menuShot(
    name,
    top,
    item = null,
    { subOnly = false, setup = "no-project", before = null, after = null, check = null, out = null } = {},
  ) {
    return {
      out: out ?? `IDE/Menu/Images/${name}.png`,
      setup,
      async take({ c }) {
        await resetUi(c);
        try {
          if (before) await before(c);
          const drop = await openMenu(c, top, { close: !before });
          const title = await rectOf(c, `#${TOP[top]}`);
          const sub = item ? await hoverItem(c, item) : null;
          if (check) await check(c);
          let area;
          let keep;
          if (subOnly) {
            area = grow(sub, OUTLINE);
            keep = ["#contextMenuSUB"];
          } else {
            const u = sub ? union(union(title, drop), sub) : union(title, drop);
            // the outline is outside the sides and the bottom; the bar is above
            area = { x: u.x - OUTLINE, y: u.y, width: u.width + 2 * OUTLINE, height: u.height + OUTLINE };
            keep = [`#${TOP[top]}`, "#contextMenu", ...(sub ? ["#contextMenuSUB"] : [])];
          }
          return await capture(c, name, snapOut(area), { keep });
        } finally {
          await closeMenus(c);
          if (after) await after(c);
        }
      },
    };
  }

  // dialogStill of shot-menus.mjs, which reports when it gives up.
  const dialogStill = (c, options = {}) => untilStill(c, { report: (text) => report(c, text), ...options });

  // inDialog of shot-menus.mjs, its wait the one above: still for `still` milliseconds.
  const inDialog = (c, { still = 250, ...dialog }, run) =>
    openedDialog(c, { ...dialog, settle: () => dialogStill(c, { ms: still }) }, run);

  // The top dialog's box, opaque (its shadow falls outside), or `clipOf(box)` of it. `annotate`, a
  // shot's list of primitives (svgshot/annotate.mjs), is drawn over the page for the capture and
  // taken off again however that goes; the clip grows to hold what it drew.
  async function dialogShot(c, name, clipOf = (m) => m, annotate = null, { unsteady = null } = {}) {
    await c.evaluate("document.activeElement?.blur?.()");
    await frames(c);
    const box = (await modals(c)).pop();
    if (!box) throw new Error(`no dialog is open for ${name}`);
    let area = await clipOf(box);
    try {
      if (annotate) {
        const { box: drawn } = await annotateOver(c, annotate);
        if (drawn) area = union(area, drawn);
      }
      return await capture(c, name, snapOut(area), { away: () => parkMouse(c), unsteady });
    } finally {
      if (annotate) await unannotate(c);
    }
  }

  // The four community icons at the right of the services and licence badges.
  const linksShot = {
    out: "IDE/Images/Links.png",
    setup: "no-project",
    async take({ c }) {
      await resetUi(c);
      const bar = await rectOf(c, "#rootStatusBar");
      const icons = await rectOf(c, "#findUsOnline");
      if (!bar || !icons) throw new Error("the status bar has no community icons");
      return capture(c, "Links", snapOut({ x: icons.x, y: bar.y, width: icons.width, height: bar.height }), {
        away: () => parkMouse(c),
      });
    },
  };

  // A panel with annotations: the panel (and the menu `open` shows, if any) on a plain ground of
  // the colour of its own body, the annotations drawn over, and the clip as large as they need.
  // Labels sit on the ground at the panel's left; the primitives are those of
  // svgshot/annotate.mjs. With none, it is the panel and its menu on that ground; `away: false`
  // leaves the mouse where `open` put it, for a menu item's hover look.
  function annotatedPanelShot(
    name,
    id,
    size,
    {
      open = null,
      annotate = [],
      setup = "no-project",
      out = `IDE/Images/${name}.png`,
      before = null,
      after = null,
      away = true,
    },
  ) {
    return {
      out,
      setup,
      async take({ c }) {
        await resetUi(c);
        const sel = panelSel(id);
        try {
          const box = await floatPanel(c, id, { ...size, left: 280 });
          if (before) await before(c);
          // the body's colour, as the first of it and its ancestors that is not transparent
          const ground = await c.evaluate(`(() => {
  // the Toolbox has no sectionBody: the panel's own then
  const body = document.querySelector(${JSON.stringify(`${sel} .sectionBody`)}) ?? document.querySelector(${JSON.stringify(sel)});
  for (let e = body; e; e = e.parentElement) {
    const k = getComputedStyle(e).backgroundColor;
    if (!/^rgba\\(.*, 0\\)$/.test(k) && k !== "transparent") return k;
  }
  return null;
})()`);
          if (!ground) throw new Error(`the ${id} panel has no background colour`);
          if (open) await open(c);
          const menu = open ? await rectOf(c, "#contextMenu") : null;
          // an empty submenu leaves a box of a few pixels in the page
          const submenu = open && (await menuItems(c, true)).length ? await rectOf(c, "#contextMenuSUB") : null;
          let area = menu ? union(box, menu) : box;
          if (submenu) area = union(area, submenu);
          try {
            const { box: drawn } = annotate.length ? await annotateOver(c, annotate) : { box: null };
            area = grow(drawn ? union(area, drawn) : area, 8);
            return await capture(c, name, snapOut(area), {
              away: away ? () => parkMouse(c) : null,
              // the menus only when they are open: a closed one leaves its box in the page, 2
              // by 8 pixels and empty, where it last was, which a kept one draws over the panel
              // (a sliver beside packLicenceFiles' Sources row, after 2b32ab8c's menu)
              keep: [sel, ...(menu ? ["#contextMenu"] : []), ...(submenu ? ["#contextMenuSUB"] : []), `#${LAYER_ID}`],
              solid: ground,
            });
          } finally {
            await unannotate(c);
            await closeMenus(c);
          }
        } finally {
          if (after) await after(c);
          await unfloatPanel(c, id);
        }
      },
    };
  }

  // The dialog of Project > Project Settings (or Project > References, which filters it to the
  // library references), picture `out` of it, Cancel to close it. `prepare(c)` chooses a group or
  // scrolls; `clipOf(box, c)` takes a part of the dialog; `unsteady`, capture's. shoot_docs.mjs's
  // settings setups stage the project with the build path the templates have (startSettings), so
  // no row shows a path under the user's folder; one that does names the user "User".
  const settingsShot = (
    out,
    {
      setup = "settings",
      command: id = "tbProject_ShowSettings",
      prepare = null,
      clipOf = (m) => m,
      annotate = null,
      unsteady = null,
    },
  ) => ({
    out,
    setup,
    take: ({ c }) =>
      inDialog(c, { command: id, title: "Project Settings", close: "Cancel", still: 500 }, async () => {
        await noFlash(c);
        if (userPattern) await c.evaluate(userAsUserJs(userPattern));
        if (prepare) await prepare(c);
        // the count's box has no height until the dialog has counted, which can be after it is still
        if (unsteady?.includes(CHANGED_COUNT)) {
          await waitFor(c, () => rectOf(c, CHANGED_COUNT.on.css), { timeout: 5000, interval: 100 });
        }
        return dialogShot(c, out, (m) => clipOf(m, c), annotate, { unsteady });
      }),
  });

  // An icon of the IDE, as the pages show them inline, clipped to its element's box: `find(c)`
  // returns the rectangle.
  const glyphShot = (name, find, { prepare = null, restore = null, away = true } = {}) => ({
    out: `IDE/Images/${name}.png`,
    setup: "glyphs",
    async take({ c }) {
      await resetUi(c);
      try {
        if (prepare) await prepare(c);
        const r = await find(c);
        if (!r) throw new Error(`no element for the ${name} icon`);
        return await capture(c, name, snapOut(r), { away: away ? () => parkMouse(c) : null });
      } finally {
        if (restore) await restore(c);
      }
    },
  });

  // The icon of an entry of the Add submenu (Sources > right click > Add), the mouse left on Add.
  const addMenuIcon = (text) => ({
    find: (c) =>
      c.evaluate(`(() => {
  const row = [...document.querySelectorAll("#contextMenuSUB > .contextMenuItem")].find((e) => e.innerText.trim().startsWith(${JSON.stringify(text)}));
  const e = row?.querySelector(".contextMenuItemIcon");
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
})()`),
    options: {
      away: false,
      async prepare(c) {
        await peOpen(c, "Sources", true);
        await peRightClick(c, "Sources");
        await hoverItem(c, "Add");
      },
      restore: closeMenus,
    },
  });

  const sourcesOpen = (c) => peOpen(c, "Sources", true);

  // The icons of the `glyphs` setup: test/shots/sample open, its Sources folder opened where a
  // picture shows a file's icon.
  const glyphShots = [
    glyphShot("Settings", inDocked("PROJECT EXPLORER", '[title="Project Settings"]')),
    glyphShot("Toggle", inDocked("PROJECT EXPLORER", '[title^="Toggle file view"]')),
    glyphShot("Add", inDocked("PROJECT EXPLORER", '[title="Add..."]')),
    glyphShot("Folder", treeIcon("Sources"), { prepare: sourcesOpen }),
    glyphShot("File-Green", treeIcon("CHANGELOG.md"), { prepare: sourcesOpen }),
    glyphShot("tB-Green", treeIcon("frmMain.tbform"), { prepare: sourcesOpen }),
    glyphShot("tB-Red", treeIcon("MainModule.twin"), { prepare: sourcesOpen }),
    glyphShot("tB-Blue", addMenuIcon("Add Module (.BAS)").find, addMenuIcon("Add Module (.BAS)").options),
    glyphShot("tB-Orange", addMenuIcon("Add Class (.CLS)").find, addMenuIcon("Add Class (.CLS)").options),
    glyphShot("DebugConsole_AutoScroll", inDocked("DEBUG CONSOLE", '[title="Auto Scroll"]')),
    glyphShot("DebugConsole_Clear", inDocked("DEBUG CONSOLE", '[title="Clear Debug Console"]')),
    glyphShot("DebugConsole_Options", inDocked("DEBUG CONSOLE", ".ellipsesIcon2")),
    glyphShot("DebugConsole_Input", inDocked("DEBUG CONSOLE", ".debugConsoleEntryMarker")),
    glyphShot("Clear", (c) => shownRect(c, `${panelSel("WATCHES")} [title="Clear Watches"]`), {
      async prepare(c) {
        await floatPanel(c, "WATCHES", { width: 300, height: 76 });
      },
      restore: (c) => unfloatPanel(c, "WATCHES"),
    }),
  ];

  return {
    menuShot,
    dialogStill,
    inDialog,
    dialogShot,
    linksShot,
    annotatedPanelShot,
    settingsShot,
    glyphShot,
    glyphShots,
  };
}
