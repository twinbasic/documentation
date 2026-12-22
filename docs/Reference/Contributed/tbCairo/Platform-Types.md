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

The package declares each in a module named for the header it comes from: **windef**, **wingdi**, **corecrt_wstdio** and **fontconfig**.

* TOC
{:toc}

## Structures

### tagLOGFONTW
{: #tagLOGFONTW }

Windows' [**LOGFONTW**](https://learn.microsoft.com/en-us/windows/win32/api/wingdi/ns-wingdi-logfontw), from `wingdi.h`: the attributes of a font, which [**cairo_win32_font_face_create_for_logfontw**](Win32-Fonts#cairo_win32_font_face_create_for_logfontw) takes. The package declares it under the name of its C structure, **tagLOGFONTW**, in its **wingdi** module.

| Field | Type | Description |
|:------|:-----|:------------|
| **lfHeight** | **Long** | The height of the font's cells, or with a negative value of its characters, in logical units. |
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
Dim lf As tagLOGFONTW
Dim face As String = "Segoe UI"
lf.lfHeight = -16
Utf8.RtlMoveMemory VarPtr(lf.lfFaceName(0)), StrPtr(face), LenB(face)
Dim font_face As cairo_font_face_t = cairo_win32_font_face_create_for_logfontw(lf)
```

## Handles

Each handle is an alias of **LongPtr**.

| Name | Module | Description |
|:-----|:-------|:------------|
| **HDC**{: #HDC } | **windef** | A Windows device context, such as the **hDC** of a **Form** or a **PictureBox**, or one from **GetDC** or **CreateCompatibleDC**. |
| **HFONT**{: #HFONT } | **windef** | A Windows font, such as one from **CreateFontIndirectW**. |
| **FILE**{: #FILE } | **corecrt_wstdio** | A stream of the C runtime library, which the C runtime's own functions open. A program passes the one that the DLL's C runtime opened. |
| **FcPattern**{: #FcPattern } | **fontconfig** | A pattern of fontconfig, the font-matching library that Cairo's FreeType backend uses. |

## See Also

- [FreeType Types](FreeType-Types) -- the types of the FreeType font library
- [Win32 Surfaces](Win32-Surfaces) and [Win32 Fonts](Win32-Fonts) -- what takes an **HDC**, an **HFONT** and a **LOGFONTW**
