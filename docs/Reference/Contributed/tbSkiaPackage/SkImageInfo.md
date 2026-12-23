---
title: SkImageInfo
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkImageInfo
attribution: skia
---

# SkImageInfo type
{: .no_toc }

An **SkImageInfo** describes pixels in memory: their width and height, and how each pixel is stored, by its [**SkColorType**](Enumerations/SkColorType) and its [**SkAlphaType**](Enumerations/SkAlphaType). It holds no pixels itself.

An [**SkPixmap**](SkPixmap) pairs an **SkImageInfo** with the address of pixels. [**SkSurface**](SkSurface), [**SkBitmap**](SkBitmap) and [**SkImage**](SkImage) each fill one with the size of their pixels, through their **GetImageInfo** methods.

```tb check_build check_run
Dim info As SkImageInfo
info.MakeN32Premul 10, 3
Debug.Print info.BytesPerPixel()        ' 4
Debug.Print info.MinRowBytes()          ' 40
Debug.Print info.ComputeByteSize(48)    ' 136
```

Rows of 48 bytes give the pixels room to spare at the end of each row. The last row needs only its 40 bytes, so three rows take 48 + 48 + 40 bytes.

A new **SkImageInfo** has a width and a height of 0, and **Unknown** as its colour type and alpha type: it describes no pixels. [**Make**](#make) checks the values it sets, and raises run-time error 5 for a description the package cannot use; a value set in a field directly is not checked.

An **SkImageInfo** holds only numbers, so `b = a` copies it.

* TOC
{:toc}

## Fields

### AlphaType
{: .no_toc }

How the alpha of a pixel is stored, and whether the colour is premultiplied by it. [**SkAlphaType**](Enumerations/SkAlphaType).

### ColorType
{: .no_toc }

How the colour of a pixel is stored in memory: which parts, in which order, and how many bits each. [**SkColorType**](Enumerations/SkColorType).

### Height
{: .no_toc }

The number of rows of pixels. **Long**.

### Width
{: .no_toc }

The number of pixels in each row. **Long**.

## Methods

### BytesPerPixel
{: .no_toc }

Returns the number of bytes that one pixel takes in memory, given [**ColorType**](#colortype) and [**AlphaType**](#alphatype). **Long**.

Syntax: *info*.**BytesPerPixel()** **As Long**

It returns `1` for **Alpha8**, `2` for **RGB565**, and `4` for **RGBA8888**, **RGB888x** and **BGRA8888**. It returns `0` for a colour type and alpha type that do not go together, or when either is **Unknown**.

### ComputeByteSize
{: .no_toc }

Returns the number of bytes that the pixels take in memory, when each row starts *rowBytes* after the one before it. **LongLong**.

Syntax: *info*.**ComputeByteSize(** *rowBytes* **)** **As LongLong**

*rowBytes*
: *required* A **Long**: the number of bytes from the start of one row to the start of the next. At least [**MinRowBytes**](#minrowbytes).

The result is [**Height**](#height) - 1 times *rowBytes*, plus **MinRowBytes** for the last row. It is `0` when *rowBytes* is less than **MinRowBytes**, or when **MinRowBytes** is `0`.

### Make
{: .no_toc }

Sets the four fields, after checking that the package can use them together.

Syntax: *info*.**Make** *w*, *h*, *ct*, *alphaKind*

*w*
: *required* A **Long**: the width, from 1 to 16383 pixels.

*h*
: *required* A **Long**: the height, from 1 to 16383 pixels.

*ct*
: *required* An [**SkColorType**](Enumerations/SkColorType) other than **Unknown**.

*alphaKind*
: *required* An [**SkAlphaType**](Enumerations/SkAlphaType) other than **Unknown**. With **RGB565** or **RGB888x**, which have no alpha, it is **Opaque**.

A *w* times *h* above 16,777,216 pixels, or values that break any of these rules, raise run-time error 5 and leave the fields as they were.

### MakeN32Premul
{: .no_toc }

Sets the fields to describe the pixels of a surface: *w* by *h* pixels of [**SkColorType.BGRA8888**](Enumerations/SkColorType#BGRA8888) and [**SkAlphaType.Premul**](Enumerations/SkAlphaType#Premul). The same as **Make** *w*, *h*, **SkColorType.BGRA8888**, **SkAlphaType.Premul**.

Syntax: *info*.**MakeN32Premul** *w*, *h*

*w*
: *required* A **Long**: the width, from 1 to 16383 pixels.

*h*
: *required* A **Long**: the height, from 1 to 16383 pixels.

As for [**Make**](#make), a size the package cannot use raises run-time error 5.

### MinRowBytes
{: .no_toc }

Returns the least number of bytes that a row of the pixels takes: [**Width**](#width) times [**BytesPerPixel**](#bytesperpixel). **Long**.

Syntax: *info*.**MinRowBytes()** **As Long**

It returns `0` when the fields describe no pixels the package can use.

## See Also

- [SkPixmap](SkPixmap) type
- [SkSurface](SkSurface) type
- [SkColorType](Enumerations/SkColorType) enumeration
- [SkAlphaType](Enumerations/SkAlphaType) enumeration
