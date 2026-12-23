---
title: LevelsParams
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/LevelsParams
---

# LevelsParams type
{: .no_toc }

The parameters of a [**Levels**](../Levels) effect: the highlight, midtone and shadow levels.

The type mirrors the GDI+ [LevelsParams](https://learn.microsoft.com/en-us/windows/win32/api/gdipluseffects/ns-gdipluseffects-levelsparams) structure. A **Levels** takes it in its constructor and in its **Parameters** property.

## Fields

| Field | Type | Meaning |
|:------|:-----|:--------|
| **highlight** | **Long** | The highlight level, from 0 to 100. 100 leaves the top of the range alone. |
| **midtone** | **Long** | The midtone adjustment, from -100 to 100. 0 changes nothing. |
| **shadow** | **Long** | The shadow level, from 0 to 100. 0 leaves the bottom of the range alone. A [**Levels**](../Levels#creating) effect accepts a shadow level equal to the highlight level or above it. |

## Creating

Syntax: *params* **= LevelsParams**( *highlight*, *midtone*, *shadow* )

*highlight*, *midtone*, *shadow*
: *required* **Long** values for the fields.

<!-- test: Fx_EffectTests.LevelsParams_HighlightField_HoldsTheHighlightLevel, compile LevelsParamsHighlightField -->
The function returns a structure with the fields set.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim p As LevelsParams = LevelsParams(90, 10, 5)
Debug.Print p.highlight & " " & p.midtone & " " & p.shadow

Dim fx As Levels = Levels(p)
Debug.Print fx.LastResult
' Output:
' 90 10 5
' 0
```
<!-- /test -->

## See Also

- [LevelsParams](https://learn.microsoft.com/en-us/windows/win32/api/gdipluseffects/ns-gdipluseffects-levelsparams) -- Microsoft's documentation of the GDI+ structure
- [Levels](../Levels) class
