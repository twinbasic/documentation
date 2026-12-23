---
title: SQL Functions and Extensions
parent: VBSQLite12 Package
permalink: /tB/Packages/Contributed/VBSQLite12/SQL-Extensions
has_toc: false
---

# SQL Functions and Extensions
{: .no_toc }

The SQL that a connection of the **VBSQLite12** package understands beyond SQLite's own: the functions it replaces and adds, and the extensions that its build of SQLite includes.

Every connection that [**OpenDB**](SQLiteConnection#opendb) opens has the functions on this page. The date functions that the package adds are on [Dates and Times](Dates).

* TOC
{:toc}

## LIKE

> [!NOTE] 1.2.0.61
> The **LIKE** operator uses the patterns of the twinBASIC [**Like**](../../../Core/Like) operator, not those of SQL. `*` matches any number of characters, `?` one character, `#` one digit, and `[a-c]` and `[!a-c]` one character in or not in a list. SQL's `%` and `_` are ordinary characters. The comparison ignores case, in the way that `Option Compare Text` does, for every letter and not only those of ASCII. **LIKE** with an **ESCAPE** clause is not available, and raises an error.

```sql
SELECT name FROM customers WHERE name LIKE 'Mc*'
SELECT code FROM products WHERE code LIKE '[A-C]###'
```

> [!WARNING] 1.2.0.61
> **LIKE** reads NULL as empty text, so it gives 1 or 0 where SQL gives NULL. `NULL LIKE '*'` is 1, and `WHERE name NOT LIKE 'A*'` selects the rows whose **name** is NULL as well, which SQLite's own **LIKE** leaves out. To keep them out, add `AND name IS NOT NULL`.

Which letters count as the same in upper and lower case depends on the regional settings of the computer, as with `Option Compare Text`. A pattern can be at most 50,000 bytes long. Since **LIKE** is the package's function and not SQLite's, SQLite does not use an index to run it, and reads every row of the table. The **GLOB** operator is SQLite's own: it uses `*`, `?` and `[...]` too, but tells upper from lower case, and can use an index.

## lower, upper and NOCASE

The **lower** and **upper** functions convert every letter, with [**LCase**](../../../Modules/Strings/LCase) and [**UCase**](../../../Modules/Strings/UCase); SQLite's own convert only the letters of ASCII, so that `upper('é')` is `'é'`.

> [!WARNING] 1.2.0.61
> **lower** and **upper** return an empty string for NULL, where SQLite's own return NULL. `upper(NULL)` is `''`, so `WHERE upper(name) IS NULL` finds no row, and an **INSERT** of `upper(name)` stores empty text in place of NULL.

The **NOCASE** collation, which a column or an **ORDER BY** can name, compares text as [**StrComp**](../../../Modules/Strings/StrComp) does with `vbTextCompare`, for every letter; SQLite's own ignores the case of the letters of ASCII only. The order of `vbTextCompare` depends on the regional settings of the computer. An index of a column declared `COLLATE NOCASE` is in the order of the collation that built it, so an index built by another program, with SQLite's own **NOCASE**, or on a computer with other regional settings, can have its text in another order. `REINDEX` builds such an index again in the order of the computer that runs it.

## REGEXP

The **REGEXP** operator is available: `text REGEXP pattern` is 1 when the regular expression *pattern* matches somewhere in *text*, and 0 when it does not. The match is case-sensitive, and is anywhere in the text unless the pattern starts with `^` or ends with `$`. It is SQLite's *regexp* extension.

```sql
SELECT email FROM customers WHERE email REGEXP '^[a-z0-9._]+@example\.com$'
```

| Pattern | Matches |
|---|---|
| `.` | any one character |
| `[abc]`, `[a-z]` | one character in the list or the range |
| `[^abc]`, `[^a-z]` | one character not in the list or the range |
| `\d`, `\w`, `\s` | a digit `0`--`9`; a letter `A`--`Z` or `a`--`z`, a digit or `_`; a space, tab or line break |
| `\D`, `\W`, `\S` | a character that is not one of those |
| `X*`, `X+`, `X?` | *X* any number of times, one or more times, or once or not at all |
| `X{p,q}`, `X{p,}` | *X* from *p* to *q* times, or *p* or more times |
| `X\|Y` | *X* or *Y* |
| `(X)` | *X* as a group, for the operators above |
| `^`, `$` | the start and the end of the text |
| `\` before one of `{}()[]\|*+?.\$^` | that character itself |
| `\t`, `\n`, `\r`, `\xHH`, `\uHHHH` | a tab, a line feed, a carriage return, the character with that code |

There are no back-references and no look-ahead. A pattern that is not valid makes the statement fail with `vbObjectError + 1` (`SQLITE_ERROR`), and SQLite's message says what is wrong in it. A match takes at most a time in proportion to the length of the text multiplied by the length of the pattern.

## carray

**carray** is a table-valued function: it turns an array that the program passes into a table of one column, **value**, with a row for each element. With it, one parameter can hold a list of values of any length, such as for **IN**:

```sql
SELECT * FROM orders WHERE customer_id IN carray(?)
SELECT p.name FROM carray(?) AS c JOIN products AS p ON p.id = c.value
```

[**SetParameterValueCArray**](SQLiteCommand#setparametervaluecarray) of a [**SQLiteCommand**](SQLiteCommand) or a [**SQLiteCursor**](SQLiteCursor) passes the array. The type of its elements gives the type of the values: integers, REAL numbers, text or BLOBs. In the older form of the function, with *LegacySyntax* **True**, the SQL gives the number of elements and their type: `carray(?, 10, 'int64')`. The type is `'int32'` for an array of **Byte**, **Integer** or **Long**, `'int64'` for one of **LongLong**, **Decimal** or **Currency**, `'double'`, `'char*'` for text, and `'struct iovec'` for BLOBs. SQLite's [description of carray](https://sqlite.org/carray.html) has the details.

## What else SQLite includes

The package's SQLite, version 3.53.4, is built with these extensions, each described in SQLite's documentation:

- the JSON functions, such as **json_extract** and the **->>** operator ([JSON functions](https://sqlite.org/json1.html));
- full-text search, the **FTS3**, **FTS4** and **FTS5** virtual tables ([FTS5](https://sqlite.org/fts5.html));
- the **R\*Tree** virtual table, for ranges and areas ([R\*Tree](https://sqlite.org/rtree.html));
- the mathematical functions, such as **sqrt**, **power**, **ln**, **sin** and **pi** ([math functions](https://sqlite.org/lang_mathfunc.html));
- the metadata of each column of a query, which [**SQLiteColumn**](SQLiteColumn) gives.

The descriptions of **REGEXP** and **carray** are adapted from SQLite's documentation, which is in the public domain.

## See Also

- [Dates and Times](Dates) -- the date functions of the package
- [Like](../../../Core/Like) operator
- [SQLite's SQL](https://sqlite.org/lang.html) -- the statements and functions that SQLite understands
- [VBSQLite12](./) package
