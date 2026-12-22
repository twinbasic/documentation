---
title: libgit2tB DLL Builder
parent: libgit2tB Package
nav_order: 4
permalink: /tB/Packages/Contributed/libgit2tB/DLL-Builder
has_toc: false
---

# libgit2tB DLL Builder
{: .no_toc }

Builds `libgit2tB.dll`, the DLL the libgit2tB package declares its functions in, from libgit2 1.9.1's source, for 32-bit and 64-bit programs.

The package does not include libgit2 ([The DLL](.#the-dll)). The DLL Builder, a Node.js program, downloads libgit2's source of the version the package declares and builds it with the C compiler of Visual Studio, as a DLL that needs no other DLL beside it. The package's test cases run with the DLLs it builds.

The DLL Builder is published beside this section as <a href="libgit2tB-dll-builder.zip" download>libgit2tB-dll-builder.zip</a> ({{tbdocs:size:tB/Packages/Contributed/libgit2tB/libgit2tB-dll-builder.zip}}).

* TOC
{:toc}

## What it needs

- **Node.js** 20 or later.
- **Visual Studio** 2019 or later, with the *Desktop development with C++* workload. The DLL Builder uses the CMake that Visual Studio includes, and Microsoft's C compiler: those of the newest Visual Studio that has the C++ tools.
- **An internet connection the first time.** libgit2's source archive of the tag `v1.9.1` is downloaded from GitHub, about 7 MB, and checked against its SHA-256. It is kept, and not downloaded again.

## Running it

Extract the ZIP, and run in its folder:

```sh
node build.mjs                      # both architectures, into %TEMP%\tbdocs-libgit2tB
node build.mjs --out D:\libgit2     # into another folder
node build.mjs --arch win64         # one architecture
node build.mjs --force              # build again, even when a DLL is there
```

It writes *out*`\win32\libgit2tB.dll` and *out*`\win64\libgit2tB.dll`, each with a `build.json` that records what it was built from. A build of both takes a few minutes. Each step writes what it prints to a log in *out*`\work`, and a step that fails names its log.

A program loads the DLL of its architecture with [**libgit2tB_Loader.LoadFile**](libgit2tB_Loader#loadfile), or finds it when it is beside the program's executable.

## What it builds

libgit2 with these options of its CMake build:

| Option | Value | Gives |
|---|---|---|
| `LIBGIT2_FILENAME` | `libgit2tB` | the DLL's name, `libgit2tB.dll`, which the package's declarations name |
| `STATIC_CRT` | `ON` | the C runtime linked into the DLL |
| `USE_HTTPS` | `WinHTTP` | HTTPS through Windows' own WinHTTP |
| `USE_BUNDLED_ZLIB`, `USE_HTTP_PARSER`, `REGEX_BACKEND` | `ON`, `builtin`, `builtin` | the copies of zlib, an HTTP parser and regular expressions that libgit2 includes |
| `USE_SSH` | `OFF` | no SSH |
| `BUILD_TESTS`, `BUILD_CLI` | `OFF` | the library alone |

So the DLL needs no other DLL. Without SSH, libgit2 cannot use an `ssh://` remote; `https://`, `file://` and a local path work.

## See Also

- [libgit2tB Package](.#the-dll) -- the DLL, and where Windows looks for it
- [libgit2tB_Loader](libgit2tB_Loader) module -- loading the DLL from a folder
- [libgit2's guide to building it](https://libgit2.org/docs/guides/build-and-link/) -- the other ways to build libgit2
