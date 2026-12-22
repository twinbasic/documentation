---
title: SkLineMetrics
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkLineMetrics
attribution: skia
---

# SkLineMetrics type
{: .no_toc }

An **SkLineMetrics** holds the measurements of one line of a laid-out [**SkParagraph**](SkParagraph): the range of the text on it, and where it is. [**SkParagraph.GetLineMetricsAt**](SkParagraph#getlinemetricsat) fills one for a line, and [**SkParagraph.GetLineMetrics**](SkParagraph#getlinemetrics) an array of them, one for each line.

```tb check_build check_run
Dim style As SkParagraphStyle
Dim font As SkFont
Dim para As SkParagraph
para.Make "One" & vbLf & "Two words" & vbCrLf & "Three", font, style
para.Layout 300

Dim lines() As SkLineMetrics
para.GetLineMetrics lines
Dim i As Long, line As SkLineMetrics
For i = 0 To UBound(lines)
    line = lines(i)
    Debug.Print line.StartIndex & " " & line.EndIndex & " " & line.EndExcludingWhitespaces & " " & line.NewlineLength & " " & line.HardBreak
Next
' Output:
' 0 4 3 1 True
' 4 15 13 2 True
' 15 20 20 0 False
```

The sample copies each element to a variable before it reads the fields.

The positions are counted in UTF-16 code units of the text as the paragraph shows it. When the paragraph's style adds an ellipsis, the ellipsis counts as one unit at the end of the last line.

The distances are in the units of the canvas, from the top-left corner of the paragraph.

An **SkLineMetrics** holds only values, so `b = a` copies it.

* TOC
{:toc}

## Fields

### Ascent
{: .no_toc }

The distance from the top of the line up to the baseline. **Single**. It is [**Baseline**](#baseline) less [**Top**](#top).

### Baseline
{: .no_toc }

The position of the baseline of the line, from the top of the paragraph. **Single**.

### Descent
{: .no_toc }

The distance from the baseline down to the bottom of the line. **Single**. [**Ascent**](#ascent) and **Descent** together are [**Height**](#height).

### EndExcludingWhitespaces
{: .no_toc }

The position after the last character of the line that is not a space or a line break. **Long**.

### EndIndex
{: .no_toc }

The position after the last character of the line, the line break that ends it included. **Long**. It is also the [**StartIndex**](#startindex) of the next line.

### HardBreak
{: .no_toc }

Whether the line ends with a line break in the text, rather than where the text was wrapped. **Boolean**. **True** when [**NewlineLength**](#newlinelength) is not 0.

### Height
{: .no_toc }

The height of the line. **Single**.

### Left
{: .no_toc }

The left edge of the line. **Single**. It is more than 0 when the line is centred or aligned to the right. The right edge is **Left** and [**Width**](#width) added together.

### LineNumber
{: .no_toc }

The number of the line, from 0 for the first line. **Long**.

### NewlineLength
{: .no_toc }

The length of the line break that ends the line: `1` for a line feed, `2` for `vbCrLf`, and `0` when the line has none. **Long**.

### StartIndex
{: .no_toc }

The position of the first character of the line. **Long**.

### Top
{: .no_toc }

The top edge of the line, from the top of the paragraph. **Single**. It is the **Top** and the [**Height**](#height) of the line above added together.

### Width
{: .no_toc }

The width of the line. **Single**.

## See Also

- [SkParagraph](SkParagraph) type
- [SkParagraphMetrics](SkParagraphMetrics) type
- [SkTextBox](SkTextBox) type
