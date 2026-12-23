---
title: FreeType Types
parent: tbCairo Package
nav_order: 42
permalink: /tB/Packages/Contributed/tbCairo/FreeType-Types
has_toc: false
---

# FreeType Types
{: .no_toc }

The structures, enumerations, callbacks and handles of FreeType, the font library, that the [FreeType font functions](FreeType-Fonts) use.

The package declares them in the files `freetype.twin`, `ftimage.twin`, `ftsystem.twin` and `fttypes.twin`, one for each of FreeType's headers, so that a program can read a font face's fields: the structures, enumerations and callbacks in a module of the file's name, the handles at the file's level. It declares none of FreeType's own functions: a program that loads a font with FreeType declares them itself, from `freetype.dll`, the FreeType that Cairo uses, with the **CDecl** calling convention. [FreeType's API reference](https://freetype.org/freetype2/docs/reference/index.html) documents each type. FreeType's `FT_Long` and `FT_Pos` are a C `long`, 32 bits on Windows, so they are **Long** in 32-bit and 64-bit programs.

* TOC
{:toc}

## Structures

Each structure has the name of its C structure, with its `_`, as in FreeType's headers.

| Name | Description |
|:-----|:------------|
| **FT_BBox_**{: #FT_BBox_ } | A bounding box: **xMin**, **yMin**, **xMax** and **yMax**. |
| **FT_Bitmap_**{: #FT_Bitmap_ } | A bitmap: its number of rows, its width in pixels, its pitch in bytes, the address of its pixels, and its pixel mode. |
| **FT_Bitmap_Size_**{: #FT_Bitmap_Size_ } | One size of a font's bitmap strikes: its height, width, nominal size and pixels per EM. |
| **FT_CharMapRec_**{: #FT_CharMapRec_ } | A character map of a face: its face, its [**FT_Encoding_**](#FT_Encoding_), and its platform and encoding identifiers. |
| **FT_FaceRec_**{: #FT_FaceRec_ } | A font face: its number of faces and glyphs, its flags, family and style names (addresses of text), sizes, character maps, bounding box, metrics in font units, and its current glyph slot, size and character map. **FT_Face** is the address of one. |
| **FT_Generic_**{: #FT_Generic_ } | Data that a program attaches to a FreeType object, with an [**FT_Generic_Finalizer**](#FT_Generic_Finalizer) that frees it. |
| **FT_Glyph_Metrics_**{: #FT_Glyph_Metrics_ } | A glyph's width, height, bearings and advances, horizontal and vertical. |
| **FT_GlyphSlotRec_**{: #FT_GlyphSlotRec_ } | The glyph slot of a face, which holds the glyph loaded last: its index, metrics, advance, format, bitmap or outline. |
| **FT_ListNodeRec_**{: #FT_ListNodeRec_ } | A node of a FreeType list: the previous and next nodes and its data. |
| **FT_ListRec_**{: #FT_ListRec_ } | A FreeType list: its first and last nodes. |
| **FT_MemoryRec_**{: #FT_MemoryRec_ } | The memory functions of a FreeType library: [**FT_Alloc_Func**](#FT_Alloc_Func), [**FT_Free_Func**](#FT_Free_Func) and [**FT_Realloc_Func**](#FT_Realloc_Func), with a value for them. |
| **FT_Outline_**{: #FT_Outline_ } | A glyph's outline: its numbers of contours and points, and the addresses of its points, tags and contour ends. |
| **FT_SizeRec_**{: #FT_SizeRec_ } | A face at one size: its face and its [**FT_Size_Metrics_**](#FT_Size_Metrics_). |
| **FT_Size_Metrics_**{: #FT_Size_Metrics_ } | The metrics of a face at one size: pixels per EM, scales, ascender, descender, height and the largest advance. |
| **FT_StreamDesc_**{: #FT_StreamDesc_ } | A union of C, in the package a **LongPtr** of storage with a **Property Get** and **Property Let** for each member: **pointer**, an address, or **value**, a number. |
| **FT_StreamRec_**{: #FT_StreamRec_ } | An input stream of FreeType: its memory, size and position, and the [**FT_Stream_IoFunc**](#FT_Stream_IoFunc) and [**FT_Stream_CloseFunc**](#FT_Stream_CloseFunc) that read and close it. |
| **FT_Vector_**{: #FT_Vector_ } | A vector: **x** and **y**. |

## Enumerations

In both enumerations, each value but the one of **NONE** is a **Long** made of four letters, one in each byte, as FreeType makes them: `FT_ENCODING_UNICODE` is `&H756E6963`, the letters "unic".

### FT_Encoding_
{: #FT_Encoding_ }

The encoding of a character map. Some members are other names of the same value.

| Member | Value | Letters |
|:-------|------:|:--------|
| **FT_ENCODING_NONE**{: #FT_ENCODING_NONE } | `0` | |
| **FT_ENCODING_MS_SYMBOL**{: #FT_ENCODING_MS_SYMBOL } | `&H73796D62` | "symb" |
| **FT_ENCODING_UNICODE**{: #FT_ENCODING_UNICODE } | `&H756E6963` | "unic" |
| **FT_ENCODING_SJIS**{: #FT_ENCODING_SJIS } | `&H736A6973` | "sjis" |
| **FT_ENCODING_PRC**{: #FT_ENCODING_PRC } | `&H67622020` | "gb", then two spaces |
| **FT_ENCODING_BIG5**{: #FT_ENCODING_BIG5 } | `&H62696735` | "big5" |
| **FT_ENCODING_WANSUNG**{: #FT_ENCODING_WANSUNG } | `&H77616E73` | "wans" |
| **FT_ENCODING_JOHAB**{: #FT_ENCODING_JOHAB } | `&H6A6F6861` | "joha" |
| **FT_ENCODING_GB2312**{: #FT_ENCODING_GB2312 } | `&H67622020` | as **FT_ENCODING_PRC** |
| **FT_ENCODING_MS_SJIS**{: #FT_ENCODING_MS_SJIS } | `&H736A6973` | as **FT_ENCODING_SJIS** |
| **FT_ENCODING_MS_GB2312**{: #FT_ENCODING_MS_GB2312 } | `&H67622020` | as **FT_ENCODING_PRC** |
| **FT_ENCODING_MS_BIG5**{: #FT_ENCODING_MS_BIG5 } | `&H62696735` | as **FT_ENCODING_BIG5** |
| **FT_ENCODING_MS_WANSUNG**{: #FT_ENCODING_MS_WANSUNG } | `&H77616E73` | as **FT_ENCODING_WANSUNG** |
| **FT_ENCODING_MS_JOHAB**{: #FT_ENCODING_MS_JOHAB } | `&H6A6F6861` | as **FT_ENCODING_JOHAB** |
| **FT_ENCODING_ADOBE_STANDARD**{: #FT_ENCODING_ADOBE_STANDARD } | `&H41444F42` | "ADOB" |
| **FT_ENCODING_ADOBE_EXPERT**{: #FT_ENCODING_ADOBE_EXPERT } | `&H41444245` | "ADBE" |
| **FT_ENCODING_ADOBE_CUSTOM**{: #FT_ENCODING_ADOBE_CUSTOM } | `&H41444243` | "ADBC" |
| **FT_ENCODING_ADOBE_LATIN_1**{: #FT_ENCODING_ADOBE_LATIN_1 } | `&H6C617431` | "lat1" |
| **FT_ENCODING_OLD_LATIN_2**{: #FT_ENCODING_OLD_LATIN_2 } | `&H6C617432` | "lat2" |
| **FT_ENCODING_APPLE_ROMAN**{: #FT_ENCODING_APPLE_ROMAN } | `&H61726D6E` | "armn" |

### FT_Glyph_Format_
{: #FT_Glyph_Format_ }

The format of a glyph image.

| Member | Value | Letters |
|:-------|------:|:--------|
| **FT_GLYPH_FORMAT_NONE**{: #FT_GLYPH_FORMAT_NONE } | `0` | |
| **FT_GLYPH_FORMAT_COMPOSITE**{: #FT_GLYPH_FORMAT_COMPOSITE } | `&H636F6D70` | "comp" |
| **FT_GLYPH_FORMAT_BITMAP**{: #FT_GLYPH_FORMAT_BITMAP } | `&H62697473` | "bits" |
| **FT_GLYPH_FORMAT_OUTLINE**{: #FT_GLYPH_FORMAT_OUTLINE } | `&H6F75746C` | "outl" |
| **FT_GLYPH_FORMAT_PLOTTER**{: #FT_GLYPH_FORMAT_PLOTTER } | `&H706C6F74` | "plot" |
| **FT_GLYPH_FORMAT_SVG**{: #FT_GLYPH_FORMAT_SVG } | `&H53564720` | "SVG", then a space |

## Callbacks

Each callback is a **Delegate** with the **CDecl** calling convention.

| Name | Description |
|:-----|:------------|
| **FT_Alloc_Func**{: #FT_Alloc_Func } | Allocates a block of memory: **Function** ( *memory*, *size* ) **As LongPtr**. |
| **FT_Free_Func**{: #FT_Free_Func } | Frees a block of memory: **Sub** ( *memory*, *block* ). |
| **FT_Generic_Finalizer**{: #FT_Generic_Finalizer } | Frees the data of an [**FT_Generic_**](#FT_Generic_): **Sub** ( *object* ). |
| **FT_Realloc_Func**{: #FT_Realloc_Func } | Changes the size of a block of memory: **Function** ( *memory*, *cur_size*, *new_size*, *block* ) **As LongPtr**. |
| **FT_Stream_CloseFunc**{: #FT_Stream_CloseFunc } | Closes a stream: **Sub** ( *stream* ). |
| **FT_Stream_IoFunc**{: #FT_Stream_IoFunc } | Reads from a stream: **Function** ( *stream*, *offset*, *buffer*, *count* ) **As Long**. |

## Handles

Each handle is an alias of **LongPtr**: the address of a FreeType object.

| Name | Description |
|:-----|:------------|
| **FT_CharMap**{: #FT_CharMap } | A character map, an [**FT_CharMapRec_**](#FT_CharMapRec_). |
| **FT_Driver**{: #FT_Driver } | A font driver. |
| **FT_Face**{: #FT_Face } | A font face, an [**FT_FaceRec_**](#FT_FaceRec_), which [**cairo_ft_font_face_create_for_ft_face**](FreeType-Fonts#cairo_ft_font_face_create_for_ft_face) takes. |
| **FT_Face_Internal**{: #FT_Face_Internal } | The internal data of a face. |
| **FT_GlyphSlot**{: #FT_GlyphSlot } | A glyph slot, an [**FT_GlyphSlotRec_**](#FT_GlyphSlotRec_). |
| **FT_Library**{: #FT_Library } | A FreeType library instance. |
| **FT_ListNode**{: #FT_ListNode } | A list node, an [**FT_ListNodeRec_**](#FT_ListNodeRec_). |
| **FT_Memory**{: #FT_Memory } | The memory functions, an [**FT_MemoryRec_**](#FT_MemoryRec_). |
| **FT_Size**{: #FT_Size } | A face at one size, an [**FT_SizeRec_**](#FT_SizeRec_). |
| **FT_Size_Internal**{: #FT_Size_Internal } | The internal data of a size. |
| **FT_Slot_Internal**{: #FT_Slot_Internal } | The internal data of a glyph slot. |
| **FT_Stream**{: #FT_Stream } | A stream, an [**FT_StreamRec_**](#FT_StreamRec_). |
| **FT_SubGlyph**{: #FT_SubGlyph } | A subglyph of a composite glyph. |

## See Also

- [FreeType Fonts](FreeType-Fonts) -- Cairo's font faces from FreeType
- [The layout of the structures](.#the-layout-of-the-structures)
