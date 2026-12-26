Filed as [twinbasic/twinbasic#2605](https://github.com/twinbasic/twinbasic/issues/2605).

## A module-level `Single` array `Const` whose element overflows holds infinity, and a later array `Const` that calls `Sqr`, `Timer` or `Rnd` is refused with TB5001

**Describe the bug**
Follow-up to #2475, which is fixed in BETA 1005 for the element types it reported: an element too large for a `Long`, `Integer`, `Byte` or `LongLong` array `Const` is now TB5001 on its own line. This is the `Single` case, which #2475 gave as a second crash under Additional context: it no longer crashes, but it is still wrong. At module level, an array `Const` of `Single` whose element is too large for a `Single` compiles without a diagnostic, and the element reads as infinity. An array `Const` declared after it, whose element calls `Sqr`, `Timer` or `Rnd`, is then refused with TB5001, *Type mismatch*, although it is correct and compiles on its own. Observed in the IDE's diagnostics and in a run.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `single-array-const-overflow.twinproj` (attached as `single-array-const-overflow.zip`). Its module `Startup` begins:
   ```
   Const Big() As Single = Array(1E+39)
   Const Root() As Double = Array(Sqr(4))
   ```
2. Compile it. See TB5001 *Type mismatch* on the declaration of `Root`, and nothing on the declaration of `Big`.
3. Delete the declaration of `Root` and print `Big(0)` in `Main`: the project compiles, and `Big(0)` prints `1.#INF`.

The module below is the reproducer's, and is meant to be adapted as a regression test. Because what it tests is a diagnostic, each case is a line of source that ends in the comment `' CASE <Name>: <expected>`: the diagnostic code the line must get, `error` for any error, or `none`. On BETA 1005 the nine cases from #2475 and the scalar control pass, and `SingleElementOverflow` and `SqrAfterSingleOverflow` fail.
```vb
' Regression tests for #2475 and its follow-up, as compile cases: each line that
' ends in a  ' CASE <Name>: <expected>  comment must give that diagnostic on that
' line (a code, "error" for any error, or "none"). tbrun --tests checks them.
' Big overflows a Single and is accepted; Root, correct, is then refused with
' TB5001. Declared alone, Root compiles, and Big(0) reads 1.#INF.
Module Startup
    ' Left in BETA 1005: a Single element that overflows is accepted, and the
    ' array constant after it, which calls Sqr, is refused.
    Const Big() As Single = Array(1E+39)  ' CASE SingleElementOverflow: error
    Const Root() As Double = Array(Sqr(4))  ' CASE SqrAfterSingleOverflow: none

    ' Fixed in #2475 (BETA 1005): an element too large for its type is TB5001,
    ' where BETA 997 crashed the compiler.
    Const L1() As Long = Array(2147483648)  ' CASE LongElementOverflow: TB5001
    Const L2() As Long = Array(1, 2147483648)  ' CASE LongSecondElementOverflow: TB5001
    Const L3() As Long = Array(3000000000.5)  ' CASE LongFractionOverflow: TB5001
    Const I1() As Integer = Array(40000.5)  ' CASE IntegerElementOverflow: TB5001
    Const Y1() As Byte = Array(300.5)  ' CASE ByteElementOverflow: TB5001
    Const Y2() As Byte = Array(-1.5)  ' CASE ByteNegativeElement: TB5001
    Const Q1() As LongLong = Array(9223372036854775808#)  ' CASE LongLongElementOverflow: TB5001
    Const D1() As Double = Array(1E+300 * 1E+300)  ' CASE DoubleElementOverflow: TB5001

    ' Control: a scalar Single constant that overflows is refused where it is used.
    Const S As Single = 1E+39

    Public Sub Main()
        Debug.Print S  ' CASE ScalarSingleOverflowUse: TB5002
    End Sub
End Module
```

**Expected behavior**
An error on the declaration of `Big`, TB5001 as for every other element type: the `Long`, `Integer`, `Byte`, `LongLong` and `Double` arrays above are each refused on their own line. The declaration of `Root` compiles, as it does without `Big`, and `Root(0)` is 2. A scalar `Const S As Single = 1E+39` is refused too, with TB5002 where it is used.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
VB6 has no array constants, so there is no VB6 project.

What reproduces it: `Array(3.5E+38)` in place of `Array(1E+39)`; `Timer` or `Rnd` in place of `Sqr(4)`, when that constant is the first array `Const` after `Big` (a second one after it compiles). What does not: `Root` declared before `Big`; an element of `Abs(-4)` or a literal after `Big`; the same `Single` constant declared inside a procedure, which is not accepted silently (the run ends with an error when the procedure is reached). The order and the three functions suggest an overflow flag left set while `Big` is evaluated, which the next constant's call then reads as an error; that is an inference.

Severity: a silent wrong value, an element that holds infinity where a compile error belongs, and a compile error on a correct constant that names neither the cause nor the line that has it.

<!-- Reproducer: bugs/single-array-const-overflow/ (mode test: `tbrun --tests` judges the compile cases, PASS or FAIL each; expect lists the nine PASS and two FAIL lines); verified on BETA 1005 by `bug_repro.mjs verify`. The Timer-after-Big, scalar-at-its-use and scalar-unused (no diagnostic) variants were checked with tbrun on 1005 in scratch trees that are not kept, and so were 3.5E+38, Rnd, the reverse order, Abs, a literal and the local constant. Follow-up to #2475 ("A module-level array Const with an element that does not fit its type crashes the compiler"), closed as fixed in BETA 1005; its own reproducer no longer crashes, and was deleted. Stated in docs/Reference/Core/Const.md, "Array constants", in a WARNING naming BETA 1005: when fixed, the WARNING goes, and the paragraph above it says that an element too large for a Single is TB5001 as well. -->
