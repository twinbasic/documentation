---
title: SkPictureRecorder
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkPictureRecorder
attribution: skia
---

# SkPictureRecorder type
{: .no_toc }

An **SkPictureRecorder** records drawing calls into an [**SkPicture**](SkPicture). [**BeginRecording**](#beginrecording) gives an [**SkCanvas**](SkCanvas) that records each call made on it in place of drawing it, and [**FinishRecordingAsPicture**](#finishrecordingaspicture) makes a picture of the calls, which can then be drawn any number of times, on any canvas.

```tb check_build check_run
Dim recorder As SkPictureRecorder
Dim recording As SkCanvas
recorder.BeginRecordingWH 4, 4, recording
Dim paint As SkPaint
paint.Color = &HFF00FF00
Dim r As SkRect
r.SetLTRB 0, 0, 2, 2
recording.DrawRect r, paint

Dim picture As SkPicture
recorder.FinishRecordingAsPicture picture
Debug.Print picture.ApproximateOpCount()    ' 1

Dim px(0 To 15) As Long
Dim surface As SkSurface
surface.WrapPixels VarPtr(px(0)), 64, 4, 4, 16
Dim canvas As SkCanvas
surface.GetCanvas canvas
canvas.Clear &HFFFFFFFF
canvas.Translate 1, 1
canvas.DrawPicture picture
Debug.Print Hex$(px(0))            ' FFFFFFFF
Debug.Print Hex$(px(1 * 4 + 1))    ' FF00FF00
```

The picture is drawn through the matrix of the canvas that draws it, so the rectangle recorded at 0, 0 is drawn at 1, 1.

A recorder can record one picture after another: each **BeginRecording** after a **FinishRecordingAsPicture** starts a new one. A copy made with [**CopyFrom**](#copyfrom) is the same recorder, not a second one: a recording begun through one variable is the recording of both. The [conventions](./#conventions) of the package say more.

* TOC
{:toc}

## Methods

### BeginRecording
{: .no_toc }

Starts a recording, and fills an [**SkCanvas**](SkCanvas) with the canvas that records it.

Syntax: *recorder*.**BeginRecording** *bounds*, *canvas*

*bounds*
: *required* An [**SkRect**](SkRect), the bounds of the picture: its cull rectangle, which [**GetCullRect**](SkPicture#getcullrect) returns. A drawing call outside it may be drawn when the picture is drawn, or may not.

*canvas*
: *required* The **SkCanvas** to fill.

The recording canvas starts with a save count of 1. It records, and has no pixels: its [**ReadPixels**](SkCanvas#readpixels) returns **False**. Once the recording is finished, a drawing method of that canvas raises run-time error 5.

A recorder that is already recording raises run-time error 5.

### BeginRecordingWH
{: .no_toc }

Starts a recording whose bounds are the rectangle from 0, 0, *width* wide and *height* high, as [**BeginRecording**](#beginrecording) does.

Syntax: *recorder*.**BeginRecordingWH** *width*, *height*, *canvas*

*width*, *height*
: *required* **Single** values, the size of the bounds.

*canvas*
: *required* The [**SkCanvas**](SkCanvas) to fill with the recording canvas.

### CopyFrom
{: .no_toc }

Makes the variable refer to the same recorder as another **SkPictureRecorder**. The two share the recorder, and what is recorded through one is recorded through both.

Syntax: *recorder*.**CopyFrom** *source*

*source*
: *required* The **SkPictureRecorder** to copy.

### Dispose
{: .no_toc }

Releases the recorder. The variable then holds no recorder, as a new variable does. The [conventions](./#conventions) say when a recorder is released without it.

Syntax: *recorder*.**Dispose**

### FinishRecordingAsPicture
{: .no_toc }

Ends the recording and fills an [**SkPicture**](SkPicture) with what it recorded, in place of the picture it held. The picture cannot change, even if the recorder records again.

Syntax: *recorder*.**FinishRecordingAsPicture** *picture*

*picture*
: *required* The **SkPicture** to fill.

The canvas that [**BeginRecording**](#beginrecording) gave records nothing more: a drawing method of it raises run-time error 5. A recorder that has never begun a recording raises run-time error 5.

### GetRecordingCanvas
{: .no_toc }

Fills an [**SkCanvas**](SkCanvas) with the canvas of the recording in progress, the one that [**BeginRecording**](#beginrecording) gave. Returns **True**, or **False** when the recorder is not recording; the canvas is then left as it was. **Boolean**.

Syntax: *recorder*.**GetRecordingCanvas(** *canvas* **)** **As Boolean**

*canvas*
: *required* The **SkCanvas** to fill.

## See Also

- [SkPicture](SkPicture) type
- [SkCanvas](SkCanvas) type
