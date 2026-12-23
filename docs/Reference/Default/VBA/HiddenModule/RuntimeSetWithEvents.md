---
title: RuntimeSetWithEvents
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeSetWithEvents
---
# RuntimeSetWithEvents
{: .no_toc }

Sets, by address, the object held in a variable declared **WithEvents**, for a given event interface.

Syntax: **RuntimeSetWithEvents(** *eIID*, *Container*, *InOutObjPtr*, *NewObj*, *Flags* **)** **As Long**

*eIID*
: *required* A **LongPtr**: the address of the **GUID** of the event interface.

*Container*
: *required* A **LongPtr**: the address of the object that holds the **WithEvents** variable, obtained with **ObjPtr**.

*InOutObjPtr*
: *required* A **LongPtr**: the address of the **WithEvents** variable, obtained with **VarPtr**.

*NewObj*
: *required* A **LongPtr**: the address of the object to assign, obtained with **ObjPtr**.

*Flags*
: *required* A **Long**. The VB package passes the offset of the variable from the start of the container object, as *InOutObjPtr* minus *Container*.

This is a low-level primitive. Ordinary code assigns a **WithEvents** variable with **Set**.

The VB package calls it in the extender of an ActiveX control, to synchronize the events of the client object it holds. It builds the **GUID** from the event interface's identifier string, and ignores the returned **Long**.

### See Also

- [ObjPtr](../Information/ObjPtr) function
- [VarPtr](../Information/VarPtr) function
