Filed as [twinbasic/twinbasic#2585](https://github.com/twinbasic/twinbasic/issues/2585).

## `Null` in an optional argument of a Financial function raises 13, where VB6 raises 94

**Describe the bug**
Given `Null` as an optional argument --- *pv*, *fv* or *type* of `FV`, `PV`, `Pmt`, `NPer`, `IPmt`, `PPmt` and `Rate`, or *factor* of `DDB` --- these functions raise 13, *Type mismatch*. VB6 and 64-bit VBA raise 94, *Invalid use of Null*, as twinBASIC itself does for `Null` in a required argument.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `financial-null-optional-argument.twinproj` (attached as `financial-null-optional-argument.zip`).
2. Run its test cases, the module below. On BETA 1010 the three controls pass and the other nine fail, each with `Err.Number` 13.

The module is meant to be adapted as a regression test. Each case asserts VB6's number, which the attached VB6 project (`financial-null-optional-argument-vb6.zip`) prints; 64-bit VBA raises the same numbers.
```vb
' Regression tests: a Null optional argument of a Financial function (pv, fv, type, factor)
' raises 94, Invalid use of Null, as VB6 and 64-bit VBA do. The controls are a Null required
' argument (94), a string that is not a number (13) and a number in the optional argument.
' tbrun --tests runs each case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    [TestCase]
    Public Sub Control_RequiredNull_Raises94()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = FV(Null, 10, -100)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 94&, E
    End Sub

    [TestCase]
    Public Sub Control_OptionalString_Raises13()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = FV(0.01, 10, -100, "abc")
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 13&, E
    End Sub

    [TestCase]
    Public Sub Control_OptionalNumber()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = FV(0.01, 10, -100, 1000)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
    End Sub

    [TestCase]
    Public Sub FV_PvNull_Raises94()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = FV(0.01, 10, -100, Null)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 94&, E
    End Sub

    [TestCase]
    Public Sub FV_TypeNull_Raises94()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = FV(0.01, 10, -100, 0, Null)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 94&, E
    End Sub

    [TestCase]
    Public Sub PV_FvNull_Raises94()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = PV(0.01, 10, -100, Null)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 94&, E
    End Sub

    [TestCase]
    Public Sub Pmt_FvNull_Raises94()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Pmt(0.01, 10, 1000, Null)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 94&, E
    End Sub

    [TestCase]
    Public Sub NPer_TypeNull_Raises94()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPer(0.01, 100, -1000, 0, Null)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 94&, E
    End Sub

    [TestCase]
    Public Sub IPmt_FvNull_Raises94()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = IPmt(0.01, 1, 10, 1000, Null)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 94&, E
    End Sub

    [TestCase]
    Public Sub PPmt_TypeNull_Raises94()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = PPmt(0.01, 1, 10, 1000, 0, Null)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 94&, E
    End Sub

    [TestCase]
    Public Sub Rate_TypeNull_Raises94()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = Rate(1, 0, 100, -110, Null)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 94&, E
    End Sub

    [TestCase]
    Public Sub DDB_FactorNull_Raises94()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = DDB(1000, 100, 5, 1, Null)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 94&, E
    End Sub

End Module
```

**Expected behavior**
94, *Invalid use of Null*, as VB6 and 64-bit VBA raise.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: low. An error is raised where VB raises one, with another number.

A 64-bit build gives the same results. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

What does not reproduce it: `Null` in a required argument (94 in all); a string that is not a number in an optional argument (13 in all).

<!-- Reproducer: bugs/financial-null-optional-argument/ (mode test: `tbrun --tests`; expect lists the three PASS and nine FAIL lines); run on BETA 1010, 32-bit and 64-bit, with `bug_repro.mjs run`; 64-bit VBA's numbers from the run-time errors data (`errors.mjs run`, all four runtimes). VB6 side in vb6/ (VB6 6.0). Stated in the Common Errors sections (rows `bug: financial-null-optional-argument` in errors/VBA.Financial.yml) of DDB, FV, IPmt, NPer, PPmt, PV, Pmt and Rate under docs/Reference/Default/VBA/Financial/; when fixed, each row becomes a row of 94 and its NOTE goes. Found 2026-10-28 by batch 9 of WIP.Errors.md; owner, 2026-10-28: a bug. -->
