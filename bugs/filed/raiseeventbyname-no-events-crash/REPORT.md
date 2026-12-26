Filed as [twinbasic/twinbasic#2593](https://github.com/twinbasic/twinbasic/issues/2593).

## `RaiseEventByName` and `RaiseEventByName2` end the program for an object that declares no events, and raise an error for an event no handler is attached to

**Describe the bug**
Two defects of the same two functions:
- Given an object that declares no events, such as a `Collection` or a `Scripting.Dictionary`, `RaiseEventByName` and `RaiseEventByName2` end the program with an access violation (`&HC0000005`), with no error a handler can catch. `Nothing` raises 91, as it should.
- Given an object that declares the event, with no handler attached to it, both raise -2147467259 (`&H80004005`), *Unspecified error*. The `RaiseEvent` statement inside the class raises nothing for an event no handler is attached to. With a handler attached, both functions call it.

The crash was observed in the compiler's test mode, where the access violation ends the case and not the run, and in a built exe, where it ends the program; the error without a handler in the test mode; each 32-bit and 64-bit.

**To Reproduce**
Steps to reproduce the behavior:
1. Open `raiseeventbyname-no-events-crash.twinproj` (attached as `raiseeventbyname-no-events-crash.zip`). It holds the class `EventSource`, which declares one event, the class `Listener`, which handles it, and the test module.
2. Run its test cases. On BETA 1010 the five controls pass, the two cases without a handler fail with -2147467259, and the three cases with a `Collection` or a `Dictionary` fail with `NATIVE EXCEPTION: ACCESS_VIOLATION`.

The modules are meant to be adapted as regression tests. VB6 has no `RaiseEventByName`, so the crash cases assert only that some error is raised.
```vb
' A class that declares one event, for the controls and the no-handler cases. Raise is what
' the RaiseEvent statement does with the same event: with no handler attached, nothing.
Class EventSource

    Public Event Changed(ByVal Value As Long)

    Public Sub Raise(ByVal Value As Long)
        RaiseEvent Changed(Value)
    End Sub

End Class
```
```vb
' Handles EventSource's event and counts the calls, for the control that raises it with a
' handler attached.
Class Listener

    Private WithEvents Source As EventSource
    Public Calls As Long
    Public LastValue As Long

    Public Sub Attach(ByVal S As EventSource)
        Set Source = S
    End Sub

    Private Sub Source_Changed(ByVal Value As Long)
        Calls = Calls + 1
        LastValue = Value
    End Sub

End Class
```
```vb
' Regression tests: RaiseEventByName and RaiseEventByName2 raise an error, and do not end the
' program, for an object that declares no events; and an event with no handler attached is
' raised with no error, as the RaiseEvent statement raises it. tbrun --tests runs each case in
' the compiler's test mode, where an access violation ends the case and not the run, and prints
' PASS or FAIL. The crash cases assert only that some error is raised: VB6 has no
' RaiseEventByName to say which.
[TestFixture]
Module RegressionTests

    ' Controls: Nothing raises 91, a declared event with a handler attached calls it, and a name
    ' the object does not declare raises an error.
    [TestCase]
    Public Sub RaiseEventByName_Nothing_Raises91()
        Dim O As Object
        On Error Resume Next
        RaiseEventByName O, "Changed", Array(1)
        Assert.Strict.AreEqual 91&, Err.Number
    End Sub

    [TestCase]
    Public Sub RaiseEventByName_DeclaredEventWithHandler_CallsIt()
        Dim S As New EventSource
        Dim L As New Listener
        L.Attach S
        On Error Resume Next
        RaiseEventByName S, "Changed", Array(7)
        Assert.Strict.AreEqual 0&, Err.Number
        Assert.Strict.AreEqual 1&, L.Calls
        Assert.Strict.AreEqual 7&, L.LastValue
    End Sub

    [TestCase]
    Public Sub RaiseEventByName2_DeclaredEventWithHandler_CallsIt()
        Dim S As New EventSource
        Dim L As New Listener
        L.Attach S
        On Error Resume Next
        RaiseEventByName2 S, "Changed", 7
        Assert.Strict.AreEqual 0&, Err.Number
        Assert.Strict.AreEqual 1&, L.Calls
    End Sub

    [TestCase]
    Public Sub RaiseEvent_NoHandler_DoesNothing()
        Dim S As New EventSource
        On Error Resume Next
        S.Raise 1
        Assert.Strict.AreEqual 0&, Err.Number
    End Sub

    [TestCase]
    Public Sub RaiseEventByName_UndeclaredEventName_RaisesAnError()
        Dim S As New EventSource
        Dim L As New Listener
        L.Attach S
        On Error Resume Next
        RaiseEventByName S, "Nope", Array(1)
        Assert.Strict.AreNotEqual 0&, Err.Number
    End Sub

    ' The defect: a declared event with no handler attached raises -2147467259, where
    ' RaiseEvent Changed(1) inside the class does nothing.
    [TestCase]
    Public Sub RaiseEventByName_DeclaredEventNoHandler_Succeeds()
        Dim O As Object
        Set O = New EventSource
        On Error Resume Next
        RaiseEventByName O, "Changed", Array(1)
        Assert.Strict.AreEqual 0&, Err.Number
    End Sub

    [TestCase]
    Public Sub RaiseEventByName2_DeclaredEventNoHandler_Succeeds()
        Dim O As Object
        Set O = New EventSource
        On Error Resume Next
        RaiseEventByName2 O, "Changed", 1
        Assert.Strict.AreEqual 0&, Err.Number
    End Sub

    ' The defect: an object that declares no events ends the program.
    [TestCase]
    Public Sub RaiseEventByName_Collection_RaisesAnError()
        Dim O As Object
        Set O = New Collection
        On Error Resume Next
        RaiseEventByName O, "Changed", Array(1)
        Assert.Strict.AreNotEqual 0&, Err.Number
    End Sub

    [TestCase]
    Public Sub RaiseEventByName_Dictionary_RaisesAnError()
        Dim O As Object
        Set O = CreateObject("Scripting.Dictionary")
        On Error Resume Next
        RaiseEventByName O, "Changed", Array(1)
        Assert.Strict.AreNotEqual 0&, Err.Number
    End Sub

    [TestCase]
    Public Sub RaiseEventByName2_Collection_RaisesAnError()
        Dim O As Object
        Set O = New Collection
        On Error Resume Next
        RaiseEventByName2 O, "Changed", 1
        Assert.Strict.AreNotEqual 0&, Err.Number
    End Sub

End Module
```

**Expected behavior**
An error for an object that declares no events, as for a name the object does not declare (which raises an error today), and no error for an event no handler is attached to, as `RaiseEvent` does.

**Desktop:**
 - OS: Windows 10 Pro 22H2 (build 19045)
 - twinBASIC compiler version: BETA 1010

**Additional context**
Severity: high for the crash: a program loses its unsaved data, and an error handler cannot prevent it. Low for the error without a handler, though it makes the function unusable for an event a caller may or may not have handled.

A 64-bit build gives the same results.

<!-- Reproducer: bugs/raiseeventbyname-no-events-crash/ (mode test: `tbrun --tests`; expect lists the five PASS and five FAIL lines); run on BETA 1010 with `bug_repro.mjs run` and `--arch win64`. In a built exe the crash ends the program: the run-time errors probe (`errors.mjs run`) stopped there with exception 0xc0000005, 32-bit and 64-bit, which is why the data has no case for it. Stated in a WARNING by hand (the crash) and a NOTE (no handler) on docs/Reference/Default/VBA/Interaction/RaiseEventByName.md and RaiseEventByName2.md, each beside an HTML comment naming this slug; when fixed, both go. Found 2026-10-22 by batch 6a of WIP.Errors.md. -->
