---
title: SkFilterMode
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkFilterMode
attribution: skia
---

# SkFilterMode enumeration
{: .no_toc }

How the colour at a point of an image is read when the point does not fall on the centre of a pixel, as when the image is drawn larger, smaller or turned. It is the type of the [**Filter**](../SkSamplingOptions#filter) field of an [**SkSamplingOptions**](../SkSamplingOptions).

| Member | Value | Description |
|:-------|:------|:------------|
| **Nearest**{: #Nearest } | `0` | Takes the colour of the nearest pixel. The colours stay exact, and an image drawn larger shows its pixels as squares. |
| **Linear**{: #Linear } | `1` | Blends the four nearest pixels, weighted by how near each is. |

Write a member with the name of the enumeration, as `SkFilterMode.Linear`.

## Used by

- [**SkSamplingOptions**](../SkSamplingOptions): [**Filter**](../SkSamplingOptions#filter) field, [**SetFilter**](../SkSamplingOptions#setfilter)
- [**SkImageFilter**](../SkImageFilter): [**MakeMatrixTransform**](../SkImageFilter#makematrixtransform-makematrixtransforminput), [**MakeMatrixTransformInput**](../SkImageFilter#makematrixtransform-makematrixtransforminput), where **Linear** is the default
- [**SkCanvas**](../SkCanvas): [**DrawImageNine**](../SkCanvas#drawimagenine)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkSamplingOptions**](../SkSamplingOptions)
