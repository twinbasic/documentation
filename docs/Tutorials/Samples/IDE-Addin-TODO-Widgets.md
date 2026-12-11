---
title: "Sample 16: twinBASIC IDE Addin (TODO Widgets demo)"
parent: Samples
grand_parent: Tutorials
nav_order: 19
permalink: /Tutorials/Samples/IDE-Addin-TODO-Widgets
---

# Sample 16: twinBASIC IDE Addin (TODO Widgets demo)
{: .no_toc }

Sample 16 adds TODO notes to the code editor. The *Add TODO* button puts a note under a line of code, as a small panel inside the editor with a priority list, a text box, the time the note was made and a button to remove it. The *Show TODOs* button opens a tool window that lists every note, and a click on a note opens its file at that line. The notes are saved in the project. The sample teaches how an add-in puts its own HTML into the code editor, how it follows the editor as the user moves between files, how it stores its own data in the project, and how a larger add-in divides into classes in several files.

![The code editor on Prices2026.twin with two TODO widgets between its lines, and the add-in's window "CurrentProject TODOs" listing three notes, Urgent, High and Normal.](Images/Sample_16.png){:width="870" height="486"}

The project is the folder [Sample 16. twinBASIC IDE Addin (TODO Widgets demo)](https://github.com/twinbasic/samples/tree/main/Sample%2016.%20%20%20%20twinBASIC%20IDE%20Addin%20%28TODO%20Widgets%20demo%29) of the samples repository. In the IDE, open it from **New / Open Project**, in the **Samples** section; [Samples](../../tB/IDE/Starting/Samples) says how a sample opens.

- TOC
{:toc}

## What it needs and how to run it

The project is a Standard DLL that references the [tbIDE package](../../tB/Packages/tbIDE/), and it needs nothing else. Its *Build Output Path* is `${AppData}\twinbasic\addins\${Architecture}\${ProjectName}.${FileExtension}`, so a build writes `WaynesWorldTodoManager.dll` into your own add-ins folder, `%APPDATA%\twinBASIC\addins\win32` or `%APPDATA%\twinBASIC\addins\win64`, depending on the build target. To run it:

1. Open the sample and build it.
2. Restart the IDE, which loads the add-in as it starts.
3. Open a project and a code file. Two toolbar buttons, *Add TODO* and *Show TODOs*, appear at the right-hand end of the toolbar. Put the caret on a line and press *Add TODO*: a note appears in the editor. Type its text, choose a priority, and press *Show TODOs* to see the list.

The sample's project holds one note already, with the text `abc`, whose file is a file of a project with another name. It shows in the list from *Show TODOs*, and no editor shows it.

To remove the add-in, close the IDE and delete the DLL from `%APPDATA%\twinBASIC\addins\win32` and `%APPDATA%\twinBASIC\addins\win64`. Building the sample again in an IDE that has loaded it fails; [Rebuilding an addin the IDE has loaded](../../tB/Packages/tbIDE/#rebuilding-an-addin-the-ide-has-loaded) explains how to avoid that. [Add Ins](../../tB/IDE/AddIns/) says where the IDE looks for add-ins.

## Several classes in separate files

The other add-in samples are one file. This one has five, and the division is the part to copy:

| File | Holds | Job |
|---|---|---|
| `MainModule.twin` | the entry point | makes the add-in object, as in [Sample 10](IDE-Addin#the-entry-point) |
| `TodoAddin.twin` | class `TodoAddin` | implements **AddIn**; owns the **Host**, the toolbar buttons and the list window |
| `TodoItems.twin` | class `TodoItems` | the collection of notes; loads and saves it |
| `TodoItem.twin` | class `TodoItem` | one note: its data, its widget, its event handlers |
| `Serialization.twin` | module `Serialization` | the two delimiter constants and one helper |

`TodoAddin` makes the collection with `New TodoItems(Me)`, and gives it a reference back to itself. `TodoItems` makes each `TodoItem` and passes itself in. The note calls `Me.Parent.OnChangedItem()` when it changes, and the collection reaches the **Host** through `Me.Addin.Host`, so `TodoAddin` declares its **Host** `Public` where the other samples declare it `Private`. The methods that the classes call on each other, such as `OnChangedItem`, are [**Friend**](../../tB/Core/Friend), visible inside the project and not outside it.

The result is that each class knows one thing. The window and the buttons are in `TodoAddin`, the saving is in `TodoItems`, and everything about the panel that sits in the editor is in `TodoItem`.

## Putting HTML inside the code editor

*Add TODO* needs the line that the caret is on. [**GetSelectionInfo**](../../tB/Packages/tbIDE/CodeEditor#getselectioninfo) fills four **ByRef** variables with the start and end of the selection, and the sample uses the start line:

```tb inert=excerpt
Private Sub AddTodoItemButton_OnClick()
    Dim cEditor As CodeEditor = Host.ActiveEditors(0)
    Dim SelStartLine As Long
    Dim SelStartColumn As Long
    Dim SelEndLine As Long
    Dim SelEndColumn As Long
    cEditor.GetSelectionInfo(SelStartLine, SelStartColumn, SelEndLine, SelEndColumn)

    With TodoItems.Add(cEditor.Path, SelStartLine - 1)
        .CreateMonacoWidget(cEditor, True)
    End With
End Sub
```

The note is made for the editor's [**Path**](../../tB/Packages/tbIDE/Editor#path) and a line number, and it then makes its widget. The sample passes the line before the caret's, and a widget with column 0 sits *below* the line that it is given, so the note appears above the line the caret was on.

The widget comes from [**CodeEditor.AddMonacoWidget**](../../tB/Packages/tbIDE/CodeEditor#addmonacowidget), which takes a line, a column, a string of HTML and, optionally, a string of CSS:

```tb inert=excerpt
Set Widget = cEditor.AddMonacoWidget(Me.LineNumber, 0, _
        "<div id='todoWidget'>" & _
            "TODO " & _
            "<select id='todoPriority' type='text'>" & _
                "<option value='2'>URGENT</option>" & _
                "<option value='1'>HIGH</option>" & _
                "<option value='0'>NORMAL</option>" & _
                "<option value='-1'>LOW</option>" & _
            "</select>" & _
            "<input id='todoInput' type='text'></input>" & _
            "<div id='todoCreated'></div>" & _
            "<div id='todoRemove'>X</div>" & _
        "</div>", myCss)
```

A column of 0 makes the widget as wide as the editor, and the editor makes room for it between the lines, as the sample's tip says. The CSS argument applies to this widget only, and comes from the project's `styles.css` resource, loaded as in [Sample 13](IDE-Addin-ListView#a-style-sheet-kept-as-a-resource). The rule for `#todoWidget` reads three CSS variables, `--monacoFontFamily`, `--monacoFontSize` and `--monacoGutterWidth`, so that the panel uses the editor's font and starts after its line-number gutter.

## The widget is an HtmlElement

What `AddMonacoWidget` returns is an [**HtmlElement**](../../tB/Packages/tbIDE/HtmlElement), the same type as the elements of a tool window, so everything from Sample 10 applies. The sample fills the panel from the note's data with the child elements' dynamic properties, and attaches listeners:

```tb
With Widget
    .ChildDomElements("todoPriority").Properties.value = Me.Priority
    .ChildDomElements("todoInput").Properties.value = Me.Text
    .ChildDomElements("todoCreated").Properties.innerText = CStr(Me.Created)

    .AddEventListener("move", AddressOf onMoved, Me.ID)
    .ChildDomElements("todoPriority").AddEventListener("change", AddressOf onTodoPriorityChange, Me.ID)
    .ChildDomElements("todoInput").AddEventListener("keyup", AddressOf onTodoInputChange, Me.ID)
    .ChildDomElements("todoRemove").AddEventListener("click", AddressOf onTodoRemoveClicked, Me.ID)
```

[**ChildDomElements**](../../tB/Packages/tbIDE/HtmlElement#childdomelements) finds the elements that the HTML string made, by their `id`; they can be fetched this way although the add-in never called `Add` for them. The third argument of [**AddEventListener**](../../tB/Packages/tbIDE/HtmlElement#addeventlistener) is a value to keep with the registration. The sample passes the note's identifier, and its handlers do not read it back: each handler is a method of the note's own object, and uses `Me`.

The handlers copy the changed value into the note, and tell the collection:

```tb inert=excerpt
Private Sub onTodoInputChange(ByVal eventInfo As HtmlEventProperties)
    Me.Text = Widget.ChildDomElements(eventInfo.target.id).Properties.value
    Me.Parent.OnChangedItem()
End Sub

Private Sub onTodoRemoveClicked(ByVal eventInfo As HtmlEventProperties)
    Widget.Remove()
    Me.Parent.OnRemovedItem(Me)
End Sub
```

[**Remove**](../../tB/Packages/tbIDE/HtmlElement#remove) takes the widget out of the editor.

The `move` event is an event of the widget itself, which the reference does not list. The sample's comment says that it fires when the widget moves of its own accord, for example when the user adds lines above it, and the handler reads the new line from the event, `eventInfo.lineNumber`, so that the note's stored line stays right:

```tb inert=excerpt
Private Sub onMoved(ByVal eventInfo As HtmlEventProperties)
    Me.LineNumber = eventInfo.lineNumber
    Me.Parent.OnChangedItem()
End Sub
```

## Following the editor

A widget is added to one editor, so a note needs a widget in the editor that shows its file. The **Host** raises [**OnChangedActiveEditor**](../../tB/Packages/tbIDE/Host#onchangedactiveeditor) when the active editor changes, with the new editor, and the sample's comment says that the handler syncs the notes with it:

```tb inert=excerpt
Private Sub Host_OnChangedActiveEditor(ByVal EditorIdx As Long, ByVal Editor As Editor)
    If Editor Is Nothing Then Exit Sub
    TodoItems.CreateMonacoWidgets(Editor)
End Sub
```

```tb inert=excerpt
Public Sub CreateMonacoWidgets(cEditor As CodeEditor)
    Dim cEditorPath As String = cEditor.Path
    Dim Item As TodoItem
    For Each Item In Me.InternalCollection
        If Item.Path = cEditorPath Then
            Item.CreateMonacoWidget(cEditor)
        End If
    Next
End Sub
```

A note is bound to its file by the **Path** that it stored when it was made, and the loop gives a widget to every note whose path is the path of the editor. The same happens once as the project loads, for the editor that is open then.

## Keeping the notes in the project

The notes have to outlive the IDE session, and they belong to one project. The tbIDE package has a store for exactly that: [**Project.SaveMetaData**](../../tB/Packages/tbIDE/Project#savemetadata) and [**LoadMetaData**](../../tB/Packages/tbIDE/Project#loadmetadata) keep a string under a key, in the project's file. [Sample 15](IDE-Addin-GlobalSearch#remembering-the-options) keeps its options in the registry instead, which follows the user and not the project; the two stores serve different data.

```tb inert=excerpt
Public Sub LoadFromProject()
    Me.Deserialize(Me.Addin.Host.CurrentProject.LoadMetaData("WaynesTodoItemsData"))
End Sub

Public Sub SaveToProject()
    Me.Addin.Host.CurrentProject.SaveMetaData("WaynesTodoItemsData", Me.Serialize())
End Sub
```

The store holds one string, so the sample turns all the notes into one. Fields are separated by the character with code 31 and records by the one with code 30, which are ASCII's *unit separator* and *record separator*, control codes that a person does not type into a text box. The helper in `Serialization.twin` takes them out of the note's text and path, so that the text cannot break the format:

```tb check_build
Public Const AsciiFieldDelimiter As String = Chr(31)
Public Const AsciiRecordDelimiter As String = Chr(30)
Public Function SerializeProtectString(ByVal Value As String) As String
    Return Replace(Replace(Value, AsciiFieldDelimiter, ""), AsciiRecordDelimiter, "")
End Function
```

A note writes its fields in order, and reads them back with [**Split**](../../tB/Modules/Strings/Split):

```tb inert=excerpt
Public Function Serialize() As String
    Dim Serialization As String
        Serialization &= Me.ID
        Serialization &= AsciiFieldDelimiter
        Serialization &= SerializeProtectString(Me.Path)
        ' ... the line number, the time, the priority and the text, each after a delimiter ...
    Return Serialization
End Function
```

The time of creation is written as `CDbl(Me.Created)`, a number, with the comment *to avoid localization issues*. `Deserialize` reads it back with `CDate`.

The collection calls `SaveToProject` from `OnChangedItem`, so every change is saved at once, and calls `LoadFromProject` when it is made.

## The list of notes

*Show TODOs* makes a tool window with a `"listview"`, as in Sample 13, and fills it from the collection:

```tb
Public Sub CreateHtmlListItem(listview As Object)
    Dim onClickEvent As String = "raiseEvent(""onClickTodo"", event, true, " & Me.ID & ")"
    listview.addItem("<div class='todoListItem' onclick='" & onClickEvent & "'>" & _
                        ...
                    "</div>")
End Sub
```

Each row carries the note's identifier as the custom data of `raiseEvent`, which [Sample 13](IDE-Addin-ListView#events-from-the-html-of-a-row) explains. The listener is registered on the list. It finds the note from the identifier, and opens the file at the note's line:

```tb inert=excerpt
Private Sub ClickedTodo(ByVal eventInfo As HtmlEventProperties)
    Dim todoID As Long = eventInfo.customData0
    With TodoItems.Item(CStr(todoID))
        Host.ActiveEditors.Open(.Path, .LineNumber)
    End With
End Sub
```

When a note changes while the list is open, `OnChangedItem` finds the list through the window, `Addin.Toolwindow.RootDomElement.ChildDomElements.Item("resultsList").Properties.listview`, clears it, and fills it again.

## Shortcuts the sample takes

The source says in its own comments that it is a demonstration. Renaming a file loses the notes of that file, and deleting a file leaves its notes in the list. Beyond those two, these habits should not go into real code.

**The text of a note goes into HTML as it is.** The list's rows put `Me.Text` and `Me.Path` into a string of HTML. The text is whatever the user typed, so a note with `<b>` in it changes the row, and one with an inline handler runs script in the IDE's own page; [**HtmlElementProperties**](../../tB/Packages/tbIDE/HtmlElementProperties) warns of it. [Sample 15](IDE-Addin-GlobalSearch#building-the-results-as-html) escapes its text with a `HtmlEncode` function, and the same call is the fix here:

```tb inert=excerpt
"<div class='fieldText'>" & _
    HtmlEncode(Me.Text) & _
"</div>"
```

(The widget's own fields are set through `value` and `innerText`, which do not read their text as HTML, and that is the other safe way.)

**On Error Resume Next covers the rest of the procedure.** `Host_OnProjectLoaded` turns it on to cope with there being no editor, and never turns it off, so every error after it is ignored. Check for the editor, as [Castability](../../tB/Packages/tbIDE/Editor#castability) shows, and leave error handling alone:

```tb inert=excerpt
If Host.ActiveEditors.Count > 0 Then
    If TypeOf Host.ActiveEditors(0) Is CodeEditor Then
        Dim codeEd As CodeEditor = Host.ActiveEditors(0)
        TodoItems.CreateMonacoWidgets(codeEd)
    End If
End If
```

The same check belongs in `Host_OnChangedActiveEditor`, which passes any **Editor** to a procedure that takes a **CodeEditor**, and in the *Add TODO* handler, which assumes that an editor is open.

**Every key press saves everything.** The text box's `keyup` handler runs `OnChangedItem`, which clears and fills the list, and saves the whole set of notes in the project. [Sample 15](IDE-Addin-GlobalSearch#waiting-until-the-typing-stops) shows how to wait until the typing stops.

**The entry-point comment is damaged.** The comment in `MainModule.twin` that explains the entry point is garbled, and reads *You mFor return an Forect that implements AddIn*. The statement under it is the one that matters, and is the same as in every add-in sample.

## Where to go next

- [Sample 10](IDE-Addin) is the plainest add-in, if the pieces here came too fast.
- The [**CodeEditor**](../../tB/Packages/tbIDE/CodeEditor), [**Project**](../../tB/Packages/tbIDE/Project) and [**Host**](../../tB/Packages/tbIDE/Host) reference pages, and the [tbIDE overview](../../tB/Packages/tbIDE/) of the rest of the package: [menus](../../tB/Packages/tbIDE/Menus), [designers](../../tB/Packages/tbIDE/Designers), and the code editor's [commands, hovers and CodeLens](../../tB/Packages/tbIDE/Integration).
- [Add Ins](../../tB/IDE/AddIns/) lists the add-ins that ship with the IDE. Their samples are projects of the same kind: [Sample 24](Hex-Editor-Addin), [25](ICO-Editor-Addin), [26](Diff-Compare-Addin) and [27](Data-Explorer-Addin).
