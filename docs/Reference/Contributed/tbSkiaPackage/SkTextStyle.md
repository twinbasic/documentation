---
title: SkTextStyle
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkTextStyle
---

# SkTextStyle type
{: .no_toc }

An **SkTextStyle** holds the look of a part of a paragraph: the font family, size, weight, width and slant, the colour, the spacing of letters and words, the language, and the lines drawn under or through the text.

[**SkParagraphBuilder.Make**](SkParagraphBuilder#make) takes a text style for the text of the whole paragraph, and [**SkParagraphBuilder.PushStyle**](SkParagraphBuilder#pushstyle) one for the text added after it. Each copies the style's values when it is called, so one variable can be changed and pushed again for the next part.

```tb check_build check_run
Dim style As SkTextStyle
Debug.Print style.FontFamily & " " & style.FontSize    ' Segoe UI 12

Dim face As SkTypeface
face.MakeFromName "Arial", 700
style.SetTypeface face
Debug.Print style.FontFamily & " " & style.Weight      ' Arial 700
```

The font of the text is found from [**FontFamily**](#fontfamily), [**Weight**](#weight), [**Width**](#width) and [**Slant**](#slant) when the style is given to the builder, unless a typeface was set with [**SetTypeface**](#settypeface). A typeface set that way is used as it is, and setting the family or the font style with [**FontFamily**](#fontfamily), [**SetFontFamily**](#setfontfamily) or [**SetFontStyle**](#setfontstyle) removes it.

A new **SkTextStyle** is Segoe UI, 12 units high, of weight 400 and width 5, upright, in opaque black, with no spacing added, in the language `en-US`, and with no decoration. [**Reset**](#reset) gives it these values again.

An **SkTextStyle** is copied with [**CopyFrom**](#copyfrom): the copy has the same values, and shares the typeface set with **SetTypeface**. Pass a style **ByRef**, as every member of the package does. The [conventions](./#conventions) of the package say why.

* TOC
{:toc}

## Fields

### Color
{: .no_toc }

The colour of the text. **Long**, written `&HAARRGGBB`. `&HFF000000`, opaque black, in a new style. [**SetColor**](#setcolor) and [**SetColor4f**](#setcolor4f) set it too.

### Decoration
{: .no_toc }

The lines drawn with the text: under it, through it, or both. [**SkTextDecoration**](Enumerations/SkTextDecoration). **NoDecoration** in a new style.

A line is drawn in [**DecorationColor**](#decorationcolor) when [**UseDecorationColor**](#usedecorationcolor) is **True**, and in [**Color**](#color) when it is **False**.

### DecorationColor
{: .no_toc }

The colour of the lines of [**Decoration**](#decoration), used when [**UseDecorationColor**](#usedecorationcolor) is **True**. **Long**, written `&HAARRGGBB`. `0` in a new style. [**SetDecorationColor**](#setdecorationcolor) sets this field and **UseDecorationColor** together.

### FontSize
{: .no_toc }

The size of the font, in the units of the canvas. **Single**. `12` in a new style. [**SetFontSize**](#setfontsize) sets it too.

### LetterSpacing
{: .no_toc }

The space added after each character, in the units of the canvas. **Single**. `0` in a new style. A spacing of `5` makes a word of four letters 20 units wider, and adds 5 after each space as well.

### Locale
{: .no_toc }

The language of the text, as a BCP 47 tag such as `"en-US"` or `"fr-FR"`. **String**. `"en-US"` in a new style.

### Slant
{: .no_toc }

Whether the font is upright, italic or oblique. [**SkFontSlant**](Enumerations/SkFontSlant). **Upright** in a new style.

### UseDecorationColor
{: .no_toc }

Whether the lines of [**Decoration**](#decoration) are drawn in [**DecorationColor**](#decorationcolor), rather than in [**Color**](#color). **Boolean**. **False** in a new style. [**SetDecorationColor**](#setdecorationcolor) sets it to **True**, and [**ResetDecorationColor**](#resetdecorationcolor) to **False**.

### Weight
{: .no_toc }

The weight of the font, from 1, the thinnest, to 999, the heaviest. **Long**. `400`, normal, in a new style; `700` is bold. [**SkFontStyle**](SkFontStyle) lists the usual values. A weight outside that range raises run-time error 5 when the style is given to an [**SkParagraphBuilder**](SkParagraphBuilder).

### Width
{: .no_toc }

The width of the font, from 1, the most condensed, to 9, the most expanded. **Long**. `5`, normal, in a new style. A width outside that range raises run-time error 5 when the style is given to an [**SkParagraphBuilder**](SkParagraphBuilder).

### WordSpacing
{: .no_toc }

The space added to each space between words, in the units of the canvas. **Single**. `0` in a new style.

## Properties

### FontFamily
{: .no_toc }

The name of the font family, such as `"Arial"`. **String**. `"Segoe UI"` in a new style.

Syntax: *style*.**FontFamily** [ **=** *value* ]

Setting it does what [**SetFontFamily**](#setfontfamily) does. [**SetTypeface**](#settypeface) sets it to the family of the typeface.

The family is looked for among the fonts installed in Windows when the style is given to an [**SkParagraphBuilder**](SkParagraphBuilder). A family that is not installed raises run-time error 5 then, not when it is set.

## Methods

### CopyFrom
{: .no_toc }

Makes the style a copy of another: the same values, and the same typeface, if one was set with [**SetTypeface**](#settypeface).

Syntax: *style*.**CopyFrom** *source*

*source*
: *required* The **SkTextStyle** to copy.

The typeface is shared, not copied. A typeface cannot change, so the two styles stay separate.

### Dispose
{: .no_toc }

Releases the typeface set with [**SetTypeface**](#settypeface), if there is one. The other values stay, and the font is then found from them. The [conventions](./#copies-and-lifetime) say when an object is released.

Syntax: *style*.**Dispose**

### GetFontStyle
{: .no_toc }

Fills an [**SkFontStyle**](SkFontStyle) with [**Weight**](#weight), [**Width**](#width) and [**Slant**](#slant).

Syntax: *style*.**GetFontStyle** *value*

*value*
: *required* The **SkFontStyle** to fill.

### GetTypeface
{: .no_toc }

Fills an [**SkTypeface**](SkTypeface) with the typeface of the style: the one set with [**SetTypeface**](#settypeface), or else the installed typeface that matches [**FontFamily**](#fontfamily), [**Weight**](#weight), [**Width**](#width) and [**Slant**](#slant).

Syntax: *style*.**GetTypeface** *face*

*face*
: *required* The **SkTypeface** to fill.

A family that is not installed raises run-time error 5.

### Reset
{: .no_toc }

Gives every value that of a new style, and releases the typeface set with [**SetTypeface**](#settypeface).

Syntax: *style*.**Reset**

### ResetDecorationColor
{: .no_toc }

Sets [**UseDecorationColor**](#usedecorationcolor) to **False**, so that the lines of [**Decoration**](#decoration) are drawn in [**Color**](#color). [**DecorationColor**](#decorationcolor) keeps its value.

Syntax: *style*.**ResetDecorationColor**

### SetColor
{: .no_toc }

Sets [**Color**](#color).

Syntax: *style*.**SetColor** *value*

*value*
: *required* A **Long**, the colour, written `&HAARRGGBB`.

### SetColor4f
{: .no_toc }

Sets [**Color**](#color) from an [**SkColor4f**](SkColor4f), whose four values, from 0 to 1, are not premultiplied.

Syntax: *style*.**SetColor4f** *value*

*value*
: *required* The **SkColor4f** to take the colour from.

### SetDecorationColor
{: .no_toc }

Sets [**DecorationColor**](#decorationcolor), and sets [**UseDecorationColor**](#usedecorationcolor) to **True**.

Syntax: *style*.**SetDecorationColor** *value*

*value*
: *required* A **Long**, the colour of the lines, written `&HAARRGGBB`.

### SetFontFamily
{: .no_toc }

Sets [**FontFamily**](#fontfamily), and releases the typeface set with [**SetTypeface**](#settypeface), so that the font is found from the family, [**Weight**](#weight), [**Width**](#width) and [**Slant**](#slant).

Syntax: *style*.**SetFontFamily** *value*

*value*
: *required* A **String**, the name of the family. A name that holds a NUL character raises run-time error 5.

### SetFontSize
{: .no_toc }

Sets [**FontSize**](#fontsize).

Syntax: *style*.**SetFontSize** *value*

*value*
: *required* A **Single**, the size.

### SetFontStyle
{: .no_toc }

Sets [**Weight**](#weight), [**Width**](#width) and [**Slant**](#slant) from an [**SkFontStyle**](SkFontStyle), and releases the typeface set with [**SetTypeface**](#settypeface), so that the font is found from [**FontFamily**](#fontfamily) and these values.

Syntax: *style*.**SetFontStyle** *value*

*value*
: *required* The **SkFontStyle**.

Setting the fields one by one does not release the typeface: with a typeface set, the font stays that typeface.

### SetTypeface
{: .no_toc }

Sets the typeface of the style. The style keeps the typeface, and uses it in place of finding one from the family and the font style.

Syntax: *style*.**SetTypeface** *typeface*

*typeface*
: *required* The [**SkTypeface**](SkTypeface). One that holds no typeface raises run-time error 5.

[**FontFamily**](#fontfamily), [**Weight**](#weight), [**Width**](#width) and [**Slant**](#slant) are set to those of the typeface. This is how a typeface made from a file or from data, with [**MakeFromFile**](SkTypeface#makefromfile) or [**MakeFromData**](SkTypeface#makefromdata), is used in a paragraph.

## See Also

- [SkParagraphBuilder](SkParagraphBuilder) type
- [SkParagraphStyle](SkParagraphStyle) type
- [SkTypeface](SkTypeface) type
- [SkTextDecoration](Enumerations/SkTextDecoration) enumeration
