---
title: ToolsDic
parent: TBMANLIB Package
permalink: /tB/Packages/Contributed/TBMANLIB/ToolsDic
has_toc: false
---

# ToolsDic module
{: .no_toc }

Helpers for **Scripting.Dictionary** objects: reading the `name=value&name=value` text of web forms, setting a value two levels deep, merging one dictionary into another, and copying one. A dictionary is passed as a `Scripting.Dictionary` parameter, so a program that names the type in its own code references the Microsoft Scripting Runtime.

```tb check_build check_run
Dim Form As New Scripting.Dictionary
Debug.Print ToolsDic.FromWwwFormUrlencoded("name=Ann&city=Oslo&empty=&x= y ", Form)
Debug.Print Form("name") & "|" & Form("city") & "|" & Form("empty") & "|" & Form("x")
' Output:
' True
' Ann|Oslo||y
```

* TOC
{:toc}

## Functions

### DeepCopy
{: .no_toc }

Copies a dictionary.

Syntax: **ToolsDic.DeepCopy** ( *srcDic* ) **As Scripting.Dictionary**

*srcDic*
: *required* A **Scripting.Dictionary**. It is not changed.

<!-- test: DicTests.DeepCopy_FirstLevel_CopiesKeysAndValues -->
Returns a new dictionary with the same keys and values. The copy has the default comparison mode, whatever the mode of the source.
<!-- /test -->

<!-- test: DicTests.DeepCopy_NestedDictionary_IsCopied -->
> [!WARNING] 1.0.29.0
> Only the first level is copied. Where a value is an object, such as a dictionary or a collection, the copy holds the same object, not a copy of it, so a change made through the copy reaches the source. The source says that a recursive copy is still to be written.

```tb check_build check_run
Dim A As New Scripting.Dictionary
Dim C As Scripting.Dictionary

Set A("child") = New Scripting.Dictionary
A("child")("n") = 1

Set C = ToolsDic.DeepCopy(A)
C("child")("n") = 2
Debug.Print A("child")("n")
' Output:
' 2
```

### FromWwwFormUrlencoded
{: .no_toc }

Reads the pairs of a `name=value&name=value` text into a dictionary.

Syntax: **ToolsDic.FromWwwFormUrlencoded** ( *Content* **,** *Dic* ) **As Boolean**

*Content*
: *required* A **String**, the text. It is split at each `&`, and in each piece the name ends at the first `=`, and the value at the next one.

*Dic*
: *required* A **Scripting.Dictionary** that receives the pairs. A name that it already holds gets the new value, and the other entries stay.

<!-- test: DicTests.FromWwwFormUrlencoded_ReadsPairsAndTrimsThem, DicTests.FromWwwFormUrlencoded_ExistingNameGetsTheNewValue -->
The name and the value of each pair lose the spaces at their ends. A pair with an empty name is skipped. A pair with no `=` gets an empty value. The function always returns **True**. The source says that values that are arrays are still to be handled.
<!-- /test -->

<!-- test: DicTests.FromWwwFormUrlencoded_ValueWithEqualsSign_KeepsTheRest, DicTests.FromWwwFormUrlencoded_PercentEscapes_AreDecoded -->
> [!WARNING] 1.0.29.0
> A value that holds an `=` is cut at it: in `a=b=c` the value is `b`. The text is not decoded, so `%20` and `+` stay as written, and a value that holds `&` cannot be expressed.

### OverWrite
{: .no_toc }

Copies values from one dictionary into another.

Syntax: **ToolsDic.OverWrite** ( *DistDic* **,** *srcDic* [ **,** *OnlyKey* ] )

*DistDic*
: *required* A **Scripting.Dictionary**, the one that receives the values.

*srcDic*
: *required* A **Scripting.Dictionary**, the one that supplies them. It is not changed.

*OnlyKey*
: *optional* A **Boolean**, **True** by default. When it is **True**, only the keys that *DistDic* already has are written, so the structure of *DistDic* stays as it is. When it is **False**, every key of *srcDic* is written, and the missing ones are added.

<!-- test: DicTests.OverWrite_NestedDictionary_IsUpdatedInPlace -->
Where a value of *srcDic* is an object, the method calls itself for that key with the two objects, so the nested dictionary of *DistDic* is updated in place and not replaced. A value that is not an object is assigned.
<!-- /test -->

<!-- test: DicTests.OverWrite_OnlyKeyFalse_NestedDictionaryMissingInTarget_IsAdded -->
> [!NOTE] 1.0.29.0
> With *OnlyKey* set to **False**, a nested dictionary of *srcDic* whose key *DistDic* does not have makes the recursive call receive an empty value for the missing key, where it needs a dictionary. The call raises error 424, *Object required*, and *DistDic* keeps the key that was looked up, with the value **Empty**.

```tb check_build check_run
Dim A As New Scripting.Dictionary
Dim B As New Scripting.Dictionary
Dim Inner As Scripting.Dictionary

Set A("n") = New Scripting.Dictionary
A("n")("x") = 1
A("n")("y") = 2
Set Inner = A("n")
Set B("n") = New Scripting.Dictionary
B("n")("y") = 20
B("n")("z") = 30
ToolsDic.OverWrite A, B
Debug.Print Inner("y") & " " & Inner.Exists("z")

Set B("m") = New Scripting.Dictionary
On Error Resume Next
ToolsDic.OverWrite A, B, False
Debug.Print Err.Number
Debug.Print A.Exists("m") & " " & IsEmpty(A("m"))
' Output:
' 20 False
' 424
' True True
```

<!-- test: DicTests.OverWrite_OnlyKey_WritesTheKeysTheTargetHas -->
```tb check_build check_run
Dim A As New Scripting.Dictionary
Dim B As New Scripting.Dictionary
A("x") = 1
A("y") = 2
B("y") = 20
B("z") = 30

ToolsDic.OverWrite A, B
Debug.Print A("x") & " " & A("y") & " " & A.Exists("z")

ToolsDic.OverWrite A, B, False
Debug.Print A("z")
' Output:
' 1 20 False
' 30
```
<!-- /test -->

### TowLevelDicAssign
{: .no_toc }

Sets a value in a dictionary that is held in a dictionary.

Syntax: **ToolsDic.TowLevelDicAssign** ( *Dic* **,** *Lv1Name* **,** *Lv2Name* **,** *Value* )

*Dic*
: *required* A **Scripting.Dictionary** whose values are dictionaries.

*Lv1Name*
: *required* A **String**, the key in *Dic* of the inner dictionary. The inner dictionary is created if *Dic* has no such key.

*Lv2Name*
: *required* A **String**, the key in the inner dictionary.

*Value*
: *required* A **Variant**, the value to store under *Lv2Name*.

<!-- test: DicTests.TowLevelDicAssign_CreatesAndUpdatesTheInnerDictionary -->
The name has *Tow* for *Two*. If the inner dictionary exists, the value replaces the value of *Lv2Name*, or adds it. If it does not, a new dictionary is made, it receives the value, and *Dic* receives the new dictionary.
<!-- /test -->

```tb check_build check_run
Dim D As New Scripting.Dictionary
ToolsDic.TowLevelDicAssign D, "a", "x", 1
ToolsDic.TowLevelDicAssign D, "a", "y", 2
Debug.Print D("a")("x") + D("a")("y")
Debug.Print D("a").Count
' Output:
' 3
' 2
```

## See Also

- [cJson](cJson) class -- keeps a JSON document in dictionaries
- [TBMANLIB](.) package -- overview
