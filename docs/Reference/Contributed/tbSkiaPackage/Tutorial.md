---
title: "Tutorial: Drawing a Card"
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Tutorial
---

# Tutorial: Drawing a Card
{: .no_toc }

This tutorial draws a picture with **tbSkiaPackage**, one step at a time, and saves it as a PNG file: a card with a gradient, a star and two lines of text.

![A card with rounded corners and a gradient from blue to purple, with a yellow star outlined in white on the left, and the text "Hello, Skia" above "drawn with tbSkiaPackage" on the right](Images/Tutorial-Card.png){:width="320" height="180"}

Each step adds code to the end of the step before it. The steps together are one procedure, which the [last section](#the-whole-program) shows whole.

* TOC
{:toc}

## Setting up the project

1. Start a new **Standard EXE** project in twinBASIC BETA 1064 or newer.
2. Add the package to the project: open **Project Settings**, select **Library References**, then the **Available Packages** tab, tick **tbSkiaPackage**, and press **Apply Changes**. [Importing a package from TWINSERV](../../../../Features/Packages/Importing-TWINSERV) shows the dialog.
3. Set the [build configuration](../../../IDE/Reference/Toolbar#build-configuration) box on the toolbar to **win64**. The package builds for 64-bit Windows only: with **win32**, the project stops at an `#Error` in the package.

The code of each step goes into one procedure, for example the **Main** of a module that the project starts with.

## The surface and its canvas

An [**SkSurface**](SkSurface) holds the pixels of the picture, and its [**SkCanvas**](SkCanvas) draws on them. [**MakeRasterN32Premul**](SkSurface#makerastern32premul) gives the surface pixels of its own: 320 across and 180 down.

```tb check_build check_run concat_group=card
Dim surface As SkSurface
surface.MakeRasterN32Premul 320, 180
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &H00000000
```

[**Clear**](SkCanvas#clear) sets every pixel to a colour. A colour is a **Long** written `&HAARRGGBB`, and an alpha of `00` is transparent: the corners outside the card stay transparent in the PNG file.

Coordinates are **Single** values, with 0, 0 at the top-left corner and *y* growing downwards.

## A gradient background

A paint says how a shape is drawn. Its [**Color**](SkPaint#color) fills a shape with one colour; a [**shader**](SkShader) gives a colour to each pixel instead. [**MakeLinear**](SkShader#makelinear-makelinearstops-makelinearstopslocal) makes a gradient along the line from one point to another, here from the card's top-left corner to its bottom-right one.

```tb check_build check_run concat_group=card

Dim card As SkRect
card.SetLTRB 10, 10, 310, 170

Dim p0 As SkPoint, p1 As SkPoint
p0.SetXY 10, 10
p1.SetXY 310, 170
Dim colors(0 To 1) As Long
colors(0) = &HFF2F6FD0
colors(1) = &HFF7A3FC4
Dim background As SkShader
background.MakeLinear p0, p1, colors

Dim paint As SkPaint
paint.AntiAlias = True
paint.SetShader background
canvas.DrawRoundRect card, 16, 16, paint
```

[**AntiAlias**](SkPaint#antialias) blends the edge pixels with what is below them, so that the rounded corners are smooth. Without it each pixel is either drawn or not, and the corners show steps.

## A star

An [**SkPath**](SkPath) is a shape made of lines and curves. [**MoveTo**](SkPath#moveto) starts a contour, [**LineTo**](SkPath#lineto) adds a line, and [**Close**](SkPath#close) joins its end to its start. The five points of the star are 144 degrees apart on a circle, so each line skips a point.

```tb check_build check_run concat_group=card

Dim star As SkPath
Dim i As Long, a As Double
For i = 0 To 4
    a = (-90 + i * 144) * 3.14159265358979 / 180
    If i = 0 Then
        star.MoveTo 70 + 38 * Cos(a), 92 + 38 * Sin(a)
    Else
        star.LineTo 70 + 38 * Cos(a), 92 + 38 * Sin(a)
    End If
Next
star.Close

Dim fill As SkPaint
fill.AntiAlias = True
fill.Color = &HFFF2C14E
canvas.DrawPath star, fill

Dim outline As SkPaint
outline.AntiAlias = True
outline.Color = &HFFFFFFFF
outline.Style = SkPaintStyle.Stroke
outline.StrokeWidth = 3
outline.StrokeJoin = SkStrokeJoin.Round
canvas.DrawPath star, outline
```

The path is drawn twice, with two paints: one fills it, and one with the [**Style**](SkPaint#style) **Stroke** draws its outline. [**StrokeJoin**](SkPaint#strokejoin) **Round** rounds the points of the outline.

The lines of the star cross, and the pentagon in its middle is inside it twice. The path's [fill type](Enumerations/SkPathFillType), **Winding** in a new path, fills it all the same.

## Text

An [**SkTypeface**](SkTypeface) is a font installed in Windows, found by its family name and weight, and an [**SkFont**](SkFont) is a typeface at a size. [**DrawString**](SkCanvas#drawstring) draws a line of text, its *x* and *y* at the start of the baseline.

```tb check_build check_run concat_group=card

Dim face As SkTypeface
face.MakeFromName "Segoe UI", 700
Dim font As SkFont
font.SetTypeface face
font.SetSize 30

Dim ink As SkPaint
ink.AntiAlias = True
ink.Color = &HFFFFFFFF
canvas.DrawString "Hello, Skia", 128, 94, font, ink

font.SetSize 14
ink.Alpha = 210
canvas.DrawString "drawn with tbSkiaPackage", 130, 118, font, ink
```

A weight of 700 is bold. The second line is smaller, and a little transparent: [**Alpha**](SkPaint#alpha) changes the alpha of the paint's colour alone.

## Saving the PNG file

[**MakeImageSnapshot**](SkSurface#makeimagesnapshot) copies the pixels of the surface into an [**SkImage**](SkImage). [**SkPngEncoder**](SkPngEncoder) encodes the image into an [**SkData**](SkData), the bytes of a PNG file, and [**SaveToFile**](SkData#savetofile) writes them.

```tb check_build check_run concat_group=card

Dim image As SkImage
surface.MakeImageSnapshot image
Dim png As SkData
SkPngEncoder.Encode image, png
png.SaveToFile Environ$("TEMP") & "\card.png"
Debug.Print image.Width() & " x " & image.Height()    ' 320 x 180
```

The file is `card.png` in the folder of temporary files. [**SkJpegEncoder**](SkJpegEncoder) writes a JPEG file in the same way.

## The whole program

The steps together, as the **Main** of a module:

```tb check_build
Module Card

    Public Sub Main()
        Dim surface As SkSurface
        surface.MakeRasterN32Premul 320, 180
        Dim canvas As SkCanvas
        surface.GetCanvas canvas
        canvas.Clear &H00000000

        Dim card As SkRect
        card.SetLTRB 10, 10, 310, 170
        Dim p0 As SkPoint, p1 As SkPoint
        p0.SetXY 10, 10
        p1.SetXY 310, 170
        Dim colors(0 To 1) As Long
        colors(0) = &HFF2F6FD0
        colors(1) = &HFF7A3FC4
        Dim background As SkShader
        background.MakeLinear p0, p1, colors
        Dim paint As SkPaint
        paint.AntiAlias = True
        paint.SetShader background
        canvas.DrawRoundRect card, 16, 16, paint

        Dim star As SkPath
        Dim i As Long, a As Double
        For i = 0 To 4
            a = (-90 + i * 144) * 3.14159265358979 / 180
            If i = 0 Then
                star.MoveTo 70 + 38 * Cos(a), 92 + 38 * Sin(a)
            Else
                star.LineTo 70 + 38 * Cos(a), 92 + 38 * Sin(a)
            End If
        Next
        star.Close
        Dim fill As SkPaint
        fill.AntiAlias = True
        fill.Color = &HFFF2C14E
        canvas.DrawPath star, fill
        Dim outline As SkPaint
        outline.AntiAlias = True
        outline.Color = &HFFFFFFFF
        outline.Style = SkPaintStyle.Stroke
        outline.StrokeWidth = 3
        outline.StrokeJoin = SkStrokeJoin.Round
        canvas.DrawPath star, outline

        Dim face As SkTypeface
        face.MakeFromName "Segoe UI", 700
        Dim font As SkFont
        font.SetTypeface face
        font.SetSize 30
        Dim ink As SkPaint
        ink.AntiAlias = True
        ink.Color = &HFFFFFFFF
        canvas.DrawString "Hello, Skia", 128, 94, font, ink
        font.SetSize 14
        ink.Alpha = 210
        canvas.DrawString "drawn with tbSkiaPackage", 130, 118, font, ink

        Dim image As SkImage
        surface.MakeImageSnapshot image
        Dim png As SkData
        SkPngEncoder.Encode image, png
        png.SaveToFile Environ$("TEMP") & "\card.png"
    End Sub

End Module
```

## Showing the card in a form

To show the card in a window instead of saving it, draw it into a surface the size of a form, and copy the surface to the form with [**SkPresent**](SkHelper#skpresent). The form calls it from its **Paint** event:

```tb check_build
Sub PresentCard(ByVal hDC As LongPtr, ByVal width As Long, ByVal height As Long)
    Dim surface As SkSurface
    surface.MakeRasterN32Premul width, height
    Dim canvas As SkCanvas
    surface.GetCanvas canvas
    canvas.Clear &HFFFFFFFF
    ' ... the drawing of the steps above ...
    SkPresent surface, hDC
End Sub
```

The form passes its own **hDC**, and its inside width and height in pixels. With **Clear** &HFFFFFFFF, the corners outside the card are white, since a form has no transparent pixels.

## What to watch for

Three things of the package and of twinBASIC BETA 1064 matter in a program larger than this one. The landing page says more about each:

- **Give one path the contents of another with [CopyFrom](SkPath#copyfrom).** `b = a` of a path with points never returns.
- **Pass the package's types ByRef**, as the package's own methods take them. A **ByVal** argument shares the native object with the caller's variable.
- **Do not call a method of an element of an array of the package's types**, such as `pts(0).SetXY 1, 2`: set the element's fields instead, as in `pts(0).X = 1`. The elements of such an array also start with all their fields zero, not with the type's defaults.

## See Also

- [tbSkiaPackage Package](.) -- the types of the package, and its conventions
- [SkCanvas](SkCanvas) -- every drawing method, with pictures of the shapes, the matrix and the clip
- [SkPaint](SkPaint) -- the fields of a paint, with pictures of the styles, caps and joins
