---
title: SetData
parent: DataObject
permalink: /tB/Packages/VBRUN/DataObject/SetData
---
# SetData
{: .no_toc }

Stores a value in the **DataObject** under a given clipboard format. Calling **SetData** several times against the same object lets one logical payload be made available under several formats --- for example as `vbCFText` and `vbCFUnicodeText` --- so each consumer can pick the representation it understands.

Syntax: *object*.**SetData** [ *Value* ] [ **,** *Format* ]

*object*
: *required* An object expression that evaluates to a **DataObject**.

*Value*
: *optional* The value to store. What is accepted depends on *Format*, as described below.

*Format*
: *optional* A **ClipboardConstants** value --- `vbCFText`, `vbCFUnicodeText`, `vbCFBitmap`, and so on --- naming the clipboard format under which *Value* is stored. If omitted, the format is chosen from *Value*: a bitmap picture is stored as `vbCFDIB`, an enhanced metafile as `vbCFEMetafile`, a metafile as `vbCFMetafile`, and any other value as `vbCFText`, converted with **CStr**. A **Null** *Value*, or a picture of another type, raises error 461.

When *Format* is given, *Value* must suit it:

- `vbCFText`, `vbCFUnicodeText` and `vbCFRTF` store *Value* converted with **CStr**.
- `vbCFBitmap`, `vbCFDIB` and `vbCFPalette` need a bitmap **StdPicture**. `vbCFEMetafile` needs an enhanced-metafile **StdPicture**, and `vbCFMetafile` a metafile **StdPicture**. Any other value raises error 461 (*Specified format doesn't match format of data*).
- `vbCFFiles` with a *Value* raises error 5 (*Invalid procedure call or argument*). To offer a list of files, call `SetData , vbCFFiles` and add the paths to the [**Files**](Files) collection.
- Every other format needs a **Byte** array. Any other value raises error 675.

When *Format* is given without *Value*, the **DataObject** offers the format without its data. The data is requested later, when the drop target reads it: the runtime raises the source's **OLESetData** event, whose handler supplies the value with another call to **SetData**, or, for `vbCFFiles`, by adding the paths to [**Files**](Files). When neither argument is given, error 673 is raised.

When using a custom (private) clipboard format, register it with the system through `RegisterClipboardFormat` before passing its identifier to **SetData**; otherwise other applications will not be able to read the data back.

**SetData** is available only on the **DataObject** that a drag source receives in its **OLEStartDrag** and **OLESetData** events. On the **DataObject** that a drop target receives in **OLEDragOver** and **OLEDragDrop**, it raises error 425 (*Invalid object use*).

### Example

```tb check_build
Private Sub Text1_OLEStartDrag(Data As DataObject, AllowedEffects As Long)
    Data.SetData "Hello, world!", vbCFText
    Data.SetData LoadPicture("logo.bmp"), vbCFBitmap
    AllowedEffects = vbDropEffectCopy
End Sub
```

### See Also

- [Clear](Clear) method
- [GetData](GetData) method
- [GetFormat](GetFormat) method
