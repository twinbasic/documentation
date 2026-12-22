---
title: SkFontMetrics
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkFontMetrics
attribution: skia
---

# SkFontMetrics type
{: .no_toc }

An **SkFontMetrics** holds the distances that a font gives for laying out lines of text: how far its glyphs reach above and below the baseline, the space between lines, and where an underline and a strikeout line go.

[**SkFont.GetMetrics**](SkFont#getmetrics) fills one for the typeface of the font at the font's size. Each field is a **Single**, in the units of the canvas's matrix; a position is measured from the baseline. The *y* coordinate grows downwards, so a distance above the baseline is negative and one below it is positive.

```tb check_build check_run
Dim face As SkTypeface
face.MakeFromName "Arial"
Dim font As SkFont
font.SetTypeface face
font.SetSize 20

Dim m As SkFontMetrics
Dim lineSpacing As Single
lineSpacing = font.GetMetrics(m)
Debug.Print (m.Ascent < 0) & " " & (m.Descent > 0)    ' True True
Debug.Print lineSpacing = m.Descent - m.Ascent + m.Leading    ' True
Debug.Print (m.XHeight > 0) & " " & (m.CapHeight > m.XHeight)    ' True True
```

To draw lines of text one under the other, add the value that **GetMetrics** returns to the *y* coordinate of the baseline for each line. The first line's baseline goes at minus [**Ascent**](#ascent) below the top of the space for the text.

An **SkFontMetrics** is a plain value with no object of Skia behind it: `b = a` copies its fields. The [conventions](./#conventions) of the package say more about the types.

* TOC
{:toc}

## Fields

### Ascent
{: .no_toc }

The distance to reserve above the baseline for the glyphs of the font. Usually negative.

### CapHeight
{: .no_toc }

The height of an upper-case letter above the baseline, given as a positive number.

### Descent
{: .no_toc }

The distance to reserve below the baseline for the glyphs of the font. Usually positive.

### Leading
{: .no_toc }

The distance to add between the descent of one line and the ascent of the next. Usually positive or zero.

### StrikeoutPosition
{: .no_toc }

The distance from the baseline to the bottom of the strikeout line. Usually negative: the line is above the baseline.

### StrikeoutThickness
{: .no_toc }

The thickness of the strikeout line.

### UnderlinePosition
{: .no_toc }

The distance from the baseline to the top of the underline. Usually positive: the line is below the baseline.

### UnderlineThickness
{: .no_toc }

The thickness of the underline.

### XHeight
{: .no_toc }

The height of a lower-case x above the baseline, given as a positive number.

## See Also

- [SkFont](SkFont) type
- [SkShapedTextMetrics](SkShapedTextMetrics) type
