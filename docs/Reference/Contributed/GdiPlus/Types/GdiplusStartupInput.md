---
title: GdiplusStartupInput
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/GdiplusStartupInput
has_toc: false
---

# GdiplusStartupInput type
{: .no_toc }

The settings that GDI+ is started with.

Pass a **GdiplusStartupInput** to the [**GdiPlusUser**](../GdiPlusUser) constructor to start GDI+ with other settings than the default ones. It mirrors the `GdiplusStartupInput` structure of GDI+ and has five fields and no methods.

<!-- test: Ty_StartupTests.Declared_VersionZeroIsRefused, Ty_StartupTests.Fields_VersionTwoWithStartupParametersStarts -->
A variable declared with `Dim` has every field 0, and its version 0 is not valid: a **GdiPlusUser** created from it fails with status 17, *UnsupportedGdiplusVersion*, unless the package has started GDI+ already. Set **GdiplusVersion** before use, or take the structure from one of the module functions.

```tb check_build check_run
Dim blank As GdiplusStartupInput
Debug.Print blank.GdiplusVersion                                 ' 0
GdipErrorHandlingStrategy = IgnoreErrors
Dim failed As GdiPlusUser = GdiPlusUser(blank)
Debug.Print failed.LastResult                                    ' 17
GdipErrorHandlingStrategy = RaiseErrors
Dim settings As GdiplusStartupInput
settings.GdiplusVersion = 2
settings.StartupParameters = GdiplusStartupNoSetRound
Dim custom As GdiPlusUser = GdiPlusUser(settings)
Debug.Print settings.StartupParameters                           ' 1
```
<!-- /test -->

## Fields

### GdiplusVersion

A **Long** naming the version of GDI+ to start. The values are 1, which is available from Windows XP, 2, from Windows 10, and 3, which is the same as 2 and also turns on the HEIF and AVIF image codecs. Those two codecs need COM to be initialised, and the package does not do it.

### DebugEventCallback

A [**DebugEventProc**](#debugeventproc) that GDI+ calls with assertion and warning messages. Only debug builds of GDI+ call it. Leave it 0 to get no calls.

### SuppressBackgroundThread

A flag that takes **True** or **False**. **True** stops GDI+ from creating its own background thread, and the program must then call the two functions of a [**GdiplusStartupOutput**](GdiplusStartupOutput) itself. Leave it **False** unless the program does that.

<!-- test: Ty_StartupTests.SuppressBackgroundThread_InputOnlyConstructorFails, Ty_StartupTests.SuppressBackgroundThread_ConstructorWithOutputStarts -->
> [!NOTE] timeless
> The constructor that takes only an input, `GdiPlusUser(settings)`, fails with status 2, *InvalidParameter*, when this flag is **True**, because it gives GDI+ nowhere to return the two functions. Use the constructor that also takes a **GdiplusStartupOutput**.

### SuppressExternalCodecs

A flag that takes **True** or **False**. **True** makes GDI+ use only its own image codecs.

### StartupParameters

A [**GdiplusStartupParams**](../Enumerations/GdiplusStartupParams) value. It is read only when **GdiplusVersion** is 2 or higher, on a Windows 10 build that supports it, and ignored otherwise.

## Creating

Syntax: **GdiplusStartupInput**( [ *debugEventCallback* [, *suppressBackgroundThread* [, *suppressExternalCodecs* ]]] ) \
Syntax: **GdiplusStartupInputEx**( [ *startupParameters* [, *debugEventCallback* [, *suppressBackgroundThread* [, *suppressExternalCodecs* [, *gdiplusVersion* ]]]]] )

<!-- test: Ty_StartupTests.Function_NoArgumentsGivesVersionOne, Ty_StartupTests.FunctionEx_GivesVersionTwo, Ty_StartupTests.FunctionEx_GdiplusVersionGivesThatVersion -->
The module functions return a structure with the fields set. **GdiplusStartupInput** sets the version to 1. **GdiplusStartupInputEx** is for version 2 and higher, which have startup parameters: *startupParameters* is **GdiplusStartupDefault** when it is left out, and *gdiplusVersion* is 2.
<!-- /test -->

```tb check_build check_run
Dim settings As GdiplusStartupInput = GdiplusStartupInputEx(GdiplusStartupNoSetRound)
Debug.Print settings.GdiplusVersion & " " & settings.StartupParameters     ' 2 1
settings = GdiplusStartupInputEx(gdiplusVersion:=3)
Debug.Print settings.GdiplusVersion & " " & settings.StartupParameters     ' 3 0
```

## DebugEventProc

A delegate, **Sub**( *level* As [**GdiplusDebugEventLevel**](../Enumerations/GdiplusDebugEventLevel), *charMessage* As **Any** ). GDI+ passes the level and a pointer to the text of the message.

## See Also

- [GdiPlusUser](../GdiPlusUser) class -- starts GDI+
- [GdiplusStartupOutput](GdiplusStartupOutput) type -- the functions returned when the background thread is suppressed
- [GdiplusStartupParams](../Enumerations/GdiplusStartupParams) enumeration
- [Types](.) -- the types of the package
- [GdiplusStartupInput](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusinit/ns-gdiplusinit-gdiplusstartupinput) -- the GDI+ structure on Microsoft Learn
