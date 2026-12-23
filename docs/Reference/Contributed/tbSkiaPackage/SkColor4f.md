---
title: SkColor4f
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkColor4f
attribution: skia
---

# SkColor4f type
{: .no_toc }

An **SkColor4f** holds a colour as four **Single** values: red, green, blue and alpha, each from 0 to 1, and not premultiplied. It is the form of a colour that [**SetColor4f**](SkPaint#setcolor4f) and [**GetColor4f**](SkPaint#getcolor4f) of [**SkPaint**](SkPaint), [**DrawColor4f**](SkCanvas#drawcolor4f) of [**SkCanvas**](SkCanvas), [**MakeColor4f**](SkShader#makecolor-makecolor4f) of [**SkShader**](SkShader) and [**SetColor4f**](SkTextStyle#setcolor4f) of [**SkTextStyle**](SkTextStyle) take.

```tb check_build check_run
Dim c As SkColor4f
c.SetFromColor &H80FF4000
Debug.Print c.R    ' 1
Debug.Print c.A    ' 0.5019608
c.SetRGBA 0.5, 0, 1, 0.25
Debug.Print Hex$(c.ToSkColor())    ' 408000FF
```

A new **SkColor4f** is `0` in all four values: transparent black. An **SkColor4f** holds only numbers, so `b = a` copies it.

* TOC
{:toc}

## Fields

### A
{: .no_toc }

The alpha, from 0, transparent, to 1, opaque. **Single**.

### B
{: .no_toc }

The blue, from 0 to 1. **Single**.

### G
{: .no_toc }

The green, from 0 to 1. **Single**.

### R
{: .no_toc }

The red, from 0 to 1. **Single**.

## Methods

### SetFromColor
{: .no_toc }

Sets the four values from a **Long** colour. Each part of 8 bits, from 0 to 255, becomes a value from 0 to 1.

Syntax: *value*.**SetFromColor** *color*

*color*
: *required* A **Long**, `&HAARRGGBB`.

### SetRGBA
{: .no_toc }

Sets the four values.

Syntax: *value*.**SetRGBA** *red*, *green*, *blue*, *alpha*

*red*, *green*, *blue*, *alpha*
: *required* Each a **Single**, from 0 to 1. The values are stored as given.

### ToSkColor
{: .no_toc }

Returns the **Long** colour, `&HAARRGGBB`, closest to the four values. **Long**.

Syntax: *value*.**ToSkColor()** **As Long**

Each value is rounded to the nearest of 256 steps; a value below 0 gives 0, and one above 1 gives 255.

## See Also

- [SkPaint](SkPaint) type
- [SkCanvas](SkCanvas) type
