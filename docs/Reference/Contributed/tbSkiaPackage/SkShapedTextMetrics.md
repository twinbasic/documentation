---
title: SkShapedTextMetrics
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkShapedTextMetrics
---

# SkShapedTextMetrics type
{: .no_toc }

An **SkShapedTextMetrics** holds the size of a line of shaped text: its advance width, and how far it reaches above and below the baseline. [**SkTextBlob.GetMetrics**](SkTextBlob#getmetrics) fills one.

Each field is a **Single**, in the units of the canvas's matrix. The *y* coordinate grows downwards, so a distance above the baseline is negative and one below it is positive.

```tb check_build check_run
Dim face As SkTypeface
face.MakeFromName "Arial"
Dim font As SkFont
font.SetTypeface face
font.SetSize 20

Dim blob As SkTextBlob
blob.MakeShaped "Hello", font
Dim m As SkShapedTextMetrics
blob.GetMetrics m
Debug.Print (m.Ascent < 0) & " " & (m.Descent > 0)    ' True True
Debug.Print m.Advance = blob.GetAdvance()               ' True
```

An **SkShapedTextMetrics** is a plain value with no object of Skia behind it: `b = a` copies its fields. The [conventions](./#conventions) of the package say more about the types.

* TOC
{:toc}

## Fields

### Advance
{: .no_toc }

The advance width of the text: the distance to move along the baseline before drawing more text.

### Ascent
{: .no_toc }

The distance that the line reaches above the baseline. Negative.

### Descent
{: .no_toc }

The distance that the line reaches below the baseline. Positive.

## See Also

- [SkTextBlob](SkTextBlob) type
- [SkFontMetrics](SkFontMetrics) type
