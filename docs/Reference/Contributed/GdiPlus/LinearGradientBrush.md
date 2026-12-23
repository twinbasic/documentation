---
title: LinearGradientBrush
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/LinearGradientBrush
---

# LinearGradientBrush class
{: .no_toc }

A brush that fills a shape with a colour that changes smoothly from one colour to another along a line.

A **LinearGradientBrush** implements [**IBrush**](IBrush) and [**ITransformable**](ITransformable). It has a start colour and an end colour, and a line that joins the point of the start colour to the point of the end colour. The colour at any other point depends on how far along the line its projection falls. Outside the line the gradient repeats, mirrored or not, as the [wrap mode](#wrapmode) says. Further colours, or a different rate of change, can be added with a [blend](#blends). The class mirrors the GDI+ [LinearGradientBrush](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusbrush/nl-gdiplusbrush-lineargradientbrush) class.

* TOC
{:toc}

## Creating

Syntax: *brush* **= LinearGradientBrush**( *rect*, *color1*, *color2* )

Syntax: *brush* **= LinearGradientBrush**( *point1*, *point2*, *color1*, *color2* )

Syntax: *brush* **= LinearGradientBrush**( *rect*, *color1*, *color2*, *mode* )

Syntax: *brush* **= LinearGradientBrush**( *rect*, *color1*, *color2*, *angle* [, *isAngleScalable*] )

Each form can also be written with **New**: *brush* **= New LinearGradientBrush**( ... ). The two are one thing.

*rect*
: *required* A **GpRectF** or a **GpRect**, the rectangle that the gradient spans.

*point1*, *point2*
: *required* Two **GpPointF** or two **GpPoint** values: the point of *color1* and the point of *color2*. The gradient runs along the line between them.

*color1*, *color2*
: *required* [**Color**](Types/Color) values for the start and the end of the gradient. The alpha values are kept.

*mode*
: *required* A [**GpLinearGradientMode**](Enumerations/GpLinearGradientMode) value for the direction across the rectangle: **LinearGradientModeHorizontal**, from the left edge to the right edge; **LinearGradientModeVertical**, from the top edge to the bottom edge; **LinearGradientModeForwardDiagonal**, from the top left corner to the bottom right corner; **LinearGradientModeBackwardDiagonal**, from the top right corner to the bottom left corner.

*angle*
: *required* A **Single**, the direction of the line in degrees, measured clockwise from the horizontal. 0 runs from left to right and 90 from top to bottom.

*isAngleScalable*
: *optional* A **Boolean**. When **True**, the angle is scaled with the shape of the rectangle, as for a rectangle that is not square, instead of being used as it is. The default is **False**.

The form with only a rectangle and two colours is the form with two points, from the upper left corner of the rectangle to its lower right corner. A new brush has the wrap mode **WrapModeTile**.

<!-- test: Br_BrushColourTests.LinearGradientBrush_VBColour_UsesThatColour, Br_BrushColourTests.LinearGradientBrush_Points_VBColour_UsesThatColour -->
[**ColorFromVB**](Types/Color#colorfromvb) makes a **Color** from a Visual Basic colour, such as `vbRed`. [**IBrush**](IBrush#colours) lists the ways to make a colour.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim brush As LinearGradientBrush = LinearGradientBrush(GpRectF(0, 0, 10, 4), Colors.Black, Colors.White, LinearGradientModeHorizontal)

Dim bmp As Bitmap = Bitmap(20, 4)
Dim g As Graphics = Graphics(bmp)
g.FillRectangle(brush, 0, 0, 20, 4)

Debug.Print Hex$(bmp.Pixel(0, 1).R) & " " & Hex$(bmp.Pixel(4, 1).R) & " " & Hex$(bmp.Pixel(9, 1).R)
Debug.Print Hex$(bmp.Pixel(10, 1).R)
' Output:
' 0 66 E5
' 0
```

The example shows both ends of the gradient and, at the start of the second tile, its repetition.

### Clone

Syntax: *copy* **=** *brush*.**Clone**( )

<!-- test: Br_BrushTests.Clone_AfterARaisedError_ReturnsTheCopy, Br_BrushTests.Clone_AfterEarlierFailure_ReturnsTheCopy, Br_BrushTests.Clone_AfterClearResult_ReturnsTheCopy -->
Returns a new **LinearGradientBrush** with the same colours, blend, transformation and wrap mode. An earlier call on the brush that failed does not affect **Clone**, whether or not **LastResult** was cleared.
<!-- /test -->

## Colours

### SetLinearColors

Syntax: *brush*.**SetLinearColors**( *color1*, *color2* )

<!-- test: Br_BrushColourTests.LinearGradientBrush_SetLinearColors_VBColour_UsesThatColour -->
Replaces the start colour and the end colour, two **Color** values, and returns a [**GpStatus**](Enumerations/GpStatus). A blend that was set before is kept.
<!-- /test -->

### LinearColors

Syntax: *colors* **=** *brush*.**LinearColors**

<!-- test: Br_GradientBrushTests.Linear_LinearColors_HasTwoElements, Br_GradientBrushTests.Linear_LinearColors_ReturnsStartThenEnd, Br_GradientBrushTests.Linear_LinearColors_KeepTheAlpha -->
Returns an array of two **Color** values, with their alpha: the start colour at index 0 and the end colour at index 1.
<!-- /test -->

### Rectangle, RectangleI

Syntax: *rect* **=** *brush*.**Rectangle**

Syntax: *rect* **=** *brush*.**RectangleI**

Return the rectangle that the gradient spans, as a **GpRectF** and as a **GpRect**. For a brush made from two points, GDI+ makes the rectangle from the points.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim brush As LinearGradientBrush = LinearGradientBrush(GpPointF(0, 0), GpPointF(10, 0), Colors.Red, Colors.Blue)

Dim ends() As Color = brush.LinearColors
Debug.Print UBound(ends) & " " & Hex$(ends(0).argb) & " " & Hex$(ends(1).argb)

brush.SetLinearColors Colors.Lime, Colors.Yellow
ends = brush.LinearColors
Debug.Print Hex$(ends(0).argb) & " " & Hex$(ends(1).argb)

Dim bmp As Bitmap = Bitmap(10, 2)
Dim g As Graphics = Graphics(bmp)
g.FillRectangle(brush, 0, 0, 10, 2)
Debug.Print Hex$(bmp.Pixel(0, 0).argb) & " " & Hex$(bmp.Pixel(5, 0).argb)
' Output:
' 1 FFFF0000 FF0000FF
' FF00FF00 FFFFFF00
' FF00FF00 FF80FF00
```

### GammaCorrection

Syntax: *brush*.**GammaCorrection** [ **=** *useGamma* ]

Gets or sets whether the colours are blended in a gamma-corrected space. The default is **False**. The middle of a black-to-white gradient is darker without the correction than with it.

## Blends

A blend changes how fast the colour moves from the start colour to the end colour. It is one of three things, and setting one replaces the others: a list of blend factors, a list of preset colours, or a bell or triangle shape.

### BlendCount

Syntax: *count* **=** *brush*.**BlendCount**

Returns the number of blend factors. A new brush has 1.

### SetBlend

Syntax: *brush*.**SetBlend**( *blendFactors*, *blendPositions* )

Syntax: *brush*.**SetBlend**( *blendFactors*, *blendPositions*, *count* )

<!-- test: Br_GradientBrushTests.Linear_SetBlend_TwoArrays_Returns, Br_GradientBrushTests.Linear_SetBlend_FirstElementsAndCount_SetsTheBlend -->
Sets the blend factors, and returns a [**GpStatus**](Enumerations/GpStatus). A blend factor is a **Single** from 0 to 1: the share of the end colour at a position, with the rest from the start colour. A position is a **Single** from 0 at the start of the gradient to 1 at its end. The first position must be 0 and the last 1.

The first form takes two arrays, which may start at any index. The second form takes the first element to read of each array, such as `factors(0)`, and the number of elements.
<!-- /test -->

Two arrays of different lengths fail with **InvalidParameter**, and so do arrays with no elements.

### GetBlend

Syntax: *brush*.**GetBlend**( *blendFactors*, *blendPositions* )

Syntax: *brush*.**GetBlend**( *blendFactors*, *blendPositions*, *count* )

Reads the blend factors and positions, and returns a [**GpStatus**](Enumerations/GpStatus). The first form sizes the two arrays, from 0 to **BlendCount** - 1, and fills them. The second form fills arrays that the caller has sized, from the element that is passed; *count* is the number of elements to read.

### InterpolationColorCount

Syntax: *count* **=** *brush*.**InterpolationColorCount**

Returns the number of preset colours. A brush that has none returns 0.

### SetInterpolationColors

Syntax: *brush*.**SetInterpolationColors**( *presetColors*, *blendPositions* )

Syntax: *brush*.**SetInterpolationColors**( *presetColors*, *blendPositions*, *count* )

<!-- test: Br_GradientBrushTests.Linear_SetInterpolationColors_TwoArrays_Returns, Br_GradientBrushTests.Linear_SetInterpolationColors_FirstElementsAndCount_SetsTheColours -->
Sets preset colours, and returns a [**GpStatus**](Enumerations/GpStatus). The gradient takes the colour at each position, and blends between them. The first position must be 0 and the last 1. As for [**SetBlend**](#setblend), the first form takes two arrays of the same length, and the second form takes the first element to read of each array and a count. The preset colours replace the start and the end colour for the drawing; [**LinearColors**](#linearcolors) still returns those two.
<!-- /test -->

### GetInterpolationColors

Syntax: *brush*.**GetInterpolationColors**( *presetColors*, *blendPositions* )

Syntax: *brush*.**GetInterpolationColors**( *presetColors*, *blendPositions*, *count* )

Reads the preset colours and their positions, and returns a [**GpStatus**](Enumerations/GpStatus). The first form sizes the two arrays, from 0 to **InterpolationColorCount** - 1, and fills them. It fails with **WrongState** when the brush has no preset colours. The second form fills arrays that the caller has sized, as for [**GetBlend**](#getblend).

### SetBlendBellShape

Syntax: *brush*.**SetBlendBellShape**( *focus* [, *scale*] )

<!-- test: Br_GradientBrushTests.Linear_BlendBellShape_PeaksAtTheFocus -->
Makes the colour come nearest to the end colour at *focus*, a **Single** from 0 to 1 along the gradient, and fall back to the start colour on both sides, with a smooth bell-shaped curve. *scale*, a **Single** from 0 to 1, is the share of the end colour at *focus*; the default, 1, reaches the end colour. Returns a [**GpStatus**](Enumerations/GpStatus).
<!-- /test -->

### SetBlendTriangularShape

Syntax: *brush*.**SetBlendTriangularShape**( *focus* [, *scale*] )

The same, with a triangle in place of the bell: the colour changes at a constant rate to *focus* and back. The default *scale* is 1. Returns a [**GpStatus**](Enumerations/GpStatus).

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(10, 2)
Dim g As Graphics = Graphics(bmp)
Dim brush As LinearGradientBrush = LinearGradientBrush(GpRectF(0, 0, 10, 2), Colors.Black, Colors.White, LinearGradientModeHorizontal)

' black, white in the middle, black again
Dim factors(0 To 2) As Single, positions(0 To 2) As Single
factors(0) = 0: factors(1) = 1: factors(2) = 0
positions(0) = 0: positions(1) = 0.5: positions(2) = 1
Debug.Print brush.SetBlend(factors, positions) & " " & brush.BlendCount
g.FillRectangle(brush, 0, 0, 10, 2)
Debug.Print Hex$(bmp.Pixel(0, 0).R) & " " & Hex$(bmp.Pixel(5, 0).R) & " " & Hex$(bmp.Pixel(9, 0).R)

Dim presets(0 To 2) As Color
presets(0) = Colors.Red
presets(1) = Colors.Lime
presets(2) = Colors.Blue
Debug.Print brush.SetInterpolationColors(presets, positions) & " " & brush.InterpolationColorCount
g.FillRectangle(brush, 0, 0, 10, 2)
Debug.Print Hex$(bmp.Pixel(0, 0).argb) & " " & Hex$(bmp.Pixel(5, 0).argb)

Dim c2() As Color, p2() As Single
Debug.Print brush.GetInterpolationColors(c2, p2) & " " & UBound(c2) & " " & Hex$(c2(1).argb) & " " & p2(1)
' Output:
' 0 3
' 0 FF 33
' 0 3
' FFFF0000 FF00FF00
' 0 2 FF00FF00 0.5
```

## Wrap mode

### WrapMode

Syntax: *brush*.**WrapMode** [ **=** *wrapMode* ]

Gets or sets what the brush does outside its line: a [**GpWrapMode**](Enumerations/GpWrapMode) value. The default is **WrapModeTile**.

<!-- test: Br_GradientBrushTests.Linear_WrapMode_TileRepeatsAndFlipMirrors, Br_GradientBrushTests.Linear_WrapMode_FlipXY_IsLikeFlipX, Br_GradientBrushTests.Linear_WrapMode_FlipY_IsLikeTile -->
| Value | Outside the gradient |
|:------|:---------------------|
| **WrapModeTile** | The gradient repeats, from the start colour again. |
| **WrapModeTileFlipX**, **WrapModeTileFlipXY** | The gradient repeats, mirrored every second time, so that the colour runs back from the end colour. |
| **WrapModeTileFlipY** | Like **WrapModeTile**. |
<!-- /test -->

<!-- test: Br_GradientBrushTests.Linear_WrapMode_Clamp_IsRefused -->
> [!NOTE] timeless
> GDI+ refuses **WrapModeClamp** for this brush. Setting it fails with **InvalidParameter**, and the wrap mode is not changed.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim brush As LinearGradientBrush = LinearGradientBrush(GpRectF(0, 0, 10, 10), Colors.Black, Colors.White, LinearGradientModeHorizontal)
Dim bmp As Bitmap = Bitmap(20, 2)
Dim g As Graphics = Graphics(bmp)

Dim row As String, x As Long
brush.WrapMode = WrapModeTileFlipX
g.FillRectangle(brush, 0, 0, 20, 2)
For x = 8 To 12
    row = row & Hex$(bmp.Pixel(x, 0).R) & " "
Next
Debug.Print row

row = ""
brush.WrapMode = WrapModeTile
g.FillRectangle(brush, 0, 0, 20, 2)
For x = 8 To 12
    row = row & Hex$(bmp.Pixel(x, 0).R) & " "
Next
Debug.Print row

On Error Resume Next
brush.WrapMode = WrapModeClamp
Debug.Print Err.Number & " " & brush.WrapMode
' Output:
' CC E5 FF E5 CC
' CC E5 0 1A 33
' 3302 0
```

## Transformations

The brush implements [**ITransformable**](ITransformable). Its transformation moves, scales, rotates or shears the gradient, as a matrix applies to a shape. The *order* parameter of each method is a [**GpMatrixOrder**](Enumerations/GpMatrixOrder): **MatrixOrderPrepend**, the default, applies the new operation before those the brush already has, and **MatrixOrderAppend** applies it after. Each method returns a [**GpStatus**](Enumerations/GpStatus).

### Transform

Syntax: *brush*.**Transform** [ **=** *matrix* ]

<!-- test: Br_GradientBrushTests.Linear_Transform_Get_ReturnsTheMatrix -->
Gets or sets the transformation of the brush, as a [**Matrix**](Matrix). Reading it returns a copy: assign the matrix back to change the brush.
<!-- /test -->

### GetTransform

Syntax: *brush*.**GetTransform**( *outMatrix* )

<!-- test: Br_GradientBrushTests.Linear_GetTransform_CopiesTheMatrix -->
Copies the transformation of the brush into *outMatrix*, a **Matrix** that the caller created.
<!-- /test -->

### ResetTransform

Syntax: *brush*.**ResetTransform**( )

Sets the transformation to the identity matrix: no movement, scaling, rotation or shear.

### MultiplyTransform

Syntax: *brush*.**MultiplyTransform**( *matrix* [, *order*] )

Combines the transformation with a **Matrix**.

### TranslateTransform

Syntax: *brush*.**TranslateTransform**( *dx*, *dy* [, *order*] )

Syntax: *brush*.**TranslateTransform**( *delta* [, *order*] )

Moves the gradient by *dx* and *dy*, or by a **GpPointF**, in the units of the drawing surface.

### ScaleTransform

Syntax: *brush*.**ScaleTransform**( *sx*, *sy* [, *order*] )

Scales the gradient by the factors *sx* across and *sy* down.

### RotateTransform

Syntax: *brush*.**RotateTransform**( *angle* [, *order*] )

Rotates the gradient by *angle* degrees clockwise about the origin of the drawing surface.

### RotateTransformAt

Syntax: *brush*.**RotateTransformAt**( *angle*, *center* [, *order*] )

Rotates the gradient by *angle* degrees about the **GpPointF** *center*.

### ShearTransform

Syntax: *brush*.**ShearTransform**( *shearX*, *shearY* [, *order*] )

<!-- test: Br_GradientBrushTests.ShearTransform_BothGradients_ChangesTheMatrix -->
Shears the gradient: *shearX* is the amount that x grows for each unit of y, and *shearY* the amount that y grows for each unit of x.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim brush As LinearGradientBrush = LinearGradientBrush(GpRectF(0, 0, 10, 10), Colors.Black, Colors.White, LinearGradientModeHorizontal)
brush.TranslateTransform 5, 0

Dim m As Matrix = brush.Transform
Debug.Print m.OffsetX & " " & m.OffsetY

Dim bmp As Bitmap = Bitmap(20, 2)
Dim g As Graphics = Graphics(bmp)
g.FillRectangle(brush, 0, 0, 20, 2)
Debug.Print Hex$(bmp.Pixel(0, 0).R) & " " & Hex$(bmp.Pixel(5, 0).R)

brush.ResetTransform
brush.GetTransform m
Debug.Print m.OffsetX
' Output:
' 5 0
' 80 0
' 0
```

## Type

### Type

Syntax: *type* **=** *brush*.**Type**

Returns **BrushTypeLinearGradient** ([**GpBrushType**](Enumerations/GpBrushType)). The property is read-only.

## See Also

- [LinearGradientBrush](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusbrush/nl-gdiplusbrush-lineargradientbrush) -- Microsoft's documentation of the GDI+ class
- [IBrush](IBrush) interface
- [ITransformable](ITransformable) interface
- [PathGradientBrush](PathGradientBrush) class
- [Matrix](Matrix) class
- [GpLinearGradientMode](Enumerations/GpLinearGradientMode) enumeration
- [GpWrapMode](Enumerations/GpWrapMode) enumeration
