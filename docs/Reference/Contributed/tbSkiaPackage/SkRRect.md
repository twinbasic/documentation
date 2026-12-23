---
title: SkRRect
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkRRect
attribution: skia
---

# SkRRect type
{: .no_toc }

An **SkRRect** holds a rectangle with rounded corners: its bounds, an [**SkRect**](SkRect), and a pair of radii for each corner, one along *x* and one along *y*. The radii can make it a rectangle with sharp corners, a circle, an oval, or a rectangle with one or more rounded corners, each corner an arc of an ellipse.

[**DrawRRect**](SkCanvas#drawrrect) draws one, [**ClipRRect**](SkCanvas#cliprrect) clips to one, and [**AddRRect**](SkPath#addrrect) adds one to a path.

```tb check_build check_run
Dim px(0 To 99) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 400, 10, 10, 40
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim r As SkRect
r.SetLTRB 0, 0, 10, 10
Dim rr As SkRRect
rr.SetRectXY r, 4, 4
Dim paint As SkPaint
paint.Color = &HFF0000FF
canvas.DrawRRect rr, paint

Debug.Print Hex$(px(0))         ' FFFFFFFF
Debug.Print Hex$(px(5 * 10))    ' FF0000FF
```

The pixel at the top-left corner is outside the rounded corner, and is left white; the pixel at the middle of the left edge is inside.

The methods that set an **SkRRect** may change the values they are given. A corner with a radius of `0` along either axis gets `0` along both, and is square. Where the curves of two corners on one side would overlap, all the radii are reduced in the same proportion, until they fit:

```tb check_build check_run
Dim r As SkRect
r.SetLTRB 0, 0, 100, 50
Dim rr As SkRRect
rr.SetRectXY r, 30, 40
Dim radii As SkPoint
rr.GetRadii SkRRectCorner.UpperLeft, radii
Debug.Print radii.X & " " & radii.Y    ' 18.75 25
```

Two radii of 40 along the left side need 80, and the side is 50 long: every radius is multiplied by 50 / 80.

An **SkRRect** is a plain value with no object of Skia behind it: `b = a` copies it. Its fields, whose names start with `m`, hold the bounds and the radii for the package's own use: set them with the methods, which check and adjust the values, and read them with [**GetRect**](#getrect) and [**GetRadii**](#getradii). A new **SkRRect** is empty, with all its values `0`. The [conventions](./#conventions) of the package say more about the types.

* TOC
{:toc}

## Methods

### Contains
{: .no_toc }

Returns **True** if a point is inside the rounded rectangle: inside its bounds and inside the curve of each corner. An empty rounded rectangle contains no point. As for an [**SkRect**](SkRect#contains), a point on the right or bottom edge is outside.

Syntax: *rrect*.**Contains(** *x*, *y* **)** **As Boolean**

*x*, *y*
: *required* **Single** values: the point.

### ContainsRect
{: .no_toc }

Returns **True** if a rectangle is inside the rounded rectangle: if its four corners are inside the bounds and inside the curves of the corners, the edges included. It returns **False** if the rounded rectangle or *other* is empty.

Syntax: *rrect*.**ContainsRect(** *other* **)** **As Boolean**

*other*
: *required* The [**SkRect**](SkRect).

### GetRadii
{: .no_toc }

Sets an [**SkPoint**](SkPoint) to the radii of one corner: its **X** to the radius along *x* and its **Y** to the radius along *y*. Both radii are `0`, or both are positive.

Syntax: *rrect*.**GetRadii** *corner*, *result*

*corner*
: *required* An [**SkRRectCorner**](Enumerations/SkRRectCorner): the corner. A value that is not one of its members raises run-time error 5.

*result*
: *required* The **SkPoint** to set.

### GetRect
{: .no_toc }

Sets an [**SkRect**](SkRect) to the bounds. The bounds may have a width or a height of `0`; they are always sorted, with the right edge not left of the left edge and the bottom edge not above the top edge.

Syntax: *rrect*.**GetRect** *bounds*

*bounds*
: *required* The **SkRect** to set.

### Height
{: .no_toc }

Returns the height of the bounds. **Single**.

Syntax: *rrect*.**Height()** **As Single**

### IsEmpty
{: .no_toc }

Returns **True** if the bounds have a width or a height of `0`.

Syntax: *rrect*.**IsEmpty()** **As Boolean**

### IsOval
{: .no_toc }

Returns **True** if the rounded rectangle is an ellipse: if it is not empty, and every corner has half the width as its radius along *x* and half the height as its radius along *y*. A circle is an oval with a width equal to its height.

Syntax: *rrect*.**IsOval()** **As Boolean**

### IsRect
{: .no_toc }

Returns **True** if the rounded rectangle is a rectangle with sharp corners: if it is not empty, and every radius is `0`.

Syntax: *rrect*.**IsRect()** **As Boolean**

### IsSimple
{: .no_toc }

Returns **True** if the four corners have the same radii, and the rounded rectangle is not empty, not a rectangle and not an oval.

Syntax: *rrect*.**IsSimple()** **As Boolean**

A rounded rectangle whose corners have different radii is none of **IsRect**, **IsOval** and **IsSimple**.

### SetOval
{: .no_toc }

Sets the bounds to *bounds*, and the radii of every corner to half its width and half its height: the rounded rectangle becomes the ellipse that fits *bounds*. If *bounds* is empty, the rounded rectangle is empty.

Syntax: *rrect*.**SetOval** *bounds*

*bounds*
: *required* The [**SkRect**](SkRect) the ellipse fits.

### SetRect
{: .no_toc }

Sets the bounds to *bounds*, and every radius to `0`: the rounded rectangle becomes a rectangle with sharp corners. If *bounds* has a width or a height of `0`, the rounded rectangle is empty.

Syntax: *rrect*.**SetRect** *bounds*

*bounds*
: *required* The [**SkRect**](SkRect).

<!-- test: SkiaDifferenceTests.RRect_SetRect_SortsTheRectangle -->
> [!NOTE] 0.0.2.0
> A *bounds* whose **Left** is greater than its **Right**, or whose **Top** is greater than its **Bottom**, raises run-time error 5 and leaves the rounded rectangle as it was. Skia sorts such a rectangle. Call [**Sort**](SkRect#sort) on it first.

### SetRectRadii
{: .no_toc }

Sets the bounds to *bounds*, and the radii of each corner to those of one element of *radii*. This gives each corner a curve of its own.

Syntax: *rrect*.**SetRectRadii** *bounds*, *radii*()

*bounds*
: *required* The [**SkRect**](SkRect).

*radii*
: *required* An array of four [**SkPoint**](SkPoint): the radii of the corners, **X** along *x* and **Y** along *y*, in the order of [**SkRRectCorner**](Enumerations/SkRRectCorner) --- upper left, upper right, lower right, lower left. An array with another number of elements raises run-time error 5.

```tb check_build check_run
Dim r As SkRect
r.SetLTRB 0, 0, 100, 50
Dim radii(0 To 3) As SkPoint
radii(0).X = 20: radii(0).Y = 20    ' upper left
radii(2).X = 10: radii(2).Y = 10    ' lower right
Dim rr As SkRRect
rr.SetRectRadii r, radii
Debug.Print rr.Contains(1, 1) & " " & rr.Contains(99, 1)    ' False True
```

### SetRectXY
{: .no_toc }

Sets the bounds to *bounds*, and gives every corner the radii *rx* along *x* and *ry* along *y*.

Syntax: *rrect*.**SetRectXY** *bounds*, *rx*, *ry*

*bounds*
: *required* The [**SkRect**](SkRect).

*rx*, *ry*
: *required* **Single** values: the radii. If either is `0`, the corners are square. Radii too large for *bounds* are reduced, as the opening of this page says; [**SetOval**](#setoval) makes an oval.

<!-- test: SkiaDifferenceTests.RRect_SetRectXY_NegativeRadiusIsSquare -->
> [!NOTE] 0.0.2.0
> A radius below `0` raises run-time error 5 and leaves the rounded rectangle as it was. Skia gives such a corner a square edge, as it does for `0`.

### Width
{: .no_toc }

Returns the width of the bounds. **Single**.

Syntax: *rrect*.**Width()** **As Single**

## See Also

- [SkRect](SkRect) type
- [SkRRectCorner](Enumerations/SkRRectCorner) enumeration
- [SkPath](SkPath) type -- [**AddRRect**](SkPath#addrrect) and [**AddRoundRect**](SkPath#addroundrect)
- [SkCanvas](SkCanvas) type -- [**DrawRRect**](SkCanvas#drawrrect)
