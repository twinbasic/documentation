---
title: vbaObjRelease
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/vbaObjRelease
---
# vbaObjRelease
{: .no_toc }

Releases one COM reference to the object at a given address.

Syntax: **vbaObjRelease** *Address*

*Address*
: *required* **LongPtr**. The address of an **IUnknown**-derived COM object --- typically the value returned by [**ObjPtr**](../Information/ObjPtr).

**vbaObjRelease** is the counterpart of [**vbaObjAddref**](vbaObjAddref): it gives back a reference that **vbaObjAddref** took. twinBASIC's own CEF package uses the two as a pair. It calls **vbaObjAddref** on its owner object when its own reference count rises from zero, and **vbaObjRelease** when the count falls back to zero.

This is a low-level primitive. Ordinary code does not need it --- an **Object** variable releases its reference when it is set to **Nothing** or goes out of scope.

### See Also

- [vbaObjAddref](vbaObjAddref) function
- [vbaObjSet](vbaObjSet) function
- [ObjPtr](../Information/ObjPtr) function
