---
title: "Sample 9: ActiveX Control WebView2 + Monaco"
parent: Samples
grand_parent: Tutorials
nav_order: 12
permalink: /Tutorials/Samples/WebView2-Monaco-Control
---

# Sample 9: ActiveX Control WebView2 + Monaco
{: .no_toc }

Sample 9 is an ActiveX control for other programs to host. Inside, it is the [**WebView2**](../../tB/Packages/WebView2/WebView2/) control showing the Monaco code editor, the editor of Visual Studio Code. Outside, it is a control with two events and two methods, which a program written in VBA, in VB6 or in another language puts on its form like a button or a text box. By the end of this page you know how a user control is made in twinBASIC, how its events and methods reach the host, how the page inside it calls back into the control's code, and how the control is built and registered.

![Sample 9's control on the form frmHostTest, running in Access's Form view. The Monaco editor shows the text SELECT * FROM customers, with the control's DevTools button at its top right, and the form's Read button is under it. Around the form are Access's navigation pane, listing the form and the module HostTest, the form's tab, its record bar, and the status bar reading Form View.](Images/Sample_9.png){:width="957" height="753"}

The sample's folder is [Sample 9. ActiveX Control WebView2 + Monaco](https://github.com/twinbasic/samples/tree/main/Sample%209.%20%20%20%20ActiveX%20Control%20WebView2%20%2B%20Monaco) in the samples repository. To open it in the IDE, choose **New / Open Project**, then **Samples**, and double-click the card **ActiveX Control WebView2 + Monaco**; see [Samples](../../tB/IDE/Starting/Samples).

- TOC
{:toc}

## What it needs and how to run it

