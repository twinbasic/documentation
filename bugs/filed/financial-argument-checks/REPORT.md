Filed as [twinbasic/twinbasic#2587](https://github.com/twinbasic/twinbasic/issues/2587).

## `IPmt`, `PPmt`, `MIRR`, `NPV`, `DDB`, `Pmt`, `FV`, `PV` and `SLN` check their arguments differently from 64-bit VBA

**Describe the bug**
Given these arguments, the Financial functions do something other than 64-bit VBA:
- `IPmt` and `PPmt` take any *per*. For a *per* of 0 or less, or of *nper* + 1 or more, they return a value computed for a period outside the annuity (`IPmt(0.01, 0, 10, 1000)` is -10.946357193576) and raise nothing; VB raises 5, *Invalid procedure call or argument*.
- `MIRR` returns -1 for *values* of one element and a rate for a *finance_rate* or *reinvest_rate* of -1, where VB raises 5; and infinity or NaN for *values* with no element less than 0, where VB raises 11, *Division by zero*.
- `NPV` returns NaN for a *rate* of -1; VB raises 5.
- `DDB` raises -2147467259 (`&H80004005`), *Unspecified error*, for a *life* greater than 0 and less than 1; VB returns the depreciation (`DDB(1000, 100, 0.5, 0.5)` is 900).
- `Pmt` and `PPmt` raise 11 for an *nper* of 0; VB raises 5.
- With a *rate* of -1, `FV` raises 5 for a negative *nper*, where 64-bit VBA raises 6, *Overflow* (VB6 11), and `PV` raises -2147467259, where 64-bit VBA returns 0 for an *nper* of 0 and raises 11 for a positive *nper* and 6 for a negative one (VB6 raises nothing, and returns 0, infinity or NaN).
- `SLN` returns infinity for a result beyond the range of a `Double` (`SLN(1000, 100, 1E-308)`), where 64-bit VBA raises 6 (VB6 returns infinity).

**To Reproduce**
Steps to reproduce the behavior:
1. Open `financial-argument-checks.twinproj` (attached as `financial-argument-checks.zip`).
2. Run its test cases, the module below. On BETA 1010 the three controls pass and the other sixteen fail.

The module is meant to be adapted as a regression test. Each case asserts 64-bit VBA's number. The attached VB6 project (`financial-argument-checks-vb6.zip`) prints VB6's, which are the same but for the four cases of `FV`, `PV` and `SLN` that the list above gives.
```vb
' Regression tests: the Financial functions check their arguments as 64-bit VBA does: 5 for a
' period outside 1 to nper (IPmt, PPmt), for an nper of 0 (Pmt, PPmt), for MIRR of one element
' or a rate of -1, and for NPV at a rate of -1; 11 for MIRR with no payment; a DDB of a life
' below 1; and with a rate of -1, FV's 6 and PV's 0, 11 and 6; SLN's 6 for an infinite result.
' VB6 agrees but for FV (11), PV and SLN (no error, infinity). The controls pass in all.
' tbrun --tests runs each case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    [TestCase]
    Public Sub Control_IPmtLastPeriod()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = IPmt(0.01, 10.9999999, 10, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
    End Sub

    [TestCase]
    Public Sub Control_PmtRateMinusTwo_Raises11()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Pmt(-2, 10, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 11&, E
    End Sub

    [TestCase]
    Public Sub Control_DDBLifeOne()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = DDB(1000, 100, 1, 0.5)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 900) < 0.000001
    End Sub

    [TestCase]
    Public Sub IPmt_PerZero_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = IPmt(0.01, 0, 10, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub IPmt_PerNperPlusOne_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = IPmt(0.01, 11, 10, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub PPmt_PerZero_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = PPmt(0.01, 0, 10, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub PPmt_PerNperPlusOne_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = PPmt(0.01, 11, 10, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub Pmt_NperZero_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Pmt(0.01, 0, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub PPmt_NperZero_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = PPmt(0.01, 1, 0, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub MIRR_OneElement_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        ReDim A(0)
        A(0) = -100
        R = MIRR(A, 0.1, 0.1)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub MIRR_ReinvestRateMinusOne_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        ReDim A(2)
        A(0) = -100
        A(1) = 50
        A(2) = 60
        R = MIRR(A, 0.1, -1)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub MIRR_NoPayment_Raises11()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        ReDim A(1)
        A(0) = 100
        A(1) = 110
        R = MIRR(A, 0.1, 0.1)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 11&, E
    End Sub

    [TestCase]
    Public Sub NPV_RateMinusOne_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        ReDim A(2)
        A(0) = -100
        A(1) = 50
        A(2) = 60
        R = NPV(-1, A)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub DDB_LifeBelowOne_Returns900()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = DDB(1000, 100, 0.5, 0.5)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 900) < 0.000001
    End Sub

    [TestCase]
    Public Sub FV_RateMinusOneNegativeNper_Raises6()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = FV(-1, -1, -100)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 6&, E
    End Sub

    [TestCase]
    Public Sub PV_RateMinusOneNperZero_Returns0()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = PV(-1, 0, -100)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0) < 0.000001
    End Sub

    [TestCase]
    Public Sub PV_RateMinusOne_Raises11()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = PV(-1, 10, -100)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 11&, E
    End Sub

    [TestCase]
    Public Sub PV_RateMinusOneNegativeNper_Raises6()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = PV(-1, -1, -100)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 6&, E
    End Sub

    [TestCase]
    Public Sub SLN_InfiniteResult_Raises6()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = SLN(1000, 100, 1E-308)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 6&, E
    End Sub

End Module
```

**Expected behavior**
The numbers 64-bit VBA gives, as listed above. Where VB6 and 64-bit VBA differ (`FV`, `PV`, `SLN`), twinBASIC is to do as 64-bit VBA does.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: medium for `IPmt`, `PPmt`, `MIRR` and `NPV`, which return a value with no error for arguments VB refuses, so a mistake in a program goes unnoticed. Low for the rest: an error is raised where VB raises one, with another number, or (`DDB`) a value VB computes is refused.

A 64-bit build gives the same results. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

Related: the queued entry on refused arguments (`argument-errors-unspecified-error`) covers these functions' -2147467259 where VB raises 5.

What does not reproduce it: a *per* just below *nper* + 1 (`IPmt(0.01, 10.9999999, 10, 1000)`); `Pmt` with a *rate* of -2 and an even *nper* (11 in all); `DDB` with a *life* of 1. `PV` already raises 11 for a result beyond the range of a `Double`, as 64-bit VBA does (VB6 returns infinity).

<!-- Reproducer: bugs/financial-argument-checks/ (mode test: `tbrun --tests`; expect lists the three PASS and sixteen FAIL lines); run on BETA 1010, 32-bit and 64-bit, with `bug_repro.mjs run`; 64-bit VBA's numbers from the run-time errors data (`errors.mjs run`, all four runtimes). VB6 side in vb6/ (VB6 6.0). Stated in the Common Errors sections (rows `bug: financial-argument-checks` in errors/VBA.Financial.yml) of DDB, FV, IPmt, MIRR, NPV, PPmt, PV, Pmt and SLN under docs/Reference/Default/VBA/Financial/, and in WARNINGs (BETA 1010) on IPmt, PPmt, MIRR and NPV for the values returned with no error; when fixed, each row becomes a row of 64-bit VBA's number (DDB's to the quiet cases), and the NOTEs and WARNINGs go. Found 2026-10-28 by batch 9 of WIP.Errors.md; owner, 2026-10-28: a bug, twinBASIC to do as 64-bit VBA where VB6 and 64-bit VBA differ; PV's 11 for a result beyond the range of a Double is that, not a bug. -->
