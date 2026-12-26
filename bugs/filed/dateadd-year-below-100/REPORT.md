Filed as [twinbasic/twinbasic#2624](https://github.com/twinbasic/twinbasic/issues/2624).

## `DateAdd` with the "yyyy", "q" or "m" interval returns a date in the 1900s or 2000s when the result would be before year 100, where VB6 raises error 5

**Describe the bug**
`DateAdd("yyyy", -1, #1/1/100#)` returns January 1, 1999, with no error: a result before January 1, 100 seems to be taken as a two-digit year. The same happens for the "q" and "m" intervals: `DateAdd("m", -1, #1/1/100#)` returns December 1, 1999. The other intervals raise 5, *Invalid procedure call or argument*, as VB6 does for all of them. Observed in the compiler's test mode, 32-bit and 64-bit, and in a built exe.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `dateadd-year-below-100.twinproj` (attached as `dateadd-year-below-100.zip`).
2. Run its test cases, the module below. On BETA 1010 the two controls pass and the other three fail with `Actual: 0`.

The module is meant to be adapted as a regression test. Each case asserts VB6's result, which the attached VB6 project (`dateadd-year-below-100-vb6.zip`) prints.
```vb
[TestFixture]
Module RegressionTests

    ' Controls: a day before January 1, 100 raises 5, and a year that reaches year 100
    ' exactly gives that date.
    [TestCase]
    Public Sub DateAdd_DayBefore100_Raises5()
        Dim V As Variant
        On Error Resume Next
        V = DateAdd("d", -1, #1/1/100#)
        Assert.Strict.AreEqual 5&, Err.Number
    End Sub

    [TestCase]
    Public Sub DateAdd_YearsToYear100_GivesYear100()
        Dim V As Variant = DateAdd("yyyy", -1900, #1/1/2000#)
        Assert.Strict.AreEqual #1/1/100#, CDate(V)
    End Sub

    ' The defect: no error, and a date in the 1900s or 2000s: DateAdd("yyyy", -1, #1/1/100#)
    ' returns January 1, 1999.
    [TestCase]
    Public Sub DateAdd_YearBefore100_Raises5()
        Dim V As Variant
        On Error Resume Next
        V = DateAdd("yyyy", -1, #1/1/100#)
        Assert.Strict.AreEqual 5&, Err.Number
    End Sub

    [TestCase]
    Public Sub DateAdd_QuarterBefore100_Raises5()
        Dim V As Variant
        On Error Resume Next
        V = DateAdd("q", -1, #1/1/100#)
        Assert.Strict.AreEqual 5&, Err.Number
    End Sub

    [TestCase]
    Public Sub DateAdd_MonthBefore100_Raises5()
        Dim V As Variant
        On Error Resume Next
        V = DateAdd("m", -1, #1/1/100#)
        Assert.Strict.AreEqual 5&, Err.Number
    End Sub

End Module
```

**Expected behavior**
Error 5 whenever the result would be before January 1, 100, whatever the interval, as VB6 and 64-bit VBA do.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: medium. The result is a valid date about 1,900 years away from the right one, returned without an error: `DateAdd("yyyy", -1901, #1/1/2000#)` gives January 1, 1999, and `DateAdd("yyyy", -2000, #1/1/2000#)` January 1, 2000.

A 64-bit build gives the same results. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

What does not reproduce it: a result far enough below year 100 that it is not a year from 0 to 99 (`DateAdd("yyyy", -10000, #1/1/2000#)` raises 5); the intervals "d", "y", "w", "ww", "h", "n" and "s"; and the upper end, where a result after December 31, 9999 raises 5 for every interval.

<!-- Reproducer: bugs/dateadd-year-below-100/ (mode test: `tbrun --tests`; expect lists the two PASS and three FAIL lines, each FAIL with what BETA 1010 gives); verified on BETA 1010 by `bug_repro.mjs verify`, and the same three failures with `run --arch win64`. VB6 side in vb6/ (VB6 6.0): `bug_repro.mjs vb6` prints 5 for each interval, and 1/1/100 for the control. Stated in a NOTE on docs/Reference/Default/VBA/DateTime/DateAdd.md (its Common Errors section, generated from errors/VBA.DateTime.yml, row `bug: dateadd-year-below-100`) and in a WARNING by hand above it; when fixed, the row's cases move to the 5 row, whose When loses its exception, and the NOTE and WARNING go. Found 2026-10-22 in batch 5 of WIP.Errors.md. -->
