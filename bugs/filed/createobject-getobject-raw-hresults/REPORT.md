Filed as [twinbasic/twinbasic#2595](https://github.com/twinbasic/twinbasic/issues/2595).

## `CreateObject` and `GetObject` raise the COM `HRESULT` where VB6 and VBA raise 429 or 432

**Describe the bug**
When `CreateObject` or `GetObject` cannot create or find the object, twinBASIC raises the `HRESULT` COM returned, where VB6 and 64-bit VBA raise 429, *ActiveX component can't create object*, or 432, *File name or class name not found during Automation operation*:

| Call | VB6 and 64-bit VBA | twinBASIC |
|---|---|---|
| `CreateObject("No.Such.Class")`, a CLSID in braces without `new:`, a number | 429 | -2147221020 (`MK_E_SYNTAX`, *Invalid syntax*) |
| `CreateObject("new:{00000000-0000-0000-0000-000000000000}")` | 429 | -2147221164 (`REGDB_E_CLASSNOTREG`, *Class not registered*) |
| `CreateObject("new:not-a-guid")` | 429 | -2147221005 (`CO_E_CLASSSTRING`, *Invalid class string*) |
| `CreateObject("")` | 429 | 5 |
| `GetObject("C:\no\such\file.xyz")` | 432 | -2147221014 (`MK_E_CANTOPENFILE`, *Moniker cannot open file*) |
| `GetObject("C:\no\such\file.xyz", "Scripting.Dictionary")` | 432 | -2147467262 (`E_NOINTERFACE`, *No such interface supported*) |
| `GetObject(, "No.Such.Class")`, `GetObject("", "No.Such.Class")` | 429 | -2147221005 |
| `GetObject(, "Scripting.Dictionary")`, no instance running | 429 | -2147221021 (`MK_E_UNAVAILABLE`, *Operation unavailable*) |

Observed in the compiler's test mode and in built exes, 32-bit and 64-bit.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `createobject-getobject-raw-hresults.twinproj` (attached as `createobject-getobject-raw-hresults.zip`).
2. Run its test cases, the module below. On BETA 1010 the three controls pass and the other eight fail, each with the number in the table.

The module is meant to be adapted as a regression test. Each case asserts VB6's number, which the attached VB6 project (`createobject-getobject-raw-hresults-vb6.zip`) prints; 64-bit VBA raises the same numbers.
```vb
' Regression tests: CreateObject and GetObject raise 429, ActiveX component can't create
' object, or 432, File name or class name not found during Automation operation, as VB6 and
' 64-bit VBA do (the VB6 project beside this one prints them), not the HRESULT COM returned.
' tbrun --tests runs each case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    ' Controls: a class that exists is created, and Null raises 94.
    [TestCase]
    Public Sub CreateObject_RegisteredClass_Creates()
        Dim O As Object
        On Error Resume Next
        Set O = CreateObject("Scripting.Dictionary")
        Assert.Strict.AreEqual 0&, Err.Number
    End Sub

    [TestCase]
    Public Sub CreateObject_Null_Raises94()
        Dim O As Object
        On Error Resume Next
        Set O = CreateObject(Null)
        Assert.Strict.AreEqual 94&, Err.Number
    End Sub

    [TestCase]
    Public Sub GetObject_EmptyPathWithClass_Creates()
        Dim O As Object
        On Error Resume Next
        Set O = GetObject("", "Scripting.Dictionary")
        Assert.Strict.AreEqual 0&, Err.Number
    End Sub

    ' The defect: each of these raises the HRESULT, or 5.
    [TestCase]
    Public Sub CreateObject_UnknownClass_Raises429()
        Dim O As Object
        On Error Resume Next
        Set O = CreateObject("No.Such.Class")
        Assert.Strict.AreEqual 429&, Err.Number
    End Sub

    [TestCase]
    Public Sub CreateObject_UnregisteredClsid_Raises429()
        Dim O As Object
        On Error Resume Next
        Set O = CreateObject("new:{00000000-0000-0000-0000-000000000000}")
        Assert.Strict.AreEqual 429&, Err.Number
    End Sub

    [TestCase]
    Public Sub CreateObject_MalformedClsid_Raises429()
        Dim O As Object
        On Error Resume Next
        Set O = CreateObject("new:not-a-guid")
        Assert.Strict.AreEqual 429&, Err.Number
    End Sub

    [TestCase]
    Public Sub CreateObject_EmptyClass_Raises429()
        Dim O As Object
        On Error Resume Next
        Set O = CreateObject("")
        Assert.Strict.AreEqual 429&, Err.Number
    End Sub

    [TestCase]
    Public Sub GetObject_MissingFile_Raises432()
        Dim O As Object
        On Error Resume Next
        Set O = GetObject("C:\no\such\file.xyz")
        Assert.Strict.AreEqual 432&, Err.Number
    End Sub

    [TestCase]
    Public Sub GetObject_MissingFileWithClass_Raises432()
        Dim O As Object
        On Error Resume Next
        Set O = GetObject("C:\no\such\file.xyz", "Scripting.Dictionary")
        Assert.Strict.AreEqual 432&, Err.Number
    End Sub

    [TestCase]
    Public Sub GetObject_UnknownClass_Raises429()
        Dim O As Object
        On Error Resume Next
        Set O = GetObject(, "No.Such.Class")
        Assert.Strict.AreEqual 429&, Err.Number
    End Sub

    [TestCase]
    Public Sub GetObject_NoRunningInstance_Raises429()
        Dim O As Object
        On Error Resume Next
        Set O = GetObject(, "Scripting.Dictionary")
        Assert.Strict.AreEqual 429&, Err.Number
    End Sub

End Module
```

**Expected behavior**
429 or 432, as in the table's VB6 column, as VB6 and 64-bit VBA raise.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: low. A handler written for VB6 or VBA that tests for 429, the usual check that a component is installed, misses every one of these.

A 64-bit build gives the same results. 64-bit VBA here is VBA 7.1 (VBE7.DLL 7.01.1158) in 64-bit Microsoft 365 Access.

What does not reproduce it: a `servername` that cannot be reached (-2147023174, *The RPC server is unavailable.*, in all four), and a `pathname` that is not a moniker Windows can read (`GetObject("notaprogid:xyz")`, -2147221020 in all four). VB6 gives the `GetObject` of a missing file with a class 432 with the description *Class not registered*.

<!-- Reproducer: bugs/createobject-getobject-raw-hresults/ (mode test: `tbrun --tests`; expect lists the three PASS and eight FAIL lines, each with the number BETA 1010 raises); run on BETA 1010 with `bug_repro.mjs run`; 64-bit from the run-time errors data (`errors.mjs run`). VB6 side in vb6/ (VB6 6.0): `bug_repro.mjs vb6` prints 429 and 432. Stated in the Common Errors sections of CreateObject and GetObject (rows `bug: createobject-getobject-raw-hresults`), from errors/VBA.Interaction.yml; when fixed, each row's `error` becomes 429 or 432 and its `vb6` and `bug` go. Found 2026-10-22 by batch 6a of WIP.Errors.md. -->
