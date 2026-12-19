---
title: SubPathPath
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/SubPathPath
---

# SubPathPath type
{: .no_toc }

One figure of a path, as a path of its own, with whether it is closed.

[**PathIterator.NextSubpathPath**](../PathIterator#nextsubpathpath) returns a **SubPathPath**, with a new path at each call.

## Fields

| Field | Type | Meaning |
|:------|:-----|:--------|
| **path** | [**GraphicsPath**](../GraphicsPath) | A new path that holds the figure. |
| **isClosed** | **Boolean** | **True** when the figure is closed. |
| **resultCount** | **Long** | The number of points in the figure. It is 0 when the iterator has no more figures; **path** is then empty. |

<!-- test: Br_PathIteratorTests.NextSubpathPath_BothForms_ListEveryFigure -->
```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim p As GraphicsPath = GraphicsPath()
p.AddRectangle 0, 0, 10, 10
p.AddLine 20, 20, 30, 30
Dim it As PathIterator = PathIterator(p)
Dim sp As SubPathPath = it.NextSubpathPath()
Debug.Print sp.path.PointCount & " " & sp.isClosed & " " & sp.resultCount     ' 4 True 4
sp = it.NextSubpathPath()
Debug.Print sp.path.PointCount & " " & sp.isClosed & " " & sp.resultCount     ' 2 False 2
```
<!-- /test -->

## See Also

- [PathIterator](../PathIterator) class
- [SubPath](SubPath) type -- the indexes of a figure
