---
title: SkHelper
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkHelper
---

# SkHelper module
{: .no_toc }

The **SkHelper** module holds [**SkPresent**](#skpresent), which copies the pixels of an [**SkSurface**](SkSurface) to a Windows device context: the **hDC** of a form, of a picture box, or of any window or bitmap that a program draws on with GDI.

```tb check_build
Sub PaintBox(ByVal hDC As LongPtr)
    Dim surface As SkSurface
    surface.MakeRasterN32Premul 200, 100
    Dim canvas As SkCanvas
    surface.GetCanvas canvas
    canvas.Clear &HFFFFFFFF
    Dim paint As SkPaint
    paint.AntiAlias = True
    paint.Color = &HFF2060C0
    Dim r As SkRect
    r.SetLTRB 20, 20, 180, 80
    canvas.DrawRect r, paint
    SkPresent surface, hDC, 10, 10
End Sub
```

A form calls it from its **Paint** event, with its own **hDC**. The surface's top-left pixel is drawn at 10, 10 of the device context.

* TOC
{:toc}

## Procedures

### SkPresent
{: .no_toc }

Copies every pixel of a surface to a device context, one pixel to one pixel, with its top-left corner at a point of the device context.

Syntax: **SkPresent** *surface*, *hDC* [ **,** *x* ] [ **,** *y* ]

*surface*
: *required* The [**SkSurface**](SkSurface) whose pixels are copied.

*hDC*
: *required* A **LongPtr**: the handle of the device context to draw on.

*x*
: *optional* A **Long**: the horizontal position, in the pixels of the device context, of the surface's left edge. `0` if omitted.

*y*
: *optional* A **Long**: the vertical position of the surface's top edge. `0` if omitted.

The pixels replace those of the device context: they are not blended with them, and their alpha is not used. A surface whose pixels are not opaque shows the premultiplied colours, which are darker than the colours that drew them.

A surface whose pixels cannot be read, such as an **SkSurface** that holds no surface, draws nothing and raises no error. The rows of the surface must be packed, 4 bytes a pixel with nothing between them, as they are in a surface made by [**MakeRasterN32Premul**](SkSurface#makerastern32premul) without *rowBytes*, or by [**WrapPixels**](SkSurface#wrappixels) with a *rowBytes* of 4 times the width. A surface whose rows are longer raises run-time error 5, whose **Source** is `"SkPresent"`, not `"Skia"`.

## See Also

- [SkSurface](SkSurface) type
- [SkCanvas](SkCanvas) type
