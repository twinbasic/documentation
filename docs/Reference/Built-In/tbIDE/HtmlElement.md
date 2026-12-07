---
title: HtmlElement
parent: tbIDE Package
permalink: /tB/Packages/tbIDE/HtmlElement
has_toc: false
---

# HtmlElement class
{: .no_toc }

One DOM element inside a tool window --- every node in the rendered HTML tree is reachable as an **HtmlElement**, starting from [**ToolWindow.RootDomElement**](ToolWindow#rootdomelement) and traversing down through [**ChildDomElements**](#childdomelements). Inline overlays inside a code pane (created with [**CodeEditor.AddMonacoWidget**](CodeEditor#addmonacowidget)) also appear as **HtmlElement** instances and behave identically.

```tb check_build
With myToolWindow.RootDomElement.ChildDomElements.Add("greeting", "h1")
    With .Properties
        .style.textAlign = "center"
        .style.color     = "white"
        .innerText       = "Hello, world!"
    End With
End With
```

The element's *properties* --- every CSS-style property, every DOM attribute, every custom-widget extension --- live inside the [**Properties**](#properties) bag, accessed through a dynamic resolution mechanism. See [Dynamic DOM property resolution](.#dynamic-dom-property-resolution) on the package overview for the underlying mechanism that makes `.style.textAlign = "center"` work without a statically-declared `style` member.

[Sample 10](../../../Tutorials/Samples/IDE-Addin) builds its tool window this way: `h1` headings, an `input` box and a column of `div` elements that each set `style.backgroundImage` to a gradient, `style.border`, `style.borderRadius` and `style.padding`, and listen for `"click"` with [**AddEventListener**](#addeventlistener), so that each one works as a button.

![Sample 10's tool window: the headings CURRENT PROJECT, DEBUG CONSOLE and GENERAL, each over a column of rounded blue-gradient div elements, one for each Host member the sample calls, and a text box holding 10.5 * 4.](Images/Sample10.png){:width="350" height="600"}

* TOC
{:toc}

## Properties

### ChildDomElements
{: .no_toc }

The element's child-element collection. Call [**HtmlElements.Add**](HtmlElements#add) to add new children, [**Item**](HtmlElements#item) to look one up by ID. **As** [**HtmlElements**](HtmlElements). Read-only.

### Name
{: .no_toc }

The unique ID assigned to the element when it was created via [**HtmlElements.Add**](HtmlElements#add). **String**, read-only.

### Properties
{: .no_toc }

The element's dynamic property bag --- every DOM property, every CSS-style property, every custom-widget extension lives here. **As** [**HtmlElementProperties**](HtmlElementProperties). **DefaultMember** --- so `element.<name>` is equivalent to `element.Properties.<name>`.

The bag is [`[COMExtensible(True)]`](.#dynamic-dom-property-resolution): property names are resolved against the DOM element at run time, so the accepted set is everything the underlying tag supports --- refer to MDN for standard DOM properties, and to the custom-widget documentation (Chart.js, Monaco, …) for the widget-specific properties.

## Methods

### AddEventListener
{: .no_toc }

Registers a callback to be invoked when a DOM event fires on the element.

Syntax: *element*.**AddEventListener** *DomEventName*, *CallbackFunc* [, *Data* ]

*DomEventName*
: *required* The DOM event name. **String**. Standard names (`"click"`, `"keyup"`, `"input"`, `"change"`, `"mouseenter"`, …) and custom event names raised by inline HTML (see below) both work.

*CallbackFunc*
: *required* The callback. Pass `AddressOf` a sub of signature `Sub(ByVal eventInfo As HtmlEventProperties)`. **LongPtr**.

*Data*
: *optional* An opaque value to associate with the registration. **Variant**.

```tb check_build
Private Sub AddClickableButton()
    With myToolWindow.RootDomElement.ChildDomElements.Add("myButton", "div")
        .Properties.innerText = "Click me"
        .AddEventListener("click", AddressOf MyButtonClicked)
    End With
End Sub

Private Sub MyButtonClicked(ByVal eventInfo As HtmlEventProperties)
    Host.DebugConsole.PrintText "clicked: " & eventInfo.target.id
End Sub
```

> [!IMPORTANT]
> For the four custom-widget tags (`"chartjs"`, `"monaco"`, `"listview"`, `"virtuallistview"`), the widget-specific events (e.g. Monaco's `onDidChangeModelContent`, the listview's `onClickItem`) are registered on the **widget object**, not on the DOM element. So:
>
> ```tb inert=contrast
> ' WRONG --- listener is never reached:
> monacoDivElement.AddEventListener("onDidChangeModelContent", AddressOf Handler)
>
> ' CORRECT --- register on .editor (or .listview / .chart for the other widgets):
> monacoDivElement.Properties.editor.AddEventListener("onDidChangeModelContent", AddressOf Handler)
> ```
>
> Standard DOM events (`"click"`, `"keyup"`, …) still attach directly to the DOM element through this method.

#### Custom event names from inline HTML
{: .no_toc }

Inline HTML rendered inside a tool window can raise arbitrary event names back to the addin through the IDE-side `raiseEvent()` JavaScript helper. The function signature on the JavaScript side is:

```js
raiseEvent(eventName, event, stopPropagation, ...customData)
```

--- pass an event name (any string), the DOM `event` object, a boolean controlling propagation, and any number of trailing custom-data values. The addin then registers a listener with the same event name through **AddEventListener**, and the custom-data values arrive on the [**HtmlEventProperties**](HtmlEventProperties) as `eventInfo.customData0`, `eventInfo.customData1`, … (numerically indexed from zero). This pattern is used heavily in sample 13 (listview) and sample 15 (Global Search) to attach handlers to per-item buttons rendered inside a listview's HTML.

<!-- test: bug raiseevent-plain-html-typeerror, lane addin:panes -->
> [!NOTE] BETA 1052
> **raiseEvent** works only inside a `"listview"` or `"virtuallistview"` widget, or inside a widget added with [**CodeEditor.AddMonacoWidget**](CodeEditor#addmonacowidget). It passes the event to the nearest enclosing widget: in a list view, register the listener on the list view object, `.Properties.listview.AddEventListener("name", ...)`, as sample 15 does; in a code-editor widget, on the widget's own element. In plain tool-window HTML there is no such widget, and **raiseEvent** throws a `TypeError` in the IDE's page and the listener is not called.
>
> From plain HTML, an inline handler can call the listener itself. **AddEventListener** stores a listener for a name that is not one of the element's DOM events on the element, under that name, so an inline `onclick='this.parentNode.myEvent(event)'` calls the listener its parent registered as `"myEvent"`, and `eventInfo.target.id` names the element clicked.

### Remove
{: .no_toc }

Removes the element from the DOM. Any child elements are removed with it. Any event listeners registered on this element are released.

Syntax: *element*.**Remove**
