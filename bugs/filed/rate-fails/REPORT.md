Filed as [twinbasic/twinbasic#2583](https://github.com/twinbasic/twinbasic/issues/2583).

## `Rate` raises -2147467259 for almost every annuity, and returns -2.1 for a lump sum where VB6 returns 0.1

**Describe the bug**
`Rate` raises -2147467259 (`&H80004005`), *Unspecified error*, for almost every annuity that VB6 and 64-bit VBA solve: a loan (`Rate(10, -100, 800)` is 0.0427749780351145 in VB6), a mortgage (`Rate(360, -600, 100000)`), a savings plan (`Rate(10, -100, 0, 1200)`), payments due at the start of the period, the signs reversed, a *guess* given, and a lump sum over ten periods (`Rate(10, 0, 1000, -2000)`). Of the annuities tried, it answers only some lump sums (a *pmt* of 0), such as those over one to four periods, and for an even number of periods it returns the wrong root: `Rate(2, 0, 100, -121)` and `Rate(4, 0, 100, -146.41)` are -2.1, where VB6 returns 0.1. (-2.1 also solves the equation, but no annuity has a rate below -1.)

Also:
- With an *nper* below 1 and a *pmt* of 0 it raises 5, *Invalid procedure call or argument*; VB6 returns the rate (`Rate(0.5, 0, 100, -110)` is 0.21).
- It does not check *guess*: a *guess* of `Null`, a string that is not a number, or an error value raises nothing, where VB raises 94, *Invalid use of Null*, and 13, *Type mismatch*.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `rate-fails.twinproj` (attached as `rate-fails.zip`).
2. Run its test cases, the module below. On BETA 1064 the three controls pass and the other twelve fail.

The module is meant to be adapted as a regression test. Each case asserts what VB6 returns or raises, which the attached VB6 project (`rate-fails-vb6.zip`) prints; 64-bit VBA raises the same numbers.
```vb
' Regression tests: Rate returns the rate of an annuity, as VB6 and 64-bit VBA do, for a loan,
' a mortgage, a savings plan, payments due at the start, a guess and an nper below 1, and
' the positive rate (0.1, not -2.1) of a lump sum over an even number of periods; and it raises
' 94 for a guess of Null and 13 for a guess that is not a number. The controls are two
' lump sums Rate answers rightly (one and three periods) and a Null nper.
' tbrun --tests runs each case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    [TestCase]
    Public Sub Control_PmtZeroOnePeriod()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(1, 0, 100, -110)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.1) < 0.000001
    End Sub

    [TestCase]
    Public Sub Control_PmtZeroThreePeriods()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(3, 0, 100, -133.1)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.1) < 0.000001
    End Sub

    [TestCase]
    Public Sub Control_NperNull_Raises94()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(Null, -100, 800)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 94&, E
    End Sub

    [TestCase]
    Public Sub PmtZeroTwoPeriods_ReturnsPositiveRate()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(2, 0, 100, -121)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.1) < 0.000001
    End Sub

    [TestCase]
    Public Sub PmtZeroFourPeriods_ReturnsPositiveRate()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(4, 0, 100, -146.41)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.1) < 0.000001
    End Sub

    [TestCase]
    Public Sub Loan_ReturnsRate()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(10, -100, 800)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.0427749780351) < 0.000001
    End Sub

    [TestCase]
    Public Sub Mortgage_ReturnsRate()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(360, -600, 100000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.0050058250068) < 0.000001
    End Sub

    [TestCase]
    Public Sub DueAtStart_ReturnsRate()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(10, -100, 800, 0, 1)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.053446167382) < 0.000001
    End Sub

    [TestCase]
    Public Sub SavingsPlan_ReturnsRate()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(10, -100, 0, 1200)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.0398902762) < 0.000001
    End Sub

    [TestCase]
    Public Sub SignsReversed_ReturnsRate()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(10, 100, -800)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.0427749780351) < 0.000001
    End Sub

    [TestCase]
    Public Sub PmtZeroTenPeriods_ReturnsRate()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(10, 0, 1000, -2000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.0717734625363) < 0.000001
    End Sub

    [TestCase]
    Public Sub WithGuess_ReturnsRate()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(10, -100, 800, 0, 0, 0.04)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.0427749780351) < 0.000001
    End Sub

    [TestCase]
    Public Sub NperBelowOne_ReturnsRate()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(0.5, 0, 100, -110)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.21) < 0.000001
    End Sub

    [TestCase]
    Public Sub GuessNull_Raises94()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(1, 0, 100, -110, 0, Null)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 94&, E
    End Sub

    [TestCase]
    Public Sub GuessString_Raises13()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(1, 0, 100, -110, 0, "abc")
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 13&, E
    End Sub

End Module
```

**Expected behavior**
The rate VB6 and 64-bit VBA return, found from the default *guess* of 0.1 or from the one given: 0.0427749780351145 for `Rate(10, -100, 800)`, 0.1 for `Rate(2, 0, 100, -121)`, 0.21 for `Rate(0.5, 0, 100, -110)`; and 94 or 13 for a *guess* of `Null` or one that is not a number.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1064

**Additional context**
Severity: high. `Rate` cannot be used for a loan or a savings plan, its main use, and where it does answer it can return a rate below -1 with no error.

A 64-bit build gives the same results. Also on BETA 1010. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

Related: the queued entry on refused arguments (`argument-errors-unspecified-error`) covers `Rate`'s -2147467259 where VB raises 5 or 6 (no result in 20 tries, an *nper* of 0 or less); this one is about the annuities that have a rate.

What does not reproduce it: a lump sum over one or three periods (`Rate(1, 0, 100, -110)` and `Rate(3, 0, 100, -133.1)` are 0.1); `Null` in *nper*, *pmt* or *pv* (94 in all).

<!-- Reproducer: bugs/rate-fails/ (mode test: `tbrun --tests`; expect lists the three PASS and twelve FAIL lines); verified on BETA 1064 by `bug_repro.mjs verify` and the same twelve fail with `run --arch win64`, 2026-12-26; run on BETA 1010, 32-bit and 64-bit, with `bug_repro.mjs run`; 64-bit VBA's numbers from the run-time errors data (`errors.mjs run`, all four runtimes). VB6 side in vb6/ (VB6 6.0): `bug_repro.mjs vb6` prints VB6's number and value for each case. A bug report received 2026-12-26 gave `Rate(12, -100, 1000)`, expected 0.0292285: a scratch `tbrun` probe on BETA 1064, not kept, raised -2147467259 for it in both builds, with and without a *guess* of 0.1, and `vb6run` printed 2.92285407691343E-02. Stated in the Common Errors section (rows `bug: rate-fails` in errors/VBA.Financial.yml) and a WARNING (the failure for a *pmt* other than 0, then the wrong root) of docs/Reference/Default/VBA/Financial/Rate.md; when fixed, the rows' cases move to the quiet cases (the *guess* ones to rows of 94 and 13), and the NOTEs and the WARNING go. Found 2026-10-28 by batch 9 of WIP.Errors.md; owner, 2026-10-28: a bug. -->
