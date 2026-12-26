Filed as [twinbasic/twinbasic#2618](https://github.com/twinbasic/twinbasic/issues/2618).

## `CLngLng(2^63)` returns the smallest LongLong, with no error

**Describe the bug**
2^63 (9223372036854775808) is one past the largest `LongLong`, and converting it must raise error 6, *Overflow*, as `CLngLng(1E+19)` does and as a `Double` variable holding 2^63 does. When the `Double` is a constant expression, twinBASIC converts it to -9223372036854775808, the smallest `LongLong`, and raises nothing: `CLngLng(2 ^ 63)`, `CLngLng(9223372036854775808#)` and `CLngLng(CSng(2 ^ 63))`. An unsuffixed whole-number literal beyond the `Long` range is a `Double`, so `q = 9223372036854775807` (the largest `LongLong`, written without the `^` suffix) is the same constant and gives the same wrong result. It was observed in IDE runs and in built exes, in a 32-bit and a 64-bit build.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `clnglng-2-to-63-no-overflow.twinproj` (attached as `clnglng-2-to-63-no-overflow.zip`). Its module `LongLongOverflowTests`, below, has one `[TestCase]` for each constant that gives the wrong result, asserting the error 6, and four controls.
2. Run the test cases. The first four fail, with `Err.Number` 0; the four controls pass: a `Double` variable holding 2^63, the constant `1E+19`, the constant `2 ^ 63 - 1024` (the largest `Double` below 2^63, which fits) and `-(2 ^ 63)` (the smallest `LongLong`, which fits).
```vb
[TestFixture]
Module LongLongOverflowTests

    [TestCase]
    Public Sub CLngLng_ConstantTwoToThe63_Raises6()
        Dim q As LongLong
        On Error Resume Next
        q = CLngLng(2 ^ 63)
        Assert.Strict.AreEqual 6, Err.Number
    End Sub

    [TestCase]
    Public Sub CLngLng_DoubleLiteral2To63_Raises6()
        Dim q As LongLong
        On Error Resume Next
        q = CLngLng(9223372036854775808#)
        Assert.Strict.AreEqual 6, Err.Number
    End Sub

    [TestCase]
    Public Sub Assign_UnsuffixedLargestLongLongLiteral_Raises6()
        Dim q As LongLong
        On Error Resume Next
        q = 9223372036854775807
        Assert.Strict.AreEqual 6, Err.Number
    End Sub

    [TestCase]
    Public Sub CLngLng_ConstantSingleTwoToThe63_Raises6()
        Dim q As LongLong
        On Error Resume Next
        q = CLngLng(CSng(2 ^ 63))
        Assert.Strict.AreEqual 6, Err.Number
    End Sub

    [TestCase]
    Public Sub CLngLng_VariableTwoToThe63_Raises6()
        Dim q As LongLong
        Dim x As Double = 2 ^ 63
        On Error Resume Next
        q = CLngLng(x)
        Assert.Strict.AreEqual 6, Err.Number
    End Sub

    [TestCase]
    Public Sub CLngLng_ConstantOneE19_Raises6()
        Dim q As LongLong
        On Error Resume Next
        q = CLngLng(1E+19)
        Assert.Strict.AreEqual 6, Err.Number
    End Sub

    [TestCase]
    Public Sub CLngLng_ConstantBelowTwoToThe63_Accepted()
        Dim q As LongLong
        On Error Resume Next
        q = CLngLng(2 ^ 63 - 1024)
        Assert.Strict.AreEqual 0, Err.Number
        Assert.Strict.AreEqual 9223372036854774784^, q
    End Sub

    [TestCase]
    Public Sub CLngLng_ConstantMinus2To63_Accepted()
        Dim q As LongLong
        On Error Resume Next
        q = CLngLng(-(2 ^ 63))
        Assert.Strict.AreEqual 0, Err.Number
        Assert.Strict.AreEqual -9223372036854775807^ - 1, q
    End Sub

End Module
```

**Expected behavior**
Error 6, *Overflow*, at each of the four, as for `CLngLng(1E+19)` and for the same value in a variable. VB6 has no `LongLong`; the nearest case, the first `Double` beyond the `Long` range, `CLng(2 ^ 31)`, `CLng(2147483648#)` and `n = 2147483648#`, raises error 6 there as a constant and as a variable (the reproducer's `vb6/` project prints them, attached as `clnglng-2-to-63-no-overflow-vb6.zip`). 64-bit VBA, which has `LongLong`, raises error 6 at each of the four and passes the four controls.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
BETA 1007 gives the same results, and so do IDE runs and built exes, 32-bit and 64-bit. The narrower conversions of constants are right: `CLng(2 ^ 31)`, `CLng(CSng(2 ^ 31))`, `CInt(32768#)`, `CByte(256#)` and `CLngPtr(2 ^ 63)` in a 32-bit build raise error 6. A related defect seen on the way has its own entry: *In a 32-bit build, a constant `Double` expression raises error 6 after a constant that overflows a `Long` or `LongLong`*. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

Severity: medium. A silently wrong value, but only for one constant, and constants this size are rare. The unsuffixed `9223372036854775807` is the one a program is likely to write.

<!-- Reproducer: bugs/clnglng-2-to-63-no-overflow/ (mode test: `tbrun --tests` runs the eight cases; expect lists the four FAIL and four PASS lines); verify reproduces on BETA 1010 and on BETA 1007; VB6 side in vb6/ (Module1.bas, the CLng of 2^31). docs/Reference/Data-Types/LongLong.md carries the callout for it (the WARNING under Conversions), and so does docs/Reference/Default/VBA/Conversion/CLngLng.md (the WARNING above Common Errors); when a fixed build is released, the callouts go. Found 2026-10-18 while writing the Data Types pages; owner-approved. -->
