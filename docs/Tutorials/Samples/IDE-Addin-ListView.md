---
title: "Sample 13: twinBASIC IDE Addin (ListView)"
parent: Samples
grand_parent: Tutorials
nav_order: 16
permalink: /Tutorials/Samples/IDE-Addin-ListView
---

# Sample 13: twinBASIC IDE Addin (ListView)
{: .no_toc }

Sample 13 shows a list in a tool window. Each row is a piece of HTML that the add-in supplies, the icons come from a style sheet that is stored in the project, and the last row holds a text box and an *OK* button. A click on a row, a double-click that removes it, and a key pressed in the text box all reach twinBASIC as events. The sample teaches the `"listview"` element, a style sheet kept as a resource and applied with **ApplyCss**, the events of a list, and the `raiseEvent` helper that lets HTML inside a row send an event of its own back to the add-in.

![The tool window "Listview in a ToolWindow": a list of apps, each row with its icon, under a bold tip line.](Images/Sample_13.png){:width="350" height="600"}

The project is the folder [Sample 13. twinBASIC IDE Addin (ListView)](https://github.com/twinbasic/samples/tree/main/Sample%2013.%20%20%20%20twinBASIC%20IDE%20Addin%20%28ListView%29) of the samples repository. In the IDE, open it from **New / Open Project**, in the **Samples** section; [Samples](../../tB/IDE/Starting/Samples) says how a sample opens.

- TOC
{:toc}

## What it needs and how to run it

The project is a Standard DLL that references the [tbIDE package](../../tB/Packages/tbIDE/), and it needs nothing else. Its resources are in the project: an `ICONS` group with the toolbar icon, and a `STYLESHEETS` group with `styles.css`. Its *Build Output Path* is `${AppData}\twinbasic\addins\${Architecture}\${ProjectName}.${FileExtension}`, so a build writes `WaynesListViewAddIn.dll` into your own add-ins folder, `%APPDATA%\twinBASIC\addins\win32` or `%APPDATA%\twinBASIC\addins\win64`, depending on the build target. To run it:

1. Open the sample and build it.
2. Restart the IDE, which loads the add-in as it starts.
3. Open a project. A toolbar button, *Show ListView*, appears at the right-hand end of the toolbar. It opens a tool window, *Listview in a ToolWindow*. Click and double-click the rows, and watch the DEBUG CONSOLE.

To remove the add-in, close the IDE and delete the DLL from `%APPDATA%\twinBASIC\addins\win32` and `%APPDATA%\twinBASIC\addins\win64`. Building the sample again in an IDE that has loaded it fails; [Rebuilding an addin the IDE has loaded](../../tB/Packages/tbIDE/#rebuilding-an-addin-the-ide-has-loaded) explains how to avoid that. [Add Ins](../../tB/IDE/AddIns/) says where the IDE looks for add-ins.

## The same skeleton

The entry point, the class that implements **AddIn**, and the toolbar button are as in [Sample 10](IDE-Addin), and this page does not repeat them. The class holds the list's element, and a second field that holds the list itself:

```tb check_build
Private listviewDivElement As HtmlElement
Private listview As Object
```

## A list is an element with a custom tag

The list is an element with the tag `"listview"`, which is one of the IDE's own tags, as `"chartjs"` and `"monaco"` are in [Sample 11](IDE-Addin-Chart) and [Sample 12](IDE-Addin-Monaco). Its `listview` property is the list:

```tb
Set listviewDivElement = .ChildDomElements.Add("myList", "listview")
With listviewDivElement
    With .Properties
        .style.height = "100%"
        .style.width = "100%"

        Set listview = .listview
        With listview
            .setShowScrollbarV(True)
            .setShowScrollbarH(False)
```

The sample keeps the list in a variable declared **As Object**. The compiler knows nothing about the list's members, which the IDE provides, so the variable is late-bound, and the calls on it are resolved when the program runs, like the other properties of the element. A misspelt method name is a run-time error, not a compile-time one. [Dynamic DOM property resolution](../../tB/Packages/tbIDE/#dynamic-dom-property-resolution) describes this.

`setShowScrollbarV` and `setShowScrollbarH` turn the two scroll bars on and off, and the sample shows the vertical one always and the horizontal one never. [**addItem**](../../tB/Packages/tbIDE/#tool-window-dom-tags) adds a row. Its argument is a string of HTML:

```tb inert=excerpt
.addItem("<b>TIP: double click an item to remove it<b>")
.addItem("<div class='icon iconSnapchat'></div>Snapchat")
.addItem("<div class='icon iconTiktok'></div>Tiktok")
```

A row can hold anything that HTML can, so the sample puts a small `div` with a class in front of the text. The class draws the icon, and the next section says where it is defined.

The first row has a typing mistake, which does not stop it working: it ends with `<b>` where `</b>` was meant.

## A style sheet kept as a resource

A tool window's elements can be styled one property at a time, as in Sample 10, but a list of rows needs rules for classes. The sample keeps the rules in a style sheet, `styles.css`, in the project's Resources, and applies it:

```tb inert=excerpt
Dim myCss As String = StrConv(LoadResDataInternal("styles.css", "STYLESHEETS"), VbStrConv.vbFromUTF8)
.ApplyCss(myCss)
```

`LoadResDataInternal` returns the resource as an array of bytes, found by its name and its group. The file is UTF-8 text, so [**StrConv**](../../tB/Modules/Strings/StrConv) with `vbFromUTF8` makes a **String** of it. [**ApplyCss**](../../tB/Packages/tbIDE/ToolWindow#applycss) then adds the rules to the window, where they apply to every element inside it.

The rules do three jobs:

- A row, `#myList div.listItem`, gets a bottom border and padding. The comment in the file says that every row of a list view has the class `listItem`.
- The classes `.icon` and `.iconSnapchat`, `.iconTiktok` and so on, draw the icons. Each icon is an SVG picture written into the file as a `data:` address, which is why the file is large and why the project needs no picture files.
- `#dataEntry` and `#buttonOK` style the text box and the button of the last row.

The hover rule, `#myList div.listitem:hover`, writes the class in lower case where the first rule writes `listItem`. CSS class names are case-sensitive in a page that is in standards mode, so spell a class the same way in every rule.

## Events from the list

The list raises events of its own. The sample registers two:

```tb inert=excerpt
.AddEventListener("onClickItem", AddressOf ClickedItem)
.AddEventListener("onDblClickItem", AddressOf DblClickedItem)
```

The listener is registered on `listview`, the property, and not on the element. This is the rule of [Sample 12](IDE-Addin-Monaco#events-belong-to-the-editor): the events of a custom widget belong to the widget. The handlers have the usual signature, and they read the `index` of the row from the event:

```tb inert=excerpt
Private Sub ClickedItem(ByVal eventInfo As HtmlEventProperties)
    Host.DebugConsole.PrintText("ClickedItem: " & eventInfo.index & " ['" & listview.getItem(eventInfo.index) & "']")
End Sub

Private Sub DblClickedItem(ByVal eventInfo As HtmlEventProperties)
    Host.DebugConsole.PrintText("DblClickedItem: " & eventInfo.index & " ['" & listview.getItem(eventInfo.index) & "']")
    listview.removeItem(eventInfo.index)
End Sub
```

`getItem` returns the HTML of the row at an index, and `removeItem` removes the row. [**HtmlEventProperties**](../../tB/Packages/tbIDE/HtmlEventProperties) says that the fields of `eventInfo` are resolved by name when the program runs, and that `index` is the field the IDE gives for the events of a list.

## Events from the HTML of a row

The last row has a text box and a button, which are not elements that the add-in made with `Add`. They are part of the HTML string that `addItem` was given:

```tb inert=excerpt
.addItem("Enter something: <input id='dataEntry' onkeydown='raiseEvent(""dataEntryKeyDown"", event, true)'/><div id='buttonOK' onclick='raiseEvent(""buttonOKClicked"", event, true)'>OK</div>")
```

(The doubled quotation marks are twinBASIC's way to write one inside a string.) A row that the add-in could not reach with `AddEventListener` still has to tell the add-in about a key or a click, and `raiseEvent` is how. It is a JavaScript function that the IDE puts in the page, so it is available to inline handlers in the HTML of a row and has no twinBASIC declaration:

```js
raiseEvent(eventName, event, stopPropagation, ...customData)
```

The first argument is a name that the add-in chooses. The second is the DOM event, and the third says whether the event should stop travelling up the page. Any further arguments are *custom data*, which [Sample 15](IDE-Addin-GlobalSearch) and [Sample 16](IDE-Addin-TODO-Widgets) use. The add-in listens for the name, on the list:

```tb inert=excerpt
.AddEventListener("dataEntryKeyDown", AddressOf DataEntryKeyDown)
.AddEventListener("buttonOKClicked", AddressOf ButtonOKClicked)
```

> [!NOTE]
> **raiseEvent** works only inside a list view, a virtual list view, or a widget that **CodeEditor.AddMonacoWidget** adds. It passes the event to the widget that contains the HTML, so the listener goes on the widget, as here. See [**AddEventListener**](../../tB/Packages/tbIDE/HtmlElement#addeventlistener).

## Reading an element by its selector

When the user presses Enter in the text box, the handler wants the text that was typed. The text box has no `HtmlElement` object, so the sample asks the window:

```tb check_build
Private Sub DataEntryKeyDown(ByVal eventInfo As HtmlEventProperties)
    Host.DebugConsole.PrintText("DataEntryKeyDown: [" & eventInfo.target.id & "] key: " & eventInfo.key)
    If eventInfo.key = "Enter" Then
        Host.ShowMessageBox(myToolWindow("#dataEntry").Value, "OK", "You typed...")
    End If
End Sub
```

`myToolWindow("#dataEntry")` uses the tool window's default member, which treats a string as a CSS selector and finds the element in the page. `#dataEntry` means the element whose `id` is `dataEntry`. `.Value` is the text it holds. [Tool-window default member](../../tB/Packages/tbIDE/ToolWindow#tool-window-default-member--jquery-style-child-lookup) describes the form.

For an element that the add-in itself added with **HtmlElements.Add**, [**GetChildElementById**](../../tB/Packages/tbIDE/ToolWindow#getchildelementbyid) finds it by its `id`. The text box here is part of a row's HTML, so the selector is the way to it.

## Where to go next

- [Sample 14](IDE-Addin-VirtualListView) is the same list for millions of rows, which are made only when they are shown.
- [Sample 15](IDE-Addin-GlobalSearch) fills a list with search results, and passes custom data from each result's HTML.
- The [**HtmlEventProperties**](../../tB/Packages/tbIDE/HtmlEventProperties) and [**ToolWindow**](../../tB/Packages/tbIDE/ToolWindow) reference pages.
