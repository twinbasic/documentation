---
title: Metafile
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Metafile
---

# Metafile class
{: .no_toc }

A picture stored as a sequence of drawing commands: a Windows metafile (WMF), an enhanced metafile (EMF) or an EMF+ metafile.

A **Metafile** inherits every member of [**GdiPlusImage**](GdiPlusImage), so it can be drawn with [**Graphics.DrawImage**](Graphics#drawimage), and it scales without losing quality because it holds commands, not pixels. A program can also record one: a [**Graphics**](Graphics) created from a **Metafile** that is being recorded writes its drawing commands into it. The class mirrors the GDI+ [Metafile](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusheaders/nl-gdiplusheaders-metafile) class.

* TOC
{:toc}

## Creating

Syntax: *mf* **= Metafile**( *filename* )

Syntax: *mf* **= Metafile**( *filename*, *header* )

Syntax: *mf* **= Metafile**( *stream* )

Syntax: *mf* **= Metafile**( *referenceHdc* [ , *type* [ , *description* ] ] )

Syntax: *mf* **= Metafile**( *referenceHdc*, *frameRect* [ , *frameUnit* [ , *type* [ , *description* ] ] ] )

Syntax: *mf* **= Metafile**( *filename*, *referenceHdc* [ , ... ] )

Syntax: *mf* **= Metafile**( *stream*, *referenceHdc* [ , ... ] )

Each form is also available as **New Metafile**( ... ) with the same arguments.

<!-- test: Im_MetafileTests.New_FromFileName, Im_MetafileTests.New_RecordingToFileNameWithReferenceDc, Im_MetafileTests.New_RecordingWithReferenceDcAndType, Im_MetafileTests.New_ReferenceDcAloneRecords -->
The first three forms play back an existing metafile:

*filename*, *stream*
: *required* A **String** naming a metafile, or an **IStream** to read one from.

*header*
: *required* The [**WmfPlaceableFileHeader**](Types/WmfPlaceableFileHeader) that gives the position and scale of a WMF file that has no such header itself.

The other forms record a new metafile:

*referenceHdc*
: *required* A **LongPtr**: a device context whose resolution and capabilities the metafile is recorded for.

*frameRect*
: *optional* A [**GpRect**](Types/GpRect) or [**GpRectF**](Types/GpRectF): the frame of the picture, in *frameUnit*. Without it, the frame is made from what is drawn.

*frameUnit*
: *optional* A [**GpMetafileFrameUnit**](Enumerations/GpMetafileFrameUnit). The default is **MetafileFrameUnitGdi**, hundredths of a millimetre.

*type*
: *optional* A [**GpEmfType**](Enumerations/GpEmfType): **EmfTypeEmfOnly**, **EmfTypeEmfPlusOnly** or **EmfTypeEmfPlusDual**, the default.

*description*
: *optional* A **String** stored in the metafile.

With a *filename* or a *stream* in front, the recording is written there as it is made.
<!-- /test -->

<!-- test: Im_MetafileTests.Image_LoadsAMetafileFile -->
A metafile can also be loaded with [**GdiPlusImage**](GdiPlusImage#creating), which is the way to load a file that may be a metafile or a raster picture. Its [**Type**](GdiPlusImage#type) is then **ImageTypeMetafile**.
<!-- /test -->

To record a metafile, create a [**Graphics**](Graphics) from it, draw, and release the **Graphics**, which ends the recording. The sample needs a device context, which comes from Windows:

```tb check_build slot=file projname=gdiplus-metafile-record
Module MetafileDC
    Public Declare PtrSafe Function CreateCompatibleDC Lib "gdi32" (ByVal hdc As LongPtr) As LongPtr
    Public Declare PtrSafe Function DeleteDC Lib "gdi32" (ByVal hdc As LongPtr) As Long
End Module
```

```tb check_build check_run projname=gdiplus-metafile-record
Dim user As GdiPlusUser = GdiPlusUser()

Dim dc As LongPtr = CreateCompatibleDC(0)     ' as the screen
Dim mf As Metafile = Metafile(dc)

Dim recorder As Graphics = Graphics(mf)
recorder.FillRectangle SolidBrush(Colors.Orange), 0, 0, 40, 30
Set recorder = Nothing                        ' ends the recording

Dim bmp As Bitmap = Bitmap(200, 150)
Dim g As Graphics = Graphics(bmp)
g.DrawImage mf, 0, 0, 200, 150                ' five times as large
Debug.Print mf.MetafileHeader.IsEmfPlusDual
Debug.Print Hex$(bmp.Pixel(100, 75).argb)
Set mf = Nothing
DeleteDC dc
' Output:
' True
' FFFFA500
```

### MetafileFromHENHMETAFILE

Syntax: *mf* **= MetafileFromHENHMETAFILE**( *hEmf* [ , *deleteEmf* ] )

*hEmf*
: *required* A **LongPtr**: the handle of an enhanced metafile.

*deleteEmf*
: *optional* A **Boolean**. **True** has GDI+ delete the handle together with the **Metafile**. The default is **False**: the handle stays the property of the caller.

<!-- test: Im_MetafileTests.New_FromEmfHandlePlaysBack -->
Returns a **Metafile** that plays back the enhanced metafile.
<!-- /test -->

### MetafileFromHMETAFILE

Syntax: *mf* **= MetafileFromHMETAFILE**( *hWmf*, *header* [ , *deleteWmf* ] )

*hWmf*
: *required* A **LongPtr**: the handle of a Windows metafile.

*header*
: *required* The [**WmfPlaceableFileHeader**](Types/WmfPlaceableFileHeader) that gives its position and scale.

*deleteWmf*
: *optional* A **Boolean**, as for **MetafileFromHENHMETAFILE**.

<!-- test: Im_MetafileTests.New_FromWmfHandleWithAPlaceableHeader -->
Returns a **Metafile** that plays back the Windows metafile.
<!-- /test -->

The metafile in the samples below comes from GDI. This module makes an enhanced metafile with a rectangle in it, and the **Metafile** plays it back.

```tb check_build slot=file projname=gdiplus-metafile
Module GdiMetafile
    Public Declare PtrSafe Function DeleteEnhMetaFile Lib "gdi32" (ByVal h As LongPtr) As Long
    Private Declare PtrSafe Function CreateEnhMetaFileW Lib "gdi32" (ByVal hdcRef As LongPtr, ByVal fileName As LongPtr, ByVal rc As LongPtr, ByVal desc As LongPtr) As LongPtr
    Private Declare PtrSafe Function CloseEnhMetaFile Lib "gdi32" (ByVal hdc As LongPtr) As LongPtr
    Private Declare PtrSafe Function Rectangle Lib "gdi32" (ByVal hdc As LongPtr, ByVal l As Long, ByVal t As Long, ByVal r As Long, ByVal b As Long) As Long
    Private Declare PtrSafe Function CreateSolidBrush Lib "gdi32" (ByVal c As Long) As LongPtr
    Private Declare PtrSafe Function SelectObject Lib "gdi32" (ByVal hdc As LongPtr, ByVal h As LongPtr) As LongPtr
    Private Declare PtrSafe Function DeleteObject Lib "gdi32" (ByVal h As LongPtr) As Long

    ' Returns the handle of an enhanced metafile with one red rectangle.
    Public Function MakeRedRectangleEmf(ByVal width As Long, ByVal height As Long) As LongPtr
        Dim dc As LongPtr = CreateEnhMetaFileW(0, 0, 0, 0)
        Dim brush As LongPtr = CreateSolidBrush(vbRed)
        Dim old As LongPtr = SelectObject(dc, brush)
        Rectangle dc, 0, 0, width, height
        SelectObject dc, old
        DeleteObject brush
        Return CloseEnhMetaFile(dc)
    End Function
End Module
```

```tb check_build check_run projname=gdiplus-metafile
Dim user As GdiPlusUser = GdiPlusUser()

Dim hemf As LongPtr = GdiMetafile.MakeRedRectangleEmf(40, 30)
Dim mf As Metafile = MetafileFromHENHMETAFILE(hemf, True)     ' the Metafile deletes the handle
Debug.Print mf.Type & " " & mf.Width & " " & mf.Height

Dim bmp As Bitmap = Bitmap(60, 50)
Dim g As Graphics = Graphics(bmp)
g.Clear Colors.White
g.DrawImage mf, 5, 5
Debug.Print Hex$(bmp.Pixel(20, 20).argb)
Debug.Print Hex$(bmp.Pixel(55, 45).argb)
' Output:
' 2 40 30
' FFFF0000
' FFFFFFFF
```

### Clone

Syntax: *copy* **=** *mf*.**Clone**( )

Returns a new **Metafile** that plays back the same commands.

## Information

### MetafileHeader

Syntax: *header* **=** *mf*.**MetafileHeader**

Returns the [**MetafileHeader**](Types/MetafileHeader) of the metafile: its kind, size, resolution and bounds. The property is read-only. The functions [**GetMetafileHeader**](Helpers#getmetafileheader), **GetMetafileHeaderFromEmf** and **GetMetafileHeaderFromWmf** read the header of a file, a stream or a handle without making a **Metafile**.

### DownLevelRasterizationLimit

Syntax: *dpi* **=** *mf*.**DownLevelRasterizationLimit**

Syntax: *mf*.**DownLevelRasterizationLimit** **=** *dpi*

Gets or sets the resolution, in dots per inch, at which GDI+ rasterizes the parts of an EMF+ metafile that a down-level reader (one that knows only EMF) cannot draw. It matters for a metafile recorded for a printer that is to be drawn on the screen: set it to the screen resolution, 96 or 120. The value 0 means the resolution of the device.

### GetHENHMETAFILE

Syntax: *hEmf* **=** *mf*.**GetHENHMETAFILE**( )

Returns a handle to an enhanced metafile with the commands of the **Metafile**. The **Metafile** cannot be used afterwards: its other members fail. The program must delete the handle with the GDI function `DeleteEnhMetaFile`.

```tb check_build check_run projname=gdiplus-metafile
Dim user As GdiPlusUser = GdiPlusUser()

Dim mf As Metafile = MetafileFromHENHMETAFILE(GdiMetafile.MakeRedRectangleEmf(40, 30), True)
Dim header As MetafileHeader = mf.MetafileHeader
Debug.Print header.IsEmf & " " & header.IsEmfPlus & " " & header.IsWmf
Debug.Print header.Width & " " & header.Height

Dim copy As Metafile = mf.Clone()
Debug.Print copy.Width

Dim hemf As LongPtr = mf.GetHENHMETAFILE()
Debug.Print hemf <> 0
DeleteEnhMetaFile hemf
' Output:
' True False False
' 40 30
' 40
' True
```

## Playing and converting

### PlayRecord

Syntax: *status* **=** *mf*.**PlayRecord**( *recordType*, *flags*, *dataSize*, *data* )

*recordType*
: *required* A [**GpEmfPlusRecordType**](Enumerations/GpEmfPlusRecordType).

*flags*
: *required* The flags of the record, a **Long**.

*dataSize*
: *required* The size of *data* in bytes.

*data*
: *required* The first **Byte** of the record data, passed by reference. The data must be aligned to 4 bytes for an EMF or EMF+ metafile and to 2 bytes for a WMF.

<!-- test: Im_MetafileTests.EnumerateMetaFile_CallsTheCallbackUntilItReturnsFalse -->
Plays one record. A program calls it from the callback of [**Graphics.EnumerateMetaFile**](Graphics#enumeratemetafile), to draw a record or to change it first. GDI+ calls the callback for each record of the metafile in turn. The callback returns 1 to go on and 0 to stop. When it stops, **EnumerateMetaFile** fails with the status **Aborted**.
<!-- /test -->

### ConvertToEmfPlus

Syntax: *status* **=** *mf*.**ConvertToEmfPlus**( *refGraphics* [ , *conversionFailureFlag* [ , *emfType* [ , *description* ] ] ] )

Syntax: *status* **=** *mf*.**ConvertToEmfPlus**( *refGraphics*, *filename* [ , *conversionFailureFlag* [ , *emfType* [ , *description* ] ] ] )

Syntax: *status* **=** *mf*.**ConvertToEmfPlus**( *refGraphics*, *stream* [ , *conversionFailureFlag* [ , *emfType* [ , *description* ] ] ] )

*refGraphics*
: *required* A [**Graphics**](Graphics) that gives the resolution to convert for.

*filename*, *stream*
: A **String** or an **IStream** that receives the converted metafile. Without either, the converted metafile is only in memory.

*conversionFailureFlag*
: *optional* A **Long** that receives a [**GpConvertToEmfPlusFlags**](Enumerations/GpConvertToEmfPlusFlags) value telling why a record could not be converted.

*emfType*
: *optional* A [**GpEmfType**](Enumerations/GpEmfType). The default is **EmfTypeEmfPlusOnly**.

*description*
: *optional* A **String** stored in the metafile.

<!-- test: Im_MetafileTests.ConvertToEmfPlus_WithoutFileNameOrStream, Im_MetafileTests.ConvertToEmfPlus_WithFileName -->
Converts an EMF metafile into an EMF+ metafile. The **Metafile** itself becomes the converted one. It needs GDI+ 1.1 (Windows 7 or later).
<!-- /test -->

<!-- test: sample gdiplus-converttoemfplus-failure -->
> [!NOTE] 1.0.0.0
> A failure of **ConvertToEmfPlus** is only in the status that it returns. It raises no error, whatever [**GdipErrorHandlingStrategy**](GdiPlusBase#gdiperrorhandlingstrategy) is, and **LastResult** does not change. Compare the returned status with **Ok**.

```tb probe check_run id=gdiplus-converttoemfplus-failure projname=gdiplus-metafile
Dim user As GdiPlusUser = GdiPlusUser()
Dim mf As Metafile = MetafileFromHENHMETAFILE(GdiMetafile.MakeRedRectangleEmf(40, 30), True)
Dim g As Graphics = Graphics(Bitmap(10, 10))
Debug.Print mf.ConvertToEmfPlus(g, Environ$("TEMP") & "\tbdocs-no-such-folder\x.emf") <> Ok
Debug.Print mf.LastResult = Ok
' Output:
' True
' True
```

```tb check_build check_run projname=gdiplus-metafile
Dim user As GdiPlusUser = GdiPlusUser()

Dim mf As Metafile = MetafileFromHENHMETAFILE(GdiMetafile.MakeRedRectangleEmf(40, 30), True)
Dim g As Graphics = Graphics(Bitmap(10, 10))
Debug.Print mf.ConvertToEmfPlus(g) = Ok
Debug.Print mf.MetafileHeader.IsEmfPlus
' Output:
' True
' True
```

## Example

The example draws a metafile twice, at two sizes. The metafile scales without losing its sharp edges.

```tb check_build check_run projname=gdiplus-metafile
Dim user As GdiPlusUser = GdiPlusUser()

Dim mf As Metafile = MetafileFromHENHMETAFILE(GdiMetafile.MakeRedRectangleEmf(40, 30), True)
Dim bmp As Bitmap = Bitmap(80, 30)
Dim g As Graphics = Graphics(bmp)
g.Clear Colors.White

g.DrawImage mf, 0, 0, 40, 30         ' at its own size
g.DrawImage mf, 42, 0, 20, 15        ' half size

Debug.Print Hex$(bmp.Pixel(10, 10).argb)
Debug.Print Hex$(bmp.Pixel(50, 10).argb)
Debug.Print Hex$(bmp.Pixel(50, 25).argb)
' Output:
' FFFF0000
' FFFF0000
' FFFFFFFF
```

## See Also

- [Metafile](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusheaders/nl-gdiplusheaders-metafile) -- Microsoft's documentation of the GDI+ class
- [GdiPlusImage](GdiPlusImage) class
- [Graphics](Graphics) class
- [MetafileHeader](Types/MetafileHeader) type
- [WmfPlaceableFileHeader](Types/WmfPlaceableFileHeader) type
- [GpMetafileFrameUnit](Enumerations/GpMetafileFrameUnit) enumeration
- [GpEmfType](Enumerations/GpEmfType) enumeration
