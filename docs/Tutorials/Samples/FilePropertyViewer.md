---
title: "Sample 8: FilePropertyViewer (CustomControls)"
parent: Samples
grand_parent: Tutorials
nav_order: 11
permalink: /Tutorials/Samples/FilePropertyViewer
---

# Sample 8: FilePropertyViewer (CustomControls)
{: .no_toc }

Sample 8 is a small program that asks the user for a file and lists the file's properties in a grid: the size, the dates, and every other property that the Windows shell holds for it. It joins two packages. The [**FileProps**](../../tB/Packages/Contributed/FileProps/) package reads the properties. The [**WaynesGrid**](../../tB/Packages/CustomControls/WaynesGrid/) control of the CustomControls package shows them. By the end of this page you know how to put a virtual grid on a form, how to feed it with data that you do not copy into it, how a package that is embedded in a project is used, and what the code should do that the sample does not.

![The FilePropertyViewer form open in the form designer: a title, a Choose File button, a grid with the columns Property Name and Property Value, and a CLOSE button.](Images/Sample_8.png){:width="760" height="729"}

The sample's folder is [Sample 8. FilePropertyViewer (CustomControls)](https://github.com/twinbasic/samples/tree/main/Sample%208.%20%20%20%20FilePropertyViewer%20%28CustomControls%29) in the samples repository. To open it in the IDE, choose **New / Open Project**, then **Samples**, and double-click the card **FilePropertyViewer (CustomControls)**; see [Samples](../../tB/IDE/Starting/Samples).

- TOC
{:toc}

## What it needs and how to run it

- **Start** (<kbd>F5</kbd>) runs the sample as it is. It is a Standard EXE and its startup object is the module `MainModule`.
- It needs nothing installed. The CustomControls package ships with the IDE, and the FileProps package is part of the project.
- The program reads one file that the user chooses, and writes nothing.

## How the sample is built

| Part | What it is |
|---|---|
| `MainModule` | `Sub Main`, which shows the form |
| `FilePropertiesForm` | A **WaynesForm** with a button, two labels, a grid and a **CLOSE** button |
| The package `FileProps` | The project's own copy of the FileProps package, under `Packages` in the Project Explorer |

`Sub Main` is the same as in [Sample 6](CustomControls): it opens the form modally with [**With**](../../tB/Core/With):

```tb inert=excerpt
Public Sub Main()
    With New FilePropertiesForm
        .Show(vbModal)
    End With
End Sub
```

The form's controls are [**WaynesButton**](../../tB/Packages/CustomControls/WaynesButton/) for the buttons, [**WaynesLabel**](../../tB/Packages/CustomControls/WaynesLabel) for the heading and for the path of the chosen file, and one **WaynesGrid**, `Grid`. The grid has two columns, **Property Name** and **Property Value**, that were made in the form designer, and a **RowCount** of 1.

## The FileProps package

FileProps is a package of the contributed set. Its author, Wayne Phillips, wrote it for an Access project in 2010 and 2011, and it works in twinBASIC for both 32 and 64 bits. This sample has the package inside the project, as a folder under **Packages**, with its own sources, change log and licence file, and the project's references list it as `FileProps`. A project can also take a package from the package server, as a linked package; see [Importing a package from TWINSERV](../../Features/Packages/Importing-TWINSERV) and [Linked packages](../../Features/Packages/Linked).

The package has three classes:

- [**FilePropertyExplorer**](../../tB/Packages/Contributed/FileProps/FilePropertyExplorer/) is a *predeclared* class. Its two functions, [**OpenFile**](../../tB/Packages/Contributed/FileProps/FilePropertyExplorer/OpenFile) for a given path and [**BrowseAndOpenFile**](../../tB/Packages/Contributed/FileProps/FilePropertyExplorer/BrowseAndOpenFile) for a path chosen in the file dialog of Windows, are called on the class name itself, with no variable to declare.
- [**FileProperties**](../../tB/Packages/Contributed/FileProps/FileProperties/) is the collection that they return, with [**Count**](../../tB/Packages/Contributed/FileProps/FileProperties/Count), [**FilePath**](../../tB/Packages/Contributed/FileProps/FileProperties/FilePath) and [**Item**](../../tB/Packages/Contributed/FileProps/FileProperties/Item), which takes an index from zero, a name or an ID.
- [**FileProperty**](../../tB/Packages/Contributed/FileProps/FileProperty/) is one property, with its [**Name**](../../tB/Packages/Contributed/FileProps/FileProperty/Name), its localized [**NameDesc**](../../tB/Packages/Contributed/FileProps/FileProperty/NameDesc), its [**Value**](../../tB/Packages/Contributed/FileProps/FileProperty/Value) as a **Variant**, and the same value as text in [**ValueDesc**](../../tB/Packages/Contributed/FileProps/FileProperty/ValueDesc).

The package also has a module, `Example`, whose procedure `DisplayInDebugConsole` prints the properties of a file to the DEBUG CONSOLE. It is the same thing as the form, without the form, and it shows the use of the three classes in the shortest way:

