---
title: MenuAccelConstants
parent: Constants Module
grand_parent: VBRUN Package
permalink: /tB/Packages/VBRUN/Constants/MenuAccelConstants
---
# MenuAccelConstants
{: .no_toc }

Keyboard-accelerator codes for menu items, identifying which key combination triggers a given menu command. twinBASIC keeps this enumeration for compatibility with VB6 source code. A menu item's accelerator is set with [**Menu.ShortcutId**](../../VB/Menu/#shortcutid), which takes a [**ShortcutConstants**](ShortcutConstants) value instead.

The two enumerations do not number every combination alike. Up to **F12** (`37`) the values agree. After that, **MenuAccelConstants** numbers **Ctrl** + function keys `38` -- `48` and **Shift** + function keys `49` -- `59`, while **ShortcutConstants** numbers **Shift** + function keys `38` -- `48` and **Ctrl** + function keys `49` -- `59`. From `60` on they agree again. Assigning **vbMenuAccelCtrlF1** (`38`) to **ShortcutId** therefore binds **Shift** + **F1**.

## Ctrl + letter

| Constant | Value | Description |
|----------|-------|-------------|
| **vbMenuAccelCtrlA**{: #vbMenuAccelCtrlA } -- **vbMenuAccelCtrlZ**{: #vbMenuAccelCtrlZ } | 1 -- 26 | **Ctrl** + **A** through **Ctrl** + **Z**. |

## Function keys

| Constant | Value | Description |
|----------|-------|-------------|
| **vbMenuAccelF1**{: #vbMenuAccelF1 } -- **vbMenuAccelF9**{: #vbMenuAccelF9 } | 27 -- 35 | **F1** through **F9**. |
| **vbMenuAccelF11**{: #vbMenuAccelF11 } | 36 | **F11**. |
| **vbMenuAccelF12**{: #vbMenuAccelF12 } | 37 | **F12**. |

## Ctrl + function

| Constant | Value | Description |
|----------|-------|-------------|
| **vbMenuAccelCtrlF1**{: #vbMenuAccelCtrlF1 } -- **vbMenuAccelCtrlF9**{: #vbMenuAccelCtrlF9 } | 38 -- 46 | **Ctrl** + **F1** through **Ctrl** + **F9**. |
| **vbMenuAccelCtrlF11**{: #vbMenuAccelCtrlF11 } | 47 | **Ctrl** + **F11**. |
| **vbMenuAccelCtrlF12**{: #vbMenuAccelCtrlF12 } | 48 | **Ctrl** + **F12**. |

## Shift + function

| Constant | Value | Description |
|----------|-------|-------------|
| **vbMenuAccelShiftF1**{: #vbMenuAccelShiftF1 } | 49 | **Shift** + **F1**. |
| **vbMenuAccelShfitF2**{: #vbMenuAccelShfitF2 } | 50 | **Shift** + **F2**. *(Spelling preserved as in source.)* |
| **vbMenuAccelShiftF3**{: #vbMenuAccelShiftF3 } -- **vbMenuAccelShiftF9**{: #vbMenuAccelShiftF9 } | 51 -- 57 | **Shift** + **F3** through **Shift** + **F9**. |
| **vbMenuAccelShiftF11**{: #vbMenuAccelShiftF11 } | 58 | **Shift** + **F11**. |
| **vbMenuAccelShiftF12**{: #vbMenuAccelShiftF12 } | 59 | **Shift** + **F12**. |

## Shift + Ctrl + function

| Constant | Value | Description |
|----------|-------|-------------|
| **vbMenuAccelShiftCtrlF1**{: #vbMenuAccelShiftCtrlF1 } -- **vbMenuAccelShiftCtrlF9**{: #vbMenuAccelShiftCtrlF9 } | 60 -- 68 | **Shift** + **Ctrl** + **F1** through **Shift** + **Ctrl** + **F9**. |
| **vbMenuAccelShiftCtrlF11**{: #vbMenuAccelShiftCtrlF11 } | 69 | **Shift** + **Ctrl** + **F11**. |
| **vbMenuAccelShiftCtrlF12**{: #vbMenuAccelShiftCtrlF12 } | 70 | **Shift** + **Ctrl** + **F12**. |

## Editing keys

| Constant | Value | Description |
|----------|-------|-------------|
| **vbMenuAccelCtrlIns**{: #vbMenuAccelCtrlIns } | 71 | **Ctrl** + **Insert**. |
| **vbMenuAccelShiftIns**{: #vbMenuAccelShiftIns } | 72 | **Shift** + **Insert**. |
| **vbMenuAccelDel**{: #vbMenuAccelDel } | 73 | **Delete**. |
| **vbMenuAccelShiftDel**{: #vbMenuAccelShiftDel } | 74 | **Shift** + **Delete**. |
| **vbMenuAccelAltBksp**{: #vbMenuAccelAltBksp } | 75 | **Alt** + **Backspace**. |
