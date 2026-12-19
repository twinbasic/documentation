---
title: PathData
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/PathData
---

# PathData class
{: .no_toc }

A **PathData** holds the points of a path and their types in two arrays of equal length, in memory that it allocates and frees.

The two arrays are the same pair that a [**GraphicsPath**](GraphicsPath) stores: the n-th point is a [**GpPointF**](Types/GpPointF), and the n-th type is a [**PathPointType**](Types/PathPointType) that says whether the point starts a figure, ends a line or belongs to a curve. Indexes are counted from 0, so the last one is **Count** - 1. A [**TypedPoint**](Types/TypedPoint) bundles a point with its type.

The memory is released when the **PathData** object is. It is not cleared when it is allocated, so a point or a type holds an arbitrary value until it is set.

A **PathData** is exchanged with a path in both directions. The constructor [**GraphicsPath**](GraphicsPath#creating) makes a path from one, and the property [**GraphicsPath.PathData**](GraphicsPath#pathdata) returns the points of a path as a new one.

A call that fails raises an error, as [**GdiPlusBase**](GdiPlusBase#error-handling) describes.

## Creating

Syntax: *data* **= PathData(** *count* **)**

Syntax: *data* **= PathData(** *typedPoints*() **)**

Syntax: *data* **= New PathData**

*count*
: *required* The number of points to allocate room for.

*typedPoints*
: *required* An array of [**TypedPoint**](Types/TypedPoint). The new object holds a copy of each, in the order of the array, at the indexes from 0, whatever the lower bound of the array is.

**New PathData** with no arguments creates an object with room for no points. The function form has no version without arguments. Call [**Allocate**](#allocate) to give it room.

<!-- test: Br_PathDataTests.New_Count_AndAllocate -->
```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim a As PathData = PathData(3)
Dim b As PathData = New PathData
Debug.Print a.Count & " " & b.Count                    ' 3 0
```
<!-- /test -->

## Members

### Count
{: .no_toc }

Syntax: *data*.**Count** **As Long**

The number of points the object has room for.

### Allocate
{: .no_toc }

Syntax: *data*.**Allocate(** *count* **)** **As GpStatus**

Frees the arrays and allocates new ones for *count* points. The old values are lost. The new memory is not cleared. A *count* of 0 leaves the object empty, and a negative one is refused with **InvalidParameter**.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim d As PathData = New PathData
Debug.Print d.Allocate(5) & " " & d.Count               ' 0 5
```

### Point
{: .no_toc }

Syntax: *data*.**Point(** *index* **)** [ **=** *point* ]

<!-- test: Br_PathDataTests.Point_Get_ReturnsThePoint, Br_PathDataTests.Type_Get_OutOfRange_ReturnsZero, Br_PathDataTests.Point_Let_OutOfRange_LeavesTheMemoryBesideTheArrayAlone, Br_PathDataTests.Type_Let_OutOfRange_LeavesTheMemoryBesideTheArrayAlone, Br_PathDataTests.TypedPoint_Let_OutOfRange_LeavesTheMemoryBesideTheArraysAlone -->
Reads or sets the point with the given index, a [**GpPointF**](Types/GpPointF).

**Point**, **Type** and **TypedPoint** accept the indexes 0 to **Count** - 1. Another index is refused with **InvalidParameter**: under the default error handling, reading or setting raises error 3302. Nothing is written.
<!-- /test -->

### Type
{: .no_toc }

Syntax: *data*.**Type(** *index* **)** [ **=** *type* ]

Reads or sets the [**PathPointType**](Types/PathPointType) of the point with the given index.

### TypedPoint
{: .no_toc }

Syntax: *data*.**TypedPoint(** *index* **)** [ **=** *typedPoint* ]

<!-- test: Br_PathDataTests.TypedPoint_Get_ReturnsThePointAndItsType -->
Reads or sets a point and its type together, as a [**TypedPoint**](Types/TypedPoint).
<!-- /test -->

### Points
{: .no_toc }

Syntax: *data*.**Points** **As GpPointF()**

Returns a copy of the points as an array with indexes 0 to **Count** - 1. Changing the array does not change the object, and the array stays valid after the object is released. To change a point of the object, set [**Point**](#point).

### Types
{: .no_toc }

Syntax: *data*.**Types** **As PathPointType()**

Returns a copy of the types as an array, with the same indexes as **Points**.

### TypedPoints
{: .no_toc }

Syntax: *data*.**TypedPoints** **As TypedPoint()**

<!-- test: Br_PathDataTests.TypedPoints_Get_ReturnsACopy -->
Returns a copy of the points and types as an array of [**TypedPoint**](Types/TypedPoint), with the same indexes as **Points**.
<!-- /test -->

### PointsPtr and TypesPtr
{: .no_toc }

Syntax: *data*.**PointsPtr** **As LongPtr**

Syntax: *data*.**TypesPtr** **As LongPtr**

<!-- test: Br_PathDataTests.PointsPtr_AndTypesPtr_AreZeroWithoutRoom -->
The addresses of the first point and of the first type, for a call of a Windows function. The address is 0 when the object has no room.
<!-- /test -->

The example fills a **PathData** and reads it back as arrays. The arrays are copies, so a change to one does not change the object:

<!-- test: Br_PathDataTests.Points_AndTypes_AreCopiesFromIndexZero -->
```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim d As PathData = PathData(3)
d.Point(0) = GpPointF(3, 4)
d.Point(1) = GpPointF(5, 6)
d.Point(2) = GpPointF(7, 8)

Dim t As PathPointType
t._value = PathPointTypeLine
d.Type(0) = t
d.Type(1) = t
d.Type(2) = t

Dim pts() As GpPointF = d.Points
Dim ty() As PathPointType = d.Types
Debug.Print LBound(pts) & " " & UBound(pts)               ' 0 2
Debug.Print pts(1).X & "," & pts(1).Y & " " & ty(1)._value        ' 5,6 1
pts(1).X = 50
Debug.Print d.Point(1).X                                  ' 5
```
<!-- /test -->

A **PathData** is also created from an array of typed points:

<!-- test: Br_PathDataTests.New_TypedPoints_CopiesThem -->
```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim tp(1 To 3) As TypedPoint
tp(1).pos = GpPointF(0, 0)
tp(2).pos = GpPointF(10, 0)
tp(3).pos = GpPointF(10, 10)
tp(2).type._value = PathPointTypeLine
tp(3).type._value = PathPointTypeLine

Dim d As PathData = PathData(tp)
Dim last As GpPointF = d.Point(2)
Debug.Print d.Count & " " & last.X & "," & last.Y          ' 3 10,10
```
<!-- /test -->

## See Also

- [GraphicsPath](GraphicsPath) class
- [PathIterator](PathIterator) class
- [TypedPoint](Types/TypedPoint) and [PathPointType](Types/PathPointType) -- the types of the elements
- [GraphicsPath::GetPathData](https://learn.microsoft.com/en-us/windows/win32/api/gdipluspath/nf-gdipluspath-graphicspath-getpathdata) -- Microsoft's documentation of the GDI+ method that fills the corresponding structure
