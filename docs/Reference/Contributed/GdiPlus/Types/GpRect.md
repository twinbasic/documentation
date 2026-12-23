---
title: GpRect
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/GpRect
has_toc: false
---

# GpRect type
{: .no_toc }

A rectangle with **Long** coordinates, whose sides are parallel to the axes.

<!-- test: Ty_GpRectTests.GpRect_IsSixteenBytes -->
**GpRect** is the rectangle that the integer overloads of the drawing methods take and return. It is 16 bytes: the fields **X**, **Y**, **Width** and **Height**, followed by methods that read and change them. The floating-point counterpart is [**GpRectF**](GpRectF); a point is a [**GpPoint**](GpPoint) and a size a [**GpSize**](GpSize). It mirrors the `Rect` class of the GDI+ C++ wrapper.
<!-- /test -->


<!-- test: Ty_GpRectTests.GpRect_FormsGiveTheDocumentedValues -->
A variable declared with `Dim` starts as an empty rectangle at (0, 0).
<!-- /test -->

## Creating

Syntax: **GpRect**( ) \
Syntax: **GpRect**( *x*, *y* ) \
Syntax: **GpRect**( *x*, *y*, *width*, *height* ) \
Syntax: **GpRect**( *location* ) \
Syntax: **GpRect**( *location*, *size* ) \
Syntax: **GpRect**( *rect* ) \
Syntax: **GpRectFrom**( *rect* )

<!-- test: Ty_GpRectTests.GpRect_FormsGiveTheDocumentedValues, Ty_GpRectTests.GpRect_OfGpRectFRoundsHalvesToEven, Ty_GpRectTests.GpRect_OfTheEdgesStructureTakesWidthAndHeightAsDifferences, Ty_GpRectTests.GpRectFrom_ReadsTheSingleEdgesStructure -->
The module function **GpRect** returns a new rectangle. The forms without a size give a rectangle of width 0 and height 0.

*x*, *y*, *width*, *height*
: *required* **Long** values: the top left corner and the dimensions.

*location*
: *required* A [**GpPoint**](GpPoint) giving the top left corner.

*size*
: *required* A [**GpSize**](GpSize) giving the dimensions.

*rect*
: *required* For **GpRect**, a [**GpRectF**](GpRectF), whose values are rounded to whole numbers (halves to the even number), or a structure of four **Long** fields `Left`, `Top`, `Right` and `Bottom`, which is the layout of the Windows `RECT` and is declared as **GDIP_RECT**. For **GpRectFrom**, a structure of four **Single** fields with the same names, declared as **GDIP_RECTF**. The rectangle has the same position, and the width and height are the differences of the edges.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim r As GpRect = GpRect(10, 20, 30, 40)
Debug.Print r.X & "," & r.Y & "," & r.Width & "," & r.Height     ' 10,20,30,40
Dim p As GpRect = GpRect(GpPoint(5, 6), GpSize(7, 8))
Debug.Print p.X & "," & p.Y & "," & p.Width & "," & p.Height     ' 5,6,7,8
Dim q As GpRect = GpRect(GpRectF(1.5, 2.5, 3.5, 4.5))
Debug.Print q.X & "," & q.Y & "," & q.Width & "," & q.Height     ' 2,2,4,4
Dim edges As GDIP_RECT
edges.Left = 1: edges.Top = 2: edges.Right = 11: edges.Bottom = 22
Dim e As GpRect = GpRect(edges)
Debug.Print e.X & "," & e.Y & "," & e.Width & "," & e.Height     ' 1,2,10,20
```

## Fields and properties

<!-- test: Ty_GpRectTests.Location_And_Size_AreIndependent -->
The location and the size are independent. Setting **Location** does not change the size, and setting **Size** does not change the location.
<!-- /test -->

### X, Y, Width, Height

The top left corner and the dimensions, as **Long** fields. Assign them directly.

### Location

Syntax: *r*.**Location** [ = *value* ] As **GpPoint**

Returns or sets the top left corner.

### Size

Syntax: *r*.**Size** [ = *value* ] As **GpSize**

Returns or sets the width and height.

### Left, Top, Right, Bottom

Syntax: *r*.**Left** As **Long**

<!-- test: Ty_GpRectTests.Edges_AreXYAndXPlusWidthYPlusHeight -->
Read-only. The coordinates of the four edges: **Left** is **X**, **Top** is **Y**, **Right** is **X** plus **Width** and **Bottom** is **Y** plus **Height**.
<!-- /test -->

### TopLeft, TopRight, BottomLeft, BottomRight

Syntax: *r*.**TopLeft** As **GpPoint**

<!-- test: Ty_GpRectTests.Corners_AreThePointsOfTheRectangle -->
Read-only. The corners of the rectangle.
<!-- /test -->

### IsEmptyArea

Syntax: *r*.**IsEmptyArea** As **Boolean**

<!-- test: Ty_GpRectTests.IsEmptyArea_IsTrueForZeroOrNegativeWidthOrHeight -->
Read-only. **True** when the width or the height is 0 or negative.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim r As GpRect = GpRect(10, 20, 30, 40)
Debug.Print r.Left & "," & r.Top & "," & r.Right & "," & r.Bottom   ' 10,20,40,60
Debug.Print r.TopRight.X & "," & r.BottomLeft.Y                    ' 40,60
r.Location = GpPoint(0, 0)
Debug.Print r.Width                                                ' 30
r.Size = GpSize(3, 4)
Debug.Print r.Right & "," & r.Bottom                               ' 3,4
Debug.Print GpRect(1, 1, 0, 5).IsEmptyArea                         ' True
Debug.Print r.IsEmptyArea                                          ' False
```

