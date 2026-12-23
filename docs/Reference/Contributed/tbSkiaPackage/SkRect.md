---
title: SkRect
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkRect
attribution: skia
---

# SkRect type
{: .no_toc }

An **SkRect** holds a rectangle as four **Single** coordinates: its left and right edges and its top and bottom edges. [**SkIRect**](SkIRect) is the same with **Long** coordinates.

A rectangle is set from its edges with [**SetLTRB**](#setltrb), or from its corner and size with [**SetXYWH**](#setxywh). It is *empty* when its right edge is at or left of its left edge, or its bottom edge at or above its top edge: such a rectangle has no area. Neither method sorts the edges, so a rectangle can be set with its right edge left of its left edge; [**Sort**](#sort) puts them in order.

```tb check_build check_run
Dim a As SkRect, b As SkRect
a.SetXYWH 0, 0, 10, 10
b.SetLTRB 5, 5, 20, 20
Debug.Print a.Intersects(b)                                    ' True
a.Intersect b
Debug.Print a.Left & " " & a.Top & " " & a.Right & " " & a.Bottom    ' 5 5 10 10
Debug.Print a.Contains(9.5, 9.5) & " " & a.Contains(10, 10)    ' True False
```

A rectangle covers the points from its left edge up to its right edge, the right edge itself left out, and the same from top to bottom. So **Contains** gives **False** for a point on the right or bottom edge, and two rectangles that only touch do not intersect.

An **SkRect** is a plain value with no object of Skia behind it: `b = a` copies its four fields. The [conventions](./#conventions) of the package say more about the types.

* TOC
{:toc}

## Fields

### Bottom
{: .no_toc }

The *y* coordinate of the bottom edge. **Single**. It is the bottom edge only when the rectangle is sorted; [**Sort**](#sort) swaps it with [**Top**](#top) if needed.

### Left
{: .no_toc }

The *x* coordinate of the left edge. **Single**. It is the left edge only when the rectangle is sorted; [**Sort**](#sort) swaps it with [**Right**](#right) if needed.

### Right
{: .no_toc }

The *x* coordinate of the right edge. **Single**. It is the right edge only when the rectangle is sorted; [**Sort**](#sort) swaps it with [**Left**](#left) if needed.

### Top
{: .no_toc }

The *y* coordinate of the top edge. **Single**. It is the top edge only when the rectangle is sorted; [**Sort**](#sort) swaps it with [**Bottom**](#bottom) if needed.

## Methods

### CenterX, CenterY
{: .no_toc }

Each returns the centre of the rectangle on one axis: the average of the left and right edges, or of the top and bottom edges. **Single**. The result is the same whether the rectangle is sorted or not.

Syntax: *rect*.**CenterX()** **As Single**\
*rect*.**CenterY()** **As Single**

### Contains
{: .no_toc }

Returns **True** if a point is inside the rectangle: if **Left** <= *x* < **Right** and **Top** <= *y* < **Bottom**. An empty rectangle contains no point.

Syntax: *rect*.**Contains(** *x*, *y* **)** **As Boolean**

*x*, *y*
: *required* **Single** values: the point.

### ContainsRect
{: .no_toc }

Returns **True** if the rectangle covers all of another rectangle. It returns **False** if either rectangle is empty.

Syntax: *rect*.**ContainsRect(** *other* **)** **As Boolean**

*other*
: *required* The other **SkRect**.

### Height
{: .no_toc }

Returns `Bottom - Top`. **Single**. The result is negative when the rectangle is not sorted.

Syntax: *rect*.**Height()** **As Single**

### Inset
{: .no_toc }

Moves each edge of the rectangle towards its centre: the left and right edges by *dx*, the top and bottom edges by *dy*. A positive *dx* makes the rectangle narrower, and a negative one wider; a positive *dy* makes it shorter, and a negative one taller.

Syntax: *rect*.**Inset** *dx*, *dy*

*dx*, *dy*
: *required* **Single** values: the distances.

A rectangle inset by half its width or height, or more, becomes empty.

### Intersect
{: .no_toc }

Sets the rectangle to the area it has in common with another rectangle, and returns **True**. If the two do not intersect, or either is empty, it returns **False** and leaves the rectangle unchanged.

Syntax: *rect*.**Intersect(** *other* **)** **As Boolean**

*other*
: *required* The other **SkRect**.

### Intersects
{: .no_toc }

Returns **True** if the rectangle and another rectangle have an area in common. It returns **False** if either is empty. Neither rectangle is changed.

Syntax: *rect*.**Intersects(** *other* **)** **As Boolean**

*other*
: *required* The other **SkRect**.

### IsEmpty
{: .no_toc }

Returns **True** if **Left** is equal to or greater than **Right**, or **Top** is equal to or greater than **Bottom**: if the rectangle has no area. [**Sort**](#sort) turns a rectangle with a negative width or height into one with a positive width or height.

Syntax: *rect*.**IsEmpty()** **As Boolean**

### Join
{: .no_toc }

Sets the rectangle to the smallest rectangle that covers both it and another rectangle. If *other* is empty, nothing changes; if the rectangle is empty, it becomes a copy of *other*.

Syntax: *rect*.**Join** *other*

*other*
: *required* The other **SkRect**.

### Offset
{: .no_toc }

Moves the rectangle without changing its size: adds *dx* to **Left** and **Right**, and *dy* to **Top** and **Bottom**. A negative *dx* moves it to the left, and a negative *dy* upwards.

Syntax: *rect*.**Offset** *dx*, *dy*

*dx*, *dy*
: *required* **Single** values: the distances.

### Outset
{: .no_toc }

Moves each edge of the rectangle away from its centre, the opposite of [**Inset**](#inset): a positive *dx* makes it wider, and a positive *dy* taller.

Syntax: *rect*.**Outset** *dx*, *dy*

*dx*, *dy*
: *required* **Single** values: the distances.

### RoundOut
{: .no_toc }

Sets an [**SkIRect**](SkIRect) to the smallest rectangle of whole numbers that covers the rectangle: **Left** and **Top** rounded down, **Right** and **Bottom** rounded up.

Syntax: *rect*.**RoundOut** *result*

*result*
: *required* The **SkIRect** to set.

```tb check_build check_run
Dim r As SkRect, ir As SkIRect
r.SetLTRB 1.5, 2.5, 4.5, 5.5
r.RoundOut ir
Debug.Print ir.Left & " " & ir.Top & " " & ir.Right & " " & ir.Bottom    ' 1 2 5 6
```

### SetEmpty
{: .no_toc }

Sets all four edges to `0`. Any rectangle whose right edge is not right of its left edge, or whose bottom edge is not below its top edge, is empty as well: `0, 0, 0, 0` is only the simplest one.

Syntax: *rect*.**SetEmpty**

### SetLTRB
{: .no_toc }

Sets the four edges. The values are not sorted: *l* need not be less than *r*, nor *t* less than *b*.

Syntax: *rect*.**SetLTRB** *l*, *t*, *r*, *b*

*l*, *t*, *r*, *b*
: *required* **Single** values: the left, top, right and bottom edges.

### SetXYWH
{: .no_toc }

Sets the rectangle from its top-left corner and its size: to *x*, *y*, *x* + *w*, *y* + *h*. A negative width or height is not checked.

Syntax: *rect*.**SetXYWH** *x*, *y*, *w*, *h*

*x*, *y*
: *required* **Single** values: the top-left corner.

*w*, *h*
: *required* **Single** values: the width and the height.

### Sort
{: .no_toc }

Swaps **Left** and **Right** if **Left** is greater, and **Top** and **Bottom** if **Top** is greater. Afterwards the width and the height are zero or positive; the rectangle may still be empty.

Syntax: *rect*.**Sort**

### Width
{: .no_toc }

Returns `Right - Left`. **Single**. The result is negative when the rectangle is not sorted.

Syntax: *rect*.**Width()** **As Single**

## See Also

- [SkIRect](SkIRect) type
- [SkRRect](SkRRect) type
- [SkPoint](SkPoint) type
- [SkMatrix](SkMatrix) type -- [**MapRect**](SkMatrix#maprect) transforms a rectangle
