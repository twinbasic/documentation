Filed as [twinbasic/twinbasic#2643](https://github.com/twinbasic/twinbasic/issues/2643).

## AddressOf a Declare gives an address that calls nothing

**Describe the bug**
`AddressOf` compiles when it names a `Declare`, and gives an address, but a call through that address does not call the DLL's function: it returns 0. The address is not the one `GetProcAddress` gives for the function, and a call through `GetProcAddress`'s address works. `AddressOf` a procedure of the program works. Nothing is reported: no compile error, no run-time error. A C library that offers one of its own functions as a callback, such as libgit2's `git_credential_userpass` for its credentials callback, gets an address that returns 0, which the library reads as success.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `addressof-declare-calls-nothing.twinproj` (attached as `addressof-declare-calls-nothing.zip`). Its `Sub Main` declares `GetCurrentProcessId` of `kernel32` and the `CDecl` function `labs` of `msvcrt`, takes `AddressOf` each into a variable of a `Delegate` with the same parameters, and calls through it. It does the same with a `CDecl` procedure of its own, and compares `AddressOf labs` with the address `GetProcAddress` gives.
2. Run it (F5) and read the DEBUG CONSOLE:
   ```
   GetCurrentProcessId called directly is not 0: True
   GetCurrentProcessId through AddressOf: 0
   labs(-7) called directly: 7
   labs(-7) through AddressOf: 0
   OwnAbs(-7) through AddressOf: 7
   AddressOf labs is the address GetProcAddress gives: False
   labs(-7) through GetProcAddress's address: 7
   ```

**Expected behavior**
Either the function's own address, so that a call through `AddressOf` calls it (`GetCurrentProcessId through AddressOf` prints the process id, and `labs(-7) through AddressOf: 7`), or a compile error, as in VB6, which refuses `AddressOf` on a `Declare`: *Invalid use of AddressOf operator*.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1064

**Additional context**
Severity: medium. The result is wrong and silent. It is the same in a 32-bit and a 64-bit build, for a `stdcall` `Declare` and a `CDecl` `DeclareWide`, and for a `Delegate` variable and a `Delegate` field of a `Type`. A built exe gives the same results (seen with a probe of the same calls; `bug_repro.mjs run --exe` timed out waiting for the build's run line).

<!-- Reproducer: bugs/addressof-declare-calls-nothing/ (mode run; expect lists the three defective lines); run on BETA 1064, 32-bit and 64-bit, with `bug_repro.mjs run`, 2026-12-22. VB6's compile error checked with vb6run.mjs (a .bas, not kept). Found documenting libgit2tB 0.0.0.1, whose git_credential_userpass and git_diff_print_callback__to_buf are Declares meant as callbacks. Stated in a WARNING (BETA 1064) under Callbacks on docs/Reference/Contributed/libgit2tB/Calling.md, and under Functions on git2_credential_helpers.md and git2_sys_diff.md (written from test/package-tests/libgit2tB/writer/<Module>/frame.md); when fixed, the WARNINGs go, and Samples/Authentication.md's sentence on why it wraps git_credential_userpass. -->
