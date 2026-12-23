---
title: Diff Compare
parent: Add Ins
nav_order: 5
permalink: /tB/IDE/AddIns/DiffCompare
index:
  - compare files
  - diff
  - file comparison
---

# Diff Compare

Compares the text of two files side by side and marks what differs. The two files can be in the same project, or in projects open in two IDEs at once. The add-in ships with the IDE, in the install's `addins\win32` and `addins\win64` folders, so there is nothing to install. Its source is [Sample 26](../../../Tutorials/Samples/Diff-Compare-Addin), in the [twinbasic/samples repository](https://github.com/twinbasic/samples/tree/main/Sample%2026.%20%20%20%20twinBASIC%20IDE%20Addin%20%28Designer%20Diff%20Compare%29).

## Comparing two files of one project

The add-in adds its commands to the menu you get by right-clicking a file in the **Project Explorer**. They are shown for a file, not for a folder.

1. Right-click the first file and choose **Select for compare**.
2. Right-click the second file and choose **Compare with selected**. This command shows only after a file has been selected for compare.

![The right-click menu of a file in the Project Explorer. Under the IDE's own commands, from Open to Delete From This Project, are the add-in's three: Select for compare, Compare with selected and Compare With, which opens a submenu.](Images/DiffCompare_Menu.png){:width="233" height="395"}

The comparison opens in a tab of its own, named *first* ↔ *second*. The first file is on the left, under **ORIGINAL**, and the second on the right, under **MODIFIED**. Hold the pointer over a name in the header to see the file's full path.

![The tab Prices2025.twin ↔ Prices2026.twin. On the left, under ORIGINAL Prices2025.twin, the lines that differ are marked in red: the module's name, the delivery constant and the prices of two items. On the right, under MODIFIED Prices2026.twin, the same lines are marked in green, with the changed characters brighter, and the line Case "Spring, heavy": Return 1.6 is added, with a hatched gap opposite it on the left.](Images/DiffCompare.png){:width="878" height="556"}

The comparison shows the text of the first file as it is when you choose **Compare with selected**, not when you chose **Select for compare**.

## Comparing files of two IDEs

**Select for compare** also offers the file to every other IDE you have open on the same computer, as your own Windows user. In the other IDE, right-click a file and open **Compare With**: it lists each file offered, as `[PROCESS <id>] <project> <file>`, up to ten of them. With none offered, it shows `{none}`. Choose one to compare it, on the left, with the file you right-clicked, on the right.

The other IDE gets the text as it was when you chose **Select for compare**. An IDE offers one file at a time: choosing **Select for compare** again offers the new file in its place. The offer goes when the IDE closes.

The files go from one IDE to the other through a named pipe that only your own Windows account and the system can open, and that refuses connections from other computers. A file longer than 8,388,608 characters cannot be offered.

## The comparison

The comparison is the side-by-side difference view of the IDE's code editor. Both sides are read-only, and the tab changes no file. Close it like any other tab. A comparison tab does not come back after a restart of the compiler.

## See Also

- [Add Ins](.) -- how add-ins are installed and loaded
- [Samples](../../../Tutorials/Samples/) -- Sample 26, the add-in's project
- [Menus](../../Packages/tbIDE/Menus) -- the add-in API that adds commands to the IDE's menus
