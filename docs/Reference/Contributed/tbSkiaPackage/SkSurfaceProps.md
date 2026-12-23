---
title: SkSurfaceProps
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkSurfaceProps
attribution: skia
---

# SkSurfaceProps type
{: .no_toc }

An **SkSurfaceProps** holds the properties of an [**SkSurface**](SkSurface) that affect how it draws text: the arrangement of the stripes of the screen's pixels, for subpixel antialiasing, and the contrast and gamma with which the edges of glyphs are blended.

```tb check_build check_run
Dim props As SkSurfaceProps
props.SetPixelGeometry SkPixelGeometry.RGB_H
props.SetTextContrast 0.5

Dim surface As SkSurface
Dim info As SkImageInfo
info.MakeN32Premul 100, 40
surface.MakeRasterWithProps info, props

Dim back As SkSurfaceProps
surface.GetProps back
Debug.Print back.GetPixelGeometry()    ' 1
Debug.Print back.GetTextContrast()     ' 0.5
Debug.Print back.GetTextGamma()        ' 1
```

A new **SkSurfaceProps** has a pixel geometry of [**SkPixelGeometry.Unknown**](Enumerations/SkPixelGeometry#Unknown), a text contrast of `0` and a text gamma of `1`. A surface made without one has the same properties.

An **SkSurfaceProps** holds only values, and no object of Skia: a surface takes a copy of them, so a change made to the **SkSurfaceProps** later does not change the surface. Give the surface the changed values with [**SetProps**](SkSurface#setprops). Assignment, `b = a`, copies the values. The values are kept in public fields whose names start with `m`, for the package's own use: set them with the **Set** methods, which check them ([handles](./#handles)).

These methods use it:

- [**MakeRasterWithProps**](SkSurface#makerasterwithprops) and [**WrapPixelsWithProps**](SkSurface#wrappixelswithprops) of **SkSurface** make a surface with these properties.
- [**SetProps**](SkSurface#setprops) and [**GetProps**](SkSurface#getprops) of **SkSurface** change and read the properties of a surface.

* TOC
{:toc}

## Methods

### GetPixelGeometry
{: .no_toc }

Returns the pixel geometry. [**SkPixelGeometry**](Enumerations/SkPixelGeometry).

Syntax: *props*.**GetPixelGeometry()** **As SkPixelGeometry**

### GetTextContrast
{: .no_toc }

Returns the text contrast. **Single**.

Syntax: *props*.**GetTextContrast()** **As Single**

### GetTextGamma
{: .no_toc }

Returns the text gamma. **Single**.

Syntax: *props*.**GetTextGamma()** **As Single**

### SetPixelGeometry
{: .no_toc }

Sets how the red, green and blue stripes of each pixel of the screen are arranged. Text drawn with subpixel antialiasing uses them, on a surface with a geometry of **RGB_H** or **BGR_H**; with any other, it is drawn in grayscale.

Syntax: *props*.**SetPixelGeometry** *geometryValue*

*geometryValue*
: *required* An [**SkPixelGeometry**](Enumerations/SkPixelGeometry). A value that is not one of its members raises run-time error 5.

### SetTextContrast
{: .no_toc }

Sets the contrast with which the coverage of the edges of glyphs is blended, when text is drawn from masks made for the surface.

Syntax: *props*.**SetTextContrast** *contrastValue*

*contrastValue*
: *required* A **Single** from 0 to 1. Another value raises run-time error 5.

### SetTextGamma
{: .no_toc }

Sets the gamma with which the coverage of the edges of glyphs is blended, when text is drawn from masks made for the surface. It applies to the coverage of the glyphs, not to the colours.

Syntax: *props*.**SetTextGamma** *gammaValue*

*gammaValue*
: *required* A **Single** from 0 up to, but not including, 4. Another value raises run-time error 5.

## See Also

- [SkSurface](SkSurface) type
- [SkPixelGeometry](Enumerations/SkPixelGeometry) enumeration
- [SkTextRasterMode](Enumerations/SkTextRasterMode) enumeration
