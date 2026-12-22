---
title: SQLiteDataSet
parent: VBSQLite12 Package
permalink: /tB/Packages/Contributed/VBSQLite12/SQLiteDataSet
has_toc: false
---

# SQLiteDataSet class
{: .no_toc }

A **SQLiteDataSet** holds every row that a query returned. [**OpenDataSet**](SQLiteConnection#opendataset) of a [**SQLiteConnection**](SQLiteConnection), or of a [**SQLiteCommand**](SQLiteCommand), runs the query to the end and returns it.

The data set has a current row, which [**MoveNext**](#movenext), [**MovePrevious**](#moveprevious) and the other **Move** methods change, and whose values the [**Columns**](#columns) give. [**ValueMatrix**](#valuematrix) reads the value of any row and column without moving, and [**GetRows**](#getrows) copies them into an array. The values are copied when the query runs, so the data set does not change when the database does, and does not need its connection.

```tb check_build
Dim db As New SQLiteConnection
db.OpenDB Environ$("TEMP") & "\shop.db"
Dim products As SQLiteDataSet = db.OpenDataSet("SELECT name, price FROM products ORDER BY name")

Debug.Print products.RecordCount & " products"
Do Until products.EOF
    Debug.Print products.Columns("name").Value, products.Columns("price").Value
    products.MoveNext
Loop
```

**Columns** is the default member of the class, and **Value** that of a column, so `products("name")` gives the same value as `products.Columns("name").Value`.

* TOC
{:toc}

## Properties

### BOF
{: .no_toc }

Whether the current position is before the first row. **Boolean**. Read-only.

The value is **True** in a data set with no rows, and after [**MovePrevious**](#moveprevious) or [**Move**](#move) went back past the first row.

### Columns
{: .no_toc }

The columns of the data set, a [**SQLiteColumns**](SQLiteColumns) collection. Read-only. This is the default member of the class.

A column is found by its name or by its number, which starts at 1. Its [**Value**](SQLiteColumn#value) is its value in the current row.

### EOF
{: .no_toc }

Whether the current position is after the last row. **Boolean**. Read-only.

The value is **True** in a data set with no rows, and after [**MoveNext**](#movenext) or [**Move**](#move) went on past the last row.

### Object
{: .no_toc }

The **SQLiteDataSet** itself, as an **Object**. Read-only.

### Position
{: .no_toc }

The number of the current row, from 1 to [**RecordCount**](#recordcount). **Long**. Read-only.

The value is `-1` in a data set with no rows, `-2` when the position is before the first row ([**BOF**](#bof)), and `-3` when it is after the last row ([**EOF**](#eof)). A data set with rows starts at row 1.

### RecordCount
{: .no_toc }

The number of rows in the data set. **Long**. Read-only.

### ValueMatrix
{: .no_toc }

The value in a row and column of the data set. **Variant**. Read-only.

Syntax: *object*.**ValueMatrix(** *Row*, *Col* **)**

*Row*
: *required* A **Long**: the row, from `0` for the first row to **RecordCount** `- 1`.

*Col*
: *required* A **Long**: the column, from `0` for the first column.

The numbers start at `0`, where [**Position**](#position) and the numbers of [**Columns**](#columns) start at 1. Reading **ValueMatrix** does not change the current row. A *Row* or *Col* out of range raises run-time error 381, *Subscript out of range*. The type of the value is as the [package page](./#values) shows.

## Methods

### GetRows
{: .no_toc }

Copies values of the data set into a two-dimensional array.

Syntax: *object*.**GetRows(** [ *Rows* ] [, *Cols* ] [, *Row* ] [, *Col* ] [, *DataCols* ] **)** **As Variant**

*Rows*
: *optional* A **Long**: the number of rows to copy. Default: `-1`, every row from *Row* to the last.

*Cols*
: *optional* A **Long**: the number of columns to copy. Default: `-1`, every column from *Col* to the last.

*Row*
: *optional* A **Long**: the first row to copy, from `0`. Default: `-1`, the current row.

*Col*
: *optional* A **Long**: the first column to copy, from `0`. Default: `-1`, the first column.

*DataCols*
: *optional* The columns to copy, in place of *Cols* and *Col*: a column's name or number from `0`, or a one-dimensional array of names and numbers, in the order the array should have them.

The array is a **Variant** array whose first index is the column and second the row, both from `0`: `a(c, r)`. This is the order of the **GetRows** method of ADO's **Recordset**. A *Rows* or *Cols* larger than what is left is reduced to it. The method does not change the current row, and returns **Empty** when *Rows* or *Cols* is `0`.

```tb check_build
Dim db As New SQLiteConnection
db.OpenDB Environ$("TEMP") & "\shop.db"
Dim products As SQLiteDataSet = db.OpenDataSet("SELECT id, name, price FROM products")

Dim prices As Variant = products.GetRows(DataCols:=Array("name", "price"))
Dim r As Long
For r = 0 To UBound(prices, 2)
    Debug.Print prices(0, r), prices(1, r)
Next
```

A *Row* of `-1` when the position is at [**BOF**](#bof) or [**EOF**](#eof) raises run-time error `vbObjectError`, with the description *Either BOF or EOF is True*. A *Row* or *Col* out of range, or a *DataCols* that names a column the data set does not have, raises run-time error 381. *DataCols* together with a *Cols* or *Col* other than `-1`, or a *DataCols* array of more than one dimension, raises run-time error 5, and any argument below `-1` raises run-time error 380. A name in *DataCols* is found without regard to case.

### Move
{: .no_toc }

Moves the current position forward or back by a number of rows.

Syntax: *object*.**Move** *NumRecords*

*NumRecords*
: *required* A **Long**: the number of rows to move, forward when positive, back when negative.

A move past the last row stops at [**EOF**](#eof), and one past the first row stops at [**BOF**](#bof). A positive *NumRecords* at **EOF**, or a negative one at **BOF**, raises run-time error `vbObjectError`, with the description *The DataSet has already reached EOF* or *The DataSet has already reached BOF*. `0` does nothing.

### MoveFirst
{: .no_toc }

Moves to the first row.

Syntax: *object*.**MoveFirst**

In a data set with no rows, the method does nothing.

### MoveLast
{: .no_toc }

Moves to the last row.

Syntax: *object*.**MoveLast**

In a data set with no rows, the method does nothing.

### MoveNext
{: .no_toc }

Moves to the next row, or to [**EOF**](#eof) from the last row.

Syntax: *object*.**MoveNext**

At **EOF** the method raises run-time error `vbObjectError`, with the description *The DataSet has already reached EOF*.

### MovePrevious
{: .no_toc }

Moves to the previous row, or to [**BOF**](#bof) from the first row.

Syntax: *object*.**MovePrevious**

At **BOF** the method raises run-time error `vbObjectError`, with the description *The DataSet has already reached BOF*.

## See Also

- [SQLiteCursor](SQLiteCursor) class -- the rows of a query, read one at a time
- [SQLiteColumns](SQLiteColumns) class
- [SQLiteConnection](SQLiteConnection) class
- [VBSQLite12](./) package
