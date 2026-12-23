---
title: SkRichTextStats
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkRichTextStats
---

# SkRichTextStats type
{: .no_toc }

An **SkRichTextStats** holds how many style spans a paragraph has, and how many pieces it is drawn in. [**SkParagraph.GetRichTextStats**](SkParagraph#getrichtextstats) fills it.

```tb check_build check_run
Dim paraStyle As SkParagraphStyle
Dim normal As SkTextStyle
normal.FontFamily = "Arial"
Dim underlined As SkTextStyle
underlined.CopyFrom normal
underlined.Decoration = SkTextDecoration.Underline

Dim builder As SkParagraphBuilder
builder.Make paraStyle, normal
builder.AddText "Plain, "
builder.PushStyle underlined
builder.AddText "underlined"
builder.Pop
builder.AddText ", plain."

Dim para As SkParagraph
builder.Build para
para.Layout 400
Dim stats As SkRichTextStats
para.GetRichTextStats stats
Debug.Print stats.StyleSpans          ' 3
Debug.Print stats.DecorationPieces    ' 1
Debug.Print stats.DrawPieces          ' 4
```

The paragraph has three spans of text, one line, and one underline: it is drawn in three pieces of text and one of decoration.

An **SkRichTextStats** holds only values, so `b = a` copies it.

* TOC
{:toc}

## Fields

### DecorationPieces
{: .no_toc }

The number of lines of decoration drawn: one for each underline or line-through of each piece of text that has one. **Long**.

### DrawPieces
{: .no_toc }

The number of pieces the paragraph is drawn in: one for each part of a line in one style, and one for each line of decoration. **Long**.

### StyleSpans
{: .no_toc }

The number of spans of text, each in one [**SkTextStyle**](SkTextStyle). **Long**. The text added between one call of [**Make**](SkParagraphBuilder#make), [**PushStyle**](SkParagraphBuilder#pushstyle) or [**Pop**](SkParagraphBuilder#pop) and the next is one span.

## See Also

- [SkParagraph](SkParagraph) type
- [SkParagraphBuilder](SkParagraphBuilder) type
- [SkTextDecoration](Enumerations/SkTextDecoration) enumeration
