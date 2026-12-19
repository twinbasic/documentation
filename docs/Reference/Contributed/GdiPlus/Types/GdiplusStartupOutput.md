---
title: GdiplusStartupOutput
parent: Types
grand_parent: GdiPlus Package
permalink: /tB/Packages/Contributed/GdiPlus/Types/GdiplusStartupOutput
has_toc: false
---

# GdiplusStartupOutput type
{: .no_toc }

The two functions that GDI+ returns when it is started without its background thread.

When [**SuppressBackgroundThread**](GdiplusStartupInput#suppressbackgroundthread) is **True**, GDI+ runs no thread of its own for its background work, and the program must call a hook function before it enters its message loop and an unhook function after it leaves it. GDI+ returns the two functions in a **GdiplusStartupOutput**, which the [**GdiPlusUser**](../GdiPlusUser) constructor fills in. It mirrors the `GdiplusStartupOutput` structure of GDI+ and has two fields and no methods.

A program that leaves the background thread on never needs this type.

## Fields

<!-- test: Ty_StartupTests.Output_HooksAreSetAfterStartingWithTheOutput -->
### NotificationHook

A [**NotificationHookProc**](#notificationhookproc). **0** until GDI+ has been started with the output.

### NotificationUnhook

A [**NotificationUnhookProc**](#notificationunhookproc). **0** until GDI+ has been started with the output.
<!-- /test -->

## Delegates

### NotificationHookProc

<!-- test: Ty_StartupTests.NotificationHookProc_HooksAndUnhooks, Ty_StartupTests.NotificationHookProc_DoesNotWriteBeyondTheToken -->
**Function**( *token* As **LongPtr** ) As [**GpStatus**](../Enumerations/GpStatus). Starts the background work and returns a token in *token*.

### NotificationUnhookProc

**Sub**( *token* As **LongPtr** ). Stops it. Pass the token that the hook returned.
<!-- /test -->

```tb check_build check_run
Dim settings As GdiplusStartupInput
settings.GdiplusVersion = 1
settings.SuppressBackgroundThread = True
Dim output As GdiplusStartupOutput
Dim user As GdiPlusUser = GdiPlusUser(settings, output)
Debug.Print output.NotificationHook <> 0                         ' True
Debug.Print output.NotificationUnhook <> 0                       ' True
Dim token As LongPtr
Debug.Print output.NotificationHook(token)                       ' 0
' ... the program's message loop runs here ...
output.NotificationUnhook token
```

## Module functions

Syntax: **NotificationHook**( *token* As **LongPtr** ) As **GpStatus** \
Syntax: **NotificationUnhook**( *token* As **LongPtr** )

<!-- test: StartupTests.ModuleFunctions_HookAndUnhook -->
These do the same as the two functions of the output, for a program that started GDI+ without the background thread.
<!-- /test -->

<!-- test: StartupTests.ModuleFunctions_HookAndUnhook -->
> [!NOTE] timeless
> **NotificationHook** returns **GenericError**, and leaves the token 0, while GDI+ runs with its background thread. The twinBASIC IDE runs GDI+ so in its own process, where a program started from the IDE runs too. The function works in a built program that started GDI+ without the thread.

## See Also

- [GdiplusStartupInput](GdiplusStartupInput) type -- the settings, including **SuppressBackgroundThread**
- [GdiPlusUser](../GdiPlusUser) class -- starts GDI+
- [Types](.) -- the types of the package
- [GdiplusStartupOutput](https://learn.microsoft.com/en-us/windows/win32/api/gdiplusinit/ns-gdiplusinit-gdiplusstartupoutput) -- the GDI+ structure on Microsoft Learn
