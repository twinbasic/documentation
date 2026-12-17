---
title: LogModeConstants
parent: Constants Module
grand_parent: VBRUN Package
permalink: /tB/Packages/VBRUN/Constants/LogModeConstants
---
# LogModeConstants
{: .no_toc }

Destination and behaviour flags for the application log, used with **App.StartLogging**.

| Constant | Value | Description |
|----------|-------|-------------|
| **vbLogAuto**{: #vbLogAuto } | 0 | Choose a destination automatically based on the platform. |
| **vbLogOff**{: #vbLogOff } | 1 | Disable logging. |
| **vbLogToFile**{: #vbLogToFile } | 2 | Log to a file. |
| **vbLogToNT**{: #vbLogToNT } | 3 | Log to the Windows Event Log. |
| **vbLogOverwrite**{: #vbLogOverwrite } | 16 | When logging to a file, truncate it first instead of appending. |
| **vbLogThreadID**{: #vbLogThreadID } | 32 | Include the thread ID in each log entry. |
| **vbLogInIDE**{: #vbLogInIDE } | 256 | Log in the IDE as well. Without it, **App.StartLogging** has no effect when the program runs in the IDE. twinBASIC-specific. |
| **vbLogUtf8**{: #vbLogUtf8 } | 512 | Write the log file in UTF-8, with no byte-order mark, instead of ANSI. twinBASIC-specific. |
| **vbLogUtf16**{: #vbLogUtf16 } | 1024 | Write the log file in UTF-16, with a byte-order mark, instead of ANSI. twinBASIC-specific. |

The flags take effect through the **App** object of the [VB package](../../VB/App/#logging), which implements logging; the **App** object of the AppGlobalClassObject package does not.
