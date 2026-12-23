---
title: RuntimeCreateRecurseProtectedObjectWrapper
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeCreateRecurseProtectedObjectWrapper
---
# RuntimeCreateRecurseProtectedObjectWrapper
{: .no_toc }

Creates an object that wraps a given object and protects its calls against recursion.

Syntax: **RuntimeCreateRecurseProtectedObjectWrapper(** *Value* **)** **As Object**

*Value*
: *required* An **Object**: the object to wrap.

The function returns the wrapper. Application code has no need to call this function.

The VB package's **UserControl** has a commented-out line that passes a control's extender through this function. The comment on the line says that Excel needs it, to stop a call such as `UC.Extender.xyz` from coming back to the control, as when **DragIcon** on the control calls **DragIcon** on its extender, which calls **DragIcon** on the control again.
