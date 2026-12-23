---
title: RuntimeGetChildControlsList
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeGetChildControlsList
---
# RuntimeGetChildControlsList
{: .no_toc }

Returns an array of the child controls of a container control.

Syntax: **RuntimeGetChildControlsList(** *Container*, *ControlType* **)** **As Variant**

*Container*
: *required* **Object**. The container control.

*ControlType*
: *required* **Long**. Selects which child controls the array holds.

The result is a **Variant** that holds the array.

The **VB** package builds menus with it. It passes a **Menu** control, or the form that contains the menus, together with **vbMenuControl** from [ControlTypeConstants](../../Packages/VBRUN/Constants/ControlTypeConstants), tests the result with **VarType**, and goes through it with **For Each** when **VarType** is not 0.

### See Also

- [Menu](../../Packages/VB/Menu/) class
