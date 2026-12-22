---
title: StartLogging
parent: _App
grand_parent: AppGlobalClassObject Package
permalink: /tB/Packages/AppGlobalClassObject/_App/StartLogging
has_toc: false
---
# StartLogging
{: .no_toc }

Begins logging application events to the specified target.

Syntax: *object*.**StartLogging** *LogTarget*, *LogModes*

*object*
: *required* An object expression that evaluates to an **_App** object. In practice this is the global **App** object.

*LogTarget*
: *required* A **String**: the path of the log file. **vbLogToNT** in *LogModes* sends entries to the Windows event log instead.

*LogModes*
: *required* A **Long** composed of **LogModeConstants** flags that controls what events are logged. Pass **vbLogOff** (1) to disable logging.

**StartLogging** configures the logging destination and mode for subsequent calls to [**LogEvent**](LogEvent). The settings take effect until **StartLogging** is called again or the application ends.

> [!NOTE]
>
> **StartLogging** is currently unimplemented in twinBASIC. The method exists on the **_App** interface for VB6 source compatibility. The compiler reports warning [TB0009](../../../../Features/Compiler-IDE/Compiler-Warnings#tb0009-unimplemented) wherever it is used. In a project that references the VB package, **App** is that package's, which implements logging: see [**App**](../../VB/App/#logging).

### Example

This example enables file-based logging and writes an informational entry.

```tb check_build
App.StartLogging "C:\Logs\MyApp.log", vbLogToFile
App.LogEvent "Application started.", vbLogEventTypeInformation
```

### See Also

- [LogEvent](LogEvent) method
- [LogMode](LogMode) property
