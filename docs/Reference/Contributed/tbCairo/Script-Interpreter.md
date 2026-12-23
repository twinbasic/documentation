---
title: Script Interpreter
parent: tbCairo Package
nav_order: 41
permalink: /tB/Packages/Contributed/tbCairo/Script-Interpreter
---

# Script Interpreter
{: .no_toc }

Plays back Cairo's script: the drawing that a [script surface](Script-Surfaces) records, run again on surfaces that a program supplies.

The package declares the functions and callbacks of this page in its **cairo_script_interpreter** module, and its types in the same file, `cairo_script_interpreter.twin`. The functions are in `cairo-script-interpreter-2.dll`, the second of the Cairo DLLs ([The Cairo DLLs](.#the-cairo-dlls)).

<!-- test: OutputTests.ScriptInterpreter_IsCreatedAndDestroyed, ScriptReplayTests.Replay_DrawsOnTheHooksSurface, ScriptReplayTests.Replay_CallsCopyPageForEachPage, ScriptReplayTests.Replay_NeverCallsShowPage -->
An interpreter draws through the functions of its [**cairo_script_interpreter_hooks_t**](#cairo_script_interpreter_hooks_t): the program creates the surfaces that the script draws on, and the interpreter calls **copy_page** after each page the script shows or copies. An interpreter keeps the status of its first failure, as a Cairo object does: once it has failed, each function that runs a script returns that status and runs nothing. Once it is finished, each of them returns **CSI_STATUS_INTERPRETER_FINISHED**, 46 ([Statuses](#statuses)).

This example replays a script that a script surface wrote to a file, on an image surface, and saves each page as a PNG file:

```tb check_build
Private ReplayTarget As cairo_surface_t
Private ReplayPage As Long

Private Function ReplaySurfaceCreate CDecl(ByVal closure As LongPtr, ByVal content As cairo_content_t, ByVal width As Double, ByVal height As Double, ByVal uid As Long) As cairo_surface_t
    ReplayTarget = cairo_image_surface_create(CAIRO_FORMAT_ARGB32, CLng(width), CLng(height))
    ' The interpreter owns the reference it is given: keep one of the program's own.
    Return cairo_surface_reference(ReplayTarget)
End Function

Private Sub ReplayCopyPage CDecl(ByVal closure As LongPtr, ByVal cr As cairo_t)
    ReplayPage = ReplayPage + 1
    Dim file() As Byte = Utf8.ToUtf8(Environ$("TEMP") & "\page" & ReplayPage & ".png")
    cairo_surface_write_to_png ReplayTarget, VarPtr(file(0))
End Sub

Private Function ReplayScript(ByVal path As String) As cairo_status_t
    Dim script() As Byte
    Dim f As Integer = FreeFile
    Open path For Binary Access Read As #f
    ReDim script(LOF(f) - 1)
    Get #f, , script
    Close #f

    Dim hooks As cairo_script_interpreter_hooks_t
    hooks.surface_create = AddressOf ReplaySurfaceCreate
    hooks.copy_page = AddressOf ReplayCopyPage
    Dim ctx As cairo_script_interpreter_t = cairo_script_interpreter_create()
    cairo_script_interpreter_install_hooks ctx, hooks
    ReplayScript = cairo_script_interpreter_feed_string(ctx, VarPtr(script(0)), UBound(script) + 1)
    cairo_script_interpreter_destroy ctx
    If ReplayTarget <> 0 Then cairo_surface_destroy ReplayTarget
End Function
```
<!-- /test -->

* TOC
{:toc}

## Functions

### cairo_script_interpreter_create
{: #cairo_script_interpreter_create }

Creates an interpreter, with one reference to it.

Syntax: **cairo_script_interpreter_create**()

Returns the new [**cairo_script_interpreter_t**](#cairo_script_interpreter_t). The program releases it with [**cairo_script_interpreter_destroy**](#cairo_script_interpreter_destroy).

### cairo_script_interpreter_install_hooks
{: #cairo_script_interpreter_install_hooks }

Sets the functions through which an interpreter creates surfaces and contexts, and reports pages.

Syntax: **cairo_script_interpreter_install_hooks** *ctx*, *hooks*

*ctx*
: *required* A [**cairo_script_interpreter_t**](#cairo_script_interpreter_t): the interpreter.

*hooks*
: *required* A [**cairo_script_interpreter_hooks_t**](#cairo_script_interpreter_hooks_t), passed by reference: the functions, which the interpreter copies.

An interpreter that has failed ignores the call.

### cairo_script_interpreter_run
{: #cairo_script_interpreter_run }

Runs the script in a file.

Syntax: **cairo_script_interpreter_run**( *ctx*, *filename* )

*ctx*
: *required* A [**cairo_script_interpreter_t**](#cairo_script_interpreter_t): the interpreter.

*filename*
: *required* A **LongPtr**: the address of the file's name, NUL-terminated, in the system's ANSI code page, not UTF-8: the interpreter opens the file with the C runtime's `fopen`. Pass `VarPtr(b(0))` of `b = StrConv(name & vbNullChar, vbFromUnicode)`.

Returns the interpreter's status: [**CAIRO_STATUS_SUCCESS**](Errors#CAIRO_STATUS_SUCCESS) when the script ran to its end.

The interpreter opens the file as text, in which the C runtime reads a carriage return and line feed as one line feed, and ends the file at a Ctrl+Z character. A script in the binary form of [**cairo_script_interpreter_translate_stream**](#cairo_script_interpreter_translate_stream), and a file whose name the ANSI code page cannot spell, go to [**cairo_script_interpreter_feed_string**](#cairo_script_interpreter_feed_string) instead, as the bytes of the file, which the program reads itself.

### cairo_script_interpreter_feed_stream
{: #cairo_script_interpreter_feed_stream }

Runs the script read from a stream of the C runtime library.

Syntax: **cairo_script_interpreter_feed_stream**( *ctx*, *stream* )

*ctx*
: *required* A [**cairo_script_interpreter_t**](#cairo_script_interpreter_t): the interpreter.

*stream*
: *required* A [**FILE**](Platform-Types#FILE): an open stream of the C runtime library that the DLL uses.

Returns the interpreter's status. A program with no such stream passes the script's bytes to [**cairo_script_interpreter_feed_string**](#cairo_script_interpreter_feed_string).

### cairo_script_interpreter_feed_string
{: #cairo_script_interpreter_feed_string }

Runs the script in a block of bytes.

Syntax: **cairo_script_interpreter_feed_string**( *ctx*, *line*, *len* )

*ctx*
: *required* A [**cairo_script_interpreter_t**](#cairo_script_interpreter_t): the interpreter.

*line*
: *required* A **LongPtr**: the address of the script's bytes, such as `VarPtr(b(0))` of a **Byte** array read from a script file.

*len*
: *required* A **Long**: the number of bytes, or a negative number when the bytes end with a NUL byte.

Returns the interpreter's status.

### cairo_script_interpreter_get_line_number
{: #cairo_script_interpreter_get_line_number }

Returns the number of the line the interpreter is on, counted from 1: after a failure, the line where the script failed, and 0 when no script is running and none has failed.

Syntax: **cairo_script_interpreter_get_line_number**( *ctx* )

*ctx*
: *required* A [**cairo_script_interpreter_t**](#cairo_script_interpreter_t): the interpreter.

### cairo_script_interpreter_reference
{: #cairo_script_interpreter_reference }

Adds a reference to an interpreter, and returns it.

Syntax: **cairo_script_interpreter_reference**( *ctx* )

*ctx*
: *required* A [**cairo_script_interpreter_t**](#cairo_script_interpreter_t): the interpreter.

### cairo_script_interpreter_finish
{: #cairo_script_interpreter_finish }

Finishes an interpreter: it releases what the scripts left, and runs no more scripts.

Syntax: **cairo_script_interpreter_finish**( *ctx* )

*ctx*
: *required* A [**cairo_script_interpreter_t**](#cairo_script_interpreter_t): the interpreter.

Returns the interpreter's status. An interpreter that is finished again returns **CSI_STATUS_INTERPRETER_FINISHED**.

### cairo_script_interpreter_destroy
{: #cairo_script_interpreter_destroy }

Removes a reference to an interpreter, and frees it with the last one, finishing it first if it is not finished.

Syntax: **cairo_script_interpreter_destroy**( *ctx* )

*ctx*
: *required* A [**cairo_script_interpreter_t**](#cairo_script_interpreter_t): the interpreter.

Returns the interpreter's status.

### cairo_script_interpreter_translate_stream
{: #cairo_script_interpreter_translate_stream }

Reads a script from a stream of the C runtime library and writes it in the script's binary form, in which each operator is written as a code.

Syntax: **cairo_script_interpreter_translate_stream**( *stream*, *write_func*, *closure* )

*stream*
: *required* A [**FILE**](Platform-Types#FILE): an open stream of the C runtime library that the DLL uses.

*write_func*
: *required* A [**cairo_write_func_t**](PNG#cairo_write_func_t): the function that receives the binary script.

*closure*
: *required* A **LongPtr**: a value passed to *write_func*.

Returns a status.

## Types and Values

### cairo_script_interpreter_t
{: #cairo_script_interpreter_t }

An interpreter of Cairo's script. The package declares **cairo_script_interpreter_t** as an alias of **LongPtr**, a pointer to the interpreter. So is **_cairo_script_interpreter**, the name of C's structure.

### cairo_script_interpreter_hooks_t
{: #cairo_script_interpreter_hooks_t }

The functions through which an interpreter draws, which [**cairo_script_interpreter_install_hooks**](#cairo_script_interpreter_install_hooks) sets. The package declares it as **Type _cairo_script_interpreter_hooks**, with **cairo_script_interpreter_hooks_t** an alias of it. A field is a delegate: the program assigns `AddressOf` a procedure of its own, declared with **CDecl**. The fields it does not need stay empty.

<!-- test: ScriptReplayTests.Replay_DrawsOnTheHooksSurface, ScriptReplayTests.Replay_CallsCopyPageForEachPage, ScriptReplayTests.Replay_NeverCallsShowPage -->
| Field | Type | Description |
|:------|:-----|:------------|
| **closure** | **LongPtr** | A value passed to each function. |
| **surface_create** | [**csi_surface_create_func_t**](#csi_surface_create_func_t) | Creates the surface that the script draws on. The interpreter calls it without checking it: a script that creates a surface, as each one a script surface records does, ends the program with an access violation when this field is empty. |
| **surface_destroy** | [**csi_destroy_func_t**](#csi_destroy_func_t) | Called as Cairo destroys a surface that **surface_create** returned. |
| **context_create** | [**csi_context_create_func_t**](#csi_context_create_func_t) | Creates the context that draws on a surface. When it is empty, the interpreter creates one with [**cairo_create**](Context#cairo_create). |
| **context_destroy** | [**csi_destroy_func_t**](#csi_destroy_func_t) | Called as Cairo destroys a context that the interpreter drew with. |
| **show_page** | [**csi_show_page_func_t**](#csi_show_page_func_t) | Never called by the interpreter of Cairo 1.18.4. |
| **copy_page** | [**csi_copy_page_func_t**](#csi_copy_page_func_t) | Called after the script shows or copies the page of a context. |
| **create_source_image** | [**csi_create_source_image_t**](#csi_create_source_image_t) | Creates an image that the script uses as a source. When it is empty, the interpreter creates the image itself. |
<!-- /test -->

### csi_surface_create_func_t
{: #csi_surface_create_func_t }

```tb
Private Function MySurfaceCreate CDecl(ByVal closure As LongPtr, ByVal content As cairo_content_t, ByVal width As Double, ByVal height As Double, ByVal uid As Long) As cairo_surface_t
End Function
```

Returns a new surface for the script: *closure* is the hooks' **closure**, *content* a [**cairo_content_t**](Surfaces#cairo_content_t), *width* and *height* the surface's size, and *uid* a number that identifies the surface in the script. The interpreter owns the reference it is given, and destroys it when the script no longer needs the surface: a program that reads the drawing after the script has ended keeps a reference of its own, with [**cairo_surface_reference**](Surfaces#cairo_surface_reference), as the example above does.

### csi_context_create_func_t
{: #csi_context_create_func_t }

```tb
Private Function MyContextCreate CDecl(ByVal closure As LongPtr, ByVal surface As cairo_surface_t) As cairo_t
End Function
```

Returns a new context that draws on *surface*, a [**cairo_surface_t**](Surfaces#cairo_surface_t). The interpreter owns the reference it is given.

### csi_show_page_func_t
{: #csi_show_page_func_t }

```tb
Private Sub MyShowPage CDecl(ByVal closure As LongPtr, ByVal cr As cairo_t)
End Sub
```

The type of the hooks' **show_page**, which the interpreter of Cairo 1.18.4 never calls: a page that the script shows reaches **copy_page**.

### csi_copy_page_func_t
{: #csi_copy_page_func_t }

```tb
Private Sub MyCopyPage CDecl(ByVal closure As LongPtr, ByVal cr As cairo_t)
End Sub
```

Called after the script shows or copies the page of *cr*, a [**cairo_t**](Context#cairo_t). The surface the page is on is the target of *cr*, [**cairo_get_target**](Context#cairo_get_target).

### csi_create_source_image_t
{: #csi_create_source_image_t }

```tb
Private Function MyCreateSourceImage CDecl(ByVal closure As LongPtr, ByVal format As cairo_format_t, ByVal width As Long, ByVal height As Long, ByVal uid As Long) As cairo_surface_t
End Function
```

Returns an image surface for the script to use as a source, of the [**cairo_format_t**](Image-Surfaces#cairo_format_t) *format* and the size *width* by *height*: the interpreter writes the image's pixels into its data. Cairo 1.18.4 passes 0 for *uid*.

### csi_destroy_func_t
{: #csi_destroy_func_t }

```tb
Private Sub MyDestroy CDecl(ByVal closure As LongPtr, ByVal ptr As LongPtr)
End Sub
```

Called with *ptr*, a **LongPtr**, the surface or context that Cairo is destroying, after the surface has been finished: the program can no longer draw on it or read it.

## Statuses

The interpreter returns a [**cairo_status_t**](Errors#cairo_status_t), or one of five statuses of its own, which have no name in the package and which [**cairo_status_to_string**](Errors#cairo_status_to_string) does not describe: it gives the text of the **cairo_status_t** of the same number.

| Value | C name | Meaning |
|------:|:-------|:--------|
| 42 | `CSI_STATUS_INVALID_SCRIPT` | The script is not valid. |
| 43 | `CSI_STATUS_SCRIPT_INVALID_TYPE` | An operator was given an operand of the wrong type. |
| 44 | `CSI_STATUS_SCRIPT_INVALID_INDEX` | An index is out of range. |
| 45 | `CSI_STATUS_SCRIPT_UNDEFINED_NAME` | The script uses a name it has not defined. |
| 46 | `CSI_STATUS_INTERPRETER_FINISHED` | The interpreter is finished, and runs no more scripts. |

## See Also

- [Script Surfaces](Script-Surfaces) -- record drawing as Cairo's script
