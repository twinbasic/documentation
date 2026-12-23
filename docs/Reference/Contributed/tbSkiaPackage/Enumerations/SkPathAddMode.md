---
title: SkPathAddMode
parent: Enumerations
grand_parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Enumerations/SkPathAddMode
attribution: skia
---

# SkPathAddMode enumeration
{: .no_toc }

How [**SkPath.AddPath**](../SkPath#addpath) adds the contours of one path to another: as contours of their own, or continuing the last contour of the path.

| Member | Value | Description |
|:-------|:------|:------------|
| **AppendPath**{: #AppendPath } | `0` | Adds the verbs, points and weights of the other path as they are. Its first contour starts with its own move. The default. |
| **ExtendPath**{: #ExtendPath } | `1` | Replaces the first move of the other path with a line, from the last point of the path to that point: the first contour of the other path continues the last contour of the path. |

Write a member with the name of the enumeration, as `SkPathAddMode.ExtendPath`.

## Example

```tb check_build check_run
Dim a As SkPath, b As SkPath
a.MoveTo 0, 0
a.LineTo 10, 0
b.MoveTo 20, 0
b.LineTo 30, 0
a.AddPath b, 0, 0, SkPathAddMode.ExtendPath
Dim verbs() As Byte, i As Long, s As String
For i = 0 To a.GetVerbs(verbs) - 1
    s = s & verbs(i) & " "
Next
Debug.Print s    ' 0 1 1 1
```

With **AppendPath** the verbs would be `0 1 0 1`: two contours.

## Used by

- [**SkPath**](../SkPath): [**AddPath**](../SkPath#addpath)

## See Also

- [Enumerations](.) -- all the enumerations of the package
- [**SkPath**](../SkPath)
