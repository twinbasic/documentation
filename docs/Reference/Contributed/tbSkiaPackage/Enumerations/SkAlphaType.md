---
title: SkAlphaType
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkAlphaType
attribution: skia
---

# SkAlphaType enumeration
{: .no_toc }

How the alpha of a pixel is to be read, and whether its red, green and blue are premultiplied by it. It is the type of the [**AlphaType**](../SkImageInfo#alphatype) field of an [**SkImageInfo**](../SkImageInfo).

The alpha of a pixel is its opacity, from 0, transparent, to its largest value, opaque. A *premultiplied* pixel stores its red, green and blue already multiplied by the alpha: white at half opacity is stored as half white, `&H80808080` in [**BGRA8888**](SkColorType#BGRA8888), where an unpremultiplied pixel stores it as `&H80FFFFFF`. The pixels of a surface, a bitmap and an image are always premultiplied.

| Member | Value | Description |
|:-------|:------|:------------|
| **Unknown**{: #Unknown } | `0` | No alpha type: an [**SkImageInfo**](../SkImageInfo) with it describes no pixels. |
| **Opaque**{: #Opaque } | `1` | Every pixel is opaque. The only alpha type of [**RGB565**](SkColorType#RGB565) and [**RGB888x**](SkColorType#RGB888x), which store no alpha. With a colour type that stores an alpha, it says that every alpha has its largest value. |
| **Premul**{: #Premul } | `2` | The red, green and blue are premultiplied by the alpha. |
| **Unpremul**{: #Unpremul } | `3` | The red, green and blue are stored as they are, independent of the alpha. |

[**MakeRaster**](../SkSurface#makeraster) of an [**SkSurface**](../SkSurface) takes only an **SkImageInfo** whose alpha type is **Premul**.

Write a member with the name of the enumeration, as `SkAlphaType.Premul`: **Unknown** is also a member of [**SkColorType**](SkColorType) and other enumerations.

## Used by

- [**SkImageInfo**](../SkImageInfo): [**AlphaType**](../SkImageInfo#alphatype) field, [**Make**](../SkImageInfo#make), which checks it against the colour type
- [**SkPixmap**](../SkPixmap): **mAT** field, one of the package's [own fields](../#handles)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkImageInfo**](../SkImageInfo)
- [**SkColorType**](SkColorType)
