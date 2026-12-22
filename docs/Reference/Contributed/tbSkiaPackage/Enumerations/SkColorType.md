---
title: SkColorType
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkColorType
attribution: skia
---

# SkColorType enumeration
{: .no_toc }

How the colour of a pixel is stored in memory: which parts it has, in which order, and how many bits each. It is the type of the [**ColorType**](../SkImageInfo#colortype) field of an [**SkImageInfo**](../SkImageInfo), which describes the pixels of an [**SkPixmap**](../SkPixmap).

The colour types other than **BGRA8888** describe pixels that a program passes in or reads out, through the **ReadPixels** and **WritePixels** methods and [**MakeFromPixmap**](../SkImage#makefrompixmap) of [**SkImage**](../SkImage), which convert them. The pixels of a surface, a bitmap and an image are always **BGRA8888**, premultiplied.

In the table, the bits of a pixel are given from the highest to the lowest, as a **Long** or an **Integer** read from memory holds them.

| Member | Value | Description |
|:-------|:------|:------------|
| **Unknown**{: #Unknown } | `0` | No colour type: an [**SkImageInfo**](../SkImageInfo) with it describes no pixels. |
| **Alpha8**{: #Alpha8 } | `1` | One byte, the alpha. Red, green and blue are 0. |
| **RGB565**{: #RGB565 } | `2` | 16 bits: red in the top 5, green in the next 6, blue in the low 5. No alpha: its alpha type is **Opaque**. |
| **RGBA8888**{: #RGBA8888 } | `4` | 32 bits, 8 each: alpha, blue, green, red, from the highest byte to the lowest. In memory, red is the first byte. |
| **RGB888x**{: #RGB888x } | `5` | 32 bits as **RGBA8888**, with the highest byte ignored and the pixel opaque: its alpha type is **Opaque**. |
| **BGRA8888**{: #BGRA8888 } | `6` | 32 bits, 8 each: alpha, red, green, blue, from the highest byte to the lowest, so that a **Long** reads as `&HAARRGGBB`. In memory, blue is the first byte. The pixels of a surface. |

[**MakeRaster**](../SkSurface#makeraster) of an [**SkSurface**](../SkSurface) takes only an **SkImageInfo** whose colour type is **BGRA8888**.

Write a member with the name of the enumeration, as `SkColorType.Alpha8`: **Unknown** is also a member of [**SkAlphaType**](SkAlphaType) and other enumerations.

## Used by

- [**SkImageInfo**](../SkImageInfo): [**ColorType**](../SkImageInfo#colortype) field, [**Make**](../SkImageInfo#make), which checks it against the alpha type
- [**SkPixmap**](../SkPixmap): **mCT** field, one of the package's [own fields](../#handles)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkImageInfo**](../SkImageInfo)
- [**SkPixmap**](../SkPixmap)
- [**SkAlphaType**](SkAlphaType)
