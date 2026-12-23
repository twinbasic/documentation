---
title: SkParagraphMetrics
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkParagraphMetrics
---

# SkParagraphMetrics type
{: .no_toc }

An **SkParagraphMetrics** holds the measurements of a laid-out [**SkParagraph**](SkParagraph): its width and height, its number of lines, and how much of its text it shows. [**SkParagraph.GetMetrics**](SkParagraph#getmetrics) fills it, with the values of the last [**Layout**](SkParagraph#layout).

```tb check_build check_run
Dim style As SkParagraphStyle
Dim font As SkFont
Dim para As SkParagraph
para.Make "One" & vbLf & "Two" & vbLf & "Three", font, style
para.Layout 300

Dim m As SkParagraphMetrics
para.GetMetrics m
Debug.Print m.LineCount              ' 3
Debug.Print m.MaxWidth               ' 300
Debug.Print m.LongestLine < 300      ' True
Debug.Print m.DidExceedMaxLines      ' False
Debug.Print m.VisibleTextLength      ' 13
```

Each field has a function of **SkParagraph** that returns it alone, such as [**GetLineCount**](SkParagraph#getlinecount). Each of those functions calls **GetMetrics**, so a program that reads several values calls **GetMetrics** once.

An **SkParagraphMetrics** holds only values, so `b = a` copies it.

* TOC
{:toc}

## Fields

### AlphabeticBaseline
{: .no_toc }

The distance from the top of the paragraph to the baseline of its first line. **Single**.

### DidExceedMaxLines
{: .no_toc }

Whether the text needs more lines than the [**MaxLines**](SkParagraphStyle#maxlines) of the paragraph's style, so that some of it is not shown. **Boolean**.

### Height
{: .no_toc }

The height of the paragraph, from the top of its first line to the bottom of its last. **Single**.

### LineCount
{: .no_toc }

The number of lines. **Long**. A paragraph with no text has one line.

### LongestLine
{: .no_toc }

The width of the widest line. **Single**.

### MaxWidth
{: .no_toc }

The width that the paragraph was laid out for, as given to [**Layout**](SkParagraph#layout). **Single**.

### VisibleTextLength
{: .no_toc }

How many positions of the text, counted in UTF-16 code units, the paragraph shows. **Long**. It is the length of the text when every line is shown, and less when [**MaxLines**](SkParagraphStyle#maxlines) or an ellipsis leaves the end out.

### WasEllipsized
{: .no_toc }

Whether the last line ends with an ellipsis, because the text needs more lines than [**MaxLines**](SkParagraphStyle#maxlines) and the paragraph's style has [**Ellipsis**](SkParagraphStyle#ellipsis) set. **Boolean**.

## See Also

- [SkParagraph](SkParagraph) type
- [SkLineMetrics](SkLineMetrics) type
- [SkParagraphStyle](SkParagraphStyle) type
