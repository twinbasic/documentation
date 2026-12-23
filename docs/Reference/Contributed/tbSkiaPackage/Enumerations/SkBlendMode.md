---
title: SkBlendMode
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkBlendMode
attribution: skia
---

# SkBlendMode enumeration
{: .no_toc }

How the colour of a drawing, the *source*, is combined with the colour of the pixels below it, the *destination*, to give the new colour of the pixels.

* TOC
{:toc}

## Formulas

The formulas below give each component as a value from 0 to 1, with the colour components premultiplied by the alpha, as the pixels hold them. They use these names:

- *s* --- a component of the source; *sa* --- its alpha.
- *d* --- a component of the destination; *da* --- its alpha.
- *r* --- each component of the result, when red, green, blue and alpha are computed in the same way.
- *rc* --- the red, green and blue components of the result; *ra* --- its alpha.

## Members

The modes from **Clear** to **Screen** compute each component from the same component of the source and destination, with coefficients: these are the Porter-Duff modes. The modes from **Overlay** to **Multiply** compute each colour component separately too, by other formulas. The last four, **Hue** to **Luminosity**, work on the colour as a whole.

| Member | Value | Description |
|:-------|:------|:------------|
| **Clear**{: #Clear } | `0` | `r = 0`: transparent. |
| **Src**{: #Src } | `1` | `r = s`: the source replaces the destination. |
| **Dst**{: #Dst } | `2` | `r = d`: the destination is left as it is. |
| **SrcOver**{: #SrcOver } | `3` | `r = s + (1-sa)*d`: the source drawn over the destination. The mode of a new [**SkPaint**](../SkPaint). |
| **DstOver**{: #DstOver } | `4` | `r = d + (1-da)*s`: the destination drawn over the source. |
| **SrcIn**{: #SrcIn } | `5` | `r = s * da`: the source, where the destination is. |
| **DstIn**{: #DstIn } | `6` | `r = d * sa`: the destination, where the source is. |
| **SrcOut**{: #SrcOut } | `7` | `r = s * (1-da)`: the source, where the destination is not. |
| **DstOut**{: #DstOut } | `8` | `r = d * (1-sa)`: the destination, where the source is not. |
| **SrcATop**{: #SrcATop } | `9` | `r = s*da + d*(1-sa)`: the source over the destination, only where the destination is. |
| **DstATop**{: #DstATop } | `10` | `r = d*sa + s*(1-da)`: the destination over the source, only where the source is. |
| **XorMode**{: #XorMode } | `11` | `r = s*(1-da) + d*(1-sa)`: the source where the destination is not, and the destination where the source is not. Skia's name is **Xor**, which is a keyword of twinBASIC. |
| **Plus**{: #Plus } | `12` | `r = min(s + d, 1)`: the sum, at most 1. |
| **Modulate**{: #Modulate } | `13` | `r = s*d`: the product, alpha included. |
| **Screen**{: #Screen } | `14` | `r = s + d - s*d`. |
| **Overlay**{: #Overlay } | `15` | **Multiply** or **Screen**, depending on the destination. |
| **Darken**{: #Darken } | `16` | `rc = s + d - max(s*da, d*sa)`, `ra` as **SrcOver**: the darker of the two. |
| **Lighten**{: #Lighten } | `17` | `rc = s + d - min(s*da, d*sa)`, `ra` as **SrcOver**: the lighter of the two. |
| **ColorDodge**{: #ColorDodge } | `18` | Makes the destination lighter, to reflect the source. |
| **ColorBurn**{: #ColorBurn } | `19` | Makes the destination darker, to reflect the source. |
| **HardLight**{: #HardLight } | `20` | **Multiply** or **Screen**, depending on the source. |
| **SoftLight**{: #SoftLight } | `21` | Makes the destination lighter or darker, depending on the source. |
| **Difference**{: #Difference } | `22` | `rc = s + d - 2*(min(s*da, d*sa))`, `ra` as **SrcOver**: the difference between the two. |
| **Exclusion**{: #Exclusion } | `23` | `rc = s + d - 2*s*d`, `ra` as **SrcOver**. |
| **Multiply**{: #Multiply } | `24` | `r = s*(1-da) + d*(1-sa) + s*d`: the product, where both are; each alone where the other is not. |
| **Hue**{: #Hue } | `25` | The hue of the source, with the saturation and luminosity of the destination. |
| **Saturation**{: #Saturation } | `26` | The saturation of the source, with the hue and luminosity of the destination. |
| **Color**{: #Color } | `27` | The hue and saturation of the source, with the luminosity of the destination. |
| **Luminosity**{: #Luminosity } | `28` | The luminosity of the source, with the hue and saturation of the destination. |

![Each blend mode, labelled: an orange circle is drawn first, the destination, and a blue square over it with the mode, the source; a checkerboard shows where the result is transparent](../Images/Blend-Mode.png){:width="540" height="450"}

In each tile the circle and the square are drawn into a transparent layer, which is then drawn over the checkerboard: where the mode leaves the layer transparent, as **Clear** does, the checkerboard shows.

Write a member with the name of the enumeration, as `SkBlendMode.Multiply`: **Difference** is also a member of [**SkClipOp**](SkClipOp) and of [**SkPathOp**](SkPathOp), and **Color** is also the name of a field of [**SkPaint**](../SkPaint).

## Example

```tb check_build check_run
Dim px(0 To 0) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 4, 1, 1, 4
Dim canvas As SkCanvas
surface.GetCanvas canvas

canvas.Clear &HFF0000FF
canvas.DrawColor &H80FF0000, SkBlendMode.SrcOver
Debug.Print Hex$(px(0))    ' FF80007F

canvas.Clear &HFF0000FF
canvas.DrawColor &H80FF0000, SkBlendMode.Src
Debug.Print Hex$(px(0))    ' 80800000
```

**SrcOver** draws half-transparent red over opaque blue, which gives an opaque purple. **Src** replaces the blue with the half-transparent red, which the pixel holds premultiplied: an alpha of `&H80` and a red of `&H80`.

## Used by

- [**SkPaint**](../SkPaint): [**BlendMode**](../SkPaint#blendmode) field, [**SetBlendMode**](../SkPaint#setblendmode), [**GetBlendMode**](../SkPaint#getblendmode) -- how each drawing call with the paint is combined with the pixels
- [**SkCanvas**](../SkCanvas): [**DrawColor**](../SkCanvas#drawcolor), [**DrawVertices**](../SkCanvas#drawvertices), [**DrawColor4f**](../SkCanvas#drawcolor4f) -- for **DrawColor** and **DrawColor4f**, how a colour that fills the clip is combined with the pixels; for **DrawVertices**, how the colours of the corners are combined with the paint's colour or shader
- [**SkShader**](../SkShader): [**MakeBlend**](../SkShader#makeblend) -- how two shaders are combined
- [**SkColorFilter**](../SkColorFilter): [**MakeBlend**](../SkColorFilter#makeblend) -- how a colour and the drawing are combined
- [**SkImageFilter**](../SkImageFilter): [**MakeBlend**](../SkImageFilter#makeblend) -- how two filtered images are combined

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkPaint**](../SkPaint)
- [**SkCanvas**](../SkCanvas)
- [**SkClipOp**](SkClipOp)
- [**SkPathOp**](SkPathOp)
