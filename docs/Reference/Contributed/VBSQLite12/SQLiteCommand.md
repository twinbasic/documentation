---
title: SQLiteCommand
parent: VBSQLite12 Package
permalink: /tB/Packages/Contributed/VBSQLite12/SQLiteCommand
has_toc: false
---

# SQLiteCommand class
{: .no_toc }

A **SQLiteCommand** is a SQL statement that SQLite has compiled once, and that can be run many times with different values for its parameters. [**CreateCommand**](SQLiteConnection#createcommand) of a [**SQLiteConnection**](SQLiteConnection) creates it.

A parameter is a place in the statement where a value goes: `?`, `?NNN`, `:name`, `@name` or `$name`. [**SetParameterValue**](#setparametervalue) gives it a value by its index, which starts at 1; [**ParameterIndex**](#parameterindex) finds the index of a named parameter. A value passed this way needs no quoting, and a quote or a semicolon in it is part of the value, not of the SQL. This procedure adds the lines of an order inside one transaction, which is faster than a transaction for each line:

```tb check_build
Sub AddLines(ByVal db As SQLiteConnection, ByVal orderId As Long, products() As String, quantities() As Long)
    Dim insert As SQLiteCommand = db.CreateCommand( _
        "INSERT INTO order_lines (order_id, product, quantity) VALUES (:order, :product, :quantity)")
    insert.SetParameterValue insert.ParameterIndex(":order"), orderId

    db.Execute "BEGIN"
    Dim i As Long
    For i = LBound(products) To UBound(products)
        insert.SetParameterValue insert.ParameterIndex(":product"), products(i)
        insert.SetParameterValue insert.ParameterIndex(":quantity"), quantities(i)
        insert.Execute
    Next
    db.Execute "COMMIT"
End Sub
```

If an insert fails, the error leaves the procedure with the transaction still open. The sample on [**SQLiteConnection**](SQLiteConnection) shows how a procedure rolls it back.

A parameter keeps its value from one run to the next, until it is set again or [**ClearParameters**](#clearparameters) sets every parameter to NULL. A parameter that is never set is NULL.

* TOC
{:toc}

## Properties

### DBConnection
{: .no_toc }

The [**SQLiteConnection**](SQLiteConnection) that created the command. Read-only.

The command holds a reference to its **SQLiteConnection**, so releasing the program's own variable does not close the connection while the command exists. [**CloseDB**](SQLiteConnection#closedb) closes it all the same.

### hStmt
{: .no_toc }

The handle of the statement in SQLite's C interface, the `sqlite3_stmt*` pointer. **LongPtr**. Read-only.

The handle can be passed to the functions that the package's module **sqlite3win32stubs** declares, as the [package page](./#the-packages-modules) describes. It is valid while the command exists.

### Object
{: .no_toc }

The **SQLiteCommand** itself, as an **Object**. Read-only.

### ParameterIndex
{: .no_toc }

The index of a named parameter. **Long**. Read-only. This is the default member of the class.

Syntax: *object*.**ParameterIndex(** *Name* **)**

*Name*
: *required* A **String** with the name of the parameter, with its first character: `":product"`, not `"product"`.

The value is `0` when the statement has no parameter of that name. A name that appears more than once in the statement is one parameter, with one index. Since **ParameterIndex** is the default member, `insert(":product")` is the same as `insert.ParameterIndex(":product")`.

### SQL
{: .no_toc }

The text of the statement that [**CreateCommand**](SQLiteConnection#createcommand) compiled. **String**. Read-only.

When the text passed to **CreateCommand** held more than one statement, the value is the first statement only.

## Methods

### ClearParameters
{: .no_toc }

Sets every parameter of the statement to NULL.

Syntax: *object*.**ClearParameters**

### CreateCursor
{: .no_toc }

Returns a [**SQLiteCursor**](SQLiteCursor) for the statement, with the current values of its parameters written into its text.

Syntax: *object*.**CreateCursor()** **As SQLiteCursor**

The cursor's statement is a copy of this one, in which each parameter is replaced by its current value, written as a SQL literal. The cursor therefore has no parameters, and a later change to the parameters of the command does not change it. A copy that SQLite cannot make raises `vbObjectError + 7` (`SQLITE_NOMEM`).

Two kinds of value do not survive the copy. A parameter set with [**SetParameterValueCArray**](#setparametervaluecarray) is written as `NULL`, so a **carray** in the cursor's query has no rows. A **Double** is written as text with 15 significant digits, so the cursor's query can compare with a slightly different number. For such a query, use [**OpenDataSet**](#opendataset), or a cursor from [**CreateCursor**](SQLiteConnection#createcursor) of the connection, with its own parameters.

### Execute
{: .no_toc }

Runs the statement with the current values of its parameters, and discards any rows it returns.

Syntax: *object*.**Execute**

After the run the statement is ready to run again. An error raises `vbObjectError` plus SQLite's result code, with SQLite's message as its description, such as `vbObjectError + 19` (`SQLITE_CONSTRAINT`) for an **INSERT** of a key that the table already has.

### GetParameterCount
{: .no_toc }

Returns the index of the last parameter of the statement.

Syntax: *object*.**GetParameterCount()** **As Long**

The value is the number of parameters when the statement has only `?` parameters, or names each parameter once. It can be more than that number: a `?NNN` parameter takes index *NNN*, so `?5` alone makes the value 5.

### GetParameterName
{: .no_toc }

Returns the name of a parameter, given its index.

Syntax: *object*.**GetParameterName(** *Index* **)** **As String**

*Index*
: *required* A **Long** from 1 to [**GetParameterCount**](#getparametercount).

The name includes its first character, such as `":product"`, and a `?NNN` parameter's name is `"?NNN"`. The method returns an empty string for a `?` parameter, which has no name, and for an index that the statement has no parameter at.

### OpenDataSet
{: .no_toc }

Runs the statement with the current values of its parameters, and returns a [**SQLiteDataSet**](SQLiteDataSet) that holds every row it returns.

Syntax: *object*.**OpenDataSet()** **As SQLiteDataSet**

The statement runs to the end before the method returns, and is then ready to run again. An error raises `vbObjectError` plus SQLite's result code.

### SetParameterValue
{: .no_toc }

Gives a parameter a value.

Syntax: *object*.**SetParameterValue** *Index*, *Value*

*Index*
: *required* A **Long**: the index of the parameter, from 1 to [**GetParameterCount**](#getparametercount).

*Value*
: *required* A **Variant** with the value.

The SQLite type that the value is stored as depends on its **Variant** type, as the [package page](./#values) shows: a number of an integer type is stored as INTEGER, a **Double** as REAL, a **String** as TEXT, an array of **Byte** as BLOB, and **Null** as NULL. A **Date**, **Boolean**, **Single**, **Empty** or an array of another type raises run-time error 380, and a **Decimal** outside the range of a 64-bit integer raises run-time error 6, *Overflow*. An *Index* that the statement has no parameter at raises `vbObjectError + 25` (`SQLITE_RANGE`).

> [!WARNING] 1.2.0.60
> In a 64-bit program, an array of **Byte** is not stored as its contents. The method reads the address of the array's elements at the place where a 32-bit array holds it, which in a 64-bit array is another field, and passes SQLite a wrong address. SQLite then stores other bytes from memory, or the program ends with an access violation. In a 32-bit program the array is stored correctly.

### SetParameterValueCArray
{: .no_toc }

Gives a parameter an array of values, for SQLite's [**carray**](SQL-Extensions#carray) table-valued function.

Syntax: *object*.**SetParameterValueCArray** *Index*, *Value* [, *LegacySyntax* ]

*Index*
: *required* A **Long**: the index of the parameter.

*Value*
: *required* A one-dimensional array of **Byte**, **Integer** or **Long** values, which **carray** reads as 32-bit integers; of **LongLong**, **Decimal** or **Currency** values, read as 64-bit integers; of **Double** values; of **String** values; or a **Variant** array whose elements are each an array of **Byte**, read as BLOBs.

*LegacySyntax*
: *optional* A **Boolean**: **True** to pass the array in the older form, in which the statement gives the number of elements and their type, as in `carray(?, 3, 'int64')`. Default: **False**, for the form `carray(?)`.

**carray** turns the array into a table of one column, **value**, with a row for each element. With it, one parameter can hold a list of any length:

```tb check_build
Function OrdersOf(ByVal db As SQLiteConnection, customers() As Long) As SQLiteDataSet
    Dim query As SQLiteCommand = db.CreateCommand( _
        "SELECT * FROM orders WHERE customer_id IN carray(?)")
    query.SetParameterValueCArray 1, customers
    Return query.OpenDataSet()
End Function
```

The method copies the elements, so a change to the array after the call does not change the parameter. An array that has not been dimensioned gives NULL. A *Value* that is not an array raises run-time error 380, an array of more than one dimension raises run-time error 5, and an array of another type, or a **Variant** array with an element that is not an array of **Byte**, raises run-time error 13, *Type mismatch*.

> [!WARNING] 1.2.0.60
> In a 64-bit program, an array of **Long**, **LongLong** or **Double**, and a **Variant** array of BLOBs, is not passed as its elements. The method reads the address of the elements at the place where a 32-bit array holds it, which in a 64-bit array is another field, so **carray** reads other memory, or the program ends with an access violation. Arrays of the other types are copied element by element, and are passed correctly.

## See Also

- [SQLiteConnection](SQLiteConnection) class
- [SQLiteDataSet](SQLiteDataSet) class
- [SQLiteCursor](SQLiteCursor) class
- [VBSQLite12](./) package
