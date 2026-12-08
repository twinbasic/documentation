---
title: "Sample 1a: WebView2 Examples"
parent: Samples
grand_parent: Tutorials
nav_order: 3
permalink: /Tutorials/Samples/WebView2-Examples
redirect_from:
  - /Tutorials/WebView2/Building-A-Browser-Shell
  - /Tutorials/WebView2/Driving-Monaco
---

# Sample 1a: WebView2 Examples
{: .no_toc }

Sample 1a shows the [**WebView2**](../../tB/Packages/WebView2/WebView2/) control at work in four forms: a small web browser with a log of the control's events, a local web page that exchanges calls with twinBASIC, the Monaco code editor with a live preview, and a Markdown viewer. By the end of this page you know how to navigate and read the state of the control, how to serve a folder of web files to it without a web server, how the page and the BASIC code call each other, and how to build a form with two controls that work together.

![The WebView2 Examples launcher window: the twinBASIC logo, buttons for Examples 1 to 4, and Close.](Images/Sample_1a.png){:width="297" height="419"}

The sample's folder is [Sample 1a. WebView2 Examples](https://github.com/twinbasic/samples/tree/main/Sample%201a.%20%20%20%20WebView2%20Examples) in the samples repository. To open it in the IDE, choose **New / Open Project**, then **Samples**, and double-click the card **WebView2 Examples**; see [Samples](../../tB/IDE/Starting/Samples).

- TOC
{:toc}

## What it needs and how to run it

