---
title: yyjson Package
parent: Contributed Packages
has_toc: false
exclude_from_docs:
  - JsonTests
indexed_from: 0.0.0.0
permalink: /tB/Packages/Contributed/yyjson/
---

# yyjson Package
{: .no_toc }

**Author:** WaynePhillipsEA. **Version:** 0.0.0.0. **On GitHub:** [ibireme/yyjson](https://github.com/ibireme/yyjson), the C library the package is made from.

The **yyjson** contributed package reads, changes and writes JSON with yyjson, a JSON library written in C. The package contains version 0.13.0 of the library for 32-bit and 64-bit programs and links it into the program, so the program needs no DLL beside it. This section documents version 0.0.0.0. The package's settings name no licence; yyjson itself is published under the MIT licence.

The [**JSON**](JSON) module is the entry point. [**JSON.Parse**](JSON#parse) reads a text and returns a [**JsonValue**](JsonValue), and each object, array, string or number inside the document is reached as another **JsonValue**.

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""name"":""Ann"",""scores"":[7,9],""note"":null}")
Debug.Print doc("name").AsString                ' Ann
Debug.Print doc("scores")(1).AsLong             ' 9
Debug.Print doc("note").IsNull                  ' True

doc("name") = "Bea"
doc("scores").Append 10
Debug.Print doc.ToJson()                        ' {"name":"Bea","scores":[7,9,10],"note":null}
```

* TOC
{:toc}

## Two ways to hold a document

<!-- test: ValueTests.Child_OutlivesTheRootAndItsPlace, ValueTests.Put_JsonValue_IsCopied, ObjectCollectionTests.ParseVariant_ReturnsOrdinaryValues, ObjectCollectionTests.ParseVariant_IsWrittenBackTheSame -->
A [**JsonValue**](JsonValue) is a view of one value inside a document that the library holds in memory. Nothing is converted until a member such as [**AsString**](JsonValue#asstring) asks for it. A change made through a **JsonValue** changes the document, and the document stays in memory as long as any **JsonValue** refers to it. A value that is stored in a document is copied into it.

[**JSON.ParseVariant**](JSON#parsevariant) and [**JsonValue.ToVariant**](JsonValue#tovariant) convert a document to ordinary values instead. These values no longer depend on the document:

| JSON | [**Kind**](JsonValue#kind) of the **JsonValue** | After **ToVariant** |
|:-----|:------------------------------------------------|:--------------------|
| object | **JsonObject** | [**JsonObjectCollection**](JsonObjectCollection) |
| array | **JsonArray** | **Variant** array with the lower bound 0 |
| string | **JsonString** | **String** |
| number | **JsonInteger**, **JsonUnsigned** or **JsonReal** | **Long**, **LongLong**, **Decimal** or **Double** (see [Numbers](#numbers)) |
| `true`, `false` | **JsonBoolean** | **Boolean** |
| `null` | **JsonNull** | **Null** |

<!-- /test -->

## Writing ordinary values

<!-- test: WriteTests.Stringify_SupportedValues_AreWritten, WriteTests.Stringify_DateAndCurrency_RaiseJsonErrUnsupportedType, WriteTests.Stringify_OtherObjectsAndTwoDimensions_RaiseJsonErrUnsupportedType, WriteTests.Stringify_ArrayNotDimensioned_RaisesAnError, WriteTests.Stringify_CollectionWithKeys_IsAnArray, WriteTests.Stringify_UnpairedSurrogate_RaisesJsonErrSerialization, NumberTests.Stringify_Numbers_AreWrittenByType -->
[**JSON.Stringify**](JSON#stringify) and every member that stores a value, such as [**Put**](JsonValue#put) and [**Append**](JsonValue#append), accept these values:

| Value | JSON |
|:------|:-----|
| [**JsonValue**](JsonValue) | the value, copied |
| [**JsonObjectCollection**](JsonObjectCollection) | an object |
| an array of one dimension, with any lower bound | an array |
| **Collection** | an array of its items; their keys are not written |
| **String** | a string |
| **Byte**, **Integer**, **Long**, **LongLong** | a number without a fraction, such as `5` |
| **Single**, **Double** | a number with a fraction or an exponent, such as `1.0` for 1 |
| **Decimal** | a number without a fraction when the value is whole and fits in 64 bits; otherwise the nearest **Double** |
| **Boolean** | `true` or `false` |
| **Null**, **Empty**, **Nothing** | `null` |

A **Single** is converted to a **Double** first, so the **Single** 0.1 is written as `0.10000000149011612`. Convert it with `CDec` to write `0.1`.

A value of any other type raises the error **JsonErrUnsupportedType**. This includes **Date** and **Currency**, an array of more than one dimension, and an object of any other class, such as a **Dictionary**. Convert a **Date** to a string and a **Currency** to a **Decimal**. A string with half of a surrogate pair raises **JsonErrSerialization**. An array that has not been dimensioned raises run-time error -2147467259, *Unspecified error*, which comes from twinBASIC and not from the package.
<!-- /test -->

```tb check_build check_run
Dim price As Currency = 12.5
Dim order As JsonValue = JSON.CreateObject()
order.Put "date", Format$(#2026-08-19 09:15:30#, "yyyy-mm-dd\Thh:nn:ss")
order.Put "price", CDec(price)
order.Put "ratio", CDec(0.1!)
order.Put "sizes", Array(38, 40)
Debug.Print order.ToJson()       ' {"date":"2026-08-19T09:15:30","price":12.5,"ratio":0.1,"sizes":[38,40]}
```

## Numbers

<!-- test: NumberTests.Kind_DependsOnHowTheNumberIsWritten, NumberTests.Parse_IntegerOf64Bits_KeepsEveryDigit, NumberTests.AsLong_NumberWithFractionOrExponent_RaisesJsonErrTypeMismatch, NumberTests.AsLong_IntegerOutOfRange_RaisesOverflow, NumberTests.AsVariant_ReturnsTheSmallestTypeThatFits -->
How a number is written decides how it is stored. A number without a fraction or an exponent that fits in 64 bits is stored as an integer, exactly: -9223372036854775808 to 18446744073709551615. Every other number is stored as a **Double**.

[**AsLong**](JsonValue#aslong) and [**AsLongLong**](JsonValue#aslonglong) read integers only. They raise the error **JsonErrTypeMismatch** for a number such as `3.0` or `1e3`, although its value is whole. [**AsDouble**](JsonValue#asdouble) reads every number, so it is the choice for data from a program that may write `3.0` for 3.

[**AsVariant**](JsonValue#asvariant) and **ToVariant** return an integer as a **Long** when it fits, then as a **LongLong**, then as a **Decimal**, and every other number as a **Double**.
<!-- /test -->

<!-- test: NumberTests.Parse_IntegerBeyond64Bits_IsRoundedToADouble, NumberTests.Parse_LongFraction_IsRoundedToADouble -->
> [!NOTE] 0.0.0.0
> A number with more digits than a **Double** holds is rounded with no error, and is written back rounded: `12345678901234567890123` becomes `1.2345678901234568e22`, and `0.1234567890123456789` becomes `0.12345678901234568`. Only integers of up to 64 bits keep every digit. The [**tsJson**](../tsJson/) package reads numbers as **Decimal**, which keeps up to 28 digits.

```tb check_build check_run
Dim a As JsonValue = JSON.Parse("[3, 3.0, 5000000000, 12345678901234567890123]")
Debug.Print a(0).AsLong                         ' 3
Debug.Print a(1).AsDouble                       ' 3
Debug.Print TypeName(a(2).AsVariant)            ' LongLong
Debug.Print a(3).ToJson()                       ' 1.2345678901234568e22
```

## Errors

<!-- test: ParseTests.Parse_Failure_NamesThePlaceInTheDescription, ParseTests.TryParse_Failure_IsFalseAndNothing, ValueTests.Item_MissingMemberOrElement_IsNothing -->
A member that fails raises a run-time error with the source `JSON`. The numbers are those of the enumeration [**JsonError**](JSON#jsonerror), and the description says what went wrong; for a text that is not JSON it names the line and the column. Two errors have their usual numbers: 6, *Overflow*, for a number that does not fit in the type asked for, and 7, *Out of memory*.

[**TryParse**](JSON#tryparse), [**TryParseBytes**](JSON#tryparsebytes) and [**TryPointer**](JsonValue#trypointer) return **False** for text that is not JSON or a place that does not exist, and raise no error for it.

Reading a member or an element that does not exist is not an error: it gives **Nothing**. The next member in the same expression then raises run-time error 91.
<!-- /test -->

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""a"":1}")
Debug.Print doc("b") Is Nothing                 ' True

Dim n As Long
On Error Resume Next
n = doc("b").AsLong
Debug.Print Err.Number                          ' 91
Err.Clear
Set doc = JSON.Parse("[1,]")
Debug.Print Err.Number = JsonErrParse           ' True
Debug.Print Err.Description                     ' JSON parse error: trailing comma is not allowed at line 1, column 3 (UTF-8 byte offset 2; yyjson error 7).
```

## Limits

<!-- test: ParseTests.Parse_FiveHundredTwelveLevels_AreRead, ParseTests.Parse_DeeperThan512Levels_RaisesJsonErrNestingLimit, WriteTests.ToJson_DeeperThan512Levels_RaisesJsonErrNestingLimit, ObjectCollectionTests.ToVariant_DeeperThan129Levels_RaisesJsonErrNestingLimit -->
> [!NOTE] 0.0.0.0
> Objects and arrays can be at most 512 levels deep in a document that is read, written or copied with [**Clone**](JsonValue#clone), and at most 129 levels deep in one that is converted with [**ParseVariant**](JSON#parsevariant) or [**ToVariant**](JsonValue#tovariant). A deeper document raises the error **JsonErrNestingLimit**.

## The standards

| Standard | What the package provides |
|:---------|:--------------------------|
| RFC 8259, JSON | [**Parse**](JSON#parse) and [**Stringify**](JSON#stringify). The reading is strict, and the [options](JSON#jsonreadoptions) allow comments, a comma after the last item, a byte order mark, and infinity and NaN. |
| RFC 6901, JSON Pointer | [**Pointer**](JsonValue#pointer) and [**TryPointer**](JsonValue#trypointer). The form of a pointer as a URI fragment, `#/a/b`, is not accepted. |
| RFC 6902, JSON Patch | [**ApplyPatch**](JSON#applypatch). |
| RFC 7396, JSON Merge Patch | [**MergePatch**](JSON#mergepatch). |

The package reads and writes strings and UTF-8 bytes. It has no members for files, JSONPath or JSON Schema, and does not make a patch from two documents.

Compared with the other JSON sections of this reference: [**tsJson**](../tsJson/) has JSONPath queries, JSON Schema validation, files and ISO 8601 dates, keeps the digits of a number up to the range of a **Decimal**, and reports errors through an object. [**VBA_JSON**](../VBA_JSON/) returns **Dictionary** and **Collection** objects, as the VBA library of that name does, and accepts some text that is not JSON. yyjson and tsJson use some of the same names for different things: **JsonObject**, **JsonArray** and **JsonError** are classes in tsJson, and enumerations or their members here.

## Classes and modules

- [JSON](JSON) -- the module that reads, builds, writes and patches documents
  - [Parse](JSON#parse), [TryParse](JSON#tryparse), [IsValid](JSON#isvalid), [ParseVariant](JSON#parsevariant) -- read text
  - [ParseBytes](JSON#parsebytes), [TryParseBytes](JSON#tryparsebytes), [IsValidBytes](JSON#isvalidbytes) -- read UTF-8 bytes
  - [CreateObject](JSON#createobject), [CreateArray](JSON#createarray) -- build a document
  - [Stringify](JSON#stringify), [StringifyBytes](JSON#stringifybytes) -- write text and UTF-8 bytes
  - [ApplyPatch](JSON#applypatch), [MergePatch](JSON#mergepatch) -- JSON Patch and JSON Merge Patch
  - [Version](JSON#version) -- the version of the C library
  - [JsonError](JSON#jsonerror), [JsonKind](JSON#jsonkind), [JsonReadOptions](JSON#jsonreadoptions), [JsonWriteOptions](JSON#jsonwriteoptions) -- the enumerations
- [JsonValue](JsonValue) -- one value inside a document
  - [Kind](JsonValue#kind), [IsArray](JsonValue#isarray), [IsNull](JsonValue#isnull), [IsNumber](JsonValue#isnumber), [IsObject](JsonValue#isobject), [IsReadOnly](JsonValue#isreadonly) -- what the value is
  - [AsBoolean](JsonValue#asboolean), [AsDecimal](JsonValue#asdecimal), [AsDouble](JsonValue#asdouble), [AsLong](JsonValue#aslong), [AsLongLong](JsonValue#aslonglong), [AsNumberText](JsonValue#asnumbertext), [AsString](JsonValue#asstring), [AsVariant](JsonValue#asvariant), [ToVariant](JsonValue#tovariant) -- the value as a twinBASIC value
  - [Item](JsonValue#item), [Count](JsonValue#count), [Contains](JsonValue#contains), [Keys](JsonValue#keys), [Pointer](JsonValue#pointer), [TryPointer](JsonValue#trypointer) -- what is inside an object or an array
  - [Put](JsonValue#put), [PutArray](JsonValue#putarray), [PutObject](JsonValue#putobject) -- change an object
  - [Append](JsonValue#append), [AppendArray](JsonValue#appendarray), [AppendObject](JsonValue#appendobject), [Insert](JsonValue#insert), [Replace](JsonValue#replace) -- change an array
  - [Remove](JsonValue#remove), [Clear](JsonValue#clear), [Clone](JsonValue#clone), [ToJson](JsonValue#tojson), [ToJsonBytes](JsonValue#tojsonbytes) -- remove, copy and write
- [JsonObjectCollection](JsonObjectCollection) -- a JSON object as a collection of ordinary values

## Test code

The public module **JsonTests** holds the package's own tests and has no page. **JsonTests.Main** runs its fourteen suites and prints the result of each check with **Debug.Print**.

<!-- test: none -- the access violation ends the program or the compiler that runs the suite, and no smaller program that shows it is known -->
> [!WARNING] 0.0.0.0, BETA 1055
> **JsonTests.Main** does not finish. Its last suite, **TestCollectionRuntime**, tests twinBASIC's **Collection** with 22,000 items, and the run ends there with an access violation. The thirteen suites before it, which test the package, pass.

## See Also

- [Importing a package from TWINSERV](../../../../Features/Packages/Importing-TWINSERV) -- adding a published package to a project
- [Static Linking](../../../../Features/Advanced/Static-Linking) -- how a C library becomes part of a program
- [tsJson](../tsJson/) package -- a JSON model with JSONPath queries and JSON Schema validation
- [VBA_JSON](../VBA_JSON/) package -- JSON parsing and writing with **Dictionary** and **Collection** objects

## Test cases

The notes and warnings of this section are checked by the test cases in [yyjson-tests.twinproj](yyjson-tests.twinproj), a twinBASIC project. It uses yyjson as a [linked package](../../../../Features/Packages/Linked#manual-management): put the package's `.twinpack` in `%APPDATA%\twinBASIC\packages`, then run the project, and each case prints whether it passes.
