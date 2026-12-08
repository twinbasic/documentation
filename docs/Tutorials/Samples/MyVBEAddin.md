---
title: "Sample 4: MyVBEAddin (NEW with ToolWindow)"
parent: Samples
grand_parent: Tutorials
nav_order: 7
permalink: /Tutorials/Samples/MyVBEAddin
---

# Sample 4: MyVBEAddin (NEW with ToolWindow)
{: .no_toc }

**MyVBEAddin** is an add-in for the VBA editor, the editor of Excel, Access and the other Office programs, written in twinBASIC. It adds a tool window and a menu item to the editor. The sample shows how a COM add-in is built: the interface the editor calls as the add-in loads and unloads, the registration that makes the editor load it, a user control used as a window, a menu item with an event handler, and the care an add-in takes to release what the editor gave it.

![Sample 4 in the code editor: the add-in class that implements IDTExtensibility2, its OnConnection handler, and CreateToolWindow, which makes the tool window in the VBA editor.](Images/Sample_4.png){:width="804" height="544"}

The sample's folder in the repository is [Sample 4. MyVBEAddin (NEW with ToolWindow)](https://github.com/twinbasic/samples/tree/main/Sample%204.%20%20%20%20MyVBEAddin%20%28NEW%20with%20ToolWindow%29). To open it in the IDE, choose it in the **Samples** section of **New / Open Project**; [Samples](../../tB/IDE/Starting/Samples) describes the dialog.

This is an add-in for the VBA editor. An add-in for the twinBASIC IDE is a different thing, described under [Add Ins](../../tB/IDE/AddIns/) and used by Samples 10 to 16 and 24 to 27; [Sample 10](IDE-Addin) is the plainest of them.

- TOC
{:toc}

## What it needs and how to run it

The sample is a DLL and not a program, so **Start** has nothing to run and ends with a compile error in the console. Build it instead.

- **An Office program with a VBA editor**, such as Excel or Access, to load the add-in. The add-in loads into the editor, and the editor must be started after the build.
- **A DLL of the editor's bitness.** For 64-bit Office, choose **win64** in the [build configuration](../../tB/IDE/Building/Build-Configuration) box before you build, and **win32** for 32-bit Office.
- **Registration for the current user.** A build registers the DLL, and also adds the add-in to the editor's list of add-ins, as [Registering the add-in](#registering-the-add-in) shows. **Clean** removes both. [ActiveX registration](../../tB/IDE/Building/ActiveX-Registration) describes the build's part of this.

After a build, start the Office program and open its VBA editor. The editor loads the add-in when it starts. A tool window titled *myToolWindow - twinBASIC* opens, showing the active project's name and a button, and the editor's **Add-Ins** menu has a new item, **Toggle myToolWindow Visibility**.

