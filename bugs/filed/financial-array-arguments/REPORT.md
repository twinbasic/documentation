Filed as [twinbasic/twinbasic#2586](https://github.com/twinbasic/twinbasic/issues/2586).

## `IRR`, `MIRR` and `NPV` end the program for an array that has never been sized, and raise &H8000FFFF for one of two dimensions

**Describe the bug**
Given a `Double` array that has never been sized (`Dim A() As Double` with no `ReDim`), or one emptied by `Erase`, `IRR`, `MIRR` and `NPV` end the program with an access violation, in a built exe and in the IDE, 32-bit and 64-bit. In the compiler's test mode the case reports `NATIVE EXCEPTION: ACCESS_VIOLATION`. VB6 and 64-bit VBA raise 5, *Invalid procedure call or argument*.

Given an array of two dimensions, they raise -2147418113 (`&H8000FFFF`), *Catastrophic failure*, where VB raises 5.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `financial-array-arguments.twinproj` (attached as `financial-array-arguments.zip`).
2. Run its test cases, the module below. On BETA 1010 the three controls pass, the four unsized cases end with an access violation, and the three two-dimensional ones fail with `Err.Number` -2147418113.

The module is meant to be adapted as a regression test. Each case asserts VB6's number, which the attached VB6 project (`financial-array-arguments-vb6.zip`) prints; 64-bit VBA raises the same numbers.
```vb
' Regression tests: IRR, MIRR and NPV raise 5, Invalid procedure call or argument, for an
' array that has never been sized or has been erased, and for one of two dimensions, as VB6
' and 64-bit VBA do. On BETA 1010 the unsized cases end with an access violation. The
' controls are each function of a sized one-dimensional array.
' tbrun --tests runs each case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    [TestCase]
    Public Sub Control_IRR()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        ReDim A(1)
        A(0) = -100
        A(1) = 110
        R = IRR(A)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.1) < 0.000001
    End Sub

    [TestCase]
    Public Sub Control_MIRR()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        ReDim A(2)
        A(0) = -100
        A(1) = 50
        A(2) = 60
        R = MIRR(A, 0.1, 0.1)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - 0.0723805294763609) < 0.000001
    End Sub

    [TestCase]
    Public Sub Control_NPV()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        ReDim A(2)
        A(0) = -100
        A(1) = 50
        A(2) = 60
        R = NPV(0.1, A)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 0&, E
        Assert.Strict.IsTrue Abs(R - -4.50788880540947) < 0.000001
    End Sub

    [TestCase]
    Public Sub IRR_Unsized_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = IRR(A)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub IRR_Erased_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        ReDim A(1)
        A(0) = -100
        A(1) = 110
        Erase A
        R = IRR(A)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub MIRR_Unsized_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = MIRR(A, 0.1, 0.1)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub NPV_Unsized_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        R = NPV(0.1, A)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub IRR_TwoDimensions_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        B(0, 0) = -100
        B(1, 0) = 110
        B(0, 1) = -100
        B(1, 1) = 110
        R = IRR(B)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub MIRR_TwoDimensions_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        B(0, 0) = -100
        B(1, 0) = 110
        B(0, 1) = -100
        B(1, 1) = 110
        R = MIRR(B, 0.1, 0.1)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

    [TestCase]
    Public Sub NPV_TwoDimensions_Raises5()
        Dim A() As Double, B(1, 1) As Double
        Dim E As Long, R As Variant
        On Error Resume Next
        B(0, 0) = -100
        B(1, 0) = 110
        B(0, 1) = -100
        B(1, 1) = 110
        R = NPV(0.1, B)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 5&, E
    End Sub

End Module
```

**Expected behavior**
5, *Invalid procedure call or argument*, as VB6 and 64-bit VBA raise, for an array that has never been sized, has been erased, or has more than one dimension.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: high for the access violation: the program ends without a chance to save its data, and an array that is filled later, or emptied by `Erase`, is an ordinary state for one passed to these functions. Low for the two dimensions.

A 64-bit build gives the same results. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

What does not reproduce it: a sized one-dimensional array, whatever its lower bound (`Dim A(1 To 3) As Double` works).

<!-- Reproducer: bugs/financial-array-arguments/ (mode test: `tbrun --tests`; expect lists the three PASS lines, four FAIL lines with ACCESS_VIOLATION and three with -2147418113); run on BETA 1010, 32-bit and 64-bit, with `bug_repro.mjs run`; the crash also in built exes (`errors.mjs run`), and 64-bit VBA's numbers from the run-time errors data. VB6 side in vb6/ (VB6 6.0). Stated in a WARNING (BETA 1010) each on docs/Reference/Default/VBA/Financial/IRR.md, MIRR.md and NPV.md, for the crash, and in their Common Errors sections (rows `bug: financial-array-arguments` in errors/VBA.Financial.yml), for two dimensions; when fixed, the WARNINGs go, the unsized cases join a row of 5 with the two-dimensional ones, and the NOTEs go. Found 2026-10-28 by batch 9 of WIP.Errors.md; owner, 2026-10-28: a bug. -->