```tb inert=excerpt
Dim fileProperties As FileProperties
If Len(FilePath) > 0 Then
    Set fileProperties = FilePropertyExplorer.OpenFile(FilePath)
Else
    Set fileProperties = FilePropertyExplorer.BrowseAndOpenFile()
End If

Dim filePropertyIndex As Long
For filePropertyIndex = 0 To fileProperties.Count - 1
    With fileProperties.Item(filePropertyIndex)
        Debug.Print .Name, Tab(80), .ValueDesc
    End With
Next
```

## Choosing a file

The form keeps the collection in a private variable, `CurrentFileProperties`, so that the grid can read from it later. The **Choose File** button fills it, sets the label to the path, gives the grid one row for each property, and asks the grid to draw again:

```tb inert=excerpt
Private CurrentFileProperties As FileProperties

Private Sub ChooseFileButton_Click() Handles ChooseFileButton.Click
    Set CurrentFileProperties = FilePropertyExplorer.BrowseAndOpenFile
    FilePathLabel.Caption = CurrentFileProperties.FilePath
    Grid.RowCount = CurrentFileProperties.Count
    Grid.Repaint
End Sub
```

This procedure does not allow for a user who closes the file dialog without a choice. In that case **BrowseAndOpenFile** returns **Nothing**, as its reference page says, and the second line then fails with run-time error 91, "Object variable or With block variable not set". The same happens in the grid's handler on the first draw, which is why that handler has an error trap (see below). A procedure that handles the cancel keeps the file that is already shown:

```tb inert=excerpt
Private Sub ChooseFileButton_Click() Handles ChooseFileButton.Click
    Dim chosen As FileProperties = FilePropertyExplorer.BrowseAndOpenFile

    If chosen Is Nothing Then Exit Sub           ' the user cancelled

    Set CurrentFileProperties = chosen
    FilePathLabel.Caption = CurrentFileProperties.FilePath
    Grid.RowCount = CurrentFileProperties.Count
    Grid.Repaint
End Sub
```

Setting **RowCount** is what resizes the grid. The grid has no rows to fill in; it holds the number of them, and nothing else.

## A grid that asks for its data

A **WaynesGrid** does not store cell values. When it draws a cell, it raises the event [**GetCellText**](../../tB/Packages/CustomControls/WaynesGrid/#getcelltext) with the column number in *X* and the row number in *Y*, and the handler puts the text for that cell in *Value*. Only the cells that are visible are asked for, so a collection of any size is shown at once and the data stays where it is. The handler of the sample reads straight from the collection:

```tb inert=excerpt
Private Sub Grid_GetCellText(ByVal X As Long, ByVal Y As Long, Value As String) Handles Grid.GetCellText
    On Error GoTo ErrorHandler
    Select Case X
        Case 0
            Value = CurrentFileProperties.Item(Y).Name
        Case 1
            Value = CurrentFileProperties.Item(Y).ValueDesc
    End Select
    Exit Sub
ErrorHandler:
    Value = ""
End Sub
```

[**Select Case**](../../tB/Core/Select-Case) picks the property of the row in each column: the first column shows the **Name** and the second shows the **ValueDesc**, which is a text even for a date or a size. [**On Error**](../../tB/Core/On-Error) makes the handler safe, because the grid draws before the user has chosen a file: the form's **RowCount** is 1 in the designer, so one row is asked for while `CurrentFileProperties` is still **Nothing**. The trap turns that error, and any other, into an empty cell.

An error trap that catches everything is a shortcut. The one error the handler expects is "no file yet", and a test says so without hiding the rest:

```tb inert=excerpt
Private Sub Grid_GetCellText(ByVal X As Long, ByVal Y As Long, Value As String) Handles Grid.GetCellText
    If CurrentFileProperties Is Nothing Then Exit Sub   ' leaves the default text

    Select Case X
        Case 0: Value = CurrentFileProperties.Item(Y).Name
        Case 1: Value = CurrentFileProperties.Item(Y).ValueDesc
    End Select
End Sub
```

Note that the first line leaves *Value* as the grid gave it. The default text of a cell is its column's caption and the row number, so the empty form shows `Property Name1`. Assign an empty string before the `Exit Sub` if the cells should be blank.

The handler runs for every visible cell each time the grid draws, so it should do no more than read the value. The sample copies nothing into the grid: choosing a second file sets a new collection and a new **RowCount**, and the next draw asks for the new values.

## Closing

The **CLOSE** button calls `Me.Close`, and `Sub Main` ends when the form has closed.

## Where to go next

- [FileProps package](../../tB/Packages/Contributed/FileProps/) -- the reference for the three classes, with the notes on write support.
- [WaynesGrid](../../tB/Packages/CustomControls/WaynesGrid/) -- the grid's columns, headers, selection and **GetCellText**.
- [Sample 6: CustomControls](CustomControls) -- the other controls of the package, and the form designer's view of the same styles.
- [CustomControls tutorials](../CustomControls/) -- how a control is written.
- [Linked packages](../../Features/Packages/Linked) -- use a package without copying it into the project.
