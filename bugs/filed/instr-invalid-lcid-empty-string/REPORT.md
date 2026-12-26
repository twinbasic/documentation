Filed as [twinbasic/twinbasic#2623](https://github.com/twinbasic/twinbasic/issues/2623).

## `InStr` raises error 5 for an invalid locale ID when *string1* or *string2* is zero-length, where VB6 raises nothing

**Describe the bug**
`InStr(1, "", "a", 99999)`, `InStr(1, "abc", "", 99999)` and `InStr(1, "", "", 99999)` raise error 5, *Invalid procedure call or argument*, because 99999 is not a valid locale identifier. VB6 raises no error and returns 0, 1 and 0: its `InStr` returns before it checks *compare* when either string is zero-length. The same holds for a *compare* of -2. twinBASIC's own `InStrB` and `StrComp` already return before the check, as VB6 does. Observed in the compiler's test mode, 32-bit and 64-bit.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `instr-invalid-lcid-empty-string.twinproj` (attached as `instr-invalid-lcid-empty-string.zip`).
2. Run its test cases, the module below. On BETA 1010 the seven controls pass (`InStr` with no zero-length string and with *start* past the end, `InStrRev` and `Replace`, all of which raise 5 in VB6 too, and `InStrB` and `StrComp`, which return as VB6 does) and the five `InStr` cases on a zero-length string fail with `Actual: 5`.

The module is meant to be adapted as a regression test. Each case asserts VB6's result, which the attached VB6 project (`instr-invalid-lcid-empty-string-vb6.zip`) prints: no error from `InStr` with a zero-length *string1* or *string2*, whatever the *compare*, and the results 0, 1 and 0.
```vb
' Regression tests: InStr given a compare that is not a valid locale ID raises no error
' when string1 or string2 is zero-length, and returns its usual result. Expected results
' are VB6's (the VB6 project beside this one prints them). tbrun --tests runs each case and
' prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    ' Controls: VB6 raises 5 for the invalid locale ID whenever neither string is empty.
    [TestCase]
    Public Sub InStr_BadLcid_Raises5()
        On Error Resume Next
        Dim R As Variant
        R = InStr(1, "abc", "a", 99999)
        Assert.Strict.AreEqual 5&, Err.Number
    End Sub

    [TestCase]
    Public Sub InStr_BadLcid_StartPastEnd_Raises5()
        On Error Resume Next
        Dim R As Variant
        R = InStr(5, "abc", "a", 99999)
        Assert.Strict.AreEqual 5&, Err.Number
    End Sub

    [TestCase]
    Public Sub InStrRev_BadLcid_EmptyString1_Raises5()
        On Error Resume Next
        Dim R As Variant
        R = InStrRev("", "a", -1, 99999)
        Assert.Strict.AreEqual 5&, Err.Number
    End Sub

    [TestCase]
    Public Sub Replace_BadLcid_EmptyExpression_Raises5()
        On Error Resume Next
        Dim R As Variant
        R = Replace("", "a", "x", 1, -1, 99999)
        Assert.Strict.AreEqual 5&, Err.Number
    End Sub

    ' Controls: InStrB and StrComp return before the check, as VB6's InStr does.
    [TestCase]
    Public Sub InStrB_BadLcid_EmptyString1_ReturnsZero()
        On Error Resume Next
        Dim R As Variant
        R = InStrB(1, "", "a", 99999)
        Assert.Strict.AreEqual 0&, Err.Number
        Assert.Strict.AreEqual CVar(0&), R
    End Sub

    [TestCase]
    Public Sub InStrB_BadLcid_EmptyString2_ReturnsStart()
        On Error Resume Next
        Dim R As Variant
        R = InStrB(1, "abc", "", 99999)
        Assert.Strict.AreEqual 0&, Err.Number
        Assert.Strict.AreEqual CVar(1&), R
    End Sub

    [TestCase]
    Public Sub StrComp_BadLcid_EmptyString1_ReturnsMinusOne()
        On Error Resume Next
        Dim R As Variant
        R = StrComp("", "a", 99999)
        Assert.Strict.AreEqual 0&, Err.Number
        Assert.Strict.AreEqual CVar(-1), R
    End Sub

    ' The defect: a zero-length string1 or string2 returns before the compare is checked.
    [TestCase]
    Public Sub InStr_BadLcid_EmptyString1_ReturnsZero()
        On Error Resume Next
        Dim R As Variant
        R = InStr(1, "", "a", 99999)
        Assert.Strict.AreEqual 0&, Err.Number
        Assert.Strict.AreEqual CVar(0&), R
    End Sub

    [TestCase]
    Public Sub InStr_BadLcid_EmptyString2_ReturnsStart()
        On Error Resume Next
        Dim R As Variant
        R = InStr(1, "abc", "", 99999)
        Assert.Strict.AreEqual 0&, Err.Number
        Assert.Strict.AreEqual CVar(1&), R
    End Sub

    [TestCase]
    Public Sub InStr_BadLcid_BothEmpty_ReturnsZero()
        On Error Resume Next
        Dim R As Variant
        R = InStr(1, "", "", 99999)
        Assert.Strict.AreEqual 0&, Err.Number
        Assert.Strict.AreEqual CVar(0&), R
    End Sub

    [TestCase]
    Public Sub InStr_MinusTwo_EmptyString1_ReturnsZero()
        On Error Resume Next
        Dim R As Variant
        R = InStr(1, "", "a", -2)
        Assert.Strict.AreEqual 0&, Err.Number
        Assert.Strict.AreEqual CVar(0&), R
    End Sub

    [TestCase]
    Public Sub InStr_MinusTwo_EmptyString2_ReturnsStart()
        On Error Resume Next
        Dim R As Variant
        R = InStr(1, "abc", "", -2)
        Assert.Strict.AreEqual 0&, Err.Number
        Assert.Strict.AreEqual CVar(1&), R
    End Sub

End Module
```

**Expected behavior**
No error, and the result `InStr` gives for a zero-length string with a valid *compare* (0 for a zero-length *string1*, *start* for a zero-length *string2*), as VB6 and 64-bit VBA return, and as twinBASIC's `InStrB` and `StrComp` return.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: low. Only a *compare* that VB6 would refuse for any other strings is affected, but a program that ran under VB6 stops with error 5 where a string is empty.

A 64-bit build gives the same results. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

What does not reproduce it: an invalid *compare* with neither string zero-length, or with *start* past the end of *string1*, which VB6 refuses too; `InStrRev` and `Replace`, which check *compare* first in VB6 as well; and `InStrB` and `StrComp`, which already behave as VB6 does.

<!-- Reproducer: bugs/instr-invalid-lcid-empty-string/ (mode test: `tbrun --tests`; expect lists the seven PASS and five FAIL lines, each FAIL with what BETA 1010 gives); verified on BETA 1010 by `bug_repro.mjs verify`, and the same five failures with `run --arch win64`. VB6 side in vb6/ (VB6 6.0): `bug_repro.mjs vb6` prints no error for InStr with a zero-length string and a compare of 99999 or -2, and 5 for InStrRev, Replace and Split. Stated in a NOTE on docs/Reference/Default/VBA/Strings/InStr.md (its Common Errors section), generated from errors/VBA.Strings.yml (row `bug: instr-invalid-lcid-empty-string`); when fixed, the row's bug and vb6 fields go and the NOTE with them. -->
