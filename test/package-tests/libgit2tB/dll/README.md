# libgit2tB DLL builder

Builds `libgit2tB.dll`, the DLL that the twinBASIC package libgit2tB declares its functions in and
does not include: libgit2 1.9.1, from its source, for 32-bit and 64-bit programs.

```sh
node build.mjs                      # both architectures, into %TEMP%\tbdocs-libgit2tB
node build.mjs --out D:\libgit2     # into another folder
node build.mjs --arch win64         # one architecture
node build.mjs --force              # build again, even when a DLL is there
```

It writes `<out>\win32\libgit2tB.dll` and `<out>\win64\libgit2tB.dll`, each with a `build.json`
that records what it was built from. A program loads the DLL of its architecture with
`libgit2tB_Loader.LoadFile`, or finds it beside its executable.

## What it needs

- **Node.js** 20 or later.
- **Visual Studio** 2019 or later, with the *Desktop development with C++* workload. The build
  uses the CMake that Visual Studio includes, and Microsoft's C compiler. The newest Visual Studio
  that has the C++ tools is used.
- **An internet connection the first time**: libgit2's source archive of the tag `v1.9.1` is
  downloaded from GitHub, about 7 MB, into `<out>` and checked against its SHA-256. While the file
  is there, it is not downloaded again.

## What it does

1. Downloads and checks the archive, then unpacks it into `<out>\work\src`, without its tests and
   fuzzers, which the build does not need.
2. Configures and builds libgit2 for each architecture in `<out>\work\build-<arch>`, with these
   CMake options: the DLL named `libgit2tB` (`LIBGIT2_FILENAME`); the C runtime linked in
   (`STATIC_CRT`); HTTPS through Windows' own WinHTTP; the copies of zlib, the HTTP parser and the
   regular expressions that libgit2 includes; no SSH. So the DLL needs no other DLL beside it.
3. Copies each DLL to `<out>\<arch>`, and checks that it is a DLL of that architecture.

Each step's output is written to a log in `<out>\work`: `unpack.log`, `<arch>-configure.log` and
`<arch>-build.log`. A step that fails names its log.

Without SSH, libgit2 cannot use `ssh://` remotes; `https://`, `file://` and local paths work.

## Exit codes

| Code | Meaning |
|---|---|
| 0 | done |
| 1 | a step failed: the message says which, and names its log |
| 2 | the command line was refused |

## In the twinBASIC documentation's repository

The tool is in `test/package-tests/libgit2tB/dll/`. There it also checks each DLL against the
package's snapshot (`indexer/snapshots/contributed/libgit2tB/api.json`), and lists the functions
the package declares that the DLL does not export. The package's test cases run with the DLLs it
writes: `../environment.mjs` runs it when they are missing. The documentation publishes the folder
as `libgit2tB-dll-builder.zip` beside the libgit2tB section (`publish.json`).
