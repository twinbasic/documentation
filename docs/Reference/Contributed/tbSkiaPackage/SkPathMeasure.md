---
title: SkPathMeasure
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkPathMeasure
attribution: skia
---

# SkPathMeasure type
{: .no_toc }

An **SkPathMeasure** measures the contours of an [**SkPath**](SkPath): the length of each, the point and the direction at a distance along it, and the part of it between two distances. It is used to place text or marks along a path, or to draw a part of a path, such as a line that grows.

[**SetPath**](#setpath) starts it on the first contour of a path, and [**NextContour**](#nextcontour) moves it to the next. Every other method works on the current contour:

```tb check_build check_run
Dim path As SkPath
path.MoveTo 0, 0
path.LineTo 30, 0
path.LineTo 30, 40

Dim pm As SkPathMeasure
pm.SetPath path
Debug.Print pm.GetLength()                  ' 70
Dim pos As SkPoint, tangent As SkPoint
pm.GetPosTan 45, pos, tangent
Debug.Print pos.X & ", " & pos.Y            ' 30, 15
Debug.Print tangent.X & ", " & tangent.Y    ' 0, 1
```

At a distance of 45, the point is 15 along the second line, which goes downwards: the tangent points along *y*.

**SetPath** copies the parts of the path that it needs, so the path can be changed or released afterwards. An **SkPathMeasure** is copied with [**CopyFrom**](#copyfrom), which gives the copy a measure of its own, on the same contour. The [conventions](./#conventions) of the package say more about copies.

An **SkPathMeasure** that no **SetPath** has started measures nothing: [**GetLength**](#getlength) returns `0`, and the methods that return a **Boolean** return **False**.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the measure a copy of another: the same path, on the same contour. Each then goes on by itself.

Syntax: *measure*.**CopyFrom** *source*

*source*
: *required* The **SkPathMeasure** to copy. A *source* that has no path leaves this measure with none.

### Dispose
{: .no_toc }

Releases the measure's object of Skia. The measure then has no path until [**SetPath**](#setpath) gives it one. The [conventions](./#copies-and-lifetime) of the package say when a program calls it.

Syntax: *measure*.**Dispose**

### GetLength
{: .no_toc }

Returns the length of the current contour, or `0` if the measure has no path. **Single**.

Syntax: *measure*.**GetLength()** **As Single**

### GetPosTan
{: .no_toc }

Sets *pos* to the point at *distance* along the current contour, and *tangent* to the direction of the contour there, and returns **True**. *distance* is first brought into the range from 0 to [**GetLength**](#getlength): a distance below 0 gives the start of the contour, and one beyond its length gives its end.

Syntax: *measure*.**GetPosTan(** *distance*, *pos*, *tangent* **)** **As Boolean**

*distance*
: *required* A **Single**: the distance from the start of the contour.

*pos*
: *required* The [**SkPoint**](SkPoint) to set to the point.

*tangent*
: *required* The **SkPoint** to set to the direction, a vector of length 1.

It returns **False**, and leaves *pos* and *tangent* unchanged, when there is no path, or the contour has a length of `0`.

### GetSegment
{: .no_toc }

Adds to *dest* the part of the current contour from the distance *startD* to the distance *stopD*. Returns **True**; it returns **False** if the part has a length of `0`. Both distances are first brought into the range from 0 to [**GetLength**](#getlength).

Syntax: *measure*.**GetSegment(** *startD*, *stopD*, *dest* [, *startWithMoveTo* ] **)** **As Boolean**

*startD*, *stopD*
: *required* **Single** values: the distances where the part starts and stops. If *startD* is greater than *stopD*, **GetSegment** returns **False** and leaves *dest* unchanged.

*dest*
: *required* The [**SkPath**](SkPath) to add the part to. The part is added after what *dest* already holds.

*startWithMoveTo*
: *optional* A **Boolean**. **True**, the default, starts the part with a move, as a new contour of *dest*. **False** continues the last contour of *dest*.

```tb check_build check_run
Dim path As SkPath
path.MoveTo 0, 0
path.LineTo 100, 0
Dim pm As SkPathMeasure
pm.SetPath path
Dim part As SkPath
Debug.Print pm.GetSegment(25, 75, part)    ' True
Dim b As SkRect
part.GetBounds b
Debug.Print b.Left & " " & b.Right         ' 25 75
```

### IsClosed
{: .no_toc }

Returns **True** if the current contour is closed: if it ends with a close, or [**SetPath**](#setpath) was called with *forceClosed* **True**.

Syntax: *measure*.**IsClosed()** **As Boolean**

### NextContour
{: .no_toc }

Moves to the next contour of the path. Returns **True** if there is one, and **False** when the last contour has been measured.

Syntax: *measure*.**NextContour()** **As Boolean**

```tb check_build check_run
Dim path As SkPath
path.MoveTo 0, 0
path.LineTo 30, 0
path.MoveTo 0, 10
path.LineTo 0, 20
Dim pm As SkPathMeasure
pm.SetPath path
Dim total As Single
Do
    total = total + pm.GetLength()
Loop While pm.NextContour()
Debug.Print total    ' 40
```

### SetPath
{: .no_toc }

Starts the measure on the first contour of a path, in place of any path it had.

Syntax: *measure*.**SetPath** *path* [, *forceClosed* [, *resScale* ] ]

*path*
: *required* The [**SkPath**](SkPath) to measure. The measure copies the parts of it that it needs, so a later change to *path* does not change the measure.

*forceClosed*
: *optional* A **Boolean**. **True** measures each contour as if it were closed, with the line from its last point back to its first. **False** if omitted.

*resScale*
: *optional* A **Single**: the precision with which curves are measured. A value above 1 is more precise, and may be slower. `1` if omitted.

## See Also

- [SkPath](SkPath) type
- [SkPathIter](SkPathIter) type
- [SkPoint](SkPoint) type
