---
title: JsonObjectCollection
parent: yyjson Package
permalink: /tB/Packages/Contributed/yyjson/JsonObjectCollection
has_toc: false
---

# JsonObjectCollection class
{: .no_toc }

A **JsonObjectCollection** is a [**Collection**](../../../Modules/Collection/) that stands for a JSON object: each item is the value of a member, and its key is the key of the member. [**JSON.ParseVariant**](JSON#parsevariant) and [**JsonValue.ToVariant**](JsonValue#tovariant) return one for each object, and [**JSON.Stringify**](JSON#stringify) writes one as an object.

```tb check_build check_run
Dim person As New JsonObjectCollection
person.Add "Ann", "name"
person.Add Array(7, 9), "scores"
Debug.Print JSON.Stringify(person)              ' {"name":"Ann","scores":[7,9]}

Dim back As JsonObjectCollection
Set back = JSON.ParseVariant("{""name"":""Bea"",""scores"":[10]}")
Debug.Print back("name")                        ' Bea
Debug.Print back("scores")(0)                   ' 10
```

## Members

<!-- test: ObjectCollectionTests.JsonObjectCollection_IsACollection, ObjectCollectionTests.Keys_DifferInCase -->
The class has the members of **Collection** and no others, and a **JsonObjectCollection** can be assigned to a variable declared **As Collection**. It differs from a new **Collection** in two ways:

- Its keys are compared with regard to case, as the keys of JSON are, so `a` and `A` are two members. [**KeyCompareMode**](../../../Modules/Collection/KeyCompareMode) is **vbBinaryCompare**.
- It is written as a JSON object. A plain **Collection** is written as a JSON array, and its keys are lost.
<!-- /test -->

[**Add**](../../../Modules/Collection/Add) takes the value first and the key second. It does not replace a member: a key that exists raises run-time error 457. [**Remove**](../../../Modules/Collection/Remove) the member first, or use a [**JsonValue**](JsonValue), whose [**Put**](JsonValue#put) replaces it. **For Each** gives the values and not the keys; [**Keys**](../../../Modules/Collection/Keys) returns the keys.

```tb check_build check_run
Dim person As JsonObjectCollection
Set person = JSON.ParseVariant("{""name"":""Ann"",""age"":31}")
Dim key As Variant
For Each key In person.Keys
    Debug.Print key & " = " & person(key)
Next

person.Remove "age"
person.Add 32, "age"
Debug.Print JSON.Stringify(person)
' Output:
' name = Ann
' age = 31
' {"name":"Ann","age":32}
```

<!-- test: ObjectCollectionTests.Stringify_ItemWithoutAKey_RaisesJsonErrInvalidKey -->
Every item needs a key. Writing a **JsonObjectCollection** that has an item without one raises the error **JsonErrInvalidKey**.
<!-- /test -->

<!-- test: ObjectCollectionTests.Add_NullStringKey_IsTheEmptyKey, bug collection-binary-nullstring-key -->
> [!NOTE] 0.0.0.0, BETA 1055
> An item that is added with the key **vbNullString** cannot be written: it raises **JsonErrInvalidKey**, as if it had no key. The cause is a defect of twinBASIC's **Collection**. A **String** variable that has never been assigned is a **vbNullString** too. The key `""` works and is written as the empty key.

## See Also

- [JSON](JSON) module -- reads, builds and writes documents
- [JsonValue](JsonValue) class -- a value inside a document
- [Collection](../../../Modules/Collection/) class -- the members of the class
- [yyjson Package](.) -- the package
