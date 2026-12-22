---
title: SkFontMgr
parent: tbSkiaPackage Package
permalink: /tB/Packages/Contributed/tbSkiaPackage/SkFontMgr
attribution: skia
---

# SkFontMgr type
{: .no_toc }

An **SkFontMgr** is the font manager of Windows: it lists the font families installed in Windows, and finds the [**SkTypeface**](SkTypeface) of a family that is nearest to a weight, width and slant.

[**Make**](#make) makes the manager. [**CountFamilies**](#countfamilies) and [**GetFamilyName**](#getfamilyname) list the families, and [**TryMatchFamilyStyle**](#trymatchfamilystyle) finds a typeface, or says that there is none.

```tb check_build check_run
Dim fonts As SkFontMgr
fonts.Make
Debug.Print fonts.CountFamilies() > 0    ' True

Dim face As SkTypeface
Debug.Print fonts.TryMatchFamilyStyle("Arial", face, 700)    ' True
Debug.Print face.GetFamilyName()                              ' Arial
Debug.Print fonts.TryMatchFamilyStyle("No Such Family", face)    ' False
```

A manager is copied with [**CopyFrom**](#copyfrom): the copy shares the same manager. The [conventions](./#conventions) of the package say more about copies.

* TOC
{:toc}

## Methods

### CopyFrom
{: .no_toc }

Makes the variable hold the same manager as another, in place of the manager it held.

Syntax: *fontMgr*.**CopyFrom** *source*

*source*
: *required* The **SkFontMgr** to share.

### CountFamilies
{: .no_toc }

Returns the number of font families installed in Windows. **Long**. A manager that is not made raises run-time error 5.

Syntax: *fontMgr*.**CountFamilies()** **As Long**

### Dispose
{: .no_toc }

Releases the manager. It is also released when the variable goes out of scope. The [conventions](./#conventions) say more.

Syntax: *fontMgr*.**Dispose**

### GetFamilyName
{: .no_toc }

Returns the name of an installed font family. **String**.

Syntax: *fontMgr*.**GetFamilyName(** *index* **)** **As String**

*index*
: *required* A **Long** from 0 to one less than [**CountFamilies**](#countfamilies). An index outside that range raises run-time error 5.

To list every family:

```tb check_build
Dim fonts As SkFontMgr
fonts.Make
Dim i As Long
For i = 0 To fonts.CountFamilies() - 1
    Debug.Print fonts.GetFamilyName(i)
Next
```

### Handle
{: .no_toc }

Returns the address of the native manager, or `0` when the variable holds none. **LongPtr**. The [conventions](./#conventions) say why a program has no use for it.

Syntax: *fontMgr*.**Handle()** **As LongPtr**

### IsNull
{: .no_toc }

Returns **True** when the variable holds no manager: before [**Make**](#make), and after [**Dispose**](#dispose). **Boolean**.

Syntax: *fontMgr*.**IsNull()** **As Boolean**

### Make
{: .no_toc }

Makes the font manager of Windows, in place of the manager the variable held.

Syntax: *fontMgr*.**Make**

### MakeFromData
{: .no_toc }

Makes a typeface from the bytes of a font file. It does the same as [**SkTypeface.MakeFromData**](SkTypeface#makefromdata), and needs no [**Make**](#make) first.

Syntax: *fontMgr*.**MakeFromData** *data*, *result* [, *faceIndex* ]

*data*
: *required* An [**SkData**](SkData) holding the bytes of a font file. Bytes that are not a font raise run-time error 5.

*result*
: *required* The [**SkTypeface**](SkTypeface) to make.

*faceIndex*
: *optional* A **Long** giving the index of the face in a font collection. `0` by default.

### MakeFromFile
{: .no_toc }

Makes a typeface from a font file. It does the same as [**SkTypeface.MakeFromFile**](SkTypeface#makefromfile), and needs no [**Make**](#make) first.

Syntax: *fontMgr*.**MakeFromFile** *filename*, *result* [, *faceIndex* ]

*filename*
: *required* A **String** giving the path of the font file. A file that cannot be read, or that is not a font, raises run-time error 5.

*result*
: *required* The [**SkTypeface**](SkTypeface) to make.

*faceIndex*
: *optional* A **Long** giving the index of the face in a font collection, a `.ttc` file. `0` by default.

### MatchFamilyStyle
{: .no_toc }

Finds the installed typeface of a family that is nearest to a weight, width and slant. It does what [**TryMatchFamilyStyle**](#trymatchfamilystyle) does, and raises run-time error 5 where that returns **False**.

Syntax: *fontMgr*.**MatchFamilyStyle** *family*, *result* [, *weight* ] [, *fontWidth* ] [, *slant* ]

The parameters are those of **TryMatchFamilyStyle**.

### TryMatchFamilyStyle
{: .no_toc }

Finds the installed typeface of a family that is nearest to a weight, width and slant, fills an [**SkTypeface**](SkTypeface) with it, and returns **True**. When there is no such typeface, it returns **False** and leaves the **SkTypeface** as it was. **Boolean**.

Syntax: *fontMgr*.**TryMatchFamilyStyle(** *family*, *result* [, *weight* ] [, *fontWidth* ] [, *slant* ] **)** **As Boolean**

*family*
: *required* A **String** giving the name of the family, such as `Arial`. An empty string gives the default font of Windows, Segoe UI. A family that is not installed, or a name that holds the character `ChrW(0)`, gives **False**.

*result*
: *required* The **SkTypeface** to fill.

*weight*
: *optional* A **Long** from 1 to 999: 400 is normal, 700 bold. `400` by default. [**SkFontStyle**](SkFontStyle#weight) lists the usual values.

*fontWidth*
: *optional* A **Long** from 1, the most condensed, to 9, the most expanded: 5 is normal. `5` by default.

*slant*
: *optional* An [**SkFontSlant**](Enumerations/SkFontSlant). **Upright** by default.

A *weight*, *fontWidth* or *slant* outside its range gives **False**, and so does a manager that is not made. [**SkTypeface.GetFontStyle**](SkTypeface#getfontstyle) gives the style of the face found, which can differ from the one asked for.

## See Also

- [SkTypeface](SkTypeface) type
- [SkFontStyle](SkFontStyle) type
- [SkFont](SkFont) type