## Conversion

### AsGpRectF

Syntax: *r*.**AsGpRectF**( ) As **GpRectF**

<!-- test: Ty_GpRectTests.AsGpRectF_ReturnsTheSameRectangle -->
Returns the same rectangle with **Single** values.
<!-- /test -->

### SetFrom

Syntax: *r*.**SetFrom**( *src* As **GpRectF** )

<!-- test: Ty_GpRectTests.SetFrom_RoundsAGpRectF -->
Sets the rectangle from a [**GpRectF**](GpRectF), rounded as the constructor does.
<!-- /test -->

### AsRECT, AsRECTF

Syntax: *r*.**AsRECT**( ) As **GDIP_RECT** \
Syntax: *r*.**AsRECTF**( ) As **GDIP_RECTF**

<!-- test: Ty_GpRectTests.AsRECT_AsRECTF_ToRECT_ReturnTheEdges -->
Return the rectangle as the four edges.
<!-- /test -->

### SetFromRECT, SetFromRECTF

Syntax: *r*.**SetFromRECT**( *src* As **GDIP_RECT** ) \
Syntax: *r*.**SetFromRECTF**( *src* As **GDIP_RECTF** )

<!-- test: Ty_GpRectTests.SetFromRECT_And_SetFromRECTF_SetPositionAndSize -->
Set the position and size from the four edges of *src*. **SetFromRECTF** rounds the left edge, the top edge, the width and the height, as **CLng** rounds: the width is the rounded difference of the right and left edges, not the difference of the rounded edges.
<!-- /test -->

### ToRECT

Syntax: *r*.**ToRECT**( *dst* As **GDIP_RECT** )

