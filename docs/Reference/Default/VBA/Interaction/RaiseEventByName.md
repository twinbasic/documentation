---
title: RaiseEventByName
parent: Interaction Module
permalink: /tB/Modules/Interaction/RaiseEventByName
---
# RaiseEventByName
{: .no_toc }

Raises an event by name on an object, with the event arguments supplied as a **Variant** array. **RaiseEventByName** is a twinBASIC addition; the equivalent at compile time is the **RaiseEvent** statement, which requires the event name to be known when the code is written.

Syntax: **RaiseEventByName(** *object* **,** *procname* [ **,** *argsarray* ] **)**

*object*
: *required* **Object**. The object on which to raise the event. The object must declare a public event with the matching *procname* and an arity matching the number of items in *argsarray*.

*procname*
: *required* **String**. The name of the event to raise.

*argsarray*
: *optional* **Variant**. A one-dimensional array containing the arguments to pass to the event handler(s), in declaration order. Pass an uninitialized **Variant** for an event that takes no parameters.

Returns a **Variant** that is **Empty**. A handler's change to a `ByRef` parameter does not reach the element of *argsarray* it came from, so a "cancel" or "out" parameter cannot return a value through **RaiseEventByName**: use [**RaiseEventByName2**](RaiseEventByName2) with a variable as the argument.

> [!NOTE]
> The variable-length-argument variant of this function --- [**RaiseEventByName2**](RaiseEventByName2) --- accepts arguments directly via **ParamArray**, which is usually more readable when the event signature is fixed. Use **RaiseEventByName** when the argument list is itself constructed dynamically.

If *procname* doesn't match any event declared on *object*, a run-time error occurs.

<!-- test: sample raiseeventbyname-arguments -->
> [!WARNING] BETA 1064
> When *argsarray* has more or fewer elements than the event has parameters, or an element cannot be converted to its parameter's type, **RaiseEventByName** calls no handler and raises no error.

<!-- test: bug raiseeventbyname-no-events-crash -->
> [!WARNING] BETA 1063
> An *object* that declares no events, such as a **Collection** or a **Scripting.Dictionary**, ends the program with an access violation, with no error to handle. Unsaved data is lost.

<!-- test: bug raiseeventbyname-no-events-crash -->
> [!NOTE] BETA 1063
> An event that no handler is attached to raises error -2147467259 (`&H80004005`), *Unspecified error*. The **RaiseEvent** statement raises nothing for it.

<!-- errors: generated from errors/VBA.Interaction.yml by scripts/errors.mjs write; edit the data, not this section -->
### Common Errors

| Error | When |
|---|---|
| [91 (`&H5B`)](tb:Errors#91), *Object variable or With block variable not set* | *object* is **Nothing** |

<!-- /errors -->

### Example

```tb check_build
Dim MyControl As Object
Dim Args(0) As Variant
Args(0) = "Some argument value"
RaiseEventByName MyControl, "ValueChanged", Args
```

```tb hidden slot=file
' Context for the probe below: a class with an event that has a ByRef parameter.
Class RaiseByNameSource
    Public Event Query(ByRef Value As Long)
End Class
```

```tb hidden slot=file
' Context for the probe below: a handler that counts its calls and changes its argument.
Class RaiseByNameListener
    Private WithEvents Source As RaiseByNameSource
    Public Calls As Long

    Public Sub Attach(ByVal S As RaiseByNameSource)
        Set Source = S
    End Sub

    Private Sub Source_Query(ByRef Value As Long)
        Calls = Calls + 1
        Value = 42
    End Sub
End Class
```

```tb probe check_run id=raiseeventbyname-arguments arch=win32,win64
Dim Source As New RaiseByNameSource
Dim Handler As New RaiseByNameListener
Handler.Attach Source
Dim Args As Variant
Args = Array(5&)
Debug.Print IsEmpty(RaiseEventByName(Source, "Query", Args))      ' True
Debug.Print Handler.Calls & " " & Args(0)                         ' 1 5
Dim Value As Long
Value = 5
Debug.Print IsEmpty(RaiseEventByName2(Source, "Query", Value))    ' True
Debug.Print Handler.Calls & " " & Value                           ' 2 42
RaiseEventByName Source, "Query", Array(1&, 2&)
RaiseEventByName Source, "Query"
RaiseEventByName Source, "Query", Array("abc")
RaiseEventByName2 Source, "Query", 1&, 2&
RaiseEventByName2 Source, "Query", "abc"
Debug.Print Handler.Calls                                         ' 2
On Error Resume Next
RaiseEventByName Source, "Nope", Array(1&)
Debug.Print Err.Number                                            ' -2147467259
```

### See Also

- [RaiseEventByName2](RaiseEventByName2) function
- [CallByName](CallByName) function
