---
title: GdiplusStartupParams
parent: Enumerations
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Enumerations/GdiplusStartupParams
---

# GdiplusStartupParams enumeration
{: .no_toc }

Specifies options for the start-up of GDI+.

GDI+ version 1 ignores these values. They apply when the **GdiplusVersion** of the [**GdiplusStartupInput**](../Types/GdiplusStartupInput) is 2 or higher. The default input of the **GdiPlusUser** constructor function uses **GdiplusStartupDefault**.

<!-- test: Gr_LibraryTests.GdiplusStartupParams_ReservedMembers_AreSingleBits -->
The members combine with **Or**.
<!-- /test -->

| Member | Value | Description |
|:-------|:------|:------------|
| **GdiplusStartupDefault**{: #GdiplusStartupDefault } | `0` | The default behaviour. |
| **GdiplusStartupNoSetRound**{: #GdiplusStartupNoSetRound } | `1` | No set round for start-up. Microsoft gives no further description. |
| **GdiplusStartupSetPSValue**{: #GdiplusStartupSetPSValue } | `2` | A pixel shader value for start-up. Microsoft gives no further description. |
| **GdiplusStartupReserved0**{: #GdiplusStartupReserved0 } | `4` | Reserved. |
| **GdiplusStartupReserved1**{: #GdiplusStartupReserved1 } | `8` | Reserved. |
| **GdiplusStartupReserved2**{: #GdiplusStartupReserved2 } | `16` | Reserved. |
| **GdiplusStartupTransparencyMask**{: #GdiplusStartupTransparencyMask } | `&HFF00_0000` | A transparency mask for start-up: the highest byte. |

## Used by

- [**GdiplusStartupInput**](../Types/GdiplusStartupInput) type: **StartupParameters**, and the function **GdiplusStartupInputEx**
- [**GdiPlusUser**](../GdiPlusUser) class: [constructor](../GdiPlusUser#creating)

## See Also

- [GdiplusStartupParams](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusinit/ne-gdiplusinit-gdiplusstartupparams) -- Microsoft's documentation of the GDI+ enumeration
- [Enumerations](.) -- all the enumerations of the package
- [GdiPlusUser](../GdiPlusUser) class
