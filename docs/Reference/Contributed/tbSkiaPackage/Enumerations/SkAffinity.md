---
title: SkAffinity
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkAffinity
---

# SkAffinity enumeration
{: .no_toc }

Whether a position in a paragraph's text belongs to the character before it or to the character after it. It matters where one line ends and the next begins, where the same position is at the end of one line and at the start of the next.

| Member | Value | Description |
|:-------|:------|:------------|
| **Upstream**{: #Upstream } | `0` | The character before the position. At the end of a line, the position is on that line. |
| **Downstream**{: #Downstream } | `1` | The character after the position. At the end of a line, the position is at the start of the next line. |

Write a member with the name of the enumeration, as `SkAffinity.Downstream`.

## Used by

- [**SkPositionWithAffinity**](../SkPositionWithAffinity): [**Affinity**](../SkPositionWithAffinity#affinity) field, which [**SkParagraph.GetGlyphPositionAtCoordinate**](../SkParagraph#getglyphpositionatcoordinate) fills
- [**SkParagraph**](../SkParagraph): [**GetCaretMetrics**](../SkParagraph#getcaretmetrics), which takes one to choose the line of the caret

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkParagraph**](../SkParagraph)
- [**SkPositionWithAffinity**](../SkPositionWithAffinity)
