---
title: GetData
parent: DataObject
permalink: /tB/Packages/VBRUN/DataObject/GetData
---
# GetData
{: .no_toc }

Returns the value previously stored in the **DataObject** under the given clipboard format, as a **Variant**.

Syntax: *object*.**GetData(** *Format* **)**

*object*
: *required* An object expression that evaluates to a **DataObject**.

*Format*
: *required* A **ClipboardConstants** value identifying the format to read back --- for example `vbCFText`, `vbCFUnicodeText`, `vbCFBitmap`. If the **DataObject** has no data in *Format*, error 5 (*Invalid procedure call or argument*) is raised; test first with [**GetFormat**](GetFormat) when the format may not be present.

The subtype of the returned **Variant** depends on *Format*:

- `vbCFText`, `vbCFUnicodeText` and `vbCFRTF` give a **String**. A request for `vbCFText` returns the Unicode text when the source offers it, and the ANSI text otherwise.
- `vbCFBitmap`, `vbCFDIB`, `vbCFMetafile` and `vbCFEMetafile` give a picture object.
- `vbCFFiles` raises error 5: the list of files is read through the [**Files**](Files) property instead.
- `vbCFLink` raises error 5.
- Every other format gives a **Byte** array holding the raw data. VB6 does not return data in these formats.

To read data by a format name rather than a numeric clipboard constant, use [**GetDataByName**](GetDataByName).

**GetData** is available only on the **DataObject** that a drop target receives in its **OLEDragOver** and **OLEDragDrop** events. On the **DataObject** that a drag source receives, it raises error 425 (*Invalid object use*).

### Example

```tb check_build
If Data.GetFormat(vbCFText) Then
    Dim Text As String
    Text = Data.GetData(vbCFText)
    Debug.Print Text
End If
```

### See Also

- [GetDataByName](GetDataByName) method
- [GetFormat](GetFormat) method
- [SetData](SetData) method
- [AvailableFormats](AvailableFormats) method
