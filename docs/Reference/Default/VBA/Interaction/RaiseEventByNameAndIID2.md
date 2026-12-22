---
title: RaiseEventByNameAndIID2
parent: Interaction Module
permalink: /tB/Modules/Interaction/RaiseEventByNameAndIID2
---
# RaiseEventByNameAndIID2
{: .no_toc }

Raises an event by name on an object, on the event interface that a given IID names, with the event arguments supplied as a variable-length argument list. **RaiseEventByNameAndIID2** is a twinBASIC addition.

Syntax: **RaiseEventByNameAndIID2(** *iidstring* **,** *object* **,** *procname* [ **,** *arg1* **,** *arg2* **, ...** ] **)**

*iidstring*
: *required* **String**. The IID of the event interface, as a string.

*object*
: *required* **Object**. The object on which to raise the event.

*procname*
: *required* **String**. The name of the event to raise.

*arg1*, *arg2*, ...
: *optional* **ParamArray** of **Variant**. The arguments to pass to the event handler(s), in declaration order.

Returns a **Variant**.

**RaiseEventByNameAndIID2** takes the same arguments as [**RaiseEventByName2**](RaiseEventByName2), with *iidstring* in front of them. [**RaiseEventByNameAndIID**](RaiseEventByNameAndIID) is the same function with the event arguments supplied as a single **Variant** array.

### See Also

- [RaiseEventByNameAndIID](RaiseEventByNameAndIID) function
- [RaiseEventByName2](RaiseEventByName2) function
- [GetDeclaredTypeEventIid](../HiddenModule/GetDeclaredTypeEventIid) function
