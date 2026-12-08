---
title: Global Search
parent: Add Ins
nav_order: 2
permalink: /tB/IDE/AddIns/GlobalSearch
---

# Global Search

Searches a project's files from a tool window of its own. The add-in ships with the IDE, in the install's `addins\win32` and `addins\win64` folders, so there is nothing to install. An earlier version of the add-in ships as a sample project, [Sample 15](../../../Tutorials/Samples/IDE-Addin-GlobalSearch), whose source shows how a tool window of this kind is written.

The add-in adds one button to the [toolbar](../Reference/Toolbar), which opens the window.

![A single toolbar button labelled Global Search.](Images/Toolbar_GlobalSearch.png){:width="102" height="35"}

Type a search term, such as `Button1`, into the box at the top, and the add-in lists the matches as you type. The buttons under the box set what it searches and how:

![The top of the Global Search tool window before a search: the search box, which reads Search project, with its drop-down arrow and the Search again button beside it, and under it the buttons Aa, Ab, .*, Packages and No comments, none of them on, and the file type list, set to All files.](Images/GlobalSearch.png){:width="352" height="90"}

**Aa**
: Takes upper and lower case as different.

**Ab**
: Matches whole identifiers and words only.

**.\***
: Takes the search term as a regular expression, matched against each line, in the syntax of VBScript's **RegExp**.

**Packages**
: Searches the project's packages as well.

**No comments**
: Leaves out matches inside comments.

**All files**
: Which files to search: **All files**, only the **.twin**, **.bas** or **.cls** files, or **Other text** files.

A button is drawn filled while it is on. The add-in keeps the buttons' settings, and the searches you made, between sessions.

In the search box, the **×** at the right clears it, as <kbd>Esc</kbd> does, and the arrow lists the recent searches. The button beside the box searches again, as <kbd>Enter</kbd> does: after a file has changed, for example.

The results are grouped by file. Each file gives its name, the number of matches in it and its path, and under them each matching line, with the match marked, and its line and column. The **−** at the left of a file folds its matches away. The bar at the foot says how many matches and files there are, and how long the search took; its **−** folds every file.

![The Global Search window after a search for Button1 with Packages on: two files named Constants.twin, each in a package, each with one match, vbDefaultButton1 = 0 at 133:18. The bar at the foot reads 2 matches, 2 files, and the time the search took.](Images/GlobalSearch_2.png){:width="352" height="389"}
