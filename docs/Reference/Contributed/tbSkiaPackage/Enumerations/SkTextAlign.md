---
title: SkTextAlign
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkTextAlign
---

# SkTextAlign enumeration
{: .no_toc }

How each line of a paragraph is placed across the width that [**SkParagraph.Layout**](../SkParagraph#layout) gives it. It is the type of the [**TextAlign**](../SkParagraphStyle#textalign) field of an [**SkParagraphStyle**](../SkParagraphStyle).

| Member | Value | Description |
|:-------|:------|:------------|
| **LeftAlign**{: #LeftAlign } | `0` | Puts each line at the left. |
| **RightAlign**{: #RightAlign } | `1` | Puts each line at the right. |
| **Center**{: #Center } | `2` | Puts each line in the middle. |
| **Justify**{: #Justify } | `3` | Widens the spaces of each line that was wrapped, so that it fills the width. The last line is placed as **Start** places it. |
| **Start**{: #Start } | `4` | Puts each line at the side where the paragraph's [**TextDirection**](../SkParagraphStyle#textdirection) starts: the left for **LeftToRight**, the right for **RightToLeft**. The default. |
| **EndAlign**{: #EndAlign } | `5` | Puts each line at the side where the paragraph's direction ends: the right for **LeftToRight**, the left for **RightToLeft**. |

**LeftAlign** and **RightAlign** do not depend on the direction of the paragraph. The names avoid the Basic keywords `Left`, `Right` and `End`.

Write a member with the name of the enumeration, as `SkTextAlign.Center`: **Start**, **Center** and **EndAlign** are also members of [**SkScaleToFit**](SkScaleToFit): **Center** with the same value, **Start** and **EndAlign** with other values.

## Used by

- [**SkParagraphStyle**](../SkParagraphStyle): [**TextAlign**](../SkParagraphStyle#textalign) field

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkParagraphStyle**](../SkParagraphStyle)
- [**SkScaleToFit**](SkScaleToFit)
