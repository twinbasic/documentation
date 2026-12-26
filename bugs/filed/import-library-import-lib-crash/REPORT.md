Filed as [twinbasic/twinbasic#2600](https://github.com/twinbasic/twinbasic/issues/2600).

## An `Import Library` statement that names an import library crashes the compiler

**Describe the bug**
An `Import Library` statement whose file is an import library, a `.lib` that lists the exports of a DLL and holds no code, crashes the compiler. The IDE prints `NATIVE EXCEPTION: ACCESS_VIOLATION` in the DEBUG CONSOLE, restarts the compiler on the same project, and it crashes again, so nothing in the project compiles while the statement is there. The statement alone does it: no `Declare` uses its namespace. The Windows SDK's own `user32.lib` does it, and so does an import library of one function made with `lib /def`. Observed in the IDE, in a 32-bit and a 64-bit build.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `import-library-import-lib-crash.twinproj` (attached as `import-library-import-lib-crash.zip`). Its `Miscellaneous` folder holds `myimp_32.lib` and `myimp_64.lib`, import libraries for one function of `user32.dll`, made with `lib /def:myimp.def /machine:x86` and `/machine:x64` from `myimp.def`, which is there too:
   ```
   LIBRARY user32.dll
   EXPORTS
       GetDesktopWindow
   ```
   Its one source file, `Startup.twin`, is, without its comments:
   ```
   #If Win64 Then
       Import Library "/Miscellaneous/myimp_64.lib" As MYIMP
   #Else
       Import Library "/Miscellaneous/myimp_32.lib" As MYIMP
   #End If

   Module Startup

       Public Sub Main()
       End Sub

   End Module
   ```
2. Let the IDE compile it (it does so on opening).
3. See the DEBUG CONSOLE: `NATIVE EXCEPTION: ACCESS_VIOLATION  {no-basic-code} [$1EB32CF6:twinBASIC_win32.dll+00132CF6]`, then `restarting from MEMORY [...]`, and the same exception again, with a list of the compiler's threads in which the failing one is `>>> thread 0004: ParsingFileStart, Startup.twin`.

**Expected behavior**
A diagnostic, or the library linked. An import library holds no code, so the compiler can refuse it with an error that names the file, as it refuses an object file of the other architecture (TB5060, *incorrect OBJ file format*), or resolve its functions as it resolves those of a DLL named in `Link`. Either way the project keeps compiling.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1034

**Additional context**
The Windows SDK's `user32.lib` (10.0.26100.0, x86 and x64) crashes the compiler in the same way, alone and with a `Declare` that uses its namespace; so does `myimp_64.lib` with a `Declare` of `GetDesktopWindow`. A library of object files, which `lib.exe` writes from `.obj` files, links and works. The reproducer crashes BETA 1010 too. A user on Discord met it with the SDK's `user32.lib` and `winmm.lib` on BETA 996, as a crash loop that ended in Safe Mode.

Severity: medium. Nothing in the project compiles until the statement is removed, and the crash does not say which statement or file causes it.

<!-- Reproducer: bugs/import-library-import-lib-crash/ (mode compile; expect is tbbuild exit 4, the compiler crashing; verify reproduces on BETA 1034 and BETA 1010). The exception text above is from the IDE's DEBUG CONSOLE (tbbuild --keep on the reproducer, win32, then the console read over CDP). The SDK user32.lib cases were scratch projects, not kept: the SDK's file cannot go into a reproducer. docs/Features/Advanced/Static-Linking.md carries a WARNING (BETA 1034) for it under "What can be linked", and its Dependencies section says an import library cannot be imported; when a fixed build is released, the WARNING goes and that sentence says what the build does. Found 2026-11-02 rewriting that page. -->
