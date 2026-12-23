---
title: RuntimeMapDispIdToPropertyPageClsid
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeMapDispIdToPropertyPageClsid
---
# RuntimeMapDispIdToPropertyPageClsid
{: .no_toc }

Looks up the property page assigned to a property of an object, given the property's dispatch ID.

Syntax: **RuntimeMapDispIdToPropertyPageClsid(** *Instance*, *DispID*, *Out* **)** **As Long**

*Instance*
: *required* **Object**. The object whose property is looked up.

*DispID*
: *required* **Long**. The dispatch ID (DISPID) of the property.

*Out*
: *required* **Any**, passed by reference. Receives the CLSID of the page.

The function returns a **Long** result code. It is declared with **PreserveSig(True)**, so the code is returned to the caller and not raised as an error.

The **VB** package's **UserControl** calls it from its **IPerPropertyBrowsing.MapPropertyToPage** implementation. It passes the control's root class object, the dispatch ID and a GUID variable. A result of 0 means that *Out* holds the CLSID. Any other result makes **UserControl** return an empty CLSID and report that the call is not implemented. The caller's comment says that the page is assigned to a property with the `VB_Invoke_Property` attribute, or with the **PropertyPage** attribute.

### See Also

- [RuntimeGetPropertyPageClsidByName](RuntimeGetPropertyPageClsidByName) function
- [GetNameFromDispID](GetNameFromDispID) function
- [UserControl](../../Packages/VB/UserControl/) class
