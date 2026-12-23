---
title: SkJpegEncoderOptions
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkJpegEncoderOptions
attribution: skia
---

# SkJpegEncoderOptions type
{: .no_toc }

An **SkJpegEncoderOptions** holds the quality of a JPEG file and the colour that its transparent pixels are given. [**Encode**](SkJpegEncoder#encode) of [**SkJpegEncoder**](SkJpegEncoder) takes it.

```tb check_build check_run
Dim options As SkJpegEncoderOptions
Debug.Print options.Quality    ' 100
Debug.Print Hex$(options.BackgroundColor)    ' FFFFFFFF
options.Quality = 80
Dim copy As SkJpegEncoderOptions
copy = options
Debug.Print copy.Quality    ' 80
```

A new **SkJpegEncoderOptions** has the highest quality, 100, and a white background. It is a plain value, with its numbers as fields: `b = a` copies it.

* TOC
{:toc}

## Fields

### BackgroundColor
{: .no_toc }

The colour that the image is drawn over before it is encoded. **Long**, written `&HAARRGGBB`. Opaque white, `&HFFFFFFFF`, in new options.

A JPEG has no alpha: every pixel is opaque. A pixel of the image that is transparent gets this colour, and one that is partly transparent a mix of its own colour and this one. The colour must be opaque, with an alpha of `&HFF`; encoding with any other fails.

### Quality
{: .no_toc }

The quality of the JPEG, from 0, the lowest quality and the smallest file, to 100, the highest quality and the largest file. **Long**. `100` in new options.

Encoding with a value below 0 or above 100 fails.

## See Also

- [SkJpegEncoder](SkJpegEncoder) module
- [TryEncodeJpeg](SkData#tryencodejpeg) method
