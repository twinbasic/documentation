---
title: VBGraphics
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/VBGraphics
redirect_from:
  - /tB/Packages/Contributed/GdiPlus/Enumerations/GraphicsFlags
has_toc: false
---

# VBGraphics class
{: .no_toc }

A [**Graphics**](Graphics) that also draws with the `Line`, `Circle` and `PSet` statements of Visual Basic.

**VBGraphics** inherits from **Graphics**, so every method of that class works on it. It adds the three drawing methods with the syntax of the Visual Basic statements, the properties that those statements read (**ForeColor**, **FillColor**, **FillStyle**, **DrawWidth**) and a current position. It is meant for code that is ported from a Visual Basic form, where the same statements drew on the form.

The three statements draw as they do on a form or a **PictureBox** of Visual Basic, and [Differences from Visual Basic](#differences-from-visual-basic) lists what differs. Coordinates are in the units of the **Graphics** object, after its world transformation and its page unit. On a bitmap these are pixels unless the program changes them.

<!-- test: Gr_VBGraphicsTests.Line_VBColourRed_DrawsRed, Gr_VBGraphicsTests.Line_RGBFunction_DrawsThatColour, Gr_VBGraphicsTests.Line_HexColour_IsAVBColour, Gr_VBGraphicsTests.Line_SystemColour_IsTranslated, Gr_VBGraphicsTests.Line_ARGBColour_RaisesError5 -->
The *color* argument of **Line**, **Circle** and **PSet** is a Visual Basic colour, as in Visual Basic: `vbRed`, the result of `RGB`, a number such as `&HFF0000`, which is blue, or a system colour such as `vbButtonFace`. It is always opaque. A number that is not a Visual Basic colour, such as the ARGB value `&HFFFF0000`, raises error 5, *Invalid procedure call or argument*.
<!-- /test -->

The properties **ForeColor** and **FillColor** are [**Color**](Types/Color) values, as everywhere in the package, so they can be translucent. [**ColorFromVB**](Types/Color#colorfromvb) converts a Visual Basic colour for them.

## Creating

Syntax: **VBGraphics**( *image* ) \
Syntax: **VBGraphicsFromImage**( *image* ) \
Syntax: **VBGraphicsFromHDC**( *hdc* [, *hdevice* ] ) \
Syntax: **BufferedVBGraphicsFromHDC**( *hdc*, *drawArea* ) \
Syntax: **VBGraphicsFromHWND**( *hwnd* ) \
Syntax: **VBGraphicsFromHWNDWithICM**( *hwnd* ) \
Syntax: **BufferedVBGraphicsFromHWND**( *hwnd* ) \
Syntax: **New VBGraphics**( *image* ) \
Syntax: **New VBGraphics**( *options*, *h1* [, *h2* ] )

The module functions return a new **VBGraphics** and have the arguments of the functions of **Graphics** that have the same name without the **VB**. The first `New` form is the same as **VBGraphics**( *image* ). The second is the general constructor that the other functions call, as [**New Graphics**](Graphics#new-graphics-options) is.

*image*
: *required* The [**GdiPlusImage**](GdiPlusImage) or [**Bitmap**](Bitmap) to draw on.

*hdc*, *hdevice*
: *required*, *optional* A device context handle, and optionally a device handle, to draw on.

*hwnd*
: *required* A window handle to draw on.

*drawArea*
: *required* A [**GpRect**](Types/GpRect) in the device context that the buffered object paints into when it is released.

*options*
: *required* A [**GraphicsCreationOptions**](Enumerations/GraphicsCreationOptions) value that says what *h1* and *h2* are.

*h1*, *h2*
: *required*, *optional* **LongPtr** values: the handle of a window or a device context, and what goes with it. The default of *h2* is 0.

A new object has **ForeColor** opaque black, **FillColor** opaque white, **FillStyle** transparent and **DrawWidth** 1. Its current position is (0, 0).

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim bmp As Bitmap = Bitmap(8, 8)
Dim g As VBGraphics = VBGraphics(bmp)
Debug.Print g.LastResult                                         ' 0
Debug.Print Hex$(g.ForeColor.Value)                              ' FF000000
Debug.Print Hex$(g.FillColor.Value)                              ' FFFFFFFF
Debug.Print g.FillStyle                                          ' 1
Debug.Print g.DrawWidth                                          ' 1
```

## Colours, width and position

### ForeColor

Syntax: *graphics*.**ForeColor** [ = *color* ] As [**Color**](Types/Color)

The colour that **Line**, **Circle** and **PSet** draw with when they are given none.

### FillColor

Syntax: *graphics*.**FillColor** [ = *color* ] As [**Color**](Types/Color)

The colour that the inside of a box (**Line** with **B**), a circle, an ellipse or a pie is filled with when **FillStyle** is solid.

### FillStyle

Syntax: *graphics*.**FillStyle** [ = *style* ] As [**FillStyleConstants**](Enumerations/FillStyleConstants)

Whether a box, a circle, an ellipse or a pie is filled: **vbFSSolid**, 0, fills it with **FillColor**; **vbFSTransparent**, 1, which is the default, leaves it unfilled. It does not change **Line** with **BF**, which always fills.

### DrawWidth

Syntax: *graphics*.**DrawWidth** [ = *width* ] As **Long**

<!-- test: Gr_VBGraphicsTests.DrawWidth_BeforeFirstDraw_ReadsOne, Gr_VBGraphicsTests.DrawWidth_AssignedBeforeFirstDraw_IsKept, Gr_VBGraphicsTests.DrawWidth_AfterFirstDraw_CanBeChanged, Gr_VBGraphicsTests.DrawWidth_IsInPixelsWhateverTheScale, Gr_VBGraphicsTests.DrawWidth_BelowOne_RaisesError380 -->
The width of the lines, the outlines and the dots that **Line**, **Circle** and **PSet** draw, in pixels. The scale of the object does not change it. The default is 1. A value below 1 raises error 380, *Invalid property value*, and leaves the width as it was.
<!-- /test -->

Lines wider than one pixel have round ends.

### CurrentX, CurrentY, Current

Syntax: *graphics*.**CurrentX** [ = *x* ] As **Single** \
Syntax: *graphics*.**CurrentY** [ = *y* ] As **Single** \
Syntax: *graphics*.**Current** [ = *point* ] As [**GpPointF**](Types/GpPointF)

The current position, in the units of the object. A **Line** that is given no starting point starts at it, and **Step** counts from it. **Line** leaves it at its second point, also when it draws a box. **Circle** leaves it at the centre, and **PSet** at the point.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim bmp As Bitmap = Bitmap(8, 8)
Dim g As VBGraphics = VBGraphics(bmp)
g.CurrentX = 3: g.CurrentY = 4
Debug.Print g.Current.X & "," & g.Current.Y                      ' 3,4
g.Current = GpPointF(5, 6)
Debug.Print g.CurrentX & "," & g.CurrentY                        ' 5,6
g.ForeColor = Color(255, 0, 255, 0)
g.FillStyle = vbFSSolid
Debug.Print g.FillStyle                                          ' 0
```

## Drawing

The three methods are written as the Visual Basic statements are. The compiler turns the statement into a call of the method with a set of flags, so the parameter list of the method is not the one that the program writes. In each statement every part in square brackets is optional.

### Line

Syntax: *graphics*.**Line** [ **Step** ] **(** *x1*, *y1* **)** **-** [ **Step** ] **(** *x2*, *y2* **)** [, *color* ] [, **B** [ **F** ] ] \
Syntax: *graphics*.**Line** **-** [ **Step** ] **(** *x2*, *y2* **)** [, *color* ] [, **B** [ **F** ] ]

Draws a line, or with **B** a box with the two points as opposite corners. The second form starts at the current position. **Step** before the first point makes it relative to the current position, and **Step** before the second point makes it relative to the first. *color* is a Visual Basic colour; without it the statement uses **ForeColor**.

<!-- test: Gr_VBGraphicsTests.Line_BoxOutline_DrawsTheCorners, Gr_VBGraphicsTests.Line_BoxFilled_CornersInAnyOrder, Gr_VBGraphicsTests.Line_BoxFilled_FillsFromTheFirstCorner, Gr_VBGraphicsTests.Line_BoxFilled_UsesDrawWidth, Gr_VBGraphicsTests.Line_BoxSolid_KeepsTheWholeOutline -->
The corners of a box can be given in any order.

- **B** draws the outline in the colour of the statement. When **FillStyle** is solid, the inside is filled with **FillColor** first, and the whole outline is drawn over it.
- **BF** fills the box with the colour of the statement and draws the outline in the same colour, so a **DrawWidth** above 1 makes the box larger.
<!-- /test -->

A translucent **ForeColor** is drawn twice along the edge of a **BF** box, once by the fill and once by the outline, so the edge is less transparent than the inside.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim bmp As Bitmap = Bitmap(40, 40)
Dim g As VBGraphics = VBGraphics(bmp)
g.Clear Colors.White
g.Line (2, 5)-(30, 5), vbRed
Debug.Print Hex$(bmp.Pixel(10, 5).Value)                         ' FFFF0000
Debug.Print Hex$(bmp.Pixel(10, 8).Value)                         ' FFFFFFFF
Debug.Print g.CurrentX & "," & g.CurrentY                        ' 30,5
g.Line -(30, 20), vbBlue
Debug.Print Hex$(bmp.Pixel(30, 15).Value)                        ' FF0000FF

' A box, a box with an inside, and a filled box
g.Line (0, 25)-(10, 35), vbGreen, B
Debug.Print Hex$(bmp.Pixel(5, 25).Value)                         ' FF00FF00
Debug.Print Hex$(bmp.Pixel(5, 30).Value)                         ' FFFFFFFF
g.FillColor = Colors.Blue
g.FillStyle = vbFSSolid
g.Line (13, 25)-Step(10, 10), vbBlack, B
Debug.Print Hex$(bmp.Pixel(18, 25).Value)                        ' FF000000
Debug.Print Hex$(bmp.Pixel(18, 30).Value)                        ' FF0000FF
g.Line (36, 35)-(26, 25), vbRed, BF                              ' the corners in the other order
Debug.Print Hex$(bmp.Pixel(26, 25).Value)                        ' FFFF0000
Debug.Print Hex$(bmp.Pixel(36, 35).Value)                        ' FFFF0000

g.ForeColor = Color(255, 0, 255)
g.Line (0, 38)-(30, 38)
Debug.Print Hex$(bmp.Pixel(10, 38).Value)                        ' FFFF00FF
```

### Circle

Syntax: *graphics*.**Circle** [ **Step** ] **(** *x*, *y* **)**, *radius* [, *color* [, *start* [, *end* [, *aspect* ]]]]

<!-- test: Gr_VBGraphicsTests.Circle_Full_DrawsTheOutline -->
Draws a circle, an ellipse, an arc or a pie with its centre at the point. The outline is in *color*, a Visual Basic colour, or in **ForeColor** without it. A whole circle or ellipse is filled with **FillColor** when **FillStyle** is solid.
<!-- /test -->

*aspect* is the ratio of the vertical size to the horizontal one, and 1 without it. Below 1, *radius* is the horizontal radius and the ellipse is wider than tall. Above 1, *radius* is the vertical radius.

<!-- test: Gr_VBGraphicsTests.Circle_StartAndEnd_DrawAnArc, Gr_VBGraphicsTests.Circle_Arc_RunsCounterclockwise, Gr_VBGraphicsTests.Circle_NegativeAngles_DrawAFilledPie, Gr_VBGraphicsTests.Circle_OneNegativeAngle_IsNotFilled, Gr_VBGraphicsTests.Circle_Ellipse_EndsWhereTheAngleOfVBDoes, Gr_VBGraphicsTests.Circle_RefusedArguments_RaiseError5, Gr_VBGraphicsTests.Circle_RadiusZeroWithAngles_RaisesNothing, sample vbgraphics-circle -->
*start* and *end* make an arc. They are angles in radians, from -2 * Pi to 2 * Pi. 0 points to the right, and the arc runs counterclockwise from *start* to *end*, as in Visual Basic and unlike the angles of [**Graphics**](Graphics#drawarc). Without *start* the arc begins at 0, and without *end* it ends at 2 * Pi. Two equal angles make the whole ellipse. On an ellipse, an angle gives the point at *x* plus the horizontal radius times its cosine and *y* minus the vertical radius times its sine.

A negative angle stands for the same angle without the sign, and also draws the radius to its point. When both angles are negative, the shape is a closed pie, which is filled with **FillColor** when **FillStyle** is solid. An arc with one radius or none is not filled. Since 0 has no sign, a pie that starts at the right is written with -2 * Pi.

An angle beyond 2 * Pi in either direction, or a negative *radius*, raises error 5, *Invalid procedure call or argument*. GDI+ refuses an arc or a pie with a *radius* of 0: the statement fails with the status **InvalidParameter**, which is error 3302 unless the program [ignores errors](GdiPlusBase#error-handling).
<!-- /test -->

```tb check_build check_run id=vbgraphics-circle
Dim user As GdiPlusUser = GdiPlusUser()
Dim bmp As Bitmap = Bitmap(40, 40)
Dim g As VBGraphics = VBGraphics(bmp)
Const Pi = 3.14159265358979
g.Clear Colors.White
g.Circle (20, 20), 8, vbRed
Debug.Print Hex$(bmp.Pixel(20, 12).Value)                        ' FFFF0000
Debug.Print Hex$(bmp.Pixel(28, 20).Value)                        ' FFFF0000
Debug.Print Hex$(bmp.Pixel(20, 20).Value)                        ' FFFFFFFF
Debug.Print g.CurrentX & "," & g.CurrentY                        ' 20,20

' An ellipse, twice as wide as tall
g.Clear Colors.White
g.Circle (20, 20), 10, vbRed, , , 0.5
Debug.Print Hex$(bmp.Pixel(30, 20).Value)                        ' FFFF0000
Debug.Print Hex$(bmp.Pixel(20, 15).Value)                        ' FFFF0000
Debug.Print Hex$(bmp.Pixel(20, 10).Value)                        ' FFFFFFFF

' The upper right quarter: an arc, then a filled pie
g.Clear Colors.White
g.Circle (12, 12), 8, vbRed, 0, Pi / 2
Debug.Print Hex$(bmp.Pixel(17, 6).Value)                         ' FFFF0000
Debug.Print Hex$(bmp.Pixel(15, 9).Value)                         ' FFFFFFFF
g.FillStyle = vbFSSolid
g.FillColor = Colors.Blue
g.Circle (12, 12), 8, vbRed, -2 * Pi, -Pi / 2
Debug.Print Hex$(bmp.Pixel(15, 9).Value)                         ' FF0000FF
Debug.Print Hex$(bmp.Pixel(16, 12).Value)                        ' FFFF0000 -- the radius to the right

' Two equal angles, then an arc of the radius 0
g.FillStyle = vbFSTransparent
g.Clear Colors.White
g.Circle (20, 20), 5, vbRed, 1, 1
Debug.Print Hex$(bmp.Pixel(15, 20).Value)                        ' FFFF0000
Debug.Print Hex$(bmp.Pixel(25, 20).Value)                        ' FFFF0000
On Error Resume Next
g.Circle (20, 20), 0, vbRed, 0, 1
Debug.Print Err.Number                                           ' 3302
```

### PSet

Syntax: *graphics*.**PSet** [ **Step** ] **(** *x*, *y* **)** [, *color* ]

<!-- test: Gr_VBGraphicsTests.PSet_SetsOnlyThePixel, Gr_VBGraphicsTests.PSet_AtAnyScale_SetsOnePixel, Gr_VBGraphicsTests.PSet_WithDrawWidth_DrawsADot -->
Draws a point in *color*, a Visual Basic colour, or in **ForeColor** without it. With a **DrawWidth** of 1 the point is one pixel, whatever the scale of the object. With a larger one it is a round dot, **DrawWidth** pixels wide, with its centre at the point.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim bmp As Bitmap = Bitmap(40, 40)
Dim g As VBGraphics = VBGraphics(bmp)
g.Clear Colors.White
g.PSet (30, 30), vbRed
Debug.Print Hex$(bmp.Pixel(30, 30).Value)                        ' FFFF0000
Debug.Print Hex$(bmp.Pixel(30, 31).Value)                        ' FFFFFFFF
g.DrawWidth = 9
g.PSet (12, 12), vbBlue
Debug.Print Hex$(bmp.Pixel(8, 12).Value)                         ' FF0000FF
Debug.Print Hex$(bmp.Pixel(8, 8).Value)                          ' FFFFFFFF -- the dot is round
```

## Differences from Visual Basic

<!-- test: Gr_VBGraphicsTests.Circle_WholeTurn_DrawsTheCircle, sample vbgraphics-last-pixel -->
> [!NOTE] 1.0.2.0
> Two things are drawn differently:
>
> - **Circle** from 0 to 2 * Pi draws the whole circle. VB6 draws one pixel.
> - A line of **DrawWidth** 1 includes its last pixel. VB6 leaves it out.

There is no **Print** statement: draw text with [**DrawString**](Graphics#drawstring). **FillStyle** is solid or transparent, and the hatched styles of VB6 do not exist: fill the shape with a [**HatchBrush**](HatchBrush) and a method of **Graphics**.

```tb check_build check_run id=vbgraphics-last-pixel
Dim user As GdiPlusUser = GdiPlusUser()
Dim bmp As Bitmap = Bitmap(40, 40)
Dim g As VBGraphics = VBGraphics(bmp)
g.Clear Colors.White
g.Line (2, 5)-(30, 5), vbRed
Debug.Print Hex$(bmp.Pixel(30, 5).Value)                         ' FFFF0000
Debug.Print Hex$(bmp.Pixel(31, 5).Value)                         ' FFFFFFFF
```

## See Also

- [Graphics](Graphics) class -- the base class, with the rest of the drawing methods
- [Color](Types/Color) type -- the colours
- [FillStyleConstants](Enumerations/FillStyleConstants) enumeration
- [GraphicsCreationOptions](Enumerations/GraphicsCreationOptions) enumeration
- [GdiPlusBase](GdiPlusBase) class -- **LastResult** and error handling
