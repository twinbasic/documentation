---
title: App
parent: VB Package
permalink: /tB/Packages/VB/App/
has_toc: false
---

# App class
{: .no_toc }

The **App** class wraps the running application's identity and version metadata, plus a small amount of process-level state (the module handle, the main thread ID, whether the process is running inside the twinBASIC IDE or with elevated privileges, …). It is a singleton --- there is exactly one **App** instance per process, owned by the runtime and exposed through the global **App** property of the [**Global**](../Global/) object. Code reaches it without qualification:

```tb check_build
Debug.Print "Running from " & App.Path
Debug.Print "Version " & App.Major & "." & App.Minor & "." & App.Build & "." & App.Revision

If App.PrevInstance Then
    MsgBox "Another instance is already running.", vbExclamation
    End
End If

App.HelpFile = App.Path & "\help.chm"
```

Most properties are read-only and are populated from the project settings (compiled into the executable's Win32 `VERSIONINFO` resource) at build time. The few read/write properties --- [**Title**](#title) and [**HelpFile**](#helpfile) --- let code change a small amount of run-time state that other parts of the runtime (notably the form caption defaults and the **F1** help dispatcher) consult.

* TOC
{:toc}

## Singleton and access

**App** is not creatable: there is no `New App`, because its coclass is marked `[COMCreatable(False)]`. The runtime exposes the singleton through the [**App**](../Global/#app) property on the [**Global**](../Global/) app-object, which is itself accessible without qualification. References returned by **App** are cached and stable for the lifetime of the process.

## File and module location

[**Path**](#path) and [**ModulePath**](#modulepath) describe where the executable lives:

- [**Path**](#path) returns the folder containing the EXE, with no trailing backslash (e.g. `"C:\Program Files\MyApp"`).
- [**ModulePath**](#modulepath) returns the full path to the EXE itself (e.g. `"C:\Program Files\MyApp\MyApp.exe"`).
- [**EXEName**](#exename) returns the EXE's base name without the extension (e.g. `"MyApp"`).

When the project is running inside the twinBASIC IDE --- `App.IsInIDE` is **True** --- [**Path**](#path) is the folder of the *project file* rather than of a compiled EXE, so it remains useful as a "where the application is" anchor for opening relative resources at design time. In the IDE, [**ModulePath**](#modulepath) is the path of the IDE's own twinBASIC runtime DLL, and [**EXEName**](#exename) is the project's name.

[**LastBuildPath**](#lastbuildpath) is a twinBASIC-specific extension that records the path the most recent IDE build wrote its EXE to --- useful for build scripts that need to chain steps after an IDE build. In a compiled EXE it is an empty string.

## Version metadata

The version-info properties read straight from the EXE's `VERSIONINFO` resource:

- [**Major**](#major), [**Minor**](#minor), [**Build**](#build), and [**Revision**](#revision) -- the four parts of the four-part version number set in the project's *Make* tab.
- [**Comments**](#comments), [**CompanyName**](#companyname), [**FileDescription**](#filedescription), [**LegalCopyright**](#legalcopyright), [**LegalTrademarks**](#legaltrademarks), and [**ProductName**](#productname) -- the standard text fields of the same resource.
- [**Title**](#title) -- the friendly application title shown in tasklist and message-box defaults; readable and writable.

[**hInstance**](#hinstance) and [**ThreadID**](#threadid) expose the underlying Win32 module handle and the ID of the application's main thread --- useful for interop with Windows API functions that need either.

## Logging

[**StartLogging**](#startlogging) opens a log, and [**LogEvent**](#logevent) writes one entry to it. [**LogMode**](#logmode) and [**LogPath**](#logpath) report what **StartLogging** set up. Since BETA 1063 they write a log file, or entries in the Windows event log, in VB6's format:

```tb check_build
App.StartLogging App.Path & "\MyApp.log", vbLogToFile
App.LogEvent "Application started.", vbLogEventTypeInformation
App.LogEvent "Disk almost full.", vbLogEventTypeWarning
```

Each entry is one line of the log file: the event type, the word `Application`, the log file's path, the thread ID and the text, in the same layout as VB6's:

```text
Information Application C:\MyApp\MyApp.log: Thread ID: 8016 ,Logged: Application started.
Warning     Application C:\MyApp\MyApp.log: Thread ID: 8016 ,Logged: Disk almost full.
```

With **vbLogToNT**, each entry goes to the Windows Application event log instead, as an Information, Warning or Error event, with the text `Application <name>: Thread ID: <n> ,Logged: <text>`. Its source is [**LogEventSource**](#logeventsource), `TBRuntime` by default; VB6's is always `VBRuntime`. A compiled program that calls **LogEvent** before any **StartLogging** writes to the event log too, and so does **vbLogAuto**. **vbLogOff** does not stop that: after `App.StartLogging "", vbLogOff`, **LogMode** reads **vbLogOff** and **LogEvent** still writes to the event log. VB6 does all of this the same way.

- **A later call keeps the first file**, as in VB6, when it changes only VB6's modes: it changes [**LogMode**](#logmode), but entries still go to the first file, and [**LogPath**](#logpath) still names it. A later call with **vbLogOverwrite** empties that first file.
- **In the IDE, logging is off by default**: **StartLogging** has no effect and **LogEvent** writes nothing. Add **vbLogInIDE** to the modes to log in the IDE too.
- **The file is ANSI by default**, as in VB6: a character outside the code page is written as its nearest match (`Ω` as `O`). Add **vbLogUtf8** for UTF-8, or **vbLogUtf16** for UTF-16 with a byte-order mark.

**vbLogInIDE**, **vbLogUtf8** and **vbLogUtf16** are twinBASIC's own: see [**LogModeConstants**](../../VBRUN/Constants/LogModeConstants).

> [!NOTE]
> Logging works only through this package's **App**. In a project that does not reference the VB package, **App** is the [**AppGlobalClassObject**](../../AppGlobalClassObject/_App/) package's, whose logging members are not implemented.

## Properties

### Build
{: .no_toc }

The **Build** component of the application's four-part version number, as set on the project's *Make* tab. **Integer**, read-only.

### Comments
{: .no_toc }

The free-form **Comments** field of the application's `VERSIONINFO` resource. **String**, read-only.

### CompanyName
{: .no_toc }

The **CompanyName** field of the application's `VERSIONINFO` resource. **String**, read-only.

### EXEName
{: .no_toc }

The base name of the executable --- the file name minus its `.exe` extension and any directory component. **String**, read-only. When running inside the IDE, this is the project's [Project Name](../../../IDE/Project-Settings#project-name) setting, not the name of the file a build writes: the default [Build Output Path](../../../IDE/Project-Settings#build-output-path) adds `_win32` or `_win64` to the file's name, so a compiled EXE's **EXEName** ends with that suffix.

### FileDescription
{: .no_toc }

The **FileDescription** field of the application's `VERSIONINFO` resource. **String**, read-only.

### FusionHostEXEPath
{: .no_toc }

The path of the Fusion host executable. **String**, readable and writable. The runtime holds the value: both reading and assigning the property call into it. twinBASIC-specific --- VB6 had no equivalent.

### HelpFile
{: .no_toc }

The full path to the application's help file (`.hlp` or `.chm`). **String**, readable and writable. The runtime consults this property when a control's [**HelpContextID**](../CheckBox/#helpcontextid) is non-zero and the user presses **F1**, and when application code calls `MsgBox` with a help-file argument.

### hInstance
{: .no_toc }

The Win32 module handle (`HINSTANCE`) for the executable. **LongPtr**, read-only. Useful when calling Windows API functions that load resources or create windows on the application's behalf.

### IsElevated
{: .no_toc }

**True** if the process is running with administrative privileges (a "Run as administrator" elevation token), **False** otherwise. **Boolean**, read-only.

### IsInIDE
{: .no_toc }

**True** if the running process is the twinBASIC IDE host rather than a stand-alone compiled executable. **Boolean**, read-only. Useful for code paths that should only run at design time, or for diagnostic logging that should be suppressed in shipping builds.

### LastBuildPath
{: .no_toc }

The full path that the IDE wrote the most recent build to. **String**, read-only. Empty when the IDE has not yet produced a build during the current session, and in a compiled EXE. twinBASIC-specific --- VB6 had no equivalent.

### LegalCopyright
{: .no_toc }

The **LegalCopyright** field of the application's `VERSIONINFO` resource. **String**, read-only.

### LegalTrademarks
{: .no_toc }

The **LegalTrademarks** field of the application's `VERSIONINFO` resource. **String**, read-only.

### LogMode
{: .no_toc }

The logging modes set by the last call to [**StartLogging**](#startlogging), as a [**LogModeConstants**](../../VBRUN/Constants/LogModeConstants) value that combines its flags. Read-only. After **vbLogAuto**, it is **vbLogToNT**. In a compiled program it leaves out **vbLogInIDE**: after `App.StartLogging Target, vbLogToFile Or vbLogInIDE`, it is **vbLogToFile**.

### LogEventSource
{: .no_toc }

The event source of the application's entries in the Windows event log. **String**, readable and writable. Empty until code assigns one, and the entries' source is then `TBRuntime`. Assign it before the first entry is written: the first [**LogEvent**](#logevent) fixes the source for the rest of the run, and a later assignment changes only the property's value. twinBASIC-specific --- VB6 always uses `VBRuntime`.

### LogPath
{: .no_toc }

The path of the log file that [**StartLogging**](#startlogging) opened. **String**, read-only. Empty before **StartLogging** opens a file, and in the IDE unless **StartLogging** was given **vbLogInIDE**.

### Major
{: .no_toc }

The **Major** component of the application's four-part version number. **Integer**, read-only.

### Minor
{: .no_toc }

The **Minor** component of the application's four-part version number. **Integer**, read-only.

### ModulePath
{: .no_toc }

The full path to the executable file. **String**, read-only. This is what `GetModuleFileName(App.hInstance, …)` would return. When running inside the IDE, it is the path of the IDE's twinBASIC runtime DLL, `twinBASIC_win32.dll` or `twinBASIC_win64.dll` in its `bin` folder.

### NonModalAllowed
{: .no_toc }

> [!NOTE]
> Reserved for compatibility with VB6; not currently implemented in twinBASIC.

### OleRequestPendingMsgText
{: .no_toc }

> [!NOTE]
> Reserved for compatibility with VB6; not currently implemented in twinBASIC.

### OleRequestPendingMsgTitle
{: .no_toc }

> [!NOTE]
> Reserved for compatibility with VB6; not currently implemented in twinBASIC.

### OleRequestPendingTimeout
{: .no_toc }

> [!NOTE]
> Reserved for compatibility with VB6; not currently implemented in twinBASIC.

### OleServerBusyMsgText
{: .no_toc }

> [!NOTE]
> Reserved for compatibility with VB6; not currently implemented in twinBASIC.

### OleServerBusyMsgTitle
{: .no_toc }

> [!NOTE]
> Reserved for compatibility with VB6; not currently implemented in twinBASIC.

### OleServerBusyRaiseError
{: .no_toc }

> [!NOTE]
> Reserved for compatibility with VB6; not currently implemented in twinBASIC.

### OleServerBusyTimeout
{: .no_toc }

> [!NOTE]
> Reserved for compatibility with VB6; not currently implemented in twinBASIC.

### Path
{: .no_toc }

The folder containing the executable, with no trailing backslash. **String**, read-only. When running inside the IDE, this is the folder containing the project file rather than the IDE host's folder, so code that opens files relative to the application location works identically at design time and at run time.

### PrevInstance
{: .no_toc }

**True** if another instance of the application is already running, **False** otherwise. **Boolean**, read-only. Typically tested at startup so the second instance can bring the first to the foreground or exit gracefully.

### ProductName
{: .no_toc }

The **ProductName** field of the application's `VERSIONINFO` resource. **String**, read-only.

### RetainedProject
{: .no_toc }

> [!NOTE]
> Reserved for compatibility with VB6; not currently implemented in twinBASIC.

### Revision
{: .no_toc }

The **Revision** component of the application's four-part version number. **Integer**, read-only.

### StartMode
{: .no_toc }

> [!NOTE]
> Reserved for compatibility with VB6; not currently implemented in twinBASIC.

### TaskVisible
{: .no_toc }

> [!NOTE]
> Reserved for compatibility with VB6; not currently implemented in twinBASIC.

### ThreadID
{: .no_toc }

The Win32 thread ID of the application's main (UI) thread. **Long**, read-only.

### Title
{: .no_toc }

The application title shown to the OS (in the tasklist) and used as the default title for `MsgBox`, `InputBox`, and other system dialogs. **String**, readable and writable. Its initial value is the project's [Application Title](../../../IDE/Project-Settings#application-title) setting, in the IDE and in a compiled EXE, whatever [**FileDescription**](#filedescription) is.

### UnattendedApp
{: .no_toc }

> [!NOTE]
> Reserved for compatibility with VB6; not currently implemented in twinBASIC.

## Methods

### LogEvent
{: .no_toc }

Writes one entry to the log that [**StartLogging**](#startlogging) opened. In the IDE it writes nothing unless **StartLogging** was given **vbLogInIDE**.

Syntax: *object*.**LogEvent** *LogBuffer* [, *EventType* ]

*LogBuffer*
: *required* A **String**: the text of the entry.

*EventType*
: *optional* A member of [**LogEventTypeConstants**](../../VBRUN/Constants/LogEventTypeConstants): **vbLogEventTypeError**, **vbLogEventTypeWarning** or **vbLogEventTypeInformation**. When omitted, the entry is **vbLogEventTypeInformation**.

### StartLogging
{: .no_toc }

Opens the application's log, and sets where [**LogEvent**](#logevent) writes and how.

Syntax: *object*.**StartLogging** *LogTarget*, *LogModes*

*LogTarget*
: *required* A **String**: the path of the log file.

*LogModes*
: *required* A **Long** that combines [**LogModeConstants**](../../VBRUN/Constants/LogModeConstants) flags: one destination (**vbLogAuto**, **vbLogOff**, **vbLogToFile** or **vbLogToNT**), with **vbLogOverwrite**, **vbLogThreadID**, **vbLogInIDE**, and **vbLogUtf8** or **vbLogUtf16** added as needed.

See [Logging](#logging) for what a second call does, and for logging in the IDE.
