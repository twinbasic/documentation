---
title: tbSkiaPackage Package
parent: Experimental Packages
has_toc: false
indexed_from: 0.0.2.0
permalink: /tB/Packages/Contributed/tbSkiaPackage/
attribution: skia
---

# tbSkiaPackage Package
{: .no_toc }

**Author:** WaynePhillipsEA. **Version:** 0.0.2.0.

The **tbSkiaPackage** contributed package is a twinBASIC interface to Skia, the 2D graphics library of Google Chrome, Android and Flutter: shapes, paths, text, images and effects, drawn with antialiasing into pixels in memory.

The package holds a build of Skia that draws in memory only, on the processor, linked into the program, so a program built with it needs no Skia DLL. Its fonts are the fonts installed in Windows. Its types follow the C++ classes of Skia, with the same names: an [**SkSurface**](SkSurface) holds the pixels, its [**SkCanvas**](SkCanvas) draws on them, and an [**SkPaint**](SkPaint) says how. Much of the text of these pages is adapted from Skia's own documentation; the [Skia License](Skia-License) page says from where. The package is published under Skia's BSD-3-Clause licence.

The package needs twinBASIC BETA 1064 or newer, and builds for 64-bit Windows only: a project that uses it is built with the **win64** target.

The package is listed under [Experimental Packages](../../Experimental/): version 0.0.2.0 is its first published version, and a program meets the defects that [Conventions](#conventions) states, each with its way round. [Tutorial: Drawing a Card](Tutorial) draws a picture with it, one step at a time.

```tb check_build check_run
Dim px(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 64, 4, 4, 16
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF
Dim paint As SkPaint
paint.Color = &HFF0080FF
Dim r As SkRect
r.SetLTRB 0, 0, 2, 2
canvas.DrawRect r, paint
Debug.Print Hex$(px(0))     ' FF0080FF
Debug.Print Hex$(px(15))    ' FFFFFFFF
```

* TOC
{:toc}

## Getting started

### Drawing

Drawing takes three steps: a surface to draw on, its canvas, and a paint for each drawing call.

An [**SkSurface**](SkSurface) holds the pixels. [**MakeRasterN32Premul**](SkSurface#makerastern32premul) gives it pixels of its own, and [**WrapPixels**](SkSurface#wrappixels) draws into memory the program owns, as the sample above does with an array. [**GetCanvas**](SkSurface#getcanvas) gives the [**SkCanvas**](SkCanvas) that draws on it. Each drawing method of the canvas takes an [**SkPaint**](SkPaint): its colour, whether it fills or strokes, and its effects.

The geometry is in **Single** coordinates, with 0, 0 at the top-left corner of the surface and *y* growing downwards. A coordinate names the corner of a pixel, not its centre: the rectangle from 0, 0 to 2, 2 above covers four pixels exactly. [**SkRect**](SkRect), [**SkPoint**](SkPoint) and [**SkPath**](SkPath) describe shapes, and [**SkMatrix**](SkMatrix) moves, scales and turns them.

### Saving a picture

[**MakeImageSnapshot**](SkSurface#makeimagesnapshot) copies what the surface holds into an [**SkImage**](SkImage), which [**SkPngEncoder**](SkPngEncoder) and [**SkJpegEncoder**](SkJpegEncoder) encode into an [**SkData**](SkData), a block of bytes that can be saved to a file:

```tb check_build check_run
Dim surface As SkSurface
surface.MakeRasterN32Premul 200, 100
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim paint As SkPaint
paint.AntiAlias = True
paint.Color = &HFF2060C0
canvas.DrawCircle 100, 50, 40, paint

Dim image As SkImage
surface.MakeImageSnapshot image
Dim png As SkData
SkPngEncoder.Encode image, png
png.SaveToFile Environ$("TEMP") & "\circle.png"
Debug.Print png.Size() > 0    ' True
```

[**SkImages**](SkImages) and [**SkCodec**](SkCodec) read pictures back from encoded bytes, and [**SkData**](SkData)'s [**MakeFromFileName**](SkData#makefromfilename) reads the bytes of a file.

### Showing the pixels in a window

[**SkPresent**](SkHelper#skpresent) copies the pixels of a surface to a device context, such as the **hDC** of a form or of a picture box:

```tb check_build
Sub PaintCircle(ByVal hDC As LongPtr, ByVal width As Long, ByVal height As Long)
    Dim surface As SkSurface
    surface.MakeRasterN32Premul width, height
    Dim canvas As SkCanvas
    surface.GetCanvas canvas
    canvas.Clear &HFFFFFFFF
    Dim paint As SkPaint
    paint.AntiAlias = True
    paint.Color = &HFFC02020
    canvas.DrawCircle width / 2, height / 2, height / 3, paint
    SkPresent surface, hDC
End Sub
```

A form calls it from its **Paint** event, with its own **hDC** and its size in pixels.

### Text

An [**SkFont**](SkFont) is a typeface at a size. [**SkFontMgr**](SkFontMgr) finds an installed typeface by its family name, and [**DrawString**](SkCanvas#drawstring) draws a line of text with a font and a paint. For text with more than one style, wrapped into lines and aligned, an [**SkParagraphBuilder**](SkParagraphBuilder) makes an [**SkParagraph**](SkParagraph).

## Conventions

These hold for every type of the package.

### The types are UDTs

Every type of the package is a user-defined type (UDT) with methods, not a class. A variable of one is declared with **Dim** and used at once, with no **New** and no **Set**. A type that holds an object of Skia, such as an [**SkPath**](SkPath) or an [**SkImage**](SkImage), makes it when a method first needs it, or when one of its **Make** methods is called:

```tb check_build
Dim path As SkPath
path.MoveTo 10, 10
path.LineTo 90, 10
path.LineTo 50, 80
path.Close
```

A method gives an object as a result by filling a variable passed to it, not by returning it: `surface.GetCanvas canvas`, `surface.MakeImageSnapshot image`. **Make** methods make the object in the variable they are called on, in place of what it held: `shader.MakeColor &HFF00FF00`.

The types that hold only numbers, such as [**SkRect**](SkRect), [**SkPoint**](SkPoint), [**SkMatrix**](SkMatrix) and [**SkImageInfo**](SkImageInfo), are plain values, with their numbers as fields.

<!-- test: bug udt-array-element-initialize-not-run -->
> [!WARNING] BETA 1064
> An element of an array, and a member of another UDT, do not get the values that a new variable of their type is given: every field is 0 or empty. An [**SkPaint**](SkPaint) element is then transparent, an [**SkFont**](SkFont) has a size of 0, and an [**SkTextStyle**](SkTextStyle) or [**SkParagraphStyle**](SkParagraphStyle) draws transparent text, with no error. Declare a variable of a type that has defaults on its own, not as an element of an array or a member of another UDT.

<!-- test: bug udt-array-element-method-call-crash -->
> [!WARNING] BETA 1064
> Calling a method of an element of an array of one of the package's types, as in `pts(0).SetXY 1, 2`, ends the program or never returns. Set the element's fields, as in `pts(0).X = 1`, or copy the element into a variable and call the method of the variable. Arrays of [**SkPoint**](SkPoint) are taken by **DrawPoints**, **SetRectRadii**, the gradients of [**SkShader**](SkShader) and [**SkVertices**](SkVertices).

### Copies and lifetime

<!-- test: OwnershipTests.Path_CopyFrom_CopiesThePath, OwnershipTests.Image_Assignment_SharesTheImage, OwnershipTests.Paint_Assignment_SharesTheShaderAndCopiesTheFields, OwnershipTests.Canvas_KeepsItsSurfaceAfterTheSurfaceIsDisposed -->
A type that holds an object of Skia releases it when the variable goes out of scope, or when its **Dispose** method is called ([**Reset**](SkPaint#reset) on an [**SkPaint**](SkPaint), which holds its effects). Its **CopyFrom** method makes it a copy of another variable of its type. What a copy holds follows Skia:

- A type whose object can be changed holds a copy of it of its own: [**SkPath**](SkPath), [**SkPathIter**](SkPathIter), [**SkPathMeasure**](SkPathMeasure) and [**SkParagraphBuilder**](SkParagraphBuilder). A change to the copy leaves the first unchanged.
- Every other such type shares one object with the variable it was copied from: an image, a shader or another effect, a typeface, a picture, encoded data. These objects cannot change once made, so sharing them is safe, and the object lasts until no variable holds it.
- An [**SkSurface**](SkSurface), its [**SkCanvas**](SkCanvas), an [**SkBitmap**](SkBitmap), an [**SkPictureRecorder**](SkPictureRecorder) and an [**SkParagraph**](SkParagraph) share one object with their copies too, and they can change it: what one draws, records or lays out, the others see. A canvas keeps its surface alive, even when the surface's variable is disposed.
<!-- /test -->

<!-- test: OwnershipTests.Path_Assignment_CopiesThePath -->
> [!WARNING] 0.0.2.0, BETA 1064
> `b = a` on an [**SkPath**](SkPath) that holds a point never returns. Copy with **CopyFrom**, as `b.CopyFrom a`, for every type that has one. The package's own source says the same. The plain value types, which have no **CopyFrom**, are copied with `=`.

<!-- test: OwnershipTests.Path_PassedByVal_LeavesTheCallersPathUnchanged, OwnershipTests.Path_PassedByRef_IsChangedByTheProcedure -->
> [!NOTE] BETA 1064
> Pass a variable of the package's types **ByRef**, as every member of the package takes them. A **ByVal** argument of a UDT is a copy of its fields only, made without **CopyFrom**, so a procedure that changes a path passed **ByVal** changes the caller's path.

### Colours and pixels

A colour is a **Long**, written `&HAARRGGBB`: alpha, red, green and blue, 8 bits each, not premultiplied. `&HFF0000FF` is opaque blue and `&H80000000` is black at half opacity. [**SkColor4f**](SkColor4f) holds a colour as four **Single** values from 0 to 1.

<!-- test: PixelTests.Clear_OpaqueColour_IsStoredAsTheColour, PixelTests.Clear_HalfTransparentWhite_IsStoredPremultiplied -->
The pixels of a surface are 32 bits each, blue, green, red and alpha in that order of bytes, with the colour premultiplied by the alpha ([**SkColorType.BGRA8888**](Enumerations/SkColorType#BGRA8888), [**SkAlphaType.Premul**](Enumerations/SkAlphaType#Premul)). Read as a **Long**, an opaque pixel is the colour that drew it, as in the samples above. A pixel that is not opaque is not: half-transparent white is `&H80808080`, not `&H80FFFFFF`.
<!-- /test -->

<!-- test: OwnershipTests.Surface_TooLarge_Raises5, PixelTests.MakeRaster_At64MB_IsMade, PixelTests.MakeRaster_Over64MB_Raises5 -->
A surface is at most 16383 pixels wide and 16383 high, and holds at most 64 MB of pixels: 16 million pixels, such as 4096 by 4096. A larger one raises run-time error 5.
<!-- /test -->

### Failures

<!-- test: OwnershipTests.Canvas_NotMade_Raises5, OwnershipTests.Surface_TooLarge_Raises5 -->
A method that fails raises run-time error 5, *Invalid procedure call or argument*, whose **Source** is `"Skia"` and whose **Description** says what failed. So does a method of a variable that holds no object when it needs one, such as an [**SkCanvas**](SkCanvas) that no surface gave. Two failures are raised otherwise: a dynamic array argument that was never dimensioned raises run-time error 9, *Subscript out of range*, and [**SkPresent**](SkHelper#skpresent) raises its error with the **Source** `"SkPresent"`.
<!-- /test -->

Some methods have a **Try** form, which returns a result in place of raising an error. Those that read or write encoded data, such as [**TryEncodePng**](SkData#tryencodepng), return an HRESULT, a **Long** that is `0` when they succeed; the others return **True** or **False**. [**CheckCodecResult**](Skia#checkcodecresult) raises the error that the method without **Try** raises for an HRESULT.

### Threads

The objects of the package are used from one thread. Two threads that draw at the same time each need surfaces, paints and other objects of their own.

### Handles

Each type that holds an object of Skia keeps its address in a public field, and many of them have a **Handle** method that returns it. Some types keep their settings in public fields too, such as an [**SkFont**](SkFont)'s size. Every such field has a name that starts with `m`. They exist for the package's own use: set a type's values through its methods. A program that copies an address into another variable, or changes such a field, can make two variables release one object, or skip a check that the method makes.

## Types

### Drawing

- [SkSurface](SkSurface) -- the pixels that a canvas draws on
- [SkCanvas](SkCanvas) -- draws shapes, text and images, through a matrix and a clip
- [SkPaint](SkPaint) -- the colour, style and effects of a drawing call
- [SkSurfaceProps](SkSurfaceProps) -- how a surface draws text: the pixel geometry, contrast and gamma
- [SkPicture](SkPicture) -- a recorded series of drawing calls, which can be drawn again
- [SkPictureRecorder](SkPictureRecorder) -- records drawing calls into an **SkPicture**
- [SkVertices](SkVertices) -- triangles, with colours and texture coordinates at their corners

### Geometry

- [SkPoint](SkPoint) -- a point or a vector, in **Single** coordinates
- [SkRect](SkRect) -- a rectangle, in **Single** coordinates
- [SkIRect](SkIRect) -- a rectangle, in **Long** coordinates
- [SkRRect](SkRRect) -- a rectangle with rounded corners
- [SkMatrix](SkMatrix) -- a 3 by 3 transformation of coordinates
- [SkPath](SkPath) -- lines, curves and shapes, open or closed
- [SkPathIter](SkPathIter) -- goes through the segments of a path
- [SkPathMeasure](SkPathMeasure) -- the length of a path, and the point and direction at a distance along it

### Effects

- [SkShader](SkShader) -- the colour of each pixel: a gradient, an image, a solid colour, or a blend of two shaders
- [SkColorFilter](SkColorFilter) -- changes the colours of a drawing
- [SkImageFilter](SkImageFilter) -- changes a drawing as an image: blur, drop shadow, offset, morphology
- [SkMaskFilter](SkMaskFilter) -- changes the coverage of a shape: a blur of its edges
- [SkPathEffect](SkPathEffect) -- changes a shape before it is drawn: dashes, rounded corners, a random outline

### Images and pixels

- [SkImageInfo](SkImageInfo) -- the size, colour type and alpha type of pixels
- [SkPixmap](SkPixmap) -- pixels in memory, described by an **SkImageInfo**
- [SkBitmap](SkBitmap) -- pixels that a program sets and reads, and draws through an **SkImage**
- [SkImage](SkImage) -- pixels that cannot change, which can be drawn
- [SkColor4f](SkColor4f) -- a colour as four **Single** values
- [SkSamplingOptions](SkSamplingOptions) -- how an image is read when it is drawn at another size
- [SkCubicResampler](SkCubicResampler) -- the two numbers of a cubic resampling
- [SkData](SkData) -- a block of bytes: a file, or an encoded image
- [SkCodec](SkCodec) -- decodes an image file, frame by frame
- [SkCodecFrameInfo](SkCodecFrameInfo) -- the size and orientation of a frame of an **SkCodec**
- [SkJpegEncoderOptions](SkJpegEncoderOptions) -- the quality and background of a JPEG

### Text

- [SkFontMgr](SkFontMgr) -- the font families installed in Windows
- [SkTypeface](SkTypeface) -- a typeface: a family in a weight, width and slant
- [SkFontStyle](SkFontStyle) -- a weight, width and slant
- [SkFont](SkFont) -- a typeface at a size, with how it is drawn
- [SkFontMetrics](SkFontMetrics) -- the distances that a font gives for laying out lines
- [SkTextBlob](SkTextBlob) -- shaped text, ready to be drawn
- [SkShaper](SkShaper) -- shapes a string into an **SkTextBlob**
- [SkShapedTextMetrics](SkShapedTextMetrics) -- the advance, ascent and descent of shaped text
- [SkTextRunStats](SkTextRunStats) -- how shaped text or a paragraph was split into runs, and the glyphs it lacked
- [SkParagraphBuilder](SkParagraphBuilder) -- builds a paragraph from text in several styles
- [SkParagraphStyle](SkParagraphStyle) -- the alignment, direction, line limit and ellipsis of a paragraph
- [SkTextStyle](SkTextStyle) -- the font, size, colour and decoration of a part of a paragraph
- [SkParagraph](SkParagraph) -- text laid out in lines, with positions to measure and hit-test
- [SkParagraphMetrics](SkParagraphMetrics) -- the size and line count of a laid-out paragraph
- [SkLineMetrics](SkLineMetrics) -- the measurements of one line of a paragraph
- [SkTextBox](SkTextBox) -- a rectangle that a range of a paragraph's text covers
- [SkPositionWithAffinity](SkPositionWithAffinity) -- a position in a paragraph's text, and its side
- [SkCaretMetrics](SkCaretMetrics) -- where a caret is drawn in a paragraph
- [SkRichTextStats](SkRichTextStats) -- the style runs and decorations of a paragraph

## Modules

- [Skia](Skia) -- the version of the native library, and the error of an HRESULT
- [SkHelper](SkHelper) -- **SkPresent**, which copies a surface to a device context
- [SkImages](SkImages) -- images decoded from encoded bytes, or copied from pixels
- [SkPngEncoder](SkPngEncoder) -- encodes an image as PNG
- [SkJpegEncoder](SkJpegEncoder) -- encodes an image as JPEG

The [enumerations](Enumerations/) are listed on a page of their own.

## See Also

- [Tutorial: Drawing a Card](Tutorial) -- a picture with a gradient, a path and text, saved as a PNG file
- [GdiPlus](../GdiPlus/) package -- drawing with Windows GDI+, in 32-bit and 64-bit programs
- [Skia License](Skia-License) -- the licence of the text adapted from Skia's documentation
- [skia.org](https://skia.org) -- Skia's own documentation, for C++

## Test cases

The notes and warnings of this section are checked by the test cases in [tbSkiaPackage-tests.twinproj](tbSkiaPackage-tests.twinproj), a twinBASIC project. It uses tbSkiaPackage as a [linked package](../../../../Features/Packages/Linked#manual-management): put the package's `.twinpack` in `%APPDATA%\twinBASIC\packages`, then run the project as a 64-bit program, and each case prints whether it passes.
