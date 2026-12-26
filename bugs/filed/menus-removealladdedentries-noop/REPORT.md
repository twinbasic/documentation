Filed as [twinbasic/twinbasic#2633](https://github.com/twinbasic/twinbasic/issues/2633).

## Menus.RemoveAllAddedEntries removes nothing

**Describe the bug**
`Host.Menus.RemoveAllAddedEntries` is declared to remove the entries the calling add-in has added. It removes none: the page's store of the add-in's entries (`g_ExtensibilityMenus`) is the same before and after the call, the entries still show in their menus, and the add-in's own menus stay on the menu bar. `Menu.RemoveAllAddedEntries` on one menu, such as **FileMenu**, does remove that menu's entries. It was observed in an IDE started with an `APPDATA` of its own, with a probe add-in (`test/addin/probes/menus`) loaded into a copy of the install.

**To Reproduce**
Steps to reproduce the behavior:
1. An add-in that adds an entry to `Host.Menus.FileMenu`, one to `Host.Menus.ProjectExplorerFileViewContextMenu`, and a menu with `Host.Menus.AddCustom`.
2. Call `Host.Menus.RemoveAllAddedEntries`.
3. Open the **File** menu, and right-click a file in the Project Explorer. Both entries are still there, and so is the custom menu.

**Expected behavior**
Every entry and menu the add-in added is gone, as after `Menu.RemoveAllAddedEntries` on each of its menus.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1045

**Additional context**
The page has a handler for one menu's removal (`removeAllMenuChildren`) and none for all of an add-in's; whatever the compiler sends for `Menus.RemoveAllAddedEntries` changes nothing in the page.

Severity: low. An add-in can remove its entries one menu at a time.

<!-- Reproducer: bugs/menus-removealladdedentries-noop/ (mode lane: asserted by `addin-test.bat --only menus` (test/addin/menus.test.mjs), the test "Menus.RemoveAllAddedEntries changes nothing: the entries and the custom menus stay", which passes on BETA 1045). No project and no zip: the lane's probe add-in is test/addin/probes/menus. docs/Reference/Built-In/tbIDE/Menus.md carries a NOTE (BETA 1045) for it under "RemoveAllAddedEntries"; when a fixed build is released, the NOTE goes and the lane's test asserts the fixed behaviour. Found 2026-11-22 in the update of the docs to BETA 1045. -->
