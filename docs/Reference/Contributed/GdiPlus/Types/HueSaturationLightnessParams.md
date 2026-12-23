---
title: HueSaturationLightnessParams
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/HueSaturationLightnessParams
---

# HueSaturationLightnessParams type
{: .no_toc }

The parameters of a [**HueSaturationLightness**](../HueSaturationLightness) effect: the change of hue, saturation and lightness.

The type mirrors the GDI+ [HueSaturationLightnessParams](https://learn.microsoft.com/en-us/windows/win32/api/gdipluseffects/ns-gdipluseffects-huesaturationlightnessparams) structure. A **HueSaturationLightness** takes it in its constructor and in its **Parameters** property.

## Fields

| Field | Type | Meaning |
|:------|:-----|:--------|
| **hue** | **Long** | The turn of the hue, in degrees from -180 to 180. |
| **saturation** | **Long** | The change of saturation, from -100 to 100. |
| **lightness** | **Long** | The change of lightness, from -100 to 100. |

## Properties

<!-- test: compile HslParamsHueLevelPlainAssignment, compile HslParamsSaturationLevelPlainAssignment, compile HslParamsLightnessLevelPlainAssignment, compile HslParamsHueLevelSetAssignment, Fx_EffectTests.HueSaturationLightnessParams_LevelProperties_ReadTheFields -->
**hueLevel**, **saturationLevel** and **lightnessLevel** are other names for **hue**, **saturation** and **lightness**, the names that the C++ structure has. Reading one gives the field: `params.hueLevel`.

> [!NOTE] 1.0.2.0
> The three are declared as object properties (**Property Set**) over a **Long**, so a plain assignment such as `params.hueLevel = 5` does not compile. Write `Set params.hueLevel = 5`, or assign the field: `params.hue = 5`. The C++ structure, and [**adjustValue**](ColorCurveParams#properties) of **ColorCurveParams**, take a plain assignment.
<!-- /test -->

## Creating

Syntax: *params* **= HueSaturationLightnessParams**( *hue*, *saturation*, *lightness* )

*hue*, *saturation*, *lightness*
: *required* **Long** values for the fields.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim p As HueSaturationLightnessParams = HueSaturationLightnessParams(30, -10, 5)
Debug.Print p.hue & " " & p.saturation & " " & p.lightness
Debug.Print p.hueLevel

Set p.hueLevel = 45
Debug.Print p.hue
' Output:
' 30 -10 5
' 30
' 45
```

## See Also

- [HueSaturationLightnessParams](https://learn.microsoft.com/en-us/windows/win32/api/gdipluseffects/ns-gdipluseffects-huesaturationlightnessparams) -- Microsoft's documentation of the GDI+ structure
- [HueSaturationLightness](../HueSaturationLightness) class
