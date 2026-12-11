---
title: JSON
parent: yyjson Package
permalink: /tB/Packages/Contributed/yyjson/JSON
has_toc: false
---

# JSON module
{: .no_toc }

The **JSON** module is the entry point of the package. It reads text and bytes into a [**JsonValue**](JsonValue), creates new documents, writes values as JSON, and applies patches.

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("[1,2]")
doc.Append "three"
Debug.Print JSON.Stringify(doc)                          ' [1,2,"three"]
Debug.Print JSON.Stringify(Array(True, Null, "x"))       ' [true,null,"x"]
```

A function that fails raises a run-time error, as [Errors](.#errors) describes.

* TOC
{:toc}

## Enumerations

### JsonError
{: .no_toc }

The numbers of the package's run-time errors.

| Member | Value | Meaning |
|:-------|------:|:--------|
| **JsonErrParse** | -2147218804 | The text is not JSON. |
| **JsonErrSerialization** | -2147218803 | The value cannot be written: it has an infinite number or NaN, or a string with half of a surrogate pair. |
| **JsonErrReadOnly** | -2147218802 | A change of a read-only document. |
| **JsonErrTypeMismatch** | -2147218801 | The member does not apply to a value of this kind, such as **AsLong** of a string. |
| **JsonErrInvalidKey** | -2147218800 | The key of an object is not a **String**, or an object that is converted has a key twice or an item without a key. |
| **JsonErrInvalidIndex** | -2147218799 | The index of an array is negative or is not of a whole number type. |
| **JsonErrIndexOutOfBounds** | -2147218798 | A change at an index outside the array. |
| **JsonErrUnsupportedType** | -2147218797 | A value of a type that has no JSON form (see [Writing ordinary values](.#writing-ordinary-values)). |
| **JsonErrNestingLimit** | -2147218796 | The document is too deep (see [Limits](.#limits)). |
| **JsonErrUninitialized** | -2147218795 | A **JsonValue** created with **New**, which belongs to no document. |
| **JsonErrEnumeration** | -2147218794 | The members or elements cannot be listed. |
| **JsonErrInternal** | -2147218793 | An unexpected failure inside the package. |
| **JsonErrPointer** | -2147218792 | A JSON Pointer is not valid or names no value. |
| **JsonErrPatch** | -2147218791 | A JSON Patch is not valid, or one of its operations failed. |
| **JsonErrInvalidOptions** | -2147218790 | The options have an unknown flag, or two that exclude each other. |

### JsonKind
{: .no_toc }

The kind of a value, as [**JsonValue.Kind**](JsonValue#kind) reports it.

| Member | Value | Meaning |
|:-------|------:|:--------|
| **JsonMissing** | 0 | No value. [**Kind**](JsonValue#kind) does not return it: reading a value that does not exist gives **Nothing**. |
| **JsonNull** | 1 | `null`. |
| **JsonBoolean** | 2 | `true` or `false`. |
| **JsonInteger** | 3 | An integer that is stored as a signed 64-bit number: a negative number that was read, or an integer that the program stored. |
| **JsonUnsigned** | 4 | An integer that is stored as an unsigned 64-bit number: zero or a positive number that was read, or a **Decimal** too large for a signed one. |
| **JsonReal** | 5 | A number that is stored as a **Double**. |
| **JsonString** | 6 | A string. |
| **JsonArray** | 7 | An array. |
| **JsonObject** | 8 | An object. |

The same integer can be a **JsonInteger** or a **JsonUnsigned**: `5` in a text is a **JsonUnsigned**, and 5 that the program stored is a **JsonInteger**. Use [**JsonValue.IsNumber**](JsonValue#isnumber) to ask for a number of any kind.

### JsonReadOptions
{: .no_toc }

The options of the functions that read JSON. Combine them with **Or**.

| Member | Value | Meaning |
|:-------|------:|:--------|
| **JsonReadDefault** | 0 | Only JSON as RFC 8259 defines it. |
| **JsonAllowComments** | 1 | Accept `/* */` and `//` comments. |
| **JsonAllowTrailingCommas** | 2 | Accept a comma after the last member or element. |
| **JsonAllowBOM** | 4 | Accept a byte order mark at the start. |
| **JsonAllowInfAndNaN** | 8 | Accept `Infinity`, `inf` and `NaN` as numbers. |
| **JsonRejectDuplicateKeys** | 16 | Refuse an object that has the same key twice. |

### JsonWriteOptions
{: .no_toc }

The options of the functions that write JSON. Combine them with **Or**.

