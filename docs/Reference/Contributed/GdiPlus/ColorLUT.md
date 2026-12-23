---
title: ColorLUT
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/ColorLUT
---

# ColorLUT class
{: .no_toc }

An [**Effect**](Effect) that replaces the value of each colour channel through a lookup table.

A lookup table (LUT) has 256 entries, one for each possible value of a channel. The pixel value *v* becomes the table entry number *v*. The effect has one table for blue, green, red and alpha, so it can express any curve, inversion or posterisation of a channel. The class mirrors the GDI+ [ColorLUT](https://learn.microsoft.com/en-us/windows/win32/api/gdipluseffects/nl-gdipluseffects-colorlut) class and inherits the members of [**Effect**](Effect).

* TOC
{:toc}

## Creating

Syntax: *fx* **= ColorLUT**( )

Syntax: *fx* **= ColorLUT**( *params* )

Syntax: *fx* **= ColorLUT**( *lutB*, *lutG*, *lutR*, *lutA* )

Each form is also available as **New ColorLUT**( ... ) with the same arguments.

*params*
: *required* A [**ColorLUTParams**](Types/ColorLUTParams) for the parameters.

*lutB*, *lutG*, *lutR*, *lutA*
: *required* Arrays of 256 **Byte** values, any lower bound: the tables for blue, green, red and alpha.

<!-- test: Fx_EffectTests.ColorLUT_NewWithAShortArray_Fails, Fx_EffectTests.ColorLUTParams_FromAShortArray_ReturnsTablesOfZeros -->
> [!WARNING] 1.0.2.0
> An array that does not have 256 elements is not refused. All four tables of the effect are then filled with 0 and no error is raised, so the effect turns every channel of the picture to 0: transparent black.

A constructor that fails [raises an error](GdiPlusBase#error-handling).

## Parameters

Syntax: *fx*.**Parameters** [ **=** *params* ]

<!-- test: Fx_EffectTests.ColorLUT_ParametersGetWithoutSize_ReturnsTheParameters, Fx_EffectTests.ColorLUT_NewWithParams_StoresTheParameters, Fx_EffectTests.ColorLUT_NewWithFourArrays_TakesTheAlphaTableFromLutA -->
Gets or sets the [**ColorLUTParams**](Types/ColorLUTParams). An effect created with *params* or with four arrays starts with them. The value read is a copy: see [**Effect**](Effect#parameters).
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim tables As ColorLUTParams
Dim i As Long
For i = 0 To 255
    tables.lutB.b(i) = 255 - i              ' invert blue
    tables.lutG.b(i) = i
    tables.lutR.b(i) = i
    tables.lutA.b(i) = i
Next

Dim fx As ColorLUT = ColorLUT(tables)
Dim p As ColorLUTParams = fx.Parameters
Debug.Print fx.LastResult & " " & p.lutB.b(10) & " " & p.lutG.b(10) & " " & p.lutA.b(10)
' Output:
' 0 245 10 10
```

## Example

<!-- test: Fx_EffectTests.ColorLUT_ApplyEffectWithFourArrays_KeepsAlphaWithTheIdentityTable -->
The example inverts the blue channel. The other channels get a table in which each value stays as it is.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(4, 4)
Graphics(bmp).Clear(Color(255, 200, 100, 50))

Dim same(0 To 255) As Byte
Dim inverted(0 To 255) As Byte
Dim i As Long
For i = 0 To 255
    same(i) = i
    inverted(i) = 255 - i
Next

Dim fx As ColorLUT = ColorLUT(inverted, same, same, same)
Debug.Print bmp.ApplyEffect(fx, GpRect(0, 0, 4, 4))
Debug.Print Hex$(bmp.Pixel(1, 1).argb)
' Output:
' 0
' FFC864CD
```
<!-- /test -->

## See Also

- [ColorLUT](https://learn.microsoft.com/en-us/windows/win32/api/gdipluseffects/nl-gdipluseffects-colorlut) -- Microsoft's documentation of the GDI+ class
- [Effect](Effect) class
- [ColorCurve](ColorCurve) class
- [ColorLUTParams](Types/ColorLUTParams) type
