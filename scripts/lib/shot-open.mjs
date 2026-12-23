// The IDE's page brought to the state a setup's shots start from, once its project (or none) is
// open, for shoot_docs.mjs: the page's settings put to their defaults, the dark theme, the page's
// size, and the pointer out of the way. Opening the project is the caller's: it is a matter of
// the IDE's process, not of its page.
//
// Usable outside Node (WIP.Screenshots.md, "Modules usable outside Node"). Each function returns
// what differed from the defaults (PAGE_DEFAULTS_JS), for the caller to report.

import { closeModal, waitModal } from "./shot-menus.mjs";
import { frames, parkMouse } from "./shot-page.mjs";
import { ensureTheme, fixPageSize } from "./shot-theme.mjs";
import { openFile } from "./tb-editor.mjs";

// Keeps the user's machine out of the pictures, in the IDE's page only. The IDE
// is started with IDE_FLAGS, so it saves no setting and adds nothing to the
// recent list, now or when it ends; the one call that touches the list and is
// not guarded, RemoveRecentsList, is replaced by a call that does nothing. Then
// the IDE's options go back to their defaults, the saved panel layouts and
// keyboard groups go, the panel features are all allowed, and the recent lists
// are the tool's own. The title bar shows the window maximized, as the host tells the page
// when it maximizes the window (the window itself is left alone: maximizing it would have the
// IDE save its place in the registry). The language is left as the IDE runs it, and so are
// the options the schema does not list. Evaluates to what differed from the defaults, as JSON.
// The host object is wrapped once a page: a second setup in a shared IDE (shoot_docs's default) runs this
// again, and the rest of it then puts back what the setup before it changed.
export const PAGE_DEFAULTS_JS = `(() => {
  window.__shotBlocked = new Set(["RemoveRecentsList"]);
  // The New / Open Project dialog remembers the section it was left on as the setting
  // NEWFRONTPAGE, which is never read or saved here. Its recent lists, twinBASIC's and VB6's,
  // are answered by the defaults hook (scripts/lib/tb-defaults.mjs), the outer wrapper of the
  // host object, from __tbRecents (setRecents) and __tbVb6Recents, before this proxy sees a
  // call. A native picker a shot goes through is answered from __shotAnswers.
  window.__tbRecents = "";
  window.__tbVb6Recents = "";
  window.__shotAnswers = {};
  const FRONT_PAGE = "NEWFRONTPAGE";
  if (!window.__shotProxied) {
    window.__shotProxied = true;
    hostAppObject = new Proxy(hostAppObject, {
      get(target, key) {
        if (window.__shotBlocked.has(key)) return async () => undefined;
        if (Object.hasOwn(window.__shotAnswers, key)) return async () => window.__shotAnswers[key];
        const member = Reflect.get(target, key);
        if (key === "GetIDESetting" || key === "SaveIDESetting") {
          return (...a) => (String(a[0]) === FRONT_PAGE ? Promise.resolve("") : member(...a));
        }
        return member;
      },
    });
  }
  const differed = [];
  for (const o of ideOptionsSchema) {
    const now = JSON.stringify(liveIDEOptions[o.name]);
    if (now !== JSON.stringify(o.default)) differed.push(o.name + " was " + now);
    if (o.default === undefined) delete liveIDEOptions[o.name];
    else liveIDEOptions[o.name] = structuredClone(o.default);
  }
  differed.push(...Object.keys(liveIDEOptions2).filter((k) => k !== "projectExplorerFileMode").map((k) => "panel option " + k));
  liveIDEOptions2 = {};
  syncDockPanelOptions();
  if (Object.keys(customPanelLayouts).length) differed.push("custom panel layouts " + Object.keys(customPanelLayouts).join(","));
  if (activePanelLayoutName !== "<DEFAULT>") differed.push("active panel layout " + JSON.stringify(activePanelLayoutName));
  if (Object.keys(customKeyboardShortcutGroups).length) differed.push("keyboard groups " + Object.keys(customKeyboardShortcutGroups).join(","));
  if (activeKeyboardShortcutGroupNames !== "") differed.push("active keyboard groups " + JSON.stringify(activeKeyboardShortcutGroupNames));
  customPanelLayouts = {};
  activePanelLayoutName = "<DEFAULT>";
  customKeyboardShortcutGroups = {};
  activeKeyboardShortcutGroupNames = "";
  window.HostGetRecentsList = (e) => {
    e.classList.add("frontPageListViewLIST");
    listviewFromArray(e, [], () => {});
  };
  if (!rootMenuMaximize?.classList.contains("isMaximized")) differed.push("the window was not maximized");
  cefWindowChangeNotification("WINDOW-MAXIMIZED");
  changedIdeOptions();
  return JSON.stringify(differed);
})()`;

/**
 * The page's settings put to their defaults (PAGE_DEFAULTS_JS).
 *
 * @returns {Promise<string[]>} what differed from them
 */
export const pageDefaults = async (c) => JSON.parse(await c.evaluate(PAGE_DEFAULTS_JS));

/**
 * A project open, with `file` (a path in the project, as `/Project/Sources/Module.twin`) shown
 * at its first line: the page's defaults, the dark theme and the page's size.
 *
 * @returns {Promise<{defaults: string[]}>}
 */
export async function prepareProjectPage(c, file) {
  await openFile(c, file, { line: 1, column: 1 });
  const defaults = await pageDefaults(c);
  await ensureTheme(c, "dark");
  await fixPageSize(c);
  return { defaults };
}

/**
 * The IDE started with no project: its splash, then the New / Open Project dialog it starts with,
 * closed. Nothing the page shows changes in the 3 s after the dialog does, and the page's
 * defaults, once set, stay set (BETA 1063).
 *
 * @returns {Promise<{defaults: string[]}>}
 */
export async function prepareNoProjectPage(c) {
  await fixPageSize(c);
  if (!(await waitModal(c, "New / Open", { timeout: 60000 }))) throw new Error("the IDE showed no New / Open dialog");
  const defaults = await pageDefaults(c);
  await closeModal(c, "Cancel");
  await ensureTheme(c, "dark");
  await parkMouse(c);
  await frames(c);
  return { defaults };
}

/**
 * A project open with no file shown, as test/shots/sample is: the page's defaults, the Project
 * Explorer in its file view whatever the IDE saved (in the page only), the dark theme, the page's
 * size and the pointer parked.
 *
 * @returns {Promise<{defaults: string[]}>}
 */
export async function prepareSamplePage(c) {
  const defaults = await pageDefaults(c);
  await c.evaluate("switchToProjectExplorerFileMode()");
  await ensureTheme(c, "dark");
  await fixPageSize(c);
  await parkMouse(c);
  return { defaults };
}
