---
title: SkPathDirection
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkPathDirection
attribution: skia
---

# SkPathDirection enumeration
{: .no_toc }

The direction in which a closed shape is added to an [**SkPath**](../SkPath): the *direction* of [**AddRRect**](../SkPath#addrrect) and [**AddRoundRect**](../SkPath#addroundrect). Directions are those of a surface whose *y* grows downwards, as it does on the screen.

| Member | Value | Description |
|:-------|:------|:------------|
| **CW**{: #CW } | `0` | Clockwise. The default. |
| **CCW**{: #CCW } | `1` | Counter-clockwise, or anticlockwise. |

The direction does not change how a single contour is drawn. It matters where contours overlap: by the **Winding** rule of [**SkPathFillType**](SkPathFillType), a contour inside another and in the opposite direction makes a hole, and one in the same direction does not.

[**AddRect**](../SkPath#addrect), [**AddOval**](../SkPath#addoval) and [**AddCircle**](../SkPath#addcircle) take no direction, and always add their shape clockwise.

## Used by

- [SkPath.AddRRect](../SkPath#addrrect)
- [SkPath.AddRoundRect](../SkPath#addroundrect)
