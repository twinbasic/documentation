# The IDE Help Add-in

This file covers the twinBASIC IDE add-in that shows the documentation for the symbol under
the cursor, the IDE facts it rests on, the probes still open, and the harness that tests IDE
add-ins by machine. The add-in is in [add-in/](add-in/) (Stage 4): F1 to a page, the help pane,
the compiler's hover to tell which `Add`, a name with no page shown by its declaration and
`[Description]`, offline help served from an archive in the DLL, hover help, a detached window,
a settings panel, and only the packages the project references.

A fact about the IDE that a probe lane tests is stated for **BETA 1007**, the build it was
last checked on (the oldest build any tool runs; `MIN_BUILD` in `scripts/lib/tb-install.mjs`).
A lane that fails on a newer build says the fact has changed. A name or quoted text can be
searched for in the one-line `ide/main.js`; no byte offset is given, since offsets move with
every build. Each fact is stated plainly (read in the IDE's code or registry), marked
*(reported)* (static reading or a harvested finding, not re-checked), or marked with a probe
number (**P1**, **P2**, ...): only running the IDE settles it ([Stage 2](#stage-2-probes-that-decide-the-design)).

## Goals

1. **Help for the symbol under the cursor**: a key press (F1) opens the page for the
   identifier at the cursor, or for the selection.
2. **A help pane**: a dockable tool window with search and a page view.
3. **Theme-aware**: it follows the IDE's light, dark and classic themes.

The IDE has no documentation help of its own: its scripts contain neither `docs.twinbasic.com`
nor `/tB/` *(reported)*. This add-in is the first consumer of the
[Permanent Links](docs/Documentation/Permanent-Links.md) contract.
[WIP.Authoring.md](WIP.Authoring.md#description-attributes-are-not-connected-to-this-documentation)
waits on it before `[Description]` text and these pages can be connected.

## What the IDE gives an add-in

### The SDK in one paragraph

[WIP.tbIDE.md](WIP.tbIDE.md) has the whole API. An add-in is a Standard DLL that exports
`tbCreateCompilerAddin(Host) As AddIn`; through `Host` it gets toolbar buttons, tool windows
built through a DOM API, `KeyboardShortcuts.Add`, the active `CodeEditor`, the virtual file
system, the theme, the DEBUG CONSOLE, notifications and message boxes. **It has no call to open
a URL, none to run an IDE command, and none to ask the compiler what a symbol is.** Each gap
shapes a stage below.

### Loading

- **The compiler loads add-ins, not the page**, from two roots. The install's:
  `addins\win32\` and `addins\win64\` beside `bin\`, each holding `tbGlobalSearchAddIn1.dll`,
  so every IDE that `tbbuild`, `tbrun` and `examples.bat` start loads Global Search unless it
  is a private copy with empty `addins` folders (`loadedAddins` in `tb-ide-addins.mjs`).
- **The user's: `%APPDATA%\twinBASIC\addins\<arch>` (P6).** The page gives the host's
  `CreateCommonFolders` the text `%APPDATA%\twinBASIC`, which the host expands in the IDE's own
  environment, and passes the result (`commonFolderRootPath`) to the compiler. Measured by
  [test/addin/appdata.test.mjs](test/addin/appdata.test.mjs): the compiler loads from the
  folder it is sent, not from its own `%APPDATA%`; a DLL in `addins` itself is not loaded. So a
  DLL in the user's folder loads into every IDE the user starts, harness IDEs included, and an
  IDE started with `APPDATA` naming another folder loads none of them, which is how the lanes
  keep them out (Stage 1, item 3).
- **An add-in runs inside the compiler's process (P10)**: `twinBASIC_win32_noDEP.exe`, a direct
  child of `twinBASIC.exe`, so it sees the environment the IDE was started with. A compiler
  restart is a new process; the toolbar's restart button is `#restartIcon`
  (`tbCompiler_Restart`, `root.forceTerminate()`).
- **Load failures go to the DEBUG CONSOLE**, after the file's name in brackets (`[X.dll] Failed
  to load addin.  LoadLibrary() failed.`, `Entry point not found. ...`, `Entry point
  'tbCreateCompilerAddin' call failed.`, `...does not implement interface IAddInV1.`). **A
  failed add-in is still in the compiler's list**, as `Unknown Addin`: a test looks for the
  name it expects rather than counting.
- **Holding Shift while a project opens skips the add-ins** (`shiftKeyDown`, which follows
  `tbMisc_ShiftKeyStateDown`/`Up`): a test that presses Shift must not do it while a project
  is opening.
- **The linker exports `tbCreateCompilerAddin` as `tbCreateCompilerAddin_v3`; the loader tries
  `tbCreateCompilerAddin`, `_v2`, `_v3` (P14)** and calls the first it finds the same way
  (one argument, the `Host`, `stdcall` on win32), then asks for `IAddInV1`
  (`{F1BAB9A7-09A3-436C-8B57-A57A76C5DF98}`). The suffix is a version stamp, not a signature:
  `_v4` is refused (`Entry point not found. Addin may have been compiled for a newer version
  of the twinBASIC IDE.`). Lane: [entry.test.mjs](test/addin/entry.test.mjs).
- **Add-ins cannot be switched off**: the Add-Ins menu items call `notSupportedMenuOption()`
  *(reported)*.
- **A compiler restart loads every add-in again, from the file in its folder then (P9)**
  ([reload.test.mjs](test/addin/reload.test.mjs)). A restart is the toolbar's button, every
  switch of build target, and the IDE's restart after a compiler crash. `restartCompiler`
  removes what every add-in added (toolbar buttons, shortcuts), hides each tool window's body
  behind `(currently unavailable)`, and ends the compiler with `taskkill /F`, so **no add-in's
  `Class_Terminate` runs and an add-in keeps no state across a restart.** A window added again
  under the same id is the same window, emptied and shown again. So the rebuild loop works
  without ending the IDE: rename the loaded DLL aside (P8 allows it), put the new build in
  its place, restart the compiler. A harness saves little by it (6.6 s against 7.6 s for a new
  IDE); a person keeps the IDE, its open files and layout.
- **The build target picks the compiler, and the compiler picks the folder (P7)**
  ([arch.test.mjs](test/addin/arch.test.mjs)). The IDE remembers each project's target in
  `IDESettings\targetArchitectureMemory` (JSON keyed by project path; a harness IDE reads it and
  never writes it) and opens a project with none in win32. **Switching the target of an open
  project (Ctrl+F1 / Ctrl+F2) restarts the compiler in the other bitness, which loads the other
  folders** (`changedActiveBuildConfig` in `ide/main2.js`). **A shipped add-in needs both
  builds**, installed in both.

### Keyboard shortcuts

Read in `ide/main.js`, measured by P1 and P2: [test/addin/keys.test.mjs](test/addin/keys.test.mjs).

- `KeyboardShortcuts.Add` lowercases the key string and deletes its whitespace. Matching is a
  plain string comparison against `{ctrl}` + `{shift}` + `{alt}` + the key in that order, so
  `{SHIFT}{CTRL}d` can never match.
- **Add-in shortcuts are matched on key-up** (`document.onkeyup`), after the IDE's own
  handling; the built-in bindings run on key-down in a capture-phase listener. The key-up
  dispatches only if the same key's key-down was recorded less than 500 ms earlier.
- **The key-down is recorded only when Ctrl and Alt are not held, so a shortcut containing
  `{ctrl}` or `{alt}` does not fire (P1)** --- unless the same key was pressed on its own less
  than 500 ms before (a record is never cleared). The SDK's own example `{CTRL}{SHIFT}d` does not
  work. The bug is in [BUGS-TO-REPORT.md](BUGS-TO-REPORT.md); the published
  [KeyboardShortcuts](docs/Reference/Built-In/tbIDE/KeyboardShortcuts.md) page has a NOTE.
  **Never use a key with `{ctrl}` or `{alt}` while the P1 bug stands** (increment 11 works
  round it).
- **F1 fires, and is shared with the IDE (P2).** The default keymap binds it to
  `tbHelp_ToggleExpandSignatureHelp` on key-down, which acts only while signature help shows.
  The add-in's `f1` fires wherever the focus is in the IDE's document; the key-down handler
  calls `preventDefault()` and `stopPropagation()` for F1 to F12 (`specialKeyMustNotPropagate`),
  so Monaco's command palette never opens. With signature help showing, both fire, and the IDE
  writes `command failed: "tbHelp_ToggleExpandSignatureHelp"` (a bug of its own, in
  BUGS-TO-REPORT.md). An add-in cannot stop the built-in.
- **A shortcut on a key that types fires as the user types.**
- **Keys with no binding in the default keymap:** Shift+F1, F4, Shift+F4, Shift+F5, Shift+F6,
  F7 and Shift+F12.
- Both handlers return at once while a modal dialog or the rename widget is open. Letter keys
  are named from `e.code` (`KeyD` gives `d`), every other key from `e.key`, so Shift+1 arrives
  as `{shift}!` on a US layout.

### Tool windows

Read in `toolWindowElementAddChild` and `toolWindowElementSetProperty`, measured by P3, P4 and
P12: [test/addin/panes.test.mjs](test/addin/panes.test.mjs).

- **A tool window is part of the main document**, in an open shadow root, not an iframe.
  `toolWindowsById` is keyed by the *second* argument of `ToolWindows.Add`; the root's host is
  `#toolWindow<n>`. A window's content can be taller than the window, and a click under its
  bottom edge lands on the resize handle.
- **A window's id is its identity, and a window given none shares the id `""`.**
  `createToolWindowById` returns the window the page already has under that id, with its body
  emptied. Two windows given no id become one, holding the second's element. So **every tool
  window needs an id of its own** (the published ToolWindows page says so), and a restart does no
  harm to a window with an id.
- **An add-in's toolbar button is `#addinButton-<id>`** inside `#rootMenu2`, its caption as
  `title`.
- **`HtmlElements.Add(id, tagName)` accepts any tag** (`iframe` too); the widget tags
  (`chartjs`, `monaco`, `listview`, `virtuallistview`) become a `div` with extra setup. A parent
  is found with `querySelector(":scope #"+id)`, so ids must be valid CSS identifiers.
- **Showing a window sets its root's `display` to `block`** (`toolWindowSetVisible`), so a
  flex or grid layout on the root is lost. A child of the root with its own `display: flex` and
  `height: 100%`, under a root with `height: 100%`, keeps it.
- **Property sets go straight to the DOM** (`r[a]=e.value`). **A property whose name starts with
  `on` is dropped silently, and the call still reports success** (P4). A step in a property
  path that is an array is called as a function.
- **An inline handler inside `innerHTML` runs as the IDE page's own script (P4)**: an
  `<img src='data:,' onerror='...'>` or an inline `onclick` sees the page's globals
  (`openEditors`). That is the one way an add-in can call the page's internals; see [Open
  decisions](#open-decisions). **Sample 15 relies on it** (`raiseEvent("onClickMatch", ...)` in
  each result). The event travels only from the element carrying the handler. Text from a file
  or the user must be escaped before it goes into such HTML (the HtmlElementProperties page says
  so).
- **Events.** A name the element has as a property or `on<name>` gets a real
  `addEventListener`, and a copy of the event goes back through the compiler, `target` reduced to
  `id` and `value` (`copyEvent`). Any other name is stored as a function on the element
  (`toolWindowElementSetPropertyCallback`); `raiseEvent` climbs `parentNode` to the first node
  with a `rootEventHandler` (a `listview`/`virtuallistview` container, an `AddMonacoWidget`
  widget's shadow root, an IDE dialog). **So `raiseEvent` from plain tool-window HTML throws
  (P12)** (`Cannot read properties of null (reading 'rootEventHandler')`). **The stored function
  can be called directly:** `onclick='this.parentNode.p12Event(event)'`. So: `AddEventListener`
  for a few controls with ids; a list view with `raiseEvent` in its items for a list; the
  direct call for HTML set through `innerHTML` elsewhere.

### Ways to show a page

1. **The external browser**: `ShellExecuteW` from the DLL. Leaves the IDE. (The IDE itself opens
   links with `hostAppObject.Shell('cmd.exe /c start ...')`, which only page script can reach.)
2. **An `iframe` in a tool window --- it works (P3).** No `ide\*.htm` sets a
   Content-Security-Policy and the host DLL names no WebView2 navigation event, so nothing
   intercepts a frame. Lane facts: the frame loads and follows links, the add-in's `"load"`
   listener hears every load, the wheel scrolls it, **keys pressed with the focus in the frame go
   to the page** (F1 there does not fire the add-in's `f1`), and **the page's colour scheme is
   WebView2's (Windows' app mode), never the IDE's**: so a page given no theme matches the IDE
   only by chance, and the help pane passes one (increment 2). The live site works in the frame
   (GitHub Pages sends neither `X-Frame-Options` nor a CSP; no built page has a
   `target="_blank"` link). Not tried: what the host does with `NewWindowRequested` (it might
   start a browser), and a link to a site that refuses framing. The P3 checks that need the
   network or a changed WebView2 stay in scratch.
3. **The IDE's WEBPAGE panel** (`hostAppObject.SetAdditionalWebview2Url`,
   `tbWebpage_ShowPanel`) *(reported)*: page internals only.
4. **The IDE's markdown preview** (`viewFileAsMarkdownPreview`) *(reported)*: it does not know
   our kramdown extensions. A last resort.

**Offline.** `_site-offline/` works over `file://`, and a page served from `http://localhost`
cannot frame a `file://` URL. **The IDE serves any file placed under its `ide\` folder (P13)**
([ideserver.test.mjs](test/addin/ideserver.test.mjs)): the page server
(`bin\twinBASIC_win32.exe --ide=<pid>`) resolves a relative URL against a per-run GUID key. Three
differences from a real server: **a query string makes any request a 404** (so the site's
`theme` parameter cannot be a query on this route), `.html`, `.json`, `.jpg`, `.woff2`, `.mjs`
and `.txt` come with no `Content-Type` (the browser sniffs), and a folder is not a page. **A page
served this way is on the IDE page's own origin**, so its script can reach the IDE's internals.
Writing into the install, which every new build replaces, is the cost, so this route is not
taken: the add-in serves the offline site itself (increment 5).

### What is under the cursor

- **The add-in API gives the editor's text, selection and cursor, and nothing about symbols.**
  Hence the add-in's own word extraction and, for context, the compiler's hover asked through
  the page (increment 3).
- **The compiler's hover knows the package, the container and the kind (P5)**
  ([symbols.test.mjs](test/addin/symbols.test.mjs), asking as the IDE's own code does). It
  returns markdown: a declaration, `___`, a heading ending `in VBA.Interaction`, then the
  `[Description]`. The heading names the package and module for a function, and the
  package and the **interface that declares** the member for a class's member (`c.Add` is `in
  VBA._Collection`; `ToolWindow`'s `Close` is `in tbIDE.IToolWindowV1`, though its default is
  `IToolWindowV3`). Those are the classes' interfaces, not the documentation's page names. Other
  kinds have their own forms (enum, enum-value, constant, local variable; a class or module is
  `in library <name>` when the project's or a type library's); `Declared.ReadHover` is the
  parser (see the comments of `add-in/Sources/Declared.twin`). Some members name **another
  procedure** behind them (`Err.Number` is `GetErrNumber in VBA._HiddenModule`, `App.Path`
  `GetAppPath in VB.HiddenModule2`). A VB control's member is named by its control's interface
  (`VB._CheckBox`), which the `interfaces` map lacks. A member inside `With` is named in full,
  a function called as a statement as in an expression, a comment gets the empty answer. `Debug`,
  `Debug.Print` and a statement such as `Dim` give nothing (the add-in treats empty text as
  nothing); over a procedure's name in its own declaration, hover gives a debug block
  (`TB-DEBUG CODEGEN SIZE: [NOT-READY]`).
- **Go To Definition names the package's own source** (`twinbasic:/<Project>/Packages/tbIDE/
  Packages/VBA/Sources/Interaction.twin`). Each package's own references sit under its `Packages`
  folder again, so VBA is in the tree twice: the package is the name after the last `Packages/`.
  Signature help and completion carry the same `in <package>.<container>` heading.
- **Only page script can ask.** The question is a call on the page's own socket to the compiler,
  answered through a callback; an add-in could only through an inline handler (P4), which [Open
  decisions](#open-decisions) keeps for probes, except for increment 3 and 6.

### Dialogs

- `Host.ShowMessageBox` and `Host.ShowNotification` are drawn in the page, and a harness reads
  and clicks them: a `.modalDialogContainer` (`.modalTitleBar`, `.simpleMsgBox`, a
  `.msgBoxButton` each); a notification's text is the `.msgBoxText` of `#msgBox1`..`#msgBox3`.
- **The IDE calls `alert()` at 37 sites and never `confirm()` or `prompt()`.** An `alert()`
  blocks the renderer, so the harness records and dismisses every one (`attachIde`). One that
  opened before the harness attached cannot be dismissed over CDP ([WIP.Harness.md, Operating the
  IDE and reading it](WIP.Harness.md#operating-the-ide-and-reading-it)).

### IDE state outside the install

- **All IDE settings are in `HKCU\Software\VB and VBA Program Settings\twinBASIC_IDE`**
  (`IDESettings`, `ProjectState`, `RecentlyOpened`, `Window`), shared by every IDE a user and a
  harness run. `IDE_FLAGS` ([tb-ide.mjs](scripts/lib/tb-ide.mjs)) keep a harness IDE from writing
  `IDESettings` and `RecentlyOpened`; it still writes `ProjectState` for its temp projects, so
  every harness tool puts that back (Stage 1, item 3).
- **The `.twinproj` association** (`HKCU\Software\Classes\.twinproj`) points at the newest
  install's `twinBASIC.exe`, and **the IDE rewrites `DefaultIcon` and `shell\open\command` when
  its path differs**, so a copy in `%TEMP%` would point the user's association at a folder about
  to be deleted; [tb-registry.mjs](scripts/lib/tb-registry.mjs) puts it back.
- **`%APPDATA%\twinBASIC`** holds the user's packages and the add-ins folders, shared by every
  install; a compile session writes nothing to it.
- **`SaveSetting` from an add-in writes to the same tree** (`VB and VBA Program Settings\<app
  name>`), shared with any installed copy of the add-in, which is why the add-in runner records
  and puts back every application a lane names (Stage 1, item 7).
- WebView2 profiles: `%LOCALAPPDATA%\twinBASIC\v0` for the IDE (`tbbuild` replaces it per port
  with `WEBVIEW2_USER_DATA_FOLDER`), `%LOCALAPPDATA%\twinBASIC_WebPanel\v0` for the WEBPAGE
  panel *(reported)*.

## The plan

### Stage 0: where the add-in lives

**The add-in's source goes in `add-in/` at the repository root**, as an exported source tree
(`Settings` plus `Sources/*.twin`, the shape `tbrun` takes), so that it diffs as text and stays
outside `docs/`, where the publish allowlist would refuse it. `add-in/` holds the add-in's tree
and nothing else: `stageProject` copies the whole folder and packs the copy, so a probe kept
inside it would be packed into the add-in's project.

**The symbol index is committed there**, as `Resources/SYMBOLS/symbols.json`, a copy of the
docs build's `tB/symbols.json` that a local build rewrites whenever the index changes, to be
committed with the pages ([plugins/twinbasic/addin-index.mjs](plugins/twinbasic/addin-index.mjs)). Built without it,
the add-in loads and says `no index` in its loaded line.

### Stage 1: testing add-ins by machine

Everything after this stage is developed against it. [WIP.Harness.md](WIP.Harness.md) has the
harness side of each item.

1. **One library for starting and driving the IDE:** [scripts/lib/tb-ide.mjs](scripts/lib/tb-ide.mjs),
   shared by `tbbuild`, `tbrun` and `check_examples`. Every CDP call has a time limit and the
   connection dismisses `alert()` dialogs. Ports are Windows' and desktops `tbbroker`'s
   ([WIP.Broker.md](WIP.Broker.md)), so the harness never operates another run's IDE.
2. **A private IDE for every lane:** [scripts/lib/tb-ide-copy.mjs](scripts/lib/tb-ide-copy.mjs),
   [WIP.Harness.md, A private IDE for every lane](WIP.Harness.md#a-private-ide-for-every-lane). A
   copy, not hardlinks: a session writes nothing into its install (P11). The copy's `addins\win32`
   and `addins\win64` are real and empty, so a test add-in never loads into the user's IDE. The
   IDE runs inside a kill-on-close job ([WIP.Harness.md](WIP.Harness.md#the-ide-runs-inside-a-job)).
3. **The registry is left as it was found**, for every harness tool:
   [scripts/lib/tb-registry.mjs](scripts/lib/tb-registry.mjs),
   [WIP.Harness.md](WIP.Harness.md#what-a-run-leaves-in-the-registry-and-putting-it-back). Match
   `ProjectState` paths with either separator (some tools store forward slashes).
   - Every IDE a lane starts gets an `APPDATA` of the lane's own, `<work>\appdata`, and the lane
     checks afterwards that the IDE's add-ins folder is under it (`checkAddinsRoot` in
     `tb-ide-addins.mjs`), so the user's add-ins never load into a test IDE.
4. **Build, then load.** `buildAddin` ([scripts/lib/tb-addin.mjs](scripts/lib/tb-addin.mjs))
   builds into `<work>\out\` for win32 or win64, then `addAddin` puts the DLL in the copy's
   `addins\<arch>`: built straight into `addins`, a rebuild would meet the previous build loaded
   by the IDE doing the building, and a loaded add-in cannot be overwritten (P8).
   [WIP.Harness.md](WIP.Harness.md#building-an-add-in-and-loading-it). One project per IDE: build,
   end that IDE, start the lane IDE on a test project, and its compiler loads the add-in.
5. **Operating the IDE and reading it**, as library calls over CDP:
   [scripts/lib/tb-operate.mjs](scripts/lib/tb-operate.mjs), `readCrash` in `tb-ide.mjs`
   ([WIP.Harness.md](WIP.Harness.md#operating-the-ide-and-reading-it)). The editor is
   `window.editor` given the model of the selected tab (not `monaco.editor.getEditors()`, which
   also returns editors add-ins created *(reported)*); clicks are real mouse presses, since the
   IDE's controls ignore `element.click()`.
6. **No real side effects: `TB_ADDIN_TEST`.** An add-in's URL opener treats the variable, when
   not empty, as a switch: it prints `open <url>` to the DEBUG CONSOLE and starts no browser
   (on a private desktop it would start where nobody sees it and outlive the run). `launchIde`
   sets it to `1` for **every** IDE; `openedUrls(c, { since })` reads the lines back
   ([WIP.Harness.md](WIP.Harness.md#an-add-in-under-test-opens-nothing)). Rests on P10
   ([test/addin/probes/env](test/addin/probes/env), [env.test.mjs](test/addin/env.test.mjs)).
7. **A runner.** [scripts/addin_test.mjs](scripts/addin_test.mjs), lanes in
   [test/addin/](test/addin/), the scenario's API in [scripts/lib/tb-lane.mjs](scripts/lib/tb-lane.mjs)
   ([WIP.Harness.md](WIP.Harness.md#the-add-in-test-runner)). A lane is one scenario file under
   `node:test` in a process of its own with its own port and copy of the install; the runner owns
   the registry, the add-ins' saved settings included, and checks it afterwards. The wrapper is
   `addin-test.bat`, outside every gate and CI, since it needs Windows and an install.

   **Stage 4's code is tested end to end**, through the editor: the help lane puts the cursor or
   a selection on each case and reads what the add-in opened. Word extraction and lookup have no
   tests of their own. If a case comes up that the editor cannot set up, a test project would hold
   those modules and a `[RunAfterBuild]` runner printing one line per case, built and run in a
   lane's own copy rather than by `tbrun` (a `tbrun` under the runner leaves its registry entries
   to the runner, which sweeps only the lanes' folders).

`sample10.test.mjs` and `sample15.test.mjs` check the harness against the shipped samples.

### Stage 2: probes that decide the design

Record every answer in this file with the build number it was measured on. A new question gets
the next number, **P22**. P5, P11 and P13 need only CDP and the file system.

**A probe whose answer something else rests on becomes a lane**: its add-in in
`test/addin/probes/<name>/`, its scenario beside the others, listed in `lanes.mjs`, each test
asserting what the build did, so a later build that behaves differently fails the run and the
failure says what to update. The lanes, and what rests on each:

- [keys.test.mjs](test/addin/keys.test.mjs) (P1, P2): the KeyboardShortcuts page's NOTE and two
  entries in BUGS-TO-REPORT.md.
- [panes.test.mjs](test/addin/panes.test.mjs) (P3, P4, P12, the shared id `""`): the NOTEs on the
  HtmlElement, HtmlElementProperties, HtmlElements and ToolWindow pages.
- [symbols.test.mjs](test/addin/symbols.test.mjs) (P5, P15): Stage 4's context; needs only the
  project in `probes/symbols`.
- [ideserver.test.mjs](test/addin/ideserver.test.mjs) (P13): the offline route.
- [appdata.test.mjs](test/addin/appdata.test.mjs) (P6): the lanes' own `APPDATA`, the FAQ's
  answer on where add-ins go.
- [arch.test.mjs](test/addin/arch.test.mjs) (P7): the Add Ins page's account of which folder
  loads when; the win64 builds `buildAddin` makes.
- [reload.test.mjs](test/addin/reload.test.mjs) (P8, P9): the account of a compiler restart on
  the tbIDE package page and the ToolWindows page.
- [entry.test.mjs](test/addin/entry.test.mjs) (P14): the entry point's NOTE on the tbIDE
  package page.
- [env.test.mjs](test/addin/env.test.mjs) (P10): the rule that an add-in under test opens
  nothing.
- [widgets.test.mjs](test/addin/widgets.test.mjs) (P16, P17): the two routes to hover help.
- [references.test.mjs](test/addin/references.test.mjs) (P20): increment 9's route.
- [parent.test.mjs](test/addin/parent.test.mjs) (P21): the NOTE on FileSystemItem's **Parent**
  and its BUGS-TO-REPORT.md entry.

**P6 puts a DLL where the user's own IDE would load it, so ask before running it against the real
`%APPDATA%`** (the lane points `APPDATA` at a folder of its own). P1 to P7, P9, P10 and P12 to P14
are answered above, under their numbers. The table keeps the other answers.

| # | Question | What it decides |
|---|---|---|
| P8 | Is a loaded add-in DLL locked against being overwritten? **BETA 1007: yes.** Overwriting fails (`EBUSY`) and deleting fails (`EPERM`) while its IDE runs; renaming works; the hold outlasts the compiler's exit by a few tens of ms. | the rebuild loop: build outside `addins`, copy in once the IDE has ended, or rename aside first (P9) |
| P11 | Does the IDE write into its own install folder during a session? **No** (compile, crash, exports, `tbbuild`, `tbrun` leave every file byte-identical, mtimes included); `%APPDATA%` not re-checked. | copies, for safety |
| P15 | Does the compiler say anything about a name's `[Description]`, or a COM type library's help string? **BETA 1007: hover gives it**, after the line naming where the name is declared, for a procedure, member, constant, module variable, enumeration, `Type`, class, module and a type library's member. A procedure with none gets the IDE's tip (`*no further info available. Tip: use [Description("")] ...*`); on a procedure's name where declared, hover gives the code-generation block. Signature help gives the same text. A member of an enumeration has none: a `[Description(...)]` line inside an `Enum` is a member of its own, named by a bracketed identifier as VB6 allows (twinbasic/twinbasic#2465, closed as not a bug). | increment 4: no parser of the project's source is needed |
| P16 | What does hover help through the public API cost, and how long does a widget live? **BETA 1007:** `GetSelectionInfo` 0.5 ms, `Text` 0.2 ms, `AddMonacoWidget` 5.2 ms, `Remove` 2.3 ms; a widget with a column is drawn above its line, stays when the cursor moves, and is removed by the IDE when another file is shown. An add-in has no cursor or mouse event (only `OnProjectLoaded`, `OnChangedActiveEditor`, `OnChangedTheme`, a tool window's `OnClose`, a button's `OnClick`), so it can only poll the cursor. | increment 6: the widget route is not used |
| P17 | Can the page's Monaco take a second hover provider for `twinbasic`? **BETA 1007: yes.** Its text shows in the IDE's own hover above the compiler's, from a synchronous answer and a promise; registered for `"*"` it shows below. A link in it is `<a data-href="<url>" href="">`, and a capture-phase click listener on the window gets the click, and with `preventDefault` and `stopPropagation` nothing opens. The IDE's hover shows after 1,000 ms and is off when *showExtraInformationWhenHovering* is off. | increment 6: the mouse route |
| P18 | What keeps a hover shown while the mouse slides down it past the editor's bottom? **BETA 1007: the IDE**, which draws `.monaco-hover` at `z-index: 1000 !important`, above its dock resizer (`.dockElementResizer`) and drop targets. CDP's mouse reaches the 6 px resizer only in small steps, so the test slides a pixel at a time. | increment 6: nothing in the add-in; the `help` lanes check the IDE |
| P19 | Can an add-in show a window of its own, a Form holding the WebView2 package's control? **BETA 1007: yes** ([detach.test.mjs](test/addin/detach.test.mjs), `probes/detach`). A minimal hand-written `.tbform` builds, given `_className` and `_clsid` on the form and control; `Show vbModeless` gives a top-level window owned by the compiler's process with no message loop of the add-in's own; `NavigateToString` pages post to and from the add-in, and an iframe in it loads an `http://localhost` page; Hide/Show keep the page. **The harness gives the IDE `WEBVIEW2_USER_DATA_FOLDER` and `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS`, the compiler inherits them, and they override the control's own options: left in place the control fails with error `8007139F`** (which of the two, not isolated). With none set the control uses `bin\twinBASIC_win32_noDEP.exe.WebView2`. | increment 7, and the variables it removes under the test switch |
| P20 | Can an add-in learn which packages its project references? **BETA 1007: yes** ([references.test.mjs](test/addin/references.test.mjs), `probes/references*`). `<Project>/Packages`, reached with `For Each` from `Host.FileSystem.RootFolder` (`twinbasic:/`), holds a folder per referenced package, newest first, then VBRUN and VBA (always there); a package's own references are folders in its own `Packages`. A folder is named for the package's project, the key of the symbol index's `packages` map (`VB`, not `WindowsControlsPackage`; `Assert`, not `TwinBasicAssertions`); `VBComDlg`, which only WinNativeCommonCtls references, is the one name the map lacks. `IsPackagesFolder` is true for every `Packages` folder. A package is one folder shared by every list it is in, and its `Path` and `Parent` name the first one found, so only `Name` identifies it. The list is complete at `Host_OnProjectLoaded`; a reference change restarts the compiler. A type library is a file in `References`, not a package. | increment 9 |
| P21 | What does reading `Parent` of the file system's root do? **BETA 1042: raises &H80004005 (E_FAIL) and leaves the target Nothing; BETA 1007 to 1034 crash the compiler** ([parent.test.mjs](test/addin/parent.test.mjs), `probes/parent`, one IDE per case, `TB_P21_CASE`), also under `On Error Resume Next`, each restarted compiler crashing again. The project folder's `Parent` reads, and is the root. On 1042 the lane is judged on a copy patched for the console defect (`bugs/console-cleared-at-open`). | no add-in reads the root's `Parent` (P20's tells the root by its path); the NOTE on **Parent**; a BUGS entry |

### Stage 3: the symbol index, generated by the docs build

The `symbolPlace` task and `symbolIndex`, in [plugins/twinbasic/symbols.mjs](plugins/twinbasic/symbols.mjs), publish
[`/tB/symbols.json`](docs/Documentation/Permanent-Links.md#the-symbol-index), under `/tB/`
because the file is part of the same contract as the URLs in it; its URL is fixed. Format:
[Permanent Links](docs/Documentation/Permanent-Links.md); build side:
[Building](docs/Documentation/Building.md#the-symbol-index) and
[WIP.SiteBuild.md](WIP.SiteBuild.md#the-symbol-index-and-the-drift-guard-on-its-urls). It is emitted as
`assets/js/search-data.json` is, so an installed add-in can fetch a newer one; the add-in embeds
a copy (Stage 0) for when the site cannot be reached.

```json
{ "name": "Add", "package": "tbIDE", "container": "ToolWindows", "kind": "method",
  "url": "/tB/Packages/tbIDE/ToolWindows#add" }
```

`name` as written in source, matched without regard to case; `package` the owning package, `null`
for language keywords and statements; `container` the class or module, or `null`; `kind` one of
`keyword`, `statement`, `function`, `class`, `module`, `enum`, `enumvalue`, `control`,
`property`, `method`, `event` (and `type`, below); `url` the path below the documentation root.

**The entries come from the pages, and the packages annotate them**: an index built from the
packages would carry page-less names (many VB and WinNativeCommonCtls members are inherited and
named in a sentence, or not at all) and put the pages' own layout in the wrong place.

- **From the documentation:** every page's `permalink:` exactly as written. Folder-style pages
  keep their trailing slash, single-file pages do not, so **a URL is copied, never assembled**.
  Canonical URLs only, never a `redirect_from` alias. **A member is either a page or a heading**
  (`Collection.Add` has its own page; `ToolWindows.Add` is a heading, and its URL uses the id
  tbdocs gives it, read from the build and never computed a second time). The `$`, `B` and `W`
  variants share the base page; attributes are `/tB/Core/Attributes#<name in lowercase>`.
- **The reading rules** are in [plugins/twinbasic/symbols.mjs](plugins/twinbasic/symbols.mjs)'s header. **Every
  package page gives at least one entry**; a build names any that stops.
- **`symbols:`**, an optional frontmatter key, names what a page documents when its title
  cannot (the (Default) module is `_HiddenModule`; the comparison operators page documents `=`,
  `<>`, ...). A first heading `# \ and \= operators` must be written `\\=`, since `\=` is a
  markdown escape.
- **From the packages:** [plugins/twinbasic/package-api.json](plugins/twinbasic/package-api.json), written by
  `node indexer/twin-index.mjs derive` ([indexer/lib/package-api.mjs](indexer/lib/package-api.mjs))
  through the scanner [scripts/lib/twin-api.mjs](scripts/lib/twin-api.mjs); committed, because CI
  has no install. It supplies each symbol's package, container and kind, lists the public
  symbols with no page, and supplies each class's default interface, the name the compiler gives
  a class's members (P5). **Regenerate** it when the reference is re-indexed against a newer
  build, and commit it with the pages and the indexer's snapshots. Facts that shaped it:
  - **A package is known by its project name, not its folder's** (`Assert` for
    TwinBasicAssertions, `cefPackage` for all three CEF builds, `AppGlobalClassProject`): that is
    what code writes and hover says.
  - **Visibility cannot be read off one declaration** (a `Public Enum` inside a `Private
    Module`; a `Private Class` a public property returns; a CoClass whose members are on a
    `Private Interface`). Every declared type is kept and marked, a non-public one keeping its
    members only when a public type exposes them, by inheritance or as a public CoClass's
    interface.
  - **`[Hidden]` is not "absent"**: `Module [_HiddenModule]` carries it, and its members are
    globals.
  - **The default-interface map comes from CoClasses**: `interfaces` maps `VBA._Collection` to
    `VBA.Collection`, `tbIDE.IToolWindowsV1` to `tbIDE.ToolWindows`. The interfaces a default one
    extends are mapped too (`mapBaseInterfaces`), except one that is another class's default
    (`IEditorV1`) and one two classes share; with the default alone, a new `V2` took the `V1`
    members' mapping away.

**The gates.** `plugins/twinbasic/symbol-baseline.json` lists every published URL, and a build that loses
one fails (a reworded member heading moves an anchor an installed add-in still holds); a new URL
rewrites the baseline; retiring an entry follows [Permanent Links](docs/Documentation/Permanent-Links.md).
`scripts/check_symbol_index.mjs` (a `test.bat` gate) asserts each derivation rule, scanner trap
and refusal on fixtures. The build's summary counts public symbols no page documents;
`--symbol-gaps <file>` lists them.

**Names that belong to more than one page**, to test lookup against: `FileSystem` (VBA module,
tbIDE class), `Line` (VB control, CustomControls style, `Line Input`), `App` (VB, AppGlobalClassObject
`_App`), `Name`, `Close`, `Timer` (VB control, VBA function), `Add` (`Collection`, `ToolWindows`,
`HtmlElements`, `KeyboardShortcuts`), `Item`.

**Data types** (owner, 2026-10-18) are the one exception to the `/tB/` rule: each type the
summary page's `symbols:` names is a language entry of kind `type` at its `##` section of
`/Reference/Data-Types` (`#long`), which links to `/tB/Core/Long`. With `package` null, `Find`
gives a bare `String` the type before the VBA function, and a hover that names `VBA.Strings`
(F1 on `String(5, "x")`) still picks the function; the help lane has a case for each.

**The offline tree has no copy of the index.** The help archive (increment 5) is the offline tree
less what `offline_archive.skip` in `docs/_config.yml` lists, and `HelpServer` redirects any file
the archive lacks to `SiteUrl()`, because every page's navigation links to those sections.

**Not done: keywords with no page of their own** (`ElseIf`, `Until`, `Step`, `To`, `In`, `ByVal`,
`ByRef`, `Optional`, `As`) are in the index only where a page's title gives them. Adding one is a
`symbols:` line on the page that explains it, a content decision per keyword. Deferred.

### Stage 4: the add-in, in increments

Each increment has its scenarios in the lanes. The site reads `theme=dark|light` and `pane=1` as
query parameters (the add-in cannot reach into a cross-site frame); the IDE's own server
answers a query with a 404 (P13), and the add-in's server (increment 5) ignores it, so they work
offline too. By hand, a new build replaces the loaded one without ending the IDE, by the rebuild
loop under [Loading](#loading) (P9).

1. **F1 to a page**, tested by [help.test.mjs](test/addin/help.test.mjs). F1 takes the selection
   or the name under the cursor and looks it up in the embedded index. One page is shown in the
   help pane; a miss says `No help for '<name>'` through `ShowNotification`; an empty spot puts
   the focus in the pane's search box; several pages fill the results list, labelled
   `Container.Name`, and leave the page as it was.

   **The key is F1**: it fires wherever the focus is in the IDE's window. The one overlap is
   signature help, which F1 also expands or collapses; if that proves a nuisance, Shift+F1 has
   no binding.

   **The URL opener honours the test switch.** It calls `ShellExecuteW`, except while
   `Environ$("TB_ADDIN_TEST")` is not empty: then it prints `open <url>` and starts nothing. At
   load it prints whether the switch is on, and every scenario checks that line before it presses
   anything, so an IDE build that stopped passing the variable to the compiler fails the run
   instead of starting a browser on the private desktop.
2. **The help pane.** The tool window `tbDocsHelpPane`, `TWINBASIC HELP`, holds a search box, an
   *Open in browser* button, a results list and the page in an iframe (P3), in a flex wrapper
   inside the root (showing the window resets the root's `display`). The toolbar's Help button
   shows it with the focus in the search box.
   - **Search** runs on every `input` and `keyup`: names that start with the text, then those that
     contain it, at most 100; text with a dot is matched against `Container.Name`; Enter shows
     the first.
   - **The results** are a list view whose rows carry `raiseEvent("onPick", event, true, <entry
     number>)` as in Sample 15 (P12); only the number goes into the handler, and label and kind are
     HTML-escaped.
   - **The list's height is set by the add-in**: the IDE's list view draws only the rows in view
     under a host that must have a definite height and has none (`createScrollableContainer`).
     `ShowResults` sets it to the row count times `--helpRow`, and `pane.css` caps it at 35% of
     the pane. The row height is whole pixels (the list measures with `offsetHeight`, which
     rounds; 22.75 px rows overflowed by a pixel each and showed a scrollbar).
   - **The line between the list and the page** (Wayne: it ends the list and begins the page) is
     the top border of `#helpPage` and `#helpSummary` while `#helpResults` shows: `2px solid
     color-mix(in srgb, var(--themeToolWindowBodyForeColor) 40%, transparent)`. The theme's own
     border colours are about 1.4:1 on Light, so the owner chose the text colour and 2px. It is on
     the page, not the list, because a border on the list would add to its height, which the
     height tests count.
   - **Open in browser** opens the page the add-in last gave the frame, through `OpenUrl`. A link
     followed inside the frame is not seen (another origin).
   - **Theme.** `Resources/STYLESHEETS/pane.css`, given to `ApplyCss`, uses the IDE theme's own
     custom properties (`--themeGeneralPanelBackColor`, `--themeToolWindowBodyForeColor`, ...), set
     on the IDE's document and inherited by the shadow root, so a theme change needs no code and
     there are no separate light and dark stylesheets.
   - **The page's theme** is the IDE's: `FrameUrl` puts `?theme=` (`Themes.ActiveThemeNameGroup`)
     before any fragment, and the site applies it before its first paint and keeps it in
     `sessionStorage` (the head script in `renderHead`, and `theme-toggle.js`), never in the
     reader's `localStorage` choice; the site's theme button replaces it. Without it the page
     follows WebView2's colour scheme (P3). `Host_OnChangedTheme` gives the frame its page again,
     so a link followed inside the frame is lost. *Open in browser* passes no theme. The lane
     switches the theme with `executeIdeCommand("tbTheme_SwitchToLightMode")` / `...DarkMode`
     (its save to `IDESettings\GENERAL`, `colorTheme`, is stopped by `--no-save-ide-settings`).
     **In the detached window the frame's storage throws** (`SecurityError`, BETA 1005): its
     page is a `data:` URL, so the docs frame is cross-site under an opaque origin. So the head
     script also keeps the theme and `pane` in the frame's `window.name`
     (`tbdocs:<theme>:<1>`, written only by a page given either parameter, read only when storage
     throws) and `theme-toggle.js` mirrors the attribute; without that the page would follow the
     window's WebView2 and a link would lose `data-pane`. The lanes check both places in Light
     and Dark, with the frame's `prefers-color-scheme` emulated to the other scheme
     (`Emulation.setEmulatedMedia`, on the frame's own target).
   - **The page shows without the site's chrome**: `FrameUrl` adds `pane=1`, kept in
     `sessionStorage` like the theme and turned into `data-pane` on the root; `custom.scss` then
     hides the sidebar and the header and centres the page (breadcrumbs and the footer's
     attribution stay). The rules are under `:root[data-pane]` at (0,2,0), because the dark
     compilation re-emits the header's `display: flex` at (0,4,1). *Open in browser* passes
     neither. The lane's pane is narrower than the site's `md` breakpoint, so the wide layout is
     not covered: check it with puppeteer over the offline tree at 500, 900 and 1400 px in both
     themes.
   - F1 pressed while the focus is in the page goes to the page, so a lookup from there goes
     through the search box.
   - **The pane's first floating size** is `min(480px, 85vw)` by `min(640px, 85vh)`, the root's
     `suggestedWidth` and `suggestedHeight`. `toolWindowSetVisible` copies them into the floating
     panel each time the window shows floating when `floatingToolWindowsData` has no place for it,
     which nothing in BETA 1042 writes, so a resize by hand is undone too (BUGS-TO-REPORT.md's
     toolwindow-show-suggested-size), and then centres the panel by its laid-out size, so CSS
     `min()` works. A plain 640px is taller than the page of a 1200 by 900 IDE window at 150%
     (800 by 600) and would be centred at a negative `top`, over the toolbar.

   **The pane has an id of its own**, never none. **And it outlives the add-in**: every compiler
   restart ends the add-in and loads a new instance, which gets the same window back, emptied
   (P9). So the pane is built in `Host_OnProjectLoaded`, every time. The page it showed is kept
   with `SaveSetting "tbDocsHelp", "Pane", "Page"` (add-in-wide). `ToolWindow_OnClose` builds the
   pane again, as Sample 15 does; nothing tests closing it.

   **The lane serves the built site.** With the test switch on, the add-in takes its site from
   `TB_DOCS_HELP_SITE`; `help.test.mjs` serves `docs/_site` on localhost with
   `builder/static-files.mjs`, so each case loads the build's real page, a 404 fails it, and the
   frame is same-site (`Page.getFrameTree` reads its URL). The offline tree cannot be used: http
   cannot frame `file://`. So the lane needs `build.bat` first.
3. **Context: which `Add`?** **The route is the page's socket** (owner): the add-in's own parser
   would have to be close to a whole twinBASIC parser, so it waits, and the socket stands until
   upstream gives the API a call for it. For the name under the cursor, F1 asks the compiler's
   hover about the character the name starts from (`Words.NameColumn`); a selection is looked up
   as it is.
   - **The question** is an `<img src='data:,' onerror='...'>` set as the `innerHTML` of a hidden
     `div` in the pane (P4). Its handler, `Resources/SCRIPTS/hover.js`, which
     `CompilerHover.HoverQuestion` fills in with a question number, line and character (numbers
     only), asks `lspSocket` for `textDocument/hover` on `twinbasic:` + the editor's
     `getFullPath()` and answers by calling the function `AddEventListener("tbDocsHover", ...)`
     stored on that `div` (P12), with a plain object `{ seq, status, value }`. **It answers
     exactly once**: `ok`, `unavailable` (socket not open), `timeout` after 3 s (a request across
     a compiler restart never gets its callback), or `error`. An answer to an older question is
     dropped.
   - **The answer** is read by `Declared.ReadHover` into a name, a package and a container. A
     package the index does not document (the project's own, an undocumented package's, a type
     library's) has no page (increment 4), even where VBA has a `Beep`. When the hover's name is
     the name written (case and a trailing `$` ignored), the entries are those of that package and
     container, the container mapped through `interfaces` or with its leading `_` dropped, else
     those of that name anywhere in the package. When it is not (`App.Path` is `GetAppPath`), the
     plain lookup's entries are kept to the package. No answer to read is the plain lookup.
   - The cases that need the compiler (so fail on `unavailable`) are `c.Add`, `.Add` inside
     `With`, a CheckBox's `Value`, `App.Path`, `Err.Number` and the project's `Beep`.
   - The socket code is in `CompilerHover.twin` and `hover.js`, without comments, so it can be
     replaced whole once the API has a call.
4. **A name with no page** (owner): a user who documents their own code with `[Description]` sees
   it, and is not sent to a page for another name. When the hover names a package the index does
   not document, F1 shows, in place of the frame, the declaration, the description and where the
   name is declared, all from the hover (P15), read by `Declared.ReadSummary`; none says `No
   description.`. *Open in browser* is disabled meanwhile, and showing a page puts the frame back;
   the saved page is unchanged.
   - `ReadHover` also reads `in library <name>`: a class of the project named as a documented one
     does not find that one's page.
   - On a procedure's name where it is declared, F1 says `No help for 'Beep': it is declared
     here`.
   - **The lane's own race.** F1 on the name whose page shows sets the same `src` again, which
     reloads the frame, and until the reload starts the old page looks loaded. `f1Shows` marks the
     page before pressing F1 and waits for a page without the mark.
5. **Offline help**, tested by the lane `help-offline` (owner's choice): the add-in's own
   server, written in twinBASIC, serving one archive embedded in the DLL. The owner's other
   choices: the archive is a resource; the documentation build makes it; the pane uses it when the
   DLL has it and the live site otherwise; the symbol index stays a resource of its own.
   - **The archive** is `add-in/Resources/HELP/site.zip`, gitignored, written from
     `docs/_site-offline` by the `offlineArchive` task of a docs build, once the offline tree is
     complete and before the Gantt chart goes into `BuildInfo.html`
     (`builder/offline-archive-step.mjs` over `lib/offline-archive.mjs`; `--no-offline-archive` skips it,
     and CI never passes that, since the download carries the archive). An add-in built without it
     serves nothing and uses the live site. The offline tree is the one served: its links are
     relative, so they work on any origin.
   - **No inflating in twinBASIC.** A deflated entry is sent as it is, between a 10-byte gzip
     header and the CRC32 and size from the central directory, with `Content-Encoding: gzip`; an
     image or font is stored and sent plain. So the format is fixed by the writer: no zip64, no
     data descriptors.
   - **`HelpServer`** listens on 127.0.0.1 at a port Windows picks, on the add-in's own thread
     (Winsock posts each socket's events to a message-only window, `WSAAsyncSelect`, so there is
     no second thread). It reads the archive with `LoadResDataInternal` once, at project load. A
     path is found as GitHub Pages finds it (`/a/b` is `a/b.html`, or a 301 to `/a/b/` for a
     folder, keeping the query), the query is ignored, every reply closes its connection. It
     prints `serving site.zip, <n> files, at <origin>`, which the lane reads, since the port
     changes with every compiler restart.
   - **The origin is `http://localhost:<port>`, not 127.0.0.1.** The IDE's page is on localhost,
     so a frame on another localhost port is same-site and in its frame tree; a frame on 127.0.0.1
     is not there at all.
   - *Open in browser* still opens the live site.
   - **The lane.** `help.test.mjs` runs twice: `help` builds a copy of `add-in/` without
     `Resources/HELP`, whatever the working tree holds, and `help-offline` builds it with an
     archive made by `writeOfflineArchive`. A page's status is read from the page itself
     (`PerformanceNavigationTiming.responseStatus`). Offline-only cases ask the server from Node.
6. **Hover help**, tested by the `help` and `help-offline` lanes, with the owner's choices: links
   in the IDE's hover under the mouse, behind one *Hover help* checkbox in the settings panel
   (increment 8), off by default, kept with `SaveSetting` (`Hover`, `On`). It shows a link per
   page the name has, at most five, labelled as in *Help: MsgBox function (VBA.Interaction)* (the
   owner's wording; `SymbolIndex.Place`); a click shows that page in the pane, as F1 does. A name
   with no page shows nothing. `SymbolIndex.Pages` is the lookup F1 and hover help share;
   `HoverHelp` raises `Pick` with the page's path.
   - **At the cursor there is nothing** (owner). A widget above the line (P16) covers the line
     above whenever typing pauses on a name, does not look like the IDE's hover, and gives nothing
     the mouse hover and F1 do not.
   - **Under the mouse**, through the page (P17): `hoverhelp.js`, sent through a sink
     (`helpAskMouse`) every time the pane is built, disposes the provider and click listener an
     earlier instance left in `window.tbDocsHoverHelp`, and registers new ones while the box is
     ticked. The provider is for `"twinbasic"`, so the links are the hover's first lines, next to
     the name (the owner's choice; `"*"` puts them below the compiler's text). It asks the
     compiler's hover itself, passes line, column and hover to the add-in, and waits up to 4 s
     for the markdown it answers with. The links point at the live site; a click on one whose
     `data-href` starts with it is taken in the capture phase and sent to the add-in.
   - **The hover stays past the editor's edge** (P18). The editor is created with
     `fixedOverflowWidgets`, and the IDE's `z-index` for `.monaco-hover` keeps the hover while
     the mouse slides down it past the edge. The add-in adds nothing for this; the lanes check the
     IDE's behaviour.
   - **In the lanes**, the floating pane covers the middle of the code editor, so the cases move
     it against the window's right edge before the mouse rests anywhere, and each mouse case moves
     the mouse away at its end (a hover left open covers the toolbar). `test/addin/hover.mjs`
     holds the helpers. **The IDE's page is 1600 by 1000 in every lane** (`Lane.open` fixes it;
     [WIP.Harness.md](WIP.Harness.md#the-add-in-test-runner)): the IDE opens its window at the size
     the user's own IDE last left in `twinBASIC_IDE\Window` (which the harness never sets), and at
     1200 by 900 at 150% the page is 800 by 600, where a centred pane covers the toolbar and
     editor the cases need. The lane's second IDE is opened with `page` 800 by 600 to check the
     pane's first size there (480 by 510, inside the page).
7. **A detached window**, tested by the `help` and `help-offline` lanes (owner's request): the pane
   can be moved to another monitor. The owner's choices: the add-in shows a window of its own, a
   twinBASIC Form holding the WebView2 package's control (P19), rather than a `window.open` from
   the page (page internals, and the host most likely sends it to the browser; not tried), and the
   window holds the whole pane, not the page alone.
   - **Detach**, a button in the pane's bar, hides the tool window and shows `HelpWindow`;
     **Attach** in the window's title bar hides the window and shows the pane. The window is made
     once and then hidden and shown, so its page is kept. It has no owner window and shows in the
     taskbar.
   - **The title bar** (owner) is one row drawn by the page, in place of the Windows caption
     (light even in the dark theme). It is the IDE's tool-window header (`.sectionHeader`,
     `--themePanelHeaderBackColor`, `...TextColor`, the theme's `...Border*`, `...Padding`,
     `...FontSize`, weight 600, the 6-dot grip, 13px, the pane's title), 28px with the dark
     theme's padding and 26px with the light's; the lane compares the bar's colours, font, padding
     and height with the pane's own header. Grip and glyphs are inline SVG in the text colour.
     On the right: Attach (a dock icon), Minimize, Maximize or Restore, and Close, 24px by 20px, in
     `--themePanelCloseButtonForeColor`; the light theme's boxed close button is not copied.
   - **Dragging** the bar moves the window: the page posts `drag` once the left button is down and
     the mouse has moved 4px, or the button has been held 250 ms (as the IDE's own title bar), and
     the add-in calls `ReleaseCapture` and posts `WM_NCLBUTTONDOWN` with `HTCAPTION`, so Windows'
     own move loop runs, edge snapping included. A double click posts `maxrestore`. The form's
     border style is `vbSizableNoTitleBar`, so the edges still resize. Minimize, Maximize and
     Restore are `ShowWindow`; the add-in tells the page `state:max|normal|min` from `Form_Resize`
     and when the page is ready.
     - Windows maximizes a window with a sizing frame and no title bar over the whole monitor,
       taskbar included, so a window procedure put in front of the form's (`SetWindowLongPtrW`, as
       `HelpServer` does) answers `WM_GETMINMAXINFO` with the work area exactly. A maximized window
       with no title bar has no frame taken off its client area (at 150%), so the procedure also
       answers `WM_NCCALCSIZE` for a maximized window whose proposed rectangle is the work area
       with the rectangle as it came. (A window being restored is still zoomed when its
       `WM_NCCALCSIZE` comes, with its own smaller rectangle: only the work-area rectangle is
       answered.) The form's layout does not keep the control at the client area, with anchors or
       without (by 10 and 5 pixels at 150% after maximize and restore), so the tbform has no
       anchors, and the same procedure, also put in front with the Windows title bar, sizes the
       control to `GetClientRect` after the window's own `WM_SIZE` and `WM_WINDOWPOSCHANGED`. The
       lane asks the add-in (the page posts `geometry`, under the test switch) for the client
       area, control and work area in screen pixels. The procedure is taken off in
       `Class_Terminate`.
   - **The X** hides the window, as the pane's X hides the pane, and the help stays detached;
     Attach is the way back. F1, the Help button and a hover link show the window again. F1 and a
     hover link do not activate it, so the editor keeps the focus (`SW_SHOWNOACTIVATE`, also for a
     minimized one); the Help button activates it, as it focuses the search box; a window that has
     to be made is activated (`Form.Show`). Alt+F4 and the system menu's Close (`QueryUnload` with
     `vbFormControlMenu`, cancelled) hide it too. Whether it was shown is kept (`Window`: `Shown`),
     so a hidden window stays hidden after a compiler restart and is not made until asked for.
   - **Show real OS titlebar** (the IDE's option, `showRealTitlebar` in the JSON of the `GENERAL`
     value of `IDESettings`, default `false`) gives the window the Windows caption instead: border
     style `vbSizable`, caption `twinBASIC Help`, no bar drawn by the page, Attach in the search bar
     again. The caption is dark (`DwmSetWindowAttribute(DWMWA_USE_IMMERSIVE_DARK_MODE)`, 20, falling
     back to 19) when `Themes.ActiveThemeNameGroup` is `dark`, and `SWP_FRAMECHANGED` draws it
     again; a theme change applies it again. The add-in reads the option with `RegGetValueW` each
     time the window is shown; the page is told `chrome:custom` or `chrome:native`. Under the test
     switch only, `TB_DOCS_HELP_REAL_TITLEBAR` (1 or 0) decides in place of the registry, so a lane
     never writes the IDE's settings. A form takes a new border style only when something else in
     its frame is set, which setting the caption does (`BaseForm.twin`, `SyncTitlebarFlag`).
   - **Its page** is a shell (`Resources/SHELL/`) loaded with `NavigateToString`, with the pane's
     element ids so `pane.css` applies unchanged; `shell.css` adds what the IDE's document gave the
     pane, and the results are plain `.hit` rows. The page and the add-in exchange `verb:payload`
     strings (`shell.js` lists them); a result the page picks is shown only if it is one of the
     current results.
   - **One state, two views.** The add-in keeps the pane's state either way, and while detached
     sends every change to the window as well. The pane's frame is not given a page while
     detached, so no page loads twice; Attach gives it the page it missed.
   - **The theme**: the window's page has none of the IDE's `--theme*` properties. `ThemeCss` reads
     the active theme's file as the IDE's `buildThemeData` does (`Name: value;` to `--themeName`,
     `/* */` comments, `inherits:` parent first, a theme that inherits nothing and is not Light or
     Dark inheriting Dark), from the install's `themes` folder, then `%APPDATA%\twinBASIC\themes`,
     and sends one `:root` rule. Which folder the IDE prefers when both hold a file of one name
     was not found.
   - **Kept** with `SaveSetting` (`Window`: `Detached`, `Shown`, `Left`, `Top`, `Width`, `Height`,
     in pixels): a compiler restart ends the window, and the new instance opens it again unless it
     was hidden. A saved place is used only if `MonitorFromRect` finds a monitor for it, and only a
     window that is neither minimized nor maximized has a place to save.
   - **Its user data folder** is `%LOCALAPPDATA%\tbDocsHelp\WebView2`, and under the test switch
     `%TEMP%\tbDocsHelp`. Under the test switch only, the add-in also removes
     `WEBVIEW2_USER_DATA_FOLDER` and `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS` from the compiler's
     environment (P19), and starts the control with the DevTools port in
     `TB_DOCS_HELP_WINDOW_PORT` and further arguments in `TB_DOCS_HELP_WINDOW_ARGS`:
     `shoot_docs`'s help setup passes `--force-device-scale-factor=1`, without which, on a display
     scaled to 150%, the page's DOM snapshot is in the display's pixels and Help_Window's SVG is
     drawn 1.5 times too large (the help lane passes none, so it tests the window at the display's
     scale). The `%LOCALAPPDATA%` path is not run by any lane.
   - **The lanes** read the add-in's test-switch lines (`window shown|hidden`, `window state
     max|normal|min`, `window drag`, `window chrome custom|native style <hex of GWL_STYLE>`); the
     real-titlebar case closes the IDE and starts another, the variable being the IDE's
     environment. **Not tested**: the dark caption (no read-back of the DWM attribute), Alt+F4, the
     registry read, maximizing on a monitor other than the primary, and the move itself (the
     harness's desktop has no real mouse).
     **The window's text is in the IDE's font size** (owner, 2026-10-20): `fontsize.js`, put into
     the page by `BuildPane`, sends `--ide-fontsize` to the hidden `helpFont` element now and
     whenever a `MutationObserver` sees the root's style change, and the add-in puts
     `:root{--ideFontSize:...}` before the theme's rule in the `theme:` message, which `shell.css`
     sets the body in.
8. **Settings** (owner's choice): a gear at the right end of the pane's bar, and on the detached
   window's title bar (in its bar under the Windows caption), opens a drop-down panel of settings,
   one label row each. A click outside it, Esc, or the gear closes it; changing a setting leaves
   it open. Each view has its own panel; the settings go through the window's messages. In the
   pane a transparent shade under the panel takes a click outside it. In the window a press over
   the page's frame never reaches the page (the frame is cross-site and in its own process), so
   the window's `blur` closes the panel as well. One lane case points the pane's frame at
   `127.0.0.1` to check the shade with a cross-site frame.
9. **Only the packages the project references** (owner's choice): F1, the hover links and the
   search offer the language's own entries and the packages the project references; an *All
   packages* row in the settings panel, off by default, kept with `SaveSetting` (`Packages`,
   `All`), offers every package. `LoadPackages` reads the references at `Host_OnProjectLoaded`
   from the virtual file system (P20), keyed on `Name`. If the list cannot be read, every package
   is offered, and the loaded line says so. `SymbolIndex.Restrict` limits `Find` and `Search`;
   `FindDeclared` is not limited, since the compiler's hover names the declaring package. F1 on a
   name only an unreferenced package documents says *No help for 'X' in the packages this project
   references*.
10. **How a user gets an add-in with the archive.** The project file is a download, and it is the
    offline add-in (owner). Every docs build, CI's included, packs `add-in/` into
    `tB/IDE/AddIns/downloads/tbDocsHelp.twinproj` in the online tree (`plugins/twinbasic/addin-project.mjs`,
    the `addinProject` task), and *Getting the add-in* links to it first, the source route second.
    It holds the files git tracks, the symbol index of the build that publishes it, and the archive
    that build wrote, so the add-in built from it serves the pages with no internet; CI passes no
    `--no-offline-archive` for that reason. A build that wrote no archive packs none. The offline tree
    holds no copy, and its links to the file go to the website. The reader still builds the two
    DLLs in the IDE. **Not done:** the DLLs themselves, built in CI --- the owner's plan is to build
    them there with everything else, once the compiler runs on Linux there. Why the pack is made as
    it is: [WIP.SiteBuild.md](WIP.SiteBuild.md#the-help-add-ins-project-file).
11. **Every add-in's `{ctrl}` and `{alt}` shortcuts fire** (owner, 2026-10-20), tested by the lane
    `keys-help` (BETA 1010): [keys.test.mjs](test/addin/keys.test.mjs) with the help add-in loaded
    beside the keys probe. `BuildPane` puts `Resources/SCRIPTS/addinkeys.js` into the page through
    a hidden element, as hover help does. Capture-phase `keydown` and `keyup` listeners on `window`
    (running before the IDE's own) record a press made with Ctrl or Alt (not AltGr) and on its
    key-up, within 500 ms, run `addinKeys` for it with the modifiers held at the key-down. They
    also delete the IDE's `realKeyPresses` record of the key (from an earlier plain press), so the
    key-up does not also run as the plain key. The script goes in only while `globalKeyDown`'s text
    still has the guard (see [Keyboard shortcuts](#keyboard-shortcuts)), so a build that fixes the
    bug is left alone; a second run replaces the first one's listeners. The IDE's key-down bindings
    still run beside an add-in's shortcut (Ctrl+- is `tbEditor_DecreaseFontSize` as well). A
    settings-panel row, on by default, kept with `SaveSetting` (`Fixes`, `AddinKeys`), turns it
    off: the script has a `$ON$` switch as `hoverhelp.js` has and runs again at each change. The
    window's panel has its own box, in step through `addinkeys:<1|0>`.
12. **Ctrl+F in the configuration editors** (owner, 2026-10-21). Manage Keyboard Shortcuts and
    Manage Panel Layouts (`showConfigEditor`) edit each entry in a plain
    `textarea.genericMonospaceTextArea` (made again whenever another entry is picked), not in
    Monaco, so there is no find widget to switch on; and `globalKeyDown` returns before the keymap
    while a modal dialog is open. `Resources/SCRIPTS/textfind.js`, put in by `BuildPane`, adds a
    capture-phase `keydown` listener on `window`: Ctrl+F in such a text area puts a find box over
    it, Enter and F3 select the next match, Shift with either the one before, round past the end,
    Esc closes the box (the Visual Studio keys: F3 and Shift+F3 work with the box closed, on the
    last query, and open the box when there is none; Ctrl+F3 and Ctrl+Shift+F3 take the one-line
    selection, else the word at the caret, as the query and search without the box). A match is
    scrolled to by measuring it in an off-screen mirror of the text area (`matchRect`);
    `window.tbDocsTextFind.visible(area)` tells the test whether the selection shows. Each handled
    key is stopped at `window`, so the dialog's own Escape handler never sees it. Focusing the text
    area does not reliably scroll it to the caret. A second settings-panel row (`Fixes`,
    `TextFind`, on by default) turns it off, and the window's box follows through
    `textfind:<1|0>`.

    **Zoom, not done** (owner, 2026-10-20: the IDE's own Ctrl+/Ctrl- and Ctrl+Alt+/Ctrl+Alt- font
    commands are enough for now). WebView2's own zoom is off in the IDE and no host call reaches
    the main WebView2's zoom; CSS `zoom` leaves Monaco at its old width and puts context menus and
    hovers at the pointer's position times the zoom; the font options scale text but not icons or
    controls. Emulated device scaling (what a WebView2 `ZoomFactor` does) is right throughout, so
    whole-IDE zoom needs that host call upstream.
13. **A keyboard shortcut editor** (owner, 2026-11-12: on by default, Table first, the built-in
    group read-only with no actions, conflicts across every active group), tested by the `ide-test`
    lane `keyeditor` (`test/ide/keyeditor.test.mjs`, the script put into the page with no add-in)
    and by the `help` lanes. `Resources/SCRIPTS/keyeditor.js`, put in by `BuildPane` with a third
    settings row (`Fixes`, `KeyEditor`, on by default; the window's box follows through
    `keyeditor:<1|0>`), fills the pane `showManageKeyboardShortcuts` leaves at *Keyboard editor
    coming soon*. It goes in only while that text is in the function's source.
    - **Reached by** replacing the global `showConfigEditor` (main.js is a classic script, and the
      dialog calls it by name) with a function that changes only the call titled *Manage Keyboard
      Shortcuts*: it wraps the options' `getEntryEditorDomNode`, `addNewEntry` and `deleteEntry`.
      The original is kept as `tbDocsOriginal` on the wrapper and in `window.tbDocsKeyEditor`, so a
      second run never wraps a wrapper; turned off, the original goes back and an open dialog gets
      its text area and Edit as JSON box back.
    - **The group stays the IDE's.** The IDE's JSON pane is built as always and hidden; the table
      reads the group from its text area and writes every change into it with an `input` event, so
      the IDE's own `oninput` keeps the dialog's copy and turns on Save Changes. The table edits
      the parsed object in place, so entries keep their order and an untouched entry keeps its
      strings as written. A group that is not a JSON object is shown as text, and nothing is
      written to it.
    - **What the table cannot edit** is listed, never dropped: entries for a command `ideCommands`
      lacks, a value that is not a list (the IDE stops reading the group there, and so does the
      table's layering), and a command with two plain entries or `cmd()`, whose row says to edit it
      as JSON.
    - **The keys are read as the IDE reads them**: the layering is
      `applyKeyboardShortcutsLayering`'s (an argument entry adds unless the argument is empty; a
      value that is not a list ends the group), the codes are `getKeyBindingCodeFromString`'s
      (copied, since it has `debugger` statements), and a captured key is named as `globalKeyDown`
      names it (a key `VirtualKeyCodeLookup` lacks, such as `;`, is refused, as is AltGr). A key
      bound for its release with Ctrl or Alt never runs (`realKeyPresses`), so the table marks it
      and does not offer it.
    - **Conflicts** are codes shared by two commands across the built-in group, every group
      switched on, the group shown and any added in the dialog (Save switches it on), with the
      unsaved text of any group shown. A shared code is marked only when a group of your own gives
      one of the commands that code and the built-in group does not, since the built-in group
      shares keys between commands that apply in different places (Ctrl+X, Ctrl+A); `{ALLEXCEPT}`
      is left out.
    - **The dialog's own key handler** (Enter presses the focused button, Esc cancels outside a
      text box, Tab and the arrows are held) never sees a key from the table, which stops each at
      its own elements; Esc there closes the editor, then clears the search. Ctrl+F goes to the
      table's search, and the table removes `textfind.js`'s bar when it shows.
    - **Its look is the IDE's** (owner, 2026-11-12: fit in with the IDE's controls, and respect each
      theme's shape of button). Its buttons are the dialog's (`--themeDialogButton*`,
      `.msgBoxButton`), so square in Dark and Light and rounded in Aurora, with the theme's focus
      ring. Everything else is taken from the IDE Options and Project Settings dialogs
      (`tips_injectCss`, `tbps_injectCss` in main.js), the same in every theme: the No / Yes control
      for a choice of one, their text boxes and drop-downs, their section title (a 4px `#4271ae`
      bar) for a prefix, option rows, yellow banner for a note and red error line; a plain key is the
      dialog's `<pre>`, and the glyphs are codicons. The pane is white in every theme
      (`.configEditorRHS`), so text and fields are dark on white.
    - **The header's last line**, *ps. in future we'll have a proper editor for this* (owner,
      2026-11-12), is taken out of the options' `info` while the table is on, and put back into an
      open dialog's `.configEditorInfoHeader` when it is turned off.
    - **The descriptions** are `scripts/ide-js/command-text.json`, copied on one line to
      `Resources/KEYS/commands.json` by `ide_js.mjs keymap --update` (compared by `--check` and by
      `test/ide-js.test.mjs`), and put in place of the script's `$COMMANDS$` marker by `ApplyFix`.
14. **A panel layout editor** (owner, 2026-11-12: Manage Panel Layouts in the spirit of item 13, on
    by default). `Resources/SCRIPTS/layouteditor.js`, put in by `BuildPane` as item 13's script is,
    with a settings row of its own (`Fixes`, `LayoutEditor`, on by default; the window's box follows
    through `layouteditor:<1|0>`), tested by the `ide-test` lane `layouteditor`
    (`test/ide/layouteditor.test.mjs`, the script put into a bare IDE with layouts set in the page)
    and by the `help` lanes. Picture `Help_LayoutEditor` from `shoot_docs`' help setup. Facts below
    are from BETA 1042's `main.js`.
    - **Reached** through one replacement of `showConfigEditor` that the scripts share,
      `window.tbDocsConfigEditors` (`hookOf` and `unhook`, the same code in keyeditor.js,
      layouteditor.js and layouts.js): each puts its adapter in `adapters` under its dialog's title,
      or the title, `|` and a name of its own (layouts.js: `Manage Panel Layouts|help`), and the
      replacement calls every adapter for the title before the IDE's function. Neither wraps the
      other's, turning one off leaves the other in, and the IDE's function goes back when the last
      is off. The editor returns a node of its own in place of the IDE's text area, which it holds,
      hidden; turned off, the text area takes the node's place again.
    - **The layout stays the IDE's.** `showManagePanelLayouts` edits a copy of `customPanelLayouts`,
      each entry `{layoutData, floatingData}` as JSON strings; its text area shows `{docked,
      floating}`, and its `oninput` stores `JSON.stringify` of those two members back and turns on
      Save Changes. The editor hides the text area, reads it, and writes every change into it with
      an `input` event; Picture / JSON at the bottom shows the IDE's own text area again. Text that
      is not JSON is shown as text.
    - **How a layout is read** (`restoreDockConfig`): `flexBasis` is `size` (`0%` when missing) and
      `flexGrow` is 1 when `variableSize` is true, else 0. `vertical` makes a `dockGroupVertical`,
      whose members are **side by side**; `horizontal` puts them **one above another**. The editor
      names the directions in words, never by the JSON's names, and shows one size choice that
      writes both fields: *Takes the rest* (`true`, `0%`), *A share* (`false`, a percentage), *Fits
      its contents* (`false`, `fit-content`; the toolbar is forced to it in a `horizontal` group).
    - **The picture** is drawn at the IDE window's proportions (owner), from `rootTop`'s size;
      floating panels at their pixels on the same scale. Tiles are selected by a click, a group by
      the gap round it; splitters drag; the edit box sets direction and size, moves a member earlier
      or later, floats it or removes it. A panel not in the layout is docked by clicking an edge of
      a tile: into the tile's group when the direction matches, else into a new group of the other
      direction round the two. A group left with one member is replaced by it, which takes the
      group's size; a group with no member that takes the rest gives it to its last member.
    - **Use the current arrangement** (owner): a button for a layout of your own, which replaces it
      with `getPanelsConfiguration()` as `saveCurrentPanelLayoutAs` stores it (`docked[0]` and
      `floating`). Cancel undoes it, as any change.
    - **Problems** (owner: a layout without the Editor is one), counted in the status line and
      marked in the list: no `EDITOR`; a panel listed twice; an id that is neither a built-in panel
      nor `ADDIN_...`, which `restorePanelConfiguration` reports with an *unknown panel type* alert
      when docked and `restoreFloatingConfig` turns into a numbered `testDockedElement` when
      floating.
    - **Add-in windows** (owner: offered). An add-in's tool window is `ADDIN_<id>`, the id being
      `ToolWindows.Add`'s second argument (ours `tbDocsHelpPane`). The loaded ones are
      `toolWindowsById`, named by their header. An `ADDIN_` id no loaded add-in has is not a
      problem: applying the layout makes a placeholder with `createToolWindowById`, which shows
      *(currently unavailable)* until the add-in opens its window. Windows given no id all share
      `ADDIN_`, so the editor does not offer them.
    - **The help's detached state is kept per layout, by the add-in** (owner), never in the
      layout's JSON. A member at the top of the dialog's text is dropped at Save Changes; one
      inside a panel's entry survives, and the restore ignores it. But `saveCurrentPanelLayoutAs`
      and the current arrangement (`savePanelsConfiguration`, setting `LAYOUTv2`, written at every
      panel change) are built again from the window by `getDockedPanelConfig` and
      `getFloatingPanelsConfig`, which write only the id, sizes and position, so anything extra is
      lost at the next save; and a later IDE may check the JSON. So: a settings section per layout,
      `Layouts\<name>`, with `Detached`, `Left`, `Top`, `Width` and `Height`, the name as `enc()` in
      layouts.js writes it (`encodeURIComponent` with `!'()*~.` encoded too, since a name may hold
      `\`; the add-in takes only letters, digits, `%`, `-` and `_`). The `Window` section stays where
      the help is now, whichever layout is in use (*Custom Layout (Unsaved)* included); a layout's
      section changes only when it is saved or edited in the dialog.
    - **layouts.js**, put in by `BuildPane` always (no settings row: the add-in's own behaviour, not
      a fix), with the add-in's state in its `$STATE$` marker and later through `update()`
      (`PushLayoutState`): the pane's id, `dpi`, `now` (detached, and the window's place now or last
      left) and `records`. It wraps `setActivePanelLayoutName` and `saveCurrentPanelLayoutAs` and
      sends `applied` or `saved` with the encoded name through `tbDocsLayout` on its hidden element;
      its dialog adapter sends `ask` when Manage Panel Layouts opens, and wraps `saveChanges` to send
      `records` (`keep` and the names left, then a `set` line per record changed) ahead of the
      `applied` that Save Changes causes. `window.tbDocsHelpLayouts` (`record`, `edit`, `dialog`,
      `onUpdate`) is what layouteditor.js reads and writes. The add-in: `saved` records `Detached`
      and the window's place; `applied` with a record detaches (the window shown without activating,
      at the record's place when it is on a monitor and the window is neither minimized nor
      maximized) or attaches; with none it does nothing; `records` writes the `set` lines and
      deletes every `Layouts\` section not kept (`SettingSections`, `RegEnumKeyExW`). Under the test
      switch it prints `layout saved <name> <detached|attached> at L,T,W,H`, `layout applied <name>
      <detached at L,T,W,H|attached|unrecorded>` and `layout records set <n>, removed <names|none>`.
    - **Applying a layout closes every add-in's tool window** (`restorePanelLayout` calls
      `closeAllAddinToolwindows`), and `Pane_OnClose` makes the pane again, which runs layouts.js
      again: a message waits while the sink's tool window is no longer `toolWindowsById`'s
      (`stale`), and the new run sends what the old one held. `BuildPane` hides the new pane while
      the help is detached, since `createToolWindow` shows one a layout docks. **Two IDE defects
      (BETA 1042), worked round in layouts.js:** `removeAllFloatingPanels` first takes a floating
      add-in window that shows out of the page as a built-in panel, and `restorePanelLayout` takes
      the dock out of the page, before `closeAllAddinToolwindows`; closing such a window then
      throws inside `toolWindowClose`, which swallows it, so the add-in never hears of the close and
      its window is gone until the IDE restarts. The wrapper closes every add-in's window with
      `addInEvents.toolWindowClose` first, while all are in the page, as long as the function's text
      still calls `removeAllFloatingPanels()`. And `toolWindowSetVisible` gives a floating add-in
      window its suggested size whenever `floatingToolWindowsData` has no place for it, which a
      layout's floating entry never writes: the wrapper writes each `ADDIN_` entry of the applied
      layout there. Nothing else in BETA 1042 writes there either (`saveFloatingToolWindowPosition`
      is called only from `createToolWindow`'s dead `if (0)` branch), so a resize by hand is undone
      at the next show, which the add-in does not work round. Both are in BUGS-TO-REPORT.md:
      `layout-loses-addin-toolwindow` and `toolwindow-show-suggested-size`, asserted by
      `addin-test.bat --only toolwindow-layouts`.
    - **Pixels.** The add-in places its window in its process's pixels, which are physical (the
      compiler's process is aware of the display's scaling). `ProcessDpi` (`GetDpiForSystem`) goes
      to the page as `dpi`, and the editor converts with `96 / dpi` and the page's
      `screenX`/`screenY`, its top left corner on the screen in CSS pixels. With monitors at
      different scales this is approximate.
    - **The With the Help Add-In box** sits under the heading of the help's panel, floating or
      docked, and of its own window, which the picture draws (dashed, kept inside the picture) when
      the record says *In its own window*; a click on it selects the help's tile or floating panel,
      else `{kind: "own"}`, the box alone. *In this panel*, *In its own window* (from the record,
      else `now`, else `FLOAT_AT`), neither pressed when there is no record, and Left, Top, Width and
      Height. Changes go into `dialog.edits` and turn on Save Changes; Cancel drops them. *Use the
      current arrangement* records `now` as well.
    - **What Detach does to the pane:** `Pane.Visible = False` reaches `toolWindowSetVisible`. A
      docked pane keeps its place, its body hidden and *(currently unavailable)* shown, which the
      picture shows; a floating one is hidden, and `getFloatingPanelsConfig` leaves out hidden
      floating panels, so a layout saved from the window while the help is detached has no help
      pane. The add-in records where the pane was.
    - **Re-attaching in the editor floats the pane** (owner, 2026-11-12): choosing *In this panel*
      for a layout whose help is in its own window takes the pane out of the dock (as *Make it
      float* does), or adds it when the layout lacks it, and floats it at the window's size, placed
      where the window was and kept inside the IDE window. The user can dock it again.

**Lookup:**

1. A selection on one line is looked up exactly as selected.
2. Otherwise take the dotted name under the cursor. Its last two segments are tried as
   `Container.Name` and as `Package.Name` first (`VBA.Interaction.MsgBox`, `VBA.Interaction`); a
   container written with the compiler's leading `_` matches without it.
3. Otherwise every entry with that name. For a bare name, the language's own entries (package
   `null`) win: `Close` is the statement. For a qualified name whose qualifier matched nothing
   (`c.Add`, `Me.Close`), only members count, since a statement cannot follow a dot. Several pages
   left: offer the choice. Entries that share a URL (`CodeEditor.Close` and `Editor.Close`) are
   one choice.

**Word extraction.** Given the line and the cursor's column:

1. If the character at the cursor is not `A-Z`, `a-z`, `0-9` or `_`, take the one before it
   instead (a cursor just after a name takes that name); if that is not either, there is no word.
2. Extend left over those characters **and `.`**, to take the whole dotted chain.
3. Extend right over those characters **without `.`**, stopping at the end of the segment.

A chain cut off on its left by `)` or by nothing, inside a `With`, starts with a dot, which is
dropped: `.Add`. Not handled: string literals and comments are read like code, so a name in a
comment finds its page and a word in a string usually misses; lines joined with `_`; numbers.
`GetSelectionInfo` counts lines and columns from 1, as Monaco does (the help lane's cases depend
on it).

**Settings:** per project through `Project.SaveMetaData` / `LoadMetaData`, add-in-wide through
`SaveSetting` / `GetSetting`, in the shared registry tree ([IDE state outside the
install](#ide-state-outside-the-install)).

**The add-in's own parser**, deferred (increment 3 takes the page's socket instead), and the route
once the socket is gone, if the API never gains a call for it:

- On `Host_OnProjectLoaded` (which runs again in a new instance after every compiler restart, P9)
  go through the virtual file system with `For Each` --- never `Count` and `Item`, because the IDE
  is multi-threaded ([WIP.tbIDE.md](WIP.tbIDE.md)) --- read each source file with `File.ReadText`,
  and record declarations only: `Module`, `Class`, `Interface`, `Enum` and `Type` headers; member
  headers with their `As` types; `Dim`, `Private`, `Public`, `Static` and `Const` with their `As`
  types; `Implements`.
- Before a lookup, read again only the files that changed (`File.IsDirty`, or a hash).
- Resolve `x.Add` by finding the declaration of `x` in scope and taking its declared type.
- Work line by line and skip anything not understood; it is not a compiler. The census notes in
  [WIP.Harness.md](WIP.Harness.md#censusing-every-attribute-at-once) list the traps a line scanner
  meets (attributes that span lines, comma-separated lists, escaped identifiers such as
  `[_HiddenModule]`, comments between attribute groups, `Type As Long` fields).
- Scanning on a background thread is possible. Measure the scan first; a second thread inside the
  IDE's process is the riskiest part of the whole design.

### Stage 5: shipping

- Build both bitnesses, which `buildAddin` does (P7). The documentation page is
  [docs/IDE/AddIns/Help.md](docs/IDE/AddIns/Help.md); its pictures are taken by
  `scripts/shoot_docs.mjs` from `test/addin/helpdemo`, so retake them after a change the pictures
  show. The page's *Getting the add-in* offers the project file the docs build publishes, then
  the source route; update it once the DLLs are built in CI (increment 10).
- Distribution is upstream's decision: the community add-ins list, or bundled with the IDE.
- Take to upstream, with the probe results as evidence: the shortcut bug; a call to open a URL; a
  way to ask the compiler about the symbol at a position, whose answer hover already has (P5);
  tool windows given no id sharing one window. The shortcut bug and the windows are in
  [BUGS-TO-REPORT.md](BUGS-TO-REPORT.md).

## Open decisions

Recommended, and not yet confirmed:

- **Page internals are for probes only, with two exceptions the owner made**: increment 3 asks
  the compiler's hover through the page's socket, until the API has a call for it, and increment
  6's mouse route registers a Monaco hover provider through the page (P17). Otherwise the shipped
  add-in uses the public API and `ShellExecuteW`, and whatever the API lacks is requested
  upstream. `raiseEvent` in a list view's items is another exception, since the IDE's own samples
  use it that way and it is the only way a list view reports a click.
- **Isolation starts with restoring the registry** (Stage 1, item 3), and a private `APPDATA` for
  every lane IDE (P6). A separate Windows account for test runs, the complete answer, which only
  the user can create, comes only if that proves not to be enough.

## Rules

The rules for testing add-ins bind every session and are in
[WIP.md, Driving the twinBASIC compiler](WIP.md#driving-the-twinbasic-compiler) and
[WIP.Harness.md, Rules](WIP.Harness.md#rules).

**A change a user of the add-in would notice gets an entry in `add-in/CHANGELOG.md` and a new
version** (owner, 2026-10-20), in the same commit: `project.versionMajor`, `Minor`, `Build` and
`Revision` in `add-in/Settings`, with `versionAutoIncrement` left `None`, so that a lane's or a
reader's build changes nothing. The changelog lists the add-in's own behaviour, not the
documentation or the symbol index it carries.
