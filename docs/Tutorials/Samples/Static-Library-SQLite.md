---
title: "Sample 17: Static Library Example (SQLITE3)"
parent: Samples
grand_parent: Tutorials
nav_order: 20
permalink: /Tutorials/Samples/Static-Library-SQLite
---

# Sample 17: Static Library Example (SQLITE3)
{: .no_toc }

**Static Library Example (SQLITE3)** links the SQLite database engine into a twinBASIC program, from the object files of its C source. The built EXE needs no SQLite DLL beside it. The sample makes a database in memory, adds three rows to a table and reads them back. It shows how to import object files, declare C functions, pass pointers and text across the boundary between twinBASIC and C, and where such code needs more care than the sample takes.

![A message box titled "tbSqlLiteStaticLibTest1" that reads "Read record: 1, Hello, World1!".](Images/Sample_17.png){:width="199" height="128"}

The sample's folder in the repository is [Sample 17. Static Library Example (SQLITE3)](https://github.com/twinbasic/samples/tree/main/Sample%2017.%20%20%20%20Static%20Library%20Example%20%28SQLITE3%29). To open it in the IDE, choose it in the **Samples** section of **New / Open Project**; [Samples](../../tB/IDE/Starting/Samples) describes the dialog.

The page [Static Linking of OBJ and LIB Files](../../Features/Advanced/Static-Linking) is the reference for the statements used here. This page follows one program through them. The basics of the `Declare` statement are in [Sample 2](GetIPAddresses).

- TOC
{:toc}

## What it needs and how to run it

The sample is a Standard EXE, and the object files are in the project, so it needs nothing installed. Press **Start** (<kbd>F5</kbd>): the program runs `Sub Main` and shows one message box for each of the three rows. To get an EXE, build it; the EXE runs on a computer that has neither SQLite nor a C compiler.

