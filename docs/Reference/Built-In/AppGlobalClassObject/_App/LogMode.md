---
title: LogMode
parent: _App
grand_parent: AppGlobalClassObject Package
permalink: /tB/Packages/AppGlobalClassObject/_App/LogMode
has_toc: false
---
# LogMode
{: .no_toc }

Returns a **LogModeConstants** value indicating the active logging mode for the application. Read-only.

Syntax: *object*.**LogMode**

*object*
: *required* An object expression that evaluates to an **_App** object. In practice this is the global **App** object.

**LogMode** reflects the logging state most recently set by a call to [**StartLogging**](StartLogging). The possible values are listed below.

| Constant | Value | Description |
|----------|-------|-------------|
| **vbLogAuto** | 0 | The destination is selected automatically. |
| **vbLogOff** | 1 | Logging is disabled. No entries are written. |
| **vbLogToFile** | 2 | Log entries are written to a file specified by [**LogPath**](LogPath). |
| **vbLogToNT** | 3 | Log entries are written to the Windows Event Log. |
| **vbLogOverwrite** | 16 | Combined with **vbLogToFile**: overwrite the log file each time the application starts instead of appending. |
| **vbLogThreadID** | 32 | Combined with **vbLogToFile** or **vbLogToNT**: prefix each log entry with the thread ID. |

> [!NOTE]
>
> **LogMode** reports only **vbLogOff** and **vbLogAuto**. The other constants are defined for compatibility with VB6. In a project that references the VB package, **App** is that package's, which implements logging: see [**App**](../../VB/App/#logging).

### Example

This example checks the current log mode and prints it to the debug console.

```tb check_build
Select Case App.LogMode
    Case vbLogOff
        Debug.Print "Logging is off."
    Case vbLogAuto
        Debug.Print "Logging is automatic."
End Select
```

### See Also

- [StartLogging](StartLogging) method
- [LogPath](LogPath) property
- [IsInIDE](IsInIDE) property
