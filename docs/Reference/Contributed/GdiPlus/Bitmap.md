---
title: Bitmap
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Bitmap
---

# Bitmap class
{: .no_toc }

A raster picture that a program can draw on, read pixel by pixel, convert and filter.

A **Bitmap** inherits every member of [**GdiPlusImage**](GdiPlusImage): its size, resolution, pixel format, frames and properties. This page describes what it adds. A **Bitmap** is also what a [**Graphics**](Graphics) draws on when the drawing is meant to go to memory: `Graphics(bmp)` draws into `bmp`. The class mirrors the GDI+ [Bitmap](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusheaders/nl-gdiplusheaders-bitmap) class.

* TOC
{:toc}

## Creating

Syntax: *bmp* **= Bitmap**( *width*, *height* [ , *format* ] )

Syntax: *bmp* **= Bitmap**( *size* [ , *format* ] )

Syntax: *bmp* **= Bitmap**( *width*, *height*, *target* )

Syntax: *bmp* **= Bitmap**( *size*, *target* )

Syntax: *bmp* **= Bitmap**( *width*, *height*, *stride*, *format*, *scan0* )

Syntax: *bmp* **= Bitmap**( *size*, *stride*, *format*, *scan0* )

Syntax: *bmp* **= Bitmap**( *filename* [ , *useEmbeddedColorManagement* ] )

Syntax: *bmp* **= Bitmap**( *stream* [ , *useEmbeddedColorManagement* ] )

Syntax: *bmp* **= Bitmap**( *surface* )

Syntax: *bmp* **= Bitmap**( *gdiBitmapInfo*, *gdiBitmapData* )

