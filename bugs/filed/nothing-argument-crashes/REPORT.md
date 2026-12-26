Filed as [twinbasic/twinbasic#2625](https://github.com/twinbasic/twinbasic/issues/2625).

## `ConvertIconToBitmap`, `GetInheritedOwner`, `AddCustomBinder` and `AddCustomBinderObject` end the program when given `Nothing`

**Describe the bug**
Five calls end the program with an access violation, in a built exe and in the IDE, 32-bit and 64-bit; in the compiler's test mode the case reports `NATIVE EXCEPTION: ACCESS_VIOLATION`:

- `ConvertIconToBitmap(Nothing)`. Given any other object that is not an icon (a `Collection`, a bitmap picture) it raises -2147467259, as it should.
- `GetInheritedOwner(Nothing)`, and `GetInheritedOwner` of an object that is not a control: a `Collection` in both builds, a `Scripting.Dictionary` in a 64-bit build (in a 32-bit one it returns).
- `TbExpressionService.AddCustomBinder Nothing`.
- `TbExpressionService.AddCustomBinderObject "D", Nothing`.
- `V = RuntimeCreateGetMessageHook()`, a `Let` of the hook object into a `Variant`. `Set V = RuntimeCreateGetMessageHook()` works, and so does a `Let` of the same object held in a variable declared `As IGetMessageHook`; a `Let` of an object of a twinBASIC class behind an interface without `IDispatch` stores it with no error, so the fault is in the hook object.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `nothing-argument-crashes.twinproj` (attached as `nothing-argument-crashes.zip`).
2. Run its test cases, the module below. On BETA 1010 the three controls pass and the other seven end with an access violation; the `Scripting.Dictionary` case passes in a 32-bit build.

The module is meant to be adapted as a regression test. A case asserts only that an error is raised (or, for `GetInheritedOwner`, that it returns `Nothing`), not which: VB6 and VBA have none of these procedures.
```vb
' Regression tests: given Nothing, or an object they cannot use, ConvertIconToBitmap,
' GetInheritedOwner, TbExpressionService.AddCustomBinder and AddCustomBinderObject raise a
' run-time error (or, for GetInheritedOwner, return Nothing) instead of ending the program
' with an access violation; and the object RuntimeCreateGetMessageHook returns can be
' assigned to a Variant without Set, as any other object without IDispatch can. On BETA 1010
' each case but the controls ends with an access violation, 32-bit and 64-bit.
' tbrun --tests runs each case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    Private Declare PtrSafe Function LoadIconW Lib "user32" (ByVal Inst As LongPtr, ByVal Name As LongPtr) As LongPtr

    ' The controls: each procedure working, or refusing an argument with an error.
    [TestCase]
    Public Sub Control_ConvertIconToBitmap_Icon()
        Dim Icon As StdPicture = CreateStdPictureFromHandle(LoadIconW(0, 32512), vbPicTypeIcon, False)
        Assert.Strict.AreEqual CLng(vbPicTypeBitmap), CLng(ConvertIconToBitmap(Icon).Type)
    End Sub

    [TestCase]
    Public Sub Control_ConvertIconToBitmap_NotAPicture_Raises()
        Dim E As Long, R As Object
        On Error Resume Next
        Set R = ConvertIconToBitmap(New Collection)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual -2147467259, E
    End Sub

    [TestCase]
    Public Sub Control_AddCustomBinderObject_Object()
        Dim S As New TbExpressionService
        S.AddCustomBinderObject "D", CreateObject("Scripting.Dictionary")
        Assert.Strict.AreEqual 0, CInt(S.Compile("D.Count").Evaluate())
    End Sub

    [TestCase]
    Public Sub ConvertIconToBitmap_Nothing_RaisesAnError()
        Dim E As Long, R As Object
        On Error Resume Next
        Set R = ConvertIconToBitmap(Nothing)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreNotEqual 0&, E
    End Sub

    [TestCase]
    Public Sub GetInheritedOwner_Nothing_DoesNotCrash()
        Dim E As Long, R As Object
        On Error Resume Next
        Set R = GetInheritedOwner(Nothing)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.IsTrue E <> 0 Or R Is Nothing
    End Sub

    [TestCase]
    Public Sub GetInheritedOwner_Collection_DoesNotCrash()
        Dim E As Long, R As Object
        On Error Resume Next
        Set R = GetInheritedOwner(New Collection)
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.IsTrue E <> 0 Or R Is Nothing
    End Sub

    [TestCase]
    Public Sub GetInheritedOwner_Dictionary_DoesNotCrash()
        Dim E As Long, R As Object
        On Error Resume Next
        Set R = GetInheritedOwner(CreateObject("Scripting.Dictionary"))
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.IsTrue E <> 0 Or R Is Nothing
    End Sub

    [TestCase]
    Public Sub AddCustomBinder_Nothing_RaisesAnError()
        Dim S As New TbExpressionService
        Dim E As Long
        On Error Resume Next
        S.AddCustomBinder Nothing
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreNotEqual 0&, E
    End Sub

    [TestCase]
    Public Sub AddCustomBinderObject_Nothing_RaisesAnError()
        Dim S As New TbExpressionService
        Dim E As Long
        On Error Resume Next
        S.AddCustomBinderObject "D", Nothing
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreNotEqual 0&, E
    End Sub

    [TestCase]
    Public Sub RuntimeCreateGetMessageHook_LetIntoVariant_StoresTheObject()
        Dim V As Variant
        V = RuntimeCreateGetMessageHook()
        Assert.Strict.AreEqual CInt(vbDataObject), VarType(V)
    End Sub

End Module
```

**Expected behavior**
A run-time error for **Nothing**, as `GetNameFromDispID(Nothing, 0)` raises -2147467261, *Invalid pointer*, and as VB's `CallByName` raises 5 for an object of **Nothing**; for `GetInheritedOwner`, an error or **Nothing**. A `Let` of the hook object into a `Variant` stores it, as a `Let` of any other object without `IDispatch` does.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: high: the program ends without a chance to save its data, and an object variable that is still **Nothing** is an ordinary mistake that an error handler should be able to catch.

A 64-bit build gives the same results, but for `GetInheritedOwner` of a `Scripting.Dictionary` (above).

What does not reproduce it: any of these procedures given the object it is meant for (the controls), or an object of the wrong kind other than those named (`ConvertIconToBitmap` of a bitmap or a `Collection` raises -2147467259).

<!-- Reproducer: bugs/nothing-argument-crashes/ (mode test: `tbrun --tests`; expect lists the three PASS lines, six FAIL lines with ACCESS_VIOLATION and the Dictionary case as either); run on BETA 1010, 32-bit and 64-bit, with `bug_repro.mjs run`; the crashes also in built exes (`errors.mjs run` while exploring). No VB6 side: VB6 and VBA have none of these procedures. Stated in a WARNING (BETA 1010) each on docs/Reference/Default/VBA/HiddenModule/ConvertIconToBitmap.md, GetInheritedOwner.md and RuntimeCreateGetMessageHook.md, and docs/Reference/Default/VBA/TbExpressionService/AddCustomBinder.md and AddCustomBinderObject.md; when fixed, the WARNINGs go, and the error each raises becomes a row in errors/VBA.HiddenModule.yml or VBA.TbExpressionService.yml. Found 2026-10-28 by batch 10 of WIP.Errors.md; owner, 2026-10-28: a bug, one entry, GetInheritedOwner of a non-control included. -->
