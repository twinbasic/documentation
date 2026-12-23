---
title: TreeLabelEditConstants
parent: Enumerations
grand_parent: WinNativeCommonCtls Package
permalink: /tB/Packages/WinNativeCommonCtls/Enumerations/TreeLabelEditConstants
---

# TreeLabelEditConstants
{: .no_toc }

Controls when inline label editing is triggered on a [**TreeView**](../TreeView/). Used by [**TreeView.LabelEdit**](../TreeView/#labeledit).

| Member               | Value | Description                                                                       |
|----------------------|-------|-----------------------------------------------------------------------------------|
| **tvwAutomatic**{: #tvwAutomatic } | 0 | Clicking an already-selected node opens the inline editor (after a short pause). |
| **tvwManual**{: #tvwManual }       | 1 | The editor opens only from code, with [**StartLabelEdit**](../TreeView/#startlabeledit). See the warning below. |
| **tvwDisabled**{: #tvwDisabled }   | 2 | Label editing is disabled.                                                       |

<!-- test: bug treeview-startlabeledit-manual -->
> [!WARNING] BETA 1064
> Under **tvwManual**, **StartLabelEdit** does not open the editor either, so no label can be edited. In VB6 it does.

## See Also

- [TreeView](../TreeView/) -- consumer
