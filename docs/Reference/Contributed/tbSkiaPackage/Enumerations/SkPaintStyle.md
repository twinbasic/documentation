---
title: SkPaintStyle
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkPaintStyle
attribution: skia
---

# SkPaintStyle enumeration
{: .no_toc }

Whether a shape is filled, stroked, or both. It is the type of the [**Style**](../SkPaint#style) field of an [**SkPaint**](../SkPaint).

| Member | Value | Description |
|:-------|:------|:------------|
| **Fill**{: #Fill } | `0` | Fills the inside of the shape. |
| **Stroke**{: #Stroke } | `1` | Draws the outline of the shape, [**StrokeWidth**](../SkPaint#strokewidth) wide. |
| **StrokeAndFill**{: #StrokeAndFill } | `2` | Fills the inside and draws the outline. |

![A circle drawn with each style, its outline shown as a thin line: Fill fills the circle, Stroke draws a wide line centred on the outline, and StrokeAndFill does both](../Images/Paint-Style.png){:width="300" height="110"}

The fill and the stroke are drawn with the same paint, so they have the same colour, shader and effects. **StrokeAndFill** draws each pixel once, where a fill and then a stroke of a shape that is not opaque would draw the pixels under the stroke twice.

Write a member with the name of the enumeration, as `SkPaintStyle.Stroke`: **Fill** is also a member of [**SkScaleToFit**](SkScaleToFit).

## Used by

- [**SkPaint**](../SkPaint): [**Style**](../SkPaint#style) field

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkPaint**](../SkPaint)
- [**SkScaleToFit**](SkScaleToFit)
