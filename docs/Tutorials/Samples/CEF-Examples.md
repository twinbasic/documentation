---
title: "Sample 1b: Chromium Embedded Framework Examples"
parent: Samples
grand_parent: Tutorials
nav_order: 4
permalink: /Tutorials/Samples/CEF-Examples
redirect_from:
  - /Tutorials/CEF/Building-A-Browser-Shell
  - /Tutorials/CEF/Driving-Monaco
---

# Sample 1b: Chromium Embedded Framework Examples
{: .no_toc }

Sample 1b is [Sample 1a](WebView2-Examples) ported to the [**CefBrowser**](../../tB/Packages/CEF/CefBrowser/) control of the CEF package, which hosts a Chromium browser that the program ships with. It has the same four forms: a web browser with a log of the control's events, a local web page that exchanges messages with twinBASIC, the Monaco code editor with a live preview, and a Markdown viewer. The page teaches the same things as the one for Sample 1a, and in addition what is different when the browser engine is Chromium: where the runtime comes from, the checks a form must make, and the members the package does not have yet.

![The Chromium Embedded Framework Examples launcher window: the twinBASIC logo, buttons for Examples 1 to 4, and Close.](Images/Sample_1b.png){:width="297" height="419"}

The sample's folder is [Sample 1b. Chromium Embedded Framework Examples](https://github.com/twinbasic/samples/tree/main/Sample%201b.%20%20%20%20Chromium%20Embedded%20Framework%20Examples) in the samples repository. To open it in the IDE, choose **New / Open Project**, then **Samples**, and double-click the card **Chromium Embedded Framework Examples**; see [Samples](../../tB/IDE/Starting/Samples).

- TOC
{:toc}

## What it needs and how to run it

- **Start** (<kbd>F5</kbd>) runs the sample as it is. The startup form, `MainForm`, has one button for each of the four forms.
- The sample needs the CEF runtime, a set of Chromium files that is a separate download and not part of the IDE. [Getting started](../CEF/Getting-Started) lists the versions and says where to put them: a folder under `%LocalAppData%\twinBASIC_CEF_Runtime\`. Without it, the control raises its **Error** event with the path it searched. See also [Runtime files](../../tB/Packages/CEF/#runtime-files) in the reference.
- Form 3, the Monaco editor, needs Chromium 109 or later.
- The first form opens a web site, so it needs a network connection.
- Forms 2, 3 and 4 copy their web files into folders in your *Documents* folder when they open: `tbVirtualHostDemo` for the second and fourth, `tbMonacoDemo` for the third. The folders stay after the sample ends.
- The package is in beta, and the project's comments say so: it is "a direct port of the WebView2 demo", with the parts the package cannot do yet commented out.

## How the sample is built

The project references the CEF package and has the same files as Sample 1a: `MainForm` opens `Example1` to `Example4` with `With New Example1 ... .Show(vbModal)`, and the modules `Files` and `SpecialFolders` copy the web files out of the project and find the *Documents* folder. The web files are in the resource folders `VIRTUAL_HOST_DEMO`, `MONACO_DEMO` and `MARKDOWNIT_DEMO`. Read [Sample 1a](WebView2-Examples#how-the-sample-is-built) for what each of them does, and for the **LogEvent** helper that every form uses to list the control's events in a list box; the code is the same.

What changes is the control. It is named `WebView` in the forms, as in the other sample, and it is a **CefBrowser**. The sections below follow the forms in order and show only what differs.

## The browser shell form

Form `Example1` has an address bar, back, forward and reload buttons, zoom, PDF export and a DevTools button, around a **CefBrowser** named `WebView` that the designer points at `https://twinbasic.com`. The button that opens the Task Manager of Edge stays, and shows a message that it is not available in the CEF package.

