---
title: SkTextDecoration
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkTextDecoration
---

# SkTextDecoration enumeration
{: .no_toc }

The lines drawn with the text of a paragraph: under it, through it, or both. It is the type of the [**Decoration**](../SkTextStyle#decoration) field of an [**SkTextStyle**](../SkTextStyle).

| Member | Value | Description |
|:-------|:------|:------------|
| **NoDecoration**{: #NoDecoration } | `0` | Draws no line. The default. |
| **Underline**{: #Underline } | `1` | Draws a line under the text, below the baseline. |
| **LineThrough**{: #LineThrough } | `2` | Draws a line through the text. |
| **UnderlineAndLineThrough**{: #UnderlineAndLineThrough } | `3` | Draws both lines. |

The values are flags: **UnderlineAndLineThrough** is **Underline** `Or` **LineThrough**.

A line is drawn in the [**DecorationColor**](../SkTextStyle#decorationcolor) of the style when its [**UseDecorationColor**](../SkTextStyle#usedecorationcolor) is **True**, and in the colour of the text when it is not.

Write a member with the name of the enumeration, as `SkTextDecoration.Underline`.

## Used by

- [**SkTextStyle**](../SkTextStyle): [**Decoration**](../SkTextStyle#decoration) field

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkTextStyle**](../SkTextStyle)
