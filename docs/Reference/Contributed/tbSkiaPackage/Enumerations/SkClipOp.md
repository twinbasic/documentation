---
title: SkClipOp
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkClipOp
attribution: skia
---

# SkClipOp enumeration
{: .no_toc }

How a shape is combined with the clip of an [**SkCanvas**](../SkCanvas): the clip is replaced with the intersection of the clip and the shape, or with the part of the clip outside the shape.

| Member | Value | Description |
|:-------|:------|:------------|
| **Difference**{: #Difference } | `0` | The clip becomes the part of the clip that is outside the shape. |
| **Intersect**{: #Intersect } | `1` | The clip becomes the part of the clip that is inside the shape. |

It is the type of the *op* argument of [**ClipRect**](../SkCanvas#cliprect), [**ClipRRect**](../SkCanvas#cliprrect) and [**ClipPath**](../SkCanvas#clippath), which take **SkClipOp.Intersect** when it is left out. A value that is not one of the members raises run-time error 5.

Write a member with the name of the enumeration, as `SkClipOp.Intersect`: **Difference** and **Intersect** are also members of [**SkPathOp**](SkPathOp), and **Difference** of [**SkBlendMode**](SkBlendMode).

## Used by

- [**SkCanvas**](../SkCanvas): [**ClipRect**](../SkCanvas#cliprect), [**ClipRRect**](../SkCanvas#cliprrect), [**ClipPath**](../SkCanvas#clippath)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkCanvas**](../SkCanvas)
- [**SkPathOp**](SkPathOp)
- [**SkBlendMode**](SkBlendMode)
