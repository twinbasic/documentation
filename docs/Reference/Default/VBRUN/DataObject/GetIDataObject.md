---
title: GetIDataObject
parent: DataObject
permalink: /tB/Packages/VBRUN/DataObject/GetIDataObject
---
# GetIDataObject
{: .no_toc }

Returns the OLE `IDataObject` interface behind the **DataObject**.

Syntax: *object*.**GetIDataObject**

*object*
: *required* An object expression that evaluates to a **DataObject**.

The return type is **tbInternal_IDataObject**, the package's own declaration of the OLE `IDataObject` interface. The runtime uses the method to pass the data to OLE during a drag-and-drop operation. A program reads and writes the data through the other members of [**DataObject**](.), such as [**GetData**](GetData) and [**SetData**](SetData).

> [!NOTE]
> **GetIDataObject** is a twinBASIC addition; it has no equivalent in VB6.

### See Also

- [GetData](GetData), [SetData](SetData) methods
