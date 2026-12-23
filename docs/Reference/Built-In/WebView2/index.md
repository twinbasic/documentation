---
title: WebView2 Package
package_name: WebView2Package
parent: Built-In Packages
nav_order: 7
permalink: /tB/Packages/WebView2/
has_toc: false
indexed_from: beta-x-1063
---

# WebView2 Package

The **WebView2Package** wraps the Microsoft Edge WebView2 runtime and exposes it as an ordinary twinBASIC control. Drop a [**WebView2**](WebView2/) onto a form and the running Edge engine renders web content inside it --- navigate to URLs, run JavaScript, intercept HTTP requests, post messages between BASIC and JavaScript, and print pages to PDF.

![A window titled WebView2 Demo, with a WebView2 control filling most of the form. The control shows a web page that the form passed to NavigateToString: a blue heading, Hello from a WebView2, a paragraph, three bullet points, and a pale blue box holding a line that the form's code set by calling a JavaScript function of the page with JsRun.](WebView2/Images/WebView2_Page.png){:width="601" height="381"}

The package is a built-in package shipped with twinBASIC. See the [WebView2 tutorials](../../../Tutorials/WebView2/) for how to reference it in a project, and worked samples.

Beyond the control itself, the package exposes a small set of wrapper objects that appear inside the control's event arguments --- the request / response pair on **WebResourceRequested**, the request-header collection on **NavigationStarting**, the environment-options object configured before **Create** --- together with the `wv2…` enumerations used to spell out option values.

## Classes

- [WebView2](WebView2/) -- the control: navigation, scripting, settings, deferral-aware events, and PDF / suspend / download / task-manager features controlled by the underlying Edge runtime
- [WebView2EnvironmentOptions](WebView2/EnvironmentOptions) -- pre-creation configuration for the WebView2 environment (user-data folder, executable folder, locale, tracking-prevention, …); reached via the control's **EnvironmentOptions** property
- [WebView2Header](WebView2Header) -- one HTTP header (Name / Value); the element type yielded by header iteration
- [WebView2HeadersCollection](WebView2HeadersCollection) -- enumerator returned by **GetHeaders** and used by `For Each` over request / response headers; also describes its four derived classes
- [WebView2Request](WebView2Request) -- the request side of a **WebResourceRequested** event -- **Method**, **Uri**, **Headers**, and the request body as bytes or UTF-8 text
- [WebView2RequestHeaders](WebView2RequestHeaders) -- mutable request-header collection passed to **NavigationStarting** and reached via **WebView2Request.Headers**
- [WebView2Response](WebView2Response) -- the response side of a **WebResourceRequested** event -- **StatusCode**, **ReasonPhrase**, **Headers**, and the body as bytes or UTF-8 text
- [WebView2ResponseHeaders](WebView2ResponseHeaders) -- mutable response-header collection reached via **WebView2Response.Headers**

## Enumerations

- [wv2DefaultDownloadCornerAlign](Enumerations/wv2DefaultDownloadCornerAlign) -- the corner the built-in download-progress dialog is anchored to; no member of the control uses it yet
- [wv2ErrorStatus](Enumerations/wv2ErrorStatus) -- reason a navigation failed; reported by **NavigationComplete**
- [wv2HostResourceAccessKind](Enumerations/wv2HostResourceAccessKind) -- access policy for a virtual hostname registered with **SetVirtualHostNameToFolderMapping**
- [wv2KeyEventKind](Enumerations/wv2KeyEventKind) -- the kind of accelerator-key keyboard message in **AcceleratorKeyPressed**
- [wv2PermissionKind](Enumerations/wv2PermissionKind) -- device or browser capability a page is asking permission to use; passed by **PermissionRequested**
- [wv2PermissionState](Enumerations/wv2PermissionState) -- the host's decision (grant / deny / default) on a **PermissionRequested** event
- [wv2PrintOrientation](Enumerations/wv2PrintOrientation) -- page orientation passed to **PrintToPdf**
- [wv2ProcessFailedKind](Enumerations/wv2ProcessFailedKind) -- which of the external WebView2 processes failed; reported by **ProcessFailed**
- [wv2ScriptDialogKind](Enumerations/wv2ScriptDialogKind) -- which JavaScript-dialog primitive is opening; passed by **ScriptDialogOpening**
- [wv2WebResourceContext](Enumerations/wv2WebResourceContext) -- kind of HTTP request a filter registered with **AddWebResourceRequestedFilter** should match

## Types

- [COREWEBVIEW2_PHYSICAL_KEY_STATUS](Types/COREWEBVIEW2_PHYSICAL_KEY_STATUS) -- decoded `WM_KEYDOWN` / `WM_KEYUP` `lParam` bit-fields; delivered via the **AcceleratorKeyPressed** event

## Tutorials

- [Getting started](../../../Tutorials/WebView2/Getting-Started) -- adding the package references and dropping a control onto a form
- [Customize the UserDataFolder](../../../Tutorials/WebView2/Customize-UserDataFolder) -- relocating the runtime's working folder for hosted scenarios (Office add-ins, kiosk installs)
- [Re-entrancy](../../../Tutorials/WebView2/Re-entrancy) -- what the control's deferred-event machinery handles automatically, and the **AddObject** synchronous-vs-deferred trade-off
- [Hosting local web assets](../../../Tutorials/WebView2/Hosting-Local-Web-Assets) -- serve HTML / JS / CSS from a project resource folder, without an HTTP server
- [JavaScript interop](../../../Tutorials/WebView2/JavaScript-Interop) -- the three bridges between BASIC and the page: host objects, messages, and scripted calls
- [Sample 1a: WebView2 Examples](../../../Tutorials/Samples/WebView2-Examples) -- a tour of the sample: a browser shell (address bar, back / forward / reload, zoom, PDF export), a local web app, the Monaco editor with a live preview, and a Markdown viewer
