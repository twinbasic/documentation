---
title: DataObjectFiles
parent: DataObject
permalink: /tB/Packages/VBRUN/DataObject/DataObjectFiles
---
# DataObjectFiles
{: .no_toc }

A **DataObjectFiles** object is the collection of file paths held by a [**DataObject**](.) --- typically the payload of a Windows shell drag-and-drop, which arrives under the `vbCFFiles` clipboard format. Each element is a fully qualified path stored as a **String**. The collection is reachable through the [**Files**](Files) property of the parent **DataObject**.

The collection is writable only on the **DataObject** that a drag source receives in its **OLEStartDrag** and **OLESetData** events: the source builds a list with [**Add**](#add), and the drop target reads it back with [**Item**](#item) or **For Each** iteration. On the drop target's **DataObject** the collection is read-only, and [**Add**](#add), [**Clear**](#clear) and [**Remove**](#remove) raise error 5 (*Invalid procedure call or argument*).

## Members

### Add

Appends a file path to the collection.

Syntax: *object*.**Add** *Filename* [ **,** *Index* ]

*object*
: *required* An object expression that evaluates to a **DataObjectFiles** object.

*Filename*
: *required* A **String** giving the fully qualified path of the file to add.

*Index*
: *optional* A **Variant** giving the one-based position, between `1` and [**Count**](#count), of an existing entry. When supplied, the new path is inserted before that entry. When omitted, the path is appended to the end.

### Clear

Removes every entry from the collection.

Syntax: *object*.**Clear**

*object*
: *required* An object expression that evaluates to a **DataObjectFiles** object.

After **Clear**, [**Count**](#count) is `0`.

### Count

Returns the number of paths in the collection.

Syntax: *object*.**Count**

*object*
: *required* An object expression that evaluates to a **DataObjectFiles** object.

The value is a **Long**. Valid indexes for [**Item**](#item) run from `1` to **Count**.

### Item

Returns one path from the collection by its one-based position, as a **String**.

Syntax: *object*.**Item(** *Index* **)**

*object*
: *required* An object expression that evaluates to a **DataObjectFiles** object.

*Index*
: *required* A **Long** giving the one-based position of the path to return. Must be between `1` and [**Count**](#count); otherwise an error occurs.

**Item** is the default member of **DataObjectFiles**, so the following lines are equivalent:

```tb check_build
Dim path As String
path = Data.Files.Item(1)
path = Data.Files(1)
```

### Remove

Removes a single entry from the collection.

Syntax: *object*.**Remove** *Index*

*object*
: *required* An object expression that evaluates to a **DataObjectFiles** object.

*Index*
: *required* A **Variant** giving the one-based position, between `1` and [**Count**](#count), of the entry to remove. The paths are stored without keys, so a path given as a **String** does not identify an entry and raises an error.

### For Each iteration

A **DataObjectFiles** object can be iterated with the [**For Each...Next**](../../../Core/For-Each-Next) statement, which yields each path in turn, in insertion order. The hidden `_NewEnum` member supplies the enumerator and is not called directly from user code.

```tb check_build
Dim Path As Variant
For Each Path In Data.Files
    Debug.Print Path
Next Path
```

### Example

This example iterates the file paths in a **DataObjectFiles** collection received from a shell drag-and-drop.

```tb check_build
Private Sub Form1_OLEDragDrop(Data As DataObject, Effect As Long, _
                               Button As Integer, Shift As Integer, _
                               X As Single, Y As Single)
    Dim path As Variant
    For Each path In Data.Files
        Debug.Print path
    Next path
End Sub
```

## See Also

- [DataObject](.)
- [Files](Files) property
