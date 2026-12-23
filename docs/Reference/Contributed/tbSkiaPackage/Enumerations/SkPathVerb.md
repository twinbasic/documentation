---
title: SkPathVerb
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkPathVerb
attribution: skia
---

# SkPathVerb enumeration
{: .no_toc }

The kinds of segment of an [**SkPath**](../SkPath), which a path stores as its *verbs*. [**SkPathIter.NextVerb**](../SkPathIter#nextverb) returns one, with its points, and [**SkPath.GetVerbs**](../SkPath#getverbs) gives each as a **Byte** of this value.

| Member | Value | Description |
|:-------|:------|:------------|
| **MoveVerb**{: #MoveVerb } | `0` | Starts a contour. **NextVerb** gives 1 point: the first point of the contour. |
| **LineVerb**{: #LineVerb } | `1` | A straight line. **NextVerb** gives 2 points: the start and the end. |
| **QuadVerb**{: #QuadVerb } | `2` | A quadratic Bézier curve. **NextVerb** gives 3 points: the start, the control point and the end. |
| **ConicVerb**{: #ConicVerb } | `3` | A conic: a quadratic curve with a weight, which can describe an arc of an ellipse. **NextVerb** gives 3 points and the weight. |
| **CubicVerb**{: #CubicVerb } | `4` | A cubic Bézier curve. **NextVerb** gives 4 points: the start, the two control points and the end. |
| **CloseVerb**{: #CloseVerb } | `5` | Closes the contour with a line back to its first point. **NextVerb** gives no points. |
| **DoneVerb**{: #DoneVerb } | `6` | Not a segment: **NextVerb** returns it when every verb of the path has been returned. **GetVerbs** never gives it. |

Write a member with the name of the enumeration, as `SkPathVerb.LineVerb`.

## Used by

- [**SkPathIter**](../SkPathIter): [**NextVerb**](../SkPathIter#nextverb)
- [**SkPath**](../SkPath): [**GetVerbs**](../SkPath#getverbs), which gives each verb as a **Byte**

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkPath**](../SkPath)
- [**SkPathIter**](../SkPathIter)
