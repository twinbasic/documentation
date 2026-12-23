---
title: RuntimeGetPropertyPageClsidByName
parent: (Default) Module
permalink: /tB/Modules/HiddenModule/RuntimeGetPropertyPageClsidByName
---
# RuntimeGetPropertyPageClsidByName
{: .no_toc }

Returns the CLSID of a property page, given the page's name.

Syntax: **RuntimeGetPropertyPageClsidByName** *PropertyPageName*, *Out*

*PropertyPageName*
: *required* **String**. The name of a property page.

*Out*
: *required* **Any**, passed by reference. Receives the CLSID.

The **VB** package's **UserControl** calls it for each name in the control's property-page list when a property sheet asks which pages to show. It passes a 16-byte GUID variable as *Out* and copies its bytes into the array of CLSIDs that it returns. It sets an error handler around the call that skips a name for which the call fails.

### See Also

- [RuntimeMapDispIdToPropertyPageClsid](RuntimeMapDispIdToPropertyPageClsid) function
- [PropertyPage](../../Packages/VB/PropertyPage/) class
- [UserControl](../../Packages/VB/UserControl/) class
