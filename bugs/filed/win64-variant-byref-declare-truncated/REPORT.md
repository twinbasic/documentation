Filed as [twinbasic/twinbasic#2576](https://github.com/twinbasic/twinbasic/issues/2576).

## In a 64-bit build, a Variant passed to a typed ByRef parameter of a Declare gives the DLL only the low 32 bits of the address

**Describe the bug**
When a `Variant` variable is passed to a `ByRef` parameter of a `Declare` that has another type (`Long`, `Double`, `LongPtr` and so on), twinBASIC converts the `Variant` to that type and passes the address of the value inside it. In a 64-bit build the high 32 bits of that address are lost, so the DLL reads or writes at a wrong address. The compiler gives no diagnostic. Observed by having `CallWindowProcA` call back a procedure with the arguments it was given, and comparing the address received with `VarPtr(v) + 8`.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `win64-variant-byref-declare-truncated.twinproj` (attached as `win64-variant-byref-declare-truncated.zip`). The call that fails is:
   ```
   Private Declare PtrSafe Function PassLong Lib "user32" Alias "CallWindowProcA" (ByVal Proc As LongPtr, ByVal hWnd As LongPtr, ByVal Msg As Long, ByRef Value As Long, ByVal lParam As LongPtr) As LongPtr

   Dim v As Variant
   v = 5&
   PassLong AddressOf Received, 0, 1024, v, 0
   ```
2. Set the architecture to win64 and run it (F5). The DEBUG CONSOLE shows (the addresses vary):
   ```
   Long variable for ByRef Long: the whole address
     expected 55761BEE0C, received 55761BEE0C
   Variant for ByRef Long: only the low 32 bits
     expected 55761BEE18, received 761BEE18
   Variant for ByRef Double: only the low 32 bits
     expected 55761BEE18, received 761BEE18
   Variant for ByRef LongPtr: only the low 32 bits
     expected 55761BEE18, received 761BEE18
   ```

**Expected behavior**
The DLL receives the whole address, as it does for a `Long` variable. 64-bit VBA passes a whole, valid address for the same calls.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1063

**Additional context**
Severity: high for a 64-bit program that makes such a call. It compiles with no warning, and the DLL writes to an address that is not the variable's: an access violation as a rule, and corrupted memory if something is mapped there. Code moved from VB6, where the call works, meets it on its first 64-bit build.

It happens with and without LLVM, and for every parameter type tried: `Byte`, `Boolean`, `Integer`, `Long`, `LongLong`, `LongPtr`, `Single`, `Double`, `Currency` and `Date`. What does not reproduce it: a win32 build; a variable of the parameter's own type; a `Variant` passed to `As Any` or to `ByRef ... As Variant`, which gives the whole address of the `Variant`; and the `Variant` in parentheses, `(v)`, which passes a temporary of the right type.

Not tried: an element of a `Variant` array, a `Variant` field of a class or UDT, and the generated code.

<!-- Reproducer: bugs/win64-variant-byref-declare-truncated/ (mode run, arch win64); run on BETA 1063 win64 with and without --llvm, and on win32, where all four lines say "the whole address". The type matrix and the 64-bit VBA side (64-bit Access through scripts/lib/vba.mjs) were scratch probes, not kept. Stated in a WARNING (BETA 1063) under "Variant arguments for ByRef parameters" in docs/Reference/Core/Declare.md; when fixed, the WARNING goes, and the page's declare-variant samples can take arch=win32,win64. Found 2026-12-19, checking what Wayne Phillips said on Discord (2026-12-17, the thread "LLVM does not like something in this function:") about such calls. -->
