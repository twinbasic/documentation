---
title: GdiPlus Package
parent: Contributed Packages
has_toc: false
indexed_from: 1.0.2.0
permalink: /tB/Packages/Contributed/GdiPlus/
exclude_from_docs:
  - ModMain
  - TypesTest
  - GpGraphics
  - GpPath
  - GpPathIterator
  - GpRegion
  - GpMatrix
  - GpPen
  - GpBrush
  - GpSolidFill
  - GpHatch
  - GpLineGradient
  - GpPathGradient
  - GpTexture
  - GpCustomLineCap
  - GpArrowCap
  - GpFont
  - GpFontFamily
  - GpFontCollection
  - GpInstalledFontCollection
  - GpPrivateFontCollection
  - GpStringFormat
  - GpImage
  - GpBitmap
  - GpMetafile
  - GpCachedBitmap
  - GpImageAttributes
  - GpEffect
  - GpMarkerPath
  - GpSubPathPath
  - GpPathData
  - GDIP_BITMAPINFO
  - GDIP_BITMAPINFOHEADER
  - GDIP_BOOL
  - GDIP_ENHMETAHEADER3
  - GDIP_FontWeight
  - GDIP_GDI_BITMAP_COMPRESSION
  - GDIP_IDirectDrawSurface7
  - GDIP_IStream
  - GDIP_LOGFONTA
  - GDIP_LOGFONTW
  - GDIP_METAHEADER
  - GDIP_POINT
  - GDIP_RECT
  - GDIP_RECTF
  - GDIP_SIZE
  - GDIP_UUID
  - GDIPDEF_UUID
  - GdipArrowCap
  - GdipBitmap
  - GdipBrush
  - GdipCachedBitmap
  - GdipColor
  - GdipColorMatrix
  - GdipEffects
  - GdipEnums
  - GdipFont
  - GdipFontCollection
  - GdipFontFamily
  - GdipGdiPlusUser
  - GdipGraphics
  - GdipGraphicsPath
  - GdipHatch
  - GdipImage
  - GdipImageAttributes
  - GdipImageCodec
  - GdipImaging
  - GdipInstalledFontCollection
  - GdipLineCap
  - GdipLineGradient
  - GdipMatrix
  - GdipMetaHeader
  - GdipMetafile
  - GdipModule
  - GdipPathData
  - GdipPathGradient
  - GdipPathIterator
  - GdipPen
  - GdipPixelFormats
  - GdipPlatform
  - GdipPrivateFontCollection
  - GdipRegion
  - GdipSolidBrush
  - GdipStringFormat
  - GdipTexture
  - GdipVBGraphics
  - Types
---

# GdiPlus Package
{: .no_toc }

