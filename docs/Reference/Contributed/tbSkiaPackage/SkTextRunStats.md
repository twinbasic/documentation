---
title: SkTextRunStats
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkTextRunStats
---

# SkTextRunStats type
{: .no_toc }

An **SkTextRunStats** says how a line of shaped text was split into runs, and how many of its characters no font has a glyph for. [**SkTextBlob.GetStats**](SkTextBlob#getstats) and [**SkParagraph.GetStats**](SkParagraph#getstats) fill one.

Shaping splits a line into *runs*: parts of the text that are laid out in one direction and drawn with one typeface. A part in a script written right to left gives a run of its own, and so does a part whose characters the font's typeface lacks, which is drawn with another installed font, a *fallback* font.

```tb check_build check_run
Dim face As SkTypeface
face.MakeFromName "Arial"
Dim font As SkFont
font.SetTypeface face

Dim blob As SkTextBlob
blob.MakeShaped "Hello " & ChrW$(&H5E9) & ChrW$(&H5DC) & ChrW$(&H5D5) & ChrW$(&H5DD), font
Dim stats As SkTextRunStats
blob.GetStats stats
Debug.Print stats.Runs & " " & stats.RTLRunCount    ' 2 1
Debug.Print stats.MissingGlyphs                     ' 0
```

Arial has the Hebrew letters, so the Hebrew word is a run of its own only because it runs right to left.

An **SkTextRunStats** is a plain value with no object of Skia behind it: `b = a` copies its fields. The [conventions](./#conventions) of the package say more about the types.

* TOC
{:toc}

## Fields

### FallbackRuns
{: .no_toc }

The number of runs drawn with a fallback font, in place of the typeface of the font, because the typeface lacks their characters. **Long**.

### Glyphs
{: .no_toc }

The number of glyphs in the shaped text. **Long**. It can differ from the number of characters: a ligature is one glyph for several characters.

### MissingGlyphs
{: .no_toc }

The number of glyphs for characters that neither the typeface nor any fallback font has. **Long**.

### RTLRunCount
{: .no_toc }

The number of runs laid out right to left. **Long**.

### Runs
{: .no_toc }

The number of runs in the shaped text. **Long**.

### UnknownFamilyRuns
{: .no_toc }

The number of runs drawn with a typeface whose family is not known. **Long**. It is always : a family that is not installed raises run-time error 5 when its typeface is made, so no run has one.

## See Also

- [SkTextBlob](SkTextBlob) type
- [SkParagraph](SkParagraph) type
- [SkShaper](SkShaper) type