![The VBA editor of Access, with the Project and Properties windows of the database Database1 on the left and the Immediate window on the right. Docked along the bottom is the add-in's tool window, myToolWindow - twinBASIC, with the twinBASIC logo, the text "Active Project: Database1" and a button Hello world!](Images/Sample_4_Editor.png){:width="987" height="660"}

The tool window opens as a floating window. In the picture it is docked at the bottom of the editor, as any of the editor's tool windows can be. The editor remembers where it is the next time it starts.

![The VBA editor's Add-Ins menu open: Add-In Manager... and, highlighted, Toggle myToolWindow Visibility, the item the add-in adds.](Images/Sample_4_AddInsMenu.png){:width="524" height="82"}

## The project

The project is an ActiveX DLL with four files:

| File | What it holds |
|---|---|
| `myAddIn.twin` | The add-in: the class that the editor creates. |
| `myToolWindow.twin` and `myToolWindow.tbcontrol` | A user control: the tool window's code and its design. |
| `dllRegistration.twin` | A module that registers the add-in with the editor. |

The project references two type libraries besides the usual ones. **Microsoft Add-In Designer** defines [**IDTExtensibility2**](#the-interface-the-editor-calls), the interface that every add-in implements. **Microsoft Visual Basic for Applications Extensibility 5.3** defines the editor's own object model, under the name `VBIDE`: the editor itself (`VBIDE.VBE`), its windows and its menu events. Add a reference through [Library References](../../tB/IDE/Projects/References-and-Packages).

![Project > References of Sample 4, the Enabled Libraries tab: the VBA and VBRUN packages, OLE Automation, Microsoft Add-In Designer with the library symbol AddInDesignerObjects, the VB package, and Microsoft Visual Basic for Applications Extensibility 5.3 with the library symbol VBIDE.](Images/Sample_4_References.png){:width="997" height="322"}

The project sets [*Use Project ID for type library ID*](../../tB/IDE/Project-Settings#use-project-id-for-type-library-id) to **Yes**, so the type library keeps its ID from one build to the next. [Sample 3](MyCodeLibrary) leaves the setting at **No**, which gives each build a new ID.

## The interface the editor calls

The add-in's class carries three identifiers, one for the class, one for its interface and one for its event interface, so that none of them changes when the DLL is built again:

```tb inert=excerpt
[ClassId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA07")]
[InterfaceId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA08")]
[EventInterfaceId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA09")]
Class myAddIn

	Implements IDTExtensibility2
```

[**Implements**](../../tB/Core/Implements) promises that the class has every member of the interface. Each member is written as an ordinary [**Sub**](../../tB/Core/Sub) whose last words name the interface member it implements:

```tb inert=excerpt
Sub OnConnection(ByVal Application As Object, _
                 ByVal ConnectMode As ext_ConnectMode, _
                 ByVal AddInInst As Object, _
                 ByRef custom As Variant()) _
                 Implements IDTExtensibility2.OnConnection
    Set vbe = Application
    Set addin = AddInInst
    isConnected = True

    CreateToolWindow()
    CreateToolBar()
    LoadSettings()
End Sub
```

The editor calls five members, in this life cycle:

| Member | When the editor calls it |
|---|---|
| **OnConnection** | As it loads the add-in. *Application* is the editor, a `VBIDE.VBE` object, and *AddInInst* is the add-in's own entry in the editor's list of add-ins. |
| **OnStartupComplete** | After the editor finishes starting. The editor does not call it when a user loads the add-in by hand later. The sample does nothing here. |
| **OnAddInsUpdate** | When the list of add-ins changes. The sample does nothing here. |
| **OnBeginShutdown** | As the editor starts to close. |
| **OnDisconnection** | As the editor unloads the add-in. |

`OnConnection` is where an add-in starts. It keeps the two objects it was given, in `Private` variables of the class, and then builds its user interface. Everything the add-in does later reaches the editor through `vbe`.

## Registering the add-in

The editor loads only the add-ins that its registry key lists. The sample's `dllRegistration` module writes that key, in a function named `DllRegisterServer`. The build runs it in addition to its own registration, and **Clean** runs `DllUnregisterServer`; [Custom Registration](../../Features/Project-Configuration/ActiveX-Registration#custom-registration) describes the two functions.

```tb inert=excerpt
#If Win64 Then
    Const AddinsFolder As String = "Addins64"
#Else
    Const AddinsFolder As String = "Addins"
#End If

Const AddinProjectName As String = VBA.Compilation.CurrentProjectName
Const AddinQualifiedClassName As String = GetDeclaredTypeProgId(Of myAddIn)
Const RootRegistryFolder As String = "HKCU\SOFTWARE\Microsoft\VBA\VBE\6.0\" & AddinsFolder & "\" & AddinQualifiedClassName & "\"
```

- The [`Win64`](../../Reference/Compiler-Constants) compiler constant chooses the key: a 64-bit build writes under `Addins64`, a 32-bit build under `Addins`. The `#If` block is compiled once, for the build being made.
- [**CurrentProjectName**](../../tB/Modules/Compilation/CurrentProjectName) and [**GetDeclaredTypeProgId**](../../tB/Modules/HiddenModule/GetDeclaredTypeProgId) are evaluated at compile time, so the constants hold the project's name and the add-in's ProgID, `myToolWindowProject.myAddIn`, as text. A [**Const**](../../tB/Core/Const) can hold the result of such a call.
- The key ends with a backslash. To `WScript.Shell`, a name that ends with a backslash is a key and any other name is a value.

The function writes three values with the Windows Script Host object, created by name with [**CreateObject**](../../tB/Modules/Interaction/CreateObject):

```tb inert=excerpt
Public Function DllRegisterServer() As Boolean

    On Error GoTo RegError

    Dim wscript As Object = CreateObject("wscript.shell")
    wscript.RegWrite RootRegistryFolder & "FriendlyName", AddinProjectName, "REG_SZ"
    wscript.RegWrite RootRegistryFolder & "Description", AddinProjectName, "REG_SZ"
    wscript.RegWrite RootRegistryFolder & "LoadBehavior", 3, "REG_DWORD"

    Return True

RegError:
    MsgBox "DllRegisterServer -- An error occured trying to write to the system registry:" & vbCrLf & _
            Err.Description & " (" & Hex(Err.Number) & ")"
    Return False

End Function
```

*FriendlyName* and *Description* are the texts the editor's **Add-Ins** dialog shows. *LoadBehavior* 3 is the value for an add-in that loads when the editor starts.

The shape of the function is a pattern worth keeping. [`On Error GoTo`](../../tB/Core/On-Error) names a handler, [`Return`](../../tB/Core/Return) leaves the function with its result on success, and the label after it holds the handler, which reports the error and returns **False**. Without the `Return True`, the success path would run on into the handler.

`DllUnregisterServer` deletes the three values and then the key.

A real add-in should not show a box from registration code: a build or a **Clean** that waits for a person to click it cannot run unattended. Write the failure where a build log can show it, and let the function return **False**.

## A user control as the tool window

The tool window is a user control, made in the IDE with **Add Windows UserControl** and designed like a form. [The form designer](../../tB/IDE/Forms/Designer) describes the designer and the files it makes. The control has a label, `lblActiveProject`, a button, `HelloWorld`, and a timer, `Timer1`. Its class has four identifiers:

```tb inert=excerpt
[FormDesignerId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA01")]
[ClassId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA00")]
[InterfaceId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA02")]
[EventInterfaceId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA03")]
Public Class myToolWindow
```

The editor creates the control from its ProgID, and hands the add-in the new object. The add-in asks for it in `CreateToolWindow`:

```tb inert=excerpt
Private Sub CreateToolWindow()
    Set addinWindow = vbe.Windows.CreateToolWindow(addin, CurrentProjectName & ".myToolWindow", _
                            "myToolWindow - twinBASIC", VBA.Compilation.CurrentComponentCLSID, myToolWindow)
    Set myToolWindow.myAddIn = Me
End Sub
```

`CreateToolWindow` takes the add-in's own entry, the ProgID of the control, the window's title, a GUID that identifies the window and a variable. It returns the editor's window and puts the new control into the variable. [**CurrentComponentCLSID**](../../tB/Modules/Compilation/CurrentComponentCLSID) is the CLSID of the class that contains the call, `myAddIn`. The last line gives the control a reference back to the add-in, which the control uses to reach the editor.

The control's code reads the editor through that reference. A timer's event updates the label with the name of the active project:

```tb inert=excerpt
Public myAddIn As myAddIn

Private Sub Timer1_Timer() Handles Timer1.Timer
    On Error GoTo ErrorHandler
        Me.lblActiveProject.Caption = "Active Project: " & myAddIn.GetVBE().ActiveVBProject.Name
        Exit Sub

    ErrorHandler:
        Me.lblActiveProject.Caption = "Active Project: {Unknown}"
End Sub
```

The handler matters. The line reads through the editor's objects, and an error there, for example while no project is active, would otherwise reach the editor from inside a timer's event, again at every tick. [**Handles**](../../tB/Core/Handles) attaches the procedure to the timer's event, whatever the procedure is named.

## A menu item and its events

`CreateToolBar` adds a button to the editor's **Add-Ins** menu, and listens to its clicks:

```tb inert=excerpt
Private WithEvents myToolbarButtonEvents As VBIDE.CommandBarEvents

Private Sub CreateToolBar()
    Const vbeAddinsMenuID As Long = 30038   ' this is the ID of the "Add-ins" menu, we refer to it this way to avoid locale issues
    Dim vbeAddinsMenu As CommandBarControl = vbe.CommandBars.FindControl(msoControlPopup, vbeAddinsMenuID)
    Set myToolbarButton = vbeAddinsMenu.Controls.Add(Temporary:=True)
    With myToolbarButton
        .Caption = "Toggle myToolWindow Visibility"
        Set myToolbarButtonEvents = vbe.Events.CommandBarEvents(myToolbarButton)
    End With
End Sub
```

- **The menu is found by its number.** A menu's caption changes with the language of Office, so a search by caption fails on a translated editor. `FindControl` with the ID `30038` finds the same menu in every language.
- **`Temporary:=True`** makes the editor forget the item when it closes. The add-in makes it again at the next start, so the editor's own settings never hold a stale item.
- **[`WithEvents`](../../tB/Core/WithEvents)** declares an object variable whose events the class can handle. The editor has one event object for a menu item, made by `vbe.Events.CommandBarEvents`. [`Set`](../../tB/Core/Set) assigns it, and from then on its **Click** event runs the handler:

```tb inert=excerpt
Private Sub myToolbarButtonEvents_Click(ByVal CommandBarControl As Object, _
                                        ByRef Handled As Boolean, ByRef CancelDefault As Boolean) Handles myToolbarButtonEvents.Click
    addinWindow.Visible = Not addinWindow.Visible
    Handled = True
    CancelDefault = False
End Sub
```

## Remembering the window

The add-in saves whether the tool window was visible, so that the next session opens it as it was. It uses [**GetSetting**](../../tB/Modules/Interaction/GetSetting) and [**SaveSetting**](../../tB/Modules/Interaction/SaveSetting), which keep values in the registry under `HKEY_CURRENT_USER\Software\VB and VBA Program Settings`. The application name is the project's name and the section is the add-in's CLSID, so no other program shares the entries.

```tb inert=excerpt
Private Sub LoadSettings()
    On Error GoTo SettingsError
        If GetSetting(CurrentProjectName, CurrentComponentCLSID, "HasRunBefore", False) = False Then
            InitializeNewInstallation()
            Exit Sub
        End If

        addinWindow.Visible = GetSetting(CurrentProjectName, CurrentComponentCLSID, "ToolWindowIsVisible", True)
        Exit Sub

    SettingsError:
        InitializeNewInstallation()
End Sub
```

The first time, the entry `HasRunBefore` does not exist, and `InitializeNewInstallation` makes the window visible and sets its size, so that the control's client area has the size the designer gave it. It works in three steps:

1. The control reports its design-time size from `UserControl.ScaleWidth` and `ScaleHeight`. The control's `ScaleMode` is pixels, so both are in pixels.
2. The sample asks Windows for the control's current client area with `GetClientRect`, declared with a [**Type**](../../tB/Core/Type) named `RECT` and a [`DeclareWide`](../../Features/Advanced/API-Declarations#declarewide) statement.
3. The difference between the window's size and its client area is the editor's frame. Adding it to the design-time size gives the window size to set.

[Enhanced API Declarations](../../Features/Advanced/API-Declarations) describes `DeclareWide`, which leaves text arguments as Unicode. `GetClientRect` takes no text, so the keyword changes nothing here, and a plain [**Declare**](../../tB/Core/Declare) would do.

`SaveSettings` uses `On Error Resume Next`, which skips every error. At shutdown nobody can act on a failed save, so that is acceptable here. In other code, trap only the errors you expect.

## Letting go at shutdown

An add-in holds objects that belong to the editor. As long as it holds them, the editor cannot finish closing them. Both `OnDisconnection` and `OnBeginShutdown` therefore call one procedure, which releases everything and does its work once:

```tb inert=excerpt
Private Sub ShutdownAddin()
    If isConnected = False Then Exit Sub

    SaveSettings()
    Set myToolWindow = Nothing
    Set myToolbarButtonEvents = Nothing
    Set myToolbarButton = Nothing
    Set addinWindow = Nothing
    Set addin = Nothing
    Set vbe = Nothing
    isConnected = False
End Sub
```

The `isConnected` flag makes the second call do nothing. Settings are saved first, because they need `addinWindow`. The sample's comment on `OnBeginShutdown` says it all: the earlier the add-in releases everything back to the editor, the better.

One reference stays. The tool window holds `myAddIn`, the add-in, and the add-in held the tool window: two objects that refer to each other can keep each other alive. `ShutdownAddin` releases the add-in's side only. Clear the control's side first:

```tb inert=excerpt
Set myToolWindow.myAddIn = Nothing
Set myToolWindow = Nothing
```

## Where to go next

- [Sample 5: MyCOMAddin](MyCOMAddin) is a COM add-in for the Office programs themselves, with a ribbon.
- [Sample 3: MyCodeLibrary](MyCodeLibrary) is the smallest ActiveX DLL.
- [ActiveX registration](../../tB/IDE/Building/ActiveX-Registration) and [Custom Registration](../../Features/Project-Configuration/ActiveX-Registration#custom-registration) describe what the build registers and how a project adds its own entries.
- [Does twinBASIC support addins?](../../FAQ#addins) answers the question for the twinBASIC IDE and for VBA.
- [Interfaces, CoClasses, and Aliases](../../Features/Language/Interfaces-CoClasses) and [**Implements**](../../tB/Core/Implements) describe how a class implements an interface.
