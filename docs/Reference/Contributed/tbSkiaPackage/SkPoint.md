---
title: SkPoint
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkPoint
attribution: skia
---

# SkPoint type
{: .no_toc }

An **SkPoint** holds two **Single** coordinates, *x* and *y*. It describes a point, or a vector: a direction and a length from the origin, such as the tangent that [**SkPathMeasure.GetPosTan**](SkPathMeasure#getpostan) gives.

```tb check_build check_run
Dim p As SkPoint
p.SetXY 3, 4
Debug.Print p.Length()          ' 5
p.Normalize
Debug.Print p.X & " " & p.Y     ' 0.6 0.8
```

An **SkPoint** is a plain value with no object of Skia behind it: `b = a` copies its two fields. The [conventions](./#conventions) of the package say more about the types.

* TOC
{:toc}

## Fields

### X
{: .no_toc }

The *x* coordinate, which grows to the right. **Single**.

### Y
{: .no_toc }

The *y* coordinate, which grows downwards. **Single**.

## Methods

### Cross
{: .no_toc }

Returns the cross product of the vector and another vector. **Double**.

Syntax: *point*.**Cross(** *other* **)** **As Double**

*other*
: *required* The other **SkPoint**.

The two vectors are taken as vectors in three dimensions, with a *z* of zero. Their cross product has an *x* and a *y* of zero, and **Cross** returns its *z*, `point.X * other.Y - point.Y * other.X`. It is positive when *other* points clockwise from the vector, on a surface whose *y* grows downwards, and negative when it points anticlockwise.

### DistanceTo
{: .no_toc }

Returns the distance from the point to another point. **Double**.

Syntax: *point*.**DistanceTo(** *other* **)** **As Double**

*other*
: *required* The other **SkPoint**.

### Dot
{: .no_toc }

Returns the dot product of the vector and another vector, `point.X * other.X + point.Y * other.Y`. **Double**.

Syntax: *point*.**Dot(** *other* **)** **As Double**

*other*
: *required* The other **SkPoint**.

### Length
{: .no_toc }

Returns the distance from the origin to the point, `Sqr(X * X + Y * Y)`. **Double**.

Syntax: *point*.**Length()** **As Double**

### LengthSquared
{: .no_toc }

Returns the square of [**Length**](#length), `X * X + Y * Y`. **Double**. It needs no square root, so it is the faster way to compare two lengths.

Syntax: *point*.**LengthSquared()** **As Double**

### Normalize
{: .no_toc }

Scales the vector so that its length is 1, keeping its direction. Returns **True** if it was scaled.

Syntax: *point*.**Normalize()** **As Boolean**

A vector of length 0 has no direction: **Normalize** then returns **False** and leaves the vector as it is.

### Offset
{: .no_toc }

Adds *dx* to the *x* coordinate and *dy* to the *y* coordinate, moving the point.

Syntax: *point*.**Offset** *dx*, *dy*

*dx*, *dy*
: *required* **Single** values: the distance to move the point to the right and downwards. A negative value moves it to the left or upwards.

### SetLength
{: .no_toc }

Scales the vector so that its length is *newLength*, keeping its direction. Returns **True** if it was scaled.

Syntax: *point*.**SetLength(** *newLength* **)** **As Boolean**

*newLength*
: *required* A **Single**: the new length. `0` makes the vector `0, 0`.

**SetLength** returns **False** and leaves the vector as it is when the vector has a length of 0, or when *newLength* is negative.

### SetXY
{: .no_toc }

Sets [**X**](#x) and [**Y**](#y).

Syntax: *point*.**SetXY** *x*, *y*

*x*, *y*
: *required* **Single** values: the new coordinates.

## See Also

- [SkRect](SkRect) type
- [SkMatrix](SkMatrix) type -- [**MapPoint**](SkMatrix#mappoint) transforms a point
- [SkPathMeasure](SkPathMeasure) type
