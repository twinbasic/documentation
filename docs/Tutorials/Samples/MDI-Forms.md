---
title: "Sample 19: MDI Forms"
parent: Samples
grand_parent: Tutorials
nav_order: 22
permalink: /Tutorials/Samples/MDI-Forms
---

# Sample 19: MDI Forms
{: .no_toc }

MDI Forms is a multiple-document-interface program: one parent window that holds any number of child windows, as a word processor holds its documents. The parent has a red child form and a blue child form to open, and its menus add children, arrange them and list them. The sample shows what makes a form an MDI parent or a child, how code opens several windows of one form, and how the menus of an MDI program fit together.

![The MDI form with a red and a blue child window open. The blue one is active, and adds its menu "BlueMenu" to the menu bar.](Images/Sample_19.png){:width="913" height="621"}

The sample is in [the samples repository](https://github.com/twinbasic/samples/tree/main/Sample%2019.%20%20%20%20MDI%20Forms). To open it in the IDE, choose **New / Open Project**, then the **Samples** section, and open the card **MDI Forms**; [Samples](../../tB/IDE/Starting/Samples) describes how a sample opens. The [Forms basics](../Forms) tutorial introduces ordinary forms first.

- TOC
{:toc}

## What you need and how to run it

Nothing beyond the IDE. Press **Start** (<kbd>F5</kbd>). The startup object is the form `MyMDIForm`, so the parent window opens, and the run lasts until every window has closed. The project needs no administrator rights and writes nothing to disk.

The parent has a **File** menu with **Add ChildBlue** and **Add ChildRed**. Each choice opens one more child window, and a choice repeated opens one more again. The **Window** menu has **Tile Vertical**, **Tile Horizontal** and **Cascade**, and a list of the open children below them.

## One parent, many children

The project has three forms:

| Form | What it is |
|---|---|
| `MyMDIForm` | the parent: an [**MDIForm**](../../tB/Packages/VB/MDIForm/) |
| `ChildRed` | a form that is a child, with a red back colour |
| `ChildBlue` | a form that is a child, with a blue back colour |

The IDE makes the parent with **Add Windows MDI Form**, and a project may have at most one. The parent is a frame with a *client area*, the recessed surface in which the children appear. It has no drawing surface of its own: no font, no `Print`, no `Circle`. It exists for its menus, its toolbars and its children.

A child is an ordinary form with its **MDIChild** property set to **True**, which is done in the designer's PROPERTIES and cannot be changed while the program runs. When such a form is shown, it appears inside the parent's client area instead of on the desktop. Its position is relative to the client area, its title bar is drawn inside the parent, and it cannot be shown modally. [Form](../../tB/Packages/VB/Form/#mdichild) and [MDIForm](../../tB/Packages/VB/MDIForm/#mdi-children) describe the property and what it changes.

The parent's **AutoShowChildren** property is **True**, which is its default. A child that is loaded is then shown at once, with no call to **Show**.

## Opening a child with New

The two menu items that add a child run the same short procedure in each form:

```tb inert=designer
Private Sub AddChildRed_Click()
    With New ChildRed
        .Show
    End With
End Sub

Private Sub AddChildBlue_Click()
    With New ChildBlue
        .Show
    End With
End Sub
```

Each form class has the [**PredeclaredId**](../../tB/Core/Attributes) attribute, which gives it a ready-made instance named after the class. The statement `ChildRed.Show` would show that one instance, and a second choice of the menu item would show the same window again. A document-style program needs a new window each time, so the code creates an object with [**New**](../../tB/Core/New). A [**With**](../../tB/Core/With) block holds the new object for the one call, and `.Show` shows it.

The `With` block ends at once, and the window stays. A form that is on screen is alive until it is closed, whether or not a variable holds it. Each child is independent: it has its own controls and its own state, and the **Window** menu lists every one.

## Arranging the children

The **Cascade**, **Tile Horizontal** and **Tile Vertical** items call the parent's [**Arrange**](../../tB/Packages/VB/MDIForm/#arrange) method with one of the constants of [**FormArrangeConstants**](../../tB/Packages/VBRUN/Constants/FormArrangeConstants):

```tb check_build inherits=MDIForm
Private Sub Cascade_Click()
    Me.Arrange(vbCascade)
End Sub

Private Sub TileHorizontal_Click()
    Me.Arrange(vbTileHorizontal)
End Sub
```

The same menu is on the children. Their code cannot use `Me`, because `Me` is the child, and the parent holds the method. The child code calls the parent through its predeclared instance:

```tb inert=designer
Private Sub Cascade_Click()
    MyMDIForm.Arrange(vbCascade)
End Sub
```

This works because a project has one MDI parent, so the name `MyMDIForm` always means the same window.

## Menus in an MDI program

Each of the three forms has its own **File** and **Window** menus, designed in the [menu editor](../../tB/IDE/Forms/Menu-Editor). A child also has a menu of its own, named `RedMenu` or `BlueMenu` in the sample, with one item. The reference says that a child's own menu is merged into the parent's menu bar and replaces it while the child is maximised. The children carry their own **File** and **Window** menus, so the menu bar that shows still has them then.

The **Window** menu of the parent has the **WindowList** property set to **True**, and so does the **Window** menu of each child. A menu with that property lists every open child at run time, marks the active one and moves the focus to a child that the user picks. The entry of the parent's menu that reads *This is the window list* only holds the place in the designer. [Menu](../../tB/Packages/VB/Menu/#windowlist) describes the property, and [MDIForm](../../tB/Packages/VB/MDIForm/#menus-and-pop-ups) describes how child menus merge into the parent's.

## Shortcuts in the sample

- **The same code is written three times.** `MyMDIForm`, `ChildRed` and `ChildBlue` each hold the same five handlers, and the two child forms are the same code in two files. A change to what **Cascade** does would have to be made three times. Put the work in a module, and let each handler make one call:

  ```tb inert=designer
  ' In a module:
  Public Sub OpenRedChild()
      With New ChildRed
          .Show
      End With
  End Sub

  Public Sub ArrangeChildren(ByVal How As FormArrangeConstants)
      MyMDIForm.Arrange How
  End Sub

  ' In every form:
  Private Sub Cascade_Click()
      ArrangeChildren vbCascade
  End Sub
  ```

  The handlers of every form become one-line calls, and the work is in one place.
- **A name stands for the parent.** The children use `MyMDIForm` as a global, so they only work in a project with that one parent form. That is the usual arrangement for MDI, and the code is shorter for it, but a child that is reused elsewhere would need its parent passed in.
- **The children do nothing.** Each child shows one label. A real document window would hold a control such as a text box that fills it, and would save what it holds when it closes: closing the parent runs the **QueryUnload** event of every child first, then the parent's, and a handler may set *Cancel* to keep a window open ([MDIForm](../../tB/Packages/VB/MDIForm/#lifecycle) lists the events).

## Where to go next

- [MDIForm](../../tB/Packages/VB/MDIForm/) -- the parent's properties, **ActiveForm**, **Arrange** and the lifecycle events.
- [Form](../../tB/Packages/VB/Form/) -- the **MDIChild** property and the other properties of a form.
- [Menu](../../tB/Packages/VB/Menu/) -- the menu items, **WindowList** and shortcut keys.
- [Forms basics](../Forms) -- adding controls and handling events on an ordinary form.
- [Menu editor](../../tB/IDE/Forms/Menu-Editor) -- how the IDE designs a form's menus.
