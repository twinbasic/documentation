Filed as [twinbasic/twinbasic#2620](https://github.com/twinbasic/twinbasic/issues/2620).

## `Len` and `LenB` accept an array and return the size of its descriptor

**Describe the bug**
`Len` and `LenB` take a string or a variable of a simple or user-defined type. VB6 refuses an array as the argument, when the program is compiled (*Variable required - can't assign to this expression*). twinBASIC accepts it, and returns a number that is not the size of the array: in a 32-bit build 40 for a fixed-size one-dimensional array of any element type and length (`Dim a(9) As Byte`, `Dim a(3) As Long` and `Dim a(0) As Byte` all give 40), 48 for two dimensions, and 4 for a dynamic array (the size of the reference); in a 64-bit build 48, 56 and 8. A program that writes `LenB(Buffer)` for a `Byte` buffer, expecting its length in bytes, gets a number that never changes with the array. It was observed in IDE runs and in built exes.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `lenb-of-array-accepted.twinproj` (attached as `lenb-of-array-accepted.zip`). Its module `LenArrayTests`, below, has one declaration with an array argument on each line that ends in a `' CASE <Name>: <expected>` comment: the diagnostic code the line must get, `error` for any error, or `none`.
2. Run the cases, with `tbrun --tests` or by compiling the project. The five lines with an array argument get no diagnostic, and are the defect; the two controls, an element and a `Long` variable, get none, as they should.
3. To see the numbers, run `Dim a(9) As Byte: Debug.Print LenB(a)` in a project of its own. It prints 40.
```vb
' CASE <Name>: <expected> comments, as above.
Module LenArrayTests

    Private Sub Cases()
        Dim fixedBytes(9) As Byte
        Dim fixedLongs(3) As Long
        Dim dynamicBytes() As Byte
        Dim n As Long
        ReDim dynamicBytes(4)

        n = LenB(fixedBytes)  ' CASE LenB_FixedByteArray: error
        n = LenB(fixedLongs)  ' CASE LenB_FixedLongArray: error
        n = LenB(dynamicBytes)  ' CASE LenB_DynamicByteArray: error
        n = Len(fixedBytes)  ' CASE Len_FixedByteArray: error
        n = Len(dynamicBytes)  ' CASE Len_DynamicByteArray: error

        n = LenB(fixedBytes(0))  ' CASE LenB_ByteElement: none
        n = LenB(n)  ' CASE LenB_LongVariable: none
    End Sub

End Module
```

**Expected behavior**
A compile error on each of the five, as in VB6: the array is not a valid argument. The two controls keep compiling. VB6 gives the compile error *Variable required - can't assign to this expression* for `LenB` of a fixed `Byte` array, a fixed `Long` array and a dynamic `Byte` array, and for `Len` of a fixed and of a dynamic `Byte` array (each was tried in the reproducer's `vb6/` project alone, attached as `lenb-of-array-accepted-vb6.zip`; the control, `LenB(a(0))`, builds and gives 1).

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
BETA 1007 gives the same results. Severity: low. Few programs write it, but the number looks plausible for a small array, and the author finds out only when the buffer is larger.

<!-- Reproducer: bugs/lenb-of-array-accepted/ (mode test: compile cases; expect lists the five FAIL and two PASS lines); verify reproduces on BETA 1010 and on BETA 1007; VB6 side in vb6/ (Module1.bas lists VB6's error for each line). The numbers 40, 48, 4 (32-bit) and 48, 56, 8 (64-bit) come from a scratch run that is not kept. docs/Reference/Default/VBA/Strings/Len.md carries the callout for it; when a fixed build is released, the callout goes. Found 2026-10-18 while writing the Data Types pages; owner-approved. -->
