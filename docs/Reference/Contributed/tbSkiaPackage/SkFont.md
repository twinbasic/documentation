---
title: SkFont
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkFont
attribution: skia
---

# SkFont type
{: .no_toc }

An **SkFont** is a typeface at a size, with the options that control how its glyphs are drawn and measured: the edging of the glyphs, the hinting, and the positioning of glyphs and baselines.

[**DrawString**](SkCanvas#drawstring) and [**DrawShapedText**](SkCanvas#drawshapedtext) of [**SkCanvas**](SkCanvas) take a font and a paint: the font gives the shapes of the glyphs, and the [**SkPaint**](SkPaint) gives their colour, whether they are filled or stroked, and the effects. The font also measures text, and gives the outlines of glyphs as an [**SkPath**](SkPath).

```tb check_build check_run
Dim px(0 To 32 * 32 - 1) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 4096, 32, 32, 128
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim face As SkTypeface
face.MakeFromName "Arial"
Dim font As SkFont
font.SetTypeface face
font.SetSize 30
font.SetEdging SkFontEdging.Aliased
Dim paint As SkPaint
canvas.DrawString "I", 4, 28, font, paint

Dim i As Long, black As Long
For i = 0 To UBound(px)
    If px(i) = &HFF000000 Then black = black + 1
Next
Debug.Print black > 0                                          ' True
Debug.Print font.MeasureText("WWW") > font.MeasureText("iii")    ' True
```

The *x* and *y* coordinates of **DrawString** are the start of the baseline of the text, so the glyph is drawn above the line at 28. With **Aliased** edging, each pixel is either the colour of the paint or left as it was.

A new **SkFont** is 12 units in size, with [**SkFontEdging.AntiAlias**](Enumerations/SkFontEdging#AntiAlias) edging, [**SkFontHinting.Normal**](Enumerations/SkFontHinting#Normal) hinting, no subpixel positioning, and baselines snapped to pixels. Until [**SetTypeface**](#settypeface) gives it a typeface, it uses Segoe UI.

<!-- test: SkiaDifferenceTests.Font_New_PassesTheHintingItReports -->
> [!NOTE] 0.0.2.0
> A new font draws and shapes text with its edging alone: its hinting, subpixel positioning and baseline snapping are only what its methods report. They apply once [**SetHinting**](#sethinting), [**SetSubpixel**](#setsubpixel) or [**SetBaselineSnap**](#setbaselinesnap) is called, or [**SetEdging**](#setedging) with **SubpixelAntiAlias**, and from then on, in the font and in its copies. So `font.SetHinting font.GetHinting()` can change how its text is drawn.

An **SkFont** is copied with [**CopyFrom**](#copyfrom): the copy has the same size and options, and shares the same typeface, which cannot change. Pass a font **ByRef**, as every member of the package does. The [conventions](./#conventions) of the package say why.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the font a copy of another: the same typeface, size and options.

Syntax: *font*.**CopyFrom** *source*

*source*
: *required* The **SkFont** to copy.

The typeface is not copied: the two fonts share it, and it lasts until no variable refers to it.

### Dispose
{: .no_toc }

Releases the font's typeface. The size and options stay as they are, and the font then uses Segoe UI. A font also releases its typeface when its variable goes out of scope. The [conventions](./#conventions) say more.

Syntax: *font*.**Dispose**

### GetEdging
{: .no_toc }

Returns whether the edge pixels of glyphs are drawn opaque or with partial transparency. [**SkFontEdging**](Enumerations/SkFontEdging).

Syntax: *font*.**GetEdging()** **As SkFontEdging**

### GetHinting
{: .no_toc }

Returns the level of adjustment of glyph outlines to the pixel grid. [**SkFontHinting**](Enumerations/SkFontHinting).

Syntax: *font*.**GetHinting()** **As SkFontHinting**

### GetMetrics
{: .no_toc }

Fills an [**SkFontMetrics**](SkFontMetrics) with the distances of the font's typeface at the font's size, and returns the recommended distance between the baselines of two lines. **Single**.

Syntax: *font*.**GetMetrics(** *metrics* **)** **As Single**

*metrics*
: *required* The **SkFontMetrics** to fill.

The returned distance is [**Descent**](SkFontMetrics#descent) minus [**Ascent**](SkFontMetrics#ascent) plus [**Leading**](SkFontMetrics#leading). The distances are scaled by the size of the font. They do not depend on the paint that draws the text.

### GetPath
{: .no_toc }

Fills an [**SkPath**](SkPath) with the outline of one glyph, in place of what the path held.

Syntax: *font*.**GetPath** *glyph*, *path*

*glyph*
: *required* A **Long** giving the index of the glyph in the font's typeface, as [**UnicharToGlyph**](#unichartoglyph) returns it. An index that the typeface does not have raises run-time error 5.

*path*
: *required* The **SkPath** to fill.

The outline is at the size of the font, with the origin of the glyph at 0, 0 on the baseline. A glyph that has no outline, such as the glyph of a space, gives an empty path.

### GetSize
{: .no_toc }

Returns the size of the font: the height of the em, in the units of the canvas's matrix. **Single**.

Syntax: *font*.**GetSize()** **As Single**

### GetTextPath
{: .no_toc }

Fills an [**SkPath**](SkPath) with the outlines of the glyphs of a string, in place of what the path held.

Syntax: *font*.**GetTextPath** *text*, *path*

*text*
: *required* The **String** whose outlines are wanted.

*path*
: *required* The **SkPath** to fill.

The outlines are at the size of the font, with the start of the baseline at 0, 0. The text is not shaped: each character gives the glyph of the font's typeface, as for [**DrawString**](SkCanvas#drawstring). An empty string gives an empty path. [**SkTextBlob.GetPath**](SkTextBlob#getpath) gives the outlines of shaped text.

### GetTypeface
{: .no_toc }

Fills an [**SkTypeface**](SkTypeface) with the font's typeface, which the two then share. A font that has no typeface of its own gives Segoe UI.

Syntax: *font*.**GetTypeface** *result*

*result*
: *required* The **SkTypeface** to fill.

### Handle
{: .no_toc }

Returns the address of the object of Skia that holds the font's typeface. **LongPtr**. A font with no typeface makes the Segoe UI typeface first.

Syntax: *font*.**Handle()** **As LongPtr**

The package uses the address when it draws and measures. The [conventions](./#conventions) say why a program has no use for it.

### IsBaselineSnap
{: .no_toc }

Returns **True** when baselines are snapped to whole pixels while the canvas's matrix neither rotates nor skews. **Boolean**.

Syntax: *font*.**IsBaselineSnap()** **As Boolean**

### IsSubpixel
{: .no_toc }

Returns **True** when glyphs may be drawn at positions between whole pixels. **Boolean**.

Syntax: *font*.**IsSubpixel()** **As Boolean**

### MeasureText
{: .no_toc }

Returns the advance width of a string: the distance to move along the baseline before drawing more text. **Single**.

Syntax: *font*.**MeasureText(** *text* **)** **As Single**

*text*
: *required* The **String** to measure.

The advance is the sum of the advances of the glyphs of the font's typeface, one glyph for each character. It has no kerning, and a character that the typeface lacks is measured with the typeface's glyph for a missing character. This is what [**DrawString**](SkCanvas#drawstring) draws. Shaped text, from [**SkTextBlob.MakeShaped**](SkTextBlob#makeshaped), can have another width. An empty string gives `0`.

### MeasureTextBounds
{: .no_toc }

Returns the advance width of a string, as [**MeasureText**](#measuretext) does, and fills an [**SkRect**](SkRect) with the bounds of its glyphs. **Single**.

Syntax: *font*.**MeasureTextBounds(** *text*, *bounds* **)** **As Single**

*text*
: *required* The **String** to measure.

*bounds*
: *required* The **SkRect** to fill. Its coordinates are relative to the start of the baseline at 0, 0, so its **Top** is negative for glyphs above the baseline. An empty string gives a rectangle with every coordinate `0`.

### OutlineAA, RenderOptions
{: .no_toc }

Each returns a number that the package passes to Skia when it draws or shapes text with the font: whether glyph outlines are antialiased, and the edging, hinting and positioning options. **Long**.

Syntax: *font*.**OutlineAA()** **As Long**

Syntax: *font*.**RenderOptions()** **As Long**

They exist for the package's own use. A program reads the options with [**GetEdging**](#getedging), [**GetHinting**](#gethinting), [**IsSubpixel**](#issubpixel) and [**IsBaselineSnap**](#isbaselinesnap).

### SetBaselineSnap
{: .no_toc }

Requests that baselines be snapped to whole pixels while the canvas's matrix neither rotates nor skews.

Syntax: *font*.**SetBaselineSnap** *isEnabled*

*isEnabled*
: *required* A **Boolean**: **True** to snap the baselines.

### SetEdging
{: .no_toc }

Requests, but does not require, that the edge pixels of glyphs be drawn opaque or with partial transparency.

Syntax: *font*.**SetEdging** *edging*

*edging*
: *required* An [**SkFontEdging**](Enumerations/SkFontEdging). A value that is not one of its members raises run-time error 5.

### SetHinting
{: .no_toc }

Sets the level of adjustment of glyph outlines to the pixel grid.

Syntax: *font*.**SetHinting** *hintLevel*

*hintLevel*
: *required* An [**SkFontHinting**](Enumerations/SkFontHinting). A value that is not one of its members raises run-time error 5.

### SetSize
{: .no_toc }

Sets the size of the font: the height of the em, in the units of the canvas's matrix.

Syntax: *font*.**SetSize** *fontSize*

*fontSize*
: *required* A **Single** above 0, and at most 16383. Any other value raises run-time error 5.

### SetSubpixel
{: .no_toc }

Requests, but does not require, that glyphs be drawn at positions between whole pixels.

Syntax: *font*.**SetSubpixel** *isEnabled*

*isEnabled*
: *required* A **Boolean**: **True** to allow positions between pixels.

### SetTypeface
{: .no_toc }

Sets the typeface that the font draws and measures with, in place of the font's typeface before.

Syntax: *font*.**SetTypeface** *typeface*

*typeface*
: *required* The [**SkTypeface**](SkTypeface). The font and *typeface* share it. An **SkTypeface** that holds no typeface makes the font use Segoe UI again.

### UnicharToGlyph
{: .no_toc }

Returns the index of the glyph of the font's typeface for a Unicode character, or `0` when the typeface does not have the character. **Long**.

Syntax: *font*.**UnicharToGlyph(** *codepoint* **)** **As Long**

*codepoint*
: *required* A **Long** giving the Unicode code point, from `0` to `&H10FFFF`, such as `AscW("A")`. A value outside that range raises run-time error 5.

## See Also

- [SkTypeface](SkTypeface) type
- [SkFontMetrics](SkFontMetrics) type
- [SkTextBlob](SkTextBlob) type
- [SkCanvas](SkCanvas) type
- [SkFontEdging](Enumerations/SkFontEdging) enumeration
- [SkFontHinting](Enumerations/SkFontHinting) enumeration
