---
title: SkPointMode
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkPointMode
attribution: skia
---

# SkPointMode enumeration
{: .no_toc }

Whether an array of points is drawn as separate points, as lines, or as an open polygon. It is the type of the *pointMode* argument of [**DrawPoints**](../SkCanvas#drawpoints) of an [**SkCanvas**](../SkCanvas).

| Member | Value | Description |
|:-------|:------|:------------|
| **Points**{: #Points } | `0` | Draws each point by itself. With a [**StrokeCap**](../SkPaint#strokecap) of **Round**, each point is a circle as wide as the paint's [**StrokeWidth**](../SkPaint#strokewidth); with **Butt** or **Square**, a square of that width. |
| **Lines**{: #Lines } | `1` | Draws a line for each pair of points: the first and second point, then the third and fourth, and so on. Each point is used once. When the number of points is odd, the last point is not drawn. |
| **Polygon**{: #Polygon } | `2` | Draws a line from each point to the next, so that the lines join the points in order. The last point is not joined back to the first. |

Each line is drawn by itself, with the paint's stroke width and cap, and the corners between lines are not joined: [**StrokeJoin**](../SkPaint#strokejoin) does not apply.

Write a member with the name of the enumeration, as `SkPointMode.Lines`.

## Used by

- [**SkCanvas**](../SkCanvas): [**DrawPoints**](../SkCanvas#drawpoints)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkCanvas**](../SkCanvas)