| Member | Value | Meaning |
|:-------|------:|:--------|
| **JsonWriteDefault** | 0 | Write every character as itself where JSON allows it. |
| **JsonEscapeUnicode** | 1 | Write a character that is not ASCII as `\u` and four digits. |
| **JsonEscapeSlashes** | 2 | Write `/` as `\/`. |
| **JsonIndentTwoSpaces** | 4 | Write each member and element on a line of its own, with two spaces for each level. |
| **JsonWriteInfAndNaN** | 8 | Write an infinite number as `Infinity` and NaN as `NaN`, which are not JSON. |
| **JsonWriteInfAndNaNAsNull** | 16 | Write an infinite number and NaN as `null`. |

<!-- test: WriteTests.ToJson_Options_ChangeTheText, WriteTests.Stringify_NonFiniteNumber_NeedsAnOption -->
**JsonIndentTwoSpaces** has its effect whether *Pretty* is **True** or **False**. Without one of the last two options, an infinite number or NaN raises the error **JsonErrSerialization**. The two together raise **JsonErrInvalidOptions**.
<!-- /test -->

## Reading

### Parse
{: .no_toc }

Reads JSON text and returns its value.

Syntax: **JSON.Parse** ( *Text* [ , *ReadOnlyMode* [ , *Options* ] ] ) **As** [**JsonValue**](JsonValue)

*Text*
: *required* A **String** that holds one JSON value of any kind. Spaces and line breaks around it are allowed.

*ReadOnlyMode*
: *optional* A **Boolean**. **True** returns a document that cannot be changed. **False**, the default.

