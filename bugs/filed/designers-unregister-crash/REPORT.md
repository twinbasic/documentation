Filed as [twinbasic/twinbasic#2636](https://github.com/twinbasic/twinbasic/issues/2636).

## Designers.Unregister crashes the compiler

**Describe the bug**
`Host.Designers.Unregister(Extension)` ends the compiler with an access violation. The DEBUG CONSOLE prints `NATIVE EXCEPTION: ACCESS_VIOLATION {no-basic-code} [$80004001?<add-in>.dll+...]`, and the statement after the call never runs. It does so for an extension the add-in registered with `Designers.Register` and for one it never registered, and under `On Error Resume Next` too. The add-in, loaded again by the restarted compiler, crashes it again at the same call. It was observed in an IDE started with an `APPDATA` of its own, with a probe add-in (`test/addin/probes/designers`) loaded into a copy of the install.

**To Reproduce**
Steps to reproduce the behavior:
1. An add-in whose `OnProjectLoaded` calls `Host.Designers.Register "Probe", ".prb", New ProbeFactory` and then `Host.Designers.Unregister ".prb"`, with a `PrintText` after each.
2. Load it and open a project. The console shows the line after `Register`, then the access violation; the line after `Unregister` never shows.
3. The IDE restarts the compiler, which loads the add-in and crashes again.

**Expected behavior**
`Unregister` withdraws the designer, or raises a run-time error the add-in can handle.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1045

**Additional context**
`$80004001` in the exception's text is `E_NOTIMPL`. The IDE's page has no handler for unregistering a designer: nothing in `ide/main.js` removes an entry from `g_registeredCustomDesigners`, which only a compiler restart empties.

Severity: high. One call ends the compiler, and every restart ends it again while the add-in is loaded.

<!-- Reproducer: bugs/designers-unregister-crash/ (mode lane: asserted by `addin-test.bat --only designers` (test/addin/designers.test.mjs), the test "Unregister ends the compiler with an access violation, for a registered extension or not, with an error handler or not", which passes on BETA 1045). No project and no zip: the lane's probe add-in is test/addin/probes/designers. docs/Reference/Built-In/tbIDE/Designers.md carries a WARNING (BETA 1045) for it under "Unregister"; when a fixed build is released, the callout goes and the lane's test asserts the fixed behaviour. Found 2026-11-22 in the update of the docs to BETA 1045. -->
