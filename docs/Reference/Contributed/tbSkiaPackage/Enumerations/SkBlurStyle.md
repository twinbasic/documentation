---
title: SkBlurStyle
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkBlurStyle
attribution: skia
---

# SkBlurStyle enumeration
{: .no_toc }

Where the blur of an [**SkMaskFilter**](../SkMaskFilter) is drawn: inside the shape, outside it, or both. It is the *style* argument of [**MakeBlur**](../SkMaskFilter#makeblur).

| Member | Value | Description |
|:-------|:------|:------------|
| **Normal**{: #Normal } | `0` | Blurred inside and outside the edge. |
| **Solid**{: #Solid } | `1` | Solid inside the shape, blurred outside it. |
| **Outer**{: #Outer } | `2` | Nothing inside the shape, blurred outside it. |
| **Inner**{: #Inner } | `3` | Blurred inside the shape, nothing outside it. |

![A rounded square drawn with a blur of each style: Normal blurs inside and outside the edge, Solid keeps the inside solid and blurs outside, Outer draws only the blur outside, and Inner only the blur inside](../Images/Blur-Style.png){:width="400" height="110"}

Write a member with the name of the enumeration, as `SkBlurStyle.Normal`.

## Example

```tb check_build check_run
Dim px(0 To 255) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 1024, 16, 16, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
Dim r As SkRect
r.SetLTRB 4, 4, 12, 12
Dim blur As SkMaskFilter
Dim paint As SkPaint
paint.Color = &HFF000000

Dim style As SkBlurStyle, i As Long, s As String
For style = SkBlurStyle.Normal To SkBlurStyle.Inner
    blur.MakeBlur style, 1
    paint.SetMaskFilter blur
    canvas.Clear &HFFFFFFFF
    canvas.DrawRect r, paint
    s = ""
    For i = 0 To 15
        s = s & Hex$(px(8 * 16 + i) And &HFF&) & " "
    Next
    Debug.Print s
Next
' Output:
' FF FF FF AA 55 0 0 0 0 0 0 55 AA FF FF FF
' FF FF FF AA 0 0 0 0 0 0 0 0 AA FF FF FF
' FF FF FF AA FF FF FF FF FF FF FF FF AA FF FF FF
' FF FF FF FF 55 0 0 0 0 0 0 55 FF FF FF FF
```

Each line is the blue of the pixels across the middle of a black square from 4 to 12, drawn on white with each style in turn: 255 is white, and 0 black.

## Used by

- [**SkMaskFilter**](../SkMaskFilter): [**MakeBlur**](../SkMaskFilter#makeblur)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkMaskFilter**](../SkMaskFilter)
