---
title: SkCodec
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkCodec
attribution: skia
---

# SkCodec type
{: .no_toc }

An **SkCodec** decodes a picture file held in an [**SkData**](SkData): it says the file's format, how many frames it has and the size and orientation of each, and decodes any frame into an [**SkImage**](SkImage).

It decodes PNG, JPEG, BMP, GIF and ICO files. A GIF can hold several frames, each a picture of the animation; the others hold one. To decode the first frame of a file and nothing else, [**SkImages**](SkImages) is shorter.

```tb check_build check_run
Dim surface As SkSurface
surface.MakeRasterN32Premul 40, 20
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFF0000FF
Dim image As SkImage
surface.MakeImageSnapshot image
Dim png As SkData
SkPngEncoder.Encode image, png

Dim codec As SkCodec
codec.MakeFromData png
Debug.Print codec.GetEncodedFormat() = SkEncodedImageFormat.Png    ' True
Debug.Print codec.GetFrameCount()    ' 1

Dim info As SkCodecFrameInfo
codec.GetFrameInfo 0, info
Debug.Print info.Width & " x " & info.Height    ' 40 x 20

Dim decoded As SkImage
codec.GetImage decoded
Debug.Print decoded.Width() & " x " & decoded.Height()    ' 40 x 20
```

The codec keeps its own reference to the data, so the **SkData** can be released before the codec is.