**Author:** Sunderland Ober Consulting. **Version:** 1.0.2.0. **On GitHub:** [KubaO/GdiPlus](https://github.com/KubaO/GdiPlus), in the folder *GdiPlus*.

The **GdiPlus** contributed package is a twinBASIC interface to Windows GDI+: classes for drawing lines, shapes, text and images on a device context, a window or a bitmap, with pens, brushes, fonts, paths, regions and transformations.

GDI+ is the graphics library of Windows from Windows XP on. Where the older GDI draws in whole pixels with a few fixed colours, GDI+ draws with floating-point coordinates, antialiasing, colours that have an alpha (opacity) channel, gradients, and transformations of the whole drawing surface. The package wraps the flat functions of the GDI+ library in classes that follow the C++ classes Microsoft publishes with GDI+: a [**Graphics**](Graphics) object draws, a [**Pen**](Pen) or a brush such as [**SolidBrush**](SolidBrush) says how, a [**Bitmap**](Bitmap) holds the pixels. Each class page here links to the Microsoft page of the class it follows. The package is published under the MIT licence, and its versions follow [Semantic Versioning](https://semver.org).

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim bmp As Bitmap = Bitmap(64, 64)
Dim g As Graphics = Graphics(bmp)
g.Clear(Colors.White)
g.FillRectangle SolidBrush(Color(0, 128, 255)), 0, 0, 32, 32
Debug.Print Hex$(bmp.Pixel(10, 10).argb)
Debug.Print Hex$(bmp.Pixel(50, 50).argb)
' Output:
' FF0080FF
' FFFFFFFF
```

## Getting started

A **GdiPlusUser** starts GDI+, and without one the other classes fail with status 18, *GdiplusNotInitialized*. Any number of instances can exist. GDI+ stops when the last one and the last object of the package are gone, in whatever order. Create it with the function of the same name, in a variable that lives as long as the program draws:

```tb check_build
Dim user As GdiPlusUser = GdiPlusUser()
```

<!-- test: StartupTests.Bitmap_BeforeTheFirstUseOfADimAsNewUser_FailsWithStatus18, StartupTests.Bitmap_AfterSetOfAUser_IsCreated -->
A **GdiPlusUser** declared `Dim user As New GdiPlusUser` is not created until the variable is first used, so the GDI+ objects made before that fail with status 18. Use `Dim user As GdiPlusUser = GdiPlusUser()`, or `Set` the variable in the load handler. See [**GdiPlusUser**](GdiPlusUser#keeping-the-instance-alive).
<!-- /test -->

A class that a program creates is created in two ways that are one thing: `New Pen(...)` and the function `Pen(...)`. This section documents both under *Creating* on the page of the class. The structures of the package, such as [**GpPointF**](Types/GpPointF) and [**GpRect**](Types/GpRect), have such functions too: `GpRect(0, 0, 10, 10)`.

An object made from something that already exists, such as a window, a device context or a GDI handle, comes from a function with a name of its own: [**GraphicsFromHDC**](Graphics#creating), [**BitmapFromHBITMAP**](Bitmap#creating), [**GdiPlusFont**](GdiPlusFont#creating)'s **FontFromHFONT**, [**RegionFromHRGN**](Region#creating).

<!-- test: Gr_LibraryTests.Image_AssignedToAVariableOfTheVbType_Fails, Gr_LibraryTests.Image_AssignedToAGdiPlusImageVariable_IsUsable, Gr_GraphicsTests.Font_AssignedToAVariableOfTheStdoleType_Fails, Gr_GraphicsTests.Font_AssignedToAGdiPlusFontVariable_IsUsable, compile GrNewBareFontIsNotThePackagesClass -->
> [!NOTE] 1.0.2.0
> The classes for pictures and fonts are [**GdiPlusImage**](GdiPlusImage) and [**GdiPlusFont**](GdiPlusFont). **Image** and **Font** are the control and the OLE type of those names, which every default project has, and an object of this package cannot be assigned to a variable of either type.

### Drawing on a bitmap

The sample above draws on a [**Bitmap**](Bitmap): `Graphics(bmp)` makes a drawing surface for it, and every drawing call of the **Graphics** changes its pixels, which `bmp.Pixel(x, y)` reads back. A bitmap is the easiest surface to start with, because it needs no window.

### Drawing in a window

A program that handles the window messages itself creates its **GdiPlusUser** on `WM_CREATE`, and in `WM_PAINT` makes a buffered **Graphics** with [**BufferedGraphicsFromHWND**](Graphics#bufferedgraphicsfromhwnd), draws, and releases it, which copies the picture to the window. [Painting a window or a form](Graphics#painting-a-window-or-a-form) shows the whole window procedure.

### Drawing in a form

A form creates its **GdiPlusUser** in `Form_Load`, makes a [**BufferedGraphicsFromHDC**](Graphics#bufferedgraphicsfromhdc) of the form's **hDC** property in its **Paint** event, draws, and sets the variable to **Nothing**:

```tb check_build inherits=Form
Dim mGdiPlus As GdiPlusUser

Sub Form_Load()
    ScaleMode = vbPixels
    Set mGdiPlus = GdiPlusUser()
End Sub

Sub Form_Paint()
    Dim area As GpRect = GpRect(0, 0, ScaleWidth, ScaleHeight)
    Dim gr As Graphics = BufferedGraphicsFromHDC(hDC, area)
    gr.Clear(Colors.White)
    gr.DrawLine(Pen(Colors.Blue, 3), 10, 10, 100, 60)
    Set gr = Nothing
End Sub

Sub Form_Resize()
    Refresh
End Sub
```

## Failures

<!-- test: Gr_BaseTests.GdipErrorHandlingStrategy_Default_RaisesErrors, Gr_BaseTests.IgnoreErrors_AFailedCall_RaisesNothing -->
A call that fails raises a run-time error, whose number is 3300 plus the [**GpStatus**](Enumerations/GpStatus) of the call. A constructor that fails raises the error too, and returns no object. The object also keeps its last failure in its **LastResult** property until **ClearResult** is called. The global variable **GdipErrorHandlingStrategy** makes the package ignore failures, or call a handler, instead of raising an error. [**GdiPlusBase**](GdiPlusBase#error-handling) has the details.
<!-- /test -->

## Conventions

These hold for every member of the package.

### Colours

Every colour is a [**Color**](Types/Color), never a bare number. `Colors.Orange` is a named colour, `Color(255, 128, 0)` is made of its channels, and `ColorFromVB(vbRed)` converts a Visual Basic colour. [**VBGraphics**](VBGraphics) is the exception: its drawing statements take Visual Basic colours.

### Arrays

<!-- test: Gr_MatrixTests.Elements_Get_StartsAtZero, Gr_MatrixTests.Elements_Let_AnyLowerBound_SetsTheElements, Gr_MatrixTests.TransformPoints_ArrayFromFive_TransformsEveryPoint -->
Every array that the package returns starts at index 0. An array passed to the package may start at any index, and all its elements are used. A call that has nothing to return gives an array with no elements, and its status is **Ok**.
<!-- /test -->

### Points, sizes and rectangles

Points, sizes and rectangles are passed by reference, and the package does not change them unless the member says so. An element of an array can be passed as it is: `g.DrawLine(line, points(0), points(1))`.

<!-- test: bug udt-array-element-method-call-crash -->
> [!WARNING] BETA 1063
> Calling a method or reading a property of an element of an array of a type of the package (points, sizes, rectangles, colours), as in `points(0).Add(p)` or `rects(0).Right`, ends the program. This is a defect of twinBASIC. Fields such as `.X` and `.argb` are safe. Copy the element into a variable first, and use the member of the variable.

### Copies

<!-- test: Gr_MatrixTests.Transform_GetOnMatrix_ReturnsTheMatrix, Gr_MatrixTests.Transform_GetOnGraphics_ThroughTheInterface_ReturnsTheMatrix -->
A property that returns an object, such as **Transform**, **Clip** or **PathData**, returns a copy. Changing the copy does not change the object it came from. To do that, assign it back to the property, or pass it to the matching method where the property is read-only: [**SetClip**](Graphics#setclip) for **Clip**.
<!-- /test -->

## What is not documented

The package declares more than a program uses. These parts are left out of this section:

- the handle types, such as **GpGraphics**, **GpPen**, **GpBitmap** and **GpPath**. Each holds the handle of one GDI+ object, and the classes of the package use them in their implementation. A member that takes or returns one says so in words. The constructors that take one are left out with the types, except those of [**GdiPlusFont**](GdiPlusFont#from-a-gdi-handle), [**FontFamily**](FontFamily#from-a-gdi-handle) and [**StringFormat**](StringFormat#from-a-gdi-handle), which wrap a handle that a program has made;
- the structures and enumerations with the prefix **GDIP_**, the **Gdip...** modules that hold the flat function declarations (**GdipGraphics**, **GdipBitmap** and the others), and **GDIPDEF_UUID**. They are the package's own layer over the flat API;
- the protected members that the classes use among themselves, such as **Native**, which returns the handle of the object, and **Class_Terminate**, which releases it. **Class_Terminate** of [**CustomLineCap**](CustomLineCap#creating), which [**ArrowCap**](ArrowCap) inherits, is public, and a program must not call it;
- the test code of the package, the modules **ModMain** and **TypesTest**.

## Classes and interfaces

### Starting GDI+, errors and helpers

- [GdiPlusUser](GdiPlusUser) -- starts GDI+; one instance must exist while the package is used
- [GdiPlusBase](GdiPlusBase) -- the base class of the classes: **LastResult**, the status text and the error handling
- [GdiPlusAbort](GdiPlusAbort) -- an object that GDI+ asks, while it draws an image, whether to go on
- [Helpers](Helpers) -- the functions and constants that belong to no class: status text, pixel formats, effect IDs, metafile headers, property tags
- [ImageCodec](ImageCodec) -- the installed encoders and decoders, and the IDs of image formats and encoder parameters

### Drawing

- [Graphics](Graphics) -- the drawing surface: lines, shapes, text and images on a bitmap, a window or a device context
- [VBGraphics](VBGraphics) -- a **Graphics** that also draws with the `Line`, `Circle` and `PSet` statements of Visual Basic
- [IDeviceContext](IDeviceContext) -- the interface to hand out a Windows device context
- [ITransformable](ITransformable) -- the members that classes with a transformation matrix share

### Paths, regions and transformations

- [GraphicsPath](GraphicsPath) -- a sequence of connected lines, curves and shapes
- [PathIterator](PathIterator) -- reads the figures and points of a path one part after another
- [PathData](PathData) -- the points of a path and their types, in memory
- [Region](Region) -- an area of a drawing surface, of any shape
- [Matrix](Matrix) -- a 3 by 3 affine transformation

### Pens and brushes

- [Pen](Pen) -- draws lines and outlines
- [Colors](Colors) -- the named colours
- [IBrush](IBrush) -- the interface that every brush implements
- [SolidBrush](SolidBrush) -- fills with one colour
- [HatchBrush](HatchBrush) -- fills with a pattern of lines or dots
- [TextureBrush](TextureBrush) -- fills with tiles of an image
- [LinearGradientBrush](LinearGradientBrush) -- fills with a colour that changes along a line
- [PathGradientBrush](PathGradientBrush) -- fills with a colour that changes from a centre to the edge of a path
- [CustomLineCap](CustomLineCap) -- a line end whose shape is a path
- [ArrowCap](ArrowCap) -- a line end in the shape of an arrowhead

### Images and effects

- [GdiPlusImage](GdiPlusImage) -- the base class of bitmaps and metafiles: loading, saving, size, frames and properties
- [Bitmap](Bitmap) -- a raster picture that a program can draw on and read pixel by pixel
- [Metafile](Metafile) -- a picture stored as a sequence of drawing commands
- [CachedBitmap](CachedBitmap) -- a bitmap in the format of one **Graphics**, for fast repeated drawing
- [ImageAttributes](ImageAttributes) -- colour adjustments that GDI+ applies while it draws an image
- [IImageBytes](IImageBytes) -- the COM interface for direct access to the bytes of an image in memory
- [Effect](Effect) -- the base class of the image effects
- [Blur](Blur), [Sharpen](Sharpen), [BrightnessContrast](BrightnessContrast), [HueSaturationLightness](HueSaturationLightness), [Levels](Levels), [Tint](Tint), [ColorBalance](ColorBalance), [ColorMatrixEffect](ColorMatrixEffect), [ColorLUT](ColorLUT), [ColorCurve](ColorCurve), [RedEyeCorrection](RedEyeCorrection) -- the effects

### Text

- [GdiPlusFont](GdiPlusFont) -- a font by family, size, style and unit
- [FontFamily](FontFamily) -- a set of fonts that share a typeface design
- [FontCollection](FontCollection) -- the base class of the two collections
- [InstalledFontCollection](InstalledFontCollection) -- the font families installed on the system
- [PrivateFontCollection](PrivateFontCollection) -- fonts loaded from files or memory for one program
- [StringFormat](StringFormat) -- how a string is laid out: alignment, wrapping, trimming, tab stops

## Types

The [Types](Types/) page lists the structures of the package, in groups:

- colour: [Color](Types/Color), [ColorMatrix](Types/ColorMatrix), [ColorPalette](Types/ColorPalette), [ColorMap](Types/ColorMap), [ColorChannelLUT](Types/ColorChannelLUT)
- geometry: [GpPoint](Types/GpPoint), [GpPointF](Types/GpPointF), [GpSize](Types/GpSize), [GpSizeF](Types/GpSizeF), [GpRect](Types/GpRect), [GpRectF](Types/GpRectF), [CharacterRange](Types/CharacterRange)
- paths: [PathPointType](Types/PathPointType), [PathType](Types/PathType), [TypedPoint](Types/TypedPoint), [TypedPoints](Types/TypedPoints), [SubPath](Types/SubPath), [Marker](Types/Marker)
- images and metafiles: [BitmapData](Types/BitmapData), [MetafileHeader](Types/MetafileHeader), [GpPropertyItem](Types/GpPropertyItem), [GpImageCodecInfo](Types/GpImageCodecInfo), [GpEncoderParameter](Types/GpEncoderParameter)
- starting GDI+: [GdiplusStartupInput](Types/GdiplusStartupInput), [GdiplusStartupOutput](Types/GdiplusStartupOutput)
- the parameters of the effects: [BlurParams](Types/BlurParams), [SharpenParams](Types/SharpenParams) and the others

## Enumerations

The [Enumerations](Enumerations/) page lists the enumerations of the package, in groups by topic. Most follow the GDI+ headers, with **Gp** in front of the name, such as [GpUnit](Enumerations/GpUnit), [GpSmoothingMode](Enumerations/GpSmoothingMode), [GpFontStyle](Enumerations/GpFontStyle), [PixelFormat](Enumerations/PixelFormat) and [GpStatus](Enumerations/GpStatus).

## See Also

- [GDI+ reference](https://learn.microsoft.com/en-us/windows/win32/gdiplus/-gdiplus-gdi-start) -- Microsoft's documentation of GDI+
- [Graphics](Graphics) class -- the drawing surface
- [Bitmap](Bitmap) class -- a picture to draw on
- [Contributed Packages](../) -- the other packages from TWINSERV

## Test cases

The notes and warnings of this section are checked by the test cases in [GdiPlus-tests.twinproj](GdiPlus-tests.twinproj), a twinBASIC project. It uses GdiPlus as a [linked package](../../../../Features/Packages/Linked#manual-management): put the package's `.twinpack` in `%APPDATA%\twinBASIC\packages`, then run the project, and each case prints whether it passes.
