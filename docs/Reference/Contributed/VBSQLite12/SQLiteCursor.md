---
title: SQLiteCursor
parent: VBSQLite12 Package
permalink: /tB/Packages/Contributed/VBSQLite12/SQLiteCursor
has_toc: false
---

# SQLiteCursor class
{: .no_toc }

A **SQLiteCursor** reads the rows of a query one at a time, from the first to the last. [**CreateCursor**](SQLiteConnection#createcursor) of a [**SQLiteConnection**](SQLiteConnection), or of a [**SQLiteCommand**](SQLiteCommand), creates it.

The query runs when [**MoveFirst**](#movefirst) is called, and stops at its first row. Each [**MoveNext**](#movenext) reads the next row from SQLite, so the cursor holds one row in memory, however many the query returns. It cannot move back; **MoveFirst** runs the query again from the start. A query with parameters can run again with other values: set them, then call **MoveFirst**.

```tb check_build
Sub ListOrders(ByVal db As SQLiteConnection, customers() As Long)
    Dim orders As SQLiteCursor = db.CreateCursor( _
        "SELECT id, total FROM orders WHERE customer_id = ? ORDER BY id")
    Dim i As Long
    For i = LBound(customers) To UBound(customers)
        orders.SetParameterValue 1, customers(i)
        orders.MoveFirst
        Do Until orders.EOF
            Debug.Print customers(i), orders.Value(0), orders.Value(1)
            orders.MoveNext
        Loop
    Next
End Sub
```

* TOC
{:toc}

## Before the query runs

Until **MoveFirst** has been called, the cursor has not run its query. [**BOF**](#bof), [**EOF**](#eof), [**Position**](#position), [**RecordCount**](#recordcount), [**Value**](#value), [**MoveNext**](#movenext) and [**GetRows**](#getrows) then raise run-time error 5, with the description *The Cursor has not been initialized*. Setting a parameter, or calling [**ClearParameters**](#clearparameters), after the query has run puts the cursor back in this state, until **MoveFirst** runs the query again with the new values.

[**Columns**](#columns) can be read before the query runs: the names and origins of the columns are known as soon as SQLite has compiled the query.

## Properties

### BOF
{: .no_toc }

Whether there is no current row before the first. **Boolean**. Read-only.

Since the cursor starts at the first row and cannot move back, the value is **True** only when the query returned no rows.

### Columns
{: .no_toc }

The columns of the query, a [**SQLiteColumns**](SQLiteColumns) collection. Read-only. This is the default member of the class.

A column is found by its name or by its number, which starts at 1. Its [**Value**](SQLiteColumn#value) is its value in the current row, so `orders("total")` gives the same value as `orders.Value(1)` in the sample above.

### DBConnection
{: .no_toc }

The [**SQLiteConnection**](SQLiteConnection) of the cursor. Read-only.

The cursor holds a reference to its **SQLiteConnection**, so releasing the program's own variable does not close the connection while the cursor exists. [**CloseDB**](SQLiteConnection#closedb) closes it all the same.

### EOF
{: .no_toc }

Whether the cursor has gone past the last row. **Boolean**. Read-only.

The value is **True** when the query returned no rows, and after [**MoveNext**](#movenext) from the last row.

### hStmt
{: .no_toc }

The handle of the query in SQLite's C interface, the `sqlite3_stmt*` pointer. **LongPtr**. Read-only.

### Object
{: .no_toc }

The **SQLiteCursor** itself, as an **Object**. Read-only.

### ParameterIndex
{: .no_toc }

The index of a named parameter. **Long**. Read-only.

Syntax: *object*.**ParameterIndex(** *Name* **)**

*Name*
: *required* A **String** with the name of the parameter, with its first character, such as `":customer"`.

The value is `0` when the query has no parameter of that name. It is not the default member here, as it is for [**SQLiteCommand**](SQLiteCommand#parameterindex).

### Position
{: .no_toc }

The number of the current row: `1` for the first. **Long**. Read-only.

The value is `-1` when the query returned no rows, and `-3` after the last row, at [**EOF**](#eof).

### RecordCount
{: .no_toc }

The number of rows the cursor has read since its last [**MoveFirst**](#movefirst). **Long**. Read-only.

The value is the number of rows of the query only once the cursor has reached [**EOF**](#eof). Before that it is the number of the current row.

### SQL
{: .no_toc }

The text of the query: the first statement of the text it was created from. **String**. Read-only.

For a cursor that [**CreateCursor**](SQLiteCommand#createcursor) of a **SQLiteCommand** created, the text has the command's parameter values in it.

### Value
{: .no_toc }

The value of a column in the current row. **Variant**. Read-only.

Syntax: *object*.**Value(** *Col* **)**

*Col*
: *required* A **Long**: the column, from `0` for the first.

The type of the value is as the [package page](./#values) shows. A *Col* out of range raises run-time error 381, *Subscript out of range*, and reading **Value** at [**EOF**](#eof) raises run-time error `vbObjectError`, with the description *Either BOF or EOF is True*.

## Methods

### ClearParameters
{: .no_toc }

Sets every parameter of the query to NULL.

Syntax: *object*.**ClearParameters**

If the query has run, the cursor goes back to the state [before the query runs](#before-the-query-runs).

### GetParameterCount
{: .no_toc }

Returns the index of the last parameter of the query.

Syntax: *object*.**GetParameterCount()** **As Long**

The value is as [**GetParameterCount**](SQLiteCommand#getparametercount) of a **SQLiteCommand** describes.

### GetParameterName
{: .no_toc }

Returns the name of a parameter, given its index.

Syntax: *object*.**GetParameterName(** *Index* **)** **As String**

*Index*
: *required* A **Long** from 1 to [**GetParameterCount**](#getparametercount).

The value is as [**GetParameterName**](SQLiteCommand#getparametername) of a **SQLiteCommand** describes.

### GetRows
{: .no_toc }

Copies values of the rows from the current one on into a two-dimensional array, and moves past them.

Syntax: *object*.**GetRows(** [ *Rows* ] [, *Cols* ] [, *Col* ] [, *DataCols* ] **)** **As Variant**

*Rows*
: *optional* A **Long**: the number of rows to copy. Default: `-1`, every row to the last.

*Cols*
: *optional* A **Long**: the number of columns to copy. Default: `-1`, every column from *Col* to the last.

*Col*
: *optional* A **Long**: the first column to copy, from `0`. Default: `-1`, the first column.

*DataCols*
: *optional* The columns to copy, in place of *Cols* and *Col*: a column's name or number from `0`, or a one-dimensional array of names and numbers, as for [**GetRows**](SQLiteDataSet#getrows) of a **SQLiteDataSet**.

The array is a **Variant** array whose first index is the column and second the row, both from `0`. After the call the current row is the one after the last row copied, or [**EOF**](#eof) when the copy reached the end, so a loop can read a large result in parts:

```tb check_build
Sub ExportInParts(ByVal orders As SQLiteCursor)
    orders.MoveFirst
    Do Until orders.EOF
        Dim part As Variant = orders.GetRows(1000)
        Debug.Print "rows " & (UBound(part, 2) + 1)
    Loop
End Sub
```

The method returns **Empty** when *Rows* or *Cols* is `0`. Called at [**EOF**](#eof) or in a query with no rows, it raises run-time error `vbObjectError`, with the description *Either BOF or EOF is True*. The other errors are those of [**GetRows**](SQLiteDataSet#getrows) of a **SQLiteDataSet**.

### MoveFirst
{: .no_toc }

Runs the query from the start, and moves to its first row.

Syntax: *object*.**MoveFirst**

If the query has run before, it runs again, with the current values of the parameters. When the query returns no rows, [**BOF**](#bof) and [**EOF**](#eof) are both **True**. An error raises `vbObjectError` plus SQLite's result code.

### MoveNext
{: .no_toc }

Reads the next row, or moves to [**EOF**](#eof) from the last row.

Syntax: *object*.**MoveNext**

At **EOF** the method raises run-time error `vbObjectError`, with the description *The Cursor has already reached EOF*. An error that SQLite reports while it reads the row raises `vbObjectError` plus its result code.

### SetParameterValue
{: .no_toc }

Gives a parameter of the query a value.

Syntax: *object*.**SetParameterValue** *Index*, *Value*

*Index*
: *required* A **Long**: the index of the parameter, from 1.

*Value*
: *required* A **Variant** with the value.

The types that *Value* can have, the errors and the warning are those of [**SetParameterValue**](SQLiteCommand#setparametervalue) of a **SQLiteCommand**. If the query has run, the cursor goes back to the state [before the query runs](#before-the-query-runs).

### SetParameterValueCArray
{: .no_toc }

Gives a parameter of the query an array of values, for SQLite's **carray** table-valued function.

Syntax: *object*.**SetParameterValueCArray** *Index*, *Value* [, *LegacySyntax* ]

The arguments, the errors and the warning are those of [**SetParameterValueCArray**](SQLiteCommand#setparametervaluecarray) of a **SQLiteCommand**. If the query has run, the cursor goes back to the state [before the query runs](#before-the-query-runs).

## See Also

- [SQLiteDataSet](SQLiteDataSet) class -- the rows of a query, read all at once
- [SQLiteCommand](SQLiteCommand) class
- [SQLiteColumns](SQLiteColumns) class
- [VBSQLite12](./) package
