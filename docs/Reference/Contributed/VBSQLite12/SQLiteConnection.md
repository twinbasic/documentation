---
title: SQLiteConnection
parent: VBSQLite12 Package
permalink: /tB/Packages/Contributed/VBSQLite12/SQLiteConnection
has_toc: false
---

# SQLiteConnection class
{: .no_toc }

A **SQLiteConnection** is a connection to one SQLite database. It opens the database, runs SQL statements on it, and creates the objects that read rows from it: [**SQLiteCommand**](SQLiteCommand), [**SQLiteCursor**](SQLiteCursor) and [**SQLiteDataSet**](SQLiteDataSet).

A connection is created with **New**, and opened with [**OpenDB**](#opendb). This procedure moves the rows of one table to another in a transaction, so that either every row is moved or none is.

```tb check_build
Sub ArchiveOrders(ByVal db As SQLiteConnection)
    db.Execute "BEGIN"
    On Error GoTo Failed
    db.Execute "INSERT INTO archive SELECT * FROM orders WHERE shipped = 1"
    Debug.Print db.AffectedRows & " orders archived"
    db.Execute "DELETE FROM orders WHERE shipped = 1"
    db.Execute "COMMIT"
    Exit Sub
Failed:
    Dim number As Long = Err.Number
    Dim text As String = Err.Description
    db.Execute "ROLLBACK"
    Err.Raise number, , text
End Sub
```

* TOC
{:toc}

## Opening and closing

[**OpenDB**](#opendb) opens a database file, and creates it when it does not exist and the mode allows it. The name `:memory:` opens a new database in memory, which ends when the connection closes. File names in the URI form that SQLite accepts, such as `file:data.db?mode=ro`, are accepted too.

The connection closes when [**CloseDB**](#closedb) is called, when **OpenDB** opens another database, or when the last reference to the **SQLiteConnection** is released. Each [**SQLiteCommand**](SQLiteCommand) and [**SQLiteCursor**](SQLiteCursor) holds a reference to the **SQLiteConnection** that created it, so releasing the program's own variable does not close the connection while any of them exists; **CloseDB** closes it all the same. A [**SQLiteDataSet**](SQLiteDataSet) holds no reference to it.

While the connection is not open, its other members raise run-time error 5, with the description *DB connection must be opened before it can be used*. [**OpenDB**](#opendb), [**CloseDB**](#closedb), [**Version**](#version), [**hDB**](#hdb) and [**Object**](#object) can be used at any time.

## Properties

### AffectedRows
{: .no_toc }

The number of rows that the last **INSERT**, **UPDATE** or **DELETE** statement inserted, changed or deleted. **Variant**. Read-only.

The value is a **Long**, or a **Decimal** when it does not fit in a **Long**. A statement that only reads, such as **SELECT**, does not change it.

### AutoCommit
{: .no_toc }

Whether the connection is in autocommit mode, in which each statement is a transaction of its own. **Boolean**. Read-only.

The value is **True** until a **BEGIN** statement starts a transaction, and **True** again after the **COMMIT** or **ROLLBACK** that ends it. Assigning a value raises run-time error 383, *Property is read-only*.

### FileName
{: .no_toc }

The full path of a database file of the connection. **String**. Read-only.

Syntax: *object*.**FileName** [ **(** *DBName* **)** ]

*DBName*
: *optional* A **String** naming the database: `"main"`, the database that **OpenDB** opened, or the name given to a database in an **ATTACH** statement. Default: `"main"`.

The value is an empty string for a database in memory and for a temporary one. A *DBName* that names no database of the connection raises run-time error 380, with the description *DB name not found*.

### hDB
{: .no_toc }

The handle of the connection in SQLite's C interface, the `sqlite3*` pointer. **LongPtr**. Read-only.

The value is `0` when the connection is not open. The handle can be passed to the functions that the package's module **sqlite3win32stubs** declares, as the [package page](./#the-packages-modules) describes.

### LastInsertRowID
{: .no_toc }

The rowid of the last row that an **INSERT** statement added to a table that has rowids. **Variant**.

Syntax: *object*.**LastInsertRowID** [ **=** *value* ]

The value is a **Long**, or a **Decimal** when it does not fit in a **Long**, and `0` before the first insert. In a table with an **INTEGER PRIMARY KEY** column, the rowid is the value of that column.

Assigning a value changes what the property returns until the next insert. The value can be a **Byte**, **Integer**, **Long**, **LongLong**, **Decimal**, **Double** or **Currency**, or **Empty** for `0`; any other type raises run-time error 380, and a value outside the range of a 64-bit integer raises run-time error 6, *Overflow*.

### Object
{: .no_toc }

The **SQLiteConnection** itself, as an **Object**. Read-only.

### ReadOnly
{: .no_toc }

Whether a database of the connection can only be read. **Boolean**. Read-only.

Syntax: *object*.**ReadOnly** [ **(** *DBName* **)** ]

*DBName*
: *optional* A **String** naming the database, as for [**FileName**](#filename). Default: `"main"`.

The value is **True** for a database opened with `SQLiteReadOnly`, and for one that SQLite could only open to read, such as a file that is itself read-only. A *DBName* that names no database of the connection raises run-time error 380, with the description *DB name not found*.

### Version
{: .no_toc }

The version of SQLite in the package, `"3.53.4"` in version 1.2.0.60 of the package. **String**. Read-only.

The property can be read before the connection is opened.

## Methods

### BackupDB
{: .no_toc }

Copies a database of the connection into a database of another connection, in place of what that database held.

Syntax: *object*.**BackupDB** *Destination* [, *DestinationDBName* ] [, *SourceDBName* ]

*Destination*
: *required* The open **SQLiteConnection** to copy to.

*DestinationDBName*
: *optional* A **String** naming the database of *Destination* that receives the copy, as for [**FileName**](#filename). Default: `"main"`.

*SourceDBName*
: *optional* A **String** naming the database of this connection to copy. Default: `"main"`.

The method copies the whole database in one step, with SQLite's online backup functions. It can save a database in memory to a file, or load a file into memory:

```tb check_build
Dim work As New SQLiteConnection
work.OpenDB ":memory:"
work.Execute "CREATE TABLE notes (text TEXT)"

Dim file As New SQLiteConnection
file.OpenDB Environ$("TEMP") & "\notes.db"
work.BackupDB file
```

A *Destination* that is **Nothing** or not open raises run-time error 35607, *Required argument is missing*, and the connection itself as *Destination* raises run-time error 35700, *Circular object referencing is not allowed*. An error that SQLite reports raises `vbObjectError` plus its result code.

### Cancel
{: .no_toc }

Stops the statement that the connection is running.

Syntax: *object*.**Cancel**

The method is for another thread to call while the connection runs a long statement: SQLite stops the statement, and the member that ran it raises `vbObjectError + 9` (`SQLITE_INTERRUPT`). An **INSERT**, **UPDATE** or **DELETE** stopped inside a transaction rolls back the whole transaction. To stop a statement from the thread that runs it, use [**SetProgressHandler**](#setprogresshandler).

### CloseDB
{: .no_toc }

Closes the connection.

Syntax: *object*.**CloseDB**

Calling **CloseDB** when the connection is not open does nothing. After it, [**hDB**](#hdb) is `0`, and [**OpenDB**](#opendb) can open the same or another database.

### CreateCommand
{: .no_toc }

Compiles a SQL statement into a [**SQLiteCommand**](SQLiteCommand), which can be run many times with different parameter values.

Syntax: *object*.**CreateCommand(** *SQL* **)** **As SQLiteCommand**

*SQL*
: *required* A **String** with one SQL statement. Parameters are written `?`, `?NNN`, `:name`, `@name` or `$name`.

Only the first statement of *SQL* is compiled; text after it is ignored. A statement that SQLite cannot compile raises `vbObjectError` plus its result code.

### CreateCursor
{: .no_toc }

Compiles a SQL query into a [**SQLiteCursor**](SQLiteCursor), which reads its rows one at a time.

Syntax: *object*.**CreateCursor(** *SQL* **)** **As SQLiteCursor**

*SQL*
: *required* A **String** with one SQL query, which may have parameters, as for [**CreateCommand**](#createcommand).

The query does not run until the cursor's [**MoveFirst**](SQLiteCursor#movefirst) is called. Only the first statement of *SQL* is compiled; text after it is ignored.

### Execute
{: .no_toc }

Runs one or more SQL statements, and discards any rows they return.

Syntax: *object*.**Execute** *SQL*

*SQL*
: *required* A **String** with the statements, separated by semicolons.

The statements run in order. An error in one stops them, and raises `vbObjectError` plus SQLite's result code, with SQLite's message as its description; the statements before it have run. To run a statement many times with different values, use [**CreateCommand**](#createcommand).

### OpenDataSet
{: .no_toc }

Runs a SQL query, and returns a [**SQLiteDataSet**](SQLiteDataSet) that holds every row it returns.

Syntax: *object*.**OpenDataSet(** *SQL* **)** **As SQLiteDataSet**

*SQL*
: *required* A **String** with one SQL query. Only its first statement runs; text after it is ignored.

The query runs to the end before the method returns. A query that returns no rows gives a data set with no rows, whose [**EOF**](SQLiteDataSet#eof) is **True**. An error raises `vbObjectError` plus SQLite's result code.

### OpenDB
{: .no_toc }

Opens a database.

Syntax: *object*.**OpenDB** *FileName* [, *Mode* ] [, *SharedCache* ] [, *BusyTimeOut* ]

*FileName*
: *required* A **String** with the path of the database file, `":memory:"` for a new database in memory, an empty string for a new temporary database on disk, or a URI that starts with `file:`.

*Mode*
: *optional* A [**SQLiteOpenMode**](#sqliteopenmode) value. Default: `SQLiteReadWriteCreate`.

*SharedCache*
: *optional* A **Boolean**: **True** to share one cache among the connections of the process that open the same database, **False** for a cache of its own. Default: **False**.

*BusyTimeOut*
: *optional* A **Double**: the number of seconds a statement waits for a database that another connection has locked, before it fails with `vbObjectError + 5` (`SQLITE_BUSY`). Default: `0`, no waiting.

If the connection is already open, its database is closed first. A database that SQLite cannot open raises `vbObjectError` plus its result code, such as `vbObjectError + 14` (`SQLITE_CANTOPEN`) for a file that does not exist when *Mode* is `SQLiteReadWrite`, and the connection is left closed. A *Mode* that is not a **SQLiteOpenMode** value, or a *BusyTimeOut* below `0` or above `2147483.647`, raises run-time error 380.

The connection that **OpenDB** opens has the SQL functions that [SQL Functions and Extensions](SQL-Extensions) and [Dates and Times](Dates) describe, and converts a REAL value to text with 15 significant digits.

### SetProgressHandler
{: .no_toc }

Sets an object that the connection calls at regular steps while it runs a statement, or removes it.

Syntax: *object*.**SetProgressHandler** *Handler* [, *VMInstructions* ]

*Handler*
: *required* An object that implements [**ISQLiteProgressHandler**](ISQLiteProgressHandler), or **Nothing** to remove the one set before.

*VMInstructions*
: *optional* A **Long**: the number of instructions of SQLite's virtual machine between two calls. `0` removes the handler. Default: `100`.

While a statement runs, the connection calls the handler's [**Callback**](ISQLiteProgressHandler#callback) method. A program can use the calls to keep its windows responsive, or to stop a statement that takes too long: when **Callback** sets its *Cancel* argument to **True**, the statement stops and raises `vbObjectError + 9` (`SQLITE_INTERRUPT`). A connection has one handler; a second call replaces the first. A negative *VMInstructions* raises run-time error 380.

> [!WARNING] 1.2.0.60
> The connection does not keep the handler alive: it holds the handler's address and no reference to it. Keep a reference to the handler for as long as it is set, such as in a variable of the form or class that owns the connection, or remove it with `SetProgressHandler Nothing` before it is released. A handler released while it is set is called after it no longer exists, which can end the program with an access violation.

## SQLiteOpenMode

How [**OpenDB**](#opendb) opens a database.

| Constant | Value | Description |
|---|---|---|
| **SQLiteReadOnly** | 0 | Opens an existing database to read only. |
| **SQLiteReadWrite** | 1 | Opens an existing database to read and write. A file that does not exist raises an error. |
| **SQLiteReadWriteCreate** | 2 | Opens a database to read and write, and creates the file when it does not exist. |

## See Also

- [SQLiteCommand](SQLiteCommand) class
- [SQLiteDataSet](SQLiteDataSet) class
- [SQLiteCursor](SQLiteCursor) class
- [VBSQLite12](./) package
