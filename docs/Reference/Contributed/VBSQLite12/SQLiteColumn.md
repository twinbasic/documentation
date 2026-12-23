---
title: SQLiteColumn
parent: VBSQLite12 Package
permalink: /tB/Packages/Contributed/VBSQLite12/SQLiteColumn
has_toc: false
---

# SQLiteColumn class
{: .no_toc }

A **SQLiteColumn** is one column of a query: its name, the table column it comes from, and its value in the current row of its [**SQLiteDataSet**](SQLiteDataSet) or [**SQLiteCursor**](SQLiteCursor). The [**SQLiteColumns**](SQLiteColumns) collection holds one for each column.

A column that comes straight from a table column has the properties of that table column: [**TableName**](#tablename), [**OriginalName**](#originalname), [**TypeName**](#typename), [**Nullable**](#nullable), [**PrimaryKey**](#primarykey) and the others. A column that is an expression, such as `count(*)` or `price * quantity`, has empty strings for them, and **False** for **PrimaryKey** and **AutoIncrement**.

* TOC
{:toc}

## Properties

### AutoIncrement
{: .no_toc }

Whether the table column is declared **AUTOINCREMENT**. **Boolean**. Read-only.

### CollationSequence
{: .no_toc }

The name of the collation that the table column compares text with, such as `"BINARY"` or `"NOCASE"`. **String**. Read-only.

### DBName
{: .no_toc }

The database that the table column is in: `"main"`, `"temp"` for a temporary table, or the name given to a database in an **ATTACH** statement. **String**. Read-only.

### Index
{: .no_toc }

The number of the column in its [**SQLiteColumns**](SQLiteColumns) collection, from 1. **Long**. Read-only.

### Key
{: .no_toc }

The key of the column in its [**SQLiteColumns**](SQLiteColumns) collection. **String**. Read-only.

The key is the column's [**Name**](#name), or the name followed by `_2`, `_3` and so on for a column whose name an earlier column already has.

### Name
{: .no_toc }

The name of the column in the query: its alias, when the query gives it one with **AS**, or else the name that SQLite gives it. **String**. Read-only.

### Nullable
{: .no_toc }

Whether the table column can hold NULL: **False** for a column declared **NOT NULL**, **True** for any other. **Boolean**. Read-only.

The value is **True** for a column that is an expression.

### OriginalName
{: .no_toc }

The name of the table column, without the alias that the query gives it. **String**. Read-only.

### PrimaryKey
{: .no_toc }

Whether the table column is part of the table's primary key. **Boolean**. Read-only.

### TableName
{: .no_toc }

The name of the table that the column comes from. **String**. Read-only.

### TypeName
{: .no_toc }

The type that the table declares for the column, as it is written in its **CREATE TABLE** statement, such as `"INTEGER"` or `"VARCHAR(40)"`. **String**. Read-only.

The value is an empty string for a column declared with no type. SQLite does not hold a column to its declared type, so a value in a row can have another type; the type of each value is in the [package page](./#values).

### Value
{: .no_toc }

The value of the column in the current row. **Variant**. Read-only. This is the default member of the class.

The data set or cursor must still exist: the column does not keep it alive, as the warning on [**SQLiteColumns**](SQLiteColumns) describes. In a data set, reading **Value** when the position is at [**BOF**](SQLiteDataSet#bof) or [**EOF**](SQLiteDataSet#eof) raises run-time error `vbObjectError`, with the description *Either BOF or EOF is True*. In a cursor, its errors are those of the cursor's [**Value**](SQLiteCursor#value).

## See Also

- [SQLiteColumns](SQLiteColumns) class
- [VBSQLite12](./) package
