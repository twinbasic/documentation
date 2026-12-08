---
title: "Sample 3: MyCodeLibrary"
parent: Samples
grand_parent: Tutorials
nav_order: 6
permalink: /Tutorials/Samples/MyCodeLibrary
---

# Sample 3: MyCodeLibrary
{: .no_toc }

**MyCodeLibrary** is the smallest ActiveX DLL: one class with one method, built so that a COM host such as VBA in Excel or Access can create the class and call the method. It shows what makes a twinBASIC project a COM server, what the build registers, and how a host program uses the result.

![Sample 3 in the code editor: the MyTestLibrary class with its ClassId attribute and the MultiplyByTen function, and the comments on registering the DLL and calling it from VBA.](Images/Sample_3.png){:width="954" height="466"}

The sample's folder in the repository is [Sample 3. MyCodeLibrary](https://github.com/twinbasic/samples/tree/main/Sample%203.%20%20%20%20MyCodeLibrary). To open it in the IDE, choose it in the **Samples** section of **New / Open Project**; [Samples](../../tB/IDE/Starting/Samples) describes the dialog.

- TOC
{:toc}

## What it needs and how to run it

The sample is a library and not a program, so **Start** has nothing to run and ends with a compile error in the console. Build it instead, with the **Build** button.

- A build registers the new DLL for the current user, so that other programs can create its class. **Clean** removes the registration. [ActiveX registration](../../tB/IDE/Building/ActiveX-Registration) lists the keys and the console messages.
- A host program must be of the same bitness as the DLL. A 32-bit Office loads a **win32** build, and 64-bit Office loads only a **win64** build. Choose the build in the [build configuration](../../tB/IDE/Building/Build-Configuration) box before you build.
- The host is any program that can load COM libraries. The sample's own comments use Excel or Access, which need Office to be installed.

## An ActiveX DLL project

Three project settings decide what the build makes. Open **Project > Project Settings** to see them; [Project Settings](../../tB/IDE/Project-Settings) describes every setting.

