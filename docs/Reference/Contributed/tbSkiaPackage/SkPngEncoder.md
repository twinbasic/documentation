---
title: SkPngEncoder
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkPngEncoder
attribution: skia
---

# SkPngEncoder module
{: .no_toc }

The **SkPngEncoder** module encodes an [**SkImage**](SkImage) as a PNG file, into an [**SkData**](SkData).

A PNG keeps every pixel exactly, its alpha included: decoding the file gives back the pixels of the image.

```tb check_build check_run
Dim surface As SkSurface
surface.MakeRasterN32Premul 2, 1
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &H00000000
Dim paint As SkPaint
paint.Color = &H80FFFFFF
Dim r As SkRect
r.SetLTRB 0, 0, 1, 1
canvas.DrawRect r, paint
Dim image As SkImage
surface.MakeImageSnapshot image

Dim png As SkData
SkPngEncoder.Encode image, png
Dim back As SkImage
SkImages.RasterFromEncodedData png, back

Dim px(0 To 1) As Long
Dim info As SkImageInfo
info.MakeN32Premul 2, 1
Dim pixels As SkPixmap
pixels.Reset info, VarPtr(px(0)), 8, 8
back.ReadPixels pixels
Debug.Print Hex$(px(0))    ' 80808080
Debug.Print Hex$(px(1))    ' 0
```

The first pixel is white at half opacity, premultiplied; the second is transparent.

* TOC
{:toc}

## Procedures

### Encode
{: .no_toc }

Encodes the pixels of an image as a PNG file.

Syntax: **SkPngEncoder.Encode** *image*, *encoded*

*image*
: *required* The [**SkImage**](SkImage) to encode.

*encoded*
: *required* The [**SkData**](SkData) to make. It is replaced only when the encoding succeeds.

When the image cannot be encoded, such as when the **SkImage** holds no image, run-time error 5 is raised; [**TryEncode**](#tryencode) returns the HRESULT instead.

### TryEncode
{: .no_toc }

Does what [**Encode**](#encode) does, and returns an HRESULT in place of raising an error: `0` when it succeeds. **Long**.

Syntax: **SkPngEncoder.TryEncode(** *image*, *encoded* **)** **As Long**

It is the same as [**TryEncodePng**](SkData#tryencodepng) of the **SkData**.

## See Also

- [SkJpegEncoder](SkJpegEncoder) module
- [SkData](SkData) type
- [SkImages](SkImages) module
