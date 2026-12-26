Filed as [twinbasic/twinbasic#2617](https://github.com/twinbasic/twinbasic/issues/2617).

## A `Date` outside January 1, 100 to December 31, 9999 is accepted with no error

**Describe the bug**
A `Date` holds a count of days from -657434 (January 1, 100) to 2958465 (December 31, 9999), plus the time of day. VB6 raises error 6, *Overflow*, for every way of making one outside that range. twinBASIC raises nothing: the `Date` holds the out-of-range number, and `CStr`, `Format` and `Year` of it then raise error 5, *Invalid procedure call or argument*. It happens with an assignment from a `Long` or a `Double`, with `CDate`, and with arithmetic on the two ends of the range. It was observed in IDE runs and in built exes, in a 32-bit and a 64-bit build.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `date-out-of-range-no-error.twinproj` (attached as `date-out-of-range-no-error.zip`). Its module `DateRangeTests`, below, has one `[TestCase]` for each way of making a `Date` out of range, asserting the error 6; the last three are controls.
2. Run the test cases. The first six fail, with `Err.Number` 0; the three controls pass.
3. To see what the `Date` is, run `Dim d As Date: d = 2958466: Debug.Print CDbl(d)` in a project of its own. It prints 2958466, and `Debug.Print CStr(d)` raises error 5.
```vb
[TestFixture]
Module DateRangeTests

    [TestCase]
    Public Sub AssignLongPastLargest_Raises6()
        Dim d As Date
        Dim n As Long = 2958466
        On Error Resume Next
        d = n
        Assert.Strict.AreEqual 6, Err.Number               ' VB6: 6
    End Sub

    [TestCase]
    Public Sub CDatePastLargest_Raises6()
        Dim d As Date
        Dim n As Long = 2958466
        On Error Resume Next
        d = CDate(n)
        Assert.Strict.AreEqual 6, Err.Number               ' VB6: 6
    End Sub

    [TestCase]
    Public Sub CDateBeforeSmallest_Raises6()
        Dim d As Date
        Dim n As Long = -657435
        On Error Resume Next
        d = CDate(n)
        Assert.Strict.AreEqual 6, Err.Number               ' VB6: 6
    End Sub

    [TestCase]
    Public Sub AddOneDayToLargest_Raises6()
        Dim d As Date
        Dim last As Date = #12/31/9999#
        On Error Resume Next
        d = last + 1
        Assert.Strict.AreEqual 6, Err.Number               ' VB6: 6
    End Sub

    [TestCase]
    Public Sub SubtractOneDayFromSmallest_Raises6()
        Dim d As Date
        Dim first As Date = #1/1/100#
        On Error Resume Next
        d = first - 1
        Assert.Strict.AreEqual 6, Err.Number               ' VB6: 6
    End Sub

    [TestCase]
    Public Sub AssignHugeDouble_Raises6()
        Dim d As Date
        Dim x As Double = 1E+300
        On Error Resume Next
        d = x
        Assert.Strict.AreEqual 6, Err.Number               ' VB6: 6
    End Sub

    [TestCase]
    Public Sub AssignLargest_Accepted()
        Dim d As Date
        Dim n As Long = 2958465
        On Error Resume Next
        d = n
        Assert.Strict.AreEqual 0, Err.Number
        Assert.Strict.AreEqual 2958465#, CDbl(d)
    End Sub

    [TestCase]
    Public Sub AssignSmallest_Accepted()
        Dim d As Date
        Dim n As Long = -657434
        On Error Resume Next
        d = n
        Assert.Strict.AreEqual 0, Err.Number
        Assert.Strict.AreEqual -657434#, CDbl(d)
    End Sub

    [TestCase]
    Public Sub OutOfRangeInteger_Raises6()
        Dim i As Integer
        Dim n As Long = 40000
        On Error Resume Next
        i = n
        Assert.Strict.AreEqual 6, Err.Number
    End Sub

End Module
```

**Expected behavior**
Error 6, *Overflow*, at each of the six, as in VB6 and in 64-bit VBA, and the `Date` keeps its old value. The two ends of the range stay accepted. A `Date` then always holds a value that `CStr`, `Format` and `Year` can read.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
BETA 1007 gives the same results, and so do IDE runs and built exes, 32-bit and 64-bit. `DateAdd("d", 1, #12/31/9999#)` and `DateSerial(10000, 1, 1)` raise error 5, and `CDate("12/31/10000")` raises error 13, so those do not accept the value. VB6 6.0 raises error 6 for each of the six cases, and builds the controls (the reproducer's `vb6/` project prints them, attached as `date-out-of-range-no-error-vb6.zip`). So does 64-bit VBA, VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

Severity: medium. An out-of-range date is stored silently, and the failure comes later, where the value is formatted or split into parts, or never, where the number is only compared or saved.

<!-- Reproducer: bugs/date-out-of-range-no-error/ (mode test: `tbrun --tests` runs the nine cases; expect lists the six FAIL and three PASS lines); verify reproduces on BETA 1010 and on BETA 1007; VB6 side in vb6/ (Module1.bas, error 6 for the six). docs/Reference/Data-Types/Date.md carries the callout for it (the WARNING in Arithmetic, after the range paragraph), and so does docs/Reference/Default/VBA/Conversion/CDate.md (the WARNING above Common Errors, and a NOTE in that section generated from errors/VBA.Conversion.yml, row `bug: date-out-of-range-no-error`); when a fixed build is released, the callouts go. Found 2026-10-18 while writing the Data Types pages; owner-approved. -->
