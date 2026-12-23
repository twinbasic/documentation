---
title: SkMatrix
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkMatrix
attribution: skia
---

# SkMatrix type
{: .no_toc }

An **SkMatrix** holds a 3 by 3 matrix that transforms coordinates: it moves (translates), scales, skews and rotates points and vectors, and can add perspective. The matrix of an [**SkCanvas**](SkCanvas) transforms everything the canvas draws; [**SkPath.Transform**](SkPath#transform) transforms a path, and [**MapPoint**](#mappoint) and [**MapRect**](#maprect) transform a point and a rectangle.

The nine elements are fields, named **M** and the row and column they occupy, each from 0 to 2:

| | | |
|:--:|:--:|:--:|
| **M00** | **M01** | **M02** |
| **M10** | **M11** | **M12** |
| **M20** | **M21** | **M22** |

A point is a column vector (*x*, *y*, 1), multiplied by the matrix from the right. The matrix gives three values:

- *x'* = **M00** · *x* + **M01** · *y* + **M02**
- *y'* = **M10** · *x* + **M11** · *y* + **M12**
- *w* = **M20** · *x* + **M21** · *y* + **M22**

and the transformed point is (*x'* / *w*, *y'* / *w*). **M00** and **M11** scale *x* and *y*, **M01** and **M10** skew them, and **M02** and **M12** are the translation. The bottom row adds perspective; in a matrix without perspective it is 0, 0, 1, so *w* is 1. This is the transpose of the layout of the GDI+ [**Matrix**](../GdiPlus/Matrix), where a point is a row vector: the skew that GDI+ calls *m21* is **M01** here, and its *dx* and *dy* are **M02** and **M12**.

A new **SkMatrix** is the *identity*, 1 on the diagonal and 0 elsewhere, which leaves every point where it is. [**SetIdentity**](#setidentity) makes it the identity again.

```tb check_build check_run
Dim m As SkMatrix
m.SetRotate 90, 5, 5          ' a quarter turn about 5, 5
Debug.Print m.M00 & " " & m.M01 & " " & m.M02    ' 0 -1 10
Dim p As SkPoint, q As SkPoint
p.SetXY 1, 1
m.MapPoint p, q
Debug.Print q.X & " " & q.Y                      ' 9 1
```

On a surface whose *y* grows downwards, a positive angle turns clockwise.

## Combining transformations
{: .no_toc }

The **Set** methods ([**SetTranslate**](#settranslate), [**SetScale**](#setscale), [**SetRotate**](#setrotate), [**SetSkew**](#setskew) and the others) replace the whole matrix. The **Pre** and **Post** methods combine a new transformation with the matrix:

- The **Pre** methods ([**PreTranslate**](#pretranslate-prescale-prerotate-preskew), [**PreConcat**](#preconcat), ...) apply the new transformation to a point *before* the matrix: the matrix becomes *matrix* × *new*.
- The **Post** methods ([**PostTranslate**](#posttranslate-postscale-postrotate-postskew), [**PostConcat**](#postconcat), ...) apply it *after* the matrix: the matrix becomes *new* × *matrix*.

```tb check_build check_run
Dim p As SkPoint, q As SkPoint
p.SetXY 1, 1

Dim pre As SkMatrix
pre.SetTranslate 10, 0
pre.PreScale 2, 2             ' scale, then move
pre.MapPoint p, q
Debug.Print q.X & " " & q.Y   ' 12 2

Dim post As SkMatrix
post.SetTranslate 10, 0
post.PostScale 2, 2           ' move, then scale
post.MapPoint p, q
Debug.Print q.X & " " & q.Y   ' 22 2
```

The methods that combine matrices return **True** when they succeed.

An **SkMatrix** is a plain value with no object of Skia behind it: `b = a` copies its nine fields. The [conventions](./#conventions) of the package say more about the types.

* TOC
{:toc}

## Fields

### M00, M01, M02, M10, M11, M12, M20, M21, M22
{: .no_toc }

The elements of the matrix, by row and column, as the table at the top of the page shows. **Single**.

| Field | Meaning | In a new matrix |
|:------|:--------|:----------------|
| **M00** | scale along *x* | `1` |
| **M01** | skew along *x* | `0` |
| **M02** | translation along *x* | `0` |
| **M10** | skew along *y* | `0` |
| **M11** | scale along *y* | `1` |
| **M12** | translation along *y* | `0` |
| **M20** | perspective along *x* | `0` |
| **M21** | perspective along *y* | `0` |
| **M22** | perspective scale | `1` |

## Methods

### HasPerspective
{: .no_toc }

Returns **True** if the matrix has perspective: if **M20** or **M21** is not `0`, or **M22** is not `1`. It is the opposite of [**IsAffine**](#isaffine).

Syntax: *matrix*.**HasPerspective()** **As Boolean**

### Invert
{: .no_toc }

Sets *inverse* to the inverse of the matrix: the matrix that maps each transformed point back to where it was. Returns **True** if the matrix can be inverted, and **False** if it cannot, as when it scales an axis by `0`.

Syntax: *matrix*.**Invert(** *inverse* **)** **As Boolean**

*inverse*
: *required* The **SkMatrix** to set.

```tb check_build check_run
Dim m As SkMatrix, inv As SkMatrix
m.SetScale 2, 4
Debug.Print m.Invert(inv)                  ' True
Debug.Print inv.M00 & " " & inv.M11        ' 0.5 0.25
m.SetScale 0, 1
Debug.Print m.Invert(inv)                  ' False
```

### IsAffine
{: .no_toc }

Returns **True** if the matrix has no perspective: if its bottom row is 0, 0, 1. An affine transformation keeps parallel lines parallel.

Syntax: *matrix*.**IsAffine()** **As Boolean**

### IsIdentity
{: .no_toc }

Returns **True** if the matrix is the identity, 1 on the diagonal and 0 elsewhere.

Syntax: *matrix*.**IsIdentity()** **As Boolean**

### IsScaleTranslate
{: .no_toc }

Returns **True** if the matrix at most scales and translates: if it has no perspective, and **M01** and **M10** are `0`. The identity, a matrix that only scales and one that only translates all return **True**.

Syntax: *matrix*.**IsScaleTranslate()** **As Boolean**

### IsTranslate
{: .no_toc }

Returns **True** if the matrix at most translates: if it is the identity apart from **M02** and **M12**.

Syntax: *matrix*.**IsTranslate()** **As Boolean**

### MapPoint
{: .no_toc }

Transforms a point by the matrix, as the top of the page describes, and returns **True**. It returns **False** when the point cannot be transformed: when a matrix with perspective gives it a *w* of `0`.

Syntax: *matrix*.**MapPoint(** *sourcePoint*, *mapped* **)** **As Boolean**

*sourcePoint*
: *required* The [**SkPoint**](SkPoint) to transform.

*mapped*
: *required* The **SkPoint** to set to the result. It may be the same variable as *sourcePoint*.

### MapRect
{: .no_toc }

Transforms the four corners of a rectangle by the matrix, and sets *mapped* to the smallest rectangle that holds them. Returns **True**. It returns **False**, and leaves *mapped* unchanged, if a corner cannot be transformed.

Syntax: *matrix*.**MapRect(** *bounds*, *mapped* **)** **As Boolean**

*bounds*
: *required* The [**SkRect**](SkRect) to transform.

*mapped*
: *required* The **SkRect** to set.

The result is the transformed rectangle itself only when [**RectStaysRect**](#rectstaysrect) is **True**. A matrix that rotates by 45 degrees turns the rectangle into a diamond, and *mapped* is the rectangle around it.

### PostConcat
{: .no_toc }

Sets the matrix to *other* × *matrix*: the transformation of *other* is applied after that of the matrix. Returns **True** when it succeeds.

Syntax: *matrix*.**PostConcat(** *other* **)** **As Boolean**

*other*
: *required* The **SkMatrix** to combine with.

### PostTranslate, PostScale, PostRotate, PostSkew
{: .no_toc }

Each combines the matrix with a translation, a scale, a rotation or a skew, applied after the matrix, as [**PostConcat**](#postconcat) does with the matrix that [**SetTranslate**](#settranslate), [**SetScale**](#setscale), [**SetRotate**](#setrotate) or [**SetSkew**](#setskew) would make. Returns **True** when it succeeds.

Syntax: *matrix*.**PostTranslate(** *tx*, *ty* **)** **As Boolean**

Syntax: *matrix*.**PostScale(** *sx*, *sy* [, *px*, *py* ] **)** **As Boolean**

Syntax: *matrix*.**PostRotate(** *degrees* [, *px*, *py* ] **)** **As Boolean**

Syntax: *matrix*.**PostSkew(** *kx*, *ky* [, *px*, *py* ] **)** **As Boolean**

The arguments are those of the **Set** method of the same name.

### PreConcat
{: .no_toc }

Sets the matrix to *matrix* × *other*: the transformation of *other* is applied before that of the matrix. Returns **True** when it succeeds.

Syntax: *matrix*.**PreConcat(** *other* **)** **As Boolean**

*other*
: *required* The **SkMatrix** to combine with.

### PreTranslate, PreScale, PreRotate, PreSkew
{: .no_toc }

Each combines the matrix with a translation, a scale, a rotation or a skew, applied before the matrix, as [**PreConcat**](#preconcat) does with the matrix that [**SetTranslate**](#settranslate), [**SetScale**](#setscale), [**SetRotate**](#setrotate) or [**SetSkew**](#setskew) would make. Returns **True** when it succeeds.

Syntax: *matrix*.**PreTranslate(** *tx*, *ty* **)** **As Boolean**

Syntax: *matrix*.**PreScale(** *sx*, *sy* [, *px*, *py* ] **)** **As Boolean**

Syntax: *matrix*.**PreRotate(** *degrees* [, *px*, *py* ] **)** **As Boolean**

Syntax: *matrix*.**PreSkew(** *kx*, *ky* [, *px*, *py* ] **)** **As Boolean**

The arguments are those of the **Set** method of the same name.

### RectStaysRect
{: .no_toc }

Returns **True** if the matrix maps every rectangle to a rectangle whose edges are still horizontal and vertical: if it is the identity, or scales, or rotates by a multiple of 90 degrees, or mirrors an axis, with or without a translation. Such a matrix has no perspective, and either **M01** and **M10** are `0` and **M00** and **M11** are not, or the other way round.

Syntax: *matrix*.**RectStaysRect()** **As Boolean**

### SetAll
{: .no_toc }

Sets all nine elements.

Syntax: *matrix*.**SetAll** *a*, *c*, *tx*, *b*, *d*, *ty*, *p0*, *p1*, *p2*

*a*, *c*, *tx*
: *required* **Single** values: the top row, **M00**, **M01** and **M02** --- the scale along *x*, the skew along *x* and the translation along *x*.

*b*, *d*, *ty*
: *required* **Single** values: the middle row, **M10**, **M11** and **M12** --- the skew along *y*, the scale along *y* and the translation along *y*.

*p0*, *p1*, *p2*
: *required* **Single** values: the bottom row, **M20**, **M21** and **M22** --- `0`, `0` and `1` for a matrix without perspective.

The order is that of the rows, so the arguments are not in the order of the GDI+ [**Matrix**](../GdiPlus/Matrix): `SetAll a, c, tx, b, d, ty, 0, 0, 1` is GDI+'s `Matrix(a, b, c, d, tx, ty)`.

### SetConcat
{: .no_toc }

Sets the matrix to *lhs* × *rhs*: a point is transformed by *rhs* first, then by *lhs*. Either argument may be the matrix itself. Returns **True** when it succeeds.

Syntax: *matrix*.**SetConcat(** *lhs*, *rhs* **)** **As Boolean**

*lhs*, *rhs*
: *required* The two **SkMatrix** values to multiply.

### SetIdentity
{: .no_toc }

Sets the matrix to the identity, which leaves every point where it is.

Syntax: *matrix*.**SetIdentity**

### SetRectToRect
{: .no_toc }

Sets the matrix to scale and translate *src* onto *dst*, and returns **True**.

Syntax: *matrix*.**SetRectToRect(** *src*, *dst* [, *how* ] **)** **As Boolean**

*src*
: *required* The [**SkRect**](SkRect) to map from.

*dst*
: *required* The **SkRect** to map to.

*how*
: *optional* An [**SkScaleToFit**](Enumerations/SkScaleToFit): whether *src* is stretched to fill *dst*, or keeps its proportions and is placed at the start, the centre or the end of *dst*. **SkScaleToFit.Fill** if omitted.

It returns **False**, and leaves the matrix unchanged, if *src* or *dst* is empty, or if *how* is not a member of **SkScaleToFit**.

```tb check_build check_run
Dim src As SkRect, dst As SkRect
src.SetLTRB 0, 0, 10, 20
dst.SetLTRB 0, 0, 100, 100
Dim m As SkMatrix
m.SetRectToRect src, dst, SkScaleToFit.Center
Debug.Print m.M00 & " " & m.M11 & " " & m.M02 & " " & m.M12    ' 5 5 25 0
```

The rectangle is scaled by 5, the largest scale that keeps it inside *dst*, which makes it 50 wide; it is then moved 25 to the right, to the centre.

### SetRotate
{: .no_toc }

Sets the matrix to rotate by *degrees* about the pivot point *px*, *py*, which the matrix leaves where it is. A positive angle turns clockwise, on a surface whose *y* grows downwards.

Syntax: *matrix*.**SetRotate** *degrees* [, *px*, *py* ]

*degrees*
: *required* A **Single**: the angle, in degrees.

*px*, *py*
: *optional* **Single** values: the pivot point. `0, 0` if omitted.

A sine or cosine within 0.0000001 of `0` is made `0`, so a multiple of 90 degrees gives a matrix of exact `0`, `1` and `-1`.

### SetScale
{: .no_toc }

Sets the matrix to scale by *sx* along *x* and *sy* along *y*, about the pivot point *px*, *py*, which the matrix leaves where it is.

Syntax: *matrix*.**SetScale** *sx*, *sy* [, *px*, *py* ]

*sx*, *sy*
: *required* **Single** values: the scales. A negative scale mirrors the axis.

*px*, *py*
: *optional* **Single** values: the pivot point. `0, 0` if omitted.

### SetSinCos
{: .no_toc }

Sets the matrix to rotate by the angle whose sine and cosine are given, about the pivot point *px*, *py*, which the matrix leaves where it is.

Syntax: *matrix*.**SetSinCos** *sinValue*, *cosValue* [, *px*, *py* ]

*sinValue*, *cosValue*
: *required* **Single** values: the sine and the cosine of the angle. If the vector (*sinValue*, *cosValue*) has a length other than 1, the matrix also scales by that length.

*px*, *py*
: *optional* **Single** values: the pivot point. `0, 0` if omitted.

### SetSkew
{: .no_toc }

Sets the matrix to skew by *kx* along *x* and *ky* along *y*, about the pivot point *px*, *py*, which the matrix leaves where it is. A skew of *kx* moves each point along *x* by *kx* times its distance from the pivot along *y*.

Syntax: *matrix*.**SetSkew** *kx*, *ky* [, *px*, *py* ]

*kx*, *ky*
: *required* **Single** values: the skews.

*px*, *py*
: *optional* **Single** values: the pivot point. `0, 0` if omitted.

### SetTranslate
{: .no_toc }

Sets the matrix to move every point by *tx* along *x* and *ty* along *y*.

Syntax: *matrix*.**SetTranslate** *tx*, *ty*

*tx*, *ty*
: *required* **Single** values: the distances.

## See Also

- [SkCanvas](SkCanvas) type -- [**Concat**](SkCanvas#concat), [**SetMatrix**](SkCanvas#setmatrix) and [**GetTotalMatrix**](SkCanvas#gettotalmatrix)
- [SkPath](SkPath) type -- [**Transform**](SkPath#transform)
- [SkScaleToFit](Enumerations/SkScaleToFit) enumeration
- [SkPoint](SkPoint) type
- [Matrix](../GdiPlus/Matrix) class of the GdiPlus package
