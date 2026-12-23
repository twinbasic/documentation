---
title: SkPathOp
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkPathOp
attribution: skia
---

# SkPathOp enumeration
{: .no_toc }

The operations that combine the areas of two paths into one. [**SkPath.Op**](../SkPath#op) combines a path with another, and [**SkPath.SetOp**](../SkPath#setop) sets a path to the combination of two others. In this table, the *first* path is the path whose **Op** is called, or the *a* of **SetOp**, and the *second* is the other.

| Member | Value | Description |
|:-------|:------|:------------|
| **Difference**{: #Difference } | `0` | The first path less the second: the area of the first that the second does not cover. |
| **Intersect**{: #Intersect } | `1` | The area that both paths cover. |
| **UnionOp**{: #UnionOp } | `2` | The area that either path covers, or both. |
| **XorOp**{: #XorOp } | `3` | The area that one path covers and the other does not. |
| **ReverseDifference**{: #ReverseDifference } | `4` | The second path less the first: the area of the second that the first does not cover. |

Write a member with the name of the enumeration, as `SkPathOp.Intersect`: **Difference** and **Intersect** are also members of [**SkClipOp**](SkClipOp), and **Difference** of [**SkBlendMode**](SkBlendMode).

## Used by

- [**SkPath**](../SkPath): [**Op**](../SkPath#op), [**SetOp**](../SkPath#setop)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkPath**](../SkPath)
- [**SkClipOp**](SkClipOp)
- [**SkBlendMode**](SkBlendMode)
