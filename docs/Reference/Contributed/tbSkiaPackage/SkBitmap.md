---
title: SkBitmap
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkBitmap
attribution: skia
---

# SkBitmap type
{: .no_toc }

An **SkBitmap** holds pixels that a program sets and reads one by one or in blocks: [**SetColor**](#setcolor) sets one pixel, [**EraseColor**](#erasecolor) sets them all, and [**ReadPixels**](#readpixels) and [**WritePixels**](#writepixels) copy blocks of them through an [**SkPixmap**](SkPixmap). Its pixels are stored as a surface's are: 32 bits each, [**SkColorType.BGRA8888**](Enumerations/SkColorType#BGRA8888), premultiplied by the alpha.

A canvas does not draw on an **SkBitmap**. To draw a bitmap, [**AsImage**](#asimage) copies its pixels into an [**SkImage**](SkImage), which [**DrawImage**](SkCanvas#drawimage) draws. To draw shapes into pixels, use an [**SkSurface**](SkSurface).

```tb check_build check_run
Dim bmp As SkBitmap
bmp.AllocN32Pixels 2, 2
bmp.EraseColor &HFFFFFFFF
bmp.SetColor 1, 0, &HFFFF0000
bmp.SetColor 0, 1, &H80000000

Dim pm As SkPixmap
bmp.PeekPixels pm
Dim v As Long
GetMem4 pm.Addr() + 4, v
Debug.Print Hex$(v)    ' FFFF0000
GetMem4 pm.Addr() + pm.RowBytes(), v
Debug.Print Hex$(v)    ' 80000000

Dim img As SkImage
bmp.AsImage img
Debug.Print img.Width()    ' 2
```

A new **SkBitmap** holds no pixels. [**AllocN32Pixels**](#allocn32pixels) gives it pixels of its own, and [**InstallPixels**](#installpixels) makes it use memory that the program owns.

An **SkBitmap** is copied with [**CopyFrom**](#copyfrom), and the copy shares the pixels: a pixel set through one is seen through the other. The [conventions](./#conventions) of the package say how copies and their lifetime work.

* TOC
{:toc}

## Methods

### AllocN32Pixels
{: .no_toc }

Gives the bitmap pixels of its own, *w* by *h*, all `0`: transparent black. The pixels it held before are released, unless a copy still holds them.

Syntax: *bitmap*.**AllocN32Pixels** *w*, *h*

*w*
: *required* A **Long**: the width, from 1 to 16383 pixels.

*h*
: *required* A **Long**: the height, from 1 to 16383 pixels.

A size outside these limits, or memory that cannot be allocated, raises run-time error 5.

### AsImage
{: .no_toc }

Makes an [**SkImage**](SkImage) from a copy of the pixels of the bitmap, in place of what *image* held. A later change to the bitmap does not change the image.

Syntax: *bitmap*.**AsImage** *image*

*image*
: *required* The **SkImage** to fill.

A bitmap that holds no pixels raises run-time error 5.

### CopyFrom
{: .no_toc }

Makes the bitmap share the pixels of another, and releases the pixels it held before unless a copy still holds them.

Syntax: *bitmap*.**CopyFrom** *source*

*source*
: *required* The **SkBitmap** to share the pixels of. One that holds no pixels empties the variable.

### Dispose
{: .no_toc }

Releases the pixels of the bitmap, which then holds none. The pixels last while a copy still holds them. The same as [**Reset**](#reset). It is needed only to release the pixels before the variable goes out of scope.

Syntax: *bitmap*.**Dispose**

### EraseColor
{: .no_toc }

Sets every pixel of the bitmap to one colour.

Syntax: *bitmap*.**EraseColor** *color*

*color*
: *required* A **Long**, `&HAARRGGBB`, not premultiplied. The pixels hold it premultiplied: `&H80FFFFFF` is stored as `&H80808080`.

A bitmap that holds no pixels raises run-time error 5.

### GetImageInfo
{: .no_toc }

Fills an [**SkImageInfo**](SkImageInfo) with the size of the pixels, [**SkColorType.BGRA8888**](Enumerations/SkColorType#BGRA8888) and [**SkAlphaType.Premul**](Enumerations/SkAlphaType#Premul).

Syntax: *bitmap*.**GetImageInfo** *info*

*info*
: *required* The **SkImageInfo** to fill.

A bitmap that holds no pixels, or more than 16,777,216 of them, raises run-time error 5.

### GetPixels
{: .no_toc }

Returns the address of the first pixel, at the top-left corner, or `0` when the bitmap holds no pixels. **LongPtr**.

Syntax: *bitmap*.**GetPixels()** **As LongPtr**

The address stays valid while the bitmap, or a copy of it, holds the pixels.

### Handle
{: .no_toc }

Returns the address of the bitmap's object of Skia, or `0`. **LongPtr**. It exists for the package's own use; see [Handles](./#handles).

Syntax: *bitmap*.**Handle()** **As LongPtr**

### Height
{: .no_toc }

Returns the number of rows of pixels, or `0` when the bitmap holds none. **Long**.

Syntax: *bitmap*.**Height()** **As Long**

### InstallPixels
{: .no_toc }

Makes the bitmap use pixels in memory that the program owns, in place of the pixels it held. The pixels are 32 bits each, [**BGRA8888**](Enumerations/SkColorType#BGRA8888), premultiplied. The memory is not copied: [**SetColor**](#setcolor), [**EraseColor**](#erasecolor) and [**WritePixels**](#writepixels) change it.

Syntax: *bitmap*.**InstallPixels** *pixels*, *bufferBytes*, *w*, *h*, *rowBytes*

*pixels*
: *required* A **LongPtr**: the address of the first pixel, such as `VarPtr(px(0))`.

*bufferBytes*
: *required* A **LongLong**: the number of bytes of memory at *pixels*. Enough for *h* rows of *rowBytes* bytes, the last of them *w* times 4 bytes.

*w*
: *required* A **Long**: the width in pixels.

*h*
: *required* A **Long**: the height in pixels.

*rowBytes*
: *required* A **Long**: the number of bytes from the start of one row to the start of the next. At least *w* times 4.

Memory too small for the pixels, or a negative *bufferBytes*, raises run-time error 5. The memory must last until the bitmap and every copy of it are disposed.

### PeekPixels
{: .no_toc }

Fills an [**SkPixmap**](SkPixmap) with the address, size and format of the pixels, so that they can be read and changed in place. Returns **True** if it does. **Boolean**.

Syntax: *bitmap*.**PeekPixels(** *result* **)** **As Boolean**

*result*
: *required* The **SkPixmap** to fill.

It returns **False**, and leaves *result* as it was, when the bitmap holds no pixels or more than 64 MB of them: a pixmap describes at most 16,777,216 pixels, though [**AllocN32Pixels**](#allocn32pixels) makes larger bitmaps. The pixmap does not keep the pixels alive: it is valid while the bitmap holds them.

### ReadPixels
{: .no_toc }

Copies pixels of the bitmap into the memory of an [**SkPixmap**](SkPixmap), converting them to its colour type and alpha type. Returns **True** if the pixels are copied. **Boolean**.

Syntax: *bitmap*.**ReadPixels(** *dest* [, *srcX* ] [, *srcY* ] **)** **As Boolean**

*dest*
: *required* The **SkPixmap** that receives the pixels. Its width and height say how many are copied.

*srcX*
: *optional* A **Long**: the column of the bitmap that is copied to the first column of *dest*. `0` by default.

*srcY*
: *optional* A **Long**: the row of the bitmap that is copied to the first row of *dest*. `0` by default.

The copy does not go past the right or bottom edge of the bitmap, and the pixels of *dest* outside the copy are left as they were. A negative *srcX* or *srcY* copies to the right of or below the first pixel of *dest*. It returns **False** when the bitmap or *dest* holds no pixels.

```tb check_build check_run
Dim bmp As SkBitmap
bmp.AllocN32Pixels 2, 2
bmp.EraseColor &HFFFFFFFF
bmp.SetColor 1, 0, &HFF112233
Dim px(0 To 3) As Long
Dim info As SkImageInfo
info.MakeN32Premul 2, 2
Dim dest As SkPixmap
dest.Reset info, VarPtr(px(0)), 16, 8
Debug.Print bmp.ReadPixels(dest)    ' True
Debug.Print Hex$(px(1))             ' FF112233
Debug.Print Hex$(px(2))             ' FFFFFFFF
```

### Reset
{: .no_toc }

Releases the pixels of the bitmap, which then holds no pixels, as a new **SkBitmap** does. The pixels last while a copy still holds them.

Syntax: *bitmap*.**Reset**

### RowBytes
{: .no_toc }

Returns the number of bytes from the start of one row of pixels to the start of the next, or `0` when the bitmap holds no pixels. **Long**.

Syntax: *bitmap*.**RowBytes()** **As Long**

### SetColor
{: .no_toc }

Sets one pixel to a colour.

Syntax: *bitmap*.**SetColor** *x*, *y*, *color*

*x*
: *required* A **Long**: the column of the pixel, from 0 to [**Width**](#width) - 1.

*y*
: *required* A **Long**: the row of the pixel, from 0 to [**Height**](#height) - 1.

*color*
: *required* A **Long**, `&HAARRGGBB`, not premultiplied. The pixel holds it premultiplied.

A pixel outside the bitmap, or a bitmap that holds no pixels, raises run-time error 5.

### Width
{: .no_toc }

Returns the number of pixels in each row, or `0` when the bitmap holds none. **Long**.

Syntax: *bitmap*.**Width()** **As Long**

### WritePixels
{: .no_toc }

Copies the pixels of an [**SkPixmap**](SkPixmap) into the bitmap, converting them from the pixmap's colour type and alpha type. Returns **True** if the pixels are copied. **Boolean**.

Syntax: *bitmap*.**WritePixels(** *source* [, *dstX* ] [, *dstY* ] **)** **As Boolean**

*source*
: *required* The **SkPixmap** that holds the pixels to copy.

*dstX*
: *optional* A **Long**: the column of the bitmap that receives the first column of *source*. `0` by default.

*dstY*
: *optional* A **Long**: the row of the bitmap that receives the first row of *source*. `0` by default.

The copy does not go past the right or bottom edge of the bitmap. A negative *dstX* or *dstY* copies only the part of *source* that falls inside the bitmap: with *dstX* `-1`, the second column of *source* goes to the first column of the bitmap. It returns **False** when the bitmap or *source* holds no pixels.

## See Also

- [SkImage](SkImage) type
- [SkPixmap](SkPixmap) type
- [SkSurface](SkSurface) type
