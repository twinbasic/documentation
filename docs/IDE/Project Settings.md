---
title: Project Settings
parent: IDE
# nav_order: 1
permalink: /tB/IDE/Project-Settings
redirect_from:
  - /tB/IDE/Project/Settings
index:
  - project properties
---

# Project Settings

The Project Settings dialog, **Project → Project Settings...**, holds the settings of the open project. The rail at its left lists the groups of settings, each with the number of settings it holds, and the pane at its right shows the settings of the group chosen in the rail. **All**, the first item of the rail, shows every group under its title, in one list that scrolls. The sections below follow the dialog's groups, in the dialog's order.

Each setting is a row: its name at the left, with its description under it, and its control at the right. Each entry below restates the description:

![The Option Explicit On setting in the Project Settings dialog, set to Yes, with an arrow coming from the right that points at the description under its name](Images/project settings description text.png){:width="999" height="59"}

A setting that is **No** or **Yes** has three buttons: **No**, **Yes**, and **Default:** followed by the value used when the project does not set the setting, such as **Default: Yes**. The button chosen is filled blue. A drop-down list ends with an entry of the same kind, such as **Default: BALANCED**. Choosing the **Default:** button or entry removes the setting from the project's `Settings` file, and so does emptying a box. **No** and **Yes** write the value, even when it is the default. An empty box shows, in grey, **(unset)** or the value used when the box is empty. The parts of the version numbers have **▲** (**Increase**) and **▼** (**Decrease**) buttons beside their boxes. [**File → Export Project**](Projects/Saving-and-Exporting#export-project) writes the `Settings` file beside the project's `Sources` folder, and the entries below give the settings' keys in it.

