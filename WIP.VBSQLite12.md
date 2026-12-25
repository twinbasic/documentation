# VBSQLite12 --- working notes

The contributed VBSQLite12 package, documented at `docs/Reference/Contributed/VBSQLite12/`. This
file holds what its section decided and what is known about the package beyond its pages; the
rules for every contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

**Listed under Experimental Packages** (the rule of WIP.Contributed.md, owner): version 1.2.0.62,
the newest on TWINSERV (2026-12-23: it changes only `SQLiteBase.bas`, see the NULL bullet below;
the object files are those of 1.2.0.61, which fixed the 64-bit `pvData` offset, Krool), does not
compile on BETA 1064, as 1.2.0.61 and 1.2.0.60 did not on BETA 1064, 1063 or 1055, in a 32-bit or
a 64-bit build. Its test project is
`compile/` alone, and the section is in `PENDING` of `check_package_tests.mjs`. The package's own
description calls it experimental, and Krool wrote in the Discord thread *VB SQLite Library 1.2
(Experimental, 32-bit and 64-bit)* (2026-03-10) that it was "currently with tB unstable and
practical not usable". In that thread a user said a test program still ran in the IDE despite the
error list; `tbrun --tests` and a build both refuse the project, and no tool here runs the IDE's
own Run, so that is not checked.

