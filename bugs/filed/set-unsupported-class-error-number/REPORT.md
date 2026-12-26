Filed as [twinbasic/twinbasic#2619](https://github.com/twinbasic/twinbasic/issues/2619).

## `Set` to a class or interface the object does not support raises -2147467262, where VB6 raises 13

**Describe the bug**
Assigning an object with `Set` to a variable of a class or interface that the object does not support fails at run time. VB6 raises error 13, *Type mismatch*. twinBASIC raises -2147467262, the `HRESULT` `E_NOINTERFACE` (*No such interface supported*), so a handler that tests for 13 does not recognise it. It happens for a twinBASIC class, an interface, a COM object (`Scripting.Dictionary` to `Collection`) and a `Variant` that holds the object. It was observed in IDE runs and in built exes, in a 32-bit and a 64-bit build.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `set-unsupported-class-error-number.twinproj` (attached as `set-unsupported-class-error-number.zip`). Its module `SetToUnsupportedTypeTests`, below, has one `[TestCase]` for each kind of source, asserting the error 13, and a control.
2. Run the test cases. The first four fail, with `Err.Number` -2147467262; the control, a `Set` to the object's own class, passes.
```vb
Class ClsA
    Public X As Long
End Class

Class ClsB
    Public Y As Long
End Class

Interface IFoo
    Sub Hello()
End Interface

[TestFixture]
Module SetToUnsupportedTypeTests

    [TestCase]
    Public Sub SetToOtherClass_Raises13()
        Dim o As Object = New ClsA
        Dim b As ClsB
        On Error Resume Next
        Set b = o
        Assert.Strict.AreEqual 13, Err.Number              ' VB6: 13
    End Sub

    [TestCase]
    Public Sub SetToInterfaceTheClassLacks_Raises13()
        Dim o As Object = New ClsA
        Dim f As IFoo
        On Error Resume Next
        Set f = o
        Assert.Strict.AreEqual 13, Err.Number              ' VB6: 13
    End Sub

    [TestCase]
    Public Sub SetDictionaryToCollection_Raises13()
        Dim o As Object = CreateObject("Scripting.Dictionary")
        Dim c As Collection
        On Error Resume Next
        Set c = o
        Assert.Strict.AreEqual 13, Err.Number              ' VB6: 13
    End Sub

    [TestCase]
    Public Sub SetFromVariantHoldingOtherClass_Raises13()
        Dim v As Variant
        Dim b As ClsB
        Set v = New ClsA
        On Error Resume Next
        Set b = v
        Assert.Strict.AreEqual 13, Err.Number              ' VB6: 13
    End Sub

    [TestCase]
    Public Sub SetToOwnClass_RaisesNothing()
        Dim o As Object = New ClsB
        Dim b As ClsB
        On Error Resume Next
        Set b = o
        Assert.Strict.AreEqual 0, Err.Number
    End Sub

End Module
```

**Expected behavior**
Error 13, *Type mismatch*, as in VB6, so that code ported from VB6 which handles 13 keeps working. The reproducer's `vb6/` project builds the same four assignments and prints error 13 for each (attached as `set-unsupported-class-error-number-vb6.zip`).

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
BETA 1007 gives the same results, and so do IDE runs and built exes, 32-bit and 64-bit. `TypeOf o Is ClsB` is False for these objects and can be tested first. Severity: low. An error is raised, and only the number differs.

<!-- Reproducer: bugs/set-unsupported-class-error-number/ (mode test: `tbrun --tests` runs the five cases; expect lists the four FAIL and one PASS line); verify reproduces on BETA 1010 and on BETA 1007; VB6 side in vb6/ (Module1.bas, ClsA, ClsB and IFoo). docs/Reference/Data-Types/Object.md carries the callout for it (the NOTE under Assigning); when a fixed build is released, the callout goes. Found 2026-10-18 while writing the Data Types pages; owner-approved. -->