*Options*
: *optional* [**JsonReadOptions**](#jsonreadoptions) flags. **JsonReadDefault**, the default.

<!-- test: ParseTests.Parse_TextThatIsNotJson_RaisesJsonErrParse, ParseTests.Parse_ScalarRoot_IsRead, ParseTests.Parse_Options_AcceptTheirExtension, ParseTests.Parse_ByteOrderMark_IsAnErrorWithoutTheOption, ParseTests.Parse_UnknownOption_RaisesJsonErrInvalidOptions, ParseTests.Parse_UnpairedSurrogateInTheText_IsReadAsTheReplacementCharacter -->
Text that is not JSON raises the error **JsonErrParse**. So does a number too large for a **Double**, such as `1e400`, and half of a surrogate pair written as an escape, such as `\ud800`. Half of a surrogate pair that stands in *Text* as a character is read as U+FFFD, the replacement character.
<!-- /test -->

<!-- test: ParseTests.Parse_RepeatedKey_KeepsEveryMember, ParseTests.Parse_RepeatedKey_IsAnErrorWithTheOption -->
An object that has the same key twice keeps both members. [**Item**](JsonValue#item) returns the first one. [**Keys**](JsonValue#keys) and [**Count**](JsonValue#count) include both, and both are written. With **JsonRejectDuplicateKeys** such a text raises the error **JsonErrParse**. Keys that differ in case are different keys.
<!-- /test -->

```tb check_build check_run
Dim settings As JsonValue
Set settings = JSON.Parse("{""port"":80, /* web */ ""hosts"":[""a"",""b"",]}", True, JsonAllowComments Or JsonAllowTrailingCommas)
Debug.Print settings("port").AsLong             ' 80
Debug.Print settings("hosts").Count             ' 2
Debug.Print settings.IsReadOnly                 ' True
```

### TryParse
{: .no_toc }

Reads JSON text and returns whether it is valid.

Syntax: **JSON.TryParse** ( *Text*, *Result* [ , *ReadOnlyMode* [ , *Options* ] ] ) **As Boolean**

*Result*
: *required* A [**JsonValue**](JsonValue) variable that receives the value. It is passed **ByRef**, and is **Nothing** when the function returns **False**.

*Text*, *ReadOnlyMode*, *Options*
: As for [**Parse**](#parse).

The function returns **False** where **Parse** raises **JsonErrParse** or **JsonErrNestingLimit**, and does not say why the text is not valid. Unknown options and a lack of memory still raise an error.

```tb check_build check_run
Dim v As JsonValue
Debug.Print JSON.TryParse("{""ok"":true}", v)   ' True
Debug.Print v("ok").AsBoolean                   ' True
Debug.Print JSON.TryParse("{ok}", v)            ' False
Debug.Print v Is Nothing                        ' True
```

### IsValid
{: .no_toc }

Returns whether a text is JSON.

Syntax: **JSON.IsValid** ( *Text* [ , *Options* ] ) **As Boolean**

*Text*, *Options*
: As for [**Parse**](#parse).

The function reads the whole text. Call [**TryParse**](#tryparse) instead when the value is needed as well.

### ParseVariant
{: .no_toc }

Reads JSON text and returns ordinary values.

Syntax: **JSON.ParseVariant** ( *Text* [ , *Options* ] ) **As Variant**

*Text*, *Options*
: As for [**Parse**](#parse).

The result is that of [**JsonValue.ToVariant**](JsonValue#tovariant): a [**JsonObjectCollection**](JsonObjectCollection) for an object, a **Variant** array for an array, and a plain value for the rest. Assign the result with **Set** when the text holds an object.

<!-- test: ObjectCollectionTests.ToVariant_RepeatedKey_RaisesJsonErrInvalidKey -->
An object that has the same key twice raises the error **JsonErrInvalidKey**.
<!-- /test -->

```tb check_build check_run
Dim person As Variant
Set person = JSON.ParseVariant("{""name"":""Ann"",""tags"":[""a"",""b""]}")
Debug.Print person("name")                      ' Ann
Debug.Print UBound(person("tags"))              ' 1
```

### ParseBytes
{: .no_toc }

Reads JSON from UTF-8 bytes and returns its value.

Syntax: **JSON.ParseBytes** ( *Bytes* [ , *ReadOnlyMode* [ , *Options* ] ] ) **As** [**JsonValue**](JsonValue)

*Bytes*
: *required* A **Byte** array of one dimension that holds the text in UTF-8. The array is not changed.

*ReadOnlyMode*, *Options*
: As for [**Parse**](#parse).

<!-- test: ParseTests.ParseBytes_ReadsUtf8 -->
The function reads UTF-8 only: text in UTF-16 raises the error **JsonErrParse**, as does an array that has not been dimensioned. A file that starts with a byte order mark needs the option **JsonAllowBOM**.
<!-- /test -->

This function reads a JSON file:

```tb check_build
Function ReadJsonFile(ByVal path As String) As JsonValue
    Dim f As Integer = FreeFile
    Open path For Binary Access Read As #f
    Dim bytes() As Byte
    If LOF(f) > 0 Then
        ReDim bytes(0 To CLng(LOF(f)) - 1)
        Get #f, , bytes
    End If
    Close #f
    Return JSON.ParseBytes(bytes, False, JsonAllowBOM)
End Function
```

### TryParseBytes
{: .no_toc }

Reads JSON from UTF-8 bytes and returns whether it is valid.

Syntax: **JSON.TryParseBytes** ( *Bytes*, *Result* [ , *ReadOnlyMode* [ , *Options* ] ] ) **As Boolean**

*Bytes*
: As for [**ParseBytes**](#parsebytes).

*Result*, *ReadOnlyMode*, *Options*
: As for [**TryParse**](#tryparse).

### IsValidBytes
{: .no_toc }

Returns whether UTF-8 bytes hold JSON.

Syntax: **JSON.IsValidBytes** ( *Bytes* [ , *Options* ] ) **As Boolean**

*Bytes*, *Options*
: As for [**ParseBytes**](#parsebytes).

## Building

### CreateObject
{: .no_toc }

Returns a new document that is an empty object.

Syntax: **JSON.CreateObject** ( ) **As** [**JsonValue**](JsonValue)

```tb check_build check_run
Dim o As JsonValue = JSON.CreateObject()
o.Put "name", "Ann"
o.PutArray("tags").Append "a"
Debug.Print o.ToJson()                          ' {"name":"Ann","tags":["a"]}
```

### CreateArray
{: .no_toc }

Returns a new document that is an array, empty or made from its arguments.

Syntax: **JSON.CreateArray** ( [ *value1* [ , *value2* ... ] ] ) **As** [**JsonValue**](JsonValue)

*value1*, *value2* ...
: *optional* The elements, each of them a value that [can be written](.#writing-ordinary-values). An array as an argument becomes one element, an array inside the array.

```tb check_build check_run
Debug.Print JSON.CreateArray().ToJson()                        ' []
Debug.Print JSON.CreateArray(1, "x", Array(2, 3)).ToJson()     ' [1,"x",[2,3]]
```

## Writing

### Stringify
{: .no_toc }

Returns a value as JSON text.

Syntax: **JSON.Stringify** ( *Value* [ , *Pretty* [ , *Options* ] ] ) **As String**

*Value*
: *required* A [**JsonValue**](JsonValue), or another value that [can be written](.#writing-ordinary-values).

*Pretty*
: *optional* A **Boolean**. **True** writes each member and element on a line of its own, with four spaces for each level. **False**, the default, writes no spaces or line breaks.

*Options*
: *optional* [**JsonWriteOptions**](#jsonwriteoptions) flags. **JsonWriteDefault**, the default.

The lines of pretty-printed text end in a line feed, `vbLf`. [**JsonValue.ToJson**](JsonValue#tojson) does the same for a **JsonValue**.

```tb check_build check_run
Debug.Print JSON.Stringify(Array(1, "a/b"), False, JsonEscapeSlashes)    ' [1,"a\/b"]
Debug.Print Replace(JSON.Stringify(Array(1, 2), True), vbLf, "|")        ' [|    1,|    2|]
```

### StringifyBytes
{: .no_toc }

Returns a value as JSON in UTF-8 bytes.

Syntax: **JSON.StringifyBytes** ( *Value* [ , *Pretty* [ , *Options* ] ] ) **As Byte()**

*Value*, *Pretty*, *Options*
: As for [**Stringify**](#stringify).

<!-- test: WriteTests.StringifyBytes_IsUtf8WithoutAByteOrderMark -->
The array has the lower bound 0, and has no byte order mark and no final zero byte, so it can be written to a file as it is.
<!-- /test -->

## Patching

### ApplyPatch
{: .no_toc }

Returns a copy of a value, changed by a JSON Patch (RFC 6902).

Syntax: **JSON.ApplyPatch** ( *Target*, *Patch* ) **As** [**JsonValue**](JsonValue)

*Target*
: *required* The [**JsonValue**](JsonValue) to copy and change.

*Patch*
: *required* A **JsonValue** that is an array of operations. Each operation is an object with the member `op`, which is `add`, `remove`, `replace`, `move`, `copy` or `test`.

<!-- test: PointerAndPatchTests.ApplyPatch_FollowsRfc6902, PointerAndPatchTests.ApplyPatch_OperationThatFails_RaisesJsonErrPatch, PointerAndPatchTests.ApplyPatch_LeavesItsArgumentsUnchanged -->
Neither argument is changed, and both can be read-only. The result is a new document that can be changed. When an operation fails, the function raises the error **JsonErrPatch** and returns nothing, so a patch is applied as a whole or not at all. The description gives the number of the operation, counted from 1. The operation `test` compares numbers by value, so `1` equals `1.0`, and ignores the order of the members of an object.
<!-- /test -->

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""a"":1,""list"":[1,3]}")
Dim patch As JsonValue = JSON.Parse("[{""op"":""add"",""path"":""/list/1"",""value"":2},{""op"":""remove"",""path"":""/a""}]")
Debug.Print JSON.ApplyPatch(doc, patch).ToJson()       ' {"list":[1,2,3]}
Debug.Print doc.ToJson()                               ' {"a":1,"list":[1,3]}

On Error Resume Next
Set doc = JSON.ApplyPatch(doc, JSON.Parse("[{""op"":""test"",""path"":""/a"",""value"":2}]"))
Debug.Print Err.Description                            ' JSON patch error: failed to test equal at operation 1 (patch error 6).
```

### MergePatch
{: .no_toc }

Returns a copy of a value, changed by a JSON Merge Patch (RFC 7396).

Syntax: **JSON.MergePatch** ( *Target*, *Patch* ) **As** [**JsonValue**](JsonValue)

*Target*
: *required* The [**JsonValue**](JsonValue) to copy and change.

*Patch*
: *required* A **JsonValue**. A member of the patch replaces the member of *Target* with the same key, an object is merged into an object, and `null` removes the member. A patch that is not an object replaces the whole value.

<!-- test: PointerAndPatchTests.MergePatch_FollowsRfc7396 -->
Neither argument is changed. Because `null` means removal, a merge patch cannot set a member to `null`; [**ApplyPatch**](#applypatch) can. The order of the members can change: those that the patch names come after the others.
<!-- /test -->

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""a"":{""b"":1,""c"":2},""d"":3}")
Debug.Print JSON.MergePatch(doc, JSON.Parse("{""a"":{""b"":null,""e"":5}}")).ToJson()    ' {"d":3,"a":{"c":2,"e":5}}
```

## Information

### Version
{: .no_toc }

The version of the yyjson C library that is linked into the program. A **String**, read-only.

Syntax: *text* **=** **JSON.Version**

```tb check_build check_run
Debug.Print JSON.Version                        ' 0.13.0
```

## See Also

- [JsonValue](JsonValue) class -- a value inside a document
- [JsonObjectCollection](JsonObjectCollection) class -- a JSON object as a collection of ordinary values
- [yyjson Package](.) -- the package
