---
title: libgit2tB_Loader
parent: libgit2tB Package
nav_order: 2
permalink: /tB/Packages/Contributed/libgit2tB/libgit2tB_Loader
has_toc: false
---

# libgit2tB_Loader module
{: .no_toc }

Loads `libgit2tB.dll` from a folder the program chooses, before the first call of a libgit2 function.

Every function of the package is declared in a DLL named `libgit2tB` (`Lib "libgit2tB"`), which the package does not include: the program supplies it ([The DLL](.#the-dll)). Without this module, Windows looks for the DLL at the first call, in the folder of the program's executable, the system folders, the current folder and the folders of the **PATH** environment variable, and never in their subfolders. For a twinBASIC DLL or add-in, the executable is the host application's.

<!-- test: LoaderTests.LoadFile_DeclaresBindToTheDllLoaded -->
Once this module has loaded `libgit2tB.dll`, every declaration of the package calls the DLL it loaded: Windows finds a module of that name already loaded before it searches anywhere. Calling the module is optional, and needed only when the DLL is not where Windows looks.
<!-- /test -->

* TOC
{:toc}

## Load

Loads the DLL of the running architecture from a folder, and returns its module handle.

Syntax: **libgit2tB_Loader.Load(** *folder* **)** **As LongPtr**

*folder*
: *required* A **String** naming the folder. A `\` or `/` at its end is ignored.

**Load** is meant to load *folder*`\win32\libgit2tB.dll` in a 32-bit program, or *folder*`\win64\libgit2tB.dll` in a 64-bit one, when that file exists, and *folder*`\libgit2tB.dll` otherwise. So one folder can hold the DLL of each architecture, and the same code loads the right one in either build. A DLL that the loaded one needs is looked for in the loaded one's folder first.

<!-- test: LoaderTests.Load_LoadsTheDllOfTheRunningArchitecture, LoaderTests.Load_TrailingSeparatorIsAccepted -->
> [!NOTE] 0.0.0.1
> **Load** looks for files named `libgit2tB` with no extension: *folder*`\win32\libgit2tB`, *folder*`\win64\libgit2tB` and *folder*`\libgit2tB`. It does not find `libgit2tB.dll`, and raises its error even when the DLL is in the folder. [**LoadFile**](#loadfile), given the DLL's full path, loads it.

<!-- test: LoaderTests.Load_FolderWithoutTheDll_RaisesAnErrorNamingEachPath -->
When the DLL cannot be loaded, **Load** raises error `vbObjectError + &H2701` (-2147211519), and its description names each path it tried: with `(not found)` for a file that is not there, or with the Windows error number for one that Windows could not load. A file in the architecture's folder that exists but does not load is not passed over for the file in *folder* itself, which might be the DLL of the other architecture.
<!-- /test -->

## LoadFile

<!-- test: LoaderTests.LoadFile_LoadsThatFile, LoaderTests.LoadFile_MissingFile_RaisesAnErrorNamingThePath -->
Loads the DLL from one full path, and returns its module handle.

Syntax: **libgit2tB_Loader.LoadFile(** *path* **)** **As LongPtr**

*path*
: *required* A **String** naming the file, `libgit2tB.dll` of the running architecture. The file's name must be `libgit2tB.dll`: the declarations find the DLL by that name.

When the file cannot be loaded, **LoadFile** raises error `vbObjectError + &H2701`, and its description names the path and the Windows error number.
<!-- /test -->

## IsLoaded

<!-- test: LoaderTests.LoadFile_LoadsThatFile -->
Returns **True** when a module named `libgit2tB` is loaded in the process.

Syntax: **libgit2tB_Loader.IsLoaded()** **As Boolean**
<!-- /test -->

## Example

This loads the DLL from a folder named `libgit2` beside the program, which holds `win32\libgit2tB.dll` and `win64\libgit2tB.dll`, then starts libgit2.

```tb check_build
#If Win64 Then
    Const DLL_FOLDER As String = "\libgit2\win64"
#Else
    Const DLL_FOLDER As String = "\libgit2\win32"
#End If
If Not libgit2tB_Loader.IsLoaded() Then libgit2tB_Loader.LoadFile App.Path & DLL_FOLDER & "\libgit2tB.dll"
git_libgit2_init
' ... calls of libgit2 ...
git_libgit2_shutdown
```

## See Also

- [libgit2tB Package](.#the-dll) -- the DLL, and how it is built
- [Calling libgit2](Calling) -- starting libgit2, and the rules of every call
