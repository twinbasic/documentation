---
title: Matrix
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Matrix
---

# Matrix class
{: .no_toc }

A **Matrix** holds a 3 by 3 affine transformation, which moves, scales, rotates or shears points.

An affine transformation always has the third column 0, 0, 1, so a **Matrix** stores only six numbers. They are written *m11*, *m12*, *m21*, *m22*, *dx* and *dy*, after the rows and columns they occupy:

| | | |
|:--:|:--:|:--:|
| *m11* | *m12* | 0 |
| *m21* | *m22* | 0 |
| *dx* | *dy* | 1 |

A point is a row vector (*x*, *y*, 1), multiplied by the matrix from the left. The transformed point is (*x* · *m11* + *y* · *m21* + *dx*, *x* · *m12* + *y* · *m22* + *dy*). The pair *dx*, *dy* is the translation. A matrix of 1, 0, 0, 1, 0, 0 is the identity: it leaves every point where it is.

A matrix is built by combining simple transformations with [**Translate**](#translate), [**Scale**](#scale), [**Rotate**](#rotate), [**RotateAt**](#rotateat), [**Shear**](#shear) and [**Multiply**](#multiply). Each takes an *order* of type [**GpMatrixOrder**](Enumerations/GpMatrixOrder): with **MatrixOrderPrepend**, the default, the new transformation is applied to a point before the transformations already in the matrix. With **MatrixOrderAppend** it is applied after them.

**Matrix** implements [**ITransformable**](ITransformable), so a matrix can be passed to code that transforms a [**Graphics**](Graphics) or a brush through that interface. The methods listed there under other names are the ones on this page: **Translate** is **TranslateTransform**, **Scale** is **ScaleTransform**, and so on.

Other classes take a **Matrix** to describe a transformation: [**GraphicsPath.Transform**](GraphicsPath#transform), [**Region.Transform**](Region#transform), and the **Transform** property of [**Graphics**](Graphics), [**Pen**](Pen) and the brushes.

Most members return a [**GpStatus**](Enumerations/GpStatus), which is **Ok** when the call worked. A call that fails raises an error, as [**GdiPlusBase**](GdiPlusBase#error-handling) describes.

## Creating

Syntax: *m* **= Matrix(** [ *m11*, *m12*, *m21*, *m22*, *dx*, *dy* ] **)**

Syntax: *m* **= New Matrix(** [ *m11*, *m12*, *m21*, *m22*, *dx*, *dy* ] **)**

The function **Matrix** and **New Matrix** are the same thing, and take the same arguments.

With no arguments the matrix is the identity. With six arguments, each a **Single**, it holds those elements.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim m As Matrix = Matrix(2, 0, 0, 3, 10, 20)
Dim e() As Single = m.Elements
Debug.Print e(0) & " " & e(3) & " " & m.OffsetX & " " & m.OffsetY    ' 2 3 10 20
Dim id As Matrix = Matrix()
Debug.Print id.IsIdentity                                           ' True
```

Syntax: *m* **= Matrix(** *rect*, *dstPoint* **)**

Syntax: *m* **= Matrix(** *rect*, *dstplg*() **)**

*rect*
: *required* A [**GpRectF**](Types/GpRectF) or a [**GpRect**](Types/GpRect).

*dstPoint*
: *required* A [**GpPointF**](Types/GpPointF) for a **GpRectF**, a [**GpPoint**](Types/GpPoint) for a **GpRect**. It is where the top-left corner of the rectangle goes.

*dstplg*
: *required* An array of three **GpPointF** for a **GpRectF**, or of three **GpPoint** for a **GpRect**. The points are where the top-left, top-right and bottom-left corners of the rectangle go, in this order.

<!-- test: Gr_MatrixTests.Matrix_RectFAndPoint_MovesTheRectangleToThePoint, Gr_MatrixTests.Matrix_RectAndPoint_MovesTheRectangleToThePoint, Gr_MatrixTests.Matrix_RectAndThreePoints_MapsTheCorners -->
The form with one point gives a matrix that moves the rectangle to the point, without a change of size. The form with an array gives a matrix that maps the rectangle to a parallelogram: the three points are its corners, and the fourth corner follows from them. An array with fewer than three points is refused with **InvalidParameter**.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim pt As GpPointF = GpPointF(10, 10)              ' the bottom-right corner of the rectangle
Dim moved As Matrix = Matrix(GpRectF(0, 0, 10, 10), GpPointF(5, 5))
moved.TransformPoint pt
Debug.Print Round(pt.X, 3) & " " & Round(pt.Y, 3)  ' 15 15

Dim corners(0 To 2) As GpPointF
corners(0) = GpPointF(5, 5)                        ' top left
corners(1) = GpPointF(25, 5)                       ' top right
corners(2) = GpPointF(15, 35)                      ' bottom left
Dim mapped As Matrix = Matrix(GpRectF(0, 0, 10, 10), corners)
pt = GpPointF(10, 10)
mapped.TransformPoint pt
Debug.Print Round(pt.X, 3) & " " & Round(pt.Y, 3)  ' 35 35
```
<!-- /test -->

## Elements and offset

### Elements
{: .no_toc }

Syntax: *m*.**Elements** **As Single()**

Syntax: *m*.**Elements** **=** *elts*

<!-- test: Gr_MatrixTests.Elements_Get_StartsAtZero, Gr_MatrixTests.Elements_Let_AnyLowerBound_SetsTheElements -->
The six elements as an array, in the order *m11*, *m12*, *m21*, *m22*, *dx*, *dy*. The array that is read has indexes 0 to 5.

To set the elements, assign an array of exactly six **Single** values; its lower bound does not matter. An array of another length is refused with **InvalidParameter** and leaves the matrix as it was.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim m As Matrix = Matrix()
Dim f(0 To 5) As Single
f(0) = 1: f(1) = 2: f(2) = 3: f(3) = 4: f(4) = 5: f(5) = 6
m.Elements = f
Dim e() As Single = m.Elements
Debug.Print e(1) & " " & e(4)                         ' 2 5
Dim bad(0 To 2) As Single
On Error Resume Next
m.Elements = bad
Debug.Print Err.Number & " " & m.LastResult           ' 3302 2
```
<!-- /test -->

### GetElements
{: .no_toc }

Syntax: *m*.**GetElements(** *elts*() **)** **As GpStatus**

Syntax: *m*.**GetElements(** [ *m11*, *m12*, *m21*, *m22*, *dx*, *dy* ] **)** **As GpStatus**

<!-- test: Gr_MatrixTests.GetElements_Array_FillsFromItsFirstElement, Gr_MatrixTests.GetElements_ArrayTooShort_IsRefused, Gr_MatrixTests.GetElements_SixNumbers_ReturnsEach -->
*elts*
: *required* An array of **Single** with at least six elements. Its first six elements receive the elements of the matrix, whatever its lower bound is. A shorter array is refused with **InvalidParameter** and is not changed.

*m11* to *dy*
: *optional* **Single** variables that receive the elements. Leave out the ones that are not wanted.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim m As Matrix = Matrix(1, 2, 3, 4, 5, 6)
Dim a As Single, d As Single, tx As Single
m.GetElements a, , , d, tx
Debug.Print a & " " & d & " " & tx                    ' 1 4 5
Dim g(0 To 5) As Single
m.GetElements g
Debug.Print g(0) & " " & g(5)                         ' 1 6
```
<!-- /test -->

### SetElements
{: .no_toc }

Syntax: *m*.**SetElements(** *m11*, *m12*, *m21*, *m22*, *dx*, *dy* **)** **As GpStatus**

Sets the six elements.

### OffsetX, OffsetY and Offset
{: .no_toc }

Syntax: *m*.**OffsetX** [ **=** *value* ]

Syntax: *m*.**OffsetY** [ **=** *value* ]

Syntax: *m*.**Offset** [ **=** *point* ]

<!-- test: Gr_MatrixTests.OffsetX_Assign_ChangesOnlyDx, Gr_MatrixTests.OffsetY_Assign_ChangesOnlyDy, Gr_MatrixTests.Offset_Assign_ChangesBoth -->
The translation elements *dx* and *dy*. **OffsetX** and **OffsetY** are **Single** values, and assigning one does not change the other. **Offset** is a [**GpPointF**](Types/GpPointF) holding both.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim m As Matrix = Matrix(1, 0, 0, 1, 3, 4)
m.OffsetY = 9
Debug.Print m.OffsetX & " " & m.OffsetY               ' 3 9
m.Offset = GpPointF(5, 6)
Debug.Print m.OffsetX & " " & m.OffsetY               ' 5 6
```
<!-- /test -->

### Clone
{: .no_toc }

Syntax: *m*.**Clone** **As Matrix**

Returns a new matrix with the same elements. Changing one does not change the other.

### SetFrom and GetTo
{: .no_toc }

Syntax: *m*.**SetFrom(** *input* **)** **As GpStatus**

Syntax: *m*.**GetTo(** *output* **)** **As GpStatus**

**SetFrom** copies the elements of *input* into this matrix. **GetTo** copies the elements of this matrix into *output*, which must be an existing **Matrix**. **GetTo** is the **GetTransform** method of [**ITransformable**](ITransformable#gettransform).

<!-- test: Gr_MatrixTests.SetFrom_NoMatrix_ReportsTheFailure -->
**SetFrom** refuses **Nothing** with **InvalidParameter** and leaves the matrix as it was.
<!-- /test -->

### IsIdentity, IsInvertible and IsEqualTo
{: .no_toc }

Syntax: *m*.**IsIdentity** **As Boolean**

Syntax: *m*.**IsInvertible** **As Boolean**

Syntax: *m*.**IsEqualTo(** *matrix* **)** **As Boolean**

**IsIdentity** is **True** when the matrix leaves every point unchanged. **IsInvertible** is **True** when the matrix has an inverse, which is when its determinant, *m11* · *m22* - *m12* · *m21*, is not 0. **IsEqualTo** compares all six elements with those of *matrix*.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim m As Matrix = Matrix(2, 0, 0, 2, 0, 0)
Dim z As Matrix = Matrix(0, 0, 0, 0, 0, 0)
Debug.Print m.IsIdentity & " " & m.IsInvertible & " " & z.IsInvertible    ' False True False
Debug.Print m.IsEqualTo(m.Clone)                                          ' True
```

## Building a transformation

### Reset
{: .no_toc }

Syntax: *m*.**Reset** **As GpStatus**

Sets the matrix to the identity. It is **ResetTransform** of [**ITransformable**](ITransformable#resettransform).

### Translate
{: .no_toc }

Syntax: *m*.**Translate(** *offsetX*, *offsety*, [ *order* ] **)** **As GpStatus**

Syntax: *m*.**Translate(** *offset*, [ *order* ] **)** **As GpStatus**

*offsetX*, *offsety*
: *required* **Single** distances to move by along each axis.

*offset*
: *required* A [**GpPointF**](Types/GpPointF) that holds the two distances.

*order*
: *optional* A [**GpMatrixOrder**](Enumerations/GpMatrixOrder), **MatrixOrderPrepend** by default.

<!-- test: Gr_GraphicsTests.PointsFromAnArray_MoveAndTest -->
Combines a translation with the matrix.
<!-- /test -->

### Scale
{: .no_toc }

Syntax: *m*.**Scale(** *scaleX*, *scaleY*, [ *order* ] **)** **As GpStatus**

*scaleX*, *scaleY*
: *required* **Single** factors for the horizontal and vertical axes. A negative factor mirrors.

*order*
: *optional* A [**GpMatrixOrder**](Enumerations/GpMatrixOrder), **MatrixOrderPrepend** by default.

<!-- test: Gr_MatrixTests.Scale_OtherSpellings_Scale -->
Combines a scaling with the matrix.
<!-- /test -->

<!-- test: bug graphics-method-lone-point-dropped -->
> [!WARNING] BETA 1063
> A call of **Scale** written as a statement, with its two arguments in parentheses and without **Call**, does nothing and raises no error: `m.Scale(2, 3)` leaves the matrix as it was. The same call written `m.Scale 2, 3`, `Call m.Scale(2, 3)` or `status = m.Scale(2, 3)` works. This is the case for a method of any class that is named **Scale**.

### Rotate
{: .no_toc }

Syntax: *m*.**Rotate(** *angle*, [ *order* ] **)** **As GpStatus**

*angle*
: *required* A **Single** angle in degrees. A positive angle turns clockwise on a surface whose y axis points down, as the screen's does.

*order*
: *optional* A [**GpMatrixOrder**](Enumerations/GpMatrixOrder), **MatrixOrderPrepend** by default.

Combines a rotation about the origin with the matrix. The elements are *m11* = cos *angle*, *m12* = sin *angle*, *m21* = -sin *angle* and *m22* = cos *angle*, so the elements of a rotation by 90 degrees differ from 0 and 1 by a rounding error of about 10^-7.

### RotateAt
{: .no_toc }

Syntax: *m*.**RotateAt(** *angle*, *center*, [ *order* ] **)** **As GpStatus**

*angle*
: *required* A **Single** angle in degrees.

*center*
: *required* A [**GpPointF**](Types/GpPointF), the point that stays where it is.

*order*
: *optional* A [**GpMatrixOrder**](Enumerations/GpMatrixOrder), **MatrixOrderPrepend** by default.

Combines a rotation about *center* with the matrix. It moves *center* to the origin, rotates, and moves it back.

### Shear
{: .no_toc }

Syntax: *m*.**Shear(** *shearX*, *shearY*, [ *order* ] **)** **As GpStatus**

*shearX*, *shearY*
: *required* **Single** shear factors. *shearX* adds *shearX* times *y* to every *x*. *shearY* adds *shearY* times *x* to every *y*.

*order*
: *optional* A [**GpMatrixOrder**](Enumerations/GpMatrixOrder), **MatrixOrderPrepend** by default.

Combines a shear with the matrix.

### Multiply
{: .no_toc }

Syntax: *m*.**Multiply(** *matrix*, [ *order* ] **)** **As GpStatus**

*matrix*
: *required* The **Matrix** to combine with this one.

*order*
: *optional* A [**GpMatrixOrder**](Enumerations/GpMatrixOrder), **MatrixOrderPrepend** by default.

With **MatrixOrderPrepend**, the matrix *m* becomes *matrix* · *m*: a point goes through *matrix* first. With **MatrixOrderAppend**, it becomes *m* · *matrix*.

The order decides what a sequence of calls means:

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim a As Matrix = Matrix()
a.Translate 10, 20
a.Scale 2, 3                                      ' prepend: the scaling is applied first
Dim pt As GpPointF = GpPointF(1, 1)
a.TransformPoint pt
Debug.Print pt.X & " " & pt.Y                     ' 12 23

Dim b As Matrix = Matrix()
b.Translate 10, 20
b.Scale 2, 3, MatrixOrderAppend                   ' append: the scaling is applied last
pt = GpPointF(1, 1)
b.TransformPoint pt
Debug.Print pt.X & " " & pt.Y                     ' 22 63
```

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim m As Matrix = Matrix()
m.RotateAt 90, GpPointF(10, 10)                   ' turn about (10, 10)
Dim pt As GpPointF = GpPointF(10, 10)
m.TransformPoint pt
Debug.Print Round(pt.X, 3) & " " & Round(pt.Y, 3) ' 10 10
pt = GpPointF(20, 10)
m.TransformPoint pt
Debug.Print Round(pt.X, 3) & " " & Round(pt.Y, 3) ' 10 20
```

## Inverting

### Invert
{: .no_toc }

Syntax: *m*.**Invert** **As GpStatus**

Replaces the matrix with its inverse, which undoes the transformation. When the matrix is not invertible, the call fails with **InvalidParameter** and leaves the matrix as it was. Read [**IsInvertible**](#isidentity-isinvertible-and-isequalto) first when that can happen.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim m As Matrix = Matrix(2, 0, 0, 4, 6, 8)
Dim inv As Matrix = m.Clone
Debug.Print inv.Invert                            ' 0
Dim pt As GpPointF = GpPointF(10, 20)
m.TransformPoint pt
inv.TransformPoint pt
Debug.Print pt.X & " " & pt.Y                     ' 10 20
Dim z As Matrix = Matrix(0, 0, 0, 0, 0, 0)
On Error Resume Next
z.Invert
Debug.Print Err.Number                            ' 3302
```

## Transforming points

### TransformPoint and TransformPoints
{: .no_toc }

Syntax: *m*.**TransformPoint(** *pt* **)** **As GpStatus**

Syntax: *m*.**TransformPoints(** *pts*() **)** **As GpStatus**

*pt*
: *required* A [**GpPointF**](Types/GpPointF) or a [**GpPoint**](Types/GpPoint) variable. The call replaces it with the transformed point.

*pts*
: *required* An array of **GpPointF** or **GpPoint**. The call replaces every element.

The translation elements apply.

<!-- test: Gr_MatrixTests.TransformPoint_GpPoint_RoundsToTheNearestWholeNumber -->
The integer overloads round the result to the nearest whole number: a point that comes to (3.2, 4.8) becomes (3, 5).
<!-- /test -->

<!-- test: Gr_MatrixTests.TransformPoints_ArrayFromFive_TransformsEveryPoint -->
The array may start at any index.
<!-- /test -->

### VectorTransformPoint and VectorTransformPoints
{: .no_toc }

Syntax: *m*.**VectorTransformPoint(** *pt* **)** **As GpStatus**

Syntax: *m*.**VectorTransformPoints(** *pts*() **)** **As GpStatus**

As **TransformPoint** and **TransformPoints**, but the translation is left out: *dx* and *dy* are taken as 0. Use them for a direction or a distance, which a move does not change.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim m As Matrix = Matrix(2, 0, 0, 3, 10, 20)
Dim pts(1 To 2) As GpPointF
pts(1) = GpPointF(0, 0): pts(2) = GpPointF(2, 2)
m.TransformPoints pts
Debug.Print pts(1).X & "," & pts(1).Y & " " & pts(2).X & "," & pts(2).Y     ' 10,20 14,26
Dim v As GpPointF = GpPointF(1, 1)
m.VectorTransformPoint v
Debug.Print v.X & "," & v.Y                                                 ' 2,3
```

## Example

This example draws a rectangle turned by 45 degrees about its centre. It builds the matrix with **RotateAt**, applies it to a path and reads two pixels back. The first is covered by the turned rectangle, so its green value is 0. The second is covered only by the unturned rectangle, so it is still white.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim bmp As Bitmap = Bitmap(40, 40)
Dim g As Graphics = Graphics(bmp)
g.Clear Color(255, 255, 255, 255)

Dim path As GraphicsPath = GraphicsPath()
path.AddRectangle 8, 14, 24, 12
Dim m As Matrix = Matrix()
m.RotateAt 45, GpPointF(20, 20)
path.Transform m

Dim sb As SolidBrush = New SolidBrush(Color(255, 255, 0, 0))
g.FillPath sb, path
Debug.Print Hex$(bmp.Pixel(27, 27).G)         ' 0
Debug.Print Hex$(bmp.Pixel(31, 15).G)         ' FF
```

## See Also

- [ITransformable](ITransformable) interface -- the members that **Matrix** shares with **Graphics** and the brushes
- [GraphicsPath](GraphicsPath) class -- **Transform** applies a matrix to a path
- [Region](Region) class -- **Transform** applies a matrix to a region
- [GpMatrixOrder](Enumerations/GpMatrixOrder) enumeration
- [Matrix class](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusmatrix/nl-gdiplusmatrix-matrix) -- Microsoft's documentation of the GDI+ class
