---
title: SkPathIter
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkPathIter
attribution: skia
---

# SkPathIter type
{: .no_toc }

An **SkPathIter** goes through the segments of an [**SkPath**](SkPath), one verb at a time, with the points of each.

[**SetPath**](#setpath) starts it on a path, and each call of [**NextVerb**](#nextverb) returns the next verb, an [**SkPathVerb**](Enumerations/SkPathVerb), until it returns **SkPathVerb.DoneVerb**:

```tb check_build check_run
Dim path As SkPath
path.MoveTo 0, 0
path.LineTo 10, 0
path.QuadTo 10, 10, 0, 10
path.Close

Dim it As SkPathIter
it.SetPath path
Dim pts() As SkPoint, weight As Single, verb As SkPathVerb
Dim last As SkPoint
Do
    verb = it.NextVerb(pts, weight)
    If verb = SkPathVerb.DoneVerb Then Exit Do
    If verb = SkPathVerb.CloseVerb Then
        Debug.Print verb
    Else
        last = pts(UBound(pts))
        Debug.Print verb & " to " & last.X & ", " & last.Y
    End If
Loop
' Output:
' 0 to 0, 0
' 1 to 10, 0
' 2 to 0, 10
' 5
```

The iterator works on a copy of the path, made by **SetPath**: a later change to the path does not change what the iterator returns.

An **SkPathIter** is copied with [**CopyFrom**](#copyfrom), which gives the copy an iterator of its own, at the same place in the path. The two then go on separately. The [conventions](./#conventions) of the package say more about copies.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the iterator a copy of another: the same path, at the same place. Each then goes on by itself.

Syntax: *iter*.**CopyFrom** *source*

*source*
: *required* The **SkPathIter** to copy. A *source* that has no path leaves this iterator with none.

### Dispose
{: .no_toc }

Releases the iterator's object of Skia. The iterator then has no path until [**SetPath**](#setpath) gives it one. The [conventions](./#copies-and-lifetime) of the package say when a program calls it.

Syntax: *iter*.**Dispose**

### NextVerb
{: .no_toc }

Returns the next verb of the path, and moves past it. [**SkPathVerb**](Enumerations/SkPathVerb). When every verb has been returned, it returns **SkPathVerb.DoneVerb**, and goes on returning it.

Syntax: *iter*.**NextVerb(** *pts*(), *weight* **)** **As SkPathVerb**

*pts*
: *required* A dynamic array of [**SkPoint**](SkPoint). It is redimensioned from index 0 and filled with the points of the verb.

*weight*
: *required* A **Single** variable, set to the weight of a conic for **ConicVerb**, and to `1` for any other verb.

A line or a curve has its start point first, which is the last point of the segment before it, so that each segment is whole:

| Verb | Points |
|:-----|:-------|
| **MoveVerb** | 1: the first point of the contour |
| **LineVerb** | 2: the start and the end |
| **QuadVerb** | 3: the start, the control point and the end |
| **ConicVerb** | 3: the start, the control point and the end |
| **CubicVerb** | 4: the start, the two control points and the end |
| **CloseVerb**, **DoneVerb** | none: the array is erased |

An iterator that has no path raises run-time error 5.

### Rewind
{: .no_toc }

Goes back to the start of the path: the next [**NextVerb**](#nextverb) returns its first verb again.

Syntax: *iter*.**Rewind**

An iterator that has no path raises run-time error 5.

### SetPath
{: .no_toc }

Starts the iterator on a path, at its first verb, in place of any path it had.

Syntax: *iter*.**SetPath** *path*

*path*
: *required* The [**SkPath**](SkPath) to go through. The iterator keeps a copy of it, so a later change to *path* does not change the verbs it returns.

## See Also

- [SkPath](SkPath) type -- [**GetVerbs**](SkPath#getverbs) and [**GetPoints**](SkPath#getpoints) give all the verbs and points at once
- [SkPathVerb](Enumerations/SkPathVerb) enumeration
- [SkPathMeasure](SkPathMeasure) type
