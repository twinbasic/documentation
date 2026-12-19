---
title: SolidBrush
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/SolidBrush
---

# SolidBrush class
{: .no_toc }

A brush that fills a shape with one colour.

A **SolidBrush** is the simplest of the [brushes](IBrush) and implements [**IBrush**](IBrush). Its colour can have an alpha value, so a fill can be partly transparent. The class mirrors the GDI+ [SolidBrush](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusbrush/nl-gdiplusbrush-solidbrush) class.

* TOC
{:toc}

## Creating

Syntax: *brush* **= SolidBrush**( *color* )

Syntax: *brush* **= New SolidBrush**( *color* )

*color*
: *required* A [**Color**](Types/Color) for the brush. Its alpha value is kept.

<!-- test: Br_BrushColourTests.SolidBrush_VBColour_PaintsThatColour, Br_BrushColourTests.SolidBrush_SystemColour_IsTranslated, Br_BrushColourTests.ColorFromVB_IsOpaque -->
[**ColorFromVB**](Types/Color#colorfromvb) makes an opaque **Color** from a Visual Basic colour: a constant such as `vbRed`, the result of `RGB`, or a system colour such as `vbButtonFace`. [**IBrush**](IBrush#colours) lists the ways to make a colour.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(4, 4)
Dim g As Graphics = Graphics(bmp)

g.FillRectangle(SolidBrush(Colors.Orange), 0, 0, 4, 4)
Debug.Print Hex$(bmp.Pixel(1, 1).argb)

g.FillRectangle(SolidBrush(Color(0, 128, 255)), 0, 0, 4, 4)
Debug.Print Hex$(bmp.Pixel(1, 1).argb)

g.FillRectangle(SolidBrush(ColorFromVB(vbRed)), 0, 0, 4, 4)
Debug.Print Hex$(bmp.Pixel(1, 1).argb)
' Output:
' FFFFA500
' FF0080FF
' FFFF0000
```

### Clone

Syntax: *copy* **=** *brush*.**Clone**( )

<!-- test: Br_BrushTests.SolidBrush_Clone_IsIndependent -->
Returns a new **SolidBrush** with the same colour. Changing the copy does not change the original.
<!-- /test -->

## Colour

### Color

Syntax: *brush*.**Color** [ **=** *color* ]

<!-- test: Br_BrushColourTests.SolidBrush_ColorLet_FromAVBColour, Br_BrushColourTests.SolidBrush_ColorGet_ToVB_ReturnsAVBColour -->
Gets or sets the colour of the brush, as a [**Color**](Types/Color) with its alpha value. [**ColorFromVB**](Types/Color#colorfromvb) and [**ToVB**](Types/Color#tovb) convert it from and to a Visual Basic colour, which has no alpha.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim brush As SolidBrush = SolidBrush(Color(128, 10, 20, 30))
Debug.Print Hex$(brush.Color.argb)

brush.Color = ColorFromVB(vbRed)
Debug.Print Hex$(brush.Color.argb)
Debug.Print brush.Color.ToVB() = vbRed
' Output:
' 800A141E
' FFFF0000
' True
```

## Type

### Type

Syntax: *type* **=** *brush*.**Type**

Returns **BrushTypeSolidColor** ([**GpBrushType**](Enumerations/GpBrushType)). The property is read-only.

## Example

A partly transparent fill lets what is under it show through. The example fills a bitmap with white and then with half-transparent red.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(4, 4)
Dim g As Graphics = Graphics(bmp)
g.Clear(Colors.White)

Dim glass As SolidBrush = SolidBrush(Color(128, 255, 0, 0))
g.FillRectangle(glass, 0, 0, 2, 4)

Dim covered As Color = bmp.Pixel(0, 0)
Dim bare As Color = bmp.Pixel(3, 0)
Debug.Print Hex$(covered.R) & " " & Hex$(covered.G)
Debug.Print Hex$(bare.R) & " " & Hex$(bare.G)

Dim clone As SolidBrush = glass.Clone()
clone.Color = Colors.Blue
Debug.Print Hex$(glass.Color.argb) & " " & Hex$(clone.Color.argb)
' Output:
' FF 7F
' FF FF
' 80FF0000 FF0000FF
```

## See Also

- [SolidBrush](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusbrush/nl-gdiplusbrush-solidbrush) -- Microsoft's documentation of the GDI+ class
- [IBrush](IBrush) interface
- [Color](Types/Color) type
- [Colors](Colors) module -- the named colours
- [HatchBrush](HatchBrush) class
- [Pen](Pen) class
- [Graphics](Graphics) class