![The browser shell form: the back, forward and reload buttons, the address bar showing https://twinbasic.com/, the Zoom +, Zoom -, PDF, DevTools and TaskMgr buttons, the twinBASIC home page, and below it the event log, one line per event with its time, from WebView.Ready to WebView.NavigationComplete.](Images/Sample_1b_Example1.png){:width="801" height="581"}

### Navigating

The navigation members have the names of the WebView2 control: [**Navigate**](../../tB/Packages/CEF/CefBrowser/#navigate), [**GoBack**](../../tB/Packages/CEF/CefBrowser/#goback), [**GoForward**](../../tB/Packages/CEF/CefBrowser/#goforward) and [**Reload**](../../tB/Packages/CEF/CefBrowser/#reload):

```tb check_build projname=sample1b
Private Sub btnBack_Click() Handles btnBack.Click
    WebView.GoBack()
End Sub

Private Sub btnForward_Click() Handles btnForward.Click
    WebView.GoForward()
End Sub

Private Sub btnRefresh_Click() Handles btnRefresh.Click
    WebView.Reload()
End Sub
```

The back and forward buttons follow the real history when they are set from [**CanGoBack**](../../tB/Packages/CEF/CefBrowser/#cangoback) and [**CanGoForward**](../../tB/Packages/CEF/CefBrowser/#cangoforward) after each navigation:

```tb check_build projname=sample1b
Private Sub WebView_NavigationComplete( _
        ByVal IsSuccess As Boolean, ByVal WebErrorStatus As Long) _
        Handles WebView.NavigationComplete
    btnBack.Enabled = WebView.CanGoBack
    btnForward.Enabled = WebView.CanGoForward
End Sub
```

> [!NOTE]
> *IsSuccess* and *WebErrorStatus* are part of the event signature but currently return placeholder values (`True` and `0`) --- use [**DocumentURL**](../../tB/Packages/CEF/CefBrowser/#documenturl) to confirm where the browser actually landed.

The sample also calls its `SyncBackForwardsButtons` helper right after `Navigate` in the address bar's key handler. That runs before the page has loaded, and the call from **NavigationComplete** is the one that makes the buttons correct.

### The address bar

Pressing <kbd>Enter</kbd> in the address bar starts a navigation. The other direction is the [**SourceChanged**](../../tB/Packages/CEF/CefBrowser/#sourcechanged) event, which fires whenever [**DocumentURL**](../../tB/Packages/CEF/CefBrowser/#documenturl) changes, including a change made by the page's script with `history.pushState`:

```tb check_build projname=sample1b
Private Sub AddressBar_KeyDown(KeyCode As Integer, Shift As Integer) _
        Handles AddressBar.KeyDown
    If KeyCode = vbKeyReturn Then WebView.Navigate AddressBar.Text
End Sub

Private Sub WebView_SourceChanged(ByVal IsNewDocument As Boolean) _
        Handles WebView.SourceChanged
    AddressBar.Text = WebView.DocumentURL
End Sub
```

[**Navigate**](../../tB/Packages/CEF/CefBrowser/#navigate) requires a full URI with a scheme: `http://`, `https://`, `file://` and so on. Unlike [**WebView2**](../../tB/Packages/WebView2/WebView2/#navigate), it does not add `https://` when the scheme is missing. A program that lets the user type an address has to add the scheme itself.

### Zoom

[**ZoomFactor**](../../tB/Packages/CEF/CefBrowser/#zoomfactor) is a **Double**: `1.0` is 100 percent. It reads as `0` until the browser has reached [**Ready**](../../tB/Packages/CEF/CefBrowser/#ready), so a multiplication of the current value starts from zero unless the code sets `1` first:

```tb check_build projname=sample1b
Private Sub btnZoomIn_Click() Handles btnZoomIn.Click
    If WebView.ZoomFactor = 0 Then WebView.ZoomFactor = 1
    On Error Resume Next
    WebView.ZoomFactor *= 1.1
End Sub

Private Sub btnZoomOut_Click() Handles btnZoomOut.Click
    If WebView.ZoomFactor = 0 Then WebView.ZoomFactor = 1
    On Error Resume Next
    WebView.ZoomFactor /= 1.1
End Sub
```

The `On Error Resume Next` statement catches the "control not ready" error of a click before **Ready**. It also hides every other error in the procedure; see [**On Error**](../../tB/Core/On-Error). A cleaner way is to keep the buttons disabled until **Ready** has fired.

### Writing a PDF

[**PrintToPdf**](../../tB/Packages/CEF/CefBrowser/#printtopdf) saves the current document to a file in the background, and the result arrives as [**PrintToPdfCompleted**](../../tB/Packages/CEF/CefBrowser/#printtopdfcompleted) or [**PrintToPdfFailed**](../../tB/Packages/CEF/CefBrowser/#printtopdffailed):

```tb check_build projname=sample1b
Private Sub btnPDF_Click() Handles btnPDF.Click
    Dim outputPath As String = _
        Environ$("USERPROFILE") & "\Documents\page.pdf"
    WebView.PrintToPdf(outputPath)
End Sub

Private Sub WebView_PrintToPdfCompleted() Handles WebView.PrintToPdfCompleted
    MsgBox "PDF saved.", vbInformation
End Sub
```

The sample's `btnPDF_Click` shows "PDF created" right after the call, before the file exists. Report the result in **PrintToPdfCompleted**, as above. The parameters after *outputPath*, among them [**cefPrintOrientation**](../../tB/Packages/CEF/Enumerations/cefPrintOrientation), the page size and the margins, change the defaults of Chromium.

### DevTools

The Chromium DevTools open in a window of their own:

```tb check_build projname=sample1b
Private Sub btnDevTools_Click() Handles btnDevTools.Click
    WebView.OpenDevToolsWindow()
End Sub
```

The package has no equivalent of **OpenTaskManagerWindow**. The sample keeps the button and shows a message. The [WebView2 parity](../../tB/Packages/CEF/#webview2-parity) section of the reference lists what is missing.

### The title of the form

As in Sample 1a, a handler of [**DocumentTitleChanged**](../../tB/Packages/CEF/CefBrowser/#documenttitlechanged) can copy [**DocumentTitle**](../../tB/Packages/CEF/CefBrowser/#documenttitle) to the form's caption:

```tb inert=designer
Private Sub WebView_DocumentTitleChanged() Handles WebView.DocumentTitleChanged
    Me.Caption = WebView.DocumentTitle
End Sub
```

### Events the sample leaves out

The WebView2 form logs about twenty events. The CEF form has the handlers of **AcceleratorKeyPressed**, **PermissionRequested**, **WebResourceRequested**, **ProcessFailed**, **ScriptDialogOpening**, **UserContextMenu**, **SuspendCompleted**, **SuspendFailed**, **DownloadStarting** and **NewWindowRequested** commented out, because the port does not cover them yet. The handler of **NavigationStarting** takes its *RequestHeaders* argument as **Object**, where the WebView2 one has the type **WebView2RequestHeaders**.

## The local web app form

Form `Example2` serves a folder under a made-up host name and lets the page and the BASIC code exchange messages, as the form of the same name in Sample 1a does. The registration is [**SetVirtualHostNameToFolderMapping**](../../tB/Packages/CEF/CefBrowser/#setvirtualhostnametofoldermapping), with one difference: the CEF method has no third argument, and the sample's call leaves a commented-out `wv2ResourceAllow` after it, which shows where it came from.

![The local web app form: the address bar showing https://waynesworld.example/index.html, the page "Welcome to WaynesWorld!" in black on a dark grey background with a red Click Me! button, and beside it the buttons Expose a COM object to Javascript, ExecuteScript, JsRun, JsRun (Async), Edit index.html, Edit script.js and Edit styles.css, above the event log.](Images/Sample_1b_Example2.png){:width="801" height="581"}

```tb inert=excerpt
Private Sub WebView_Ready() Handles WebView.Ready
    localPath = GetSpecialFolder(KnownFolders_CSIDLs.CSIDL_MYDOCUMENTS)
    localPath &= "\tbVirtualHostDemo"

    CopyResourcesFolderContentsToLocalPath("VIRTUAL_HOST_DEMO", localPath)

    Me.WebView.SetVirtualHostNameToFolderMapping("waynesworld.example", localPath & "\")
    Me.WebView.Navigate("https://waynesworld.example/index.html")
End Sub
```

The page-to-BASIC message ([**JsMessage**](../../tB/Packages/CEF/CefBrowser/#jsmessage) answered by [**PostWebMessage**](../../tB/Packages/CEF/CefBrowser/#postwebmessage)) and the two calls of BASIC into the page, [**JsRun**](../../tB/Packages/CEF/CefBrowser/#jsrun) and [**JsRunAsync**](../../tB/Packages/CEF/CefBrowser/#jsrunasync), work as in Sample 1a. The two other buttons do not: **Expose COM** (**AddObject**, with the `MyCalculator` class) and **ExecuteScript** show the message "Sorry, this feature is not yet available in the CEF package". A form that needs the page to call BASIC code uses messages, as in [JavaScript interop](../CEF/JavaScript-Interop), and calls into the page with **JsRun**. [Re-entrancy](../CEF/Re-entrancy) says what to watch for with **JsRun**.

The form declares a `Sleep` function of its own with [**Declare**](../../tB/Core/Declare), where the WebView2 form calls the one of the package.

## The Monaco editor form

Form `Example3` has two **CefBrowser** controls: the Microsoft Monaco editor on the left and a live preview of the HTML it holds on the right. As the user types, Monaco posts the text to twinBASIC, which passes it to the preview.

![The Monaco editor form: on the left, labelled "WebView 1: Monaco", the editor showing the HTML of the first text; on the right, labelled "WebView 2: HTML preview", the page it makes, "Monaco says Hello World!" over a field of stars; the event log below.](Images/Sample_1b_Example3.png){:width="801" height="581"}

![A twinBASIC form holding two CefBrowser controls. The left one hosts the Monaco editor and posts the edited HTML to a JsMessage handler in twinBASIC code; the handler passes it to the right control through NavigateToString, which renders the preview.](Images/CEF-MonacoArchitecture.svg)

The editor runs as a local web app under a virtual host name, and the preview is given raw HTML with [**NavigateToString**](../../tB/Packages/CEF/CefBrowser/#navigatetostring).

### The runtime version

Monaco uses features of JavaScript that older Chromium versions do not have. The form checks the version at the end of its **Ready** handler and warns the user:

```tb check_build projname=sample1b
If WebView.CefMajorVersion < 109 Then
    MsgBox "Sorry, Monaco is not supported by this old version of CEF."
End If
```

Version 109 and 145 work for this form, and version 49 does not. [Getting started](../CEF/Getting-Started) says how to choose the package reference and the runtime.

### The editor's files

The Monaco editor is about 2 MB of JavaScript, style sheets and fonts, in the resource folder `MONACO_DEMO` of the project, with an `index.html` and a short `script.js`. The page is one `<div>` and two scripts, and the script waits for a message from the host that holds the text to start with:

```html
<!DOCTYPE html>
<html>
    <head>
        <script src="/vs/loader.js"></script>
        <script src="/script.js"></script>
        <link rel="stylesheet" href="/styles.css">
    </head>
    <body>
        <div id="container"></div>
    </body>
</html>
```

```js
window.chrome.webview.addEventListener('message', (event) => {
    let initialHTML = event.data;

    require.config({ paths: { 'vs': 'https://monaco.example/vs' } });
    require(["vs/editor/editor.main"], () => {
        let editor = monaco.editor.create(document.getElementById('container'), {
            value: initialHTML,
            language: 'html',
            theme: 'vs-dark',
            minimap: { enabled: false }
        });

        editor.onDidChangeModelContent(() => {
            // Inform the host of every edit.
            window.chrome.webview.postMessage(editor.getValue());
        });
    });
});
```

(The version in the sample also starts a worker script and resizes the editor with the window.) [Hosting local web assets](../CEF/Hosting-Local-Web-Assets) describes the layout of the resource folder.

### The BASIC side

The form has `WebView`, the editor, and `WebViewPreview`, the renderer. The **Ready** event of the editor copies the files, maps the host name and navigates:

```tb hidden projname=sample1b
Private Sub CreateFile(ByVal Path As String, ByRef Data() As Byte)
    On Error Resume Next
    Kill Path
    Dim fileNum As Integer = FreeFile
    Open Path For Binary As fileNum
    Put fileNum, 1, Data
    Close fileNum
End Sub

Private Sub CreateLocalFileFromResource(ByVal OutputLocalFolderPath As String, ByVal InputResourceSubFolderName As String, ByVal ResourceName As String)
    On Error Resume Next
    Dim splitPath As Variant = Split(ResourceName, "~")
    MkDir OutputLocalFolderPath
    Dim pathPartIndex As Long
    For pathPartIndex = 0 To UBound(splitPath) - 1
        OutputLocalFolderPath &= "\" & splitPath(pathPartIndex)
        MkDir OutputLocalFolderPath
    Next
    Dim Data() As Byte
    Data = LoadResData(ResourceName, InputResourceSubFolderName)
    CreateFile(OutputLocalFolderPath & "\" & splitPath(pathPartIndex), Data)
End Sub

Public Sub CopyResourcesFolderContentsToLocalPath(ByVal InputResourceSubFolderName As String, ByVal OutputLocalFolderPath As String)
    Dim resourceId As Variant
    For Each resourceId In LoadResIdList(InputResourceSubFolderName)
        CreateLocalFileFromResource(OutputLocalFolderPath, InputResourceSubFolderName, resourceId)
    Next
End Sub
```

```tb check_build projname=sample1b
Private localPath As String

Private Sub WebView_Ready() Handles WebView.Ready
    localPath = Environ$("USERPROFILE") & "\Documents\tbMonacoDemo"
    CopyResourcesFolderContentsToLocalPath "MONACO_DEMO", localPath

    WebView.SetVirtualHostNameToFolderMapping _
        "monaco.example", localPath & "\"
    WebView.Navigate "https://monaco.example/index.html"
End Sub
```

The two controls share one helper browser process. The first **CefBrowser** to reach [**Ready**](../../tB/Packages/CEF/CefBrowser/#ready) starts it, and the second attaches to it, which makes a form with two panes cheap.

### The first text

When the page has loaded, the form sends the first text to the editor. The text is the resource `initial-editor-html.html`: [**LoadResData**](../../tB/Packages/VB/Global/#loadresdata) returns its bytes and [**StrConv**](../../tB/Modules/Strings/StrConv) with `vbFromUTF8` makes a string from them. [**PostWebMessage**](../../tB/Packages/CEF/CefBrowser/#postwebmessage) delivers it to the page and [**NavigateToString**](../../tB/Packages/CEF/CefBrowser/#navigatetostring) shows it in the preview:

```tb check_build projname=sample1b
Private Sub WebView_NavigationComplete( _
        ByVal IsSuccess As Boolean, ByVal WebErrorStatus As Long) _
        Handles WebView.NavigationComplete

    If WebView.DocumentURL <> "https://monaco.example/index.html" Then Exit Sub

    Dim initialHTML As String = _
        StrConv(LoadResData("initial-editor-html.html", "MONACO_DEMO"), vbFromUTF8)

    WebView.PostWebMessage(initialHTML)
    WebViewPreview.NavigateToString(initialHTML)
End Sub
```

The first line is a guard that matters. [**NavigationComplete**](../../tB/Packages/CEF/CefBrowser/#navigationcomplete) fires for every navigation, including the ones inside the editor's own loading, and only the one to `index.html` should send the text. Sample 1a has no guard in the same place, which works only because nothing else navigates there.

### The live preview

Each edit makes Monaco post its text, and that arrives as [**JsMessage**](../../tB/Packages/CEF/CefBrowser/#jsmessage). One line passes it on:

```tb check_build projname=sample1b
Private Sub WebView_JsMessage(ByVal Message As Variant) Handles WebView.JsMessage
    WebViewPreview.NavigateToString(Message)
End Sub
```

### A missing runtime

A machine without the runtime files gives the [**Error**](../../tB/Packages/CEF/CefBrowser/#error) event, with the exact path the control searched:

```tb check_build projname=sample1b
Private Sub WebView_Error(ByVal code As Long, ByVal msg As String) _
        Handles WebView.Error
    MsgBox "Failed to initialize the CEF control." & vbCrLf & vbCrLf & _
           "Code: " & Hex$(code) & vbCrLf & _
           msg, vbExclamation, "CEF"
End Sub
```

The sample's own handler, which it copied from Sample 1a, tests for the code `&H80070002` and tells the user to install "the WebView2 runtime (Evergreen)". That is the wrong advice for this package. The fix is to install the matching runtime ZIP from [github.com/twinbasic/cef-runtimes](https://github.com/twinbasic/cef-runtimes/releases/), or to ship the runtime with the program and point [**EnvironmentOptions.BrowserExecutableFolder**](../../tB/Packages/CEF/CefBrowser/EnvironmentOptions#browserexecutablefolder) at it during the [**Create**](../../tB/Packages/CEF/CefBrowser/#create) event. [Getting started](../CEF/Getting-Started) has both.

The form's `LogEvent` also writes each event to the DEBUG CONSOLE with `Debug.Print`, which is a convenient way to follow the events of the two controls while the form runs.

## The Markdown viewer form

Form `Example4` has a text box for Markdown, two option buttons and a **CefBrowser** that shows the result. The markdown-it library in the resource folder `MARKDOWNIT_DEMO` converts the text, and BASIC calls it with [**JsRun**](../../tB/Packages/CEF/CefBrowser/#jsrun), then shows the result with [**JsRunAsync**](../../tB/Packages/CEF/CefBrowser/#jsrunasync), as the form of Sample 1a does. A handler of **NavigationStarting** sets *Cancel* to **True** for every address except the page itself, so that a link in the Markdown text shows its address and does not open.

![The Markdown viewer form: on the left, the text box holding Markdown text with headings, a quote, two links, a list, a code block and a table; on the right, the PREVIEW option chosen and the control showing the same text as HTML, in black on a dark grey background.](Images/Sample_1b_Example4.png){:width="785" height="601"}

As in Sample 1a, this form copies its files to the folder `tbVirtualHostDemo` that form 2 also uses, and both have an `index.html`: give each web app a folder of its own.

## Where to go next

- [Getting started](../CEF/Getting-Started) -- the package reference, the runtime and the first control.
- [Hosting local web assets](../CEF/Hosting-Local-Web-Assets) -- the virtual host name and the copy of the resources.
- [JavaScript interop](../CEF/JavaScript-Interop) -- the two bridges between BASIC and a page.
- [Re-entrancy](../CEF/Re-entrancy) -- what the package protects, and the one place to take care.
- [Customize the UserDataFolder](../CEF/Customize-UserDataFolder) -- where the control keeps its profile.
- [CefBrowser reference](../../tB/Packages/CEF/CefBrowser/) -- every property, method and event.
- [Sample 1a: WebView2 Examples](WebView2-Examples) -- the same forms on the **WebView2** control, with the walkthrough of its helper modules.
