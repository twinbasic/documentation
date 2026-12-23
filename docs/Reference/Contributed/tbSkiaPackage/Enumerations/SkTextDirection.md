---
title: SkTextDirection
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkTextDirection
---

# SkTextDirection enumeration
{: .no_toc }

The direction of a line or a paragraph of text as a whole: left to right, as English is written, or right to left, as Hebrew and Arabic are.

| Member | Value | Description |
|:-------|:------|:------------|
| **LeftToRight**{: #LeftToRight } | `0` | The text as a whole runs from left to right. |
| **RightToLeft**{: #RightToLeft } | `1` | The text as a whole runs from right to left. |

The direction of the whole does not change the direction of its parts. A part in a script written right to left, such as Hebrew, is laid out right to left in a line of either direction, and a part in a script written left to right is laid out left to right.

Write a member with the name of the enumeration, as `SkTextDirection.RightToLeft`.

## Used by

- [**SkTextBlob**](../SkTextBlob): [**MakeShaped**](../SkTextBlob#makeshaped)
- [**SkShaper**](../SkShaper): [**Direction**](../SkShaper#direction) field
- [**SkParagraphStyle**](../SkParagraphStyle): [**TextDirection**](../SkParagraphStyle#textdirection) field
- [**SkTextBox**](../SkTextBox): [**Direction**](../SkTextBox#direction) field, a **Long** that holds one of the values
- [**SkCanvas**](../SkCanvas): [**DrawShapedText**](../SkCanvas#drawshapedtext)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkParagraphStyle**](../SkParagraphStyle)
- [**SkShaper**](../SkShaper)
