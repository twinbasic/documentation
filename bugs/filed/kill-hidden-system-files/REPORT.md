Filed as [twinbasic/twinbasic#2590](https://github.com/twinbasic/twinbasic/issues/2590).

## `Kill` deletes hidden and system files, where VB6 and VBA raise error 53 and leave them

**Describe the bug**
`Kill` deletes a file that has the hidden or the system attribute, and raises no error. VB6 and 64-bit VBA never delete such a file: `Kill` of a hidden or system file raises 53, *File not found*, and leaves it, and a wildcard skips such files, deleting the others it matches (and raising 53 when it matches nothing else). So `Kill "*.*"` in twinBASIC also deletes the hidden and system files of the folder, which a VB6 program relies on it to keep. Observed by running the reproducer's test cases.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `kill-hidden-system-files.twinproj` (attached as `kill-hidden-system-files.zip`).
2. Run its test cases, the module below. On BETA 1010 the two controls pass and the other five fail.

The module is meant to be adapted as a regression test. Each case asserts VB6's number, which the attached VB6 project (`kill-hidden-system-files-vb6.zip`) prints; 64-bit VBA raises the same numbers. Every case runs under a copy of a files harness, which makes a folder of the case's own under `%TEMP%` the current directory, fills it with the files the case names, and deletes it after the case, so no case touches any other file. The harness is in the attached project, left out below.
```vb
' Regression tests: Kill refuses a hidden or a system file with error 53, as VB6 and 64-bit VBA
' do, and a wildcard skips such files, where twinBASIC deletes them.
' tbrun --tests runs each case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests
    ' ... the copy of the files harness: in the attached project. files_Begin makes a folder of
    ' the case's own the current directory, with a.txt (10 bytes), empty.txt, ro.txt (read-only),
    ' hid.txt (hidden), the empty folder sub and the folder full holding f.txt; files_End closes
    ' every file, deletes the folder and keeps the case's error; files_Attr is GetFileAttributesW ...

    ' A control: twinBASIC already does this.
    [TestCase]
    Public Sub Kill_NormalFile_Deletes()
        Dim V As Variant, Holds As Boolean
        On Error Resume Next
        files_Begin
        Kill "a.txt"
        Holds = files_Attr("a.txt") = -1
        files_End
        Assert.Strict.AreEqual 0&, Err.Number
        Assert.Strict.IsTrue Holds
    End Sub

    ' A control: twinBASIC already does this.
    [TestCase]
    Public Sub Kill_ReadOnlyFile_RaisesAndKeepsIt()
        Dim V As Variant, Holds As Boolean
        On Error Resume Next
        files_Begin
        Kill "ro.txt"
        Holds = files_Attr("ro.txt") <> -1
        files_End
        Assert.Strict.AreNotEqual 0&, Err.Number
        Assert.Strict.IsTrue Holds
    End Sub

    [TestCase]
    Public Sub Kill_HiddenFile_Raises53()
        Dim V As Variant, Holds As Boolean
        On Error Resume Next
        files_Begin
        Kill "hid.txt"
        Holds = files_Attr("hid.txt") <> -1
        files_End
        Assert.Strict.AreEqual 53&, Err.Number
        Assert.Strict.IsTrue Holds
    End Sub

    [TestCase]
    Public Sub Kill_SystemFile_Raises53()
        Dim V As Variant, Holds As Boolean
        On Error Resume Next
        files_Begin
        SetAttr "a.txt", vbSystem
        Kill "a.txt"
        Holds = files_Attr("a.txt") <> -1
        files_End
        Assert.Strict.AreEqual 53&, Err.Number
        Assert.Strict.IsTrue Holds
    End Sub

    [TestCase]
    Public Sub Kill_HiddenSystemFile_Raises53()
        Dim V As Variant, Holds As Boolean
        On Error Resume Next
        files_Begin
        SetAttr "a.txt", vbHidden + vbSystem
        Kill "a.txt"
        Holds = files_Attr("a.txt") <> -1
        files_End
        Assert.Strict.AreEqual 53&, Err.Number
        Assert.Strict.IsTrue Holds
    End Sub

    [TestCase]
    Public Sub Kill_WildcardMatchingOnlyAHiddenFile_Raises53()
        Dim V As Variant, Holds As Boolean
        On Error Resume Next
        files_Begin
        Kill "h*"
        Holds = files_Attr("hid.txt") <> -1
        files_End
        Assert.Strict.AreEqual 53&, Err.Number
        Assert.Strict.IsTrue Holds
    End Sub

    [TestCase]
    Public Sub Kill_Wildcard_LeavesHiddenFile()
        Dim V As Variant, Holds As Boolean
        On Error Resume Next
        files_Begin
        SetAttr "ro.txt", vbNormal
        Kill "*.txt"
        Holds = files_Attr("hid.txt") <> -1
        files_End
        Assert.Strict.AreEqual 0&, Err.Number
        Assert.Strict.IsTrue Holds
    End Sub

End Module
```

**Expected behavior**
Error 53 for `Kill` of a hidden or a system file, the file left in place, and a wildcard that skips hidden and system files, as VB6 and 64-bit VBA do.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045), system locale 1033
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: high. Files are deleted that a VB6 or VBA program would keep, with no error: `desktop.ini`, `Thumbs.db` and other hidden or system files in a folder a program empties with `Kill "*.*"`.

A 64-bit build gives the same results. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

What does not reproduce it: a file with the read-only attribute (75 in VB, -2147467259 in twinBASIC, the entry on *Unspecified error*, and the file kept in all three); a file with only the archive attribute, which all of them delete.

<!-- Reproducer: bugs/kill-hidden-system-files/ (mode test: `tbrun --tests`; expect lists the two PASS and five FAIL lines); verified on BETA 1010 by `bug_repro.mjs verify`, and in a 64-bit run (`run --arch win64`); 64-bit VBA from the run-time errors data (`errors.mjs run`, all four runtimes). Both sides carry a copy of errors/harnesses/files.bas. VB6 side in vb6/ (VB6 6.0): `bug_repro.mjs vb6` prints VB's number for each case and whether the file is as the case expects. Stated in the WARNING on docs/Reference/Default/VBA/FileSystem/Kill.md and in its Common Errors section (row `bug: kill-hidden-system-files` in errors/VBA.FileSystem.yml); when fixed, the row's cases move to a row of 53, and the NOTE and the WARNING go. Found 2026-10-27 by batch 7 of WIP.Errors.md. -->
