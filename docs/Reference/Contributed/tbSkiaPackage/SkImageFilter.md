---
title: SkImageFilter
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkImageFilter
attribution: skia
---

# SkImageFilter type
{: .no_toc }

An **SkImageFilter** changes what a drawing call draws as an image, before the image is combined with the pixels below: it blurs it, moves it, adds a drop shadow under it, makes its shapes thicker or thinner, or changes its colours.

[**SetImageFilter**](SkPaint#setimagefilter) gives an image filter to an [**SkPaint**](SkPaint). Each drawing call with that paint then draws into an image of its own, the *source*; the filter makes a new image from the source, and that image is drawn on the canvas with the paint's blend mode.

```tb check_build check_run
Dim px(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 64, 16, 1, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim shadow As SkImageFilter
shadow.MakeDropShadow 4, 0, 0, 0, &HFF0000FF
Dim paint As SkPaint
paint.Color = &HFFFF0000
paint.SetImageFilter shadow
Dim r As SkRect
r.SetLTRB 2, 0, 4, 1
canvas.DrawRect r, paint

Dim i As Long, s As String
For i = 0 To 15
    s = s & IIf(px(i) = &HFFFF0000, "R", IIf(px(i) = &HFF0000FF, "B", IIf(px(i) = &HFFFFFFFF, ".", "+")))
Next
Debug.Print s    ' ..RR..BB........
```

The red rectangle is drawn with a blue shadow, 4 pixels to its right and not blurred. The samples of this page print each pixel of a row of 16 in the same way: `R` red, `B` blue, `.` the white background, and `+` any other colour.

Filters are combined into a graph. Most **Make** methods have an **Input** form, which takes another filter as *inputEffect*: the filter works on the image that *inputEffect* makes, in place of the source. **MakeBlend**, **MakeMerge** and **MakeCompose** take two filters. An *inputEffect* that holds no filter stands for the source.

A new **SkImageFilter** holds no filter. Each **Make** method makes a filter in the variable, in place of the one it held. A filter cannot change once it is made: a copy made with [**CopyFrom**](#copyfrom) shares it, and so does a paint that it is given to. The [conventions](./#conventions) of the package say more.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the variable hold the filter of another, which the two then share.

Syntax: *filter*.**CopyFrom** *source*

*source*
: *required* The **SkImageFilter** to copy. One that holds no filter empties the variable.

### Dispose
{: .no_toc }

Releases the variable's filter, and leaves the variable empty. A paint or a copy that holds the same filter keeps it.

Syntax: *filter*.**Dispose**

### Handle
{: .no_toc }

Returns the address of the filter's object of Skia, or `0` when the variable holds none. **LongPtr**. See [Handles](./#handles).

Syntax: *filter*.**Handle()** **As LongPtr**

### IsNull
{: .no_toc }

Returns **True** if the variable holds no filter. **Boolean**.

Syntax: *filter*.**IsNull()** **As Boolean**

### MakeBlend
{: .no_toc }

Makes a filter that combines the images of two filters with a blend mode: *foreground* drawn on *background*.

Syntax: *filter*.**MakeBlend** *mode*, *background*, *foreground*

*mode*
: *required* The [**SkBlendMode**](Enumerations/SkBlendMode) that combines the two images.

*background*
: *required* The **SkImageFilter** whose image is the destination. One that holds no filter stands for the source.

*foreground*
: *required* The **SkImageFilter** whose image is the source of the blend. One that holds no filter stands for the source.

### MakeBlur, MakeBlurInput
{: .no_toc }

Makes a filter that blurs its image with a Gaussian blur, by a different amount across and down. Past the edges of the image, the blur reads transparent black.

Syntax: *filter*.**MakeBlur** *sigmaX*, *sigmaY*\
*filter*.**MakeBlurInput** *sigmaX*, *sigmaY*, *inputEffect*

*sigmaX*
: *required* A **Single**: the standard deviation of the blur across, in the units of the canvas. `0` does not blur across. A value below 0 raises run-time error 5.

*sigmaY*
: *required* A **Single**: the standard deviation of the blur down. `0` does not blur down. A value below 0 raises run-time error 5.

*inputEffect*
: *required* In **MakeBlurInput**. The **SkImageFilter** whose image is blurred.

A blur of an [**SkMaskFilter**](SkMaskFilter) blurs only the edges of the shape, in the paint's colour; this blurs the whole drawn image. [**MakeBlurTile**](#makeblurtile-makeblurtileinput) says what is read past the edges.

### MakeBlurTile, MakeBlurTileInput
{: .no_toc }

Makes a filter that blurs its image as [**MakeBlur**](#makeblur-makeblurinput) does, with a tile mode for the pixels past the edges of the image.

Syntax: *filter*.**MakeBlurTile** *sigmaX*, *sigmaY*, *tile*\
*filter*.**MakeBlurTileInput** *sigmaX*, *sigmaY*, *tile*, *inputEffect*

*sigmaX*, *sigmaY*
: *required* As for **MakeBlur**.

*tile*
: *required* An [**SkTileMode**](Enumerations/SkTileMode): what the blur reads past the edges of the image. **SkTileMode.Decal**, transparent black, is what **MakeBlur** reads.

*inputEffect*
: *required* In **MakeBlurTileInput**. The **SkImageFilter** whose image is blurred.

```tb check_build check_run
Dim px(0 To 255) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 1024, 16, 16, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
Dim paint As SkPaint
paint.Color = &HFF000000
Dim r As SkRect
r.SetLTRB 0, 0, 16, 16

Dim blur As SkImageFilter
blur.MakeBlur 2, 2
paint.SetImageFilter blur
canvas.Clear &HFFFFFFFF
canvas.DrawRect r, paint
Debug.Print Hex$(px(8 * 16)), Hex$(px(8 * 16 + 8))    ' FF828282      FF000000

blur.MakeBlurTile 2, 2, SkTileMode.Clamp
paint.SetImageFilter blur
canvas.Clear &HFFFFFFFF
canvas.DrawRect r, paint
Debug.Print Hex$(px(8 * 16)), Hex$(px(8 * 16 + 8))    ' FF000000      FF000000
```

A black square fills the surface. **MakeBlur** blurs its edges into the transparent black around it, which lets the white show through. **Clamp** reads the black of the edges past them, so the square stays black to its edges.

### MakeColorFilter, MakeColorFilterInput
{: .no_toc }

Makes a filter that changes the colours of its image with an [**SkColorFilter**](SkColorFilter).

Syntax: *filter*.**MakeColorFilter** *color*\
*filter*.**MakeColorFilterInput** *color*, *inputEffect*

*color*
: *required* The **SkColorFilter** that changes the colours. One that holds no filter raises run-time error 5.

*inputEffect*
: *required* In **MakeColorFilterInput**. The **SkImageFilter** whose image is changed.

The colour filter of a paint, set with [**SetColorFilter**](SkPaint#setcolorfilter), does the same to a drawing with no other filter. As an image filter, it can change the result of another filter, such as a shadow alone.

### MakeCompose
{: .no_toc }

Makes a filter that applies one filter, then another to its image.

Syntax: *filter*.**MakeCompose** *outerEffect*, *innerEffect*

*outerEffect*
: *required* The **SkImageFilter** applied second: its source is the image that *innerEffect* makes.

*innerEffect*
: *required* The **SkImageFilter** applied first, to the source.

The result is *outerEffect*(*innerEffect*(*source*)). The **Input** forms of the other methods do the same as a **MakeCompose** of the filter without **Input** and an *inputEffect* that holds a filter.

<!-- test: SkiaDifferenceTests.ImageFilter_ComposeWithEmptyOuter_IsTheInner -->
> [!NOTE] 0.0.2.0
> An *outerEffect* or *innerEffect* that holds no filter raises run-time error 5. Skia's **Compose** makes the other filter when one is missing, as the **Input** forms here take the source for an empty *inputEffect*.

```tb check_build check_run
Dim px(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 64, 16, 1, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim right1 As SkImageFilter, right4 As SkImageFilter, both As SkImageFilter
right1.MakeOffset 1, 0
right4.MakeOffset 4, 0
both.MakeCompose right1, right4

Dim paint As SkPaint
paint.Color = &HFFFF0000
paint.SetImageFilter both
Dim r As SkRect
r.SetLTRB 2, 0, 4, 1
canvas.DrawRect r, paint

Dim i As Long, s As String
For i = 0 To 15
    s = s & IIf(px(i) = &HFFFF0000, "R", IIf(px(i) = &HFF0000FF, "B", IIf(px(i) = &HFFFFFFFF, ".", "+")))
Next
Debug.Print s    ' .......RR.......
```

### MakeCrop, MakeCropInput
{: .no_toc }

Makes a filter that keeps the part of its image inside a rectangle, and makes the rest transparent.

Syntax: *filter*.**MakeCrop** *bounds*\
*filter*.**MakeCropInput** *bounds*, *inputEffect*

*bounds*
: *required* The [**SkRect**](SkRect) to keep, in the units of the canvas.

*inputEffect*
: *required* In **MakeCropInput**. The **SkImageFilter** whose image is cropped.

```tb check_build check_run
Dim px(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 64, 16, 1, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim keep As SkRect
keep.SetLTRB 0, 0, 3, 1
Dim crop As SkImageFilter
crop.MakeCrop keep

Dim paint As SkPaint
paint.Color = &HFFFF0000
paint.SetImageFilter crop
Dim r As SkRect
r.SetLTRB 2, 0, 4, 1
canvas.DrawRect r, paint

Dim i As Long, s As String
For i = 0 To 15
    s = s & IIf(px(i) = &HFFFF0000, "R", IIf(px(i) = &HFF0000FF, "B", IIf(px(i) = &HFFFFFFFF, ".", "+")))
Next
Debug.Print s    ' ..R.............
```

### MakeDilate, MakeDilateInput
{: .no_toc }

Makes a filter that gives each pixel of its image the greatest value of each of its red, green, blue and alpha within a distance across and down. Shapes get thicker.

Syntax: *filter*.**MakeDilate** *radiusX*, *radiusY*\
*filter*.**MakeDilateInput** *radiusX*, *radiusY*, *inputEffect*

*radiusX*
: *required* A **Single**: how far to each side across, in the units of the canvas. A value below 0 raises run-time error 5.

*radiusY*
: *required* A **Single**: how far to each side down. A value below 0 raises run-time error 5.

*inputEffect*
: *required* In **MakeDilateInput**. The **SkImageFilter** whose image is dilated.

[**MakeErode**](#makeerode-makeerodeinput) does the opposite.

### MakeDropShadow, MakeDropShadowInput
{: .no_toc }

Makes a filter that draws a shadow under its image: a blurred copy of the image, moved and in one colour. The result holds the image and its shadow.

Syntax: *filter*.**MakeDropShadow** *dx*, *dy*, *sigmaX*, *sigmaY*, *color*\
*filter*.**MakeDropShadowInput** *dx*, *dy*, *sigmaX*, *sigmaY*, *color*, *inputEffect*

*dx*, *dy*
: *required* Two **Single** values: how far the shadow is moved, across and down, in the units of the canvas.

*sigmaX*, *sigmaY*
: *required* Two **Single** values: the standard deviation of the blur of the shadow, across and down. `0` does not blur.

*color*
: *required* A **Long** colour, `&HAARRGGBB`: the colour of the shadow. Its alpha is multiplied by the alpha of each pixel of the image, so a shape that is not opaque has a lighter shadow.

*inputEffect*
: *required* In **MakeDropShadowInput**. The **SkImageFilter** whose image is drawn with a shadow.

```tb check_build check_run
Dim px(0 To 255) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 1024, 16, 16, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim shadow As SkImageFilter
shadow.MakeDropShadow 2, 2, 1, 1, &H80000000
Dim paint As SkPaint
paint.AntiAlias = True
paint.Color = &HFF2060C0
paint.SetImageFilter shadow
canvas.DrawCircle 7, 7, 5, paint

Debug.Print Hex$(px(7 * 16 + 7))      ' FF2060C0
Debug.Print px(13 * 16 + 9) <> &HFFFFFFFF    ' True
```

The circle is drawn as it is, and a soft shadow at half opacity shows below and to the right of it.

### MakeDropShadowOnly, MakeDropShadowOnlyInput
{: .no_toc }

Makes a filter that draws the shadow of its image as [**MakeDropShadow**](#makedropshadow-makedropshadowinput) does, without the image itself.

Syntax: *filter*.**MakeDropShadowOnly** *dx*, *dy*, *sigmaX*, *sigmaY*, *color*\
*filter*.**MakeDropShadowOnlyInput** *dx*, *dy*, *sigmaX*, *sigmaY*, *color*, *inputEffect*

The arguments are those of **MakeDropShadow**. The shadow alone can be combined with other filters by [**MakeMerge**](#makemerge) or [**MakeBlend**](#makeblend), for example to draw it over the image or with another blend mode.

### MakeErode, MakeErodeInput
{: .no_toc }

Makes a filter that gives each pixel of its image the smallest value of each of its red, green, blue and alpha within a distance across and down. Shapes get thinner, and a shape thinner than twice the distance disappears.

Syntax: *filter*.**MakeErode** *radiusX*, *radiusY*\
*filter*.**MakeErodeInput** *radiusX*, *radiusY*, *inputEffect*

*radiusX*
: *required* A **Single**: how far to each side across, in the units of the canvas. A value below 0 raises run-time error 5.

*radiusY*
: *required* A **Single**: how far to each side down. A value below 0 raises run-time error 5.

*inputEffect*
: *required* In **MakeErodeInput**. The **SkImageFilter** whose image is eroded.

```tb check_build check_run
Dim px(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 64, 16, 1, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
Dim paint As SkPaint
paint.Color = &HFFFF0000
Dim r As SkRect
r.SetLTRB 4, 0, 10, 1
Dim f As SkImageFilter
Dim i As Long, s As String

f.MakeDilate 1, 0
paint.SetImageFilter f
canvas.Clear &HFFFFFFFF
canvas.DrawRect r, paint
s = ""
For i = 0 To 15
    s = s & IIf(px(i) = &HFFFF0000, "R", IIf(px(i) = &HFFFFFFFF, ".", "+"))
Next
Debug.Print s    ' ...RRRRRRRR.....

f.MakeErode 1, 0
paint.SetImageFilter f
canvas.Clear &HFFFFFFFF
canvas.DrawRect r, paint
s = ""
For i = 0 To 15
    s = s & IIf(px(i) = &HFFFF0000, "R", IIf(px(i) = &HFFFFFFFF, ".", "+"))
Next
Debug.Print s    ' .....RRRR.......
```

The red rectangle is 6 pixels wide. Dilated by 1, it is 8 wide; eroded by 1, it is 4.

### MakeMatrixTransform, MakeMatrixTransformInput
{: .no_toc }

Makes a filter that moves, scales or turns its image with a matrix. The matrix applies in the canvas's coordinates, before the canvas's own matrix.

Syntax: *imageFilter*.**MakeMatrixTransform** *matrix* [, *filter* ]\
*imageFilter*.**MakeMatrixTransformInput** *matrix*, *inputEffect* [, *filter* ]

*matrix*
: *required* The [**SkMatrix**](SkMatrix) applied to the image.

*filter*
: *optional* An [**SkFilterMode**](Enumerations/SkFilterMode): how the pixels of the image are read when it is drawn at another size or angle. **SkFilterMode.Linear** if omitted, which mixes neighbouring pixels.

*inputEffect*
: *required* In **MakeMatrixTransformInput**. The **SkImageFilter** whose image is transformed.

### MakeMerge
{: .no_toc }

Makes a filter that draws the image of one filter, then the image of another over it.

Syntax: *filter*.**MakeMerge** *background*, *foreground*

*background*
: *required* The **SkImageFilter** whose image is drawn first. One that holds no filter stands for the source.

*foreground*
: *required* The **SkImageFilter** whose image is drawn over it. One that holds no filter stands for the source.

**MakeMerge** is [**MakeBlend**](#makeblend) with **SkBlendMode.SrcOver**. To merge more than two images, merge the result with another.

```tb check_build check_run
Dim px(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 64, 16, 1, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim moved As SkImageFilter, source As SkImageFilter, both As SkImageFilter
moved.MakeOffset 6, 0
both.MakeMerge moved, source

Dim paint As SkPaint
paint.Color = &HFFFF0000
paint.SetImageFilter both
Dim r As SkRect
r.SetLTRB 2, 0, 4, 1
canvas.DrawRect r, paint

Dim i As Long, s As String
For i = 0 To 15
    s = s & IIf(px(i) = &HFFFF0000, "R", IIf(px(i) = &HFF0000FF, "B", IIf(px(i) = &HFFFFFFFF, ".", "+")))
Next
Debug.Print s    ' ..RR....RR......
```

*source* holds no filter, and stands for the drawing as it is: the rectangle is drawn where it is, and again 6 pixels to the right.

### MakeOffset, MakeOffsetInput
{: .no_toc }

Makes a filter that moves its image.

Syntax: *filter*.**MakeOffset** *dx*, *dy*\
*filter*.**MakeOffsetInput** *dx*, *dy*, *inputEffect*

*dx*, *dy*
: *required* Two **Single** values: how far the image is moved, across and down, in the units of the canvas.

*inputEffect*
: *required* In **MakeOffsetInput**. The **SkImageFilter** whose image is moved.

## See Also

- [SkPaint](SkPaint) type
- [SkColorFilter](SkColorFilter) type
- [SkMaskFilter](SkMaskFilter) type -- a blur of the edges of shapes
- [SkBlendMode](Enumerations/SkBlendMode) enumeration
