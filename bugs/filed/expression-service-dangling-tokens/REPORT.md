Filed as [twinbasic/twinbasic#2626](https://github.com/twinbasic/twinbasic/issues/2626).

## `Eval` and `TbExpressionService.Compile` accept an expression that ends in an operator or has an unmatched parenthesis

**Describe the bug**
`Eval` and `TbExpressionService.Compile` accept some malformed expressions without an error: the part they cannot read is left out, and the value is that of what comes before it. `Eval("2 +")`, `Eval("2 Mod")`, `Eval("(2")` and `Eval("2)")` each return 2, and `Compile` of each gives an expression whose value is 2. Other malformed expressions are refused with -2147467259: `"1 2"`, `"2 * (3 + 4"`, `"Sqr(4"`, `")"`.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `expression-service-dangling-tokens.twinproj` (attached as `expression-service-dangling-tokens.zip`).
2. Run its test cases, the module below. On BETA 1010 the three controls pass and the eight other cases fail: no error is raised.

The module is meant to be adapted as a regression test. A case asserts only that an error is raised, not which.
```vb
' Regression tests: Eval and TbExpressionService.Compile refuse a malformed expression with a
' run-time error, as they refuse "1 2", instead of leaving out the part they cannot read. On
' BETA 1010 an expression that ends in an operator, or has a parenthesis with no partner at
' either end, is accepted, and its value is that of what comes before the fault: each case
' below gives 2. VBScript's Eval refuses each with 1002, Syntax error, or 1006, Expected ')';
' Access's Eval with 2431, 2435 or 2436.
' tbrun --tests runs each case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    Private Function EvalError(ByVal Source As String) As Long
        Dim V As Variant
        On Error Resume Next
        V = Eval(Source)
        EvalError = Err.Number
    End Function

    Private Function CompileError(ByVal Source As String) As Long
        Dim S As New TbExpressionService
        Dim E As ITbExpression
        S.AddStdLibraryBinder
        On Error Resume Next
        Set E = S.Compile(Source)
        CompileError = Err.Number
    End Function

    ' The controls: a well-formed expression, and malformed ones that are refused.
    [TestCase]
    Public Sub Control_Eval_WellFormed()
        Assert.Strict.AreEqual 2, CInt(Eval("(2)"))
    End Sub

    [TestCase]
    Public Sub Control_Eval_TwoNumbers_Raises()
        Assert.Strict.AreNotEqual 0&, EvalError("1 2")
    End Sub

    [TestCase]
    Public Sub Control_Compile_UnclosedAfterOperator_Raises()
        Assert.Strict.AreNotEqual 0&, CompileError("2 * (3 + 4")
    End Sub

    [TestCase]
    Public Sub Eval_TrailingPlus_Raises()
        Assert.Strict.AreNotEqual 0&, EvalError("2 +")
    End Sub

    [TestCase]
    Public Sub Eval_TrailingMod_Raises()
        Assert.Strict.AreNotEqual 0&, EvalError("2 Mod")
    End Sub

    [TestCase]
    Public Sub Eval_UnclosedParenthesis_Raises()
        Assert.Strict.AreNotEqual 0&, EvalError("(2")
    End Sub

    [TestCase]
    Public Sub Eval_UnopenedParenthesis_Raises()
        Assert.Strict.AreNotEqual 0&, EvalError("2)")
    End Sub

    [TestCase]
    Public Sub Compile_TrailingPlus_Raises()
        Assert.Strict.AreNotEqual 0&, CompileError("2 +")
    End Sub

    [TestCase]
    Public Sub Compile_TrailingMod_Raises()
        Assert.Strict.AreNotEqual 0&, CompileError("2 Mod")
    End Sub

    [TestCase]
    Public Sub Compile_UnclosedParenthesis_Raises()
        Assert.Strict.AreNotEqual 0&, CompileError("(2")
    End Sub

    [TestCase]
    Public Sub Compile_UnopenedParenthesis_Raises()
        Assert.Strict.AreNotEqual 0&, CompileError("2)")
    End Sub

End Module
```

**Expected behavior**
A run-time error for each, as for `"1 2"`. VBScript's `Eval` (through `MSScriptControl.ScriptControl` in VB6) raises 1002, *Syntax error*, for `"2 +"`, `"2 Mod"` and `"2)"`, and 1006, *Expected ')'*, for `"(2"`; Access's `Eval` in 64-bit VBA raises 2431, *The expression you entered contains invalid syntax.*, 2436 (a missing closing parenthesis) and 2435 (too many closing parentheses).

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: medium: a wrong value with no error, for text a user typed, the very input an expression service is given.

A 64-bit build gives the same results. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

What does not reproduce it: two operands with no operator (`"1 2"`), an unclosed parenthesis after an operator (`"2 * (3 + 4"`, `"2 + (3"`), an unclosed argument list (`"Sqr(4"`), a lone `")"`, `"+"` or `"-"`. `"2 *"` is accepted, `"2 * "` with a trailing space is refused.

Related: the queued entry `expression-service-error-numbers`, on the number these functions raise.

<!-- Reproducer: bugs/expression-service-dangling-tokens/ (mode test: `tbrun --tests`; expect lists the three PASS and eight FAIL lines); run on BETA 1010, 32-bit and 64-bit, with `bug_repro.mjs run`; VBScript's numbers from VB6 with MSScriptControl, Access's from VbaSession (scripts/lib/vba.mjs). No VB6 side: VB6 has no Eval. Stated in a WARNING (BETA 1010) each on docs/Reference/Default/VBA/HiddenModule/Eval.md and docs/Reference/Default/VBA/TbExpressionService/Compile.md, and as quiet cases (comment `bugs/expression-service-dangling-tokens`) in errors/VBA.HiddenModule.yml and VBA.TbExpressionService.yml; when fixed, the WARNINGs go and the quiet cases join Eval's and Compile's rows of the error raised. Found 2026-10-28 by batch 10 of WIP.Errors.md; owner, 2026-10-28: a bug. -->
