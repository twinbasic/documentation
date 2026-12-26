Filed as [twinbasic/twinbasic#2597](https://github.com/twinbasic/twinbasic/issues/2597).

## A division by zero whose result is a `Single` raises no error, where VB6 raises error 11

**Describe the bug**
A division by zero whose result is stored in a declared `Single` raises no error: `s = one / zero`, where all three are declared `Single`, leaves `Err.Number` at 0 and `s` at `1.#INF`, and `zero / zero` leaves `s` at `-1.#IND`. VB6 raises error 11, *Division by zero*, and error 6, *Overflow*, for zero divided by zero. It does not depend on the operands: a `Double` or a `Long` divided by zero and stored in a `Single` raises nothing either, and neither does `/=`, nor a comparison of a `Single` quotient, `If one / zero > 0 Then`. The same division stored in a `Double` raises 11, as in VB6. Observed in IDE runs and in built exes, 32-bit and 64-bit.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `single-division-by-zero-no-error.twinproj` (attached as `single-division-by-zero-no-error.zip`). Its `Sub Main` runs each case under `On Error Resume Next`, for example:
   ```
   Dim one As Single = 1!
   Dim zero As Single = 0!
   Dim s As Single
   Dim n As Long
   On Error Resume Next
   s = 5!: Err.Clear: s = one / zero: n = Err.Number: Debug.Print "s = Single / 0      Err=" & n & " s=" & s
   ```
2. Run it (F5) and read the DEBUG CONSOLE:
   ```
   s = Single / 0      Err=0 s=1.#INF
   s = 0! / 0!         Err=0 s=-1.#IND
   s = Double / 0      Err=0 s=1.#INF
   s = Long / 0        Err=0 s=1.#INF
   s /= 0              Err=0 s=1.#INF
   If Single / 0 > 0   Err=0
   d = Single / 0      Err=11
   d = Double / 0      Err=11
   d = 0# / 0#         Err=6
   ```

**Expected behavior**
Error 11 for every division by zero, and error 6 for zero divided by zero, whatever the result is stored in, as in VB6. The VB6 project (attached as `single-division-by-zero-no-error-vb6.zip`) prints `Err=11` on every line but the two that divide zero by zero, which print `Err=6`; it has `s = s / 0` where twinBASIC has `s /= 0`. 64-bit VBA raises the same errors.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1034

**Additional context**
BETA 1010 gives the same results. Compiled with LLVM (the whole project), every line raises 11 or 6, as in VB6, and the `Single` keeps its old value. A 64-bit build prints the values as `inf` and `-nan(ind)`, as 64-bit VBA does.

Possibly the same cause as #2476, *A `Single` that overflows raises no error, where VB6 raises error 6*: in both, a `Single` is left holding infinity where a `Double` raises the error. This one is a division by zero, error 11, and it happens with `Double` and `Long` operands too.

What matches VB6: `\` and `Mod` by zero raise 11 into a `Single`; a `Variant` target raises 11; VB6 also leaves infinity in the `Single` after the error, so only the error is missing.

Severity: a silent wrong result. A division by zero that reaches an error handler in VB6 leaves infinity or NaN in the `Single` in twinBASIC, and the program goes on with it.

<!-- Reproducer: bugs/single-division-by-zero-no-error/ (mode run; expect is the four Single lines with Err=0, the comparison with Err=0, and the Double controls with 11 and 6); verify reproduces on BETA 1034, and run reproduces it with --ide on BETA 1010, with --arch win64, and in exes (tbrun --exe on a copy that prints with TbRun.Out, win32 and win64). --llvm raises every error. VB6 side in vb6/: `bug_repro.mjs vb6` prints Err=11 or Err=6 on every line. 64-bit VBA was run through scripts/lib/vba.mjs in a scratch module, not kept. docs/Reference/Core/Divide.md, docs/Reference/Data-Types/Single.md and docs/Reference/Operators.md carry it in the WARNING (BETA 1034) they share with single-overflow-no-error (#2476); when a fixed build is released, its part of each WARNING goes. Found 2026-11-03 in item 12 of the BETA 1034 relabel pass, narrowed in item 17. -->
