---
title: MarkerPath
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/MarkerPath
---

# MarkerPath type
{: .no_toc }

One section of a path between markers, as a path of its own.

[**PathIterator.NextMarkerPath**](../PathIterator#nextmarkerpath) returns a **MarkerPath**, with a new path at each call.

## Fields

| Field | Type | Meaning |
|:------|:-----|:--------|
| **path** | [**GraphicsPath**](../GraphicsPath) | A new path that holds the section. |
| **resultCount** | **Long** | The number of points in the section. It is 0 when the iterator has no more sections; **path** is then empty. |

<!-- test: Br_PathIteratorTests.NextMarkerPath_BothForms_ListEverySection -->
```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim p As GraphicsPath = GraphicsPath()
p.AddLine 0, 0, 10, 0
p.SetMarker
p.AddRectangle 20, 0, 10, 10
Dim it As PathIterator = PathIterator(p)
Dim mp As MarkerPath = it.NextMarkerPath()
Debug.Print mp.path.PointCount & " " & mp.resultCount      ' 2 2
mp = it.NextMarkerPath()
Debug.Print mp.path.PointCount & " " & mp.resultCount      ' 4 4
```
<!-- /test -->

## See Also

- [PathIterator](../PathIterator) class
- [Marker](Marker) type -- the indexes of a section
