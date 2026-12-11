---
title: "Sample 12: twinBASIC IDE Addin (Monaco)"
parent: Samples
grand_parent: Tutorials
nav_order: 15
permalink: /Tutorials/Samples/IDE-Addin-Monaco
---

# Sample 12: twinBASIC IDE Addin (Monaco)
{: .no_toc }

Sample 12 puts a Monaco editor, the editor that the IDE itself uses for code, into a tool window of an add-in. The window starts with one line of HTML in it, and every change that the user makes prints the whole text to the DEBUG CONSOLE. The sample is short, and it teaches three things: the `"monaco"` element tag, how an add-in configures the editor and reads its text, and the one rule about events that surprises people, which is that a listener belongs on the editor and not on the element.

![The tool window "Monaco Editor in a ToolWindow", holding one line of HTML, <div> Change Me and watch the DEBUG CONSOLE </div>, with syntax colouring and a line number.](Images/Sample_12.png){:width="640" height="130"}

The project is the folder [Sample 12. twinBASIC IDE Addin (Monaco)](https://github.com/twinbasic/samples/tree/main/Sample%2012.%20%20%20%20twinBASIC%20IDE%20Addin%20%28Monaco%29) of the samples repository. In the IDE, open it from **New / Open Project**, in the **Samples** section; [Samples](../../tB/IDE/Starting/Samples) says how a sample opens.

- TOC
{:toc}

## What it needs and how to run it

The project is a Standard DLL that references the [tbIDE package](../../tB/Packages/tbIDE/), and it needs nothing else. Its *Build Output Path* is `${AppData}\twinbasic\addins\${Architecture}\${ProjectName}.${FileExtension}`, so a build writes `WaynesWorldMonacoEditorTest1.dll` into your own add-ins folder, `%APPDATA%\twinBASIC\addins\win32` or `%APPDATA%\twinBASIC\addins\win64`, depending on the build target. To run it:

1. Open the sample and build it.
2. Restart the IDE, which loads the add-in as it starts.
3. Open a project. A toolbar button, *Custom Monaco Editor*, appears at the right-hand end of the toolbar. It opens a tool window, *Monaco Editor in a ToolWindow*. Edit the text in the window and watch the DEBUG CONSOLE.

To remove the add-in, close the IDE and delete the DLL from `%APPDATA%\twinBASIC\addins\win32` and `%APPDATA%\twinBASIC\addins\win64`. Building the sample again in an IDE that has loaded it fails; [Rebuilding an addin the IDE has loaded](../../tB/Packages/tbIDE/#rebuilding-an-addin-the-ide-has-loaded) explains how to avoid that. [Add Ins](../../tB/IDE/AddIns/) says where the IDE looks for add-ins.

## The same skeleton

The entry point, the class that implements **AddIn**, and the toolbar button that opens the tool window are as in [Sample 10](IDE-Addin), and this page does not repeat them. The class has one field that Sample 10's does not have, a reference to the editor's element:

```tb check_build
Private monacoDivElement As HtmlElement
```

## An editor is an element with a custom tag

The button's handler makes the window, and gives its root one child. The child's tag is `"monaco"`:

```tb
Set monacoDivElement = .ChildDomElements.Add("myMonacoEditor", "monaco")
With monacoDivElement
    With .Properties
        .style.overflow = "hidden"
        .style.backgroundColor = "white"
        .style.height = "100%"
        .style.width = "100%"
```

[**HtmlElements.Add**](../../tB/Packages/tbIDE/HtmlElements#add) takes the HTML tags and tags of the IDE's own, one of which [Sample 11](IDE-Addin-Chart) used for `"chartjs"`. A `"monaco"` element is a complete Monaco editor. The `style` lines make it fill the window.

## Configuring the editor

The element has an extra property, `editor`, which is the Monaco editor. Its methods follow the names of Monaco's own API, and Monaco's documentation describes the options. As with `style`, a name is looked up when the program runs; see [Dynamic DOM property resolution](../../tB/Packages/tbIDE/#dynamic-dom-property-resolution).

```tb inert=excerpt
.editor.setOption("language", "html")
.editor.setOption("fontSize", "16px")
.editor.setValue("<div> Change Me and watch the DEBUG CONSOLE </div>")
```

`setOption` sets an option of the editor by name, and `setValue` replaces its text. The text is HTML, so the sample sets the `language` option to `"html"`, which makes Monaco treat the text as HTML. The editor's text is read back with `getValue`, as the handler below does.

## Events belong to the editor

The sample listens for changes to the text. The comment above the call says where the listener goes:

```tb inert=excerpt
' note: add monaco event handlers to the editor, not the DOM element
.editor.AddEventListener("onDidChangeModelContent", AddressOf ChangedMonacoContent)
```

`onDidChangeModelContent` is an event of Monaco's editor, and the call registers it on `.editor`. The element, `monacoDivElement`, has its own [**AddEventListener**](../../tB/Packages/tbIDE/HtmlElement#addeventlistener), and a listener for this event registered there is never reached. The rule holds for every custom tag: an event that the widget raises is registered on the widget's property (`.editor`, and `.chart` or `.listview` for the other tags), and an ordinary DOM event such as `click` is registered on the element. The reference states it as a warning under [**AddEventListener**](../../tB/Packages/tbIDE/HtmlElement#addeventlistener).

The listener is a procedure with the usual signature:

```tb check_build
Private Sub ChangedMonacoContent(ByVal eventInfo As HtmlEventProperties)
    Host.DebugConsole.PrintText("ChangedMonacoContent: " & monacoDivElement.Properties.editor.getValue())
End Sub
```

It ignores `eventInfo` and asks the editor for its text through the field it kept, which is why the sample holds `monacoDivElement` in a field: the handler is a separate procedure, and has no `With` block to take the element from.

## Two ways to get a Monaco editor

An add-in meets Monaco in two forms, and they should not be confused:

- The IDE's own code panes are Monaco editors. An add-in reaches the active one as a [**CodeEditor**](../../tB/Packages/tbIDE/CodeEditor) from `Host.ActiveEditors(0)`, and drives it with members such as [**SelectedText**](../../tB/Packages/tbIDE/CodeEditor#selectedtext) and [**ExecuteMonacoCommand**](../../tB/Packages/tbIDE/CodeEditor#executemonacocommand). [Sample 10](IDE-Addin#the-active-editor-and-the-cast-to-codeeditor) uses them, and [Sample 16](IDE-Addin-TODO-Widgets) puts widgets into a code pane.
- A `"monaco"` element, as in this sample, is an editor of the add-in's own, in a window of the add-in's own. It is not tied to a file of the project. The add-in decides what the text means.

## Shortcuts the sample takes

**The colours do not follow the theme.** The sample sets the editor's background to `"white"`. [Sample 11](IDE-Addin-Chart#shortcuts-the-sample-takes) shows how to choose a colour from the theme and change it when the user changes the theme.

**Each change prints the whole text.** For one line of HTML that costs nothing. An add-in that does real work for each change, such as parsing the text, should wait until the typing pauses, as [Sample 15](IDE-Addin-GlobalSearch#waiting-until-the-typing-stops) does for its search, and then read the text once.

## Where to go next

- [Sample 13](IDE-Addin-ListView) shows a list in a tool window, and how inline HTML sends events of its own back to the add-in.
- [**HtmlElement**](../../tB/Packages/tbIDE/HtmlElement), [**CodeEditor**](../../tB/Packages/tbIDE/CodeEditor) and [**ToolWindow**](../../tB/Packages/tbIDE/ToolWindow) in the tbIDE reference.
