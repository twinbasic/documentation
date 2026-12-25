---
title: JsonValue
parent: yyjson Package
permalink: /tB/Packages/Contributed/yyjson/JsonValue
has_toc: false
---

# JsonValue class
{: .no_toc }

A **JsonValue** is one value inside a JSON document: an object, an array, a string, a number, a Boolean or null. [**JSON.Parse**](JSON#parse), [**JSON.CreateObject**](JSON#createobject) and [**JSON.CreateArray**](JSON#createarray) return the root of a document, and [**Item**](#item), [**Pointer**](#pointer) and **For Each** return the values inside it.

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""user"":{""name"":""Ann"",""age"":31},""tags"":[""a"",""b""]}")
Debug.Print doc("user")("name").AsString        ' Ann
Debug.Print doc("tags")(0).AsString             ' a

doc("user")("age") = 32
doc("tags").Append "c"
Debug.Print doc.ToJson()                        ' {"user":{"name":"Ann","age":32},"tags":["a","b","c"]}
```

<!-- test: compile ConcatenateJsonValue, compile AssignJsonValueToString, compile AssignJsonValueToLong, compile PrintJsonValue -->
A **JsonValue** is not converted to a string or a number by itself. Read it with the member for the type that is wanted, such as [**AsString**](#asstring) or [**AsLong**](#aslong). `s = doc("name")` and `"Name: " & doc("name")` are compile error TB5103, *Too few arguments*. `Debug.Print doc("name")` compiles.
<!-- /test -->

<!-- test: ValueTests.New_JsonValue_RaisesJsonErrUninitialized -->
A **JsonValue** created with **New** belongs to no document, and all its members raise the error **JsonErrUninitialized**.
<!-- /test -->

## Values and their document

<!-- test: ValueTests.Put_JsonValue_IsCopied, ValueTests.Child_OutlivesTheRootAndItsPlace -->
Two variables that hold the same value of a document see each other's changes. A value that is stored in a document, with [**Put**](#put) or any other member, is copied, so a later change of the original does not reach the copy. [**PutObject**](#putobject), [**PutArray**](#putarray), [**AppendObject**](#appendobject) and [**AppendArray**](#appendarray) return the new child itself.

A **JsonValue** stays valid when the variable that held the root is released, and when the value is removed from its place or replaced.
<!-- /test -->

<!-- test: ValueTests.ReadOnly_ChangesRaiseJsonErrReadOnly -->
In a read-only document, which is read with *ReadOnlyMode* **True**, every member that changes a value raises the error **JsonErrReadOnly**. [**Clone**](#clone) returns a copy that can be changed.
<!-- /test -->

```tb check_build check_run
Dim inner As JsonValue = JSON.CreateArray(1)
Dim doc As JsonValue = JSON.CreateObject()
doc.Put "copy", inner
inner.Append 2
Debug.Print doc.ToJson()                        ' {"copy":[1]}

Dim child As JsonValue = doc.PutArray("child")
child.Append 3
Debug.Print doc.ToJson()                        ' {"copy":[1],"child":[3]}
```

* TOC
{:toc}

## For Each

<!-- test: ValueTests.ForEach_Array_GivesJsonValues, ValueTests.ForEach_Object_GivesKeys, ValueTests.ForEach_ChangeInTheLoop_DoesNotChangeTheLoop -->
**For Each** over an array gives its elements, each a **JsonValue**. Over an object it gives the keys, each a **String**, in the order of the document. The loop runs over the members or elements that were there when it started, whatever the loop adds or removes.
<!-- /test -->

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""a"":[1,2],""b"":[3]}")
Dim key As Variant
Dim element As JsonValue
Dim total As Long
For Each key In doc
    For Each element In doc(key)
        total += element.AsLong
    Next
Next
Debug.Print total                               ' 6
```

<!-- test: ValueTests.ForEach_Scalar_RaisesJsonErrTypeMismatch, bug for-each-resume-next-loops -->
> [!NOTE] 1.0.0.4, BETA 1064
> **For Each** over a value that is neither an array nor an object raises run-time error -2147352567, *Exception occurred*, and not the package's own error **JsonErrTypeMismatch**. The package raises its error, and twinBASIC replaces it with this one. Check [**IsArray**](#isarray) or [**IsObject**](#isobject) before the loop.

