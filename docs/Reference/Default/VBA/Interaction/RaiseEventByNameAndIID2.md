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
: *required* **String**. The IID of the event interface, in registry format with braces (`{xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx}`), in upper or lower case. [**GetDeclaredTypeEventIid**](../HiddenModule/GetDeclaredTypeEventIid) returns it for a class.

*object*
: *required* **Object**. The object on which to raise the event.

*procname*
: *required* **String**. The name of the event to raise.

*arg1*, *arg2*, ...
: *optional* **ParamArray** of **Variant**. The arguments to pass to the event handler(s), in declaration order.

Returns a **Variant** that is **Empty**. An argument that is a variable is passed by reference: a handler's change to a `ByRef` parameter is in the variable when **RaiseEventByNameAndIID2** returns.

**RaiseEventByNameAndIID2** takes the same arguments as [**RaiseEventByName2**](RaiseEventByName2), with *iidstring* in front of them. [**RaiseEventByNameAndIID**](RaiseEventByNameAndIID) is the same function with the event arguments supplied as a single **Variant** array. Unlike **RaiseEventByName2**, it raises no error for an event that no handler is attached to.

<!-- test: sample raiseeventbynameandiid-arguments -->
> [!WARNING] BETA 1064
> **RaiseEventByNameAndIID2** calls no handler and raises no error when *iidstring* is not the IID of an event interface of *object*, and when it has no braces.

### See Also

- [RaiseEventByNameAndIID](RaiseEventByNameAndIID) function
- [RaiseEventByName2](RaiseEventByName2) function
- [GetDeclaredTypeEventIid](../HiddenModule/GetDeclaredTypeEventIid) function
