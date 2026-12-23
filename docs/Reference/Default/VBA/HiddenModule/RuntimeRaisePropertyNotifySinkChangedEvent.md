---
title: RuntimeRaisePropertyNotifySinkChangedEvent
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeRaisePropertyNotifySinkChangedEvent
---
# RuntimeRaisePropertyNotifySinkChangedEvent
{: .no_toc }

Raises the **OnChanged** notification of **IPropertyNotifySink** for a property of an object.

Syntax: **RuntimeRaisePropertyNotifySinkChangedEvent** *Object*, *DispID*

*Object*
: *required* **Object**. The object that owns the property.

*DispID*
: *required* **Long**. The dispatch ID (DISPID) of the property that changed.

The **VB** package's [**UserControl**](../../Packages/VB/UserControl/) calls it from its **PropertyChanged** method, when the control is loaded and a property name is given. It looks up the dispatch ID of that name on the control's root class object with **GetIDsOfNames**, and calls the procedure with that object and ID when the name is found.

### See Also

- [UserControl](../../Packages/VB/UserControl/) class
- [GetNameFromDispID](GetNameFromDispID) function