- **Start** (<kbd>F5</kbd>) runs the sample as it is. It is a Standard EXE with a startup form, `MainForm`, that holds one button for each of the four forms.
- The control needs the WebView2 Runtime (the Evergreen runtime of Microsoft Edge) on the machine. If it is missing, the control raises its **Error** event; [The Monaco editor form](#the-monaco-editor-form) shows how to report that to the user.
- The first form opens a web site, so it needs a network connection.
- Forms 2, 3 and 4 copy their web files into folders in your *Documents* folder when they open: `tbVirtualHostDemo` for the second and fourth, `tbMonacoDemo` for the third. The folders stay after the sample ends.
- Form 2 can open the copied files in Notepad, and form 1 can write a PDF into *Documents*.

## How the sample is built

The project references the WebView2 package. Its sources are:

| File | What it holds |
|---|---|
| `MainForm` | The startup form. Each button opens one of the four forms with `With New Example1 ... .Show(vbModal)`. |
| `Example1` | The browser shell, with the event log. |
| `Example2` | A local web app, JavaScript calling BASIC and BASIC calling JavaScript. |
| `Example3` | The Monaco editor next to a live preview. |
| `Example4` | A Markdown viewer. |
| `Files` | A module that copies a folder of project resources to a folder on disk. |
| `SpecialFolders` | A module that finds a folder such as *Documents* with the Windows API. |

The web files themselves are not code. They are *resources*: the project's `Resources` folder holds one sub-folder for each web app, `VIRTUAL_HOST_DEMO`, `MONACO_DEMO` and `MARKDOWNIT_DEMO`, each with an `index.html`, a `script.js` and a style sheet, and they are compiled into the program.

`MainForm` opens each form in the same way. [**With**](../../tB/Core/With) holds a temporary reference to a new instance, and `Show(vbModal)` shows it and waits until it closes:

```tb inert=excerpt
Private Sub btnExample1_Click() Handles btnExample1.Click
    With New Example1
        .Show(vbModal)
    End With
End Sub
```

Event handlers in this sample are bound in two ways, and both work. `Private Sub btnBack_Click() Handles btnBack.Click` names its event with a [**Handles**](../../tB/Core/Handles) clause. A procedure whose name is `control_event`, such as `OptionPreview_Click`, is bound by its name, as in classic VB.

## The event log

Forms 1, 2 and 3 share a pattern: a list box, `lstEventLog`, shows every event the control raises, with the time. Seeing the events arrive is the quickest way to learn when each one fires:

```tb inert=excerpt
Private Sub LogEvent(eventName As String, ParamArray Args() As Variant)
    Me.lstEventLog.AddItem(Format(Now, "hh:nn:ss ") & eventName & " " & Join(Args, ", "))
    Me.lstEventLog.ListIndex = Me.lstEventLog.NewIndex
End Sub

Private Sub WebView_DOMContentLoaded() Handles WebView.DOMContentLoaded
    LogEvent("WebView.DOMContentLoaded")
End Sub
```

[**ParamArray**](../../tB/Core/ParamArray) lets each handler pass any number of values, and [**Join**](../../tB/Modules/Strings/Join) turns them into one line. Setting **ListIndex** to **NewIndex** scrolls the list to the newest entry. Form 1 logs most of the control's events this way, for example **NavigationStarting**, **NavigationComplete**, **SourceChanged**, **DocumentTitleChanged**, **DOMContentLoaded**, **WebResourceRequested** and **PermissionRequested**. Open the first form, go to a page, and read the log from the top: the order of the events is what a program that reacts to a page has to deal with.

## The browser shell form

Form `Example1` turns the control into a working browser with an address bar, back, forward and reload buttons, zoom, PDF export, and the DevTools and Task Manager windows of Edge. The form holds the control, named `WebView`, which the designer points at an address to show first, a text box `AddressBar`, and the buttons `btnBack`, `btnForward`, `btnRefresh`, `btnZoomIn`, `btnZoomOut`, `btnPDF`, `btnDevTools` and `btnTaskMgr`.

![The browser shell form: the back, forward and reload buttons, the address bar showing https://www.google.com/, the Zoom +, Zoom -, PDF, DevTools and TaskMgr buttons, the page Google serves, and below it the event log, one line per event with its time, from WebView.Ready to WebView.NavigationComplete.](Images/Sample_1a_Example1.png){:width="801" height="581"}

### Navigating

The navigation methods [**Navigate**](../../tB/Packages/WebView2/WebView2/#navigate), [**GoBack**](../../tB/Packages/WebView2/WebView2/#goback), [**GoForward**](../../tB/Packages/WebView2/WebView2/#goforward) and [**Reload**](../../tB/Packages/WebView2/WebView2/#reload) are one-liners:

```tb check_build projname=sample1a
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

To make the back and forward buttons follow the real history, set them from [**CanGoBack**](../../tB/Packages/WebView2/WebView2/#cangoback) and [**CanGoForward**](../../tB/Packages/WebView2/WebView2/#cangoforward) after every navigation:

```tb check_build projname=sample1a
Private Sub WebView_NavigationComplete( _
        ByVal IsSuccess As Boolean, ByVal WebErrorStatus As Long) _
        Handles WebView.NavigationComplete
    btnBack.Enabled = WebView.CanGoBack
    btnForward.Enabled = WebView.CanGoForward
End Sub
```

The sample also calls its `SyncBackForwardsButtons` helper right after `Navigate` in the address bar's key handler. That call runs before the page has loaded, so it reads the history of the previous page; the call from **NavigationComplete** is the one that makes the buttons correct, and the one in the key handler can go.

### The address bar

Pressing <kbd>Enter</kbd> in the address bar starts a navigation. The other direction, keeping the visible address in step with the page, is the [**SourceChanged**](../../tB/Packages/WebView2/WebView2/#sourcechanged) event. It fires whenever [**DocumentURL**](../../tB/Packages/WebView2/WebView2/#documenturl) changes, including a change made by the page's script with `history.pushState`:

```tb check_build projname=sample1a
Private Sub AddressBar_KeyDown(KeyCode As Integer, Shift As Integer) _
        Handles AddressBar.KeyDown
    If KeyCode = vbKeyReturn Then WebView.Navigate AddressBar.Text
End Sub

Private Sub WebView_SourceChanged(ByVal IsNewDocument As Boolean) _
        Handles WebView.SourceChanged
    AddressBar.Text = WebView.DocumentURL
End Sub
```

[**Navigate**](../../tB/Packages/WebView2/WebView2/#navigate) accepts any URI string. If the scheme is missing, the control adds `https://`.

### Zoom

[**ZoomFactor**](../../tB/Packages/WebView2/WebView2/#zoomfactor) is a **Double**: `1.0` is 100 percent and `1.5` is 150 percent. Its design-time default is `0`, which means "do not override the default of Edge". Multiplying `0` by `1.1` gives `0`, so set the value to `1` first:

```tb check_build projname=sample1a
Private Sub btnZoomIn_Click() Handles btnZoomIn.Click
    If WebView.ZoomFactor = 0 Then WebView.ZoomFactor = 1
    WebView.ZoomFactor *= 1.1
End Sub

Private Sub btnZoomOut_Click() Handles btnZoomOut.Click
    If WebView.ZoomFactor = 0 Then WebView.ZoomFactor = 1
    WebView.ZoomFactor /= 1.1
End Sub
```

The sample puts an `On Error Resume Next` statement before the change of zoom, so that a click before the control is ready does nothing instead of raising an error. That also hides every other error on those lines; see [**On Error**](../../tB/Core/On-Error).

### Writing a PDF

[**PrintToPdf**](../../tB/Packages/WebView2/WebView2/#printtopdf) saves the current document to a file. It works in the background, and the result arrives later as the event [**PrintToPdfCompleted**](../../tB/Packages/WebView2/WebView2/#printtopdfcompleted) or [**PrintToPdfFailed**](../../tB/Packages/WebView2/WebView2/#printtopdffailed):

```tb check_build projname=sample1a
Private Sub btnPDF_Click() Handles btnPDF.Click
    Dim outputPath As String = _
        Environ$("USERPROFILE") & "\Documents\page.pdf"
    WebView.PrintToPdf(outputPath)
End Sub

Private Sub WebView_PrintToPdfCompleted() Handles WebView.PrintToPdfCompleted
    MsgBox "PDF saved.", vbInformation
End Sub
```

This is the correct order, and the sample's `btnPDF_Click` does not follow it: it shows "PDF created" in a message box straight after the call to **PrintToPdf**, before the file exists, and the message box reports a success that has not been confirmed. Report in **PrintToPdfCompleted**, as above. The sample finds *Documents* with its own `GetSpecialFolder` function (see [The helper modules](#the-helper-modules)), which is also better than building the path from `USERPROFILE`.

### DevTools and the Task Manager

Both windows open with one call and live in their own Edge process:

```tb check_build projname=sample1a
Private Sub btnDevTools_Click() Handles btnDevTools.Click
    WebView.OpenDevToolsWindow()
End Sub

Private Sub btnTaskMgr_Click() Handles btnTaskMgr.Click
    WebView.OpenTaskManagerWindow()
End Sub
```

[**OpenDevToolsWindow**](../../tB/Packages/WebView2/WebView2/#opendevtoolswindow) works even when [**AreDevToolsEnabled**](../../tB/Packages/WebView2/WebView2/#aredevtoolsenabled) is **False**. That setting turns off only the ways a user can open the window, which are the keyboard shortcut and the context menu.

### The title of the form

To make the caption of the form follow the `<title>` of the page, handle [**DocumentTitleChanged**](../../tB/Packages/WebView2/WebView2/#documenttitlechanged) and read [**DocumentTitle**](../../tB/Packages/WebView2/WebView2/#documenttitle):

```tb inert=designer
Private Sub WebView_DocumentTitleChanged() Handles WebView.DocumentTitleChanged
    Me.Caption = WebView.DocumentTitle
End Sub
```

## The helper modules

Forms 2, 3 and 4 need two things from the rest of the project: the path of the *Documents* folder, and a way to copy the web files out of the program.

**`SpecialFolders`** declares the Windows function `SHGetFolderPathW` with [**Declare**](../../tB/Core/Declare), an [**Enum**](../../tB/Core/Enum) of the folder numbers (`CSIDL_MYDOCUMENTS` and about sixty more), and the function `GetSpecialFolder`, which the forms call. Windows API calls are the subject of the [Windows API tutorial](../Windows-API).

**`Files`** has one public procedure, `CopyResourcesFolderContentsToLocalPath`. It goes through the resources of one sub-folder with [**LoadResIdList**](../../tB/Packages/VB/Global/#loadresidlist) and writes each one to disk after reading it with [**LoadResData**](../../tB/Packages/VB/Global/#loadresdata). A resource cannot have a folder in its name, so the sample writes `~` where a path would have a `\`: the resource `vs~base~worker~workerMain.js` becomes `vs\base\worker\workerMain.js`.

```tb inert=excerpt
Dim resourceId As Variant
For Each resourceId In LoadResIdList(InputResourceSubFolderName)
    CreateLocalFileFromResource(OutputLocalFolderPath, InputResourceSubFolderName, resourceId)
Next
```

The helper hides its errors, and a real program should not copy that. `CreateFile` and `CreateLocalFileFromResource` both begin with `On Error Resume Next`, so a folder that cannot be created, a file that is locked, or a full disk all pass without a message, and the page then loads with files missing. Handle the cases that can happen, and let the others raise. `MkDir` on a folder that already exists is the one error that is expected here:

```tb inert=excerpt
Private Sub MakeFolder(ByVal Path As String)
    On Error Resume Next
    MkDir Path
    On Error GoTo 0          ' every other statement reports its errors again
End Sub
```

The same tutorial, [Hosting local web assets](../WebView2/Hosting-Local-Web-Assets), shows a version of this helper and explains why the files are copied at all.

## The local web app form

Form `Example2` shows a page that belongs to the program, and the three ways the page and the BASIC code can talk to each other.

![The local web app form: the address bar showing https://waynesworld.example/index.html, the page "Welcome to WaynesWorld!" with a red Click Me! button, and beside it the buttons Expose a COM object to Javascript, ExecuteScript, JsRun, JsRun (Async), Edit index.html, Edit script.js and Edit styles.css, above the event log.](Images/Sample_1a_Example2.png){:width="801" height="581"}

### Serving a folder under a made-up name

When the control is ready, the form copies its resources to disk and tells the control to answer a host name from that folder, with [**SetVirtualHostNameToFolderMapping**](../../tB/Packages/WebView2/WebView2/#setvirtualhostnametofoldermapping). No web server is involved:

```tb inert=excerpt
Private Sub WebView_Ready() Handles WebView.Ready
    localPath = GetSpecialFolder(KnownFolders_CSIDLs.CSIDL_MYDOCUMENTS)
    localPath &= "\tbVirtualHostDemo"

    CopyResourcesFolderContentsToLocalPath("VIRTUAL_HOST_DEMO", localPath)

    Me.WebView.SetVirtualHostNameToFolderMapping("waynesworld.example", localPath & "\", wv2ResourceAllow)
    Me.WebView.Navigate("https://waynesworld.example/index.html")
End Sub
```

Two points matter. The control cannot be used before its **Ready** event, which is why the code is here and not in the form's constructor. And the host name ends in `.example`, a name that is reserved and never belongs to a real site; the tutorial on hosting explains the choice.

### The page calls BASIC with a message

The page sends text to the program with `window.chrome.webview.postMessage`, and the control raises [**JsMessage**](../../tB/Packages/WebView2/WebView2/#jsmessage). The handler answers with [**PostWebMessage**](../../tB/Packages/WebView2/WebView2/#postwebmessage), which the page receives through its own `message` listener:

```tb inert=excerpt
Private Sub WebView_JsMessage(ByVal Message As Variant) Handles WebView.JsMessage
    LogEvent("WebView.JsMessage", "Message:" & Message)
    MsgBox Message, , "MESSAGE FROM JAVASCRIPT, RECEIVED BY TB:"
    Me.WebView.PostWebMessage("This is a message from twinBASIC.  Cool, eh?")
End Sub
```

### The page calls BASIC objects

[**AddObject**](../../tB/Packages/WebView2/WebView2/#addobject) publishes an object under a name, and the page then calls its methods as `chrome.webview.hostObjects.myCalculator.MultiplyByTen(value)`. The sample's object is a small class defined at the end of the form's file. The button then runs a function of the page with [**ExecuteScript**](../../tB/Packages/WebView2/WebView2/#executescript), which calls the object back:

```tb inert=excerpt
Private Sub btnExposeCOM_Click() Handles btnExposeCOM.Click
    Me.WebView.AddObject("myCalculator", New MyCalculator)
    Me.WebView.ExecuteScript("testHostCalculator()")
End Sub

Class MyCalculator
    Public Function MultiplyByTen(ByVal Value As Long) As Long
        Return Value * 10
    End Function
End Class
```

Without `UseDeferredInvoke`, a call from the page is answered at once, so the method can return a value, but it must not call a member of the control. Pass `UseDeferredInvoke:=True` when the method has to do that, and the page then gets no return value. [Re-entrancy](../WebView2/Re-entrancy) explains why, and the ActiveX control of [Sample 9](WebView2-Monaco-Control) uses the second form.

### BASIC calls the page

[**ExecuteScript**](../../tB/Packages/WebView2/WebView2/#executescript) runs a piece of JavaScript without waiting for it to finish and returns nothing. [**JsRun**](../../tB/Packages/WebView2/WebView2/#jsrun) calls a function of the page by name with arguments and returns its result, and [**JsRunAsync**](../../tB/Packages/WebView2/WebView2/#jsrunasync) calls it without waiting, with the result delivered later in the event [**JsAsyncResult**](../../tB/Packages/WebView2/WebView2/#jsasyncresult), which the log shows:

```tb inert=excerpt
' The page defines: function multiplyTheseNumbers(a, b) { return a * b; }
MsgBox "RESULT: " & Me.WebView.JsRun("multiplyTheseNumbers", 5, 6)

Me.WebView.JsRunAsync("multiplyTheseNumbers", 5, 6)   ' the result arrives in JsAsyncResult
```

The [JavaScript interop](../WebView2/JavaScript-Interop) tutorial describes the three bridges in detail.

### Editing the page while it runs

Three buttons open `index.html`, `script.js` or `styles.css` from the copied folder in Notepad with [**Shell**](../../tB/Modules/Interaction/Shell). After a change, save the file and press the **Refresh** button of the form. The next time the form opens, `CopyResourcesFolderContentsToLocalPath` copies the original files over your changes again, because it overwrites.

## The Monaco editor form

Form `Example3` has two **WebView2** controls: the Microsoft Monaco editor on the left and a live preview of the HTML it holds on the right. As the user types, Monaco posts the text to twinBASIC, which passes it to the preview.

![The Monaco editor form: on the left, labelled "WebView 1: Monaco", the editor showing the HTML of the first text; on the right, labelled "WebView 2: HTML preview", the page it makes, "Monaco says Hello World!" over a field of stars; the event log below.](Images/Sample_1a_Example3.png){:width="801" height="581"}

![A twinBASIC form holding two WebView2 controls. The left one hosts the Monaco editor and posts the edited HTML to a JsMessage handler in twinBASIC code; the handler passes it to the right control through NavigateToString, which renders the preview.](Images/WebView2-MonacoArchitecture.svg)

The editor runs as a local web app under a virtual host name, as in the form before. The preview is given raw HTML with [**NavigateToString**](../../tB/Packages/WebView2/WebView2/#navigatetostring).

### The editor's files

The Monaco editor is about 2 MB of JavaScript, style sheets and fonts, kept in the resource folder `MONACO_DEMO` of the project. The page that loads them is one `<div>` and two scripts:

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

`script.js` waits for a message from the host that holds the text to start with, creates the editor, and posts the whole text back after every change. (The version in the sample also sets up a worker script and resizes the editor with the window; the lines below are its core.)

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

### The BASIC side

The form has two controls: `WebView`, the editor, and `WebViewPreview`, the renderer. The **Ready** handler of the editor copies the files, maps the host name and navigates, as the form before did:

```tb hidden projname=sample1a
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

```tb check_build projname=sample1a
Private localPath As String

Private Sub WebView_Ready() Handles WebView.Ready
    localPath = Environ$("USERPROFILE") & "\Documents\tbMonacoDemo"
    CopyResourcesFolderContentsToLocalPath "MONACO_DEMO", localPath

    WebView.SetVirtualHostNameToFolderMapping _
        "monaco.example", localPath & "\", wv2ResourceAllow
    WebView.Navigate "https://monaco.example/index.html"
End Sub
```

When the page has loaded, the form sends the first text to the editor. [**NavigationComplete**](../../tB/Packages/WebView2/WebView2/#navigationcomplete) is the event to wait for. The text comes from the resource `initial-editor-html.html`: [**LoadResData**](../../tB/Packages/VB/Global/#loadresdata) returns its bytes, and [**StrConv**](../../tB/Modules/Strings/StrConv) with `vbFromUTF8` makes a string from them:

```tb check_build projname=sample1a
Private Sub WebView_NavigationComplete( _
        ByVal IsSuccess As Boolean, ByVal WebErrorStatus As Long) _
        Handles WebView.NavigationComplete

    Dim initialHTML As String = _
        StrConv(LoadResData("initial-editor-html.html", "MONACO_DEMO"), vbFromUTF8)

    WebView.PostWebMessage(initialHTML)
    WebViewPreview.NavigateToString(initialHTML)
End Sub
```

[**PostWebMessage**](../../tB/Packages/WebView2/WebView2/#postwebmessage) delivers the string to the `message` listener of the page, and [**NavigateToString**](../../tB/Packages/WebView2/WebView2/#navigatetostring) shows the same text as a page in the preview.

### The live preview

Each edit makes Monaco post its text, and that arrives as [**JsMessage**](../../tB/Packages/WebView2/WebView2/#jsmessage). One line passes it on:

```tb check_build projname=sample1a
Private Sub WebView_JsMessage(ByVal Message As Variant) Handles WebView.JsMessage
    WebViewPreview.NavigateToString(Message)
End Sub
```

The preview shows the new page on every key press.

### A missing runtime

Some machines do not have the WebView2 Runtime. The control then raises [**Error**](../../tB/Packages/WebView2/WebView2/#error) with the Win32 code `&H80070002` (`ERROR_FILE_NOT_FOUND`). A message that names the runtime is the difference between a program that does nothing and one that tells the user what to install:

```tb check_build projname=sample1a
Private Sub WebView_Error(ByVal code As Long, ByVal msg As String) _
        Handles WebView.Error
    Const ERROR_FILE_NOT_FOUND As Long = &H80070002
    If code = ERROR_FILE_NOT_FOUND Then
        MsgBox "Failed to initialize the WebView2 control." & vbCrLf & _
               "Please install the WebView2 (Evergreen) runtime.", _
               vbExclamation, "WebView2"
    Else
        MsgBox "WebView2 error " & Hex$(code) & ": " & msg, _
               vbExclamation, "WebView2"
    End If
End Sub
```

Every form should have such a handler. In the sample only this form shows a message; the log of the first two forms is the only sign of an **Error** there.

Two things in this form are worth leaving out of your own code. `NavigationComplete` runs for every navigation of the editor control, and the sample sends the first text each time. It is harmless here, because the editor makes no other navigations, but a page that does should check `WebView.DocumentURL` first. And the **Ready** handler shows a message box that explains virtual folder mapping, which belongs in a tutorial and not in a program.

## The Markdown viewer form

![The Markdown viewer form: on the left, the text box holding Markdown text with headings, a quote, two links, a list, a code block and a table; on the right, the PREVIEW option chosen and the control showing the same text as HTML.](Images/Sample_1a_Example4.png){:width="785" height="601"}

Form `Example4` is the shortest. It has a text box, `txtMarkdown`, for Markdown text, two option buttons, `OptionPreview` and `OptionHTML`, and a control that shows the result. The conversion is done by the JavaScript library markdown-it, which the resource folder `MARKDOWNIT_DEMO` contains, and BASIC calls it through [**JsRun**](../../tB/Packages/WebView2/WebView2/#jsrun):

```tb inert=excerpt
Private Sub syncToMarkdown()
    Dim html As String = Me.WebView.JsRun("markdownToHTML", txtMarkdown.Text)

    If OptionPreview.Value Then
        Me.WebView.JsRunAsync("setDocumentHTML", html)
    Else
        Me.WebView.JsRunAsync("setDocumentText", html)
    End If
End Sub
```

The page's three functions are `markdownToHTML`, which returns HTML, and `setDocumentHTML` and `setDocumentText`, which show it as a rendered page or as source text. `syncToMarkdown` runs on every change of the text, on a change of the option, and when the page has loaded.

The form also shows how to keep a page from navigating away. **NavigationStarting** receives a **Cancel** argument, and setting it to **True** stops the navigation:

```tb inert=excerpt
Private Sub WebView_NavigationStarting(ByVal Uri As String, ByVal IsUserInitiated As Boolean, _
        ByVal IsRedirected As Boolean, ByVal RequestHeaders As WebView2RequestHeaders, Cancel As Boolean)
    If (Uri <> "about:blank") And (Uri <> "https://markdown.example/index.html") Then
        MsgBox Uri, , "You clicked on a link:"
        Cancel = True
    End If
End Sub
```

A link in the Markdown text therefore shows its address and does not open.

This form copies its files to `tbVirtualHostDemo`, the folder form 2 uses, and both have a file `index.html`. The form that runs second overwrites the first one's files. Each web app should have a folder of its own.

## Where to go next

- [Getting started](../WebView2/Getting-Started) -- the package reference and the first control on a form.
- [Hosting local web assets](../WebView2/Hosting-Local-Web-Assets) -- the virtual host name and the copy of the resources in detail.
- [JavaScript interop](../WebView2/JavaScript-Interop) -- the three bridges between BASIC and a page.
- [Re-entrancy](../WebView2/Re-entrancy) -- the reason for `UseDeferredInvoke`.
- [Customize the UserDataFolder](../WebView2/Customize-UserDataFolder) -- where the control keeps its profile.
- [WebView2 reference](../../tB/Packages/WebView2/WebView2/) -- every property, method and event.
- [Sample 1b: Chromium Embedded Framework Examples](CEF-Examples) -- the same four forms on the **CefBrowser** control.
- [Sample 9: ActiveX Control WebView2 + Monaco](WebView2-Monaco-Control) -- the Monaco editor as a control for other programs.
