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

## See Also

- [PathIterator](../PathIterator) class
- [Marker](Marker) type -- the indexes of a section
