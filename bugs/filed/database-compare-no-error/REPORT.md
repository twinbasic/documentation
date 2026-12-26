Filed as [twinbasic/twinbasic#2622](https://github.com/twinbasic/twinbasic/issues/2622).

## A *compare* of 2 (`vbDatabaseCompare`) raises no error in `InStr`, `StrComp` and `Filter`, where VB6 raises error 5

**Describe the bug**
`InStr(1, "abc", "a", vbDatabaseCompare)`, `StrComp("a", "A", vbDatabaseCompare)` and `Filter(F, "a", True, vbDatabaseCompare)` raise no error, where VB6 raises error 5, *Invalid procedure call or argument*. `vbDatabaseCompare` (2) is a setting for Microsoft Access only. twinBASIC runs a textual comparison for it: `InStr(1, "abc", "A", vbDatabaseCompare)` returns 1, as `InStr(1, "abc", "A", 1033)` does, so it seems to take 2 as a locale identifier, as it takes any other value above 1. Observed in the compiler's test mode, 32-bit and 64-bit.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `database-compare-no-error.twinproj` (attached as `database-compare-no-error.zip`).
2. Run its test cases, the module below. On BETA 1010 the five controls pass (`InStr` with 0 and with 1, `InStr` with 3, and `InStrB` and `InStrRev` with 2, none of which VB6 refuses) and the four cases on a compare of 2 in `InStr`, `StrComp` and `Filter` fail with `Actual: 0`; `Err.Description` is empty.

The module is meant to be adapted as a regression test. Each case asserts VB6's result, which the attached VB6 project (`database-compare-no-error-vb6.zip`) prints: 5, *Invalid procedure call or argument*, for `InStr`, `StrComp` and `Filter` with a compare of 2, and no error for the controls, nor for `Replace` and `Split` with 2.
```vb
' Regression tests: InStr, StrComp and Filter with a compare of 2 (vbDatabaseCompare) raise error 5,
' "Invalid procedure call or argument", outside Microsoft Access. Expected results are
' VB6's (the VB6 project beside this one prints them). tbrun --tests runs each case and
' prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    ' Controls: the two compare settings InStr accepts, and the neighbours VB6 lets
    ' through with a compare of 2 or 3.
    [TestCase]
    Public Sub InStr_BinaryCompare_Finds()
        Assert.Strict.AreEqual CVar(1&), InStr(1, "abc", "a", vbBinaryCompare)
    End Sub

    [TestCase]
    Public Sub InStr_TextCompare_Finds()
        Assert.Strict.AreEqual CVar(1&), InStr(1, "abc", "A", vbTextCompare)
    End Sub

    [TestCase]
    Public Sub InStr_CompareThree_NoError()
        On Error Resume Next
        Dim R As Variant
        R = InStr(1, "abc", "a", 3)
        Assert.Strict.AreEqual 0&, Err.Number
    End Sub

    [TestCase]
    Public Sub InStrB_DatabaseCompare_NoError()
        On Error Resume Next
        Dim R As Variant
        R = InStrB(1, "abc", "a", vbDatabaseCompare)
        Assert.Strict.AreEqual 0&, Err.Number
    End Sub

    [TestCase]
    Public Sub InStrRev_DatabaseCompare_NoError()
        On Error Resume Next
        Dim R As Variant
        R = InStrRev("abc", "a", -1, vbDatabaseCompare)
        Assert.Strict.AreEqual 0&, Err.Number
    End Sub

    ' The defect, in InStr, StrComp and Filter.
    [TestCase]
    Public Sub StrComp_DatabaseCompare_Raises5()
        On Error Resume Next
        Dim R As Variant
        R = StrComp("a", "A", vbDatabaseCompare)
        Assert.Strict.AreEqual 5&, Err.Number
    End Sub

    [TestCase]
    Public Sub Filter_DatabaseCompare_Raises5()
        Dim F(0 To 1) As String
        F(0) = "abc": F(1) = "x"
        On Error Resume Next
        Dim R As Variant
        R = Filter(F, "a", True, vbDatabaseCompare)
        Assert.Strict.AreEqual 5&, Err.Number
    End Sub

    [TestCase]
    Public Sub InStr_DatabaseCompare_Raises5()
        On Error Resume Next
        Dim R As Variant
        R = InStr(1, "abc", "a", vbDatabaseCompare)
        Assert.Strict.AreEqual 5&, Err.Number
    End Sub

    [TestCase]
    Public Sub InStr_DatabaseCompare_ErrorDescription()
        On Error Resume Next
        Dim R As Variant
        R = InStr(1, "abc", "a", vbDatabaseCompare)
        Assert.Strict.AreEqual "Invalid procedure call or argument", Err.Description
    End Sub

End Module
```

**Expected behavior**
Error 5, *Invalid procedure call or argument*, from `InStr`, `StrComp` and `Filter` given a compare of 2, as VB6 raises.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: low. Code brought over from Access VBA that passes `vbDatabaseCompare` gets a textual comparison with no error, where VB6 stops it with error 5.

What does not reproduce it: a compare of 0 or 1; a compare of 3, which VB6 also accepts; and `InStrB`, `InStrRev`, `Replace` and `Split` with a compare of 2, which VB6 accepts too and twinBASIC accepts likewise.

<!-- Reproducer: bugs/database-compare-no-error/ (mode test: `tbrun --tests`; expect lists the five PASS and four FAIL lines, each FAIL with what BETA 1010 gives); verified on BETA 1010 by `bug_repro.mjs verify`, and the same four failures with `run --arch win64`. VB6 side in vb6/ (VB6 6.0): `bug_repro.mjs vb6` prints 5 for InStr, StrComp and Filter with 2, and no error for InStrB, InStrRev, Replace, Split and InStr with 3. Stated in a NOTE on docs/Reference/Default/VBA/Strings/InStr.md (its Common Errors section), generated from errors/VBA.Strings.yml (row `bug: database-compare-no-error`); the StrComp and Filter rows for a compare of 2, when written, belong to this entry too. When fixed, each row's bug and vb6 fields go and the NOTEs with them. -->
