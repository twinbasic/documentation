---
title: Utf8
parent: tbCairo Package
nav_order: 2
permalink: /tB/Packages/Contributed/tbCairo/Utf8
---

# Utf8 module
{: .no_toc }

Converts between twinBASIC's strings and the UTF-8 text that Cairo takes and returns through pointers.

Cairo takes text as the address of UTF-8 bytes ended by a NUL byte, and the package declares each text parameter as a **LongPtr** ([Text](.#text)). [**ToUtf8**](#ToUtf8) makes the bytes, and the program passes the address of the first one; [**FromUtf8**](#FromUtf8) reads the text at an address Cairo returns.

* TOC
{:toc}

## ToUtf8
{: #ToUtf8 }

Returns a string as UTF-8 bytes, followed by a NUL byte.

Syntax: **ToUtf8**( *s* )

*s*
: *required* A **String**.

**ToUtf8** returns a **Byte** array whose lower bound is 0: the string's UTF-8 bytes, then a byte 0. An empty string gives one byte, the 0. A program passes `VarPtr(b(0))` of the array where Cairo takes text, and keeps the array while Cairo reads it, which is during the call:

```tb check_build
Private Sub ShowWord(ByVal cr As cairo_t)
    Dim text() As Byte = Utf8.ToUtf8("Grüße")
    cairo_show_text cr, VarPtr(text(0))
End Sub
```

The length that a function such as [**cairo_show_text_glyphs**](Text#cairo_show_text_glyphs) takes in bytes is `UBound(text)`: the bytes less the NUL.

## FromUtf8
{: #FromUtf8 }

Returns the text at the address of UTF-8 bytes ended by a NUL byte.

Syntax: **FromUtf8**( *p* )

*p*
: *required* A **LongPtr**: the address of the first byte, such as one that [**cairo_status_to_string**](Errors#cairo_status_to_string) or [**cairo_version_string**](Version#cairo_version_string) returns.

**FromUtf8** returns **vbNullString** when *p* is 0, and an empty string when the first byte is the NUL.

## FromWide
{: #FromWide }

Returns the text at the address of UTF-16 characters ended by a NUL character, as Windows' wide strings are.

Syntax: **FromWide**( *p* )

*p*
: *required* A **LongPtr**: the address of the first character.

**FromWide** returns **vbNullString** when *p* is 0.

## RtlMoveMemory
{: #RtlMoveMemory }

Copies bytes from one address to another: Windows' **RtlMoveMemory**, from `kernel32.dll`.

Syntax: **RtlMoveMemory** *Destination*, *Source*, *Length*

*Destination*
: *required* A **LongPtr**: the address to copy to.

*Source*
: *required* A **LongPtr**: the address to copy from.

*Length*
: *required* A **LongPtr**: the number of bytes.

A program copies a structure that Cairo allocated into a variable of its Type to read it ([Numbers, structures and arrays](.#numbers-structures-and-arrays)):

```tb check_build
Private Sub PrintPathLength(ByVal cr As cairo_t)
    Dim p As LongPtr = cairo_copy_path(cr)
    Dim path As cairo_path_t
    Utf8.RtlMoveMemory VarPtr(path), p, LenB(path)
    Debug.Print path.num_data
    cairo_path_destroy ByVal p
End Sub
```

## See Also

- [Text](.#text) -- how Cairo takes and returns text
