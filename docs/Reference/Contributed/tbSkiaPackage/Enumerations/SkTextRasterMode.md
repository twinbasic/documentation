---
title: SkTextRasterMode
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkTextRasterMode
---

# SkTextRasterMode enumeration
{: .no_toc }

How a surface drew the last text drawn on it. It is the type that [**GetLastTextRasterMode**](../SkSurface#getlasttextrastermode) of an [**SkSurface**](../SkSurface) returns. Skia itself has no such type: the package adds it.

| Member | Value | Description |
|:-------|:------|:------------|
| **PathOutline**{: #PathOutline } | `0` | The glyphs were drawn as shapes, like any path, with antialiasing unless the font's edging is **Aliased**. A new surface also returns this value, before any text is drawn on it. |
| **DeviceBilevel**{: #DeviceBilevel } | `1` | The glyphs were drawn from masks made for the surface, with no antialiasing: each pixel is in the glyph or out of it. |
| **DeviceGrayscale**{: #DeviceGrayscale } | `2` | The glyphs were drawn from masks made for the surface, with grayscale antialiasing. |
| **DeviceLCD**{: #DeviceLCD } | `3` | The glyphs were drawn from masks made for the surface, with subpixel antialiasing for the stripes of an LCD screen. |

Text is drawn as shapes when its [**SkFont**](../SkFont) keeps the settings of a new font. A font is drawn from masks once its hinting, its subpixel positioning or its baseline snapping has been set, or its edging set to [**SkFontEdging.SubpixelAntiAlias**](SkFontEdging#SubpixelAntiAlias). Its edging then gives the mode: **Aliased** gives **DeviceBilevel**, **AntiAlias** gives **DeviceGrayscale**, and **SubpixelAntiAlias** gives **DeviceLCD** on a surface whose [**SkSurfaceProps**](../SkSurfaceProps) have a pixel geometry of [**SkPixelGeometry.RGB_H**](SkPixelGeometry#RGB_H) or [**BGR_H**](SkPixelGeometry#BGR_H), and **DeviceGrayscale** on any other.

Write a member with the name of the enumeration, as `SkTextRasterMode.DeviceLCD`.

## Used by

- [**SkSurface**](../SkSurface): [**GetLastTextRasterMode**](../SkSurface#getlasttextrastermode)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkSurface**](../SkSurface)
- [**SkFontEdging**](SkFontEdging)
- [**SkPixelGeometry**](SkPixelGeometry)
