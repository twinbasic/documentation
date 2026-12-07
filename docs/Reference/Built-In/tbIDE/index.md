---
title: tbIDE Package
parent: Built-In Packages
nav_order: 11
permalink: /tB/Packages/tbIDE/
has_toc: false
indexed_from: beta-x-1052
---

# tbIDE Package
{: .no_toc }

The **tbIDE** package is the **addin SDK** for the twinBASIC IDE. An addin is a Standard DLL that the IDE loads at start-up; the DLL exports one factory function, returns one object implementing the [**AddIn**](AddIn) contract, and from there everything happens through the [**Host**](Host) object the IDE passes in. The package itself is **type-only** --- every public symbol is an interface or a CoClass; the actual implementations live in the twinBASIC IDE binary, and the addin DLL binds against the type declarations and lets the IDE marshal calls into its implementations at run time.

The package is a built-in *compiler* package shipped with twinBASIC. The addin samples, 10 to 16 and 24 to 27, reference it already, but a project started from the **Standard DLL** template does not, and without the reference every name in the package --- `AddIn`, `Host` and the rest --- is *TB5079 Unrecognized datatype symbol*. Add it through Project → References... (**Ctrl-T**) → the **Available Packages** tab: tick the row **twinBASIC - IDE Extensibility Package**, marked **[BUILT-IN]**, whose library symbol is **tbIDE**, and press **Apply Changes**.

* TOC
{:toc}

## Building and loading an addin

An addin project has three distinguishing settings:

