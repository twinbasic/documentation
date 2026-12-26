Filed as [twinbasic/twinbasic#2635](https://github.com/twinbasic/twinbasic/issues/2635).

## ProjectExplorer.AddFileUI returns an empty string when the user cancels, instead of raising the error it is declared to raise

**Describe the bug**
`Host.ProjectExplorer.AddFileUI(FileExt, SuggestedName, ContentString)` is declared with the description *Returns the created URI, or throws an error if canceled by the user*. When the user presses Escape in the name box, or leaves the name empty, or types an invalid name such as `bad\name`, it returns `""` and raises no error. Sample 27 (Data Explorer) relies on the error: its handler has `On Error GoTo Canceled` and then opens the returned path, so on Escape it goes on to call `Host.ActiveEditors.Open("twinbasic:")` (read in its source, not run). It was observed in an IDE started with an `APPDATA` of its own, with a probe add-in (`test/addin/probes/menus`) loaded into a copy of the install.

**To Reproduce**
Steps to reproduce the behavior:
1. An add-in that calls `s = Host.ProjectExplorer.AddFileUI("prb", "MyFile", "hello")` and prints `s`, `Err.Number` and `Err.Description`.
2. Press Escape in the name box. It prints an empty `s` and `Err.Number` 0.
3. Control: press Enter. It prints `/<Project>/Sources/MyFile.prb`.

**Expected behavior**
A run-time error on Escape, an empty name and an invalid name, as the description says; or a description that says an empty string is returned.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1045

**Additional context**
On a cancel the page answers with `sendModalResultFailed` (`projectExplorerAddFileUI` in `ide/main.js`); the call returns an empty string in the add-in.

Severity: low. An add-in that follows the description takes a cancel for a file made.

<!-- Reproducer: bugs/addfileui-cancel-no-error/ (mode lane: asserted by `addin-test.bat --only menus` (test/addin/menus.test.mjs), the test "AddFileUI: the name box; Enter returns the new file's path without twinbasic:, and Escape, an empty name and an invalid one return an empty string rather than raise an error", which passes on BETA 1045). No project and no zip: the lane's probe add-in is test/addin/probes/menus. docs/Reference/Built-In/tbIDE/ProjectExplorer.md carries a NOTE (BETA 1045) for it under "AddFileUI"; when a fixed build is released, the NOTE goes and the lane's test asserts the fixed behaviour. Found 2026-11-22 in the update of the docs to BETA 1045. -->
