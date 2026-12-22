---
title: Platform Types
parent: tbCairo Package
nav_order: 43
permalink: /tB/Packages/Contributed/tbCairo/Platform-Types
has_toc: false
---

# Platform Types
{: .no_toc }

The types of Windows, the C runtime library and fontconfig that Cairo's functions take.

The package declares each in a file named for the header it comes from: `windef.twin`, `wingdi.twin`, `corecrt_wstdio.twin` and `fontconfig.twin`. A structure is in the file's module, a handle at the file's level.

* TOC
{:toc}

## Structures

### tagLOGFONTW
{: #tagLOGFONTW }

Windows' [**LOGFONTW**](https://learn.microsoft.com/en-us/windows/win32/api/wingdi/ns-wingdi-logfontw), from `wingdi.h`: the attributes of a font, which [**cairo_win32_font_face_create_for_logfontw**](Win32-Fonts#cairo_win32_font_face_create_for_logfontw) takes. The package declares it under the name of its C structure, **tagLOGFONTW**, in its **wingdi** module.

| Field | Type | Description |
|:------|:-----|:------------|
| **lfHeight** | **Long** | The height, in logical units: a positive value is the height of the character cells, a negative value the height of the characters, and 0 a default height. |
| **lfWidth** | **Long** | The average width of its characters, or 0 for the width that matches the height. |
| **lfEscapement** | **Long** | The angle of a line of text, in tenths of a degree. |
| **lfOrientation** | **Long** | The angle of each character's base line, in tenths of a degree. |
| **lfWeight** | **Long** | The weight, from 0 to 1000: 400 is normal and 700 bold. |
| **lfItalic** | **Byte** | Nonzero for an italic font. |
| **lfUnderline** | **Byte** | Nonzero for an underlined font. |
| **lfStrikeOut** | **Byte** | Nonzero for a font struck out. |
| **lfCharSet** | **Byte** | The character set. |
| **lfOutPrecision** | **Byte** | How closely the font found must match the height, width, orientation and pitch asked for. |
| **lfClipPrecision** | **Byte** | How characters are clipped. |
| **lfQuality** | **Byte** | The quality of the output, such as antialiased or ClearType. |
| **lfPitchAndFamily** | **Byte** | The pitch and the family of the font. |
| **lfFaceName(0 To 31)** | **Integer** | The typeface's name, as UTF-16 characters ended by a 0, at most 32 of them with the 0. |

A program copies the name into **lfFaceName** from a string:

```tb check_build
Private Sub ShowInSegoeUI(ByVal cr As cairo_t)
    Dim lf As tagLOGFONTW
    Dim face As String = "Segoe UI"
    lf.lfHeight = -16
    Utf8.RtlMoveMemory VarPtr(lf.lfFaceName(0)), StrPtr(face), LenB(face)
    Dim font_face As cairo_font_face_t = cairo_win32_font_face_create_for_logfontw(lf)
    cairo_set_font_face cr, font_face
    cairo_font_face_destroy font_face   ' the context keeps a reference of its own
End Sub
```

## Handles

Each handle is an alias of **LongPtr**.

| Name | File | Description |
|:-----|:-----|:------------|
| **HDC**{: #HDC } | `windef.twin` | A Windows device context, such as the **hDC** of a **Form** or a **PictureBox**, or one from **GetDC** or **CreateCompatibleDC**. |
| **HFONT**{: #HFONT } | `windef.twin` | A Windows font, such as one from **CreateFontIndirectW**. |
| **FILE**{: #FILE } | `corecrt_wstdio.twin` | A stream of the C runtime library. It must come from the C runtime that the DLL uses: for Cairo built with vcpkg, the Universal C Runtime (`ucrtbase.dll`), not `msvcrt.dll`. |
| **FcPattern**{: #FcPattern } | `fontconfig.twin` | A pattern of fontconfig, the font-matching library that Cairo's FreeType backend uses. |

## See Also

- [FreeType Types](FreeType-Types) -- the types of the FreeType font library
- [Win32 Surfaces](Win32-Surfaces) and [Win32 Fonts](Win32-Fonts) -- what takes an **HDC**, an **HFONT** and a **LOGFONTW**