<!-- test: Ty_GpRectTests.AsRECT_AsRECTF_ToRECT_ReturnTheEdges -->
Writes the four edges into *dst*.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim r As GpRect = GpRect(10, 20, 30, 40)
Dim f As GpRectF = r.AsGpRectF()
Debug.Print f.Right & "," & f.Bottom                               ' 40,60
Dim edges As GDIP_RECT
r.ToRECT edges
Debug.Print edges.Left & "," & edges.Top & "," & edges.Right & "," & edges.Bottom   ' 10,20,40,60
Dim edgesF As GDIP_RECTF
edgesF.Left = 1.5: edgesF.Top = 2.5: edgesF.Right = 11.5: edgesF.Bottom = 22.5
r.SetFromRECTF edgesF
Debug.Print r.X & "," & r.Y & "," & r.Width & "," & r.Height     ' 2,2,10,20
```

## Modifying methods

These change the rectangle they are called on.

### Offset, OffsetPt

Syntax: *r*.**Offset**( *dx*, *dy* ) \
Syntax: *r*.**OffsetPt**( *point* As **GpPoint** )

<!-- test: Ty_GpRectTests.Offset_And_OffsetPt_MoveTheRectangle -->
Moves the rectangle by the given distance.
<!-- /test -->

### Inflate, InflatePt

Syntax: *r*.**Inflate**( *dx*, *dy* ) \
Syntax: *r*.**InflatePt**( *point* As **GpPoint** )

<!-- test: Ty_GpRectTests.Inflate_And_InflatePt_MoveTheEdgesApart -->
Moves the left and right edges apart by *dx* each and the top and bottom edges apart by *dy* each. **X** and **Y** decrease by *dx* and *dy*, and **Width** and **Height** increase by twice as much. A negative value shrinks the rectangle. **InflatePt** takes *dx* and *dy* from the point.
<!-- /test -->

### Intersect

Syntax: *r*.**Intersect**( *rect* As **GpRect** ) As **Boolean**

<!-- test: Ty_GpRectTests.Intersect_SetsTheIntersection, Ty_GpRectTests.Intersect_OfRectanglesThatDoNotOverlapGivesNegativeSize -->
Sets the rectangle to its intersection with *rect*, and returns **True** when the result is not empty. When the two do not overlap the rectangle is set to one with a width or height of 0 or less: 0 when they only touch, negative when they are apart.
<!-- /test -->

### Unite

Syntax: *r*.**Unite**( *rect* As **GpRect** ) As **Boolean**

<!-- test: Ty_GpRectTests.Unite_SetsTheBoundingRectangle, Ty_GpRectTests.Unite_OfTwoEmptyRectanglesAtTheSameLocationIsFalse -->
Sets the rectangle to the smallest rectangle that holds both it and *rect*. An empty rectangle counts as the single point at its location. Returns **False** when the result has a width or a height of 0, as for two empty rectangles at the same location, or two rectangles of height 0 on one horizontal line.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim r As GpRect = GpRect(10, 20, 30, 40)
r.Offset 1, 2
Debug.Print r.X & "," & r.Y                                        ' 11,22
r.OffsetPt GpPoint(-1, -2)
r.Inflate 5, 6
Debug.Print r.X & "," & r.Y & "," & r.Width & "," & r.Height      ' 5,14,40,52
r.InflatePt GpPoint(-5, -6)
Debug.Print r.X & "," & r.Y & "," & r.Width & "," & r.Height      ' 10,20,30,40
Dim a As GpRect = GpRect(0, 0, 10, 10)
Dim b As GpRect = GpRect(5, 5, 10, 10)
Dim u As GpRect = a
Debug.Print a.Intersect(b)                                         ' True
Debug.Print a.X & "," & a.Y & "," & a.Width & "," & a.Height       ' 5,5,5,5
Debug.Print u.Unite(b)                                             ' True
Debug.Print u.X & "," & u.Y & "," & u.Width & "," & u.Height       ' 0,0,15,15
Debug.Print GpRect(1, 1).Unite(GpRect(1, 1))                       ' False
```

## Query methods

These return a new value and leave the rectangle unchanged.

### Equals

Syntax: *r*.**Equals**( *rect* As **GpRect** ) As **Boolean**

<!-- test: Ty_GpRectTests.Equals_ComparesPositionAndSize -->
**True** when the position and the size equal those of *rect*.
<!-- /test -->

### Contains2, ContainsPt

Syntax: *r*.**Contains2**( *x*, *y* ) As **Boolean** \
Syntax: *r*.**ContainsPt**( *pt* As **GpPoint** ) As **Boolean**

<!-- test: Ty_GpRectTests.Contains2_And_ContainsPt_IncludeLeftAndTopEdgesButNotRightAndBottom -->
**True** when the point is inside the rectangle. The left and top edges are inside; the right and bottom edges are not.
<!-- /test -->

### Contains

Syntax: *r*.**Contains**( *rect* As **GpRect** ) As **Boolean**

<!-- test: Ty_GpRectTests.Contains_CountsSharingAnEdgeAsWithin -->
**True** when *rect* lies entirely within the rectangle. Sharing an edge counts as within.
<!-- /test -->

### IntersectsWith

Syntax: *r*.**IntersectsWith**( *rect* As **GpRect** ) As **Boolean**