- **Start** has nothing to run: the project makes a control, not a program, and it ends with a compile error in the console. **Build** it instead. [Samples](../../tB/IDE/Starting/Samples#before-you-run-a-sample) says the same for every project of this kind.
- A build [registers the control](../../tB/IDE/Building/ActiveX-Registration) for the current user, so that other programs can create it, and **Clean** removes the registration. The control must match the program that loads it: for 64-bit Office, build **win64**. The [build box](../../tB/IDE/Building/Build-Configuration) chooses it.
- The control needs the WebView2 Runtime on the machine where it runs, as the forms of [Sample 1a](WebView2-Examples) do.
- At run time it makes the folder `tbMonacoActiveXDemo` in your local application data folder. The folder holds the Monaco files, which the control copies out of itself, and the profile of the browser. It stays after the program ends.

To try the control, build it and place it on a form of a host. [Hosting the control in Access](#hosting-the-control-in-access) gives the steps and the code for an Access form.

## How the sample is built

The project has one control, `myMonacoControl`, made from a **user control** (a `.tbcontrol` file for the design and a `.twin` file for the code), the same files as a form has. The designer shows the control as a surface with two children: the **WebView2**, named `WebView`, which fills it, and a small button, `DevTools`, at the top right. The modules `Files` and `SpecialFolders` are the helpers of Sample 1a, copied; [that page](WebView2-Examples#the-helper-modules) describes them. The Monaco files are the resource folder `MONACO_DEMO`.

The project's type is **ActiveX Control**; see [Project types](../../Features/Project-Configuration/Project-Types). A user control that is added to a project in the IDE gets the attributes below, with new identifiers. [Designer](../../tB/IDE/Forms/Designer) lists them.

## The class and its attributes

```tb inert=excerpt
[Description("")]
[FormDesignerId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA01")]
[ClassId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA02")]
[InterfaceId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA03")]
[EventInterfaceId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA04")]
[COMControl]
Class myMonacoControl
```

These attributes are what makes the class a control to a host. [**ClassId**](../../tB/Core/Attributes#classid) is the identifier by which the host creates it, [**InterfaceId**](../../tB/Core/Attributes#interfaceid) is that of the interface with its methods and properties, and [**EventInterfaceId**](../../tB/Core/Attributes#eventinterfaceid) is that of the interface of its events. [**COMControl**](../../tB/Core/Attributes#comcontrol) says that the class is an ActiveX control. A host may remember the identifiers, so they must stay the same from build to build and between the 32-bit and the 64-bit versions. That is why the template writes them as fixed values, and why the compiler warns (TB0013) about a control class without them.

Every project that is made from this sample then has the same `EAEAEAEA-...` identifiers, as the sample gives them. That is fine for reading the sample. A control that you ship needs identifiers of its own, so that it cannot be confused with another control made from the sample: make new GUIDs, as a new user control does.

## Events and methods for the host

The events are declared with [**Event**](../../tB/Core/Event) and raised with [**RaiseEvent**](../../tB/Core/RaiseEvent), as in any class. The methods are `Public` members of the class:

```tb inert=excerpt
Public Event MonacoContentChanged()
Public Event MonacoReady()

' Expose some methods to our ActiveX host
Public Sub SetMonacoData(ByVal type As String, ByVal data As String)
    WebView.JsRunAsync("setMonacoData", type, data)
End Sub

Public Function GetMonacoData() As String
    Return WebView.JsRun("getMonacoData")
End Function
```

`SetMonacoData` takes the language of the text, such as `"sql"`, `"javascript"`, `"html"` or `"css"`, and the text itself. `GetMonacoData` returns the text that is in the editor. Both call a function of the page, as the forms of Sample 1a do: [**JsRunAsync**](../../tB/Packages/WebView2/WebView2/#jsrunasync) for the call that needs no answer, and [**JsRun**](../../tB/Packages/WebView2/WebView2/#jsrun) for the one that does.

The host handles the events as it does those of any control, and calls the methods through the `Object` property of the control. [Hosting the control in Access](#hosting-the-control-in-access) shows both.

The header comment of the sample's source file names the two events `EventContentChanged` and `EventMonacoReady`. Those are the names of the members of the helper interface below, not of the events that the host sees: the events are `MonacoContentChanged` and `MonacoReady`.

## Hosting the control in Access

An Access form holds the control as it holds any ActiveX control. Access must have the same bitness as the build: **File > Account > About Access** says whether it is 32-bit or 64-bit.

1. Build the sample for that platform, which registers the control.
2. In Access, choose **Create > Form Design**.
3. On the **Form Design** tab, open the gallery of controls, choose **ActiveX Controls...**, and choose the sample's control. Its ProgID is `NewProject.myMonacoControl`.
4. Make the control large enough for an editor, and set its **Name** to `myMonacoControl1` in the **Other** tab of the Property Sheet.
5. Add a command button named `cmdRead`.
6. Choose **View Code**, and paste the code below into the form's module.

```vb
Option Compare Database
Option Explicit

' Fires once the Monaco editor inside the control has loaded.
Private Sub myMonacoControl1_MonacoReady()
    myMonacoControl1.Object.SetMonacoData "sql", "SELECT * FROM customers"
End Sub

' Fires on every change to the editor's text.
Private Sub myMonacoControl1_MonacoContentChanged()
    Debug.Print "changed: "; myMonacoControl1.Object.GetMonacoData()
End Sub

Private Sub cmdRead_Click()
    MsgBox myMonacoControl1.Object.GetMonacoData()
End Sub
```

Before running the form, the code window shows whether Access has read the control's events: choose `myMonacoControl1` in its left list, and the right list names `MonacoReady` and `MonacoContentChanged`.

Open the form in Form view, from the **View** button or by double-clicking it in the Navigation Pane. The editor loads and shows `SELECT * FROM customers`. Each change to the text prints a line to the Immediate window (**Ctrl+G** in the VBA editor), and **cmdRead** shows the text in a message box.

Call `SetMonacoData` and `GetMonacoData` only after `MonacoReady`: until then the editor does not exist, and the call fails inside the page.

## The page calls back into the control

The editor has to tell the control about two things: that it has loaded, and that its text has changed. The page does it by calling an object of the control's code, which the control publishes with [**AddObject**](../../tB/Packages/WebView2/WebView2/#addobject), as in [Sample 1a](WebView2-Examples#the-page-calls-basic-objects). The object is not the control itself. It is the control seen through a small interface of two procedures:

```tb inert=excerpt
[InterfaceId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA05")]
Interface IJavascriptExposedHost
    Sub EventContentChanged()
    Sub EventMonacoReady()
End Interface
```

The control [**Implements**](../../tB/Core/Implements) the interface, and its two procedures raise the control's events:

```tb inert=excerpt
Implements IJavascriptExposedHost

Private Sub EventContentChanged() Implements IJavascriptExposedHost.EventContentChanged
    RaiseEvent MonacoContentChanged()
End Sub

Private Sub EventMonacoReady() Implements IJavascriptExposedHost.EventMonacoReady
    RaiseEvent MonacoReady()
End Sub
```

In the **Ready** event of the **WebView2**, the control gives the page an object of the interface type, and not `Me`:

```tb inert=excerpt
Dim javascripthostInterface As IJavascriptExposedHost = Me
Me.WebView.AddObject("myHost", javascripthostInterface, UseDeferredInvoke:=True)
```

There are two reasons, and both are good practice. The first is that the page then sees only the two procedures that it is meant to call. If the control were passed as `Me`, the page could call every public member of the class, `SetMonacoData` and `GetMonacoData` among them. The second is `UseDeferredInvoke:=True`. The procedures raise events into the host, and a host's handler may call the control again, for example `GetMonacoData`, which calls into the **WebView2**. A call into the control from inside a call of the page that is still being answered is not allowed. A deferred call is made after the page's call has returned; the price is that the page gets no return value, and these two procedures have none. [Re-entrancy](../WebView2/Re-entrancy) explains the rule.

On the page, `script.js` makes the calls. It has them at two places: when the editor has been created, and on each change of the text:

```js
editor.onDidChangeModelContent((e) =>
    {
        // when we change the content, inform the host of the change.
        chrome.webview.hostObjects.myHost.EventContentChanged();
    });

// ... after the editor is created:
chrome.webview.hostObjects.myHost.EventMonacoReady();
```

The page also holds the two functions the control calls, `setMonacoData(type, data)`, which sets the language and the text of the editor, and `getMonacoData()`, which returns the text.

## Starting the editor

The sequence at start-up shows when each part may be used:

1. The **Create** event comes first, before the browser exists. The sample uses it to choose the folder where the browser keeps its profile, with the property **UserDataFolder** of **EnvironmentOptions**.
2. **Ready** comes when the browser can be used. The control copies the Monaco files, maps the host name `monaco.example` to the folder, navigates to its `index.html`, and publishes `myHost`.
3. **NavigationComplete** comes when the page has loaded. The control calls the function `initMonaco` of the page, which creates the editor.
4. The page calls `EventMonacoReady`, and the host receives **MonacoReady**.

```tb inert=excerpt
Private Sub WebView_Create() Handles WebView.Create
    dataPath = GetSpecialFolder(KnownFolders_CSIDLs.CSIDL_LOCAL_APPDATA) & "\tbMonacoActiveXDemo"
    Me.WebView.EnvironmentOptions.UserDataFolder = dataPath
End Sub

Private Sub WebView_NavigationComplete(ByVal IsSuccess As Boolean, ByVal WebErrorStatus As Long) Handles WebView.NavigationComplete
    WebView.JsRunAsync("initMonaco")
End Sub
```

Setting the folder in **Create** matters for a control more than for a program. Without it, the browser keeps its profile in a folder beside the program that hosts the control, and an Office program will almost certainly not allow it to create one there. [Customize the UserDataFolder](../WebView2/Customize-UserDataFolder) describes the problem, and this handler is its example.

The editor exists only after step 4. Until **MonacoReady** has been raised, `SetMonacoData` and `GetMonacoData` call functions of a page whose editor has not been made, and they fail inside the page. The sample does not stop a host from calling them early. A control for other people's programs should either keep a flag that is set by `EventMonacoReady` and refuse a call before it, or remember the data from an early `SetMonacoData` and apply it when the editor exists.

## Errors

The control handles the **Error** event of the **WebView2** as the forms of Sample 1a do. A missing runtime gives the code `&H80070002`, and the control shows a message that names the runtime:

```tb inert=excerpt
Private Sub WebView_Error(ByVal code As Long, ByVal msg As String) Handles WebView.Error
    Const ERR_FILE_NOT_FOUND As Long = &H80070002
    If code = ERR_FILE_NOT_FOUND Then
        MsgBox("Failed to initialize the WebView2 control.  Please check that the WebView2 runtime (Evergreen) is installed on this machine.")
    Else
        MsgBox("WebView2 Runtime Error " & Hex(code) & vbCrLf & vbCrLf & msg)
    End If
End Sub
```

A message box is right for a demonstration. A control that is used inside the programs of other people should not stop them with a box of its own. It should raise an event, with the code and the text, and let the host decide.

## The DevTools button

The small button at the top right opens the developer tools of the browser with [**OpenDevToolsWindow**](../../tB/Packages/WebView2/WebView2/#opendevtoolswindow). It is there for the person who is developing the page, and a control that is released can leave it out.

## Where to go next

- [ActiveX registration](../../tB/IDE/Building/ActiveX-Registration) -- what a build registers, and where.
- [Build configuration](../../tB/IDE/Building/Build-Configuration) -- the choice of win32 or win64 for the host.
- [Project types](../../Features/Project-Configuration/Project-Types) -- what an ActiveX Control project is.
- [Attributes](../../tB/Core/Attributes) -- **ClassId**, **InterfaceId**, **EventInterfaceId** and **COMControl**.
- [Re-entrancy](../WebView2/Re-entrancy) and [JavaScript interop](../WebView2/JavaScript-Interop) -- the reasons behind `UseDeferredInvoke` and the three bridges.
- [Customize the UserDataFolder](../WebView2/Customize-UserDataFolder) -- the **Create** event in detail.
- [Sample 1a: WebView2 Examples](WebView2-Examples) -- the same Monaco editor in a form of a program, with a live preview.
