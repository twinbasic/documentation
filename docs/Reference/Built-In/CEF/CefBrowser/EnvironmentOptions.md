---
title: EnvironmentOptions
parent: CefBrowser
grand_parent: CEF Package
permalink: /tB/Packages/CEF/CefBrowser/EnvironmentOptions
has_toc: false
---

# CefEnvironmentOptions class
{: .no_toc }

Pre-creation configuration for the CEF environment --- runtime folder, user-data folder, and the optional debug-log destination. Available on every [**CefBrowser**](.) control as its **EnvironmentOptions** property; the control instantiates one automatically before raising the [**Create**](.#create) event.

The fields below take effect only while the CEF runtime is being launched --- that is, *before or during* the control's [**Create**](.#create) event. Assigning them after that point has no effect on the live environment.

```tb check_build project=cef-private
Private Sub CefBrowser1_Create()
    CefBrowser1.EnvironmentOptions.UserDataFolder = _
        Environ$("APPDATA") & "\MyApp\CEF\"
    CefBrowser1.EnvironmentOptions.LogFilePath = _
        Environ$("APPDATA") & "\MyApp\CEF\debug.log"
    CefBrowser1.EnvironmentOptions.LogSeverity = cefPackage.CefLogWarning
End Sub
```

> [!IMPORTANT]
> These members live in a **Private** part of the cefPackage package, so a project that
> references it the ordinary way cannot name them --- `CefLogWarning` on its own is
> *TB5079 Unrecognized symbol*. Set the package's [library symbol](../../../../Features/Packages/Library-Symbols) to
> `*cefPackage` and qualify the member, as the sample does. The asterisk is stripped
> from the name: the library is still written `cefPackage` in code.


The type itself is `Private Class` --- instances are reachable only through the control's **EnvironmentOptions** property, and a variable typed as **CefEnvironmentOptions** cannot be declared from outside the package.

## Properties

### BrowserExecutableFolder
{: .no_toc }

Path to the folder containing `libcef.dll` and its accompanying runtime files. **String**. Default: empty (the runtime is loaded from `%LocalAppData%\twinBASIC_CEF_Runtime\<version-stamped-folder>` --- see [Installing runtime files](../#installing-runtime-files)).

Set this to point at a portable side-by-side deployment, e.g. a CEF folder shipped beside the application executable:

```tb check_build
Private Sub CefBrowser1_Create()
    CefBrowser1.EnvironmentOptions.BrowserExecutableFolder = _
        App.Path & "\cef145_win64"
End Sub
```

<!-- test: bug cef-error-event-never-raised -->
> [!WARNING] BETA 1064
> If `libcef.dll` cannot be loaded from the configured (or default) location, the browser helper process shows a message box that names the path it tried. The [**Error**](.#error) event is not raised, and the helper process then runs the application's **Sub Main**: see [Lifecycle](.#lifecycle).

### LogFilePath
{: .no_toc }

Path to a writable file CEF will append its debug log to. **String**. Default: empty (no log file is written, regardless of [**LogSeverity**](#logseverity)).

Used together with [**LogSeverity**](#logseverity) --- messages at or above the chosen severity are written to this file. The log is appended across runs; rotate or delete the file as needed.

### LogSeverity
{: .no_toc }

The minimum severity at which CEF records messages to the log file named by [**LogFilePath**](#logfilepath). [**CefLogSeverity**](../Enumerations/CefLogSeverity). Default: **CefLogDisable** (logging off).

Set to **CefLogWarning** or **CefLogError** when investigating runtime issues, and back to **CefLogDisable** for normal use.

### UserDataFolder
{: .no_toc }

Path to the folder CEF uses for the user profile --- cache, cookies, history, local storage, and so on. **String**. Default: empty (the package uses `%LocalAppData%\twinBASIC_CEF_Cache\<ProjectName>\instance-<N>\`).

Set a writable, application-specific path when the default would end up in a read-only location, or when multiple deployments of the same application must keep their profiles separate. The same folder cannot be opened by two CEF processes simultaneously. When the default folder is already locked, the control tries the next `instance-<N>` folder.

<!-- test: bug cef-locked-user-data-folder-hangs -->
> [!WARNING] BETA 1064
> When a folder assigned here is in use by a **CefBrowser** of another process, the call that starts the browser never returns, and the application stops responding. That call is the form's **Show**, since the control starts the browser on its first layout, or [**Initialize**](.#initialize) when [**CreateInitialized**](.#createinitialized) is **False**. No run-time error is raised, and the [**Error**](.#error) event is not raised. An application that assigns its own folder and can be started more than once gives each running copy a folder of its own.

### See Also

- [CefBrowser control class](.)
- [Create event](.#create)
- [Installing runtime files](../#installing-runtime-files)
- [Overriding the runtime location](../#overriding-the-runtime-location)
- [WebView2EnvironmentOptions](../../WebView2/WebView2/EnvironmentOptions) -- the WebView2 counterpart
