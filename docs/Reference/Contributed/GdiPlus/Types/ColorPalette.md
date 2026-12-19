---
title: ColorPalette
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/ColorPalette
---

# ColorPalette type
{: .no_toc }

A palette of up to 256 colours for a bitmap with an indexed pixel format.

An indexed bitmap stores, for each pixel, the number of an entry of its palette instead of a colour. [**GdiPlusImage.Palette**](../GdiPlusImage#palette) returns and sets the palette of a picture, [**Bitmap.ConvertFormat**](../Bitmap#convertformat) takes the colours of the converted bitmap from one, [**InitializePalette**](../Helpers#initializepalette) fills one in, and [**ImageAttributes.GetAdjustedPalette**](../ImageAttributes#getadjustedpalette) changes its colours. The type mirrors the GDI+ [ColorPalette](https://learn.microsoft.com/en-us/windows/win32/api/gdipluspixelformats/ns-gdipluspixelformats-colorpalette) structure, with room for 256 entries always.

## Fields

| Field | Type | Meaning |
|:------|:-----|:--------|
| **flags** | [**PaletteFlags**](../Enumerations/PaletteFlags) | Whether the palette has alpha values, is a grayscale or is a halftone palette. |
| **count** | **Long** | The number of entries that are in use. |
| **entries** | [**Color**](Color) array, 0 to 255 | The colours. |

<!-- test: Im_TypeTests.ColorPalette_EntriesSetOneAtATimeAreKept -->
A program that fills in a palette itself sets **count** as well as the **entries**.
<!-- /test -->

## Creating

Syntax: *pal* **= ColorPalette**( *flags*, *entries*( ) )

*flags*
: *required* A [**PaletteFlags**](../Enumerations/PaletteFlags) value for **flags**, or 0.

*entries*
: *required* An array of [**Color**](Color) values, which may start at any index.

<!-- test: Im_TypeTests.ColorPalette_FunctionCopiesTheColours -->
Returns a palette with the colours of the array, from entry 0 on, and with **count** set to their number. Only the first 256 colours are used.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim colours(0 To 1) As Color
colours(0) = Colors.Black
colours(1) = Colors.White
Dim made As ColorPalette = ColorPalette(PaletteFlagsGrayScale, colours)
Debug.Print made.count & " " & Hex$(made.entries(1).argb)

Dim pal As ColorPalette
pal.count = 2
pal.entries(0) = Colors.Navy
pal.entries(1) = Colors.Yellow
Debug.Print pal.count & " " & Hex$(pal.entries(1).argb)
' Output:
' 2 FFFFFFFF
' 2 FFFFFF00
```

## See Also

- [ColorPalette](https://learn.microsoft.com/en-us/windows/win32/api/gdipluspixelformats/ns-gdipluspixelformats-colorpalette) -- Microsoft's documentation of the GDI+ structure
- [GdiPlusImage](../GdiPlusImage) class
- [Bitmap](../Bitmap) class
- [ImageAttributes](../ImageAttributes) class
- [PaletteFlags](../Enumerations/PaletteFlags) enumeration
