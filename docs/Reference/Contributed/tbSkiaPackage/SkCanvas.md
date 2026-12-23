---
title: SkCanvas
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkCanvas
attribution: skia
---

# SkCanvas type
{: .no_toc }

An **SkCanvas** draws shapes, text and images on the pixels of an [**SkSurface**](SkSurface), or records the drawing calls for an [**SkPicture**](SkPicture). [**GetCanvas**](SkSurface#getcanvas) of a surface gives the canvas that draws on it, and [**BeginRecording**](SkPictureRecorder#beginrecording) of an [**SkPictureRecorder**](SkPictureRecorder) the canvas that records.

Each drawing method takes an [**SkPaint**](SkPaint), which gives the colour, the style and the effects. The canvas adds two things to every call: a *matrix*, which moves, scales, turns or skews the geometry before it is drawn, and a *clip*, the area outside which nothing is drawn. [**Save**](#save) saves the matrix and the clip on a stack, and [**Restore**](#restore) gives them back.

```tb check_build check_run
Dim px(0 To 63) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 256, 8, 8, 32
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim paint As SkPaint
paint.Color = &HFFFF0000
Dim r As SkRect

canvas.Save
canvas.Translate 2, 2
r.SetLTRB 0, 0, 4, 4
canvas.ClipRect r
r.SetLTRB 0, 0, 8, 8
canvas.DrawRect r, paint
canvas.Restore

paint.Color = &HFF0000FF
r.SetLTRB 0, 0, 1, 1
canvas.DrawRect r, paint

Debug.Print Hex$(px(0))            ' FF0000FF
Debug.Print Hex$(px(2 * 8 + 2))    ' FFFF0000
Debug.Print Hex$(px(5 * 8 + 5))    ' FFFF0000
Debug.Print Hex$(px(6 * 8 + 6))    ' FFFFFFFF
```

The red rectangle is moved by 2 pixels across and down, and clipped to the 4 by 4 pixels from 2, 2. After **Restore**, the blue one is drawn at 0, 0, with no clip.

A copy made with [**CopyFrom**](#copyfrom) is the same canvas: it draws on the same surface, with the same matrix, clip and saved states. So is each canvas that one surface gives. A canvas keeps its surface alive, even after the surface's variable is disposed. The [conventions](./#conventions) of the package say more.

A variable that no surface or recorder filled holds no canvas. Each of its drawing, matrix and clip methods then raises run-time error 5, except [**GetLocalClipBounds**](#getlocalclipbounds), which returns **False**.

* TOC
{:toc}

## Drawing shapes

Each method draws its shape with a paint: here, a fill of one colour.

![A square, a square with rounded corners, a circle, an oval, three quarters of a circle and a five-pointed star, each labelled with the method that drew it](Images/Canvas-Shapes.png){:width="600" height="110"}

### Clear
{: .no_toc }

Fills the clip with a colour, which replaces the pixels: it uses [**SkBlendMode.Src**](Enumerations/SkBlendMode#Src), so a colour that is not opaque is not blended with the pixels below.

Syntax: *canvas*.**Clear** *color*

*color*
: *required* A **Long**, the colour as `&HAARRGGBB`, not premultiplied.

### DrawArc
{: .no_toc }

Draws an arc: a part of the oval that fits in a rectangle, from *startAngle* through *sweepAngle* degrees.

Syntax: *canvas*.**DrawArc** *oval*, *startAngle*, *sweepAngle*, *useCenter*, *paint*

*oval*
: *required* An [**SkRect**](SkRect), the bounds of the oval.

*startAngle*
: *required* A **Single**, the angle in degrees where the arc starts. `0` is the middle of the right edge of the oval.

*sweepAngle*
: *required* A **Single**, the angle in degrees that the arc covers. A positive angle goes clockwise, and a negative one anticlockwise. `0` draws nothing, and 360 or more, or -360 or less, draws the whole oval.

*useCenter*
: *required* A **Boolean**. **True** draws a wedge: the arc, with lines from its ends to the centre of the oval. **False** draws the arc alone, which a fill closes with a line between its ends.

*paint*
: *required* The [**SkPaint**](SkPaint) to draw with.

### DrawCircle
{: .no_toc }

Draws a circle. A radius of `0` draws nothing, and a negative radius raises run-time error 5.

Syntax: *canvas*.**DrawCircle** *cx*, *cy*, *radius*, *paint*

*cx*, *cy*
: *required* **Single** values, the centre.

*radius*
: *required* A **Single**, half the diameter.

*paint*
: *required* The [**SkPaint**](SkPaint) to draw with: its [**Style**](SkPaint#style) says whether the circle is filled or stroked.

### DrawColor
{: .no_toc }

Fills the clip with a colour, blended with the pixels below.

Syntax: *canvas*.**DrawColor** *color* [ **,** *mode* ]

*color*
: *required* A **Long**, the colour as `&HAARRGGBB`, not premultiplied.

*mode*
: *optional* An [**SkBlendMode**](Enumerations/SkBlendMode), how the colour is combined with the pixels. **SkBlendMode.SrcOver** when left out, which draws the colour over the pixels.

### DrawColor4f
{: .no_toc }

Fills the clip with a colour given as an [**SkColor4f**](SkColor4f), as [**DrawColor**](#drawcolor) does.

Syntax: *canvas*.**DrawColor4f** *value* [ **,** *mode* ]

*value*
: *required* The **SkColor4f**: four values from 0 to 1, not premultiplied.

*mode*
: *optional* An [**SkBlendMode**](Enumerations/SkBlendMode). **SkBlendMode.SrcOver** when left out.

### DrawLine
{: .no_toc }

Draws a line from *x0*, *y0* to *x1*, *y1*. The line is stroked, whatever the [**Style**](SkPaint#style) of the paint: its [**StrokeWidth**](SkPaint#strokewidth) is the width of the line, and its [**StrokeCap**](SkPaint#strokecap) the shape of the ends.

Syntax: *canvas*.**DrawLine** *x0*, *y0*, *x1*, *y1*, *paint*

*x0*, *y0*, *x1*, *y1*
: *required* **Single** values, the start and the end of the line.

*paint*
: *required* The [**SkPaint**](SkPaint) to draw with.

### DrawOval
{: .no_toc }

Draws the oval that fits in a rectangle.

Syntax: *canvas*.**DrawOval** *bounds*, *paint*

*bounds*
: *required* An [**SkRect**](SkRect), the bounds of the oval.

*paint*
: *required* The [**SkPaint**](SkPaint) to draw with: its [**Style**](SkPaint#style) says whether the oval is filled or stroked.

### DrawPaint
{: .no_toc }

Fills the clip with a paint: its colour or shader, blended by its blend mode, with its colour filter and image filter. Its style, its mask filter and its path effect do not apply.

Syntax: *canvas*.**DrawPaint** *paint*

*paint*
: *required* The [**SkPaint**](SkPaint) to fill with.

### DrawPath
{: .no_toc }

Draws an [**SkPath**](SkPath). A fill fills the inside of the path, as its fill type defines it; a stroke draws its outline with the paint's stroke width, caps and joins.

Syntax: *canvas*.**DrawPath** *path*, *paint*

*path*
: *required* The **SkPath** to draw: any number of contours, open or closed.

*paint*
: *required* The [**SkPaint**](SkPaint) to draw with.

### DrawPoints
{: .no_toc }

Draws an array of points as separate points, as lines, or as an open polygon.

Syntax: *canvas*.**DrawPoints** *pointMode*, *points*, *paint*

*pointMode*
: *required* An [**SkPointMode**](Enumerations/SkPointMode), how the points are drawn.

*points*
: *required* An array of [**SkPoint**](SkPoint), of any lower bound, with at most 20000 elements. More raise run-time error 5, and a dynamic array that was never dimensioned raises run-time error 9.

*paint*
: *required* The [**SkPaint**](SkPaint) to draw with. The points and lines are always stroked, whatever its [**Style**](SkPaint#style). Each is drawn by itself, with the paint's stroke width and cap; its [**StrokeJoin**](SkPaint#strokejoin) does not apply.

```tb check_build check_run
Dim px(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 64, 4, 4, 16
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim pts(0 To 2) As SkPoint
pts(0).X = 0.5: pts(0).Y = 0.5
pts(1).X = 3.5: pts(1).Y = 0.5
pts(2).X = 3.5: pts(2).Y = 3.5
Dim paint As SkPaint
paint.StrokeWidth = 1
canvas.DrawPoints SkPointMode.Polygon, pts, paint

Debug.Print Hex$(px(1))            ' FF000000
Debug.Print Hex$(px(2 * 4 + 3))    ' FF000000
Debug.Print Hex$(px(2 * 4 + 1))    ' FFFFFFFF
```

The polygon is two lines, along the top row and down the right column; it is not closed.

### DrawRect
{: .no_toc }

Draws a rectangle.

Syntax: *canvas*.**DrawRect** *bounds*, *paint*

*bounds*
: *required* The [**SkRect**](SkRect) to draw.

*paint*
: *required* The [**SkPaint**](SkPaint) to draw with: its [**Style**](SkPaint#style) says whether the rectangle is filled or stroked, and when it is stroked, its [**StrokeJoin**](SkPaint#strokejoin) gives the shape of the corners.

### DrawRoundRect
{: .no_toc }

Draws a rectangle with rounded corners, each corner a quarter of an ellipse whose radii are *rx* and *ry*.

Syntax: *canvas*.**DrawRoundRect** *bounds*, *rx*, *ry*, *paint*

*bounds*
: *required* An [**SkRect**](SkRect), the bounds of the rectangle.

*rx*, *ry*
: *required* **Single** values, the radii of the corners across and down. They are made smaller to fit when they are too large for the rectangle, and `0` draws square corners. A negative radius, or *bounds* whose edges are not sorted, raises run-time error 5, as [**SetRectXY**](SkRRect#setrectxy) does.

*paint*
: *required* The [**SkPaint**](SkPaint) to draw with.

### DrawRRect
{: .no_toc }

Draws an [**SkRRect**](SkRRect): a rectangle, an oval, or a rectangle whose corners each have radii of their own.

Syntax: *canvas*.**DrawRRect** *rr*, *paint*

*rr*
: *required* The **SkRRect** to draw.

*paint*
: *required* The [**SkPaint**](SkPaint) to draw with.

### DrawVertices
{: .no_toc }

Draws the triangles of an [**SkVertices**](SkVertices).

Syntax: *canvas*.**DrawVertices** *vertices*, *mode*, *paint*

*vertices*
: *required* The **SkVertices** to draw. One that holds no mesh raises run-time error 5.

*mode*
: *required* An [**SkBlendMode**](Enumerations/SkBlendMode), how the colours of the corners are combined with the paint. The paint's shader, or, without one, its colour, is the source of the blend, and the colours of the corners the destination: **SkBlendMode.Dst** draws the corners' colours alone, and **SkBlendMode.Src** the paint alone. A mesh without colours ignores *mode*, and is drawn with the paint.

*paint*
: *required* The [**SkPaint**](SkPaint): its colour or shader, its colour filter and its image filter. Its [**BlendMode**](SkPaint#blendmode) combines the result with the pixels below. Its style, its antialiasing, its mask filter and its path effect do not apply. A shader is read at the texture points of the corners, or, when the mesh has none, at their positions.

## Drawing text

### DrawParagraph
{: .no_toc }

Draws an [**SkParagraph**](SkParagraph) that has been laid out, with the top-left corner of its layout at *x*, *y*.

Syntax: *canvas*.**DrawParagraph** *paragraph*, *x*, *y*, *brush*

*paragraph*
: *required* The **SkParagraph** to draw. One that holds no paragraph raises run-time error 5.

*x*, *y*
: *required* **Single** values, the position of the top-left corner.

*brush*
: *required* The [**SkPaint**](SkPaint) to draw with: its colour, shader, style, stroke, blend mode and effects.

For a paragraph made with [**Make**](SkParagraph#make), the colour of *brush* is the colour of the text, in place of the **TextColor** of its [**SkParagraphStyle**](SkParagraphStyle). A paragraph made with an [**SkParagraphBuilder**](SkParagraphBuilder) is drawn in the colours of its text styles, and takes only the alpha of *brush*. [**Paint**](SkParagraph#paint) of **SkParagraph** draws a paragraph made with **Make** with its **TextColor**.

### DrawParagraphHandle
{: .no_toc }

Draws the paragraph whose object of Skia is at an address, as [**DrawParagraph**](#drawparagraph) does. It exists for the package's own use: [**Paint**](SkParagraph#paint) of [**SkParagraph**](SkParagraph) calls it. See [Handles](./#handles).

Syntax: *canvas*.**DrawParagraphHandle** *handle*, *x*, *y*, *brush*

*handle*
: *required* A **LongPtr**, the [**Handle**](SkParagraph#handle) of an **SkParagraph**. `0` raises run-time error 5.

*x*, *y*, *brush*
: *required* As for **DrawParagraph**.

### DrawShapedText
{: .no_toc }

Shapes a string into glyphs, as [**MakeShaped**](SkTextBlob#makeshaped) of [**SkTextBlob**](SkTextBlob) does, and draws them with the start of the baseline at *x*, *y*, as [**DrawTextBlob**](#drawtextblob) does.

Syntax: *canvas*.**DrawShapedText** *text*, *x*, *y*, *font*, *paint* [ **,** *direction* ] [ **,** *locale* ]

*text*
: *required* The **String** to draw.

*x*, *y*
: *required* **Single** values, the start of the baseline.

*font*
: *required* The [**SkFont**](SkFont): typeface, size and edging.

*paint*
: *required* The [**SkPaint**](SkPaint) to draw with.

*direction*
: *optional* An [**SkTextDirection**](Enumerations/SkTextDirection). **SkTextDirection.LeftToRight** when left out.

*locale*
: *optional* A **String**, the language of the text, such as `"en-US"`, which is the value when it is left out.

To draw the same text many times, make the [**SkTextBlob**](SkTextBlob) once and draw it with **DrawTextBlob**.

### DrawString
{: .no_toc }

Draws a string with the start of its baseline at *x*, *y*, with the glyphs of the font's typeface.

Syntax: *canvas*.**DrawString** *text*, *x*, *y*, *font*, *paint*

*text*
: *required* The **String** to draw.

*x*, *y*
: *required* **Single** values, the start of the baseline.

*font*
: *required* The [**SkFont**](SkFont): typeface, size, and whether and how the edges of the glyphs are antialiased.

*paint*
: *required* The [**SkPaint**](SkPaint): the colour or shader, whether the glyphs are filled or stroked, the blend mode and the effects. Its [**AntiAlias**](SkPaint#antialias) does not apply: the font's edging does.

Each character is drawn with the glyph that the typeface maps it to, at the default advance of the glyph. The text is not shaped, and a character that the typeface lacks is not looked for in another typeface. [**DrawShapedText**](#drawshapedtext) shapes the text.

### DrawTextBlob
{: .no_toc }

Draws an [**SkTextBlob**](SkTextBlob), with its origin at *x*, *y*.

Syntax: *canvas*.**DrawTextBlob** *blob*, *x*, *y*, *paint*

*blob*
: *required* The **SkTextBlob** to draw: glyphs, their positions, and the font they were shaped with. One that holds no text raises run-time error 5.

*x*, *y*
: *required* **Single** values, added to the positions of the glyphs.

*paint*
: *required* The [**SkPaint**](SkPaint): the colour or shader, whether the glyphs are filled or stroked, the stroke, the blend mode and the effects. Its [**AntiAlias**](SkPaint#antialias) does not apply.

## Drawing images and pictures

### DrawImage
{: .no_toc }

Draws a whole [**SkImage**](SkImage) at its own size, with its top-left corner at *x*, *y*.

Syntax: *canvas*.**DrawImage** *image*, *x*, *y*, *sampling*, *paint*

*image*
: *required* The **SkImage** to draw. One that holds no image raises run-time error 5.

*x*, *y*
: *required* **Single** values, the position of the top-left corner.

*sampling*
: *required* An [**SkSamplingOptions**](SkSamplingOptions), how the pixels are read when the matrix scales or turns the image. A new one reads the nearest pixel. Its **Mipmap** mode has no effect: **DrawImage** reads the image with [**SkSrcRectConstraint.Strict**](Enumerations/SkSrcRectConstraint#Strict), which uses no mipmaps.

*paint*
: *required* The [**SkPaint**](SkPaint): its alpha, antialiasing, blend mode, mask filter, colour filter and image filter. The red, green and blue of its colour do not apply.

### DrawImageNine
{: .no_toc }

Draws an [**SkImage**](SkImage) stretched into a rectangle in nine parts, so that its corners keep their size: the borders of a button or a frame, drawn at any size from one image.

Syntax: *canvas*.**DrawImageNine** *image*, *centerRect*, *dst*, *filter*, *paint*

*image*
: *required* The **SkImage** to draw.

*centerRect*
: *required* An [**SkIRect**](SkIRect), the centre part of the image, in its pixels. Its edges divide the image into nine parts: four corners, four sides and the centre. It must be inside the image and not empty, or the call raises run-time error 5.

*dst*
: *required* An [**SkRect**](SkRect), where the image is drawn.

*filter*
: *required* An [**SkFilterMode**](Enumerations/SkFilterMode), how the stretched parts are read.

*paint*
: *required* The [**SkPaint**](SkPaint): its alpha, blend mode, colour filter and image filter. Its antialiasing, its mask filter and its path effect do not apply.

The corners are drawn at their own size, or made smaller, all together, when they do not fit in *dst*. The sides are stretched along their length, and the centre in both directions, to fill the rest.

### DrawImageRect
{: .no_toc }

Draws a part of an [**SkImage**](SkImage), scaled to fill a rectangle.

Syntax: *canvas*.**DrawImageRect** *image*, *src*, *dst*, *sampling*, *paint* [ **,** *constraint* ]

*image*
: *required* The **SkImage** to draw.

*src*
: *required* An [**SkRect**](SkRect), the part of the image, in its pixels. Its edges may fall between pixels.

*dst*
: *required* An **SkRect**, where the part is drawn.

*sampling*
: *required* An [**SkSamplingOptions**](SkSamplingOptions), how the pixels are read as they are scaled.

*paint*
: *required* The [**SkPaint**](SkPaint), as for [**DrawImage**](#drawimage).

*constraint*
: *optional* An [**SkSrcRectConstraint**](Enumerations/SkSrcRectConstraint): whether the sampling may read pixels just outside *src*. **SkSrcRectConstraint.Strict** when left out, which reads only inside it.

### DrawImageRectFull
{: .no_toc }

Draws a whole [**SkImage**](SkImage), scaled to fill a rectangle.

Syntax: *canvas*.**DrawImageRectFull** *image*, *dst*, *sampling*, *paint*

*image*
: *required* The **SkImage** to draw.

*dst*
: *required* An [**SkRect**](SkRect), where the image is drawn.

*sampling*
: *required* An [**SkSamplingOptions**](SkSamplingOptions), how the pixels are read as they are scaled.

*paint*
: *required* The [**SkPaint**](SkPaint), as for [**DrawImage**](#drawimage).

### DrawPicture
{: .no_toc }

Draws the calls recorded in an [**SkPicture**](SkPicture), through the canvas's matrix and clip. The matrix and clip are the same after the call as before it, whatever the picture does with them: as if [**Save**](#save) were called before it and [**Restore**](#restore) after.

Syntax: *canvas*.**DrawPicture** *picture*

*picture*
: *required* The **SkPicture** to draw. One that holds no picture raises run-time error 5.

## The matrix

The matrix maps the coordinates of each drawing call to the pixels of the surface. A new canvas has the identity matrix, which changes nothing: a coordinate is a pixel. [**Translate**](#translate), [**Scale**](#scale), [**Rotate**](#rotate), [**Skew**](#skew) and [**Concat**](#concat) each combine a change with the matrix, so that the change applies first to what is drawn, and then the matrix as it was.

![The same square drawn after each of Translate, Rotate, Scale and Skew, with an outline where it is drawn without them](Images/Canvas-Transform.png){:width="400" height="110"}

The outline is the square drawn with the identity matrix. **Rotate**, **Scale** and **Skew** change the matrix around the origin, so each of these squares is drawn after a **Translate** to its centre, the change, and a **Translate** back.

```tb check_build check_run
Dim surface As SkSurface
surface.MakeRasterN32Premul 10, 10
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Translate 2, 1
canvas.Scale 2, 3

Dim m As SkMatrix
canvas.GetTotalMatrix m
Debug.Print m.M00    ' 2
Debug.Print m.M02    ' 2
Debug.Print m.M11    ' 3
Debug.Print m.M12    ' 1
```

A point at 1, 1 is scaled to 2, 3 and then moved to 4, 4. **M00** and **M11** are the scale across and down, and **M02** and **M12** the distances moved.

### Concat
{: .no_toc }

Combines an [**SkMatrix**](SkMatrix) with the matrix: what is drawn is mapped by *matrix* first, and then by the matrix as it was.

Syntax: *canvas*.**Concat** *matrix*

*matrix*
: *required* The **SkMatrix** to combine.

### GetTotalMatrix
{: .no_toc }

Fills an [**SkMatrix**](SkMatrix) with the matrix of the canvas.

Syntax: *canvas*.**GetTotalMatrix** *matrix*

*matrix*
: *required* The **SkMatrix** to fill.

### ResetMatrix
{: .no_toc }

Sets the matrix to the identity matrix, in place of the matrix before.

Syntax: *canvas*.**ResetMatrix**

### Rotate
{: .no_toc }

Turns what is drawn by an angle about 0, 0, then maps it by the matrix as it was.

Syntax: *canvas*.**Rotate** *degrees*

*degrees*
: *required* A **Single**, the angle in degrees. A positive angle turns clockwise, as *y* grows downwards.

To turn about another point, [**Translate**](#translate) to the point, **Rotate**, and **Translate** back.

### Scale
{: .no_toc }

Scales what is drawn, then maps it by the matrix as it was.

Syntax: *canvas*.**Scale** *sx*, *sy*

*sx*, *sy*
: *required* **Single** values, the scale across and down. `1` leaves that direction as it is, and a negative value mirrors it.

### SetMatrix
{: .no_toc }

Replaces the matrix with an [**SkMatrix**](SkMatrix). Unlike [**Concat**](#concat), the matrix before is not kept.

Syntax: *canvas*.**SetMatrix** *matrix*

*matrix*
: *required* The **SkMatrix** to use.

### Skew
{: .no_toc }

Skews what is drawn, then maps it by the matrix as it was.

Syntax: *canvas*.**Skew** *kx*, *ky*

*kx*
: *required* A **Single**. A positive value moves the drawing to the right as *y* grows: a point moves right by *kx* times its *y*.

*ky*
: *required* A **Single**. A positive value moves the drawing down as *x* grows: a point moves down by *ky* times its *x*.

### Translate
{: .no_toc }

Moves what is drawn, then maps it by the matrix as it was.

Syntax: *canvas*.**Translate** *tx*, *ty*

*tx*, *ty*
: *required* **Single** values, the distances across and down.

## The clip

The clip is the area outside which nothing is drawn. A new canvas's clip is the whole surface. [**ClipRect**](#cliprect), [**ClipRRect**](#cliprrect) and [**ClipPath**](#clippath) make it smaller: each maps its shape by the matrix, then replaces the clip with the part of the clip inside the shape, or with the part outside it. Nothing makes a clip larger but [**Restore**](#restore).

![Stripes drawn after ClipPath with a circle: with Intersect only the stripes inside the circle are drawn, with Difference only those outside it](Images/Canvas-Clip.png){:width="260" height="110"}

### ClipPath
{: .no_toc }

Combines an [**SkPath**](SkPath) with the clip. The fill type of the path says which parts are inside it.

Syntax: *canvas*.**ClipPath** *path* [ **,** *op* ] [ **,** *antiAlias* ]

*path*
: *required* The **SkPath** to combine with the clip.

*op*
: *optional* An [**SkClipOp**](Enumerations/SkClipOp): **SkClipOp.Intersect** keeps the part of the clip inside the path, and **SkClipOp.Difference** the part outside it. **Intersect** when left out. Another value raises run-time error 5.

*antiAlias*
: *optional* A **Boolean**. **True** gives the clip antialiased edges, so that a pixel the edge crosses is drawn in part; **False**, when left out, draws each pixel wholly or not at all.

### ClipRect
{: .no_toc }

Combines a rectangle with the clip.

Syntax: *canvas*.**ClipRect** *bounds* [ **,** *op* ] [ **,** *antiAlias* ]

*bounds*
: *required* The [**SkRect**](SkRect) to combine with the clip.

*op*, *antiAlias*
: *optional* As for [**ClipPath**](#clippath).

### ClipRRect
{: .no_toc }

Combines an [**SkRRect**](SkRRect), a rectangle with rounded corners, with the clip.

Syntax: *canvas*.**ClipRRect** *rr* [ **,** *op* ] [ **,** *antiAlias* ]

*rr*
: *required* The **SkRRect** to combine with the clip.

*op*, *antiAlias*
: *optional* As for [**ClipPath**](#clippath).

### GetDeviceClipBounds
{: .no_toc }

Fills an [**SkIRect**](SkIRect) with the bounds of the clip, in the pixels of the surface: the matrix does not apply. An empty clip gives `0` for each side.

Syntax: *canvas*.**GetDeviceClipBounds** *bounds*

*bounds*
: *required* The **SkIRect** to fill.

### GetLocalClipBounds
{: .no_toc }

Fills an [**SkRect**](SkRect) with the bounds of the clip, in the coordinates of the drawing calls: mapped back through the matrix, and made larger by 1 on each side, for pixels that an edge covers in part. Returns **True**, or **False** when the clip is empty. **Boolean**.

Syntax: *canvas*.**GetLocalClipBounds(** *bounds* **)** **As Boolean**

*bounds*
: *required* The **SkRect** to fill.

### IsClipEmpty
{: .no_toc }

Returns **True** when the clip is empty, so that nothing is drawn. **Boolean**.

Syntax: *canvas*.**IsClipEmpty()** **As Boolean**

### QuickReject
{: .no_toc }

Returns **True** when a rectangle, mapped by the matrix, is outside the clip, so that a drawing inside it can be skipped. **Boolean**. The test is quick and not exact: it may return **False** for a rectangle just outside the clip, but never **True** for one that the clip overlaps.

Syntax: *canvas*.**QuickReject(** *bounds* **)** **As Boolean**

*bounds*
: *required* The [**SkRect**](SkRect) to test. One whose right is less than its left, or whose bottom is less than its top, returns **True**.

### QuickRejectPath
{: .no_toc }

Returns **True** when an [**SkPath**](SkPath), mapped by the matrix, is outside the clip, as [**QuickReject**](#quickreject) does for its bounds. **Boolean**. A path whose fill type is inverse fills the outside of its contours, and returns **False**, unless the clip is empty.

Syntax: *canvas*.**QuickRejectPath(** *path* **)** **As Boolean**

*path*
: *required* The **SkPath** to test.

## Saving and restoring

The canvas keeps a stack of saved states, each a matrix and a clip. The *save count* is the number of states on it, plus one: `1` for a new canvas. [**Save**](#save) and the **SaveLayer** methods each push a state and add one to the count; [**Restore**](#restore) gives back the last state and takes one from it.

Each **Save** method returns the save count before the call, which [**RestoreToCount**](#restoretocount) takes to restore that state and every one saved after it:

```tb check_build check_run
Dim surface As SkSurface
surface.MakeRasterN32Premul 4, 4
Dim canvas As SkCanvas
surface.GetCanvas canvas

Dim saved As Long
saved = canvas.Save()
canvas.Translate 1, 1
canvas.Save
canvas.Scale 2, 2
Debug.Print saved                    ' 1
Debug.Print canvas.GetSaveCount()    ' 3

canvas.RestoreToCount saved
Debug.Print canvas.GetSaveCount()    ' 1
Dim m As SkMatrix
canvas.GetTotalMatrix m
Debug.Print m.M02                    ' 0
```

### GetSaveCount
{: .no_toc }

Returns the save count: the number of saved states, plus one. **Long**.

Syntax: *canvas*.**GetSaveCount()** **As Long**

### Restore
{: .no_toc }

Gives back the matrix and clip of the last saved state, and removes the state from the stack. A **SaveLayer** state also draws its layer onto the pixels below. When nothing is saved, **Restore** does nothing.

Syntax: *canvas*.**Restore**

### RestoreToCount
{: .no_toc }

Restores saved states until the save count is *count*.

Syntax: *canvas*.**RestoreToCount** *count*

*count*
: *required* A **Long**, the save count to return to, as a **Save** method returned it. A count greater than the save count does nothing, and one less than 1 restores every state.

### Save
{: .no_toc }

Saves the matrix and the clip. [**Restore**](#restore) gives them back, and undoes each change made to them since. Returns the save count before the call. **Long**.

Syntax: *canvas*.**Save()** **As Long**

### SaveLayer, SaveLayerFull
{: .no_toc }

Saves the matrix and the clip, as [**Save**](#save) does, and starts a *layer*: the drawing calls until the matching [**Restore**](#restore) draw on a transparent layer of their own, and **Restore** then draws the layer onto the pixels below, with the alpha, the blend mode, the colour filter and the image filter of *paint*. Returns the save count before the call. **Long**.

Syntax: *canvas*.**SaveLayer(** *bounds*, *paint* **)** **As Long**  
Syntax: *canvas*.**SaveLayerFull(** *paint* **)** **As Long**

*bounds*
: *required* An [**SkRect**](SkRect), the area that the drawing in the layer is expected to cover. It is a hint to the size of the layer, not a clip: drawing outside it may still show. To limit the drawing, use [**ClipRect**](#cliprect). **SaveLayerFull** has no *bounds*, and its layer may cover the whole clip.

*paint*
: *required* The [**SkPaint**](SkPaint) that draws the layer. The red, green and blue of its colour, its style and its other effects do not apply.

A layer draws a group of calls as one: a group drawn at half alpha shows the pixels below through it, but not its own shapes through one another.

### SaveLayerAlpha, SaveLayerAlphaFull
{: .no_toc }

Saves the matrix and the clip, and starts a layer, as [**SaveLayer**](#savelayer-savelayerfull) does, which [**Restore**](#restore) draws onto the pixels below at an alpha, with [**SkBlendMode.SrcOver**](Enumerations/SkBlendMode#SrcOver). Returns the save count before the call. **Long**.

Syntax: *canvas*.**SaveLayerAlpha(** *bounds*, *alpha* **)** **As Long**  
Syntax: *canvas*.**SaveLayerAlphaFull(** *alpha* **)** **As Long**

*bounds*
: *required* An [**SkRect**](SkRect), a hint to the size of the layer, as for **SaveLayer**.

*alpha*
: *required* A **Long** from 0, transparent, to 255, opaque.

```tb check_build check_run
Dim px(0 To 3) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 16, 2, 2, 8
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

canvas.SaveLayerAlphaFull 128
canvas.Clear &HFF000000
canvas.Restore
Debug.Print Hex$(px(0))    ' FF7F7F7F
```

## Pixels

### ReadPixels
{: .no_toc }

Copies pixels of the surface into the pixels of an [**SkPixmap**](SkPixmap), as [**ReadPixels**](SkSurface#readpixels) of [**SkSurface**](SkSurface) does. The matrix and the clip do not apply. Returns **True** when it copies pixels. **Boolean**.

Syntax: *canvas*.**ReadPixels(** *dest* [ **,** *srcX* ] [ **,** *srcY* ] **)** **As Boolean**

*dest*
: *required* The **SkPixmap** to copy into.

*srcX*, *srcY*
: *optional* **Long** values, the column and row of the surface whose pixel is copied to the top-left corner of *dest*. `0` when left out.

A canvas that records for an [**SkPictureRecorder**](SkPictureRecorder) has no pixels, and returns **False**.

### WritePixels
{: .no_toc }

Copies the pixels of an [**SkPixmap**](SkPixmap) into the surface, as [**WritePixels**](SkSurface#writepixels) of [**SkSurface**](SkSurface) does. The matrix and the clip do not apply. Returns **True** when it copies pixels. **Boolean**.

Syntax: *canvas*.**WritePixels(** *source* [ **,** *dstX* ] [ **,** *dstY* ] **)** **As Boolean**

*source*
: *required* The **SkPixmap** to copy from.

*dstX*, *dstY*
: *optional* **Long** values, the column and row of the surface that the top-left pixel of *source* is copied to. `0` when left out.

## Other methods

### AttachRetained
{: .no_toc }

Makes the variable refer to the surface of Skia at an address, and holds it, in place of the canvas it held. It exists for the package's own use: [**GetCanvas**](SkSurface#getcanvas) of [**SkSurface**](SkSurface) and the methods of [**SkPictureRecorder**](SkPictureRecorder) call it. See [Handles](./#handles).

Syntax: *canvas*.**AttachRetained** *handle*

*handle*
: *required* A **LongPtr**, the address of a surface of Skia, or `0` to hold none.

### CopyFrom
{: .no_toc }

Makes the variable refer to the same canvas as another **SkCanvas**: the same surface, matrix, clip and saved states.

Syntax: *canvas*.**CopyFrom** *source*

*source*
: *required* The **SkCanvas** to copy.

### Dispose
{: .no_toc }

Releases the variable's hold on the canvas and its surface. The variable then holds none. The [conventions](./#conventions) say when it is released without **Dispose**.

Syntax: *canvas*.**Dispose**

### Handle
{: .no_toc }

Returns the address of the surface of Skia that the canvas draws on, or `0` when the variable holds none. **LongPtr**. It exists for the package's own use: see [Handles](./#handles).

Syntax: *canvas*.**Handle()** **As LongPtr**

## See Also

- [SkSurface](SkSurface) type
- [SkPaint](SkPaint) type
- [SkPictureRecorder](SkPictureRecorder) type
- [SkMatrix](SkMatrix) type
- [SkPath](SkPath) type
