Filed as [twinbasic/twinbasic#2615](https://github.com/twinbasic/twinbasic/issues/2615).

## An index out of range on a fixed-size array member of a UDT raises -2147467259, *Unspecified error*, where VB6 raises error 9

**Describe the bug**
An index outside the bounds of a fixed-size array that is a member of a user-defined type, as in `u.A(4) = 1` where the type declares `A(1 To 3) As Long`, raises error -2147467259 (`&H80004005`), *Unspecified error*, where VB6 raises error 9, *Subscript out of range*. A handler that tests for 9 does not recognise it. Observed in a run in the IDE, in built exes (32-bit and 64-bit) and in the compiler's test mode.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `udt-array-member-subscript-error.twinproj` (attached as `udt-array-member-subscript-error.zip`).
2. Run its test cases, the module below. On BETA 1010 the four controls pass (an array that is not in a UDT, local or at module level; an index in range; a dynamic array member of a UDT, which raises 9) and the seven cases on a fixed-size array member fail with `Actual: -2147467259`: a write above the upper bound, below the lower bound, a read, a two-dimensional member, a module-level UDT and an element of an array of UDTs; `Err.Description` is *Unspecified error*.

The module is meant to be adapted as a regression test. Each case asserts VB6's result, which the attached VB6 project (`udt-array-member-subscript-error-vb6.zip`) prints: 9, *Subscript out of range*, in every case.
```vb
' Regression tests: an index out of range on an array that is a member of a
' user-defined type raises error 9, "Subscript out of range", as it does on an
' array that is not in a UDT. Expected numbers are VB6's (the VB6 project beside
' this one prints them). tbrun --tests runs each case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    Private Type Holder
        X As Long
        A(1 To 3) As Long
        M(1 To 2, 1 To 2) As Long
        D() As Long
    End Type

    Private ModuleLevel As Holder
    Private ModuleArray(1 To 3) As Long

    ' Controls: an array that is not in a UDT, and an index in range.
    [TestCase]
    Public Sub PlainArray_WriteAboveRange_Raises9()
        Dim a(1 To 3) As Long
        On Error Resume Next
        a(4) = 1
        Assert.Strict.AreEqual 9&, Err.Number
    End Sub

    [TestCase]
    Public Sub ModuleLevelArray_WriteAboveRange_Raises9()
        On Error Resume Next
        ModuleArray(4) = 1
        Assert.Strict.AreEqual 9&, Err.Number
    End Sub

    [TestCase]
    Public Sub UdtMember_WriteInRange_Stores()
        Dim u As Holder
        u.A(3) = 7
        Assert.Strict.AreEqual 7&, u.A(3)
    End Sub

    ' An index out of range on a member of a UDT.
    [TestCase]
    Public Sub UdtMember_WriteAboveRange_Raises9()
        Dim u As Holder
        On Error Resume Next
        u.A(4) = 1
        Assert.Strict.AreEqual 9&, Err.Number
    End Sub

    [TestCase]
    Public Sub UdtMember_WriteBelowRange_Raises9()
        Dim u As Holder
        On Error Resume Next
        u.A(0) = 1
        Assert.Strict.AreEqual 9&, Err.Number
    End Sub

    [TestCase]
    Public Sub UdtMember_ReadAboveRange_Raises9()
        Dim u As Holder
        Dim r As Long
        On Error Resume Next
        r = u.A(4)
        Assert.Strict.AreEqual 9&, Err.Number
    End Sub

    [TestCase]
    Public Sub UdtMember_TwoDimensions_Raises9()
        Dim u As Holder
        On Error Resume Next
        u.M(1, 3) = 1
        Assert.Strict.AreEqual 9&, Err.Number
    End Sub

    [TestCase]
    Public Sub UdtDynamicMember_WriteAboveRange_Raises9()
        Dim u As Holder
        ReDim u.D(1 To 3)
        On Error Resume Next
        u.D(4) = 1
        Assert.Strict.AreEqual 9&, Err.Number
    End Sub

    [TestCase]
    Public Sub ModuleLevelUdtMember_WriteAboveRange_Raises9()
        On Error Resume Next
        ModuleLevel.A(4) = 1
        Assert.Strict.AreEqual 9&, Err.Number
    End Sub

    [TestCase]
    Public Sub UdtArrayElementMember_WriteAboveRange_Raises9()
        Dim us(1 To 2) As Holder
        On Error Resume Next
        us(1).A(4) = 1
        Assert.Strict.AreEqual 9&, Err.Number
    End Sub

    [TestCase]
    Public Sub UdtMember_ErrorDescription()
        Dim u As Holder
        On Error Resume Next
        u.A(4) = 1
        Assert.Strict.AreEqual "Subscript out of range", Err.Description
    End Sub

End Module
```

**Expected behavior**
Error 9, *Subscript out of range*, as VB6 raises in every case above, and as twinBASIC raises for a fixed-size array that is not in a UDT and for a dynamic array member of a UDT.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
The same on BETA 1007. Found while checking the fix of #2521 ("An assignment to an element of a public array field of a class crashes the compiler"), whose report said that an assignment to an element of an array member of a UDT, `u.A(1) = 5`, compiles; it does, and an index in range works.

Severity: low to moderate. An error is raised wherever VB6 raises one, so no failure goes unreported, but a handler that tests for 9 does not recognise it, and *Unspecified error* does not say what is wrong.

<!-- Reproducer: bugs/udt-array-member-subscript-error/ (mode test: `tbrun --tests`; expect lists the four PASS and seven FAIL lines, each FAIL with the number or text BETA 1010 gives); verified on BETA 1010 by `bug_repro.mjs verify`. The same numbers in an IDE run and in exes (tbrun --exe, win32 and win64) and in an IDE run on BETA 1007, from a scratch probe not kept. VB6 side in vb6/ (VB6 6.0): `bug_repro.mjs vb6` prints 9 for all nine. No page states the error number: docs/Reference/Core/Type.md describes fixed-size arrays in a UDT without it. -->
