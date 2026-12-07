---
title: "Sample 6: CustomControls"
parent: Samples
grand_parent: Tutorials
nav_order: 9
permalink: /Tutorials/Samples/CustomControls
---

# Sample 6: CustomControls
{: .no_toc }

Sample 6 is a tour of the controls of the [CustomControls package](../../tB/Packages/CustomControls/): ten forms, each of which opens the next. Each form shows one part of what the controls can do: anchoring and docking, borders and corners, gradient fills, text rendering, a data grid, a slider and text boxes. Nearly all of the sample is design work, done in the form designer, and the code is a few lines to a form. By the end of this page you know what each of the controls offers, which properties produce each effect, and where to look in a form to see how it is set.

![The first CustomControls form, HelloWorld, open in the form designer: a label that shows its design-time text TimeLabel, three lines of greeting, and hexagonal NEXT and CLOSE buttons.](Images/Sample_6.png){:width="480" height="344"}

The sample's folder is [Sample 6. CustomControls](https://github.com/twinbasic/samples/tree/main/Sample%206.%20%20%20%20CustomControls) in the samples repository. To open it in the IDE, choose **New / Open Project**, then **Samples**, and double-click the card **CustomControls**; see [Samples](../../tB/IDE/Starting/Samples).

- TOC
{:toc}

## What it needs and how to run it

- **Start** (<kbd>F5</kbd>) runs the sample as it is. It is a Standard EXE, and its startup object is the form `HelloWorld`.
- The sample needs nothing else: the controls are in the CustomControls package, which ships with the IDE, and they draw themselves.
- The forms are best seen at run time, but the form designer also shows each one as it will look. [Previewing](../../tB/IDE/Forms/Previewing) describes the preview of a form.
- The sample writes nothing to disk and starts nothing else.

## How the sample is built

There are no modules. The project is ten form classes, a `Sub Main` in a module `HelloWorldTest`, and the package. Every form is a **WaynesForm**, the package's own form, and every control on it is one of the package's controls: **WaynesButton**, **WaynesLabel**, **WaynesFrame**, **WaynesGrid**, **WaynesSlider**, **WaynesTextBox** or **WaynesTimer**. The controls are drawn by the package and not by Windows, so they look the same on every system. Every look they have comes from the properties of a few style objects: [**Fill**](../../tB/Packages/CustomControls/Styles/Fill), [**Borders**](../../tB/Packages/CustomControls/Styles/Borders), [**Corners**](../../tB/Packages/CustomControls/Styles/Corners) and [**TextRendering**](../../tB/Packages/CustomControls/Styles/TextRendering).

The forms are in this order, and each one has a **NEXT** and a **CLOSE** button:

| Form | What it shows |
|---|---|
| `HelloWorld` | A label with the time, updated by a timer |
| `Example_Anchoring` | Buttons anchored to different sides of a resizable form |
| `Example_BordersAndCorners` | Border widths and colours, curved, notched and cut-out corners |
| `Example_Buttons` | Buttons made to look like those of Mac, Windows XP, Aero and Windows 10, and many other styles |
| `Example_DataGrid` | Two grids with different settings |
| `Example_Docking` | Controls docked to the sides of a frame, and one that fills the rest |
| `Example_FillPatterns` | The gradient patterns, with their granularity |
| `Example_Slider` | Sliders, one of them moved by a timer |
| `Example_TextBox` | Text boxes with borders, fonts, selections and text decorations |
| `Example_TextRendering` | Fonts, alignment, padding, shrink-to-fit and outlined text |

## The code in the sample

`Sub Main` opens the first form, with [**With**](../../tB/Core/With) and `Show(vbModal)`:

```tb inert=excerpt
Public Sub Main()
    With New HelloWorld
        .Show(vbModal)
    End With
End Sub
```

The form `HelloWorld` has the longest code of the ten. A **WaynesForm** raises no **Load** event, so the form sets up its controls in its constructor, `Sub New`. A **WaynesTimer** named `OneSecondTimer` has an **Interval** of 1000 milliseconds in the designer, and its **Timer** event updates the label with the time:

```tb inert=excerpt
Sub New()
    Me.UpdateTimerLabel()
End Sub

Private Sub UpdateTimerLabel()
    Me.TimeLabel.Caption = Now()
End Sub

Private Sub Timer_Timer() Handles OneSecondTimer.Timer
    Me.UpdateTimerLabel()
End Sub
```

The constructor sets the label once, so the label shows the time at once and not after the first tick of the timer. Events are bound with the [**Handles**](../../tB/Core/Handles) clause, which lets the procedure have any name.

The buttons of every form do the same two things. **CLOSE** closes the form. **NEXT** closes it and opens the next one:

```tb inert=excerpt
Private Sub CloseButton_Click() Handles CloseButton.Click
    Me.Close
End Sub

Private Sub NextButton_Click() Handles NextButton.Click
    Me.Close

    With New Example_Anchoring
        .Show(vbModal)
    End With
End Sub
```

The ten forms are chained by hand: each one knows the name of the next, so a new form between two needs a change in the first of them. That is acceptable in a demonstration. A program with many forms keeps the order in one place, and a Close that is not followed by a new form ends the chain, as the **CLOSE** buttons do. Note also that the next form is shown from inside the click handler of the previous one.

The other forms have only these two buttons, with one exception. `Example_Slider` has a **WaynesTimer**, with an **Interval** of 1, that adds 1 to the **Value** of a slider on every tick:

```tb inert=excerpt
Private Sub Timer_Timer() Handles Timer.Timer
    Me.MovingSlider.Value += 1
End Sub
```

## Anchoring and docking

