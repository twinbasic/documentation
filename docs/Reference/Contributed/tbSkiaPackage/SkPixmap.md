---
title: SkPixmap
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkPixmap
attribution: skia
---

# SkPixmap type
{: .no_toc }

An **SkPixmap** pairs an [**SkImageInfo**](SkImageInfo) with the address of pixels in memory and the number of bytes from one row to the next. It describes pixels that something else owns: an array of the program, or the pixels of a surface or a bitmap. A canvas cannot draw on an **SkPixmap**; [**WrapPixels**](SkSurface#wrappixels) gives a surface that draws on such memory.

An **SkPixmap** is how pixels are passed in and out of the package. The **ReadPixels** methods of [**SkSurface**](SkSurface), [**SkCanvas**](SkCanvas), [**SkImage**](SkImage), [**SkBitmap**](SkBitmap) and of the pixmap itself copy pixels into the memory of a pixmap, converting them to its colour type and alpha type. The **WritePixels** methods copy pixels from one. [**PeekPixels**](SkSurface#peekpixels) gives a pixmap of the pixels of a surface or a bitmap, which reads and changes them in place.

```tb check_build check_run
Dim px(0 To 1) As Long
px(0) = &HFFFF0000         ' opaque red
px(1) = &H80808080         ' white at half opacity, premultiplied
Dim info As SkImageInfo
info.MakeN32Premul 2, 1
Dim source As SkPixmap
source.Reset info, VarPtr(px(0)), 8, 8

Dim rgba(0 To 1) As Long
Dim rgbaInfo As SkImageInfo
rgbaInfo.Make 2, 1, SkColorType.RGBA8888, SkAlphaType.Unpremul
Dim dest As SkPixmap
dest.Reset rgbaInfo, VarPtr(rgba(0)), 8, 8

Debug.Print source.ReadPixels(dest)    ' True
Debug.Print Hex$(rgba(0))              ' FF0000FF
Debug.Print Hex$(rgba(1))              ' 80FFFFFF
```

In the order of bytes of **RGBA8888**, red is the lowest byte of the **Long**; **Unpremul** gives the white its full value.

An **SkPixmap** does not own its pixels and does not keep them alive. The memory must last as long as the pixmap is used: an array that goes out of scope, or a surface or bitmap that is released, leaves the pixmap with an address that is no longer valid.

A new **SkPixmap** describes no pixels. An **SkPixmap** holds only numbers and an address, so `b = a` copies it, and both describe the same memory. Its fields, whose names start with `m`, are for the package's own use: set them with [**Reset**](#reset).

* TOC
{:toc}

## Methods

### Addr
{: .no_toc }

Returns the address of the first pixel, at the top-left corner, or `0` when the pixmap describes no pixels. **LongPtr**.

Syntax: *pixmap*.**Addr()** **As LongPtr**

### Clear
{: .no_toc }

Makes the pixmap describe no pixels: an address of `0`, a size of 0 by 0, and **Unknown** colour type and alpha type. The memory it described is not changed or released.

Syntax: *pixmap*.**Clear**

### GetInfo
{: .no_toc }

Fills an [**SkImageInfo**](SkImageInfo) with the width, height, colour type and alpha type of the pixels.

Syntax: *pixmap*.**GetInfo** *info*

*info*
: *required* The **SkImageInfo** to fill.

A pixmap that describes no pixels raises run-time error 5.

### Height
{: .no_toc }

Returns the number of rows of pixels. **Long**.

Syntax: *pixmap*.**Height()** **As Long**

### ReadPixels
{: .no_toc }

Copies pixels of this pixmap into the memory of another, converting them to its colour type and alpha type. Returns **True** if the pixels are copied. **Boolean**.

Syntax: *pixmap*.**ReadPixels(** *dest* [, *srcX* ] [, *srcY* ] **)** **As Boolean**

*dest*
: *required* The **SkPixmap** that receives the pixels. Its width and height say how many are copied.

*srcX*
: *optional* A **Long**: the column of this pixmap that is copied to the first column of *dest*. `0` by default.

*srcY*
: *optional* A **Long**: the row of this pixmap that is copied to the first row of *dest*. `0` by default.

The copy does not go past the right or bottom edge of this pixmap, and the pixels of *dest* outside the copy are left as they were. A negative *srcX* or *srcY* copies to the right of or below the first pixel of *dest*: with *srcX* `-1`, the first column of this pixmap goes to the second column of *dest*. It returns **False** when either pixmap describes no pixels, or when *srcX* is the width of this pixmap or more, or *srcY* its height or more.

### Reset
{: .no_toc }

Makes the pixmap describe the pixels at an address, after checking that the memory is large enough for them.

Syntax: *pixmap*.**Reset** *info*, *pixels*, *bufferBytes*, *rowBytes*

*info*
: *required* An [**SkImageInfo**](SkImageInfo): the size, colour type and alpha type of the pixels.

*pixels*
: *required* A **LongPtr**: the address of the first pixel, such as `VarPtr(px(0))`. Not `0`.

*bufferBytes*
: *required* A **LongLong**: the number of bytes of memory at *pixels*. At least what [**ComputeByteSize**](SkImageInfo#computebytesize) of *info* gives for *rowBytes*.

*rowBytes*
: *required* A **Long**: the number of bytes from the start of one row to the start of the next. At least [**MinRowBytes**](SkImageInfo#minrowbytes) of *info*.

A value that breaks these rules raises run-time error 5, and leaves the pixmap as it was.

### RowBytes
{: .no_toc }

Returns the number of bytes from the start of one row of pixels to the start of the next. **Long**.

Syntax: *pixmap*.**RowBytes()** **As Long**

### TryReset
{: .no_toc }

Does what [**Reset**](#reset) does, and returns **True**, or returns **False** in place of raising an error. **Boolean**.

Syntax: *pixmap*.**TryReset(** *info*, *pixels*, *bufferBytes*, *rowBytes* **)** **As Boolean**

The arguments are those of **Reset**. When it returns **False**, the pixmap is left as it was.

### Width
{: .no_toc }

Returns the number of pixels in each row. **Long**.

Syntax: *pixmap*.**Width()** **As Long**

## See Also

- [SkImageInfo](SkImageInfo) type
- [SkBitmap](SkBitmap) type
- [SkSurface](SkSurface) type
- [SkImages](SkImages) module -- **RasterFromPixmapCopy** makes an image from a pixmap
