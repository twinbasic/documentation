---
title: SkAffinity
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkAffinity
---

# SkAffinity enumeration
{: .no_toc }

Which of the two characters at a position in a paragraph's text the position belongs to: the one before it or the one after it. It matters where one line ends and the next begins, where the same position is at the end of one line and at the start of the next.

| Member | Value | Description |
|:-------|:------|:------------|
| **Upstream**{: #Upstream } | `0` | The character before the position. At the end of a line, the position is on that line. |
| **Downstream**{: #Downstream } | `1` | The character after the position. At the end of a line, the position is at the start of the next line. |

## Used by

- [**SkPositionWithAffinity.Affinity**](../SkPositionWithAffinity#affinity), which [**SkParagraph.GetGlyphPositionAtCoordinate**](../SkParagraph#getglyphpositionatcoordinate) fills
- [**SkParagraph.GetCaretMetrics**](../SkParagraph#getcaretmetrics), which takes one to choose the line of the caret

Write a member with the name of the enumeration, as `SkAffinity.Downstream`.
