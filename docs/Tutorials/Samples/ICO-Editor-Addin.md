---
title: "Sample 25: twinBASIC IDE Addin (Designer ICO Editor)"
parent: Samples
grand_parent: Tutorials
nav_order: 28
permalink: /Tutorials/Samples/ICO-Editor-Addin
---

# Sample 25: twinBASIC IDE Addin (Designer ICO Editor)
{: .no_toc }

Sample 25 is the project of the [ICO Designer](../../tB/IDE/AddIns/IcoEditor) that ships with the IDE: a pixel editor for `.ico` files, with its drawing tools in the IDE's TOOLBOX. It builds on the pattern of [Sample 24](Hex-Editor-Addin) and teaches what a designer adds when it edits something drawn: tools in the TOOLBOX that raise events, a picture painted from a pixel buffer, mouse input that arrives on the page's root, a timer that repeats a held button, an undo history of snapshots, and a codec that turns the file's bytes into pixels and back.

![The ICO Designer tab for Badge.ico, with the TOOLBOX beside it listing the drawing tools and Pencil chosen. The designer shows the 48 by 48 picture, a blue disc with a white ring and an orange centre, zoomed to 8 times on a grid of pixels. On the right are the size buttons, 16, 32 and 48 ticked and the others marked with a circle, the previews and the palette. The status line reads 48 × 48, Original: 48×48, Zoom: 8×, Tool: Pencil, Grid: On, Undo: 0 / Redo: 0, Pencil selected.](../../IDE/AddIns/Images/IcoEditor.png){:width="1009" height="585"}

The sample's folder is [Sample 25. twinBASIC IDE Addin (Designer ICO Editor)](https://github.com/twinbasic/samples/tree/main/Sample%2025.%20%20%20%20twinBASIC%20IDE%20Addin%20%28Designer%20ICO%20Editor%29) in the samples repository. In the IDE, open it from **New / Open Project** > **Samples** ([Samples](../../tB/IDE/Starting/Samples)).

- TOC
{:toc}

## What it needs and how it loads

The project is a Standard DLL, `tbIcoDesignerAddIn`, that references the [**tbIDE**](../../tB/Packages/tbIDE/) package and the VB package. It needs BETA 1045 or later. Its files:

- `Main.twin` --- the entry point, the same as in [Sample 24](Hex-Editor-Addin#the-entry-point): it returns an **UnsupportedHostAddin** for an IDE older than BETA 1045.
- `IcoEditorAddin.twin` and `IcoEditorFactory.twin` --- the registration and the factory.
- `IcoEditorDesigner.twin` --- the editor: the page, the tools, the history.
- `IcoEditorCodec.twin` --- reads and writes the `.ico` format, and makes the bitmap the page shows.
- `IcoEditorSvgIcons.twin` --- the file-type icon and the icons of the tools.

It is not a program, so **Start** has nothing to run. A build writes the DLL into `%APPDATA%\twinBASIC\addins\win32` or `win64` (the project's build path, `${AppData}\twinBASIC\addins\${Architecture}\${ProjectName}.${FileExtension}`), and the IDE loads it at its next start or compiler restart. The IDE already ships the ICO Designer, so the project is for reading and for making your own copy. [Add Ins](../../tB/IDE/AddIns/#installing-an-add-in) describes the folders.

## The registration

The add-in object registers its designer for two extensions, as default for both:

```tb inert=excerpt
Private Sub Host_OnProjectLoaded()
    Host.Designers.Register "ICO Designer", ".ico", New IcoEditorFactory(Me), IconData:=IcoFileTypeIconCss(), IsDefault:=True
    Host.Designers.Register "ICO Designer", ".cur", New IcoEditorFactory(Me), IconData:=IcoFileTypeIconCss(), IsDefault:=True
End Sub
```

The factory is the one of Sample 24, with the constructor written correctly: `Set Me.Addin = Addin`. See [Designers.Register](../../tB/Packages/tbIDE/Designers#register) for the arguments.

The second line is a mistake of a kind. The codec reads icons only: `DecodeIco` refuses a file whose header does not give the type 1 of an icon, and a cursor has type 2. A `.cur` file therefore opens in the designer and shows nothing, with the status line *Unsupported/corrupt ICO: click New icon to replace it.* The [ICO Designer](../../tB/IDE/AddIns/IcoEditor) page warns users of this. A designer registers for the files it can read, and the second call is better left out.

## Tools in the TOOLBOX

The IDE's TOOLBOX holds the controls of the form designer, and a designer can fill it with tools of its own. The sample declares one `WithEvents` variable for each tool:

```tb check_build
Private WithEvents ToolPencil As DesignerToolboxItem
Private WithEvents ToolEraser As DesignerToolboxItem
Private WithEvents ToolFill As DesignerToolboxItem
' ... thirteen in all
```

`PopulateToolbox` fills it with [**DesignerToolbox.AddItem**](../../tB/Packages/tbIDE/DesignerToolbox#additem), which takes a caption and an icon, as the text of an SVG picture, and returns the item:

```tb inert=excerpt
With DesignerHostSite.Toolbox
    .Clear
    Set ToolPencil = .AddItem("Pencil", IcoToolboxIconCss(TOOL_PENCIL))
    Set ToolEraser = .AddItem("Eraser", IcoToolboxIconCss(TOOL_ERASER))
    Set ToolFill = .AddItem("Flood fill", IcoToolboxIconCss(TOOL_FILL))
    ' ...
End With
mToolboxPopulated = True
```

The variable has to be `WithEvents`, because the item is the object that raises [**OnClick**](../../tB/Packages/tbIDE/DesignerToolboxItem#onclick) when the user clicks its entry in the TOOLBOX. Each handler is one line:

```tb inert=excerpt
Private Sub ToolPencil_OnClick(): SelectTool TOOL_PENCIL: End Sub
Private Sub ToolEraser_OnClick(): SelectTool TOOL_ERASER: End Sub
```

The IDE shows a designer's items only while its tab is active, and shows the clicked one as selected, so the designer does not draw a selection of its own. It also means the designer fills the TOOLBOX once, and leaves it alone afterwards. The sample's `Designer_OnDeactivated` carries the comment *Do not clear the toolbox here: the IDE chooses the active designer*, and a flag, `mToolboxPopulated`, keeps the two places that call `PopulateToolbox` from adding the items twice. [Sample 24](Hex-Editor-Addin#the-designer-and-its-calls) is the contrast: its designer has no tools and clears the TOOLBOX.

The icons are SVG text built by `IcoToolboxIconCss`, with one `Select Case` branch for each tool, in `IcoEditorSvgIcons.twin`. The file's own comment says they belong in resources.

## The picture is a bitmap in a style

The pixels are drawn by the browser, not by the designer. The model is a **Long** array, `mPixels`, with one entry for each pixel of each of seven sizes, 16 to 256 pixels square, packed as alpha, red, green and blue. A tool changes entries of the array. Showing the result is then a matter of making a bitmap file from the array, as bytes, and putting it into the page as a *data URI*:

```tb inert=excerpt
Dim bmp() As Byte
Dim url As String
bmp = DisplayBmp(mPixels, mLayer)
url = "data:image/bmp;base64," & ToBase64(bmp)
mCanvas.Properties.style.backgroundImage = "url('" & url & "')"
```

`mCanvas` is a `div`, and its background is the bitmap. The editor sizes the `div` to the picture's size times the zoom, and the browser scales the bitmap up with `image-rendering: pixelated`, from the style sheet, so each pixel is a square. The six previews on the right are `img` elements that take the same URL as their `src`. Changing a property of an element is one call into the IDE, so the code limits how often it is made: for a size of 128 or more, `PaintBitmap` repaints the canvas at most once in 50 milliseconds, and the previews at most once in 180:

```tb inert=excerpt
If IconSize(mLayer) >= 128 Then
    If tick - mLastBitmapTick < 50 Then Exit Sub
End If
```

The grid of lines over the pixels is an SVG picture that the code writes as a string, one path of lines for the whole grid, and assigns to the `innerHTML` of an element on top of the canvas. `UpdateGridOverlay` builds it again only when the size or the zoom changes. The outline of a selection is another element on top.

## Mouse input

A designer draws by the mouse, and the mouse events are the browser's:

```tb inert=excerpt
.Properties.tabIndex = 0
.AddEventListener("keydown", AddressOf DesignerKeyDown)
.AddEventListener("mousemove", AddressOf DesignerMouseMove)
.AddEventListener("mouseup", AddressOf DesignerMouseUp)
```

The page's root `div` listens for the key presses and for the mouse moving and being released. The comment says why: *Listen on the full designer so pointer motion and release keep arriving after the pointer leaves the bitmap surface.* Only the press, `mousedown`, and `click` are attached to the canvas itself. A stroke that starts on the picture and leaves it still ends cleanly, because the release arrives at the root.

The pixel under the pointer comes from the event's coordinates:

```tb
Private Function CanvasXY(ByVal e As HtmlEventProperties, ByRef x As Long, ByRef y As Long) As Boolean
    vx = e.offsetX
    vy = e.offsetY
    ' ...
    x = CLng(Fix(CDbl(vx) / CDbl(mZoom)))
    y = CLng(Fix(CDbl(vy) / CDbl(mZoom)))
```

`offsetX` and `offsetY` are the position in the element, in pixels of the page, and dividing by the zoom gives the pixel of the icon. The sample reads them with `On Error Resume Next`, because the name of an event's member is resolved when the code runs. It checks for a negative value *before* `Fix`, with the comment *Fix(-0.1) = 0 and would draw into the first pixel just outside the editor*: a pointer just outside would otherwise draw in the first pixel.

### A stroke

A stroke has three stages, in three handlers:

1. **`CanvasDown`** copies the current layer into `mStrokeBase`, `BeginStrokeSnapshot`, and starts the tool.
2. **`DesignerMouseMove`** changes pixels with `Plot`, which sets `mStrokeChanged` when a pixel really changes. A shape tool, such as a line or a rectangle, restores the snapshot with `RestoreStrokeBase` and draws the shape again, so that its preview follows the pointer without leaving marks.
3. **`EndStroke`** runs when the button is released. If a pixel changed, it pushes the snapshot on the undo list, and calls `CommitEdit`.

`Designer_OnDeactivated` calls `EndStroke` too, so that a stroke in progress ends when the user switches tabs with the button still down.

## Undo is a list of snapshots

The history holds up to 32 *frames*, each a snapshot of what a stroke started with:

```tb check_build
Private mUndoFrames(0 To 31) As Variant
Private mRedoFrames(0 To 31) As Variant
Private mUndoScopes(0 To 31) As Long
```

A frame is a **Variant** that holds a `Long()` array, the pixels of one layer. The scope says which layer. The comment states why a **Variant** and not an array of fixed size: *Variants hold dynamic Long() SAFEARRAY snapshots (not 65K fixed slots)*. A snapshot of a 16 by 16 icon takes 256 entries, and one of 256 by 256 takes 65 536, so the history costs what the edits cost. The hex editor of Sample 24 stores the bytes that changed, and this one stores the pixels that were there before. Either suits its data.

## Giving the file back

After a stroke, `CommitEdit` makes the file's bytes and hands them over, as in Sample 24:

```tb inert=excerpt
restoredSavedBytes = IsAtSavedPixels()
If restoredSavedBytes Then
    ' Critical: reconstructing the bitmap with EncodeIco would often
    ' change its bytes, even after a complete Undo.  Preserve EXACT
    ' imported/saved bytes, including noncanonical ICO frame headers.
    ico = mSavedRaw
Else
    ico = EncodeIco(mPixels, mIncludedMask)
End If
mLastWritten = ico
mHasLastWritten = True
mPushing = True
DesignerHostSite.SetFileData ico
mPushing = False
```

[**DesignerHost.SetFileData**](../../tB/Packages/tbIDE/DesignerHost#setfiledata) gives the IDE the new bytes. The branch is the clever part. An icon read and written by the codec may differ from the original in bytes that mean nothing, such as the order of the frames. If the user draws a stroke and undoes it, the pixels are the saved ones again, and the designer sends the *original bytes* it kept. The IDE then sees the file as unchanged. A designer that decodes and encodes a format has to keep the original bytes for this reason, or every look at a file would change it.

An icon file holds only the sizes that were saved. The designer shows all seven sizes, and draws the missing ones as previews made from the nearest size. `mIncludedMask` is the set of sizes that the file holds: drawing on a preview adds its size, and only the sizes in the mask are written by `EncodeIco`. The status line says so.

`OnFileDataChanged` decodes the bytes into the pixel array. An empty file has to give `UBound` an array with no elements, which raises an error, and the sample reads the length under an error handler for it:

```tb
On Error Resume Next
fileLength = UBound(byteData) + 1
Err.Clear
On Error GoTo 0
If fileLength = 0 Then
    ' An empty new document needs one valid blank ICO frame...
    mIncludedMask = LayerBit(mLayer)
```

[Designer.OnFileDataChanged](../../tB/Packages/tbIDE/Designer#onfiledatachanged) describes the empty file, and recommends the same handler.

## A held button repeats

The zoom buttons repeat while they are held. The sample uses an [**AddinTimer**](../../tB/Packages/tbIDE/AddinTimer), which raises its `Timer` event at an interval, as the chart of [Sample 11](IDE-Addin-Chart) does:

```tb inert=excerpt
Private WithEvents mZoomTimer As AddinTimer

If mZoomTimer Is Nothing Then Set mZoomTimer = New AddinTimer
mZoomTimer.Enabled = False
mZoomTimer.Interval = ZOOM_DWELL_MS
mZoomTimer.Enabled = True

Private Sub mZoomTimer_Timer()
    If mZoomHoldDirection = 0 Then Exit Sub
    If Not ZoomOneStep(mZoomHoldDirection) Then
        CancelZoomHold
        Exit Sub
    End If
    If Not mZoomHoldRepeated Then
        mZoomHoldRepeated = True
        ' Changing Interval rearms the IDE timer for subsequent steps.
        mZoomTimer.Interval = ZOOM_REPEAT_MS
    End If
End Sub
```

A press zooms one step at once. The timer first waits 450 milliseconds, `ZOOM_DWELL_MS`, to tell a click from a hold, and then repeats every 175. Changing `Interval` restarts the timer with the new value, which is how the first delay becomes the repeat rate. The timer lives as long as the designer holds it: `OnClosed` sets it to **Nothing**, and `CancelZoomHold` turns it off at every release. `GetTickCount64`, declared in the class, supplies the time checks, including the one that ignores the click that follows a press already handled.

## What the format codec shows

`IcoEditorCodec.twin` is plain twinBASIC with no IDE calls in it, and it shows how to read a binary format with a **Byte** array. `DecodeIco` checks the header, then each of up to 1024 entries, and skips an entry that does not fit in the file instead of failing:

```tb inert=excerpt
fileLen = UBound(input) + 1
If fileLen < 6 Then Exit Function
If U16(input, 0) <> 0 Or U16(input, 2) <> 1 Then Exit Function
entries = U16(input, 4)
If entries < 1 Or entries > 1024 Then Exit Function
If CLngLng(6) + CLngLng(entries) * 16 > fileLen Then Exit Function
```

The count of entries and each frame's offset and size are checked against the file's length before they are used, in `LongLong` where a product could overflow a `Long`. A file from outside, which the designer opens as a matter of course, is not trusted.

## Where the sample takes shortcuts

- **The `.cur` registration,** described above.
- **Thirty-two palette handlers and seven size handlers.** The page has `Palette0Click` to `Palette31Click` and `Size0Click` to `Size6Click`, each a line that calls one routine with its number. A callback has to be a procedure, and an `AddressOf` cannot carry an argument. A real design reads the number from the event's target, as [Sample 24](Hex-Editor-Addin#one-listener-many-bytes) reads a byte's offset from its id, with one handler for the whole palette.
- **An empty `Designer_OnContentEdited`.** Like the hex editor, the designer declares a procedure of this name. The **Designer** interface has no such member, so the IDE never calls it.
- **Debug output with `Trace`,** on every call of `OnFileDataChanged` and `OnActivated`.
- **The icons are strings in code.** The sample says in a comment that they should move to resources.

## Where to go next

- [ICO Designer](../../tB/IDE/AddIns/IcoEditor) --- the add-in as a user sees it.
- [**DesignerToolbox**](../../tB/Packages/tbIDE/DesignerToolbox) and [**DesignerToolboxItem**](../../tB/Packages/tbIDE/DesignerToolboxItem) --- the TOOLBOX classes.
- [**Designer**](../../tB/Packages/tbIDE/Designer), [**DesignerHost**](../../tB/Packages/tbIDE/DesignerHost) and [**AddinTimer**](../../tB/Packages/tbIDE/AddinTimer).
- [Sample 24: Hex Editor](Hex-Editor-Addin) --- the plainest designer, and the other one that edits the bytes of a file.
- [Sample 26: Diff Compare](Diff-Compare-Addin) --- a designer that no file type opens.
- [Sample 15: GlobalSearch](IDE-Addin-GlobalSearch) --- the project of an earlier version of another add-in that ships with the IDE.
