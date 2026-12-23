---
title: SkSamplingOptions
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkSamplingOptions
attribution: skia
---

# SkSamplingOptions type
{: .no_toc }

An **SkSamplingOptions** says how the pixels of an image are read when the image is drawn at another size or position than its own pixels: the nearest pixel, a blend of the four nearest, or a cubic filter over more of them. The **DrawImage** methods of [**SkCanvas**](SkCanvas) and the image shaders of [**SkImage**](SkImage) take one.

```tb check_build check_run
Dim px(0 To 1) As Long
px(0) = &HFFFF0000: px(1) = &HFF00FF00
Dim info As SkImageInfo
info.MakeN32Premul 2, 1
Dim pm As SkPixmap
pm.Reset info, VarPtr(px(0)), 8, 8
Dim image As SkImage
image.MakeFromPixmap pm

Dim out(0 To 3) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(out(0)), 16, 4, 1, 16
Dim canvas As SkCanvas
surface.GetCanvas canvas
Dim paint As SkPaint
Dim dst As SkRect
dst.SetLTRB 0, 0, 4, 1

Dim sampling As SkSamplingOptions
canvas.DrawImageRectFull image, dst, sampling, paint
Debug.Print Hex$(out(1))    ' FFFF0000

sampling.SetFilter SkFilterMode.Linear
canvas.DrawImageRectFull image, dst, sampling, paint
Debug.Print Hex$(out(1))    ' FFBF4000
```

Drawn twice its width, the image of a red and a green pixel gives a pixel of the surface that lies a quarter of the way from the centre of the red pixel to the centre of the green one. **Nearest** gives it the red; **Linear** blends three parts red with one part green.

A new **SkSamplingOptions** reads the nearest pixel, with no mipmaps and no cubic filter: [**SkFilterMode.Nearest**](Enumerations/SkFilterMode#Nearest) and [**SkMipmapMode.NoMipmaps**](Enumerations/SkMipmapMode#NoMipmaps). An **SkSamplingOptions** holds only numbers, so `b = a` copies it.

* TOC
{:toc}

## Fields

### CubicB, CubicC
{: .no_toc }

The two numbers of the cubic filter, used when [**UseCubic**](#usecubic) is **True**. **Single**. [**SkCubicResampler**](SkCubicResampler) says what they do.

### Filter
{: .no_toc }

How a pixel is read between the pixels of the image. [**SkFilterMode**](Enumerations/SkFilterMode). **Nearest** in a new **SkSamplingOptions**.

### Mipmap
{: .no_toc }

Whether smaller copies of the image are read from when it is drawn smaller than its size. [**SkMipmapMode**](Enumerations/SkMipmapMode). **NoMipmaps** in a new **SkSamplingOptions**.

### UseCubic
{: .no_toc }

Whether the image is read with the cubic filter of [**CubicB**](#cubicb-cubicc) and **CubicC**. **Boolean**. **False** in a new **SkSamplingOptions**.

## Methods

### SetCatmullRom
{: .no_toc }

Sets the cubic filter of Catmull and Rom: [**UseCubic**](#usecubic) **True**, **CubicB** `0` and **CubicC** `0.5`. It sets [**Filter**](#filter) to **Nearest** and [**Mipmap**](#mipmap) to **NoMipmaps**.

Syntax: *sampling*.**SetCatmullRom**

### SetCubic
{: .no_toc }

Sets a cubic filter from the two numbers of an [**SkCubicResampler**](SkCubicResampler): [**UseCubic**](#usecubic) **True**, and **CubicB** and **CubicC** from its **B** and **C**. It sets [**Filter**](#filter) to **Nearest** and [**Mipmap**](#mipmap) to **NoMipmaps**.

Syntax: *sampling*.**SetCubic** *resampler*

*resampler*
: *required* The **SkCubicResampler** to take the numbers from.

### SetFilter
{: .no_toc }

Sets [**Filter**](#filter) and [**Mipmap**](#mipmap), with no cubic filter: [**UseCubic**](#usecubic) **False**, and **CubicB** and **CubicC** `0`.

Syntax: *sampling*.**SetFilter** *filter* [, *mipmap* ]

*filter*
: *required* An [**SkFilterMode**](Enumerations/SkFilterMode).

*mipmap*
: *optional* An [**SkMipmapMode**](Enumerations/SkMipmapMode). **NoMipmaps** by default.

### SetMitchell
{: .no_toc }

Sets the cubic filter of Mitchell and Netravali: [**UseCubic**](#usecubic) **True**, and **CubicB** and **CubicC** `1/3` each. It sets [**Filter**](#filter) to **Nearest** and [**Mipmap**](#mipmap) to **NoMipmaps**.

Syntax: *sampling*.**SetMitchell**

## See Also

- [SkCubicResampler](SkCubicResampler) type
- [SkImage](SkImage) type
- [SkCanvas](SkCanvas) type
- [SkFilterMode](Enumerations/SkFilterMode) enumeration
- [SkMipmapMode](Enumerations/SkMipmapMode) enumeration