`Example_Anchoring` has six buttons on a form that can be resized, and the sentence "Preview the form and try resizing it". Each button has a different [**Anchors**](../../tB/Packages/CustomControls/Styles/Anchors) setting. Anchoring decides which sides of a control keep their distance from the edge of the form when the form changes size:

- A control anchored on all four sides grows with the form.
- One anchored at the top, left and right stretches in width and keeps its height.
- One anchored at the top, left and bottom stretches in height and keeps its width.
- A control that is anchored on no side floats: it stays at the same relation to the centre of the form.
- The **NEXT** and **CLOSE** buttons of every form are anchored at the bottom only, so they stay at the bottom edge.

`Example_Docking` does the same with [**Dock**](../../tB/Packages/CustomControls/Enumerations/DockMode). Docking attaches a control to a side of its container and sizes it along that side. The form has a **WaynesFrame** with four buttons docked top, bottom, left and right, and a **WaynesLabel** with `tbDockFill`, which takes what is left over. A frame is a container: its docked children are positioned inside it.

Neither form has code. Anchoring and docking are properties of the control, set in the designer, and the form engine does the work when the form is resized. A control that you write yourself needs no code for them either.

## Fills and gradients

Every colour in the package is a [**Fill**](../../tB/Packages/CustomControls/Styles/Fill): a set of colour points with a *pattern* that says how the colours spread over the area. `Example_FillPatterns` shows each pattern in a label: `NorthToSouth`, `SouthToNorth`, `WestToEast`, `EastToWest`, the four diagonals, and four corner patterns. The labels with a star use the alternative algorithm of the same pattern. The list of patterns is the enumeration [**FillPattern**](../../tB/Packages/CustomControls/Enumerations/FillPattern).

A fill has any number of colour points, each with a position in percent and a 32-bit colour that includes transparency. Its **Granularity** is the number of shades the gradient is divided into: the form shows granularity 10, and then granularity 2, which gives two tones with a sharp edge and is how the traditional Windows button border is drawn. A fill is used for the background, for borders and for the text, so a gradient can colour a letter as well as a panel.

## Borders and corners

`Example_BordersAndCorners` shows the other two parts of a control's outline. [**Borders**](../../tB/Packages/CustomControls/Styles/Borders) is a list with any number of lines. Each one has a width and a fill, so a control can have two borders, a gradient border, or many borders together. [**Corners**](../../tB/Packages/CustomControls/Styles/Corners) sets the shape of each of the four corners on its own: curved with a radius, notched, or cut out. A button with a large radius on all corners becomes a circle, and the form has one, `SimulatedCircle`.

`Example_Buttons` combines these to copy other designs. A button of the style of Windows XP or Windows 10 is a **WaynesButton** with its fills, borders and corners set, and it has four states, **NormalState**, **HoverState**, **FocusedState** and **PressedState**, each with its own look. A note on the form says that the buttons that copy the operating system need work before their hover, pressed and focused states match those of the real buttons.

## Text

`Example_TextRendering` is about the [**TextRendering**](../../tB/Packages/CustomControls/Styles/TextRendering) object. It shows:

- the font properties: bold, italic, underline and strikeout;
- nine values of [**Alignment**](../../tB/Packages/CustomControls/Enumerations/TextAlignment), from top left to bottom right;
- [**Padding**](../../tB/Packages/CustomControls/Styles/Padding) on each side, which moves the text inside the control;
- the overflow mode **tbShrinkToFit**, which scales a long text down to fit instead of cutting it off with an ellipsis;
- a text with a gradient fill, and a text with one or more *outlines*, which are defined like the borders of a button.

`Example_TextBox` shows the **WaynesTextBox**, the editable single line. It uses the same style objects, so its look is as free as that of a label. The text box also handles the caret, the selection, select-all, cut, copy and paste, and selection by word, and it can colour parts of its text or underline them with decorations.

## Data grid

`Example_DataGrid` has two **WaynesGrid** controls. A grid does not hold its data. It has a **RowCount** and raises an event, **GetCellText**, for each cell that is drawn, and the code gives the text for that cell. The two grids of the sample differ only in their settings, for example the height of the header row, which is 25 on the first and 40 on the second. The grid supports scrolling with the mouse wheel, resizing of columns and rows, a click on a header, highlighting of the cell under the mouse, and the arrow keys and <kbd>Tab</kbd>.

[Sample 8](FilePropertyViewer) is a small program that fills a grid through **GetCellText**, with the code shown.

## Slider and timer

`Example_Slider` has sliders configured in the designer, and the labels of the form give the settings of four of them: a range of 0 to 200 with a step of 1 and a paging step of 10, a range of 500 to 1000 with a step of 50, a range of 0 to 1000 that shows its value as a percentage, and a range of 0 to 500 with **WrapAround** and a **MoveInterval** of 10, the one the timer moves. The slider has two parts, the background and the block, and each has its own fill, borders and corners. With **WrapAround** on, a value outside the range is allowed and the block wraps round to the opposite edge, which is what the moving slider of the form shows as the timer raises its value. **MoveInterval** is the delay, in milliseconds, between the automatic steps while a mouse button is held on the track.

## Where to go next

- [CustomControls tutorials](../CustomControls/) -- the introduction to controls written in BASIC.
- [Defining a CustomControl](../CustomControls/Defining) -- write a control of your own, beginning with the sample's package.
- [Painting and drawing to your control](../CustomControls/Painting) -- the **Canvas** that all of the controls draw on.
- [CustomControls package reference](../../tB/Packages/CustomControls/) -- every control, style object and enumeration.
- [WaynesGrid](../../tB/Packages/CustomControls/WaynesGrid/) and [WaynesSlider](../../tB/Packages/CustomControls/WaynesSlider/) -- the two controls with the most settings.
- [Forms](../Forms) -- forms in general.
