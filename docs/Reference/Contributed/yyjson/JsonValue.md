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
> [!NOTE] 1.0.0.1, BETA 1064
> **For Each** over a value that is neither an array nor an object raises run-time error -2147352567, *Exception occurred*, and not the package's own error **JsonErrTypeMismatch**. The package raises its error, and twinBASIC replaces it with this one. Check [**IsArray**](#isarray) or [**IsObject**](#isobject) before the loop.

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

## See Also

- [JSON](JSON) module -- reads, builds and writes documents
- [JsonObjectCollection](JsonObjectCollection) class -- a JSON object as a collection of ordinary values
- [yyjson Package](.) -- the package
