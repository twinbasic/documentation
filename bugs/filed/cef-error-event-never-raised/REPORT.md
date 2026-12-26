Filed as [twinbasic/twinbasic#2645](https://github.com/twinbasic/twinbasic/issues/2645).

## A CefBrowser never raises its Error event, and a failed start runs the program's Sub Main in the browser process

**Describe the bug**
`CefBrowser` declares `Event Error(ByVal code As Long, ByVal msg As String)`, and cefPackage v145 has no `RaiseEvent Error`: nothing raises it. When the CEF runtime cannot start, the program learns nothing.

With a `BrowserExecutableFolder` that holds no `libcef.dll`:

- The browser process (the program's exe, started again with `--browser=`) shows the box *twinBASIC CEF runtime error*, *unable to load ...\libcef.dll*.
- When the box is closed, that process does not end. It runs the program's own `Sub Main` (see the entry above: `End` in a `[RunBeforeStartupObject]` procedure).
- In the program, the call that started the browser (the form's `Show`, since the control starts at its first layout) returns about 25 seconds later. It raises no run-time error, and the control raises `Create` and nothing else.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `cef-error-event-never-raised.twinproj` (attached as `cef-error-event-never-raised.zip`), build it, and run the exe. Run from the IDE, it shows "Please build the project before trying to run it in the IDE." and ends. It needs no CEF runtime: it gives the control an empty folder.
2. Close the box *twinBASIC CEF runtime error*.
3. See the exe write to `out.txt` in the current folder, over about half a minute:

   ```
   missing: showing the form
   the browser process ran Sub Main
   missing: Show returned after 23 s
   missing: Ready False, Error event False, events Create, run-time error none
   ```

   The second line is printed by `Sub Main` when its command line holds `--browser=`.

**Expected behavior**
The control raises `Error` with a code and a message, soon after the browser process fails, and the browser process ends.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1064, cefPackage v145

**Additional context**
Severity: medium. A program cannot tell its user why the browser is empty, and cannot fall back to another runtime folder. A program whose `Sub Main` shows its main form shows it again from the browser process, and that form's `CefBrowser` starts a browser process of its own. Checked as a 32-bit exe only.

<!-- Reproducer: bugs/cef-error-event-never-raised/ (mode run, exe: the box, "missing: showing the form", "the browser process ran Sub Main", and no "Error event raised"; the harness's 10 s limit ends the exe before Show returns, and `bug_repro.mjs run cef-error-event-never-raised --exe --timeout 60` prints all four lines). Run on BETA 1064, win32, under drover_one, 2026-12-23; `verify` says it reproduces. Not run as win64. docs/Reference/Built-In/CEF/CefBrowser/index.md (Lifecycle, and the Error event), CefBrowser/EnvironmentOptions.md (BrowserExecutableFolder) and CEF/index.md (the runtime's location) carry a WARNING labelled BETA 1064 for it; when a fixed build is released, the WARNINGs go and the Error entry says when the event is raised. Found in the package reviews of 2026-12 (the review read that no source raises the event). -->
