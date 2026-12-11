---
title: "Sample 18: Static Library Example (libdeflate)"
parent: Samples
grand_parent: Tutorials
nav_order: 21
permalink: /Tutorials/Samples/Static-Library-libdeflate
---

# Sample 18: Static Library Example (libdeflate)
{: .no_toc }

**Static Library Example (libdeflate)** links the libdeflate compression library into a twinBASIC program, from precompiled `.a` files. The program compresses a string with the DEFLATE algorithm, expands it again, and prints the bytes of each. The built EXE needs no DLL. The sample shows how a C library that works on buffers is called from twinBASIC: byte arrays passed by address, sizes passed as pointer-sized numbers, and objects that the library allocates and the program must free.

![Sample 18 in the code editor: the Import Library of the static libdeflate library for each platform and the first Declare statements, over the DEBUG CONSOLE showing the compressed and decompressed bytes and text.](Images/Sample_18.png){:width="933" height="560"}

The sample's folder in the repository is [Sample 18. Static Library Example (libdeflate)](https://github.com/twinbasic/samples/tree/main/Sample%2018.%20%20%20%20Static%20Library%20Example%20%28libdeflate%29). To open it in the IDE, choose it in the **Samples** section of **New / Open Project**; [Samples](../../tB/IDE/Starting/Samples) describes the dialog.

[Sample 17](Static-Library-SQLite) links SQLite from `.obj` files, and explains the declarations and the Windows conversions at more length. The basics of the `Declare` statement are in [Sample 2](GetIPAddresses). The reference for the statements is [Static Linking of OBJ and LIB Files](../../Features/Advanced/Static-Linking).

- TOC
{:toc}

## What it needs and how to run it

The sample is a Standard EXE, and the library files are in the project, so it needs nothing installed. Press **Start** (<kbd>F5</kbd>). The program runs `Sub Main`, writes the bytes to the [DEBUG CONSOLE](../../tB/IDE/Debugging/Debug-Console), and ends with a message box that shows the expanded text.

