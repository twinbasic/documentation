---
title: GpImageCodecInfo
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/GpImageCodecInfo
symbols:
  - GpImageCodecInfo
  - GpImageCodecInfoNative
---

# GpImageCodecInfo type
{: .no_toc }

A description of an image codec: its class ID, the format it handles, its names and its capabilities.

[**GetImageEncoders**](../ImageCodec#listing-the-codecs) and **GetImageDecoders** return arrays of this type. It mirrors the GDI+ [ImageCodecInfo](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusimaging/nl-gdiplusimaging-imagecodecinfo) class. A **GpImageCodecInfo** holds its own texts and signatures, so it can be copied and kept.

* TOC
{:toc}

## Fields

<!-- test: Im_CodecTests.Text_PropertiesHaveNoTerminatingNull, Im_CodecTests.Text_PropertiesHoldTheTextBeforeTheNull, Im_CodecTests.SigPattern_Png_IsTheSignatureOfAPngFile -->

| Field | Type | Meaning |
|:------|:-----|:--------|
| **Clsid** | **GDIP_UUID** | The class ID of the codec. For an encoder it is the *clsidEncoder* argument of [**GdiPlusImage.Save**](../GdiPlusImage#save). |
| **FormatID** | **GDIP_UUID** | The ID of the file format, such as the value of **ImageFormatPNG**( ). |
| **CodecName** | **String** | The name of the codec, for example `Built-in PNG Codec`. |
| **DllName** | **String** | The file that holds the codec. It is empty for the built-in codecs. |
| **FormatDescription** | **String** | The name of the format, for example `PNG`. |
| **FilenameExtension** | **String** | The file name patterns, separated by semicolons, for example `*.PNG`. |
| **MimeType** | **String** | The MIME type, for example `image/png`. |
| **Flags** | [**GpImageCodecFlags**](../Enumerations/GpImageCodecFlags) | The capabilities, as a combination of flags. |
| **Version** | **Long** | The version of the codec. |
| **SigCount** | **Long** | The number of [signatures](#signature-properties). |
| **SigSize** | **Long** | The number of bytes of each signature. |

<!-- /test -->

## Capability properties

Syntax: *b* **=** *info*.**IsEncoder**

Each property is **True** when the matching flag of [**GpImageCodecFlags**](../Enumerations/GpImageCodecFlags) is set in **Flags**:

| Property | Means |
|:---------|:------|
| **IsEncoder** | The codec can write the format. |
| **IsDecoder** | The codec can read the format. |
| **IsSupportBitmap** | It handles raster pictures. |
| **IsSupportVector** | It handles vector pictures. |
| **IsSeekableEncode** | The encoder needs a stream that can seek. |
| **IsBlockingDecode** | The decoder reads the whole stream before it returns. |
| **IsBuiltin** | The codec is built into GDI+. |
| **IsSystem** | The codec is installed in the system. |
| **IsUser** | The codec is installed by a user. |

<!-- test: bug udt-array-element-method-call-crash -->
> [!WARNING] BETA 1063
> Reading a *property* of an element of an array of codecs, such as `codecs(0).IsEncoder`, ends the program. This is a defect of twinBASIC. Copy the element into a variable first, and read the property of the variable, as the sample does. A field, such as `codecs(0).MimeType`, can be read directly.

## Signature properties

Syntax: *bytes* **=** *info*.**SigPattern**( *index* )

Syntax: *bytes* **=** *info*.**SigMask**( *index* )

*index*
: *required* The number of the signature, from 0 to **SigCount** - 1. Another number gives an array with no elements.

<!-- test: Im_CodecTests.SigPattern_Png_IsTheSignatureOfAPngFile -->
A decoder recognises a file by its first bytes: a signature is a pattern of bytes and a mask that selects the bytes that count. Both properties return an array of **Byte** that starts at 0 and has **SigSize** elements. The PNG codec has one signature, with the eight bytes `&H89 &H50 &H4E &H47 &H0D &H0A &H1A &H0A`, and a mask in which every byte is `&HFF`.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim codecs() As GpImageCodecInfo = GetImageDecoders()
Dim i As Long
For i = 0 To UBound(codecs)
    If codecs(i).MimeType = "image/png" Then
        Dim info As GpImageCodecInfo = codecs(i)
        Debug.Print info.CodecName & " " & info.IsDecoder & " " & info.IsBuiltin & " " & info.IsSystem
        Debug.Print info.SigCount & " signature of " & info.SigSize & " bytes"
        Dim sig() As Byte = info.SigPattern(0)
        Debug.Print Hex$(sig(0)) & " " & Hex$(sig(1)) & " " & Hex$(sig(2)) & " " & Hex$(sig(3))
    End If
Next
' Output:
' Built-in PNG Codec True True False
' 1 signature of 8 bytes
' 89 50 4E 47
```

## GpImageCodecInfoNative

The structure that GDI+ itself fills. The package makes a **GpImageCodecInfo** from it. A program needs it only to call the [flat functions](../ImageCodec#getimageencoderssize-getimagedecoderssize) that list the codecs into a buffer. The fields that point to text or signatures point into that buffer, and are valid only as long as it exists.

| Field | Type | Meaning |
|:------|:-----|:--------|
| **Clsid**, **FormatID** | **GDIP_UUID** | As in **GpImageCodecInfo**. |
| **CodecName**, **DllName**, **FormatDescription**, **FilenameExtension**, **MimeType** | **LongPtr** | The addresses of the texts, which are UTF-16 and end with a NUL. |
| **Flags**, **Version**, **SigCount**, **SigSize** | | As in **GpImageCodecInfo**. |
| **SigPattern**, **SigMask** | **LongPtr** | The addresses of the bytes of all the signatures, one after another. |

## See Also

- [ImageCodecInfo](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusimaging/nl-gdiplusimaging-imagecodecinfo) -- Microsoft's documentation of the GDI+ class
- [ImageCodec](../ImageCodec) -- the codec lists
- [GpImageCodecFlags](../Enumerations/GpImageCodecFlags) enumeration
