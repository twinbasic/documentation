---
title: SkVertexMode
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkVertexMode
---

# SkVertexMode enumeration
{: .no_toc }

How the corners of an [**SkVertices**](../SkVertices) make triangles. It is the type of the *mode* argument of each of its **MakeCopy** methods, such as [**MakeCopy**](../SkVertices#makecopy).

| Member | Value | Description |
|:-------|:------|:------------|
| **Triangles**{: #Triangles } | `0` | Each three corners make a triangle: the first, second and third, then the fourth, fifth and sixth, and so on. |
| **TriangleStrip**{: #TriangleStrip } | `1` | Each corner after the second makes a triangle with the two corners before it: the first, second and third, then the second, third and fourth, and so on. Four corners at the corners of a square, in the order top-left, top-right, bottom-left, bottom-right, fill the square. |
| **TriangleFan**{: #TriangleFan } | `2` | Each corner after the second makes a triangle with the corner before it and the first corner: the first, second and third, then the first, third and fourth, and so on. |

The corners are taken in the order of their positions, or, for the **Indexed** methods, in the order of the indices.

Write a member with the name of the enumeration, as `SkVertexMode.Triangles`.

## Used by

- [**SkVertices**](../SkVertices): [**MakeCopy**](../SkVertices#makecopy), [**MakeCopyColors**](../SkVertices#makecopycolors), [**MakeCopyTexCoords**](../SkVertices#makecopytexcoords), [**MakeCopyTexCoordsColors**](../SkVertices#makecopytexcoordscolors), [**MakeCopyIndexed**](../SkVertices#makecopyindexed), [**MakeCopyColorsIndexed**](../SkVertices#makecopycolorsindexed), [**MakeCopyTexCoordsIndexed**](../SkVertices#makecopytexcoordsindexed), [**MakeCopyTexCoordsColorsIndexed**](../SkVertices#makecopytexcoordscolorsindexed)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkVertices**](../SkVertices)
