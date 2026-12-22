---
title: SkPath
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkPath
attribution: skia
---

# SkPath type
{: .no_toc }

An **SkPath** holds a shape made of lines and curves: one or more *contours*, each a series of connected segments, open or closed. [**DrawPath**](SkCanvas#drawpath) fills or strokes it, [**ClipPath**](SkCanvas#clippath) clips to it, and [**SkPathMeasure**](SkPathMeasure) measures it.

```tb check_build check_run
Dim px(0 To 63) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 256, 8, 8, 32
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim path As SkPath
path.MoveTo 0, 0
path.LineTo 8, 0
path.LineTo 0, 8
path.Close
Dim paint As SkPaint
paint.Color = &HFF00A000
canvas.DrawPath path, paint

Debug.Print Hex$(px(1 * 8 + 1))    ' FF00A000
Debug.Print Hex$(px(6 * 8 + 6))    ' FFFFFFFF
```

The triangle covers the top-left half of the surface: the pixel at 1, 1 is inside it, and the pixel at 6, 6 outside.

## Verbs and points
{: .no_toc }

A path is a list of *verbs*, the kinds of segment of an [**SkPathVerb**](Enumerations/SkPathVerb), and a list of the points they use. Each contour starts with a move ([**MoveTo**](#moveto)), which gives its first point. Each line ([**LineTo**](#lineto)) or curve ([**QuadTo**](#quadto), [**ConicTo**](#conicto), [**CubicTo**](#cubicto)) goes from the last point to a new one. A close ([**Close**](#close)) connects the last point to the first point of the contour with a line, and makes the contour a closed loop.

A filled open contour is drawn as if it were closed. A stroked one differs: an open contour gets the [**StrokeCap**](SkPaint#strokecap) of the paint at its two ends, and a closed contour gets its [**StrokeJoin**](SkPaint#strokejoin) where the ends meet.

A line or a curve added to an empty path, or after a close, first adds a move: in an empty path to `0, 0`, and after a close to the first point of the contour it closed.

The **Add** methods ([**AddRect**](#addrect), [**AddCircle**](#addcircle), [**AddOval**](#addoval), [**AddRRect**](#addrrect), [**AddRoundRect**](#addroundrect), [**AddArc**](#addarc), [**AddPath**](#addpath)) each add one or more contours of their own.

The fill type of a path ([**GetFillType**](#getfilltype), [**SetFillType**](#setfilltype)), an [**SkPathFillType**](Enumerations/SkPathFillType), says which areas are inside it where its contours cross or overlap. It is **SkPathFillType.Winding** in a new path.

## Copies
{: .no_toc }

A path is copied with [**CopyFrom**](#copyfrom), which gives the copy a path of its own: a change to one leaves the other as it was. A path holds an object of Skia, which it makes when a method first needs it, and releases when the variable goes out of scope or [**Dispose**](#dispose) is called. Pass a path **ByRef**, as every member of the package does. The [conventions](./#conventions) of the package say more.

<!-- test: OwnershipTests.Path_Assignment_CopiesThePath -->
> [!WARNING] 0.0.2.0, BETA 1064
> `b = a`, where *a* is a path that holds a point, never returns. Copy a path with `b.CopyFrom a`.

* TOC
{:toc}

## Methods

### AddArc
{: .no_toc }

Adds an arc as a new contour: a part of the ellipse that fits *oval*, from *startAngle*, over *sweepAngle*. The contour is open.

Syntax: *path*.**AddArc** *oval*, *startAngle*, *sweepAngle*

*oval*
: *required* The [**SkRect**](SkRect) the ellipse fits.

*startAngle*
: *required* A **Single**: where the arc starts, in degrees. `0` is on the right of the ellipse, at the end of the positive *x* axis.

*sweepAngle*
: *required* A **Single**: the length of the arc, in degrees. A positive value goes clockwise, on a surface whose *y* grows downwards.

When *sweepAngle* is 360 or more, or -360 or less, and *startAngle* is a multiple of 90, the whole ellipse is added, as by [**AddOval**](#addoval).

### AddCircle
{: .no_toc }

Adds a circle as a new, closed contour: a move, four conics and a close. The circle starts at its right, at *cx* + *radius*, *cy*, and goes clockwise.

Syntax: *path*.**AddCircle** *cx*, *cy*, *radius*

*cx*, *cy*
: *required* **Single** values: the centre.

*radius*
: *required* A **Single**: the radius. A *radius* of `0` or less raises run-time error 5, and leaves the path unchanged.

### AddOval
{: .no_toc }

Adds an ellipse as a new, closed contour: the ellipse that fits *bounds*, as a move, four conics and a close. It starts at the right of the ellipse, at the middle of the right edge of *bounds*, and goes clockwise.

Syntax: *path*.**AddOval** *bounds*

*bounds*
: *required* The [**SkRect**](SkRect) the ellipse fits.

### AddPath
{: .no_toc }

Adds the contours of another path, moved by *dx*, *dy*.

Syntax: *path*.**AddPath** *source* [, *dx*, *dy* [, *mode* ] ]

*source*
: *required* The **SkPath** to add. It may be the path itself.

*dx*, *dy*
: *optional* **Single** values: the distance to move the contours of *source*, along *x* and *y*. `0` if omitted.

*mode*
: *optional* An [**SkPathAddMode**](Enumerations/SkPathAddMode). With **SkPathAddMode.AppendPath**, the default, the contours of *source* are added as they are. With **SkPathAddMode.ExtendPath**, the first contour of *source* continues the last contour of the path: its move becomes a line from the last point of the path.

### AddRect
{: .no_toc }

Adds a rectangle as a new, closed contour: a move to the top-left corner, three lines and a close. It goes clockwise: to the top-right, the bottom-right and the bottom-left corner.

Syntax: *path*.**AddRect** *bounds*

*bounds*
: *required* The [**SkRect**](SkRect).

### AddRoundRect
{: .no_toc }

Adds a rectangle with rounded corners as a new, closed contour, each corner with the radii *rx* and *ry*. It is the same as [**AddRRect**](#addrrect) with an [**SkRRect**](SkRRect) set by [**SetRectXY**](SkRRect#setrectxy).

Syntax: *path*.**AddRoundRect** *bounds*, *rx*, *ry* [, *direction* ]

*bounds*
: *required* The [**SkRect**](SkRect).

*rx*, *ry*
: *required* **Single** values: the radii of each corner, along *x* and along *y*. Radii too large for the rectangle are reduced, as the [**SkRRect**](SkRRect) page describes. A negative radius, or *bounds* whose edges are not sorted, raises run-time error 5, as [**SetRectXY**](SkRRect#setrectxy) does.

*direction*
: *optional* An [**SkPathDirection**](Enumerations/SkPathDirection): **SkPathDirection.CW**, clockwise, the default, or **SkPathDirection.CCW**, anticlockwise.

### AddRRect
{: .no_toc }

Adds a rounded rectangle as a new, closed contour.

Syntax: *path*.**AddRRect** *rr* [, *direction* ]

*rr*
: *required* The [**SkRRect**](SkRRect).

*direction*
: *optional* An [**SkPathDirection**](Enumerations/SkPathDirection). With **SkPathDirection.CW**, the default, the contour starts at the top of the lower-left corner and goes clockwise. With **SkPathDirection.CCW**, it starts at the bottom of the upper-left corner and goes anticlockwise.

A rounded rectangle whose radii are all `0` is added as a rectangle, with lines only.

### ArcTo
{: .no_toc }

Adds an arc to the last contour: a part of the ellipse that fits *oval*, from *startAngle*, over *sweepAngle*. Unless *forceMoveTo* is **True**, a line first connects the last point of the path to the start of the arc.

Syntax: *path*.**ArcTo** *oval*, *startAngle*, *sweepAngle* [, *forceMoveTo* ]

*oval*
: *required* The [**SkRect**](SkRect) the ellipse fits.

*startAngle*
: *required* A **Single**: where the arc starts, in degrees. `0` is on the right of the ellipse.

*sweepAngle*
: *required* A **Single**: the length of the arc, in degrees. A positive value goes clockwise.

*forceMoveTo*
: *optional* A **Boolean**. **True** starts a new contour at the start of the arc, with a move, in place of the line. **False** if omitted. In an empty path the arc always starts a new contour.

### Close
{: .no_toc }

Closes the last contour: it connects the last point to the first point of the contour with a line, and makes the contour a closed loop. A close does nothing in an empty path, or right after another close.

Syntax: *path*.**Close**

### ComputeTightBounds
{: .no_toc }

Sets an [**SkRect**](SkRect) to the smallest rectangle that holds the lines and curves of the path. Unlike [**GetBounds**](#getbounds), it measures how far each curve reaches, not where its control points are, and it is slower. For a path made only of lines, the two are the same. An empty path gives `0, 0, 0, 0`.

Syntax: *path*.**ComputeTightBounds** *bounds*

*bounds*
: *required* The **SkRect** to set.

```tb check_build check_run
Dim path As SkPath
path.MoveTo 0, 0
path.QuadTo 50, 100, 100, 0
Dim b As SkRect
path.GetBounds b
Debug.Print b.Bottom    ' 100
path.ComputeTightBounds b
Debug.Print b.Bottom    ' 50
```

The control point of the curve is at a *y* of 100, but the curve itself reaches only 50.

### ConicTo
{: .no_toc }

Adds a conic from the last point, towards *cx*, *cy*, to *x*, *y*. A conic is a curve of a circle, an ellipse, a parabola or a hyperbola, according to its *weight*: the arcs of [**AddCircle**](#addcircle) and [**AddOval**](#addoval) are conics.

Syntax: *path*.**ConicTo** *cx*, *cy*, *x*, *y*, *weight*

*cx*, *cy*
: *required* **Single** values: the control point.

*x*, *y*
: *required* **Single** values: the end point.

*weight*
: *required* A **Single**. A weight of `1` adds a quadratic curve, as [**QuadTo**](#quadto) does. A weight below 1 gives a part of an ellipse --- a quarter of a circle has a weight of about 0.7071, the square root of one half --- and a weight above 1 a part of a hyperbola.

### Contains
{: .no_toc }

Returns **True** if a point is inside the path, as its fill type ([**GetFillType**](#getfilltype)) gives it. A point on the outline counts as inside.

Syntax: *path*.**Contains(** *x*, *y* **)** **As Boolean**

*x*, *y*
: *required* **Single** values: the point.

### CopyFrom
{: .no_toc }

Makes the path a copy of another: the same verbs, points and fill type, in a path of its own. A later change to either path leaves the other as it was.

Syntax: *path*.**CopyFrom** *source*

*source*
: *required* The **SkPath** to copy. A *source* that holds no path makes this path empty.

### CountPoints
{: .no_toc }

Returns the number of points of the path. **Long**. It is `0` in an empty path.

Syntax: *path*.**CountPoints()** **As Long**

### CountVerbs
{: .no_toc }

Returns the number of verbs of the path: of moves, lines, curves and closes. **Long**. It is `0` in an empty path.

Syntax: *path*.**CountVerbs()** **As Long**

### CubicTo
{: .no_toc }

Adds a cubic Bézier curve from the last point, towards *c1x*, *c1y*, then towards *c2x*, *c2y*, to *x*, *y*.

Syntax: *path*.**CubicTo** *c1x*, *c1y*, *c2x*, *c2y*, *x*, *y*

*c1x*, *c1y*
: *required* **Single** values: the first control point.

*c2x*, *c2y*
: *required* **Single** values: the second control point.

*x*, *y*
: *required* **Single** values: the end point.

### Dispose
{: .no_toc }

Releases the path's object of Skia, and leaves the path empty. The next method that needs a path makes a new one. The [conventions](./#copies-and-lifetime) of the package say when a program calls it.

Syntax: *path*.**Dispose**

### GetBounds
{: .no_toc }

Sets an [**SkRect**](SkRect) to the smallest rectangle that holds every point of the path, the control points of its curves included. An empty path gives `0, 0, 0, 0`. [**ComputeTightBounds**](#computetightbounds) gives the rectangle that holds the curves themselves.

Syntax: *path*.**GetBounds** *bounds*

*bounds*
: *required* The **SkRect** to set.

### GetFillType
{: .no_toc }

Returns the fill type of the path, the rule that says which areas are inside it. [**SkPathFillType**](Enumerations/SkPathFillType).

Syntax: *path*.**GetFillType()** **As SkPathFillType**

### GetLastPt
{: .no_toc }

Sets an [**SkPoint**](SkPoint) to the last point of the path, and returns **True**. In an empty path, it returns **False** and leaves *result* unchanged.

Syntax: *path*.**GetLastPt(** *result* **)** **As Boolean**

*result*
: *required* The **SkPoint** to set.

### GetPoint
{: .no_toc }

Sets an [**SkPoint**](SkPoint) to one point of the path, and returns **True**. If *index* is negative, or not less than [**CountPoints**](#countpoints), it returns **False** and leaves *result* unchanged.

Syntax: *path*.**GetPoint(** *index*, *result* **)** **As Boolean**

*index*
: *required* A **Long**: the index of the point, counted from 0.

*result*
: *required* The **SkPoint** to set.

### GetPoints
{: .no_toc }

Fills an array with the points of the path, and returns their number. **Long**.

Syntax: *path*.**GetPoints(** *result*() **)** **As Long**

*result*
: *required* A dynamic array of [**SkPoint**](SkPoint). It is redimensioned with one element for each point, from index 0, or erased when the path has no point.

```tb check_build check_run
Dim r As SkRect
r.SetLTRB 0, 0, 10, 20
Dim path As SkPath
path.AddRect r
Dim pts() As SkPoint, pt As SkPoint
Debug.Print path.GetPoints(pts)    ' 4
pt = pts(2)
Debug.Print pt.X & " " & pt.Y      ' 10 20
```

### GetVerbs
{: .no_toc }

Fills an array with the verbs of the path, one **Byte** each, and returns their number. **Long**. Each value is one of [**SkPathVerb**](Enumerations/SkPathVerb).

Syntax: *path*.**GetVerbs(** *result*() **)** **As Long**

*result*
: *required* A dynamic array of **Byte**. It is redimensioned with one element for each verb, from index 0, or erased when the path is empty.

```tb check_build check_run
Dim r As SkRect
r.SetLTRB 0, 0, 10, 10
Dim path As SkPath
path.AddRect r
Dim verbs() As Byte, i As Long, s As String
For i = 0 To path.GetVerbs(verbs) - 1
    s = s & verbs(i) & " "
Next
Debug.Print s    ' 0 1 1 1 5
```

A move, three lines and a close.

### Handle
{: .no_toc }

Returns the address of the path's object of Skia, and makes the object if the path has none yet. **LongPtr**. It exists for the package's own use; the [conventions](./#handles) say why a program leaves it alone.

Syntax: *path*.**Handle()** **As LongPtr**

### IsEmpty
{: .no_toc }

Returns **True** if the path has no verbs. An empty path still has a fill type.

Syntax: *path*.**IsEmpty()** **As Boolean**

### IsInverseFillType
{: .no_toc }

Returns **True** if the fill type is **SkPathFillType.InverseWinding** or **SkPathFillType.InverseEvenOdd**: if the path is filled outside its contours, with an area that has no end.

Syntax: *path*.**IsInverseFillType()** **As Boolean**

### IsLastContourClosed
{: .no_toc }

Returns **True** if the last verb of the path is a close.

Syntax: *path*.**IsLastContourClosed()** **As Boolean**

A move after a close starts a new contour, which is open: **IsLastContourClosed** then returns **False**.

### LineTo
{: .no_toc }

Adds a straight line from the last point to *x*, *y*.

Syntax: *path*.**LineTo** *x*, *y*

*x*, *y*
: *required* **Single** values: the end point.

### MoveTo
{: .no_toc }

Starts a new contour at *x*, *y*.

Syntax: *path*.**MoveTo** *x*, *y*

*x*, *y*
: *required* **Single** values: the first point of the contour.

### Offset
{: .no_toc }

Moves every point of the path by *dx* along *x* and *dy* along *y*.

Syntax: *path*.**Offset** *dx*, *dy*

*dx*, *dy*
: *required* **Single** values: the distances.

### Op
{: .no_toc }

Combines the path with another path, as *operation* says, and replaces the path with the result. Returns **True** if the result could be made; otherwise it returns **False** and leaves the path unchanged.

Syntax: *path*.**Op(** *operand*, *operation* **)** **As Boolean**

*operand*
: *required* The other **SkPath**. It may be the path itself.

*operation*
: *required* An [**SkPathOp**](Enumerations/SkPathOp): the union, the intersection, a difference or the exclusive or of the two areas. A value that is not one of its members returns **False**.

The result is made of contours that do not overlap, and its curves are made simpler where they can be: a cubic may become a quadratic curve, and a quadratic curve a line.

```tb check_build check_run
Dim r As SkRect
Dim a As SkPath, b As SkPath
r.SetLTRB 0, 0, 10, 10
a.AddRect r
r.SetLTRB 5, 5, 15, 15
b.AddRect r
Debug.Print a.Op(b, SkPathOp.Intersect)                        ' True
a.GetBounds r
Debug.Print r.Left & " " & r.Top & " " & r.Right & " " & r.Bottom    ' 5 5 10 10
```

### QuadTo
{: .no_toc }

Adds a quadratic Bézier curve from the last point, towards *cx*, *cy*, to *x*, *y*.

Syntax: *path*.**QuadTo** *cx*, *cy*, *x*, *y*

*cx*, *cy*
: *required* **Single** values: the control point.

*x*, *y*
: *required* **Single** values: the end point.

### Reset
{: .no_toc }

Makes the path empty: removes its verbs and points, and sets its fill type to **SkPathFillType.Winding**.

Syntax: *path*.**Reset**

### SetFillType
{: .no_toc }

Sets the fill type of the path, the rule that says which areas are inside it.

Syntax: *path*.**SetFillType** *fillType*

*fillType*
: *required* An [**SkPathFillType**](Enumerations/SkPathFillType). A value that is not one of its members raises run-time error 5.

### SetOp
{: .no_toc }

Sets the path to the combination of two other paths, as *operation* says, as [**Op**](#op) does. Returns **True** if the result could be made; otherwise it returns **False**.

Syntax: *path*.**SetOp(** *a*, *b*, *operation* **)** **As Boolean**

*a*, *b*
: *required* The two **SkPath** values to combine. Either may be the path itself.

*operation*
: *required* An [**SkPathOp**](Enumerations/SkPathOp). **SkPathOp.Difference** takes *b* away from *a*, and **SkPathOp.ReverseDifference** takes *a* away from *b*.

### SetSimplified
{: .no_toc }

Sets the path to a simpler form of another path, as [**Simplify**](#simplify) does. Returns **True** if the result could be made.

Syntax: *path*.**SetSimplified(** *src* **)** **As Boolean**

*src*
: *required* The **SkPath** to simplify. It may be the path itself.

### Simplify
{: .no_toc }

Replaces the path with a set of contours that do not overlap and cover the same area. Returns **True** if the result could be made; otherwise it returns **False** and leaves the path unchanged. Curves are made simpler where they can be, as by [**Op**](#op).

Syntax: *path*.**Simplify()** **As Boolean**

### ToggleInverseFillType
{: .no_toc }

Replaces the fill type with its inverse: **Winding** with **InverseWinding**, **EvenOdd** with **InverseEvenOdd**, and the other way round. The inverse fills the area that the fill type before left out.

Syntax: *path*.**ToggleInverseFillType**

### Transform
{: .no_toc }

Transforms every point of the path by a matrix. The verbs may change, and there may be more of them.

Syntax: *path*.**Transform** *matrix*

*matrix*
: *required* The [**SkMatrix**](SkMatrix).

### TransformTo
{: .no_toc }

Sets another path to a copy of the path, transformed by a matrix, and leaves the path itself unchanged. What *dest* held before is replaced.

Syntax: *path*.**TransformTo** *matrix*, *dest*

*matrix*
: *required* The [**SkMatrix**](SkMatrix).

*dest*
: *required* The **SkPath** to set.

## See Also

- [SkCanvas](SkCanvas) type -- [**DrawPath**](SkCanvas#drawpath) and [**ClipPath**](SkCanvas#clippath)
- [SkPathIter](SkPathIter) type
- [SkPathMeasure](SkPathMeasure) type
- [SkPathVerb](Enumerations/SkPathVerb) enumeration
- [SkPathFillType](Enumerations/SkPathFillType) enumeration
- [SkPathEffect](SkPathEffect) type
