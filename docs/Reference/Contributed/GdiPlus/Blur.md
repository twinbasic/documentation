---
title: Blur
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Blur
---

# Blur class
{: .no_toc }

An [**Effect**](Effect) that blurs a picture.

The blur spreads each pixel over its neighbours, as far as the radius reaches. The class mirrors the GDI+ [Blur](https://learn.microsoft.com/en-us/windows/win32/api/gdipluseffects/nl-gdipluseffects-blur) class and inherits the members of [**Effect**](Effect).

* TOC
{:toc}

## Creating

Syntax: *fx* **= Blur**( )

Syntax: *fx* **= Blur**( *params* )

Syntax: *fx* **= Blur**( *radius*, *expandEdge* )

Each form is also available as **New Blur**( ... ) with the same arguments.

*params*
: *required* A [**BlurParams**](Types/BlurParams) for the parameters.

*radius*
: *required* A **Single**: the blur radius in pixels, from 0 to 255. A larger radius gives a stronger blur.

*expandEdge*
: *required* A **Boolean**. **True** lets the blur spread beyond the edges of the picture. **False** keeps the size of the picture.

A constructor that fails [raises an error](GdiPlusBase#error-handling). The form without arguments leaves the parameters at the defaults of GDI+.

## Parameters

Syntax: *fx*.**Parameters** [ **=** *params* ]

<!-- test: Fx_EffectTests.Blur_ParametersGetWithoutSize_ReturnsTheParameters -->
Gets or sets the [**BlurParams**](Types/BlurParams). The value read is a copy: see [**Effect**](Effect#parameters).
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim fx As Blur = Blur(10!, True)
Dim p As BlurParams = fx.Parameters
Debug.Print fx.LastResult & " " & p.radius & " " & p.expandEdge

fx.Parameters = BlurParams(4!, False)
Debug.Print fx.Parameters.radius
' Output:
' 0 10 -1
' 4
```

## Example

The example blurs a picture of one white pixel on black and shows how the light spreads.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim bmp As Bitmap = Bitmap(9, 9)
Dim g As Graphics = Graphics(bmp)
g.Clear(Color(255, 0, 0, 0))
bmp.Pixel(4, 4) = Color(255, 255, 255, 255)

Debug.Print bmp.ApplyEffect(Blur(2!, False), GpRect(0, 0, 9, 9))
Debug.Print Hex$(bmp.Pixel(4, 4).argb) & " " & Hex$(bmp.Pixel(3, 4).argb) & " " & Hex$(bmp.Pixel(2, 4).argb) & " " & Hex$(bmp.Pixel(0, 0).argb)
' Output:
' 0
' FF666666 FF3E3E3E FF0E0E0E FF000000
```

## See Also

- [Blur](https://learn.microsoft.com/en-us/windows/win32/api/gdipluseffects/nl-gdipluseffects-blur) -- Microsoft's documentation of the GDI+ class
- [Effect](Effect) class
- [Sharpen](Sharpen) class
- [BlurParams](Types/BlurParams) type
- [Bitmap](Bitmap) class
