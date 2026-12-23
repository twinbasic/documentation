---
title: Skia
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/Skia
---

# Skia module
{: .no_toc }

The **Skia** module holds every type and enumeration of the package, and two procedures of its own: [**SkiaABI**](#skiaabi), the version of the native library, and [**CheckCodecResult**](#checkcodecresult), which raises the error of an HRESULT.

A program names the types without the module, as `Dim paint As SkPaint`, and calls the two procedures the same way.

```tb check_build check_run
Dim data As SkData
Dim hr As Long
hr = data.TryMakeFromFileName(Environ$("TEMP") & "\no such file.png")
On Error Resume Next
CheckCodecResult hr, "Reading the picture"
Debug.Print Err.Number    ' 5
Debug.Print Err.Source    ' Skia
Debug.Print Err.Description    ' Reading the picture failed (HRESULT 0x80070002)
```

* TOC
{:toc}

## Procedures

### CheckCodecResult
{: .no_toc }

Raises run-time error 5 when an HRESULT is not `0`, as the methods without **Try** do. Does nothing when it is `0`.

Syntax: **CheckCodecResult** *hr*, *operation*

*hr*
: *required* A **Long**: the HRESULT, such as one that a **Try** method returns.

*operation*
: *required* A **String** naming what failed, which starts the description of the error.

The error's **Source** is `"Skia"`, and its **Description** is *operation* followed by `failed (HRESULT 0x`, the HRESULT as eight hexadecimal digits, and `)`. A program can use it to call several **Try** methods and raise one error at the end, or to raise the error after it has cleaned up.

### SkiaABI
{: .no_toc }

Returns the version of the binary interface of the native library that the package calls. **Long**.

Syntax: **SkiaABI()** **As Long**

```tb check_build check_run
Debug.Print SkiaABI()    ' 1
```

## See Also

- [Failures](./#failures) -- the errors that the package raises, and its **Try** methods
- [SkData](SkData) type
- [SkCodec](SkCodec) type
