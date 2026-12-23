---
title: FontCollection
parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/FontCollection
has_toc: false
---

# FontCollection class
{: .no_toc }

The base class of the two classes that hold a set of font families: [**InstalledFontCollection**](InstalledFontCollection) and [**PrivateFontCollection**](PrivateFontCollection).

A **FontCollection** is not meant to be created on its own. It gives its two derived classes the members that list the families in the collection. A variable declared **As FontCollection** can hold either of them, which is how the *fontCollection* parameter of [**FontFamily**](FontFamily) and of [**GdiPlusFont**](GdiPlusFont) accepts both. The class mirrors the GDI+ [FontCollection](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusheaders/nl-gdiplusheaders-fontcollection) class.

## Creating

A **FontCollection** is not meant to be created. Create an [**InstalledFontCollection**](InstalledFontCollection#creating) or a [**PrivateFontCollection**](PrivateFontCollection#creating) instead.

<!-- test: compile FontCollectionNewIsRefused, Fx_FontCollectionTests.FontCollection_New_HoldsNoCollection -->
> [!NOTE] 1.0.2.0
> `New FontCollection` compiles, and gives an object that holds no collection: [**FamilyCount**](#familycount) and [**Families**](#families) fail with the status **InvalidParameter**, which is [error 3302](GdiPlusBase#error-handling).

## Members

### FamilyCount
{: .no_toc }

Syntax: *count* **=** *collection*.**FamilyCount**

<!-- test: Fx_FontCollectionTests.InstalledFontCollection_FamilyCount_CountsTheInstalledFamilies -->
Returns a **Long** with the number of font families in the collection.
<!-- /test -->

### Families
{: .no_toc }

Syntax: *families* **=** *collection*.**Families**( )

<!-- test: Fx_FontCollectionTests.InstalledFontCollection_Families_IsZeroBasedAndHoldsAnArialFamily, Fx_FontCollectionTests.PrivateFontCollection_Families_EmptyCollection_ReturnsNoElements -->
Returns an array of [**FontFamily**](FontFamily) objects, one for each family in the collection. The array starts at index 0. For a collection with no families it has no elements, and a **For Each** loop over it does nothing.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim fonts As FontCollection = InstalledFontCollection()
Dim found As Boolean
Dim family As Variant
For Each family In fonts.Families
    If family.FamilyName = "Arial" Then found = True
Next
Debug.Print found                                        ' True
Debug.Print UBound(fonts.Families) = fonts.FamilyCount - 1    ' True
```

## See Also

- [InstalledFontCollection](InstalledFontCollection) class -- the fonts installed on the system
- [PrivateFontCollection](PrivateFontCollection) class -- fonts loaded from files or memory for one program
- [FontFamily](FontFamily) class -- one member of a collection
- [GdiPlusFont](GdiPlusFont) class
- [FontCollection class](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusheaders/nl-gdiplusheaders-fontcollection) -- Microsoft's GDI+ reference
