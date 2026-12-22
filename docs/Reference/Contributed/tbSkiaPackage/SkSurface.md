---
title: SkSurface
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkSurface
attribution: skia
---

# SkSurface type
{: .no_toc }

An **SkSurface** holds the pixels that an [**SkCanvas**](SkCanvas) draws on. [**GetCanvas**](#getcanvas) gives its canvas, and [**MakeImageSnapshot**](#makeimagesnapshot) copies what it holds into an [**SkImage**](SkImage).

Its pixels are in memory, 32 bits each, blue, green, red and alpha in that order of bytes, premultiplied ([**SkColorType.BGRA8888**](Enumerations/SkColorType#BGRA8888), [**SkAlphaType.Premul**](Enumerations/SkAlphaType#Premul)). [**MakeRasterN32Premul**](#makerastern32premul) gives the surface pixels of its own, which it releases with the surface. [**WrapPixels**](#wrappixels) makes it draw into memory the program owns, such as an array.

```tb check_build check_run
Dim surface As SkSurface
surface.MakeRasterN32Premul 4, 4
Debug.Print surface.Width()     ' 4

Dim px(0 To 15) As Long
Dim info As SkImageInfo
info.MakeN32Premul 4, 4
Dim pixels As SkPixmap
pixels.Reset info, VarPtr(px(0)), 64, 16
Debug.Print surface.ReadPixels(pixels)    ' True
Debug.Print Hex$(px(5))                    ' 0

Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFF2060C0
surface.ReadPixels pixels
Debug.Print Hex$(px(5))                    ' FF2060C0
```

The pixels of a new surface are `0`, transparent black. [**ReadPixels**](#readpixels) copies them into an [**SkPixmap**](SkPixmap) that describes the array.

A surface is at most 16383 pixels wide and 16383 high, and holds at most 64 MB of pixels. A **Make** or **Wrap** method that cannot make the surface raises run-time error 5, and the variable keeps the surface it held.

A copy made with [**CopyFrom**](#copyfrom) shares the surface with the variable it was copied from, and so does each canvas that [**GetCanvas**](#getcanvas) gives: what one draws, the others see. A canvas keeps the surface alive. The [conventions](./#conventions) of the package say more.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the variable refer to the same surface as another **SkSurface**. The two share the surface, its pixels and its canvas.

Syntax: *surface*.**CopyFrom** *source*

*source*
: *required* The **SkSurface** to copy.

### Dispose
{: .no_toc }

Releases the variable's hold on the surface. The variable then holds no surface, as a new variable does. The surface lasts while a copy or a canvas of it holds it. The [conventions](./#conventions) say when the variable releases it without **Dispose**.

Syntax: *surface*.**Dispose**

### GetCanvas
{: .no_toc }

Fills an [**SkCanvas**](SkCanvas) with the canvas that draws on the surface. Each call gives the same canvas, with one matrix, one clip and one stack of saved states: a [**Save**](SkCanvas#save) through one variable shows in the save count of another.

Syntax: *surface*.**GetCanvas** *canvas*

*canvas*
: *required* The **SkCanvas** to fill.

The canvas keeps the surface alive, after the surface's own variable is disposed. A surface variable that holds no surface raises run-time error 5.

### GetImageInfo
{: .no_toc }

Fills an [**SkImageInfo**](SkImageInfo) with the width and height of the surface, its colour type, [**SkColorType.BGRA8888**](Enumerations/SkColorType#BGRA8888), and its alpha type, [**SkAlphaType.Premul**](Enumerations/SkAlphaType#Premul).

Syntax: *surface*.**GetImageInfo** *info*

*info*
: *required* The **SkImageInfo** to fill.

A variable that holds no surface raises run-time error 5.

### GetLastTextRasterMode
{: .no_toc }

Returns how the surface drew the last text drawn on it: as shapes, or from masks with no antialiasing, grayscale antialiasing or subpixel antialiasing. [**SkTextRasterMode**](Enumerations/SkTextRasterMode). A surface that has drawn no text returns **SkTextRasterMode.PathOutline**.

Syntax: *surface*.**GetLastTextRasterMode()** **As SkTextRasterMode**

A variable that holds no surface returns `-1`, which is not a member of **SkTextRasterMode**, and raises no error.

The mode depends on the [**SkFont**](SkFont) of the text and on the pixel geometry of the surface's [**SkSurfaceProps**](SkSurfaceProps): the enumeration's page says how.

### GetProps
{: .no_toc }

Fills an [**SkSurfaceProps**](SkSurfaceProps) with the properties of the surface: its pixel geometry, text contrast and text gamma.

Syntax: *surface*.**GetProps** *props*

*props*
: *required* The **SkSurfaceProps** to fill.

A surface made without properties has those of a new **SkSurfaceProps**. A variable that holds no surface raises run-time error 5.

### Height
{: .no_toc }

Returns the number of rows of pixels, or `0` when the variable holds no surface. **Long**.

Syntax: *surface*.**Height()** **As Long**

### MakeImageSnapshot
{: .no_toc }

Fills an [**SkImage**](SkImage) with a copy of what the surface holds now. Drawing on the surface afterwards does not change the image.

Syntax: *surface*.**MakeImageSnapshot** *image*

*image*
: *required* The **SkImage** to fill, in place of the image it held.

A variable that holds no surface raises run-time error 5.

### MakeRaster
{: .no_toc }

Makes a surface with pixels of its own, of the size an [**SkImageInfo**](SkImageInfo) gives, in place of the surface the variable held. It does what [**MakeRasterN32Premul**](#makerastern32premul) does.

Syntax: *surface*.**MakeRaster** *info* [ **,** *rowBytes* ]

*info*
: *required* The **SkImageInfo** with the width and height. Its colour type must be [**SkColorType.BGRA8888**](Enumerations/SkColorType#BGRA8888) and its alpha type [**SkAlphaType.Premul**](Enumerations/SkAlphaType#Premul), the only ones a surface has: any other raises run-time error 5.

*rowBytes*
: *optional* A **Long**, as for **MakeRasterN32Premul**. `0` when left out.

### MakeRasterN32Premul
{: .no_toc }

Makes a surface with pixels of its own, in place of the surface the variable held. Its pixels are `0`, transparent black, and are released with the surface.

Syntax: *surface*.**MakeRasterN32Premul** *w*, *h* [ **,** *rowBytes* ]

*w*, *h*
: *required* **Long** values, the width and height in pixels, each from 1 to 16383.

*rowBytes*
: *optional* A **Long**, the number of bytes from the start of one row of pixels to the start of the next: at least 4 times *w*. `0`, when left out, gives 4 times *w*.

A width or height out of range, too few row bytes, or more pixels than the surface can hold raise run-time error 5.

### MakeRasterWithProps
{: .no_toc }

Makes a surface with pixels of its own, as [**MakeRaster**](#makeraster) does, and gives it the properties of an [**SkSurfaceProps**](SkSurfaceProps).

Syntax: *surface*.**MakeRasterWithProps** *info*, *props* [ **,** *rowBytes* ]

*info*
: *required* The [**SkImageInfo**](SkImageInfo) with the width and height, as for **MakeRaster**.

*props*
: *required* The **SkSurfaceProps** with the pixel geometry, text contrast and text gamma.

*rowBytes*
: *optional* A **Long**, as for [**MakeRasterN32Premul**](#makerastern32premul). `0` when left out.

### PeekPixels
{: .no_toc }

Fills an [**SkPixmap**](SkPixmap) with the address, size and row bytes of the surface's pixels, so that a program can read and change them in place. Returns **True**, or **False** when the variable holds no surface; the pixmap is then left as it was. **Boolean**.

Syntax: *surface*.**PeekPixels(** *result* **)** **As Boolean**

*result*
: *required* The **SkPixmap** to fill.

The pixmap describes the pixels without holding them: it is valid while the surface lasts. For a surface made with [**WrapPixels**](#wrappixels), the address is the program's own memory.

### ReadPixels
{: .no_toc }

Copies pixels of the surface into the pixels of an [**SkPixmap**](SkPixmap), without scaling. Returns **True** when it copies pixels. **Boolean**.

Syntax: *surface*.**ReadPixels(** *dest* [ **,** *srcX* ] [ **,** *srcY* ] **)** **As Boolean**

*dest*
: *required* The **SkPixmap** to copy into, which describes memory the program owns.

*srcX*, *srcY*
: *optional* **Long** values, the column and row of the surface whose pixel is copied to the top-left corner of *dest*. `0` when left out. A negative value moves the pixels right or down in *dest*.

The pixels copied are those inside both the surface and *dest*, placed so; the pixels of *dest* outside them are left as they were. They are converted to the colour type and alpha type of *dest* when these differ from the surface's.

**ReadPixels** returns **False**, and copies nothing, when the two do not overlap, when *dest* describes no pixels, or when the pixels cannot be converted. The canvas's matrix and clip do not apply.

### SetProps
{: .no_toc }

Gives the surface the properties of an [**SkSurfaceProps**](SkSurfaceProps): its pixel geometry, text contrast and text gamma. They apply to the text drawn afterwards.

Syntax: *surface*.**SetProps** *props*

*props*
: *required* The **SkSurfaceProps** to take the properties from. The surface takes a copy: a later change to *props* does not change the surface.

A variable that holds no surface raises run-time error 5.

### Width
{: .no_toc }

Returns the number of pixels in each row, or `0` when the variable holds no surface. **Long**.

Syntax: *surface*.**Width()** **As Long**

### WrapPixels
{: .no_toc }

Makes a surface that draws into memory the program owns, in place of the surface the variable held. The pixels are used as they are: the surface does not clear them.

Syntax: *surface*.**WrapPixels** *pixels*, *bufferBytes*, *width*, *height*, *rowBytes*

*pixels*
: *required* A **LongPtr**, the address of the first pixel, such as `VarPtr(px(0))` of an array of **Long**.

*bufferBytes*
: *required* A **LongLong**, the size of the memory in bytes: at least *height* times *rowBytes*.

*width*, *height*
: *required* **Long** values, the size of the surface in pixels.

*rowBytes*
: *required* A **Long**, the number of bytes from the start of one row to the start of the next: at least 4 times *width*.

An address of `0`, a size too small for the pixels, or too few row bytes raise run-time error 5.

The memory must stay where it is, and stay valid, while the surface or any canvas of it lasts: a canvas draws into it even after the surface's variable is disposed. A dynamic array that is resized, or a local array of a procedure that returns, moves or frees the memory.

### WrapPixelsWithProps
{: .no_toc }

Makes a surface that draws into memory the program owns, as [**WrapPixels**](#wrappixels) does, and gives it the properties of an [**SkSurfaceProps**](SkSurfaceProps).

Syntax: *surface*.**WrapPixelsWithProps** *pixels*, *bufferBytes*, *width*, *height*, *rowBytes*, *props*

*pixels*, *bufferBytes*, *width*, *height*, *rowBytes*
: *required* As for **WrapPixels**.

*props*
: *required* The **SkSurfaceProps** with the pixel geometry, text contrast and text gamma.

### WritePixels
{: .no_toc }

Copies the pixels of an [**SkPixmap**](SkPixmap) into the surface, without scaling. Returns **True** when it copies pixels. **Boolean**.

Syntax: *surface*.**WritePixels(** *source* [ **,** *dstX* ] [ **,** *dstY* ] **)** **As Boolean**

*source*
: *required* The **SkPixmap** to copy from.

*dstX*, *dstY*
: *optional* **Long** values, the column and row of the surface that the top-left pixel of *source* is copied to. `0` when left out. A negative value moves the pixels left or up.

The pixels copied are those inside both *source* and the surface, placed so; the other pixels of the surface are left as they were. They are converted to the colour type and alpha type of the surface when these differ. **WritePixels** returns **False**, and copies nothing, when the two do not overlap or *source* describes no pixels. The canvas's matrix and clip do not apply.

## See Also

- [SkCanvas](SkCanvas) type
- [SkSurfaceProps](SkSurfaceProps) type
- [SkPixmap](SkPixmap) type
- [SkImage](SkImage) type
- [SkPresent](SkHelper#skpresent) procedure -- copies the pixels of a surface to a device context
