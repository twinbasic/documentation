---
title: "Sample 26: twinBASIC IDE Addin (Designer Diff Compare)"
parent: Samples
grand_parent: Tutorials
nav_order: 29
permalink: /Tutorials/Samples/Diff-Compare-Addin
---

# Sample 26: twinBASIC IDE Addin (Designer Diff Compare)
{: .no_toc }

Sample 26 is the project of the [Diff Compare](../../tB/IDE/AddIns/DiffCompare) add-in that ships with the IDE: commands in the **Project Explorer**'s right-click menu that compare two files side by side, in one IDE or across two. Its designer is not tied to a file type. A menu command opens it, with the two texts already in hand. The sample teaches how an add-in adds commands to an IDE menu and changes them as the menu opens, how it opens a designer for no file, how a page shows the IDE's own difference viewer, and how two IDE processes pass a text to each other through a named pipe.

![The tab Prices2025.twin ↔ Prices2026.twin. On the left, under ORIGINAL Prices2025.twin, the lines that differ are marked in red: the module's name, the delivery constant and the prices of two items. On the right, under MODIFIED Prices2026.twin, the same lines are marked in green, with the changed characters brighter, and the line Case "Spring, heavy": Return 1.6 is added, with a hatched gap opposite it on the left.](../../IDE/AddIns/Images/DiffCompare.png){:width="878" height="556"}

The sample's folder is [Sample 26. twinBASIC IDE Addin (Designer Diff Compare)](https://github.com/twinbasic/samples/tree/main/Sample%2026.%20%20%20%20twinBASIC%20IDE%20Addin%20%28Designer%20Diff%20Compare%29) in the samples repository. In the IDE, open it from **New / Open Project** > **Samples** ([Samples](../../tB/IDE/Starting/Samples)).

- TOC
{:toc}

## What it needs and how it loads

The project is a Standard DLL, `tbDiffCompareAddin`, that references the [**tbIDE**](../../tB/Packages/tbIDE/) package and the VB package, and needs BETA 1045 or later. Its files:

- `Main.twin` --- the entry point, as in [Sample 24](Hex-Editor-Addin#the-entry-point).
- `DiffCompareAddin.twin` --- the add-in object: the menu entries and what they do.
- `DiffCompareDesigner.twin` --- the designer, which shows the two texts.
- `DiffComparePipeServer.twin` and `DiffCompareIPC.twin` --- the named pipe that carries a text from one IDE to another.
- `DiffCompareSvgIcons.twin` --- the icons of the menu entries.

An add-in is not a program, so **Start** has nothing to run. A build writes the DLL into `%APPDATA%\twinBASIC\addins\win32` or `win64`, and the IDE loads it at its next start or compiler restart. The IDE already ships the add-in. [Add Ins](../../tB/IDE/AddIns/#installing-an-add-in) describes the folders, and the [Diff Compare](../../tB/IDE/AddIns/DiffCompare) page says how a user compares two files.

To see the second half of the sample, which compares across two IDEs, start two IDEs on the same Windows account.

## Adding commands to a menu

The IDE's menus are properties of [**Host.Menus**](../../tB/Packages/tbIDE/Menus). Each returns a [**Menu**](../../tB/Packages/tbIDE/Menu), and [**AddEntry**](../../tB/Packages/tbIDE/Menu#addentry) adds a command and returns it as a [**MenuEntry**](../../tB/Packages/tbIDE/MenuEntry). The add-in keeps each entry in a `WithEvents` variable, so that it receives the entry's events, and makes them when it is created:

```tb inert=excerpt
Public WithEvents MenuCompareSplitter As MenuEntry
Public WithEvents MenuSelectForCompare As MenuEntry
Public WithEvents MenuCompareWithSelected As MenuEntry
Public WithEvents MenuCompareWith As MenuEntry

Public Sub New(ByVal IDE As Host)
    Set Host = IDE

    Set MenuCompareSplitter = Host.Menus.ProjectExplorerFileViewContextMenu.AddEntry()    ' adds a splitter
    MenuCompareSplitter.BeforeShowEvents = True

    Set MenuSelectForCompare = Host.Menus.ProjectExplorerFileViewContextMenu.AddEntry( _
        "Select for compare", SelectIconSvg())
    MenuSelectForCompare.BeforeShowEvents = True
    ' ...
End Sub
```

An **AddEntry** with no caption adds a separator line, which the sample uses to set its commands apart from the IDE's own. The second argument is the icon, as the text of an SVG picture. [**ProjectExplorerFileViewContextMenu**](../../tB/Packages/tbIDE/Menus#menus-that-open-from-a-panel) is the menu that opens on a right-click in the **Project Explorer**'s view of files.

### Hiding a command that does not apply

The commands are about files, not folders, and one menu serves both. The sample leaves the entries in place and switches them in [**BeforeShow**](../../tB/Packages/tbIDE/MenuEntry#beforeshow), which the entry raises each time its menu opens, once its [**BeforeShowEvents**](../../tB/Packages/tbIDE/MenuEntry#beforeshowevents) is **True**:

```tb inert=excerpt
Private Function IsSelectionAFile() As Boolean
    On Error GoTo IsNotAFile
    Dim selected = Host.FileSystem.ResolvePath(Host.ProjectExplorer.SelectedItemPath)
    Return (selected.Type <> Folder)
IsNotAFile:
    Return False
End Function

Private Sub MenuSelectForCompare_BeforeShow()
    MenuSelectForCompare.Visible = IsSelectionAFile()
End Sub
```

[**ProjectExplorer.SelectedItemPath**](../../tB/Packages/tbIDE/ProjectExplorer#selecteditempath) is the item that was right-clicked, in the form that [**FileSystem.ResolvePath**](../../tB/Packages/tbIDE/FileSystem#resolvepath) takes. The result is a [**FileSystemItem**](../../tB/Packages/tbIDE/FileSystemItem), whose `Type` tells a folder from a file. The error handler turns a failed lookup, such as nothing selected, into **False**.

**BeforeShowEvents** costs something: the menu waits for each handler before it opens. The reference says to leave it **False** for an entry that does not change, and the sample sets it only on the entries that do.

*Compare with selected* has one more rule, which makes it follow state of the add-in. It shows only after a file has been chosen with *Select for compare*:

```tb inert=excerpt
Private Sub MenuCompareWithSelected_BeforeShow()
    If Len(CompareSelectedPath) = 0 Then
        MenuCompareWithSelected.Visible = False
        Return
    End If
    MenuCompareWithSelected.Visible = IsSelectionAFile()
End Sub
```

### A submenu of ten fixed entries

*Compare With* lists the files that other IDEs offer. Its entries change from one opening to the next, and the sample makes them as ten slots at the start, and shows or hides them:

```tb inert=excerpt
Set MenuCompareWith = Host.Menus.ProjectExplorerFileViewContextMenu.AddEntry( _
    "Compare With", CompareIconSvg())
Set CompareSlot0 = MenuCompareWith.Children.AddEntry("{none}", CompareIconSvg())
Set CompareSlot1 = MenuCompareWith.Children.AddEntry("{none}", CompareIconSvg())
' ... up to CompareSlot9
MenuCompareWith.BeforeShowEvents = True

CompareSlot0.BeforeShowEvents = True
CompareSlot0.Visible = True
For i = 1 To 9
    Slot(i).Visible = False
Next
```

[**MenuEntry.Children**](../../tB/Packages/tbIDE/MenuEntry#children) is the entry's submenu, and an entry that has children becomes a submenu: it raises no **Click**. The first slot's `BeforeShow` does the work, and only the first one does:

```tb inert=excerpt
Private Sub CompareSlot0_BeforeShow()
    RefreshRemoteSlots
End Sub
```

`RefreshRemoteSlots` looks for offered files, sets the caption of each slot to the label of a file, and hides the slots it does not need. With no file offered it shows the first slot as `{none}`. A comment says *Fixed slots: no additions/removals inside BeforeShow*. The limit of ten is a result of the design, and the Diff Compare page tells users the same: *up to ten of them*.

Each slot has a handler of one line:

```tb inert=excerpt
Private Sub CompareSlot0_Click(): ClickRemoteSlot 0: End Sub
Private Sub CompareSlot1_Click(): ClickRemoteSlot 1: End Sub
```

Ten variables and ten handlers are a cost of `WithEvents`: a variable can hold one object, so a menu of any length needs a variable for each entry. The code keeps the index in the name and calls a common routine.

## Opening a designer for no file

The other three samples register a designer for an extension, and the IDE makes it when a file opens. This one registers nothing. It opens a designer itself, with [**Editors.Open**](../../tB/Packages/tbIDE/Editors#open) and no path:

```tb inert=excerpt
Host.ActiveEditors.Open("", Designer:=New DiffCompareDesigner( _
    Me, CompareSelectedPath, localPath))
```

The IDE opens a tab with no file, and calls the designer's [**OnAttached**](../../tB/Packages/tbIDE/Designer#onattached) and [**OnActivated**](../../tB/Packages/tbIDE/Designer#onactivated), and never [**OnFileDataChanged**](../../tB/Packages/tbIDE/Designer#onfiledatachanged). The designer receives what it shows through its constructor, from the object that makes it:

```tb
Public Sub New(ByVal Addin As DiffCompareAddIn, ByVal OriginalPath As String, _
        ByVal ModifiedPath As String, Optional ByVal RemoteOriginalText As String = "", _
        Optional ByVal OriginalIsRemote As Boolean = False, _
        Optional ByVal RemoteProcessId As Long = 0, _
        Optional ByVal RemoteProjectName As String = "")
```

It reads the two files as the constructor runs: for a file of the project, with [**FileSystem.ResolvePath**](../../tB/Packages/tbIDE/FileSystem#resolvepath) and the [**Text**](../../tB/Packages/tbIDE/File#text) of the [**File**](../../tB/Packages/tbIDE/File) it returns. The comparison shows the text as it is when the user chooses the command. An error is raised with `Err.Raise`, which stops the tab from opening, and the add-in's handler reports it with [**Host.ShowMessageBox**](../../tB/Packages/tbIDE/Host#showmessagebox).

A designer with no file has an empty [**GetURI**](../../tB/Packages/tbIDE/DesignerHost#geturi) and a tab named *(unnamed)*, so it names the tab. The sample sets three properties of the [**DesignerHost**](../../tB/Packages/tbIDE/DesignerHost) in `OnAttached`:

```tb inert=excerpt
DesignerHostSite.Caption = originalName & " ↔ " & modifiedName
DesignerHostSite.Tooltip = "Compare files" & vbCrLf & _
    "Original: " & originalDetail & vbCrLf & "Modified: " & modifiedDetail
DesignerHostSite.IconData = DiffIconSvg()
```

The **Caption** is the tab's text, the **Tooltip** shows when the pointer rests on the tab, and the **IconData** is the SVG icon of the tab. The comparison does not come back after a restart of the compiler: the add-in is loaded again, and nothing remakes the tab.

The other six methods of the **Designer** interface are empty, because a comparison has nothing to save and nothing to release. They are still declared, since a class that implements an interface has to declare all its members.

## The page: a difference viewer

The page is a header and one element, which the IDE's code editor already knows how to draw:

```tb inert=excerpt
Set monacoDivElement = .ChildDomElements.Add("DiffCompareMonaco", "monacoDiff")
With monacoDivElement.Properties
    With .style
        .flex = "1 1 auto"
        .width = "100%"
        .overflow = "hidden"
    End With
    .editor.setOriginalValue(mOriginalData)
    .editor.setModifiedValue(mModifiedData)
End With
```

`"monacoDiff"` is one of the [custom-widget tags](../../tB/Packages/tbIDE/#tool-window-dom-tags) that [**HtmlElements.Add**](../../tB/Packages/tbIDE/HtmlElements#add) accepts: the side-by-side difference view of Monaco, the editor inside the IDE. [Sample 12](IDE-Addin-Monaco) uses the same editor in a tool window. Its `editor` property reaches the Monaco object, and `setOriginalValue` and `setModifiedValue` give it the two texts. The element does the rest, marking the lines and the characters that differ. Which member names the editor has is Monaco's matter, and the [Dynamic DOM property resolution](../../tB/Packages/tbIDE/#dynamic-dom-property-resolution) section says how the names are resolved as the code runs.

The layout is set through the `style` properties of the root element: it is a column, 100 percent wide and high, with a header of fixed height above the viewer. The header's colours are in a style sheet given to [**ApplyCss**](../../tB/Packages/tbIDE/DesignerHost#applycss), written with the theme's variables, so the header follows the IDE's light and dark themes:

```tb inert=excerpt
DesignerHostSite.ApplyCss _
    "#DiffCompareHeader{" & _
        "background:var(--themeAddinPanelBackColor,#252f42);" & _
        "color:var(--themeAddinForeColor,#e8eefb);" & _
        "border-bottom:1px solid var(--themeAddinBorderColor,#364257);" & _
    "}"
```

## Comparing across two IDEs

*Select for compare* does more than remember the file's path. It offers the file's text to every other IDE of the user, and *Compare With* in the other IDE collects it. The two processes need a channel, and the sample builds one from a *named pipe*: a Windows object that one process creates under a name and another opens by the name, and through which they exchange bytes.

### Offering a file

```tb inert=excerpt
Dim replacement As DiffComparePipeServer = New DiffComparePipeServer
replacement.Publish selectedPath, snapshot, Host.CurrentProject.Name
Dim previous As DiffComparePipeServer = mServer
Set mServer = replacement
If Not previous Is Nothing Then previous.StopServer
CompareSelectedPath = selectedPath
PipeTimer.Enabled = True
```

The text is read first, `file.Text`, in the handler, since the comment says *On the IDE UI thread: no off-thread Host.FileSystem access*. `Publish` builds a packet from the path, the project's name and the text, and gives the pipe a name that carries the information a client needs to find it:

```tb inert=excerpt
Return DC_PIPE_PREFIX & CStr(pid) & "_" & selectionId & "_" & _
    DCSafePipePart(projectName, 70) & "~" & _
    DCSafePipePart(DCBasename(path), 80)
```

The name is `TB_DIFF_V2_`, the process number of the IDE, a selection id made from a new GUID, the project and the file's name. Another IDE learns what is offered from the pipes' names alone, without opening them. The sample replaces the old server only after the new one exists, with the comment *A failed replacement must preserve the previous comparison*.

### Finding what is offered

`DCDiscover` lists the pipes of the machine whose names start with the prefix, with the API function `FindFirstFile` on the path `\\.\pipe\TB_DIFF_V2_*`, and takes the name apart. It skips the IDE's own process, and stops at ten:

```tb
Dim spec As String = DCPipePath(prefix & "*")
Dim h As LongPtr = DCFindFirstFile(StrPtr(spec), fd)
' ...
If found < DC_MAX_SLOTS And DCParseLeaf(leaf, pid, projectName, fileName, token) Then
    If pid <> ownPid Then
        leaves(found) = leaf
        labels(found) = DCProcessLabel(pid, projectName, fileName)
```

The label that a slot shows, `[PROCESS 1234] project file`, is made from the name. [Sample 22](Windows-Service-Complex#finding-and-talking-to-a-pipe) finds its pipes the same way, with [**NamedPipeClientManager.FindNamedPipes**](../../tB/Packages/WinNamedPipesLib/NamedPipeClientManager#findnamedpipes).

### Serving and fetching

The server side is a state machine that moves one step each time the add-in's timer fires: waiting for a client, writing the packet, waiting for the client's one-byte acknowledgement. The timer is an [**AddinTimer**](../../tB/Packages/tbIDE/AddinTimer), 50 milliseconds, and its event calls `mServer.Pump`:

```tb inert=excerpt
Set PipeTimer = New AddinTimer
PipeTimer.Interval = 50
PipeTimer.Enabled = False

Private Sub PipeTimer_Timer()
    mServer.Pump
End Sub
```

The pipe is opened for *overlapped* I/O, so a call to read or write starts the operation and returns, and `Pump` asks whether it has finished, with `GetOverlappedResult`. Nothing blocks the IDE. The header of the file states the rule that goes with it: *Only the IDE/UI thread invokes these helpers. All overlapped buffers remain alive until GetOverlappedResult has confirmed completion or cancellation.* A buffer that the system is still writing into must never be released.

The client side, `DCReadRemote`, opens the pipe, reads a four-byte signature and the lengths, checks each against a limit, reads the three parts, and sends an acknowledgement. Each read has a deadline, two seconds for a client and five for a server that is serving, so a stalled peer does not hold an IDE.

### Security

The pipe is open to other processes, so the sample restricts it, in three ways, all in the code:

- **The pipe's permissions** name two accounts. `DCPrivatePipeSecurity` reads the SID of the current user and builds the descriptor `D:P(A;;GA;;;<user>)(A;;GA;;;SY)`, which grants full access to that user and to the system, and to no one else. The comment says to fail closed: when the descriptor cannot be made, the pipe is not created, and it never falls back to the default permissions of Windows.
- **Remote clients are refused**, with the flag `PIPE_REJECT_REMOTE_CLIENTS` in `CreateNamedPipe`.
- **The client checks the server.** After it connects, it asks Windows for the server's process number, with `GetNamedPipeServerProcessId`, and compares it with the number in the pipe's name. A process that created a pipe with a forged name does not pass.

Packet sizes are limited, to 16 777 216 bytes of text, which is the 8 388 608 characters that the Diff Compare page names.

## Where the sample takes shortcuts

- **Ten slots.** The submenu cannot show an eleventh offer, and the sample's design chose that limit.
- **Raw Windows calls for the pipe.** The packages [**WinNamedPipesLib**](../../tB/Packages/WinNamedPipesLib/) offer a pipe server and client with events. The sample calls the API directly, and checks every return value itself, for an add-in that must not block the IDE's thread. A project that does not have that need starts from the package.
- **The timer never stops.** Once something has been offered, `PipeTimer` runs every 50 milliseconds for the rest of the IDE's life, whether a client waits or not. The class's `Class_Terminate` turns it off and stops the server, but the IDE ends an add-in's process by force when the compiler restarts, so `Class_Terminate` does not run then.
- **The designer's six empty methods,** which the interface requires.

## Where to go next

- [Diff Compare](../../tB/IDE/AddIns/DiffCompare) --- the add-in as a user sees it.
- [**Menus**](../../tB/Packages/tbIDE/Menus), [**Menu**](../../tB/Packages/tbIDE/Menu) and [**MenuEntry**](../../tB/Packages/tbIDE/MenuEntry) --- the menu API, with the other menus an add-in can extend.
- [**Editors.Open**](../../tB/Packages/tbIDE/Editors#open) --- opening a designer for no file.
- [Sample 24: Hex Editor](Hex-Editor-Addin) --- how a designer is registered for a file type.
- [Sample 27: Data Explorer](Data-Explorer-Addin) --- an entry in the **Project Explorer**'s **Add** menu that makes a file.
- [Sample 15: GlobalSearch](IDE-Addin-GlobalSearch) --- the project of an earlier version of another add-in that ships with the IDE.
