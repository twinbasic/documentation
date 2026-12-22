---
title: Cairo_Loader
parent: tbCairo Package
nav_order: 1
permalink: /tB/Packages/Contributed/tbCairo/Cairo_Loader
---

# Cairo_Loader module
{: .no_toc }

Loads the Cairo DLLs from a folder, before the program's first call to Cairo.

A Declare of the package binds to its DLL the first time the program calls it. Windows looks for the DLL in the folder of the program's executable, the system folders, the current folder and the folders of the `PATH`, never in a subfolder. Calling **Cairo_Loader** is optional: a program that ships the DLLs beside its executable needs none of it. A program that keeps them elsewhere calls [**Load**](#Load) or [**LoadFile**](#LoadFile) first, and so does a program run in the IDE, which runs inside the compiler's process, whose executable is in the `bin` folder of the twinBASIC install. Each Declare then binds to the DLL already loaded. A DLL loaded by **Cairo_Loader** loads the DLLs it needs from its own folder first.

The DLLs are `cairo-2.dll` and `cairo-script-interpreter-2.dll`, in that order ([The Cairo DLLs](.#the-cairo-dlls)).

* TOC
{:toc}

## Load
{: #Load }

Loads both Cairo DLLs from a folder, each from its subfolder for the program's architecture when the DLL is there, and returns the module handle of `cairo-2.dll`.

Syntax: **Load**( *folder* )

*folder*
: *required* A **String**: the full path of the folder that holds the DLLs. A backslash or slash at its end is ignored.

For each DLL, **Load** loads `folder\win32\<dll>` in a 32-bit program, or `folder\win64\<dll>` in a 64-bit one, when that file is there; otherwise it loads `folder\<dll>`. A file in the subfolder that is there but cannot be loaded raises the error: **Load** does not then try the folder itself.

**Load** needs both DLLs. When one of them cannot be loaded, it raises the error `vbObjectError + &H2701`, whose description names the DLL and each path it tried, with the Windows error code of a file that is there or "not found". A DLL that **Load** loaded before the error stays loaded. A program that ships `cairo-2.dll` without the script interpreter loads it with [**LoadFile**](#LoadFile).

```
cannot load cairo-2.dll: tried C:\Libs\cairo\win64\cairo-2.dll (not found); C:\Libs\cairo\cairo-2.dll (not found)
```

## LoadFile
{: #LoadFile }

Loads one DLL from its full path, and returns its module handle.

Syntax: **LoadFile**( *path* )

*path*
: *required* A **String**: the full path of the DLL.

A program calls **LoadFile** once for each DLL it uses, `cairo-2.dll` before `cairo-script-interpreter-2.dll`. When the DLL cannot be loaded, **LoadFile** raises the error `vbObjectError + &H2701`, whose description names the path and the Windows error code: `cannot load C:\Libs\cairo-2.dll (Windows error 126)`.

## IsLoaded
{: #IsLoaded }

Returns **True** when both Cairo DLLs are loaded in the program's process, and **False** when one of them is not, `cairo-script-interpreter-2.dll` included.

Syntax: **IsLoaded**()

## Example

This example loads the DLLs from a folder `cairo` beside the project or the executable, which holds `win32` and `win64` subfolders with both DLLs and the DLLs they need:

```tb check_build
If Not Cairo_Loader.IsLoaded() Then Cairo_Loader.Load App.Path & "\cairo"
Debug.Print Utf8.FromUtf8(cairo_version_string())
```

## See Also

- [The Cairo DLLs](.#the-cairo-dlls) -- the DLLs a program supplies
- [Version Information](Version) -- the version of the DLL a program runs with
