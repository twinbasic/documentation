---
title: VBSQLite12 Package
parent: Experimental Packages
has_toc: false
exclude_from_docs:
  - Common
  - SQLiteBase
  - TextCompareOperators
  - sqlite3win32helper
  - sqlite3win32stubs
indexed_from: 1.2.0.61
permalink: /tB/Packages/Contributed/VBSQLite12/
---

# VBSQLite12 Package
{: .no_toc }

**Author:** Krool. **Version:** 1.2.0.61. **On GitHub:** [Kr00l/VBSQLite](https://github.com/Kr00l/VBSQLite), in the folder *Src/twinBASIC Package*.

The **VBSQLite12** contributed package is a set of classes that open SQLite databases, run SQL statements on them and read the rows they return. It is the twinBASIC form of the author's *VB SQLite Library 1.2*, an ActiveX DLL for VB6 with the same classes. SQLite itself, version 3.53.4, is in the package as an object file that is linked into the program, so a program that uses the package needs no SQLite DLL.

This section documents version 1.2.0.61, which is the version on TWINSERV, published under the MIT licence. The package describes itself as experimental.

<!-- test: compile Win32_CRuntimeIsNotLinked, compile Win64_CRuntimeIsNotLinked -->
> [!NOTE] 1.2.0.61, BETA 1064
> The package does not compile, so a project that references it does not build (error TB5058, in a 32-bit and in a 64-bit build). The SQLite object file that the module **sqlite3win32stubs** links calls functions of the C runtime library, such as `sqrt`, `pow`, `floor` and `qsort`, which are not in the libraries that its `Import Library` statement names.

```tb check_build
Dim db As New SQLiteConnection
db.OpenDB ":memory:"
db.Execute "CREATE TABLE people (name TEXT, born INTEGER)"

Dim insert As SQLiteCommand = db.CreateCommand("INSERT INTO people VALUES (?, ?)")
insert.SetParameterValue 1, "Ada Lovelace"
insert.SetParameterValue 2, 1815
insert.Execute
insert.SetParameterValue 1, "Charles Babbage"
insert.SetParameterValue 2, 1791
insert.Execute

Dim people As SQLiteDataSet = db.OpenDataSet("SELECT name, born FROM people ORDER BY born")
Do Until people.EOF
    Debug.Print people.Columns("name").Value, people.Columns("born").Value
    people.MoveNext
Loop
```

* TOC
{:toc}

## Classes and interfaces

- [SQLiteConnection](SQLiteConnection) -- a connection to a database: opens it, runs statements and creates the other objects
- [SQLiteCommand](SQLiteCommand) -- a statement compiled once, with parameters that are set before each run
- [SQLiteDataSet](SQLiteDataSet) -- the rows of a query, read all at once and kept in memory
- [SQLiteCursor](SQLiteCursor) -- the rows of a query, read one at a time
- [SQLiteColumns](SQLiteColumns) -- the columns of a data set or a cursor
- [SQLiteColumn](SQLiteColumn) -- one column: its name, where it comes from, and its value in the current row
- [ISQLiteProgressHandler](ISQLiteProgressHandler) -- the interface of an object that a connection calls during a long statement

## Topics

- [SQL Functions and Extensions](SQL-Extensions) -- **LIKE**, **lower**, **upper** and **NOCASE** as the package changes them, **REGEXP**, **carray**, and the extensions of the package's SQLite
- [Dates and Times](Dates) -- how dates are stored and read, SQLite's date functions, and the **oadate** functions that the package adds
- [Result Codes](Result-Codes) -- the error numbers that SQLite's errors raise

## Reading rows

A query can be read in two ways:

- [**OpenDataSet**](SQLiteConnection#opendataset) runs the query to the end, and returns a [**SQLiteDataSet**](SQLiteDataSet) that holds every row. The data set can move forward and back, and read any row by its number. It needs memory for all the rows, and it no longer depends on the connection.
- [**CreateCursor**](SQLiteConnection#createcursor) returns a [**SQLiteCursor**](SQLiteCursor), which reads one row each time it moves, and can only move forward. It holds one row in memory, and depends on its connection, which must stay open while the cursor is used.

A statement that is run many times with different values, such as an **INSERT** in a loop, is a [**SQLiteCommand**](SQLiteCommand). SQLite compiles its text once, and each run only sets the values of its parameters. Values passed as parameters, rather than written into the SQL text, need no quoting.

## Values

A value read from a database is a **Variant** whose type depends on the SQLite type of the value in that row:

| SQLite type | Variant type |
|---|---|
| INTEGER | **Long** when the value fits in a **Long**, otherwise **Decimal** |
| REAL | **Double** |
| TEXT | **String** |
| BLOB | an array of **Byte** |
| NULL | **Null** |

SQLite types each value on its own, so one column can give values of different types in different rows. A date has no SQLite type of its own: it is stored as text, as a number of days or as a number of seconds, as the program that wrote it chose. The package's SQL function **oadate** turns such a value into a number that **CDate** reads, as [Dates and Times](Dates) describes.

A value passed to **SetParameterValue** is stored with the SQLite type that its **Variant** type gives:

| Variant type | SQLite type |
|---|---|
| **Byte**, **Integer**, **Long**, **LongLong**, **Decimal** | INTEGER |
| **Currency** | INTEGER, the value rounded to a whole number |
| **Double** | REAL |
| **String** | TEXT |
| an array of **Byte** | BLOB, or NULL for an array that has not been dimensioned |
| **Null** | NULL |

Any other type, such as **Date**, **Boolean**, **Single** or **Empty**, raises error 380, *Invalid property value*. A date is passed as text in the form that the SQL statement expects, or as a **Double**.

## Errors

An error that SQLite reports raises the error number `vbObjectError` plus SQLite's result code, with SQLite's message as its description. A statement with a syntax error raises `vbObjectError + 1` (`SQLITE_ERROR`), a constraint that a statement breaks raises `vbObjectError + 19` (`SQLITE_CONSTRAINT`), and a write to a database opened as read-only raises `vbObjectError + 8` (`SQLITE_READONLY`). The module **sqlite3win32helper** declares the result codes as constants, such as `SQLITE_CONSTRAINT`, and [Result Codes](Result-Codes) lists them.

A member used in a way the package does not allow raises one of the usual run-time error numbers, such as 5 for a connection that is not open, with the description *DB connection must be opened before it can be used*, 380, *Invalid property value*, for an argument out of range, and 381, *Subscript out of range*, for a row or column that does not exist. Each class page lists the errors of its members.

## SQL the package changes

Every connection that [**OpenDB**](SQLiteConnection#opendb) opens understands SQL a little differently from SQLite alone. [SQL Functions and Extensions](SQL-Extensions) and [Dates and Times](Dates) describe it in full:

- **LIKE** uses the patterns of the twinBASIC [**Like**](../../../Core/Like) operator, `*` and `?`, not SQL's `%` and `_`.
- **lower**, **upper** and the **NOCASE** collation handle every letter, not only those of ASCII.
- The **REGEXP** operator and the **carray** table-valued function are available.
- **oadate**, **juliandayfromoadate**, **juliandaytooadate**, **unixepochfromoadate** and **unixepochtooadate** turn dates into the numbers that a twinBASIC **Date** holds, and back.

```sql
SELECT name FROM people WHERE name LIKE 'A*'
SELECT oadate(created, 'localtime') FROM orders
```

## The package's modules

The package also has the modules below, which its classes use and which a project that references the package can call as well. This section does not document them.

- **sqlite3win32stubs** declares the functions of SQLite's C interface, each under its own name with a `stub_` prefix, such as `stub_sqlite3_changes`. With the handles that [**hDB**](SQLiteConnection#hdb) and [**hStmt**](SQLiteCommand#hstmt) return, a program can call any of them. They are described in SQLite's documentation of its [C interface](https://sqlite.org/c3ref/intro.html).
- **sqlite3win32helper** declares SQLite's constants, such as its result codes.
- **SQLiteBase** holds the procedures that the SQL functions above call, and the conversion of text and data from SQLite's form.
- **Common** and **TextCompareOperators** hold helpers that several of the author's packages share, such as **Nz**, **IsNaN**, **HiWord** and **LoWord**. Their names are visible in a project that references the package. Some of them have the names of procedures of the VBA package, with versions of their own: **MsgBox**, **Dir**, **MkDir**, **RmDir**, **GetAttr**, **SetAttr**, **FileLen**, **FileDateTime** and **Command$**. To be sure of VBA's, a call can name it, as in `VBA.Dir(path)`.

## See Also

- [Experimental Packages](../../Experimental/) -- the packages from TWINSERV that are not yet ready for use in a program
- [Contributed Packages](../) -- the other contributed packages
- [Like](../../../Core/Like) operator
- [SQLite documentation](https://sqlite.org/docs.html) -- the SQL that SQLite understands
