---
title: "Sample 15: twinBASIC IDE Addin (GlobalSearch)"
parent: Samples
grand_parent: Tutorials
nav_order: 18
permalink: /Tutorials/Samples/IDE-Addin-GlobalSearch
---

# Sample 15: twinBASIC IDE Addin (GlobalSearch)
{: .no_toc }

Sample 15 is a search of the project's files, in a tool window of its own. The user types a word, and the add-in lists each file that contains it, with the matching lines under the file's name. A click on a match opens the file at that line and column. It is the largest of the add-in samples that Sample 10 leads to, and it joins what the others teach into one working tool: a window that is made as the project loads, settings that are remembered, a delay that waits for the typing to stop, a traversal of the project's file system, and results that are HTML with data in them.

![The sample's own GLOBAL SEARCH window after a search for "Click": the search box, four options, and 20 matches in MainModule.twin, each with the match highlighted.](Images/Sample_15.png){:width="350" height="600"}

> [!NOTE]
> This is an **earlier version** of the [Global Search](../../tB/IDE/AddIns/GlobalSearch) add-in. The add-in that ships with the IDE, since BETA 1049, is a redesigned one, with regular expressions, a choice of file types and a history of searches, and the source of this project is not its source. The sample remains a good way to learn the file-system and tool-window techniques; the add-in's own page describes what the shipped one does.

The project is the folder [Sample 15. twinBASIC IDE Addin (GlobalSearch)](https://github.com/twinbasic/samples/tree/main/Sample%2015.%20%20%20%20twinBASIC%20IDE%20Addin%20%28GlobalSearch%29) of the samples repository. In the IDE, open it from **New / Open Project**, in the **Samples** section; [Samples](../../tB/IDE/Starting/Samples) says how a sample opens.

- TOC
{:toc}

## What it needs and how to run it

The project is a Standard DLL that references the [tbIDE package](../../tB/Packages/tbIDE/), and it needs nothing else. Its resources are a `STYLESHEETS` group with the window's `styles.css`. Its *Build Output Path* is `${IdePath}\addins\${Architecture}\${ProjectName}.${FileExtension}`, and its project name is `tbGlobalSearchAddIn1`.

**That is also the name of the shipped add-in's DLL.** The IDE's `addins\win32` and `addins\win64` folders hold a `tbGlobalSearchAddIn1.dll`, which is the shipped Global Search, so a build of this project with its own name writes to the shipped add-in's file. The IDE has loaded that file, and a build then fails, as [Rebuilding an addin the IDE has loaded](../../tB/Packages/tbIDE/#rebuilding-an-addin-the-ide-has-loaded) describes. To try the sample, make the project's name another one in the **Project Name** box of the **New Project Options** box when the sample opens, so that the DLL gets that name, or give the project a *Build Output Path* of another folder. Then:

1. Build the sample.
2. Restart the IDE, which loads every add-in in its folder as it starts. Both Global Search add-ins then put a *Global Search* button on the toolbar.
3. Open a project and press the sample's button. A window, *GLOBAL SEARCH*, opens. Type into the box at the top; the results appear a second after the typing stops.

To remove the sample, close the IDE and delete its DLL from the folders. [Add Ins](../../tB/IDE/AddIns/) says where the IDE looks for add-ins.

## A window that is made at the start

Samples 10 to 14 make their tool window when the toolbar button is pressed. This sample makes it when the project loads, and the button only shows it:

```tb inert=excerpt
Private Sub Host_OnProjectLoaded()
    With Host.Toolbars(0)
        .AddSplitter()
        Set myToolbarButton = .AddButton("GlobalSearchAddInButton", "Global Search")
    End With

    CreateToolWindow()
End Sub

Private Sub myToolbarButton_OnClick()
    myToolWindow.Visible = True
    inputBox.Properties.focus()
End Sub
```

The window's contents are made in `CreateToolWindow`, which runs as the project loads. The button sets [**Visible**](../../tB/Packages/tbIDE/ToolWindow#visible) to **True**, and `focus()`, a DOM method that the dynamic properties reach as they reach any property, puts the cursor in the search box.

When the user closes the window, the sample makes it again:

```tb inert=excerpt
Private Sub myToolWindow_OnClose()
    CreateToolWindow()
End Sub
```

[**OnClose**](../../tB/Packages/tbIDE/ToolWindow#onclose) fires when the pane is closed. The sample's handler makes the window again, and the source gives no reason. The call to [**ToolWindows.Add**](../../tB/Packages/tbIDE/ToolWindows#add) has the same identifier as before, so it returns the one pane that the IDE keeps for that identifier, emptied, and the sample fills it again. The new pane starts invisible, and the toolbar button shows it.

## The controls of the window

The window's top is two bars. The first has the search box, and the second has four check boxes. They are made with `Add`, as in Sample 10, and the check boxes are `input` elements whose `type` is `"checkbox"`:

```tb inert=excerpt
Set insidePackagesOption = .ChildDomElements.Add("searchBarInsidePackages", "input")
With insidePackagesOption
    .Properties.type = "checkbox"
    .Properties.checked = insidePackages
    .AddEventListener("click", AddressOf OptionsChanged)
End With
```

The sample keeps each element in a field, so that it can read `.Properties.checked` later. Below the bars is a `"listview"` element, as in [Sample 13](IDE-Addin-ListView), which is filled with results. The window's look comes from a style sheet that the sample loads from its resources and applies with [**ApplyCss**](../../tB/Packages/tbIDE/ToolWindow#applycss), the same two statements as Sample 13.

## Remembering the options

The four options are *In packages*, *Match case*, *Whole word* and *Exclude comments*. The sample keeps them from one session to the next:

```tb
insidePackages = GetSetting("GlobalSearchAddIn", "Settings", "insidePackages", "FALSE") = "TRUE"
...
SaveSetting("GlobalSearchAddIn", "Settings", "insidePackages", If(insidePackages, "TRUE", "FALSE"))
```

[**GetSetting**](../../tB/Modules/Interaction/GetSetting) and [**SaveSetting**](../../tB/Modules/Interaction/SaveSetting) keep a string in the Windows registry, for the current Windows user. The default of `"FALSE"` is what the first run reads. The choice of the registry is deliberate. The add-in's other place to keep a value is [**Project.SaveMetaData**](../../tB/Packages/tbIDE/Project#savemetadata), which stores it in the project's file, and so belongs to that one project. An option such as *Match case* should follow the user into every project, which is the case for the registry. [Sample 16](IDE-Addin-TODO-Widgets) keeps data of the other kind, notes that belong to one project, and so uses `SaveMetaData`.

## Waiting until the typing stops

A search that ran on every key press would read every file in the project for each letter. The sample waits instead, until a second has passed with no key. It uses the Windows `SetTimer` and `KillTimer` functions, which it declares, together with the type of the function that Windows calls back:

```tb check_build
Private Delegate Sub TIMERPROC (ByVal hwnd As LongPtr, ByVal uMsg As Long, ByVal idEvent As LongPtr, dwTime As Long)
Private DeclareWide Sub KillTimer Lib "user32" (ByVal hwnd As LongPtr, ByVal uIDEvent As LongPtr)
Private DeclareWide Function SetTimer Lib "user32" (ByVal hwnd As LongPtr, ByVal nIDEvent As LongPtr, ByVal uElapse As Long, ByVal lpTimerFunc As TIMERPROC) As LongPtr
Private PendingDwellEvent As LongPtr
```

A [**Delegate**](../../tB/Core/Delegate) declares the type of a function pointer, and [**DeclareWide**](../../Features/Advanced/API-Declarations#declarewide) declares an API function without the conversion between ANSI and Unicode text. The handler for the search box's `keyup` event cancels the timer that is waiting, if there is one, and starts a new one:

```tb inert=excerpt
Private Sub InputBoxKeyUp(ByVal eventInfo As HtmlEventProperties)
    If PendingDwellEvent <> vbNullPtr Then
        KillTimer(vbNullPtr, PendingDwellEvent)
    End If
    PendingDwellEvent = SetTimer(vbNullPtr, 0, 1000, AddressOf UserInputDwellTimeout)
End Sub

Private Sub UserInputDwellTimeout(ByVal hwnd As LongPtr, ByVal uMsg As Long, ByVal idEvent As LongPtr, dwTime As Long)
    KillTimer(vbNullPtr, PendingDwellEvent)
    PendingDwellEvent = vbNullPtr
    PopulateResults()
End Sub
```

Each key press that arrives before the second is up replaces the timer, so the search runs only once the typing has stopped. The tbIDE package has a class for exactly this job, and with it the whole of the Windows part goes away. [**AddinTimer**](../../tB/Packages/tbIDE/AddinTimer) is the class that [Sample 11](IDE-Addin-Chart) uses. Its **Enabled** and **Interval** properties re-arm the timer when they are assigned, so the same delay is:

```tb inert=excerpt
Private WithEvents DwellTimer As AddinTimer

' once, in Host_OnProjectLoaded:
Set DwellTimer = New AddinTimer
DwellTimer.Interval = 1000

Private Sub InputBoxKeyUp(ByVal eventInfo As HtmlEventProperties)
    DwellTimer.Enabled = False      ' a new key press starts the wait again
    DwellTimer.Enabled = True
End Sub

Private Sub DwellTimer_Timer()
    DwellTimer.Enabled = False
    PopulateResults()
End Sub
```

Nothing in the package requires the helper, and the Windows function works too. The class is shorter, needs no declarations, and cannot leave a timer behind: dropping the last reference to it cancels it.

## Walking through the project's files

`PopulateResults` clears the list and starts at the top of the project:

```tb inert=excerpt
Private Sub PopulateResults()
    listview.clear()
    Dim inputValue As String = inputBox.Properties.value
    PopulateFolderResultsRecursive(Host.CurrentProject.RootFolder, inputValue, Len(inputValue))
End Sub
```

[**RootFolder**](../../tB/Packages/tbIDE/Project#rootfolder) is the project's folder in the IDE's virtual file system, which is the IDE's view of the project, and not the folders on the disk. A [**Folder**](../../tB/Packages/tbIDE/Folder) holds [**FileSystemItem**](../../tB/Packages/tbIDE/FileSystemItem) objects, each a folder or a [**File**](../../tB/Packages/tbIDE/File). The sample goes through them with a recursive procedure:

```tb inert=excerpt
Private Sub PopulateFolderResultsRecursive(Folder As Folder, SearchString As String, SearchStringLen As Long)
    If SearchStringLen = 0 Then
        Exit Sub
    End If

    If (insidePackages = False) AndAlso (Folder.IsPackagesFolder = True) Then
        Exit Sub
    End If

    Dim folderItem As FileSystemItem
    For Each folderItem In Folder
        If TypeOf folderItem Is Folder Then
            PopulateFolderResultsRecursive(folderItem, SearchString, SearchStringLen)
        Else
            Dim file As File = folderItem
            If (file.Type <> FileOTHER) And (file.Type <> FileJSON) Then
                CheckAndPopulateTextFileResults(file, SearchString, SearchStringLen)
            End If
        End If
    Next
End Sub
```

Four techniques are in it:

- **For Each, not an index.** The IDE is multi-threaded, so the number of items in a folder can change while the procedure runs. A loop that counts up to [**Count**](../../tB/Packages/tbIDE/Folder#count), or that reads [**Item**](../../tB/Packages/tbIDE/Folder#item) by position, can read the wrong item. [**For Each**](../../tB/Core/For-Each-Next) is the form that the reference says to use.
- **`TypeOf ... Is`.** A folder's items are of one base type. [**TypeOf**](../../tB/Core/Is) tells a **Folder**, which the procedure calls itself for, from a file.
- **IsPackagesFolder.** The project's `Packages` folder holds the source of every package the project references. The check skips it unless the *In packages* option is on.
- **File types.** A file's [**Type**](../../tB/Packages/tbIDE/FileSystemItem#type) says what kind of file it is. The sample skips `FileOTHER`, which is binary or unknown, and `FileJSON`, which holds the project's own settings, and searches the rest.

## Reading and matching the text

`CheckAndPopulateTextFileResults` reads one file's text, and finds the matches in it:

```tb inert=excerpt
Dim textContent As String = File.ReadText(If(excludeComments, ReadTextFlags.CommentsToWhitespace, 0))
```

[**ReadText**](../../tB/Packages/tbIDE/File#readtext) returns the text of a file. With the flag [**CommentsToWhitespace**](../../tB/Packages/tbIDE/File#ReadTextFlags_CommentsToWhitespace) it returns the same text with each comment turned into spaces, and so every other character keeps its line and its column. A search can ignore the comments and still report the right place for each match. `ReadText` is valid on every kind of text file, which is why the sample excluded `FileOTHER` above.

The search itself is [**InStr**](../../tB/Modules/Strings/InStr) in a loop, whose compare argument is the *Match case* option:

```tb inert=excerpt
matchPoint = InStr(matchPoint, textContent, SearchString, If(matchCase, vbBinaryCompare, vbTextCompare))
```

For *Whole word*, the sample reads the characters before and after the match, and ignores a match that has an ASCII letter or digit next to it, or any character beyond ASCII. It stops after thirty matches in a file, which keeps the list short, and puts a `+` after the count of matches when it stopped. The procedure is marked [**ArrayBoundsChecks(False)**](../../tB/Core/Attributes#arrayboundschecks), and the comment says that the checks are turned off to improve performance.

For each match, the sample cuts the matching line out of the text, as the part before the match, the match, and the part after, and works out the line and the column of the match.

## Building the results as HTML

A result is a piece of HTML. The text of the file goes into it, so the sample first makes the text safe:

```tb check_build
Private Function HtmlEncode(Value As String) As String
    Value = Replace(Value, "&", "&amp;")
    Value = Replace(Value, "<", "&lt;")
    Value = Replace(Value, ">", "&gt;")
    Value = Replace(Value, """", "&quot;")
    Value = Replace(Value, "'", "&apos;")
    Return Value
End Function
```

A line of code that contains `<` or `&`, left as it is, would be read as markup. For text set as `innerHTML`, the reference warns that an inline handler in it runs as script of the IDE's own page: see [**HtmlElementProperties**](../../tB/Packages/tbIDE/HtmlElementProperties). Escape text that comes from a file, a project or the user, before it goes into HTML. [Sample 16](IDE-Addin-TODO-Widgets#shortcuts-the-sample-takes) is a sample that does not.

Each matching line is a `div` that raises an event when it is clicked, with the file's path and the match's position as custom data:

```tb inert=excerpt
Dim onClickEvent As String = "raiseEvent(""onClickMatch"", event, true, """ & HtmlEncode(File.Path) & """, " & linePosition & ", " & columnPos & ")"
```

`raiseEvent` is the helper that [Sample 13](IDE-Addin-ListView#events-from-the-html-of-a-row) introduced. Its trailing arguments, the *custom data*, arrive on the event as `customData0`, `customData1` and `customData2`. The file's row is added to the list with `listview.addItem(...)`, with an icon class that depends on the file's `Type`: one class for `.bas` files, one for `.cls` and one for `.twin`.

## Opening a match

The listener for `onClickMatch` is registered on the list, once, when the window is made:

```tb inert=excerpt
.AddEventListener("onClickMatch", AddressOf ClickedMatch)
```

and reads the custom data back:

```tb check_build
Private Sub ClickedMatch(ByVal eventInfo As HtmlEventProperties)
    Dim matchPath As String = eventInfo.customData0
    Dim matchLinePosition As Long = eventInfo.customData1
    Dim matchColumnPosition As Long = eventInfo.customData2
    Host.ActiveEditors.Open(matchPath, matchLinePosition, matchColumnPosition)
    Host.ActiveEditors.Item(0).SetFocus
End Sub
```

[**Editors.Open**](../../tB/Packages/tbIDE/Editors#open) opens the file in an editor, at a line and a column, or brings the editor to the front if the file is open. The path is the file's virtual-file-system path, which [**FileSystemItem.Path**](../../tB/Packages/tbIDE/FileSystemItem#path) gave. The sample then gives the active editor the keyboard focus with [**SetFocus**](../../tB/Packages/tbIDE/Editor#setfocus), so that the user can type at once.

## Shortcuts the sample takes

**The whole search happens in one handler.** `PopulateResults` reads and searches every file before it returns, with no way to stop it, and nothing in the sample shows that a search is under way. A project of a few files does not notice. A search of a large project in a handler like this should show that it is under way, and give the user a way to stop it.

**The line number is counted from the start of the file for every match.** The loop that works out `linePosition` begins at the first byte of the text for each match, so a file with many matches reads its beginning again and again. It needs to count only the line breaks since the last match:

```tb inert=excerpt
' declared once, before the loop over the matches
Dim lineNumber As Long = 1
Dim countedTo As Long = 1
Dim lf As Long

' for each match, after matchPointBeginLinePos is known:
Do
    lf = InStr(countedTo, textContent, vbLf)
    If lf = 0 Or lf >= matchPointBeginLinePos Then Exit Do
    lineNumber += 1
    countedTo = lf + 1
Loop
```

**An unused helper hides its errors.** `GetActiveCodeEditorSelectedText` is commented out of use. It starts with [**On Error Resume Next**](../../tB/Core/On-Error), which makes every statement in it carry on after an error. Its own checks, of `Count` and of `TypeOf ... Is CodeEditor`, are the right guard, as [Editor](../../tB/Packages/tbIDE/Editor#castability) shows, and make the statement unnecessary.

**The window is made again on close.** Each close makes the contents again, reads the style sheet from the resources again, and reads the options from the registry again.
## Where to go next

- [Sample 16](IDE-Addin-TODO-Widgets) puts widgets inside the code editor, and keeps their data in the project.
- The [Global Search add-in](../../tB/IDE/AddIns/GlobalSearch) that ships with the IDE.
- The [**Folder**](../../tB/Packages/tbIDE/Folder), [**File**](../../tB/Packages/tbIDE/File) and [**Editors**](../../tB/Packages/tbIDE/Editors) reference pages.