<!-- test: Ty_GpRectTests.IntersectsWith_RectanglesThatOnlyTouchDoNotOverlap -->
**True** when the two rectangles overlap. Rectangles that only touch at an edge do not overlap.
<!-- /test -->

### IntersectedWith, UnitedWith

Syntax: *r*.**IntersectedWith**( *rect* As **GpRect** ) As **GpRect** \
Syntax: *r*.**UnitedWith**( *rect* As **GpRect** ) As **GpRect**

<!-- test: Ty_GpRectTests.IntersectedWith_And_UnitedWith_ReturnNewRectangles -->
Return the intersection or the bounding rectangle. As with [**Intersect**](#intersect) and [**Unite**](#unite), the intersection of rectangles that do not overlap has a negative width or height.
<!-- /test -->

### OffsetBy, OffsetByPt, InflatedBy, InflatedByPt

Syntax: *r*.**OffsetBy**( *dx*, *dy* ) As **GpRect** \
Syntax: *r*.**OffsetByPt**( *pt* As **GpPoint** ) As **GpRect** \
Syntax: *r*.**InflatedBy**( *dx*, *dy* ) As **GpRect** \
Syntax: *r*.**InflatedByPt**( *pt* As **GpPoint** ) As **GpRect**

Return a copy of the rectangle moved or inflated as [**Offset**](#offset-offsetpt) and [**Inflate**](#inflate-inflatept) do.

<!-- test: bug udt-method-assign-me-codegen -->
> [!NOTE] 1.0.2.0, BETA 1063
> A program that names any of these four methods does not link: the linker reports a code generation error in the method. Copy the rectangle and call **Offset**, **OffsetPt**, **Inflate** or **InflatePt** on the copy.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim r As GpRect = GpRect(10, 20, 30, 40)
Debug.Print r.Contains2(10, 20)                                    ' True
Debug.Print r.Contains2(40, 60)                                    ' False
Debug.Print r.ContainsPt(GpPoint(39, 59))                          ' True
Debug.Print r.Contains(GpRect(11, 21, 5, 5))                       ' True
Debug.Print r.IntersectsWith(GpRect(40, 60, 5, 5))                 ' False
Dim i As GpRect = r.IntersectedWith(GpRect(30, 40, 30, 40))
Debug.Print i.X & "," & i.Y & "," & i.Width & "," & i.Height       ' 30,40,10,20
Dim u As GpRect = r.UnitedWith(GpRect(30, 40, 30, 40))
Debug.Print u.X & "," & u.Y & "," & u.Width & "," & u.Height       ' 10,20,50,60
Debug.Print r.Equals(GpRect(10, 20, 30, 40))                       ' True
```

## Free-standing functions

### Intersection, Union

Syntax: **Intersection**( *c* As **GpRect**, *a* As **GpRect**, *b* As **GpRect** ) As **Boolean** \
Syntax: **Union**( *c* As **GpRect**, *a* As **GpRect**, *b* As **GpRect** ) As **Boolean**

<!-- test: Ty_GpRectTests.Intersection_And_Union_SetTheResult, Ty_GpRectTests.Intersection_And_Union_AreExactForLargeCoordinates -->
Set *c* to the intersection of *a* and *b*, or to the smallest rectangle that holds both. Each returns **True** when the result is not empty. The functions also exist for [**GpRectF**](GpRectF) arguments.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim c As GpRect
Debug.Print Intersection(c, GpRect(0, 0, 10, 10), GpRect(5, 5, 10, 10))    ' True
Debug.Print c.X & "," & c.Y & "," & c.Width & "," & c.Height               ' 5,5,5,5
Debug.Print Union(c, GpRect(0, 0, 10, 10), GpRect(5, 5, 10, 10))           ' True
Debug.Print c.X & "," & c.Y & "," & c.Width & "," & c.Height               ' 0,0,15,15
```

## See Also

- [GpRectF](GpRectF) type -- the floating-point rectangle
- [GpPoint](GpPoint) type -- a point
- [GpSize](GpSize) type -- a size
- [Types](.) -- the types of the package
- [Rect](https://learn.microsoft.com/en-us/windows/win32/api/gdiplustypes/nl-gdiplustypes-rect) -- the GDI+ class on Microsoft Learn
