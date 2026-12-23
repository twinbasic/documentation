---
title: SkPathEffect
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkPathEffect
attribution: skia
---

# SkPathEffect type
{: .no_toc }

An **SkPathEffect** changes the outline of a shape before it is filled or stroked: it cuts a line into dashes or dots, rounds the corners of a shape, keeps a part of its length, or moves its outline at random.

[**SetPathEffect**](SkPaint#setpatheffect) gives a path effect to an [**SkPaint**](SkPaint). It changes every shape the paint draws: lines, rectangles, circles and paths alike.

![One zigzag path, stroked without an effect and with each of MakeDash, MakeDots, MakeCorner, MakeDiscrete and MakeTrim](Images/Path-Effect.png){:width="600" height="110"}

The dots are drawn with a **Round** [**StrokeCap**](SkPaint#strokecap), the trimmed path keeps the part from 0.2 to 0.8 of its length, and the discrete one moves its outline by up to 3 every 6 along it.

```tb check_build check_run
Dim px(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 64, 16, 1, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim intervals(0 To 1) As Single
intervals(0) = 4
intervals(1) = 4
Dim dashes As SkPathEffect
dashes.MakeDash intervals

Dim paint As SkPaint
paint.Color = &HFF000000
paint.StrokeWidth = 1
paint.SetPathEffect dashes
canvas.DrawLine 0, 0.5, 16, 0.5, paint

Dim i As Long, s As String
For i = 0 To 15
    s = s & IIf(px(i) = &HFF000000, "#", ".")
Next
Debug.Print s    ' ####....####....
```

The line is drawn as dashes 4 pixels long, with gaps of 4 between them.

A new **SkPathEffect** holds no effect. Each **Make** method makes an effect in the variable, in place of the one it held. An effect cannot change once it is made: a copy made with [**CopyFrom**](#copyfrom) shares it, and so does a paint that it is given to. The [conventions](./#conventions) of the package say more.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the variable hold the effect of another, which the two then share.

Syntax: *effect*.**CopyFrom** *source*

*source*
: *required* The **SkPathEffect** to copy. One that holds no effect empties the variable.

### Dispose
{: .no_toc }

Releases the variable's effect, and leaves the variable empty. A paint or a copy that holds the same effect keeps it.

Syntax: *effect*.**Dispose**

### Handle
{: .no_toc }

Returns the address of the effect's object of Skia, or `0` when the variable holds none. **LongPtr**. See [Handles](./#handles).

Syntax: *effect*.**Handle()** **As LongPtr**

### IsNull
{: .no_toc }

Returns **True** if the variable holds no effect. **Boolean**.

Syntax: *effect*.**IsNull()** **As Boolean**

### MakeCompose
{: .no_toc }

Makes an effect that applies one effect to the outline, then another to the result.

Syntax: *effect*.**MakeCompose** *outerEffect*, *innerEffect*

*outerEffect*
: *required* The **SkPathEffect** applied second, to the outline that *innerEffect* gives.

*innerEffect*
: *required* The **SkPathEffect** applied first.

The result is *outerEffect*(*innerEffect*(*path*)).

<!-- test: SkiaDifferenceTests.PathEffect_ComposeWithEmptyOuter_IsTheInner -->
> [!NOTE] 0.0.2.0
> An *outerEffect* or *innerEffect* that holds no effect raises run-time error 5. Skia's **MakeCompose** makes the other effect when one is missing.

```tb check_build check_run
Dim px(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 64, 16, 1, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim intervals(0 To 1) As Single
intervals(0) = 4
intervals(1) = 4
Dim dashes As SkPathEffect, firstHalf As SkPathEffect, both As SkPathEffect
dashes.MakeDash intervals
firstHalf.MakeTrim 0, 0.5
both.MakeCompose firstHalf, dashes

Dim paint As SkPaint
paint.Color = &HFF000000
paint.SetPathEffect both
canvas.DrawLine 0, 0.5, 16, 0.5, paint

Dim i As Long, s As String
For i = 0 To 15
    s = s & IIf(px(i) = &HFF000000, "#", ".")
Next
Debug.Print s    ' ####............
```

The line is cut into dashes first, and the trim then keeps half the length of the dashes: the first of the two.

### MakeCorner
{: .no_toc }

Makes an effect that rounds each sharp corner of the outline with an arc.

Syntax: *effect*.**MakeCorner** *radius*

*radius*
: *required* A **Single**: how far from each corner the rounding starts. A radius of 0 or less raises run-time error 5.

```tb check_build check_run
Dim px(0 To 63) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 256, 8, 8, 32
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim corners As SkPathEffect
corners.MakeCorner 3
Dim paint As SkPaint
paint.Color = &HFF000000
paint.SetPathEffect corners
Dim r As SkRect
r.SetLTRB 0, 0, 8, 8
canvas.DrawRect r, paint

Debug.Print Hex$(px(0))     ' FFFFFFFF
Debug.Print Hex$(px(1))     ' FF000000
Debug.Print Hex$(px(63))    ' FFFFFFFF
```

### MakeDash
{: .no_toc }

Makes an effect that cuts the outline into dashes, so that a stroke is drawn as a dashed line.

Syntax: *effect*.**MakeDash** *intervals* [, *phase* ]

*intervals*
: *required* An array of **Single**, of an even number of elements, at least two: the lengths of the dashes and of the gaps between them, in turn. The first element is the length of a dash, the second of the gap after it, and so on; the pattern then starts again. An odd number of elements, a length below 0, or lengths that add up to 0 raise run-time error 5.

*phase*
: *optional* A **Single**: how far into the pattern the outline starts. `0` if omitted. With *intervals* of 4 and 4, a *phase* of 2 starts the outline halfway along the first dash.

The array is copied into the effect. A dash of length 0 is drawn as a dot, if the paint's [**StrokeCap**](SkPaint#strokecap) is **Round** or **Square**: [**MakeDots**](#makedots) makes such an effect. The dashes apply to strokes: a filled shape is drawn whole.

### MakeDiscrete
{: .no_toc }

Makes an effect that cuts the outline into segments, and moves the ends of each segment at random away from the outline: a rough, hand-drawn line.

Syntax: *effect*.**MakeDiscrete** *segmentLength*, *deviation* [, *seed* ]

*segmentLength*
: *required* A **Single**: the length of each segment. A length of 0 or less raises run-time error 5.

*deviation*
: *required* A **Single**: the greatest distance that an end of a segment is moved.

*seed*
: *optional* A **Long** that changes the random numbers. `0` if omitted. The same *seed* moves the segments the same way each time a shape is drawn; another value gives other segments.

The effect applies to filled shapes as well as to strokes.

### MakeDots
{: .no_toc }

Makes an effect that draws a stroke as a row of dots: dashes of length 0, *spacing* apart.

Syntax: *effect*.**MakeDots** *spacing* [, *phase* ]

*spacing*
: *required* A **Single**: the distance from one dot to the next. A spacing of 0 or less raises run-time error 5.

*phase*
: *optional* A **Single**: how far into the first space the outline starts. `0` if omitted.

A dash of length 0 shows only with a [**StrokeCap**](SkPaint#strokecap) of **Round**, which draws round dots, or **Square**, which draws square ones. With the default **Butt**, nothing is drawn. **MakeDots** is [**MakeDash**](#makedash) with *intervals* of 0 and *spacing*.

```tb check_build check_run
Dim px(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 64, 16, 1, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim dots As SkPathEffect
dots.MakeDots 4
Dim paint As SkPaint
paint.Color = &HFF000000
paint.StrokeWidth = 2
paint.StrokeCap = SkStrokeCap.Round
paint.SetPathEffect dots
canvas.DrawLine 0, 0.5, 16, 0.5, paint

Dim i As Long, s As String
For i = 0 To 15
    s = s & IIf(px(i) = &HFF000000, "#", ".")
Next
Debug.Print s    ' #..##..##..##..#
```

### MakeSum
{: .no_toc }

Makes an effect that applies two effects to the same outline, and draws both results.

Syntax: *effect*.**MakeSum** *firstEffect*, *secondEffect*

*firstEffect*, *secondEffect*
: *required* The two **SkPathEffect** values.

The result is *firstEffect*(*path*) and *secondEffect*(*path*), drawn together.

<!-- test: SkiaDifferenceTests.PathEffect_SumWithEmptyFirst_IsTheSecond -->
> [!NOTE] 0.0.2.0
> An effect that holds no effect raises run-time error 5. Skia's **MakeSum** makes the other effect when one is missing.

```tb check_build check_run
Dim px(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 64, 16, 1, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim head As SkPathEffect, tail As SkPathEffect, ends As SkPathEffect
head.MakeTrim 0, 0.25
tail.MakeTrim 0.75, 1
ends.MakeSum head, tail

Dim paint As SkPaint
paint.Color = &HFF000000
paint.SetPathEffect ends
canvas.DrawLine 0, 0.5, 16, 0.5, paint

Dim i As Long, s As String
For i = 0 To 15
    s = s & IIf(px(i) = &HFF000000, "#", ".")
Next
Debug.Print s    ' ####........####
```

### MakeTrim
{: .no_toc }

Makes an effect that keeps a part of the outline, between two fractions of its length, and leaves out the rest.

Syntax: *effect*.**MakeTrim** *startT*, *stopT* [, *inverted* ]

*startT*
: *required* A **Single** from 0 to 1: where the part starts, as a fraction of the length of the outline.

*stopT*
: *required* A **Single** from 0 to 1: where the part ends.

<!-- test: SkiaDifferenceTests.PathEffect_TrimStopBeforeStart_IsMade -->
> [!NOTE] 0.0.2.0
> A *stopT* smaller than *startT* raises run-time error 5, whether or not *inverted* is **True**. Skia refuses it only when *inverted* is **True**.

*inverted*
: *optional* A **Boolean**. **True** keeps the rest of the outline instead: from 0 to *startT*, and from *stopT* to 1. **False** if omitted.

The fractions are of the whole outline: a path of several contours is trimmed as if they were one. `MakeTrim 0.5, 1` keeps the second half of the outline.

```tb check_build check_run
Dim px(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 64, 16, 1, 64
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF

Dim gap As SkPathEffect
gap.MakeTrim 0.25, 0.5, True
Dim paint As SkPaint
paint.Color = &HFF000000
paint.SetPathEffect gap
canvas.DrawLine 0, 0.5, 16, 0.5, paint

Dim i As Long, s As String
For i = 0 To 15
    s = s & IIf(px(i) = &HFF000000, "#", ".")
Next
Debug.Print s    ' ####....########
```

## See Also

- [SkPaint](SkPaint) type
- [SkPath](SkPath) type
- [SkStrokeCap](Enumerations/SkStrokeCap) enumeration
