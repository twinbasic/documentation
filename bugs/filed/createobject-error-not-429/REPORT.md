Filed as [twinbasic/twinbasic#2611](https://github.com/twinbasic/twinbasic/issues/2611).

## `CreateObject` and `GetObject` raise a COM error code where VB6 raises error 429, *ActiveX component can't create object*

**Describe the bug**
When `CreateObject` or `GetObject` cannot create or find the object, twinBASIC raises the COM error code, where VB6 raises error 429, *ActiveX component can't create object*, so a handler written for VB6 or VBA does not recognise the error:

| call | VB6 | twinBASIC |
|---|---|---|
| `CreateObject("No.Such.Class")` | 429 | -2147221020 (`&H800401E4`), *Invalid syntax* |
| `CreateObject("Scripting.NoSuchClass")` | 429 | -2147221020, *Invalid syntax* |
| `GetObject(, "No.Such.Class")` | 429 | -2147221005 (`&H800401F3`), *Invalid class string* |
| `GetObject(, "Scripting.Dictionary")`, with no instance running | 429 | -2147221021 (`&H800401E3`), *Operation unavailable* |

In a 64-bit program, `CreateObject("MSScriptControl.ScriptControl")`, a class registered for 32-bit programs only, raises -2147221164 (`&H80040154`), *Class not registered*. Observed in built exes, 32-bit and 64-bit, and in the compiler's test mode.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `createobject-error-not-429.twinproj` (attached as `createobject-error-not-429.zip`).
2. Run its test cases, the module below. On BETA 1010 the control, `CreateObject("Scripting.Dictionary")`, passes, and the five cases that expect 429 or its description fail with the numbers in the table and *Invalid syntax*.

The module is meant to be adapted as a regression test. Each case asserts VB6's result, which the attached VB6 project (`createobject-error-not-429-vb6.zip`) prints.
```vb
' Regression tests: CreateObject and GetObject raise error 429, "ActiveX component
' can't create object", when they cannot create or find the object, as VB6 does
' (the VB6 project beside this one prints VB6's numbers). tbrun --tests runs each
' case and prints PASS or FAIL.
[TestFixture]
Module RegressionTests

    Private Function CreateError(ByVal ProgId As String) As Long
        On Error Resume Next
        Dim o As Object = CreateObject(ProgId)
        Return Err.Number
    End Function

    Private Function GetObjectError(ByVal ProgId As String) As Long
        On Error Resume Next
        Dim o As Object = GetObject(, ProgId)
        Return Err.Number
    End Function

    ' Control: a registered class is created.
    [TestCase]
    Public Sub CreateObject_RegisteredClass_Succeeds()
        Assert.Strict.AreEqual 0&, CreateError("Scripting.Dictionary")
    End Sub

    [TestCase]
    Public Sub CreateObject_UnknownProgId_Raises429()
        Assert.Strict.AreEqual 429&, CreateError("No.Such.Class")
    End Sub

    [TestCase]
    Public Sub CreateObject_UnknownClassOfKnownLibrary_Raises429()
        Assert.Strict.AreEqual 429&, CreateError("Scripting.NoSuchClass")
    End Sub

    [TestCase]
    Public Sub CreateObject_UnknownProgId_Description()
        On Error Resume Next
        Dim o As Object = CreateObject("No.Such.Class")
        Assert.Strict.AreEqual "ActiveX component can't create object", Err.Description
    End Sub

    [TestCase]
    Public Sub GetObject_UnknownProgId_Raises429()
        Assert.Strict.AreEqual 429&, GetObjectError("No.Such.Class")
    End Sub

    [TestCase]
    Public Sub GetObject_ClassWithNoRunningObject_Raises429()
        Assert.Strict.AreEqual 429&, GetObjectError("Scripting.Dictionary")
    End Sub

End Module
```

**Expected behavior**
Error 429, *ActiveX component can't create object*, as VB6 raises for each call in the table.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Found while checking the fix of #2523 ("A project that references the Microsoft Script Control crashes the compiler when it is built for 64-bit programs"): the project now builds for 64-bit programs, and creating the control in one raises *Class not registered* rather than 429. #2490 and its follow-ups cover the numbers raised by a late-bound call that fails; this is the creation of the object.

Severity: low to moderate. An error is raised wherever VB6 raises one, but a handler that tests for 429, the usual test for a component that is not installed, does not recognise it.

<!-- Reproducer: bugs/createobject-error-not-429/ (mode test: `tbrun --tests`; expect lists the one PASS and five FAIL lines, each FAIL with the number or text BETA 1010 gives); verified on BETA 1010 by `bug_repro.mjs verify`. The same numbers in exes (tbrun --exe, win32 and win64), and the Script Control line from a 64-bit exe, from scratch probes not kept. VB6 side in vb6/ (VB6 6.0): `bug_repro.mjs vb6` prints 0 for the Dictionary and 429 for the other four. No page states the error number: docs/Reference/Default/VBA/Interaction/CreateObject.md and GetObject.md do not name one. -->
