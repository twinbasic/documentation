---
title: SkEncodedOrigin
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkEncodedOrigin
attribution: skia
---

# SkEncodedOrigin enumeration
{: .no_toc }

The orientation of a picture file: how the picture as it is stored is turned or mirrored to show it the right way up. The values are those of the orientation tag of EXIF, the data that a camera writes into a JPEG.

| Member | Value | Description |
|:-------|:------|:------------|
| **TopLeft**{: #TopLeft } | `1` | The right way up already. A file that has no EXIF data has this orientation. |
| **TopRight**{: #TopRight } | `2` | Mirrored from left to right. |
| **BottomRight**{: #BottomRight } | `3` | Turned by 180 degrees. |
| **BottomLeft**{: #BottomLeft } | `4` | Mirrored from top to bottom. |
| **LeftTop**{: #LeftTop } | `5` | Mirrored from top to bottom, then turned 90 degrees anticlockwise. |
| **RightTop**{: #RightTop } | `6` | Turned 90 degrees clockwise. |
| **RightBottom**{: #RightBottom } | `7` | Mirrored from top to bottom, then turned 90 degrees clockwise. |
| **LeftBottom**{: #LeftBottom } | `8` | Turned 90 degrees anticlockwise. |

The last four members turn the picture on its side: the image that [**GetImage**](../SkCodec#getimage) of an [**SkCodec**](../SkCodec) gives, turned the right way up, is as wide as the stored picture is high.

Write a member with the name of the enumeration, as `SkEncodedOrigin.TopLeft`.

## Example

This example encodes a JPEG 16 pixels wide and 8 high, red on its left half, and writes the orientation **RightTop** into it. Decoded, it is 8 pixels wide and 16 high, red on its top half.

```tb check_build check_run
Dim surface As SkSurface
surface.MakeRasterN32Premul 16, 8
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF
Dim paint As SkPaint
paint.Color = &HFFFF0000
Dim r As SkRect
r.SetLTRB 0, 0, 8, 8
canvas.DrawRect r, paint
Dim image As SkImage
surface.MakeImageSnapshot image
Dim jpeg As SkData
Dim options As SkJpegEncoderOptions
SkJpegEncoder.Encode image, options, jpeg

' An EXIF segment whose orientation tag is 6, RightTop
Dim exif As Variant
exif = Array(&HFF, &HE1, 0, 34, &H45, &H78, &H69, &H66, 0, 0, _
    &H49, &H49, &H2A, 0, 8, 0, 0, 0, _
    1, 0, &H12, 1, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, _
    0, 0, 0, 0)
Dim plain() As Byte
jpeg.CopyToBytes plain
Dim bytes() As Byte
ReDim bytes(0 To UBound(plain) + UBound(exif) + 1)
Dim i As Long, n As Long
bytes(0) = plain(0)
bytes(1) = plain(1)
n = 2
For i = 0 To UBound(exif)
    bytes(n) = exif(i)
    n = n + 1
Next
For i = 2 To UBound(plain)
    bytes(n) = plain(i)
    n = n + 1
Next
Dim turned As SkData
turned.MakeFromBytes bytes

Dim codec As SkCodec
codec.MakeFromData turned
Debug.Print codec.GetOrigin() = SkEncodedOrigin.RightTop    ' True
Dim decoded As SkImage
codec.GetImage decoded
Debug.Print decoded.Width() & " x " & decoded.Height()    ' 8 x 16

Dim px(0 To 127) As Long
Dim info As SkImageInfo
info.MakeN32Premul 8, 16
Dim pixels As SkPixmap
pixels.Reset info, VarPtr(px(0)), 512, 32
decoded.ReadPixels pixels
Debug.Print (px(2 * 8 + 4) And &HFF) < &H40    ' True
Debug.Print (px(13 * 8 + 4) And &HFF) > &HC0    ' True
```

The blue byte of each pixel tells red from white, which JPEG gives back only near its first value: a pixel in the top half has almost no blue, and one in the bottom half almost all.

## Used by

- [**SkCodecFrameInfo**](../SkCodecFrameInfo): [**Origin**](../SkCodecFrameInfo#origin) field
- [**SkCodec**](../SkCodec): [**GetOrigin**](../SkCodec#getorigin)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkCodec**](../SkCodec)
- [**SkCodecFrameInfo**](../SkCodecFrameInfo)
