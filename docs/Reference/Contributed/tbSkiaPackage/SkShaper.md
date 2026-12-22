---
title: SkShaper
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkShaper
---

# SkShaper type
{: .no_toc }

An **SkShaper** shapes strings into [**SkTextBlob**](SkTextBlob) values, all in one direction: it holds the direction, and its [**Shape**](#shape) method passes it to [**SkTextBlob.MakeShaped**](SkTextBlob#makeshaped).

```tb check_build check_run
Dim font As SkFont
Dim shaper As SkShaper
shaper.Direction = SkTextDirection.RightToLeft

Dim blob As SkTextBlob
shaper.Shape ChrW$(&H5E9) & ChrW$(&H5DC) & ChrW$(&H5D5) & ChrW$(&H5DD), font, blob
Dim stats As SkTextRunStats
blob.GetStats stats
Debug.Print stats.RTLRunCount    ' 1
```

The string is the Hebrew word *shalom*, shaped with Segoe UI, the typeface of a font that has none of its own.

An **SkShaper** is a plain value with no object of Skia behind it: `b = a` copies its field. A new **SkShaper** shapes left to right. The [conventions](./#conventions) of the package say more about the types.

* TOC
{:toc}

## Fields

### Direction
{: .no_toc }

The direction of each line that [**Shape**](#shape) shapes, as a whole. [**SkTextDirection**](Enumerations/SkTextDirection). **LeftToRight** in a new **SkShaper**.

## Methods

### Shape
{: .no_toc }

Shapes a string with a font, in the shaper's [**Direction**](#direction), and makes the blob of the result, in place of the blob that the variable held.

Syntax: *shaper*.**Shape** *text*, *font*, *blob* [, *locale* ]

*text*
: *required* The **String** to shape.

*font*
: *required* The [**SkFont**](SkFont) to shape it with.

*blob*
: *required* The [**SkTextBlob**](SkTextBlob) to make.

*locale*
: *optional* A **String** giving the language of the text as a language tag, such as `en-US`. `"en-US"` by default.

It does what [**SkTextBlob.MakeShaped**](SkTextBlob#makeshaped) does, and raises the same errors. A **Direction** that is not a member of **SkTextDirection** raises run-time error 5.

## See Also

- [SkTextBlob](SkTextBlob) type
- [SkFont](SkFont) type
- [SkTextDirection](Enumerations/SkTextDirection) enumeration
