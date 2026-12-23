---
title: SkShader
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkShader
attribution: skia
---

# SkShader type
{: .no_toc }

An **SkShader** gives the colour of each pixel that a paint draws, in place of the paint's single colour: a gradient, an image, a solid colour, or two shaders blended.

[**SetShader**](SkPaint#setshader) gives a shader to an [**SkPaint**](SkPaint). Each drawing call with that paint then takes the colour of each pixel from the shader, at the centre of the pixel.

```tb check_build check_run
Dim px(0 To 7) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 32, 8, 1, 32
Dim canvas As SkCanvas
surface.GetCanvas canvas

Dim p0 As SkPoint, p1 As SkPoint
p0.SetXY 0, 0
p1.SetXY 8, 0
Dim colors(0 To 1) As Long
colors(0) = &HFF000000
colors(1) = &HFFFFFFFF
Dim shader As SkShader
shader.MakeLinear p0, p1, colors

Dim paint As SkPaint
paint.SetShader shader
canvas.DrawPaint paint

Debug.Print Hex$(px(0))    ' FF101010
Debug.Print Hex$(px(4))    ' FF8F8F8F
Debug.Print Hex$(px(7))    ' FFEFEFEF
```

The gradient goes from black at *x* = 0 to white at *x* = 8. The centre of the first pixel is at 0.5, a sixteenth of the way along.

The points, radii and angles of a shader are in its own coordinates, which the canvas's matrix maps to pixels, as it maps the shapes. A *local matrix*, given to the **Local** forms of the methods or by [**MakeWithLocalMatrix**](#makewithlocalmatrix), maps the shader's coordinates first.

A new **SkShader** holds no shader. Each **Make** method makes a shader in the variable, in place of the one it held. A shader cannot change once it is made: a copy made with [**CopyFrom**](#copyfrom) shares it, and so does a paint that it is given to. The [conventions](./#conventions) of the package say more.

* TOC
{:toc}

## The paint's colour and alpha

A paint that has a shader does not use the red, green and blue of its [**Color**](SkPaint#color). It uses the alpha: each colour of the shader is drawn with its alpha multiplied by the paint's.

```tb check_build check_run
Dim px(0 To 0) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 4, 1, 1, 4
Dim canvas As SkCanvas
surface.GetCanvas canvas

Dim shader As SkShader
shader.MakeColor &HFFFF0000
Dim paint As SkPaint
paint.SetShader shader

canvas.Clear &HFF000000
paint.Color = &HFF00FF00
canvas.DrawPaint paint
Debug.Print Hex$(px(0))    ' FFFF0000

canvas.Clear &HFF000000
paint.Color = &H80FFFFFF
canvas.DrawPaint paint
Debug.Print Hex$(px(0))    ' FF800000
```

The paint's green is not drawn. Its alpha of `&H80` draws the red shader at half opacity over black.

## Gradients

A gradient goes through a list of colours: along a line, out from a centre, round a centre, or between two circles.

![The same three colours, blue, orange and yellow, as each kind of gradient: along a diagonal line, out from a centre, round a centre, and between a small circle and a larger one beside it](Images/Shader-Gradients.png){:width="480" height="110"}

[**SkTileMode**](Enumerations/SkTileMode) has a picture of what each tile mode does past the ends of a gradient. The methods for each kind take the same arguments for the colours:

*colors*
: *required* An array of **Long** colours, `&HAARRGGBB`, at least two. A gradient of one colour raises run-time error 5.

*positions*
: *required* In the **Stops** forms. An array of **Single**, one for each colour, that gives where each colour is along the gradient, from 0 at its start to 1 at its end. Each position is the same as the one before it or greater; two the same give a sudden change from one colour to the next. Before the first position the gradient has the first colour, and after the last the last colour. Without positions, the colours are spaced evenly. A different number of positions and colours, or a position smaller than the one before it, raises run-time error 5.

*tile*
: *optional* An [**SkTileMode**](Enumerations/SkTileMode): what is drawn before the start and after the end of the gradient. **SkTileMode.Clamp** if omitted, which continues the colours of the two ends.

*flags*
: *optional* A **Long**: `0`, the default, mixes the colours as they are; `1` mixes them premultiplied by their alpha. Another value raises run-time error 5. The flag matters where the alpha of the colours changes: from transparent white to red, `0` mixes in the white of the transparent end, and `1` gives only shades of red.

*matrix*
: *required* In the **Local** forms. The [**SkMatrix**](SkMatrix) that maps the gradient's coordinates to the coordinates of the canvas.

```tb check_build check_run
Dim px(0 To 7) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 32, 8, 1, 32
Dim canvas As SkCanvas
surface.GetCanvas canvas

Dim p0 As SkPoint, p1 As SkPoint
p0.SetXY 0, 0
p1.SetXY 8, 0
Dim colors(0 To 2) As Long
colors(0) = &HFFFF0000
colors(1) = &HFF00FF00
colors(2) = &HFF0000FF
Dim positions(0 To 2) As Single
positions(0) = 0
positions(1) = 0.5
positions(2) = 0.5
Dim shader As SkShader
shader.MakeLinearStops p0, p1, colors, positions

Dim paint As SkPaint
paint.SetShader shader
canvas.DrawPaint paint

Debug.Print Hex$(px(0))    ' FFDF2000
Debug.Print Hex$(px(3))    ' FF20DF00
Debug.Print Hex$(px(4))    ' FF0000FF
```

The gradient goes from red to green over its first half, then changes to blue at once.

## Methods

### CopyFrom
{: .no_toc }

Makes the variable hold the shader of another, which the two then share.

Syntax: *shader*.**CopyFrom** *source*

*source*
: *required* The **SkShader** to copy. One that holds no shader empties the variable.

### Dispose
{: .no_toc }

Releases the variable's shader, and leaves the variable empty. A paint or a copy that holds the same shader keeps it.

Syntax: *shader*.**Dispose**

### Handle
{: .no_toc }

Returns the address of the shader's object of Skia, or `0` when the variable holds none. **LongPtr**. See [Handles](./#handles).

Syntax: *shader*.**Handle()** **As LongPtr**

### MakeBlend
{: .no_toc }

Makes a shader that combines the colours of two shaders, pixel by pixel, as a blend mode says: the colour of *src* with the colour of *dst*, as if *src* were drawn on *dst*.

Syntax: *shader*.**MakeBlend** *mode*, *dst*, *src*

*mode*
: *required* The [**SkBlendMode**](Enumerations/SkBlendMode) that combines the two colours.

*dst*
: *required* The **SkShader** whose colours are the destination: the colours below.

*src*
: *required* The **SkShader** whose colours are the source: the colours drawn over *dst*.

A *dst* or *src* that holds no shader raises run-time error 5.

```tb check_build check_run
Dim px(0 To 0) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 4, 1, 1, 4
Dim canvas As SkCanvas
surface.GetCanvas canvas

Dim red As SkShader, blue As SkShader, both As SkShader
red.MakeColor &HFFFF0000
blue.MakeColor &H800000FF
both.MakeBlend SkBlendMode.SrcOver, red, blue

Dim paint As SkPaint
paint.SetShader both
canvas.DrawPaint paint
Debug.Print Hex$(px(0))    ' FF7F0080
```

### MakeColor, MakeColor4f
{: .no_toc }

Makes a shader of one colour.

Syntax: *shader*.**MakeColor** *color*\
*shader*.**MakeColor4f** *value*

*color*
: *required* A **Long** colour, `&HAARRGGBB`.

*value*
: *required* An [**SkColor4f**](SkColor4f), whose four values, from 0 to 1, give the colour. The four values are rounded to 8 bits each, as [**ToSkColor**](SkColor4f#toskcolor) does.

A paint with this shader draws the colour of the shader, with its alpha multiplied by the alpha of the paint's colour. Such a shader is mostly of use as one of the shaders that [**MakeBlend**](#makeblend) combines.

### MakeImageHandle, MakeImageHandleLocal
{: .no_toc }

Makes a shader that draws an image, from the address of the image's object of Skia. **MakeImageHandleLocal** takes a local matrix as well.

Syntax: *shader*.**MakeImageHandle** *imageHandle*, *tileX*, *tileY*, *sampling*\
*shader*.**MakeImageHandleLocal** *imageHandle*, *tileX*, *tileY*, *sampling*, *matrix*

*imageHandle*
: *required* A **LongPtr**: the [**Handle**](SkImage#handle) of an [**SkImage**](SkImage). `0` raises run-time error 5.

*tileX*, *tileY*
: *required* The [**SkTileMode**](Enumerations/SkTileMode) to the left and right of the image, and above and below it.

*sampling*
: *required* The [**SkSamplingOptions**](SkSamplingOptions) that say how the pixels of the image are read.

*matrix*
: *required* In **MakeImageHandleLocal**. The [**SkMatrix**](SkMatrix) that maps the image's coordinates to the canvas's.

They exist for the package's own use. A program makes an image shader with [**MakeShader**](SkImage#makeshader) and [**MakeShaderLocal**](SkImage#makeshaderlocal) of the **SkImage**, which call them.

### MakeLinear, MakeLinearStops, MakeLinearStopsLocal
{: .no_toc }

Makes a *linear gradient*: the colours change along the line from one point to another, and are the same along each line at a right angle to it.

Syntax: *shader*.**MakeLinear** *startPoint*, *endPoint*, *colors* [, *tile* ] [, *flags* ]\
*shader*.**MakeLinearStops** *startPoint*, *endPoint*, *colors*, *positions* [, *tile* ] [, *flags* ]\
*shader*.**MakeLinearStopsLocal** *startPoint*, *endPoint*, *colors*, *positions*, *matrix* [, *tile* ] [, *flags* ]

*startPoint*
: *required* An [**SkPoint**](SkPoint): where the gradient has its first colour, at position 0.

*endPoint*
: *required* An **SkPoint**: where the gradient has its last colour, at position 1. The same point as *startPoint* raises run-time error 5.

*colors*, *positions*, *tile*, *flags*, *matrix*
: As in [Gradients](#gradients).

To give the evenly spaced colours of **MakeLinear** a local matrix, pass the shader to [**MakeWithLocalMatrix**](#makewithlocalmatrix).

```tb check_build check_run
Dim px(0 To 7) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 32, 8, 1, 32
Dim canvas As SkCanvas
surface.GetCanvas canvas

Dim p0 As SkPoint, p1 As SkPoint
p0.SetXY 2, 0
p1.SetXY 4, 0
Dim colors(0 To 1) As Long
colors(0) = &HFFFF0000
colors(1) = &HFF0000FF
Dim shader As SkShader
shader.MakeLinear p0, p1, colors, SkTileMode.Repeat

Dim paint As SkPaint
paint.SetShader shader
canvas.DrawPaint paint
Dim i As Long, s As String
For i = 0 To 7
    s = s & Hex$(px(i)) & " "
Next
Debug.Print s    ' FFBF0040 FF4000BF FFBF0040 FF4000BF FFBF0040 FF4000BF FFBF0040 FF4000BF
```

The gradient from red to blue is two pixels long, and **Repeat** draws it again every two pixels on both sides.

### MakeRadial, MakeRadialStops, MakeRadialStopsLocal
{: .no_toc }

Makes a *radial gradient*: the colours change from the centre of a circle to its edge, and are the same all round each circle about the centre.

Syntax: *shader*.**MakeRadial** *centerPoint*, *radius*, *colors* [, *tile* ] [, *flags* ]\
*shader*.**MakeRadialStops** *centerPoint*, *radius*, *colors*, *positions* [, *tile* ] [, *flags* ]\
*shader*.**MakeRadialStopsLocal** *centerPoint*, *radius*, *colors*, *positions*, *matrix* [, *tile* ] [, *flags* ]

*centerPoint*
: *required* An [**SkPoint**](SkPoint): the centre of the circle, where the gradient has its first colour.

*radius*
: *required* A **Single**: the radius of the circle, at whose edge the gradient has its last colour. A radius of 0 or less raises run-time error 5.

*colors*, *positions*, *tile*, *flags*, *matrix*
: As in [Gradients](#gradients).

```tb check_build check_run
Dim px(0 To 63) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 256, 8, 8, 32
Dim canvas As SkCanvas
surface.GetCanvas canvas

Dim center As SkPoint
center.SetXY 4, 4
Dim colors(0 To 1) As Long
colors(0) = &HFF000000
colors(1) = &HFFFFFFFF
Dim shader As SkShader
shader.MakeRadial center, 4, colors

Dim paint As SkPaint
paint.SetShader shader
canvas.DrawPaint paint
Debug.Print Hex$(px(4 * 8 + 4))    ' FF2D2D2D
Debug.Print Hex$(px(4 * 8 + 7))    ' FFE1E1E1
```

### MakeSweep, MakeSweepStops, MakeSweepLocal, MakeSweepStopsLocal
{: .no_toc }

Makes a *sweep gradient*: the colours change round a centre, with the angle, and are the same along each line out from the centre.

Syntax: *shader*.**MakeSweep** *centerPoint*, *colors* [, *startAngle* ] [, *endAngle* ] [, *tile* ] [, *flags* ]\
*shader*.**MakeSweepStops** *centerPoint*, *colors*, *positions* [, *startAngle* ] [, *endAngle* ] [, *tile* ] [, *flags* ]\
*shader*.**MakeSweepLocal** *centerPoint*, *colors*, *matrix* [, *startAngle* ] [, *endAngle* ] [, *tile* ] [, *flags* ]\
*shader*.**MakeSweepStopsLocal** *centerPoint*, *colors*, *positions*, *matrix* [, *startAngle* ] [, *endAngle* ] [, *tile* ] [, *flags* ]

*centerPoint*
: *required* An [**SkPoint**](SkPoint): the centre that the colours go round.

*startAngle*
: *optional* A **Single**: the angle, in degrees, of the first colour, at position 0. `0` if omitted.

*endAngle*
: *optional* A **Single**: the angle, in degrees, of the last colour, at position 1. `360` if omitted. An *endAngle* smaller than *startAngle* raises run-time error 5.

*colors*, *positions*, *tile*, *flags*, *matrix*
: As in [Gradients](#gradients).

An angle of 0 points along the positive *x* axis, to the right, and the angles grow clockwise, since *y* grows downwards: 90 points down. With the default angles the colours go once round the centre. The *tile* mode gives the colours at the angles from 0 to 360 that are outside *startAngle* to *endAngle*.

```tb check_build check_run
Dim px(0 To 63) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 256, 8, 8, 32
Dim canvas As SkCanvas
surface.GetCanvas canvas

Dim center As SkPoint
center.SetXY 4, 4
Dim colors(0 To 1) As Long
colors(0) = &HFF000000
colors(1) = &HFFFFFFFF
Dim shader As SkShader
shader.MakeSweep center, colors

Dim paint As SkPaint
paint.SetShader shader
canvas.DrawPaint paint
Debug.Print Hex$(px(7 * 8 + 4))    ' FF3A3A3A
Debug.Print Hex$(px(4 * 8 + 0))    ' FF7A7A7A
Debug.Print Hex$(px(0 * 8 + 4))    ' FFC5C5C5
```

Below the centre is about a quarter of the way round, to the left about half, and above about three quarters.

### MakeTwoPointConical, MakeTwoPointConicalStops, MakeTwoPointConicalLocal, MakeTwoPointConicalStopsLocal
{: .no_toc }

Makes a *two-point conical gradient*: the colours change from one circle to another, through the circles between them, as the radial gradients of the HTML canvas do.

Syntax: *shader*.**MakeTwoPointConical** *startPoint*, *startRadius*, *endPoint*, *endRadius*, *colors* [, *tile* ] [, *flags* ]\
*shader*.**MakeTwoPointConicalStops** *startPoint*, *startRadius*, *endPoint*, *endRadius*, *colors*, *positions* [, *tile* ] [, *flags* ]\
*shader*.**MakeTwoPointConicalLocal** *startPoint*, *startRadius*, *endPoint*, *endRadius*, *colors*, *matrix* [, *tile* ] [, *flags* ]\
*shader*.**MakeTwoPointConicalStopsLocal** *startPoint*, *startRadius*, *endPoint*, *endRadius*, *colors*, *positions*, *matrix* [, *tile* ] [, *flags* ]

*startPoint*, *startRadius*
: *required* An [**SkPoint**](SkPoint) and a **Single**: the centre and the radius of the circle of the first colour, at position 0.

*endPoint*, *endRadius*
: *required* An **SkPoint** and a **Single**: the centre and the radius of the circle of the last colour, at position 1.

*colors*, *positions*, *tile*, *flags*, *matrix*
: As in [Gradients](#gradients).

A radius below 0 raises run-time error 5. With two circles about the same centre, the gradient is a radial gradient that starts at *startRadius* rather than at the centre. When one circle is not inside the other, the circles between them make a cone, and the pixels outside the cone are not drawn.

```tb check_build check_run
Dim px(0 To 63) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 256, 8, 8, 32
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFF0000

Dim p0 As SkPoint, p1 As SkPoint
p0.SetXY 2, 4
p1.SetXY 4, 4
Dim colors(0 To 1) As Long
colors(0) = &HFF000000
colors(1) = &HFFFFFFFF
Dim shader As SkShader
shader.MakeTwoPointConical p0, 1, p1, 3, colors

Dim paint As SkPaint
paint.SetShader shader
canvas.DrawPaint paint
Debug.Print Hex$(px(4 * 8 + 0))    ' FFFF0000
Debug.Print Hex$(px(4 * 8 + 4))    ' FF646464
```

The pixel at the left edge is outside the cone, and keeps the red of the background.

### MakeWithColorFilter
{: .no_toc }

Makes a shader that gives the colours of another shader, changed by a colour filter.

Syntax: *shader*.**MakeWithColorFilter** *source*, *filter*

*source*
: *required* The **SkShader** whose colours are changed.

*filter*
: *required* The [**SkColorFilter**](SkColorFilter) that changes them.

A *source* or *filter* that holds nothing raises run-time error 5. A colour filter of the paint, set with [**SetColorFilter**](SkPaint#setcolorfilter), changes the colours of every drawing; this one changes only those of the shader.

### MakeWithLocalMatrix
{: .no_toc }

Makes a shader that is another shader with a local matrix: the matrix maps the coordinates of *source* before any local matrix that *source* has.

Syntax: *shader*.**MakeWithLocalMatrix** *source*, *matrix*

*source*
: *required* The **SkShader**. One that holds no shader raises run-time error 5.

*matrix*
: *required* The [**SkMatrix**](SkMatrix) that maps the coordinates of *source* to the coordinates of the canvas.

```tb check_build check_run
Dim px(0 To 7) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 32, 8, 1, 32
Dim canvas As SkCanvas
surface.GetCanvas canvas

Dim p0 As SkPoint, p1 As SkPoint
p1.SetXY 4, 0
Dim colors(0 To 1) As Long
colors(0) = &HFF000000
colors(1) = &HFFFFFFFF
Dim gradient As SkShader
gradient.MakeLinear p0, p1, colors
Dim m As SkMatrix
m.SetTranslate 4, 0
Dim moved As SkShader
moved.MakeWithLocalMatrix gradient, m

Dim paint As SkPaint
paint.SetShader moved
canvas.DrawPaint paint
Debug.Print Hex$(px(3))    ' FF000000
Debug.Print Hex$(px(4))    ' FF202020
Debug.Print Hex$(px(7))    ' FFDFDFDF
```

The gradient from 0 to 4 is moved 4 to the right, and its first colour continues to its left.

## See Also

- [SkPaint](SkPaint) type
- [SkImage](SkImage) type -- **MakeShader**, an image as a shader
- [SkColorFilter](SkColorFilter) type
- [SkTileMode](Enumerations/SkTileMode) enumeration
- [SkBlendMode](Enumerations/SkBlendMode) enumeration
