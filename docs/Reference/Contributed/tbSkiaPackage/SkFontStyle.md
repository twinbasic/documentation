---
title: SkFontStyle
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkFontStyle
attribution: skia
---

# SkFontStyle type
{: .no_toc }

An **SkFontStyle** holds the style of a typeface: its weight, its width and its slant.

[**SkTypeface.GetFontStyle**](SkTypeface#getfontstyle) fills one with the style of a typeface, and [**SkTextStyle**](SkTextStyle)'s [**SetFontStyle**](SkTextStyle#setfontstyle) and [**GetFontStyle**](SkTextStyle#getfontstyle) set and read the style of a part of a paragraph with one. [**SkTypeface.MakeFromName**](SkTypeface#makefromname) and [**SkFontMgr.TryMatchFamilyStyle**](SkFontMgr#trymatchfamilystyle) take the same three values as separate arguments.

```tb check_build check_run
Dim face As SkTypeface
face.MakeFromName "Segoe UI", 700
Dim style As SkFontStyle
face.GetFontStyle style
Debug.Print style.Weight & " " & style.Width & " " & style.Slant    ' 700 5 0
```

An **SkFontStyle** is a plain value with no object of Skia behind it: `b = a` copies its three fields. A new **SkFontStyle** holds `0` in each field, which is not a weight or a width that a typeface has. The [conventions](./#conventions) of the package say more about the types.

* TOC
{:toc}

## Fields

### Slant
{: .no_toc }

Whether the glyphs are upright or slanted. [**SkFontSlant**](Enumerations/SkFontSlant).

### Weight
{: .no_toc }

The thickness of the strokes of the glyphs. **Long**, from 1 to 999 in a typeface. These are the usual values:

| Value | Weight |
|:------|:-------|
| `100` | Thin |
| `200` | Extra light |
| `300` | Light |
| `400` | Normal |
| `500` | Medium |
| `600` | Semi-bold |
| `700` | Bold |
| `800` | Extra bold |
| `900` | Black |

### Width
{: .no_toc }

How narrow or wide the glyphs are. **Long**, from 1 to 9:

| Value | Width |
|:------|:------|
| `1` | Ultra-condensed |
| `2` | Extra-condensed |
| `3` | Condensed |
| `4` | Semi-condensed |
| `5` | Normal |
| `6` | Semi-expanded |
| `7` | Expanded |
| `8` | Extra-expanded |
| `9` | Ultra-expanded |

## See Also

- [SkTypeface](SkTypeface) type
- [SkFontMgr](SkFontMgr) type
- [SkFontSlant](Enumerations/SkFontSlant) enumeration
