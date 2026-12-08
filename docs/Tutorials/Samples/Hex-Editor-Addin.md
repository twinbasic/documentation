---
title: "Sample 24: twinBASIC IDE Addin (Designer Hex Editor)"
parent: Samples
grand_parent: Tutorials
nav_order: 27
permalink: /Tutorials/Samples/Hex-Editor-Addin
---

# Sample 24: twinBASIC IDE Addin (Designer Hex Editor)
{: .no_toc }

Sample 24 is the project of the [Hex Editor](../../tB/IDE/AddIns/HexEditor) that ships with the IDE: an editor for the bytes of a file, in a tab of its own. It is the plainest of the add-ins that supply a *designer*, an editor of the add-in's own for a kind of file. The sample teaches how a designer is registered for file types, how the IDE hands it a file's bytes and takes the changed bytes back, how its page is built from HTML elements, and how a view of a large file can draw only the rows on screen.

![The Hex Editor tab for Header.bin, marked as changed. The toolbar holds Undo, Redo, Overwrite, 16 B/row, Byte and Tools. Under the column headings 00 to 0F and ASCII are eleven rows of 16 bytes. The byte at 08 has been changed to 04 and is highlighted, and the 26 bytes from offset 10 spell Widget, small in UTF-16, selected in both columns. The footer shows the offset 0000002A and the status line: Selected 26, Size 176 B, 16 B/row, Byte, HEX / OVR, Undo 1 Redo 0, Edited byte at 00000008h.](../../IDE/AddIns/Images/HexEditor.png){:width="878" height="556"}

The sample's folder is [Sample 24. twinBASIC IDE Addin (Designer Hex Editor)](https://github.com/twinbasic/samples/tree/main/Sample%2024.%20%20%20%20twinBASIC%20IDE%20Addin%20%28Designer%20Hex%20Editor%29) in the samples repository. In the IDE, open it from **New / Open Project** > **Samples** ([Samples](../../tB/IDE/Starting/Samples)).

- TOC
{:toc}

## What it needs and how it loads

The project is a Standard DLL, `tbHexEditorAddin`. It references the [**tbIDE**](../../tB/Packages/tbIDE/) package, which declares the types an add-in uses, and the VB package. It needs an IDE of BETA 1045 or later, the first with designers. Its sources are:

- `Main.twin` --- the entry point.
- `HexEditorAddin.twin` --- the add-in object, which registers the designer.
- `HexEditorFactory.twin` --- makes a designer for each tab.
- `HexEditorDesigner.twin` --- the editor itself, by far the largest file.
- `HexEditorBuffer.twin` and `HexEditorHistoryAction.twin` --- the bytes and the undo history.
- `HexEditorSvgIcons.twin` --- the icons.

An add-in is not a program, so **Start** has nothing to run. The project's build path is `${AppData}\twinBASIC\addins\${Architecture}\${ProjectName}.${FileExtension}`: a build writes the DLL into the `addins\win32` or `addins\win64` folder under `%APPDATA%\twinBASIC`, for every IDE that user starts, and the IDE loads it when it starts or when the compiler restarts. [Add Ins](../../tB/IDE/AddIns/#installing-an-add-in) describes the folders. The IDE already ships the Hex Editor, so there is nothing to build to use it; the project is there to read, or to change and build as a copy of your own.

When the add-in is loaded, the **Add-Ins** menu lists it as *Hex Editor*, the name that the add-in object returns.

## The entry point

Every add-in exports one function, `tbCreateCompilerAddin`, and the IDE calls it with a [**Host**](../../tB/Packages/tbIDE/Host) object, the root of the whole API. `Main.twin` is the same in all four designer samples:

```tb inert=excerpt
Module Main
    [DllExport]
    Public Function tbCreateCompilerAddin(ByVal Host As Host) As AddIn
        Dim tbHostRevision = CLng(Split(Host.CompilerVersion, ".")(2))
        If tbHostRevision <= 1044 Then
            ' the host doesn't support any of the features we need, so don't bother trying to use it...
            Return New UnsupportedHostAddin()
        End If

        Return New HexEditorAddin(Host)
    End Function
End Module
```

