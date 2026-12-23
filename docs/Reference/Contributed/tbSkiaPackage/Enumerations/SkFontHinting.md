---
title: SkFontHinting
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkFontHinting
attribution: skia
---

# SkFontHinting enumeration
{: .no_toc }

How much the outlines of glyphs are changed to fit the grid of pixels, which makes small text sharper. [**SetHinting**](../SkFont#sethinting) of an [**SkFont**](../SkFont) sets it, and [**GetHinting**](../SkFont#gethinting) reads it. A new font has **Normal**.

| Member | Value | Description |
|:-------|:------|:------------|
| **NoHinting**{: #NoHinting } | `0` | The outlines are left as they are. |
| **Slight**{: #Slight } | `1` | The outlines are changed a little, to improve contrast. |
| **Normal**{: #Normal } | `2` | The outlines are changed to improve contrast. |
| **Full**{: #Full } | `3` | The outlines are changed for the most contrast. |

Write a member with the name of the enumeration, as `SkFontHinting.Normal`: **Normal** is also a member of [**SkBlurStyle**](SkBlurStyle).

## Used by

- [**SkFont**](../SkFont): [**SetHinting**](../SkFont#sethinting), [**GetHinting**](../SkFont#gethinting), **mHinting** field, one of the package's [own fields](../#handles)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkFont**](../SkFont)
- [**SkBlurStyle**](SkBlurStyle)
