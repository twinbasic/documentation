---
title: SkRRectCorner
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkRRectCorner
---

# SkRRectCorner enumeration
{: .no_toc }

The four corners of an [**SkRRect**](../SkRRect), in clockwise order from the upper left. [**GetRadii**](../SkRRect#getradii) takes one to name the corner whose radii it gives, and the four elements of the array that [**SetRectRadii**](../SkRRect#setrectradii) takes are in this order.

| Member | Value | Description |
|:-------|:------|:------------|
| **UpperLeft**{: #UpperLeft } | `0` | The corner at the left of the top edge. |
| **UpperRight**{: #UpperRight } | `1` | The corner at the right of the top edge. |
| **LowerRight**{: #LowerRight } | `2` | The corner at the right of the bottom edge. |
| **LowerLeft**{: #LowerLeft } | `3` | The corner at the left of the bottom edge. |

Write a member with the name of the enumeration, as `SkRRectCorner.UpperLeft`.

## Used by

- [**SkRRect**](../SkRRect): [**GetRadii**](../SkRRect#getradii), [**SetRectRadii**](../SkRRect#setrectradii), for the order of its *radii*

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkRRect**](../SkRRect)
