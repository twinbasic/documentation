---
title: vbaObjSet
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/vbaObjSet
---
# vbaObjSet
{: .no_toc }

Assigns a raw object pointer to an **Object** variable, taking ownership of the existing reference without addrefing.

Syntax: **vbaObjSet(** *DstObject* **,** *SrcObjPtr* **)** **As LongPtr**

*DstObject*
: *required* **IUnknown**. The variable to receive the pointer. Any prior reference is released.

*SrcObjPtr*
: *required* **LongPtr**. The pointer to the COM object that *DstObject* should refer to. The pointer's existing reference count is **not** incremented.

This is the move-without-addref primitive --- used to wrap a raw pointer returned by an API (from a Win32 `IUnknown**` out-parameter, for example) into an **Object** variable without leaking a reference.

The return value mirrors the assigned pointer.

<!-- errors: generated from errors/VBA.HiddenModule.yml by scripts/errors.mjs write; edit the data, not this section -->
### Common Errors

| Error | When |
|---|---|
| [94 (`&H5E`)](tb:Errors#94), *Invalid use of Null* | *SrcObjPtr* is **Null** |

<!-- /errors -->

### See Also

- [vbaObjSetAddref](vbaObjSetAddref) function -- copy-with-addref counterpart
- [vbaObjAddref](vbaObjAddref) procedure
- [ObjPtr](../Information/ObjPtr) function
