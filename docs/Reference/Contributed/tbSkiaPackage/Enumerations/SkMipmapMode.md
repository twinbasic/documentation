---
title: SkMipmapMode
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkMipmapMode
attribution: skia
---

# SkMipmapMode enumeration
{: .no_toc }

Whether an image drawn smaller than its size is read from *mipmaps*: smaller copies of the image, each half the width and height of the one before. It is the type of the [**Mipmap**](../SkSamplingOptions#mipmap) field of an [**SkSamplingOptions**](../SkSamplingOptions).

| Member | Value | Description |
|:-------|:------|:------------|
| **NoMipmaps**{: #NoMipmaps } | `0` | Ignores the mipmaps, and reads the image itself. |
| **NearestLevel**{: #NearestLevel } | `1` | Reads the mipmap nearest in size to the size drawn. |
| **LinearLevels**{: #LinearLevels } | `2` | Reads the two mipmaps nearest in size, and blends the two results. |

Write a member with the name of the enumeration, as `SkMipmapMode.LinearLevels`.

## Used by

- [**SkSamplingOptions**](../SkSamplingOptions): [**Mipmap**](../SkSamplingOptions#mipmap) field, [**SetFilter**](../SkSamplingOptions#setfilter)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkSamplingOptions**](../SkSamplingOptions)
