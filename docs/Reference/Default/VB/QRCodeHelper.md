---
title: QRCodeHelper
parent: VB Package
permalink: /tB/Packages/VB/QRCodeHelper
has_toc: false
---

# QRCodeHelper module
{: .no_toc }

The functions that encode a QR code and draw it as a picture. The [**QRCode**](QRCode/) control is built on them, and code can call them with no control on a form: to make a QR code picture for a report or a file, or to read the modules of a code and draw them itself.

The module is the VbQRCodegen library, a port of Project Nayuki's QR Code generator. It is part of a project only while the project's **QRCode Control** [feature flag](../../IDE/Project-Settings#feature-flags) is on, as it is by default.

```tb check_run
Dim qr() As Byte
Debug.Print QRCodegenEncode("HELLO WORLD", qr)   ' True
Debug.Print QRCodegenGetSize(qr)                 ' 21
Debug.Print QRCodegenGetModule(qr, 0, 0)         ' True

Dim pic As StdPicture
Set pic = QRCodegenBarcode("HELLO WORLD")
Debug.Print pic.Type = vbPicTypeEMetafile        ' True
```

* TOC
{:toc}

## An encoded QR code

[**QRCodegenEncode**](#qrcodegenencode) and [**QRCodegenEncodeSegments**](#qrcodegenencodesegments) write the code they make into a **Byte()** array that the caller passes. [**QRCodegenGetSize**](#qrcodegengetsize), [**QRCodegenGetModule**](#qrcodegengetmodule), [**QRCodegenDebugDump**](#qrcodegendebugdump) and [**QRCodegenConvertToPicture**](#qrcodegenconverttopicture) read that array. The first byte of the array is the number of modules along a side of the code; read the rest through these functions only.

A code is square. Version 1 has 21 modules along a side and version 40 has 177.

## Segments

A QR code holds its data as one or more *segments*, each in a mode: digits only, the 45 characters of the alphanumeric set, or bytes. A mode that fits the data more closely takes fewer modules. [**QRCodegenEncode**](#qrcodegenencode) makes one segment from its text, in the most compact mode that can hold all of it. Code that knows its data has parts of different kinds --- a long number after a short text, for example --- makes a segment for each part with the **QRCodegenMake…** functions and encodes them with [**QRCodegenEncodeSegments**](#qrcodegenencodesegments):

```tb check_run
Dim seg(0 To 1) As QRCodegenSegment
seg(0) = QRCodegenMakeAlphanumeric("ORDER ")
seg(1) = QRCodegenMakeNumeric("0012345678901234")
Debug.Print seg(1).Mode = vbQRCodegenModeNumeric   ' True
Debug.Print seg(1).NumChars                        ' 16

Dim qr() As Byte
Debug.Print QRCodegenEncodeSegments(seg, qr)       ' True
Debug.Print QRCodegenGetSize(qr)                   ' 21
```

## Types

### QRCodegenEccConstants
{: .no_toc }

The error-correction level of a code: how much of it can be damaged and still be read.

| Constant                   | Value | Approx. recovery |
|----------------------------|-------|------------------|
| **vbQRCodegenEccLow**      | 0     | 7%               |
| **vbQRCodegenEccMedium**   | 1     | 15%              |
| **vbQRCodegenEccQuartile** | 2     | 25%              |
| **vbQRCodegenEccHigh**     | 3     | 30%              |

### QRCodegenMaskConstants
{: .no_toc }

The mask applied to a code's modules. **vbQRCodegenMaskAuto** (-1) tries the eight masks and keeps the one with the lowest penalty score; **vbQRCodegenMask0** (0) to **vbQRCodegenMask7** (7) each name one mask.

### QRCodegenMode
{: .no_toc }

The mode of a segment.

| Constant                        | Value | A segment of |
|---------------------------------|-------|--------------|
| **vbQRCodegenModeNumeric**      | 1     | Digits. |
| **vbQRCodegenModeAlphanumeric** | 2     | Characters of the alphanumeric set: the digits, the capital letters `A` to `Z`, the space, and `$`, `%`, `*`, `+`, `-`, `.`, `/` and `:`. |
| **vbQRCodegenModeByte**         | 4     | Bytes. |
| **vbQRCodegenModeEci**          | 7     | An Extended Channel Interpretation designator, which says how a reader interprets the bytes of the segments after it. |
| **vbQRCodegenModeKanji**        | 8     | Kanji characters. No function of the module makes a segment in this mode. |

### QRCodegenSegment
{: .no_toc }

One segment of a code's data, as the **QRCodegenMake…** functions return it. A user-defined type with these fields:

| Field | Type | Holds |
|-------|------|-------|
| **Mode** | [**QRCodegenMode**](#qrcodegenmode) | The segment's mode. |
| **NumChars** | **Long** | The number of characters, or of bytes, that the segment encodes. |
| **Data** | **Byte()** | The encoded bits, most significant bit first. |
| **BitLength** | **Long** | The number of bits of **Data** in use. |

## Functions

### QRCodegenBarcode
{: .no_toc }

Encodes a text or a byte array and returns the QR code as a picture. It calls [**QRCodegenEncode**](#qrcodegenencode) and then [**QRCodegenConvertToPicture**](#qrcodegenconverttopicture). Returns **Nothing** when the data does not fit.

Syntax: **QRCodegenBarcode**( *TextOrByteArray* [, *ForeColor* [, *ModuleSize* [, *SquareModules* [, *Ecl* [, *MinVersion* [, *MaxVersion* [, *Mask* [, *BoostEcl* ] ] ] ] ] ] ] ] ) **As StdPicture**

*TextOrByteArray*
: *required* The data, as for [**QRCodegenEncode**](#qrcodegenencode).

*ForeColor*, *ModuleSize*, *SquareModules*
: *optional* How the picture is drawn, as for [**QRCodegenConvertToPicture**](#qrcodegenconverttopicture).

*Ecl*, *MinVersion*, *MaxVersion*, *Mask*, *BoostEcl*
: *optional* How the data is encoded, as for [**QRCodegenEncode**](#qrcodegenencode).

### QRCodegenCalcSegmentBufferSize
{: .no_toc }

Returns the number of bytes that the data of a segment takes, or 2147483647 when a segment cannot hold that many characters.

Syntax: **QRCodegenCalcSegmentBufferSize**( *eMode*, *lNumChars* ) **As Long**

*eMode*
: *required* The segment's mode, a member of [**QRCodegenMode**](#qrcodegenmode).

*lNumChars*
: *required* A **Long**: the number of characters, or of bytes in byte mode.

```tb check_run
Debug.Print QRCodegenCalcSegmentBufferSize(vbQRCodegenModeNumeric, 5)     ' 3
Debug.Print QRCodegenCalcSegmentBufferSize(vbQRCodegenModeByte, 100000)   ' 2147483647
```

### QRCodegenConvertToData
{: .no_toc }

Returns the data of a picture as a **Byte()** array, as the picture saves itself to a stream. An empty array for **Nothing**.

Syntax: **QRCodegenConvertToData**( *pPicture* [, *NewWidth*, *NewHeight* ] ) **As Byte()**

*pPicture*
: *required* The picture, an **IPicture**.

*NewWidth*, *NewHeight*
: *optional* **Long** values. With both above zero, the picture is first drawn into a bitmap of that size in pixels with [**QRCodegenResizePicture**](#qrcodegenresizepicture), and the result holds that bitmap.

### QRCodegenConvertToPicture
{: .no_toc }

Draws an encoded QR code and returns it as a picture: an enhanced metafile, which scales to any size without loss.

Syntax: **QRCodegenConvertToPicture**( *baQrCode* [, *ForeColor* [, *ModuleSize* [, *SquareModules* ] ] ] ) **As StdPicture**

*baQrCode*
: *required* The [encoded code](#an-encoded-qr-code).

*ForeColor*
: *optional* The colour of the dark modules, an **OLE_COLOR**. Default **vbBlack**.

*ModuleSize*
: *optional* A **Long**: the size of one module in the picture, in twips. Default 120. The picture is one module wider and taller than the code, which leaves a margin of half a module on each side.

*SquareModules*
: *optional* A **Boolean**: whether each module is drawn as a square. Default **False**, which draws round modules. The [**QRCode**](QRCode/#squaremodules) control's own default is **True**.

### QRCodegenDebugDump
{: .no_toc }

Returns an encoded QR code as text, one line for each row of modules, the lines separated by **vbCrLf**. A dark module is `##` and a light one is two spaces; the spaces at the end of a line are left out.

Syntax: **QRCodegenDebugDump**( *baQrCode* ) **As String**

*baQrCode*
: *required* The [encoded code](#an-encoded-qr-code).

```tb check_run
Dim qr() As Byte
QRCodegenEncode "HELLO WORLD", qr
Dim rows() As String = Split(QRCodegenDebugDump(qr), vbCrLf)
Debug.Print UBound(rows) + 1     ' 21
Debug.Print Left$(rows(0), 14)   ' ##############
```

### QRCodegenEncode
{: .no_toc }

Encodes a text or a byte array as a QR code. Returns **True** when the data fits, and **False** otherwise.

Syntax: **QRCodegenEncode**( *TextOrByteArray*, *baQrCode* [, *Ecl* [, *MinVersion* [, *MaxVersion* [, *Mask* [, *BoostEcl* ] ] ] ] ] ) **As Boolean**

*TextOrByteArray*
: *required* A **Variant**. A **Byte()** array is encoded as it is, in byte mode. Any other value is converted to a **String**: a text of digits is encoded in numeric mode, a text of the alphanumeric set in alphanumeric mode, and any other text as its UTF-8 bytes in byte mode.

*baQrCode*
: *required* A dynamic **Byte()** array that receives the [encoded code](#an-encoded-qr-code).

*Ecl*
: *optional* The lowest error-correction level to use, a member of [**QRCodegenEccConstants**](#qrcodegeneccconstants). Default **vbQRCodegenEccLow**.

*MinVersion*, *MaxVersion*
: *optional* **Long** values, 1 to 40: the smallest and the largest version the code may have. The function uses the smallest version in that range that holds the data. Defaults 1 and 40.

*Mask*
: *optional* A member of [**QRCodegenMaskConstants**](#qrcodegenmaskconstants). Default **vbQRCodegenMaskAuto**.

*BoostEcl*
: *optional* A **Boolean**. With **True**, the default, the function raises the error-correction level above *Ecl* as far as the data still fits in the version chosen.

```tb check_run
Dim qr() As Byte
Debug.Print QRCodegenEncode(String$(8000, "A"), qr)   ' False
Debug.Print QRCodegenBarcode(String$(8000, "A")) Is Nothing   ' True
```

### QRCodegenEncodeSegments
{: .no_toc }

Encodes [segments](#segments) as a QR code. Returns **True** when the data fits, and **False** otherwise.

Syntax: **QRCodegenEncodeSegments**( *uSegments*, *baQrCode* [, *Ecl* [, *MinVersion* [, *MaxVersion* [, *Mask* [, *BoostEcl* ] ] ] ] ] ) **As Boolean**

*uSegments*
: *required* An array of [**QRCodegenSegment**](#qrcodegensegment), encoded in the order of the array.

*baQrCode*, *Ecl*, *MinVersion*, *MaxVersion*, *Mask*, *BoostEcl*
: As for [**QRCodegenEncode**](#qrcodegenencode).

### QRCodegenGetModule
{: .no_toc }

Returns **True** when the module at a position of an encoded QR code is dark. **False** for a light module, and for a position outside the code.

Syntax: **QRCodegenGetModule**( *baQrCode*, *lX*, *lY* ) **As Boolean**

*baQrCode*
: *required* The [encoded code](#an-encoded-qr-code).

*lX*, *lY*
: *required* **Long** values: the column and the row of the module, counted from 0 at the top left corner.

```tb check_run
Dim qr() As Byte
QRCodegenEncode "HELLO WORLD", qr
Debug.Print QRCodegenGetModule(qr, 0, 0)    ' True
Debug.Print QRCodegenGetModule(qr, 1, 1)    ' False
Debug.Print QRCodegenGetModule(qr, -1, 0)   ' False
```

### QRCodegenGetSize
{: .no_toc }

Returns the number of modules along a side of an encoded QR code, from 21 to 177.

Syntax: **QRCodegenGetSize**( *baQrCode* ) **As Long**

*baQrCode*
: *required* The [encoded code](#an-encoded-qr-code).

### QRCodegenIsAlphanumeric
{: .no_toc }

Returns **True** when every character of a text is in the alphanumeric set, so that [**QRCodegenMakeAlphanumeric**](#qrcodegenmakealphanumeric) can encode it. The set has no lower-case letters. **True** for an empty text.

Syntax: **QRCodegenIsAlphanumeric**( *sText* ) **As Boolean**

```tb check_run
Debug.Print QRCodegenIsAlphanumeric("HELLO WORLD")   ' True
Debug.Print QRCodegenIsAlphanumeric("hello")         ' False
```

### QRCodegenIsNumeric
{: .no_toc }

Returns **True** when a text has at least one character and all are digits, so that [**QRCodegenMakeNumeric**](#qrcodegenmakenumeric) can encode it.

Syntax: **QRCodegenIsNumeric**( *sText* ) **As Boolean**

```tb check_run
Debug.Print QRCodegenIsNumeric("0123")   ' True
Debug.Print QRCodegenIsNumeric("12a")    ' False
Debug.Print QRCodegenIsNumeric("")       ' False
```

### QRCodegenMakeAlphanumeric
{: .no_toc }

Returns a segment in alphanumeric mode that holds a text. Check the text with [**QRCodegenIsAlphanumeric**](#qrcodegenisalphanumeric) first: the function does not.

Syntax: **QRCodegenMakeAlphanumeric**( *sText* ) **As QRCodegenSegment**

### QRCodegenMakeBytes
{: .no_toc }

Returns a segment in byte mode that holds the bytes of an array.

Syntax: **QRCodegenMakeBytes**( *baData* ) **As QRCodegenSegment**

*baData*
: *required* A **Byte()** array.

### QRCodegenMakeEci
{: .no_toc }

Returns an Extended Channel Interpretation segment, which says how a reader interprets the bytes of the segments after it.

Syntax: **QRCodegenMakeEci**( *lAssignVal* ) **As QRCodegenSegment**

*lAssignVal*
: *required* A **Long**: the assignment number of the interpretation, from 0 to 999999. 26 is UTF-8.

### QRCodegenMakeNumeric
{: .no_toc }

Returns a segment in numeric mode that holds a text of digits. Check the text with [**QRCodegenIsNumeric**](#qrcodegenisnumeric) first: the function does not.

Syntax: **QRCodegenMakeNumeric**( *sDigits* ) **As QRCodegenSegment**

### QRCodegenResizePicture
{: .no_toc }

Draws a picture into a new 32-bit bitmap of a given size and returns the bitmap as a picture.

Syntax: **QRCodegenResizePicture**( *pPicture*, *NewWidth*, *NewHeight* ) **As StdPicture**

*pPicture*
: *required* The picture to draw, an **IPicture**.

*NewWidth*, *NewHeight*
: *required* **Long** values: the size of the bitmap, in pixels.

## See Also

- [QRCode](QRCode/) class
- [Image](Image/) class
