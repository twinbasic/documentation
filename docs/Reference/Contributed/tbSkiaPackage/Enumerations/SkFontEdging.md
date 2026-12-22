---
title: SkFontEdging
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkFontEdging
attribution: skia
---

# SkFontEdging enumeration
{: .no_toc }

How the pixels on the edges of glyphs are drawn: opaque, or with partial transparency. [**SetEdging**](../SkFont#setedging) of an [**SkFont**](../SkFont) sets it, and [**GetEdging**](../SkFont#getedging) reads it. A new font has **AntiAlias**.

| Member | Value | Description |
|:-------|:------|:------------|
| **Aliased**{: #Aliased } | `0` | No transparent pixels on the edges of glyphs: each pixel is either drawn with the colour of the paint or left as it was. |
| **AntiAlias**{: #AntiAlias } | `1` | The pixels on the edges of glyphs may be partly transparent, in proportion to how much of each pixel the glyph covers. |
| **SubpixelAntiAlias**{: #SubpixelAntiAlias } | `2` | The coverage of each edge pixel is worked out for its red, green and blue parts apart, for LCD screens. The pixel geometry of the surface, set with an [**SkSurfaceProps**](../SkSurfaceProps), says how those parts are laid out. |

Write a member with the name of the enumeration, as `SkFontEdging.Aliased`: **AntiAlias** is also the name of a field of [**SkPaint**](../SkPaint#antialias). That field does not apply to text: the font's edging does.

## Used by

- [**SkFont**](../SkFont): [**SetEdging**](../SkFont#setedging), [**GetEdging**](../SkFont#getedging), **mEdging** field, one of the package's [own fields](../#handles)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkFont**](../SkFont)
