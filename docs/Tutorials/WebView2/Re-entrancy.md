---
title: Re-entrancy
parent: WebView2
grand_parent: Tutorials
nav_order: 3
permalink: /Tutorials/WebView2/Re-entrancy
redirect_from:
  - /WebView2/Re-entrancy
---

# Re-entrancy

The WebView2 API is very particular about not allowing for re-entrancy from its events (see <a href="https://docs.microsoft.com/en-us/microsoft-edge/webview2/concepts/threading-model">Threading model for WebView2 apps</a>).  This means that a handler of one of the runtime's events, such as its `NavigationCompleted`, is ordinarily prohibited from doing anything with the WebView2 object model before returning from that event.  So for example, you couldn't navigate to a new URL from within that event itself.   

To work around these limitations, the WebView2 control defers its events, such as `NavigationComplete`, by retriggering them through the form message loop.  This allows execution control to return to WebView2 immediately, and the deferred event gets triggered once WebView2 returns to the main message loop.  Two events are never deferred, `NavigationStarting` and `AcceleratorKeyPressed`: their handlers run inside the runtime's callback.

Due to this design, for the most part you can forget about the re-entrancy limitations imposed by the WebView2 API.  However, if you use the `AddObject` feature of WebView2 which allows you to expose a twinBASIC class instance to javascript, then you need to be aware that there are two modes available for the `AddObject` feature.   

## AddObject(ObjName As String, Object As Object, UseDeferredInvoke As Boolean = False)

If you pass `True` to the `UseDeferredInvoke` parameter of the `AddObject` call, then calls that come in to your class instance from javascript will be treated **asynchronously** and so you cannot return a value to javascript.  This is great for event notifications.

If you pass `False` to the `UseDeferredInvoke` parameter of the `AddObject` call, then calls that come in to your class instance from javascript will be treated **synchronously** and so you can return a value to be consumed by javascript, but you MUST ensure that you don't cause re-entrancy, so you MUST NOT make calls back into the WebView2 control methods and properties.  Be warned: if you do make calls back into the WebView2 control when you're not using `UseDeferredInvoke`, then you will cause deadlocks leading to your application becoming unstable and sometimes lingering in the task manager after shutdown.

> [!NOTE]
> It is perfectly acceptable to add two separate objects, one for asynchronous event handling (using `UseDeferredInvoke:=True`) and another for synchronous properties (using `UseDeferredInvoke:=False`). 