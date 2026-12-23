---
title: SkPaint
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkPaint
attribution: skia
---

# SkPaint type
{: .no_toc }

An **SkPaint** holds the options of a drawing call other than the clip and the matrix of the [**SkCanvas**](SkCanvas): the colour, whether shapes are filled or stroked, how wide and with which ends and corners a stroke is drawn, how the colour is blended with the pixels below, and the effects that change the drawing.

Each drawing method of **SkCanvas** takes a paint. One paint can serve any number of calls, and a change to it applies to the calls after the change.

The effects are separate objects that a paint refers to: an [**SkShader**](SkShader) gives the colour of each pixel in place of the paint's colour, an [**SkPathEffect**](SkPathEffect) changes the shape before it is drawn (dashes, rounded corners), an [**SkMaskFilter**](SkMaskFilter) changes its coverage (a blur), an [**SkColorFilter**](SkColorFilter) changes its colours, and an [**SkImageFilter**](SkImageFilter) changes the drawn result as an image (a drop shadow). An effect cannot change once it is made, so one effect can be shared by many paints.

```tb check_build check_run
Dim px(0 To 63) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 256, 8, 8, 32
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim paint As SkPaint
paint.Color = &HFFFF0000
paint.Style = SkPaintStyle.Stroke
paint.StrokeWidth = 2
Dim r As SkRect
r.SetLTRB 1, 1, 7, 7
canvas.DrawRect r, paint

Debug.Print Hex$(px(3 * 8 + 1))    ' FFFF0000
Debug.Print Hex$(px(3 * 8 + 4))    ' FFFFFFFF
```

The stroke is centred on the edge of the rectangle, so a stroke 2 pixels wide covers the pixels from 0 to 2 across the left edge at 1. The inside of the rectangle is left as it was.

