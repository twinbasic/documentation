---
title: SkTextBox
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkTextBox
---

# SkTextBox type
{: .no_toc }

An **SkTextBox** holds a rectangle that a range of a paragraph's text covers, with the part of the text in it and its direction. [**SkParagraph.GetRectsForRange**](SkParagraph#getrectsforrange) fills an array of them, such as to draw the highlight of a selection.

```tb check_build check_run
Dim style As SkParagraphStyle
Dim font As SkFont
Dim para As SkParagraph
para.Make "One" & vbLf & "Two words", font, style
para.Layout 300

Dim boxes() As SkTextBox
Debug.Print para.GetRectsForRange(0, 7, boxes)    ' 2
Dim box As SkTextBox
box = boxes(1)
Debug.Print box.StartIndex & " " & box.TextLength    ' 4 3
Debug.Print box.Left    ' 0
```

The range from 0 to 7 is on two lines, so it gives two boxes. The second holds `Two`, the three characters from position 4. The sample copies the element to a variable before it reads the fields.

The coordinates are in the units of the canvas, from the top-left corner of the paragraph. Each box runs from the top to the bottom of its line.

An **SkTextBox** holds only values, so `b = a` copies it.

* TOC
{:toc}

## Fields

### Bottom
{: .no_toc }

The bottom edge of the box. **Single**.

### Direction
{: .no_toc }

The direction of the text in the box: `0` for left to right and `1` for right to left, the values of [**SkTextDirection**](Enumerations/SkTextDirection). **Long**. Hebrew text in a left-to-right paragraph gives `1`.

### Left
{: .no_toc }

The left edge of the box. **Single**.

### Right
{: .no_toc }

The right edge of the box. **Single**.

### StartIndex
{: .no_toc }

The position of the first character in the box, counted in UTF-16 code units. **Long**.

### TextLength
{: .no_toc }

The number of UTF-16 code units of the text in the box. **Long**. A box at the end of a line counts the line break that ends the line, when it is in the range.

### Top
{: .no_toc }

The top edge of the box. **Single**.

## See Also

- [SkParagraph](SkParagraph) type
- [SkLineMetrics](SkLineMetrics) type
