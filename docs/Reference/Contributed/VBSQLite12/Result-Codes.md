---
title: Result Codes
parent: VBSQLite12 Package
permalink: /tB/Packages/Contributed/VBSQLite12/Result-Codes
has_toc: false
---

# Result Codes
{: .no_toc }

The error numbers that the classes of the **VBSQLite12** package raise for an error that SQLite reports.

An error that SQLite reports raises the error number `vbObjectError` plus SQLite's *result code*, with SQLite's message as its description. The message often says more than the code, such as which constraint a statement broke. The code is the *primary* result code, from 1 to 28: the package does not turn on SQLite's extended result codes, which add detail in the higher bits. The module **sqlite3win32helper** of the package declares each code as a constant of the same name, so a handler can compare `Err.Number - vbObjectError` with `SQLITE_CONSTRAINT`.

```tb check_build
Sub AddCustomer(ByVal db As SQLiteConnection, ByVal email As String)
    Dim insert As SQLiteCommand = db.CreateCommand("INSERT INTO customers (email) VALUES (?)")
    insert.SetParameterValue 1, email
    On Error Resume Next
    insert.Execute
    Select Case Err.Number - vbObjectError
        Case 0
        Case SQLITE_CONSTRAINT
            Debug.Print email & " is already a customer"
        Case SQLITE_BUSY
            Debug.Print "the database is locked by another program; try again later"
        Case Else
            Debug.Print "error " & (Err.Number - vbObjectError) & ": " & Err.Description
    End Select
End Sub
```

The package raises `vbObjectError` itself, with no code added, for a move past the end of a [**SQLiteDataSet**](SQLiteDataSet) or a [**SQLiteCursor**](SQLiteCursor), and its own run-time errors 5, 380 and 381 for a member used in a way it does not allow; the class pages say which.

* TOC
{:toc}

## The codes

| Error | Constant | Meaning |
|---|---|---|
| `vbObjectError + 1` | `SQLITE_ERROR` | A general error, when no more specific code applies, such as a syntax error in a statement or a table that does not exist. |
| `vbObjectError + 2` | `SQLITE_INTERNAL` | A fault inside SQLite, or in an extension it has loaded. |
| `vbObjectError + 3` | `SQLITE_PERM` | A new database could not be given the access mode that was asked for. |
| `vbObjectError + 4` | `SQLITE_ABORT` | An operation was stopped before it finished, usually at the program's request. |
| `vbObjectError + 5` | `SQLITE_BUSY` | Another connection, often of another program, has the database locked in a way that conflicts with the statement. The *BusyTimeOut* argument of [**OpenDB**](SQLiteConnection#opendb) makes a statement wait for the lock before it fails. |
| `vbObjectError + 6` | `SQLITE_LOCKED` | A conflict inside the same connection, or between connections that share a cache. |
| `vbObjectError + 7` | `SQLITE_NOMEM` | SQLite could not allocate the memory it needed. |
| `vbObjectError + 8` | `SQLITE_READONLY` | A statement tried to write to a database that the connection can only read. |
| `vbObjectError + 9` | `SQLITE_INTERRUPT` | The statement was stopped by [**Cancel**](SQLiteConnection#cancel) or by a [progress handler](ISQLiteProgressHandler). |
| `vbObjectError + 10` | `SQLITE_IOERR` | The operating system reported an error while SQLite read or wrote a file. |
| `vbObjectError + 11` | `SQLITE_CORRUPT` | The database file is damaged. |
| `vbObjectError + 12` | `SQLITE_NOTFOUND` | A request that SQLite does not recognise, from code that calls its C interface directly. |
| `vbObjectError + 13` | `SQLITE_FULL` | A write failed because the disk is full. |
| `vbObjectError + 14` | `SQLITE_CANTOPEN` | A file could not be opened: the database, which may not exist or be in a folder that does not exist, or a temporary file. |
| `vbObjectError + 15` | `SQLITE_PROTOCOL` | SQLite's file-locking protocol failed, such as when another connection kept winning the race to start a transaction. |
| `vbObjectError + 17` | `SQLITE_SCHEMA` | The tables changed after the statement was compiled, and compiling it again did not succeed. |
| `vbObjectError + 18` | `SQLITE_TOOBIG` | A string, a BLOB or a statement is longer than SQLite allows. |
| `vbObjectError + 19` | `SQLITE_CONSTRAINT` | A statement broke a constraint: a **UNIQUE** or **PRIMARY KEY** value that the table already has, a **NOT NULL** column given NULL, a **CHECK** or a **FOREIGN KEY**. |
| `vbObjectError + 20` | `SQLITE_MISMATCH` | A value of the wrong type where SQLite requires one type, such as a rowid that is not an integer. |
| `vbObjectError + 21` | `SQLITE_MISUSE` | SQLite's C interface was called in a way it does not allow, which is a fault in the calling code. |
| `vbObjectError + 22` | `SQLITE_NOLFS` | The database has grown larger than the system's file functions can handle. |
| `vbObjectError + 23` | `SQLITE_AUTH` | An authorizer that the program set up refused the statement. |
| `vbObjectError + 25` | `SQLITE_RANGE` | A parameter index that the statement does not have, such as in [**SetParameterValue**](SQLiteCommand#setparametervalue). |
| `vbObjectError + 26` | `SQLITE_NOTADB` | The file is not a SQLite database. |

SQLite does not use the codes 16 (`SQLITE_EMPTY`) and 24 (`SQLITE_FORMAT`), and reports 27 (`SQLITE_NOTICE`) and 28 (`SQLITE_WARNING`) only to a log callback, never as the result of a call. The codes 0 (`SQLITE_OK`), 100 (`SQLITE_ROW`) and 101 (`SQLITE_DONE`) mean success, and are never raised.

The meanings are adapted from SQLite's description of its [result codes](https://sqlite.org/rescode.html), which also lists the extended codes. SQLite's documentation is in the public domain.

## See Also

- [VBSQLite12](./#errors) package -- how its classes report errors
- [Err](../../../Modules/ErrObject/) object
- [On Error](../../../Core/On-Error) statement
