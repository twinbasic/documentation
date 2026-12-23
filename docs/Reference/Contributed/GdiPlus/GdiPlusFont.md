---
title: GdiPlusFont
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/GdiPlusFont
redirect_from:
  - /tB/Packages/Contributed/GdiPlus/Font
has_toc: false
---

# GdiPlusFont class
{: .no_toc }

Describes a font by its family, size, style and unit, for drawing and measuring text.

A **GdiPlusFont** object is what [**Graphics.DrawString**](Graphics) and [**Graphics.MeasureString**](Graphics) take to draw and measure text. It holds one [**FontFamily**](FontFamily), a size, a style such as bold or italic, and the unit of the size. A **GdiPlusFont** is read-only after it is created: to change the size or the style, create another one. The class mirrors the GDI+ [Font](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusheaders/nl-gdiplusheaders-font) class.

<!-- test: Fx_FontTests.Font_VariableDeclaredAsGdiPlusFont_HoldsAGdiPlusFont, Gr_GraphicsTests.Font_AssignedToAVariableOfTheStdoleType_Fails, compile NewFontWithoutPrefix, compile GrNewBareFontIsNotThePackagesClass -->
> [!NOTE] 1.0.2.0
> The class is not named **Font**, which is the OLE type of that name in every project that references OLE Automation, as a default project does. A **GdiPlusFont** cannot be assigned to a variable declared **As Font**, and `New Font(...)` does not create one.

* TOC
{:toc}

## Creating

The forms that take a family or its name are available both as the function **GdiPlusFont**( ... ) and as **New GdiPlusFont**( ... ). The two are the same. The forms that take a device context are functions with names of their own.

