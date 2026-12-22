---
title: SkPositionWithAffinity
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkPositionWithAffinity
---

# SkPositionWithAffinity type
{: .no_toc }

An **SkPositionWithAffinity** holds a position in the text of a paragraph, the side of it that a caret belongs to, and whether a point was on the text. [**SkParagraph.GetGlyphPositionAtCoordinate**](SkParagraph#getglyphpositionatcoordinate) fills it with the position nearest a point, such as where the mouse was clicked.

```tb check_build check_run
Dim style As SkParagraphStyle
Dim font As SkFont
Dim para As SkParagraph
para.Make "One" & vbLf & "Two", font, style
para.Layout 300

Dim hit As SkPositionWithAffinity
para.GetGlyphPositionAtCoordinate 1000, 5, hit
Debug.Print hit.Position    ' 3
Debug.Print hit.IsInside    ' False
```

The point is far to the right of the first line, so the position is the end of `One`, before the line break, and the point is not on a glyph.

[**Position**](#position) and [**Affinity**](#affinity) together are what [**SkParagraph.GetCaretMetrics**](SkParagraph#getcaretmetrics) takes, to find where the caret is drawn.

An **SkPositionWithAffinity** holds only values, so `b = a` copies it.

* TOC
{:toc}

## Fields

### Affinity
{: .no_toc }

Which of the two characters at [**Position**](#position) the position belongs to: [**SkAffinity.Upstream**](Enumerations/SkAffinity#Upstream), the character before it, or [**SkAffinity.Downstream**](Enumerations/SkAffinity#Downstream), the character after it. [**SkAffinity**](Enumerations/SkAffinity).

It matters where one line ends and the next begins: the same position is then at the end of one line and at the start of the next, and the affinity says which.

### IsInside
{: .no_toc }

Whether the point is on a glyph of the paragraph. **Boolean**. A point beside a line, above the first line or below the last is not.

### Position
{: .no_toc }

The position in the text, counted in UTF-16 code units: the boundary between two characters that is nearest the point. **Long**. `0` is before the first character.

## See Also

- [SkParagraph](SkParagraph) type
- [SkCaretMetrics](SkCaretMetrics) type
- [SkAffinity](Enumerations/SkAffinity) enumeration
