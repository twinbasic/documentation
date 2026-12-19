Filed as [twinbasic/twinbasic#2577](https://github.com/twinbasic/twinbasic/issues/2577).

## A Variant passed to two ByRef parameters of different types in one Declare call gives both the same address, so one reads a wrong value

**Describe the bug**
When one `Variant` variable is passed for two `ByRef` parameters of different types in the same `Declare` call, twinBASIC converts the `Variant` in place once for each parameter and passes the same address for both. Only the last conversion made, that of the first parameter, is right when the DLL runs. The DLL reads a wrong value through the other parameter, and no error is raised. Observed by having `CallWindowProcA` call back a procedure that reads both parameters.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `variant-two-byref-declare-parameters.twinproj` (attached as `variant-two-byref-declare-parameters.zip`). It passes a `Variant` holding 5 for `ByRef A As Double, ByRef B As Long`, and one holding -5 for `ByRef A As Long, ByRef B As Double`.
2. Run it as win32 (F5). The DEBUG CONSOLE shows:
   ```
   Double, then Long
     Double parameter: 5, Long parameter: 0, same address: True
     after the call: Double 5
   Long, then Double
     Double parameter: -5.00000381469726, Long parameter: -5, same address: True
     after the call: Long -5
   ```

**Expected behavior**
What VB6 prints. It passes each parameter the address of a converted copy of its own, and copies the values back after the call:
```
Double, then Long
  Double parameter: 5, Long parameter: 5, same address: False
  after the call: Long 5
Long, then Double
  Double parameter: -5, Long parameter: -5, same address: False
  after the call: Double -5
```
The VB6 project, attached as `variant-two-byref-declare-parameters-vb6.zip`, prints exactly these lines. 64-bit VBA passes separate copies too.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1063

**Additional context**
Severity: medium. The call is rare, but the wrong value is silent, and the compiler accepts such calls for compatibility with VB6, where the values are right. A copy for each parameter, copied back after the call as VB6 does, would cure it. A compiler warning for any `Variant` passed to a typed `ByRef` parameter of a `Declare` would help as well: there is none.

LLVM makes no difference. A 64-bit build passes the same address twice too, with its high 32 bits lost, which is a defect with an entry of its own. Two parameters of the same type get the right value.

Not tried: more than two parameters, and one `Variant` passed `ByRef` and `ByVal` in the same call.

<!-- Reproducer: bugs/variant-two-byref-declare-parameters/ (mode run, win32), with the VB6 side in vb6/; both run on 2026-12-19, twinBASIC on BETA 1063. Stated in a WARNING (BETA 1063) under "Variant arguments for ByRef parameters" in docs/Reference/Core/Declare.md; when fixed, the WARNING goes, and the prose and NOTE there change if the conversion is no longer in place. Found 2026-12-19, as the entry above. Wayne Phillips called the same Variant passed to several arguments "a dodgy one" on Discord, 2026-12-17. -->
