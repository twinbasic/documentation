---
title: SkStrokeCap
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkStrokeCap
attribution: skia
---

# SkStrokeCap enumeration
{: .no_toc }

The shape drawn at the start and the end of a stroked line, or of a contour of a path that is not closed. It is the type of the [**StrokeCap**](../SkPaint#strokecap) field of an [**SkPaint**](../SkPaint).

| Member | Value | Description |
|:-------|:------|:------------|
| **Butt**{: #Butt } | `0` | Adds nothing: the stroke ends where the line ends. |
| **Round**{: #Round } | `1` | Adds a half circle at each end, whose diameter is the width of the stroke. |
| **Square**{: #Square } | `2` | Adds a half square at each end: the stroke goes on past the end for half its width. |

![A thick line drawn with each cap, the thin lines marking its end points: Butt ends at them, Round adds a half circle and Square a half square past each of them](../Images/Stroke-Cap.png){:width="360" height="100"}

A closed contour has no ends, and so no caps. The caps also give the shape of the dots of a dashed line whose dashes have no length ([**MakeDots**](../SkPathEffect#makedots)).

Write a member with the name of the enumeration, as `SkStrokeCap.Round`: **Round** is also a member of [**SkStrokeJoin**](SkStrokeJoin).

## Example

```tb check_build check_run
Dim px(0 To 255) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 1024, 16, 16, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
Dim paint As SkPaint
paint.Color = &HFF000000
paint.StrokeWidth = 4

Dim cap As SkStrokeCap
For cap = SkStrokeCap.Butt To SkStrokeCap.Square
    paint.StrokeCap = cap
    canvas.Clear &HFFFFFFFF
    canvas.DrawLine 4, 8, 12, 8, paint
    Debug.Print px(8 * 16 + 2) = &HFF000000, px(6 * 16 + 2) = &HFF000000
Next
' Output:
' False         False
' True          False
' True          True
```

The line goes from 4 to 12, 4 pixels wide. The pixel at 2, 8 is beside its start, and the pixel at 2, 6 is at the corner of a square cap. **Round** reaches the first and not the second.

## Used by

- [**SkPaint**](../SkPaint): [**StrokeCap**](../SkPaint#strokecap) field

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkPaint**](../SkPaint)
- [**SkStrokeJoin**](SkStrokeJoin)
