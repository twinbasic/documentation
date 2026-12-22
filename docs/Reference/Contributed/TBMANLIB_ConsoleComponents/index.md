---
title: TBMANLIB_ConsoleComponents Package
parent: Experimental Packages
has_toc: false
indexed_from: 1.0.1.0
permalink: /tB/Packages/Contributed/TBMANLIB_ConsoleComponents/
---

# TBMANLIB_ConsoleComponents Package
{: .no_toc }

**Author:** woeoio. **Version:** 1.0.1.0

The **TBMANLIB_ConsoleComponents** contributed package is a set of text-interface components for console programs. It has progress bars ([**cProgressBar**](cProgressBar)), small line charts ([**cSparkline**](cSparkline)), bar charts ([**cVBar**](cVBar)), a table ([**cDataGrid**](cDataGrid)), bordered panels ([**cConsolePanel**](cConsolePanel)), a manager that places panels in a grid, a sidebar or a header and footer ([**cConsoleLayout**](cConsoleLayout)), colour themes ([**cConsoleTheme**](cConsoleTheme)), and helpers for colours and positions ([**cColorHelper**, **cLayoutHelper**](Helpers)). The components draw into the screen buffer of the full-screen mode of [**cConsole**](../TBMANLIB_ConsoleCore/cConsole), in the package [TBMANLIB_ConsoleCore](../TBMANLIB_ConsoleCore/); the program then writes the buffer to the console with [**Refresh**](../TBMANLIB_ConsoleCore/cConsole#refresh). This section documents version 1.0.1.0, published on TWINSERV on 3 February 2026 under the MIT licence. The package describes itself as "TBMAN: Text UI (TUI) component library base on ConsoleCore".

```tb check_build
Dim con As New cConsole
Dim layout As cConsoleLayout
Dim bar As cProgressBar
Dim theme As cConsoleTheme = mConsoleThemeFactory.CreateHTOP()

con.EnterFullScreenMode                           ' the components need the buffer of this mode
Set layout = New cConsoleLayout(con)
Set bar = New cProgressBar(con)

layout.AddPanel "main", 0, 0, con.Width, 5, "Copying"
layout.Render theme
bar.RenderWithLabel 2, 2, con.Width - 4, 62, "files"
con.Refresh

con.ReadKey True
con.Restore
```

<!-- test: TwoPackagesTests.ProgressBar_New_AcceptsTheConsoleOfConsoleCore, TwoPackagesTests.Sparkline_New_AcceptsTheConsoleOfConsoleCore, TwoPackagesTests.VBar_New_AcceptsTheConsoleOfConsoleCore, TwoPackagesTests.DataGrid_New_AcceptsTheConsoleOfConsoleCore, TwoPackagesTests.ConsoleLayout_New_AcceptsTheConsoleOfConsoleCore, TwoPackagesTests.LayoutHelper_New_AcceptsTheConsoleOfConsoleCore, TwoPackagesTests.ConsolePanel_Render_AcceptsTheBufferOfConsoleCore, TwoPackagesTests.ConsolePanel_ClearContent_AcceptsTheBufferOfConsoleCore, compile ConsoleToProgressBar, compile ConsoleToLayout, compile ConsoleToLayoutHelper, compile BufferToPanelRender, compile BufferToPanelClearContent, compile ContentRectMember, compile ContentRectAssign, compile ContentRectToContains, compile PanelRectMember, compile CenterMember, compile CenterAssign, compile CenterRectAssign, compile PercentRectAssign, compile PercentAssign, compile WithMarginsAssign, compile ClampRectAssign, TwoPackagesTests.ConsolePanel_ContentSize_WorksWithThePackage, TwoPackagesTests.ConsolePanel_ContentRect_CanBeReadThroughItsMemory, TwoPackagesTests.ConsolePanel_Constructor_SetsTheStyleFields, ThemeTests.CreateDefault_FieldsAreAsDocumented, ThemeTests.CreateHTOP_FieldsAreAsDocumented, ThemeTests.CreateLight_FieldsAreAsDocumented, ColorHelperTests.HeatmapColor_ThresholdsAreAtHalfAndEightTenths -->
> [!NOTE] 1.0.1.0, BETA 1064
> The components that take a **cConsole** cannot be used with the published package [TBMANLIB_ConsoleCore](../TBMANLIB_ConsoleCore/). The package compiles, but the constructors of [**cProgressBar**](cProgressBar), [**cSparkline**](cSparkline), [**cVBar**](cVBar), [**cDataGrid**](cDataGrid), [**cConsoleLayout**](cConsoleLayout) and [**cLayoutHelper**](Helpers), and the members of [**cConsolePanel**](cConsolePanel) that take a **cConsoleBuffer**, raise error -2147467262, *No such interface supported*, when they are given an object of the published ConsoleCore, and a program cannot read the **ConsoleRect** and **ConsolePosition** values that the components return. The package contains a copy of ConsoleCore of its own, and the compiler treats the types of that copy as different from the types of the published package. [The two packages](#the-two-packages) has the details, and the one arrangement in which the components work. Only [**cConsoleTheme**](cConsoleTheme), the module **mConsoleThemeFactory**, [**cColorHelper**](Helpers#ccolorhelper-class) and the geometry of **cConsolePanel** work with the package as it is. A sample on these pages that makes a component with a **cConsole** raises this error in a project that references both packages. Such a sample runs, and prints what it shows, only in a project that holds the source files of the components.

* TOC
{:toc}

## Using the package

### The two packages

Like ConsoleCore, the package is meant for a console application; see [Which project it needs](../TBMANLIB_ConsoleCore/cConsole#which-project-it-needs).

A component names types of ConsoleCore in its constructor and its parameters: **cConsole**, **cConsoleBuffer**, **ConsoleColor**, **ConsoleRect** and others. The references of a package are not visible to the project that uses it, so a program that creates a component, or names one of these types, references **TBMANLIB_ConsoleCore** as well as this package. Both are added as [Importing a package from TWINSERV](../../../../Features/Packages/Importing-TWINSERV) describes. TWINSERV lists both packages at version 1.0.1.0.

The project file of this package lists ConsoleCore as an embedded reference: version 1.0.1.0, with the identifier `{A0CCFE06-651A-40A4-84D9-0CA4200A8224}` of the published package, and the package file holds that copy in its own `Packages` folder. The source files of the copy are the same as those of the published package. A project that imports this package gets the copy inside it, at `/Packages/TBMANLIB_ConsoleComponents/Packages/TBMANLIB_ConsoleCore`, and a program that imports ConsoleCore as well gets a second copy, at `/Packages/TBMANLIB_ConsoleCore`. That is so in either order of import: the program's copy does not replace the one inside the package.

<!-- test: TwoPackagesTests.ProgressBar_New_AcceptsTheConsoleOfConsoleCore, TwoPackagesTests.Sparkline_New_AcceptsTheConsoleOfConsoleCore, TwoPackagesTests.VBar_New_AcceptsTheConsoleOfConsoleCore, TwoPackagesTests.DataGrid_New_AcceptsTheConsoleOfConsoleCore, TwoPackagesTests.ConsoleLayout_New_AcceptsTheConsoleOfConsoleCore, TwoPackagesTests.LayoutHelper_New_AcceptsTheConsoleOfConsoleCore, TwoPackagesTests.ConsolePanel_Render_AcceptsTheBufferOfConsoleCore, TwoPackagesTests.ConsolePanel_ClearContent_AcceptsTheBufferOfConsoleCore, compile ConsoleToProgressBar, compile ConsoleToLayout, compile ConsoleToLayoutHelper, compile BufferToPanelRender, compile BufferToPanelClearContent, compile ContentRectMember, compile ContentRectAssign, compile ContentRectToContains, compile PanelRectMember, compile CenterMember, compile CenterAssign, compile CenterRectAssign, compile PercentRectAssign, compile PercentAssign, compile WithMarginsAssign, compile ClampRectAssign, compile GridToRectArray, TwoPackagesTests.ConsolePanel_Constructor_SetsTheStyleFields, ThemeTests.CreateHTOP_FieldsAreAsDocumented, ColorHelperTests.HeatmapColor_ThresholdsAreAtHalfAndEightTenths, compile NestedEnumerationWithoutClass, compile NestedEnumerationWithClass -->
The components are compiled against the copy inside the package. The compiler treats its types as different from those of the copy that the program references, although they have the same names and the same code. A project that references both therefore meets two sets of types, and this is the result:

- **Objects.** Passing a **cConsole** or a **cConsoleBuffer** of the published package to a component compiles. At run time the call raises error -2147467262, *No such interface supported*: the constructors of **cProgressBar**, **cSparkline**, **cVBar**, **cDataGrid**, **cConsoleLayout** and **cLayoutHelper** do, and so do **Render** and **ClearContent** of **cConsolePanel**.
- **Structures.** A **ConsoleRect** or **ConsolePosition** that a component returns, such as the **Rect** field of **cConsolePanel**, or the result of **ContentRect**, **CenterRect**, **Center** or **Grid**, has the type of the copy inside the package. The compiler refuses to read a member of it (TB5027, *[ConsoleRect] does not contain 'Left', or it is inaccessible in this context*), to assign it to a **ConsoleRect** variable (TB5028, *Unable to convert type 'ConsoleRect' to type 'ConsoleRect'*) and to pass it to **ConsoleRect_Contains** (TB5001, *Validation of call to 'ConsoleRect_Contains' failed. Argument for 'rect': cannot coerce type 'ConsoleRect' to 'ConsoleRect'*).
- **Enumerations.** A **ConsoleColor** is a number, so the colour members work: **cConsoleTheme**, **mConsoleThemeFactory** and **cColorHelper** give and take colours, and **cConsolePanel** keeps its style fields.
- **Nested enumerations.** The enumerations of the components, such as **PanelBorderStyle**, are written without the class: `PanelBorderStyle.Double`. The form `cConsolePanel.PanelBorderStyle.Double` is refused (TB5079, *Unrecognized symbol 'cConsolePanel'*).
<!-- /test -->

A program that references only this package cannot create a **cConsole**, and a component cannot be created without one.

<!-- test: ProgressBarTests.Render_DrawsTheFilledPartInGreenAndTheEmptyPartInDarkGray, PanelTests.Render_Title_SampleOfThePage, LayoutTests.Render_DrawsTheBordersAndTitlesOfEveryPanelInTheColoursOfTheTheme -->
The components work when their source files are part of the program's own project and the project references ConsoleCore and not this package: there is then one set of types, and a **cConsole** reaches every component. The files are the `.twin` files of the `Components` folder in the sources of this package, which is published under the MIT licence. The members described on these pages are the members of that code, and a sample of these pages prints what it shows in such a project.
<!-- /test -->

### How a component works

Every component keeps what its constructor was given and draws only into the buffer. The pattern for a drawing component is:

1. Create a [**cConsole**](../TBMANLIB_ConsoleCore/cConsole) and call [**EnterFullScreenMode**](../TBMANLIB_ConsoleCore/cConsole#enterfullscreenmode).
2. Create the component with the console: `Set bar = New cProgressBar(con)`.
3. Call the component's `Render` members to draw into the buffer.
4. Call [**Refresh**](../TBMANLIB_ConsoleCore/cConsole#refresh) to show the buffer.

<!-- test: ProgressBarTests.Render_BarMadeBeforeFullScreenMode_RaisesError91, VBarTests.Render_BarMadeBeforeFullScreenMode_RaisesError91, SparklineTests.Render_SparklineMadeBeforeFullScreenMode_RaisesError91, DataGridTests.Render_GridMadeBeforeFullScreenMode_RaisesError91, ProgressBarTests.Render_AfterFullScreenModeWasLeftAndEnteredAgain_DrawsIntoTheOldBuffer, LayoutTests.Render_WhenTheConsoleIsNotInFullScreenMode_RaisesError91, LayoutTests.New_ConsoleNotInFullScreenMode_IsAccepted_AndTheSizeIsReadWhenTheLayoutIsMade, ProgressBarTests.Render_DoesNotClearTheCellsAroundTheBar, ProgressBarTests.Render_CellsOutsideTheBuffer_AreDropped, ProgressBarTests.Render_ThenRefresh_ShowsTheBarOnTheScreenBuffer -->
**cProgressBar**, **cSparkline**, **cVBar** and **cDataGrid** take `console.Buffer` in their constructor and keep it. If the console is not in full-screen mode at that moment, **Buffer** is **Nothing**, the component holds **Nothing**, and its first draw raises error 91, *Object variable or With block variable not set*. A component keeps the buffer it was given: after [**ExitFullScreenMode**](../TBMANLIB_ConsoleCore/cConsole#exitfullscreenmode) and a new **EnterFullScreenMode** the console has a new buffer, and the component still draws into the old one, which the console no longer shows. [**cConsolePanel**](cConsolePanel) and the themes take no console, and [**cConsoleLayout**](cConsoleLayout) reads the buffer of the console each time it draws.

The components do not clear the area they draw in, except where a page says so, do not check that what they draw lies inside the buffer (cells outside it are dropped), and do not flush. A bar drawn over earlier text leaves the rest of that text in place.
<!-- /test -->

Positions are columns and rows of the buffer, counted from 0 at the top left, in that order. A component draws on a black background unless a parameter sets another; the defaults of each member are in its entry. The bars, borders and charts use characters such as U+2588 and U+2500, so the font of the console has to contain them.

No component reads a key or a mouse event. A program that reacts to them uses [**ReadKey**](../TBMANLIB_ConsoleCore/cConsole#readkey) and the handlers of **cConsole**, and meets the defects that [ConsoleCore lists](../TBMANLIB_ConsoleCore/#defects-in-version-1010): **ReadKey** never returns in a program that has no console input, and most key codes of **ConsoleKey** are not the virtual-key codes that **ReadKey** and the key handler return.

## Defects in version 1.0.1.0

<!-- test: SparklineTests.Render_Braille_TallChart_HoldsTheUpperHalfOfTheRangeInTheUpperRow, SparklineTests.Render_Braille_ValueEqualToTheMinimum_SetsADot, SparklineTests.Render_Braille_LowestPositionOfACell_SetsTheBottomLeftDot -->
> [!WARNING] 1.0.1.0
> [**cSparkline**](cSparkline#braille) with the Braille character set draws a chart taller than 4 dots with its character rows in reverse order, and draws nothing for a value equal to the minimum when the height is a multiple of 4.

<!-- test: DataGridTests.Render_WithoutRowColors_DrawsTheRows, DataGridTests.Render_WithoutColumnAlignments_DrawsTheRows, DataGridTests.Render_WithoutColumnWidths_DrawsTheRows, DataGridTests.Render_WithoutRows_DrawsNothing -->
> [!NOTE] 1.0.1.0
> [**cDataGrid**](cDataGrid) raises error 9 in **Render** unless all four of its arrays are set.

<!-- test: DataGridTests.SetRowColors_FirstDataRowTakesTheFirstColour -->
> [!WARNING] 1.0.1.0
> [**cDataGrid.SetRowColors**](cDataGrid#setrowcolors) is indexed like the data array, header included.

<!-- test: DataGridTests.ScrollTo_ShowsTheRowInABufferTooSmallForTheTable -->
> [!WARNING] 1.0.1.0
> [**cDataGrid.ScrollTo**](cDataGrid#scrollto) only selects a row and scrolls nothing.

<!-- test: compile GridHeaderColorRead, compile GridSelectionColorRead, compile GridSelectedRowRead, compile GridShowHeaderRead, compile GridShowBordersRead -->
> [!NOTE] 1.0.1.0
> The properties of [**cDataGrid**](cDataGrid) can be set and not read: the compiler refuses a read of each.

<!-- test: LayoutTests.Resize_ScalesThePanelsToTheNewSize -->
> [!WARNING] 1.0.1.0
> [**cConsoleLayout.Resize**](cConsoleLayout#resize) computes the scale factors after it stores the new size, so they are always 1 and no panel changes.

<!-- test: LayoutTests.AddPanel_NameInUse_AddsNoPanelToTheList -->
> [!WARNING] 1.0.1.0
> [**cConsoleLayout.AddPanel**](cConsoleLayout#addpanel) with a name in use raises error 457 after it has added the panel to the list, which then counts it.

<!-- test: LayoutTests.GetPanelNames_EmptyLayout_ReturnsAnArrayWithNoElement, LayoutTests.GetAllPanels_EmptyLayout_ReturnsAnArrayWithNoElement -->
> [!NOTE] 1.0.1.0
> [**cConsoleLayout.GetPanelNames**](cConsoleLayout#getpanelnames) and [**GetAllPanels**](cConsoleLayout#getallpanels) raise error 9 on a layout that has no panel.

<!-- test: LayoutTests.CreateSidebar_AfterAnArrangementOnAnEmptyLayout_StillUsesTheWholeConsole -->
> [!WARNING] 1.0.1.0
> The first panel added to a [**cConsoleLayout**](cConsoleLayout) becomes its root panel, whatever method adds it.

<!-- test: LayoutTests.SplitHorizontal_AndLayoutHelperSplitHorizontal_DivideInTheSameDirection -->
> [!WARNING] 1.0.1.0
> [**cConsoleLayout.SplitHorizontal**](cConsoleLayout#splithorizontal) makes a left and a right panel, and [**cLayoutHelper.SplitHorizontal**](Helpers#splithorizontal) makes a top and a bottom rectangle.

<!-- test: ColorHelperTests.BrightenColor_DarkGray_IsAConsoleColour, ColorHelperTests.DimColor_DarkColour_IsNotBrighter, ColorHelperTests.IntensityColor_UsesItsBaseColour, ColorHelperTests.GradientColor_ChoosesAmongTheThreeColoursAtAQuarterAndThreeQuarters -->
> [!WARNING] 1.0.1.0
> [**cColorHelper.BrightenColor**](Helpers#brightencolor) returns 16 for **DarkGray**, which is not a **ConsoleColor**. [**DimColor**](Helpers#dimcolor) of a dark colour returns **DarkGray**. [**IntensityColor**](Helpers#intensitycolor) ignores its base colour, and [**GradientColor**](Helpers#gradientcolor) is a three-step choice, not a gradient.

<!-- test: VBarTests.Render_CustomStyle_DrawsACharacterOfItsOwn -->
> [!WARNING] 1.0.1.0
> [**cVBar**](cVBar#barcharstyle) has a style, **Custom**, that draws the same character as **Block**.

<!-- test: ProgressBarTests.RenderWithBrackets_DrawsThePercentage -->
> [!WARNING] 1.0.1.0
> [**cProgressBar.RenderWithBrackets**](cProgressBar#renderwithbrackets) draws no percentage.

<!-- test: VBarTests.RenderWithLabel_LabelIsCentredUnderTheBar -->
> [!WARNING] 1.0.1.0
> [**cVBar.RenderWithLabel**](cVBar#renderwithlabel) writes the label one column to the right of the centre of the bar.

<!-- test: SparklineTests.Render_SeriesStartingAtOne_DrawsTheChart, VBarTests.RenderHistory_ArrayStartingAtOne_DrawsTheChart, ColorHelperTests.CycleColor_ListStartingAtOne_GivesTheFirstElementForIndexZero -->
> [!WARNING] 1.0.1.0
> [**cSparkline.Render**](cSparkline#the-series), [**cVBar.RenderHistory**](cVBar#renderhistory) and [**cColorHelper.CycleColor**](Helpers#cyclecolor) address their array from index 0, and raise error 9, or give a wrong element, for an array with another lower bound. **RenderHistory** has drawn the wrong values before it raises the error.

## Classes and modules

- [cConsoleLayout](cConsoleLayout) -- a set of named panels, with splits, a grid, a sidebar and a header and footer
- [cConsolePanel](cConsolePanel) -- a rectangle with a border, a title and padding, and the content area inside it
- [cConsoleTheme](cConsoleTheme) -- a set of named colours, and the ready-made themes of **mConsoleThemeFactory**
- [cDataGrid](cDataGrid) -- a table of text with column widths, alignments and a selected row
- [cProgressBar](cProgressBar) -- horizontal and vertical progress bars
- [cSparkline](cSparkline) -- a small line or bar chart of a series of values
- [cVBar](cVBar) -- vertical bar charts, single, grouped and as a history
- [Helpers](Helpers) -- **cColorHelper** picks colours for values, and **cLayoutHelper** computes rectangles and positions in the console window

## See Also

- [TBMANLIB_ConsoleCore](../TBMANLIB_ConsoleCore/) package -- the console, the screen buffer and the types that the components use
- [cConsole](../TBMANLIB_ConsoleCore/cConsole) class -- the full-screen mode and **Refresh**
- [cConsoleBuffer](../TBMANLIB_ConsoleCore/cConsoleBuffer) class -- the grid that the components draw into
- [Importing a package from TWINSERV](../../../../Features/Packages/Importing-TWINSERV) -- adding a published package to a project

## Test cases

The notes and warnings of this section are checked by the test cases in [TBMANLIB_ConsoleComponents-tests.twinproj](TBMANLIB_ConsoleComponents-tests.twinproj), a twinBASIC project. It uses TBMANLIB_ConsoleComponents as a [linked package](../../../../Features/Packages/Linked#manual-management): put the `.twinpack` files of this package and of [TBMANLIB_ConsoleCore](../TBMANLIB_ConsoleCore/), which the project references as well, in `%APPDATA%\twinBASIC\packages`, then run the project, and each case prints whether it passes.
