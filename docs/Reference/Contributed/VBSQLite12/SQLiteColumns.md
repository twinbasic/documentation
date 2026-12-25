---
title: SQLiteColumns
parent: VBSQLite12 Package
permalink: /tB/Packages/Contributed/VBSQLite12/SQLiteColumns
has_toc: false
---

# SQLiteColumns class
{: .no_toc }

A **SQLiteColumns** collection holds a [**SQLiteColumn**](SQLiteColumn) for each column of a query, in the order of the query. The [**Columns**](SQLiteDataSet#columns) property of a [**SQLiteDataSet**](SQLiteDataSet) or a [**SQLiteCursor**](SQLiteCursor) returns it.

Each column has a key, its name in the query. When two columns have the same name, which a join of two tables often gives, the second one's key is the name followed by `_2`, the third one's by `_3`, and so on. Keys are compared without regard to case, so `Name` and `NAME` are the same key. An alias in the query, written with **AS**, gives a column a name of its own.

> [!WARNING] 1.2.0.62
> The collection and its columns do not keep their data set or cursor alive: each column holds the address of the data set or cursor, and no reference to it. Reading [**Value**](SQLiteColumn#value) after the data set or cursor has been released reads memory that has been freed, which can give a wrong value or end the program with an access violation. Keep the data set or cursor in a variable for as long as its columns are used. `Set cols = db.OpenDataSet(sql).Columns` keeps the columns and releases the data set.

```tb check_build
Sub ShowColumns(ByVal data As SQLiteDataSet)
    Dim c As SQLiteColumn
    For Each c In data.Columns
        Debug.Print c.Index, c.Key, c.TypeName, c.TableName
    Next
End Sub
```

* TOC
{:toc}

## Properties

### Count
{: .no_toc }

The number of columns. **Long**. Read-only.

### Item
{: .no_toc }

A column, found by its number or its key. [**SQLiteColumn**](SQLiteColumn). Read-only. This is the default member of the class.

Syntax: *object*.**Item(** *Index* **)**

*Index*
: *required* A number from 1 to [**Count**](#count), or a **String** with the key of a column.

The collection is a [**Collection**](../../../Modules/Collection/), and an *Index* it does not have raises the errors of its [**Item**](../../../Modules/Collection/Item): run-time error 5 for a key, and 9 for a number. [**Exists**](#exists) tests for a column without an error.

The numbers here start at 1, where those of [**ValueMatrix**](SQLiteDataSet#valuematrix) and of [**Value**](SQLiteCursor#value) of a cursor start at `0`.

## Methods

### Exists
{: .no_toc }

Returns whether the collection has a column with a number or key.

Syntax: *object*.**Exists(** *Index* **)** **As Boolean**

*Index*
: *required* A number or a **String** key, as for [**Item**](#item).

### NewEnum
{: .no_toc }

Returns the enumerator that **For Each** uses to go through the columns. The method is hidden, and is not called by name.

## See Also

- [SQLiteColumn](SQLiteColumn) class
- [SQLiteDataSet](SQLiteDataSet) class
- [SQLiteCursor](SQLiteCursor) class
- [VBSQLite12](./) package