Each form is also available as **New Bitmap**( ... ) with the same arguments. A bitmap made from a GDI handle or from a resource comes from a [function of its own](#bitmapfromhbitmap).

*width*, *height*
: *required* **Single** values for the size in pixels. They are rounded to whole pixels, as **CLng** rounds.

*size*
: *required* A [**GpSizeF**](Types/GpSizeF) for the same.

*format*
: *optional* A [**PixelFormat**](Enumerations/PixelFormat). The default is **PixelFormat32bppARGB**.

*target*
: *required* A [**Graphics**](Graphics). The bitmap takes the resolution of that **Graphics**, and its pixel format is **PixelFormat32bppPARGB**.

*stride*, *scan0*
: *required* The bitmap does not allocate its pixels but uses the memory that starts at *scan0*, a **Byte** passed by reference. *stride* is the number of bytes from one row to the next and must be a multiple of 4. The memory must stay valid, and unmoved, for the life of the bitmap, and a change to it changes the bitmap.

*filename*, *stream*
: *required* A **String** naming an image file, or an **IStream** to read one from. The file is decoded into a bitmap. *useEmbeddedColorManagement* is *optional*, as for [**GdiPlusImage**](GdiPlusImage#creating).

*surface*, *gdiBitmapInfo*, *gdiBitmapData*
: *required* A DirectDraw 7 surface, or a `BITMAPINFO` structure with the pixel data that belongs to it, for the two forms that read those.

<!-- test: Im_BitmapTests.New_TwoIntegerArgumentsMakeABitmap, Im_BitmapTests.New_NewKeywordWithTwoIntegerArguments, Im_BitmapTests.New_SingleArgumentsMakeABitmapOfThatSize, Gr_LibraryTests.GdiPlusUser_BitmapOfTwoWholeNumbers_IsCreated, Gr_LibraryTests.GdiPlusUser_BitmapOfSinglesOrWithFormat_IsCreated -->
A size of whole numbers can be given as it is: `Bitmap(8, 6)` is 8 pixels wide and 6 pixels high.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(8, 6)
Debug.Print bmp.Width & " " & bmp.Height & " " & Hex$(bmp.PixelFormat)

Dim rgb24 As Bitmap = Bitmap(GpSizeF(5, 4), PixelFormat24bppRGB)
Debug.Print rgb24.Width & " " & rgb24.Height & " " & Hex$(rgb24.PixelFormat)

Dim g As Graphics = Graphics(bmp)
Dim matching As Bitmap = Bitmap(5, 6, g)
Debug.Print Hex$(matching.PixelFormat)
' Output:
' 8 6 26200A
' 5 4 21808
' E200B
```

The memory form lets a program share its own pixel array with GDI+. The bytes of a 32-bit pixel are in the order blue, green, red, alpha.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim px(0 To 15) As Byte                          ' 2 x 2 pixels of 4 bytes
px(0) = &H44: px(1) = &H33: px(2) = &H22: px(3) = &HFF
Dim shared As Bitmap = Bitmap(2, 2, 8, PixelFormat32bppARGB, px(0))
Debug.Print Hex$(shared.Pixel(0, 0).argb)

px(0) = &H11                                     ' changes the bitmap too
Debug.Print Hex$(shared.Pixel(0, 0).argb)
' Output:
' FF223344
' FF223311
```

<!-- test: Im_BitmapTests.New_FromNoDirectDrawSurface_IsRefused -->
The form with *surface* fails when the surface is **Nothing**.
<!-- /test -->

<!-- test: Im_BitmapTests.New_FromADib_UsesTheMemoryOfData -->
> [!NOTE] timeless
> The form with *gdiBitmapInfo* and *gdiBitmapData* does not copy the pixels: the bitmap uses the memory of *gdiBitmapData*, as the memory form uses *scan0*. The memory must stay valid, and unmoved, for the life of the bitmap, and a change to it changes the bitmap.

<!-- test: Im_BitmapTests.New_FromADib_HasItsPixels -->
As in every device-independent bitmap of Windows, the rows go from the bottom up when the height in *gdiBitmapInfo* is positive.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bi As GDIP_BITMAPINFO
bi.bmiHeader.biSize = LenB(bi.bmiHeader)
bi.bmiHeader.biWidth = 2
bi.bmiHeader.biHeight = 2
bi.bmiHeader.biPlanes = 1
bi.bmiHeader.biBitCount = 32
Dim px(0 To 15) As Byte
px(0) = &H44: px(1) = &H33: px(2) = &H22         ' the bottom left pixel
Dim bmp As Bitmap = Bitmap(bi, px(0))
Debug.Print bmp.Width & " " & bmp.Height & " " & Hex$(bmp.Pixel(0, 1).Value)
' Output:
' 2 2 FF223344
```
<!-- /test -->

### BitmapFromHBITMAP

Syntax: *bmp* **= BitmapFromHBITMAP**( *hbm*, *hpal* )

*hbm*
: *required* A **LongPtr**: the handle of a GDI bitmap.

*hpal*
: *required* A **LongPtr**: the handle of a GDI palette, or 0 for none.

<!-- test: Im_BitmapTests.BitmapFromHBITMAP_MakesABitmapOfTheSameSize -->
Returns a **Bitmap** with the picture of a GDI bitmap. The handles stay the property of the caller, who deletes them with the GDI function `DeleteObject` after the **Bitmap** is released.
<!-- /test -->

### BitmapFromHICON

Syntax: *bmp* **= BitmapFromHICON**( *hicon* )

*hicon*
: *required* A **LongPtr**: the handle of an icon.

Returns a **Bitmap** with the picture of an icon. The handle stays the property of the caller. [GDI interoperability](#gdi-interoperability) has a sample.

### BitmapFromResource

Syntax: *bmp* **= BitmapFromResource**( *hInstance*, *bitmapName* )

*hInstance*
: *required* A **LongPtr**: the handle of the module that holds the resource, such as a DLL that the program has loaded.

*bitmapName*
: *required* A **String**: the name of a bitmap resource in that module.

<!-- test: Im_BitmapTests.BitmapFromResource_MissingResource_IsInvalidParameter -->
Returns a **Bitmap** with the picture of a bitmap resource. A resource that does not exist fails with the status **InvalidParameter**.
<!-- /test -->

## Copying

### Clone

Syntax: *copy* **=** *bmp*.**Clone**( *rect*, *format* )

Syntax: *copy* **=** *bmp*.**Clone**( *x*, *y*, *width*, *height*, *format* )

*rect*
: *required* A [**GpRect**](Types/GpRect) or a [**GpRectF**](Types/GpRectF) naming the part of the bitmap to copy.

*x*, *y*, *width*, *height*
: *required* **Single** values for the same.

*format*
: *required* The [**PixelFormat**](Enumerations/PixelFormat) of the copy.

<!-- test: Im_BitmapTests.Clone_WholeBitmapWithItsRectangleKeepsPixels, Im_ImageTests.Clone_WholeBitmapWithItsRectangle -->
Returns a new **Bitmap** with the pixels of that part, converted to *format*. The rectangle must lie inside the bitmap. The rectangle of the whole bitmap copies all of it. The copy does not share memory with the original.
<!-- /test -->

<!-- test: compile ImBitmapCloneWithoutArguments -->
> [!NOTE] 1.0.2.0
> `bmp.Clone()` without arguments does not compile on a **Bitmap**, because these forms hide the **Clone** of [**GdiPlusImage**](GdiPlusImage#clone).

### CloneI

Syntax: *copy* **=** *bmp*.**CloneI**( *x*, *y*, *width*, *height*, *format* )

The same with **Long** arguments.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(4, 3)
bmp.Pixel(1, 1) = Color(60, 100, 7)

Dim part As Bitmap = bmp.CloneI(1, 1, 2, 2, PixelFormat24bppRGB)
Debug.Print part.Width & " " & part.Height & " " & Hex$(part.PixelFormat)
Debug.Print Hex$(part.Pixel(0, 0).argb)

Dim whole As Bitmap = bmp.Clone(GpRect(0, 0, 4, 3), PixelFormat32bppARGB)
Debug.Print Hex$(whole.Pixel(1, 1).argb)
' Output:
' 2 2 21808
' FF3C6407
' FF3C6407
```

## Pixels

### Pixel

Syntax: *c* **=** *bmp*.**Pixel**( *x*, *y* )

Syntax: *bmp*.**Pixel**( *x*, *y* ) **=** *c*

Gets or sets one pixel as a [**Color**](Types/Color). **Pixel** is the default member, so `bmp(x, y)` is the same. Coordinates count from 0 at the upper left corner. A pixel outside the bitmap fails with the status **InvalidParameter** and leaves the bitmap alone. In a bitmap with a palette, setting a pixel is not supported.

The call goes to GDI+ for every pixel. To read or write many, use [**LockBits**](#lockbits).

<!-- test: compile ImOwnPrivateGetPixelDeclare, compile ImOwnPublicGetPixelDeclare -->
The package's module **GdipBitmap** declares a public **GetPixel**, the GDI+ function that **Pixel** calls. A program's own `Declare` of the gdi32 function **GetPixel** is still the one its calls reach: in the module that declares it and, when the `Declare` is public, in the program's other modules.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(3, 2)
bmp.Pixel(2, 1) = Color(&H80, 1, 2, 3)
Debug.Print Hex$(bmp(2, 1).argb)

Dim c As Color = bmp.Pixel(2, 1)
Debug.Print Hex$(c.A) & " " & Hex$(c.R) & " " & Hex$(c.G) & " " & Hex$(c.B)
' Output:
' 80010203
' 80 1 2 3
```

### LockBits

Syntax: *status* **=** *bmp*.**LockBits**( *rect*, *flags*, *format*, *lockedBitmapData* )

*rect*
: *required* A [**GpRect**](Types/GpRect) naming the part of the bitmap to lock.

*flags*
: *required* A **Long** that combines [**ImageLockMode**](Enumerations/ImageLockMode) values: **ImageLockModeRead**, **ImageLockModeWrite**, or both, and **ImageLockModeUserInputBuf** when the caller supplies the buffer. Writes reach the bitmap only when it was locked with **ImageLockModeWrite**.

*format*
: *required* The [**PixelFormat**](Enumerations/PixelFormat) in which the program wants the pixels. GDI+ converts to it when the bitmap has another.

*lockedBitmapData*
: *required* A [**BitmapData**](Types/BitmapData) that receives the size, stride, format and the address of the first pixel.

Locks the rectangle in memory and fills in *lockedBitmapData*. The pixels are rows of **Stride** bytes that start at **Scan0**; with a 32-bit format each pixel is four bytes in the order blue, green, red, alpha, which is also the byte order of a **Long** holding `&HAARRGGBB`. Every lock must be paired with [**UnlockBits**](#unlockbits), and the bitmap cannot be drawn on or locked again in between.

### UnlockBits

Syntax: *status* **=** *bmp*.**UnlockBits**( *lockedBitmapData* )

Unlocks what **LockBits** locked and, for a lock with **ImageLockModeWrite**, copies the program's changes into the bitmap.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(4, 3)
bmp.Pixel(0, 0) = Color(0, 0, 7)

Dim bd As BitmapData
bmp.LockBits GpRect(0, 0, 4, 3), ImageLockModeRead Or ImageLockModeWrite, PixelFormat32bppARGB, bd
Debug.Print bd.Width & " " & bd.Height & " " & bd.Stride & " " & Hex$(bd.PixelFormat)

Dim v As Long
GetMem4 bd.Scan0, v                       ' the first pixel
Debug.Print Hex$(v)
PutMem4 bd.Scan0, &HFF112233             ' red 11, green 22... as &HAARRGGBB
bmp.UnlockBits bd
Debug.Print Hex$(bmp.Pixel(0, 0).argb)
' Output:
' 4 3 16 26200A
' FF000007
' FF112233
```

## Converting

### ConvertFormat

Syntax: *status* **=** *bmp*.**ConvertFormat**( *format*, *ditherType*, *paletteType* [ , *alphaThresholdPercent* ] )

Syntax: *status* **=** *bmp*.**ConvertFormat**( *format*, *ditherType*, *paletteType*, *palette*, *alphaThresholdPercent* )

*format*
: *required* The [**PixelFormat**](Enumerations/PixelFormat) to convert to.

*ditherType*
: *required* A [**DitherType**](Enumerations/DitherType) for a conversion to a format with fewer colours.

*paletteType*
: *required* A [**PaletteType**](Enumerations/PaletteType): the kind of palette for a conversion to an indexed format.

*palette*
: *required* in the second form. A [**ColorPalette**](Types/ColorPalette) that supplies the colours of the converted bitmap.

*alphaThresholdPercent*
: *optional* in the first form, *required* in the second. A **Single** from 0 to 100: the alpha value, in percent, below which a pixel becomes transparent in a format that has only on-off transparency. The default of the first form is 0.

Converts the bitmap itself, in place, to the new pixel format. It needs GDI+ 1.1. A conversion that GDI+ refuses fails and leaves the bitmap as it was.

<!-- test: Im_BitmapTests.ConvertFormat_FixedBWWithoutAPalette, Im_BitmapTests.ConvertFormat_OptimalWithoutAPalette, Im_BitmapTests.ConvertFormat_WithoutAPalette_OtherFormats -->
The first form makes the palette itself when *format* is an indexed one. The palette is of the kind *paletteType*, and has as many colours as the format holds. With **PaletteTypeOptimal** the colours are chosen from those of the bitmap. An *alphaThresholdPercent* above 0 gives the palette a transparent entry. **PaletteTypeCustom** has no colours of its own, so with it this form fails with the status **InvalidParameter**, unless *format* has no palette.
<!-- /test -->

<!-- test: Im_BitmapTests.ConvertFormat_WithAPaletteFromInitializePalette, Im_BitmapTests.ConvertFormat_FixedPaletteTypeWithAFilledPalette, Im_BitmapTests.ConvertFormat_CustomPaletteFilledByTheProgram -->
The second form takes the colours from *palette* alone, whatever *paletteType* is. The program fills in the **count** and the **entries** of the palette, or has [**InitializePalette**](Helpers#initializepalette) fill them in.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(4, 4)
Dim g As Graphics = Graphics(bmp)
g.Clear Colors.Orange
Set g = Nothing
bmp.ConvertFormat PixelFormat8bppIndexed, DitherTypeSolid, PaletteTypeOptimal
Debug.Print Hex$(bmp.PixelFormat) & " " & Hex$(bmp.Pixel(0, 0).argb)

Dim two(0 To 1) As Color
two(0) = Colors.Navy
two(1) = Colors.Yellow
Dim pal As ColorPalette = ColorPalette(0, two)
bmp.ConvertFormat PixelFormat1bppIndexed, DitherTypeSolid, PaletteTypeCustom, pal, 0
Debug.Print Hex$(bmp.PixelFormat) & " " & Hex$(bmp.Pixel(0, 0).argb)
' Output:
' 30803 FFFFA500
' 30101 FFFFFF00
```

### ApplyEffect

Syntax: *status* **=** *bmp*.**ApplyEffect**( *effect*, *roi* )

*effect*
: *required* An [**Effect**](Effect) such as a [**Blur**](Blur).

*roi*
: *required* A [**GpRect**](Types/GpRect): the part of the bitmap the effect changes.

Applies the effect to the pixels in *roi*, in place. It needs GDI+ 1.1. The effect keeps the auxiliary data that GDI+ returns, if any, in [**AuxData**](Effect#auxdata).

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(8, 8)
Dim g As Graphics = Graphics(bmp)
g.Clear Color(200, 100, 50)

bmp.ApplyEffect BrightnessContrast(50, 0), GpRect(0, 0, 8, 8)
Debug.Print Hex$(bmp.Pixel(4, 4).argb)
' Output:
' FFFA9664
```

### GetHistogram

Syntax: *histogram* **=** *bmp*.**GetHistogram**( *format* )

Syntax: *status* **=** *bmp*.**GetHistogram**( *format*, *histogram*( ) )

*format*
: *required* A [**HistogramFormat**](Enumerations/HistogramFormat) naming the channels to count.

*histogram*
: *required* A dynamic array of **Long** that receives the histogram.

<!-- test: Im_BitmapTests.GetHistogram_FourChannels_CountsThePixels, Im_BitmapTests.GetHistogram_OneChannel_LeavesTheOthersZero -->
Counts the pixels for each value of each channel. The result is a two-dimensional array of **Long**: `h(value, channel)` is the number of pixels whose channel has that value. The first index runs from 0 to [**HistogramSize**](#histogramsize) - 1, and the second from 0 to 3. With **HistogramFormatARGB** the channels are, in order, alpha, red, green and blue. A format with fewer channels fills the first ones, and the others stay 0.
<!-- /test -->

It needs GDI+ 1.1.

### HistogramSize

Syntax: *n* **=** *bmp*.**HistogramSize**( *format* )

Returns the number of values that the histogram of that format counts, which is 256.

### HistogramChannelCount

Syntax: *n* **= HistogramChannelCount**( *format* )

A function of the package. Returns the number of channels of a [**HistogramFormat**](Enumerations/HistogramFormat): 4, 3 or 1.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(8, 8)
Dim g As Graphics = Graphics(bmp)
g.Clear Color(10, 20, 30)

Dim h() As Long = bmp.GetHistogram(HistogramFormatARGB)
Debug.Print UBound(h, 1) & " " & UBound(h, 2) & " " & bmp.HistogramSize(HistogramFormatARGB)
Debug.Print h(255, 0) & " " & h(10, 1) & " " & h(20, 2) & " " & h(30, 3)    ' 64 pixels each
Debug.Print HistogramChannelCount(HistogramFormatARGB) & " " & HistogramChannelCount(HistogramFormatGray)
' Output:
' 255 3 256
' 64 64 64 64
' 4 1
```

### SetResolution

Syntax: *status* **=** *bmp*.**SetResolution**( *xDpi*, *yDpi* )

Sets the resolution in dots per inch, as **Long** values. The pixels are not changed. The resolution decides how big the bitmap is when it is drawn in a physical unit.

<!-- test: Im_BitmapTests.SetResolution_KeepsAFraction -->
> [!WARNING] 1.0.2.0
> **SetResolution** takes **Long** values where GDI+ takes **Single** ones, so a resolution with a fraction is rounded to a whole number, as **CLng** rounds: `bmp.SetResolution 96.5, 72.25` sets 96 and 72.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(10, 10)
bmp.SetResolution 300, 150
Debug.Print bmp.HorizontalResolution & " " & bmp.VerticalResolution
' Output:
' 300 150
```

## GDI interoperability

[**BitmapFromHBITMAP**](#bitmapfromhbitmap) and [**BitmapFromHICON**](#bitmapfromhicon) convert in the other direction.

### GetHBitmap

Syntax: *status* **=** *bmp*.**GetHBitmap**( *colorBackground*, *hbmReturn* )

*colorBackground*
: *required* A [**Color**](Types/Color). Pixels that are not opaque are blended with it, because a GDI bitmap has no alpha channel.

*hbmReturn*
: *required* A **LongPtr** that receives the handle of a new GDI bitmap.

The program owns the handle and must release it with the GDI function `DeleteObject`.

### GetHIcon

Syntax: *status* **=** *bmp*.**GetHIcon**( *hIconReturn* )

*hIconReturn*
: *required* A **LongPtr** that receives the handle of a new icon.

The program must release the handle with the Windows function `DestroyIcon`.

```tb check_build slot=file projname=gdiplus-bitmap-handles
Module BitmapHandles
    Public Declare PtrSafe Function DeleteObject Lib "gdi32" (ByVal h As LongPtr) As Long
    Public Declare PtrSafe Function DestroyIcon Lib "user32" (ByVal h As LongPtr) As Long
End Module
```

```tb check_build check_run projname=gdiplus-bitmap-handles
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(32, 32)
Dim g As Graphics = Graphics(bmp)
g.Clear Color(&H80, 10, 20, 30)              ' half transparent

Dim hbm As LongPtr
bmp.GetHBitmap Colors.White, hbm
Dim flat As Bitmap = BitmapFromHBITMAP(hbm, 0)
Debug.Print Hex$(flat.Pixel(1, 1).argb)      ' blended with white
Set flat = Nothing
DeleteObject hbm

Dim hicon As LongPtr
bmp.GetHIcon hicon
Dim icon As Bitmap = BitmapFromHICON(hicon)
Debug.Print icon.Width & " " & icon.Height
Set icon = Nothing
DestroyIcon hicon
' Output:
' FF84898E
' 32 32
```

## Saving

<!-- test: Im_BitmapTests.Load_PngWrittenThroughTheNativeCall -->
A bitmap saves with [**GdiPlusImage.Save**](GdiPlusImage#save), **SaveAdd** and **SaveAddImage**, which a **Bitmap** inherits. `Bitmap(filename)` loads the file again. A PNG file keeps the pixels as they were drawn.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(16, 8)
Dim g As Graphics = Graphics(bmp)
g.Clear Color(&H80, 200, 100, 50)

Dim path As String = Environ$("TEMP") & "\tbdocs-gdiplus-bitmap.png"
bmp.Save path, ImageCodecPNG()

Dim loaded As Bitmap = Bitmap(path)
Debug.Print loaded.Width & " " & loaded.Height
Debug.Print Hex$(loaded.Pixel(3, 3).argb) = Hex$(bmp.Pixel(3, 3).argb)
Set loaded = Nothing                         ' closes the file
Kill path
' Output:
' 16 8
' True
```

## Example

The example draws a gradient of grays, makes a copy that is converted to 24 bits, and reads pixels through the default member.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(4, 1)
Dim x As Long
For x = 0 To 3
    bmp(x, 0) = Color(x * 80, x * 80, x * 80)
Next

Dim small As Bitmap = bmp.CloneI(1, 0, 2, 1, PixelFormat24bppRGB)
Debug.Print small.Width
Debug.Print Hex$(small(0, 0).argb) & " " & Hex$(small(1, 0).argb)
' Output:
' 2
' FF505050 FFA0A0A0
```

## See Also

- [Bitmap](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusheaders/nl-gdiplusheaders-bitmap) -- Microsoft's documentation of the GDI+ class
- [GdiPlusImage](GdiPlusImage) class
- [Graphics](Graphics) class
- [CachedBitmap](CachedBitmap) class
- [Effect](Effect) class
- [BitmapData](Types/BitmapData) type
- [ColorPalette](Types/ColorPalette) type
- [InitializePalette](Helpers#initializepalette) function
