---
title: "Sample 20: TreeView + ListView + ImageList"
parent: Samples
grand_parent: Tutorials
nav_order: 23
permalink: /Tutorials/Samples/TreeView-ListView-ImageList
---

# Sample 20: TreeView + ListView + ImageList
{: .no_toc }

This sample is one form with a **TreeView** on the left, a **ListView** on the right, two **ImageList** controls that supply their pictures, and a row of buttons for each list. The buttons fill and clear the lists, change and remove the picture of the selected entry, tick boxes in the tree, change the list's colour, and cycle the list through its four views. The sample shows how the three controls of the WinNativeCommonCtls package work together, and how code builds a tree and a list.

![The TreeView + ListView + ImageList form after both "Populate with data" buttons: a tree of a product catalog on the left, and ten icons in the list.](Images/Sample_20.png){:width="723" height="567"}

The sample is in [the samples repository](https://github.com/twinbasic/samples/tree/main/Sample%2020.%20%20%20%20TreeView%20%2B%20ListView%20%2B%20ImageList). To open it in the IDE, choose **New / Open Project**, then the **Samples** section, and open the card **TreeView + ListView + ImageList**; [Samples](../../tB/IDE/Starting/Samples) describes how a sample opens. The [Forms basics](../Forms) tutorial introduces the form designer first.

- TOC
{:toc}

## What you need and how to run it

The project is a Standard EXE with the startup object `Form1`, and it references the WinNativeCommonCtls package ("Common Controls Compatibility Package" in the project's reference list), which supplies the three controls. It also holds a manifest resource that asks Windows for the version 6 common controls, which gives the controls the current visual style. Press **Start** (<kbd>F5</kbd>). The form opens with two empty lists. Nothing is written to disk and no administrator rights are needed.

Press **Populate with data** under each list to fill it, then try the other buttons.

## Three controls, one set of pictures

| Control | Name in the sample | Role |
|---|---|---|
| [**TreeView**](../../tB/Packages/WinNativeCommonCtls/TreeView/) | `CategoriesTree` | a tree of nodes |
| [**ListView**](../../tB/Packages/WinNativeCommonCtls/ListView/) | `ProductsList` | a list of rows that shows as icons, a list or a table |
| [**ImageList**](../../tB/Packages/WinNativeCommonCtls/ImageList/) | `ImageListSmall`, `ImageList` | a store of pictures, with no window of its own |

An **ImageList** is only a container of same-sized pictures. It draws nothing, and it has no place on the form's surface at run time. Other controls take their pictures from it by number or by key. The sample has two, each holding 13 PNG pictures with transparent backgrounds: `ImageListSmall` makes its pictures 32 by 32 pixels, and `ImageList` makes them 64 by 64. The first picture added to a list fixes the size of every picture in it.

The controls are connected in the designer's PROPERTIES, not in code:

| Property | Value | Meaning |
|---|---|---|
| `CategoriesTree.ImageList` | `ImageListSmall` | the tree takes the pictures of its nodes from this list |
| `ProductsList.Icons` | `ImageList` | the large icons of the list's icon view |
| `ProductsList.SmallIcons` | `ImageList` | the icons of the list's small-icon, list and report views |
| `ProductsList.ColumnHeaderIcons` | `ImageList` | the pictures in the column headers of the report view |

In code the same connection is `Set TreeView1.ImageList = ImageList1`. While a control is connected to an image list, the list cannot be changed: **ListImages.Clear** and **ListImages.Remove** raise an error until the property is set back to **Nothing**. [ImageList](../../tB/Packages/WinNativeCommonCtls/ImageList/#binding-to-consumers) explains the rule.

> [!NOTE]
> The sample connects `SmallIcons` to the same 64-pixel list as `Icons`, so the small-icon, list and report views show large pictures. A comment in the code says so: the demo "just sets the small icons to the same as the main icons". A real program makes a second image list of 16 by 16 pictures for `SmallIcons`.

## Building a tree

The **Populate with data** button of the tree adds nodes with the [**Add**](../../tB/Packages/WinNativeCommonCtls/TreeView/Nodes#add) method of the tree's **Nodes** collection:

```tb inert=designer
With CategoriesTree.Nodes
    Dim catalogNode As Node = .Add(, , , "PRODUCT CATALOG", 1)
        Dim electonicsNode As Node = .Add(catalogNode, tvwChild, , "Electronics", 2)
        .Add(electonicsNode, tvwChild, , "Laptops", 3)
        .Add(electonicsNode, tvwChild, , "Smartphones", 4)

        ' ... Books and Clothing are added in the same way

        catalogNode.Expanded = True
End With
```

The arguments of **Add** are the node to place the new one against, the relationship to it, a key, the text and the number of a picture. The first call has no *Relative* node, so it adds a root. Each later call passes a node and `tvwChild`, so the new node becomes a child of it. The key is left out, so the nodes have no keys and are found by position. The last argument is the position of a picture in `ImageListSmall`.

[**Dim**](../../tB/Core/Dim) with `= .Add(...)` declares a variable and gives it a value on one line. [Inline Variable Initialization](../../Features/Language/Inline-Initialization) describes the form. The indentation of the sample's code mirrors the tree. It is only layout, because the compiler ignores it.

Setting **Expanded** to **True** on the root opens its first level. Clearing the tree is one call, `CategoriesTree.Nodes.Clear()`, which removes every node and every descendant.

## Filling a list

A **ListView** has a **ListItems** collection for the rows and a **ColumnHeaders** collection for the columns of the report view. The form's `Form_Load` adds the columns once, before the list is shown:

```tb inert=designer
Private Sub Form_Load()
    ProductsList.ColumnHeaders.Add(, , "Col1", 3000, , 1)
    ProductsList.ColumnHeaders.Add(, , "Col2", 2000, , 2)
    ProductsList.ColumnHeaders.Add(, , "Col3", 1500, , 3)
End Sub
```

The arguments are the position, a key, the header text, the width, the alignment and a header picture. The widths are in the form's scale units, which are twips here, so `3000` is about 40 percent of the list's width. The last argument is the number of a picture in the list's `ColumnHeaderIcons`, which is `ImageList` too.

The rows come from [**ListItems.Add**](../../tB/Packages/WinNativeCommonCtls/ListView/ListItems#add):

```tb
With ProductsList.ListItems
    .Add , , "Item A", 1, 1     ' for this demo, we just set the small icons to the same as the main icons
    .Add , , "Item B", 2, 2
    ...
End With
```

The arguments are the position and the key, both left out, then the row's text, then the large icon and the small icon of the row. Each icon is a position in the image list that the matching property of the control names. A row of the report view gets its other columns from its **SubItems**; the sample leaves them empty, so only the first column shows text.

## Changing and removing pictures

The picture of a node or a row is a property, and the buttons of the sample change it while the program runs:

```tb inert=designer
Private Sub ChangeSelectedIconTree_Click()
    If CategoriesTree.SelectedItem IsNot Nothing Then
        CategoriesTree.SelectedItem.Image = CLng(Rnd * (ImageListSmall.ListImages.Count - 1) + 1)
    End If
End Sub

Private Sub RemoveSelectedIconTree_Click()
    If CategoriesTree.SelectedItem IsNot Nothing Then
        CategoriesTree.SelectedItem.Image = 0
    End If
End Sub
```

**SelectedItem** is **Nothing** when nothing is selected, and the test with [**IsNot**](../../tB/Core/IsNot) guards against that: a call on **Nothing** raises an error. Assigning a number to a node's [**Image**](../../tB/Packages/WinNativeCommonCtls/TreeView/Node#image) shows that picture, and `0` removes the picture. The list's buttons do the same with the **Icon** and **SmallIcon** properties of a [**ListItem**](../../tB/Packages/WinNativeCommonCtls/ListView/ListItem). A number outside the list raises an error, and so does assigning a number when no image list is connected.

## Views, colours and check boxes

Three buttons change how a control looks, with one property each.

- **Toggle Checkboxes** flips the tree's **CheckBoxes** property: `CategoriesTree.CheckBoxes = Not CategoriesTree.CheckBoxes`.
- **Change back color** gives the list a random colour with [**RGB**](../../tB/Modules/Information/RGB), through the control's **BackColor**.
- **Switch View** moves the list to the next of its four [views](../../tB/Packages/WinNativeCommonCtls/ListView/#listviewconstants) with a [**Select Case**](../../tB/Core/Select-Case) on `ProductsList.View`: large icons (`lvwIcon`), then `lvwList`, then small icons (`lvwSmallIcon`), then the table (`lvwReport`), then back to the start. Only the report view shows the column headers.

## Shortcuts in the sample

- **The random numbers are the same on every run, and the picture choice is lopsided.** The sample never calls [**Randomize**](../../tB/Modules/Math/Randomize), so [**Rnd**](../../tB/Modules/Math/Rnd) gives the same sequence each time the program starts. The picture number `CLng(Rnd * (Count - 1) + 1)` is also rounded, which makes the first and last pictures half as likely as the others. The colour `Int(Rnd * 255)` never gives 255. A correct pick of a number from 1 to *n*, and a random colour that can reach every value, are:

  ```tb check_build
  Private Function RandomIndex(ByVal ImageCount As Long) As Long
      Return Int(Rnd * ImageCount) + 1    ' 1 to ImageCount, each as likely as the others
  End Function

  Private Function RandomColour() As Long
      Return RGB(Int(Rnd * 256), Int(Rnd * 256), Int(Rnd * 256))
  End Function
  ```

  Call `Randomize` once, for example in `Form_Load`, so that each run differs.
- **The small icons are large.** See the note above: `SmallIcons` should be an image list of its own with small pictures.
- **The sample adds no keys and no sub-items.** A key lets code find a node or a row by name instead of by position, so that it does not break when the order changes, and the **SubItems** of a row fill the report view's other columns.

## Where to go next

- [TreeView](../../tB/Packages/WinNativeCommonCtls/TreeView/), [ListView](../../tB/Packages/WinNativeCommonCtls/ListView/) and [ImageList](../../tB/Packages/WinNativeCommonCtls/ImageList/) -- every property, method and event, with the collections and items.
- [WinNativeCommonCtls](../../tB/Packages/WinNativeCommonCtls/) -- the package, and its other controls: a month calendar, a slider, a progress bar and more.
- [Sample 6: CustomControls](CustomControls) -- another set of controls, from the CustomControls package.
- [Sample 8: FilePropertyViewer](FilePropertyViewer) -- a form that fills a grid.
- [Forms basics](../Forms) -- placing controls and handling their events.
- [New Project](../../tB/IDE/Starting/New-Project#new-project-options) -- the **Include Common Controls** and **Visual Styles** options of a new project.
