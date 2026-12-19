---
title: RedEyeCorrectionParams
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/RedEyeCorrectionParams
symbols: [RedEyeCorrectionParams, GpRedEyeCorrectionParams]
---

# RedEyeCorrectionParams type
{: .no_toc }

The parameters of a [**RedEyeCorrection**](../RedEyeCorrection) effect: the rectangles of the picture in which red eyes are corrected.

The type stands for the GDI+ [RedEyeCorrectionParams](https://learn.microsoft.com/en-us/windows/win32/api/gdipluseffects/ns-gdipluseffects-redeyecorrectionparams) structure. The GDI+ structure points to memory that holds the rectangles. This one holds them in an ordinary array, so there is no memory to allocate or to release. A **RedEyeCorrection** takes it in its constructor and in its **Parameters** property.

## Fields

| Field | Type | Meaning |
|:------|:-----|:--------|
| **areas** | array of [**GpRect**](GpRect) | The rectangles. The array may start at any index. |

## Properties

### numberOfAreas

Syntax: *n* **=** *params*.**numberOfAreas**

Returns the number of elements of **areas**, a **Long**, or 0 when the array has none. The property is read-only.

## Creating

Syntax: *params* **= RedEyeCorrectionParams**( *areas*( ) )

*areas*
: *required* An array of [**GpRect**](GpRect): the rectangles.

<!-- test: Fx_EffectTests.RedEyeCorrectionParams_FromArray_CopiesTheAreas -->
The structure gets a copy of the array, with the same bounds. A later change of the array does not change the structure. A program can also declare the structure and size its array with **ReDim**, as the second part of the example does.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim eyes(1 To 2) As GpRect
eyes(1) = GpRect(0, 0, 5, 5)
eyes(2) = GpRect(5, 5, 8, 6)
Dim p As RedEyeCorrectionParams = RedEyeCorrectionParams(eyes)
Debug.Print p.numberOfAreas & " " & p.areas(2).X & " " & p.areas(2).Height

Dim q As RedEyeCorrectionParams
Debug.Print q.numberOfAreas
ReDim q.areas(0 To 0)
q.areas(0) = GpRect(0, 0, 5, 5)
Debug.Print q.numberOfAreas
' Output:
' 2 5 6
' 0
' 1
```

## GpRedEyeCorrectionParams

The structure that GDI+ itself reads and fills. The classes of the package convert **RedEyeCorrectionParams** to it and back. A program needs it only to call the flat GDI+ functions `GdipSetEffectParameters` and `GdipGetEffectParameters` itself.

| Field | Type | Meaning |
|:------|:-----|:--------|
| **numberOfAreas** | **Long** | The number of rectangles. |
| **areas** | **LongPtr** | The address of the first rectangle. Each is a Windows `RECT`: the left, top, right and bottom edges, four **Long** values. |

The size that those functions take is the size of the structure plus the size of all the rectangles.

## See Also

- [RedEyeCorrectionParams](https://learn.microsoft.com/en-us/windows/win32/api/gdipluseffects/ns-gdipluseffects-redeyecorrectionparams) -- Microsoft's documentation of the GDI+ structure
- [RedEyeCorrection](../RedEyeCorrection) class
- [GpRect](GpRect) type
