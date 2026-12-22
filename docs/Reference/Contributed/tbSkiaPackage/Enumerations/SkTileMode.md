---
title: SkTileMode
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkTileMode
attribution: skia
---

# SkTileMode enumeration
{: .no_toc }

What a shader or a blur draws outside its own area: outside the two ends of a gradient, outside the bounds of an image, or past the edges of the image that a blur reads.

| Member | Value | Description |
|:-------|:------|:------------|
| **Clamp**{: #Clamp } | `0` | Extends the colour at the edge. Outside a gradient, the colour of its nearest end. |
| **Repeat**{: #Repeat } | `1` | Repeats the gradient or the image across and down. |
| **Mirror**{: #Mirror } | `2` | Repeats the gradient or the image, every second copy reversed, so that copies side by side meet at the same colour. |
| **Decal**{: #Decal } | `3` | Draws only within the gradient or the image, and transparent black everywhere else. |

```tb check_build check_run
Dim px(0 To 7) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 32, 8, 1, 32
Dim canvas As SkCanvas
surface.GetCanvas canvas

Dim src As SkSurface
src.MakeRasterN32Premul 2, 1
Dim srcCanvas As SkCanvas
src.GetCanvas srcCanvas
srcCanvas.Clear &HFFFF0000
Dim blue As SkPaint
blue.Color = &HFF0000FF
Dim r As SkRect
r.SetLTRB 1, 0, 2, 1
srcCanvas.DrawRect r, blue
Dim image As SkImage
src.MakeImageSnapshot image

Dim sampling As SkSamplingOptions
Dim shader As SkShader
Dim paint As SkPaint
Dim mode As SkTileMode, i As Long, s As String
For mode = SkTileMode.Clamp To SkTileMode.Decal
    image.MakeShader shader, mode, mode, sampling
    paint.SetShader shader
    canvas.Clear &HFFFFFFFF
    canvas.DrawPaint paint
    s = ""
    For i = 0 To 7
        s = s & IIf(px(i) = &HFFFF0000, "R", IIf(px(i) = &HFF0000FF, "B", "."))
    Next
    Debug.Print s
Next
' Output:
' RBBBBBBB
' RBRBRBRB
' RBBRRBBR
' RB......
```

The image is two pixels wide, red and blue. **Decal** leaves the white background where the image is not.

## Used by

- the [gradients](../SkShader#gradients) of [**SkShader**](../SkShader), for the colours before the start and after the end of the gradient
- [**MakeShader**](../SkImage#makeshader) and [**MakeShaderLocal**](../SkImage#makeshaderlocal) of [**SkImage**](../SkImage), once across and once down
- [**MakeBlurTile**](../SkImageFilter#makeblurtile-makeblurtileinput) of [**SkImageFilter**](../SkImageFilter), for the pixels past the edges of the image that the blur reads

Write a member with the name of the enumeration, as `SkTileMode.Repeat`.
