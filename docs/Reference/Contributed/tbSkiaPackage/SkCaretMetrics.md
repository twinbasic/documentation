---
title: SkCaretMetrics
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkCaretMetrics
---

# SkCaretMetrics type
{: .no_toc }

An **SkCaretMetrics** holds where a caret is drawn in a paragraph: a vertical line at [**X**](#x), from [**Y**](#y) down [**Height**](#height) units. [**SkParagraph.GetCaretMetrics**](SkParagraph#getcaretmetrics) fills it for a position in the text.

```tb check_build check_run
Dim style As SkParagraphStyle
Dim font As SkFont
Dim para As SkParagraph
para.Make "One" & vbLf & "Two", font, style
para.Layout 300

Dim caret As SkCaretMetrics
para.GetCaretMetrics 4, SkAffinity.Downstream, caret
Debug.Print caret.X                    ' 0
Debug.Print caret.Y = caret.Height     ' True
para.GetCaretMetrics 4, SkAffinity.Upstream, caret
Debug.Print caret.X > 0                ' True
Debug.Print caret.Y                    ' 0
```

Position 4 is where the first line ends and the second begins. With **Downstream** the caret is at the start of the second line; with **Upstream** it is at the end of the first.

The coordinates are in the units of the canvas, from the top-left corner of the paragraph. To draw the caret, add the point where the paragraph is drawn.

An **SkCaretMetrics** holds only values, so `b = a` copies it.

* TOC
{:toc}

## Fields

### Height
{: .no_toc }

The height of the caret: the height of its line. **Single**.

### X
{: .no_toc }

The horizontal position of the caret. **Single**.

### Y
{: .no_toc }

The top of the caret: the top of its line. **Single**.

## See Also

- [SkParagraph](SkParagraph) type
- [SkPositionWithAffinity](SkPositionWithAffinity) type
- [SkAffinity](Enumerations/SkAffinity) enumeration
