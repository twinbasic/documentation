---
title: SkIRect
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkIRect
attribution: skia
---

# SkIRect type
{: .no_toc }

An **SkIRect** holds a rectangle as four **Long** coordinates: its left and right edges and its top and bottom edges. It describes whole pixels, such as the clip of a canvas that [**GetDeviceClipBounds**](SkCanvas#getdeviceclipbounds) gives, or the centre of an image that [**DrawImageNine**](SkCanvas#drawimagenine) stretches. [**SkRect**](SkRect) is the same with **Single** coordinates, and its [**RoundOut**](SkRect#roundout) gives the **SkIRect** that covers it.

```tb check_build check_run
Dim a As SkIRect, b As SkIRect
a.SetXYWH 0, 0, 10, 10
b.SetLTRB 5, 5, 20, 20
a.Join b
Debug.Print a.Left & " " & a.Top & " " & a.Width() & " " & a.Height()    ' 0 0 20 20
Debug.Print a.Contains(19, 19) & " " & a.Contains(20, 20)              ' True False
```

The members are those of **SkRect**, with **Long** in place of **Single**. A rectangle is *empty* when its right edge is at or left of its left edge, or its bottom edge at or above its top edge. It covers the pixels from its left edge up to its right edge, the right edge itself left out, and the same from top to bottom: a rectangle from 0, 0 to 2, 2 covers four pixels.

An **SkIRect** is a plain value with no object of Skia behind it: `b = a` copies its four fields. The [conventions](./#conventions) of the package say more about the types.

* TOC
{:toc}

## Fields

### Bottom
{: .no_toc }

The *y* coordinate of the bottom edge. **Long**. It is the bottom edge only when the rectangle is sorted; [**Sort**](#sort) swaps it with [**Top**](#top) if needed.

### Left
{: .no_toc }

The *x* coordinate of the left edge. **Long**. It is the left edge only when the rectangle is sorted; [**Sort**](#sort) swaps it with [**Right**](#right) if needed.

### Right
{: .no_toc }

The *x* coordinate of the right edge. **Long**. It is the right edge only when the rectangle is sorted; [**Sort**](#sort) swaps it with [**Left**](#left) if needed.

### Top
{: .no_toc }

The *y* coordinate of the top edge. **Long**. It is the top edge only when the rectangle is sorted; [**Sort**](#sort) swaps it with [**Bottom**](#bottom) if needed.

## Methods

### Contains
{: .no_toc }

Returns **True** if a point is inside the rectangle: if **Left** <= *x* < **Right** and **Top** <= *y* < **Bottom**. Taken as a pixel, the point is the pixel from *x*, *y* to *x* + 1, *y* + 1, and **Contains** returns **True** if the rectangle covers it. An empty rectangle contains no point.

Syntax: *rect*.**Contains(** *x*, *y* **)** **As Boolean**

*x*, *y*
: *required* **Long** values: the point.

### ContainsRect
{: .no_toc }

Returns **True** if the rectangle covers all of another rectangle. It returns **False** if either rectangle is empty.

Syntax: *rect*.**ContainsRect(** *other* **)** **As Boolean**

*other*
: *required* The other **SkIRect**.

### Height
{: .no_toc }

Returns `Bottom - Top`. **Long**. The result is negative when the rectangle is not sorted.

Syntax: *rect*.**Height()** **As Long**

### Inset
{: .no_toc }

Moves each edge of the rectangle towards its centre: the left and right edges by *dx*, the top and bottom edges by *dy*. A positive *dx* makes the rectangle narrower, and a negative one wider; a positive *dy* makes it shorter, and a negative one taller.

Syntax: *rect*.**Inset** *dx*, *dy*

*dx*, *dy*
: *required* **Long** values: the distances.

### Intersect
{: .no_toc }

Sets the rectangle to the area it has in common with another rectangle, and returns **True**. If the two do not intersect, or either is empty, it returns **False** and leaves the rectangle unchanged.

Syntax: *rect*.**Intersect(** *other* **)** **As Boolean**

*other*
: *required* The other **SkIRect**.

### Intersects
{: .no_toc }

Returns **True** if the rectangle and another rectangle have an area in common. It returns **False** if either is empty. Neither rectangle is changed.

Syntax: *rect*.**Intersects(** *other* **)** **As Boolean**

*other*
: *required* The other **SkIRect**.

### IsEmpty
{: .no_toc }

Returns **True** if **Left** is equal to or greater than **Right**, or **Top** is equal to or greater than **Bottom**: if the rectangle has no area.

Syntax: *rect*.**IsEmpty()** **As Boolean**

### Join
{: .no_toc }

Sets the rectangle to the smallest rectangle that covers both it and another rectangle. If *other* is empty, nothing changes; if the rectangle is empty, it becomes a copy of *other*.

Syntax: *rect*.**Join** *other*

*other*
: *required* The other **SkIRect**.

### Offset
{: .no_toc }

Moves the rectangle without changing its size: adds *dx* to **Left** and **Right**, and *dy* to **Top** and **Bottom**. A negative *dx* moves it to the left, and a negative *dy* upwards.

Syntax: *rect*.**Offset** *dx*, *dy*

*dx*, *dy*
: *required* **Long** values: the distances.

### Outset
{: .no_toc }

Moves each edge of the rectangle away from its centre, the opposite of [**Inset**](#inset): a positive *dx* makes it wider, and a positive *dy* taller.

Syntax: *rect*.**Outset** *dx*, *dy*

*dx*, *dy*
: *required* **Long** values: the distances.

### SetEmpty
{: .no_toc }

Sets all four edges to `0`. Any rectangle whose right edge is not right of its left edge, or whose bottom edge is not below its top edge, is empty as well: `0, 0, 0, 0` is only the simplest one.

Syntax: *rect*.**SetEmpty**

### SetLTRB
{: .no_toc }

Sets the four edges. The values are not sorted: *l* need not be less than *r*, nor *t* less than *b*.

Syntax: *rect*.**SetLTRB** *l*, *t*, *r*, *b*

*l*, *t*, *r*, *b*
: *required* **Long** values: the left, top, right and bottom edges.

### SetXYWH
{: .no_toc }

Sets the rectangle from its top-left corner and its size: to *x*, *y*, *x* + *w*, *y* + *h*. A negative width or height is not checked.

Syntax: *rect*.**SetXYWH** *x*, *y*, *w*, *h*

*x*, *y*
: *required* **Long** values: the top-left corner.

*w*, *h*
: *required* **Long** values: the width and the height.

### Sort
{: .no_toc }

Swaps **Left** and **Right** if **Left** is greater, and **Top** and **Bottom** if **Top** is greater. Afterwards the width and the height are zero or positive; the rectangle may still be empty.

Syntax: *rect*.**Sort**

### Width
{: .no_toc }

Returns `Right - Left`. **Long**. The result is negative when the rectangle is not sorted.

Syntax: *rect*.**Width()** **As Long**

## See Also

- [SkRect](SkRect) type
- [SkCanvas](SkCanvas) type
