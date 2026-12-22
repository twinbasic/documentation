---
title: SkPicture
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkPicture
attribution: skia
---

# SkPicture type
{: .no_toc }

An **SkPicture** is a recorded series of drawing calls, which can be drawn again on any [**SkCanvas**](SkCanvas), any number of times. An [**SkPictureRecorder**](SkPictureRecorder) makes it. The images, shaders and other objects the calls use last as long as the picture.

```tb check_build check_run
Dim recorder As SkPictureRecorder
Dim recording As SkCanvas
recorder.BeginRecordingWH 10, 20, recording
Dim paint As SkPaint
recording.DrawPaint paint
recording.DrawCircle 5, 5, 4, paint

Dim picture As SkPicture
recorder.FinishRecordingAsPicture picture
Debug.Print picture.ApproximateOpCount()    ' 2
Dim bounds As SkRect
picture.GetCullRect bounds
Debug.Print bounds.Right     ' 10
Debug.Print bounds.Bottom    ' 20
```

A picture cannot change once it is made. A copy made with [**CopyFrom**](#copyfrom) shares the picture with the variable it was copied from. The [conventions](./#conventions) of the package say more.

* TOC
{:toc}

## Methods

### ApproximateOpCount
{: .no_toc }

Returns about how many operations the picture holds. **Long**. A drawing call may be recorded as more than one operation, and some calls may be left out; a picture with nothing recorded returns `0`.

Syntax: *picture*.**ApproximateOpCount()** **As Long**

A variable that holds no picture raises run-time error 5.

### AttachOwned
{: .no_toc }

Makes the variable hold the picture of Skia at an address, which it then releases as its own. It exists for the package's own use: [**FinishRecordingAsPicture**](SkPictureRecorder#finishrecordingaspicture) of [**SkPictureRecorder**](SkPictureRecorder) calls it with the picture it makes. See [Handles](./#handles).

Syntax: *picture*.**AttachOwned** *fresh*

*fresh*
: *required* A **LongPtr**, the address of a picture of Skia that nothing else releases. `0` raises run-time error 5.

### CopyFrom
{: .no_toc }

Makes the variable hold the same picture as another **SkPicture**. A picture cannot change, so the two share it, and it lasts until neither holds it.

Syntax: *picture*.**CopyFrom** *source*

*source*
: *required* The **SkPicture** to copy.

### Dispose
{: .no_toc }

Releases the picture. The variable then holds no picture, as a new variable does. The [conventions](./#conventions) say when a picture is released without it.

Syntax: *picture*.**Dispose**

### GetCullRect
{: .no_toc }

Fills an [**SkRect**](SkRect) with the cull rectangle of the picture: the bounds given to [**BeginRecording**](SkPictureRecorder#beginrecording) when it was recorded.

Syntax: *picture*.**GetCullRect** *bounds*

*bounds*
: *required* The **SkRect** to fill.

The cull rectangle is not a clip. It tells what the picture is expected to cover, and a drawing call that falls outside it may be left out.

### Handle
{: .no_toc }

Returns the address of the picture of Skia, or `0` when the variable holds none. **LongPtr**. It exists for the package's own use: see [Handles](./#handles).

Syntax: *picture*.**Handle()** **As LongPtr**

### IsNull
{: .no_toc }

Returns **True** when the variable holds no picture. **Boolean**.

Syntax: *picture*.**IsNull()** **As Boolean**

### Playback
{: .no_toc }

Draws the picture on a canvas, through its matrix and clip. It does what [**DrawPicture**](SkCanvas#drawpicture) of the canvas does.

Syntax: *picture*.**Playback** *canvas*

*canvas*
: *required* The [**SkCanvas**](SkCanvas) to draw on.

A variable that holds no picture raises run-time error 5.

## See Also

- [SkPictureRecorder](SkPictureRecorder) type
- [DrawPicture](SkCanvas#drawpicture) method
