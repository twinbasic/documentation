# VBFLXGRD18 --- working notes

The contributed VBFLXGRD18 package, documented at `docs/Reference/Contributed/VBFLXGRD18/`. This
file holds what its section decided and what is known about the package beyond its pages; the
rules for every contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

VBFLXGRD18's one control, VBFlexGrid, is a folder of topic pages with the members as `###` sections (owner), its enumerations on pages of their own, and its `exclude_from_docs` names the modules only the control calls (`Common`, `VisualStyles`, `VTableHandle`, `VTableInterfaceConstants`, `VBFlexGridBase`).

Its samples run on a real grid: the `contributed-VBFLXGRD18` template's Form1 has one, which the module property `VBFlexGrid1` returns after an explicit `Load Form1`.

1.8.72.0 changed only `ExtendLastCol`, for a last column that is fixed or frozen (the scrollable columns after it hidden or of width 0): 1.8.71.0's `GetColWidth` counted only the fixed and frozen columns before it, so the column was drawn past the client area's edge by its own width (5070 twips against an edge at 4480, win32, BETA 1060), and `SetScrollBars` counted fixed and frozen columns at their extended width. A scrollable last column was always right. The page always described the correct behaviour; `SizingTests` checks it, and fails on 1.8.71.0. A frozen last column needs the scrollable ones at width 0: `FrozenCols` must leave one scrollable column (error 30017), and a case that lets that error escape does not return.

Its pictures are of a built program, the `vbflexgrid` setup of `shoot_docs` ([WIP.Screenshots.md](WIP.Screenshots.md)), and its clipboard cases hold the clipboard from a hidden PowerShell (`ClipHolder.twin`).
