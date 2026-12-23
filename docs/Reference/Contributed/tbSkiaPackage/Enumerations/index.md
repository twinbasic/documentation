---
title: Enumerations
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/
has_toc: false
nav_order: 97
---

# tbSkiaPackage Enumerations
{: .no_toc }

The public enumerations of the package, in groups by topic.

<!-- test: compile QualifiedFillIsAccepted, compile BareFillIsRefused -->
Several members have the same name in two enumerations, such as **Fill** in [**SkPaintStyle**](SkPaintStyle) and [**SkScaleToFit**](SkScaleToFit). A member is written with the name of its enumeration, as `SkPaintStyle.Fill`: the compiler refuses a bare `Fill`.
<!-- /test -->

## Painting

- [SkBlendMode](SkBlendMode) -- how the colour of a drawing is combined with the pixels below it
- [SkPaintStyle](SkPaintStyle) -- whether a shape is filled, stroked, or both
- [SkStrokeCap](SkStrokeCap) -- the shape of the ends of a stroke
- [SkStrokeJoin](SkStrokeJoin) -- the shape of the corners of a stroke
- [SkTileMode](SkTileMode) -- what a shader or a filter draws outside its image or gradient
- [SkBlurStyle](SkBlurStyle) -- which side of an edge a blur mask filter blurs

## Drawing

- [SkClipOp](SkClipOp) -- how a new clip is combined with the clip before it
- [SkPointMode](SkPointMode) -- how **DrawPoints** draws its points
- [SkSrcRectConstraint](SkSrcRectConstraint) -- whether sampling an image may read outside its source rectangle
- [SkVertexMode](SkVertexMode) -- how the vertices of an **SkVertices** form triangles
- [SkFilterMode](SkFilterMode) -- how pixels are read between the pixels of an image
- [SkMipmapMode](SkMipmapMode) -- whether smaller copies of an image are used when it is drawn smaller

## Paths and geometry

- [SkPathVerb](SkPathVerb) -- the kinds of segment of a path
- [SkPathFillType](SkPathFillType) -- which areas of a path are inside it
- [SkPathDirection](SkPathDirection) -- the direction in which a closed shape is added to a path
- [SkPathAddMode](SkPathAddMode) -- how one path is added to another
- [SkPathOp](SkPathOp) -- how two paths are combined into one
- [SkRRectCorner](SkRRectCorner) -- the corners of a rounded rectangle
- [SkScaleToFit](SkScaleToFit) -- how a rectangle is fitted into another by a matrix

## Pixels and images

- [SkColorType](SkColorType) -- how the colour of a pixel is stored
- [SkAlphaType](SkAlphaType) -- how the alpha of a pixel is stored
- [SkEncodedImageFormat](SkEncodedImageFormat) -- the file format of an encoded image
- [SkEncodedOrigin](SkEncodedOrigin) -- how an encoded image is turned or flipped for display
- [SkPixelGeometry](SkPixelGeometry) -- the order of the red, green and blue parts of the pixels of a screen

## Text

- [SkFontSlant](SkFontSlant) -- upright, italic or oblique
- [SkFontEdging](SkFontEdging) -- how the edges of glyphs are drawn
- [SkFontHinting](SkFontHinting) -- how much glyph outlines are fitted to the pixel grid
- [SkTextRasterMode](SkTextRasterMode) -- how the last text drawn on a surface was drawn
- [SkTextDirection](SkTextDirection) -- left to right or right to left
- [SkTextAlign](SkTextAlign) -- how the lines of a paragraph are aligned
- [SkTextDecoration](SkTextDecoration) -- lines drawn under or through text
- [SkAffinity](SkAffinity) -- which side of a position in a paragraph a caret belongs to