A form that fails [raises an error](GdiPlusBase#error-handling).

### From a family name

Syntax: *font* **= GdiPlusFont**( *familyName*, *emSize* [, *style* [, *unit* [, *fontCollection*]]] )

*familyName*
: *required* A **String** naming the font family, such as `"Segoe UI"`.

*emSize*
: *required* A **Single** with the size of the em square, in the unit given by *unit*. It must be greater than 0. A fractional literal such as `9.5` is a **Double** and the overloaded function refuses it (TB5073): write `9.5!`.

*style*
: *optional* A [**GpFontStyle**](Enumerations/GpFontStyle) value or a combination of them. The default is **FontStyleRegular**.

*unit*
: *optional* A [**GpUnit**](Enumerations/GpUnit) value for *emSize*. The default is **UnitPoint**.

*fontCollection*
: *optional* A [**FontCollection**](FontCollection) in which to look for the family. When it is omitted, the installed fonts are searched.

When the family of *familyName* is found and the font cannot be created from it, as when the family lacks *style*, the font is created in the generic sans serif family, as the GDI+ C++ class does, and no error is raised. To find out whether a name exists, create a [**FontFamily**](FontFamily#creating) from it, which fails when it does not, and to find out whether it has a style, use [**IsStyleAvailable**](FontFamily#isstyleavailable).

<!-- test: Fx_FontTests.Font_FromAFamilyName_KeepsSizeStyleAndUnit, Fx_FontTests.Font_UnknownFamilyName_FallsBackToGenericSansSerif, Fx_SharedHandleTests.Font_AfterManyFallbacks_GenericSansSerifStillWorks -->
A *familyName* that is not found is not a failure. The font is created in the generic sans serif family instead, as the GDI+ C++ class does, and no error is raised. The generic family stays usable however many fonts fall back to it.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim f As GdiPlusFont = GdiPlusFont(GenericSansSerif(), 12!, FontStyleBold, UnitPixel)
Debug.Print f.IsAvailable    ' True
Debug.Print f.Size           ' 12
Debug.Print f.Style          ' 1
Debug.Print f.Unit           ' 2

' A name that does not exist falls back to the generic sans serif family.
Dim g As GdiPlusFont = GdiPlusFont("No such family", 20, FontStyleItalic, UnitPixel)
Debug.Print g.IsAvailable                                                  ' True
Debug.Print g.Family.FamilyName = GenericSansSerif().FamilyName            ' True
```
<!-- /test -->

### From a family

Syntax: *font* **= GdiPlusFont**( *family*, *emSize* [, *style* [, *unit*]] )

*family*
: *required* A [**FontFamily**](FontFamily).

<!-- test: Fx_FontTests.Font_FromAnUnavailableFamily_IsNotAvailable -->
The other parameters are as for a family name. An *emSize* of 0 or less, and a *family* that is not available, make the call fail with the status **InvalidParameter**, which is error 3302. When the program ignores errors, the result is a font whose [**IsAvailable**](#isavailable) is **False**.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim fam As FontFamily = GenericSerif()
Dim f As GdiPlusFont = GdiPlusFont(fam, 9.5!, FontStyleBold Or FontStyleItalic)
Debug.Print f.Size    ' 9.5
Debug.Print f.Style   ' 3
Debug.Print f.Unit    ' 3

GdipErrorHandlingStrategy = IgnoreErrors
Dim bad As GdiPlusFont = GdiPlusFont(fam, 0!)
Debug.Print bad.IsAvailable    ' False
Debug.Print bad.LastResult     ' 2
GdipErrorHandlingStrategy = RaiseErrors
```
<!-- /test -->

### From a device context or a GDI font

Syntax: *font* **= FontFromHDC**( *hdc* )

Syntax: *font* **= FontFromHFONT**( *hdc*, *hfont* )

Syntax: *font* **= FontFromLOGFONTA**( *hdc*, *logfont* )

Syntax: *font* **= FontFromLOGFONTW**( *hdc*, *logfont* )

*hdc*
: *required* A **LongPtr** handle of a device context.

*hfont*
: *required* A **LongPtr** handle of a GDI font. When it is 0, or the description of the font cannot be read, the font selected into *hdc* is used instead. The handle stays with the caller.

*logfont*
: *required* A **LOGFONTA** structure for **FontFromLOGFONTA**, or a **LOGFONTW** for **FontFromLOGFONTW** (the package's `GDIP_LOGFONTA` and `GDIP_LOGFONTW` types), that describes the font. [**GetLogFontA** and **GetLogFontW**](#getlogfonta-getlogfontw) return such structures.

**FontFromHDC** creates a font from the font selected into the device context, **FontFromHFONT** from a GDI font, and the other two from the description of a GDI font.

GDI+ draws only TrueType and OpenType fonts. For any other font, such as the raster font that a new device context starts with, the call fails with the status **NotTrueTypeFont**, which is error 3316.

<!-- test: Fx_FontTests.FontFromHFONT_OfTheDefaultGuiFont_IsAvailable -->
The function in the example makes a GDI+ font from the font that Windows keeps for dialogs:

```tb check_build slot=file projname=gdiplus-font
Module GdiFonts
    Private Declare PtrSafe Function GetDC Lib "user32" (ByVal hwnd As LongPtr) As LongPtr
    Private Declare PtrSafe Function ReleaseDC Lib "user32" (ByVal hwnd As LongPtr, ByVal hdc As LongPtr) As Long
    Private Declare PtrSafe Function GetStockObject Lib "gdi32" (ByVal index As Long) As LongPtr

    Public Function DialogFont() As GdiPlusFont
        Dim dc As LongPtr = GetDC(0)
        Set DialogFont = FontFromHFONT(dc, GetStockObject(17))    ' 17 is DEFAULT_GUI_FONT
        ReleaseDC 0, dc
    End Function
End Module
```

```tb check_build check_run projname=gdiplus-font
Dim user As GdiPlusUser = GdiPlusUser()

Dim f As GdiPlusFont = GdiFonts.DialogFont()
Debug.Print f.IsAvailable    ' True
Debug.Print f.Size > 0       ' True
```
<!-- /test -->

### From a GDI+ handle

Syntax: *object* **= New GdiPlusFont**( *font* [, *status*] )

*font*
: *required* A **GpFont**, the package's structure for the handle of a GDI+ font: its one field, **Native**, a **LongPtr**, holds the handle. The function **GpFont**( ) returns one that holds 0.

*status*
: *optional* A [**GpStatus**](Enumerations/GpStatus) that the new object takes as the result of its creation. The default is **Ok**. Any other status is handled as a failed call is, as [**GdiPlusBase**](GdiPlusBase#error-handling) describes.

This form has no function of the same name: it is written with **New** only.

<!-- test: Fx_HandleTests.Font_NewFromAHandle_UsesTheFont, Fx_HandleTests.Font_NewFromAHandle_TheStatusIsTheResult -->
Wraps a GDI+ font that already exists, such as one that a program makes with its own `Declare` of a flat GDI+ function (`GdipCreateFont`, `GdipCreateFontFromDC`).

```tb
Dim h As GpFont
h.Native = fontHandle      ' from the program's own GdipCreateFont
Dim f As GdiPlusFont = New GdiPlusFont(h)
```
<!-- /test -->

The new object owns the handle: it deletes the font when it ends, so the program does not delete it, and does not use the handle after that.

### Clone

Syntax: *copy* **=** *font*.**Clone**( )

Returns a new **GdiPlusFont** with the same family, size, style and unit.

## Size and style

### Family
{: .no_toc }

Syntax: *font*.**Family**

Returns a [**FontFamily**](FontFamily) object for the font's family.

### IsAvailable
{: .no_toc }

Syntax: *font*.**IsAvailable**

Returns **True** when the object holds a GDI+ font. It is **False** only when creating the font failed and the program [ignores errors](GdiPlusBase#error-handling); [**LastResult**](GdiPlusBase#lastresult) then has the reason.

### Size
{: .no_toc }

Syntax: *font*.**Size**

Returns a **Single** with the size of the em square, in the font's [**Unit**](#unit).

### Style
{: .no_toc }

Syntax: *font*.**Style**

Returns the [**GpFontStyle**](Enumerations/GpFontStyle) value or combination of values that the font was created with.

### Unit
{: .no_toc }

Syntax: *font*.**Unit**

Returns the [**GpUnit**](Enumerations/GpUnit) value of [**Size**](#size).

## Metrics

<!-- test: Fx_FontTests.Font_AscentAndLineSpacing_AreScaledFromTheDesignMetrics -->
The metrics of a font come from its family's design-unit values ([**EmHeight**](FontFamily#emheight), [**CellAscent**](FontFamily#cellascent), [**CellDescent**](FontFamily#celldescent) and [**LineSpacing**](FontFamily#linespacing) of the family, for the font's style), scaled by the font's size. [**Ascent**](#ascent), [**Descent**](#descent) and [**LineSpacing**](#linespacing) are in the font's [**Unit**](#unit); [**GetHeight**](#getheight) is in pixels or in the unit of a **Graphics** object.
<!-- /test -->

### Ascent
{: .no_toc }

Syntax: *font*.**Ascent**

Returns a **Single** with the distance from the top of a line of text to its baseline, in the font's unit: *Size* x *CellAscent* / *EmHeight*.

### Descent
{: .no_toc }

Syntax: *font*.**Descent**

Returns a **Single** with the distance from the baseline to the bottom of a line of text, in the font's unit: *Size* x *CellDescent* / *EmHeight*.

### LineSpacing
{: .no_toc }

Syntax: *font*.**LineSpacing**

Returns a **Single** with the distance between the baselines of two consecutive lines, in the font's unit: *Size* x *LineSpacing* / *EmHeight*, where the last *LineSpacing* is the family's.

### GetHeight
{: .no_toc }

Syntax: *height* **=** *font*.**GetHeight**( *gr* )

Syntax: *height* **=** *font*.**GetHeight**( *dpi* )

*gr*
: *required* A [**Graphics**](Graphics) object. The result is in the page unit of that object, and depends on its resolution.

*dpi*
: *required* A **Single** with the number of pixels per inch of the device.

<!-- test: Fx_FontTests.Font_GetHeight_ScalesWithTheResolutionForPoints -->
Returns a **Single** with the line spacing of the font. With *dpi*, the result is in pixels for a device of that resolution. A font in pixels has the same height at every resolution, and a font in points has a height proportional to the resolution, equal to [**LineSpacing**](#linespacing) at 72 pixels per inch.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim px As GdiPlusFont = GdiPlusFont(GenericSansSerif(), 20!, FontStyleRegular, UnitPixel)
Debug.Print Abs(px.GetHeight(96!) - px.LineSpacing) < 0.01       ' True
Debug.Print Abs(px.GetHeight(300!) - px.LineSpacing) < 0.01      ' True

Dim pt As GdiPlusFont = GdiPlusFont(GenericSansSerif(), 10!, FontStyleRegular, UnitPoint)
Debug.Print Abs(pt.GetHeight(72!) - pt.LineSpacing) < 0.01       ' True
Debug.Print Abs(pt.GetHeight(144!) - 2 * pt.LineSpacing) < 0.01  ' True
Debug.Print px.Ascent > 0 And px.Descent > 0                     ' True
```
<!-- /test -->

## Interoperating with GDI

### GetLogFontA, GetLogFontW
{: .no_toc }

Syntax: *logfont* **=** *font*.**GetLogFontA**( *g* )

Syntax: *logfont* **=** *font*.**GetLogFontW**( *g* )

Syntax: *status* **=** *font*.**GetLogFontA**( *g*, *logfonta* )

Syntax: *status* **=** *font*.**GetLogFontW**( *g*, *logfontw* )

*g*
: *required* A [**Graphics**](Graphics) object. Its page unit and resolution convert the font's size to the height in the structure.

*logfonta*, *logfontw*
: *required* A **LOGFONTA** or **LOGFONTW** structure that receives the description.

<!-- test: Fx_FontTests.Font_GetLogFontW_GivesANegativeHeightForAPixelFont -->
Returns a **LOGFONTA** or **LOGFONTW** structure (the package's `GDIP_LOGFONTA` and `GDIP_LOGFONTW` types) that describes the font, in a form that the GDI function **CreateFontIndirect** accepts. The second form of each fills a structure that the caller owns and returns a [**GpStatus**](Enumerations/GpStatus). The height is negative: a pixel font of 20 pixels gives -20.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim f As GdiPlusFont = GdiPlusFont(GenericSansSerif(), 20!, FontStyleBold, UnitPixel)
Dim bmp As Bitmap = Bitmap(10, 10)
Dim g As Graphics = Graphics(bmp)
Dim lf As GDIP_LOGFONTW = f.GetLogFontW(g)
Debug.Print lf.LFHeight   ' -20
Debug.Print lf.LFWeight   ' 700

Dim dc As LongPtr = g.GetHDC()
Dim again As GdiPlusFont = FontFromLOGFONTW(dc, lf)
g.ReleaseHDC dc
Debug.Print again.Style   ' 1
```
<!-- /test -->

## See Also

- [FontFamily](FontFamily) class -- a family of fonts, and its design metrics
- [FontCollection](FontCollection) class -- a set of font families to take a font from
- [StringFormat](StringFormat) class -- the layout of the text that a font draws
- [Graphics](Graphics) class -- **DrawString** and **MeasureString**
- [Enumerations/GpFontStyle](Enumerations/GpFontStyle) -- the styles
- [Font class](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusheaders/nl-gdiplusheaders-font) -- Microsoft's GDI+ reference
