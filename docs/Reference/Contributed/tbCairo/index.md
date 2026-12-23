---
title: tbCairo Package
parent: Contributed Packages
has_toc: false
indexed_from: 0.18.4.0
permalink: /tB/Packages/Contributed/tbCairo/
---

# tbCairo Package
{: .no_toc }

**Author:** bclothier. **Version:** 0.18.4.0. **On GitHub:** [bclothier/tbBlob](https://github.com/bclothier/tbBlob), the generator the package is made with, which also holds its DirectWrite module and its test harness.

The functions, types and constants of Cairo 1.18.4, a library that draws two-dimensional graphics.

The **tbCairo** contributed package declares the C interface of [Cairo](https://www.cairographics.org/), version 1.18.4, for twinBASIC. Cairo draws lines, curves, shapes, text and images, with antialiasing and transformations, to an image in memory, to a Windows device context, or to a PNG, PDF, PostScript or SVG file. The package's author made it with tbBlob, a program that writes twinBASIC declarations from a C library's headers, so its names are Cairo's own and one source serves 32-bit and 64-bit programs. The package is published under the MIT licence; Cairo itself is under the LGPL 2.1 or the Mozilla Public License 1.1.

This example draws a circle and a line of text on an image, and saves the image as a PNG file:

```tb check_build
Const PI As Double = 3.14159265358979
Dim surface As cairo_surface_t = cairo_image_surface_create(CAIRO_FORMAT_ARGB32, 200, 100)
Dim cr As cairo_t = cairo_create(surface)

cairo_set_source_rgb cr, 1, 1, 1
cairo_paint cr

cairo_set_source_rgb cr, 0.2, 0.4, 0.8
cairo_arc cr, 50, 50, 40, 0, 2 * PI
cairo_fill cr

Dim text() As Byte = Utf8.ToUtf8("Hello, Cairo")
cairo_set_source_rgb cr, 0, 0, 0
cairo_set_font_size cr, 16
cairo_move_to cr, 100, 55
cairo_show_text cr, VarPtr(text(0))

Dim file() As Byte = Utf8.ToUtf8(Environ$("TEMP") & "\hello.png")
Debug.Print Utf8.FromUtf8(cairo_status_to_string(cairo_surface_write_to_png(surface, VarPtr(file(0)))))

cairo_destroy cr
cairo_surface_destroy surface
```

Most pages of this section document Cairo's functions in the words of Cairo's API reference, put in twinBASIC's terms. Each of those pages says so under its title, and is under the Mozilla Public License 1.1, as its footer says.

* TOC
{:toc}

## The Cairo DLLs

The package holds no DLL. A program that uses it supplies Cairo's DLLs, built for the program's architecture. Almost every function is in `cairo-2.dll`; the functions of the [script interpreter](Script-Interpreter) are in `cairo-script-interpreter-2.dll`. These two load other DLLs in turn.

The package's author builds Cairo with [vcpkg](https://vcpkg.io/), Microsoft's C and C++ library manager, which comes with Visual Studio's C++ workload. A Cairo built this way needs these DLLs beside it: `pixman-1-0.dll`, `freetype.dll`, `fontconfig-1.dll`, `libpng16.dll`, `zlib1.dll`, `libexpat.dll`, `bz2.dll`, `brotlidec.dll` and `brotlicommon.dll`. They also need the Visual C++ runtime, which the Microsoft Visual C++ Redistributable installs: a computer without it cannot load them. These commands, run in an empty folder in Visual Studio's Developer PowerShell, build the DLLs for 64-bit and for 32-bit programs, each into a folder of its own:

```
vcpkg new --application
vcpkg add port cairo
vcpkg install --triplet x64-windows
vcpkg install --triplet x86-windows --x-install-root=vcpkg_installed_x86
```

The DLLs are then in `vcpkg_installed\x64-windows\bin` and `vcpkg_installed_x86\x86-windows\bin`.

<!-- test: LoaderTests.Load_FolderWithoutTheDlls_RaisesAnErrorNamingThePaths, LoaderTests.LoadFile_MissingFile_RaisesAnErrorNamingThePath, RuntimeTests.Load_FolderWithTheDlls_LoadsBoth, RuntimeTests.Version_IsTheVersionOfTheHeaders, ConstantTests.Version_IsCairo1_18_4 -->
The package declares Cairo 1.18.4: a DLL of an earlier version lacks some of its functions. [**cairo_version**](Version#cairo_version) gives the version of the DLL that a program runs with, and the constants of [**cairo_version_h**](Version#CAIRO_VERSION_MAJOR) the version the package was made from.

Each function binds to its DLL the first time the program calls it. Windows looks for the DLL in the folder of the program's executable, then in the system folders, the current folder and the folders of the `PATH`. A built program has the DLLs beside its executable. In the IDE the program runs inside the compiler's process, whose executable is in the `bin` folder of the twinBASIC install, so a program that is run in the IDE loads the DLLs first with [**Cairo_Loader.Load**](Cairo_Loader#Load), from the folder that holds them. **Load** loads both of the Cairo DLLs, and raises an error when one of them is missing; a program that ships `cairo-2.dll` alone loads it with [**Cairo_Loader.LoadFile**](Cairo_Loader#LoadFile).
<!-- /test -->

## Calling Cairo's functions

The package keeps Cairo's C names: the functions (**cairo_create**, **cairo_arc**), the types (**cairo_t**, **cairo_matrix_t**), the enumerations' members (**CAIRO_FORMAT_ARGB32**) and the constants. Each name is declared once, so a program writes it without its module's name. A function is a **DeclareWide** with the **CDecl** calling convention.

A Cairo object, such as a drawing context (**cairo_t**), a surface (**cairo_surface_t**) or a pattern (**cairo_pattern_t**), is a **LongPtr** in the package. Cairo counts the references to it: the function that creates an object, or one whose name has `reference` in it, gives the program a reference, and the function whose name ends in `destroy` gives it back. A program destroys each object it creates, as in the example above.

<!-- test: DrawTests.Restore_WithoutSave_SetsTheStatus, TextTests.Text_NotUtf8_SetsTheStatus, RuntimeTests.StatusToString_ReturnsCairosText -->
Cairo raises no run-time error. A function that fails returns a [**cairo_status_t**](Errors#cairo_status_t), or puts the object in an error state, which [**cairo_status**](Context#cairo_status), [**cairo_surface_status**](Surfaces#cairo_surface_status) and the other `status` functions return. [**cairo_status_to_string**](Errors#cairo_status_to_string) gives the text of a status.
<!-- /test -->

### Text

<!-- test: Utf8Tests.ToUtf8_EncodesAndEndsWithANul, Utf8Tests.ToUtf8_EmptyString_IsOneNul, Utf8Tests.FromUtf8_ReadsWhatToUtf8Wrote, Utf8Tests.FromUtf8_NullPointer_IsVbNullString, Utf8Tests.FromWide_ReadsAUtf16Text, TextTests.ToyFontFace_FamilyIsReadBack, TextTests.TextExtents_MeasuresUtf8Text, TextTests.ShowText_Draws, OutputTests.WriteToPng_TakesAUtf8FileName -->
Cairo takes and returns text as UTF-8, ended by a NUL byte, and the package declares each text parameter as a **LongPtr**: the address of the text. [**Utf8.ToUtf8**](Utf8#ToUtf8) converts a **String** to a **Byte** array of UTF-8 that ends with the NUL, and the program passes the address of its first element, `VarPtr(b(0))`. The array has to exist for as long as Cairo reads it, which is during the call. [**Utf8.FromUtf8**](Utf8#FromUtf8) reads the text at an address that Cairo returns. A file name is UTF-8 text too, so any name that Windows allows can be used; the one exception is [**cairo_script_interpreter_run**](Script-Interpreter#cairo_script_interpreter_run), which takes an ANSI name.

```tb check_build
Private Sub ShowGreeting(ByVal cr As cairo_t)
    Dim family() As Byte = Utf8.ToUtf8("Segoe UI")
    Dim text() As Byte = Utf8.ToUtf8("Grüße")
    cairo_select_font_face cr, VarPtr(family(0)), CAIRO_FONT_SLANT_NORMAL, CAIRO_FONT_WEIGHT_NORMAL
    cairo_show_text cr, VarPtr(text(0))
End Sub
```
<!-- /test -->

### Numbers, structures and arrays

<!-- test: DrawTests.Getters_ReturnDoubles, DrawTests.CurrentPoint_IsReturnedByReference, DrawTests.Matrix_IsPassedByReference, DrawTests.Dash_ArrayIsPassedByItsFirstElement, DrawTests.Dash_NullArrayByValVbNullPtr_TurnsDashingOff, MemoryTests.Glyphs_AreAllocatedFilledAndFreed -->
Cairo's `double` is a **Double**, its `int` a **Long**, and a value that C passes through a pointer, for the function to fill, is a parameter passed by reference: [**cairo_get_current_point**](Paths#cairo_get_current_point) writes into two **Double** variables. A **cairo_bool_t** is a **Long**: Cairo returns 1 for true and 0 for false, so a program tests it with `If`, never with `= True`.

A structure, such as a [**cairo_matrix_t**](Matrices#cairo_matrix_t) or a [**cairo_text_extents_t**](Scaled-Fonts#cairo_text_extents_t), is a **Type** of the package, passed by reference: the program passes a variable of the Type. Where C takes an array, the package declares the first element by reference, and the program passes the array's first element: `cairo_set_dash cr, dashes(0), 2, 0`. Where Cairo's reference allows `0` for a structure or an array, the program passes `ByVal vbNullPtr`: `cairo_set_dash cr, ByVal vbNullPtr, 0, 0`. A literal `0` would pass the address of a temporary variable, not a null pointer.
<!-- /test -->

<!-- test: MemoryTests.CopyPath_IsReadAndDestroyedByItsPointer, MemoryTests.CopyClipRectangleList_IsReadAndDestroyedByItsPointer -->
A structure that Cairo allocates, such as the [**cairo_path_t**](Paths#cairo_path_t) of [**cairo_copy_path**](Paths#cairo_copy_path), comes back as a **LongPtr**: its address. The program copies the structure into a variable of its Type to read it, with [**Utf8.RtlMoveMemory**](Utf8#RtlMoveMemory). It gives the address itself back to the function that frees it, `ByVal`: `cairo_path_destroy ByVal p`. A copy of the structure is not what Cairo allocated, and never goes to that function. A union of C, such as [**cairo_path_data_t**](Paths#cairo_path_data_t), is a Type with a property for each member; the sample on its page reads a path this way.
<!-- /test -->

### Callbacks

<!-- test: OutputTests.WriteToPngStream_CallsTheWriteFunction, DrawTests.UserData_DestroyFunctionIsCalled -->
A function that Cairo calls back, such as the [**cairo_write_func_t**](PNG#cairo_write_func_t) that receives a PNG written with [**cairo_surface_write_to_png_stream**](PNG#cairo_surface_write_to_png_stream), is a **Delegate** of the package with the **CDecl** calling convention. The program passes `AddressOf` a procedure of a module, declared with **CDecl** and the delegate's parameters:

```tb check_build
Private Function CountPngBytes CDecl(ByVal closure As LongPtr, ByVal data As LongPtr, ByVal length As Long) As cairo_status_t
    Debug.Print length; "bytes"
    Return CAIRO_STATUS_SUCCESS
End Function

Private Sub WritePngToStream(ByVal surface As cairo_surface_t)
    Debug.Print cairo_surface_write_to_png_stream(surface, AddressOf CountPngBytes, 0)
End Sub
```
<!-- /test -->

### Pixels

<!-- test: DrawTests.Paint_FillsTheImage, DrawTests.Fill_PaintsOnlyThePath, DrawTests.Image_HoldsPremultipliedColour, DrawTests.Stride_IsWhatFormatStrideForWidthGives, DrawTests.MarkDirty_ChangedPixelsAreDrawn -->
An image surface of the format [**CAIRO_FORMAT_ARGB32**](Image-Surfaces#CAIRO_FORMAT_ARGB32) holds each pixel as a **Long**, `&HAARRGGBB`, with its colour multiplied by its alpha: red at half opacity is `&H80800000`. A row takes [**cairo_image_surface_get_stride**](Image-Surfaces#cairo_image_surface_get_stride) bytes, which may be more than four for each pixel. [**cairo_image_surface_get_data**](Image-Surfaces#cairo_image_surface_get_data) gives the address of the first row: a program calls [**cairo_surface_flush**](Surfaces#cairo_surface_flush) before it reads the pixels, and [**cairo_surface_mark_dirty**](Surfaces#cairo_surface_mark_dirty) after it changes them.
<!-- /test -->

### Files and windows

<!-- test: OutputTests.PdfSurface_WritesAPdf, OutputTests.SvgSurface_WritesAnSvg, OutputTests.PsSurface_WritesPostScript, OutputTests.ScriptSurface_WritesCairoScript, OutputTests.ScriptInterpreter_IsCreatedAndDestroyed, Win32Tests.Win32Surface_DrawsIntoAnExistingDC, Win32Tests.Win32SurfaceWithDib_GivesItsDC, Win32Tests.Win32FontFace_IsMadeFromALogfont -->
What a program draws on a [PDF](PDF-Surfaces), [PostScript](PostScript-Surfaces), [SVG](SVG-Surfaces) or [script](Script-Surfaces) surface goes to a file, and the file is complete once the surface is finished or destroyed. A [Win32 surface](Win32-Surfaces) draws into a Windows device context, such as a memory DC with a 32-bit bitmap selected into it, or the DC that [**cairo_win32_surface_create_with_dib**](Win32-Surfaces#cairo_win32_surface_create_with_dib) makes. [Win32 fonts](Win32-Fonts) are made from a **LOGFONTW**, the package's [**tagLOGFONTW**](Platform-Types#tagLOGFONTW).
<!-- /test -->

### The layout of the structures

<!-- test: LayoutTests.LayoutMismatches_IsEmpty, LayoutTests.TbLayout_GivesTheSizeAndAnOffset, LayoutTests.TbLayout_UnknownName_IsMinusOne, ConstantTests.Enums_HaveTheValuesOfC -->
Each Type of the package has the size of its C structure, and its fields are at the C fields' offsets, in a 32-bit and in a 64-bit program; each enumeration has C's values. [**Cairo_LayoutCheck.LayoutMismatches**](Cairo_LayoutCheck#LayoutMismatches) checks the sizes and offsets in the program that calls it, and returns an empty string when every one matches.
<!-- /test -->

## Pages

The package's helpers:

- [**Cairo_Loader**](Cairo_Loader) -- loads the Cairo DLLs from a folder
- [**Utf8**](Utf8) -- converts between strings and the UTF-8 text that Cairo takes and returns
- [**Cairo_LayoutCheck**](Cairo_LayoutCheck) -- checks the layout of the package's structures

Drawing:

- [Drawing Context](Context) -- **cairo_t**, which draws on a surface, its state and the drawing operators
- [Paths](Paths) -- the lines, curves, rectangles and arcs that a context fills or strokes
- [Patterns](Patterns) -- the sources a context draws with: colours, gradients, surfaces and meshes
- [Regions](Regions) -- sets of rectangles in integer coordinates
- [Transformations](Transformations) -- the user space of a context: translation, scaling and rotation
- [Tags and Links](Tags-and-Links) -- hyperlinks and the structure of a PDF document
- [Text](Text) -- text drawn with Cairo's simple font functions, and glyphs
- [Raster Sources](Raster-Sources) -- patterns whose pixels a program supplies when Cairo needs them

Fonts:

- [Font Faces](Font-Faces) -- **cairo_font_face_t**, a font without a size
- [Scaled Fonts](Scaled-Fonts) -- **cairo_scaled_font_t**, a font face at a size, and its glyphs
- [Font Options](Font-Options) -- antialiasing, hinting and colour options of text
- [FreeType Fonts](FreeType-Fonts) -- font faces from FreeType and fontconfig
- [Win32 Fonts](Win32-Fonts) -- font faces from a Windows **LOGFONTW** or **HFONT**
- [DWrite Fonts](DWrite-Fonts) -- font faces from DirectWrite
- [User Fonts](User-Fonts) -- fonts whose glyphs a program draws

Surfaces:

- [Devices](Devices) -- **cairo_device_t**, what a surface draws through
- [Surfaces](Surfaces) -- **cairo_surface_t**, what a context draws on
- [Image Surfaces](Image-Surfaces) -- images in memory
- [PDF Surfaces](PDF-Surfaces) -- PDF files
- [PNG Support](PNG) -- PNG files read and written
- [PostScript Surfaces](PostScript-Surfaces) -- PostScript and EPS files
- [Recording Surfaces](Recording-Surfaces) -- drawing recorded, to be played back on another surface
- [Win32 Surfaces](Win32-Surfaces) -- Windows device contexts and bitmaps
- [SVG Surfaces](SVG-Surfaces) -- SVG files
- [Script Surfaces](Script-Surfaces) -- drawing recorded as Cairo's script
- [Tee Surfaces](Tee-Surfaces) -- one drawing sent to several surfaces
- [Surface Observer](Surface-Observer) -- the drawing operations on a surface, counted and timed

Utilities:

- [Matrices](Matrices) -- **cairo_matrix_t**, an affine transformation
- [Error Handling](Errors) -- **cairo_status_t**
- [Version Information](Version) -- the version of Cairo
- [Types](Types) -- the types the other pages share
- [Script Interpreter](Script-Interpreter) -- **cairo_script_interpreter**, which plays back Cairo's script
- [FreeType Types](FreeType-Types) -- the FreeType structures that the FreeType font functions use
- [Platform Types](Platform-Types) -- the Windows, C runtime and fontconfig types that the package declares

## See Also

- [Cairo's API reference](https://www.cairographics.org/manual/) -- the C reference that this section is derived from
- [tbBlob](https://github.com/bclothier/tbBlob) -- the generator the package is made with
- [GdiPlus](../GdiPlus/) package -- Windows GDI+, another library for two-dimensional graphics
- [Contributed Packages](..) -- the other packages from TWINSERV

## Test cases

The package's helpers, its constants and the layout of its structures are checked by the test cases in [tbCairo-tests.twinproj](tbCairo-tests.twinproj), a twinBASIC project, which needs no Cairo DLL. It uses tbCairo as a [linked package](../../../../Features/Packages/Linked#manual-management): put the package's `.twinpack` in `%APPDATA%\twinBASIC\packages`, then run the project, and each case prints whether it passes.
