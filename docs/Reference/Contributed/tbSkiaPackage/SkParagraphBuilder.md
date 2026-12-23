---
title: SkParagraphBuilder
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkParagraphBuilder
attribution: skia
---

# SkParagraphBuilder type
{: .no_toc }

An **SkParagraphBuilder** collects text in several styles and makes an [**SkParagraph**](SkParagraph) of it. Each part of the text can have its own font, size, colour, spacing and decoration, given by an [**SkTextStyle**](SkTextStyle).

The builder keeps a stack of styles. [**Make**](#make) starts it with a paragraph style and a default text style at the bottom of the stack. [**PushStyle**](#pushstyle) puts a style on top, [**Pop**](#pop) removes it, and [**AddText**](#addtext) adds text in the style on top. [**Build**](#build) then makes the paragraph, which is laid out with [**SkParagraph.Layout**](SkParagraph#layout) and drawn.

```tb check_build check_run
Dim paraStyle As SkParagraphStyle
Dim normal As SkTextStyle
normal.FontFamily = "Arial"
normal.FontSize = 16

Dim bold As SkTextStyle
bold.CopyFrom normal
bold.Weight = 700
bold.Color = &HFFC00000

Dim builder As SkParagraphBuilder
builder.Make paraStyle, normal
builder.AddText "Hello this is normal. "
builder.PushStyle bold
builder.AddText "And this is BOLD."
builder.Pop
builder.AddText vbLf & "Back to normal again."
Debug.Print builder.GetTextLength()    ' 61

Dim para As SkParagraph
builder.Build para
para.Layout 400
Debug.Print para.GetLineCount()    ' 2

Dim stats As SkRichTextStats
para.GetRichTextStats stats
Debug.Print stats.StyleSpans    ' 3
```

The builder keeps its text after **Build**: text added later is added after it, and the next **Build** makes a paragraph of all of it. [**Reset**](#reset) empties it. Each paragraph that **Build** makes is separate from the builder, so a change to the builder after **Build** does not change the paragraph.

An **SkParagraphBuilder** holds a builder of its own. [**CopyFrom**](#copyfrom) copies the builder, with its text and its stack of styles, and a change to the copy leaves the first unchanged. The [conventions](./#copies-and-lifetime) of the package say how copies of the other types behave.

* TOC
{:toc}

## Methods

### AddText
{: .no_toc }

Adds text to the builder, in the style on top of the stack.

Syntax: *builder*.**AddText** *value*

*value*
: *required* A **String**, the text to add. An empty string adds nothing.

A line feed (`vbLf`) or `vbCrLf` in *value* starts a new line. A builder that [**Make**](#make) has not made, and a *value* that holds a NUL character, raise run-time error 5; [**TryAddText**](#tryaddtext) returns **False** instead.

### Build
{: .no_toc }

Makes an [**SkParagraph**](SkParagraph) of the text added so far, with its styles, that can be laid out and drawn on an [**SkCanvas**](SkCanvas).

Syntax: *builder*.**Build** *paragraph*

*paragraph*
: *required* The **SkParagraph** to fill. The paragraph it held before is released.

The paragraph has to be laid out with [**SkParagraph.Layout**](SkParagraph#layout) before it is measured or drawn. [**SkParagraph.Paint**](SkParagraph#paint) draws its text in the colours of the text styles. A builder that **Make** has not made raises run-time error 5.

### CopyFrom
{: .no_toc }

Makes the builder a copy of another: the same paragraph style, text and stack of styles.

Syntax: *builder*.**CopyFrom** *source*

*source*
: *required* The **SkParagraphBuilder** to copy. A copy of one that holds no builder holds none either.

The two builders are separate: text added to one is not added to the other.

### Dispose
{: .no_toc }

Releases the builder, with its text. The paragraphs it built are not affected. The [conventions](./#copies-and-lifetime) say when an object is released.

Syntax: *builder*.**Dispose**

### GetTextLength
{: .no_toc }

Returns the length of the text added so far, in UTF-16 code units, the unit of the length of a **String**. **Long**.

Syntax: *builder*.**GetTextLength()** **As Long**

A builder that [**Make**](#make) has not made raises run-time error 5.

### Make
{: .no_toc }

Makes an empty builder, in place of the builder the variable held, with a paragraph style and a default text style.

Syntax: *builder*.**Make** *paragraphStyle*, *defaultStyle* [, *antiAlias* ]

*paragraphStyle*
: *required* The [**SkParagraphStyle**](SkParagraphStyle) of the paragraphs: alignment, direction and line limit. Its [**TextColor**](SkParagraphStyle#textcolor) is not used: the colour of the text is that of *defaultStyle*.

*defaultStyle*
: *required* The [**SkTextStyle**](SkTextStyle) at the bottom of the stack, which applies to text added before any [**PushStyle**](#pushstyle) and after every style pushed has been popped.

*antiAlias*
: *optional* A **Boolean**, whether the glyphs are drawn with antialiasing. **True** by default. [**SetFontRendering**](#setfontrendering) replaces it.

The typeface of *defaultStyle* is found when **Make** is called. A [**FontFamily**](SkTextStyle#fontfamily) that is not installed raises run-time error 5.

### MakeDefault
{: .no_toc }

Makes an empty builder as [**Make**](#make) does, with a default text style of a new [**SkTextStyle**](SkTextStyle) in the [**TextColor**](SkParagraphStyle#textcolor) of the paragraph style: Segoe UI, 12 units high.

Syntax: *builder*.**MakeDefault** *paragraphStyle*

*paragraphStyle*
: *required* The [**SkParagraphStyle**](SkParagraphStyle) of the paragraphs.

The glyphs are drawn with antialiasing.

### Pop
{: .no_toc }

Removes the style on top of the stack, so that the text added after it is in the style below. This applies different styles to parts of the text, such as a bold word in a sentence, as the sample above does.

Syntax: *builder*.**Pop**

The default style of [**Make**](#make) cannot be removed: a **Pop** with no style pushed raises run-time error 5, and so does a builder that **Make** has not made. [**TryPop**](#trypop) returns **False** instead.

### PushStyle
{: .no_toc }

Puts a text style on top of the stack. The text added with [**AddText**](#addtext) after it is in that style, until it is removed with [**Pop**](#pop).

Syntax: *builder*.**PushStyle** *textStyle*

*textStyle*
: *required* The [**SkTextStyle**](SkTextStyle). The builder keeps a copy of it, so a change to *textStyle* afterwards does not change the text.

Each style is whole: it does not take the font, size or colour of the style below it. Copy the style below with [**SkTextStyle.CopyFrom**](SkTextStyle#copyfrom) and change what differs, as the sample above does.

The typeface of *textStyle* is found when **PushStyle** is called. A [**FontFamily**](SkTextStyle#fontfamily) that is not installed raises run-time error 5, and so does a builder that [**Make**](#make) has not made.

### Reset
{: .no_toc }

Returns the builder to the state that [**Make**](#make) gave it: it removes the text and every style pushed, and keeps the paragraph style and the default text style.

Syntax: *builder*.**Reset**

A builder that **Make** has not made raises run-time error 5.

### SetFontRendering
{: .no_toc }

Sets how the glyphs of the paragraphs built after it are drawn, from the options of an [**SkFont**](SkFont): its edging, hinting, subpixel positioning and baseline snapping.

Syntax: *builder*.**SetFontRendering** *font*

*font*
: *required* The **SkFont** whose options apply. Its typeface and size are not used: those of the text styles apply.

The options replace the *antiAlias* of [**Make**](#make): a font whose edging, set with [**SetEdging**](SkFont#setedging), is [**SkFontEdging.Aliased**](Enumerations/SkFontEdging#Aliased) draws the glyphs without antialiasing, and any other with it. They apply to the glyphs, not to the lines of decorations. A builder that **Make** has not made raises run-time error 5.

### TryAddText
{: .no_toc }

Adds text as [**AddText**](#addtext) does, and returns **True** when it succeeds, in place of raising an error. **Boolean**.

Syntax: *builder*.**TryAddText(** *value* **)** **As Boolean**

*value*
: *required* A **String**, the text to add.

### TryPop
{: .no_toc }

Removes the style on top of the stack as [**Pop**](#pop) does, and returns **True** when it succeeds, in place of raising an error. **Boolean**.

Syntax: *builder*.**TryPop()** **As Boolean**

It returns **False** when no style has been pushed, or when the builder has not been made.

## See Also

- [SkParagraph](SkParagraph) type
- [SkTextStyle](SkTextStyle) type
- [SkParagraphStyle](SkParagraphStyle) type
- [SkRichTextStats](SkRichTextStats) type
