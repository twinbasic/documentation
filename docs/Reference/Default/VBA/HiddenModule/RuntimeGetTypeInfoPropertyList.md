---
title: RuntimeGetTypeInfoPropertyList
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeGetTypeInfoPropertyList
---
# RuntimeGetTypeInfoPropertyList
{: .no_toc }

Returns a list of property names for an object, built from its type information.

Syntax: **RuntimeGetTypeInfoPropertyList(** *Instance*, *Mode* **)** **As String**

*Instance*
: *required* **Object**. The object whose properties are listed.

*Mode*
: *required* **Long**. Selects which properties the list holds.

The result is a **String**. The **VB** package's standard property pages split it at semicolons into property names.

The **VB** package's **StandardColor**, **StandardFont** and **StandardPicture** property pages each call it with the first selected control and a different *Mode*: 0 for the colour page, 1 for the font page and 2 for the picture page. The colour page reads each named property with **CallByName** and shows its value as a colour. The function is declared with **PreserveSig(True)**.

### See Also

- [GetNameFromDispID](GetNameFromDispID) function
- [PropertyPage](../../Packages/VB/PropertyPage/) class
