Filed as [twinbasic/twinbasic#2644](https://github.com/twinbasic/twinbasic/issues/2644).

## End in a RunBeforeStartupObject procedure does not end the program: the startup object still runs

**Describe the bug**
In a built exe, `End` called from a `[RunBeforeStartupObject]` procedure, or from a procedure it calls, leaves that procedure at once, but the program goes on: `Sub Main` runs. The statements after the call that reached `End` do not run, so the procedure's `Return True`, which would keep the startup object from running, is never reached.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `end-before-startup-object-runs-main.twinproj` (attached as `end-before-startup-object-runs-main.zip`), build it, and run the exe.
2. Or, in a Standard EXE project whose startup object is `Sub Main`:

   ```vb
   Module Startup

       [RunBeforeStartupObject]
       Function BeforeMain() As Boolean
           Finish
           MsgBox "before Main: End returned"
           Return True
       End Function

       Private Sub Finish()
           End
       End Sub

       Public Sub Main()
           MsgBox "Sub Main ran"
       End Sub

   End Module
   ```
3. See the attached exe write `before Main: calling End` and then `Sub Main ran` to `out.txt` in the current folder (the code above shows the box *Sub Main ran*). It does not print `before Main: End returned`. It exits with 0.

**Expected behavior**
The program ends at `End`, and `Sub Main` does not run.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1064

**Additional context**
Severity: medium. The CEF package depends on it. Its `[RunBeforeStartupObject]` function `PreSubMain.BeforeMain` starts CEF in the browser process, and both of its failure paths end with `End`: `ShowCefFatalError` (`CEF/Misc.twin`), after the box that says `libcef.dll` could not be loaded, and `InitializeCef` (`CEF/Initialize.twin`), when `cef_initialize` fails. In both cases the browser process then runs the program's own `Sub Main`, and a program that shows its main form there shows it a second time, from the browser process. See the two CefBrowser entries below. The same in a 32-bit and a 64-bit exe.

<!-- Reproducer: bugs/end-before-startup-object-runs-main/ (mode run, exe: the two lines, and no "End returned"); run on BETA 1064, win32 and win64, with `bug_repro.mjs run --exe` under drover_one, 2026-12-23. Not tried: End directly in the attributed procedure with no call between, a startup form in place of Sub Main, a run in the IDE (the attribute applies to a built exe). Found narrowing the CefBrowser Error entry below. The WARNING under RunBeforeStartupObject in docs/Reference/Attributes.md (labelled BETA 1064) is its callout. -->
