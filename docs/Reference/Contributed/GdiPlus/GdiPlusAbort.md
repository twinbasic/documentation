---
title: GdiPlusAbort
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/GdiPlusAbort
has_toc: false
---

# GdiPlusAbort interface
{: .no_toc }

An object that GDI+ can ask whether a long operation should stop.

**GdiPlusAbort** declares one method, **Abort**. A class that implements it can be given to an image with [**SetAbort**](GdiPlusImage#setabort). GDI+ then calls **Abort** while it draws the image, and the method says whether the drawing goes on. It mirrors the `GdiplusAbort` interface of GDI+ 1.1.

```tb check_build
Class StopWhenAsked
    Implements GdiPlusAbort

    Public StopNow As Boolean

    Private Function GdiPlusAbort_Abort() As Long Implements GdiPlusAbort.Abort
        Return If(StopNow, &H80004004, 0)     ' E_ABORT, or 0 to go on
    End Function
End Class
```

## Abort

Syntax: *object*.**Abort**( ) As **Long**

<!-- test: Gr_LibraryTests.SetAbort_ThenDrawingTheImage_Works, Gr_LibraryTests.SetAbort_AnObjectThatAsksToStop_StopsTheDrawing, Gr_LibraryTests.SetAbort_ACopyThatOutlivesTheImage_IsDrawn -->
GDI+ calls it while it draws an image that was given the object, or a copy of that image. The method returns an `HRESULT`. 0 lets the drawing go on. A failure, such as `E_ABORT` (`&H80004004`), stops it, and the drawing method fails with the status **Aborted**.

`SetAbort Nothing` takes the object away from the image, which is then drawn without being asked.
<!-- /test -->

An error that **Abort** raises does not reach the program; it stops the drawing.

```tb check_build projname=gdiplusabort
Class StopAlways
    Implements GdiPlusAbort

    Private Function GdiPlusAbort_Abort() As Long Implements GdiPlusAbort.Abort
        Return &H80004004     ' E_ABORT
    End Function
End Class
```

```tb check_build check_run projname=gdiplusabort
Dim user As GdiPlusUser = GdiPlusUser()
Dim picture As Bitmap = Bitmap(4, 4)
Dim target As Bitmap = Bitmap(8, 8)
Dim g As Graphics = Graphics(target)
picture.SetAbort New StopAlways
GdipErrorHandlingStrategy = IgnoreErrors
Debug.Print g.DrawImage(picture, 0, 0, 4, 4) = Aborted           ' True
GdipErrorHandlingStrategy = RaiseErrors
picture.SetAbort Nothing
Debug.Print g.DrawImage(picture, 0, 0, 4, 4) = Ok                ' True
```

## See Also

- [GdiPlusImage](GdiPlusImage) class -- **SetAbort**
- [Graphics](Graphics) class -- **SetAbort**, whose object GDI+ accepts and does not call
- [Types](Types/) -- the types of the package
