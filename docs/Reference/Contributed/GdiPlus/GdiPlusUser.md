---
title: GdiPlusUser
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/GdiPlusUser
has_toc: false
---

# GdiPlusUser class
{: .no_toc }

Starts GDI+ for the program. Create one before any other class of the package is used.

GDI+ must be started before a program creates a pen, a bitmap or any other GDI+ object, and a **GdiPlusUser** does it. Without one, the other classes fail with status 18, *GdiplusNotInitialized*, which is error 3318. **GdiPlusUser** inherits from [**GdiPlusBase**](GdiPlusBase), so it has the members of that class as well as the ones below.

<!-- test: Gr_LibraryTests.GdiPlusUser_BitmapOfTwoWholeNumbers_IsCreated, Gr_LibraryTests.GdiPlusUser_BitmapOfSinglesOrWithFormat_IsCreated, StartupTests.Bitmap_GdiPlusUserFirst_IsCreated -->
Create the instance with the module function **GdiPlusUser**, keep it in a variable that lives as long as the program uses GDI+, and release it when the program is done.

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Debug.Print user.LastResult                                      ' 0
Dim bmp As Bitmap = Bitmap(64, 64)
Debug.Print bmp.LastResult                                       ' 0
```
<!-- /test -->

## Creating

Syntax: **GdiPlusUser**( [ *startupParams* ] ) \
Syntax: **GdiPlusUser**( *input* ) \
Syntax: **GdiPlusUser**( *input*, *output* ) \
Syntax: **New GdiPlusUser**( ... )

The module function **GdiPlusUser** and the `New` form take the same arguments.

*startupParams*
: *optional* A [**GdiplusStartupParams**](Enumerations/GdiplusStartupParams) value. The default is **GdiplusStartupDefault**. With this form the package asks for GDI+ version 2; the flags apply to version 2 only. When the system does not support version 2, the package asks for version 1, and the call fails with the status of that second try if it fails too. A failure for any other reason is not tried again.

*input*
: *required* A [**GdiplusStartupInput**](Types/GdiplusStartupInput) that gives the version and the settings exactly. There is no fallback to version 1.

*output*
: *required* A [**GdiplusStartupOutput**](Types/GdiplusStartupOutput) that receives the hook and unhook functions of GDI+. Needed when *input* has **SuppressBackgroundThread** set.

<!-- test: Gr_LibraryTests.GdiPlusUser_InstanceWhileRunning_IgnoresItsInput -->
Only an instance that starts GDI+ uses its arguments. One made after the package has started GDI+ ignores them, even when they are not valid.
<!-- /test -->

<!-- test: StartupTests.FailedUser_IsNoObstacleToTheNext -->
An instance that fails leaves GDI+ stopped. The next one starts it with its own arguments.
<!-- /test -->

## Keeping the instance alive

<!-- test: StartupTests.LastUserReleased_StopsGdiPlus, StartupTests.ObjectThatOutlivesTheUser_StillWorks, StartupTests.UserDeclaredFirst_TheObjectsAfterItAreReleasedSafely, Gr_LibraryTests.GdiPlusUser_ReleasingTheLastInstance_ObjectsKeepGdiPlusRunning -->
GDI+ stops when the last **GdiPlusUser** and the last object of the package, such as a **Pen** or a **Bitmap**, are gone. The order in which they are released does not matter: an object that outlives the **GdiPlusUser** still works. A later **GdiPlusUser** starts GDI+ again.
<!-- /test -->

<!-- test: StartupTests.GenericFamilies_DoNotKeepGdiPlusRunning -->
The [generic font families](FontFamily#generic-families), which the package keeps for later calls, do not keep GDI+ running, unless the program holds one too.
<!-- /test -->

<!-- test: StartupTests.ObjectsOfAModule_TheProgramEndsWithThem -->
The variables of a module may still hold a **GdiPlusUser** and other objects of the package when the program ends.
<!-- /test -->

Hold the instance in a variable that is created before any other GDI+ object. In a form or a class, create it in the load handler or the constructor; in a program with a start-up procedure, create it there.

```tb check_build
Class Painter
    Private mGdiPlus As GdiPlusUser
    Private mBitmap As Bitmap

    Sub New()
        Set mGdiPlus = GdiPlusUser()
        Set mBitmap = Bitmap(100, 100)
    End Sub
End Class
```

<!-- test: StartupTests.Bitmap_BeforeTheFirstUseOfADimAsNewUser_FailsWithStatus18 -->
Do not declare the variable with `New`, as in `Dim user As New GdiPlusUser`. Such a variable creates its object the first time it is used, and GDI+ objects created earlier fail with status 18:
<!-- /test -->

```tb check_build
Dim lazy As New GdiPlusUser
Dim bmp As Bitmap = Bitmap(64, 64)       ' error 3318: lazy has not been used yet
Debug.Print lazy.LastResult              ' lazy is created only here
```

The mistake shows only in the built program. The twinBASIC IDE has started GDI+ in its own process, where a program started from the IDE runs too, so there the bitmap is created.

Code that handles the window messages itself creates the instance in response to `WM_CREATE` and releases it, with `Set user = Nothing`, in response to `WM_DESTROY`.

## Starting with other settings

To choose the version, to suppress the background thread or to pass the other startup settings, build a [**GdiplusStartupInput**](Types/GdiplusStartupInput) and pass it to the constructor of the first instance, at the start of the program.

```tb check_build
Dim settings As GdiplusStartupInput
settings.GdiplusVersion = 2
settings.StartupParameters = GdiplusStartupNoSetRound
Dim user As GdiPlusUser = GdiPlusUser(settings)
```

## Methods

### GetBuildNumber

Syntax: *user*.**GetBuildNumber**( ) As **Long**

Returns the build number of the GDI+ library that is running. The value depends on the version of Windows.

### TestControlForceBilinear, TestControlNoICM

Syntax: *user*.**TestControlForceBilinear**( *force* As **Boolean** ) As **GpStatus** \
Syntax: *user*.**TestControlNoICM**( *noICM* As **Boolean** ) As **GpStatus**

<!-- test: Gr_LibraryTests.TestControlForceBilinear_Method_ReturnsOk, Gr_LibraryTests.TestControlNoICM_Method_ReturnsOk -->
Set two debugging switches of GDI+. **TestControlForceBilinear** forces bilinear scaling for every scaled image, and **TestControlNoICM** turns off the colour management. The module functions of the same names, [**TestControlForceBilinear**](Helpers#testcontrolforcebilinear) and [**TestControlNoICM**](Helpers#testcontrolnoicm), do the same without an object.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()
Debug.Print user.GetBuildNumber() > 0                            ' True
Debug.Print user.TestControlNoICM(False)                         ' 0
```

## See Also

- [GdiPlusBase](GdiPlusBase) class -- the members of every class: **LastResult**, **Status** and the error handling
- [GdiplusStartupInput](Types/GdiplusStartupInput) type -- the startup settings
- [GdiplusStartupOutput](Types/GdiplusStartupOutput) type -- the hook and unhook functions
- [GdiplusStartupParams](Enumerations/GdiplusStartupParams) enumeration -- the startup flags
- [Helpers](Helpers) -- the module functions of the package
- [GdiplusStartup](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusinit/nf-gdiplusinit-gdiplusstartup) -- the GDI+ function on Microsoft Learn
