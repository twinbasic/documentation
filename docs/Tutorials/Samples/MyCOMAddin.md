---
title: "Sample 5: MyCOMAddin"
parent: Samples
grand_parent: Tutorials
nav_order: 8
permalink: /Tutorials/Samples/MyCOMAddin
---

# Sample 5: MyCOMAddin
{: .no_toc }

**MyCOMAddin** is a COM add-in for Office programs, written in twinBASIC. It adds a tab to the ribbon of Excel and Access, with a button that shows a message box. The sample shows what every COM add-in has in common: the **IDTExtensibility2** interface that the host calls as the add-in loads and unloads, and the registry entries that make the host load it. It adds what makes a ribbon add-in different: the **IRibbonExtensibility** interface, the XML that describes the ribbon, and the callbacks that the XML names.

![Sample 5 in the code editor: WithDispatchForwarding on Implements IRibbonExtensibility, GetCustomUI returning the ribbon XML, and the OnHelloWorldClicked callback.](Images/Sample_5.png){:width="1247" height="658"}

The sample's folder in the repository is [Sample 5. MyCOMAddin](https://github.com/twinbasic/samples/tree/main/Sample%205.%20%20%20%20MyCOMAddin). To open it in the IDE, choose it in the **Samples** section of **New / Open Project**; [Samples](../../tB/IDE/Starting/Samples) describes the dialog.

[Sample 4](MyVBEAddin) is the same kind of add-in for the VBA editor, and explains the life cycle and the registration at more length. An add-in for the twinBASIC IDE is a different thing, and [Sample 10](IDE-Addin) is the plainest of those.

- TOC
{:toc}

## What it needs and how to run it

The sample is a DLL and not a program, so **Start** has nothing to run and ends with a compile error in the console. Build it instead.

