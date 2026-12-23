---
title: GdiPlusImage
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/GdiPlusImage
redirect_from:
  - /tB/Packages/Contributed/GdiPlus/Image
---

# GdiPlusImage class
{: .no_toc }

The base class of [**Bitmap**](Bitmap) and [**Metafile**](Metafile): a picture loaded from a file or a stream, with its size, resolution, pixel format and properties.

A **GdiPlusImage** holds either raster data or a recorded sequence of drawing commands. [**Bitmap**](Bitmap) and [**Metafile**](Metafile) inherit every member described here and add the members that work on one kind of picture. A program creates a **GdiPlusImage** directly to load a file whose kind it does not know, and uses [**Type**](#type) to find out which kind it got. The class mirrors the GDI+ [Image](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusheaders/nl-gdiplusheaders-image) class.

* TOC
{:toc}

<!-- test: compile ImBareNewImageTakesNoArguments, compile ImBareImageHasTheVbMembers, compile ImQualifiedImageHasNoVbMembers, compile ImQualifiedNewCompiles, compile ImQualifiedFunctionCompiles, compile GrQualifiedImageCompiles, Im_ImageTests.BareImage_VariableCannotHoldABitmap -->
> [!NOTE] 1.0.2.0
> **Image** is not this class. It is the control class of the **VB** package, which every default project references. Assigning a [**Bitmap**](Bitmap) to a variable declared `As Image` raises error -2147467262 (*No such interface supported*).

## Creating

Syntax: *img* **= GdiPlusImage**( *filename* [ , *useEmbeddedColorManagement* ] )

Syntax: *img* **= GdiPlusImage**( *stream* [ , *useEmbeddedColorManagement* ] )

Syntax: *img* **= FromFile**( *filename* [ , *useEmbeddedColorManagement* ] )

Syntax: *img* **= FromFile**( *stream* [ , *useEmbeddedColorManagement* ] )

*filename*
: *required* A **String** naming an image file. GDI+ decodes the formats that [**ImageCodec**](ImageCodec) lists, and metafiles. The file stays open until the **GdiPlusImage** is released.

*stream*
: *required* An **IStream** to read the picture from.

*useEmbeddedColorManagement*
: *optional* A **Boolean**. **True** applies the colour profile stored in the file. The default is **False**.

`New GdiPlusImage(...)` takes the same arguments as the function. **FromFile** is another name for the function.

<!-- test: Im_ImageTests.BareImage_FunctionWorksUnqualified -->
A file that does not exist fails with the status **OutOfMemory**, which is how GDI+ reports a file it cannot open or decode.
<!-- /test -->

A **GdiPlusImage** that holds a bitmap is not a [**Bitmap**](Bitmap): it has no pixel access. To read or change pixels, load the file with [**Bitmap**](Bitmap#creating) instead.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim path As String = Environ$("TEMP") & "\tbdocs-gdiplus-image.png"
Dim bmp As Bitmap = Bitmap(16, 8)
bmp.Save path, ImageCodecPNG()

Dim img As GdiPlusImage = GdiPlusImage(path)
Debug.Print img.Width & " " & img.Height & " " & img.Type
Set img = Nothing                             ' closes the file
Kill path

On Error Resume Next
Dim missing As GdiPlusImage = GdiPlusImage(path)
Debug.Print Err.Number                        ' 3300 + OutOfMemory
Debug.Print missing Is Nothing
' Output:
' 16 8 1
' 3303
' True
```

### Clone

Syntax: *copy* **=** *img*.**Clone**( )

<!-- test: Im_ImageTests.Clone_OfABitmapIsAnImage, compile ImImageCloneWithoutArguments -->
Returns a new **GdiPlusImage** that holds a copy of the picture. The copy is a **GdiPlusImage** even when the original is a [**Bitmap**](Bitmap) in a variable declared `As GdiPlusImage`.
<!-- /test -->

[**Bitmap**](Bitmap#clone) and [**Metafile**](Metafile#clone) declare a **Clone** of their own, which returns an object of their class.

## Saving

**Save** writes the picture to a file or a stream with one of the encoders listed by [**ImageCodec**](ImageCodec). The encoder decides the file format.

### Save

Syntax: *status* **=** *img*.**Save**( *filename*, *clsidEncoder* [ , *encoderParams*( ) ] )

Syntax: *status* **=** *img*.**Save**( *stream*, *clsidEncoder* [ , *encoderParams*( ) ] )

*filename*
: *required* A **String** naming the file to write. An existing file is replaced.

*stream*
: *required* An **IStream** to write to.

*clsidEncoder*
: *required* A **GDIP_UUID**: the class ID of the encoder. The functions [**ImageCodecPNG**](ImageCodec#image-codec-ids), **ImageCodecJPG**, **ImageCodecBMP**, **ImageCodecGIF** and **ImageCodecTIF** return the IDs of the built-in encoders.

*encoderParams*
: *optional* An array of [**GpEncoderParameter**](Types/GpEncoderParameter). The array may start at any index, and each of its elements is a parameter. An array with no elements is the same as none.

<!-- test: Im_ImageTests.Save_WithoutParametersWritesFile, Im_ImageTests.Save_EmptyParameterArrayWritesFile, Im_ImageTests.Save_JpegQualityChangesFileSize, Im_ImageTests.Save_ParameterArrayStartingAtOneWorks -->
Without parameters the encoder uses its own settings. A parameter changes one of them, such as the quality of a JPEG. The parameter holds the address of its value, so the variable with the value must exist until the call returns.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(64, 64)
Dim x As Long, y As Long
For y = 0 To 63
    For x = 0 To 63
        bmp.Pixel(x, y) = Color((x * 37 + y * 91) And 255, (x * 17) And 255, (x * y) And 255)
    Next
Next

Dim usual As String = Environ$("TEMP") & "\tbdocs-gdiplus-usual.jpg"
Dim small As String = Environ$("TEMP") & "\tbdocs-gdiplus-small.jpg"
bmp.Save usual, ImageCodecJPG()

Dim quality As Long = 10                      ' from 0 to 100
Dim params(0 To 0) As GpEncoderParameter
params(0).Guid = EncoderQuality()
params(0)._type = EncoderParameterValueTypeLong
params(0)._count = 1
params(0)._address = VarPtr(quality)
bmp.Save small, ImageCodecJPG(), params

Debug.Print FileLen(small) < FileLen(usual)
Kill usual
Kill small
' Output:
' True
```
<!-- /test -->

### SaveAdd, SaveAddImage

Syntax: *status* **=** *img*.**SaveAdd**( *encoderParams*( ) )

Syntax: *status* **=** *img*.**SaveAddImage**( *newImage*, *encoderParams*( ) )

*newImage*
: *required* A **GdiPlusImage**: the picture to add.

*encoderParams*
: *required* An array of [**GpEncoderParameter**](Types/GpEncoderParameter), as for **Save**.

Add a frame to a file with several frames, such as a TIFF with several pages. **SaveAddImage** adds the picture *newImage*, and **SaveAdd** adds the active frame of *img* itself.

<!-- test: Im_ImageTests.SaveAdd_MultiFrameTiffHasTwoFrames -->
The **EncoderSaveFlag** parameter says what each call does. Its value is a [**GpEncoderValue**](Enumerations/GpEncoderValue):

1. **Save** with **EncoderValueMultiFrame** starts the file and writes the first frame.
2. **SaveAddImage** or **SaveAdd** with **EncoderValueFrameDimensionPage** adds a page.
3. **SaveAdd** with **EncoderValueFlush** closes the file.

All the calls are made on the object that **Save** was called on.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim path As String = Environ$("TEMP") & "\tbdocs-gdiplus-pages.tif"
Dim first As Bitmap = Bitmap(16, 16)
Dim second As Bitmap = Bitmap(20, 10)

Dim flag As Long
Dim params(0 To 0) As GpEncoderParameter
params(0).Guid = EncoderSaveFlag()
params(0)._type = EncoderParameterValueTypeLong
params(0)._count = 1
params(0)._address = VarPtr(flag)

flag = EncoderValueMultiFrame
first.Save path, ImageCodecTIF(), params
flag = EncoderValueFrameDimensionPage
first.SaveAddImage second, params
flag = EncoderValueFlush
first.SaveAdd params

Dim img As GdiPlusImage = GdiPlusImage(path)
Debug.Print img.FrameCount(FrameDimensionPage())
img.SelectActiveFrame FrameDimensionPage(), 1
Debug.Print img.Width & "x" & img.Height      ' the second page
Set img = Nothing
Kill path
' Output:
' 2
' 20x10
```
<!-- /test -->

## Size and format

### Type

Syntax: *t* **=** *img*.**Type**

Returns a [**GpImageType**](Enumerations/GpImageType): **ImageTypeBitmap** for raster data and **ImageTypeMetafile** for a recording. The property is read-only.

### Width, Height, Size

Syntax: *w* **=** *img*.**Width**

Syntax: *h* **=** *img*.**Height**

Syntax: *s* **=** *img*.**Size**

**Width** and **Height** return the size in pixels as a **Long**. **Size** returns both in a [**GpSize**](Types/GpSize). For a metafile the numbers are the size of the bounds in device units.

### Dimension

Syntax: *d* **=** *img*.**Dimension**

Returns the width and height as a [**GpSizeF**](Types/GpSizeF) in the unit of the picture, which for a bitmap is the pixel and for a metafile depends on its frame.

### Bounds

Syntax: *r* **=** *img*.**Bounds**( *srcUnit* )

*srcUnit*
: *required* A [**GpUnit**](Enumerations/GpUnit) variable that receives the unit of the returned rectangle. GDI+ chooses the unit, which for a bitmap is **UnitPixel**; a value passed in is not used.

Returns a [**GpRectF**](Types/GpRectF) whose upper left corner is (0, 0) for a bitmap and whose size is the size of the picture in the unit that *srcUnit* receives.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(8, 6)
Debug.Print bmp.Type & " " & bmp.Width & " " & bmp.Height
Debug.Print bmp.Size.Width & " " & bmp.Size.Height
Debug.Print bmp.Dimension.Width & " " & bmp.Dimension.Height

Dim unit As GpUnit
Dim b As GpRectF = bmp.Bounds(unit)
Debug.Print b.X & " " & b.Y & " " & b.Width & " " & b.Height
Debug.Print unit = UnitPixel
' Output:
' 1 8 6
' 8 6
' 8 6
' 0 0 8 6
' True
```

### HorizontalResolution, VerticalResolution

Syntax: *dpi* **=** *img*.**HorizontalResolution**

Syntax: *dpi* **=** *img*.**VerticalResolution**

Return the resolution in dots per inch as a **Single**. A new bitmap takes the resolution of the screen, so the number differs between machines. Set it with [**Bitmap.SetResolution**](Bitmap#setresolution).

### PixelFormat

Syntax: *fmt* **=** *img*.**PixelFormat**

Returns the [**PixelFormat**](Enumerations/PixelFormat) of the picture. A bitmap created without a format has **PixelFormat32bppARGB**.

### Flags

Syntax: *flags* **=** *img*.**Flags**

Returns a combination of [**ImageFlags**](Enumerations/ImageFlags) values as a **Long**: whether the picture scales, has alpha or translucent pixels, its colour space and whether its resolution and size come from the file.

### RawFormat

Syntax: *id* **=** *img*.**RawFormat**

Returns the ID of the file format the picture was loaded from, as a **GDIP_UUID**. Compare it with the values that the [format functions](ImageCodec#image-format-ids) return, such as **ImageFormatPNG**. A picture created in memory has **ImageFormatMemoryBMP**.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(4, 4)
Debug.Print Hex$(bmp.PixelFormat)
Debug.Print Hex$(bmp.Flags)
Debug.Print bmp.RawFormat.Data1 = ImageFormatMemoryBMP().Data1
' Output:
' 26200A
' 2
' True
```

## Palette

A picture in an indexed format, such as **PixelFormat8bppIndexed**, stores for each pixel the number of a colour in its palette.

### PaletteSize

Syntax: *n* **=** *img*.**PaletteSize**

Returns the size in bytes of the colour palette of the picture, which is 0 or a small header for a picture without a palette and 1032 for a bitmap in the **PixelFormat8bppIndexed** format.

### Palette

Syntax: *pal* **=** *img*.**Palette**

Syntax: *img*.**Palette** **=** *pal*

<!-- test: Im_ZStackTests.Palette_GetReturnsThePalette, Im_ZStackTests.Palette_Let_ChangesTheColours, Im_ImageTests.Palette_LetChangesThePicture -->
Returns or sets the palette, a [**ColorPalette**](Types/ColorPalette). The returned palette is a copy. To change a colour of the picture, change the copy and assign it back: every pixel that has the number of that entry then has the new colour.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(4, 4, PixelFormat8bppIndexed)     ' every pixel has the number 0
Dim pal As ColorPalette = bmp.Palette
Debug.Print bmp.PaletteSize & " " & pal.count

pal.entries(0) = Colors.Orange
bmp.Palette = pal
Debug.Print Hex$(bmp.Pixel(2, 2).argb)
' Output:
' 1032 256
' FFFFA500
```

## Thumbnails

### GetThumbnail

Syntax: *thumb* **=** *img*.**GetThumbnail**( *thumbSize* [ , *callback* [ , *callbackData* ] ] )

Syntax: *thumb* **=** *img*.**GetThumbnail**( *thumbWidth*, *thumbHeight* [ , *callback* [ , *callbackData* ] ] )

*thumbSize*
: *required* A [**GpSize**](Types/GpSize) with the size of the thumbnail in pixels.

*thumbWidth*, *thumbHeight*
: *required* **Long** values for the same size.

*callback*
: *optional* A function of the delegate type [**GetThumbnailImageAbort**](Helpers#imageabort-drawimageabort-getthumbnailimageabort).

*callbackData*
: *optional* A **LongPtr** for *callback*. The default is 0.

<!-- test: Im_ThumbnailTests.GetThumbnail_Callback_IsNotCalled -->
GDI+ does not call *callback*, so a program leaves out both *callback* and *callbackData*.
<!-- /test -->

Returns a new **GdiPlusImage** of the requested size. The thumbnail is the embedded one when the file has one, and a scaled copy of the picture otherwise.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(40, 20)
Dim thumb As GdiPlusImage = bmp.GetThumbnail(10, 5)
Debug.Print thumb.Width & " " & thumb.Height
' Output:
' 10 5
```

## Frames

An image file can hold several frames, such as the pages of a TIFF or the pictures of an animated GIF. Frames are grouped in dimensions; the identifiers are the functions [**FrameDimensionTime**, **FrameDimensionPage** and **FrameDimensionResolution**](ImageCodec#frame-dimension-ids).

### FrameDimensionsCount

Syntax: *n* **=** *img*.**FrameDimensionsCount**

Returns the number of frame dimensions the picture has. A bitmap created in memory has one: the page dimension.

### GetFrameDimensionsList

Syntax: *ids* **=** *img*.**GetFrameDimensionsList**( )

<!-- test: Im_ImageTests.GetFrameDimensionsList_StartsAtZero -->
Returns the IDs of the frame dimensions as an array of **GDIP_UUID** that starts at 0.
<!-- /test -->

### FrameCount

Syntax: *n* **=** *img*.**FrameCount**( *dimensionID* )

*dimensionID*
: *required* The ID of a frame dimension, such as **FrameDimensionPage**( ).

Returns the number of frames in that dimension.

### SelectActiveFrame

Syntax: *status* **=** *img*.**SelectActiveFrame**( *dimensionID*, *frameIndex* )

*dimensionID*
: *required* The ID of a frame dimension.

*frameIndex*
: *required* The index of the frame to select, counted from 0.

Makes the frame the one that drawing and the size properties use.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(4, 4)
Debug.Print bmp.FrameDimensionsCount
Debug.Print bmp.FrameCount(FrameDimensionPage())
Debug.Print bmp.GetFrameDimensionsList()(0).Data1 = FrameDimensionPage().Data1
Debug.Print bmp.SelectActiveFrame(FrameDimensionPage(), 0)
' Output:
' 1
' 1
' True
' 0
```

### RotateFlip

Syntax: *status* **=** *img*.**RotateFlip**( *rotateFlipType* )

*rotateFlipType*
: *required* A [**RotateFlipType**](Enumerations/RotateFlipType) giving a rotation, a flip, or both. The picture is rotated first.

Rotates and flips the picture in place. A rotation is clockwise. After a rotation by 90 or 270 degrees the width and height are exchanged.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(4, 3)
bmp.Pixel(0, 0) = Colors.Red                  ' upper left corner
bmp.RotateFlip Rotate90FlipNone
Debug.Print bmp.Width & " " & bmp.Height
Debug.Print Hex$(bmp.Pixel(2, 0).argb)        ' the red pixel is at the upper right
bmp.RotateFlip Rotate270FlipNone
bmp.RotateFlip RotateNoneFlipX
Debug.Print Hex$(bmp.Pixel(3, 0).argb)        ' flipped across the vertical axis
' Output:
' 3 4
' FFFF0000
' FFFF0000
```

## Properties of a file

An image file can hold named properties: the camera model of a photograph, the time it was taken, the delay of a GIF frame. Each has a numeric ID, and the [`PropertyTag...` constants](Helpers#property-tag-ids) of the package name the IDs of the common ones. A property is a [**GpPropertyItem**](Types/GpPropertyItem), which holds its own value: it can be copied, and used after the picture is released.

### PropertyCount

Syntax: *n* **=** *img*.**PropertyCount**

Returns the number of properties the picture has.

### PropertyIdList

Syntax: *ids* **=** *img*.**PropertyIdList**

<!-- test: Im_ImageTests.PropertyIdList_NoProperties_ReturnsNoElements -->
Returns the IDs of the properties as an array of **Long** that starts at 0. The array has no elements when the picture has no properties.
<!-- /test -->

### PropertyItem

Syntax: *item* **=** *img*.**PropertyItem**( *propId* )

Syntax: *img*.**PropertyItem** **=** *item*

*propId*
: *required* A **Long**: the ID of a property. A property that the picture does not have fails with the status **PropertyNotFound**.

<!-- test: Im_ImageTests.PropertyItem_GetReturnsTheItem -->
Returns the property with that ID, a [**GpPropertyItem**](Types/GpPropertyItem), or sets a property on the picture. The setter adds the property when it is not there. It takes an item that was read from another picture, or one that the program [fills in](Types/GpPropertyItem#describing-a-value).
<!-- /test -->

### RemovePropertyItem

Syntax: *status* **=** *img*.**RemovePropertyItem**( *propId* )

<!-- test: Im_ImageTests.PropertyItem_RemoveTakesTheItemAway -->
Removes the property with that ID.
<!-- /test -->

### GetAllPropertyItems

Syntax: *items* **=** *img*.**GetAllPropertyItems**( )

<!-- test: Im_ImageTests.GetAllPropertyItems_ReturnsEveryItem -->
Returns all properties as an array of [**GpPropertyItem**](Types/GpPropertyItem) that starts at 0.
<!-- /test -->

<!-- test: bug udt-array-element-method-call-crash -->
> [!WARNING] BETA 1063
> Reading a *property* of an element of the array, such as `items(0).TheASCII`, ends the program. This is a defect of twinBASIC. Copy the element into a variable first, and read the property of the variable, as the example does. A field of an element, such as `items(0).Id`, can be read directly.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(4, 4)
Dim text() As Byte = StrConv("A test picture" & vbNullChar, vbFromUnicode)

Dim item As GpPropertyItem
item.Id = PropertyTagImageDescription
item._type = PropertyTagTypeASCII
item._length = UBound(text) + 1
item._address = VarPtr(text(0))
bmp.PropertyItem = item
Debug.Print bmp.PropertyCount & " " & Hex$(bmp.PropertyIdList()(0))

Dim items() As GpPropertyItem = bmp.GetAllPropertyItems()
Dim i As Long
For i = 0 To UBound(items)
    Dim one As GpPropertyItem = items(i)
    Debug.Print one.TheASCII
Next

bmp.RemovePropertyItem PropertyTagImageDescription
Debug.Print bmp.PropertyCount

On Error Resume Next
one = bmp.PropertyItem(PropertyTagImageDescription)
Debug.Print Err.Number                        ' 3300 + PropertyNotFound
' Output:
' 1 10E
' A test picture
' 0
' 3319
```

### GetEncoderParameterList

Syntax: *params* **=** *img*.**GetEncoderParameterList**( *clsidEncoder* )

*clsidEncoder*
: *required* A **GDIP_UUID**: the class ID of an encoder, as for [**Save**](#save).

<!-- test: Im_ImageTests.GetEncoderParameterList_JpegListsTheQuality -->
Returns the parameters that the encoder accepts for this picture, as an array of [**GpEncoderParameter**](Types/GpEncoderParameter) that starts at 0. The values of each parameter say what the encoder allows. The quality of a JPEG, for example, is a range from 0 to 100.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(4, 4)
Dim params() As GpEncoderParameter = bmp.GetEncoderParameterList(ImageCodecJPG())
Dim i As Long
For i = 0 To UBound(params)
    Dim one As GpEncoderParameter = params(i)
    If one.Guid.Data1 = EncoderQuality().Data1 Then
        Dim ends() As LongLong = one.LongRange(0)
        Debug.Print "Quality from " & ends(0) & " to " & ends(1)
    End If
Next
' Output:
' Quality from 0 to 100
```
<!-- /test -->

## Items of image data

Some formats store data beside the pixels. **FindFirstItem**, **FindNextItem** and **GetItemData** list and read these items, each a [**GpImageItemData**](Types/GpImageItemData). The members need GDI+ 1.1, and work only for the codecs that provide such data.

### FindFirstItem

Syntax: *item* **=** *img*.**FindFirstItem**( )

### FindNextItem

Syntax: *item* **=** *img*.**FindNextItem**( )

### GetItemData

Syntax: *status* **=** *img*.**GetItemData**( *item* )

*item*
: *required* A [**GpImageItemData**](Types/GpImageItemData) that **FindFirstItem** or **FindNextItem** returned. Its **Data** receives the bytes.

<!-- test: Im_ImageTests.FindFirstItem_AndGetItemData_ReadTheItemOfAPng, Im_ImageTests.FindFirstItem_OfAJpeg_IsNotImplemented -->
**FindFirstItem** and **FindNextItem** return the first and the following item, with the size of the data but without the data itself. **GetItemData** reads the data of that item. **FindNextItem** fails when there is no further item.

GDI+ does not implement these members for a JPEG file: **FindFirstItem** fails with the status **NotImplemented**.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim path As String = Environ$("TEMP") & "\tbdocs-gdiplus-items.png"
Dim bmp As Bitmap = Bitmap(16, 16)
bmp.Save path, ImageCodecPNG()                ' GDI+ writes one item into a PNG file

Dim img As GdiPlusImage = GdiPlusImage(path)
Dim item As GpImageItemData = img.FindFirstItem()
Debug.Print item.DataSize & " byte"
img.GetItemData item
Debug.Print UBound(item.Data)
Set img = Nothing
Kill path
' Output:
' 1 byte
' 0
```

## Stopping a drawing

### SetAbort

Syntax: *status* **=** *img*.**SetAbort**( *abort* )

*abort*
: *required* An object that implements [**GdiPlusAbort**](GdiPlusAbort), or **Nothing**.

<!-- test: Gr_LibraryTests.SetAbort_ThenDrawingTheImage_Works, Gr_LibraryTests.SetAbort_AnObjectThatAsksToStop_StopsTheDrawing, Gr_LibraryTests.SetAbort_ACopyThatOutlivesTheImage_IsDrawn -->
Gives the picture an object that GDI+ asks, while it draws the picture or a copy of it, whether to go on. A drawing that the object stops fails with the status **Aborted**. **Nothing** takes the object away. [**GdiPlusAbort**](GdiPlusAbort) shows a class that implements the interface.

The picture keeps the object until another is set or the picture is released. A copy that outlives the picture is drawn without being asked.
<!-- /test -->

## Example

The example makes a small picture, reads its size through a **GdiPlusImage** variable, and rotates it.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(6, 2)
Dim g As Graphics = Graphics(bmp)
g.Clear Colors.White
bmp.Pixel(0, 0) = Colors.Blue

Dim img As GdiPlusImage = bmp                 ' the same picture, not a copy
Debug.Print img.Width & "x" & img.Height & " " & img.Type

img.RotateFlip Rotate180FlipNone
Debug.Print Hex$(bmp.Pixel(5, 1).argb)
' Output:
' 6x2 1
' FF0000FF
```

## See Also

- [Image](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusheaders/nl-gdiplusheaders-image) -- Microsoft's documentation of the GDI+ class
- [Bitmap](Bitmap) class
- [Metafile](Metafile) class
- [ImageAttributes](ImageAttributes) class
- [ImageCodec](ImageCodec) -- encoders, decoders and the identifiers they use
- [GpPropertyItem](Types/GpPropertyItem) type
- [GpEncoderParameter](Types/GpEncoderParameter) type
- [ColorPalette](Types/ColorPalette) type
