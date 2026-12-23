---
title: RaiseEventByNameAndIID
parent: Interaction Module
permalink: /tB/Modules/Interaction/RaiseEventByNameAndIID
---
# RaiseEventByNameAndIID
{: .no_toc }

Raises an event by name on an object, on the event interface that a given IID names, with the event arguments supplied as a **Variant** array. **RaiseEventByNameAndIID** is a twinBASIC addition.

Syntax: **RaiseEventByNameAndIID(** *iidstring* **,** *object* **,** *procname* [ **,** *argsarray* ] **)**

*iidstring*
: *required* **String**. The IID of the event interface, in registry format with braces (`{xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx}`), in upper or lower case. [**GetDeclaredTypeEventIid**](../HiddenModule/GetDeclaredTypeEventIid) returns it for a class.

*object*
: *required* **Object**. The object on which to raise the event.

*procname*
: *required* **String**. The name of the event to raise.

*argsarray*
: *optional* **Variant**. An array containing the arguments to pass to the event handler(s), in declaration order.

Returns a **Variant** that is **Empty**. A handler's change to a `ByRef` parameter does not reach the element of *argsarray* it came from; [**RaiseEventByNameAndIID2**](RaiseEventByNameAndIID2) with a variable as the argument returns such a change.

**RaiseEventByNameAndIID** takes the same arguments as [**RaiseEventByName**](RaiseEventByName), with *iidstring* in front of them. [**RaiseEventByNameAndIID2**](RaiseEventByNameAndIID2) is the same function with the event arguments supplied as a variable-length argument list. Unlike **RaiseEventByName**, it raises no error for an event that no handler is attached to.

<!-- test: sample raiseeventbynameandiid-arguments -->
> [!WARNING] BETA 1064
> **RaiseEventByNameAndIID** calls no handler and raises no error when *iidstring* is not the IID of an event interface of *object*, when it has no braces, and when *object* declares no event named *procname*.

### Example

This example raises an event of a class through the IID of the class's event interface. `RaiseByIidSource` is a class that declares `Public Event Query(ByRef Value As Long)`.

```tb check_build
Dim Iid As String
Iid = GetDeclaredTypeEventIid(Of RaiseByIidSource)
Dim Source As New RaiseByIidSource
RaiseEventByNameAndIID Iid, Source, "Query", Array(5&)
```

```tb hidden slot=file
' Context for the samples on this page: a class with an event that has a ByRef parameter.
Class RaiseByIidSource
    Public Event Query(ByRef Value As Long)
End Class
```

```tb hidden slot=file
' Context for the probe below: a handler that counts its calls and changes its argument.
Class RaiseByIidListener
    Private WithEvents Source As RaiseByIidSource
    Public Calls As Long

    Public Sub Attach(ByVal S As RaiseByIidSource)
        Set Source = S
    End Sub

    Private Sub Source_Query(ByRef Value As Long)
        Calls = Calls + 1
        Value = 42
    End Sub
End Class
```

```tb probe check_run id=raiseeventbynameandiid-arguments arch=win32,win64
Dim Source As New RaiseByIidSource
Dim Handler As New RaiseByIidListener
Handler.Attach Source
Dim Iid As String
Iid = GetDeclaredTypeEventIid(Of RaiseByIidSource)
Debug.Print Left$(Iid, 1) & Right$(Iid, 1) & " " & Len(Iid)                ' {} 38
Dim Args As Variant
Args = Array(5&)
Debug.Print IsEmpty(RaiseEventByNameAndIID(Iid, Source, "Query", Args))   ' True
Debug.Print Handler.Calls & " " & Args(0)                                  ' 1 5
RaiseEventByNameAndIID LCase$(Iid), Source, "Query", Array(5&)
Debug.Print Handler.Calls                                                  ' 2
Dim Value As Long
Value = 5
Debug.Print IsEmpty(RaiseEventByNameAndIID2(Iid, Source, "Query", Value)) ' True
Debug.Print Handler.Calls & " " & Value                                    ' 3 42
On Error Resume Next
RaiseEventByNameAndIID Mid$(Iid, 2, 36), Source, "Query", Array(5&)
RaiseEventByNameAndIID "{00020400-0000-0000-C000-000000000046}", Source, "Query", Array(5&)
RaiseEventByNameAndIID Iid, Source, "Nope", Array(5&)
RaiseEventByNameAndIID2 Mid$(Iid, 2, 36), Source, "Query", Value
Debug.Print Handler.Calls & " " & Err.Number                               ' 3 0
Dim Unheard As New RaiseByIidSource
RaiseEventByNameAndIID Iid, Unheard, "Query", Array(5&)
RaiseEventByNameAndIID2 Iid, Unheard, "Query", Value
Debug.Print Err.Number                                                     ' 0
```

### See Also

- [RaiseEventByNameAndIID2](RaiseEventByNameAndIID2) function
- [RaiseEventByName](RaiseEventByName) function
- [GetDeclaredTypeEventIid](../HiddenModule/GetDeclaredTypeEventIid) function
