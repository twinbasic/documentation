---
title: SkScaleToFit
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkScaleToFit
attribution: skia
---

# SkScaleToFit enumeration
{: .no_toc }

How [**SkMatrix.SetRectToRect**](../SkMatrix#setrecttorect) maps a source rectangle onto a destination rectangle. **Fill** may scale the two axes by different amounts; the other members scale both by the same amount, so that the source keeps its proportions, and say where in the destination it goes.

| Member | Value | Description |
|:-------|:------|:------------|
| **Fill**{: #Fill } | `0` | Scales each axis on its own, so that the source fills the destination exactly. The default. |
| **Start**{: #Start } | `1` | Scales both axes by the largest amount that keeps the source inside the destination, and aligns it with the left and top edges. |
| **Center**{: #Center } | `2` | Scales as **Start**, and centres the source in the destination. |
| **EndAlign**{: #EndAlign } | `3` | Scales as **Start**, and aligns the source with the right and bottom edges. |

Write a member with the name of the enumeration, as `SkScaleToFit.Center`: **Fill** is also a member of [**SkPaintStyle**](SkPaintStyle), and **Start**, **Center** and **EndAlign** of [**SkTextAlign**](SkTextAlign).

## Example

```tb check_build check_run
Dim src As SkRect, dst As SkRect
src.SetLTRB 0, 0, 10, 20
dst.SetLTRB 0, 0, 100, 100
Dim m As SkMatrix
m.SetRectToRect src, dst, SkScaleToFit.Fill
Debug.Print m.M00 & " " & m.M11 & " " & m.M02    ' 10 5 0
m.SetRectToRect src, dst, SkScaleToFit.EndAlign
Debug.Print m.M00 & " " & m.M11 & " " & m.M02    ' 5 5 50
```

The source is twice as tall as it is wide. **Fill** stretches it 10 times along *x* and 5 times along *y*. **EndAlign** scales it 5 times along both, which makes it 50 wide, and moves it 50 to the right.

## Used by

- [**SkMatrix**](../SkMatrix): [**SetRectToRect**](../SkMatrix#setrecttorect)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkMatrix**](../SkMatrix)
- [**SkPaintStyle**](SkPaintStyle)
- [**SkTextAlign**](SkTextAlign)
