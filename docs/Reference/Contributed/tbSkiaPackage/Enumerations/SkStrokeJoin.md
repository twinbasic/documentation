---
title: SkStrokeJoin
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkStrokeJoin
attribution: skia
---

# SkStrokeJoin enumeration
{: .no_toc }

The shape of the outside of a corner, where two segments of a stroke meet: at the corners of a stroked rectangle, and where the lines and curves of a stroked path join. It is the type of the [**StrokeJoin**](../SkPaint#strokejoin) field of an [**SkPaint**](../SkPaint).

| Member | Value | Description |
|:-------|:------|:------------|
| **Miter**{: #Miter } | `0` | Extends the outer edges of the two segments until they meet, in a point. A corner sharper than [**StrokeMiter**](../SkPaint#strokemiter) allows is drawn as **Bevel**. |
| **Round**{: #Round } | `1` | Adds a circle at the corner, whose diameter is the width of the stroke. |
| **Bevel**{: #Bevel } | `2` | Joins the outer edges of the two segments with a straight line, which cuts the corner off. |

![A thick stroke with one corner, its centre line shown thin, drawn with each join: Miter gives a sharp corner, Round a rounded one, and Bevel a corner cut straight across](../Images/Stroke-Join.png){:width="360" height="110"}

Write a member with the name of the enumeration, as `SkStrokeJoin.Round`: **Round** is also a member of [**SkStrokeCap**](SkStrokeCap).

## Example

```tb check_build check_run
Dim px(0 To 255) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 1024, 16, 16, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
Dim paint As SkPaint
paint.Color = &HFF000000
paint.Style = SkPaintStyle.Stroke
paint.StrokeWidth = 4
Dim r As SkRect
r.SetLTRB 4, 4, 12, 12

Dim join As SkStrokeJoin
For join = SkStrokeJoin.Miter To SkStrokeJoin.Bevel
    paint.StrokeJoin = join
    canvas.Clear &HFFFFFFFF
    canvas.DrawRect r, paint
    Debug.Print px(2 * 16 + 2) = &HFF000000, px(2 * 16 + 3) = &HFF000000
Next
' Output:
' True          True
' False         True
' False         False
```

The stroke of the square is 4 pixels wide, so its outer edge is at 2. The pixel at 2, 2 is the tip of the top-left corner, and the pixel at 3, 2 is beside it.

## Used by

- [**SkPaint**](../SkPaint): [**StrokeJoin**](../SkPaint#strokejoin) field

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkPaint**](../SkPaint)
- [**SkStrokeCap**](SkStrokeCap)
