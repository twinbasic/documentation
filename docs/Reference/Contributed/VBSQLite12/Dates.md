---
title: Dates and Times
parent: VBSQLite12 Package
permalink: /tB/Packages/Contributed/VBSQLite12/Dates
has_toc: false
---

# Dates and Times
{: .no_toc }

How a program that uses the **VBSQLite12** package stores dates in a SQLite database and reads them back, with SQLite's date functions and those the package adds.

SQLite has no date type. A date is stored in one of three forms, and SQLite's date functions read all three:

- as **text** in the ISO 8601 form `YYYY-MM-DD HH:MM:SS`, such as `2026-12-22 14:30:00`, which sorts in date order and which other programs read as a date;
- as a **Julian day number**, a REAL: the number of days since noon on 24 November 4714 BC;
- as a **Unix time**, an INTEGER: the number of seconds since 1 January 1970, in UTC.

A twinBASIC **Date** is a fourth form, the *OLE date*: the number of days since 30 December 1899, as a **Double**. [**SetParameterValue**](SQLiteCommand#setparametervalue) does not accept a **Date**, and raises run-time error 380. A program passes it as ISO 8601 text, or as its **Double**, and states in the SQL which form it used.

```tb check_build
Dim db As New SQLiteConnection
db.OpenDB ":memory:"
db.Execute "CREATE TABLE events (title TEXT, at TEXT)"

Dim add As SQLiteCommand = db.CreateCommand("INSERT INTO events VALUES (?, ?)")
add.SetParameterValue 1, "Launch"
add.SetParameterValue 2, Format$(Now, "yyyy-mm-dd hh\:nn\:ss")
add.Execute

Dim rows As SQLiteDataSet = db.OpenDataSet("SELECT title, oadate(at) FROM events")
Dim launched As Date = CDate(rows.ValueMatrix(0, 1))
```

The `\:` in the format writes a colon: a plain `:` writes the time separator of the computer's regional settings, which is not always a colon. In the query, the package's [**oadate**](#oadate) function turns the text into an OLE date, so that **CDate** of the value is the **Date**. Without it, the value is a **String**, which **CDate** also reads.

The sample stores the local time. SQLite's own date functions take a time in text as UTC, so a query that uses them on such a column does not add the `'localtime'` modifier, which would move the time a second time.

* TOC
{:toc}

## SQLite's date functions

SQLite's own functions take a time value and any number of modifiers, and return the date in one form:

| Function | Returns |
|---|---|
| **date**(*value*, *modifier*, ...) | the date as text, `YYYY-MM-DD` |
| **time**(*value*, *modifier*, ...) | the time as text, `HH:MM:SS` |
| **datetime**(*value*, *modifier*, ...) | both as text, `YYYY-MM-DD HH:MM:SS` |
| **julianday**(*value*, *modifier*, ...) | the Julian day number, a REAL |
| **unixepoch**(*value*, *modifier*, ...) | the Unix time, an INTEGER |
| **strftime**(*format*, *value*, *modifier*, ...) | the date as text in a *format* of `%` codes, such as `%Y-%m-%d` |
| **timediff**(*value1*, *value2*) | the time from *value2* to *value1*, as text such as `+0000-00-01 02:00:00.000` |

*value* is ISO 8601 text, `'now'` for the current time in UTC, or a number, which is a Julian day number unless a modifier says otherwise. A value or a modifier that SQLite does not recognise makes the function return NULL. A number that is an OLE date is not read as one: convert it first with [**juliandayfromoadate**](#conversions) or [**unixepochfromoadate**](#conversions).

The modifiers apply from left to right, each to the result of those before it:

| Modifier | Effect |
|---|---|
| `NNN days`, `NNN hours`, `NNN minutes`, `NNN seconds`, `NNN months`, `NNN years` | adds *NNN*, which may be negative or have a fraction; the `s` is optional |
| `±HH:MM`, `±HH:MM:SS`, `±HH:MM:SS.SSS` | adds or subtracts a time |
| `±YYYY-MM-DD`, with a time after it or without | adds or subtracts a number of years, months and days |
| `ceiling`, `floor` | after a number of months or years that gives a day the month does not have, such as 31 February: `ceiling`, the default, goes on into the next month, and `floor` gives the last day of the month |
| `start of month`, `start of year`, `start of day` | goes back to the first moment of the month, the year or the day |
| `weekday N` | goes forward to the next day that is weekday *N*, from 0 for Sunday to 6 for Saturday; a day that is already weekday *N* is kept |
| `unixepoch`, `julianday`, `auto` | first after the value only: reads a number as a Unix time, as a Julian day number, or as either by its size |
| `localtime`, `utc` | converts a time in UTC to local time, or a local time to UTC |
| `subsec`, `subsecond` | gives the result to the millisecond |

`SELECT date('now', 'start of month', '+1 month', '-1 day')` gives the last day of this month. SQLite's [documentation of its date functions](https://sqlite.org/lang_datefunc.html) describes the `%` codes of **strftime** and the other details. The version of SQLite in the package is 3.53.4; that page also describes modifiers that later versions added, such as `end of month`.

## oadate

The package adds **oadate**(*value*, *modifier*, ...), which returns a date as an OLE date: a REAL that **CDate** turns into the **Date** it stands for.

*value* is one of these:

- **text** that [**IsDate**](../../../Modules/Information/IsDate) accepts, read as **CDate** reads it: `YYYY-MM-DD` and `YYYY-MM-DD HH:MM:SS`, and the forms of the computer's regional settings. Other forms of ISO 8601, with a `T` between the date and the time, a fraction of a second or a `Z` at the end, as some of SQLite's own functions write, are not always accepted;
- `'now'`, the current time in UTC, to the whole second; with no argument at all, **oadate** also returns the current time in UTC;
- a **number**, read as an OLE date. With `'unixepoch'` or `'julianday'` as the first modifier, it is read as a Unix time or a Julian day number instead. With `'auto'`, a number from 1757584.5 to 5373484.5 is a Julian day number, a number below 0 or above 5373484.5 is a Unix time, and a number between 0 and 1757584.5 gives NULL.

The modifiers are written in upper or lower case. **oadate** accepts these:

- `start of month`, `start of year`, `start of day`, `weekday N`, `localtime`, `utc`, as in SQLite's functions;
- `N days`, `N hours`, `N minutes`, `N seconds`, `N months`, `N years`, and the same without the `s`, computed with [**DateAdd**](../../../Modules/DateTime/DateAdd), which rounds *N* to a whole number, so that `'1.5 days'` adds 2 days;
- `subsec` and `subsecond`, which change nothing, since the result keeps its fraction of a day.

Any other modifier gives NULL, including `ceiling` and `floor`, and the `±HH:MM` and `±YYYY-MM-DD` forms. Text that is not a date gives NULL too.

> [!NOTE] 1.2.0.61
> A number of months or years added by **oadate** gives the last day of the month when the day does not exist in it, as **DateAdd** does: `oadate('2026-01-31', '+1 month')` is 28 February 2026. SQLite's own functions go on into the next month by default, so `date('2026-01-31', '+1 month')` is `2026-03-03`.

## Conversions

The package adds these functions, which convert an OLE date to and from SQLite's numeric forms. Each takes one number, and gives NULL for a value that is not a number or is outside the range of a **Date**, from 1 January 100 to 31 December 9999.

| Function | Converts |
|---|---|
| **juliandayfromoadate**(*x*) | an OLE date to a Julian day number |
| **juliandaytooadate**(*x*) | a Julian day number to an OLE date |
| **unixepochfromoadate**(*x*) | an OLE date to a Unix time |
| **unixepochtooadate**(*x*) | a Unix time to an OLE date |

They read a negative OLE date as a **Date** does: -1.25 is 29 December 1899 at 6:00, one day before the zero date and a quarter of a day after its start, not before it. With them, a table that holds OLE dates can be read by SQLite's functions:

```sql
SELECT date(juliandayfromoadate(ordered)) FROM orders
SELECT unixepochtooadate(unixepoch('now'))
```

## See Also

- [SQL Functions and Extensions](SQL-Extensions) -- the other SQL functions of the package
- [Date data type](../../../Core/Date)
- [CDate](../../../Modules/Conversion/CDate) function
- [Format](../../../Modules/Strings/Format) function
- [VBSQLite12](./) package
