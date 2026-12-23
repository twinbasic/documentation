---
title: SkMaskFilter
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkMaskFilter
attribution: skia
---

# SkMaskFilter type
{: .no_toc }

An **SkMaskFilter** changes the *coverage* of a shape before it is drawn: how much of each pixel the shape covers, and so how much of the paint's colour the pixel gets. The package's mask filter is a blur, which makes the edges of shapes soft.

![A rounded square drawn with a blur of each SkBlurStyle: Normal, Solid, Outer and Inner](Images/Blur-Style.png){:width="400" height="110"}

[**SetMaskFilter**](SkPaint#setmaskfilter) gives a mask filter to an [**SkPaint**](SkPaint). It changes the shape alone, so the colour of each pixel still comes from the paint and its shader. An [**SkImageFilter**](SkImageFilter) made with [**MakeBlur**](SkImageFilter#makeblur-makeblurinput) blurs the drawn result instead, colours and all.

```tb check_build check_run
Dim px(0 To 255) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 1024, 16, 16, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim blur As SkMaskFilter
blur.MakeBlur SkBlurStyle.Normal, 1
Dim paint As SkPaint
paint.Color = &HFF000000
paint.SetMaskFilter blur
Dim r As SkRect
r.SetLTRB 4, 4, 12, 12
canvas.DrawRect r, paint

Dim i As Long, s As String
For i = 0 To 15
    s = s & Hex$(px(8 * 16 + i) And &HFF&) & " "
Next
Debug.Print s    ' FF FF FF AA 55 0 0 0 0 0 0 55 AA FF FF FF
```

The sample prints the blue of each pixel across the middle of a black square on white: 255 is white, and 0 black. The blur makes the pixel just outside each edge partly black, and the one just inside partly white.

A new **SkMaskFilter** holds no filter. [**MakeBlur**](#makeblur) makes one in the variable, in place of the one it held. A filter cannot change once it is made: a copy made with [**CopyFrom**](#copyfrom) shares it, and so does a paint that it is given to. The [conventions](./#conventions) of the package say more.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the variable hold the filter of another, which the two then share.

Syntax: *filter*.**CopyFrom** *source*

*source*
: *required* The **SkMaskFilter** to copy. One that holds no filter empties the variable.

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

### MakeBlur
{: .no_toc }

Makes a filter that blurs the coverage of each shape with a Gaussian blur.

Syntax: *filter*.**MakeBlur** *style*, *sigma* [, *respectCTM* ]

*style*
: *required* An [**SkBlurStyle**](Enumerations/SkBlurStyle): whether the blur is drawn inside the shape, outside it, or both. A value that is not one of its members raises run-time error 5.

*sigma*
: *required* A **Single**: the standard deviation of the Gaussian blur, in pixels or in the units of the canvas. A *sigma* of 0 or less raises run-time error 5, and leaves the variable as it was.

*respectCTM*
: *optional* A **Boolean**. **True**, the default, measures *sigma* in the units of the canvas, so that the canvas's matrix scales the blur with the shape. **False** measures it in pixels, whatever the matrix.

```tb check_build check_run
Dim px(0 To 255) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 1024, 16, 16, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Scale 2, 2

Dim blur As SkMaskFilter
blur.MakeBlur SkBlurStyle.Normal, 1, False
Dim paint As SkPaint
paint.Color = &HFF000000
paint.SetMaskFilter blur
Dim r As SkRect
r.SetLTRB 2, 2, 6, 6
canvas.Clear &HFFFFFFFF
canvas.DrawRect r, paint

Dim i As Long, s As String
For i = 0 To 15
    s = s & Hex$(px(8 * 16 + i) And &HFF&) & " "
Next
Debug.Print s    ' FF FF FF AA 55 0 0 0 0 0 0 55 AA FF FF FF
```

The canvas draws at twice the size, and the blur of a *sigma* of 1 is still one pixel, as in the first sample. With *respectCTM* **True** it would be two.

## See Also

- [SkPaint](SkPaint) type
- [SkBlurStyle](Enumerations/SkBlurStyle) enumeration
- [SkImageFilter](SkImageFilter) type -- **MakeBlur**, a blur of the drawn result