## Reading a value of a known type

Some methods read a **Boolean**, a **Long**, a **LongLong** or a **String** from inside an object or an array, and create no **JsonValue** for it. Each comes in four forms, one for each type:

| Methods | What they read |
|:--------|:---------------|
| [**GetBoolean**, **GetLong**, **GetLongLong**, **GetString**](#getboolean-getlong-getlonglong-getstring) | a member of an object, by its key |
| [**GetBooleanAt**, **GetLongAt**, **GetLongLongAt**, **GetStringAt**](#getbooleanat-getlongat-getlonglongat-getstringat) | an element of an array, by its index |
| [**GetBooleanNested**, **GetLongNested**, **GetLongLongNested**, **GetStringNested**](#getbooleannested-getlongnested-getlonglongnested-getstringnested) | a member of an object two or three levels down |
| [**GetBooleanUtf8**, **GetLongUtf8**, **GetLongLongUtf8**, **GetStringUtf8**](#getbooleanutf8-getlongutf8-getlonglongutf8-getstringutf8) | a member of an object, by its key in UTF-8 bytes |
| [**TryGetBoolean**, **TryGetLong**, **TryGetLongLong**, **TryGetString**](#trygetboolean-trygetlong-trygetlonglong-trygetstring) | a member of an object, and whether it could be read |
| [**TryReadBooleanColumn**, **TryReadLongColumn**, **TryReadLongLongColumn**, **TryReadStringColumn**](#tryreadbooleancolumn-tryreadlongcolumn-tryreadlonglongcolumn-tryreadstringcolumn) | the same member of every object of an array, into an array |

[**ToLongArray**](#tolongarray) copies an array of integers into a **Long** array.

They read a value as [**AsBoolean**](#asboolean), [**AsLong**](#aslong), [**AsLongLong**](#aslonglong) and [**AsString**](#asstring) do: a **Boolean** only from `true` or `false`, a **Long** or a **LongLong** only from a number written without a fraction or an exponent (see [Numbers](.#numbers)), and a **String** only from a JSON string. The **Get** methods raise an error for a member that is missing, where [**Item**](#item) returns **Nothing**. The **TryGet** and **TryRead** methods raise no error for a value that is missing or of another kind, and return **False**.

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""name"":""Ann"",""age"":31,""tags"":[""a"",""b""]}")
Debug.Print doc.GetString("name")               ' Ann
Debug.Print doc.GetLong("age") + 1              ' 32
Debug.Print doc("tags").GetStringAt(1)          ' b

Dim height As Long
Debug.Print doc.TryGetLong("height", height)    ' False
Debug.Print height                              ' 0
```

## Properties

### AsBoolean
{: .no_toc }

The value of a JSON `true` or `false`. A **Boolean**, read-only.

Syntax: *flag* **=** *value*.**AsBoolean**

A value of any other kind raises the error **JsonErrTypeMismatch**.

### AsDecimal
{: .no_toc }

A number as a **Decimal**. Read-only.

Syntax: *number* **=** *value*.**AsDecimal**

An integer is exact. Any other number is converted from the **Double** that holds it, which keeps about 15 digits. A number outside the range of a **Decimal** raises run-time error 6, and a value that is not a number raises **JsonErrTypeMismatch**.

### AsDouble
{: .no_toc }

A number as a **Double**. Read-only.

Syntax: *number* **=** *value*.**AsDouble**

An integer of more than 15 digits can be rounded. A value that is not a number raises the error **JsonErrTypeMismatch**.

### AsLong
{: .no_toc }

An integer as a **Long**. Read-only.

Syntax: *number* **=** *value*.**AsLong**

A number that is written with a fraction or an exponent, such as `3.0`, raises the error **JsonErrTypeMismatch**, as does a value that is not a number (see [Numbers](.#numbers)). An integer outside the range of a **Long** raises run-time error 6.

### AsLongLong
{: .no_toc }

An integer as a **LongLong**, in 32-bit and 64-bit programs. Read-only.

Syntax: *number* **=** *value*.**AsLongLong**

The errors are those of [**AsLong**](#aslong). An integer above 9223372036854775807 raises run-time error 6; [**AsDecimal**](#asdecimal) reads it.

### AsNumberText
{: .no_toc }

A number as JSON text. A **String**, read-only.

Syntax: *text* **=** *value*.**AsNumberText**

The text is the number as the package writes it, which can differ from the text that was read: `1e3` becomes `1000.0`. A value that is not a number raises the error **JsonErrTypeMismatch**.

### AsString
{: .no_toc }

The text of a JSON string. A **String**, read-only.

Syntax: *text* **=** *value*.**AsString**

A value of any other kind, a number or `null` included, raises the error **JsonErrTypeMismatch**. [**ToJson**](#tojson) returns a value of any kind as text.

### AsVariant
{: .no_toc }

A string, a number, a Boolean or null as a **Variant**. Read-only.

Syntax: *result* **=** *value*.**AsVariant**

The type depends on the value: **String**, **Boolean**, **Null**, or for a number the type that [Numbers](.#numbers) describes. An object or an array raises the error **JsonErrTypeMismatch**; [**ToVariant**](#tovariant) converts those too.

```tb check_build check_run
Dim a As JsonValue = JSON.Parse("[5, 5000000000, 5.0, ""x"", null]")
Dim element As JsonValue
For Each element In a
    Debug.Print TypeName(element.AsVariant)
Next
' Output:
' Long
' LongLong
' Double
' String
' Null
```

### Count
{: .no_toc }

The number of members of an object or elements of an array. A **LongPtr**, read-only.

Syntax: *n* **=** *value*.**Count**

A value of any other kind raises the error **JsonErrTypeMismatch**. In a 64-bit program a **LongPtr** is a **LongLong**, which the compiler does not assign to a **Long** by itself; convert it with `CLng`.

```tb check_build check_run arch=win32,win64
Dim a As JsonValue = JSON.Parse("[10,20,30]")
Dim i As Long
Dim total As Long
For i = 0 To CLng(a.Count) - 1
    total += a(i).AsLong
Next
Debug.Print total                               ' 60
```

### IsArray
{: .no_toc }

**True** when the value is an array. A **Boolean**, read-only.

Syntax: *flag* **=** *value*.**IsArray**

### IsNull
{: .no_toc }

**True** when the value is JSON `null`. A **Boolean**, read-only.

Syntax: *flag* **=** *value*.**IsNull**

A member that is missing is **Nothing** and not a null, so it has no **IsNull**. [**Contains**](#contains) tells whether a member exists.

### IsNumber
{: .no_toc }

**True** when the value is a number of any kind. A **Boolean**, read-only.

Syntax: *flag* **=** *value*.**IsNumber**

### IsObject
{: .no_toc }

**True** when the value is an object. A **Boolean**, read-only.

Syntax: *flag* **=** *value*.**IsObject**

### IsReadOnly
{: .no_toc }

**True** when the value belongs to a read-only document. A **Boolean**, read-only.

Syntax: *flag* **=** *value*.**IsReadOnly**

### Item
{: .no_toc }

A member of an object or an element of an array. The default member of the class.

Syntax: *result* **=** *value*.**Item** ( *key* )

Syntax: *value*.**Item** ( *key* ) **=** *newValue*

*key*
: *required* For an object, a **String** that is the key, compared with regard to case. For an array, the index, counted from 0, as a **Byte**, **Integer**, **Long** or **LongLong**.

*newValue*
: A value that [can be written](.#writing-ordinary-values). It is copied into the document.

<!-- test: ValueTests.Item_MissingMemberOrElement_IsNothing, ValueTests.Item_KeyOfTheWrongType_RaisesAnError, ValueTests.Item_Assignment_ChangesTheDocument, ValueTests.Item_AssignmentPastTheEnd_RaisesJsonErrIndexOutOfBounds -->
Reading returns a **JsonValue**, or **Nothing** when the key or the index does not exist. An index that is negative or of another type, a string of digits and a **Double** included, raises the error **JsonErrInvalidIndex**, and a key that is not a **String** raises **JsonErrInvalidKey**.

Assigning to a key adds the member or replaces it. Assigning to an index replaces an element that exists; an index past the end raises **JsonErrIndexOutOfBounds**, and [**Append**](#append) adds an element. Because **Item** is the default member, `value(key)` reads and writes a member.
<!-- /test -->

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""n"":[1,2]}")
doc("n")(0) = 10
doc("new") = Array("x", "y")
Debug.Print doc.ToJson()                        ' {"n":[10,2],"new":["x","y"]}
Debug.Print doc("none") Is Nothing              ' True
Debug.Print doc("n")(5) Is Nothing              ' True
```

### Kind
{: .no_toc }

The kind of the value. A [**JsonKind**](JSON#jsonkind), read-only.

Syntax: *kind* **=** *value*.**Kind**

```tb check_build check_run
Dim v As JsonValue = JSON.Parse("[""x"",2.5]")
Debug.Print v.Kind = JsonArray                  ' True
Debug.Print v(0).Kind = JsonString              ' True
Debug.Print v(1).Kind = JsonReal                ' True
```

## Methods

### Append
{: .no_toc }

Adds an element at the end of an array.

Syntax: *value*.**Append** *newValue*

*newValue*
: *required* A value that [can be written](.#writing-ordinary-values). It is copied.

A value that is not an array raises the error **JsonErrTypeMismatch**.

### AppendArray
{: .no_toc }

Adds an empty array at the end of an array and returns it.

Syntax: *value*.**AppendArray** ( ) **As JsonValue**

### AppendObject
{: .no_toc }

Adds an empty object at the end of an array and returns it.

Syntax: *value*.**AppendObject** ( ) **As JsonValue**

```tb check_build check_run
Dim people As JsonValue = JSON.CreateArray()
Dim name As Variant
For Each name In Array("Ann", "Bea")
    people.AppendObject().Put "name", name
Next
Debug.Print people.ToJson()                     ' [{"name":"Ann"},{"name":"Bea"}]
```

### Clear
{: .no_toc }

Removes all members of an object or all elements of an array.

Syntax: *value*.**Clear**

A value of any other kind raises the error **JsonErrTypeMismatch**.

### Clone
{: .no_toc }

Returns a copy of the value and everything inside it, as a new document.

Syntax: *value*.**Clone** ( ) **As JsonValue**

The copy can be changed, even when the original is read-only.

### Contains
{: .no_toc }

Returns whether an object has a member with a key.

Syntax: *value*.**Contains** ( *key* ) **As Boolean**

*key*
: *required* A **String**, compared with regard to case.

A member whose value is `null` counts as a member. A value that is not an object raises the error **JsonErrTypeMismatch**.

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""a"":null}")
Debug.Print doc.Contains("a")                   ' True
Debug.Print doc.Contains("A")                   ' False
```

### GetBoolean, GetLong, GetLongLong, GetString
{: .no_toc }

Returns the value of a member of an object as a **Boolean**, a **Long**, a **LongLong** or a **String**.

Syntax: *value*.**GetBoolean** ( *key* ) **As Boolean**

Syntax: *value*.**GetLong** ( *key* ) **As Long**

Syntax: *value*.**GetLongLong** ( *key* ) **As LongLong**

Syntax: *value*.**GetString** ( *key* ) **As String**

*key*
: *required* A **String** that is the key of the member, compared with regard to case.

<!-- test: TypedReadTests.GetByKey_ReadsTheMember, TypedReadTests.GetByKey_MissingMember_RaisesJsonErrInvalidKey, TypedReadTests.GetByKey_WrongKind_RaisesJsonErrTypeMismatch, TypedReadTests.GetByKey_IntegerOutOfRange_RaisesOverflow -->
A member that is missing raises the error **JsonErrInvalidKey**. A member of another kind, or a value that is not an object, raises **JsonErrTypeMismatch**. **GetLong** and **GetLongLong** read integers only, so `3.0` and `"5"` raise it too. An integer outside the range of the type raises run-time error 6.
<!-- /test -->

`value.GetLong(key)` gives the same result as `value(key).AsLong`, which raises run-time error 91 for a member that is missing.

### GetBooleanAt, GetLongAt, GetLongLongAt, GetStringAt
{: .no_toc }

Returns an element of an array as a **Boolean**, a **Long**, a **LongLong** or a **String**.

Syntax: *value*.**GetBooleanAt** ( *index* ) **As Boolean**

Syntax: *value*.**GetLongAt** ( *index* ) **As Long**

Syntax: *value*.**GetLongLongAt** ( *index* ) **As LongLong**

Syntax: *value*.**GetStringAt** ( *index* ) **As String**

*index*
: *required* A **Long**, the index of the element, counted from 0.

<!-- test: TypedReadTests.GetAt_ReadsTheElement, TypedReadTests.GetAt_BadIndexOrNotAnArray_RaisesAnError -->
A negative index raises the error **JsonErrInvalidIndex**, and an index past the end raises **JsonErrIndexOutOfBounds**. A value that is not an array raises **JsonErrTypeMismatch**. The element is read and checked as [**GetLong**](#getboolean-getlong-getlonglong-getstring) and the others read a member.
<!-- /test -->

### GetBooleanNested, GetLongNested, GetLongLongNested, GetStringNested
{: .no_toc }

Returns a member of an object two or three levels down, as a **Boolean**, a **Long**, a **LongLong** or a **String**.

Syntax: *value*.**GetBooleanNested** ( *parentKey*, *key* [ , *middle* ] ) **As Boolean**

Syntax: *value*.**GetLongNested** ( *parentKey*, *key* [ , *middle* ] ) **As Long**

Syntax: *value*.**GetLongLongNested** ( *parentKey*, *key* [ , *middle* ] ) **As LongLong**

Syntax: *value*.**GetStringNested** ( *parentKey*, *key* [ , *middle* ] ) **As String**

*parentKey*
: *required* A **String**, the key of the member of this object that holds the next level.

*key*
: *required* A **String**, the key of the member that is read.

*middle*
: *optional* A **String**, the key of a level between the two. With it, the method reads `value(parentKey)(middle)(key)`. Without it, or with an empty string, it reads `value(parentKey)(key)`.

<!-- test: TypedReadTests.GetNested_ReadsTwoAndThreeLevelsDown, TypedReadTests.GetNested_MissingLevelOrNotAnObject_RaisesAnError -->
Every key is compared with regard to case. A level or a member that is missing raises the error **JsonErrInvalidKey**, and a level that is not an object raises **JsonErrTypeMismatch**. The member is read and checked as [**GetLong**](#getboolean-getlong-getlonglong-getstring) and the others read it.

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""user"":{""name"":""Ann"",""home"":{""city"":""Oslo""}}}")
Debug.Print doc.GetStringNested("user", "name")             ' Ann
Debug.Print doc.GetStringNested("user", "city", "home")     ' Oslo
```
<!-- /test -->

### GetBooleanUtf8, GetLongUtf8, GetLongLongUtf8, GetStringUtf8
{: .no_toc }

Returns the value of a member of an object, whose key is given in UTF-8 bytes, as a **Boolean**, a **Long**, a **LongLong** or a **String**.

Syntax: *value*.**GetBooleanUtf8** ( *bytes* [ , *byteCount* ] ) **As Boolean**

Syntax: *value*.**GetLongUtf8** ( *bytes* [ , *byteCount* ] ) **As Long**

Syntax: *value*.**GetLongLongUtf8** ( *bytes* [ , *byteCount* ] ) **As LongLong**

Syntax: *value*.**GetStringUtf8** ( *bytes* [ , *byteCount* ] ) **As String**

*bytes*
: *required* A **Byte** array that holds the key in UTF-8, from its first element. Its lower bound can be any number. It is passed **ByRef**.

*byteCount*
: *optional* A **Long**, the number of bytes of the key. The default, -1, takes the whole array. 0 names the empty key, and the array is then not read, so it can have no elements.

<!-- test: TypedReadTests.GetUtf8_KeyAsBytes, TypedReadTests.GetUtf8_BadLengthOrMissing_RaisesJsonErrInvalidKey -->
The bytes are compared with the keys byte for byte. A *byteCount* below -1, or more than the array holds, raises the error **JsonErrInvalidKey**, as does a key that is missing. The member is read and checked as [**GetLong**](#getboolean-getlong-getlonglong-getstring) and the others read it.
<!-- /test -->

### Insert
{: .no_toc }

Adds an element at a place in an array.

Syntax: *value*.**Insert** *index*, *newValue*

*index*
: *required* The index that the new element gets, counted from 0. The elements from there on move up by one. [**Count**](#count) adds the element at the end.

*newValue*
: *required* A value that [can be written](.#writing-ordinary-values). It is copied.

<!-- test: ValueTests.Insert_AcceptsCountAsTheIndex -->
An index above **Count** raises the error **JsonErrIndexOutOfBounds**.
<!-- /test -->

### Keys
{: .no_toc }

Returns the keys of an object.

Syntax: *value*.**Keys** ( ) **As Variant**

<!-- test: ValueTests.Keys_AreInDocumentOrder -->
The result is an array with the lower bound 0 that holds the keys in the order of the document. For an empty object it is an empty array, whose `UBound` is -1.
<!-- /test -->

A value that is not an object raises the error **JsonErrTypeMismatch**.

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""b"":1,""a"":2}")
Debug.Print Join(doc.Keys(), ",")               ' b,a
```

### Pointer
{: .no_toc }

Returns the value that a JSON Pointer (RFC 6901) names.

Syntax: *value*.**Pointer** ( *Path* ) **As JsonValue**

*Path*
: *required* A **String** of keys and indexes, each with a `/` before it, such as `/users/0/name`. In a key, `~1` stands for `/` and `~0` for `~`. The empty string names the value itself.

<!-- test: PointerAndPatchTests.Pointer_FollowsRfc6901, PointerAndPatchTests.Pointer_StartsAtTheValue, PointerAndPatchTests.Pointer_PlaceThatIsMissing_RaisesJsonErrPointer -->
The pointer starts at this value, not at the root of the document. A pointer that is not valid, or that names a place that does not exist, raises the error **JsonErrPointer**. This differs from [**Item**](#item), which returns **Nothing** for a missing place.
<!-- /test -->

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""users"":[{""name"":""Ann""}],""a/b"":1}")
Debug.Print doc.Pointer("/users/0/name").AsString    ' Ann
Debug.Print doc("users").Pointer("/0").ToJson()      ' {"name":"Ann"}
Debug.Print doc.Pointer("/a~1b").AsLong              ' 1
```

### Put
{: .no_toc }

Adds a member to an object, or replaces it.

Syntax: *value*.**Put** *key*, *newValue*

*key*
: *required* A **String** that is the key of the member.

*newValue*
: *required* A value that [can be written](.#writing-ordinary-values). It is copied.

<!-- test: ValueTests.Put_RepeatedKey_LeavesOneMember -->
A member that is replaced keeps its place in the order. When the object has the key twice, one member with the new value is left. A value that is not an object raises the error **JsonErrTypeMismatch**.
<!-- /test -->

### PutArray
{: .no_toc }

Adds a member that is an empty array, or replaces a member with one, and returns the array.

Syntax: *value*.**PutArray** ( *key* ) **As JsonValue**

*key*
: *required* A **String** that is the key of the member.

### PutObject
{: .no_toc }

Adds a member that is an empty object, or replaces a member with one, and returns the object.

Syntax: *value*.**PutObject** ( *key* ) **As JsonValue**

*key*
: *required* A **String** that is the key of the member.

<!-- test: ValueTests.PutObject_ReturnsTheNewChild -->
```tb check_build check_run
Dim doc As JsonValue = JSON.CreateObject()
doc.PutObject("size").Put "width", 20
Dim points As JsonValue = doc.PutArray("points")
points.AppendArray().Append 1
Debug.Print doc.ToJson()                        ' {"size":{"width":20},"points":[[1]]}
```
<!-- /test -->

### Remove
{: .no_toc }

Removes a member of an object or an element of an array.

Syntax: *value*.**Remove** ( *KeyOrIndex* ) **As Boolean**

*KeyOrIndex*
: *required* The key or the index, as for [**Item**](#item).

<!-- test: ValueTests.Remove_ReportsWhetherTheKeyWasThere -->
For an object, every member with the key is removed, and the result is **False** when there was none. For an array the result is **True**, and an index past the end raises the error **JsonErrIndexOutOfBounds**.
<!-- /test -->

### Replace
{: .no_toc }

Replaces an element of an array.

Syntax: *value*.**Replace** *index*, *newValue*

*index*
: *required* A **LongPtr**, the index of an element that exists. Any other index raises the error **JsonErrIndexOutOfBounds**.

*newValue*
: *required* A value that [can be written](.#writing-ordinary-values). It is copied.

### ToJson
{: .no_toc }

Returns the value, with everything inside it, as JSON text.

Syntax: *value*.**ToJson** ( [ *Pretty* [ , *Options* ] ] ) **As String**

*Pretty*, *Options*
: As for [**JSON.Stringify**](JSON#stringify).

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""a"":[1,{}]}")
Debug.Print doc("a").ToJson()                   ' [1,{}]
Debug.Print Replace(doc.ToJson(True), vbLf, "|")    ' {|    "a": [|        1,|        {}|    ]|}
```

### ToJsonBytes
{: .no_toc }

Returns the value, with everything inside it, as JSON in UTF-8 bytes.

Syntax: *value*.**ToJsonBytes** ( [ *Pretty* [ , *Options* ] ] ) **As Byte()**

*Pretty*, *Options*
: As for [**JSON.Stringify**](JSON#stringify).

The result is that of [**JSON.StringifyBytes**](JSON#stringifybytes).

### ToLongArray
{: .no_toc }

Returns the elements of an array of integers as a **Long** array.

Syntax: *value*.**ToLongArray** ( ) **As Long()**

<!-- test: TypedReadTests.ToLongArray_CopiesTheIntegers, TypedReadTests.ToLongArray_ElementNotALong_RaisesAnError -->
The result has the lower bound 0. For an empty array it is an array with no elements, whose `UBound` raises run-time error 9. An element that is not an integer, `2.0` included, or a value that is not an array, raises the error **JsonErrTypeMismatch**, and an integer outside the range of a **Long** raises run-time error 6.

```tb check_build check_run
Dim sizes() As Long
sizes = JSON.Parse("[38,40,42]").ToLongArray()
Debug.Print UBound(sizes) & " " & sizes(2)      ' 2 42
```
<!-- /test -->

### ToVariant
{: .no_toc }

Returns the value, with everything inside it, as ordinary values.

Syntax: *value*.**ToVariant** ( ) **As Variant**

An object becomes a [**JsonObjectCollection**](JsonObjectCollection), an array becomes a **Variant** array with the lower bound 0, and every other value becomes what [**AsVariant**](#asvariant) returns. Assign the result with **Set** when the value is an object. The result is a copy that no longer depends on the document. An object that has the same key twice raises the error **JsonErrInvalidKey**.

```tb check_build check_run
Dim doc As JsonValue = JSON.Parse("{""list"":[1,""x""]}")
Dim list As Variant = doc("list").ToVariant()
Debug.Print UBound(list)                        ' 1
Debug.Print list(1)                             ' x
```

### TryGetBoolean, TryGetLong, TryGetLongLong, TryGetString
{: .no_toc }

Reads the value of a member of an object as a **Boolean**, a **Long**, a **LongLong** or a **String**, and returns whether it could.

Syntax: *value*.**TryGetBoolean** ( *key*, *result* ) **As Boolean**

Syntax: *value*.**TryGetLong** ( *key*, *result* ) **As Boolean**

Syntax: *value*.**TryGetLongLong** ( *key*, *result* ) **As Boolean**

Syntax: *value*.**TryGetString** ( *key*, *result* ) **As Boolean**

*key*
: *required* A **String** that is the key of the member, compared with regard to case.

*result*
: *required* A variable of the type that the method reads, which receives the value. It is passed **ByRef**.

<!-- test: TypedReadTests.TryGet_ReadsTheMember, TypedReadTests.TryGet_Failure_IsFalseAndClearsTheResult -->
The result is **True** when the member is there and has a value of the type, `false` and the empty string included. It is **False** when the member is missing or of another kind, when it is an integer outside the range of the type, and when the value is not an object; *result* is then 0, **False** or the empty string. None of these raises an error. **TryGetLong** and **TryGetLongLong** read integers only, as [**GetLong**](#getboolean-getlong-getlonglong-getstring) does.
<!-- /test -->

### TryPointer
{: .no_toc }

Finds the value that a JSON Pointer names and returns whether it exists.

Syntax: *value*.**TryPointer** ( *Path*, *Result* ) **As Boolean**

*Path*
: *required* A **String**, as for [**Pointer**](#pointer).

*Result*
: *required* A **JsonValue** variable that receives the value. It is passed **ByRef**.

<!-- test: PointerAndPatchTests.TryPointer_Failure_IsFalseAndNothing -->
For a pointer that is not valid or names a place that does not exist, the result is **False** and *Result* is **Nothing**.
<!-- /test -->

### TryReadBooleanColumn, TryReadLongColumn, TryReadLongLongColumn, TryReadStringColumn
{: .no_toc }

Reads the same member of every object of an array into an array of **Boolean**, **Long**, **LongLong** or **String** values, and returns whether it could.

Syntax: *value*.**TryReadBooleanColumn** ( *key*, *columnValues* [ , *parentKey* [ , *middle* ] ] ) **As Boolean**

Syntax: *value*.**TryReadLongColumn** ( *key*, *columnValues* [ , *parentKey* [ , *middle* ] ] ) **As Boolean**

Syntax: *value*.**TryReadLongLongColumn** ( *key*, *columnValues* [ , *parentKey* [ , *middle* ] ] ) **As Boolean**

Syntax: *value*.**TryReadStringColumn** ( *key*, *columnValues* [ , *parentKey* [ , *middle* ] ] ) **As Boolean**

*key*
: *required* A **String**, the key of the member that is read in each object.

*columnValues*
: *required* A dynamic array of the type that the method reads, which receives the values. It is passed **ByRef**.

*parentKey*, *middle*
: *optional* **String** values, the keys of levels inside each object above the member, as for [**GetLongNested**](#getbooleannested-getlongnested-getlonglongnested-getstringnested). With *parentKey*, the method reads `element(parentKey)(key)` of each element; with both, `element(parentKey)(middle)(key)`.

<!-- test: TypedReadTests.TryReadColumn_ReadsOneMemberOfEachObject, TypedReadTests.TryReadColumn_Failure_IsFalseAndErasesTheResult -->
When the result is **True**, *columnValues* holds one value for each element of the array, in order, with the lower bound 0; for an empty array it has no elements. The result is **False**, and *columnValues* has no elements, when the value is not an array, or when any element is not an object, lacks a level or the member, or has a value that [**TryGetLong**](#trygetboolean-trygetlong-trygetlonglong-trygetstring) and the others would not read. None of these raises an error.

```tb check_build check_run
Dim rows As JsonValue = JSON.Parse("[{""id"":7,""name"":""Ann""},{""id"":9,""name"":""Bea""}]")
Dim ids() As Long
Dim names() As String
If rows.TryReadLongColumn("id", ids) Then Debug.Print ids(0) + ids(1)            ' 16
If rows.TryReadStringColumn("name", names) Then Debug.Print Join(names, ",")     ' Ann,Bea
```
<!-- /test -->

## See Also

- [JSON](JSON) module -- reads, builds and writes documents
- [JsonObjectCollection](JsonObjectCollection) class -- a JSON object as a collection of ordinary values
- [yyjson Package](.) -- the package
