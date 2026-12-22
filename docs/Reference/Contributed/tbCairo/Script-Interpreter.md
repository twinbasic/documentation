---
title: Script Interpreter
parent: tbCairo Package
nav_order: 41
permalink: /tB/Packages/Contributed/tbCairo/Script-Interpreter
---

# Script Interpreter
{: .no_toc }

Plays back Cairo's script: the drawing that a [script surface](Script-Surfaces) records, run again on surfaces that a program supplies.

The package declares the names of this page in its **cairo_script_interpreter** module. Its functions are in `cairo-script-interpreter-2.dll`, the second of the Cairo DLLs ([The Cairo DLLs](.#the-cairo-dlls)). An interpreter draws through the functions of its [**cairo_script_interpreter_hooks_t**](#cairo_script_interpreter_hooks_t): the program creates the surfaces and contexts that the script draws on, and is told when a page is finished. An interpreter keeps the status of its first failure, as a Cairo object does: once it fails, or is finished, each function that runs a script returns that status and runs nothing.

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
: *required* A **LongPtr**: the name of the file, as UTF-8 text. Pass `VarPtr(b(0))` of a byte array that [**Utf8.ToUtf8**](Utf8#ToUtf8) returns.

Returns the interpreter's status: [**CAIRO_STATUS_SUCCESS**](Errors#CAIRO_STATUS_SUCCESS) when the script ran to its end.

### cairo_script_interpreter_feed_stream
{: #cairo_script_interpreter_feed_stream }

Runs the script read from a stream of the C runtime library.

Syntax: **cairo_script_interpreter_feed_stream**( *ctx*, *stream* )

*ctx*
: *required* A [**cairo_script_interpreter_t**](#cairo_script_interpreter_t): the interpreter.

*stream*
: *required* A [**FILE**](Platform-Types#FILE): an open stream of the C runtime library that the DLL uses.

Returns the interpreter's status. A program with no such stream passes the script's file name to [**cairo_script_interpreter_run**](#cairo_script_interpreter_run), or its text to [**cairo_script_interpreter_feed_string**](#cairo_script_interpreter_feed_string).

### cairo_script_interpreter_feed_string
{: #cairo_script_interpreter_feed_string }

Runs the script in a text.

Syntax: **cairo_script_interpreter_feed_string**( *ctx*, *line*, *len* )

*ctx*
: *required* A [**cairo_script_interpreter_t**](#cairo_script_interpreter_t): the interpreter.

*line*
: *required* A **LongPtr**: the address of the script's bytes. Pass `VarPtr(b(0))` of a byte array that [**Utf8.ToUtf8**](Utf8#ToUtf8) returns.

*len*
: *required* A **Long**: the number of bytes, or a negative number when the bytes end with a NUL byte.

Returns the interpreter's status.

### cairo_script_interpreter_get_line_number
{: #cairo_script_interpreter_get_line_number }

Returns the number of the line the interpreter is on, counted from 1: after a failure, the line where the script failed.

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

Returns the interpreter's status. An interpreter that is finished again returns an error status.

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

The functions through which an interpreter draws, which [**cairo_script_interpreter_install_hooks**](#cairo_script_interpreter_install_hooks) sets. The package declares it as **Type _cairo_script_interpreter_hooks**, with **cairo_script_interpreter_hooks_t** an alias of it. A field is a delegate: the program assigns `AddressOf` a procedure of its own, declared with **CDecl**. **surface_create** is needed by every script that creates a surface. The other fields can be left empty: without **context_create**, the interpreter creates a context with [**cairo_create**](Context#cairo_create).

| Field | Type | Description |
|:------|:-----|:------------|
| **closure** | **LongPtr** | A value passed to each function. |
| **surface_create** | [**csi_surface_create_func_t**](#csi_surface_create_func_t) | Creates the surface that the script draws on. |
| **surface_destroy** | [**csi_destroy_func_t**](#csi_destroy_func_t) | Called when the interpreter no longer needs a surface. |
| **context_create** | [**csi_context_create_func_t**](#csi_context_create_func_t) | Creates the context that draws on a surface. |
| **context_destroy** | [**csi_destroy_func_t**](#csi_destroy_func_t) | Called when the interpreter no longer needs a context. |
| **show_page** | [**csi_show_page_func_t**](#csi_show_page_func_t) | Called when the script shows a page. |
| **copy_page** | [**csi_copy_page_func_t**](#csi_copy_page_func_t) | Called when the script copies a page. |
| **create_source_image** | [**csi_create_source_image_t**](#csi_create_source_image_t) | Creates an image that the script uses as a source. |

### csi_surface_create_func_t
{: #csi_surface_create_func_t }

Syntax: **Function** *procedure* **CDecl**( *closure*, *content*, *width*, *height*, *uid* ) **As** [**cairo_surface_t**](Surfaces#cairo_surface_t)

Returns a surface for the script: *closure* is the hooks' **closure**, *content* a [**cairo_content_t**](Surfaces#cairo_content_t), *width* and *height* **Double** values, and *uid* a **Long** that identifies the surface in the script.

### csi_context_create_func_t
{: #csi_context_create_func_t }

Syntax: **Function** *procedure* **CDecl**( *closure*, *surface* ) **As** [**cairo_t**](Context#cairo_t)

Returns a context that draws on *surface*, a [**cairo_surface_t**](Surfaces#cairo_surface_t).

### csi_show_page_func_t
{: #csi_show_page_func_t }

Syntax: **Sub** *procedure* **CDecl**( *closure*, *cr* )

Called when the script shows the page of *cr*, a [**cairo_t**](Context#cairo_t).

### csi_copy_page_func_t
{: #csi_copy_page_func_t }

Syntax: **Sub** *procedure* **CDecl**( *closure*, *cr* )

Called when the script copies the page of *cr*, a [**cairo_t**](Context#cairo_t).

### csi_create_source_image_t
{: #csi_create_source_image_t }

Syntax: **Function** *procedure* **CDecl**( *closure*, *format*, *width*, *height*, *uid* ) **As** [**cairo_surface_t**](Surfaces#cairo_surface_t)

Returns an image surface for the script to use as a source: *format* is a [**cairo_format_t**](Image-Surfaces#cairo_format_t), *width* and *height* **Long** values, and *uid* a **Long** that identifies the image.

### csi_destroy_func_t
{: #csi_destroy_func_t }

Syntax: **Sub** *procedure* **CDecl**( *closure*, *ptr* )

Called with *ptr*, a **LongPtr**, the surface or context that the interpreter no longer needs.

## See Also

- [Script Surfaces](Script-Surfaces) -- record drawing as Cairo's script