The program uses an in-memory database, so it writes no file. SQLite is public domain; see [the SQLite copyright page](https://www.sqlite.org/copyright.html), which the sample's comment names.

## Import the object files

The project's `Miscellaneous` folder holds two files, `sqlite3_32.obj` and `sqlite3_64.obj`. Each is SQLite's source compiled by Microsoft's C compiler, one for each architecture. The first statements of `MainModule.twin` import them:

```tb inert=external
#If Win64 Then
    Import Library "/Miscellaneous/sqlite3_64.obj" As SQLITE3 Link "stdlib", "kernel32"
#Else
    Import Library "/Miscellaneous/sqlite3_32.obj" As SQLITE3 Link "stdlib", "kernel32"
#End If
```

- **The statement stands outside any module,** at the top of the file.
- **`#If Win64`** picks the file for the architecture being built, as the build configuration box sets it. A file for the other architecture is refused. See [`Win64`](../../Reference/Compiler-Constants).
- **`As SQLITE3`** names the library. The **Declare** statements use that name where they would name a DLL.
- **`Link "stdlib", "kernel32"`** says where SQLite finds the functions it calls but does not define. `"stdlib"` is the small part of the C runtime library that twinBASIC provides, and `"kernel32"` is the Windows DLL. SQLite needs only these two. [Dependencies](../../Features/Advanced/Static-Linking#dependencies) describes the list.

## Compile the object files yourself

The comment at the top of the sample gives the commands that made the files. Use the SQLite *amalgamation*, the whole of SQLite in one C file, `sqlite3.c`, which the SQLite download page offers. The sample's comment says the project contains it, but the project contains only the two object files. From a Visual Studio command prompt:

```batch
vcvars32.bat
cl /c /Gw /Gy /GS- /DSQLITE_OMIT_SEH sqlite3.c /Fo"sqlite3_32.obj"
```

```batch
vcvars64.bat
cl /c /Gw /Gy /GS- /DSQLITE_OMIT_SEH sqlite3.c /Fo"sqlite3_64.obj"
```

`/GS-` turns off the buffer security checks, which call a function that `"stdlib"` does not have. `/DSQLITE_OMIT_SEH` tells SQLite not to use structured exception handling, which static linking does not support. [What can be linked](../../Features/Advanced/Static-Linking#what-can-be-linked) lists both limits and the others. Import the two files into `Miscellaneous` again, in place of the old ones.

## Declare the functions

An object file has the names of its functions and nothing about their parameters, so each function the program calls needs a [**Declare**](../../tB/Core/Declare) statement. The sample declares six:

```tb inert=external
Declare PtrSafe Function sqlite3_open CDecl Lib SQLITE3 (ByVal filename As String, ByRef ppDb As LongPtr) As Long
Declare PtrSafe Function sqlite3_exec CDecl Lib SQLITE3 (ByVal pDb As LongPtr, ByVal sql As String, ByVal exec_callback As LongPtr, ByVal udp As LongPtr, ByRef errmsg As LongPtr) As Long
Declare PtrSafe Function sqlite3_prepare_v2 CDecl Lib SQLITE3 (ByVal pDb As LongPtr, ByVal zSql As String, ByVal nByte As Long, ByRef ppStmt As LongPtr, ByVal pzTail As LongPtr) As Long
Declare PtrSafe Function sqlite3_step CDecl Lib SQLITE3 (ByVal ppStmt As LongPtr) As Long
Declare PtrSafe Function sqlite3_column_int CDecl Lib SQLITE3 (ByVal ppStmt As LongPtr, ByVal col As Long) As Long
Declare PtrSafe Function sqlite3_column_text CDecl Lib SQLITE3 (ByVal ppStmt As LongPtr, ByVal col As Long) As LongPtr
```

Each part of a declaration has a reason, and it comes from SQLite's C header:

- **`CDecl`** is the C calling convention, which is the default in C. A function without it uses the stdcall convention of the Windows API. A wrong convention in a 32-bit build raises run-time error -353703419, *Bad DLL definition*; see [Calling conventions and names](../../Features/Advanced/Static-Linking#calling-conventions-and-names).
- **`PtrSafe`** and **`LongPtr`** make the declaration correct in both architectures: a pointer is 4 bytes in a 32-bit build and 8 in a 64-bit build. Every C pointer, and every handle that C gives back, is a **LongPtr** here. See [64-bit](../../Features/64bit).
- **A pointer that C writes into** is a `ByRef` **LongPtr**. `sqlite3_open` takes `sqlite3 **ppDb`, the address of a variable, and fills it with the database handle; `ByRef ppDb As LongPtr` passes that address. The same holds for `ppStmt` and `errmsg`.
- **A pointer that C gives back** arrives as a plain **LongPtr** result, as `sqlite3_column_text` returns it. The program copies the text before the next step, since SQLite keeps it only until then.
- **A pointer that the program has nothing for** is passed as `0`, which is C's `NULL`: the callback and the extra data of `sqlite3_exec`, and the `pzTail` of `sqlite3_prepare_v2`.
- **`nByte`** is `-1`, which tells SQLite to read the SQL to its ending zero byte.

## Open, run, read

`Main` makes the database, then a table, then three rows, using the handle `db` for each call:

```tb inert=external
Dim db As LongPtr
Dim retval As Long

retval = sqlite3_open(":memory:", db)
Debug.Assert retval = 0

Dim err_msg As LongPtr
retval = sqlite3_exec(db, "CREATE TABLE test (id INTEGER PRIMARY KEY, value TEXT);", 0, 0, err_msg)
Debug.Assert retval = 0
```

`:memory:` is SQLite's name for a database that lives in memory and ends with the connection. [`sqlite3_exec`](https://www.sqlite.org/c3ref/exec.html) runs a statement that returns no rows, and a **0** result is SQLite's `SQLITE_OK`. Reading rows takes the three-step cycle of a *prepared statement*:

```tb inert=external
Dim statement As LongPtr
retval = sqlite3_prepare_v2(db, "SELECT id, value FROM test;", -1, statement, 0)
Debug.Assert retval = 0

Const SQLITE_ROW = 100
While sqlite3_step(statement) = SQLITE_ROW
    Dim id As Long = sqlite3_column_int(statement, 0)
    Dim ValuePtr As LongPtr = sqlite3_column_text(statement, 1)
    Dim Value As String = Utf8PtrToBSTR(ValuePtr)
    MsgBox("Read record: " & id & ", " & Value)
Wend
```

[`sqlite3_prepare_v2`](https://www.sqlite.org/c3ref/prepare.html) compiles the statement, [`sqlite3_step`](https://www.sqlite.org/c3ref/step.html) moves to the next row and returns `SQLITE_ROW`, `100`, while there is one, and the `sqlite3_column_` functions read the current row's columns by number, from zero. The loop is a [**While ... Wend**](../../tB/Core/While-Wend) loop, and `Dim` with a value sets each variable as it is declared.

## Converting the text

SQLite's text is UTF-8: bytes in which a character may take one to four. A twinBASIC [**String**](../../tB/Core/String) is UTF-16. `sqlite3_column_text` returns a pointer to UTF-8 bytes, so the sample converts it with a Windows function:

```tb inert=external
Public Function Utf8PtrToBSTR(ByVal Ptr As LongPtr) As String
    Const cpUTF8 As Long = 65001
    Dim numChars As Long = MultiByteToWideChar(cpUTF8, 0, Ptr, -1, 0, 0)
    Dim out As String = Space$(numChars)

    MultiByteToWideChar(cpUTF8, 0, Ptr, -1, StrPtr(out), numChars)
    Return out
End Function
```

The first call, with no output buffer, only returns the size; the second fills a string of that size. [**StrPtr**](../../tB/Modules/Information/StrPtr) is the address of the string's characters, for the function to write into. This two-call way of using a Windows function is common.

## Where the sample takes a shortcut

**The result has a stray character.** With a length of `-1`, `MultiByteToWideChar` counts the ending zero byte, so `numChars` is one more than the text, and the last character of `out` is `Chr(0)`. `Len(Value)` for `Hello, World1!` is 15, not 14, and `Value = "Hello, World1!"` is **False**. The message box hides it. Keep one less character:

```tb check_build
Private Declare PtrSafe Function MultiByteToWideChar Lib "kernel32" (ByVal codePage As Long, ByVal dwFlags As Long, ByVal lpMultiByteStr As LongPtr, ByVal cchMultiByte As Long, ByVal lpWideCharStr As LongPtr, ByVal cchWideChar As Long) As Long

Public Function Utf8PtrToString(ByVal ptr As LongPtr) As String
    Const CP_UTF8 As Long = 65001
    If ptr = 0 Then Return vbNullString
    Dim numChars As Long = MultiByteToWideChar(CP_UTF8, 0, ptr, -1, 0, 0)  ' counts the ending zero
    Dim buffer As String = Space$(numChars)
    MultiByteToWideChar(CP_UTF8, 0, ptr, -1, StrPtr(buffer), numChars)
    Return Left$(buffer, numChars - 1)
End Function
```

The test for `0` matters too: `sqlite3_column_text` returns `NULL` for an SQL `NULL`, and a null pointer given to `MultiByteToWideChar` is an error.

**Text going in is not UTF-8.** `ByVal sql As String` in a **Declare** converts the string to the system's ANSI code page, as a call to the Windows API does, and not to UTF-8. The sample's own comment, `FIXME filename is UTF8, not ANSI`, says so. Text that uses only ASCII characters is the same in both, so the sample works. A name or a value with `é` or `ü` in it reaches SQLite as wrong bytes. [`DeclareWide`](../../Features/Advanced/API-Declarations#declarewide) is no cure: it passes UTF-16. Convert the string to UTF-8 bytes first, and declare the parameter as a pointer:

```tb check_build
Private Declare PtrSafe Function WideCharToMultiByte Lib "kernel32" (ByVal codePage As Long, ByVal dwFlags As Long, ByVal lpWideCharStr As LongPtr, ByVal cchWideChar As Long, ByVal lpMultiByteStr As LongPtr, ByVal cbMultiByte As Long, ByVal lpDefaultChar As LongPtr, ByVal lpUsedDefaultChar As LongPtr) As Long

Public Function ToUtf8(ByVal text As String) As Byte()
    Const CP_UTF8 As Long = 65001
    Dim size As Long = WideCharToMultiByte(CP_UTF8, 0, StrPtr(text), -1, 0, 0, 0, 0)
    Dim bytes() As Byte
    ReDim bytes(0 To size - 1)
    WideCharToMultiByte(CP_UTF8, 0, StrPtr(text), -1, VarPtr(bytes(0)), size, 0, 0)
    Return bytes
End Function
```

```tb inert=external
Declare PtrSafe Function sqlite3_exec CDecl Lib SQLITE3 (ByVal pDb As LongPtr, ByVal sql As LongPtr, ByVal exec_callback As LongPtr, ByVal udp As LongPtr, ByRef errmsg As LongPtr) As Long

Dim sql() As Byte
sql = ToUtf8("INSERT INTO test (value) VALUES ('Grüße');")
retval = sqlite3_exec(db, VarPtr(sql(0)), 0, 0, err_msg)
```

**The checks vanish from a built EXE.** The sample checks each result with `Debug.Assert retval = 0`. In a built executable [**Debug.Assert**](../../tB/Modules/Debug#assert) is ignored, so the EXE carries on after a failed call, with a handle that was never made. An assertion states what must never happen in a correct program. A database that is locked or a statement with an error is not a bug in the program. Test the result and report it:

```tb inert=external
Declare PtrSafe Sub sqlite3_free CDecl Lib SQLITE3 (ByVal p As LongPtr)
Declare PtrSafe Function sqlite3_close CDecl Lib SQLITE3 (ByVal pDb As LongPtr) As Long

retval = sqlite3_exec(db, "SELECT * FROM missing_table;", 0, 0, err_msg)
If retval <> 0 Then
    Dim message As String = Utf8PtrToString(err_msg)
    sqlite3_free(err_msg)
    sqlite3_close(db)
    Err.Raise 5, , "SQLite: " & message
End If
```

**Nothing is released.** The sample never closes the statement or the database, and the error text that `sqlite3_exec` gives back belongs to the program, which must free it with `sqlite3_free`. A program that ends loses nothing, but a function that opens a database each time it is called leaks one each time. Declare `sqlite3_finalize` and `sqlite3_close`, and call them once the rows are read: the statement first, then the database.

## Where to go next

- [Static Linking of OBJ and LIB Files](../../Features/Advanced/Static-Linking) is the reference: the `Import Library` syntax, the errors the compiler gives, and what cannot be linked.
- [Sample 18: libdeflate](Static-Library-libdeflate) links a compression library from `.a` files, and passes arrays to C.
- [Enhanced API Declarations](../../Features/Advanced/API-Declarations) describes `DeclareWide` and the calling conventions.
- [Declare](../../tB/Core/Declare) describes the statement.
- [The Windows API tutorial](../Windows-API) shows the same kinds of declaration for DLL functions.
