---
title: ListImage
parent: ImageList
grand_parent: WinNativeCommonCtls Package
permalink: /tB/Packages/WinNativeCommonCtls/ImageList/ListImage
has_toc: false
---

# ListImage class
{: .no_toc }

A **ListImage** is one picture inside an [**ImageList**](.)'s [**ListImages**](ListImages) collection. Returned from [**ListImages.Add**](ListImages#add) and from [**ListImages.Item**](ListImages#item).

The class is tagged `[COMCreatable(False)]` --- user code never instantiates a **ListImage** directly; the [**ListImages**](ListImages) collection creates them as part of its **Add** method.

```tb check_build
Dim img As ListImage = ImageList1.ListImages.Add(, "open", LoadPicture("open.ico"))
img.Tag = "Open document command"
```

* TOC
{:toc}

Properties
----------

### Index
{: .no_toc }

The 1-based position of the image within the parent collection when it was added. **Long**, read-only. [**ListImages.Add**](ListImages#add) with an *Index* and [**ListImages.Remove**](ListImages#remove) do not update it for the images that follow, so it can then differ from the image's position: see the warnings on those two members.

### Key
{: .no_toc }

The string key the image was added under. **String**. Default: empty string. Lookups through [**ListImages.Item**](ListImages#item) accept either the numeric **Index** or the string **Key**.

### Picture
{: .no_toc }

The original `StdPicture` that was passed to [**ListImages.Add**](ListImages#add). **StdPicture**. The image list also keeps an internal scaled bitmap copy; modifying the returned **Picture** does not change what the list renders.

### Tag
{: .no_toc }

Arbitrary data the application can attach to the image. **Variant**.

Methods
-------

### Draw
{: .no_toc }

Renders the image into a Win32 device context at a given position. Useful for owner-draw scenarios where the application needs to paint the icon itself rather than going through a consumer control.

Syntax: *object*.**Draw** *hDC* [, *x* [, *y* [, *Style* ] ] ]

<!-- test: bug listimage-draw-without-x-y -->
> [!WARNING] BETA 1064
> *x* and *y* are declared optional, but a call that omits either raises run-time error 13 (*Type mismatch*) and draws nothing. Pass both; in VB6 each defaults to 0.

*hDC*
: An **OLE_HANDLE** to the destination device context. **OLE_HANDLE** is a **Long**, so in a 64-bit project a **LongPtr** handle, such as one from `GetDC`, is passed through **CLng**; without the conversion the call does not compile.

*x*
: *optional* A **Variant** containing the horizontal offset, in the scale units of the **ImageList**'s container (twips on a form whose **ScaleMode** is the default). See the warning below.

*y*
: *optional* A **Variant** containing the vertical offset, in the same units. See the warning below.

*Style*
: *optional* A combination of [**ImlDrawConstants**](../Enumerations/ImlDrawConstants) flags controlling the draw mode (normal, transparent, masked, selected, focused). Multiple flags can be **Or**-combined.

```tb check_build project=packages
Private Sub PictureBox1_Paint()
    ImageList1.ListImages("doc").Draw _
        PictureBox1.hDC, 0, 0, _
        WinNativeCommonCtls.ImlDrawTransparent Or WinNativeCommonCtls.ImlDrawSelected
End Sub
```

> [!IMPORTANT]
> **ImlDrawConstants** lives in a **Private** part of the WinNativeCommonCtls package, so its
> members have no bare names: `ImlDrawTransparent` on its own is *TB5079 Unrecognized symbol*.
> Qualify each member with the library name, as the sample does. Naming the enumeration itself
> as a type needs the package's [library symbol](../../../../Features/Packages/Library-Symbols)
> set to `*WinNativeCommonCtls`; see [**ImlDrawConstants**](../Enumerations/ImlDrawConstants).


### ExtractIcon
{: .no_toc }

Returns a fresh `StdPicture` containing the image rendered as an `HICON`. Distinct from the [**Picture**](#picture) property, which returns the original bitmap; **ExtractIcon** is a new icon built from the cached bitmap with transparency applied.

Syntax: *object*.**ExtractIcon** **As IPictureDisp**

The returned **IPictureDisp** owns its icon handle and destroys it when it goes out of scope.

## See Also

- [ImageList](.) -- the parent control
- [ListImages](ListImages) -- the collection holding **ListImage** instances
- [ImlDrawConstants](../Enumerations/ImlDrawConstants) -- the *Style* flag combinations for [**Draw**](#draw)