[**DllExport**](../../tB/Core/Attributes#dllexport) makes the function visible to the IDE. [**Host.CompilerVersion**](../../tB/Packages/tbIDE/Host#compilerversion) is a text such as `0.15.1052`, and its third number is the BETA. A designer needs BETA 1045, so an older IDE gets an [**UnsupportedHostAddin**](../../tB/Packages/tbIDE/UnsupportedHostAddin): an add-in that does nothing, and loads without a message. Returning **Nothing** instead would make the IDE report that the add-in failed to load.

## The add-in object and the registration

The object the entry point returns implements [**AddIn**](../../tB/Packages/tbIDE/AddIn), which has one member, the name. It keeps the host in a `WithEvents` variable, so that it receives the IDE's events:

```tb
[COMCreatable(False)]
Class HexEditorAddin
    Implements AddIn

    Public WithEvents Host As Host

    Public Sub New(ByVal IDE As Host)
        Set Me.Host = IDE
    End Sub

    Private Property Get AddIn_Name() As String
        Return "Hex Editor"
    End Property
```

The registration waits for [**OnProjectLoaded**](../../tB/Packages/tbIDE/Host#onprojectloaded), the first moment the IDE accepts such calls:

```tb inert=excerpt
Private Sub Host_OnProjectLoaded()
    ' NOTE: setting IsDefault:=False means that a right-click 'Open with > Hex Editor' is required to launch it
    Host.Designers.Register "Hex Editor", ".*", New HexEditorFactory(Me), IsDefault:=False, IconData:=HexFileTypeSvg()
    Host.Designers.Register "Hex Editor", ".bin", New HexEditorFactory(Me), IsDefault:=True, IconData:=HexFileTypeSvg()
    Host.Designers.Register "Hex Editor", ".dat", New HexEditorFactory(Me), IsDefault:=True, IconData:=HexFileTypeSvg()
End Sub
```

[**Designers.Register**](../../tB/Packages/tbIDE/Designers#register) takes the designer's name, an extension, a factory object, and two options. The three calls show how a designer reaches files:

- A `*` in the extension matches any text, so `".*"` offers the designer for every file, in the **Open with** submenu of the **Project Explorer**. With *IsDefault* **False**, a double-click does not use it.
- `".bin"` and `".dat"` set *IsDefault* to **True**, so a double-click on such a file opens the Hex Editor. A file that the IDE has an editor for, such as a `.twin` file, opens in that editor whichever designer is the default.
- *IconData* is the text of an SVG picture, which has to start with `<svg`. The submenu shows it, and so do the file's row in the **Project Explorer** and its tab, for the default designer.

The registration is repeated every time the compiler restarts, because the add-in is loaded again.

## The factory

The IDE does not create the designer. It asks the factory that was registered, and it asks once for each tab, so that two open files have two designers. A factory implements [**DesignerFactory**](../../tB/Packages/tbIDE/DesignerFactory), which has one method:

```tb inert=excerpt
[COMCreatable(False)]
Class HexEditorFactory
    Implements DesignerFactory

    Private Addin As HexEditorAddin

    Public Sub New(ByVal Addin As HexEditorAddin)
        Set Addin = Addin
    End Sub

    Private Function DesignerFactory_CreateDesigner() As Designer
        Return New HexEditorDesigner(Addin)
    End Function
End Class
```

The designer is given the add-in object so that it can reach the host: it prints to the DEBUG CONSOLE and shows message boxes through it.

### A slip in the constructor

In `New`, the parameter and the field have the same name, `Addin`. Inside the procedure the name means the parameter, so `Set Addin = Addin` assigns the parameter to itself, and the field stays **Nothing**. A probe of a class with a field and a constructor parameter of one name, run on BETA 1052, confirms it: after `Set Addin = Addin` the field is **Nothing**, and after `Set Me.Addin = Addin` it is set. The designer therefore receives **Nothing** from this factory.

The designer reads its `Addin` field in two places only. `Trace` prints to the DEBUG CONSOLE through `Addin.Host`, under `On Error Resume Next`, so its debug lines never appear and nothing reports why. `InvalidSearchMessage` shows a message box through `Addin.Host.ShowMessageBox`, after it has set the status line, and that procedure has no error handler, so the message box does not appear for an invalid Find or Replace text. Opening, editing, scrolling and saving never read the field, which is why the add-in works as shipped. The other designer samples write `Set Me.Addin = Addin`, which is the correct form:

```tb inert=excerpt
Public Sub New(ByVal Addin As HexEditorAddin)
    Set Me.Addin = Addin
End Sub
```

Give a parameter a name that differs from the field's, or qualify the field with `Me`.

## The designer and its calls

The designer implements [**Designer**](../../tB/Packages/tbIDE/Designer). Every method is the IDE telling the designer something, and none returns a value. [Designer](../../tB/Packages/tbIDE/Designer#the-order-of-the-calls) has the order in which they come. The sample's use of each:

```tb inert=excerpt
Private Sub Designer_OnAttached(ByVal DesignerHost As DesignerHost)
    Trace "Designer_OnAttached"
    Set DesignerHostSite = DesignerHost
    BuildUI
End Sub
```

[**OnAttached**](../../tB/Packages/tbIDE/Designer#onattached) comes first. The [**DesignerHost**](../../tB/Packages/tbIDE/DesignerHost) it passes is the tab: the designer keeps it, and builds its page.

[**OnFileDataChanged**](../../tB/Packages/tbIDE/Designer#onfiledatachanged) delivers the file's bytes:

```tb inert=excerpt
Private Sub Designer_OnFileDataChanged(ByRef byteData() As Byte)
    If mPushing Then Exit Sub
    ' ...
    mBuffer.Load byteData
    mReady = True
    mCursor = 0: mAnchor = 0: mSelStart = 0: mSelEnd = 0
    ' ...
    RefreshViewport True
End Sub
```

The designer is ready for its page only at this point, so the sample keeps `mReady` and checks it before it draws or edits. [**OnActivated**](../../tB/Packages/tbIDE/Designer#onactivated) comes before the first **OnFileDataChanged**, which is why `Designer_OnActivated` tests `mReady`.

[**OnSaveCompleted**](../../tB/Packages/tbIDE/Designer#onsavecompleted) says that the IDE has the bytes as the file's saved contents, and the designer uses it to mark the new baseline for its change highlights, described below. [**OnClosed**](../../tB/Packages/tbIDE/Designer#onclosed) is the last call. The sample sets every `HtmlElement` variable to **Nothing** there, so the designer holds no element after its tab has gone:

```tb inert=excerpt
Private Sub Designer_OnClosed()
    mBuilt = False
    mSelecting = False
    Set mRoot = Nothing
    Set mScroll = Nothing
    Set mRows = Nothing
    ' ...
End Sub
```

The designer also keeps an empty `Designer_OnContentEdited(ByVal value As String)`. The **Designer** interface has no such member, so the IDE never calls it. It is a leftover, and a new designer does not need it.

The class has a `Designer_OnActivated` that clears the TOOLBOX, with a comment that the editor needs no tools of its own:

```tb inert=excerpt
On Error Resume Next
DesignerHostSite.Toolbox.Clear
On Error GoTo 0
```

The TOOLBOX shows a designer's items only while its tab is active, and this designer has none. [Sample 25](ICO-Editor-Addin) fills it.

## The page is HTML

The designer's page is a tree of HTML elements, made through the host's [**RootDomElement**](../../tB/Packages/tbIDE/DesignerHost#rootdomelement), the same API that builds a tool window, as in [Sample 10](IDE-Addin). The page is a *shadow root* of its own: the IDE's style sheets do not reach it, so the designer brings its own with [**ApplyCss**](../../tB/Packages/tbIDE/DesignerHost#applycss), and it builds its elements with [**ChildDomElements.Add**](../../tB/Packages/tbIDE/HtmlElements#add), which takes an id and a tag name.

```tb inert=excerpt
DesignerHostSite.ApplyCss css

With DesignerHostSite.RootDomElement
    Set root = .ChildDomElements.Add("hex-root", "div")
End With
With root
    .AddEventListener "mousedown", AddressOf RootMouseDown
    .AddEventListener "keydown", AddressOf EditorKeyDown
    Set header = .ChildDomElements.Add("hex-toolbar", "div")
    Set head = .ChildDomElements.Add("hex-column-head", "div")
    ' ...
End With
```

The style sheet uses the theme's colours as CSS variables, with a fallback value for each, such as `var(--themeAddinPanelBackColor,#292e3c)`. They follow the IDE's theme without any code, as [Themes](../../tB/Packages/tbIDE/Themes#colours-for-addins) describes.

[**AddEventListener**](../../tB/Packages/tbIDE/HtmlElement#addeventlistener) takes the name of a DOM event and a callback, written `AddressOf` followed by a procedure that takes one [**HtmlEventProperties**](../../tB/Packages/tbIDE/HtmlEventProperties):

```tb check_build
Private Sub RootMouseDown(ByVal e As HtmlEventProperties)
    Dim id As String
    id = ""
    On Error Resume Next
    id = CStr(e.target.id)
    Err.Clear
    On Error GoTo 0
    ' ...
End Sub
```

The event object has the members of the browser's own event, such as `key`, `shiftKey` and `target`, and the names are resolved when the code runs, not when it compiles. A name the event lacks raises an error, and that is why the sample reads them under `On Error Resume Next`. [Dynamic DOM property resolution](../../tB/Packages/tbIDE/#dynamic-dom-property-resolution) explains it.

### One listener, many bytes

A file of 100 000 bytes has 100 000 cells, and the sample does not attach a listener to each. It listens once, on the root, and reads which cell the pointer was over from the event's target. Each cell is a `span` with an id that carries its offset, such as `hex-byte-1234` or `ascii-byte-1234`:

```tb inert=excerpt
Private Function TargetOffset(ByVal info As HtmlEventProperties, _
        ByRef byteOffset As Long, ByRef onAsciiSide As Boolean) As Boolean
    id = CStr(info.target.id)
    If Left$(id, 9) = "hex-byte-" Then
        number = Mid$(id, 10)
    ElseIf Left$(id, 11) = "ascii-byte-" Then
        number = Mid$(id, 12)
        onAsciiSide = True
    Else
        Exit Function
    End If
    byteOffset = CLng(number)
    ' ...
End Function
```

An event that bubbles up from a child reaches a listener on the parent, which is the rule browsers have, and it keeps the number of listeners at a few dozen whatever the size of the file.

## Drawing only the rows on screen

A page of 100 000 bytes as HTML would be slow to build. `RenderRows` makes the HTML for the rows that can be seen, about 48 of them, as one string, and assigns it to the `innerHTML` of a container once:

```tb inert=excerpt
html = html & "<div class='hex-row'>"
html = html & "<span class='hex-offset'>" & HexOffset(rowNo * mBytesPerRow) & _
    "</span><span class='hex-bytes' style='width:" & CStr(HexColumnChars()) & "ch'>" & _
    hexPart & "</span><span class='hex-ascii'>" & asciiPart & "</span></div>"
' ...
mRows.Properties.innerHTML = html
```

One assignment is a single call into the IDE, where a call for each element would be thousands. The rest of the page's height is two empty *spacer* elements above and below the rows, whose heights `UpdateScrollWindow` sets so that the scroll bar is as long as the whole file would be:

```tb inert=excerpt
mTopSpacer.Properties.style.height = CStr(Fix(beforePixels)) & "px"
mBottomSpacer.Properties.style.height = CStr(Fix(afterPixels)) & "px"
```

A `scroll` listener works out which row is at the top, and draws the window of rows around it. The code keeps a few rows of margin so that a slow scroll does not redraw all the rows every time, and it updates the spacer that grows before the one that shrinks, so that the browser does not move the scroll position in between. A file so long that its full height exceeds what CSS allows is scaled into a bounded scroll bar, with the constant `MAX_SCROLL_PIXELS`.

The technique is the one to take from this file. The model of the file, its bytes, is kept apart from the page, and the page shows a window onto it.

## The bytes live in a class of their own

The file's bytes are not in the HTML. `HexEditorBuffer` holds them, with a copy of the bytes as they were last saved, and the history for undo and redo:

```tb
Class HexEditorBuffer
    Private Const HISTORY_MAX As Long = 128
    Private mData() As Byte
    Private mSaved() As Byte
    Private mUndo(0 To 127) As HexEditorHistoryAction
    Private mRedo(0 To 127) As HexEditorHistoryAction
    ' ...
    Public Function Edit(ByVal at As Long, ByVal removeCount As Long, _
            ByRef inserted() As Byte, ByVal insertCount As Long, _
            ByVal cursorBefore As Long, ByVal cursorAfter As Long, _
            Optional ByVal groupID As Long = 0) As Boolean
```

Every change is one *replacement of a range*: remove `removeCount` bytes at `at`, put `inserted` in their place. Typing, pasting, deleting and replacing are all that call. An undo step is a `HexEditorHistoryAction` that holds only the bytes that changed, as `Before` and `After` arrays, and typed bytes that follow each other share a `GroupID`, so that one undo takes back a whole run of typing. `IsByteDifferentFromSaved` compares a byte with the saved copy, and the drawing code uses it to highlight the bytes changed since the last save. Because the highlight compares values, it clears itself when an undo restores the old byte.

Keeping the model in a class means that `RenderRows` can be replaced, or run on any window of rows, without touching the editing logic.

## Giving the bytes back

Each edit ends in `CommitEdit`:

```tb inert=excerpt
Private Sub CommitEdit()
    If Not mReady Then Exit Sub
    On Error GoTo Failed
    Dim payload() As Byte
    mBuffer.ExportData payload, True
    mLastWritten = payload
    mHasLastWritten = True
    mPushing = True
    DesignerHostSite.SetFileData payload
    mPushing = False
    RefreshViewport False
    EnsureCursorVisible
    Exit Sub
Failed:
    mPushing = False
    SetMessage "Unable to update IDE file data: " & Err.Description
End Sub
```

[**DesignerHost.SetFileData**](../../tB/Packages/tbIDE/DesignerHost#setfiledata) gives the IDE the file's whole new contents. The IDE marks the tab as changed, and the file on disk changes only when the project is saved. Calling it at each change, as the sample does, means that a save writes what the user sees, and that a restart of the compiler gives the designer its unsaved bytes back.

Two details are worth keeping:

- **An empty file needs a real array.** The buffer's `MakeEmptyByteArray` makes a **Byte** array of no elements with the API function `SafeArrayCreateVector`, and a comment says that erasing an array leaves a null pointer which the IDE does not accept for `SetFileData`. The reference says the same. A file whose last byte has been deleted therefore goes through this routine, never through `Erase`.
- **Each edit sends the whole file.** `ExportData` copies the buffer's bytes, and `mLastWritten` keeps a second copy. For a file of megabytes, every keystroke then copies megabytes. That is a cost of calling **SetFileData** per edit, and the sample accepts it. A designer for very large files would send the bytes when an edit run ends, or on a short timer, with the undo history as the record in between.

`mPushing` and `mLastWritten` guard the other direction. `OnFileDataChanged` leaves early when the bytes it is given equal the bytes the designer wrote last. The [reference](../../tB/Packages/tbIDE/Designer#onfiledatachanged) says that the IDE does not call **OnFileDataChanged** after the designer's own **SetFileData**, so under the documented behaviour the guard has nothing to do; it does no harm.

## Where the sample takes shortcuts

- **One class does the page.** `HexEditorDesigner.twin` holds the whole interface: the toolbar, the search panel, the scrolling and every event handler, in one file of over two thousand lines. A designer of this size is easier to keep in several classes, one for the page's parts and one for the viewport.
- **The page is built with string concatenation.** The style sheet and the rows are long strings joined with `&`. A string kept in a resource file, or written once as a constant, is easier to read and to change.
- **Debug output is written for every call.** `Trace` is called throughout, under `On Error Resume Next`, and a constant `BUILD_ID` names the build. A shipped add-in prints only when a flag asks for it, and hides no error that way.
- **The factory's slip,** described above.

## Where to go next

- [Hex Editor](../../tB/IDE/AddIns/HexEditor) --- the add-in as a user sees it.
- [**Designers**](../../tB/Packages/tbIDE/Designers), [**DesignerFactory**](../../tB/Packages/tbIDE/DesignerFactory), [**Designer**](../../tB/Packages/tbIDE/Designer) and [**DesignerHost**](../../tB/Packages/tbIDE/DesignerHost) --- the four types a designer is made of.
- [Sample 25: ICO Editor](ICO-Editor-Addin) --- a designer with tools in the TOOLBOX.
- [Sample 26: Diff Compare](Diff-Compare-Addin) --- a designer opened by a menu command instead of a file type.
- [Sample 27: Data Explorer](Data-Explorer-Addin) --- a designer whose page holds a datasheet grid.
- [Sample 15: GlobalSearch](IDE-Addin-GlobalSearch) --- the project of an earlier version of another add-in that ships with the IDE.
- [Add Ins](../../tB/IDE/AddIns/) --- how add-ins are installed and loaded.
