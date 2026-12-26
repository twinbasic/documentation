Filed as [twinbasic/twinbasic#2627](https://github.com/twinbasic/twinbasic/issues/2627).

## `Eval` and `ITbExpression.Evaluate` raise -2147467259 for every error inside the expression, instead of passing it on unchanged

**Describe the bug**
An error that a function, an operator or a bound object's member raises while `Eval` or `ITbExpression.Evaluate` evaluates an expression does not reach the caller as it was raised. Whatever it was, the caller gets -2147467259 (`&H80004005`): `Eval("1 / 0")` raises -2147467259, not 11, *Division by zero*; `CInt("abc")` in an expression not 13, `CInt(40000)` not 6, `Sqr(-1)` not 5; and a bound object's error, a `Scripting.Dictionary`'s `Add` of a key it holds, not 457. Each of these raises its own number when the same code is written in a procedure.

The description is lost with the number: in a built exe the first such error of the process has the description *Automation error* and every later one *Unspecified error*; in the IDE every one has *Automation error*.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `expression-service-error-numbers.twinproj` (attached as `expression-service-error-numbers.zip`).
2. Run its test cases, the module below. On BETA 1010 the two controls pass and the seven other cases fail, each with -2147467259 (and the description case with *Automation error*).

The module is meant to be adapted as a regression test. Each case asserts the number, or the description, that the same code raises written in a procedure.
```vb
' Regression tests: an error raised by a function, an operator or a bound object's member
' while Eval or ITbExpression.Evaluate evaluates an expression reaches the caller unchanged,
' with the number and description the same code raises written in a procedure, as VBScript's
' Eval and Access's Eval pass it on. On BETA 1010 each of these raises -2147467259, whose
' description is "Automation error" in the IDE and in an exe's first such error, and
' "Unspecified error" after it.
' tbrun --tests runs each case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    Private Function EvalError(ByVal Source As String) As Long
        Dim V As Variant
        On Error Resume Next
        V = Eval(Source)
        EvalError = Err.Number
    End Function

    ' The controls: an expression that raises nothing, and a bound object's error raised by
    ' the same call written in a procedure.
    [TestCase]
    Public Sub Control_Eval_Sum()
        Assert.Strict.AreEqual 4, CInt(Eval("2 + 2"))
    End Sub

    [TestCase]
    Public Sub Control_DictionaryAddOfAKeyItHolds_Raises457()
        Dim D As Object = CreateObject("Scripting.Dictionary")
        Dim E As Long
        D.Add 1, 1
        On Error Resume Next
        D.Add 1, 2
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 457&, E
    End Sub

    [TestCase]
    Public Sub Eval_DivisionByZero_Raises11()
        Assert.Strict.AreEqual 11&, EvalError("1 / 0")
    End Sub

    [TestCase]
    Public Sub Eval_DivisionByZero_DescriptionIsDivisionByZero()
        Dim V As Variant, D As String
        On Error Resume Next
        V = Eval("1 / 0")
        D = Err.Description
        On Error GoTo 0
        Assert.Strict.AreEqual "Division by zero", D
    End Sub

    [TestCase]
    Public Sub Eval_CIntOfText_Raises13()
        Assert.Strict.AreEqual 13&, EvalError("CInt(""abc"")")
    End Sub

    [TestCase]
    Public Sub Eval_CIntOverflow_Raises6()
        Assert.Strict.AreEqual 6&, EvalError("CInt(40000)")
    End Sub

    [TestCase]
    Public Sub Eval_SqrOfNegative_Raises5()
        Assert.Strict.AreEqual 5&, EvalError("Sqr(-1)")
    End Sub

    [TestCase]
    Public Sub Evaluate_DivisionByZero_Raises11()
        Dim S As New TbExpressionService
        Dim X As ITbExpression, V As Variant, E As Long
        S.AddStdLibraryBinder
        Set X = S.Compile("1 / 0")
        On Error Resume Next
        V = X.Evaluate()
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 11&, E
    End Sub

    [TestCase]
    Public Sub Evaluate_BoundObjectsError_Raises457()
        Dim S As New TbExpressionService
        Dim D As Object = CreateObject("Scripting.Dictionary")
        Dim X As ITbExpression, V As Variant, E As Long
        D.Add 1, 1
        S.AddCustomBinderObject "D", D
        Set X = S.Compile("D.Add(1, 2)")
        On Error Resume Next
        V = X.Evaluate()
        E = Err.Number
        On Error GoTo 0
        Assert.Strict.AreEqual 457&, E
    End Sub

End Module
```

**Expected behavior**
The error reaches the caller unchanged, with the number and description it has when the same code is written in a procedure: `Eval` and `Evaluate` add nothing of their own. That is what the VB family's expression evaluators do: Access's `Eval` in 64-bit VBA raises 11, 13, 6 and 5 for the four `Eval` cases, with the same descriptions as direct code, and VBScript's `Eval` (through `MSScriptControl.ScriptControl` in VB6) the same numbers.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: medium: an error handler cannot tell a division by zero from a type mismatch or a bound object's own error, and a handler written for one number never runs. The class's own documentation says an error inside the expression propagates out of `Evaluate` like any other run-time error.

A 64-bit build gives the same results. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

What does not reproduce it: an expression that raises nothing.

Related: the queued entry `expression-service-dangling-tokens`, on malformed expressions that are accepted.

<!-- Reproducer: bugs/expression-service-error-numbers/ (mode test: `tbrun --tests`; expect lists the two PASS and seven FAIL lines); run on BETA 1010, 32-bit and 64-bit, with `bug_repro.mjs run`; the descriptions in exes with `tbrun --exe` and `errors.mjs run`; VBScript's numbers from VB6 with MSScriptControl, Access's from VbaSession (scripts/lib/vba.mjs). No VB6 side: VB6 has no Eval. Stated in the first NOTE (BETA 1010) on docs/Reference/Default/VBA/HiddenModule/Eval.md and on docs/Reference/Default/VBA/TbExpressionService/Evaluate.md, and in their Common Errors sections (the rows of errors raised while evaluating, -2147467259, in errors/VBA.HiddenModule.yml and VBA.TbExpressionService.yml); when fixed, those rows become the errors' own numbers and the NOTEs go. Not in this entry (owner, 2026-10-28: it asks only that errors pass through unchanged): a compile failure's number and description, `Eval("Len(Null)")` and `Eval("CVErr(5)")`, and the description NOTEs with the `expression` harness. Found 2026-10-28 by batch 10 of WIP.Errors.md; owner, 2026-10-28: Eval is not to special-case errors, unless VB does, which it does not. -->
