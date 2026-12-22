---
title: Control
parent: VB Package
permalink: /tB/Packages/VB/Control/
has_toc: false
---

# Control interface
{: .no_toc }

The **Control** interface is the type of a reference to a control of any class. Every control class of the VB package implements it, from [**CheckBox**](../CheckBox/) to [**VScrollBar**](../VScrollBar/), and so do [**Form**](../Form/), [**MDIForm**](../MDIForm/), [**UserControl**](../UserControl/), [**PropertyPage**](../PropertyPage/) and [**Menu**](../Menu/).

```tb check_build
Private Sub ShowFocus()
    Dim c As Control
    Set c = Screen.ActiveControl
    If Not c Is Nothing Then Debug.Print c.Name
End Sub
```

* TOC
{:toc}

## Late binding

**Control** declares no members. It is marked `[COMExtensible]`, so a call through a **Control** reference is not checked against a member list at compile time: the member is looked up on the control when the call runs, as it is through an **Object** reference. `c.Name`, `c.Text` or `c.SetFocus` compiles whatever control *c* holds, and a member that control does not have raises an error at run time.

Each control class implements **Control** with `[WithDispatchForwarding]`, so a late-bound call through the interface reaches the members of the control's own class.

## Where it appears

The VB package returns or passes a **Control** in these places:

- [**Screen.ActiveControl**](../Screen/#activecontrol), and the **ActiveControl** property of [**Form**](../Form/#activecontrol), [**MDIForm**](../MDIForm/#activecontrol), [**UserControl**](../UserControl/#activecontrol) and [**PropertyPage**](../PropertyPage/#activecontrol) --- the control that has the input focus.
- The *Source* parameter of each control's **DragDrop** and **DragOver** events, such as [**Form_DragDrop**](../Form/#dragdrop) --- the control being dragged.
- [**Menu.Container**](../Menu/#container) --- the container of the menu.

## See Also

- [Screen](../Screen/) class
- [Form](../Form/) class
- [Anchors](../Anchors/) class
