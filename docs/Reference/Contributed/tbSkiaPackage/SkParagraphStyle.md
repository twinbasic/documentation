---
title: SkParagraphStyle
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkParagraphStyle
---

# SkParagraphStyle type
{: .no_toc }

An **SkParagraphStyle** holds the options of a whole paragraph: how its lines are aligned, the direction of its text, how many lines it may have, and whether text cut off at the last line ends with an ellipsis.

It is given to [**SkParagraph.Make**](SkParagraph#make), [**SkParagraphBuilder.Make**](SkParagraphBuilder#make) and [**SkParagraphBuilder.MakeDefault**](SkParagraphBuilder#makedefault), which copy its fields into the paragraph. A change to the style afterwards does not change a paragraph made with it.

```tb check_build check_run
Dim style As SkParagraphStyle
style.MaxLines = 2
Dim font As SkFont
Dim para As SkParagraph
para.Make "One" & vbLf & "Two" & vbLf & "Three", font, style
para.Layout 300
Debug.Print para.GetLineCount()          ' 2
Debug.Print para.DidExceedMaxLines()     ' True
Debug.Print para.GetVisibleTextLength()  ' 7
```

The third line is left out, so the paragraph shows seven positions of the text: `One`, a line feed, and `Two`.

An **SkParagraphStyle** holds only values, so `b = a` copies it.

* TOC
{:toc}

## Fields

### Ellipsis
{: .no_toc }

Whether the last line ends with an ellipsis when the text needs more than [**MaxLines**](#maxlines) lines. **Boolean**. **False** in a new style. With **MaxLines** at `0`, no ellipsis is added.

The ellipsis takes the place of the end of the last line, so less of the text is shown. [**SkParagraph.WasEllipsized**](SkParagraph#wasellipsized) says whether it was added.

### MaxLines
{: .no_toc }

The largest number of lines of the paragraph. **Long**. `0` in a new style, which sets no limit.

The lines after that number are not laid out or drawn. [**SkParagraph.DidExceedMaxLines**](SkParagraph#didexceedmaxlines) says whether the text needed more.

### TextAlign
{: .no_toc }

How each line is placed across the width of the paragraph. [**SkTextAlign**](Enumerations/SkTextAlign). **Start** in a new style, which puts a line at the side where the [**TextDirection**](#textdirection) starts: the left for left-to-right text, the right for right-to-left text.

### TextColor
{: .no_toc }

The colour of the text of a paragraph that no [**SkTextStyle**](SkTextStyle) styles. **Long**, written `&HAARRGGBB`. `&HFF000000`, opaque black, in a new style.

[**SkParagraph.Make**](SkParagraph#make) makes a paragraph that [**SkParagraph.Paint**](SkParagraph#paint) draws in this colour, and [**SkParagraphBuilder.MakeDefault**](SkParagraphBuilder#makedefault) gives it to the default text style. [**SkParagraphBuilder.Make**](SkParagraphBuilder#make) does not use it: the text styles give the colours.

### TextDirection
{: .no_toc }

The direction of the paragraph. [**SkTextDirection**](Enumerations/SkTextDirection). **LeftToRight** in a new style.

It sets the side that [**SkTextAlign.Start**](Enumerations/SkTextAlign#Start) and [**SkTextAlign.EndAlign**](Enumerations/SkTextAlign#EndAlign) stand for. Each run of text is still drawn in its own direction: Hebrew or Arabic text runs from right to left in a left-to-right paragraph.

## See Also

- [SkParagraph](SkParagraph) type
- [SkParagraphBuilder](SkParagraphBuilder) type
- [SkTextStyle](SkTextStyle) type
- [SkTextAlign](Enumerations/SkTextAlign) enumeration
