---
title: "Sample 1: HelloWorld"
parent: Samples
grand_parent: Tutorials
nav_order: 2
permalink: /Tutorials/Samples/HelloWorld
---

# Sample 1: HelloWorld
{: .no_toc }

HelloWorld is the smallest program in the IDE's samples: one module with one procedure, `Main`, that shows a message box. It has no form and no control. It shows what a Standard EXE needs to run: a startup procedure, in a module, that the project's settings name.

![A message box titled "HelloWorld project" that says "Hello world!", with an OK button.](Images/Sample_1.png){:width="146" height="128"}

The sample is in [the samples repository](https://github.com/twinbasic/samples/tree/main/Sample%201.%20%20%20%20HelloWorld). To open it in the IDE, choose **New / Open Project**, then the **Samples** section, and open the card **HelloWorld**; [Samples](../../tB/IDE/Starting/Samples) describes how a sample opens. The [Hello World tutorial](../Hello-World) goes further: it builds a form with a button, from a new project. As a next step, [Sample 2](GetIPAddresses) calls the Windows API.

- TOC
{:toc}

## What you need and how to run it

Nothing beyond the IDE. Press **Start** (<kbd>F5</kbd>). The program runs inside the IDE, and a message box with the text `Hello world!` opens. Close it with **OK**, and the run ends. The console shows `Executing 'Main'...` first, and the time the run took last. [What Start runs](../../tB/IDE/Debugging/Running#what-start-runs) explains what the console shows.

To make a program of its own, use **File → Build**. The build writes an EXE named after the project and the target, such as `HelloWorldProject_win32.exe`, to a `Build` folder beside the project's file. The project must be saved first, because the sample in memory has no folder; the first save asks for a file name. [Build and Clean](../../tB/IDE/Building/Build-and-Clean) describes the command, and [Build Output](../../tB/IDE/Building/Build-Output) says where the file goes.

## A module with a Main

The whole source is a module:

```tb check_build
Module ModHelloWorld

    Public Sub Main()

        MsgBox "Hello world!"

    End Sub

End Module
```

A [**Module**](../../tB/Core/Module) holds procedures and variables that are not part of any object. Code in a module is called by name, with no object in front of it. The module's name, `ModHelloWorld`, does not matter to the program, and the file's name, `HelloWorld.twin`, does not either: a file may hold one module or several, and a module may be called anything.

**Main** is a [**Sub**](../../tB/Core/Sub): a procedure that does something and returns no value. It is **Public**, so other modules can call it too. **Public** is the default, so it could be left out.

## How the project finds Main

The program does not run a procedure because its name is `Main`. The project's **Startup Object** setting says what runs first, and for this project it reads **Sub Main**. The setting is `project.startupObject` in the project's `Settings` file, and the IDE's [Project Settings](../../tB/IDE/Project-Settings#startup-object) page shows it. For an EXE project the setting reads **Sub Main** when nothing else is chosen.

A project of this kind with no procedure called `Main` fails to compile when it starts, because the startup object has nothing to run. The other choice is a form: the program then shows that form, and runs until every form has closed. The [Forms tutorial](../Forms) builds one.

The comment at the top of the sample's file says the same thing in its own words. A Standard EXE has no `Main` of its own, so one is needed.

## Showing the message box

[**MsgBox**](../../tB/Modules/Interaction/MsgBox) shows a text in a window of its own and waits for the user to click a button. With one argument it shows the text with an **OK** button, and the title is the application's name. The program stops at that line until the box closes, and then `Main` ends, and the program with it.

The sample calls **MsgBox** as a statement, with no parentheses and no use of its result. That is right when the box only informs. **MsgBox** also returns a value that says which button the user clicked, and a call that uses the value needs parentheses:

```tb check_build
Public Sub Main()
    If MsgBox("Say hello again?", vbYesNo + vbQuestion, "Hello") = vbYes Then
        MsgBox "Hello again!"
    End If
End Sub
```

Here the second argument chooses the buttons and the icon, and the third is the title. The call's result is compared with **vbYes**.

## Where to go next

- [Hello World](../Hello-World) -- the same first program with a form and a button.
- [Project Settings](../../tB/IDE/Project-Settings) -- the startup object and the project's other settings.
- [Running a project](../../tB/IDE/Debugging/Running) -- **Start**, **Break**, **End** and what each shows in the console.
- [Calling the Windows API](../Windows-API) -- the next step for a program with a `Main`.
