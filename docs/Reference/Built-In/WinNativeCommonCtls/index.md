---
title: WinNativeCommonCtls Package
parent: Built-In Packages
nav_order: 12
permalink: /tB/Packages/WinNativeCommonCtls/
has_toc: false
exclude_from_docs:
  - ColumnHeader.InternalIcon
  - ListItem.InternalIcon
  - ListItem.InternalSmallIcon
  - Node.InternalImage
  - Node.InternalSelectedImage
  - ColumnHeaders.ContainerList
  - ListItems.ContainerList
  - Nodes.ContainerTree
indexed_from: beta-x-1063
---

# WinNativeCommonCtls Package
{: .no_toc }

The **WinNativeCommonCtls** built-in package is a VB6-compatible replacement for controls of **Microsoft Common Controls 6.0** (the legacy `MSCOMCTL.OCX`) and **Microsoft Common Controls-2 6.0** (`MSCOMCT2.OCX`), reimplemented on top of the Win32 ComCtl32 controls in `COMCTL32.DLL`. Its controls mirror the member names of the OCX controls where possible, with the same property / method / event spellings VB6 developers will recognise.

![A form holding seven of the package's controls: a TreeView of folders, a ListView in report view, a MonthView with four days selected and two in bold, a DTPicker, an UpDown beside a text box, a Slider and a ProgressBar](Images/Overview.png){:width="541" height="432"}

The package is a built-in package shipped with twinBASIC. Add it through Project → References... (**Ctrl-T**) → the **Available Packages** tab.

* TOC
{:toc}

## Why this package exists

VB6 projects that depend on `MSCOMCTL.OCX` cannot run unmodified in modern environments --- the OCX is unsigned, requires per-machine registration with admin rights, ships with known security advisories, and is not available on non-Windows hosts at all. **WinNativeCommonCtls** removes the dependency: drop a [**ListView**](ListView/), [**TreeView**](TreeView/), [**ProgressBar**](ProgressBar), [**Slider**](Slider), [**ImageList**](ImageList/), [**DTPicker**](DTPicker), [**MonthView**](MonthView), or [**UpDown**](UpDown) onto a [**Form**](../VB/Form/) and twinBASIC creates the underlying Win32 ComCtl32 control directly, with no OCX involved.

The control names, property names, event signatures, and the `vb…` / `tvw…` / `lvw…` / `sld…` member-name conventions match the API of the original OCX controls, so VB6 code that uses the original controls usually compiles and runs unchanged once the package reference is in place. The **ProgressBar**'s enumerations, [**PrbOrientation**](ProgressBar#prborientation), [**PrbScrolling**](ProgressBar#prbscrolling) and [**PrbState**](ProgressBar#prbstate), are named by twinBASIC, and so is [**ImlDrawConstants**](Enumerations/ImlDrawConstants), whose flags have other values than VB6's `iml…` constants. Some VB6 members are not there: the pages of [**ListView**](ListView/#vb6-members-that-are-not-in-this-control), [**TreeView**](TreeView/#vb6-members-that-are-not-in-this-control), [**Slider**](Slider#selection-range) and [**UpDown**](UpDown#no-auto-buddy) name them.

## Controls

Each control is a leaf class that inherits from a `<Name>BaseCtl` where the entire API is declared:

- [DTPicker](DTPicker) -- date / time picker: dropdown calendar, single-date [**Value**](DTPicker#value), custom format strings, optional spin-button and checkbox variants
- [ImageList](ImageList/) -- off-screen image collection that feeds icons to [**ListView**](ListView/) and [**TreeView**](TreeView/) through the [**Icons**](ListView/#icons) / [**SmallIcons**](ListView/#smallicons) / [**ImageList**](TreeView/#imagelist) properties; not visible at run time
- [ListView](ListView/) -- multi-column list with four [**View**](ListView/#view) modes (Icon / SmallIcon / List / Report), label-edit, checkboxes, column-header icons, and per-item state
- [MonthView](MonthView) -- full-month calendar grid with multi-month layout ([**MonthColumns**](MonthView#monthcolumns) × [**MonthRows**](MonthView#monthrows)), multi-day selection, bold-day callbacks for highlighting, week numbers, and a today indicator
- [ProgressBar](ProgressBar) -- standard / smooth / marquee progress indicator with three visual states (Normal / Error / Paused), horizontal or vertical orientation
- [Slider](Slider) -- trackbar / slider with tick marks, optional selection range, vertical or horizontal orientation, and a draggable thumb with floating tip
- [TreeView](TreeView/) -- hierarchical tree of [**Node**](TreeView/Node) objects with sorting, label-edit, checkboxes, image lists, and per-node bold / color overrides
- [UpDown](UpDown) -- spin control with up / down arrows: pure [**Min**](UpDown#min) / [**Max**](UpDown#max) / [**Value**](UpDown#value) / [**Increment**](UpDown#increment) (no auto-buddy)

[**ListView**](ListView/), [**TreeView**](TreeView/), and [**ImageList**](ImageList/) include collection sub-objects --- see the folder index pages for the full hierarchy.

## Enumerations

Module-level enumerations shared across multiple controls live under [**Enumerations**](Enumerations/); per-control nested enumerations (`ListViewConstants`, `PrbState`, `TickStyleConstants`, …) are documented on the page of the control that declares them.

- [Enumerations](Enumerations/) -- the user-facing enumerations declared in shared modules

## Cross-control members

Every control inherits the standard VB-package members from one of the VB package's base classes: `BaseControlFocusable`, `BaseControlFocusableNoFont`, or, where the control cannot take focus, `BaseControlNotFocusable` or `BaseControlNotFocusable2`. Inherited members include:

- **Positioning and layout** --- **Name**, **Left**, **Top**, **Width**, **Height**, **Anchors**, **Dock**, **Visible**, **Enabled**, **Move**, **Refresh**, **ZOrder**, **Container**, **Parent**, **Index**, **Tag**, **hWnd**
- **Appearance** --- **BackColor** / **ForeColor** / **Font** (where focusable), **Appearance**, **VisualStyles**, **MousePointer** / **MouseIcon**
- **Tooltips, drag-and-drop, validation** --- **ToolTipText**, **DragMode** / **DragIcon**, **Drag**, **CausesValidation**, **Validate** event
- **Focus** (focusable controls only) --- **SetFocus**, **TabIndex**, **TabStop**, **GotFocus** / **LostFocus** events
- **Help integration** --- **HelpContextID**, **WhatsThisHelpID**
- **OLE drag-and-drop** --- **OLEDropMode**, the **OLEDrag** method, and the **OLEStartDrag** / **OLEGiveFeedback** / **OLESetData** / **OLEDragOver** / **OLEDragDrop** / **OLECompleteDrag** events. See [**OLEDropConstants**](../VBRUN/Constants/OLEDropConstants)
- **Transparency** --- **Opacity** (`Double`, 0--100, percentage) and **TransparencyKey** (`OLE_COLOR`, `-1` to disable). Both require Windows 8 (target OS 6.2+) for child controls; on older OS versions they are silently no-ops

Each control's reference page lists the control-specific members --- own properties, methods, events, and nested enums --- without re-enumerating the entire inherited base every time.

## Control type constants

Every control answers to one of the `vb…` values in [**ControlTypeConstants**](../VBRUN/Constants/ControlTypeConstants):

| Constant            | Value | Control                            |
|---------------------|-------|------------------------------------|
| **vbProgressBar**   | 21    | [ProgressBar](ProgressBar)         |
| **vbTreeView**      | 22    | [TreeView](TreeView/)              |
| **vbSlider**        | 26    | [Slider](Slider)                   |
| **vbUpDown**        | 27    | [UpDown](UpDown)                   |
| **vbDTPicker**      | 28    | [DTPicker](DTPicker)               |
| **vbMonthView**     | 29    | [MonthView](MonthView)             |
| **vbListView**      | 30    | [ListView](ListView/)              |
| **vbImageList**     | 31    | [ImageList](ImageList/)            |

Each control's **ControlType** property returns its constant at run time, allowing generic `For Each` loops over a form's **Controls** collection to discriminate between controls.

## See also

- [VB Package](../VB/) -- the standard control set: **CheckBox**, **CommandButton**, **TextBox**, **Frame**, **Form**, …
- [CustomControls Package](../CustomControls/) -- owner-drawn `Waynes…` custom controls when the Win32 API is not enough
- [ControlTypeConstants](../VBRUN/Constants/ControlTypeConstants) -- the `vb…` discriminator constants used by the **ControlType** property on every control
- [OLEDropConstants](../VBRUN/Constants/OLEDropConstants) -- the **OLEDropMode** values shared by every control in this package
