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
: *required* **String**. The IID of the event interface, as a string.

*object*
: *required* **Object**. The object on which to raise the event.

*procname*
: *required* **String**. The name of the event to raise.

*argsarray*
: *optional* **Variant**. An array containing the arguments to pass to the event handler(s), in declaration order.

Returns a **Variant**.

**RaiseEventByNameAndIID** takes the same arguments as [**RaiseEventByName**](RaiseEventByName), with *iidstring* in front of them. [**RaiseEventByNameAndIID2**](RaiseEventByNameAndIID2) is the same function with the event arguments supplied as a variable-length argument list.

### See Also

- [RaiseEventByNameAndIID2](RaiseEventByNameAndIID2) function
- [RaiseEventByName](RaiseEventByName) function
- [GetDeclaredTypeEventIid](../HiddenModule/GetDeclaredTypeEventIid) function
