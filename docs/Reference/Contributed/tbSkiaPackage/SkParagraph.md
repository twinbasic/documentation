---
title: SkParagraph
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkParagraph
attribution: skia
---

# SkParagraph type
{: .no_toc }

An **SkParagraph** holds text laid out in lines: wrapped to a width, aligned, and shaped with its fonts. It is drawn on an [**SkCanvas**](SkCanvas), and it gives the size of each line, the rectangles that a range of the text covers, and the position in the text at a point.

A paragraph is made in one of two ways. [**Make**](#make) makes one from a string in a single font. An [**SkParagraphBuilder**](SkParagraphBuilder) makes one from text in several [**SkTextStyle**](SkTextStyle)s, each with its own font, size, colour and decoration. Either way, [**Layout**](#layout) then breaks the text into lines for a width, and the methods that measure the lines, find positions or draw the paragraph need a layout first.

```tb check_build check_run
Dim font As SkFont
font.SetSize 16
Dim style As SkParagraphStyle
Dim para As SkParagraph
para.Make "First line" & vbLf & "Second line", font, style
para.Layout 300
Debug.Print para.GetLineCount()    ' 2

Dim line As SkLineMetrics
para.GetLineMetricsAt 1, line
Debug.Print line.StartIndex & " " & line.EndIndex    ' 11 22
```

The text and its styles cannot change once the paragraph is made. **Layout** can be called again, with another width, and replaces the lines.

Positions in the text are counted in UTF-16 code units, as the characters of a twinBASIC **String** are: position 0 is before the first character, and a character outside the Basic Multilingual Plane, such as an emoji, takes two positions. A range is written as its first position and the position after its end.

Coordinates are relative to the top-left corner of the paragraph, with *y* growing downwards: the corner is where [**Paint**](#paint) puts it on the canvas.

An **SkParagraph** shares its paragraph with its copies, and a copy made with [**CopyFrom**](#copyfrom) shares the layout too: **Layout** on one of them lays out both. The [conventions](./#conventions) of the package say how copies behave.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the variable hold the same paragraph as another.

Syntax: *paragraph*.**CopyFrom** *source*

*source*
: *required* The **SkParagraph** to share.

The paragraph is not copied. Both variables refer to one paragraph, with one layout, which lasts until neither holds it.

### DidExceedMaxLines
{: .no_toc }

Returns whether the text needs more lines than [**MaxLines**](SkParagraphStyle#maxlines) of the paragraph's style allows, so that some of it is not shown. **Boolean**. It is the [**DidExceedMaxLines**](SkParagraphMetrics#didexceedmaxlines) field of [**GetMetrics**](#getmetrics).

Syntax: *paragraph*.**DidExceedMaxLines()** **As Boolean**

### Dispose
{: .no_toc }

Releases the paragraph. The variable then holds none, and [**IsNull**](#isnull) returns **True**. The [conventions](./#copies-and-lifetime) say when an object is released.

Syntax: *paragraph*.**Dispose**

### GetAlphabeticBaseline
{: .no_toc }

Returns the distance from the top of the paragraph to the baseline of its first line. **Single**. It is the [**AlphabeticBaseline**](SkParagraphMetrics#alphabeticbaseline) field of [**GetMetrics**](#getmetrics).

Syntax: *paragraph*.**GetAlphabeticBaseline()** **As Single**

### GetBounds
{: .no_toc }

Fills an [**SkRect**](SkRect) with the smallest rectangle that holds the glyphs of the laid-out paragraph, in the paragraph's coordinates.

Syntax: *paragraph*.**GetBounds** *bounds*

*bounds*
: *required* The **SkRect** to fill.

The rectangle is that of the glyphs as they are drawn, so it is usually smaller than the lines: it starts below the top of the first line and ends where the lowest glyph ends.

### GetCaretMetrics
{: .no_toc }

Fills an [**SkCaretMetrics**](SkCaretMetrics) with where a caret at a position in the text is drawn: its *x*, the top of its line, and the height of the line.

Syntax: *paragraph*.**GetCaretMetrics** *position*, *affinity*, *result*

*position*
: *required* A **Long**, the position in the text, from 0 to the length of the text.

*affinity*
: *required* An [**SkAffinity**](Enumerations/SkAffinity). At a position where one line ends and the next begins, **Upstream** puts the caret at the end of the first line and **Downstream** at the start of the next. Elsewhere both give the same place.

*result*
: *required* The **SkCaretMetrics** to fill.

A *position* below 0 or after the end of the text, or an *affinity* that is not one of its members, raises run-time error 5.

### GetGlyphPositionAtCoordinate
{: .no_toc }

Fills an [**SkPositionWithAffinity**](SkPositionWithAffinity) with the position in the text that is nearest a point, such as the point where the mouse was clicked.

Syntax: *paragraph*.**GetGlyphPositionAtCoordinate** *x*, *y*, *result*

*x*, *y*
: *required* **Single** values: the point, in the paragraph's coordinates.

*result*
: *required* The **SkPositionWithAffinity** to fill.

The position is the boundary between two characters that is nearest the point: a point in the left half of a glyph of left-to-right text gives the position before it, and one in the right half the position after it. A point above the first line counts as on the first line, one below the last line as on the last line, and one beside a line gives the start or the end of that line. [**IsInside**](SkPositionWithAffinity#isinside) says whether the point is on a glyph.

### GetHeight
{: .no_toc }

Returns the height of the laid-out paragraph: from the top of its first line to the bottom of its last. **Single**. It is the [**Height**](SkParagraphMetrics#height) field of [**GetMetrics**](#getmetrics).

Syntax: *paragraph*.**GetHeight()** **As Single**

### GetLineCount
{: .no_toc }

Returns the number of lines of the laid-out paragraph. **Long**. It is the [**LineCount**](SkParagraphMetrics#linecount) field of [**GetMetrics**](#getmetrics).

Syntax: *paragraph*.**GetLineCount()** **As Long**

A paragraph with no text has one line, which is empty.

### GetLineMetrics
{: .no_toc }

Fills an array with an [**SkLineMetrics**](SkLineMetrics) for each line of the laid-out paragraph, from the first line, at index 0.

Syntax: *paragraph*.**GetLineMetrics** *result*()

*result*
: *required* A dynamic array of **SkLineMetrics**. It is redimensioned to hold one element for each line.

Copy an element to a variable before reading it, as the sample of [**SkLineMetrics**](SkLineMetrics) does.

### GetLineMetricsAt
{: .no_toc }

Fills an [**SkLineMetrics**](SkLineMetrics) with the measurements of one line.

Syntax: *paragraph*.**GetLineMetricsAt** *index*, *result*

*index*
: *required* A **Long**, the number of the line, from 0 for the first line.

*result*
: *required* The **SkLineMetrics** to fill.

An *index* that is not the number of a line raises run-time error 5.

### GetLongestLine
{: .no_toc }

Returns the width of the widest line of the laid-out paragraph. **Single**. It is the [**LongestLine**](SkParagraphMetrics#longestline) field of [**GetMetrics**](#getmetrics).

Syntax: *paragraph*.**GetLongestLine()** **As Single**

This is the width the text needs, where [**GetMaxWidth**](#getmaxwidth) is the width it was given.

### GetMaxWidth
{: .no_toc }

Returns the width that the paragraph was laid out for: the *width* of the last call to [**Layout**](#layout). **Single**. It is the [**MaxWidth**](SkParagraphMetrics#maxwidth) field of [**GetMetrics**](#getmetrics).

Syntax: *paragraph*.**GetMaxWidth()** **As Single**

### GetMetrics
{: .no_toc }

Fills an [**SkParagraphMetrics**](SkParagraphMetrics) with the size of the laid-out paragraph, its number of lines, and how much of its text is shown.

Syntax: *paragraph*.**GetMetrics** *result*

*result*
: *required* The **SkParagraphMetrics** to fill.

A paragraph that has not been laid out raises run-time error 5, with a **Description** that says to call **Layout** first. The functions **GetHeight**, **GetLineCount** and the others that return one of the fields call **GetMetrics**, and raise the same error.

### GetRectsForRange
{: .no_toc }

Fills an array with the rectangles that enclose the text of a range, and returns how many there are. **Long**.

Syntax: *paragraph*.**GetRectsForRange(** *firstUnit*, *endUnit*, *result*() **)** **As Long**

*firstUnit*
: *required* A **Long**, the first position of the range.

*endUnit*
: *required* A **Long**, the position after the end of the range. The range includes *firstUnit* and excludes *endUnit*.

*result*
: *required* A dynamic array of [**SkTextBox**](SkTextBox). It is redimensioned to hold one element for each rectangle, or erased when there are none.

A range gives at least one rectangle for each line it is on. Each rectangle runs from the top to the bottom of its line. An empty range, with *endUnit* equal to *firstUnit*, gives none, and returns 0.

A *firstUnit* below 0, an *endUnit* before *firstUnit* or after the end of the text, and a paragraph that has not been laid out, raise run-time error 5.

### GetRichTextStats
{: .no_toc }

Fills an [**SkRichTextStats**](SkRichTextStats) with the number of style spans of the paragraph, and the number of pieces it is drawn in.

Syntax: *paragraph*.**GetRichTextStats** *result*

*result*
: *required* The **SkRichTextStats** to fill.

### GetStats
{: .no_toc }

Fills an [**SkTextRunStats**](SkTextRunStats) with how the laid-out text was shaped: its runs, its glyphs, the runs drawn with a fallback font, the characters that no font has a glyph for, and the right-to-left runs.

Syntax: *paragraph*.**GetStats** *stats*

*stats*
: *required* The **SkTextRunStats** to fill.

The glyphs counted are those that are drawn: a line break is not counted.

### GetVisibleTextLength
{: .no_toc }

Returns how many positions of the text the laid-out paragraph shows. **Long**. It is the [**VisibleTextLength**](SkParagraphMetrics#visibletextlength) field of [**GetMetrics**](#getmetrics).

Syntax: *paragraph*.**GetVisibleTextLength()** **As Long**

It is the length of the text, unless [**MaxLines**](SkParagraphStyle#maxlines) leaves some of it out.

### Handle
{: .no_toc }

Returns the address of the native paragraph, or `0` when the variable holds none. **LongPtr**. The package uses it when it draws; the [conventions](./#handles) say why a program should not.

Syntax: *paragraph*.**Handle()** **As LongPtr**

### IsNull
{: .no_toc }

Returns **True** when the variable holds no paragraph: before [**Make**](#make) or [**SkParagraphBuilder.Build**](SkParagraphBuilder#build) has filled it, and after [**Dispose**](#dispose). **Boolean**.

Syntax: *paragraph*.**IsNull()** **As Boolean**

### Layout
{: .no_toc }

Breaks the text into lines no wider than a width, and places each line by the alignment of the paragraph's style.

Syntax: *paragraph*.**Layout** *width*

*width*
: *required* A **Single**, the width of the lines.

Text breaks between words, after a space, and at each line break in the text: a line feed (`vbLf`), a carriage return, or `vbCrLf`. A word wider than *width* is broken inside it. With [**MaxLines**](SkParagraphStyle#maxlines) set, the lines after that number are left out.

A paragraph can be laid out again with another width, which replaces the lines of the layout before. A variable that holds no paragraph, or a layout that fails, raises run-time error 5; [**TryLayout**](#trylayout) returns **False** instead.

### Make
{: .no_toc }

Makes the paragraph from a string in one font, in place of the paragraph the variable held.

Syntax: *paragraph*.**Make** *text*, *font*, *style* [, *locale* ]

*text*
: *required* A **String**, the text of the paragraph.

*font*
: *required* The [**SkFont**](SkFont) of all the text: its typeface, its size, and its edging and hinting.

*style*
: *required* The [**SkParagraphStyle**](SkParagraphStyle): the alignment, direction and line limit. Its [**TextColor**](SkParagraphStyle#textcolor) is the colour that [**Paint**](#paint) draws in.

*locale*
: *optional* A **String**, the language of the text, as a BCP 47 tag. `"en-US"` by default. A *locale* that holds a NUL character raises run-time error 5.

For text in more than one font, size or colour, use an [**SkParagraphBuilder**](SkParagraphBuilder).

### Paint
{: .no_toc }

Draws the laid-out paragraph on a canvas, with its top-left corner at a point.

Syntax: *paragraph*.**Paint** *canvas*, *x*, *y*

*canvas*
: *required* The [**SkCanvas**](SkCanvas) to draw on.

*x*, *y*
: *required* **Single** values: where the top-left corner of the paragraph goes, in the coordinates of the canvas.

A paragraph made with [**Make**](#make) is drawn in the [**TextColor**](SkParagraphStyle#textcolor) of its style. One that an [**SkParagraphBuilder**](SkParagraphBuilder) built is drawn in the colours of its text styles. A paragraph that has not been laid out raises run-time error 5.

[**SkCanvas.DrawParagraph**](SkCanvas#drawparagraph) does the same with a paint of the program's own, as [**PaintWithPaint**](#paintwithpaint) does.

### PaintWithPaint
{: .no_toc }

Draws the laid-out paragraph on a canvas, with its top-left corner at a point, using a paint.

Syntax: *paragraph*.**PaintWithPaint** *canvas*, *x*, *y*, *brush*

*canvas*
: *required* The [**SkCanvas**](SkCanvas) to draw on.

*x*, *y*
: *required* **Single** values: where the top-left corner of the paragraph goes.

*brush*
: *required* The [**SkPaint**](SkPaint) to draw with: its colour or shader, its style and stroke, its blend mode and its effects.

The colour of the glyphs of a paragraph made with [**Make**](#make) is the colour of *brush*. The glyphs of a paragraph that an [**SkParagraphBuilder**](SkParagraphBuilder) built keep the colours of their text styles, and the alpha of *brush* applies to them: with an alpha of `&H80`, the text is drawn at half opacity.

### TryLayout
{: .no_toc }

Lays out the paragraph as [**Layout**](#layout) does, and returns **True** when it succeeds, in place of raising an error. **Boolean**.

Syntax: *paragraph*.**TryLayout(** *width* **)** **As Boolean**

*width*
: *required* A **Single**, the width of the lines.

It returns **False** for a variable that holds no paragraph.

### WasEllipsized
{: .no_toc }

Returns whether the last line ends with an ellipsis because the text did not fit in [**MaxLines**](SkParagraphStyle#maxlines) lines. **Boolean**. It is the [**WasEllipsized**](SkParagraphMetrics#wasellipsized) field of [**GetMetrics**](#getmetrics).

Syntax: *paragraph*.**WasEllipsized()** **As Boolean**

The paragraph style's [**Ellipsis**](SkParagraphStyle#ellipsis) says whether an ellipsis is added.

## See Also

- [SkParagraphBuilder](SkParagraphBuilder) type
- [SkParagraphStyle](SkParagraphStyle) type
- [SkParagraphMetrics](SkParagraphMetrics) type
- [SkLineMetrics](SkLineMetrics) type
- [SkCanvas](SkCanvas) type
