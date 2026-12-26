# CEF Package — Working Notes

See [WIP.md](WIP.md) for the cross-package maintenance guide.

The entire user-facing surface lives in one source file (`CefControl.twin`): the private `CefBrowserBaseCtl` (where every event / method / property is declared), the private `CefEnvironmentOptions`, and the public `CefBrowser` control which inherits from `CefBrowserBaseCtl`. Everything else under the source tree (`CefControlGlobalWnd`, `APIs`, `MainModule`, `Registry`, `SpecialFolders`, the `CEF\Aliases` / `ApiEntryPoints` / `Globals` / `Initialize` / `Misc` modules, the `_cef_*_t` internal enums and structs, the `CrossProcessIPC` IPC brokers, and every `Implementations/*` callback handler) is `Private Class` / `Private Module` plumbing and gets no doc page. Two user-facing enums live inside otherwise-private files: `CefLogSeverity` in the `_cef_log_severity_t` enum file, and `cefPrintOrientation` inline in `BrowserOM.twin`.

The public surface:

| Symbol                       | Kind                                  | Role                                                                                          |
|------------------------------|---------------------------------------|-----------------------------------------------------------------------------------------------|
| `CefBrowser`                 | Class (inherits `CefBrowserBaseCtl`)  | the control itself, tagged `[WindowsControl("/Miscellaneous/cef64.png")]`                     |
| `CefEnvironmentOptions`      | `Private Class`, exposed              | reached via `Public EnvironmentOptions As CefEnvironmentOptions = New CefEnvironmentOptions` on the control |
| `CefLogSeverity`             | `Enum` (in `_cef_log_severity_t.twin`)| used by `CefEnvironmentOptions.LogSeverity`                                                   |
| `cefPrintOrientation`        | `Enum` (in `BrowserOM.twin`)          | used by the `Orientation` parameter of `CefBrowser.PrintToPdf`                                |

`CefBrowserBaseCtl` is `Private Class`, but every public member is *declared* there; `CefBrowser` adds nothing beyond inheriting from it. The page (`CefBrowser/index.md`, folder-style, parallel to `WebView2/`) describes the union. User code never sees the base class.

`CefBrowser` inherits from `VB.BaseControlRectDockable`, so its Properties listing folds in the dockable-rect surface (`Name`, `Left`, `Top`, `Width`, `Height`, `Anchors`, `Dock`, ...) the same way VB-package and CustomControls control pages do.

`CefBrowserRequestHeaders` is declared as `Alias CefBrowserRequestHeaders As Object` and appears in the `NavigationStarting` event signature. The underlying `Class CefRequestHeaders` is an empty placeholder for a future header collection. **No doc page;** mention on the `NavigationStarting` event entry that the parameter is currently typed `Object` and reserved for future use.

The `CefBrowser` public surface:

- **Events:** `Create`, `Ready`, `Error`, `NavigationStarting`, `NavigationComplete`, `SourceChanged`, `DocumentTitleChanged`, `DOMContentLoaded`, `PrintToPdfCompleted`, `PrintToPdfFailed`, `JsAsyncResult`, `JsMessage`.
- **Methods:** `Initialize`, `Navigate`, `NavigateToString`, `Reload`, `GoBack`, `GoForward`, `ExecuteScript`, `JsRun`, `JsRunAsync`, `PostWebMessage`, `SetVirtualHostNameToFolderMapping`, `ClearVirtualHostNameToFolderMapping`, `OpenDevToolsWindow`, `PrintToPdf`.
- **Properties:** `DocumentURL` (Get/Let), `DocumentTitle` (Get), `ZoomFactor` (Get/Let), `UserAgent` (Get/Let), `CanGoBack` (Get), `CanGoForward` (Get), `CefMajorVersion` (Get), `Visible` (Get/Let), `hWnd` (Get), `Parent` (Get), `EnvironmentOptions` (field), `CreateInitialized` (field, `Boolean`, defaults `True`), a `Hidden` `Align` (Get/Let) inherited boilerplate, and the inherited rect-dockable surface above.

`CefEnvironmentOptions` is bare `Public` fields:

| Field                      | Type             |
|----------------------------|------------------|
| `BrowserExecutableFolder`  | `String`         |
| `UserDataFolder`           | `String`         |
| `LogFilePath`              | `String`         |
| `LogSeverity`              | `CefLogSeverity` |

`CefLogSeverity` members: `CefLogDisable = 0`, `CefLogVerbose = 1`, `CefLogInfo = 2`, `CefLogWarning = 3`, `CefLogError = 4`, `CefLogFatal = 5`.

`cefPrintOrientation` members: `cefPrintPortrait = 0`, `cefPrintLandscape = 1`.

**WebView2-parity gap list** (called out on `CEF/index.md`; the sample projects comment these out as *"Sorry, this feature is not yet available in the CEF package"*):

- Methods: `OpenTaskManagerWindow`, `AddObject` (host-object publication), the request-filter machinery (`AddWebResourceRequestedFilter`).
- Events: `AcceleratorKeyPressed`, `PermissionRequested`, `WebResourceRequested`, `ProcessFailed`, `ScriptDialogOpening`, `UserContextMenu`, `SuspendCompleted`, `SuspendFailed`, `DownloadStarting`, `NewWindowRequested`.

`CefBrowser.NavigationComplete` has `IsSuccess` and `WebErrorStatus` parameters, but `OnNavigationComplete_UI` hard-codes `IsSuccess = True` and `WebErrorStatus = 0`, with `FIXME` comments. The event entry says so.

**Multi-version source.** The same `.twin` sources compile against the CEF runtimes v49, v109 and v145, selected via the `CEF_VERSION` conditional-compilation argument on the project. At runtime, `CefBrowser.CefMajorVersion` returns the value picked at compile time. The user picks a runtime at deploy time by downloading the matching ZIP from `github.com/twinbasic/cef-runtimes` and extracting to `%LocalAppData%\twinBASIC_CEF_Runtime\`, or by overriding `CefBrowser.EnvironmentOptions.BrowserExecutableFolder` before / during the `Create` event. The runtime download + version-picking section lives on `CEF/index.md`.

**A start that fails.** Nothing raises `Error`. Both failure paths of the browser process end with `End` inside the package's `[RunBeforeStartupObject]` function, after which the program's `Sub Main` runs in that process (filed: `end-before-startup-object-runs-main` #2644, `cef-error-event-never-raised` #2645, `cef-locked-user-data-folder-hangs` #2646, under `bugs/filed/`). The pages' WARNINGs name the last two.

**Running a CEF program from the tools.** A reproducer is run as a built exe (`bug_repro.mjs run <slug> --exe`): a run from the IDE ends at the package's "Please build the project" box. The runtime (v145, win32) is the copy `shoot_docs` keeps in the main checkout's `.claude/tb-cef`, or one under `%TEMP%\tb-cef`; under Drover `TEMP` is the job's own, so the reproducers also look under `%LOCALAPPDATA%\Temp\tb-cef` and take `TB_CEF_RUNTIME`. The harness ends an exe after 10 seconds (`exeRun`), which a reproducer's `expect` has to allow for.
