Filed as [twinbasic/twinbasic#2602](https://github.com/twinbasic/twinbasic/issues/2602).

## A `Variant` assigned `Nothing` without `Set` holds `Nothing`, where VB6 and VBA raise 91 and leave it `Empty`

**Describe the bug**
`Value = Nothing`, with `Value` a `Variant` and no `Set`, makes `Value` hold `Nothing`, as `Set Value = Nothing` does, and raises no error. VB6 and 64-bit VBA read it as a Let of the default value of an object that is not there: they raise 91, *Object variable or With block variable not set*, and leave the `Variant` `Empty`. Code that leaves out `Set` by mistake therefore runs on in twinBASIC, where in VB6 and VBA it stops.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `nothing-let-variant-no-error.twinproj` (attached as `nothing-let-variant-no-error.zip`).
2. Run its test cases, the module below. On BETA 1010 the two controls pass and the two other cases fail: `Err.Number` is 0, and the `Variant` holds `Nothing`.
3. Build and run the VB6 project (attached as `nothing-let-variant-no-error-vb6.zip`), which runs the same statements. It prints:
   ```
   LetVariant: error 91, Value Empty
   Control_SetVariant: Value Is Nothing True
   Control_LetObject: error 91
   ```

The module is meant to be adapted as a regression test. Each case asserts what VB6 and 64-bit VBA do.
```vb
' Regression tests: assigning Nothing to a Variant without Set raises 91, Object variable or With
' block variable not set, and leaves the Variant Empty, as VB6 does: it reads the assignment as
' a Let of the default value of an object that is not there. On BETA 1010 the Variant holds
' Nothing and no error is raised. The controls: Set stores Nothing, and a Let of Nothing to an
' Object variable raises 91 in both.
' tbrun --tests runs each case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    [TestCase]
    Public Sub LetVariant_Raises91()
        Dim Value As Variant
        Value = 3
        On Error Resume Next
        Value = Nothing
        Assert.Strict.AreEqual 91, Err.Number
    End Sub

    [TestCase]
    Public Sub LetVariant_LeavesItEmpty()
        Dim Value As Variant
        Value = 3
        On Error Resume Next
        Value = Nothing
        On Error GoTo 0
        Assert.Strict.IsTrue IsEmpty(Value)
    End Sub

    [TestCase]
    Public Sub Control_SetVariant_HoldsNothing()
        Dim Value As Variant
        Value = 3
        Set Value = Nothing
        Assert.Strict.IsTrue Value Is Nothing
    End Sub

    [TestCase]
    Public Sub Control_LetObject_Raises91()
        Dim Obj As Object
        On Error Resume Next
        Obj = Nothing
        Assert.Strict.AreEqual 91, Err.Number
    End Sub

End Module
```

**Expected behavior**
Error 91, with the `Variant` left `Empty`, as VB6 and 64-bit VBA do.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: low: the missing `Set` goes unreported, and the `Variant` holds what `Set` would have stored.

A 64-bit build gives the same results. 64-bit VBA, 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access, gives what VB6 gives.

What does not reproduce it: `Set Value = Nothing`, which holds `Nothing` in all three, and a Let of `Nothing` to an `Object` variable, which raises 91 in all three.

Related: the queued entry `nothing-let-compiles`, on the forms VB6 and VBA refuse when they compile.

<!-- Reproducer: bugs/nothing-let-variant-no-error/ (mode test: `tbrun --tests`; expect lists the two PASS and two FAIL lines); run on BETA 1010, 32-bit and 64-bit, with `bug_repro.mjs run`. VB6 side in vb6/ (VB6 6.0); 64-bit VBA checked with VbaSession. Stated in a WARNING (BETA 1010) under Nothing on docs/Reference/Literal-Keywords.md; when fixed, the WARNING goes. Found 2026-10-29 writing that page; owner, 2026-10-29: a bug. -->
