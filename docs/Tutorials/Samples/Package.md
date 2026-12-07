---
title: "Sample 7: Package"
parent: Samples
grand_parent: Tutorials
nav_order: 10
permalink: /Tutorials/Samples/Package
---

# Sample 7: Package
{: .no_toc }

**Package** is the smallest twinBASIC package: a class and a module, each with a `Show` method. A package is code that other projects reference and use, and it needs no registration. The sample shows what a package project contains, what the build makes of it, and what a project that references it sees.

![Sample 7 in the code editor: the HelloWorldClass class and the HelloWorldModule module that the package exports, each with a Show procedure.](Images/Sample_7.png){:width="382" height="334"}

The sample's folder in the repository is [Sample 7. Package](https://github.com/twinbasic/samples/tree/main/Sample%207.%20%20%20%20Package). To open it in the IDE, choose it in the **Samples** section of **New / Open Project**; [Samples](../../tB/IDE/Starting/Samples) describes the dialog. [Creating a TWINPACK Package](../../Features/Packages/Creating-TWINPACK) starts from this sample.

- TOC
{:toc}

## What it needs and how to run it

The sample is a package and not a program, so **Start** has nothing to run and ends with a compile error in the console. It needs nothing else: no Office, no runtime, no registration.

Build it with the **Build** button. The build writes a `.twinpack` file, and registers nothing; [What a build writes](../../tB/IDE/Building/Build-Output#what-each-project-type-produces) lists the file's place. Another project then imports the file, as [Importing a Package from a TWINPACK File](../../Features/Packages/Importing-TWINPACK) describes. The sample is a template: you rename it, change its code and publish the result.

## A package project

The project's settings, in **Project > Project Settings**, make it a package:

| Setting | In the sample | What it does |
|---|---|---|
| [*Build Type*](../../tB/IDE/Project-Settings#build-type) | **Package TWINPACK** | The build writes a package file, with the project's sources inside it. |
| [*Project Name*](../../tB/IDE/Project-Settings#project-name) | `ExamplePackage` | The package's *namespace*: the name that other projects write before the package's members. |
| [*Project Description*](../../tB/IDE/Project-Settings#project-description) | `ExamplePackage project` | The text that the **Library References** list shows. |
| [*Licence Type*](../../tB/IDE/Project-Settings#licence-type) | `MIT` | The licence shown beside the description. |
| *Version* | 1.0 | The package's version. [Creating a TWINPACK Package](../../Features/Packages/Creating-TWINPACK) describes its four parts. |

The project has two files besides its sources, `LICENCE.md` and `CHANGELOG.md`. Each holds a line of placeholder text, to replace before you publish. The [Package Publishing](../../tB/IDE/Building/Package-Publishing) panel shows the namespace, description, licence and version, and publishes the package to TWINSERV.

## The two kinds of component

The package has one class and one module. The class:

```tb inert=excerpt
[ClassId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA01")]
Class HelloWorldClass

    Public Sub Show()
        MsgBox "Hello world!"
    End Sub

End Class
```

And the module:

```tb inert=excerpt
Module HelloWorldModule

    Public Sub Show()
        MsgBox "Hello world!"
    End Sub

End Module
```

The two do the same thing and differ in how a program reaches them.

- **A [class](../../tB/Core/Class)** is a type. A program makes an object of it, and each object holds its own data. The program calls `Show` on the object.
- **A [module](../../tB/Core/Module)** is a set of procedures and variables with one copy for the whole program. A program calls `Show` through the module, and makes nothing.

Use a class when the package's users need several independent objects, and a module for functions that need none, such as a formatting function. A package is not limited to these two: it can also hold interfaces, enumerations and user-defined types.

## Using a package

A project that references the package writes the namespace first. The sample's own library symbol is its project name:

```tb inert=external
Public Sub TryExamplePackage()
    Dim greeter As New ExamplePackage.HelloWorldClass
    greeter.Show

    ExamplePackage.HelloWorldModule.Show
End Sub
```

The namespace is only needed where a name would otherwise be ambiguous, such as when the project has a `Show` of its own. [Library Symbols](../../Features/Packages/Library-Symbols) describes how a project renames the symbol of a library it references.

A member is part of the package's interface when it is [`Public`](../../tB/Core/Public). A [`Private`](../../tB/Core/Private) component stays inside the package; [Library Symbols](../../Features/Packages/Library-Symbols#exposing-a-librarys-private-symbols) says how a project may reach it all the same.

## What a real package changes

The sample is a skeleton, and a package of your own changes four things.

**The name.** `ExamplePackage` is the namespace in every project that uses the package, and the publishing confirmation shows it as the package namespace. Change the *Project Name* first. [Package Publishing](../../tB/IDE/Building/Package-Publishing) describes the checks that publishing makes.

**The identifiers.** The class's `[ClassId]` is the placeholder GUID that every sample uses. A CLSID identifies a class in COM, so give each class a GUID of its own.

**The user interface.** `Show` opens a message box. A package that does this decides for its users how and when they see a box, and a message box waits for a person, which a program with nobody at the screen, such as a service, does not have. Return the text and let the caller show it:

```tb check_build
[ClassId("6E1F3C52-8B0A-4E7D-9C41-2A5B7D90F3A8")]
Class Greeter

    Public Function Greeting(ByVal name As String) As String
        Return "Hello, " & name & "!"
    End Function

End Class
```

The caller then chooses what to do with the result:

```tb inert=external
Dim g As New ExamplePackage.Greeter
MsgBox g.Greeting("Ann")
```

**The text files.** Replace the two placeholders. A `PUBLIC` package shows its source to everyone who downloads it, so the licence file must match the *Licence Type* setting.

## Where to go next

- [Creating a TWINPACK Package](../../Features/Packages/Creating-TWINPACK) describes the two ways to finish a package: a `.twinpack` file, and publication on TWINSERV.
- [Importing a Package from a TWINPACK File](../../Features/Packages/Importing-TWINPACK), [Importing a Package from TWINSERV](../../Features/Packages/Importing-TWINSERV) and [Updating a Package](../../Features/Packages/Updating) describe the other side.
- [Package Publishing](../../tB/IDE/Building/Package-Publishing) describes the panel.
- [Sample 8: FilePropertyViewer](FilePropertyViewer) embeds a package, FileProps, in a program.
- [Linked Packages](../../Features/Packages/Linked) describes packages that several projects share.
- [Contributed Packages](../../tB/Packages/Contributed/) lists packages made this way by other people.
