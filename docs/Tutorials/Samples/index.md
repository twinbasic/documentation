---
title: Samples
parent: Tutorials
permalink: /Tutorials/Samples/
index:
  - sample projects
  - samples
  - example projects
---

# Samples

The IDE ships with {{tbdocs:samples}} sample projects. Each is a small, complete project that shows one part of twinBASIC at work, from a message box to a Windows service.

The samples open from the **Samples** section of the [**New / Open Project**](../../tB/IDE/Starting/New-Project) dialog, so nothing has to be downloaded to open one. How a sample opens, where it builds and what it needs before it runs are on the IDE's [Samples](../../tB/IDE/Starting/Samples) page.

The sources of every sample are also published in the [twinbasic/samples](https://github.com/twinbasic/samples) repository, so a reader can browse a sample's code online without opening the IDE. Each row below links the sample's folder there.

A sample's number is the IDE's own: **1a** and **1b** follow **1**, and **10** follows **9**. The documentation names a sample by its number, as in *Sample 6*.

## The samples

| Sample | Project type | What it teaches | Source |
|---|---|---|---|
| **0. Reports (Experimental)** | Standard EXE | A form that opens two [reports](../../tB/Packages/VB/Report/). One takes its rows from an ADODB recordset made in memory, the other from a class that implements **ITbRecordset**. | [Sample 0](https://github.com/twinbasic/samples/tree/main/Sample%200.%20%20%20%20Reports%20%28Experimental%29) |
| **1. HelloWorld** | Standard EXE | The smallest program: a `Sub Main` that shows a message box. | [Sample 1](https://github.com/twinbasic/samples/tree/main/Sample%201.%20%20%20%20HelloWorld) |
| **1a. WebView2 Examples** | Standard EXE | Four forms on the [WebView2](../../tB/Packages/WebView2/WebView2/) control: a browser with a log of its events, a local web page that exchanges calls with twinBASIC, the Monaco editor with a live preview, and a Markdown preview. The [WebView2 tutorials](../WebView2/) build on it. | [Sample 1a](https://github.com/twinbasic/samples/tree/main/Sample%201a.%20%20%20%20WebView2%20Examples) |
| **1b. Chromium Embedded Framework Examples** | Standard EXE | The same four forms on the **CefBrowser** control, from the CEF package. The [CEF tutorials](../CEF/) build on it. | [Sample 1b](https://github.com/twinbasic/samples/tree/main/Sample%201b.%20%20%20%20Chromium%20Embedded%20Framework%20Examples) |
| **2. GetIPAddresses** | Standard EXE | Calls the Windows API through **Declare**, and shows the machine's IPv4 addresses in a message box. | [Sample 2](https://github.com/twinbasic/samples/tree/main/Sample%202.%20%20%20%20GetIPAddresses) |
| **3. MyCodeLibrary** | ActiveX DLL | A COM class with one method, for a host such as VBA to call. | [Sample 3](https://github.com/twinbasic/samples/tree/main/Sample%203.%20%20%20%20MyCodeLibrary) |
| **4. MyVBEAddin (NEW with ToolWindow)** | ActiveX DLL | An add-in for the VBA editor: a tool window made from a user control, and an item on the editor's **Add-Ins** menu that shows or hides it. References the Microsoft Add-In Designer and the VBA Extensibility 5.3 type libraries. The [FAQ on add-ins](../../FAQ#addins) mentions it. | [Sample 4](https://github.com/twinbasic/samples/tree/main/Sample%204.%20%20%20%20MyVBEAddin%20%28NEW%20with%20ToolWindow%29) |
| **5. MyCOMAddin** | ActiveX DLL | A COM add-in for Excel and Access: a ribbon tab, *twinBASIC Test*, with a button that shows a message box. References the Microsoft Add-In Designer and the Office 16.0 object library. The [FAQ on add-ins](../../FAQ#addins) mentions it. | [Sample 5](https://github.com/twinbasic/samples/tree/main/Sample%205.%20%20%20%20MyCOMAddin) |
| **6. CustomControls** | Standard EXE | Ten forms, each opening the next, on the controls of the CustomControls package: anchoring, borders and corners, buttons, a data grid, docking, fill patterns, a slider, text boxes and text rendering. The [CustomControls tutorial](../CustomControls/) builds on it. | [Sample 6](https://github.com/twinbasic/samples/tree/main/Sample%206.%20%20%20%20CustomControls) |
| **7. Package** | Package TWINPACK | The smallest package: a class and a module, each with a `Show` method. See [Creating a TWINPACK Package](../../Features/Packages/Creating-TWINPACK). | [Sample 7](https://github.com/twinbasic/samples/tree/main/Sample%207.%20%20%20%20Package) |
| **8. FilePropertyViewer (CustomControls)** | Standard EXE | A form that asks for a file and lists its properties in a grid. Uses the CustomControls package, and embeds the [FileProps](../../tB/Packages/Contributed/FileProps/) package. | [Sample 8](https://github.com/twinbasic/samples/tree/main/Sample%208.%20%20%20%20FilePropertyViewer%20%28CustomControls%29) |
| **9. ActiveX Control WebView2 + Monaco** | ActiveX Control | A control for other programs to host. It holds the Monaco editor in a WebView2, with two events and two methods that read and set the text. The WebView2 tutorial on the user data folder uses it. | [Sample 9](https://github.com/twinbasic/samples/tree/main/Sample%209.%20%20%20%20ActiveX%20Control%20WebView2%20%2B%20Monaco) |
| **10. twinBASIC IDE Addin** | Standard DLL | Two toolbar buttons and a tool window of buttons that call the **Host** object: the project, the DEBUG CONSOLE and the active editor. The [Add Ins](../../tB/IDE/AddIns/) pages and the [tbIDE reference](../../tB/Packages/tbIDE/) use it. | [Sample 10](https://github.com/twinbasic/samples/tree/main/Sample%2010.%20%20%20%20twinBASIC%20IDE%20Addin) |
| **11. twinBASIC IDE Addin (Chart)** | Standard DLL | A line chart in a tool window, which an **AddinTimer** updates every half second with random numbers. | [Sample 11](https://github.com/twinbasic/samples/tree/main/Sample%2011.%20%20%20%20twinBASIC%20IDE%20Addin%20%28Chart%29) |
| **12. twinBASIC IDE Addin (Monaco)** | Standard DLL | A Monaco editor in a tool window. Each change prints the text to the DEBUG CONSOLE. | [Sample 12](https://github.com/twinbasic/samples/tree/main/Sample%2012.%20%20%20%20twinBASIC%20IDE%20Addin%20%28Monaco%29) |
| **13. twinBASIC IDE Addin (ListView)** | Standard DLL | A list in a tool window, with rows of HTML, icons from a style sheet in the project, and a text box in one row. Clicks and key presses reach twinBASIC as events. | [Sample 13](https://github.com/twinbasic/samples/tree/main/Sample%2013.%20%20%20%20twinBASIC%20IDE%20Addin%20%28ListView%29) |
| **14. twinBASIC IDE Addin (VirtualListView)** | Standard DLL | A list of 5 million rows in a tool window, which asks twinBASIC for the HTML of a row only when it needs the row. | [Sample 14](https://github.com/twinbasic/samples/tree/main/Sample%2014.%20%20%20%20twinBASIC%20IDE%20Addin%20%28VirtualListView%29) |
| **15. twinBASIC IDE Addin (GlobalSearch)** | Standard DLL | An earlier version of the [Global Search](../../tB/IDE/AddIns/GlobalSearch) add-in that ships with the IDE: a search of the project's files in a tool window, where a click opens a match. | [Sample 15](https://github.com/twinbasic/samples/tree/main/Sample%2015.%20%20%20%20twinBASIC%20IDE%20Addin%20%28GlobalSearch%29) |
| **16. twinBASIC IDE Addin (TODO Widgets demo)** | Standard DLL | Two toolbar buttons that add a TODO note as a widget inside the code editor and list the notes in a tool window. The notes are saved in the project. | [Sample 16](https://github.com/twinbasic/samples/tree/main/Sample%2016.%20%20%20%20twinBASIC%20IDE%20Addin%20%28TODO%20Widgets%20demo%29) |
| **17. Static Library Example (SQLITE3)** | Standard EXE | Links SQLite into the EXE from `.obj` files, so that the EXE needs no DLL. It makes a database in memory, adds three rows and shows each in a message box. See [Static Linking](../../Features/Advanced/Static-Linking). | [Sample 17](https://github.com/twinbasic/samples/tree/main/Sample%2017.%20%20%20%20Static%20Library%20Example%20%28SQLITE3%29) |
| **18. Static Library Example (libdeflate)** | Standard EXE | Links libdeflate into the EXE from `.a` files in the same way. It compresses a string and expands it again, and prints the bytes to the DEBUG CONSOLE. See [Static Linking](../../Features/Advanced/Static-Linking). | [Sample 18](https://github.com/twinbasic/samples/tree/main/Sample%2018.%20%20%20%20Static%20Library%20Example%20%28libdeflate%29) |
| **19. MDI Forms** | Standard EXE | An MDI form with red and blue child forms. Its **File** menu adds a child, and its **Window** menu arranges and lists them. | [Sample 19](https://github.com/twinbasic/samples/tree/main/Sample%2019.%20%20%20%20MDI%20Forms) |
| **20. TreeView + ListView + ImageList** | Standard EXE | A form of buttons that fill and clear a TreeView and a ListView, change their icons from an ImageList and switch the ListView's views. Uses the WinNativeCommonCtls package. | [Sample 20](https://github.com/twinbasic/samples/tree/main/Sample%2020.%20%20%20%20TreeView%20%2B%20ListView%20%2B%20ImageList) |
| **21. Windows Service Simple Example** | Standard EXE | A Windows service that runs for 15 seconds, in an EXE that installs itself. Uses the WinServicesLib package. | [Sample 21](https://github.com/twinbasic/samples/tree/main/Sample%2021.%20%20%20%20Windows%20Service%20Simple%20Example) |
| **22. Windows Service Complex Example (inc Event Logging and IPC)** | Standard EXE | Two services in one process, which write to the event log and answer requests over named pipes, and a form that installs, starts, stops and queries them. Uses the WinServicesLib, WinEventLogLib and WinNamedPipesLib packages. | [Sample 22](https://github.com/twinbasic/samples/tree/main/Sample%2022.%20%20%20%20Windows%20Service%20Complex%20Example%20%28inc%20Event%20Logging%20and%20IPC%29) |
| **23. OOP Inheritance Example (Animals)** | Standard EXE | A small class hierarchy that prints to the DEBUG CONSOLE, with **Inherits**, **Protected**, **Overridable**, **Overrides** and an inherited event. See [Inheritance](../../Features/Language/Inheritance). | [Sample 23](https://github.com/twinbasic/samples/tree/main/Sample%2023.%20%20%20%20OOP%20Inheritance%20Example%20%28Animals%29) |
| **24. twinBASIC IDE Addin (Designer Hex Editor)** | Standard DLL | The project of the [Hex Editor](../../tB/IDE/AddIns/HexEditor) add-in that ships with the IDE: an editor of a file's bytes in a tab of its own, used for `.bin` and `.dat` files and offered for every other file. | [Sample 24](https://github.com/twinbasic/samples/tree/main/Sample%2024.%20%20%20%20twinBASIC%20IDE%20Addin%20%28Designer%20Hex%20Editor%29) |
| **25. twinBASIC IDE Addin (Designer ICO Editor)** | Standard DLL | The project of the [ICO Designer](../../tB/IDE/AddIns/IcoEditor) add-in that ships with the IDE: an editor of `.ico` files, with its drawing tools in the TOOLBOX. | [Sample 25](https://github.com/twinbasic/samples/tree/main/Sample%2025.%20%20%20%20twinBASIC%20IDE%20Addin%20%28Designer%20ICO%20Editor%29) |
| **26. twinBASIC IDE Addin (Designer Diff Compare)** | Standard DLL | The project of the [Diff Compare](../../tB/IDE/AddIns/DiffCompare) add-in that ships with the IDE: commands in the Project Explorer's menu that compare two files side by side, in one IDE or across two. | [Sample 26](https://github.com/twinbasic/samples/tree/main/Sample%2026.%20%20%20%20twinBASIC%20IDE%20Addin%20%28Designer%20Diff%20Compare%29) |
| **27. twinBASIC IDE Addin (Designer Data Explorer)** | Standard DLL | The project of the [Data Explorer](../../tB/IDE/AddIns/DataExplorer) add-in that ships with the IDE: a read-only view of a database in the IDE's datasheet grid, kept in a `.tbdata` file. References ADO 6.0 and embeds the VBA-JSON library by Tim Hall. | [Sample 27](https://github.com/twinbasic/samples/tree/main/Sample%2027.%20%20%20%20twinBASIC%20IDE%20Addin%20%28Designer%20Data%20Explorer%29) |

Samples 10 to 16 and 24 to 27 use the [tbIDE](../../tB/Packages/tbIDE/) package, and its reference uses Samples 10 to 15 and 24 to 27 as its examples.

## See Also

- [Samples](../../tB/IDE/Starting/Samples) -- how a sample opens, where it builds and what it needs before it runs
- [New Project](../../tB/IDE/Starting/New-Project) -- the dialog, and **New Project Options**
- [Add Ins](../../tB/IDE/AddIns/) -- the add-in samples, 10 to 16 and 24 to 27
