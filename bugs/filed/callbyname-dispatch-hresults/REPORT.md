Filed as [twinbasic/twinbasic#2594](https://github.com/twinbasic/twinbasic/issues/2594).

## A COM object's own error reaches `CallByName` and a late-bound property assignment as &H80020009, *Exception occurred.*

**Describe the bug**
When a COM object such as a `Scripting.Dictionary` raises an error of its own, a late-bound method call gets the object's number, as in VB6: `d.Add "x", 2` on a dictionary that holds `"x"` raises 457, *This key is already associated with an element of this collection*. The same call through `CallByName`, with any call type, and a late-bound property assignment, raise -2147352567 (`&H80020009`, `DISP_E_EXCEPTION`), *Exception occurred.*, instead:
- `CallByName d, "Add", VbMethod, "x", 2`: VB6 and 64-bit VBA raise 457.
- `CallByName d, "Remove", VbMethod, "nope"`: VB6 and 64-bit VBA raise 32811, which the late-bound statement `d.Remove "nope"` raises in twinBASIC too.
- `d.CompareMode = 1` on a dictionary that has items, and `CallByName d, "CompareMode", VbLet, 1`: VB6 and 64-bit VBA raise 5.

Also, `CallByName(d, "", VbGet)`, with a zero-length name, raises 438, *Object doesn't support this property or method*, where VB6 and 64-bit VBA raise 450, *Wrong number of arguments or invalid property assignment*.

Related: the queued entry *An error raised with a constant number, in a member called late-bound, reaches the caller as &H80020009, Exception occurred.* is the same number for a twinBASIC member's `Err.Raise`; this one is a COM object's error, which a late-bound method statement already gets right. The queued entry *A failure code from a late-bound call is raised as the HRESULT* covers `CallByName` with the wrong number of arguments (450) and arguments given to a property that takes none (451). Observed in the compiler's test mode and in built exes, 32-bit and 64-bit.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `callbyname-dispatch-hresults.twinproj` (attached as `callbyname-dispatch-hresults.zip`).
2. Run its test cases, the module below. On BETA 1010 the three controls pass and the other five fail: four with -2147352567 and the empty name with 438.

The module is meant to be adapted as a regression test. Each case asserts VB6's number, which the attached VB6 project (`callbyname-dispatch-hresults-vb6.zip`) prints; 64-bit VBA raises the same numbers.
```vb
' Regression tests: an error a COM object raises reaches CallByName, and a late-bound property
' assignment, as the object's own number, as it reaches a late-bound method call, and as VB6
' and 64-bit VBA give it (the VB6 project beside this one prints them); CallByName with an empty
' name raises 450. The object is a Scripting.Dictionary. tbrun --tests runs each case and prints
' PASS or FAIL.
[TestFixture]
Module RegressionTests

    Private Function NewDictionary() As Object
        Set NewDictionary = CreateObject("Scripting.Dictionary")
    End Function

    ' Controls: a late-bound method call gets the object's own number, and CallByName of a
    ' name the object does not have raises 438.
    [TestCase]
    Public Sub LateBound_AddExistingKey_Raises457()
        Dim D As Object
        Set D = NewDictionary()
        D.Add "x", 1
        On Error Resume Next
        D.Add "x", 2
        Assert.Strict.AreEqual 457&, Err.Number
    End Sub

    [TestCase]
    Public Sub LateBound_RemoveMissingKey_Raises32811()
        Dim D As Object
        Set D = NewDictionary()
        On Error Resume Next
        D.Remove "nope"
        Assert.Strict.AreEqual 32811&, Err.Number
    End Sub

    [TestCase]
    Public Sub CallByName_UnknownName_Raises438()
        Dim D As Object
        Dim V As Variant
        Set D = NewDictionary()
        On Error Resume Next
        V = CallByName(D, "Nope", VbGet)
        Assert.Strict.AreEqual 438&, Err.Number
    End Sub

    ' The defect: the object's own error arrives as -2147352567, Exception occurred.
    [TestCase]
    Public Sub CallByName_AddExistingKey_Raises457()
        Dim D As Object
        Set D = NewDictionary()
        D.Add "x", 1
        On Error Resume Next
        CallByName D, "Add", VbMethod, "x", 2
        Assert.Strict.AreEqual 457&, Err.Number
    End Sub

    [TestCase]
    Public Sub CallByName_RemoveMissingKey_Raises32811()
        Dim D As Object
        Set D = NewDictionary()
        On Error Resume Next
        CallByName D, "Remove", VbMethod, "nope"
        Assert.Strict.AreEqual 32811&, Err.Number
    End Sub

    [TestCase]
    Public Sub LateBound_CompareModeAfterAdd_Raises5()
        Dim D As Object
        Set D = NewDictionary()
        D.Add "x", 1
        On Error Resume Next
        D.CompareMode = 1
        Assert.Strict.AreEqual 5&, Err.Number
    End Sub

    [TestCase]
    Public Sub CallByName_CompareModeAfterAdd_Raises5()
        Dim D As Object
        Set D = NewDictionary()
        D.Add "x", 1
        On Error Resume Next
        CallByName D, "CompareMode", VbLet, 1
        Assert.Strict.AreEqual 5&, Err.Number
    End Sub

    ' The defect: an empty name raises 438, where VB6 raises 450.
    [TestCase]
    Public Sub CallByName_EmptyName_Raises450()
        Dim D As Object
        Dim V As Variant
        Set D = NewDictionary()
        On Error Resume Next
        V = CallByName(D, "", VbGet)
        Assert.Strict.AreEqual 450&, Err.Number
    End Sub

End Module
```

**Expected behavior**
The object's own error number, as a late-bound method statement already gives it, and as VB6 and 64-bit VBA give it through `CallByName` and a late-bound property assignment; 450 for an empty name.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: low. Code that calls an object by name, or sets its properties late-bound, cannot tell its errors apart: every one is *Exception occurred.*

A 64-bit build gives the same results. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

What does not reproduce it: a late-bound method statement (`d.Add "x", 2` raises 457, `d.Remove "nope"` 32811); `CallByName` of a name the object does not have, which raises 438 in all four.

<!-- Reproducer: bugs/callbyname-dispatch-hresults/ (mode test: `tbrun --tests`; expect lists the three PASS and five FAIL lines); run on BETA 1010 with `bug_repro.mjs run`; 64-bit from the run-time errors data (`errors.mjs run`). VB6 side in vb6/ (VB6 6.0): `bug_repro.mjs vb6` prints 457, 32811, 438, 457, 32811, 5, 5 and 450. Stated in the Common Errors section of CallByName (rows `bug: callbyname-dispatch-hresults`), from errors/VBA.Interaction.yml; when fixed, each row's `error` becomes VB's number and its `vb6` and `bug` go. Found 2026-10-22 by batch 6a of WIP.Errors.md. -->
