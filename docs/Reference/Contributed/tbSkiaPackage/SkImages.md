---
title: SkImages
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkImages
attribution: skia
---

# SkImages module
{: .no_toc }

The **SkImages** module makes an [**SkImage**](SkImage) from a picture file held in an [**SkData**](SkData), or from a copy of pixels in memory. The image holds its pixels in memory, decoded.

It decodes the same formats as [**SkCodec**](SkCodec): PNG, JPEG, BMP, GIF and ICO. For a picture of several frames, [**RasterFromEncodedFrame**](#rasterfromencodedframe) chooses the frame.

```tb check_build check_run
Dim surface As SkSurface
surface.MakeRasterN32Premul 16, 8
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFF00FF00
Dim image As SkImage
surface.MakeImageSnapshot image
Dim png As SkData
SkPngEncoder.Encode image, png
png.SaveToFile Environ$("TEMP") & "\green.png"

Dim file As SkData
file.MakeFromFileName Environ$("TEMP") & "\green.png"
Dim decoded As SkImage
SkImages.RasterFromEncodedData file, decoded
Debug.Print decoded.Width() & " x " & decoded.Height()    ' 16 x 8
```

Each procedure replaces what the **SkImage** held only when it succeeds.

* TOC
{:toc}

## Procedures

### RasterFromEncodedData
{: .no_toc }

Decodes the picture that an [**SkData**](SkData) holds into an image. For a picture of several frames, the image is the first frame. The orientation that a JPEG's EXIF data gives is not applied, as [**SkImage.MakeFromEncodedData**](SkImage#makefromencodeddata) says; [**RasterFromEncodedFrame**](#rasterfromencodedframe) applies it.

Syntax: **SkImages.RasterFromEncodedData** *encoded*, *image*

*encoded*
: *required* The **SkData** that holds the encoded picture.

*image*
: *required* The [**SkImage**](SkImage) to make.

When the data cannot be decoded, run-time error 5 is raised; [**TryRasterFromEncodedData**](#tryrasterfromencodeddata) returns the HRESULT instead. It does what [**MakeFromEncodedData**](SkImage#makefromencodeddata) of the image does.

### RasterFromEncodedFrame
{: .no_toc }

Decodes one frame of the picture that an [**SkData**](SkData) holds into an image, through an [**SkCodec**](SkCodec).

Syntax: **SkImages.RasterFromEncodedFrame** *encoded*, *image* [ **,** *frameIndex* ] [ **,** *applyOrientation* ]

*encoded*
: *required* The **SkData** that holds the encoded picture.

*image*
: *required* The [**SkImage**](SkImage) to make.

*frameIndex*
: *optional* A **Long**: the number of the frame, from 0. `0` if omitted.

*applyOrientation*
: *optional* A **Boolean**. **True**, if omitted, turns or mirrors the image the right way up, as the picture's EXIF data says; **False** gives the frame as it is stored.

It does what [**MakeFromData**](SkCodec#makefromdata) and then [**GetImage**](SkCodec#getimage) of an **SkCodec** do, and raises run-time error 5 when either fails. It has no **Try** form.

### RasterFromPixmapCopy
{: .no_toc }

Makes an image from a copy of the pixels of an [**SkPixmap**](SkPixmap). The pixels of the pixmap can then change, or be released, without changing the image.

Syntax: **SkImages.RasterFromPixmapCopy** *source*, *image*

*source*
: *required* The **SkPixmap** whose pixels are copied.

*image*
: *required* The [**SkImage**](SkImage) to make.

When the image cannot be made, as from a pixmap that describes no pixels, run-time error 5 is raised; [**TryRasterFromPixmapCopy**](#tryrasterfrompixmapcopy) returns **False** instead. It does what [**MakeFromPixmap**](SkImage#makefrompixmap) of the image does.

```tb check_build check_run
Dim px(0 To 3) As Long
px(0) = &HFFFF0000
Dim info As SkImageInfo
info.MakeN32Premul 2, 2
Dim pixels As SkPixmap
pixels.Reset info, VarPtr(px(0)), 16, 8

Dim image As SkImage
SkImages.RasterFromPixmapCopy pixels, image
px(0) = 0

Dim back(0 To 3) As Long
Dim target As SkPixmap
target.Reset info, VarPtr(back(0)), 16, 8
image.ReadPixels target
Debug.Print Hex$(back(0))    ' FFFF0000
```

The image keeps the red pixel after the array is changed.

### TryRasterFromEncodedData
{: .no_toc }

Does what [**RasterFromEncodedData**](#rasterfromencodeddata) does, and returns an HRESULT in place of raising an error: `0` when it succeeds. **Long**.

Syntax: **SkImages.TryRasterFromEncodedData(** *encoded*, *image* **)** **As Long**

### TryRasterFromPixmapCopy
{: .no_toc }

Does what [**RasterFromPixmapCopy**](#rasterfrompixmapcopy) does, and returns **True** when it succeeds and **False** when it fails, in place of raising an error. **Boolean**.

Syntax: **SkImages.TryRasterFromPixmapCopy(** *source*, *image* **)** **As Boolean**

## See Also

- [SkImage](SkImage) type
- [SkCodec](SkCodec) type
- [SkData](SkData) type
- [SkPixmap](SkPixmap) type
