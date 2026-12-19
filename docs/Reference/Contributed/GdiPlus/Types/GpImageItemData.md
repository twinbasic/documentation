---
title: GpImageItemData
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/GpImageItemData
symbols:
  - GpImageItemData
  - GpImageItemDataNative
---

# GpImageItemData type
{: .no_toc }

An item of extra data stored with an image: a block of bytes, its description and the way it is to be saved.

[**GdiPlusImage.FindFirstItem**](../GdiPlusImage#findfirstitem) and [**FindNextItem**](../GdiPlusImage#findnextitem) return the items of a picture one after another, and [**GetItemData**](../GdiPlusImage#getitemdata) reads the data of one. The item holds its own bytes, so it can be copied, and used after the picture is released. The type mirrors the GDI+ [ImageItemData](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusimaging/ns-gdiplusimaging-imageitemdata) structure and needs GDI+ 1.1.

## Fields

| Field | Type | Meaning |
|:------|:-----|:--------|
| **Position** | **Long** | Where the data goes in the saved file, an [**ItemDataPosition**](../Enumerations/ItemDataPosition) value. |
| **Desc** | **Byte** array, from 0 | A description of how to save the data. It differs for every codec. |
| **Data** | **Byte** array, from 0 | The data, which a codec saves as it is. It has no elements until **GetItemData** reads it. |
| **DataSize** | **Long** | The size of the data in bytes, which is known before **GetItemData** is called. |
| **Cookie** | **Long** | A value that GDI+ uses while it enumerates the items. A program leaves it alone. |

For a PNG file, **Desc** is the name of the chunk with its characters in reverse order. The sample saves a picture, and reads the one item that GDI+ writes into a PNG file.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim path As String = Environ$("TEMP") & "\tbdocs-gdiplus-itemdata.png"
Dim bmp As Bitmap = Bitmap(8, 8)
bmp.Save path, ImageCodecPNG()

Dim img As GdiPlusImage = GdiPlusImage(path)
Dim item As GpImageItemData = img.FindFirstItem()
img.GetItemData item
Set img = Nothing
Kill path

Debug.Print StrReverse(StrConv(item.Desc, vbUnicode))
Debug.Print item.DataSize & " byte: " & item.Data(0)
' Output:
' sRGB
' 1 byte: 0
```

## GpImageItemDataNative

The structure that GDI+ itself reads and fills. The package converts between it and **GpImageItemData**. A program needs it only to call the flat GDI+ functions, such as `GdipFindFirstImageItem`, itself.

| Field | Type | Meaning |
|:------|:-----|:--------|
| **Size** | **Long** | The size of this structure in bytes, `LenB(Of GpImageItemDataNative)`. GDI+ refuses another value. |
| **Position** | **Long** | As in **GpImageItemData**. |
| **Desc** | **LongPtr** | The address of a buffer for the description. |
| **DescSize** | **Long** | The size of that buffer in bytes. |
| **Data** | **LongPtr** | The address of a buffer for the data. |
| **DataSize** | **Long** | The size of the data in bytes. |
| **Cookie** | **Long** | As in **GpImageItemData**. |

## See Also

- [ImageItemData](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusimaging/ns-gdiplusimaging-imageitemdata) -- Microsoft's documentation of the GDI+ structure
- [GdiPlusImage](../GdiPlusImage) class
- [ItemDataPosition](../Enumerations/ItemDataPosition) enumeration
