---
title: Anchors
parent: VB Package
permalink: /tB/Packages/VB/Anchors/
has_toc: false
---

# Anchors class
{: .no_toc }

An **Anchors** object says which edges of a control follow the corresponding edges of its container when the container is resized. A control's **Anchors** property returns one, for example [**CheckBox.Anchors**](../CheckBox/#anchors) or [**TextBox.Anchors**](../TextBox/#anchors).

```tb check_build
Private Sub Form_Load()
    ' Keep the text box's right edge at the same distance from the form's right edge
    Text1.Anchors.Right = True
End Sub
```

* TOC
{:toc}

## Getting an Anchors object

A program does not create an **Anchors** object: the class is not creatable, and its constructor takes the control it belongs to. Each read of a control's **Anchors** property returns a new **Anchors** object that refers to the control's own setting. The object holds no copy, so an assignment to one of its properties changes the control at once, and a read returns the control's current value.

The **Anchors** property itself is read-only: it has no **Let** or **Set**. The edges are changed one at a time, through the properties below.

By default a control is anchored at its left and top edges, and not at its right and bottom edges. A control that is docked, with its **Dock** property other than **vbDockNone**, ignores its anchors.

## Properties

### Bottom
{: .no_toc }

Whether the bottom edge of the control follows the bottom edge of its container. **Boolean**, readable and writable. Default **False**.

### Left
{: .no_toc }

Whether the left edge of the control follows the left edge of its container. **Boolean**, readable and writable. Default **True**.

### Right
{: .no_toc }

Whether the right edge of the control follows the right edge of its container. **Boolean**, readable and writable. Default **False**.

### Top
{: .no_toc }

Whether the top edge of the control follows the top edge of its container. **Boolean**, readable and writable. Default **True**.

## See Also

- [CheckBox](../CheckBox/) class
- [TextBox](../TextBox/) class
- [DockModeConstants](../../VBRUN/Constants/DockModeConstants) enumeration
