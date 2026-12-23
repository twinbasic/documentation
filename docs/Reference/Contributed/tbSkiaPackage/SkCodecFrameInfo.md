---
title: SkCodecFrameInfo
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkCodecFrameInfo
---

# SkCodecFrameInfo type
{: .no_toc }

An **SkCodecFrameInfo** holds the size and the orientation of one frame of a picture file. [**GetFrameInfo**](SkCodec#getframeinfo) of an [**SkCodec**](SkCodec) fills it.

```tb check_build check_run
Dim surface As SkSurface
surface.MakeRasterN32Premul 30, 10
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF
Dim image As SkImage
surface.MakeImageSnapshot image
Dim jpeg As SkData
Dim options As SkJpegEncoderOptions
SkJpegEncoder.Encode image, options, jpeg

Dim codec As SkCodec
codec.MakeFromData jpeg
Dim info As SkCodecFrameInfo
codec.GetFrameInfo 0, info
Debug.Print info.Width & " x " & info.Height    ' 30 x 10
Debug.Print info.Origin = SkEncodedOrigin.TopLeft    ' True
```

[**Width**](#width) and [**Height**](#height) are the size before the frame is turned: for a frame whose [**Origin**](#origin) turns it by 90 degrees, the image that [**GetImage**](SkCodec#getimage) gives is **Height** wide and **Width** high.

It is a plain value, with its numbers as fields: `b = a` copies it.

* TOC
{:toc}

## Fields

### Height
{: .no_toc }

The height of the frame in pixels, as it is stored in the file. **Long**.

### Origin
{: .no_toc }

The orientation of the frame: how it is turned or mirrored to show it the right way up. [**SkEncodedOrigin**](Enumerations/SkEncodedOrigin). **SkEncodedOrigin.TopLeft** for a file that has no EXIF data.

### Width
{: .no_toc }

The width of the frame in pixels, as it is stored in the file. **Long**.

## See Also

- [SkCodec](SkCodec) type
- [SkEncodedOrigin](Enumerations/SkEncodedOrigin) enumeration
