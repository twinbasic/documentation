Filed as [twinbasic/twinbasic#2599](https://github.com/twinbasic/twinbasic/issues/2599).

## In a 64-bit build, the `__except` handler of statically linked C code never runs, and the exception ends the program

**Describe the bug**
C code linked into a program with `Import Library` that handles an exception with `__try` and `__except` links without an error in a 64-bit build, but its handler never runs: the exception ends the program instead. In an IDE run the run stops at `NATIVE EXCEPTION: INT_DIVIDE_BY_ZERO`, and the built exe ends with exit code `0xC0000094` (`STATUS_INTEGER_DIVIDE_BY_ZERO`). Observed in the IDE and in the exe.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `static-seh-handler-not-run.twinproj` (attached as `static-seh-handler-not-run.zip`), and set the build to win64. Its `Miscellaneous` folder holds `seh.c`:
   ```
   int seh_div(int a, int b)
   {
       int r = -1;
       __try { r = a / b; }
       __except (1) { r = -2; }
       return r;
   }
   ```
   and `seh_64.obj`, compiled from it with `cl /c /Gw /Gy /GS- seh.c /Fo"seh_64.obj"` (MSVC 14.44, x64). Its one source file, `Startup.twin`, is, without its comments:
   ```
   Import Library "/Miscellaneous/seh_64.obj" As SEHLIB Link "stdlib"

   Module Startup

       Private Declare PtrSafe Function seh_div CDecl Lib SEHLIB (ByVal a As Long, ByVal b As Long) As Long

       Public Sub Main()
           Debug.Print "seh_div(6, 3) = " & seh_div(6, 3)
           Debug.Print "seh_div(6, 0) = " & seh_div(6, 0)
       End Sub

       [RunAfterBuild]
       Private Sub Built()
           Debug.Cls
           Main
       End Sub

   End Module
   ```
2. Build it. The `[RunAfterBuild]` Sub runs `Main` in the IDE.
3. See the DEBUG CONSOLE: `seh_div(6, 3) = 2`, then `NATIVE EXCEPTION: INT_DIVIDE_BY_ZERO /Startup.twin; Startup.Main LINE 000013 [CONTINUABLE]`, and no line for `seh_div(6, 0)`.
4. Run the built exe. It ends with exit code -1073741676 (`0xC0000094`), and the Application event log records the exception in `StaticSehHandlerNotRun_win64.exe`.

**Expected behavior**
`seh_div(6, 0) = -2`: the division raises inside `__try`, and the `__except` handler returns -2. Linked by Microsoft's linker into a C program that calls `seh_div(6, 3)` and `seh_div(6, 0)`, the same `seh_64.obj` returns 2 and -2. If twinBASIC's linker cannot make the handler work, an error at the `Import Library` statement, as a 32-bit build gives: there `__try` needs `__except_handler3`, and the statement is TB5058, *linker error: unrecognized symbol '__except_handler3'*.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1034

**Additional context**
The reproducer behaves the same on BETA 1010. `Link "stdlib", "kernel32"` and `Link "stdlib", "ntdll"` also link it without an error.

Severity: medium. Code written to handle an error crashes the program instead, with nothing at build time to say so; the SQLite sample is compiled with `SQLITE_OMIT_SEH`, which leaves its handlers out.

<!-- Reproducer: bugs/static-seh-handler-not-run/ (mode run, win64, exe; expect is tbrun exit 5, the probe not returning, with the IDE's NATIVE EXCEPTION line, the exe's exit 0xC0000094, and no "seh_div(6, 0) = -2" line; verify reproduces on BETA 1034 and BETA 1010). The control with Microsoft's linker was a scratch C program (sehmain.c, cl and link from VS 2022), not kept. The kernel32 and ntdll variants were compiled only (tbbuild), not run. docs/Features/Advanced/Static-Linking.md carries a WARNING (BETA 1034) for it under "What can be linked"; when a fixed build is released, the WARNING goes, and the page's list says whether exception handling works in a 64-bit build. Found 2026-11-02 rewriting that page. -->
