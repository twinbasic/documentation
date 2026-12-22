---
title: GpEncoderParameter
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/GpEncoderParameter
symbols:
  - GpEncoderParameter
  - GpEncoderParameterNative
---

# GpEncoderParameter type
{: .no_toc }

One parameter of an image encoder: an identifier, a type, and a list of values.

Encoder parameters tell an encoder how to write a picture, for instance the quality of a JPEG. [**GdiPlusImage.Save**](../GdiPlusImage#save) takes an array of them, in which every element is a parameter, and [**GdiPlusImage.GetEncoderParameterList**](../GdiPlusImage#getencoderparameterlist) returns the parameters an encoder accepts. The identifiers come from the functions of [**ImageCodec**](../ImageCodec#encoder-parameters). The type mirrors the GDI+ [EncoderParameter](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusimaging/ns-gdiplusimaging-encoderparameter) structure.

* TOC
{:toc}

## Fields

| Field | Type | Meaning |
|:------|:-----|:--------|
| **Guid** | **GDIP_UUID** | The identifier of the parameter, such as the value of **EncoderQuality**( ). |
| **_type** | [**GpEncoderParameterValueType**](../Enumerations/GpEncoderParameterValueType) | The type of the values. |
| **_count** | **Long** | The number of values. |
| **_address** | **LongPtr** | The address of the first value, in a parameter that the program describes. |
| **_data** | **Byte** array | The values themselves, in a parameter that the package returned. |

To pass a parameter to an encoder, a program fills in **Guid**, **_type**, **_count** and **_address** of a new variable. The variable whose address is in **_address** must exist until the picture is saved. [**Save**](../GdiPlusImage#save) has a sample.

A parameter that the package returned holds its own values, so it can be copied, and used after the picture is released. In such a parameter **_address** has no effect.

## Properties

### Type, Count

Syntax: *t* **=** *param*.**Type**

Syntax: *n* **=** *param*.**Count**

**Type** is the [**GpEncoderParameterValueType**](../Enumerations/GpEncoderParameterValueType) of the values: byte, ASCII, short, long, rational, long range, rational range, undefined or pointer. **Count** is the number of values, and for ASCII the number of characters.

### IsASCII, IsByte, IsShort, IsLong, IsRational, IsLongRange, IsRationalRange, IsBinary, IsUndefined

Syntax: *b* **=** *param*.**IsLong**

Each is **True** when **Type** is the type its name gives. **IsBinary** is for the pointer type. **IsUndefined** is **True** for the undefined type and for a type number that is out of range.

### Byte, Short, Long, Rational, Binary

Syntax: *v* **=** *param*.**Long**( *index* )

*index*
: *required* A **Long**: the number of the value, from 0 to **Count** - 1.

<!-- test: Im_TypeTests.GpEncoderParameter_ValuesAreNumberedFromZero -->
Return the value with that number, or 0 when there is no such value or the parameter is not of that type. **Byte** returns an **Integer** and **Short** a **Long**, so that the unsigned values fit. **Long** returns a **LongLong** for the same reason. **Rational** returns the quotient of the two numbers of the pair as a **Double**. **Binary** returns the pointer, a **LongPtr**.
<!-- /test -->

### ASCII

Syntax: *s* **=** *param*.**ASCII**

<!-- test: Im_TypeTests.GpEncoderParameter_ASCII_IsOneText -->
Returns the text of an ASCII parameter up to its first NUL, or an empty string for a parameter of another type. A parameter holds one text, so there is no index.
<!-- /test -->

### LongRange, RationalRange

Syntax: *v* **=** *param*.**LongRange**( *index* )

Return a range as an array with its two ends at the indexes 0 and 1: two **LongLong** values for **LongRange**, and the two quotients as **Double** values for **RationalRange**. The array has no elements when there is no such value or the parameter is not of that type.

### AsDouble

Syntax: *v* **=** *param*.**AsDouble**( *index* )

Returns a byte, short, long or rational value as a **Double**.

<!-- test: bug udt-array-element-method-call-crash -->
> [!WARNING] BETA 1063
> Reading a *property* of an element of an array of parameters, such as `params(0).IsLong`, ends the program. This is a defect of twinBASIC. Copy the element into a variable first, and read the property of the variable. A field, such as `params(0).Guid`, can be read directly.

## Methods

### GetRational, GetLongRange, GetRationalRange

Syntax: *param*.**GetRational**( *index*, *num*, *denom* )

Syntax: *param*.**GetLongRange**( *index*, *from*, *to* )

Syntax: *param*.**GetRationalRange**( *index*, *numdenoms*( ) )

Read a rational as its numerator and denominator, a long range as its two ends, and a rational range as an array of its four numbers from index 0, without dividing. All the numbers are **LongLong** values.

### ValuePtr, ElementPtr

Syntax: *address* **=** *param*.**ValuePtr**( )

Syntax: *address* **=** *param*.**ElementPtr**( *index*, *size* )

Return the address of the first value, or of the value with the number *index* when each takes *size* bytes, as a **LongPtr**. **ElementPtr** returns 0 when there is no such value. The function of the package **EncoderValueSize**( *type* ) returns the size of one value of a [**GpEncoderParameterValueType**](../Enumerations/GpEncoderParameterValueType).

```tb check_build check_run
Dim user As GdiPlusUser = GdiPlusUser()

Dim qualities(0 To 1) As Long
qualities(0) = 70
qualities(1) = 80

Dim param As GpEncoderParameter
param.Guid = EncoderQuality()
param._type = EncoderParameterValueTypeLong
param._count = 2
param._address = VarPtr(qualities(0))

Debug.Print param.Count & " " & param.Type & " " & param.IsLong & " " & param.IsByte
Debug.Print param.Long(0) & " " & param.Long(1) & " " & param.AsDouble(1)
Debug.Print param.Short(0)                       ' not a short parameter
' Output:
' 2 4 True False
' 70 80 80
' 0
```

## GpEncoderParameterNative

The structure that GDI+ itself reads and fills. The package converts between it and **GpEncoderParameter**. A program needs it only to call the flat GDI+ functions, such as `GdipSaveImageToFile`, itself. It is 28 bytes long in a 32-bit program and 32 bytes in a 64-bit one.

| Field | Type | Meaning |
|:------|:-----|:--------|
| **Guid** | **GDIP_UUID** | The identifier of the parameter. |
| **Count** | **Long** | The number of values. |
| **Type** | [**GpEncoderParameterValueType**](../Enumerations/GpEncoderParameterValueType) | The type of the values. |
| **Address** | **LongPtr** | The address of the first value. |

## See Also

- [EncoderParameter](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusimaging/ns-gdiplusimaging-encoderparameter) -- Microsoft's documentation of the GDI+ structure
- [GdiPlusImage](../GdiPlusImage) class
- [ImageCodec](../ImageCodec) -- the parameter identifiers
- [GpEncoderParameterValueType](../Enumerations/GpEncoderParameterValueType) enumeration
