---
title: SkImage
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkImage
attribution: skia
---

# SkImage type
{: .no_toc }

An **SkImage** holds pixels that cannot change once the image is made. A canvas draws it with [**DrawImage**](SkCanvas#drawimage) and the other **DrawImage** methods, an image shader repeats it as a pattern, and [**SkPngEncoder**](SkPngEncoder) and [**SkJpegEncoder**](SkJpegEncoder) encode it into a file format.

An image is made from a copy of other pixels: the pixels of a surface ([**MakeImageSnapshot**](SkSurface#makeimagesnapshot)), of a bitmap ([**AsImage**](SkBitmap#asimage)) or of a pixmap ([**MakeFromPixmap**](#makefrompixmap)), or from the encoded bytes of a PNG, JPEG or other file ([**MakeFromEncodedData**](#makefromencodeddata), [**SkImages**](SkImages), [**SkCodec**](SkCodec)). A later change to those pixels does not change the image. Whatever the source, the image holds its pixels as a surface does: [**SkColorType.BGRA8888**](Enumerations/SkColorType#BGRA8888), premultiplied.

```tb check_build check_run
Dim px(0 To 3) As Long
px(0) = &HFFFF0000: px(1) = &HFF00FF00
px(2) = &HFF0000FF: px(3) = &HFFFFFFFF
Dim info As SkImageInfo
info.MakeN32Premul 2, 2
Dim pm As SkPixmap
pm.Reset info, VarPtr(px(0)), 16, 8
Dim image As SkImage
image.MakeFromPixmap pm

Dim out(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(out(0)), 64, 4, 4, 16
Dim canvas As SkCanvas
surface.GetCanvas canvas
Dim sampling As SkSamplingOptions
Dim paint As SkPaint
Dim dst As SkRect
dst.SetLTRB 0, 0, 4, 4
canvas.DrawImageRectFull image, dst, sampling, paint

Debug.Print Hex$(out(1))     ' FFFF0000
Debug.Print Hex$(out(2))     ' FF00FF00
Debug.Print Hex$(out(15))    ' FFFFFFFF
```

The image of 2 by 2 pixels is drawn 4 by 4, so each of its pixels covers 2 by 2 pixels of the surface. A new [**SkSamplingOptions**](SkSamplingOptions) takes the nearest pixel of the image, which keeps the colours exact.

A new **SkImage** holds no image: its [**Width**](#width) and [**Height**](#height) are `0`. An **SkImage** is copied with [**CopyFrom**](#copyfrom), and the copy shares the image, which cannot change. The [conventions](./#conventions) of the package say how copies and their lifetime work.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the variable share the image of another, and releases the image it held before.

Syntax: *image*.**CopyFrom** *source*

*source*
: *required* The **SkImage** to share the image of. One that holds no image empties the variable.

### Dispose
{: .no_toc }

Releases the image, and the variable then holds none. The image lasts while a copy still holds it. It is needed only to release the image before the variable goes out of scope.

Syntax: *image*.**Dispose**

### GetImageInfo
{: .no_toc }

Fills an [**SkImageInfo**](SkImageInfo) with the size of the image, [**SkColorType.BGRA8888**](Enumerations/SkColorType#BGRA8888) and [**SkAlphaType.Premul**](Enumerations/SkAlphaType#Premul).

Syntax: *image*.**GetImageInfo** *info*

*info*
: *required* The **SkImageInfo** to fill.

A variable that holds no image raises run-time error 5.

### Handle
{: .no_toc }

Returns the address of the image's object of Skia, or `0`. **LongPtr**. It exists for the package's own use; see [Handles](./#handles).

Syntax: *image*.**Handle()** **As LongPtr**

### Height
{: .no_toc }

Returns the number of rows of pixels, or `0` when the variable holds no image. **Long**.

Syntax: *image*.**Height()** **As Long**

### MakeFromBitmapHandle, MakeFromSurfaceHandle
{: .no_toc }

Each makes the image from a copy of the pixels of a bitmap or a surface, given by its **Handle**. [**AsImage**](SkBitmap#asimage) and [**MakeImageSnapshot**](SkSurface#makeimagesnapshot) call them, and are the forms to use.

Syntax: *image*.**MakeFromBitmapHandle** *bitmapHandle*

Syntax: *image*.**MakeFromSurfaceHandle** *surfaceHandle*

*bitmapHandle*, *surfaceHandle*
: *required* A **LongPtr**: what **Handle** of an [**SkBitmap**](SkBitmap) or an [**SkSurface**](SkSurface) returns.

A handle of `0` raises run-time error 5.

### MakeFromEncodedData
{: .no_toc }

Decodes encoded bytes, such as the contents of a PNG or JPEG file, into the image, in place of what it held. The whole image is decoded at once.

Syntax: *image*.**MakeFromEncodedData** *encoded*

*encoded*
: *required* The [**SkData**](SkData) that holds the bytes.

Bytes that cannot be decoded raise run-time error 5, whose **Description** gives the HRESULT, and leave the image as it was. [**SkImages.RasterFromEncodedData**](SkImages#rasterfromencodeddata) does the same.

<!-- test: SkiaDifferenceTests.Image_MakeFromEncodedData_TurnsAnOrientedJpeg, SkiaDifferenceTests.Codec_GetImage_TurnsAnOrientedJpeg -->
> [!NOTE] 0.0.2.0
> The image is as the file stores it: the orientation that a JPEG's EXIF data gives is not applied, so a photo taken with the camera turned is decoded on its side. [**SkCodec.GetImage**](SkCodec#getimage) and [**SkImages.RasterFromEncodedFrame**](SkImages#rasterfromencodedframe) apply it.

### MakeFromPixmap
{: .no_toc }

Makes the image from a copy of the pixels that an [**SkPixmap**](SkPixmap) describes, in place of what it held. The pixels are converted from the colour type and alpha type of the pixmap.

Syntax: *image*.**MakeFromPixmap** *source*

*source*
: *required* The **SkPixmap** that describes the pixels.

A pixmap that describes no pixels raises run-time error 5, and leaves the image as it was. [**SkImages.RasterFromPixmapCopy**](SkImages#rasterfrompixmapcopy) does the same.

### MakeShader
{: .no_toc }

Makes an [**SkShader**](SkShader) that fills shapes with the image, repeated or extended beyond its edges as the tile modes say.

Syntax: *image*.**MakeShader** *shader*, *tileX*, *tileY*, *sampling*

*shader*
: *required* The **SkShader** to make, in place of what it held.

*tileX*
: *required* An [**SkTileMode**](Enumerations/SkTileMode): what is drawn to the left and right of the image.

*tileY*
: *required* An **SkTileMode**: what is drawn above and below the image.

*sampling*
: *required* The [**SkSamplingOptions**](SkSamplingOptions) that say how the pixels of the image are read.

The image is placed with its top-left corner at 0, 0 of the canvas's coordinates. A variable that holds no image raises run-time error 5.

```tb check_build check_run
Dim px(0 To 1) As Long
px(0) = &HFFFF0000: px(1) = &HFF0000FF
Dim info As SkImageInfo
info.MakeN32Premul 2, 1
Dim pm As SkPixmap
pm.Reset info, VarPtr(px(0)), 8, 8
Dim image As SkImage
image.MakeFromPixmap pm

Dim out(0 To 4) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(out(0)), 20, 5, 1, 20
Dim canvas As SkCanvas
surface.GetCanvas canvas
Dim sampling As SkSamplingOptions
Dim paint As SkPaint
Dim shader As SkShader
image.MakeShader shader, SkTileMode.Repeat, SkTileMode.Repeat, sampling
paint.SetShader shader
canvas.DrawPaint paint

Debug.Print Hex$(out(2))    ' FFFF0000
Debug.Print Hex$(out(3))    ' FF0000FF
```

### MakeShaderLocal
{: .no_toc }

Does what [**MakeShader**](#makeshader) does, with an [**SkMatrix**](SkMatrix) that moves, scales or turns the image within the shader.

Syntax: *image*.**MakeShaderLocal** *shader*, *tileX*, *tileY*, *sampling*, *matrix*

*shader*, *tileX*, *tileY*, *sampling*
: *required* As for **MakeShader**.

*matrix*
: *required* The **SkMatrix** that maps the image's coordinates to the canvas's coordinates.

### ReadPixels
{: .no_toc }

Copies pixels of the image into the memory of an [**SkPixmap**](SkPixmap), converting them to its colour type and alpha type. Returns **True** if the pixels are copied. **Boolean**.

Syntax: *image*.**ReadPixels(** *dest* [, *srcX* ] [, *srcY* ] **)** **As Boolean**

*dest*
: *required* The **SkPixmap** that receives the pixels. Its width and height say how many are copied.

*srcX*
: *optional* A **Long**: the column of the image that is copied to the first column of *dest*. `0` by default.

*srcY*
: *optional* A **Long**: the row of the image that is copied to the first row of *dest*. `0` by default.

The copy does not go past the right or bottom edge of the image, and the pixels of *dest* outside the copy are left as they were. A negative *srcX* or *srcY* copies to the right of or below the first pixel of *dest*: with *srcX* `-1`, the first column of the image goes to the second column of *dest*. It returns **False** when the variable holds no image, when *dest* describes no pixels, or when *srcX* is the width of the image or more, or *srcY* its height or more.

### TryMakeFromCodecHandle
{: .no_toc }

Decodes one frame of an [**SkCodec**](SkCodec), given by its **Handle**, into the image, and returns an HRESULT: `0` when it succeeds. **Long**. [**TryGetImage**](SkCodec#trygetimage) of **SkCodec** calls it, and is the form to use.

Syntax: *image*.**TryMakeFromCodecHandle(** *codecHandle*, *frameIndex*, *applyOrientation* **)** **As Long**

*codecHandle*
: *required* A **LongPtr**: what **Handle** of an **SkCodec** returns.

*frameIndex*
: *required* A **Long**: the frame to decode, from 0.

*applyOrientation*
: *required* A **Boolean**: **True** turns or flips the image as the orientation stored in the file says.

When it fails, the image is left as it was.

### TryMakeFromEncodedData
{: .no_toc }

Does what [**MakeFromEncodedData**](#makefromencodeddata) does, and returns an HRESULT in place of raising an error: `0` when it succeeds. **Long**.

Syntax: *image*.**TryMakeFromEncodedData(** *encoded* **)** **As Long**

*encoded*
: *required* The [**SkData**](SkData) that holds the bytes.

When it fails, the image is left as it was. [**CheckCodecResult**](Skia#checkcodecresult) raises the error for a result that is not `0`.

### TryMakeFromPixmap
{: .no_toc }

Does what [**MakeFromPixmap**](#makefrompixmap) does, and returns **True**, or returns **False** in place of raising an error. **Boolean**.

Syntax: *image*.**TryMakeFromPixmap(** *source* **)** **As Boolean**

*source*
: *required* The [**SkPixmap**](SkPixmap) that describes the pixels.

When it returns **False**, the image is left as it was.

### Width
{: .no_toc }

Returns the number of pixels in each row, or `0` when the variable holds no image. **Long**.

Syntax: *image*.**Width()** **As Long**

## See Also

- [SkCanvas](SkCanvas) type
- [SkSurface](SkSurface) type
- [SkBitmap](SkBitmap) type
- [SkSamplingOptions](SkSamplingOptions) type
- [SkImages](SkImages) module
