---
title: Experimental Packages
parent: Community
nav_order: 3
permalink: /tB/Packages/Experimental/
has_toc: false
---

# Experimental Packages

Community-authored packages from TWINSERV that are not yet ready for use in a program.

These packages are published through TWINSERV, as the [Contributed Packages](../Contributed/) are, and are documented in the same way. A package is listed here when its newest version does not compile in the current twinBASIC, or when it has defects that a program would meet. Each section says which version it documents and what does not work yet. A package moves to the Contributed Packages, in the Reference Section, once a version of it works, and its pages keep their addresses.

- [**ArrayListLib**](../Contributed/ArrayListLib/) -- a list class in place of .NET's `ArrayList`. Version 1.6.1.151 does not compile in twinBASIC BETA 1055, and in a copy that does, a **For Each** over a list with no items fails, **ToString** of such a list never returns, **Reverse** leaves the two middle items of an even run in place, and a second **GetEnumerator** over the same list ignores its arguments.
- [**Generics**](../Contributed/Generics/) -- tuples, read-only objects that hold one to seven values of declared types. Version 1.0.0.0 does not compile in twinBASIC BETA 1055: the **WinDevLib** package it embeds declares six delegates with no return type, which this build reports as TB0003, an error under WinDevLib's own settings.
- [**NewTabCtl**](../Contributed/NewTabCtl/) -- the **NewTab** control, a container with a row of tabs. Version 10.0.0.289 does not compile in twinBASIC BETA 1055: four properties of the control name property pages that the package does not hold, which this build reports as TB5259.
- [**TBMANLIB**](../Contributed/TBMANLIB/) -- a toolkit of helpers: JSON, an HTTP client, logs, INI and CSV files, timers, strings, bytes, files and dictionaries. Version 1.0.29.0 compiles for 32-bit programs, does not compile in a 64-bit build, and has several members that fail or give wrong results.
- [**TBMANLIB_Aes**](../Contributed/TBMANLIB_Aes/) -- AES encryption of text and byte arrays. Version 1.0.4.0 compiles, and its cipher modes are not the ones their names say: the default mode, CBC, runs ECB, and the output does not match the standard test vectors.
- [**TBMANLIB_ConsoleComponents**](../Contributed/TBMANLIB_ConsoleComponents/) -- text-interface components for console programs: progress bars, charts, tables and panels. Version 1.0.1.0 compiles, and its components cannot use a console object of the published TBMANLIB_ConsoleCore, since the package carries a copy of that package whose types the compiler treats as different.
- [**TBMANLIB_ConsoleCore**](../Contributed/TBMANLIB_ConsoleCore/) -- a console library with colours, UTF-8 and a full-screen mode. Version 1.0.1.0 compiles, and it reads keys wrongly and has several helpers that give wrong results.
- [**TBMANLIB_Diagnostic**](../Contributed/TBMANLIB_Diagnostic/) -- a diagnostic report of the computer and its processes, as text, JSON or HTML. Version 1.0.1.0 compiles. Its **Dictionary** class cannot be created, and several of its list and file helpers and two of its collectors fail or give wrong results.
- [**TBMANLIB_Dialog**](../Contributed/TBMANLIB_Dialog/) -- the Open, Save and folder dialogs (**cDialog**, **cDialogEx**), the Color, Font, Find, Replace, Page Setup and Print dialogs, and message, input, password, date and progress dialogs. Version 1.1.0.0 compiles, and several of its classes fail at their main task: the Find and Replace dialogs report nothing to the program, Page Setup ignores the paper size and orientation, **cDialogEx** returns file names without their folder, the password dialog shows the password in its confirmation boxes, and the date dialog keeps input it refused. **cDialog** works.
- [**TBMANLIB_ListBoxHScroll**](../Contributed/TBMANLIB_ListBoxHScroll/) -- a horizontal scroll bar for a **ListBox**. Version 1.0.1.0 compiles, and its scroll arrows and track move the thumb by a different step than the list's contents, so the thumb runs ahead of the text and the arrows cannot reach the end of a long line.
- [**TBMANLIB_Xml**](../Contributed/TBMANLIB_Xml/) -- XML documents parsed, edited and written, in twinBASIC code. Version 1.0.1.0 compiles, and its parser misreads some common XML, such as self-closing elements and entities in text, and does not return for some malformed text. Its XPath engine reads some valid expressions as others, such as the step `..` and `and` with `or`.
- [**VBSQLite12**](../Contributed/VBSQLite12/) -- classes that open SQLite databases, run SQL statements and read the rows they return, with SQLite linked into the program. Version 1.2.0.60 does not compile in twinBASIC BETA 1064: the SQLite object file it links needs functions of the C runtime library, such as `sqrt` and `qsort`, that the libraries it names do not hold, which twinBASIC's linker reports as TB5058.
- [**WinReg**](../Contributed/WinReg/) -- registry keys and values, read, written, deleted and enumerated. Version 1.0.1.1 does not compile in twinBASIC BETA 1055, and three of its methods give wrong results: **ReadString** returns the text followed by NUL characters, **GetRegistryValueType** returns **REG_NONE** for a value that holds data, and one overload of **ConvertValueToString** finds no value.
