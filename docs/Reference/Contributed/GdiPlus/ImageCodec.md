---
title: ImageCodec
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/ImageCodec
---

# ImageCodec
{: .no_toc }

The image encoders and decoders that GDI+ has installed, and the identifiers (class IDs) of the file formats, frame dimensions, encoder parameters and codecs.

A codec turns the pixels of a picture into the bytes of a file (an encoder) or back (a decoder). GDI+ comes with codecs for BMP, JPEG, GIF, TIFF and PNG, can read EMF, WMF and ICO files, and can use codecs that other programs install. The functions of this page list the codecs, and return the class IDs that [**GdiPlusImage.Save**](GdiPlusImage#save), [**GdiPlusImage.RawFormat**](GdiPlusImage#rawformat), [**GdiPlusImage.FrameCount**](GdiPlusImage#framecount) and [**GdiPlusImage.GetEncoderParameterList**](GdiPlusImage#getencoderparameterlist) work with. All of them are functions of the package, not members of a class, and each class ID is a **GDIP_UUID**. The page follows the GDI+ [ImageCodecInfo](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusimaging/nl-gdiplusimaging-imagecodecinfo) structure and the flat functions that list the codecs.

* TOC
{:toc}

## Listing the codecs

### GetImageEncoders, GetImageDecoders

Syntax: *codecs* **= GetImageEncoders**( )

Syntax: *codecs* **= GetImageDecoders**( )

<!-- test: Im_CodecTests.GetImageEncoders_ReturnsTheInstalledEncoders, Im_CodecTests.GetImageDecoders_ReturnsTheInstalledDecoders -->
Return an array of [**GpImageCodecInfo**](Types/GpImageCodecInfo) that starts at 0, with one element for each installed encoder or decoder.
<!-- /test -->

If GDI+ cannot list the codecs, the array has no elements, and no error is raised.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim codecs() As GpImageCodecInfo = GetImageEncoders()
Dim i As Long
For i = 0 To UBound(codecs)
    Debug.Print codecs(i).FormatDescription & " " & codecs(i).MimeType
Next
' Output:
' BMP image/bmp
' JPEG image/jpeg
' GIF image/gif
' TIFF image/tiff
' PNG image/png
```

### GetImageEncodersSize, GetImageDecodersSize

Syntax: *status* **= GetImageEncodersSize**( *numEncoders*, *size* )

Syntax: *status* **= GetImageEncoders**( *numEncoders*, *size*, *encoders* )

Syntax: *status* **= GetImageDecodersSize**( *numDecoders*, *size* )

Syntax: *status* **= GetImageDecoders**( *numDecoders*, *size*, *decoders* )

*numEncoders*, *numDecoders*
: *required* A **Long** that receives the number of codecs (the **Size** functions) or holds that number (the others).

*size*
: *required* A **Long** that receives the number of bytes the list takes, or holds it.

*encoders*, *decoders*
: *required* The first **Byte** of a buffer of *size* bytes, passed by reference.

<!-- test: Im_CodecTests.GetImageEncodersSize_ListsTheEncodersInABuffer -->
These are direct declarations of the GDI+ functions, and return a [**GpStatus**](Enumerations/GpStatus). A program rarely needs them, since the functions above call them. The buffer receives *numEncoders* or *numDecoders* consecutive [**GpImageCodecInfoNative**](Types/GpImageCodecInfo#gpimagecodecinfonative) structures, followed by the strings and signatures they point to, so it must exist for as long as those are used.
<!-- /test -->

## Format and codec IDs

The functions below take no arguments and return the **GDIP_UUID** of what their name says. Two IDs are compared by a field, for instance `fmt.Data1 = ImageFormatPNG().Data1`.

### Image format IDs

The IDs of the file formats, which **GdiPlusImage.RawFormat** returns and a **GpImageCodecInfo** holds in its **FormatID**.

| Function | Format |
|:---------|:-------|
| **ImageFormatUndefined** | No known format. |
| **ImageFormatMemoryBMP** | A bitmap in memory, not from a file. |
| **ImageFormatBMP** | Windows bitmap. |
| **ImageFormatEMF** | Enhanced metafile. |
| **ImageFormatWMF** | Windows metafile. |
| **ImageFormatJPEG** | JPEG. |
| **ImageFormatPNG** | Portable Network Graphics. |
| **ImageFormatGIF** | Graphics Interchange Format. |
| **ImageFormatTIFF** | Tagged Image File Format. |
| **ImageFormatEXIF** | EXIF. |
| **ImageFormatIcon** | Windows icon. |
| **ImageFormatHEIF** | HEIF (needs GDI+ 1.1 and a codec). |
| **ImageFormatWEBP** | WebP (needs GDI+ 1.1 and a codec). |

### Image codec IDs

The class IDs of the built-in codecs, which a **GpImageCodecInfo** holds in its **Clsid**. Those of the encoders are the *clsidEncoder* argument of [**GdiPlusImage.Save**](GdiPlusImage#save).

| Function | Codec |
|:---------|:------|
| **ImageCodecBMP** | The BMP encoder. |
| **ImageCodecJPG** | The JPEG encoder. |
| **ImageCodecGIF** | The GIF encoder. |
| **ImageCodecTIF** | The TIFF encoder. |
| **ImageCodecPNG** | The PNG encoder. |
| **ImageCodecICO** | The icon decoder. GDI+ has no icon encoder, so **Save** does not take this ID. |

### Frame dimension IDs

The kinds of frames of a multi-frame picture, for [**GdiPlusImage.FrameCount**](GdiPlusImage#framecount) and [**GdiPlusImage.SelectActiveFrame**](GdiPlusImage#selectactiveframe).

| Function | Frames are |
|:---------|:-----------|
| **FrameDimensionTime** | The pictures of an animation, such as a GIF. |
| **FrameDimensionPage** | The pages of a document, such as a TIFF. |
| **FrameDimensionResolution** | The same picture at several resolutions. |

### Property set IDs

| Function | Property set |
|:---------|:-------------|
| **FormatIDImageInformation** | The image information properties of a file. |
| **FormatIDJpegAppHeaders** | The application headers of a JPEG file. |

### Other IDs

**CodecIImageBytes** returns the interface ID of [**IImageBytes**](IImageBytes).

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Debug.Print Hex$(ImageCodecPNG().Data1)
Debug.Print Hex$(ImageFormatPNG().Data1)
Debug.Print Hex$(FrameDimensionPage().Data1)

Dim bmp As Bitmap = Bitmap(4, 4)
Debug.Print bmp.RawFormat.Data1 = ImageFormatMemoryBMP().Data1
Debug.Print bmp.RawFormat.Data1 = ImageFormatPNG().Data1
' Output:
' 557CF406
' B96B3CAF
' 7462DC86
' True
' False
```

## Encoder parameters

An encoder accepts parameters, such as the quality of a JPEG. Each parameter is named by one of the IDs below and is passed to [**GdiPlusImage.Save**](GdiPlusImage#save) as a [**GpEncoderParameter**](Types/GpEncoderParameter). [**GdiPlusImage.GetEncoderParameterList**](GdiPlusImage#getencoderparameterlist) lists the parameters that an encoder accepts.

| Function | Parameter |
|:---------|:----------|
| **EncoderCompression** | The compression method ([**GpEncoderValue**](Enumerations/GpEncoderValue)). |
| **EncoderColorDepth** | The bits per pixel. |
| **EncoderScanMethod** | Interlaced or progressive. |
| **EncoderVersion** | The version of the format. |
| **EncoderRenderMethod** | How a progressive JPEG is rendered. |
| **EncoderQuality** | The quality, 0 to 100 for JPEG. |
| **EncoderTransformation** | A lossless JPEG transformation. |
| **EncoderLuminanceTable**, **EncoderChrominanceTable** | The quantization tables of a JPEG. |
| **EncoderSaveFlag** | Whether the save starts, continues or ends a multi-frame file. |
| **EncoderColorSpace**, **EncoderImageItems**, **EncoderSaveAsCMYK** | Colour space, extra data items and CMYK saving (GDI+ 1.1). |

## Example

The example finds the encoder for a file name extension, and saves a picture with it.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim path As String = Environ$("TEMP") & "\tbdocs-gdiplus-codec.gif"
Dim bmp As Bitmap = Bitmap(4, 4)

Dim codecs() As GpImageCodecInfo = GetImageEncoders()
Dim i As Long
For i = 0 To UBound(codecs)
    If InStr(1, codecs(i).FilenameExtension, "*.gif", vbTextCompare) > 0 Then
        Debug.Print codecs(i).CodecName
        bmp.Save path, codecs(i).Clsid
    End If
Next

Dim img As GdiPlusImage = GdiPlusImage(path)
Debug.Print img.RawFormat.Data1 = ImageFormatGIF().Data1
Set img = Nothing
Kill path
' Output:
' Built-in GIF Codec
' True
```

## See Also

- [GpImageCodecInfo](Types/GpImageCodecInfo) type
- [GpEncoderParameter](Types/GpEncoderParameter) type
- [GdiPlusImage](GdiPlusImage) class
- [IImageBytes](IImageBytes) interface
- [GpImageCodecFlags](Enumerations/GpImageCodecFlags) enumeration
- [GpEncoderValue](Enumerations/GpEncoderValue) enumeration
