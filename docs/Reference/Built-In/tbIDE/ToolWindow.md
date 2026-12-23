---
title: ToolWindow
parent: tbIDE Package
permalink: /tB/Packages/tbIDE/ToolWindow
has_toc: false
---

# ToolWindow class
{: .no_toc }

A dockable / floating IDE pane whose contents are rendered as HTML. Created by [**ToolWindows.Add**](ToolWindows#add); the addin populates its DOM through the [**RootDomElement**](#rootdomelement) --- an [**HtmlElement**](HtmlElement) at the root of the pane --- and shows the pane by setting [**Visible**](#visible) = **True** (tool windows start out invisible).

```tb check_build
Private WithEvents myWindow As ToolWindow

Private Sub Button1_OnClick()
    Set myWindow = Host.ToolWindows.Add("MyAddIn.MyWindow", "MyAddIn.MyWindowPosition")
    With myWindow
        .Title = "Hello from My AddIn"
        With .RootDomElement
            .Properties.suggestedWidth  = "400px"
            .Properties.suggestedHeight = "300px"
            With .ChildDomElements.Add("greeting", "h1")
                .Properties.innerText = "Hello, world!"
            End With
        End With
        .Visible = True
    End With
End Sub
```

The pane first shows floating over the IDE, centred in its window, at the suggested size:

![A floating tool window titled Hello from My AddIn, 400 by 300 pixels, holding the heading Hello, world!](Images/ToolWindow.png){:width="400" height="300"}

The user can dock it as the IDE's own panels are docked, by dragging the grip at the left of its title bar onto the edge of a docked panel. Here it is dropped on the top edge of PROPERTIES:

![The right-hand column of the IDE: PROJECT EXPLORER, then the tool window Hello from My AddIn docked under it, then the header of PROPERTIES.](Images/ToolWindow_Docked.png){:width="267" height="668"}

A `WithEvents` reference receives [**OnClose**](#onclose) when the user dismisses the pane --- typically the addin uses that event to release any per-window state (timers, references to DOM elements …).

* TOC
{:toc}

## Tool-window default member --- jQuery-style child lookup

[**RootDomElement**](#rootdomelement) is the **DefaultMember** of the **ToolWindow** interface --- so `myToolWindow.(...)` is equivalent to `myToolWindow.RootDomElement.Properties.(...)`. Because [**HtmlElementProperties**](HtmlElementProperties) is `[COMExtensible(True)]`, a string passed in parenthesis-syntax is resolved against the DOM at run time. The IDE treats CSS-style selectors specially, so:

```tb check_build
' Find the descendant element whose id is "dataEntry" and read its .Value:
Dim entered As String = myToolWindow("#dataEntry").Value
```

Useful for accessing a single child element by ID without holding a separate `As HtmlElement` reference for it.

## Suggested initial size

[**RootDomElement**](#rootdomelement) accepts `.Properties.suggestedWidth` and `.Properties.suggestedHeight` (CSS-length strings like `"400px"`). These are *one-shot* hints --- used the **first time** the tool window opens as a floating pane; once the user resizes (or after position persistence takes effect through [**ToolWindows.Add**](ToolWindows#add)'s persistence ID), the IDE remembers the user's chosen size and the suggested values are ignored.

The IDE sets each value as the floating pane's CSS `width` or `height`, then centres the pane in its window. So any CSS length works, including `vw` and `vh`, which are relative to the IDE's window. A pane that should fit in a small IDE window can cap its size with `min()`:

```tb check_build
With myWindow.RootDomElement
    .Properties.suggestedWidth = "min(480px, 85vw)"
    .Properties.suggestedHeight = "min(640px, 85vh)"
End With
```

With fixed sizes only, a pane opened in a small IDE window is larger than the window.

> [!NOTE]
> Set `suggestedWidth` / `suggestedHeight` before the first time the pane becomes visible. If the pane has previously been opened by this user (and a persistence ID was supplied to [**ToolWindows.Add**](ToolWindows#add)), the IDE-remembered size wins.

## Properties

### Name
{: .no_toc }

The internal name supplied to [**ToolWindows.Add**](ToolWindows#add). **String**, read-only.

### Resizable
{: .no_toc }

Whether the user is allowed to resize the pane. **Boolean**, read / write. Default **True**.

Syntax: *toolWindow*.**Resizable** [ = *value* ]

### RootDomElement
{: .no_toc }

The root [**HtmlElement**](HtmlElement) of the pane's DOM. **DefaultMember** --- see [Tool-window default member](#tool-window-default-member--jquery-style-child-lookup) above.

Syntax: *toolWindow*.**RootDomElement** **As** [**HtmlElement**](HtmlElement)

### Title
{: .no_toc }

The pane's title-bar text. **String**, read / write. Update at any time to reflect changing state (selection counts, dirty markers, …).

Syntax: *toolWindow*.**Title** [ = *value* ]

### Visible
{: .no_toc }

Whether the pane is shown. **Boolean**, read / write. Default **False** --- newly-created tool windows are invisible until the addin sets this to **True**.

Syntax: *toolWindow*.**Visible** [ = *value* ]

> [!NOTE]
> Showing the pane sets the `display` style of [**RootDomElement**](#rootdomelement) to `block`, replacing any value the addin gave it. Put a flex or grid layout on a child element of the root instead, and give both the root and that child a `height` of `100%` for the layout to fill the pane.

## Methods

### ApplyCss
{: .no_toc }

Injects a `<style>` block into the pane's DOM that applies to every element inside the pane. Useful for global CSS --- class selectors, custom-element styling, hover effects --- that would be awkward to set element by element through [**HtmlElementProperties**](HtmlElementProperties).

Syntax: *toolWindow*.**ApplyCss** *styles*

*styles*
: *required* The CSS text. **String**.

```tb check_build
' Load CSS from an embedded resource:
Dim css As String = StrConv(LoadResDataInternal("styles.css", "STYLESHEETS"), VbStrConv.vbFromUTF8)
myToolWindow.ApplyCss css
```

### BringToFront
{: .no_toc }

Places a floating pane in front of the IDE's other floating panes and tool windows, as a click on it does. It does not move the keyboard focus to the pane. For a docked pane it does nothing.

Syntax: *toolWindow*.**BringToFront**

```tb check_build
myToolWindow.Visible = True
myToolWindow.BringToFront
```

Call it when the pane has something new to show and another floating pane may be in front of it.

### Close
{: .no_toc }

Closes the pane. The matching [**OnClose**](#onclose) event fires before the call returns.

Syntax: *toolWindow*.**Close**

### GetChildElementById
{: .no_toc }

Returns the element of the pane whose `id` is given: one that the addin added with [**HtmlElements.Add**](HtmlElements#add), whose first argument is that `id`.

Syntax: *toolWindow*.**GetChildElementById**( *ChildId* ) **As** [**HtmlElement**](HtmlElement)

*ChildId*
: *required* The element's `id`, with no `#` in front of it. **String**.

```tb check_build
myToolWindow.GetChildElementById("status").Properties.innerText = "Ready"
```

The addin does not need to keep a reference to each element it adds. For an `id` that no element has, **GetChildElementById** returns an object all the same, never **Nothing**.

### GetComputedStyleOfChild
{: .no_toc }

Returns the style that the browser computed for an element of the pane, or for one of its pseudo-elements: the values that its CSS, the pane's [**ApplyCss**](#applycss) and the IDE's theme give it in the end.

Syntax: *toolWindow*.**GetComputedStyleOfChild**( *ChildId* [, *PsuedoElement* ] ) **As** [**HtmlEventProperties**](HtmlEventProperties)

*ChildId*
: *required* The element's `id`, as for [**GetChildElementById**](#getchildelementbyid). **String**.

*PsuedoElement*
: *optional* A pseudo-element of the element, `"::before"` or `"before"`; a single colon, `":before"`, raises an error. **String**. Left out, the element's own style.

Read a property of the style by its CSS name, as JavaScript names it: `color`, `backgroundColor`. Each value is a **String** as the browser gives it, such as `"rgb(1, 2, 3)"`.

```tb check_build
Dim colour As String = myToolWindow.GetComputedStyleOfChild("status").Item("color").Value
```

Reading a property for an `id` that no element has raises error -2147467259, *Unspecified error*.

<!-- test: bug getcomputedstyle-alert -->
> [!NOTE] BETA 1063
> Each read of a property of the returned style opens a message box in the IDE, holding the whole style as JSON, which has to be closed with **OK** before the read returns. Read the values that the addin needs once, rather than in a loop or a timer.

## Events

### OnClose
{: .no_toc }

Fires when the pane is closed --- either by the user dismissing it or by the addin calling [**Close**](#close). Use this to release any per-window state (timers, references to DOM elements, …).

Syntax: *toolWindow*_**OnClose**()
