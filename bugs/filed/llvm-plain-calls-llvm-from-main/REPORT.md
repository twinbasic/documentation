Filed as [twinbasic/twinbasic#2606](https://github.com/twinbasic/twinbasic/issues/2606).

## With LLVM on for the whole project, a `[CompilerOptions("")]` procedure that `Sub Main` reaches ends the IDE run with an access violation when it calls an LLVM procedure

**Describe the bug**
With LLVM turned on for the debug run of the whole project (Project Settings, Compiler Options (DEBUG), Enable LLVM Compilation), a procedure marked `[CompilerOptions("")]` that `Sub Main` calls, directly or through other procedures, ends the run in the IDE with `NATIVE EXCEPTION: ACCESS_VIOLATION` at the call it makes to a procedure compiled with LLVM. The DEBUG CONSOLE shows the exception, then the IDE's `auto-activated TRACE-MODE` lines, and nothing after the call is written. A built exe of the same sources, compiled with LLVM as well, runs correctly.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `llvm-plain-calls-llvm-from-main.twinproj` (attached as `llvm-plain-calls-llvm-from-main.zip`). It needs an LLVM licence (Ultimate): its setting `compiler.debugOptions` is `+llvm`, which is Enable LLVM Compilation under Compiler Options (DEBUG). Its only module is:
   ```
   Module Startup

       Public Sub Callee()
           Debug.Print "Callee"
       End Sub

       [CompilerOptions("")]
       Public Sub Plain()
           Debug.Print "Plain: before Callee"
           Callee
           Debug.Print "Plain: after Callee"
       End Sub

       Public Sub Main()
           Plain
       End Sub

   End Module
   ```
2. Run the project in the IDE (F5).
3. See `Plain: before Callee` in the DEBUG CONSOLE and then `NATIVE EXCEPTION: ACCESS_VIOLATION /Startup.twin; Startup.Plain LINE 000013`. `Callee` and `Plain: after Callee` are not written, and the run is over.

**Expected behavior**
`Plain` calls `Callee` and the run goes on: `Callee`, then `Plain: after Callee`. A procedure compiled without LLVM can call one compiled with it, as it does when `Plain` is not reached from `Sub Main` (see below), and as it does in a built exe.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1064

**Additional context**
Also on BETA 1010 and BETA 1005.

Severity: medium. It applies to a debug run compiled with LLVM, which Project Settings itself does not recommend, and it ends the run; nothing wrong is computed. Turning LLVM off for the debug run avoids it.

What it needs, each checked by removing or changing one thing at a time: LLVM on for the whole project's debug run; a procedure marked `[CompilerOptions("")]`; a call in that procedure to a procedure compiled with LLVM (`Callee` can have an empty body); and `Sub Main` reaching the marked procedure: `Main` calling it directly, through an LLVM procedure (`Main` calls `Helper`, which calls `Plain`) or when `Plain` and `Callee` are in another module all end the run, and so does `Main` calling `Plain` when the run itself calls `Plain` from another procedure, so `Main` need not run it. It happens in a 32-bit and a 64-bit run.

What does not reproduce it: `Main` empty, with `Plain` reached from another procedure (a `Helper` or the run's own entry procedure) and not from `Main`; `Main` calling `Callee` itself, not through `Plain`; LLVM on for no procedure but `Main` and `Callee`, by their `[CompilerOptions("+llvm")]` attributes, with `Plain` unmarked; `Plain` without the attribute, so that everything is compiled with LLVM; the exe built from the same sources with LLVM on for the build as well (`tbrun --llvm --exe`, 32-bit), which exits with code 0 and no fault. The startup object has to be `Sub Main`: the IDE refuses a project whose startup object is another procedure ("unable to locate form 'Sub Entry'").

The crash is a race that one IDE on its own always loses: run on its own, the project ends in the exception every time (8 of 8 runs of a reduced copy, 3 of 3 of this one), and with eight IDEs started at once about four of them do. The address in the exception varies (`ntdll.dll`, `twinBASIC_win32.dll`), and so does where the exception is reported: always the line of the call in `Plain`.

<!-- Reproducer: bugs/llvm-plain-calls-llvm-from-main/ (mode run: the project's `compiler.debugOptions` is `+llvm`, tbrun exit 5, output `Plain: before Callee` and the access violation; verify reproduces on BETA 1005, one IDE at a time, and on BETA 1064, 2026-12-26, beside a `test.bat` run; `run --arch win64` on BETA 1064 ends the same way, at the call in `Plain`). No VB6 side: VB6 has no LLVM. Narrowed from an LLVM probe whose `[CompilerOptions("")]` procedure held a Variant array, a loop and about a dozen `TbRun.Out` calls: none of that matters, and neither do the types of its locals (a Double or an Integer local seemed to matter at first, because the crash is intermittent when several IDEs run at once). Stated in a WARNING labelled BETA 1064 in docs/LLVM/Getting-Started.md, after the `[CompilerOptions("")]` sample: when fixed, the WARNING goes. -->
