---
title: "Sample 11: twinBASIC IDE Addin (Chart)"
parent: Samples
grand_parent: Tutorials
nav_order: 14
permalink: /Tutorials/Samples/IDE-Addin-Chart
---

# Sample 11: twinBASIC IDE Addin (Chart)
{: .no_toc }

Sample 11 draws a line chart in a tool window and moves it every half second, in the manner of a CPU monitor. The numbers are random: the window's title says *simulated data*. The sample teaches two things that [Sample 10](IDE-Addin) did not need: an element with a custom tag, which the IDE turns into a chart that the add-in configures through properties, and the **AddinTimer** class, which gives an add-in a periodic event.

![The tool window "Fake CPU Monitor (simulated data)": a line chart of two series, CPU 0 in blue and CPU 1 in red, across 30 points.](Images/Sample_11.png){:width="400" height="200"}

The project is the folder [Sample 11. twinBASIC IDE Addin (Chart)](https://github.com/twinbasic/samples/tree/main/Sample%2011.%20%20%20%20twinBASIC%20IDE%20Addin%20%28Chart%29) of the samples repository. In the IDE, open it from **New / Open Project**, in the **Samples** section; [Samples](../../tB/IDE/Starting/Samples) says how a sample opens.

- TOC
{:toc}

## What it needs and how to run it

The project is a Standard DLL that references the [tbIDE package](../../tB/Packages/tbIDE/), and it needs nothing else. Its *Build Output Path* is `${AppData}\twinbasic\addins\${Architecture}\${ProjectName}.${FileExtension}`, so a build writes `WaynesWorldCPUMonitorTest1.dll` into your own add-ins folder, `%APPDATA%\twinBASIC\addins\win32` or `%APPDATA%\twinBASIC\addins\win64`, depending on the build target. To run it:

1. Open the sample and build it.
2. Restart the IDE, which loads the add-in as it starts.
3. Open a project. A toolbar button, *CPU Monitor (Addin)*, appears at the right-hand end of the toolbar. It opens the tool window with the chart.

To remove the add-in, close the IDE and delete the DLL from `%APPDATA%\twinBASIC\addins\win32` and `%APPDATA%\twinBASIC\addins\win64`. Building the sample again in an IDE that has loaded it fails; [Rebuilding an addin the IDE has loaded](../../tB/Packages/tbIDE/#rebuilding-an-addin-the-ide-has-loaded) explains how to avoid that. [Add Ins](../../tB/IDE/AddIns/) says where the IDE looks for add-ins.

## The same skeleton

Entry point, class, `WithEvents` fields, [**OnProjectLoaded**](../../tB/Packages/tbIDE/Host#onprojectloaded) and a toolbar button are as in [Sample 10](IDE-Addin#the-entry-point), and this page does not repeat them. Two fields are new:

```tb check_build
Private WithEvents Timer As AddinTimer
Private chartElement As HtmlElement
```

The handler prints the same lines to the DEBUG CONSOLE as Sample 10 does, and still starts each with `[WaynesWorldAddin]`, which Sample 10's class name gave it. In an add-in of your own the prefix names that add-in.

## A chart is an element with a custom tag

The toolbar button's handler makes the tool window as before, and then adds one child element. The tag is not an HTML tag:

```tb
Set chartElement = .ChildDomElements.Add("myChart", "chartjs")
With chartElement
    With .Properties
        .style.overflow = "hidden"
        .style.backgroundColor = "white"
        .style.height = "100%"
        .style.width = "100%"
```

[**HtmlElements.Add**](../../tB/Packages/tbIDE/HtmlElements#add) accepts the usual HTML tags and a few tags of the IDE's own, listed under [Tool-window DOM tags](../../tB/Packages/tbIDE/#tool-window-dom-tags). `"chartjs"` makes an element that wraps the [Chart.js](https://www.chartjs.org/docs/) charting library. The sample keeps the element in a field, `chartElement`, because the timer needs it later. The `style` lines are the ordinary CSS of Sample 10: the chart fills the window.

### Configuring the chart through properties

The element has one property that an ordinary `div` does not have, `chart`. Its sub-properties follow the names of Chart.js's configuration, so the Chart.js documentation is the reference for them. Like the `style` property, they are resolved when the program runs; see [Dynamic DOM property resolution](../../tB/Packages/tbIDE/#dynamic-dom-property-resolution).

```tb inert=excerpt
.chart.config.type = "line"

.chart.data.createDataset("CPU 0")
.chart.data.datasets(0).tension = 0.3
.chart.data.datasets(0).borderWidth = 2
.chart.data.datasets(0).pointStyle = False
.chart.data.datasets(0).backgroundColor = "blue"
.chart.data.datasets(0).borderColor = "blue"

.chart.data.createDataset("CPU 1")
.chart.data.datasets(1).tension = 0.3
' ... the same properties, in red ...

.chart.options.maintainAspectRatio = False
.chart.options.scales.y.suggestedMin = 0
.chart.options.scales.y.suggestedMax = 100
```

The sample sets the chart type to a line, makes two datasets and styles each by its index, and then sets two options: the chart does not keep its aspect ratio, so it fills the window, and the vertical axis suggests a range of 0 to 100, which suits percentages. The reference does not list `createDataset`, which the IDE's chart element provides: the sample calls it with a name for the line, then uses `datasets(index)` for the dataset it made.

A loop then gives the chart thirty empty slots, a blank label and an empty point in each dataset, before the first redraw:

```tb inert=excerpt
Dim secondIdx As Long
For secondIdx = 1 To 30
    .chart.data.labels.push("")
    .chart.data.datasets(0).data.push(Null)
    .chart.data.datasets(1).data.push(Null)
Next

.chart.update("none")       ' update, no animate
```

`push` is a method of a JavaScript array, and a call on a dynamic property reaches it in the same way as a property does. `Null` makes an empty point. `update` is Chart.js's own method to redraw the chart, and the sample's comment says that `"none"` redraws without the animation.

## A timer that moves the chart

The last lines of the same block make the timer:

```tb inert=excerpt
Set Timer = New AddinTimer
Timer.Interval = 500
Timer.Enabled = True
```

[**AddinTimer**](../../tB/Packages/tbIDE/AddinTimer) is the one class of the package that an add-in makes itself, with `New`. [**Interval**](../../tB/Packages/tbIDE/AddinTimer#interval) is in milliseconds, and the timer runs while [**Enabled**](../../tB/Packages/tbIDE/AddinTimer#enabled) is **True**. Each interval it raises its [**Timer**](../../tB/Packages/tbIDE/AddinTimer#timer) event, which the sample receives because the field is declared `WithEvents`:

```tb inert=excerpt
Private Sub Timer_Timer()
    chartElement.Properties.chart.data.pushAndWrap(0, Int(Rnd * 100), False)      ' False to prevent update
    chartElement.Properties.chart.data.pushAndWrap(1, Int(Rnd * 25), True)        ' True to update
End Sub
```

The handler adds one new value to each dataset: a random number from 0 to 99 for the first line and one from 0 to 24 for the second. `pushAndWrap` is another method of the IDE's chart element that the reference does not list. The sample gives it the index of the dataset, the value, and whether the chart redraws now. The comments say that **False** prevents the redraw, so the sample redraws once per tick, after the second dataset has its value. The sample feeds it a chart that starts with thirty empty slots.

### Stopping the timer

A timer that keeps running after its window has gone does work for nothing. The sample ties the timer to the window:

```tb inert=excerpt
Private Sub myToolWindow_OnClose()
    Set Timer = Nothing
End Sub
```

[**ToolWindow.OnClose**](../../tB/Packages/tbIDE/ToolWindow#onclose) fires when the user closes the pane. Dropping the last reference to an **AddinTimer** stops it, because the class cancels its underlying timer when it terminates. Setting `Enabled = False` stops it too, and keeps the object, so the sample could set `Timer.Enabled = False` here, and set it to **True** again when the window opens.

## Shortcuts the sample takes

**The data is random, but always the same random numbers.** [**Rnd**](../../tB/Modules/Math/Rnd) says to call [**Randomize**](../../tB/Modules/Math/Randomize) before the first call, and the sample never does, so the generator starts from the same initial seed in each run and gives the same sequence. For a demonstration that does not matter. A monitor that shows a real reading replaces the two `Rnd` expressions with a call that reads it; the [Windows API tutorial](../Windows-API) shows how to declare and call a Windows function.

**The colours do not follow the theme.** The sample paints the chart's background `"white"` whatever the IDE's theme is. [**Themes.ActiveThemeNameGroup**](../../tB/Packages/tbIDE/Themes#activethemenamegroup) says whether the theme is `"dark"` or `"light"`, and the **Host**'s [**OnChangedTheme**](../../tB/Packages/tbIDE/Host#onchangedtheme) event fires when the user changes it. The pair together keep a colour right:

```tb inert=excerpt
Private Sub ApplyChartTheme()
    chartElement.Properties.style.backgroundColor = _
        If(Host.Themes.ActiveThemeNameGroup = "dark", "#1e1e1e", "white")
End Sub

Private Sub Host_OnChangedTheme(ByVal ThemeName As String)
    If Not chartElement Is Nothing Then ApplyChartTheme
End Sub
```

Call `ApplyChartTheme` once after the chart is made, in place of the fixed `"white"`.

**The toolbar identifier is not unique.** The button's identifier is `"ShowToolWindow"`, and four other samples use the same one. Name it for the add-in, as [Sample 10](IDE-Addin#shortcuts-the-sample-takes) does.

## Where to go next

- [Sample 12](IDE-Addin-Monaco) puts a Monaco code editor into a tool window, with the same custom-tag technique.
- [Sample 15](IDE-Addin-GlobalSearch) delays a search with the Windows `SetTimer` function instead of an **AddinTimer**; its page shows both.
- The [**AddinTimer**](../../tB/Packages/tbIDE/AddinTimer), [**HtmlElements**](../../tB/Packages/tbIDE/HtmlElements) and [**Themes**](../../tB/Packages/tbIDE/Themes) reference pages.
