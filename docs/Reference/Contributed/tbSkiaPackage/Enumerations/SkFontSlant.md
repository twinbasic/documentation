---
title: SkFontSlant
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkFontSlant
---

# SkFontSlant enumeration
{: .no_toc }

Whether the glyphs of a typeface are upright or slanted. It is the type of the [**Slant**](../SkFontStyle#slant) field of an [**SkFontStyle**](../SkFontStyle).

| Member | Value | Description |
|:-------|:------|:------------|
| **Upright**{: #Upright } | `0` | Upright glyphs. |
| **Italic**{: #Italic } | `1` | Slanted glyphs drawn for the purpose, often with shapes of their own. |
| **Oblique**{: #Oblique } | `2` | Slanted glyphs made by slanting the upright ones. |

[**GetFontStyle**](../SkTypeface#getfontstyle) of an [**SkTypeface**](../SkTypeface) gives the slant of the face that was found. Arial, whose slanted faces are italic, asked for with **Oblique** gives a typeface whose slant is **Oblique**.

Write a member with the name of the enumeration, as `SkFontSlant.Italic`.

## Used by

- [**SkFontStyle**](../SkFontStyle): [**Slant**](../SkFontStyle#slant) field
- [**SkFontMgr**](../SkFontMgr): [**TryMatchFamilyStyle**](../SkFontMgr#trymatchfamilystyle), [**MatchFamilyStyle**](../SkFontMgr#matchfamilystyle)
- [**SkTypeface**](../SkTypeface): [**MakeFromName**](../SkTypeface#makefromname), [**TryMatchFamilyHandle**](../SkTypeface#trymatchfamilyhandle)
- [**SkTextStyle**](../SkTextStyle): [**Slant**](../SkTextStyle#slant) field

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkFontStyle**](../SkFontStyle)
- [**SkTypeface**](../SkTypeface)
