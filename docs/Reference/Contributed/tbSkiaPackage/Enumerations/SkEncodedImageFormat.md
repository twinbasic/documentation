---
title: SkEncodedImageFormat
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkEncodedImageFormat
attribution: skia
---

# SkEncodedImageFormat enumeration
{: .no_toc }

The format of a picture file. [**GetEncodedFormat**](../SkCodec#getencodedformat) of an [**SkCodec**](../SkCodec) returns it.

| Member | Value | Description |
|:-------|:------|:------------|
| **Unknown**{: #Unknown } | `-1` | No format: what an **SkCodec** that holds no codec returns. |
| **Bmp**{: #Bmp } | `0` | A Windows bitmap, BMP. |
| **Gif**{: #Gif } | `1` | GIF, which can hold several frames. |
| **Ico**{: #Ico } | `2` | A Windows icon, ICO. |
| **Jpeg**{: #Jpeg } | `3` | JPEG. |
| **Png**{: #Png } | `4` | PNG. |
| **Tiff**{: #Tiff } | `1000` | TIFF. |

Write a member with the name of the enumeration, as `SkEncodedImageFormat.Png`: **Unknown** is also a member of [**SkAlphaType**](SkAlphaType), [**SkColorType**](SkColorType) and [**SkPixelGeometry**](SkPixelGeometry).

## Used by

- [**SkCodec**](../SkCodec): [**GetEncodedFormat**](../SkCodec#getencodedformat)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkCodec**](../SkCodec)
- [**SkAlphaType**](SkAlphaType)
- [**SkColorType**](SkColorType)
- [**SkPixelGeometry**](SkPixelGeometry)
