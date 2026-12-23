---
title: RaiseEventByName2
parent: Interaction Module
permalink: /tB/Modules/Interaction/RaiseEventByName2
---
# RaiseEventByName2
{: .no_toc }

Raises an event by name on an object, with the event arguments supplied as a variable-length argument list. **RaiseEventByName2** is a twinBASIC addition; the equivalent at compile time is the **RaiseEvent** statement, which requires the event name to be known when the code is written.

Syntax: **RaiseEventByName2(** *object* **,** *procname* [ **,** *arg1* **,** *arg2* **, ...** ] **)**

*object*
: *required* **Object**. The object on which to raise the event. The object must declare a public event with the matching *procname* and an arity matching the number of arguments supplied.

*procname*
: *required* **String**. The name of the event to raise.

*arg1*, *arg2*, ...
: *optional* **ParamArray** of **Variant**. The arguments to pass to the event handler(s), in declaration order.

Returns a **Variant** that is **Empty**. An argument that is a variable is passed by reference: a handler's change to a `ByRef` parameter, such as a "cancel" or "out" parameter, is in the variable when **RaiseEventByName2** returns.

> [!NOTE]
> The array-based variant of this function --- [**RaiseEventByName**](RaiseEventByName) --- takes the argument list as a single packed **Variant** array, which is more convenient when the argument list is itself constructed dynamically. Use **RaiseEventByName2** when the argument list is fixed at the call site.

If *procname* doesn't match any event declared on *object*, a run-time error occurs.

<!-- test: sample raiseeventbyname-arguments -->
> [!WARNING] BETA 1064
> When more or fewer arguments are supplied than the event has parameters, or an argument cannot be converted to its parameter's type, **RaiseEventByName2** calls no handler and raises no error.

<!-- test: bug raiseeventbyname-no-events-crash -->
> [!WARNING] BETA 1063
> An *object* that declares no events, such as a **Collection**, ends the program with an access violation, with no error to handle. Unsaved data is lost.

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
RaiseEventByName2 MyControl, "ValueChanged", "First argument", 123, True
```

### See Also

- [RaiseEventByName](RaiseEventByName) function
- [CallByName](CallByName) function