- **Build type:** Standard DLL.
- **Build path:** `${IdePath}\addins\${Architecture}\${ProjectName}.${FileExtension}`. The output drops directly into the IDE's `addins\Win32\` or `addins\Win64\` folder, where the IDE scans for addins on start-up. It also scans the same two folders under `%APPDATA%\twinBASIC\addins\`, which an IDE update leaves in place; see [Add Ins](../../IDE/AddIns/). Once the IDE has loaded the addin, this path can no longer be built to; see [Rebuilding an addin the IDE has loaded](#rebuilding-an-addin-the-ide-has-loaded). Samples 24 to 27 build into the per-user folders instead, with `${AppData}\twinBASIC\addins\${Architecture}\${ProjectName}.${FileExtension}`.
- **Compiler-package reference** to **tbIDE** (added to the project's references with `isCompilerPackage: true`, `publisher: TWINBASIC-COMPILER`, `symbolId: tbIDE`). This is the binding between the DLL's compile-time types and the IDE's run-time implementations.

The DLL must export one function --- the entry point the IDE calls when it discovers and loads the addin:

```tb check_build projname=tbide-myaddin
Module MainModule
    [DllExport]
    Public Function tbCreateCompilerAddin(ByVal Host As Host) As AddIn
        Return New MyAddIn(Host)
    End Function
End Module
```

The returned object must implement [**AddIn**](AddIn).

> [!NOTE]
> The linker exports **tbCreateCompilerAddin** as `tbCreateCompilerAddin_v3`, and under no other name, so that is the name a list of the DLL's exports shows. The IDE looks for `tbCreateCompilerAddin`, `tbCreateCompilerAddin_v2` and `tbCreateCompilerAddin_v3`, and calls whichever it finds in the same way. It does not load a DLL that exports none of them; the DEBUG CONSOLE then says *Entry point not found. Addin may have been compiled for a newer version of the twinBASIC IDE.* [Add Ins](../../IDE/AddIns/#when-an-addin-does-not-load) lists the other reasons an addin does not load.

The addin runs inside the compiler's process, and lasts as long as that process does. **Whenever the compiler restarts, the addin is loaded again:** on the toolbar's restart button, on every switch of the build target, and when the IDE restarts the compiler after a crash. The IDE ends the old process with a forced kill, so the addin's `Class_Terminate` does not run, and whatever the addin held in memory is gone. It removes the addin's toolbar buttons and keyboard shortcuts, and leaves its tool windows where they were, showing *(currently unavailable)*. The new compiler loads the DLL that is in the addins folder by then, and the new instance's [**OnProjectLoaded**](Host#onprojectloaded) runs, as at start-up. A tool window it adds under the same id as before is the same window, emptied; see [**ToolWindows.Add**](ToolWindows#add).

A minimal addin class:

```tb check_build projname=tbide-myaddin
Private Class MyAddIn
    Implements AddIn

    Private WithEvents Host As Host

    Public Sub New(ByVal Host As Host)
        Set Me.Host = Host
    End Sub

    Private Property Get AddIn_Name() As String
        Return "My AddIn"
    End Property

    Private Sub Host_OnProjectLoaded()
        Host.DebugConsole.PrintText "Hello from My AddIn!"
    End Sub
End Class
```

The `WithEvents Host As Host` pattern is how the addin subscribes to IDE lifecycle events ([**OnProjectLoaded**](Host#onprojectloaded), [**OnChangedActiveEditor**](Host#onchangedactiveeditor), [**OnChangedTheme**](Host#onchangedtheme)). Almost every meaningful addin sets up its toolbar buttons and tool windows inside the [**OnProjectLoaded**](Host#onprojectloaded) handler --- that is the first moment the IDE is fully ready to accept extensibility commands.

## Rebuilding an addin the IDE has loaded

The build path above writes the DLL into the IDE's own `addins` folder, and the IDE loads it the next time it starts. From then on the IDE's compiler keeps the file open, and building the addin again in that IDE fails. The build log reads:

```text
[LINKER] FAILED to create output file '...\addins\win32\MyAddIn.dll' (error code 32)
```

and then names the process that holds the file, the IDE's own compiler, `twinBASIC_win32_noDEP.exe`. Error code 32 is Windows' *file in use*. The same happens in the per-user `addins` folder under `%APPDATA%`.

The easiest way to build the addin again is to build it into the per-user folder, and to restart the compiler without its addins for the build:

1. Set the addin project's [Build Output Path](../../IDE/Project-Settings#build-output-path) to `${AppData}\twinBASIC\addins\${Architecture}\${ProjectName}.${FileExtension}`, the path samples 24 to 27 use. If an earlier build is in the installation's `addins` folder, delete it there while the IDE is closed.
2. Hold <kbd>Shift</kbd> while you [restart the compiler](../../IDE/Building/Build-Configuration#restart-the-compiler), with the toolbar button or **Tools → Restart the compiler**. The DEBUG CONSOLE says `[IDE] SHIFT KEY DETECTED: DISABLED LOADING OF ADDINS`, and the new compiler does not load the addin, so nothing holds the DLL. See [Opening projects](../../IDE/Starting/Opening-Projects#what-happens-as-a-project-loads) for what else a load with <kbd>Shift</kbd> held skips.
3. Build. The new DLL replaces the old one.
4. Restart the compiler again, without <kbd>Shift</kbd>. It loads the new build.

![The toolbar's build target box, win32, and the Restart the compiler button after it, ringed, with the label + Shift under the button. An arrow leads to the DEBUG CONSOLE, at its second line, [IDE] SHIFT KEY DETECTED: DISABLED LOADING OF ADDINS, under the line restarting from MEMORY and the project's path.](Images/Restart_Without_Addins.png){:width="795" height="158"}

Alternatively, build the addin somewhere else and copy it in while the IDE is closed:

1. Set the addin project's [Build Output Path](../../IDE/Project-Settings#build-output-path) to `${SourcePath}\Build\${ProjectName}_${Architecture}.${FileExtension}`, the path the other project templates use.
2. Build. The DLL goes into a `Build` folder beside the `.twinproj`, as `MyAddIn_win32.dll`.
3. Close the IDE, copy the new DLL over the old one in the installation's `addins\win32` folder, keeping the old one's name, and start the IDE again. It loads the new build.

Keep one copy of the addin in the folder: the IDE loads every DLL in it, so a second copy under another name loads as a second addin.

## The class catalogue

The package's `.twin` files declare interface-and-CoClass pairs, and two concrete classes, grouped here by role for orientation. Most CoClasses are **supplied to the addin by the IDE** --- never instantiated with `New`. The exceptions are the two classes, [**AddinTimer**](AddinTimer) and [**UnsupportedHostAddin**](UnsupportedHostAddin), and the two an addin implements for a designer of its own, [**DesignerFactory**](DesignerFactory) and [**Designer**](Designer).

### Entry point and root API

- [**AddIn**](AddIn) -- the contract every addin's main class implements. One read-only [**Name**](AddIn#name) property.
- [**Host**](Host) -- the root API object passed to `tbCreateCompilerAddin`. Exposes the [**CurrentProject**](Host#currentproject), the [**ActiveEditors**](Host#activeeditors), the [**Toolbars**](Host#toolbars), the [**ToolWindows**](Host#toolwindows), the [**DebugConsole**](Host#debugconsole), the [**FileSystem**](Host#filesystem), the [**KeyboardShortcuts**](Host#keyboardshortcuts), the [**Themes**](Host#themes), the code editor's [**Integration**](Host#integration), the [**AI**](Host#ai) models, and a small set of dialog helpers ([**ShowMessageBox**](Host#showmessagebox), [**ShowNotification**](Host#shownotification)).
- [**UnsupportedHostAddin**](UnsupportedHostAddin) -- an **AddIn** with no name, for an addin to return from `tbCreateCompilerAddin` when the IDE is too old for it.
- [**AddinTimer**](AddinTimer) -- a class the addin creates itself. `New AddinTimer`; set [**Interval**](AddinTimer#interval) and [**Enabled**](AddinTimer#enabled); receives a [**Timer**](AddinTimer#timer) event.

### Project, editors, and the virtual file system

- [**Project**](Project) -- the currently-loaded project. Lifecycle ([**Save**](Project#save), [**Close**](Project#close), [**Build**](Project#build), [**Clean**](Project#clean)), introspection ([**Name**](Project#name), [**Path**](Project#path), [**ProjectID**](Project#projectid), version + architecture + build-output info), the [**Evaluate**](Project#evaluate) hook into the debug-console expression engine, the [**RootFolder**](Project#rootfolder) entry into the virtual file system, and the [**LoadMetaData**](Project#loadmetadata) / [**SaveMetaData**](Project#savemetadata) pair for persistent per-addin key/value storage inside the `.twinproj` file.
- [**Editor**](Editor) -- the base editor interface (Path, Type, SetFocus, Close, Save, IsDirty). Castable to [**CodeEditor**](CodeEditor).
- [**CodeEditor**](CodeEditor) -- a code-pane editor: selection, full text, Monaco passthrough ([**ExecuteMonacoCommand**](CodeEditor#executemonacocommand)), inline overlay HTML ([**AddMonacoWidget**](CodeEditor#addmonacowidget)).
- [**Editors**](Editors) -- the collection of active editors. `Editors(0)` is the current editor; [**Open**](Editors#open) jumps to a file (and optional line/column).
- [**FileSystem**](FileSystem) -- the virtual file system. [**RootFolder**](FileSystem#rootfolder), [**ResolvePath**](FileSystem#resolvepath).
- [**FileSystemItem**](FileSystemItem) -- the base for [**File**](File) and [**Folder**](Folder). `Name`, `Path`, `Type`, `Parent`.
- [**Folder**](Folder) -- children enumeration (prefer **For Each** --- see the warning on [**Count**](Folder#count) / [**Item**](Folder#item) --- the IDE is multi-threaded and index-based iteration races), [**IsPackagesFolder**](Folder#ispackagesfolder).
- [**File**](File) -- virtual-FS file accessors: [**Data**](File#data) (raw bytes), [**Text**](File#text) (decoded text), [**ReadText**](File#readtext) (text with options like comment-stripping), [**IsDirty**](File#isdirty).

### IDE UI

- [**Toolbar**](Toolbar) -- the IDE toolbar. [**AddSplitter**](Toolbar#addsplitter), [**AddButton**](Toolbar#addbutton).
- [**Toolbars**](Toolbars) -- the toolbar collection. Currently a single toolbar, addressable as `Toolbars(0)`.
- [**Button**](Button) -- a toolbar button created by [**AddButton**](Toolbar#addbutton). Exposes [**OnClick**](Button#onclick).
- [**ToolWindow**](ToolWindow) -- a dockable / floating HTML-rendered tool window. [**Title**](ToolWindow#title), [**Visible**](ToolWindow#visible), [**Resizable**](ToolWindow#resizable), [**RootDomElement**](ToolWindow#rootdomelement), [**ApplyCss**](ToolWindow#applycss), [**GetChildElementById**](ToolWindow#getchildelementbyid), [**GetComputedStyleOfChild**](ToolWindow#getcomputedstyleofchild), [**OnClose**](ToolWindow#onclose).
- [**ToolWindows**](ToolWindows) -- the tool-window factory: [**Add**](ToolWindows#add) creates a new one.
- [**Menus**](Menus) -- the IDE's menus, each a [**Menu**](Menu): [**AddEntry**](Menu#addentry) adds a command, a [**MenuEntry**](MenuEntry) with a [**Click**](MenuEntry#click) event. [**AddCustom**](Menus#addcustom) adds a menu of the addin's own.
- [**ProjectExplorer**](ProjectExplorer) -- the **Project Explorer**: the [**SelectedItemPath**](ProjectExplorer#selecteditempath), and [**AddFileUI**](ProjectExplorer#addfileui) to make a new file.

### Designers

A designer is an editor of the addin's own for a kind of file, shown in a tab like a code file. The Hex Editor, the ICO Designer and the Data Explorer that ship with the IDE are designers.

- [**Designers**](Designers) -- [**Register**](Designers#register) offers a designer for files of an extension.
- [**DesignerFactory**](DesignerFactory) -- implemented by the addin: makes a [**Designer**](Designer) for each tab.
- [**Designer**](Designer) -- implemented by the addin: the IDE calls it as the tab opens, gets the file's bytes, becomes active and closes.
- [**DesignerHost**](DesignerHost) -- the tab, passed to the designer: its DOM, its caption, and [**SetFileData**](DesignerHost#setfiledata), which gives the IDE the file's new bytes.
- [**DesignerToolbox**](DesignerToolbox) and [**DesignerToolboxItem**](DesignerToolboxItem) -- the tools the designer shows in the IDE's TOOLBOX.

### Code editor extensions

What an addin adds to the code editor. [**Integration**](Integration) makes each of them.

- [**SourceCommand**](SourceCommand) -- an action of the addin's that a hover's link or a lens runs, with an [**Execute**](SourceCommand#execute) event.
- [**SourceHoverProvider**](SourceHoverProvider) -- adds text to the box that shows when the mouse rests on code, in its [**Hover**](SourceHoverProvider#hover) event.
- [**SourceCodeLensProvider**](SourceCodeLensProvider) -- adds CodeLens lines above the code, in its [**GetResults**](SourceCodeLensProvider#getresults) event.
- [**AsyncResultResolver**](AsyncResultResolver) -- takes the answer to a request that the IDE waits for: a hover's text, a file's lenses, a datasheet's rows, a tool's result.

### AI

Conversations with the AI models that the user lists in [IDE Options](../../IDE/Customising/IDE-Options#ai-models). [**HostAI**](HostAI) holds them.

- [**HostAIProviders**](HostAIProviders) and [**HostAIProvider**](HostAIProvider) -- the models, each with its name, whether it is the default, and its [**Permissions**](HostAIProviderPermissions).
- [**AIConversation**](AIConversation) -- one conversation: [**Ask**](AIConversation#ask) sends a question, and the reply comes in events; [**RegisterTool**](AIConversation#registertool) gives the model a function of the addin's to call.

### Tool-window DOM and events

The four `Html*` classes are the addin's view into the DOM inside a tool window. All four are declared with `[COMExtensible(True)]` --- see [Dynamic DOM property resolution](#dynamic-dom-property-resolution).

- [**HtmlElement**](HtmlElement) -- one DOM element. [**Properties**](HtmlElement#properties), [**ChildDomElements**](HtmlElement#childdomelements), [**Remove**](HtmlElement#remove), [**AddEventListener**](HtmlElement#addeventlistener).
- [**HtmlElements**](HtmlElements) -- the child-element collection. [**Item**](HtmlElements#item) and [**Add**](HtmlElements#add) --- the latter accepts standard HTML tags **and** the IDE's custom-widget tags `"chartjs"`, `"monaco"`, `"listview"`, `"virtuallistview"`.
- [**HtmlElementProperty**](HtmlElementProperty) -- one settable property in the bag.
- [**HtmlElementProperties**](HtmlElementProperties) -- the dynamic property bag on a DOM element.
- [**HtmlEventProperty**](HtmlEventProperty) -- one read-only value in an event payload.
- [**HtmlEventProperties**](HtmlEventProperties) -- the dynamic event-payload bag passed to every [**AddEventListener**](HtmlElement#addeventlistener) callback, with an [**AsyncResultResolver**](HtmlEventProperties#asyncresultresolver) to answer the [datasheet](Datasheet)'s requests.

### Singletons

- [**DebugConsole**](DebugConsole) -- the DEBUG CONSOLE pane. [**PrintText**](DebugConsole#printtext), [**Clear**](DebugConsole#clear), [**SetFocus**](DebugConsole#setfocus).
- [**KeyboardShortcuts**](KeyboardShortcuts) -- IDE-wide keyboard shortcuts. [**Add**](KeyboardShortcuts#add). The IDE's own commands and their keys are listed in the IDE reference, under [Keyboard Shortcuts](../../../tB/IDE/Reference/Keyboard-Shortcuts).
- [**Themes**](Themes) -- the IDE's active theme. [**ActiveThemeName**](Themes#activethemename), [**ActiveThemeNameGroup**](Themes#activethemenamegroup), and the [colours for addins](Themes#colours-for-addins).

## Dynamic DOM property resolution

The four `Html*` classes that have the `[COMExtensible(True)]` attribute --- [**HtmlElementProperties**](HtmlElementProperties), [**HtmlElementProperty**](HtmlElementProperty), [**HtmlEventProperties**](HtmlEventProperties), [**HtmlEventProperty**](HtmlEventProperty) --- accept **arbitrary property names** that are resolved against the underlying DOM element (or event object) at run time. None of `style`, `innerText`, `chart`, `editor`, `listview`, `value`, `target`, `key`, `index`, …, are declared statically on the interfaces --- they are all resolved dynamically through the COM-extensible `Item(name)` default member.

So:

```tb check_build
With element.ChildDomElements.Add("mySeparator", "h1").Properties
    .style.textAlign = "center"
    .style.color     = "white"
    .innerText       = "Section heading"
End With
```

reads at run time as:

```tb inert=pseudo
.Item("style").Item("textAlign").Value = "center"
.Item("style").Item("color").Value     = "white"
.Item("innerText").Value               = "Section heading"
```

The compiler does not validate the property names; they are forwarded as strings to the IDE's tool-window renderer. The accepted set is **every DOM property of the underlying tag** --- standard HTML attributes, every CSS-style property under `.style.…`, plus any custom-widget-specific properties like `.chart.data.datasets(0).borderWidth` on a `"chartjs"` element or `.editor.setOption(...)` on a `"monaco"` element. The reference does not enumerate them --- defer to MDN for standard DOM property names, to Chart.js for `chartjs` widgets, to Monaco's documentation for `monaco` widgets, and to the matching samples below for the IDE-specific `listview` / `virtuallistview` properties.

## Tool-window DOM tags

[**HtmlElements.Add**](HtmlElements#add) takes a *TagName* string. Standard HTML tags (`"div"`, `"span"`, `"input"`, `"h1"`, `"label"`, `"img"`, …) work as expected; in addition, the IDE provides four custom-widget tags:

- **`"chartjs"`** --- wraps **Chart.js**. The element exposes a `.chart` property whose sub-properties mirror Chart.js's `data` / `options` / `config` namespaces. See [sample 11](../../../Tutorials/Samples/IDE-Addin-Chart).
- **`"monaco"`** --- embeds an instance of the **Monaco editor** (the same editor the IDE itself uses for code panes). The element exposes an `.editor` property with `setOption`, `setValue`, `getValue`, and `AddEventListener` (note: event listeners attach to `.editor`, not to the DOM element). See [sample 12](../../../Tutorials/Samples/IDE-Addin-Monaco).
- **`"listview"`** --- the IDE's built-in listview widget. The element exposes a `.listview` property with `addItem`, `removeItem`, `getItem`, `setShowScrollbarV` / `setShowScrollbarH`, and the events `onClickItem` / `onDblClickItem`. See [sample 13](../../../Tutorials/Samples/IDE-Addin-ListView).
- **`"virtuallistview"`** --- a virtual variant of the listview suitable for huge data sets (millions of rows). The element exposes the same `.listview` property plus `setItemCount` and the asynchronous `onAsyncGetItemHTML` event (the listener responds via `eventInfo.setAsyncResult("<html>")`); call `.listview.notifyChangedItem(idx)` to invalidate the internal cache for one row when its underlying data changes. See [sample 14](../../../Tutorials/Samples/IDE-Addin-VirtualListView).
- **`"monacoDiff"`** --- two Monaco editors side by side that show the differences between two texts, read-only. The element exposes an `.editor` property with `setOriginalValue`, `setModifiedValue` and `setLanguage`. See [sample 26](../../../Tutorials/Samples/Diff-Compare-Addin).
- **`"datasheet"`** --- a grid of rows and columns that asks the addin for its data a block of rows at a time, for any number of rows. It has a page of its own: [Datasheet](Datasheet). See [sample 27](../../../Tutorials/Samples/Data-Explorer-Addin).

The full per-widget properties and methods are documented by each widget's home project; this package wraps them through the same `[COMExtensible(True)]` mechanism described above.

## Where the samples live

The addin samples, 10 to 16 and 24 to 27, ship in the IDE's samples, and their sources are also in the [twinbasic/samples repository](https://github.com/twinbasic/samples). They are the canonical reference for "how to use the package end-to-end" and are referenced throughout the per-class pages.

| Sample | Project | What it teaches |
|--------|---------|-----------------|
| [10](../../../Tutorials/Samples/IDE-Addin) | `WaynesWorldAddInTest1` | The kitchen-sink tour --- toolbar setup, a single big tool window populated with 22 styled `div`-buttons that each exercise a different `Host.*` capability. Start here. |
| [11](../../../Tutorials/Samples/IDE-Addin-Chart) | `WaynesWorldCPUMonitorTest1` | [**AddinTimer**](AddinTimer) + a `"chartjs"` custom-widget tool window powering a live line chart. |
| [12](../../../Tutorials/Samples/IDE-Addin-Monaco) | `WaynesWorldMonacoEditorTest1` | A `"monaco"` custom-widget tool window: an in-window Monaco editor with `setValue` / `getValue` and a content-change listener. |
| [13](../../../Tutorials/Samples/IDE-Addin-ListView) | `WaynesListViewAddIn` | A `"listview"` custom-widget tool window with `ApplyCss`, double-click-to-remove behaviour, and inline-HTML `raiseEvent()` for custom event names. |
| [14](../../../Tutorials/Samples/IDE-Addin-VirtualListView) | `WaynesVirtualListViewAddIn` | A `"virtuallistview"` with 5,000,000 rows backed by `onAsyncGetItemHTML` / `setAsyncResult` / `notifyChangedItem`. |
| [15](../../../Tutorials/Samples/IDE-Addin-GlobalSearch) | `tbGlobalSearchAddIn1` | An earlier version of the [Global Search](../../IDE/AddIns/GlobalSearch) add-in that ships with the IDE: virtual-FS traversal (**For Each** over [**Folder**](Folder)), text reading with comment-stripping ([**File.ReadText**](File#readtext)), editor navigation ([**Editors.Open**](Editors#open)), persistent options via `GetSetting` / `SaveSetting`. |
| [16](../../../Tutorials/Samples/IDE-Addin-TODO-Widgets) | `WaynesWorldTodoManager` | TODO notes as inline widgets in the code editor ([**CodeEditor.AddMonacoWidget**](CodeEditor#addmonacowidget)), each at a line, made again when the active editor changes ([**Host.OnChangedActiveEditor**](Host#onchangedactiveeditor)), listed in a `"listview"` tool window, and kept in the project with [**Project.SaveMetaData**](Project#savemetadata) / [**LoadMetaData**](Project#loadmetadata). |
| [24](../../../Tutorials/Samples/Hex-Editor-Addin) | `tbHexEditorAddin` | The [Hex Editor](../../IDE/AddIns/HexEditor) that ships with the IDE: a [designer](Designers) registered for every file and the default for `.bin` and `.dat`, which edits the bytes and gives them back with [**DesignerHost.SetFileData**](DesignerHost#setfiledata). |
| [25](../../../Tutorials/Samples/ICO-Editor-Addin) | `tbIcoDesignerAddIn` | The [ICO Designer](../../IDE/AddIns/IcoEditor) that ships with the IDE: a designer with its tools in the TOOLBOX ([**DesignerToolbox**](DesignerToolbox)), and an [**AddinTimer**](AddinTimer) that repeats a held button. |
| [26](../../../Tutorials/Samples/Diff-Compare-Addin) | `tbDiffCompareAddin` | [Diff Compare](../../IDE/AddIns/DiffCompare): commands in the Project Explorer's menu ([**Menus**](Menus)) whose [**BeforeShow**](MenuEntry#beforeshow) hides them for a folder, a designer opened without a file through [**Editors.Open**](Editors#open), and the `"monacoDiff"` tag. |
| [27](../../../Tutorials/Samples/Data-Explorer-Addin) | `tbDataExplorerAddin` | The [Data Explorer](../../IDE/AddIns/DataExplorer): an entry in the Project Explorer's **Add** menu that makes a file with [**ProjectExplorer.AddFileUI**](ProjectExplorer#addfileui), and a [datasheet](Datasheet) whose rows come from worker threads through [**AsyncResultResolver**](HtmlEventProperties#asyncresultresolver). |
