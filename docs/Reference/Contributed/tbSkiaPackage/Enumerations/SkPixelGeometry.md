---
title: SkPixelGeometry
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkPixelGeometry
attribution: skia
---

# SkPixelGeometry enumeration
{: .no_toc }

How the red, green and blue stripes of each pixel of an LCD screen are arranged. Text drawn with subpixel antialiasing uses the stripes to place the edges of glyphs more finely than a whole pixel. It is the type of the pixel geometry of an [**SkSurfaceProps**](../SkSurfaceProps), set with [**SetPixelGeometry**](../SkSurfaceProps#setpixelgeometry).

| Member | Value | Description |
|:-------|:------|:------------|
| **Unknown**{: #Unknown } | `0` | The arrangement is not known. Text is drawn in grayscale. |
| **RGB_H**{: #RGB_H } | `1` | The parts are side by side: red on the left, then green, then blue. |
| **BGR_H**{: #BGR_H } | `2` | The parts are side by side: blue on the left, then green, then red. |
| **RGB_V**{: #RGB_V } | `3` | The parts are one above another: red at the top, then green, then blue. Text is drawn in grayscale. |
| **BGR_V**{: #BGR_V } | `4` | The parts are one above another: blue at the top, then green, then red. Text is drawn in grayscale. |

Use **Unknown** when the arrangement is not known, or when the pixels are not shown as they are: saved to a file, or turned or scaled before they are shown.

A surface draws text with subpixel antialiasing only when its geometry is **RGB_H** or **BGR_H** and the font's edging is [**SkFontEdging.SubpixelAntiAlias**](SkFontEdging#SubpixelAntiAlias). [**GetLastTextRasterMode**](../SkSurface#getlasttextrastermode) of an [**SkSurface**](../SkSurface) says how the last text was drawn.

Write a member with the name of the enumeration, as `SkPixelGeometry.RGB_H`: **Unknown** is also a member of [**SkAlphaType**](SkAlphaType), [**SkColorType**](SkColorType) and [**SkEncodedImageFormat**](SkEncodedImageFormat).

## Used by

- [**SkSurfaceProps**](../SkSurfaceProps): [**SetPixelGeometry**](../SkSurfaceProps#setpixelgeometry), [**GetPixelGeometry**](../SkSurfaceProps#getpixelgeometry), **mGeometry** field, one of the package's [own fields](../#handles)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkSurfaceProps**](../SkSurfaceProps)
- [**SkFontEdging**](SkFontEdging)
- [**SkAlphaType**](SkAlphaType)
- [**SkColorType**](SkColorType)
- [**SkEncodedImageFormat**](SkEncodedImageFormat)
