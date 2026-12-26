Filed as [twinbasic/twinbasic#2634](https://github.com/twinbasic/twinbasic/issues/2634).

## Menu.ShowPopup on one of the IDE's own menus shows nothing

**Describe the bug**
`Menu.ShowPopup(ClientX, ClientY)` shows a menu at a point of the IDE's window. On a menu made with `Menus.AddCustom(..., False)` it does, with its top-left exactly at the point. On one of the IDE's own menus, such as `Host.Menus.ProjectExplorerFileViewContextMenu` or `Host.Menus.FileMenu`, nothing opens, whether it is called from a tool window's click handler or a toolbar button's, and no entry's `BeforeShow` fires. It was observed in an IDE started with an `APPDATA` of its own, with a probe add-in (`test/addin/probes/menus`) loaded into a copy of the install.

**To Reproduce**
Steps to reproduce the behavior:
1. An add-in that adds an entry to `Host.Menus.FileMenu`, and a tool window with a `click` listener that calls `Host.Menus.FileMenu.ShowPopup e.clientX, e.clientY`.
2. Click in the tool window. Nothing opens.
3. Control: a `Host.Menus.AddCustom("Popup", False)` menu with an entry, shown the same way, opens at the pointer.

**Expected behavior**
The menu opens at the point, with the add-in's entries at least, or the declaration says that `ShowPopup` is for a custom menu only.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1045

**Additional context**
The declaration's comment on `AddCustom` suggests an invisible custom menu for `ShowPopup`; nothing says a named menu is refused.

Severity: low.

<!-- Reproducer: bugs/showpopup-named-menu-nothing/ (mode lane: asserted by `addin-test.bat --only menus` (test/addin/menus.test.mjs), the test "ShowPopup: a custom menu opens with its top-left at the point given; a named menu shows nothing", which passes on BETA 1045). No project and no zip: the lane's probe add-in is test/addin/probes/menus. docs/Reference/Built-In/tbIDE/Menu.md carries a NOTE (BETA 1045) for it under "ShowPopup"; when a fixed build is released, the NOTE goes and the lane's test asserts the fixed behaviour. Found 2026-11-22 in the update of the docs to BETA 1045. -->
