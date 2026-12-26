Filed as [twinbasic/twinbasic#2584](https://github.com/twinbasic/twinbasic/issues/2584).

## `NPer` raises error 6 for a loan or a savings plan, where VB6 returns the number of periods

**Describe the bug**
Given a *rate* and a *pmt* of opposite signs, as in every loan or savings plan at a positive rate, `NPer` raises 6, *Overflow*, where VB6 and 64-bit VBA return the number of periods. `NPer(0.01, -100, 1000)`, a loan of 1000 repaid at 100 a period at 1% a period, is 10.5886444594232 in VB6; so are a car loan (`NPer(0.1 / 12, -500, 20000)`, 48.86), a loan with a balance left (*fv*), one with payments due at the start, a savings plan (`NPer(0.01, -100, 0, 1000)`, 9.58) and a negative rate with a positive payment (`NPer(-0.5, 100, -1000)`, 2.58).

Where no number of periods exists, it raises 6 (a payment that does not cover the interest, `NPer(0.01, -1, 1000)`) or 11, *Division by zero* (a *pmt* of 0, a *rate* of -1), where VB raises 5, *Invalid procedure call or argument*.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `nper-opposite-signs-overflow.twinproj` (attached as `nper-opposite-signs-overflow.zip`).
2. Run its test cases, the module below. On BETA 1064 the three controls pass and the other nine fail.

The module is meant to be adapted as a regression test. Each case asserts what VB6 returns or raises, which the attached VB6 project (`nper-opposite-signs-overflow-vb6.zip`) prints; 64-bit VBA raises the same numbers.
```vb
' Regression tests: NPer returns the number of periods of a loan or a savings plan, as VB6 and
' 64-bit VBA do, whatever the signs of rate and pmt, and raises 5 where no number of periods
' exists. The controls have rate and pmt of the same sign, or a rate of 0.
' tbrun --tests runs each case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    [TestCase]
    Public Sub Control_PositivePmt()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPer(0.01, 100, -1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 10.5886444594232) < 0.000001
    End Sub

    [TestCase]
    Public Sub Control_RateZero()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPer(0, -100, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 10) < 0.000001
    End Sub

    [TestCase]
    Public Sub Control_SameSigns()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPer(0.01, 100, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - -9.57859403981317) < 0.000001
    End Sub

    [TestCase]
    Public Sub Loan_ReturnsPeriods()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPer(0.01, -100, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 10.5886444594232) < 0.000001
    End Sub

    [TestCase]
    Public Sub CarLoan_ReturnsPeriods()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPer(0.1 / 12, -500, 20000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 48.8582651211073) < 0.000001
    End Sub

    [TestCase]
    Public Sub LoanWithBalance_ReturnsPeriods()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPer(0.01, -100, 1000, 100)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 11.5886444594232) < 0.000001
    End Sub

    [TestCase]
    Public Sub LoanDueAtStart_ReturnsPeriods()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPer(0.01, -100, 1000, 0, 1)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 10.4781450851168) < 0.000001
    End Sub

    [TestCase]
    Public Sub SavingsPlan_ReturnsPeriods()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPer(0.01, -100, 0, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 9.57859403981317) < 0.000001
    End Sub

    [TestCase]
    Public Sub NegativeRate_ReturnsPeriods()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPer(-0.5, 100, -1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 2.58496250072116) < 0.000001
    End Sub

    [TestCase]
    Public Sub PmtBelowInterest_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPer(0.01, -1, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub PmtZero_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPer(0.01, 0, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub RateMinusOne_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPer(-1, -100, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

End Module
```

**Expected behavior**
The number of periods VB6 and 64-bit VBA return, whatever the signs of *rate* and *pmt*, and 5 where no number of periods exists.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1064

**Additional context**
Severity: high. `NPer` fails for a loan, its main use. An error is raised, so no wrong value reaches the program.

A 64-bit build gives the same results. Also on BETA 1010. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

Related: the queued entry on refused arguments (`argument-errors-unspecified-error`) covers `NPer` with a *rate* and a *pmt* of 0 (-2147467259; VB 5).

What does not reproduce it: a *rate* and a *pmt* of the same sign (`NPer(0.01, 100, -1000)` is 10.5886444594232, and `NPer(0.01, 100, 1000)` is -9.57859403981317, as in VB6); a *rate* of 0 (`NPer(0, -100, 1000)` is 10). Changing the signs of *pmt*, *pv* and *fv* together leaves the number of periods the same, so it works round the error: `NPer(0.01, 100, -1000, -100)` is 11.5886444594232, `NPer(0.01, 100, -1000, 0, 1)` is 10.4781450851168 and `NPer(0.01, 100, 0, -1000)` is 9.57859403981306 (VB6: 9.57859403981317), which is, to the last digit or two, what VB6 returns for `NPer(0.01, -100, 1000, 100)`, `NPer(0.01, -100, 1000, 0, 1)` and `NPer(0.01, -100, 0, 1000)`.

<!-- Reproducer: bugs/nper-opposite-signs-overflow/ (mode test: `tbrun --tests`; expect lists the three PASS and nine FAIL lines); verified on BETA 1064 by `bug_repro.mjs verify` and the same nine fail with `run --arch win64`, 2026-12-26; run on BETA 1010, 32-bit and 64-bit, with `bug_repro.mjs run`; 64-bit VBA's numbers from the run-time errors data (`errors.mjs run`, all four runtimes). VB6 side in vb6/ (VB6 6.0). The sign-reversal results are from scratch `tbrun` probes on BETA 1064, both builds, and `vb6run`, 2026-12-26, not kept, after a bug report received that day gave `NPer(0.01, -100, 1000)`, expected 10.588644. Stated in the Common Errors section (rows `bug: nper-opposite-signs-overflow` in errors/VBA.Financial.yml) and a NOTE by hand above it (the failure and the sign reversal) on docs/Reference/Default/VBA/Financial/NPer.md; when fixed, the first row's cases move to the quiet cases, the others become a row of 5, and the generated NOTEs and the hand NOTE go. Found 2026-10-28 by batch 9 of WIP.Errors.md; owner, 2026-10-28: a bug. -->
