---
title: TypedPoints
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/TypedPoints
---

# TypedPoints type
{: .no_toc }

An array of typed points with the number of points that were copied into it.

[**PathIterator.Enumerate**](../PathIterator#enumerate) returns a **TypedPoints**.

## Fields

| Field | Type | Meaning |
|:------|:-----|:--------|
| **points** | [**TypedPoint**](TypedPoint)() | The points and their types, with indexes 0 to **resultCount** - 1, unless *endIndex* of [**Enumerate**](../PathIterator#enumerate) is past the last point of the path. |
| **resultCount** | **Long** | The number of points copied. When it is 0, **points** has no elements. |

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Dim p As GraphicsPath = GraphicsPath()
Dim pts(1 To 3) As GpPointF
pts(1) = GpPointF(0, 0): pts(2) = GpPointF(10, 0): pts(3) = GpPointF(10, 10)
p.AddLines pts

Dim it As PathIterator = PathIterator(p)
Dim all As TypedPoints = it.Enumerate()
Dim i As Long
For i = 0 To all.resultCount - 1
    Debug.Print all.points(i).pos.X & "," & all.points(i).pos.Y
Next
' Output:
' 0,0
' 10,0
' 10,10
```

## See Also

- [TypedPoint](TypedPoint) type
- [PathIterator](../PathIterator) class
