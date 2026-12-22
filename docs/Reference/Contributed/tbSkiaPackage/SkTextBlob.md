---
title: SkTextBlob
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkTextBlob
attribution: skia
---

# SkTextBlob type
{: .no_toc }

An **SkTextBlob** holds a line of shaped text: the glyphs that a string gives in a font, with their positions, ready to be drawn any number of times with [**DrawTextBlob**](SkCanvas#drawtextblob) of [**SkCanvas**](SkCanvas).

Shaping is the work of turning characters into positioned glyphs. [**MakeShaped**](#makeshaped) applies the kerning and the ligatures of the font, lays out text that runs right to left, such as Hebrew or Arabic, in its own direction, and takes the glyphs of characters that the font lacks from other installed fonts. [**DrawString**](SkCanvas#drawstring) and [**SkFont.MeasureText**](SkFont#measuretext) do none of this: they use one glyph of the font's typeface for each character.

```tb check_build check_run
Dim face As SkTypeface
face.MakeFromName "Arial"
Dim font As SkFont
font.SetTypeface face
font.SetSize 20

Dim blob As SkTextBlob
blob.MakeShaped "Hello", font
Dim stats As SkTextRunStats
blob.GetStats stats
Debug.Print stats.Runs & " " & stats.Glyphs    ' 1 5

blob.MakeShaped "AV", font
Debug.Print blob.GetAdvance() < font.MeasureText("AV")    ' True
```

The kerning of Arial moves the V closer to the A, so the shaped text is narrower than the sum of the advances of its glyphs.

[**SkShaper**](SkShaper) and [**DrawShapedText**](SkCanvas#drawshapedtext) of **SkCanvas** make the same blob. A blob cannot change once it is made, so it keeps the size and options that the font had when it was made. An **SkTextBlob** is copied with [**CopyFrom**](#copyfrom), and the copy shares the same blob. Pass a blob **ByRef**, as every member of the package does. The [conventions](./#conventions) of the package say why.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the variable hold the same blob as another, in place of the blob it held.

Syntax: *blob*.**CopyFrom** *source*

*source*
: *required* The **SkTextBlob** to share.

### Dispose
{: .no_toc }

Releases the blob. It is also released when the variable goes out of scope. The [conventions](./#conventions) say more.

Syntax: *blob*.**Dispose**

### GetAdvance
{: .no_toc }

Returns the advance width of the shaped text: the distance to move along the baseline before drawing more text. **Single**. It is the [**Advance**](SkShapedTextMetrics#advance) that [**GetMetrics**](#getmetrics) gives.

Syntax: *blob*.**GetAdvance()** **As Single**

### GetBounds
{: .no_toc }

Fills an [**SkRect**](SkRect) with the bounds of the glyphs, relative to the start of the baseline at 0, 0.

Syntax: *blob*.**GetBounds** *bounds*

*bounds*
: *required* The **SkRect** to fill. Its **Top** is negative for glyphs above the baseline. A blob of an empty string gives a rectangle with every coordinate `0`.

### GetMetrics
{: .no_toc }

Fills an [**SkShapedTextMetrics**](SkShapedTextMetrics) with the advance width, the ascent and the descent of the shaped text.

Syntax: *blob*.**GetMetrics** *metrics*

*metrics*
: *required* The **SkShapedTextMetrics** to fill.

### GetPath
{: .no_toc }

Fills an [**SkPath**](SkPath) with the outlines of the glyphs, in place of what the path held, with the start of the baseline at 0, 0.

Syntax: *blob*.**GetPath** *path*

*path*
: *required* The **SkPath** to fill.

### GetStats
{: .no_toc }

Fills an [**SkTextRunStats**](SkTextRunStats) with how the text was split into runs, and how many of its glyphs no installed font has.

Syntax: *blob*.**GetStats** *stats*

*stats*
: *required* The **SkTextRunStats** to fill.

### Handle
{: .no_toc }

Returns the address of the blob's object of Skia, or `0` when the variable holds none. **LongPtr**. The [conventions](./#conventions) say why a program has no use for it.

Syntax: *blob*.**Handle()** **As LongPtr**

### MakeShaped
{: .no_toc }

Shapes a string with a font, and makes the blob of the result, in place of the blob the variable held.

Syntax: *blob*.**MakeShaped** *text*, *font* [, *direction* ] [, *locale* ]

*text*
: *required* The **String** to shape. An empty string gives a blob with no glyphs.

*font*
: *required* The [**SkFont**](SkFont): its typeface and size, and the options with which the glyphs are drawn.

*direction*
: *optional* An [**SkTextDirection**](Enumerations/SkTextDirection) giving the direction of the line as a whole. **LeftToRight** by default. A part of the text in a script that is written right to left, such as Hebrew, is laid out right to left with either direction. A value that is not a member of **SkTextDirection** raises run-time error 5.

*locale*
: *optional* A **String** giving the language of the text as a language tag, such as `en-US` or `he-IL`. `"en-US"` by default. A string that holds the character `ChrW(0)` raises run-time error 5.

The methods of a blob that holds nothing, before **MakeShaped**, raise run-time error 5.

## See Also

- [SkShaper](SkShaper) type
- [SkFont](SkFont) type
- [SkShapedTextMetrics](SkShapedTextMetrics) type
- [SkTextRunStats](SkTextRunStats) type
- [SkCanvas](SkCanvas) type
- [SkTextDirection](Enumerations/SkTextDirection) enumeration
