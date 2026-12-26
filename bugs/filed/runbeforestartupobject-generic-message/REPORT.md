Filed as [twinbasic/twinbasic#2614](https://github.com/twinbasic/twinbasic/issues/2614).

## `[RunBeforeStartupObject]` on a generic procedure fails the build with a message that names neither the procedure nor the reason

**Describe the bug**
Follow-up to #2517, which is fixed in BETA 1009 for the crash: building a project that has `[RunBeforeStartupObject]` on a generic procedure no longer crashes the compiler. This is what is left: the build fails with the single line *Build FAILED due to invalid RunBeforeStartupObject procedure*, which names neither the procedure nor the reason, that it is generic, and the IDE's compile still reports nothing about it. So the line is found only by building, and then by searching the project for the attribute. Observed in the DEBUG CONSOLE of a build.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `runbeforestartupobject-generic-message.twinproj` (attached as `runbeforestartupobject-generic-message.zip`). Its one source file:
   ```
   Module Startup

       Public Sub Main()
       End Sub

       [RunBeforeStartupObject]
       Public Sub Pre(Of T)()
       End Sub

   End Module
   ```
2. Let the IDE compile it: no diagnostic.
3. Build it. The DEBUG CONSOLE shows only:
   ```
   [BUILD] Starting...
   Build FAILED due to invalid RunBeforeStartupObject procedure
   [BUILD] failed
   ```

The same with a generic `Public Function Pre(Of T)() As Boolean`, and in a 64-bit build. With another `[RunBeforeStartupObject]` procedure after the generic one, the build succeeds and the generic one is ignored without a word (the next entry, on more than one such procedure).

No `[TestCase]` reaches a build, so the regression check is a set of one-module projects, each built, with the assertion it makes; it covers #2517 as well. Each module also has an empty `Public Sub Main()`, and the project's startup object is `Sub Main`.

| the module's procedure | assertion | BETA 1010 |
|---|---|---|
| `[RunBeforeStartupObject] Public Sub Pre(Of T)()` | the build ends without the compiler crashing or restarting (#2517) | passes |
| `[RunBeforeStartupObject] Public Sub Pre(Of T)()` | the build, or the compile, reports a diagnostic that names `Pre` and says the attribute is not allowed on a generic procedure | fails |
| `[RunBeforeStartupObject] Public Function Pre(Of T)() As Boolean` | as the two rows above | passes, fails |
| `[RunBeforeStartupObject] Public Function Pre() As Boolean`, which writes a line and returns `False`, while `Main` writes another | the build succeeds, and the exe writes Pre's line, then Main's | passes |
| `Public Sub Pre(Of T)()`, without the attribute | the build succeeds | passes |

**Expected behavior**
A diagnostic that names the procedure (`Startup.Pre`) and says that the attribute is not allowed on a generic procedure. #2517 asked for "a diagnostic that the attribute is not allowed on a generic procedure", or a built exe in which `Pre` runs; BETA 1010 gives a diagnostic, but one that says only that some `RunBeforeStartupObject` procedure is invalid. The compile is the better place for it, with the line, as TB5114 is reported for a second `[RunAfterBuild]`, so that it shows before the first build; a build message that names the procedure and the reason would also do. The attribute does not exist in VB6.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Follow-up to #2517, "`[RunBeforeStartupObject]` on a generic procedure crashes the build", closed as fixed in BETA 1009.

Severity: low. The build stops, so nothing goes wrong unnoticed, but in a project of many modules the procedure has to be found by hand.

<!-- Reproducer: bugs/runbeforestartupobject-generic-message/ (mode run: tbrun builds it, the build fails with exit 2, and expect.message is the build line anchored at both ends, so a message that names the procedure or the reason no longer matches, and a compile-time diagnostic changes the exit code); verified on BETA 1010 by `bug_repro.mjs verify`. The generic Function, the 64-bit build, and the non-generic and attribute-less controls were built with tbbuild --build on BETA 1010 (scratch projects, not kept). Page: docs/Reference/Attributes.md, RunBeforeStartupObject, the `> [!NOTE] BETA 1010` quoting the message; when a fixed build is released, the NOTE goes and the paragraph states the diagnostic the build then gives. -->
