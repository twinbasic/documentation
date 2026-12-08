---
title: WebView2
parent: Tutorials
permalink: /Tutorials/WebView2/
redirect_from:
  - /WebView2
---

# WebView2

The [**WebView2**](../../tB/Packages/WebView2/WebView2/) control hosts the Microsoft Edge browser engine inside a twinBASIC form --- navigate to web pages, run local web apps, exchange messages and method calls with JavaScript, intercept HTTP traffic, and print pages to PDF.

These tutorials demonstrate the most common patterns:

- [Getting started](Getting-Started) -- adding the package references and dropping a control onto a form.
- [Customize the UserDataFolder](Customize-UserDataFolder) -- relocating the runtime's working folder for hosted scenarios (Office add-ins, kiosk installs).
- [Re-entrancy](Re-entrancy) -- what the control's deferred-event machinery does for you, and the one place you still have to think about it.
- [Hosting local web assets](Hosting-Local-Web-Assets) -- serve HTML / JS / CSS from a project resource folder, without an HTTP server.
- [JavaScript interop](JavaScript-Interop) -- the three bridges between BASIC and the page: host objects, messages, and scripted calls.

The complete sample code ships as *Sample 1a --- WebView2 Examples*, the card **WebView2 Examples** in the **Samples** section of the New-Project dialog. Its page, [Sample 1a: WebView2 Examples](../Samples/WebView2-Examples), is a tour of its four forms: a browser shell with address bar, back / forward / reload, zoom and PDF export; a local web app; the Monaco editor next to a live HTML preview; and a Markdown viewer. The tutorials above go deeper into the patterns it uses. Its source is also in the [twinbasic/samples repository](https://github.com/twinbasic/samples/tree/main/Sample%201a.%20%20%20%20WebView2%20Examples).

For the full set of members on the control itself, see the [**WebView2** class reference](../../tB/Packages/WebView2/WebView2/).