Copies of an **SkCodec** share one codec. Copy with [**CopyFrom**](#copyfrom), and pass an **SkCodec** **ByRef**; the [conventions](./#conventions) of the package say why.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the variable hold the same codec as another **SkCodec**.

Syntax: *codec*.**CopyFrom** *source*

*source*
: *required* The **SkCodec** to share the codec of. One that holds no codec empties the variable.

### Dispose
{: .no_toc }

Releases the codec. It disappears when no other variable holds it. The variable then holds no codec.

Syntax: *codec*.**Dispose**

### GetEncodedFormat
{: .no_toc }

Returns the format of the encoded data. [**SkEncodedImageFormat**](Enumerations/SkEncodedImageFormat). **SkEncodedImageFormat.Unknown** when the variable holds no codec.

Syntax: *codec*.**GetEncodedFormat()** **As SkEncodedImageFormat**

### GetFrameCount
{: .no_toc }

Returns the number of frames in the picture. **Long**. `-1` when the variable holds no codec.

Syntax: *codec*.**GetFrameCount()** **As Long**

The frames are numbered from 0. A picture that is not animated has one frame.

```tb check_build check_run
' A GIF of 1 by 1 pixel, with two frames: red, then blue
Dim gif As Variant
gif = Array(&H47, &H49, &H46, &H38, &H39, &H61, 1, 0, 1, 0, &H80, 0, 0, _
    &HFF, 0, 0, 0, 0, &HFF, _
    &H21, &HF9, 4, 0, 10, 0, 0, 0, &H2C, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, &H44, 1, 0, _
    &H21, &HF9, 4, 0, 10, 0, 0, 0, &H2C, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, &H4C, 1, 0, _
    &H3B)
Dim bytes() As Byte
ReDim bytes(0 To UBound(gif))
Dim i As Long
For i = 0 To UBound(gif)
    bytes(i) = gif(i)
Next
Dim data As SkData
data.MakeFromBytes bytes

Dim codec As SkCodec
codec.MakeFromData data
Debug.Print codec.GetFrameCount()

Dim px(0 To 0) As Long
Dim info As SkImageInfo
info.MakeN32Premul 1, 1
Dim pixels As SkPixmap
pixels.Reset info, VarPtr(px(0)), 4, 4
Dim frame As SkImage
For i = 0 To codec.GetFrameCount() - 1
    codec.GetImage frame, i
    frame.ReadPixels pixels
    Debug.Print Hex$(px(0))
Next
' Output:
' 2
' FFFF0000
' FF0000FF
```

### GetFrameInfo
{: .no_toc }

Fills an [**SkCodecFrameInfo**](SkCodecFrameInfo) with the size and the orientation of a frame.

Syntax: *codec*.**GetFrameInfo** *frameIndex*, *info*

*frameIndex*
: *required* A **Long**: the number of the frame, from 0 to [**GetFrameCount**](#getframecount) minus 1.

*info*
: *required* The **SkCodecFrameInfo** to fill.

The size is that of the frame as it is stored, before it is turned the right way up: a JPEG stored on its side gives the width and height it was stored with. A *frameIndex* that names no frame, and a variable that holds no codec, raise run-time error 5.

### GetImage
{: .no_toc }

Decodes a frame into an [**SkImage**](SkImage). If the frame's orientation is not [**SkEncodedOrigin.TopLeft**](Enumerations/SkEncodedOrigin#TopLeft), the image is turned or mirrored the right way up.

Syntax: *codec*.**GetImage** *image* [ **,** *frameIndex* ] [ **,** *applyOrientation* ]

*image*
: *required* The **SkImage** to make. It is replaced only when the decoding succeeds.

*frameIndex*
: *optional* A **Long**: the number of the frame. `0`, the first frame, if omitted.

*applyOrientation*
: *optional* A **Boolean**. **True**, if omitted, turns the image the right way up; **False** gives the frame as it is stored.

When the frame cannot be decoded, run-time error 5 is raised; [**TryGetImage**](#trygetimage) returns the HRESULT instead. A *frameIndex* that names no frame fails, and so does a variable that holds no codec.

### GetOrigin
{: .no_toc }

Returns the orientation of a frame, as the picture's EXIF data gives it. [**SkEncodedOrigin**](Enumerations/SkEncodedOrigin). **SkEncodedOrigin.TopLeft** when the file has no EXIF data.

Syntax: *codec*.**GetOrigin(** [ *frameIndex* ] **)** **As SkEncodedOrigin**

*frameIndex*
: *optional* A **Long**: the number of the frame. `0` if omitted.

It is the [**Origin**](SkCodecFrameInfo#origin) that [**GetFrameInfo**](#getframeinfo) gives, and raises the same errors.

### Handle
{: .no_toc }

Returns the address of the codec's object of Skia, or `0` when the variable holds no codec. **LongPtr**. For the package's own use; see [Handles](./#handles).

Syntax: *codec*.**Handle()** **As LongPtr**

### IsNull
{: .no_toc }

Returns **True** when the variable holds no codec. **Boolean**.

Syntax: *codec*.**IsNull()** **As Boolean**

### MakeFromData
{: .no_toc }

Makes a codec for the picture that an [**SkData**](SkData) holds.

Syntax: *codec*.**MakeFromData** *data*

*data*
: *required* The **SkData** that holds the encoded picture.

When the data is not a picture in a format the codec decodes, run-time error 5 is raised; [**TryMakeFromData**](#trymakefromdata) returns the HRESULT instead. An **SkData** that holds no data, or no bytes, fails too. The variable is replaced only when the method succeeds.

### MakeFromFile
{: .no_toc }

Reads a file into an [**SkData**](SkData), as [**MakeFromFileName**](SkData#makefromfilename) does, and makes a codec for it, as [**MakeFromData**](#makefromdata) does.

Syntax: *codec*.**MakeFromFile** *filename*

*filename*
: *required* A **String** naming the file.

When the file cannot be read, or is not a picture the codec decodes, run-time error 5 is raised.

### TryGetImage
{: .no_toc }

Does what [**GetImage**](#getimage) does, and returns an HRESULT in place of raising an error: `0` when it succeeds. **Long**.

Syntax: *codec*.**TryGetImage(** *image* [ **,** *frameIndex* ] [ **,** *applyOrientation* ] **)** **As Long**

### TryMakeFromData
{: .no_toc }

Does what [**MakeFromData**](#makefromdata) does, and returns an HRESULT in place of raising an error: `0` when it succeeds. **Long**.

Syntax: *codec*.**TryMakeFromData(** *data* **)** **As Long**

```tb check_build check_run
Dim bytes(0 To 3) As Byte
bytes(0) = 1
Dim data As SkData
data.MakeFromBytes bytes
Dim codec As SkCodec
Debug.Print codec.TryMakeFromData(data) <> 0    ' True
Debug.Print codec.IsNull()    ' True
```

## See Also

- [SkData](SkData) type
- [SkImages](SkImages) module
- [SkImage](SkImage) type
- [SkCodecFrameInfo](SkCodecFrameInfo) type
- [SkEncodedImageFormat](Enumerations/SkEncodedImageFormat) enumeration
- [SkEncodedOrigin](Enumerations/SkEncodedOrigin) enumeration