[**Debug.Print**](../../tB/Modules/Debug#print) writes nothing in a built EXE, so the EXE shows only the message box.

<!-- test: none -- no reproducer project yet; the crash depends on the sample's 32-bit libdeflate_32.a -->
> [!WARNING] BETA 1055
> Choose **win64** in the [build configuration](../../tB/IDE/Building/Build-Configuration) box before you press **Start**. In the default **win32** configuration the program ends with `NATIVE EXCEPTION: ACCESS_VIOLATION`, most often in `DeflateData`, at the call of `libdeflate_alloc_compressor`, right after `INPUT LEN: 170`, and in some runs later, in `InflateData`. The declarations are not the cause: the function takes one `int`, and the names in `libdeflate_32.a` are undecorated, which is `CDecl`. The crash is in the library call, in a 32-bit build only, for some compression levels, such as 1, 2 and 6, and the sample's own level, 12, among them.

The library is under the MIT licence. Its text is in the project's `COPYING.md`, and the licence asks for its notice to accompany copies of the library.

## Import the library

The project's `Miscellaneous` folder holds `libdeflate_32.a` and `libdeflate_64.a`, the precompiled libraries of libdeflate version 1.19 from its releases page on GitHub, one for each architecture. A `.a` file is an archive of object files, as the GNU compiler tools make it, and an **Import Library** statement takes it as it is:

```tb inert=external
#If Win64 Then
    Import Library "/Miscellaneous/libdeflate_64.a" As libdeflate Link "stdlib"
#Else
     Import Library "/Miscellaneous/libdeflate_32.a" As libdeflate Link "stdlib"
#End If
```

The statement stands at the top of the file, outside the module. `#If Win64` chooses the file for the build's architecture. `As libdeflate` names the library, and `Link "stdlib"` says that the library needs only the C runtime functions that twinBASIC provides. [Sample 17](Static-Library-SQLite#import-the-object-files) explains each part.

## Declare the functions

libdeflate's C header defines the functions, and the sample declares the ones it uses, with the C types written as twinBASIC types:

```tb inert=external
Enum libdeflate_result
    LIBDEFLATE_SUCCESS = 0
    LIBDEFLATE_BAD_DATA = 1
    LIBDEFLATE_SHORT_OUTPUT = 2
    LIBDEFLATE_INSUFFICIENT_SPACE = 3
End Enum

Declare PtrSafe Function libdeflate_alloc_compressor CDecl Lib libdeflate (ByVal compression_level As Long) As LongPtr
Declare PtrSafe Function libdeflate_deflate_compress_bound CDecl Lib libdeflate (ByVal compressor As LongPtr, ByVal in_nbytes As LongPtr) As LongPtr
Declare PtrSafe Function libdeflate_deflate_compress CDecl Lib libdeflate (ByVal compressor As LongPtr, input As Any, ByVal in_nbytes As LongPtr, out As Any, ByVal out_nbytes_avail As LongPtr) As LongPtr
Declare PtrSafe Sub libdeflate_free_compressor CDecl Lib libdeflate (ByVal compressor As LongPtr)
```

How each C type maps:

| In the C header | In the declaration | Why |
|---|---|---|
| `struct libdeflate_compressor *` | `LongPtr` | A pointer to a structure that the library owns. The program never looks inside; it keeps the pointer and gives it back, as a *handle*. |
| `size_t` | `LongPtr` | `size_t` is 4 bytes in a 32-bit build and 8 in a 64-bit build, and so is a **LongPtr**. |
| `int` | `Long` | The same size in both builds. |
| `const void *` and `void *` | `As Any`, by reference | The address of the argument. |
| `enum libdeflate_result` | The **Enum** of the same name | An **Enum** is a **Long**, as a C `enum` is an `int`. |
| A function with no result (`void`) | **Sub** | |

`CDecl` is C's calling convention, and the declarations are `PtrSafe` so that they work in both architectures; see [Sample 17](Static-Library-SQLite#declare-the-functions).

### Passing a buffer

The two buffer parameters, `input` and `out`, are declared `As Any` and left to the default `ByRef`. An `As Any` parameter takes the address of whatever the call passes, with no check of its type. The call passes the first element of an array, and the library reads or writes from that address on:

```tb inert=external
libdeflate_deflate_compress(compressor, input_data(0), input_size, compressed_data(0), max_compressed_size)
```

The array must be sized before the call, because the library cannot grow it. It must also hold at least one element, since `input_data(0)` of an empty array is an error.

## Compress

`DeflateData` follows the shape of every library that allocates an object, uses it and gives it back:

```tb inert=external
Function DeflateData(input_data() As Byte, ByVal input_size As LongPtr, compressed_data() As Byte) As LongPtr
    Dim compressor As LongPtr = libdeflate_alloc_compressor(12) ' max compression level is 12
    Dim max_compressed_size As LongPtr = libdeflate_deflate_compress_bound(compressor, input_size)
    ReDim compressed_data(CLng(max_compressed_size) - 1)
    Dim compressed_size As LongPtr = libdeflate_deflate_compress(compressor, input_data(0), input_size, compressed_data(0), max_compressed_size)
    libdeflate_free_compressor(compressor)
    ReDim Preserve compressed_data(CLng(compressed_size) - 1)
    Return compressed_size
End Function
```

1. **Allocate.** `libdeflate_alloc_compressor` makes a compressor. The argument is the *level*: 1 is the fastest and 12, the sample's choice, gives the smallest output and is the slowest.
2. **Size the output.** The program cannot know the compressed size before compressing, so `libdeflate_deflate_compress_bound` returns the most it can be, for an input of that length. The sample sizes the array to the bound.
3. **Compress.** The function returns the number of bytes it wrote.
4. **Free.** `libdeflate_free_compressor` releases the compressor. The library allocated it, so the library must free it, and a pointer is not a twinBASIC object that frees itself.
5. **Trim.** `ReDim Preserve` cuts the array to the bytes that were written. The sizes are **LongPtr**, and an array's bounds are **Long**, so `CLng` converts them.

[**ReDim**](../../tB/Core/ReDim) changes an array's size, and `Preserve` keeps its contents.

## Expand

`InflateData` runs the steps in the other direction. Its caller must know the size of the original data, because DEFLATE does not store it:

```tb inert=external
Function InflateData(compressed_data() As Byte, ByVal compressed_size As LongPtr, decompressed_data() As Byte, ByVal expectedOutputSize As LongPtr) As LongPtr
    ReDim decompressed_data(CLng(expectedOutputSize))
    Dim decompressor As LongPtr = libdeflate_alloc_decompressor()
    Dim decompressed_size As LongPtr
    libdeflate_deflate_decompress(decompressor, compressed_data(0), compressed_size, decompressed_data(0), expectedOutputSize, decompressed_size)
    libdeflate_free_decompressor(decompressor)
    Debug.Assert decompressed_size = expectedOutputSize
    Return decompressed_size
End Function
```

The last parameter of `libdeflate_deflate_decompress` is `ByRef actual_out_nbytes_ret As LongPtr`. It is C's `size_t *`: the library writes the number of bytes it produced into the variable, as an *out* parameter.

## The program

`Main` builds the input from a string:

```tb inert=external
Dim input_data() As Byte
input_data = "Hello there from twinBASIC!" & vbCrLf & "Hello there from twinBASIC!" & vbCrLf & "Hello there from twinBASIC!"
Dim input_size As LongPtr = UBound(input_data) + 1
Debug.Print "INPUT LEN: " & input_size
```

Assigning a **String** to a **Byte** array copies the string's characters, two bytes each. The 85 characters become 170 bytes, and `UBound(input_data) + 1` is the number of bytes, 170. The compressor sees UTF-16 text, which contains a zero byte after each ASCII letter. The program expands the bytes back to the same string. A program that exchanges compressed data with another program must agree with it on the encoding. To compress UTF-8 text, convert the string first, as [Sample 17](Static-Library-SQLite#where-the-sample-takes-a-shortcut) shows.

The console then shows the sizes and the first bytes of each stage:

```text
INPUT LEN: 170
COMPRESSED DATA (54bytes): F3 60 48 65 C8 01 C2 7C 06 05 86 12 86 C 20 AF 08 88 15 18 D2 80 ...
```

The DEFLATE stream is *raw*: it has no header and no checksum. libdeflate has separate functions for the zlib and gzip formats, which wrap the same compressed data in a header and a checksum; use one of them for data that another program reads.

## Where the sample takes a shortcut

**The results are not checked.** The decompressor returns a **libdeflate_result**, and the sample declares the **Enum** and then discards the value. Data that is damaged or too long for the buffer is found only by a `Debug.Assert`, which a built EXE ignores. The allocation functions return a null pointer when they fail. Check each:

```tb inert=external
Function InflateData(compressed_data() As Byte, ByVal compressed_size As LongPtr, decompressed_data() As Byte, ByVal expectedOutputSize As LongPtr) As LongPtr
    ReDim decompressed_data(CLng(expectedOutputSize) - 1)
    Dim decompressor As LongPtr = libdeflate_alloc_decompressor()
    If decompressor = 0 Then Err.Raise 7        ' Out of memory
    Dim decompressed_size As LongPtr
    Dim result As libdeflate_result = libdeflate_deflate_decompress(decompressor, compressed_data(0), compressed_size, decompressed_data(0), expectedOutputSize, decompressed_size)
    libdeflate_free_decompressor(decompressor)
    If result <> LIBDEFLATE_SUCCESS Then Err.Raise 5, , "libdeflate result " & result
    Return decompressed_size
End Function
```

The version here frees the decompressor before it tests the result, so that an error does not leave it allocated.

**The output array has one element too many.** `ReDim decompressed_data(CLng(expectedOutputSize))` makes an array with the bounds `0` to `expectedOutputSize`, which is `expectedOutputSize + 1` elements. The library never writes the last one. The upper bound is the size minus one, as the version above has it, and as `DeflateData` writes it.

**`ReportData` prints some bytes with one digit.** The sample pads a byte to two digits when it is below 10, but the bytes 10 to 15, `A` to `F`, also have one hexadecimal digit: the output above shows `C` where `0C` is meant. Pad to the width, and not by the value:

```tb check_build
Sub ReportData(ByVal reportName As String, data() As Byte, ByVal length As LongPtr)
    Debug.Print reportName & " DATA (" & length & " bytes): ";
    Dim byteIndex As Long
    For byteIndex = 0 To CLng(length) - 1
        Debug.Print Right$("0" & Hex(data(byteIndex)), 2) & " ";
        If byteIndex >= 21 Then
            Debug.Print "...";
            Exit For
        End If
    Next
    Debug.Print
End Sub
```

A trailing semicolon on a **Debug.Print** keeps the line open for the next one, which is how the sample prints a line one byte at a time; [**Debug.Print**](../../tB/Modules/Debug#print) describes it.

**An unused declaration has the wrong type.** The sample declares `libdeflate_crc32` with `ByVal len As Long`, but the C parameter is a `size_t`. In a 64-bit build a **Long** is only half of it. The function is not called, so nothing goes wrong, but a copy of the line into a program that calls it would. Declare it with **LongPtr**, like the other sizes: `ByVal length As LongPtr`.

## Where to go next

- [Static Linking of OBJ and LIB Files](../../Features/Advanced/Static-Linking) lists the errors the compiler gives, the library files that cannot be linked and how to compile your own.
- [Sample 17: SQLite](Static-Library-SQLite) shows pointers that C writes, text in UTF-8 and the C calling convention at more length.
- [Enhanced API Declarations](../../Features/Advanced/API-Declarations) describes the calling conventions and `DeclareWide`.
- [64-bit](../../Features/64bit) describes `LongPtr` and `PtrSafe`.
- [Arrays](../Arrays) is a tutorial on twinBASIC arrays.