A new **SkPaint** is opaque black, with no effects. It fills, without antialiasing, and blends with [**SkBlendMode.SrcOver**](Enumerations/SkBlendMode#SrcOver). [**Reset**](#reset) gives it these values again.

An **SkPaint** is copied with [**CopyFrom**](#copyfrom): the copy has the same fields and refers to the same effects. Pass a paint **ByRef**, as every member of the package does. The [conventions](./#conventions) of the package say why.

* TOC
{:toc}

## Fields

### AntiAlias
{: .no_toc }

Whether the edges of shapes are drawn with antialiasing, so that a pixel that a shape covers in part gets part of the colour. **Boolean**. **False** in a new paint.

### BlendMode
{: .no_toc }

How the colour of the drawing is combined with the colour of the pixels below it. [**SkBlendMode**](Enumerations/SkBlendMode). **SrcOver** in a new paint, which draws the colour over the pixels, weighted by its alpha.

[**SetBlendMode**](#setblendmode) sets the field, and checks the value. [**SkBlendMode**](Enumerations/SkBlendMode) has a picture of each mode.

### Color
{: .no_toc }

The colour of the drawing, used when the paint has no shader. **Long**, written `&HAARRGGBB`: alpha, red, green and blue, 8 bits each, not premultiplied. An alpha of `&HFF` is opaque. `&HFF000000`, opaque black, in a new paint.

<!-- test: PixelTests.Paint_AlphaOfColour_ScalesTheShader -->
The alpha of the colour also applies when the paint has a shader: it multiplies the alpha of every colour the shader gives.
<!-- /test -->

[**Alpha**](#alpha) reads and sets the alpha alone, and [**SetColor4f**](#setcolor4f) sets the colour from four **Single** values.

### StrokeCap
{: .no_toc }

The shape of the ends of a stroked line or open contour. [**SkStrokeCap**](Enumerations/SkStrokeCap). **Butt** in a new paint, which ends the line where it ends.

![A thick line drawn with each cap: Butt ends at the end points, Round adds a half circle and Square a half square past each of them](Images/Stroke-Cap.png){:width="360" height="100"}

### StrokeJoin
{: .no_toc }

The shape of the corners where two segments of a stroke meet. [**SkStrokeJoin**](Enumerations/SkStrokeJoin). **Miter** in a new paint, which gives sharp corners.

![A thick stroke with one corner, drawn with each join: Miter gives a sharp corner, Round a rounded one, and Bevel a corner cut straight across](Images/Stroke-Join.png){:width="360" height="110"}

### StrokeMiter
{: .no_toc }

The limit at which a sharp corner of the **Miter** join is drawn as **Bevel** instead. **Single**. `4` in a new paint.

The sharper a corner, the further its point reaches. The limit is the length of the point, from the inside of the corner to its tip, divided by the width of the stroke. With `4`, a corner of about 29 degrees or more keeps its point, and a sharper one is cut off.

### StrokeWidth
{: .no_toc }

The width of a stroke, in the units of the canvas's matrix. **Single**. `0` in a new paint.

A width of `0` draws a *hairline*: a line one pixel wide, whatever the matrix.

### Style
{: .no_toc }

Whether shapes are filled, stroked, or both. [**SkPaintStyle**](Enumerations/SkPaintStyle). **Fill** in a new paint.

![A circle drawn with each style, its outline shown as a thin line: Fill fills the circle, Stroke draws a wide line centred on the outline, and StrokeAndFill does both](Images/Paint-Style.png){:width="300" height="110"}

The stroke is centred on the outline, half its width on each side: a stroked circle reaches half the stroke's width further than a filled one.

[**DrawLine**](SkCanvas#drawline) and [**DrawPoints**](SkCanvas#drawpoints) always stroke, whatever the style: a line has no inside.

## Properties

### Alpha
{: .no_toc }

The alpha of [**Color**](#color), from 0, transparent, to 255, opaque. **Long**. Setting it changes the alpha and leaves the red, green and blue as they are.

Syntax: *paint*.**Alpha** [ **=** *value* ]

A *value* below 0 or above 255 raises run-time error 5.

## Methods

### ColorFilterHandle, ImageFilterHandle, MaskFilterHandle, PathEffectHandle, ShaderHandle
{: .no_toc }

Each returns the address of the object of Skia that holds an effect of the paint, or `0` when the paint has none. **LongPtr**.

Syntax: *paint*.**ShaderHandle()** **As LongPtr**

The package uses these addresses when it draws. A program has no use for them, other than to compare two with `0` or with each other: a paint and its copy hold the same effect at the same address.

### CopyFrom
{: .no_toc }

Makes the paint a copy of another: the same fields, and the same effects.

Syntax: *paint*.**CopyFrom** *source*

*source*
: *required* The **SkPaint** to copy.

The effects are not copied. The paint and *source* refer to the same effect objects, which last until neither refers to them. An effect cannot change, so a change to one paint never shows in the other: setting another shader on one of them leaves the other with the first.

### GetBlendMode
{: .no_toc }

Returns [**BlendMode**](#blendmode). [**SkBlendMode**](Enumerations/SkBlendMode).

Syntax: *paint*.**GetBlendMode()** **As SkBlendMode**

### GetColor4f
{: .no_toc }

Fills an [**SkColor4f**](SkColor4f) with [**Color**](#color), as four values from 0 to 1, not premultiplied.

Syntax: *paint*.**GetColor4f** *value*

*value*
: *required* The **SkColor4f** to fill.

### Reset
{: .no_toc }

Gives every field the value of a new paint, and removes every effect.

Syntax: *paint*.**Reset**

### ResetColorFilter, ResetImageFilter, ResetMaskFilter, ResetPathEffect, ResetShader
{: .no_toc }

Each removes one effect from the paint. The effect object itself goes when nothing else refers to it.

Syntax: *paint*.**ResetShader**

### SetBlendMode
{: .no_toc }

Sets [**BlendMode**](#blendmode).

Syntax: *paint*.**SetBlendMode** *mode*

*mode*
: *required* An [**SkBlendMode**](Enumerations/SkBlendMode). A value that is not one of its members raises run-time error 5.

### SetColor4f
{: .no_toc }

Sets [**Color**](#color) from an [**SkColor4f**](SkColor4f), whose four values, from 0 to 1, are not premultiplied.

Syntax: *paint*.**SetColor4f** *value*

*value*
: *required* The **SkColor4f** to take the colour from. Each value is rounded to the nearest of 256 steps; a value below 0 is 0, and one above 1 is 1.

### SetColorFilter
{: .no_toc }

Sets the [**SkColorFilter**](SkColorFilter) that changes the colours of what the paint draws, in place of the paint's colour filter before.

Syntax: *paint*.**SetColorFilter** *value*

*value*
: *required* The **SkColorFilter**. One that holds no filter removes the paint's.

### SetImageFilter
{: .no_toc }

Sets the [**SkImageFilter**](SkImageFilter) that changes the result of each drawing call as an image, before it is combined with the pixels below.

Syntax: *paint*.**SetImageFilter** *value*

*value*
: *required* The **SkImageFilter**. One that holds no filter removes the paint's.

### SetMaskFilter
{: .no_toc }

Sets the [**SkMaskFilter**](SkMaskFilter) that changes the coverage of each shape, such as a blur of its edges.

Syntax: *paint*.**SetMaskFilter** *value*

*value*
: *required* The **SkMaskFilter**. One that holds no filter removes the paint's.

### SetPathEffect
{: .no_toc }

Sets the [**SkPathEffect**](SkPathEffect) that changes the outline of each shape before it is filled or stroked, such as dashes.

Syntax: *paint*.**SetPathEffect** *value*

*value*
: *required* The **SkPathEffect**. One that holds no effect removes the paint's.

### SetShader
{: .no_toc }

Sets the [**SkShader**](SkShader) that gives the colour of each pixel, such as a gradient or an image. The paint's [**Color**](#color) is then used only for its alpha.

Syntax: *paint*.**SetShader** *shader*

*shader*
: *required* The **SkShader**. One that holds no shader removes the paint's.

## See Also

- [SkCanvas](SkCanvas) type
- [SkShader](SkShader) type
- [SkPaintStyle](Enumerations/SkPaintStyle) enumeration
- [SkBlendMode](Enumerations/SkBlendMode) enumeration
