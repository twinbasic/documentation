---
title: "Sample 10: twinBASIC IDE Addin"
parent: Samples
grand_parent: Tutorials
nav_order: 13
permalink: /Tutorials/Samples/IDE-Addin
---

# Sample 10: twinBASIC IDE Addin
{: .no_toc }

Sample 10 is the plainest of the add-in samples. It adds two buttons to the IDE's toolbar, and the second one opens a tool window that holds a column of buttons, each of which calls one member of the **Host** object: the current project, the DEBUG CONSOLE, the message boxes and the active editor. It teaches the shape that every add-in has --- the entry point, the class that implements **AddIn**, the **Host** and its events --- and how an add-in builds a user interface out of HTML elements and answers clicks.

![Sample 10's tool window: the headings CURRENT PROJECT, DEBUG CONSOLE and GENERAL, each over a column of rounded blue-gradient div elements, one for each Host member the sample calls, and a text box holding 10.5 * 4.](../../Reference/Built-In/tbIDE/Images/Sample10.png){:width="350" height="600"}

The project is the folder [Sample 10. twinBASIC IDE Addin](https://github.com/twinbasic/samples/tree/main/Sample%2010.%20%20%20%20twinBASIC%20IDE%20Addin) of the samples repository. In the IDE, open it from **New / Open Project**, in the **Samples** section; [Samples](../../tB/IDE/Starting/Samples) says how a sample opens.

- TOC
{:toc}

## What it needs and how to run it

The project is a Standard DLL that references the [tbIDE package](../../tB/Packages/tbIDE/), which supplies every type the sample uses: **Host**, **Button**, **ToolWindow** and the rest. It needs nothing else.

Its *Build Output Path* is `${AppData}\twinbasic\addins\${Architecture}\${ProjectName}.${FileExtension}`, so a build writes the add-in into your own add-ins folder, as `%APPDATA%\twinBASIC\addins\win32\WaynesWorldAddInTest1.dll` or `%APPDATA%\twinBASIC\addins\win64\WaynesWorldAddInTest1.dll`, depending on the project's build target. To run it:

1. Open the sample and build it.
2. Restart the IDE. It loads the add-in as it starts. Restarting the compiler loads the add-in again as well.
3. Open a project. The add-in sets itself up when the project has loaded, so its two toolbar buttons appear at the right-hand end of the toolbar then.

To remove the add-in, close the IDE and delete the DLL from `%APPDATA%\twinBASIC\addins\win32` and `%APPDATA%\twinBASIC\addins\win64`. The IDE keeps the file open once it has loaded it, so building the sample again in the same IDE fails; [Rebuilding an addin the IDE has loaded](../../tB/Packages/tbIDE/#rebuilding-an-addin-the-ide-has-loaded) shows how to avoid that. [Add Ins](../../tB/IDE/AddIns/) says where the IDE looks for add-ins and what the DEBUG CONSOLE says when one does not load.

Several of the buttons act at once on the project or the editor they find: *Close*, *Clean*, and the two that replace text in the active editor. Try them on a project that you can afford to change.

## The entry point

The IDE finds an add-in through one exported function. The sample declares it in a module:

```tb inert=excerpt
Module MainModule
    [DllExport]
    Public Function tbCreateCompilerAddin(ByVal Host As Host) As AddIn
        Return New WaynesWorldAddin(Host)
    End Function
End Module
```

The [**DllExport**](../../tB/Core/Attributes#dllexport) attribute makes the function visible in the DLL's exports. The IDE calls it once, when it loads the DLL, and passes the [**Host**](../../tB/Packages/tbIDE/Host) --- the root of everything an add-in can reach. The function returns an object that implements the [**AddIn**](../../tB/Packages/tbIDE/AddIn) interface. Every other sample in the series starts with the same module and changes only the name of the class.

The sample's comment above the `Return` says that the IDE releases the object when it disables or closes the add-in. The IDE has no such step. It ends the compiler's process whenever the compiler restarts, so the add-in's `Class_Terminate` does not run, and a new object is made from the DLL on disk. Do not put clean-up code in `Class_Terminate`; see [Building and loading an addin](../../tB/Packages/tbIDE/#building-and-loading-an-addin).

## The add-in class

The class that the function returns holds the add-in's state:

```tb
Private Class WaynesWorldAddin
    Implements AddIn

    Private WithEvents Host As Host
    Private WithEvents Button1 As Button
    Private WithEvents Button2 As Button
    Private WithEvents myToolWindow As ToolWindow

    Public Sub New(ByVal Host As Host)
        Set Me.Host = Host
    End Sub

    Private Property Get AddIn_Name() As String
        Return "WaynesWorld AddIn"
    End Property
```

Four things are worth learning from it:

- [**Implements**](../../tB/Core/Implements) **AddIn** is the contract. The interface has one member, the read-only [**Name**](../../tB/Packages/tbIDE/AddIn#name). The IDE shows it in the **Add-Ins** menu of the IDE's menu bar.
- The constructor is a [**Sub New**](../../tB/Core/Class) that keeps the **Host** the entry point passed in. The parameter has the same name as the field, so `Set Me.Host = Host` separates the two.
- The fields are declared [**WithEvents**](../../tB/Core/WithEvents) because each of these classes raises events. A `WithEvents` field is what lets a procedure named `Host_OnProjectLoaded` or `Button1_OnClick` receive them.
- The classes are all CoClasses that the IDE supplies. The add-in never makes one with `New`; it receives each from the **Host**, or from an object the **Host** gave it.

## Starting up in OnProjectLoaded

An add-in does its set-up in the **Host**'s [**OnProjectLoaded**](../../tB/Packages/tbIDE/Host#onprojectloaded) event, the first moment the IDE accepts extensibility commands. The sample's handler does two jobs. First it prints a few facts to the DEBUG CONSOLE:

```tb
Private Sub Host_OnProjectLoaded()
    With Host.DebugConsole
        .PrintText("[WaynesWorldAddin] Host.CompilerVersion: " & Host.CompilerVersion)
        .PrintText("[WaynesWorldAddin] Host.IDEWindowHandle: " & Hex(Host.IDEWindowHandle))
        .PrintText("[WaynesWorldAddin] ProjectPath: " & Host.CurrentProject.Path)
        .PrintText("[WaynesWorldAddin] ProjectName: " & Host.CurrentProject.Name)
    End With
```

[**DebugConsole.PrintText**](../../tB/Packages/tbIDE/DebugConsole#printtext) writes one line to the DEBUG CONSOLE, which the IDE and every add-in share. The sample starts each line with the add-in's name in brackets, which is the convention the reference recommends, so that a reader can tell whose line it is. [**CompilerVersion**](../../tB/Packages/tbIDE/Host#compilerversion), [**IDEWindowHandle**](../../tB/Packages/tbIDE/Host#idewindowhandle), and the [**Path**](../../tB/Packages/tbIDE/Project#path) and [**Name**](../../tB/Packages/tbIDE/Project#name) of the [**CurrentProject**](../../tB/Packages/tbIDE/Host#currentproject) are read-only properties.

Then the handler adds the toolbar buttons.

## Toolbar buttons

The IDE has one toolbar, and an add-in reaches it as `Host.Toolbars(0)`:

```tb
    With Host.Toolbars(0)
        .AddSplitter()

        Dim ButtonIconData() As Byte
        ButtonIconData = LoadResDataInternal("button1.png", "ICONS")
        Set Button1 = .AddButton("TestImageButton", "Test Image Button", ButtonIconData)
        .AddSplitter()

        Set Button2 = .AddButton("ShowToolWindow", "WaynesToolWindow")
    End With
End Sub
```

[**AddSplitter**](../../tB/Packages/tbIDE/Toolbar#addsplitter) draws a vertical bar between groups of buttons. [**AddButton**](../../tB/Packages/tbIDE/Toolbar#addbutton) takes an identifier, a caption and, optionally, an icon as an array of bytes, and returns the [**Button**](../../tB/Packages/tbIDE/Button) object that the sample keeps in its `WithEvents` field. A button with an icon shows the icon, and the caption becomes its tooltip. A button without one shows its caption.

The icon is the sample's own resource. The project's Resources folder holds `button1.png` in an `ICONS` group, and `LoadResDataInternal` returns its bytes. The add-in projects use `LoadResDataInternal` and not `LoadResData`, because `LoadResData` belongs to the VB package, which an add-in project does not reference.

The button then raises [**OnClick**](../../tB/Packages/tbIDE/Button#onclick). The first button's handler shows a message box:

```tb check_build
Private Sub Button1_OnClick()
    Host.ShowMessageBox("You clicked the image button!", "OK", "News alert...")
End Sub
```

[**ShowMessageBox**](../../tB/Packages/tbIDE/Host#showmessagebox) takes the text, the captions of the buttons separated by `|`, and the title. It returns the zero-based index of the button that was pressed, or `-1` when the box was closed without choosing one. The sample's *ShowMessageBox* button in the tool window shows all of it:

```tb check_build
Select Case Host.ShowMessageBox("Hello there from WaynesWorldAddIn!", "button1|button2|button3", "Choose an option")
    Case 0
        Host.ShowMessageBox("you selected button1", "ok", "option")
    Case 1
        Host.ShowMessageBox("you selected button2", "ok", "option")
    Case 2
        Host.ShowMessageBox("you selected button3", "ok", "option")
    Case -1
        Host.ShowMessageBox("you closed the message box", "ok", "option")
End Select
```

[**ShowMessageBox**](../../tB/Packages/tbIDE/Host#showmessagebox) is for a question the user has to answer. The sample's *ShowNotification* button calls [**ShowNotification**](../../tB/Packages/tbIDE/Host#shownotification), which shows a message that does not wait for an answer and needs no reaction.

## A tool window built from HTML elements

The second button's handler makes the tool window. A tool window is an IDE pane whose contents are HTML, and the add-in builds the HTML through objects:

```tb check_build
Private Sub Button2_OnClick()
    Set myToolWindow = Host.ToolWindows.Add("WaynesToolWindow", "WaynesWindowData")
    With myToolWindow
        .Title = "WaynesToolWindow Title!"
        With .RootDomElement
            ' ... properties and child elements ...
        End With

        ' Toolwindows are initially created invisible
        .Visible = True
    End With
End Sub
```

[**ToolWindows.Add**](../../tB/Packages/tbIDE/ToolWindows#add) takes a name and an identifier. The IDE uses the identifier to remember the pane's size and position between sessions, and it keeps one pane for each identifier: a second **Add** with the same identifier returns the same pane, emptied. So a second click on the toolbar button builds the window again from the start; it does not make a second window. A pane starts invisible, which is why the handler ends by setting [**Visible**](../../tB/Packages/tbIDE/ToolWindow#visible) to **True**.

Inside the window, [**RootDomElement**](../../tB/Packages/tbIDE/ToolWindow#rootdomelement) is the top [**HtmlElement**](../../tB/Packages/tbIDE/HtmlElement). Its [**ChildDomElements**](../../tB/Packages/tbIDE/HtmlElement#childdomelements) collection makes new elements with [**Add**](../../tB/Packages/tbIDE/HtmlElements#add), which takes an `id` and a tag name:

```tb inert=excerpt
With .ChildDomElements.Add("mySeperator1", "h1")
    With .Properties
        .style.textAlign = "center"
        .innerText = " --- CURRENT PROJECT ---"
    End With
End With
```

### Properties are resolved when the program runs

`.style.textAlign` and `.innerText` are not members that the tbIDE package declares. The [**Properties**](../../tB/Packages/tbIDE/HtmlElement#properties) object is *COM-extensible*, which means that the IDE looks each name up in the live page when the program runs. Any property that an HTML element of that tag has works, and so does any CSS property under `.style`. The compiler does not check the names, so a misspelt `.innerTxt` is not an error at compile time. [Dynamic DOM property resolution](../../tB/Packages/tbIDE/#dynamic-dom-property-resolution) describes the mechanism, and the property names themselves are those of the web platform, for which MDN is the reference.

[**Properties**](../../tB/Packages/tbIDE/HtmlElement#properties) is also the element's default member, so `element.style` means `element.Properties.style`. The sample writes `.Properties` out in a `With` block.

The window's own root gets a layout this way:

```tb inert=excerpt
With .Properties
    .style.display = "flex"
    .style.flexDirection = "column"
    .style.gap = "10px"
    .style.margin = "10px"
    .suggestedWidth = "350px"
    .suggestedHeight = "600px"
End With
```

`suggestedWidth` and `suggestedHeight` are hints for the first time the window opens as a floating window. After that the IDE remembers the size that the user chose. See [Suggested initial size](../../tB/Packages/tbIDE/ToolWindow#suggested-initial-size).

> [!NOTE]
> Showing a tool window sets the root's `display` to `block`, which replaces the `flex` that the sample gave it, so the `flexDirection` and `gap` set on the root have no effect. A flex or grid layout goes on a child element; see [**Visible**](../../tB/Packages/tbIDE/ToolWindow#visible).

### Listening for clicks

A `div` is not a button, so the sample styles each one to look like one --- a gradient, a border, rounded corners, a pointer cursor --- and then attaches a listener:

```tb inert=excerpt
With .ChildDomElements.Add("myButton1", "div")
    With .Properties
        .style.backgroundImage = cssButtonBackgroundImage
        .style.border = "2px solid grey"
        .style.borderRadius = "10px"
        .style.padding = "5px"
        .style.color = "white"
        .style.cursor = "pointer"
        .innerText = "1. CurrentProject.Name (property-get)"
    End With
    .AddEventListener("click", AddressOf CurrentProjectNameClick)
End With
```

[**AddEventListener**](../../tB/Packages/tbIDE/HtmlElement#addeventlistener) takes the name of a DOM event and the [**AddressOf**](../../tB/Core/AddressOf) a procedure. The procedure must take one parameter, an [**HtmlEventProperties**](../../tB/Packages/tbIDE/HtmlEventProperties):

```tb check_build
Private Sub CurrentProjectNameClick(ByVal eventInfo As HtmlEventProperties)
    Host.ShowMessageBox("Host.CurrentProject.Name: " & vbCrLf & vbCrLf & Host.CurrentProject.Name, "OK", "Addin message...")
End Sub
```

The `eventInfo` parameter is the add-in's view of the JavaScript event object. These handlers ignore it, but the text box in the window uses it. It is made inside a `div` next to a label, with a `keyup` listener:

```tb inert=excerpt
With .ChildDomElements.Add("myExpressionBox", "input")
    With .Properties
        .type = "text"
        .value = "10.5 * 4"
    End With
    .AddEventListener("keyup", AddressOf CurrentProjectKeyUp)
End With
```

```tb check_build
Private Sub CurrentProjectKeyUp(ByVal eventInfo As HtmlEventProperties)
    If eventInfo.key = "Enter" Then
        On Error GoTo ErrorHandler
        Host.ShowMessageBox(Host.CurrentProject.Evaluate(eventInfo.target.value), "OK", "Host.CurrentProject.Evaluate RESULT:")
    End If
    Exit Sub
ErrorHandler:
    Host.ShowMessageBox("ERROR " & Err.Number & vbCrLf & vbCrLf & Err.Description, "OK", "ERROR")
End Sub
```

`eventInfo.key` and `eventInfo.target.value` are the key and the text of the element that raised the event, as the browser reports them. They are resolved by name at run time, in the same way as the element's properties.

The handler hands the text to [**Project.Evaluate**](../../tB/Packages/tbIDE/Project#evaluate), which evaluates an expression as if it had been typed into the DEBUG CONSOLE, and shows the answer. An expression that fails raises a run-time error, which the handler reports with [**On Error GoTo**](../../tB/Core/On-Error), `Err.Number` and `Err.Description`.

## What each button shows

The rest of the window repeats the pattern. Each `div` calls one member and shows its result in a message box or the DEBUG CONSOLE:

| Group | Members the buttons call |
|---|---|
| Current project | [**Name**](../../tB/Packages/tbIDE/Project#name), [**Path**](../../tB/Packages/tbIDE/Project#path), [**Save**](../../tB/Packages/tbIDE/Project#save), [**Close**](../../tB/Packages/tbIDE/Project#close), [**Build**](../../tB/Packages/tbIDE/Project#build), [**Clean**](../../tB/Packages/tbIDE/Project#clean), [**Evaluate**](../../tB/Packages/tbIDE/Project#evaluate) |
| DEBUG CONSOLE | [**PrintText**](../../tB/Packages/tbIDE/DebugConsole#printtext), [**Clear**](../../tB/Packages/tbIDE/DebugConsole#clear), [**SetFocus**](../../tB/Packages/tbIDE/DebugConsole#setfocus) |
| General | [**ShowNotification**](../../tB/Packages/tbIDE/Host#shownotification), [**ShowMessageBox**](../../tB/Packages/tbIDE/Host#showmessagebox) |
| Active editor | [**Path**](../../tB/Packages/tbIDE/Editor#path), [**Close**](../../tB/Packages/tbIDE/Editor#close), [**Save**](../../tB/Packages/tbIDE/Editor#save), [**SetFocus**](../../tB/Packages/tbIDE/Editor#setfocus), [**IsDirty**](../../tB/Packages/tbIDE/Editor#isdirty), and, for a code pane, [**ExecuteMonacoCommand**](../../tB/Packages/tbIDE/CodeEditor#executemonacocommand), [**SelectedText**](../../tB/Packages/tbIDE/CodeEditor#selectedtext) and [**Text**](../../tB/Packages/tbIDE/CodeEditor#text) |

The last group introduces one more idea.

## The active editor and the cast to CodeEditor

`Host.ActiveEditors(0)` is the editor that has the focus. It is an [**Editor**](../../tB/Packages/tbIDE/Editor), which has the members that every editor has. A code pane is also a [**CodeEditor**](../../tB/Packages/tbIDE/CodeEditor), which adds the selection, the text, and a direct line to the Monaco editor that the code pane is built on. The sample assigns the one to the other:

```tb check_build
Private Sub ActiveEditorShowFindClick(ByVal eventInfo As HtmlEventProperties)
    Dim CodeEditor As CodeEditor = Host.ActiveEditors(0)
    CodeEditor.ExecuteMonacoCommand("actions.find")
End Sub
```

[**ExecuteMonacoCommand**](../../tB/Packages/tbIDE/CodeEditor#executemonacocommand) passes a command name to Monaco: `actions.find` opens its Find widget, and `closeFindWidget` closes it. The names come from Monaco's documentation. The sample's other editor buttons read and replace [**SelectedText**](../../tB/Packages/tbIDE/CodeEditor#selectedtext) and [**Text**](../../tB/Packages/tbIDE/CodeEditor#text).

## Shortcuts the sample takes

A sample that shows twenty members cannot also be careful about each. Three of its habits should not go into real code.

**The cast is not guarded.** `Host.ActiveEditors.Count` is 0 when no editor is open, and the active editor is not always a code pane. The sample assumes both are fine. Check first, as the reference shows under [Castability](../../tB/Packages/tbIDE/Editor#castability):

```tb check_build
Private Sub ActiveEditorShowFindClick(ByVal eventInfo As HtmlEventProperties)
    If Host.ActiveEditors.Count > 0 Then
        If TypeOf Host.ActiveEditors(0) Is CodeEditor Then
            Dim codeEd As CodeEditor = Host.ActiveEditors(0)
            codeEd.ExecuteMonacoCommand("actions.find")
        End If
    End If
End Sub
```

**Every button repeats the same block.** The six lines of style, and the `Add` and `AddEventListener` calls around them, appear once for each of the buttons. One procedure that takes the parent, the identifier, the caption and the handler removes all of it, and a new button becomes one line:

```tb inert=excerpt
Private Sub AddCommandButton(ByVal Parent As HtmlElement, ByVal Id As String, _
                             ByVal Caption As String, ByVal Handler As LongPtr)
    With Parent.ChildDomElements.Add(Id, "div")
        With .Properties
            .style.border = "2px solid grey"
            .style.borderRadius = "10px"
            .style.padding = "5px"
            .style.cursor = "pointer"
            .innerText = Caption
        End With
        .AddEventListener("click", Handler)
    End With
End Sub

' in Button2_OnClick:
AddCommandButton(.RootDomElement, "myButton1", "1. CurrentProject.Name", AddressOf CurrentProjectNameClick)
```

A style sheet is the better home for the look. [**ToolWindow.ApplyCss**](../../tB/Packages/tbIDE/ToolWindow#applycss) applies one to the whole window, and [Sample 13](IDE-Addin-ListView) does so.

**The toolbar identifiers are not unique.** The toolbar is shared with the IDE and with every other add-in. The reference asks for an identifier that names the add-in, such as `"MyAddIn.RefreshButton"`. This sample's `"TestImageButton"` and `"ShowToolWindow"` are not that, and the samples 11 to 14 use `"ShowToolWindow"` too, so loading more than one of them puts several buttons with one identifier in the toolbar. Prefix the identifier with the add-in's name:

```tb inert=excerpt
Set Button2 = .AddButton("WaynesWorld.ShowToolWindow", "WaynesToolWindow")
```

## Where to go next

- [Sample 11](IDE-Addin-Chart) adds a timer and a chart to a tool window.
- [Sample 13](IDE-Addin-ListView) shows a list in a tool window and a style sheet kept in the project.
- The [tbIDE reference](../../tB/Packages/tbIDE/) has a page for every class used here, starting with [**Host**](../../tB/Packages/tbIDE/Host), [**ToolWindow**](../../tB/Packages/tbIDE/ToolWindow) and [**HtmlElement**](../../tB/Packages/tbIDE/HtmlElement).
- [Add Ins](../../tB/IDE/AddIns/) describes how the IDE loads add-ins.
