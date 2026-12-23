---
title: DataObjectFormat
parent: DataObject
permalink: /tB/Packages/VBRUN/DataObject/DataObjectFormat
---
# DataObjectFormat
{: .no_toc }

A **DataObjectFormat** describes one of the formats a [**DataObject**](.) holds a value in. The descriptor is the element type yielded when iterating a [**DataObjectFormats**](DataObjectFormats) collection, and exposes everything the runtime needs to negotiate a transfer: which clipboard format type the data is in, which aspect (rendering) of it is on offer, and how the bytes are stored.

The interface declares **AspectIndex**, **AspectType**, **FormatType** and **StorageType** as read-write properties. On the descriptors that [**AvailableFormats**](AvailableFormats) returns they are read-only: assigning to any of them raises error 5 (*Invalid procedure call or argument*).

## Members

### AspectIndex

Returns the `lindex` field of the format's OLE `FORMATETC` structure, as a **Long**.

Syntax: *object*.**AspectIndex**

The value is normally `-1`, which means the whole of the data. A different value selects one part of the data, as the source defines it.

### AspectType

Returns which rendering of the underlying data the descriptor refers to, as an [**AspectTypeConstants**](../Constants/AspectTypeConstants) value.

Syntax: *object*.**AspectType**

The values are `vbContent` (the data itself), `vbThumbnail` (a small preview), `vbIcon` (an icon) and `vbDocPrint` (a print-time rendering). Most formats expose only `vbContent`.

### FormatType

Returns the clipboard format type, as a **ClipboardConstants** value.

Syntax: *object*.**FormatType**

Examples: `vbCFText`, `vbCFUnicodeText`, `vbCFBitmap`, `vbCFFiles`. The same numeric identifier can be passed to [**GetData**](GetData) or [**GetFormat**](GetFormat).

### Name

Returns the name of the format, as a **String**. Read-only.

Syntax: *object*.**Name**

For the built-in clipboard formats, whose **FormatType** is from `1` to `17`, the name is the format's number and a short name, in square brackets: `"[1_TEXT]"`, `"[2_BITMAP]"`, `"[8_DIB]"`, `"[13_UNICODETEXT]"`, `"[15_FILESLIST]"`, and so on. For a format registered with `RegisterClipboardFormat`, the name is the one it was registered under, such as `"HTML Format"`. The same name is the key accepted by [**GetDataByName**](GetDataByName) and [**GetFormatByName**](GetFormatByName).

### StorageType

Returns how the data is stored, as a [**StorageTypeContants**](../Constants/StorageTypeContants) value.

Syntax: *object*.**StorageType**

Identifies the medium used to transfer the bytes --- a global memory handle, a file path, an `IStream`, an `IStorage`, a GDI handle, a metafile, or an enhanced metafile. The runtime chooses the medium when it reads the data with [**GetData**](GetData).

### Example

This example reads the name and type of the first available format on a **DataObject**.

```tb check_build
If Data.AvailableFormats.Count > 0 Then
    Dim fmt As DataObjectFormat
    Set fmt = Data.AvailableFormats.Item(1)
    Debug.Print fmt.Name & " (" & fmt.FormatType & ")"
End If
```

## See Also

- [DataObject](.)
- [DataObjectFormats](DataObjectFormats) collection
- [AvailableFormats](AvailableFormats) method