Typing in the **(Filter)** box at the top of the rail shows only the settings whose key, name, description or values contain every word typed, in any order, from every group: `output path` finds [Build Output Path](#build-output-path), [ActiveX Fusion Host EXE - Output Path](#activex-fusion-host-exe-output-path) and [Trace Output](#trace-output). The rail then lists only the groups that hold a match, each with its number of matches. When nothing matches, the rail and the pane are empty. Clicking a group in the rail empties the filter box and shows **All**, not the group clicked. <kbd>Esc</kbd> in the filter box, or in a setting's text box, closes the dialog and drops every change, as **Cancel** does.

The foot of the dialog shows how many settings have changed, such as **2 changed**, then **Apply Changes**, which applies the changes and closes the dialog, and **Cancel**. [Apply Changes and closing the dialog](Projects/References-and-Packages#apply-changes-and-closing-the-dialog) describes them, and the question that the close button of the title bar asks.

{: .toc }

## General

### Project Name

The name that code uses for the project, as a namespace. When the build produces a type library, this is also the library's name. In the `Settings` file it is `project.name`.

### Project Description

The description of the type library, when the build produces one. It can include the variables `${Bitness}`, `${Architecture}`, `${VersionMajor}`, `${VersionMinor}`, `${VersionBuild}` and `${VersionRevision}`. In the `Settings` file it is `project.description`.

### Application Title

The title that [**MsgBox**](../Modules/Interaction/MsgBox) and [**InputBox**](../Modules/Interaction/InputBox) show when the call gives none, and the value that [**App.Title**](../Packages/AppGlobalClassObject/_App/Title) returns. When [Product Name](#product-name) is not set, the build also writes it into the file's version resource as the product name. In the `Settings` file it is `project.appTitle`.

### Application HelpFile

The help file of the program. [**App.HelpFile**](../Packages/AppGlobalClassObject/_App/HelpFile) returns it at run time, and forms use it for **F1** and *What's This* help. A new project does not set it. In the `Settings` file it is `project.appHelpFile`.

### Project ID

A GUID that identifies the project. The **↻** button beside it, with the tooltip **Generate a new GUID**, replaces it with a new GUID. In the `Settings` file it is `project.id`.

### Use Project ID for type library ID

When set to **Yes**, the type library that the build produces takes the [Project ID](#project-id) as its ID. When set to **No**, the build generates a unique ID for it. It is **No** by default. In the `Settings` file it is `project.useProjectIdForTypeLibraryId`.

## Library References
{: index_also="add [a] reference" }

The type libraries and packages that the compiler uses for this project. In the `Settings` file it is `project.references`.

To add a reference, tick it on the **Available COM References** tab, which lists the type libraries registered on the machine, or on the **Available Packages** tab. The **Enabled Libraries** tab lists the references the project uses, in priority order.

![The Project Settings dialog as Project, References opens it: the filter box holds project.references and the rail lists only Library References. The Enabled Libraries tab lists four ticked references in priority order, each with a drag handle, with Library Symbol and Version columns: the twinBASIC VBA and VBRUN compatibility packages, OLE Automation as stdole, and the IDE Extensibility package as tbIDE. The foot reads 1 changed, beside a greyed-out Apply Changes and Cancel.](Images/ProjectSettings_LibraryReferences.png){:width="1202" height="838"}

![The same dialog on its Available COM References tab. A search box at the top of the Name column sits above an alphabetical list of unticked type libraries registered on the machine --- on this machine ABBYY FineReader 16 SharePoint Integration Component, AccessibilityCplAdmin, Acrobat, Acrobat Access and so on --- against Library Symbol, Version and Publisher columns. Each library symbol reads ... until the IDE has read it.](Images/ProjectSettings_AvailableCOMReferences.png){:width="1202" height="838"}

See [Packages](../../Features/Packages/). [References and packages](Projects/References-and-Packages) describes the three lists, the questions the IDE asks, and closing the dialog.

![The Project Settings dialog open over the IDE, with red rings and numbers marking the route: 1 on the Project Explorer's Project Settings gear, 2 on Library References in the rail, 3 on the Available Packages tab. That tab lists the built-in packages with tick boxes and Embedded and Library Symbol columns.](../Features/Packages/Images/e749e10f-e361-4f15-a977-d756fcb3b5dd.png){:width="1272" height="597"}

## Build

### Build Type
{: index_also="standard exe; create an ActiveX DLL; create ActiveX DLL" }

The type of file the compiler creates: **Standard EXE**, **ActiveX DLL**, **ActiveX Control**, **Standard DLL**, **Package TWINPACK** or **TypeLibrary TLB**. **TypeLibrary TLB**, experimental since BETA 1018, builds a type library, a `.tlb` file, from the interfaces, coclasses, enumerations, types, modules and classes the project declares. [Project Types](../../Features/Project-Configuration/Project-Types) describes the Standard DLL, and code can test the setting with the [`TWINBASIC_BUILD_TYPE`](../../Reference/Compiler-Constants#twinbasic_build_type) compiler constant. In the `Settings` file it is `project.buildType`.

### Build Output Path

The full path of the file the compiler creates. Its description in the dialog lists these variables: `${SourcePath}`, the folder that holds the `.twinproj` file, `${AppData}`, the user's Roaming application data folder (see [The build output path](Building/Build-Output#the-build-output-path)), and `${ProjectName}`, `${ProjectID}` (see the [warning about it](Building/Build-Output#the-build-output-path)), `${FileExtension}`, `${Bitness}`, `${Architecture}`, `${VersionMajor}`, `${VersionMinor}`, `${VersionBuild}` and `${VersionRevision}`. `${Architecture}` is `win32` or `win64`, whichever the toolbar's [build configuration](Reference/Toolbar#build-configuration) box is set to, and `${Bitness}` is the matching `32` or `64`, so `${ProjectName}_${Bitness}.${FileExtension}` names `MathGreetLib_32.dll` or `MathGreetLib_64.dll`. The IDE add-in samples use one more that the description leaves out, `${IdePath}`, the folder the IDE is installed in: their `${IdePath}\addins\${Architecture}\${ProjectName}.${FileExtension}` builds straight into the IDE's own `addins` folder, which works until the IDE has loaded the add-in --- see [Rebuilding an addin the IDE has loaded](../Packages/tbIDE/#rebuilding-an-addin-the-ide-has-loaded).

Every project template sets it to `${SourcePath}\Build\${ProjectName}_${Architecture}.${FileExtension}`: a `Build` folder beside the `.twinproj` file, and a different file name for each architecture. A Standard DLL project named `MathGreetLib` builds `Build\MathGreetLib_win32.dll` or `Build\MathGreetLib_win64.dll`, and a `Declare` that calls it has to name that file --- see [Calling a Standard DLL from VBA or Excel](../../Features/Project-Configuration/Project-Types#calling-a-standard-dll-from-vba-or-excel). In the `Settings` file it is `project.buildPath`.

### Target OS Version

The version of Windows that the built file is marked for. The build writes it into the `MajorOperatingSystemVersion`, `MinorOperatingSystemVersion`, `MajorSubsystemVersion` and `MinorSubsystemVersion` fields of the file's PE optional header. The choices run from **[v5.0] Windows 2000** to **[v10.0] Windows 10 / Windows 11 / Windows Server 2016**, and the default is **[v5.1] Windows XP**. In the `Settings` file it is `project.targetOsVersion`.

### Large Address Aware (LAA)
{: .la-aware }

When set to **Yes**, a 32-bit EXE built from the project has the `LARGE ADDRESS AWARE` flag, which lets it use up to 4 GB of memory. When set to **No**, a 32-bit EXE is limited to 2 GB. It is **No** by default. The project's own code and every third-party DLL it uses must be compatible with the flag, so set it with care. A 64-bit build always has the flag. In the `Settings` file it is `project.largeAddressAware`.

### Data-Execution-Prevention Aware
{: #data-execution-prevention-aware-dep .dep-aware }

When set to **Yes**, the build marks the file as DEP-aware. On hardware that supports it, this protects the program against attacks that inject code while it runs. It is **No** by default. In the `Settings` file it is `project.depAware`.

### Codegen Model

The kind of code that the compiler generates for a built file, especially when it does not use [LLVM](../../LLVM/Getting-Started#llvm-in-twinbasic): **SMALL** makes the file as small as it can, whatever the speed; **FAST** generates larger code, aiming to run slightly faster; **BALANCED** is between the two. The default is **BALANCED**. Only the main project's setting counts: a package uses the setting of the project that references it. In the `Settings` file it is `project.codegenModel`.

### Is Console Application

When set to **Yes**, the built executable is marked as a console application rather than a GUI application. It is **No** by default; the **Standard EXE (Console App)** template sets it to **Yes**. In the `Settings` file it is `project.isConsoleApplication`. [Writing a command-line tool](../../Features/Project-Configuration/Project-Types#writing-a-command-line-tool-output-exit-code-and-arguments) shows how such a program writes its output and sets its exit code.

### Native Subsystem

When set to **Yes**, the build marks the file as a native-subsystem image (`IMAGE_SUBSYSTEM_NATIVE`), which suits a kernel-mode device driver. It is **No** by default. In the `Settings` file it is `project.isNativeSubsystem`.

### Override Entry Point

The name of a procedure to use as the entry point of the built file. That procedure then has to initialize everything itself, such as COM and OLE. It is mainly for native kernel-mode builds --- see [Native Subsystem](#native-subsystem). A new project does not set it. In the `Settings` file it is `project.overrideEntryPoint`.

### Terminal-Server Aware
{: #terminal-server-aware .ts-aware }

When set to **Yes**, the build marks the file as Terminal Server aware. The mark changes how some Windows API calls, such as `GetWindowsDirectory`, behave when the program runs on a Terminal Server. It is **No** by default. In the `Settings` file it is `project.terminalServerAware`.

### Build Stack Reserve Size

The size of the stack reserved for the program, in bytes, which the build writes into the PE header of the file. The default is 1 MB, 1048576 bytes. If procedures crash at run time with stack overflow errors, try a larger value. In the `Settings` file it is `project.buildStackReserveSize`.

### Strip PE File Relocation Symbols
{: #strip-pe-symbols }

Whether the build leaves the relocation data out of the file, which makes it smaller: **AUTO**, **YES** or **NO**. The default is **AUTO**, which strips the relocations from an EXE and keeps them in a DLL or OCX. **YES** is not usually right for a DLL: without its relocations, a DLL can fail to load when another DLL already uses its base address. In the `Settings` file it is `project.relocationSymbolsStripped`.

### Enable Address Space Layout Randomization (ASLR)
{: #enable-aslr }

When set to **Yes**, Windows loads the EXE or DLL at a random base address. It is **Yes** by default. It works only in a file that keeps its relocation data, so with [Strip PE File Relocation Symbols](#strip-pe-symbols) at its default it applies to a DLL and not to an EXE. In the `Settings` file it is `project.addressSpaceLayoutRandomization`.

### PE File Image Base Address (Win32)
{: #win32-base-address }

Overrides the image base address in the PE header of a Win32 EXE, DLL or OCX. The default is `&H400000`, for a DLL as well as for an EXE. In the `Settings` file it is `project.imageBaseAddress32`, as a decimal number.

### PE File Image Base Address (Win64)

Overrides the image base address in the PE header of a Win64 EXE, DLL or OCX. The default is `&H140000000`, for a DLL as well as for an EXE. In the `Settings` file it is `project.imageBaseAddress64`, as a decimal number.

### ActiveX Fusion Host EXE - Output Path
{: #activex-fusion-host-exe-output-path }

The full path of the host EXE that the compiler creates for [Fusion](../../Features/Fusion): the separate program that ActiveX controls run in. It can use the same variables as [Build Output Path](#build-output-path), except that `${Architecture}` is `win32host` or `win64host`. `${Bitness}` is `32` or `64`, as in *Build Output Path*. When it is not set, the compiler uses *Build Output Path* when it needs the file. A built program expects the host EXE in its own folder. For a host EXE kept anywhere else, the program has to set `App.FusionHostEXEPath` as it starts --- see [Runtime Behaviour and Deployment](../../Features/Fusion#runtime-behaviour-and-deployment). In the `Settings` file it is `project.fusionBuildPath`.

## Startup

### Startup Object
{: index="startup form; start up form" }

The form that the program shows when it starts, or **Sub Main**. When it is not set, the list shows **Default: Sub Main** for an EXE and **Default: (none)** for a DLL. [What Start runs](Debugging/Running#what-start-runs) says what **Start** does then. For a Standard EXE the list does not offer **(none)**, and for a Package TWINPACK or a TypeLibrary TLB it offers nothing else. In the `Settings` file it is `project.startupObject`.

### Icon Form
{: index="application icon; exe icon" }

The form whose icon becomes the program's icon. The list holds the project's forms, and the default is **(none)**. The build copies the form's icon into the file's icon resources, as entry `#1` of the `RT_GROUP_ICON` group, which is the icon Windows usually shows for the program. When no form is chosen, or the project has no forms, the program takes the first file, in alphabetical order, of the `ICON` folder under the project's Resources folder. When both are present, the form's icon takes precedence, as entry `#1`. See [How do I set my own icon for my program?](../../FAQ#app-icon). In the `Settings` file it is `project.iconForm`.

### Force Dpi Awareness At Startup
{: #dpi-awareness index="high DPI; DPI awareness" }

How the program sets its DPI awareness as it starts: **NONE**, **SYSTEM_DPI_AWARE** or **PER_MONITOR_DPI_AWARE**. The default is **PER_MONITOR_DPI_AWARE**. The last two make the program call the `SetProcessDpiAwareness` API, where Windows has it. **NONE** turns DPI awareness off; it is also the choice for a program that sets its DPI awareness itself, in a manifest. In the `Settings` file it is `project.forceDpiAwarenessAtStartup`.

## Compiler

### Conditional Compilation Args
{: index="conditional compilation arguments" }

Conditional compilation constants for the whole project, as `name=value` pairs separated by colons: `foo=42:bar=-42`. Each value must be between -32768 and 32767. These are the project-wide constants that [**#If**](../Core/Topic-Preprocessor) can test; **#Const** defines a constant for its own module only. A new project does not set it. In the `Settings` file it is `project.conditionalCompilationArguments`.

### Runtime Binding Of DLL Declares

When set to **Yes**, the project's [**Declare**](../Core/Declare) statements are resolved at run time. When set to **No**, they are added to the import address table (IAT) of the built file. It is **Yes** by default. A **Declare** that comes from a type library always goes into the import address table, whatever this setting says. In the `Settings` file it is `project.dllRuntimeBinding`.

### Option Explicit On

Whether [**Option Explicit**](../Core/Option) is on in a file that has no **Option Explicit** statement of its own. It is **Yes** by default. In the `Settings` file it is `project.optionExplicit`.

### Include Procedure Name Symbols In Built Executables
{: #include-procedure-name-symbols }

When set to **Yes**, the compiler includes the names of procedures in built EXEs and DLLs, and the call stack information read at run time uses them. When set to **No**, [**ErrorStackFrame**](../Packages/VBRUN/ErrorStackFrame/) gives `{unknown}` for those names in a built executable. It is **No** by default. The names make the file slightly larger and do not slow it down. In the `Settings` file it is `compiler.includeStackSymbols`.

### Sanitize Booleans

When set to **Yes**, the compiler makes sure that a **Boolean** value from an external source is exactly **True** (-1) or **False** (0), so that a value such as 1 cannot end up in a **Boolean**. It is **No** by default. It costs a little performance. In the `Settings` file it is `compiler.sanitizeBooleans`.

## Optimization

### Disable Overflow Checks

When set to **Yes**, the compiler leaves out every run-time check for integer overflow in arithmetic, which produces more efficient code. It is **No** by default. It is the same as [**IntegerOverflowChecks(False)**](../Core/Attributes#integeroverflowchecks) on every procedure in the project. [**IntegerOverflowChecks(True)**](../Core/Attributes#integeroverflowchecks) on a procedure, module or class turns the integer overflow checks back on there. Dividing the most negative **Integer**, **Long** or **LongLong** by -1 with [**\\**](../Core/IntegerDivide) or [**Mod**](../Core/Mod) raises error 6 whatever the setting. It affects the project only, not the packages it references. In the `Settings` file it is `compiler.disableOverflowChecks`.

### Disable Array Bounds Checks

When set to **Yes**, the compiler leaves out every run-time check of array bounds when array elements are read and written, which produces more efficient code. It is **No** by default. It is the same as [**ArrayBoundsChecks(False)**](../Core/Attributes#arrayboundschecks) on every procedure in the project. [**ArrayBoundsChecks(True)**](../Core/Attributes#arrayboundschecks) on a procedure, module or class turns the array bounds checks back on there. It affects the project only, not the packages it references. In the `Settings` file it is `compiler.disableArrayBoundsChecks`.

### Disable FPU Error Checks

When set to **Yes**, the compiler leaves out every run-time check for floating-point (FPU) errors in arithmetic, which produces more efficient code. It is **No** by default. It is the same as [**FloatingPointErrorChecks(False)**](../Core/Attributes#floatingpointerrorchecks) on every procedure in the project. [**FloatingPointErrorChecks(True)**](../Core/Attributes#floatingpointerrorchecks) on a procedure, module or class turns the floating-point error checks back on there. It affects the project only, not the packages it references. In the `Settings` file it is `compiler.disableFPUErrorChecks`.

### Constant Function Folding

Experimental. When set to **Yes**, the compiler replaces some function calls with their results as it compiles, where the result is fully known at compile time. It affects only calls to the VBA standard library, and calls to standard-module functions marked with the [**ConstantFoldable**](../Core/Attributes#constantfoldable) attribute. It is **No** by default. In the `Settings` file it is `optimizer.constantFunctionFolding`.

### Compiler Options (BUILD)

Turns on [LLVM compilation](../../LLVM/Getting-Started#llvm-in-twinbasic) and its optimizations for the executable a build produces. The dialog shows a column of tick boxes, **Enable LLVM Compilation**, two for optimization and one for each CPU feature, and none is ticked by default.

### Compiler Options (DEBUG)

Turns on [LLVM compilation](../../LLVM/Getting-Started#llvm-in-twinbasic) and its optimizations when the project runs in the IDE. This is not recommended: the IDE cannot debug code compiled with LLVM. It has the same tick boxes as *Compiler Options (BUILD)*.

## Debugger

### Runtime Command Line Args

The text that [**Command$**](../Modules/Interaction/Command) returns while the project runs in a debug session in the IDE. A new project does not set it. In the `Settings` file it is `debugger.runtimeCommandLineArguments`.

### Immediate Memory Invalidation

When set to **Yes**, the memory of a **String**, **Variant** or array is overwritten with garbage as soon as the value is released. The operating system does not usually clear freed memory until it is used again, so code that reads through a stale pointer to a released value usually still finds the old contents, and the bug shows only now and then. With this setting on, the stale pointer finds garbage, which makes the bug easier to detect. It is **No** by default, and it slows debugging slightly. In the `Settings` file it is `debugger.immediateMemoryInvalidation`.

### Break On All Errors

When set to **Yes**, a run-time error stops the program at the failing line even while an `On Error Resume Next` or `On Error GoTo` statement is in effect, with the same error panel as an error that nothing handles. It is **No** by default, and then the handler gets the error. It applies to errors raised in the project's own code only, and the dialog shows it as **Break On All Errors (this project)**. **Debug → Debugger Options → Break On All Errors (this project)** turns the same setting on and off. In the `Settings` file it is `debugger.breakOnAllErrors`.

[When a run-time error stops the program](Debugging/Breakpoints-and-Stepping#when-a-run-time-error-stops-the-program) describes the panel. [Break On All Errors and Debuggable](Debugging/Breakpoints-and-Stepping#break-on-all-errors-and-debuggable) says what **Ignore (Resume Next)** does when this setting is on.

### Break On All Errors (packages)

When set to **Yes**, the setting above applies to errors raised in the code of the packages that the project references as well. It is **No** by default. **Debug → Debugger Options → Break On All Errors (inside packages)** turns the same setting on and off. In the `Settings` file it is `debugger.breakOnAllErrorsInPackages`.

### Debuggable

When set to **Yes**, breakpoints can be set in the project's procedures, and stepping into them works as usual. It is **Yes** by default. **No** is mainly useful in a package, to keep the projects that use the package from stepping into its code. The [**Debuggable**](../Core/Attributes#debuggable) attribute changes it for a module, a class or a procedure. In the `Settings` file it is `project.debuggable`.

## Runtime

### COM Initialization

How a built EXE initializes COM and OLE, which sets its threading model: **OleInitialize STA (Single Threaded Apartment)**, **MTA (CoInitializeEx - Multi Threaded Apartment)** or **STA (CoInitialize - Single Threaded Apartment)**. The default is **OleInitialize STA (Single Threaded Apartment)**, which matches VB6. It has no effect on a DLL build. In the `Settings` file it is `project.comInitialization`.

### Runtime Windows Codepage

The Windows code page that [**Chr**](../Modules/Strings/Chr), **Chr$**, [**String**](../Modules/Strings/String), **String$**, [**StrConv**](../Modules/Strings/StrConv) and [**Asc**](../Modules/Strings/Asc) use at run time. The choices are the system code page at compile time, the system code page at run time, fourteen code pages named by number, from **CODEPAGE 1252 - WESTERN EUROPEAN (Latin-1)** to **CODEPAGE 949 - KOREAN (KS C 5601)**, and **OTHER**. The default is **SYSTEM CODEPAGE [AT COMPILE TIME]**. In the `Settings` file it is `project.ansiCodePageRuntime`.

### Use Unicode Standard Library

When set to **Yes**, the compiler uses the Unicode versions of Windows API calls wherever it can: [**MsgBox**](../Modules/Interaction/MsgBox) calls `MessageBoxW` rather than `MessageBoxA`, for example. It is **Yes** by default. In the `Settings` file it is `runtime.useUnicodeStandardLibrary`.

### Unicode Control Notifications

When set to **Yes**, twinBASIC container windows --- forms, UserControls, PictureBoxes and Frames --- answer the `WM_NOTIFYFORMAT` message from third-party controls and Common Controls by saying that they support Unicode. It is **Yes** by default. A project that does not subclass its windows to handle `WM_NOTIFY` messages itself does not usually need to change it. In the `Settings` file it is `runtime.useUnicodeCommonControlNotifications`.

## Version Info

### VERSION Resource

The version number of the build, and the text that the build writes into the file's version resource (`VERSIONINFO`).

![The Project Settings dialog on its Version Info group, for a project whose version resource is filled in: Major 2, Minor 4, Build 17 and Revision 0, each in a box with up and down buttons; Product Name Stock Counter; Company Name Example Software; File Description Counts the stock of a small shop; Legal Copyright Copyright 2026 Example Software; Legal Trademarks unset, its box reading (unset) in grey; Comments Built with twinBASIC; and Auto-Increment at Default: None. Each setting's description is under its name.](Images/ProjectSettings_VersionInfo.png){:width="1202" height="738"}

#### Major/Minor/Build/Revision

The four parts of the version number: *Major*, *Minor*, *Build* and *Revision*. The build writes them into the file's version resource, and [**App.Major**](../Packages/AppGlobalClassObject/_App/Major), [**App.Minor**](../Packages/AppGlobalClassObject/_App/Minor), [**App.Build**](../Packages/AppGlobalClassObject/_App/Build) and [**App.Revision**](../Packages/AppGlobalClassObject/_App/Revision) return them. When they are not set, the version is 1.0.0.0. In the `Settings` file they are `project.versionMajor`, `project.versionMinor`, `project.versionBuild` and `project.versionRevision`.

#### Product Name

The `ProductName` text that the build writes into the file's version resource. When it is not set, the build writes the [Application Title](#application-title) there instead. At run time, [**App.ProductName**](../Packages/AppGlobalClassObject/_App/ProductName) returns the product name. In the `Settings` file it is `project.versionProductName`.

#### Company Name

The `CompanyName` text that the build writes into the file's version resource. [**App.CompanyName**](../Packages/AppGlobalClassObject/_App/CompanyName) returns it at run time. A new project does not set it. In the `Settings` file it is `project.versionCompanyName`.

#### File Description

The `FileDescription` text that the build writes into the file's version resource. [**App.FileDescription**](../Packages/AppGlobalClassObject/_App/FileDescription) returns it at run time. A new project does not set it. In the `Settings` file it is `project.versionFileDescription`.

#### Legal Copyright

The `LegalCopyright` text that the build writes into the file's version resource. [**App.LegalCopyright**](../Packages/AppGlobalClassObject/_App/LegalCopyright) returns it at run time. A new project does not set it. In the `Settings` file it is `project.versionLegalCopyright`.

#### Legal Trademarks

The `LegalTrademarks` text that the build writes into the file's version resource. [**App.LegalTrademarks**](../Packages/AppGlobalClassObject/_App/LegalTrademarks) returns it at run time. A new project does not set it. In the `Settings` file it is `project.versionLegalTrademarks`.

#### Comments

The `Comments` text that the build writes into the file's version resource. [**App.Comments**](../Packages/AppGlobalClassObject/_App/Comments) returns it at run time. A new project does not set it. In the `Settings` file it is `project.versionComments`.

#### Auto-Increment

The part of the version number that goes up by 1 after each successful build: **None**, **Revision**, **Build**, **Minor** or **Major**. It is **None** by default. VB6 always increases *Revision*. In the `Settings` file it is `project.versionAutoIncrement`.

### Type Library Version

The version of the type library that the build generates for the project: the dialog's **TypeLib Version Major**, **TypeLib Version Minor** and **TypeLib Version Auto-Increment**.

#### Major/Minor
{: #typelib-major-minor}

The major and minor version numbers of the type library. When one of them is -1, the build uses the matching part of the [version number](#majorminorbuildrevision) instead. When they are not set, the type library's version is 1.0. In the `Settings` file they are `project.typeLibVersionMajor` and `project.typeLibVersionMinor`.

#### Auto-Increment
{: #typelib-auto-increment}

The part of the type library's version that goes up by 1 after each successful build: **None**, **Major** or **Minor**. It is **None** by default. In the `Settings` file it is `project.typeLibVersionAutoIncrement`.

## Export

> [!WARNING]
> **File → Export Project** deletes everything in its target folder before it writes, without asking. Read [Export Project](Projects/Saving-and-Exporting#export-project) before setting these.

### Export Path

The folder **File → Export Project** writes to. When it is set, the command exports there straight away instead of asking for a folder, and empties the folder first. In the `Settings` file it is `project.exportPath`.

The path can use these variables: `${SourcePath}`, the folder that holds the `.twinproj` file, `${AppData}`, and `${ProjectName}`, `${ProjectFileName}`, `${ProjectID}`, `${FileExtension}`, `${VersionMajor}`, `${VersionMinor}`, `${VersionBuild}` and `${VersionRevision}`. The dialog refuses `${SourcePath}` on its own, because the export would delete the project file, but it accepts the same folder written out in full.

Every project template sets `"project.exportPathIsV2": true` in the `Settings` file. In a project without it, the export goes into a subfolder named after the project, inside *Export Path*.

### Export After Save

When set to **Yes**, every save of the project also runs **Export Project** into *Export Path*. So every save empties that folder again, even a save with nothing changed. It is **No** by default. In the `Settings` file it is `project.exportAfterSave`.

### Export Verbose

When set to **Yes**, **Export Project** writes a line to the [Debug Console](Debugging/Debug-Console) for each file and folder it deletes, `[EXPORT]  DELETED: …`, and for each file it writes, `[EXPORT]  DONE: …`. When set to **No**, the console shows only the line that starts the export, the `[EXPORT] COMPLETED` line that ends it, and any failure. It is **No** by default. In the `Settings` file it is `project.exportVerbose`.

## Tracing

### Trace Flags

What the trace logger records, together with [Trace Output](#trace-output). [The trace logger](Debugging/Debug-Console#the-trace-logger) describes the logger. The dialog shows a column of tick boxes, one for each flag, and no box is ticked by default:

- **Trace Procedure Entry and Exit points**
- **Trace Procedure Arguments** -- needs *Trace Procedure Entry and Exit points* as well
- **Trace IDispatch::QueryInterface calls**
- **Trace IDispatch::GetIDsOfNames calls**
- **Trace IDispatch::Invoke calls**
- **Trace Window (HWND) Messages**
- **Trace Debug.TracePrint output** -- what [**Debug.TracePrint**](../Modules/Debug#traceprint) writes
- **Buffered Trace Log File Writing** -- not for tracing a hard crash
- **Trace IClassFactory::CreateInstance/Lic calls** -- `IClassFactory::CreateInstance` and `IClassFactory2::CreateInstanceLic` calls for exposed COM classes
- **Trace DllGetClassObject calls** -- COM and ActiveX creation of the project's exposed classes
- **Trace RaiseEvent calls and arguments**

In the `Settings` file it is `compiler.traceFlags`.

### Trace Output

Where the trace log goes: the full path of the log file. A new project does not set it. The path can use these placeholders:

- `${SESSIONID}` -- a GUID that is unique to each session and each thread
- `${DATE}` -- the date, as `YYYYMMDD`
- `${TIME}` -- the time, as `HHNNSS`
- `${DEBUG}` -- sends the log to the IDE's [DEBUG CONSOLE](Debugging/Debug-Console) only

In the `Settings` file it is `compiler.traceOutput`.

> [!IMPORTANT]
> A path to a file must include `${SESSIONID}`, so that each thread can create a log of its own.

## Registration

### Register DLLs to HKLM

For an **ActiveX DLL** or **ActiveX Control** build. When set to **Yes**, the DLL's `DllRegisterServer` and `DllUnregisterServer` register it under `HKEY_LOCAL_MACHINE` instead of `HKEY_CURRENT_USER`, as VB6 DLLs do. It is **No** by default. In the `Settings` file it is `project.dllRegisterLocalMachine`.

> [!IMPORTANT]
> Registering under `HKEY_LOCAL_MACHINE` needs administrator rights, so with this setting at **Yes**, the IDE usually has to be started with **Run as administrator**. An IDE that is not elevated shows a [warning box](Building/ActiveX-Registration#the-warning-at-the-machine-wide-registry) when it opens such a project.

### Register DLL after build

For an **ActiveX DLL** or **ActiveX Control** build. When set to **Yes**, the compiler registers the DLL as soon as the build finishes. It is **Yes** by default. **No** leaves the registration to the developer. In the `Settings` file it is `project.dllRegisterAfterBuild`.

## Feature Flags

Project features that can be turned off, to make the built file smaller. The dialog shows them as two settings, **Feature Flags** and **Feature Flags - continued**, each a column of tick boxes with one box for each feature, and every box but **Runtime SVG support** is ticked by default.

**Feature Flags** has these: PictureBox Control, Label Control, TextBox Control, Frame Control, Multiframe Control (which needs Frame Control as well), CommandButton Control, Checkbox Control, OptionButton Control, ComboBox Control, ListBox Control, HScrollBar Control, VScrollBar Control, Timer Control, DriveListBox Control, DirListBox Control, FileListBox Control, Line Control, Shape Control, Image Control, CheckMark Control, QRCode Control, Data Control (which needs Data Bindings as well), Data Bindings (all controls), OLE Control, MDI Forms support, PropertyPages support, Reports support, Menus support, OLE Drag-Drop support, Printers support, Help CHM support for controls, and ActiveX and UserControls.

**Feature Flags - continued** has these: Manual drawing on container controls, DTPicker Control, ImageList Control, ListView Control, MonthView Control, ProgressBar Control, Slider Control, TreeView Control, UpDown Control, Compress Runtime Class Dispatch Info, Compress Runtime Error Tables, Compress Misc Data, Buttons support Graphical style, Runtime PNG support (via Global.LoadPicture), and Runtime SVG support (via Global.LoadPicture).

**Runtime SVG support** is the one feature that a project has to turn on. With it, [**Global.LoadPicture**](../Packages/VB/Global/#loadpicture) draws an SVG, and an [**Image**](../Packages/VB/Image/#an-svg-picture) control takes one as its picture. It adds about 800 KB to the built file. The **SVG picture support** row of [New Project Options](Starting/New-Project#new-project-options) turns it on for a new project. The form designer also offers to turn it on, in a box with the buttons **ENABLE IT NOW** and **OK**, when an `.svg` file is chosen for a picture property in a project that has it off.

In the `Settings` file they are `project.featureFlagsUI` and `project.featureFlagsUI2`.

## Compiler Warnings

How the compiler reports each of its warnings in this project. The dialog lists every warning by its code and message, under a box, **Filter warnings...**, that filters the list by code or by text. Each warning has a drop-down list in front of it, which sets it to **WARNING**, **HINT**, **INFO**, **IGNORE** or **ERROR**. In a new project, TB0015 and TB0030 are at **HINT**; TB0018 to TB0021, TB0024, TB0025 and TB0029 are at **IGNORE**; and every other warning is at **WARNING**.

The [**IgnoreWarnings**](../Core/Attributes#ignorewarnings), [**EnforceWarnings**](../Core/Attributes#enforcewarnings) and [**EnforceErrors**](../Core/Attributes#enforceerrors) attributes override these settings in a class, a module or a procedure. [Compiler Warnings](../../Features/Compiler-IDE/Compiler-Warnings) describes each warning. In the `Settings` file the setting is `project.warnings`, which holds a list of codes for each level: `errors`, `hints`, `ignored`, `info` and `warnings`.

## IDE Environment

### Auto Prettify Source Code

When set to **Yes**, the editor corrects the capitalization of words, and corrects spacing to the usual VBE layout. A correction to the line you are typing in appears when the caret moves to another line. [Auto Prettify](Code/Editor#auto-prettify) describes the rule. It is **Yes** by default. In the `Settings` file it is `project.autoPrettify`.

### CodeLens - Show Run Procedure
{: #show-run-procedure }

When set to **Yes**, the editor shows **▶ run** and the procedure's name in the CodeLens above each procedure in a standard module that takes no arguments. [CodeLens](Code/IntelliSense#codelens) describes running a procedure that way. It is **Yes** by default. In the `Settings` file it is `project.codeLensRunProcedure`.

## Package Publishing

### Licence Type

For a package published to the package database: its licence, shown to the people who use the package. A new project does not set it. [Creating a TWINPACK Package](../../Features/Packages/Creating-TWINPACK) describes the settings of a package. In the `Settings` file it is `project.licence`.

### Package Visibility

For a package published to the package database: **PUBLIC** makes it available to everyone, and **PRIVATE** only to its publisher. It is **PRIVATE** by default. In the `Settings` file it is `project.packageVisibility`.
