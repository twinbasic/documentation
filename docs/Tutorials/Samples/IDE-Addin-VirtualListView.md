---
title: "Sample 14: twinBASIC IDE Addin (VirtualListView)"
parent: Samples
grand_parent: Tutorials
nav_order: 17
permalink: /Tutorials/Samples/IDE-Addin-VirtualListView
---

# Sample 14: twinBASIC IDE Addin (VirtualListView)
{: .no_toc }

Sample 14 shows a list of five million rows in a tool window. The add-in never builds the rows in advance. The list asks the add-in for the HTML of a row at the moment it needs to show it, and a click on a row marks that row as selected. The sample teaches the `"virtuallistview"` element, the event that asks for a row, the way an add-in answers it, and how it tells the list that a row has changed.

The project is the folder [Sample 14. twinBASIC IDE Addin (VirtualListView)](https://github.com/twinbasic/samples/tree/main/Sample%2014.%20%20%20%20twinBASIC%20IDE%20Addin%20%28VirtualListView%29) of the samples repository. In the IDE, open it from **New / Open Project**, in the **Samples** section; [Samples](../../tB/IDE/Starting/Samples) says how a sample opens.

- TOC
{:toc}

## What it needs and how to run it

The project is a Standard DLL that references the [tbIDE package](../../tB/Packages/tbIDE/), and it needs nothing else. Its resources are an `ICONS` group with the toolbar icon and a `STYLESHEETS` group with a short `styles.css`. Its *Build Output Path* is `${AppData}\twinbasic\addins\${Architecture}\${ProjectName}.${FileExtension}`, so a build writes `WaynesVirtualListViewAddIn.dll` into your own add-ins folder, `%APPDATA%\twinBASIC\addins\win32` or `%APPDATA%\twinBASIC\addins\win64`, depending on the build target. To run it:

1. Open the sample and build it.
2. Restart the IDE, which loads the add-in as it starts.
3. Open a project. A toolbar button, *Show VirtualListView*, appears at the right-hand end of the toolbar. It opens a tool window whose title says it has 5 million items. Scroll the list, and click a row.

<!-- test: none -- the sample's own defect, not twinBASIC's (owner); recorded in WIP.SampleBugs.md -->
> [!WARNING] BETA 1063
> The list draws every row as the text `[object Promise]`, and no row shows the `This is item N` text that the sample's `onAsyncGetItemHTML` handler answers with through `setAsyncResult`. The 5 million rows are there, the wheel moves through them, and a click on a row reaches the add-in, which prints `ClickedItem: <index>` in the DEBUG CONSOLE. Only the text of the rows is wrong.

![The tool window "VirtualListview in a ToolWindow (5 million items)": every row reads [object Promise].](Images/Sample_14.png){:width="350" height="200"}

To remove the add-in, close the IDE and delete the DLL from `%APPDATA%\twinBASIC\addins\win32` and `%APPDATA%\twinBASIC\addins\win64`. Building the sample again in an IDE that has loaded it fails; [Rebuilding an addin the IDE has loaded](../../tB/Packages/tbIDE/#rebuilding-an-addin-the-ide-has-loaded) explains how to avoid that. [Add Ins](../../tB/IDE/AddIns/) says where the IDE looks for add-ins.

## Why a virtual list

[Sample 13](IDE-Addin-ListView) fills its list by calling `addItem` once for each row, with the row's HTML. That suits a few dozen rows. Five million rows would mean five million strings made before the window opens, and most of them never seen. A *virtual* list inverts the arrangement. The add-in says how many rows there are, and the list asks for the HTML of a row only when the row comes into view.

| | `"listview"` ([Sample 13](IDE-Addin-ListView)) | `"virtuallistview"` (this sample) |
|---|---|---|
| The add-in supplies | the HTML of every row, with `addItem` | the number of rows, with `setItemCount` |
| A row's HTML is made | when the add-in adds the row | when the list asks for it |

## Setting up the list

The skeleton is that of [Sample 10](IDE-Addin), with the window, its style sheet and the list made as in Sample 13. The differences are the tag, one call, and the events:

```tb inert=excerpt
Set listviewDivElement = .ChildDomElements.Add("myList", "virtuallistview")
With listviewDivElement
    With .Properties
        .style.height = "100%"
        .style.width = "100%"

        Set listview = .listview
        With listview
            .setShowScrollbarV(True)
            .setShowScrollbarH(False)

            .setItemCount(5000000)

            .AddEventListener("onAsyncGetItemHTML", AddressOf AsyncGetItemHTML)
            .AddEventListener("onClickItem", AddressOf ClickedItem)
        End With
    End With
End With
```

`"virtuallistview"` is another of the IDE's own element tags. Its `listview` property has the same members as a list's, and `setItemCount` is the one that gives the number of rows. As in Sample 13, the sample keeps the list in an **Object** variable, and the listeners are registered on `listview`, the property, not on the element.

## Answering the request for a row

`onAsyncGetItemHTML` is an *asynchronous* event. The IDE does not just tell the add-in that something happened. It asks a question, and waits for the answer to come back through the event object. The question is a row number, which arrives as `eventInfo.asyncArgument`, and the answer is the HTML of that row:

```tb inert=excerpt
Private Sub AsyncGetItemHTML(ByVal eventInfo As HtmlEventProperties)
    Dim index As Long = eventInfo.asyncArgument
    If index = SelectedIndex Then
        eventInfo.setAsyncResult("<div class='selectedItem'>This is item " & index & "</div>")
    Else
        eventInfo.setAsyncResult("<div class='unselectedItem'>This is item " & index & "</div>")
    End If
End Sub
```

`setAsyncResult` is not declared on [**HtmlEventProperties**](../../tB/Packages/tbIDE/HtmlEventProperties), as `index` and `asyncArgument` are not. It is resolved by name when the program runs, like every other name on the event; [Asynchronous events](../../tB/Packages/tbIDE/HtmlEventProperties#asynchronous-events-setasyncresult) describes the pair.

The handler runs for each row that the list needs, so the HTML it makes is the only HTML the sample ever builds for the list. The text of a row is `This is item` and its number, which stands in for what a real list would read from its own data. The class of the row's `div` depends on the state that the sample keeps itself:

```tb check_build
Private SelectedIndex As Long = 0
```

The list has no idea which row is selected. The add-in decides, and shows the decision by answering with a different class. The two classes are in the style sheet: `selectedItem` has a gradient background and white, bold text, and `unselectedItem` only has padding.

## Telling the list that a row has changed

A click raises the list's `onClickItem` event, with the row's `index`. The handler moves the selection, and then has to make the list ask again for the two rows that now look different:

```tb inert=excerpt
Private Sub ClickedItem(ByVal eventInfo As HtmlEventProperties)
    Host.DebugConsole.PrintText("ClickedItem: " & eventInfo.index)

    ' we inform the listview that an item has changed, using notifyChangedItem()
    ' this causes the internal cache to be updated, and GetItemHTML will be called again for it (when necessary)
    Dim previousSelectedIndex As Long = SelectedIndex
    SelectedIndex = eventInfo.index
    listview.notifyChangedItem(eventInfo.index)
    listview.notifyChangedItem(previousSelectedIndex)
End Sub
```

The list keeps the HTML it has been given; the sample's comment calls it the internal cache. Changing `SelectedIndex` alone would leave the old HTML of both rows in the cache. `notifyChangedItem` marks a row as out of date, and, as the sample's comment says, the list then asks for it again when it is needed. The handler calls it twice, once for the row that has become selected and once for the row that was selected before, which would otherwise keep its highlight.

## Shortcuts the sample takes

The sample takes few. The one that is worth knowing is the toolbar button's identifier, `"ShowToolWindow"`, which several of the add-in samples use: the toolbar is shared with the IDE and other add-ins, so name an identifier for the add-in, as [Sample 10](IDE-Addin#shortcuts-the-sample-takes) shows.

## Where to go next

- [Sample 15](IDE-Addin-GlobalSearch) uses a list of the first kind for search results, and reads the project's files to make them.
- The [**HtmlEventProperties**](../../tB/Packages/tbIDE/HtmlEventProperties) reference page, and the [**Datasheet**](../../tB/Packages/tbIDE/Datasheet) element, which is the IDE's grid for large tables of rows and columns, and answers its requests with an [**AsyncResultResolver**](../../tB/Packages/tbIDE/AsyncResultResolver).
