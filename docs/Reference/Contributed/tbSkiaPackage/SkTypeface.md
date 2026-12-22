---
title: SkTypeface
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkTypeface
attribution: skia
---

# SkTypeface type
{: .no_toc }

An **SkTypeface** is one face of a font family: the family in one weight, width and slant, such as Arial Bold Italic. It gives the shapes of the glyphs, at no particular size; an [**SkFont**](SkFont) uses it at a size.

A typeface comes from the fonts installed in Windows, by its family name and style, with [**MakeFromName**](#makefromname) or [**SkFontMgr.MatchFamilyStyle**](SkFontMgr#matchfamilystyle), or from a font file or the bytes of one, with [**MakeFromFile**](#makefromfile) and [**MakeFromData**](#makefromdata).

```tb check_build check_run
Dim face As SkTypeface
face.MakeFromName "Arial", 700, 5, SkFontSlant.Italic
Debug.Print face.GetFamilyName()    ' Arial

Dim style As SkFontStyle
face.GetFontStyle style
Debug.Print style.Weight & " " & style.Slant    ' 700 1

Dim font As SkFont
font.SetTypeface face
font.SetSize 20
```

A typeface cannot change once it is made. An **SkTypeface** is copied with [**CopyFrom**](#copyfrom), and the copy shares the same typeface, which lasts until no variable holds it. Pass a typeface **ByRef**, as every member of the package does. The [conventions](./#conventions) of the package say why.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the variable hold the same typeface as another, in place of the typeface it held.

Syntax: *typeface*.**CopyFrom** *source*

*source*
: *required* The **SkTypeface** to share. One that holds no typeface leaves the variable holding none.

### CopyFromHandle
{: .no_toc }

Makes the variable hold the typeface at an address, in place of the typeface it held. An address of `0` leaves it holding none.

Syntax: *typeface*.**CopyFromHandle** *source*

*source*
: *required* A **LongPtr** giving the address of a typeface's object of Skia, as a **Handle** method returns it.

It exists for the package's own use, as [**SkFont.GetTypeface**](SkFont#gettypeface) does. The [conventions](./#conventions) say why a program has no use for an address.

### CountGlyphs
{: .no_toc }

Returns the number of glyphs in the typeface. **Long**.

Syntax: *typeface*.**CountGlyphs()** **As Long**

### Dispose
{: .no_toc }

Releases the typeface. It is also released when the variable goes out of scope. The [conventions](./#conventions) say more.

Syntax: *typeface*.**Dispose**

### GetFaceIndex
{: .no_toc }

Returns the index of the typeface in its font file. **Long**. A file of one face has only the face `0`; a font collection, a `.ttc` file, has several.

Syntax: *typeface*.**GetFaceIndex()** **As Long**

### GetFamilyName
{: .no_toc }

Returns the family name of the typeface, such as `Arial`. **String**. The language of the name is the one that Windows chooses.

Syntax: *typeface*.**GetFamilyName()** **As String**

### GetFontStyle
{: .no_toc }

Fills an [**SkFontStyle**](SkFontStyle) with the typeface's own weight, width and slant.

Syntax: *typeface*.**GetFontStyle** *style*

*style*
: *required* The **SkFontStyle** to fill.

The style is that of the face found, which can differ from the one asked for: Arial asked for with a weight of 650 gives its bold face, 700.

### GetUnitsPerEm
{: .no_toc }

Returns the number of units per em of the typeface: the size of the em in the units in which the glyphs were designed. **Long**.

Syntax: *typeface*.**GetUnitsPerEm()** **As Long**

### Handle
{: .no_toc }

Returns the address of the typeface's object of Skia, or `0` when the variable holds none. **LongPtr**.

Syntax: *typeface*.**Handle()** **As LongPtr**

The package uses the address when it draws and measures. The [conventions](./#conventions) say why a program has no use for it.

### MakeFromData
{: .no_toc }

Makes a typeface from the bytes of a font file, in place of the typeface the variable held.

Syntax: *typeface*.**MakeFromData** *data* [, *faceIndex* ]

*data*
: *required* An [**SkData**](SkData) holding the bytes of a font file, such as a `.ttf` or `.ttc` file. Bytes that are not a font raise run-time error 5.

*faceIndex*
: *optional* A **Long** giving the index of the face in a font collection. `0` by default, which is the only face of a file that holds one. An index that the file does not have raises run-time error 5.

### MakeFromFile
{: .no_toc }

Makes a typeface from a font file, in place of the typeface the variable held.

Syntax: *typeface*.**MakeFromFile** *filename* [, *faceIndex* ]

*filename*
: *required* A **String** giving the path of a font file, such as `Environ$("WINDIR") & "\Fonts\arial.ttf"`. A file that cannot be read, or that is not a font, raises run-time error 5.

*faceIndex*
: *optional* A **Long** giving the index of the face in a font collection, a `.ttc` file. `0` by default. An index that the file does not have raises run-time error 5.

The method reads the file with [**SkData.MakeFromFileName**](SkData#makefromfilename) and then calls [**MakeFromData**](#makefromdata).

### MakeFromName
{: .no_toc }

Makes the installed typeface of a family that is nearest to a weight, width and slant, in place of the typeface the variable held.

Syntax: *typeface*.**MakeFromName** *familyName* [, *weight* ] [, *fontWidth* ] [, *slant* ]

*familyName*
: *required* A **String** giving the name of an installed font family, such as `Arial` or `Segoe UI`. An empty string gives Segoe UI. A family that is not installed raises run-time error 5.

*weight*
: *optional* A **Long** from 1 to 999: 400 is normal, 700 bold. `400` by default. [**SkFontStyle**](SkFontStyle#weight) lists the usual values.

*fontWidth*
: *optional* A **Long** from 1, the most condensed, to 9, the most expanded: 5 is normal. `5` by default.

*slant*
: *optional* An [**SkFontSlant**](Enumerations/SkFontSlant). **Upright** by default.

A *weight*, *fontWidth* or *slant* outside its range raises run-time error 5. [**GetFontStyle**](#getfontstyle) gives the style of the face that was found.

### TryMakeFromData
{: .no_toc }

Makes a typeface from the bytes of a font file, as [**MakeFromData**](#makefromdata) does, and returns **True**; or returns **False** when it cannot, and leaves the variable as it was. **Boolean**.

Syntax: *typeface*.**TryMakeFromData(** *data* [, *faceIndex* ] **)** **As Boolean**

*data*
: *required* An [**SkData**](SkData) holding the bytes of a font file. Bytes that are not a font, or an **SkData** that holds no data, give **False**.

*faceIndex*
: *optional* A **Long** giving the index of the face in a font collection. `0` by default.

### TryMatchFamilyHandle
{: .no_toc }

Makes the typeface that a font manager finds for a family and style, and returns **True**; or returns **False** when it finds none, and leaves the variable as it was. **Boolean**.

Syntax: *typeface*.**TryMatchFamilyHandle(** *manager*, *family*, *weight*, *fontWidth*, *slant* **)** **As Boolean**

It exists for the use of [**SkFontMgr.TryMatchFamilyStyle**](SkFontMgr#trymatchfamilystyle), which passes the address of its object of Skia as *manager*. A program calls **TryMatchFamilyStyle** instead.

## See Also

- [SkFontMgr](SkFontMgr) type
- [SkFont](SkFont) type
- [SkFontStyle](SkFontStyle) type
- [SkFontSlant](Enumerations/SkFontSlant) enumeration
