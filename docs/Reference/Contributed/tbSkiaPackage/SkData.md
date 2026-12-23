---
title: SkData
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkData
attribution: skia
---

# SkData type
{: .no_toc }

An **SkData** holds a block of bytes that cannot change once it is made: the contents of a file, a copy of bytes in memory, or a picture encoded as PNG, JPEG or BMP.

The encoders write an **SkData** --- [**SkPngEncoder**](SkPngEncoder), [**SkJpegEncoder**](SkJpegEncoder) and [**EncodeBmp**](#encodebmp) --- and the decoders read one: [**SkImages**](SkImages), [**SkCodec**](SkCodec) and [**SkImage**](SkImage). [**SaveToFile**](#savetofile) and [**MakeFromFileName**](#makefromfilename) move the bytes to and from a file, and [**MakeFromBytes**](#makefrombytes) and [**CopyToBytes**](#copytobytes) to and from an array of **Byte**.

```tb check_build check_run
Dim surface As SkSurface
surface.MakeRasterN32Premul 4, 2
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFF0000FF
Dim image As SkImage
surface.MakeImageSnapshot image

Dim png As SkData
SkPngEncoder.Encode image, png
Dim bytes() As Byte
png.CopyToBytes bytes
Debug.Print Chr$(bytes(1)) & Chr$(bytes(2)) & Chr$(bytes(3))    ' PNG

Dim path As String
path = Environ$("TEMP") & "\blue.png"
png.SaveToFile path
Dim back As SkData
back.MakeFromFileName path
Debug.Print back.Size() = png.Size()    ' True
```

A PNG file starts with a byte of `&H89` and the letters `PNG`.

The methods that make the bytes --- the **Make** methods and the encoders --- replace what the variable held. When one fails, the variable keeps what it held before.

Copies of an **SkData** share one block of bytes, which lasts until no variable holds it. Copy with [**CopyFrom**](#copyfrom), and pass an **SkData** **ByRef**; the [conventions](./#conventions) of the package say why.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the variable hold the same bytes as another **SkData**. The bytes are not copied: both variables refer to them.

Syntax: *data*.**CopyFrom** *source*

*source*
: *required* The **SkData** to share the bytes of. One that holds no data empties the variable.

### CopyToBytes
{: .no_toc }

Copies the bytes into an array of **Byte**, which is dimensioned from 0 to [**Size**](#size) minus 1.

Syntax: *data*.**CopyToBytes** *bytes*

*bytes*
: *required* The array of **Byte** to fill. It is erased when the data holds no bytes.

A variable that holds no data raises run-time error 5.

### Data
{: .no_toc }

Returns the address of the bytes in memory. **LongPtr**. `0` when the variable holds no data.

Syntax: *data*.**Data()** **As LongPtr**

The bytes at the address are read only, and stay at that address while any variable holds them.

### Dispose
{: .no_toc }

Releases the bytes. They disappear when no other variable holds them. The variable then holds no data.

Syntax: *data*.**Dispose**

### EncodeBmp
{: .no_toc }

Makes the data a BMP file of an image: 24 bits a pixel, with no alpha. The image is drawn over an opaque background colour first, so that a pixel that is transparent in the image has the background's colour.

Syntax: *data*.**EncodeBmp** *image* [ **,** *backgroundColor* ]

*image*
: *required* The [**SkImage**](SkImage) to encode.

*backgroundColor*
: *optional* A **Long** colour, `&HAARRGGBB`, whose alpha is `&HFF`. Opaque white, `&HFFFFFFFF`, if omitted.

When encoding fails, run-time error 5 is raised; [**TryEncodeBmp**](#tryencodebmp) returns the HRESULT instead. An image that holds no pixels and a background colour that is not opaque both fail.

```tb check_build check_run
Dim surface As SkSurface
surface.MakeRasterN32Premul 2, 2
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &H00000000
Dim image As SkImage
surface.MakeImageSnapshot image

Dim bmp As SkData
bmp.EncodeBmp image, &HFF00FF00
Dim back As SkImage
back.MakeFromEncodedData bmp

Dim px(0 To 3) As Long
Dim info As SkImageInfo
info.MakeN32Premul 2, 2
Dim pixels As SkPixmap
pixels.Reset info, VarPtr(px(0)), 16, 8
back.ReadPixels pixels
Debug.Print Hex$(px(0))    ' FF00FF00
```

The surface is transparent, so the BMP has the background colour in every pixel.

### Handle
{: .no_toc }

Returns the address of the data's object of Skia, or `0` when the variable holds no data. **LongPtr**. For the package's own use; see [Handles](./#handles).

Syntax: *data*.**Handle()** **As LongPtr**

### IsNull
{: .no_toc }

Returns **True** when the variable holds no data. **Boolean**.

Syntax: *data*.**IsNull()** **As Boolean**

Data of no bytes is not null: after `data.MakeWithCopy 0, 0`, **IsNull** returns **False** and [**Size**](#size) returns `0`.

### MakeFromBytes
{: .no_toc }

Makes the data a copy of the elements of an array of **Byte**, from its lower bound to its upper bound.

Syntax: *data*.**MakeFromBytes** *bytes*

*bytes*
: *required* A dimensioned array of **Byte**.

The array can change or disappear afterwards: the data holds a copy.

### MakeFromFileName
{: .no_toc }

Makes the data a copy of the contents of a file.

Syntax: *data*.**MakeFromFileName** *filename*

*filename*
: *required* A **String** naming the file.

When the file cannot be read, run-time error 5 is raised, and its description gives the HRESULT of the Windows error, such as `&H80070002` when the file does not exist. [**TryMakeFromFileName**](#trymakefromfilename) returns the HRESULT instead. An empty *filename*, or one that holds `ChrW(0)`, fails with `&H80070057`.

### MakeWithCopy
{: .no_toc }

Makes the data a copy of bytes in memory.

Syntax: *data*.**MakeWithCopy** *bytesPtr*, *byteCount*

*bytesPtr*
: *required* A **LongPtr**: the address of the first byte.

*byteCount*
: *required* A **LongLong**: the number of bytes to copy. `0` makes data of no bytes; a value below 0 fails with `&H80070057`.

When it fails, run-time error 5 is raised; [**TryMakeWithCopy**](#trymakewithcopy) returns the HRESULT instead.

### SaveToFile
{: .no_toc }

Writes the bytes to a file, in place of the file's contents if it exists.

Syntax: *data*.**SaveToFile** *filename*

*filename*
: *required* A **String** naming the file.

When the file cannot be written, run-time error 5 is raised, and its description gives the HRESULT of the Windows error, such as `&H80070003` when the folder does not exist. [**TrySaveToFile**](#trysavetofile) returns the HRESULT instead. A variable that holds no data, an empty *filename*, and one that holds `ChrW(0)` fail with `&H80070057`.

```tb check_build check_run
Dim big(0 To 99) As Byte, small(0 To 9) As Byte
Dim data As SkData
Dim path As String
path = Environ$("TEMP") & "\skdata.bin"
data.MakeFromBytes big
data.SaveToFile path
data.MakeFromBytes small
data.SaveToFile path
Debug.Print FileLen(path)    ' 10
```

### Size
{: .no_toc }

Returns the number of bytes. **LongLong**. `0` when the variable holds no data.

Syntax: *data*.**Size()** **As LongLong**

### TryEncodeBmp
{: .no_toc }

Does what [**EncodeBmp**](#encodebmp) does, and returns an HRESULT in place of raising an error: `0` when it succeeds. **Long**.

Syntax: *data*.**TryEncodeBmp(** *image* [ **,** *backgroundColor* ] **)** **As Long**

### TryEncodeJpeg
{: .no_toc }

Makes the data a JPEG file of an image, and returns an HRESULT: `0` when it succeeds. **Long**. [**SkJpegEncoder**](SkJpegEncoder) calls it, and describes the encoding.

Syntax: *data*.**TryEncodeJpeg(** *image*, *quality*, *backgroundColor* **)** **As Long**

*image*
: *required* The [**SkImage**](SkImage) to encode.

*quality*
: *required* A **Long** from 0, the lowest quality and the smallest file, to 100, the highest.

*backgroundColor*
: *required* A **Long** colour, `&HAARRGGBB`, whose alpha is `&HFF`. A JPEG has no alpha, so the image is drawn over this colour first.

The fields of an [**SkJpegEncoderOptions**](SkJpegEncoderOptions) hold the same two values.

### TryEncodePng
{: .no_toc }

Makes the data a PNG file of an image, and returns an HRESULT: `0` when it succeeds. **Long**. [**SkPngEncoder**](SkPngEncoder) calls it, and describes the encoding.

Syntax: *data*.**TryEncodePng(** *image* **)** **As Long**

*image*
: *required* The [**SkImage**](SkImage) to encode.

### TryMakeFromFileName
{: .no_toc }

Does what [**MakeFromFileName**](#makefromfilename) does, and returns an HRESULT in place of raising an error: `0` when it succeeds. **Long**.

Syntax: *data*.**TryMakeFromFileName(** *filename* **)** **As Long**

```tb check_build check_run
Dim data As SkData
Dim hr As Long
hr = data.TryMakeFromFileName(Environ$("TEMP") & "\no such file.png")
Debug.Print Hex$(hr)    ' 80070002
Debug.Print data.IsNull()    ' True
```

### TryMakeWithCopy
{: .no_toc }

Does what [**MakeWithCopy**](#makewithcopy) does, and returns an HRESULT in place of raising an error: `0` when it succeeds. **Long**.

Syntax: *data*.**TryMakeWithCopy(** *bytesPtr*, *byteCount* **)** **As Long**

### TrySaveToFile
{: .no_toc }

Does what [**SaveToFile**](#savetofile) does, and returns an HRESULT in place of raising an error: `0` when it succeeds. **Long**.

Syntax: *data*.**TrySaveToFile(** *filename* **)** **As Long**

## See Also

- [SkPngEncoder](SkPngEncoder) module
- [SkJpegEncoder](SkJpegEncoder) module
- [SkImages](SkImages) module
- [SkCodec](SkCodec) type
- [CheckCodecResult](Skia#checkcodecresult) procedure
