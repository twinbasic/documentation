---
title: "Sample 27: twinBASIC IDE Addin (Designer Data Explorer)"
parent: Samples
grand_parent: Tutorials
nav_order: 30
permalink: /Tutorials/Samples/Data-Explorer-Addin
---

# Sample 27: twinBASIC IDE Addin (Designer Data Explorer)
{: .no_toc }

Sample 27 is the project of the [Data Explorer](../../tB/IDE/AddIns/DataExplorer) that ships with the IDE: a read-only view of a database table, a saved query or an SQL statement in a grid, kept in a `.tbdata` file of the project. It teaches how a designer uses the IDE's *datasheet*, a grid that asks the add-in for its columns and then for the rows on screen. The sample also shows how an add-in makes a new file of its own kind from the **Project Explorer**'s **Add** menu, how a designer keeps its settings in the bytes of its file, and how to answer the grid's requests from worker threads, so that a slow database does not hold up the IDE.

![The Data Explorer tab for Products.tbdata. The header holds the zoom buttons, the settings button, Tools and Refresh. The grid has the columns Code, Name, Category, Price and InStock, and twelve rows of products, from 101 Widget, small to 112 Gear wheel; InStock shows a tick box, ticked for most rows. The first row is marked as the current one. The bar at the bottom shows record 1 of 12 records.](../../IDE/AddIns/Images/DataExplorer.png){:width="878" height="556"}

The sample's folder is [Sample 27. twinBASIC IDE Addin (Designer Data Explorer)](https://github.com/twinbasic/samples/tree/main/Sample%2027.%20%20%20%20twinBASIC%20IDE%20Addin%20%28Designer%20Data%20Explorer%29) in the samples repository. In the IDE, open it from **New / Open Project** > **Samples** ([Samples](../../tB/IDE/Starting/Samples)).

- TOC
{:toc}

## What it needs and how it loads

The project is a Standard DLL, `tbDataExplorerAddin`. It references the [**tbIDE**](../../tB/Packages/tbIDE/) package, the VB package, the *Microsoft ActiveX Data Objects 6.0 Library* (ADO), and an imported copy of the VBA-JSON library by Tim Hall, which gives it `JsonConverter` for reading and writing JSON. It needs BETA 1045 or later, and the database provider or ODBC driver of the database to open must be installed.

Its files:

- `Main.twin` --- the entry point, as in [Sample 24](Hex-Editor-Addin#the-entry-point).
- `DataExplorerAddin.twin` and `DataExplorerFactory.twin` --- registration and the menu entry.
- `DataExplorerDesigner.twin` --- the designer, its page, the datasheet and the settings.
- `GetRowsThread.twin` --- the worker thread that reads rows.
- `Misc.twin` --- helpers for types, quoting and text.
- `README.md` --- the author's notes on the datasheet.

An add-in is not a program, so **Start** has nothing to run. A build writes the DLL into `%APPDATA%\twinBASIC\addins\win32` or `win64`, and the IDE loads it at its next start or compiler restart. The IDE already ships the Data Explorer, and [Add Ins](../../tB/IDE/AddIns/#installing-an-add-in) describes the folders.

<!-- test: bug copyevent-no-target-typeerror -->
> [!NOTE] BETA 1052
> The datasheet shows no rows in this build: the IDE fails each request of the grid before it reaches the add-in, so a `.tbdata` file opens with its header and an empty grid. The page here describes the code as it works without that defect, as in BETA 1045.

## Registering the designer and the menu entry

The add-in registers a designer for one extension, and adds an entry to the **Add** menu of the **Project Explorer**:

```tb inert=excerpt
Private Sub Host_OnProjectLoaded()
    Host.Designers.Register "Data Explorer", ".tbdata", New DataExplorerFactory(Me), IsDefault:=True, IconData:=DataIconSvg()

    Host.Menus.ProjectExplorerAddMenu.AddEntry()        ' splitter
    Set AddMenu = Host.Menus.ProjectExplorerAddMenu.AddEntry("Add DATA EXPLORER (.tbdata)", IconData:=DataIconSvg())
End Sub
```

[**Designers.Register**](../../tB/Packages/tbIDE/Designers#register) makes `.tbdata` files open in the designer on a double-click. [**ProjectExplorerAddMenu**](../../tB/Packages/tbIDE/Menus#menus-that-open-from-a-panel) is the **Add** submenu, and an entry with no caption is a separator, as in [Sample 26](Diff-Compare-Addin#adding-commands-to-a-menu). The factory is the one of [Sample 24](Hex-Editor-Addin#the-factory).

The entry makes a file, and opens it:

```tb check_build
Private Sub AddMenu_Click()
    On Error GoTo Canceled
    Dim uri As String = Host.ProjectExplorer.AddFileUI("tbdata", "MyTable", "")
    Host.ActiveEditors.Open("twinbasic:" & uri)
    Exit Sub
Canceled:
End Sub
```

[**ProjectExplorer.AddFileUI**](../../tB/Packages/tbIDE/ProjectExplorer#addfileui) shows the box in the **Project Explorer** where the user types the new file's name, and waits. It takes the extension, a suggested name and the file's starting text, an empty one here, and returns the file's path without `twinbasic:` in front. The sample puts the prefix on for [**Editors.Open**](../../tB/Packages/tbIDE/Editors#open), which opens the file, and the file's extension sends it to the registered designer.

<!-- test: bug addfileui-cancel-no-error, lane addin:menus -->
> [!NOTE] BETA 1052
> The `Canceled:` label is for an error that **AddFileUI** does not raise. When the user presses <kbd>Escape</kbd>, it returns an empty string and makes no file, and the sample then calls **Open** with the path `twinbasic:`. Test the result instead: `If Len(uri) = 0 Then Exit Sub`.

## The file holds the settings

A `.tbdata` file is JSON text. It holds what the user configured, and not a copy of the data:

```json
{
    "connection": "Provider=MSOLEDBSQL19;Data Source=localhost;Initial Catalog=Example;Integrated Security=SSPI;",
    "source": "dbo.Customers",
    "timeoutSeconds": 60,
    "zoom": 100,
    "showNulls": false,
    "showAlternateRows": true,
    "showGridLines": true
}
```

`baseTable`, `columnWidths`, `sort` and `filters` may be in it too. The designer is the only thing that reads or writes the text. It receives the file's bytes in [**OnFileDataChanged**](../../tB/Packages/tbIDE/Designer#onfiledatachanged), and parses them with `JsonConverter.ParseJson` into a `Dictionary`:

```tb
Private Sub Designer_OnFileDataChanged(byteData() As Byte)
    ' ...
    fileData = StrConv(byteData, vbUnicode)
    ' ...
    Set parsedDocument = JsonConverter.ParseJson(fileData)
```

A new file is empty, a zero-length array, and the code treats empty or damaged text as an *unconfigured document*, not as an error: it opens the connection settings for the user to fill in.

Every change that should persist goes back with [**DesignerHost.SetFileData**](../../tB/Packages/tbIDE/DesignerHost#setfiledata), as bytes made from the new JSON:

```tb inert=excerpt
Dim bytes() As Byte = StrConv(DataExplorerSettingsJson(candidateFile), vbFromUnicode)
mWritingFileData = True
DesignerHostSite.SetFileData bytes
mWritingFileData = False
Set mFileDefinition = candidateFile
```

Both the connection settings and the layout changes go through it, so the file is marked as changed, and a save of the project writes it. The change is staged first, in a copy of the dictionary, and `mFileDefinition` is replaced only after `SetFileData` has succeeded, so a failed write leaves the view as it was.

> [!IMPORTANT]
> The file holds the connection string as the user typed it, a password included, and the project saves it. Use Windows authentication, such as `Integrated Security=SSPI`, when others read the project.

## The datasheet

The grid is an element with the tag `"datasheet"`. It holds no data. It asks the add-in how many rows there are and what the columns are, and then for each block of rows as it comes into view, so a table of any length shows, and only the rows seen are read. The [**Datasheet**](../../tB/Packages/tbIDE/Datasheet) page describes it in full. The designer makes it as part of its page, with the same DOM calls that [Sample 10](IDE-Addin) uses for a tool window:

```tb inert=excerpt
Set mHypergridElement = .ChildDomElements.Add("MyDatasheet", "datasheet")
.AddEventListener("onGetInfo", AddressOf OnGetInfo)
.AddEventListener("onGetRows", AddressOf OnGetRows)
.AddEventListener("onRightClickColumnHeader", AddressOf OnRightClickColumnHeader)
.AddEventListener("onChangedColumnWidths", AddressOf OnChangedColumnWidths)
Set mLoadingOverlay = .ChildDomElements.Add("DataExplorerLoading", "div")
.Properties.Ready()
```

Three rules of the datasheet show in these lines:

- The **events are registered on the parent element**, here the root of the designer's page, and not on the datasheet.
- `Ready()` is called on the parent's properties. It makes the datasheet's *controller*, the `controller` property, and requests no data.
- The grid shows nothing until `controller.loadData()` is called. The sample calls it in `DataExplorerLoadHypergrid`, after it has checked that the data source opens, and the comment says why: a load with an empty schema would be accepted, and a later load with the real columns would then be refused as a change of schema.

The controller's methods are called through the same dynamic properties as other elements. `DataExplorerGridAction` wraps the calls, one `Select Case` branch for each method, so that each one is spelled out, and a comment states the reason: *Keep each method explicit so the host's dynamic property bridge can invoke it with the correct number and type of arguments.*

```tb inert=excerpt
DataExplorerGridAction "setTimeout", mTimeoutSeconds * 1000
DataExplorerGridAction "setZoom", mGridZoom
DataExplorerGridAction "showNulls", mShowNulls
DataExplorerGridAction "showAlternateRowColors", mShowAlternateRows
DataExplorerGridAction "showGridLines", mShowGridLines
DataExplorerGridAction "setColumnWidths", mSavedColumnWidths
DataExplorerGridAction "loadData"
```

The settings are applied before `loadData`, and the grid keeps them for when it is made.

### Answering onGetInfo

The first request is for the columns and the row count. The handler answers through the [**AsyncResultResolver**](../../tB/Packages/tbIDE/AsyncResultResolver) that the event carries, and the answer is a string of JSON:

```tb inert=excerpt
Dim output As Dictionary = New Dictionary
output.Item("recordCount") = IIf(mSqlPaged, mSqlPageRowCount, rs.RecordCount)
output.Item("columns") = fieldsInfo
mHypergridMetadataReady = True
e.AsyncResultResolver.Resolve(JsonConverter.ConvertToJson(output))
```

Each entry of `fieldsInfo` has a name and a type. The datasheet knows a few types, and the sample uses three. A tick box draws a column of booleans, and the numbers align to the right. Everything else is drawn as text:

```tb inert=excerpt
Private Function DataExplorerHypergridType(ByVal adoType As ADODB.DataTypeEnum) As String
    Select Case adoType
        Case adBoolean
            Return "boolean"
        Case adTinyInt, adUnsignedTinyInt, adSmallInt, adUnsignedSmallInt, _
             adInteger, adUnsignedInt
            Return "integer"
        Case Else
            Return "string"
    End Select
End Function
```

The grid does not format values. A date or a decimal is therefore a string that the add-in makes, and the comment says that exact numbers, 64-bit values and dates go as strings, so that JavaScript's floating-point numbers do not round them.

### Answering onGetRows

The grid asks for rows as `e.start` to `e.end`, counted from 0, with `end` the row after the last. The answer is a list of lists, one for each row, with the values in the columns' order. The handler checks the range, and gives the work to a thread:

```tb
Private Sub OnGetRows(ByVal e As HtmlEventProperties)
    Dim startPos As Long = CLng(e.start)
    Dim endPos As Long = CLng(e.end)
    If rs Is Nothing Then Err.Raise vbObjectError + 600, , "Datasource is not configured"
    ' ...
    Dim worker As GetRowsThread = New GetRowsThread
    worker.SetupGlobals mSqlPaged, rowCount, mSqlPageOrderKey, _
        connectionStr, mSqlPageSelect, sqlString, tableName, queryName, mIdentifierQuote, _
        JsonConverter.ConvertToJson(mViewSort), JsonConverter.ConvertToJson(mViewFilters), _
        pagePredicate, pageOrder, CStr(ObjPtr(Me)) & ":" & CStr(mIdentityGeneration)
    worker.StartPos = startPos
    worker.EndPos = endPos
    Set worker.AsyncResolver = e.AsyncResultResolver
    worker.StartThread
    DataExplorerShowLoading False
    Return
```

The handler returns at once, without resolving. The resolver goes to the worker, which calls it when it has the rows. The datasheet waits for an answer for 60 seconds, or the time that `setTimeout` gives, and a handler that returns without resolving or keeping the resolver gives no answer. The designer passes the timeout from the file's `timeoutSeconds`.

## Worker threads

A database call can take seconds, so the sample lets the handler return at once and reads the rows on a thread of its own. `GetRowsThread` is a class with one job:

```tb inert=excerpt
Public Sub StartThread()
    Set Me.SelfKeepAlive = Me
    Dim h As LongPtr = CreateThread(vbNullPtr, 0, AddressOf SafeThreadExecute, ByVal ObjPtr(Me.SelfKeepAlive), 0, 0)
    If h = 0 Then
        Set Me.SelfKeepAlive = Nothing
        Err.Raise vbObjectError + 635, , "Unable to create recordset worker thread"
    End If
    CloseHandle h
End Sub

Public Sub ThreadExecute()
    Dim comResult As Long = OleInitialize(vbNullPtr)
    On Error GoTo ThreadFailure
    ' ...
    Dim result As String = ReadRange(StartPos, EndPos)
    AsyncResolver.Resolve result
    GoTo Finished
ThreadFailure:
    ' ...
Finished:
    If comResult = 0 Or comResult = 1 Then OleUninitialize
End Sub
```

The pieces, one by one:

- **`CreateThread` takes `AddressOf SafeThreadExecute`,** a procedure in a module, and the object's pointer as its argument. A thread function has to be a plain procedure, and the class's method is reached through the pointer: `SafeThreadExecute` turns it back into an object with an assignment, calls `ThreadExecute`, and returns 0.
- **`SelfKeepAlive` keeps the object alive.** The thread holds only a pointer, which counts no reference. The object sets a reference to itself before the thread starts, and releases it in `SafeThreadExecute` after the work. Without it, the handler's variable `worker` would go out of scope when `OnGetRows` returns, and the object would be destroyed under the thread.
- **`OleInitialize` prepares the thread for COM.** ADO is a COM library, and a new thread has to enter COM before it uses one. The matching `OleUninitialize` runs at the end.
- **The worker opens its own ADO connection.** The comment states the rule: *never marshal the live metadata recordset or connection to a background thread*. A connection made on the UI thread is not used on another. The worker gets plain strings, the connection string and the SQL and the sort and the filter as JSON, and builds everything it needs.
- **The worker never touches an element.** The DOM belongs to the IDE's thread, and the comment says *the row worker remains entirely independent, and must never access HtmlElement objects*. The only object it calls is the resolver, which the reference allows from another thread.

The result is JSON, a list of rows, made by `JsonConverter.ConvertToJson` from the values read with `GetRows`. The conversion follows the column types:

```tb inert=excerpt
Select Case field.Type
    Case adBoolean
        values(j) = CBool(v)
    Case adTinyInt, adUnsignedTinyInt, adSmallInt, adUnsignedSmallInt, adInteger
        values(j) = CLng(v)
    Case adBinary, adVarBinary, adLongVarBinary
        values(j) = "[binary data]"
    Case Else
        values(j) = CStr(v)
End Select
```

A null stays `Null`, and a binary value is replaced by a placeholder.

<!-- test: bug datasheet-zero-drawn-blank, lane addin:datasheet -->
> [!WARNING] BETA 1052
> A `0` in a column of any type but a tick box is drawn as nothing, as a `null` is. A table of numbers shows its zeros as blank cells.

### Which rows

For a SQL Server source with a single-column primary key, the add-in asks the server for just the page: a query with `OFFSET ... FETCH NEXT ... ROWS ONLY`, with the filter and the sort as part of the SQL. For any other source, the rows are materialised once, as JSON strings, in a module-level cache that the workers share, and a **Mutex** serialises the access, so concurrent requests wait for the first to fill it. Only strings are shared between threads, never a connection or a recordset.

The class has the comment `FIXME later we should use a thread pool`. The sample starts one new thread for each request, and each request is a block of 128 rows, so scrolling a long table starts many threads.

## Sorting, filtering and the header menu

The datasheet neither sorts nor filters: it draws the rows it is given. The add-in does both, in the ADO recordset's `Sort` and `Filter` properties, or in the SQL for a paged source, and then calls `refresh()`:

```tb inert=excerpt
DataExplorerGridAction "refresh"
```

`refresh` asks for the columns and the row count again, forgets the blocks it holds, and goes to the first row. It keeps the widths. The number of columns must not change, and that is the second rule of the sample. `DataExplorerSchemaSignature` compares the old and the new schema: when settings change and the schema stays the same, the sample calls `refresh`, and for a first load or a changed schema it takes the path of `loadData`. The [Datasheet](../../tB/Packages/tbIDE/Datasheet#the-controller) page says what `refresh` does when the columns differ.

A right-click on a column header raises `onRightClickColumnHeader`, with the column's index and the pointer's position in `e.columnIndex`, `e.clientX` and `e.clientY`. The sample shows its own small menu, an HTML element placed at that point, with the sort and filter commands. The controller then draws the marks in the header:

```tb inert=excerpt
DataExplorerGridAction "setColumnIsSorted", columnIndex, True
DataExplorerGridAction "setColumnIsFiltered", columnIndex, True
```

[**Menu.ShowPopup**](../../tB/Packages/tbIDE/Menu#showpopup) shows a menu of the add-in's own at such a point, and the [Datasheet](../../tB/Packages/tbIDE/Datasheet#onrightclickcolumnheader) page names it for this event.

## Saving how the grid looks

When the user drags a column's edge, the datasheet raises `onChangedColumnWidths`, a quarter of a second after the dragging stops. The event carries no widths in the sample's use. The handler asks the controller, and saves the text in the file:

```tb inert=excerpt
Private Sub OnChangedColumnWidths(ByVal e As HtmlEventProperties)
    Dim widthsJson As String = CStr(DataExplorerGridAction("getColumnWidths"))
    If Len(widthsJson) > 0 Then
        mSavedColumnWidths = widthsJson
        candidateFile.Item("columnWidths") = widthsJson
        ' ... SetFileData as above
    End If
    e.AsyncResultResolver.Resolve("OK")
End Sub
```

The next time the file opens, `setColumnWidths` gives the saved text back before `loadData`. Zoom and the three display options are saved the same way, from the **Tools** menu.

## The settings panel

The connection settings are part of the page: a panel of HTML elements, a `select` of connection-string templates, text boxes and the buttons **Cancel** and **Apply settings**. `DataExplorerOpenConnectionSettings` shows it. The Apply handler checks each field, and passes the new settings to `RebindDataExplorerSource`, which stages a candidate and replaces the active source only when the candidate is valid. Then it writes the file. A failure reopens the panel with the message. The Data Explorer page of the IDE describes the panel as the user sees it.

## What changed between BETA 1045 and BETA 1052

One line of the sample's code differs between the two installs. `GetRowsThread.twin` has the type of the resolver that the thread holds:

```tb inert=contrast
' BETA 1045:
Public AsyncResolver As IAsyncResultResolver
' BETA 1052:
Public AsyncResolver As AsyncResultResolver
```

BETA 1046 made the resolver a class of the package, [**AsyncResultResolver**](../../tB/Packages/tbIDE/AsyncResultResolver), and kept the old name as an alias, so code written for BETA 1045 still compiles. New code uses the class name.

## Where the sample takes shortcuts

- **The page is built in `OnFileDataChanged`.** `Designer_OnAttached` holds the host and does nothing else, while [Sample 24](Hex-Editor-Addin) and [Sample 25](ICO-Editor-Addin) build in `OnAttached`. The Data Explorer needs the file's text before it knows what to show, and the page and its checks of state (`mDomReady`, `mFileDataReceived`) are the price. The [reference](../../tB/Packages/tbIDE/Designer#onattached) recommends building the page in **OnAttached** and filling it in **OnFileDataChanged**.
- **Handlers that nothing attaches.** The class has `OnGetSettings`, `OnSaveSettings`, `OnShowError`, `OnSetView`, `OnRefreshData` and `OnColumnWidthsChanged`, and the code never passes them to `AddEventListener`. Nothing in the project calls them, and the current settings panel works through `OnApplySettingsClick`. Code that nothing calls misleads a reader, and a finished project removes it.
- **A thread for each request,** described above.
- **Errors as an object.** When a block of rows fails, the worker resolves a JSON *object* with an `error` text. The grid asks for a list of rows, so it takes the answer as a failure and asks again, and the failure is not reported to the user. The [Datasheet](../../tB/Packages/tbIDE/Datasheet#when-an-answer-fails) page recommends `flashMessage` to tell the user.
- **Many `On Error Resume Next` blocks,** one for each optional setting. They keep a damaged file from stopping the load, at the cost of hiding the cause.
- **A password in the file,** as the callout above says.

## Where to go next

- [Data Explorer](../../tB/IDE/AddIns/DataExplorer) --- the add-in as a user sees it.
- [**Datasheet**](../../tB/Packages/tbIDE/Datasheet) --- the grid: its events, its controller, and the rules above in full.
- [**AsyncResultResolver**](../../tB/Packages/tbIDE/AsyncResultResolver), [**HtmlEventProperties**](../../tB/Packages/tbIDE/HtmlEventProperties), [**ProjectExplorer**](../../tB/Packages/tbIDE/ProjectExplorer) and [**Designers**](../../tB/Packages/tbIDE/Designers).
- [Sample 24: Hex Editor](Hex-Editor-Addin), [Sample 25: ICO Editor](ICO-Editor-Addin) and [Sample 26: Diff Compare](Diff-Compare-Addin) --- the other designer samples.
- [Sample 15: GlobalSearch](IDE-Addin-GlobalSearch) --- the project of an earlier version of another add-in that ships with the IDE.
- [Sample 13: ListView](IDE-Addin-ListView) and [Sample 14: VirtualListView](IDE-Addin-VirtualListView) --- lists in a tool window, built from the same elements.
