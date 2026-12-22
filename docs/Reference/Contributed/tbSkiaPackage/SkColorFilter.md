---
title: SkColorFilter
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkColorFilter
attribution: skia
---

# SkColorFilter type
{: .no_toc }

An **SkColorFilter** changes colours, one at a time: each colour that a paint draws goes in, and the filter gives the colour that is drawn in its place. It can multiply and add to the red, green, blue and alpha, look each of them up in a table, or blend a fixed colour with them.

[**SetColorFilter**](SkPaint#setcolorfilter) gives a colour filter to an [**SkPaint**](SkPaint), which then changes the colours of everything it draws, its shader's included. [**MakeWithColorFilter**](SkShader#makewithcolorfilter) gives one to a shader alone, and [**MakeColorFilter**](SkImageFilter#makecolorfilter-makecolorfilterinput) of [**SkImageFilter**](SkImageFilter) applies one to the result of a drawing. [**FilterColor**](#filtercolor) gives the colour that the filter makes of one colour.

```tb check_build check_run
Dim m(0 To 19) As Single
m(0) = 0.2126: m(1) = 0.7152: m(2) = 0.0722
m(5) = 0.2126: m(6) = 0.7152: m(7) = 0.0722
m(10) = 0.2126: m(11) = 0.7152: m(12) = 0.0722
m(18) = 1
Dim gray As SkColorFilter
gray.MakeMatrix m
Debug.Print Hex$(gray.FilterColor(&HFF00FF00))    ' FFB6B6B6
```

The matrix gives each of the red, green and blue the brightness of the colour, so it makes colours grey. Green is the brightest of the three.

A new **SkColorFilter** holds no filter. Each **Make** method makes a filter in the variable, in place of the one it held. A filter cannot change once it is made: a copy made with [**CopyFrom**](#copyfrom) shares it, and so does a paint that it is given to. The [conventions](./#conventions) of the package say more.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the variable hold the filter of another, which the two then share.

Syntax: *filter*.**CopyFrom** *source*

*source*
: *required* The **SkColorFilter** to copy. One that holds no filter empties the variable.

### Dispose
{: .no_toc }

Releases the variable's filter, and leaves the variable empty. A paint, a shader or a copy that holds the same filter keeps it.

Syntax: *filter*.**Dispose**

### FilterColor
{: .no_toc }

Returns the colour that the filter makes of a colour. **Long**, `&HAARRGGBB`.

Syntax: *filter*.**FilterColor(** *color* **)** **As Long**

*color*
: *required* A **Long** colour, `&HAARRGGBB`.

A variable that holds no filter returns *color* as it is. A colour that is not opaque can come back with a red, green or blue one step from the value that the filter computes, since the filter works on premultiplied colours.

### Handle
{: .no_toc }

Returns the address of the filter's object of Skia, or `0` when the variable holds none. **LongPtr**. See [Handles](./#handles).

Syntax: *filter*.**Handle()** **As LongPtr**

### IsNull
{: .no_toc }

Returns **True** if the variable holds no filter. **Boolean**.

Syntax: *filter*.**IsNull()** **As Boolean**

### MakeBlend
{: .no_toc }

Makes a filter that blends a fixed colour with each colour, as a blend mode says. The fixed colour is the source, and the colour that goes into the filter is the destination: the result is the colour drawn if the fixed colour were drawn on it.

Syntax: *filter*.**MakeBlend** *color*, *mode*

*color*
: *required* A **Long** colour, `&HAARRGGBB`: the fixed colour.

*mode*
: *required* The [**SkBlendMode**](Enumerations/SkBlendMode) that combines the two. A value that is not one of its members raises run-time error 5.

```tb check_build check_run
Dim tint As SkColorFilter
tint.MakeBlend &HFF0000FF, SkBlendMode.SrcIn
Debug.Print Hex$(tint.FilterColor(&HFF123456))    ' FF0000FF
Debug.Print Hex$(tint.FilterColor(&H00123456))    ' 0
```

**SrcIn** keeps the fixed colour where the colour that goes in is opaque, and nothing where it is transparent: it draws a shape, or an image, in one colour.

### MakeCompose
{: .no_toc }

Makes a filter that applies one filter, then another to its result.

Syntax: *filter*.**MakeCompose** *outerEffect*, *innerEffect*

*outerEffect*
: *required* The **SkColorFilter** applied second, to the colours that *innerEffect* gives.

*innerEffect*
: *required* The **SkColorFilter** applied first.

The result is *outerEffect*(*innerEffect*(*color*)).

<!-- test: SkiaDifferenceTests.ColorFilter_ComposeWithEmptyOuter_IsTheInner, SkiaDifferenceTests.ColorFilter_ComposeWithEmptyInner_IsTheOuter -->
> [!NOTE] 0.0.2.0
> An *outerEffect* or *innerEffect* that holds no filter raises run-time error 5. Skia's **Compose** makes the other filter when one is missing.

```tb check_build check_run
Dim m(0 To 19) As Single
m(2) = 1: m(6) = 1: m(10) = 1: m(18) = 1
Dim swap As SkColorFilter
swap.MakeMatrix m
Dim addRed As SkColorFilter
addRed.MakeLighting &HFFFFFFFF, &H100000

Dim both As SkColorFilter
both.MakeCompose swap, addRed
Debug.Print Hex$(both.FilterColor(&HFF000000))    ' FF000010
```

The red that *addRed* adds is moved to blue by *swap*, which comes after it.

### MakeLighting
{: .no_toc }

Makes a filter that multiplies the red, green and blue of each colour by those of one colour, then adds those of a second colour. Each result is limited to the range from 0 to 255. The alpha of the colour is left as it is.

Syntax: *filter*.**MakeLighting** *mul*, *add*

*mul*
: *required* A **Long** colour, `&HAARRGGBB`: each of the filtered colour's red, green and blue is multiplied by this colour's, divided by 255. `&HFFFFFF` leaves the colour as it is. Its alpha is not used.

*add*
: *required* A **Long** colour, `&HAARRGGBB`: its red, green and blue are added. Its alpha is not used.

```tb check_build check_run
Dim light As SkColorFilter
light.MakeLighting &H808080, &H102030
Debug.Print Hex$(light.FilterColor(&HFFFFFFFF))    ' FF90A0B0
```

### MakeMatrix
{: .no_toc }

Makes a filter that computes each of the red, green, blue and alpha of the new colour from those of the old one, with a matrix of 4 rows and 5 columns.

Syntax: *filter*.**MakeMatrix** *values*

*values*
: *required* An array of 20 **Single**: the matrix, row by row. Another number of elements raises run-time error 5.

The colour is taken with each of its red, green, blue and alpha as a number from 0 to 1, not premultiplied. Each row of the matrix gives one of them in the new colour. With *R*, *G*, *B* and *A* for the old colour, and *v* for the array from its first element:

| New | Computed as |
|:----|:------------|
| red | *v*(0) &times; *R* + *v*(1) &times; *G* + *v*(2) &times; *B* + *v*(3) &times; *A* + *v*(4) |
| green | *v*(5) &times; *R* + *v*(6) &times; *G* + *v*(7) &times; *B* + *v*(8) &times; *A* + *v*(9) |
| blue | *v*(10) &times; *R* + *v*(11) &times; *G* + *v*(12) &times; *B* + *v*(13) &times; *A* + *v*(14) |
| alpha | *v*(15) &times; *R* + *v*(16) &times; *G* + *v*(17) &times; *B* + *v*(18) &times; *A* + *v*(19) |

The fifth value of each row is added to the result, in the same range from 0 to 1: `0.5` adds half of full brightness, `128` of 255. Each result is then limited to the range from 0 to 1.

The matrix that leaves every colour as it is has `1` at *v*(0), *v*(6), *v*(12) and *v*(18), and `0` elsewhere.

```tb check_build check_run
Dim m(0 To 19) As Single
m(0) = 2: m(6) = 1: m(12) = 1: m(18) = 1
m(4) = 0.25
Dim brighter As SkColorFilter
brighter.MakeMatrix m
Debug.Print Hex$(brighter.FilterColor(&HFF204060))    ' FF804060
```

The red is doubled and a quarter is added to it; green, blue and alpha are left as they are.

### MakeTable
{: .no_toc }

Makes a filter that looks up each of the red, green, blue and alpha of a colour in one table of 256 values, and puts the value it finds in its place.

Syntax: *filter*.**MakeTable** *values*

*values*
: *required* An array of 256 **Byte**. The element whose index is a value, from 0 to 255, is the value that replaces it. Another number of elements raises run-time error 5.

The table is copied into the filter, and is applied to colours that are not premultiplied. It applies to the alpha too: a table that turns 255 into 0 makes opaque colours transparent. [**MakeTableARGB**](#maketableargb) has a table for each of the four.

```tb check_build check_run
Dim t(0 To 255) As Byte, i As Long
For i = 0 To 255
    t(i) = (i \ 64) * 85
Next
Dim posterize As SkColorFilter
posterize.MakeTable t
Debug.Print Hex$(posterize.FilterColor(&HFF204060))    ' FF005555
```

The table leaves four levels of each of the red, green, blue and alpha: 0, 85, 170 and 255.

### MakeTableARGB
{: .no_toc }

Makes a filter that looks up each of the alpha, red, green and blue of a colour in a table of its own, of 256 values.

Syntax: *filter*.**MakeTableARGB** *a*, *r*, *g*, *b*

*a*, *r*, *g*, *b*
: *required* Four arrays of 256 **Byte**: the tables of the alpha, the red, the green and the blue. A table that holds its own offset at each element, 0 to 255, leaves its part of the colour as it is. A table of another number of elements raises run-time error 5.

The tables are copied into the filter, and are applied to colours that are not premultiplied.

```tb check_build check_run
Dim same(0 To 255) As Byte, invert(0 To 255) As Byte, i As Long
For i = 0 To 255
    same(i) = i
    invert(i) = 255 - i
Next
Dim filter As SkColorFilter
filter.MakeTableARGB same, invert, same, same
Debug.Print Hex$(filter.FilterColor(&HFF204060))    ' FFDF4060
```

Only the red is inverted.

## Example

The filter of a paint changes the colour that it draws: here the red and blue are swapped.

```tb check_build check_run
Dim px(0 To 0) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 4, 1, 1, 4
Dim canvas As SkCanvas
surface.GetCanvas canvas

Dim m(0 To 19) As Single
m(2) = 1: m(6) = 1: m(10) = 1: m(18) = 1
Dim swap As SkColorFilter
swap.MakeMatrix m

Dim paint As SkPaint
paint.Color = &HFFFF0000
paint.SetColorFilter swap
canvas.DrawPaint paint
Debug.Print Hex$(px(0))    ' FF0000FF
```

## See Also

- [SkPaint](SkPaint) type
- [SkShader](SkShader) type -- **MakeWithColorFilter**
- [SkImageFilter](SkImageFilter) type -- **MakeColorFilter**
- [SkBlendMode](Enumerations/SkBlendMode) enumeration
