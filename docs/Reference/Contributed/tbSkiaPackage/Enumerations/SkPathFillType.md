---
title: SkPathFillType
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkPathFillType
attribution: skia
---

# SkPathFillType enumeration
{: .no_toc }

The rule that says which areas of an [**SkPath**](../SkPath) are inside it, where its contours cross or overlap. [**SetFillType**](../SkPath#setfilltype) sets it, and [**GetFillType**](../SkPath#getfilltype) returns it. A new path has **SkPathFillType.Winding**.

| Member | Value | Description |
|:-------|:------|:------------|
| **Winding**{: #Winding } | `0` | A point is inside if the sum of the signed crossings of the edges is not 0. |
| **EvenOdd**{: #EvenOdd } | `1` | A point is inside if the number of crossings of the edges is odd. |
| **InverseWinding**{: #InverseWinding } | `2` | As **Winding**, but fills the area outside the path in place of the area inside. |
| **InverseEvenOdd**{: #InverseEvenOdd } | `3` | As **EvenOdd**, but fills the area outside the path in place of the area inside. |

Both rules count the edges that a line from a point to far outside the path crosses. *Winding* adds 1 for an edge that goes one way across the line, and subtracts 1 for one that goes the other way: the point is inside if the sum is not 0. *Even-odd* counts every edge as 1: the point is inside if the count is odd.

The area that an inverse fill type fills has no end. [**IsInverseFillType**](../SkPath#isinversefilltype) says whether a path has one, and [**ToggleInverseFillType**](../SkPath#toggleinversefilltype) changes a fill type into its inverse and back.

Write a member with the name of the enumeration, as `SkPathFillType.EvenOdd`.

## Example

```tb check_build check_run
Dim r As SkRect
Dim path As SkPath
r.SetLTRB 0, 0, 30, 30
path.AddRect r
r.SetLTRB 10, 10, 20, 20
path.AddRect r
Debug.Print path.Contains(15, 15)    ' True
path.SetFillType SkPathFillType.EvenOdd
Debug.Print path.Contains(15, 15)    ' False
```

Two contours one inside the other, in the same direction, give the inner area a sum of 2, which is inside by the winding rule and outside by the even-odd rule.

## Used by

- [**SkPath**](../SkPath): [**GetFillType**](../SkPath#getfilltype), [**SetFillType**](../SkPath#setfilltype)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkPath**](../SkPath)
