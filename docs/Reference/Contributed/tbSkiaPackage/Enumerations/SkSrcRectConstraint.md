---
title: SkSrcRectConstraint
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkSrcRectConstraint
attribution: skia
---

# SkSrcRectConstraint enumeration
{: .no_toc }

Whether an image drawn from a part of it may read pixels outside that part. It matters when the image is filtered: a filter reads the pixels around each one, and at the edge of the part those pixels are outside it.

| Member | Value | Description |
|:-------|:------|:------------|
| **Strict**{: #Strict } | `0` | Reads only pixels inside the part. Slower, and it does not use mipmaps. |
| **Fast**{: #Fast } | `1` | May read pixels outside the part, near its edge. Faster. |

It is the type of the *constraint* argument of [**DrawImageRect**](../SkCanvas#drawimagerect) of an [**SkCanvas**](../SkCanvas), which takes **SkSrcRectConstraint.Strict** when it is left out. [**DrawImage**](../SkCanvas#drawimage) and [**DrawImageRectFull**](../SkCanvas#drawimagerectfull), which draw the whole image, use **Strict**.

Write a member with the name of the enumeration, as `SkSrcRectConstraint.Fast`.

## Used by

- [**SkCanvas**](../SkCanvas): [**DrawImageRect**](../SkCanvas#drawimagerect)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkCanvas**](../SkCanvas)
