---
title: SkJpegEncoder
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkJpegEncoder
attribution: skia
---

# SkJpegEncoder module
{: .no_toc }

The **SkJpegEncoder** module encodes an [**SkImage**](SkImage) as a JPEG file, into an [**SkData**](SkData), with the options of an [**SkJpegEncoderOptions**](SkJpegEncoderOptions).

A JPEG does not keep the pixels exactly, as a PNG does: its quality decides how close the decoded colours are to those of the image, and the lower the quality, the smaller the file. A JPEG has no alpha. The image is drawn over the background colour of the options first, so that its transparent pixels get that colour.

```tb check_build check_run
Dim surface As SkSurface
surface.MakeRasterN32Premul 64, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF
Dim paint As SkPaint
paint.AntiAlias = True
paint.Color = &HFF2060C0
canvas.DrawCircle 32, 32, 24, paint
Dim image As SkImage
surface.MakeImageSnapshot image

Dim options As SkJpegEncoderOptions
Dim best As SkData, small As SkData
SkJpegEncoder.Encode image, options, best
options.Quality = 10
SkJpegEncoder.Encode image, options, small
Debug.Print small.Size() < best.Size()    ' True
best.SaveToFile Environ$("TEMP") & "\circle.jpg"
```

* TOC
{:toc}

## Procedures

### Encode
{: .no_toc }

Encodes the pixels of an image as a JPEG file.

Syntax: **SkJpegEncoder.Encode** *image*, *options*, *encoded*

*image*
: *required* The [**SkImage**](SkImage) to encode.

*options*
: *required* An [**SkJpegEncoderOptions**](SkJpegEncoderOptions): the quality, from 0 to 100, and the opaque background colour.

*encoded*
: *required* The [**SkData**](SkData) to make. It is replaced only when the encoding succeeds.

When the image cannot be encoded, run-time error 5 is raised; [**TryEncode**](#tryencode) returns the HRESULT instead. An **SkImage** that holds no image fails, and so do options whose quality is outside 0 to 100 or whose background colour is not opaque.

### TryEncode
{: .no_toc }

Does what [**Encode**](#encode) does, and returns an HRESULT in place of raising an error: `0` when it succeeds. **Long**.

Syntax: **SkJpegEncoder.TryEncode(** *image*, *options*, *encoded* **)** **As Long**

It is the same as [**TryEncodeJpeg**](SkData#tryencodejpeg) of the **SkData**, with the two fields of *options* as its arguments.

## See Also

- [SkJpegEncoderOptions](SkJpegEncoderOptions) type
- [SkPngEncoder](SkPngEncoder) module
- [SkData](SkData) type
