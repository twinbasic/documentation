---
title: InstalledFontCollection
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/InstalledFontCollection
has_toc: false
---

# InstalledFontCollection class
{: .no_toc }

The font families installed on the system.

**InstalledFontCollection** lists the families that every program can use. It inherits [**FamilyCount**](FontCollection#familycount) and [**Families**](FontCollection#families) from [**FontCollection**](FontCollection) and adds nothing. It is read-only: fonts are installed and removed through Windows, not through this class. The class mirrors the GDI+ [InstalledFontCollection](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusheaders/nl-gdiplusheaders-installedfontcollection) class.

A [**FontFamily**](FontFamily) or a [**GdiPlusFont**](GdiPlusFont) that is created without a collection looks in the installed fonts, so this class is needed only to list them.

## Creating

Syntax: *collection* **= InstalledFontCollection**( )

Syntax: *collection* **= New InstalledFontCollection**

<!-- test: Fx_FontCollectionTests.InstalledFontCollection_Create_ReturnsACollection, Fx_FontCollectionTests.InstalledFontCollection_New_ReturnsACollection -->
Both forms return a collection of the families that are installed when it is created.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim fonts As InstalledFontCollection = InstalledFontCollection()
Dim families() As FontFamily = fonts.Families
Debug.Print fonts.FamilyCount > 0                        ' True
Debug.Print LBound(families)                             ' 0
Debug.Print families(0).IsAvailable                      ' True
```

## See Also

- [FontCollection](FontCollection) class -- the members this class inherits
- [PrivateFontCollection](PrivateFontCollection) class -- fonts for one program only
- [FontFamily](FontFamily) class
- [InstalledFontCollection class](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusheaders/nl-gdiplusheaders-installedfontcollection) -- Microsoft's GDI+ reference
