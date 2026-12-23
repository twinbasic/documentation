---
title: ErrorContext
parent: VBRUN Package
nav_order: 14
permalink: /tB/Packages/VBRUN/ErrorContext/
redirect_from:
  - /tB/Modules/ErrorContext
has_toc: false
---

# ErrorContext class

An **ErrorContext** object captures everything the runtime knows about a run-time error: its identity ([**Number**](#number), [**Description**](#description), [**Source**](#source)), its help references ([**HelpFile**](#helpfile), [**HelpContext**](#helpcontext)), the operating-system error code at the time it was raised ([**LastDLLError**](#lastdllerror)), the [**State**](#state) of the error-handling machinery, and a snapshot of the [**Callstack**](#callstack) from the moment of the failure. It is twinBASIC's structured counterpart to the simpler [**Err**](../../../Modules/ErrObject) object.

The error-identity properties (**Number**, **Description**, **Source**, **HelpFile**, **HelpContext**, **LastDLLError**) have the same meaning here as on the **Err** object --- see the [**ErrObject**](../../../Modules/ErrObject) module for a discussion of each. **State** and **Callstack** are unique to **ErrorContext** and reflect the structured error-handling machinery that has no equivalent on the legacy **Err** object.

<!-- test: sample errorcontext-errex, sample errorcontext-try -->
> [!NOTE] BETA 1063
> twinBASIC code cannot obtain an **ErrorContext** object. The **ErrEx** object that returns one is not available, and neither are the **Try**, **Catch** and **Finally** blocks that several [**State**](#state) values refer to. The **Err** object does not implement this interface. The VBRUN package declares the interface and its members, so code that uses them compiles, but nothing returns an object that implements them.
>
> ```tb check_build expect-error=TB5079 id=errorcontext-errex
> Dim context As ErrorContext
> Set context = ErrEx
> ```
>
> ```tb check_build expect-error=TB5079 id=errorcontext-try
> Try
>     Err.Raise 5
> Catch
>     Debug.Print "caught"
> End Try
> ```

## Members

### Callstack

Returns a snapshot of the call stack as it was when the error was raised, as an [**ErrorCallstack**](../ErrorCallstack).

Syntax: *object*.**Callstack**

*object*
: *required* An object expression that evaluates to an **ErrorContext** object.

The collection is read-only --- see [**ErrorCallstack**](../ErrorCallstack) for how to iterate it.

### Description

Returns a short text description of the error, as a **String**. Read-only.

Syntax: *object*.**Description**

*object*
: *required* An object expression that evaluates to an **ErrorContext** object.

For runtime-defined errors, this is the message the runtime would have shown in an unhandled-error dialog. For user-defined errors, it is whatever string was passed to **Err.Raise**.

### HelpContext

Returns the help-file context ID associated with the error, as a **Long**. Read-only.

Syntax: *object*.**HelpContext**

*object*
: *required* An object expression that evaluates to an **ErrorContext** object.

When [**HelpFile**](#helpfile) names a help file, **HelpContext** identifies the topic in that file that documents the error. **0** if no help context is associated.

### HelpFile

Returns the path of the help file associated with the error, as a **String**. Read-only.

Syntax: *object*.**HelpFile**

*object*
: *required* An object expression that evaluates to an **ErrorContext** object.

A zero-length string if no help file is associated.

### LastDLLError

Returns the last operating-system error code recorded by a call into a Windows DLL, as a **Long**. Read-only.

Syntax: *object*.**LastDLLError**

*object*
: *required* An object expression that evaluates to an **ErrorContext** object.

twinBASIC's error trapping does not catch failures inside `Declare`d Windows API calls --- those calls report failure through their return value, and the calling code has to inspect this property to learn the underlying Win32 error.

### Number

Returns the run-time error number, as a **Long**. Read-only.

Syntax: *object*.**Number**

*object*
: *required* An object expression that evaluates to an **ErrorContext** object.

Many built-in errors use VBA's error numbers --- for example, `11` for *Division by zero*, `13` for *Type mismatch* and `91` for *Object variable or With block variable not set*. User-defined errors raised with **Err.Raise** typically add the **vbObjectError** offset to a small per-application code.

### Source

Returns the name of the object or application that raised the error, as a **String**. Read-only.

Syntax: *object*.**Source**

*object*
: *required* An object expression that evaluates to an **ErrorContext** object.

For errors raised inside a twinBASIC project, this is the project name; for errors raised by an Automation server, it is the application's programmatic identifier. User code can supply any string when calling **Err.Raise**.

### State

Returns or sets a value identifying which error-handling construct is currently active, as an **OnErrorStatus** value.

Syntax: *object*.**State** [ **=** *value* ]

*object*
: *required* An object expression that evaluates to an **ErrorContext** object.

The member names of the **OnErrorStatus** enumeration refer to the **On Error** statement forms, to **Catch** and **Finally** blocks, and to an error being propagated:

| Constant | Value |
|----------|-------|
| `OnErrorGoto0` | `&H1` |
| `OnErrorResumeNext` | `&H2` |
| `OnErrorGotoLabel` | `&H3` |
| `OnErrorEnd` | `&H4` |
| `OnErrorDebug` | `&H5` |
| `CalledByLocalHandler` | `&H6` |
| `OnErrorRetry` | `&H7` |
| `OnErrorPropagate` | `&H8` |
| `OnErrorExitProcedure` | `&H9` |
| `OnErrorCatch` | `&Ha` |
| `OnErrorCatchAll` | `&Hb` |
| `OnErrorInsideCatch` | `&Hc` |
| `OnErrorInsideCatchAll` | `&Hd` |
| `OnErrorInsideFinally` | `&He` |
| `OnErrorPropagateCatch` | `&Hf` |
| `OnErrorPropagateCatchAll` | `&H10` |