**The failure is the linker's, TB5058, at line 1 of `sqlite3win32stubs.twin`.** Its `Import
Library "/Miscellaneous/sqlite3win64.obj" As sqlite3 Link "stdlib", "kernel32"` (and the
`sqlite3win32.obj` line) names libraries without the C runtime's math functions (`sqrt`, `pow`,
`floor`, `ceil`, `trunc`, `fmod`, `log10`, `exp`, the trigonometric and hyperbolic ones), nor
`qsort`; a 32-bit build also misses `__dtoul3` and `__except_handler3`. On a copy of the staged
64-bit tree (under `%TEMP%`, nothing of ours changed): adding `"api-ms-win-crt-math-l1-1-0"`, which
the linker's own hint names, resolves the math functions, but then `fabs` and `log` are ambiguous
between it and `stdlib` (TB5061), `qsort` is still missing, and
`"api-ms-win-crt-utility-l1-1-0"` is a library twinBASIC does not know (TB5057). `"msvcrt"` in
place of `"stdlib"` is not known either. So no `Link` list found here builds it: the object file
would have to be compiled against what `stdlib` provides (fafalone, in the same thread: build
`sqlite3.c` with `/Gw /Gy /GS- /DSQLITE_OMIT_SEH`). That is the author's to do. A draft for an
issue on Kr00l/VBSQLite, for the owner to post: the title *The twinBASIC package does not link
(TB5058) on BETA 1064*, the two `Link` lines, the list of missing symbols per architecture, and
the three `Link` variants above with their results.

**The pages describe the package from its source**, `Builds/*.cls`, `Builds/SQLiteBase.bas` and
the `VB_Description` attribute of each member; nothing of it could run. The SQL names that
`SQLiteOverloadBuiltinFunctions` and `SQLiteCreateFunctions` register are written as **Currency**
constants, the bytes of the UTF-8 name: `lower`, `upper`, `like`, `nocase`, `oadate`,
`juliandayfromoadate`, `juliandaytooadate`, `unixepochfromoadate`, `unixepochtooadate`.

**The package's SQLite is 3.53.4** (source id dated 2026-07-24), in both object files, read from
the text in `Miscellaneous/sqlite3win64.obj` and `sqlite3win32.obj` of the TWINSERV download; the
same text holds the compile options: `ENABLE_CARRAY`, `ENABLE_COLUMN_METADATA`, `ENABLE_FTS3`,
`ENABLE_FTS4`, `ENABLE_FTS5`, `ENABLE_RTREE`, `ENABLE_MATH_FUNCTIONS` (why it needs the C
runtime's math), `ENABLE_NORMALIZE`, `ENABLE_UNLOCK_NOTIFY`, `MAX_LIKE_PATTERN_LENGTH=50000`,
`OMIT_AUTOINIT`, `OMIT_DEPRECATED`. The text `regexpi` is not in it, so the pages name REGEXP
only. A new version of the package means reading these again, and moving the version on the
landing page, `Version` and the date page (`end of month` and a negative `weekday N` are 3.54.0's).

**Three topic pages are adapted from SQLite's documentation**, which is in the public domain
(sqlite.org/copyright.html, code and documentation; owner, 2026-12-22: use it, in our style):
Result Codes (rescode.html, primary codes only, since the package does not turn on extended
codes), Dates and Times (lang_datefunc.html, the modifiers of 3.53.4) and SQL Functions and
Extensions (carray.html, and the header of `ext/misc/regexp.c`, read on the GitHub mirror at
master because sqlite.org's file view refuses an automated reader). Each says where it is adapted
from. The C interface (`stub_sqlite3_*`) is not documented until a version of the package
compiles (owner's choice of the smaller part, 2026-12-22); if it is, the signatures come from the
package's own Declares in the snapshot, and the text from SQLite's c3ref pages, by a committed tool.

**`oadate` has modifier code of its own**, not SQLite's, and the date page states how it differs:
it lower-cases modifiers; `N months` and `N years` go through `DateAdd`, which keeps to the last
day of a shorter month where SQLite's default `ceiling` goes on into the next (the NOTE); `ceiling`
and `floor` match a `Case` with no body and give NULL; the `±HH:MM` and `±YYYY-MM-DD` forms give
NULL; `auto` gives NULL for a number from 0 to 1757584.5, which SQLite reads as a Julian day.

**Run-time cases are written and set aside**, in the main checkout's gitignored
`.claude/vbsqlite12-cases/` (`Helpers`, `ConnectionTests`, `SqlFunctionTests`): the SQL functions,
error numbers, value types, AutoCommit, FileName and ReadOnly, BackupDB. When a version compiles,
they become `Sources/` of the test project (re-read each against its page first), the section
leaves `PENDING`, and each NOTE and WARNING gets its marker.

**Suspected defects, from the source only** (to check once a version compiles):

- `oadate(x)` with one numeric argument tests `OADate` (still `0`) for the range where it means
  `Dbl`, so a number past 31 December 9999, such as `oadate(1e10)`, is returned as it is instead
  of NULL. `SqlFunctionTests.OADate_OfANumberOutOfRange_IsNull` checks it.
- `SetProgressHandler` passes `ObjPtr(Handler)` and keeps no reference, so a handler released
  while it is set is called after it is freed. The page states it as a WARNING, as CTimerLib's
  page does for the same pattern; whether it is intended is the author's to say.
- 1.2.0.60 read every array's `pvData` at offset 12 in a 64-bit program too, so a BLOB
  parameter and a carray of **Long**, **LongLong**, **Double** or BLOBs passed a wrong address.
  1.2.0.61 fixed it (`SA_PVDATA_OFFSET`, 16 under `Win64`), and its two WARNINGs went. When a
  version compiles, a case for a 64-bit BLOB parameter and a carray of **Long** belongs in the
  test project, so the fix stays checked.
- Up to 1.2.0.61 **the replaced `like()` read NULL as `""`** (`SQLiteUTF8PtrToStr(0)`), so it
  returned 0 or 1 where SQL gives NULL, and **`lower`/`upper` returned `''` for NULL**
  (`value_bytes16` is 0). 1.2.0.62 tests the text pointer of each argument and calls
  `sqlite3_result_null` when it is NULL (`SQLiteFunctionLowerUpper`, `SQLiteFunctionLike`), so the
  two WARNINGs of SQL-Extensions.md went and the page states NULL in, NULL out, in prose. Read from
  the source only, as everything here; when a version compiles, a case for each belongs in the
  test project. The overloaded `like()` also turns off SQLite's LIKE optimisation.
- **`SQLiteColumn` holds its data set or cursor by `ObjPtr`** (`ShadowObjectPointer_0/1`,
  `PtrToObj`), so `Set cols = ds.Columns` kept past the data set reads freed memory. WARNING on
  SQLiteColumns.md.
- `SQLiteCommand.CreateCursor` uses `sqlite3_expanded_sql`, which writes a pointer-bound
  (carray) parameter as `NULL` and a REAL with 15 significant digits; the page says so.
- `Common.bas` declares public `MsgBox`, `Dir`, `MkDir`, `RmDir`, `GetAttr`, `SetAttr`, `FileLen`,
  `FileDateTime` and `Command$`. Which one an unqualified call in a referencing project reaches is
  not settled; the landing page names them and shows `VBA.Dir`.

The suspected defects above come from a review of the section against the source (2026-12-22),
each checked again in the source before it reached a page.

**Scope**: the modules `Common`, `SQLiteBase`, `TextCompareOperators`, `sqlite3win32helper` (the
SQLite constants) and `sqlite3win32stubs` (`stub_sqlite3_*`, SQLite's C interface) are in
`exclude_from_docs`; the landing page says what each holds. `Common` is Krool's shared helper
module, also excluded from VBCCR18 and VBFLXGRD18.
