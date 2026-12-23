---
title: SkVertices
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkVertices
attribution: skia
---

# SkVertices type
{: .no_toc }

An **SkVertices** is a mesh of triangles: the positions of their corners, and for each corner, optionally, a colour and a point of a texture. [**DrawVertices**](SkCanvas#drawvertices) of an [**SkCanvas**](SkCanvas) draws it.

The colour of each pixel of a triangle is mixed from the colours of its three corners, by how near the pixel is to each corner. A texture is the shader of the paint: each corner's texture point says which point of the shader is drawn at that corner.

```tb check_build check_run
Dim positions(0 To 2) As SkPoint
positions(0).X = 0: positions(0).Y = 0
positions(1).X = 8: positions(1).Y = 0
positions(2).X = 0: positions(2).Y = 8
Dim colors(0 To 2) As Long
colors(0) = &HFFFF0000: colors(1) = &HFFFF0000: colors(2) = &HFFFF0000

Dim mesh As SkVertices
mesh.MakeCopyColors SkVertexMode.Triangles, positions, colors

Dim px(0 To 63) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 256, 8, 8, 32
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF
Dim paint As SkPaint
canvas.DrawVertices mesh, SkBlendMode.Dst, paint

Debug.Print Hex$(px(1 * 8 + 1))    ' FFFF0000
Debug.Print Hex$(px(7 * 8 + 7))    ' FFFFFFFF
```

The triangle covers the top-left half of the surface. **SkBlendMode.Dst** draws the colours of the corners as they are; another mode combines them with the paint's colour.

An **SkVertices** cannot change once it is made: each **MakeCopy** method makes a new mesh in the variable, from copies of the arrays it is given. A copy made with [**CopyFrom**](#copyfrom) shares the mesh with the variable it was copied from. The [conventions](./#conventions) of the package say more.

* TOC
{:toc}

## The arrays

Every **MakeCopy** method takes the arrays below. Each array may have any lower bound. A dynamic array that was never dimensioned raises run-time error 9.

- *positions* --- an array of [**SkPoint**](SkPoint), the position of each corner. It has from 3 to 65536 elements.
- *colors* --- an array of **Long**, the colour of each corner, as `&HAARRGGBB`. It has one element for each element of *positions*.
- *texCoords* --- an array of **SkPoint**, the point of the shader for each corner. It has one element for each element of *positions*.
- *indices* --- an array of **Long**, the corners of the triangles, as zero-based indices into *positions*, so that one corner can be used by several triangles. It has from 3 to 1000000 elements, and each element is an index of *positions*.

A *mode* says how the corners make triangles: one triangle for each three corners, a strip or a fan ([**SkVertexMode**](Enumerations/SkVertexMode)). The corners are taken in the order of *positions*, or, when the method takes *indices*, in the order of *indices*.

An array of the wrong size, or an index outside *positions*, raises run-time error 5, and the variable keeps the mesh it held.

## Methods

### CopyFrom
{: .no_toc }

Makes the variable hold the same mesh as another **SkVertices**. A mesh cannot change, so the two share it, and it lasts until neither holds it.

Syntax: *vertices*.**CopyFrom** *source*

*source*
: *required* The **SkVertices** to copy.

### Dispose
{: .no_toc }

Releases the mesh. The variable then holds no mesh, as a new variable does. The [conventions](./#conventions) say when a mesh is released without it.

Syntax: *vertices*.**Dispose**

### GetBounds
{: .no_toc }

Fills an [**SkRect**](SkRect) with the bounds of the positions of the mesh: the smallest rectangle that holds every corner.

Syntax: *vertices*.**GetBounds** *bounds*

*bounds*
: *required* The **SkRect** to fill.

A variable that holds no mesh raises run-time error 5.

### Handle
{: .no_toc }

Returns the address of the mesh's object of Skia, or `0` when the variable holds none. **LongPtr**. It exists for the package's own use: see [Handles](./#handles).

Syntax: *vertices*.**Handle()** **As LongPtr**

### MakeCopy
{: .no_toc }

Makes a mesh of positions alone, in place of the mesh the variable held. It is drawn with the paint's colour, or with its shader, which is then read at the positions of the corners.

Syntax: *vertices*.**MakeCopy** *mode*, *positions*

*mode*
: *required* An [**SkVertexMode**](Enumerations/SkVertexMode): how the corners make triangles.

*positions*
: *required* The positions of the corners, as described under [The arrays](#the-arrays).

### MakeCopyColors
{: .no_toc }

Makes a mesh with a colour at each corner.

Syntax: *vertices*.**MakeCopyColors** *mode*, *positions*, *colors*

### MakeCopyTexCoords
{: .no_toc }

Makes a mesh with a point of the shader at each corner.

Syntax: *vertices*.**MakeCopyTexCoords** *mode*, *positions*, *texCoords*

### MakeCopyTexCoordsColors
{: .no_toc }

Makes a mesh with a point of the shader and a colour at each corner.

Syntax: *vertices*.**MakeCopyTexCoordsColors** *mode*, *positions*, *texCoords*, *colors*

### MakeCopyIndexed
{: .no_toc }

Makes a mesh of positions alone, whose triangles take their corners from *indices*.

Syntax: *vertices*.**MakeCopyIndexed** *mode*, *positions*, *indices*

### MakeCopyColorsIndexed
{: .no_toc }

Makes a mesh with a colour at each corner, whose triangles take their corners from *indices*.

Syntax: *vertices*.**MakeCopyColorsIndexed** *mode*, *positions*, *colors*, *indices*

### MakeCopyTexCoordsIndexed
{: .no_toc }

Makes a mesh with a point of the shader at each corner, whose triangles take their corners from *indices*.

Syntax: *vertices*.**MakeCopyTexCoordsIndexed** *mode*, *positions*, *texCoords*, *indices*

### MakeCopyTexCoordsColorsIndexed
{: .no_toc }

Makes a mesh with a point of the shader and a colour at each corner, whose triangles take their corners from *indices*.

Syntax: *vertices*.**MakeCopyTexCoordsColorsIndexed** *mode*, *positions*, *texCoords*, *colors*, *indices*

## See Also

- [DrawVertices](SkCanvas#drawvertices) method
- [SkVertexMode](Enumerations/SkVertexMode) enumeration
- [SkShader](SkShader) type
