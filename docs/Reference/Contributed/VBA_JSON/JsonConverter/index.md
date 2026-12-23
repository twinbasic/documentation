---
title: JsonConverter
parent: VBA_JSON Package
permalink: /tB/Packages/Contributed/VBA_JSON/JsonConverter/
has_toc: false
---

# JsonConverter module
{: .no_toc }

Provides JSON parsing, JSON serialization, and UTC/ISO 8601 date conversion for VBA and twinBASIC projects.

**JsonConverter** is a standard module. It exposes the primary functions [**ParseJson**](ParseJson) and [**ConvertToJson**](ConvertToJson), the date-utility functions [**ParseUtc**](ParseUtc), [**ConvertToUtc**](ConvertToUtc), [**ParseIso**](ParseIso) and [**ConvertToIso**](ConvertToIso), and the public variable [**JsonOptions**](#jsonoptions), which controls parsing and serialization behavior.

<!-- test: ParseJsonTests.Object_GivesADictionary, ConvertToJsonTests.Dictionary_IsAnObject, ConvertToJsonTests.RoundTrip_ParseThenConvert_GivesTheSameText -->
```tb check_build
' Parse a JSON string into an object graph.
Dim Result As Object
Set Result = ParseJson("{""name"":""Alice"",""score"":42}")
Debug.Print Result("name")    ' Alice

' Serialize an object graph to a JSON string.
Dim Data As New Dictionary
Data("name") = "Alice"
Data("score") = 42
Debug.Print ConvertToJson(Data)   ' {"name":"Alice","score":42}
```
<!-- /test -->

* TOC
{:toc}

## Options

### JsonOptions

A public variable of the module-private `json_Options` type that controls parsing and serialization behavior. Set its fields before calling **ParseJson** or **ConvertToJson**.

<!-- test: OptionsTests.Defaults_AreAllFalse, OptionsTests.UseDoubleForLargeNumbers_True_ParseGivesDoubles, OptionsTests.UseDoubleForLargeNumbers_True_ConvertQuotesEveryString, OptionsTests.AllowUnquotedKeys_True_ParseAcceptsThem, OptionsTests.AllowUnquotedKeys_False_ParseRefusesThem, OptionsTests.EscapeSolidus_True_ConvertEscapesTheSolidus, OptionsTests.EscapeSolidus_ParseReadsAnEscapedSolidusWhateverTheOption, OptionsTests.Options_AreIndependent, ParseJsonTests.LargeNumbers_16CharactersOrMore_AreStrings, ConvertToJsonTests.String_OfDigitsOnly_16To100Characters_IsWrittenWithoutQuotes -->
| Field | Type | Default | Effect |
|-------|------|---------|--------|
| `UseDoubleForLargeNumbers` | **Boolean** | **False** | When **False**, **ParseJson** returns a number whose text is 16 or more characters long (17 or more when it contains a decimal point) as a **String**, because a **Double** keeps only about 15 significant digits exactly; **ConvertToJson** writes a **String** that looks like such a number without quotes. When **True**, **ParseJson** converts every number to **Double** regardless of length, and **ConvertToJson** quotes every **String**. |
| `AllowUnquotedKeys` | **Boolean** | **False** | When **True**, **ParseJson** accepts JSON objects whose keys are not quoted. The JSON standard requires quoted keys; this option enables a non-standard extension. |
| `EscapeSolidus` | **Boolean** | **False** | When **True**, **ConvertToJson** escapes forward slashes (`/`) as `\/` in the output. The JSON standard does not require solidus escaping; this option enables it for environments that expect it. |
<!-- /test -->

<!-- test: ParseJsonTests.ObjectValues_LargeNumberIsAString -->
```tb check_build
' Preserve large integer IDs as strings.
JsonOptions.UseDoubleForLargeNumbers = False

Dim Result As Object
Set Result = ParseJson("{""id"":123456789012345678}")
Debug.Print VarType(Result("id"))   ' 8 (vbString): all 18 digits kept
```
<!-- /test -->

## Functions

### ParseJson

Parses a JSON string and returns the corresponding object graph.

Syntax: **ParseJson** ( *JsonString* ) **As Object**

See [ParseJson](ParseJson) for full documentation.

### ConvertToJson

Serializes a value to a JSON string.

Syntax: **ConvertToJson** ( *JsonValue* [, *Whitespace* ] ) **As String**

See [ConvertToJson](ConvertToJson) for full documentation.

### ParseUtc

Converts a UTC date to the equivalent local date using the system time zone.

Syntax: **ParseUtc** ( *utc_UtcDate* ) **As Date**

See [ParseUtc](ParseUtc) for full documentation.

### ConvertToUtc

Converts a local date to the equivalent UTC date using the system time zone.

Syntax: **ConvertToUtc** ( *utc_LocalDate* ) **As Date**

See [ConvertToUtc](ConvertToUtc) for full documentation.

### ParseIso

Parses an ISO 8601 date/time string and returns the equivalent local **Date** value.

Syntax: **ParseIso** ( *utc_IsoString* ) **As Date**

See [ParseIso](ParseIso) for full documentation.

### ConvertToIso

Converts a local date to an ISO 8601 date-time string in UTC.

Syntax: **ConvertToIso** ( *utc_LocalDate* ) **As String**

See [ConvertToIso](ConvertToIso) for full documentation.

## Remarks

<!-- test: ConvertToJsonTests.OtherObjects_GiveAnEmptyString, ConvertToJsonTests.ObjectNamedDictionary_IsAnObject, ConvertToJsonTests.Dictionary_IsAnObject, ConvertToJsonTests.Collection_IsAnArray, ParseJsonTests.Object_GivesADictionary -->
**ParseJson** creates the package's own [**Dictionary**](../Dictionary/) class for each JSON object. **ConvertToJson** identifies an object by its **TypeName**: an object named `Dictionary` is written as a JSON object, an object named `Collection` as a JSON array, and any other object as an empty string.
<!-- /test -->

<!-- test: ParseJsonTests.LargeNumbers_16CharactersOrMore_AreStrings, ConvertToJsonTests.String_OfDigitsOnly_16To100Characters_IsWrittenWithoutQuotes, ConvertToJsonTests.String_ThatIsShorterLongerOrHoldsOtherCharacters_IsQuoted -->
A **Double** keeps about 15 significant digits exactly. JSON payloads that contain large integers---such as 64-bit database IDs or payment-card numbers---may lose precision if parsed as **Double**. By default (`JsonOptions.UseDoubleForLargeNumbers = False`) **JsonConverter** returns a number whose text is 16 or more characters long (17 or more with a decimal point) as a **String**. When serializing, **ConvertToJson** writes without quotes a **String** of 16 to 100 characters that contains only digits, periods, and the letters `E` and `e`, so that downstream consumers receive a number token.
<!-- /test -->

<!-- test: ParseJsonTests.Error_EmptyText_Raises10001, ParseJsonTests.Error_UnquotedKey_Raises10001, DatesTests.ParseIso_TextThatIsNotIso8601_Raises10013, DatesTests.ParseUtc_DateBefore1601_Raises10011, DatesTests.ConvertToUtc_DateBefore1601_Raises10012, DatesTests.ConvertToIso_DateBefore1601_Raises10014 -->
Error numbers used by this module:

| Number | Source | Description |
|--------|--------|-------------|
| 10001 | `JSONConverter` | JSON parse error |
| 10011 | `UtcConverter.ParseUtc` | UTC parsing error |
| 10012 | `UtcConverter.ConvertToUtc` | UTC conversion error |
| 10013 | `UtcConverter.ParseIso` | ISO 8601 parsing error |
| 10014 | `UtcConverter.ConvertToIso` | ISO 8601 conversion error |
<!-- /test -->

## Example

This example reads a JSON payload, extracts fields, modifies the data, and writes the result back to JSON with two-space indentation.

<!-- test: ConvertToJsonTests.Whitespace_AfterUpdatingAKey_ShowsTheKeyLast -->
```tb check_build
Dim Json As String
Json = "{""product"":""Widget"",""price"":9.99,""tags"":[""new"",""sale""]}"

Dim Data As Object
Set Data = ParseJson(Json)

Debug.Print Data("product")         ' Widget
Debug.Print Data("price")           ' 9.99
Debug.Print Data("tags")(1)         ' new   (Collections are 1-based)

Data("price") = 12.5

Debug.Print ConvertToJson(Data, 2)
' {
'   "product": "Widget",
'   "tags": [
'     "new",
'     "sale"
'   ],
'   "price": 12.5
' }
' (assigning to "price" removed the entry and added it again, so it is now last)
```
<!-- /test -->

This example serializes an object containing a **Date** field to show automatic ISO 8601 conversion.

<!-- test: DatesTests.ConvertToJson_Date_InsideADictionaryACollectionAndAnArray -->
```tb check_build
Dim Order As New Dictionary
Order("id") = 1001
Order("placed") = CDate("2024-06-03 09:00:00")

Debug.Print ConvertToJson(Order)
' {"id":1001,"placed":"2024-06-03T07:00:00.000Z"}
' (shown for a machine whose time zone is UTC+02:00 on that date; a machine set to UTC prints 09:00:00)
```
<!-- /test -->

## See Also

- [ParseJson](ParseJson) function -- parses a JSON string into a **Dictionary** or **Collection**
- [ConvertToJson](ConvertToJson) function -- serializes a value to a JSON string
- [ParseIso](ParseIso) function -- parses an ISO 8601 string to a local **Date**
- [ConvertToIso](ConvertToIso) function -- converts a local **Date** to an ISO 8601 UTC string
- [ParseUtc](ParseUtc) function -- converts a UTC **Date** to local time
- [ConvertToUtc](ConvertToUtc) function -- converts a local **Date** to UTC
- [VBA_JSON package](../) -- overview
