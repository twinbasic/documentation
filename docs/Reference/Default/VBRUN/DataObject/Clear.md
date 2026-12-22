---
title: Clear
parent: DataObject
permalink: /tB/Packages/VBRUN/DataObject/Clear
---
# Clear
{: .no_toc }

Removes every value and format from the **DataObject**, returning it to the empty state it had when the drag operation started.

Syntax: *object*.**Clear**

*object*
: *required* An object expression that evaluates to a **DataObject**.

After **Clear** returns, [**GetFormat**](GetFormat) reports **False** for every format and [**AvailableFormats**](AvailableFormats) is empty.

**Clear** is available only on the **DataObject** that a drag source receives in its **OLEStartDrag** and **OLESetData** events. On the **DataObject** that a drop target receives in **OLEDragOver** and **OLEDragDrop**, **Clear** raises error 425 (*Invalid object use*).

### Example

```tb check_build
Private Sub Text1_OLEStartDrag(Data As DataObject, AllowedEffects As Long)
    Data.SetData "First payload", vbCFText
    ' Replace the first payload with another one.
    Data.Clear
    Data.SetData "Second payload", vbCFText
    AllowedEffects = vbDropEffectCopy
End Sub
```

### See Also

- [SetData](SetData) method
- [AvailableFormats](AvailableFormats) method
