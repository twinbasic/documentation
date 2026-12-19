---
title: GpPropertyItem
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/GpPropertyItem
symbols:
  - GpPropertyItem
  - GpPropertyItemNative
---

# GpPropertyItem type
{: .no_toc }

One property of an image file: an identifier, a type, and a value.

Image files hold properties such as the camera model, the date a photograph was taken or the delay of a GIF frame. [**GdiPlusImage.PropertyItem**](../GdiPlusImage#propertyitem) reads and sets one, and [**GetAllPropertyItems**](../GdiPlusImage#getallpropertyitems) returns all of them. The [`PropertyTag...` constants](../Helpers#property-tag-ids) of the package name the identifiers of the common properties, and the type of the value is a [**GpPropertyTagType**](../Enumerations/GpPropertyTagType). The type mirrors the GDI+ [PropertyItem](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusimaging/ns-gdiplusimaging-propertyitem) class.

* TOC
{:toc}

## Fields

| Field | Type | Meaning |
|:------|:-----|:--------|
| **Id** | **Long** | The identifier of the property. |
| **_type** | **Integer** | The type of the value, read through [**Type**](#type-tests). |
| **_length** | **Long** | The length of the value in bytes. |
| **_address** | **LongPtr** | The address of the value, in an item that the program describes. |
| **_data** | **Byte** array | The value itself, in an item that the package returned. |

An item that the package returned holds its own value. It can be copied, set on another picture, and used after the picture is released.

### Describing a value

To set a property, a program fills in **Id**, **_type**, **_length** and **_address** of a new item. The variable whose address is in **_address** must exist until the item is set. Text is a **Byte** array that ends with a NUL byte, which **_length** counts.

Use a new variable for it. In an item that the package returned, **_address** has no effect, because the item holds a value of its own.

### ValuePtr

Syntax: *address* **=** *item*.**ValuePtr**( )

Returns the address of the value as a **LongPtr**: that of the value the item holds, or **_address**. A program uses it to read a value with more than one number, because the properties below read only the first.

## Type tests

Syntax: *t* **=** *item*.**Type**

Syntax: *b* **=** *item*.**IsASCII**

**Type** returns the [**GpPropertyTagType**](../Enumerations/GpPropertyTagType) of the value. **IsASCII**, **IsByte**, **IsShort**, **IsLong**, **IsRational**, **IsSByte**, **IsSShort**, **IsSLong**, **IsSRational**, **IsSingle** and **IsDouble** are **True** when **Type** is the type the name gives, and **IsUndefined** is **True** for the undefined type and for a type number out of range.

## Reading the value

Syntax: *v* **=** *item*.**TheLong**

<!-- test: Im_TypeTests.GpPropertyItem_TheSByteReadsASignedByte, Im_TypeTests.GpPropertyItem_TheSShortReadsASignedShort, Im_TypeTests.GpPropertyItem_TheSLongReadsASignedLong, Im_TypeTests.GpPropertyItem_TheDoubleReadsADouble, Im_TypeTests.GpPropertyItem_AsDoubleCoversTheSignedAndDoubleTypes, Im_TypeTests.GpPropertyItem_TheSRationalReadsASignedRational, Im_TypeTests.GpPropertyItem_UnsignedReadersWork -->

| Property | Reads |
|:---------|:------|
| **TheASCII** | A **String**: the text up to its first NUL. |
| **TheByte** | An unsigned byte, as an **Integer**. |
| **TheSByte** | A signed byte, as an **Integer**. |
| **TheShort** | An unsigned 16-bit number, as a **Long**. |
| **TheSShort** | A signed 16-bit number, as an **Integer**. |
| **TheLong** | An unsigned 32-bit number, as a **LongLong**. |
| **TheSLong** | A signed 32-bit number, as a **Long**. |
| **TheRational** | A pair of unsigned 32-bit numbers, as their quotient, a **Double**. |
| **TheSRational** | A pair of signed 32-bit numbers, as their quotient, a **Double**. |
| **TheSingle** | A 32-bit floating-point number. |
| **TheDouble** | A 64-bit floating-point number. |
| **AsDouble** | Any of the byte, short, long and floating-point types, as a **Double**. |

<!-- /test -->

Each property reads only the type that its name gives. For another type it returns 0, and **TheASCII** returns an empty string. **AsDouble** returns 0 for text and for a rational.

### GetRational, GetSRational

Syntax: *item*.**GetRational**( *num*, *denom* )

Syntax: *item*.**GetSRational**( *num*, *denom* )

*num*, *denom*
: *required* Variables that receive the numerator and the denominator: **LongLong** for **GetRational**, and **Long** for **GetSRational**.

<!-- test: Im_TypeTests.GpPropertyItem_GetSRationalReadsASignedRational -->
Read a rational value without dividing. **GetRational** reads the type with unsigned numbers, and **GetSRational** the one with signed numbers. For an item of another type the variables do not change.
<!-- /test -->

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim ratio(0 To 1) As Long
ratio(0) = 7
ratio(1) = 2

Dim item As GpPropertyItem
item.Id = PropertyTagXResolution
item._type = PropertyTagTypeRational
item._length = 8
item._address = VarPtr(ratio(0))

Debug.Print Hex$(item.Id) & " " & item.IsRational & " " & item.IsLong
Debug.Print item.TheRational
Dim num As LongLong, denom As LongLong
item.GetRational num, denom
Debug.Print num & "/" & denom
Debug.Print item.AsDouble                          ' a rational is not covered by AsDouble
' Output:
' 11A True False
' 3.5
' 7/2
' 0
```

## GpPropertyItemNative

The structure that GDI+ itself reads and fills. The package converts between it and **GpPropertyItem**. A program needs it only to call the flat GDI+ functions, such as `GdipGetPropertyItem`, itself. GDI+ puts the value of a property behind the structure, in the same buffer, so **Address** is valid only as long as the buffer exists.

| Field | Type | Meaning |
|:------|:-----|:--------|
| **Id** | **Long** | The identifier of the property. |
| **Length** | **Long** | The length of the value in bytes. |
| **Type** | **Integer** | The type of the value, a [**GpPropertyTagType**](../Enumerations/GpPropertyTagType). |
| **Address** | **LongPtr** | The address of the value. |

## See Also

- [PropertyItem](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusimaging/ns-gdiplusimaging-propertyitem) -- Microsoft's documentation of the GDI+ class
- [GdiPlusImage](../GdiPlusImage) class
- [GpPropertyTagType](../Enumerations/GpPropertyTagType) enumeration