- **Excel or Access**, or both. The sample registers the add-in for both, and either one is enough to try it.
- **A DLL of the host's bitness.** For 64-bit Office, choose **win64** in the [build configuration](../../tB/IDE/Building/Build-Configuration) box before you build, and **win32** for 32-bit Office.
- **Registration for the current user.** A build registers the DLL, and also writes the add-in's entries under the Office programs' keys, as [Registering the add-in](#registering-the-add-in) shows. **Clean** removes both. [ActiveX registration](../../tB/IDE/Building/ActiveX-Registration) describes the build's part of this.

After a build, start Excel or Access. A tab named *twinBASIC Test* is in the ribbon, with a group *Hello Group* and a large button *Hello World*. The button shows a message box that names the host program.

![Excel's ribbon with the twinBASIC Test tab selected, after Excel's own tabs from File to Help. The tab holds one group, Hello Group, with one large button, Hello World, whose picture is the twinBASIC icon.](Images/Sample_5_Ribbon.png){:width="773" height="129"}

![The message box the button shows in Excel, titled MyCOMAddin project: "Hello world, from twinBASIC!" and, on the next line, "(via Microsoft Excel)".](Images/Sample_5_MessageBox.png){:width="191" height="165"}

## The project

The project is an ActiveX DLL named `MyCOMAddin`, with two files: `MyCOMAddin.twin`, the add-in's class, and `DllRegistration.twin`, a module that registers it. Besides the usual ones it references two type libraries:

- **Microsoft Add-In Designer**, which defines **IDTExtensibility2**, the interface every COM add-in implements.
- **Microsoft Office 16.0 Object Library**, which defines **IRibbonExtensibility** and **IRibbonControl**, the types of the ribbon.

Add a reference through [Library References](../../tB/IDE/Projects/References-and-Packages).

![Project > References of Sample 5, the Enabled Libraries tab: the VBA and VBRUN packages, OLE Automation, Microsoft Add-In Designer with the library symbol AddInDesignerObjects, Microsoft Office 16.0 Object Library with the library symbol Office, and the VB package.](Images/Sample_5_References.png){:width="997" height="333"}

The project's name and its class's name are both `MyCOMAddin`. Code that means the class, and not the project, writes the two names: `MyCOMAddin.MyCOMAddin`. The class's ProgID has the same form, project name first.

## The life cycle

The class implements **IDTExtensibility2** with five members, which the host calls as the add-in loads and unloads. [Sample 4](MyVBEAddin#the-interface-the-editor-calls) lists when each is called.

```tb inert=excerpt
[ClassId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA01")]
Class MyCOMAddin

	Implements IDTExtensibility2

	Private applicationObject As Object ' Excel.Application, late-bound, but you can add a project reference if you wish

	Sub OnConnection(ByVal Application As Object, _
	                 ByVal ConnectMode As ext_ConnectMode, _
	                 ByVal AddInInst As Object, _
	                 ByRef custom As Variant()) _
	    Implements IDTExtensibility2.OnConnection

		Set applicationObject = Application
	End Sub
```

The only member that does work is **OnConnection**. It keeps the *Application* object the host passes, which is the host program itself: `Excel.Application` in Excel, `Access.Application` in Access. The variable is declared **Object**, so every call through it is late-bound and the add-in has no reference to Excel or Access. The class works in either host for that reason. A project that targets one host can reference that host's type library instead, and then gets IntelliSense and checking at compile time.

The other four members are empty, and each has a commented `MsgBox` line. Remove the comment mark from one to see when the host calls it.

[**Implements**](../../tB/Core/Implements) requires every member of the interface to be written, empty or not.

## The ribbon

An add-in changes the ribbon by implementing a second interface, **IRibbonExtensibility**. It has one member, **GetCustomUI**, which the host calls to ask for the ribbon's description. The `Implements` line carries an attribute:

```tb inert=excerpt
[WithDispatchForwarding]
Implements IRibbonExtensibility
```

Office reads the XML that **GetCustomUI** returns, and then calls the *callbacks* that the XML names. It finds a callback by name, through the late-bound **IDispatch** interface, on the object the add-in gave it. The name must therefore be found on the add-in's own class. [**WithDispatchForwarding**](../../tB/Core/Attributes#withdispatchforwarding) routes the late-bound calls that arrive on the implemented interface to the class's own members. The sample's comment is plain about the cost of leaving it out: events such as `OnHelloWorldClicked` do not fire.

### The ribbon XML

**GetCustomUI** returns a string. The sample builds it a line at a time with `&=`:

```tb inert=excerpt
Private Function GetCustomUI(ByVal RibbonID As String) As String _
	Implements IRibbonExtensibility.GetCustomUI

	Dim strXML As String
	strXML &= "<customUI xmlns=""http://schemas.microsoft.com/office/2006/01/customui"">" & vbCrLf
	strXML &= "  <ribbon startFromScratch=""false"">" & vbCrLf
	strXML &= "    <tabs>" & vbCrLf
	strXML &= "      <tab id=""tabTest"" label=""twinBASIC Test"">" & vbCrLf
	strXML &= "        <group id=""grpTwin1"" label=""Hello Group"">" & vbCrLf
	strXML &= "          <button id=""btnHello"" size=""large"" label=""Hello World"" getImage=""OnGetHelloWorldButtonImage"" onAction=""OnHelloWorldClicked""/>" & vbCrLf
	strXML &= "        </group>" & vbCrLf
	strXML &= "      </tab>" & vbCrLf
	strXML &= "    </tabs>" & vbCrLf
	strXML &= "  </ribbon>" & vbCrLf
	strXML &= "</customUI>" & vbCrLf

	Return strXML
End Function
```

The XML is a tree: a *tab* holds *groups*, and a group holds *buttons*. `startFromScratch="false"` adds the tab to Office's own ribbon, and `true` would start from an empty one. Each element has an `id` that must be unique. A quotation mark inside a **String** literal is written twice, which is why the attributes read `""`.

The button names two callbacks, `getImage` and `onAction`. The host passes **RibbonID**, which says which ribbon it is about to build; the sample ignores it and gives every host the same ribbon. A real add-in tests it to give Excel and Access different ribbons.

### The callbacks

A callback is a `Public` procedure with the name and the parameters that Office expects. It must be `Public`, so that the host can find it:

```tb inert=excerpt
Public Sub OnHelloWorldClicked(Control As IRibbonControl)
	MsgBox "Hello world, from twinBASIC!" & vbCrLf & _
				"(via " & applicationObject.Name & ")"
End Sub

Public Function OnGetHelloWorldButtonImage(Control As IRibbonControl) As IPictureDisp
	Return LoadResPicture("twinBASIC_icon.bmp", vbResBitmap)
End Function
```

**OnHelloWorldClicked** runs when the button is clicked. *Control* identifies the button, so a single callback can serve several. The message box asks the host program for its name through the kept `applicationObject`, so it shows `Microsoft Excel` or `Microsoft Access`. Anything else the host offers is available the same way.

**OnGetHelloWorldButtonImage** returns the button's picture. The sample keeps the picture in the project: `twinBASIC_icon.bmp`, a 24-bit bitmap, is in the `Resources\BITMAP` folder, which the Project Explorer shows. [**LoadResPicture**](../../tB/Packages/VB/Global/#loadrespicture) reads it by name and returns it as an **IPictureDisp**, the picture type of COM.

## Registering the add-in

Office loads the add-ins that are listed under its own key in the registry. The `DllRegistration` module writes the entries, in the `DllRegisterServer` function that the build runs in addition to its own registration; [Custom Registration](../../Features/Project-Configuration/ActiveX-Registration#custom-registration) describes the two functions.

```tb inert=excerpt
Const AddinProjectName As String = VBA.Compilation.CurrentProjectName
Const AddinQualifiedClassName As String = GetDeclaredTypeProgId(Of MyCOMAddin.MyCOMAddin)
Const RootRegistryFolder_ACCESS As String = "HKCU\SOFTWARE\Microsoft\Office\Access\Addins\" & AddinQualifiedClassName & "\"
Const RootRegistryFolder_EXCEL As String = "HKCU\SOFTWARE\Microsoft\Office\Excel\Addins\" & AddinQualifiedClassName & "\"
```

[**GetDeclaredTypeProgId**](../../tB/Modules/HiddenModule/GetDeclaredTypeProgId) returns the class's ProgID, `MyCOMAddin.MyCOMAddin`, at compile time, and [**CurrentProjectName**](../../tB/Modules/Compilation/CurrentProjectName) returns the project's name. Each host has a key of its own, so the sample writes both. Under each key the function writes three values, with the Windows Script Host object:

```tb inert=excerpt
wscript.RegWrite RootRegistryFolder_EXCEL & "FriendlyName", AddinProjectName, "REG_SZ"
wscript.RegWrite RootRegistryFolder_EXCEL & "Description", AddinProjectName, "REG_SZ"
wscript.RegWrite RootRegistryFolder_EXCEL & "LoadBehavior", 3, "REG_DWORD"
```

*FriendlyName* and *Description* are the texts that Office's add-in list shows, and *LoadBehavior* 3 is the value for an add-in that loads when the host starts. Excel's **COM Add-ins** dialog (**File > Options > Add-ins**, then **COM Add-ins** and **Go**) lists the add-in by its *FriendlyName*, ticked while it is loaded:

![Excel's COM Add-ins dialog with MyCOMAddin ticked and selected among the other add-ins. Below the list, Location gives the path of the add-in's DLL, its start blurred, and Load Behavior reads Load at Startup.](Images/Sample_5_COMAddins.png){:width="672" height="259"}

 To support another Office program, add a key for it in the same way: the program's name is the folder before `Addins`.

`DllUnregisterServer`, which **Clean** runs, deletes the values and then each key. The registration code's structure, with `On Error GoTo`, `Return` and a handler after it, is the one [Sample 4](MyVBEAddin#registering-the-add-in) explains. Like Sample 4's, it opens a message box when a registry write fails. In code that a build runs, write the failure where a log can show it and return **False**.

## Letting go

The add-in keeps the host's *Application* object in `applicationObject` from **OnConnection**, and never lets it go: **OnDisconnection** is empty. A reference the add-in holds can keep the host's objects alive after the host tries to close them. Release it where the add-in unloads:

```tb inert=excerpt
Sub OnDisconnection(ByVal RemoveMode As ext_DisconnectMode, _
                    ByRef custom As Variant()) _
    Implements IDTExtensibility2.OnDisconnection

    Set applicationObject = Nothing
End Sub
```

[Sample 4](MyVBEAddin#letting-go-at-shutdown) shows the full habit: one procedure that releases everything, called from both **OnDisconnection** and **OnBeginShutdown**.

## Where to go next

- [Sample 4: MyVBEAddin](MyVBEAddin) is an add-in for the VBA editor, with a tool window and a menu item.
- [Sample 3: MyCodeLibrary](MyCodeLibrary) is the smallest ActiveX DLL, and shows how a host calls a class.
- [**WithDispatchForwarding**](../../tB/Core/Attributes#withdispatchforwarding) describes the attribute, and [**IDispatch**](../../Reference/COM-Interfaces/IDispatch) the interface that late-bound calls use.
- [ActiveX registration](../../tB/IDE/Building/ActiveX-Registration) and [Custom Registration](../../Features/Project-Configuration/ActiveX-Registration#custom-registration) describe the registration.
- [Does twinBASIC support addins?](../../FAQ#addins) answers the question for the twinBASIC IDE and for VBA.
