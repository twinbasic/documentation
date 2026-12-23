---
title: RedEyeCorrection
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/RedEyeCorrection
---

# RedEyeCorrection class
{: .no_toc }

An [**Effect**](Effect) that corrects red eyes in the rectangles of a picture that a program names.

The effect works only inside the rectangles of its [**RedEyeCorrectionParams**](Types/RedEyeCorrectionParams). The program, or the user, finds the eyes; the effect fixes their colour. The class mirrors the GDI+ [RedEyeCorrection](https://learn.microsoft.com/en-us/windows/win32/api/gdipluseffects/nl-gdipluseffects-redeyecorrection) class and inherits the members of [**Effect**](Effect).

* TOC
{:toc}

## Creating

Syntax: *fx* **= RedEyeCorrection**( )

Syntax: *fx* **= RedEyeCorrection**( *params* )

Each form is also available as **New RedEyeCorrection**( ... ) with the same arguments.

*params*
: *required* A [**RedEyeCorrectionParams**](Types/RedEyeCorrectionParams) with the rectangles to correct.

A constructor that fails [raises an error](GdiPlusBase#error-handling).

<!-- test: Fx_EffectTests.RedEyeCorrection_ApplyEffectWithoutAreas_ReturnsInvalidParameter -->
The effect created without arguments has no areas, and [**Bitmap.ApplyEffect**](Bitmap#applyeffect) refuses to apply it: the call fails with the status 2, **InvalidParameter**, which is error 3302.
<!-- /test -->

## Parameters

Syntax: *fx*.**Parameters** [ **=** *params* ]

<!-- test: Fx_EffectTests.RedEyeCorrection_NewWithParams_StoresTheAreas, Fx_EffectTests.RedEyeCorrection_NewKeywordWithParams_StoresTheAreas, Fx_EffectTests.RedEyeCorrection_ParametersLet_StoresTheAreas, Fx_EffectTests.RedEyeCorrection_ParametersGet_AfterSettingAreas_ReturnsTheAreaCount, Fx_EffectTests.RedEyeCorrection_ParametersGetWithoutSize_SetsNoError, Fx_EffectTests.RedEyeCorrection_ParametersGetWithoutAreas_HasNoElements -->
Gets or sets the [**RedEyeCorrectionParams**](Types/RedEyeCorrectionParams). An effect created with *params* starts with them. The value read is a copy, whose array **areas** starts at 0 and has no elements when the effect has no areas: see [**Effect**](Effect#parameters).
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim p As RedEyeCorrectionParams
ReDim p.areas(0 To 1)
p.areas(0) = GpRect(0, 0, 5, 5)
p.areas(1) = GpRect(5, 5, 4, 4)

Dim fx As RedEyeCorrection = RedEyeCorrection(p)
Dim back As RedEyeCorrectionParams = fx.Parameters
Debug.Print back.numberOfAreas
Debug.Print back.areas(1).X & " " & back.areas(1).Width

Dim bmp As Bitmap = Bitmap(10, 10)
Graphics(bmp).Clear(Color(255, 220, 20, 20))
Debug.Print bmp.ApplyEffect(fx, GpRect(0, 0, 10, 10))
' Output:
' 2
' 5 4
' 0
```

## See Also

- [RedEyeCorrection](https://learn.microsoft.com/en-us/windows/win32/api/gdipluseffects/nl-gdipluseffects-redeyecorrection) -- Microsoft's documentation of the GDI+ class
- [Effect](Effect) class
- [RedEyeCorrectionParams](Types/RedEyeCorrectionParams) type
