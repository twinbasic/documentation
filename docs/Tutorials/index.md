---
title: Tutorials
permalink: /Tutorials/
nav_order: 3
---

# Tutorials

Tutorials are step-by-step guides focused on specific topics. For a categorical reference of language constructs, see the [Reference section](../Reference); for feature overviews, see [Features](../Features/).

**Foundations:**

- [**Hello World**](Hello-World) -- create a Standard EXE project, drop a button onto a form, and run your first twinBASIC application. No prior experience assumed.
- [**Forms basics**](Forms) -- adding controls to a form, naming conventions, the Properties window, common events, and runtime vs. design-time property changes. Builds a temperature converter.
- [**Calling the Windows API**](Windows-API) -- writing `Declare` statements, 32/64-bit considerations with `PtrSafe` and `LongPtr`, and reading error information. Tracks the mouse cursor position live.
- [**Writing unit tests with Assert**](Testing-with-Assert) -- the **Assert** package's three modules, test-Sub patterns, running from the CodeLens bar or F5, and testing error paths.

**Reference topics:**

- [**Arrays**](Arrays) -- fixed and dynamic arrays, `Dim` and `ReDim`, bounds, and multi-dimensional shapes. No prior twinBASIC experience assumed.

**Windows services:**

- [**Windows Services**](Services/) -- building a service with the **WinServicesLib** package, from an empty project to installing, starting, stopping and removing it, and debugging it.

**The sample projects:**

- [**Samples**](Samples/) -- the sample projects that ship with the IDE, with a tutorial on each: what it teaches, and where its source is in the twinbasic/samples repository.

**Control and browser embedding:**

- [**CustomControls**](CustomControls/) -- building owner-drawn controls with the `Waynes…` framework: painting, event handling, the property sheet, and the DESIGNER surface.
- [**WebView2**](WebView2/) -- embedding the Microsoft Edge runtime inside a form: local asset hosting, JavaScript interop, message exchange, and a Monaco-editor case study.
- [**CEF**](CEF/) -- embedding Chromium inside a form: the same patterns as WebView2 but with a developer-controlled browser runtime that ships alongside the application.