| Setting | In the sample | What it does |
|---|---|---|
| *Build Type* | **ActiveX DLL** | The build writes a `.dll` that is a COM server, and a type library inside it. See [Build Type](../../tB/IDE/Project-Settings#build-type). |
| *Project Name* | `MyTestLibraryProject` | The name of the type library, and the first part of every class's ProgID. See [Project Name](../../tB/IDE/Project-Settings#project-name). |
| *Project Description* | `MyTestLibrary project` | The description of the type library. See [Project Description](../../tB/IDE/Project-Settings#project-description). |

The project's *Register DLLs to HKLM* setting is **No**, so the registration goes to the current user's part of the registry and needs no administrator rights. After the project is saved, a build writes the file as `Build\MyTestLibraryProject_win64.dll` or `Build\MyTestLibraryProject_win32.dll` beside the project, as [What a build writes](../../tB/IDE/Building/Build-Output) explains.

## A class that COM can create

The project's only source file holds one class:

```tb inert=excerpt
[ClassId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA01")]
Class MyTestLibrary

	Public Function MultiplyByTen(ByVal A As Long) As Variant
		Return A * 10
	End Function

End Class
```

- **`[ClassId]`** gives the class its COM class identifier, its CLSID. The registry maps the CLSID to the DLL, and a host creates the class through it. See [**ClassId**](../../tB/Core/Attributes#classid).
- **A [`Public`](../../tB/Core/Public) member of the class** is a member that a host can call. A [`Private`](../../tB/Core/Private) member is not visible to the host.
- **`ByVal A As Long`** passes a copy of the number. The parameter is a **Long**, which is 32 bits in both the 32-bit and the 64-bit DLL.
- **[`Return`](../../tB/Core/Return)** sets the function's result and leaves the function in one statement. `Return A * 10` does what `MultiplyByTen = A * 10` followed by `Exit Function` does.

The class's ProgID, its name in the registry, starts with the project's name. For this class it is `MyTestLibraryProject.MyTestLibrary`, which a host passes to `CreateObject` to create the class by name. Samples 4 and 5 build the same kind of name with [**GetDeclaredTypeProgId**](../../tB/Modules/HiddenModule/GetDeclaredTypeProgId) and [**CurrentProjectName**](../../tB/Modules/Compilation/CurrentProjectName), which return it at compile time.

### Choosing the identifiers

All the samples use the placeholder GUID `EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA01`, and the CLSID is what identifies a class on a machine. Give each class of a project you intend to use for real a GUID of its own, so that your class is never confused with another project's. The sample leaves out [**InterfaceId**](../../tB/Core/Attributes#interfaceid), so each build generates a new identifier for the class's interface; Sample 4 sets that attribute for its classes.

### Choosing the return type

The sample declares the result **Variant**, so the host receives a **Variant** holding a **Long**. The product is still worked out as a **Long**, so the **Variant** adds nothing and gives the host's code less to check against. Declare the type the method really returns. If the result can be larger than a **Long** holds, change the parameter or the work type too, not just the result:

```tb check_build
Public Function MultiplyByTen(ByVal A As Long) As Double
    Return CDbl(A) * 10
End Function
```

## Building and registering

Press **Build**. The console shows the linker's message and the registration:

```
[LINKER] SUCCESS created output file '<path>'
[REGISTER] type-library registration completed. DllRegisterServer() returned OK
```

The registration is the compiler's own: the project contains no `DllRegisterServer`. To add registry entries of your own, as Sample 4 does, see [Custom Registration](../../Features/Project-Configuration/ActiveX-Registration#custom-registration).

A new build of a registered DLL deregisters the old one first.

This project leaves [*Use Project ID for type library ID*](../../tB/IDE/Project-Settings#use-project-id-for-type-library-id) at **No**, so each build gives the type library a new ID. A host that stored its reference to the library by ID finds no library with that ID after the next build, and the reference must be added again. Sample 4 sets the setting to **Yes**, which keeps one ID.

## Calling the class from VBA

Open the VBA editor of the host program, choose **Tools > References**, and tick the entry for the library. The entry shows the library's description, which here is the project description, `MyTestLibrary project`. The sample's comment calls it *MyTestLibrary Project*. The ticked references move to the top of the list, and **Location** shows the path of the DLL that the build registered.

![The References dialog of Excel's VBA editor for VBAProject. Visual Basic For Applications, Microsoft Excel 16.0 Object Library, OLE Automation, Microsoft Office 16.0 Object Library and MyTestLibrary project are ticked, and MyTestLibrary project is selected. Below the list, its Location is the path of MyTestLibraryProject_win64.dll, its start blurred, and its Language is Standard.](Images/Sample_3_References.png){:width="444" height="354"}

Then write:

```vba
Sub TestMyLibrary()
    Dim testObject As New MyTestLibrary
    MsgBox testObject.MultiplyByTen(123456)
End Sub
```

This is *early binding*: VBA reads the type library, offers the class's members as you type, and checks the call before it runs. The **Object Browser** (**View > Object Browser**, or F2) shows what VBA reads from it. Select `MultiplyByTen` in the code and choose **View > Definition** to see the class's member and its declaration:

![The VBA editor of Excel with the Object Browser maximized. The members of MyTestLibrary list one member, MultiplyByTen, which is selected, and the details pane below reads Function MultiplyByTen(A As Long), Member of MyTestLibraryProject.MyTestLibrary.](Images/Sample_3_ObjectBrowser.png){:width="987" height="660"}

A host that cannot read a type library, or code that must not depend on the reference, binds late:

```vba
Sub TestMyLibraryLate()
    Dim testObject As Object
    Set testObject = CreateObject("MyTestLibraryProject.MyTestLibrary")
    MsgBox testObject.MultiplyByTen(123456)
End Sub
```

Both run the DLL's code, and both show `1234560`:

![Excel's message box with the text 1234560 and an OK button.](Images/Sample_3_MessageBox.png){:width="125" height="149"}

If the **References** list does not show the library, or the host reports that it cannot create the object, the DLL's bitness is the usual cause: see the second point under [What it needs](#what-it-needs-and-how-to-run-it).

## Where to go next

- [Sample 4: MyVBEAddin](MyVBEAddin) and [Sample 5: MyCOMAddin](MyCOMAddin) are COM DLLs that the host loads by itself, with registration code of their own.
- [Sample 9: ActiveX Control WebView2 + Monaco](WebView2-Monaco-Control) is an ActiveX control, a COM server that a host shows in its window and not only calls.
- [ActiveX registration](../../tB/IDE/Building/ActiveX-Registration) describes what a build writes and **Clean** removes.
- [ActiveX Registration Options](../../Features/Project-Configuration/ActiveX-Registration) describes the two settings and the custom registration functions.
- [Interfaces, CoClasses, and Aliases](../../Features/Language/Interfaces-CoClasses) describes how to define the interfaces a COM class implements.
- [Project Types](../../Features/Project-Configuration/Project-Types) describes the Standard DLL, which a host calls through **Declare** and not through a class.
