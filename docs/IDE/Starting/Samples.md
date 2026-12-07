---
title: Samples
parent: Starting a project
grand_parent: IDE
nav_order: 5
permalink: /tB/IDE/Starting/Samples
index_also:
  - sample projects
  - samples
  - example projects
---

# Samples

The IDE ships with {{tbdocs:samples}} sample projects, in the **Samples** section of the [**New / Open Project**](New-Project) dialog. This page says how a sample opens, where it builds and what it needs before it runs. What each sample shows is in the [Samples tutorials](../../../Tutorials/Samples/), and the sources of all of them are also published in the [twinbasic/samples](https://github.com/twinbasic/samples) repository. The IDE already holds every sample, so nothing has to be downloaded to open one.

![The New / Open Project dialog on its Samples section: two columns of sample cards named without their numbers, the first, Reports (Experimental), selected, then HelloWorld, WebView2 Examples, Chromium Embedded Framework Examples, GetIPAddresses and MyCodeLibrary.](../Images/New_Project_Samples.png){:width="1002" height="728"}

## How a sample opens

A sample opens like a template. Double-click its card, or select it and press **Open**. The **New Project Options** box opens first. **Continue** makes the sample as a new project, unsaved, in memory. The first save asks for a file name, and the sample on disk stays as it is. See [What a new project is](New-Project#what-a-new-project-is).

The box's rows apply to a sample too. The **Project Name** starts as the sample's own project name, such as `HelloWorldProject` for **HelloWorld**, and **Continue** sets the project's name, description and application title to the text of the box. The **Include Common Controls** row shows for the samples that reference WinNativeForms and not WinNativeCommonCtls yet, and **Visual Styles** does not show for a sample that has a manifest already, such as **TreeView + ListView + ImageList**. See [New Project Options](New-Project#new-project-options).

A card shows the sample's name without its number, and the cards are in the order of the numbers. The numbering is the IDE's own: **1a** and **1b** follow **1**, and **10** follows **9**. The documentation names a sample by its number, as in *[Sample 6](../../../Tutorials/Samples/CustomControls)*, and the [list of the samples](../../../Tutorials/Samples/) gives both.

## Where a sample builds

**Samples [10](../../../Tutorials/Samples/IDE-Addin) to [16](../../../Tutorials/Samples/IDE-Addin-TODO-Widgets) build into the IDE's own folder.** Their *Build Output Path* is `${IdePath}\addins\${Architecture}\${ProjectName}.${FileExtension}`, so a build of one installs the add-in in the folder of the running IDE, as `addins\win32` or `addins\win64`. It loads at the next start of the IDE. Holding <kbd>Shift</kbd> while a project loads stops add-ins loading; see [Opening projects](Opening-Projects#what-happens-as-a-project-loads). [Add Ins](../AddIns/) describes add-ins.

**Samples [24](../../../Tutorials/Samples/Hex-Editor-Addin) to [27](../../../Tutorials/Samples/Data-Explorer-Addin) build into your own add-ins folder.** Their *Build Output Path* is `${AppData}\twinBASIC\addins\${Architecture}\${ProjectName}.${FileExtension}`, so a build installs the add-in in `%APPDATA%\twinBASIC\addins\win32` or `win64`, for every IDE you start. The IDE's own `addins` folder holds a copy of each of these four already, under the same name.

The other samples build into a `Build` folder beside the project's file, once the project is saved.

## Before you run a sample

Most samples run with **Start** (<kbd>F5</kbd>) as they are. These need something more.

**Samples [3](../../../Tutorials/Samples/MyCodeLibrary), [4](../../../Tutorials/Samples/MyVBEAddin), [5](../../../Tutorials/Samples/MyCOMAddin), [7](../../../Tutorials/Samples/Package), [9](../../../Tutorials/Samples/WebView2-Monaco-Control) to 16 and 24 to 27 are not programs.** Each makes a DLL, a control or a package, so **Start** has nothing to run and ends with a compile error in the console. Build them instead:

- A build of Sample 3, 4, 5 or 9 [registers the file](../Building/ActiveX-Registration) for the current user, and **Clean** removes the registration. The file must match the program that loads it: for 64-bit Office, choose **win64** in the [build box](../Building/Build-Configuration).
- The registration of Sample 4 adds it to the VBA editor, and the registration of Sample 5 adds it to Excel and to Access. Each then loads when that program starts.
- Samples 10 to 16 and 24 to 27 install themselves in the IDE, as [Where a sample builds](#where-a-sample-builds) describes.

**[Sample 23](../../../Tutorials/Samples/OOP-Inheritance) has no `Main`,** so **Start** ends with a compile error there too. Open `Main.twin`, put the caret inside `Sub DemoAnimals` and press <kbd>F6</kbd>. See [Run Or Preview](../Debugging/Running#run-or-preview).

**Samples [1a](../../../Tutorials/Samples/WebView2-Examples), [1b](../../../Tutorials/Samples/CEF-Examples) and 9 use a browser engine.** Samples 1a and 9 need the WebView2 Runtime. Sample 1b needs the CEF runtime, which is a separate download: see [Runtime files](../../Packages/CEF/#runtime-files). The first form of Samples 1a and 1b opens a web site, so it needs a network connection. Samples 1a and 1b make the folders `tbVirtualHostDemo` and `tbMonacoDemo` in your Documents folder, and Sample 9 makes `tbMonacoActiveXDemo` in your local application data folder. These folders stay after the sample ends.

**Samples [21](../../../Tutorials/Samples/Windows-Service-Simple) and [22](../../../Tutorials/Samples/Windows-Service-Complex) install Windows services,** which needs administrator rights, so they do it only from a built EXE that you start with **Run as administrator**:

- Sample 21 only shows a message box in the IDE. The built EXE offers to install the service, `TBSERVICE000`, which then starts on demand. The sample has no command that removes it. To remove it, run `sc delete TBSERVICE000` from a command prompt started as administrator.
- Sample 22 opens its form in the IDE too, but **Install** refuses there. Its **Uninstall** buttons remove the services. **Launch in-process named pipe server** needs no service, so you can try the form's named pipes without installing anything.

## See Also

- [New Project](New-Project) -- the dialog, and **New Project Options**
- [What Start runs](../Debugging/Running#what-start-runs) -- the startup object, and what **Start** does without one
- [Samples](../../../Tutorials/Samples/) -- the list of the samples, with the folder of each in the repository
- [Add Ins](../AddIns/) -- the add-in samples, 10 to 16 and 24 to 27
