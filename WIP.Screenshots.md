# Screenshots — `shoot_docs.mjs`

The documentation's IDE screenshots go stale with every beta. `scripts/shoot_docs.mjs` retakes
them from a live IDE: every picture of the IDE the documentation holds, annotations included,
and the program windows and web pages that sit beside them. The owner's decisions behind it are marked (owner).
A run is reviewed, and its decisions overridden, with `node scripts/shot_review.mjs`: [WIP.ShotReview.md](WIP.ShotReview.md).

**The code is the description.** `scripts/shoot_docs.mjs` (the setup and shot tables, each with its
comment), `scripts/lib/shot-*.mjs` and `scripts/svgshot/` say how each picture is taken and drawn;
this file keeps the rules, the owner's decisions and the lessons the code cannot state.

## Rules

- **A run that would write under `docs/` is a run of the review session** (owner; `scripts/lib/shot-front.mjs`, [WIP.ShotReview.md](WIP.ShotReview.md#one-way-to-take-pictures), rule 1), and so is one of `replay.mjs` and `chromeshot.mjs`. Typed in a terminal, such a run is handed to `shot_review.mjs` when that is open for the checkout and followed there; otherwise the terminal's process opens the session and runs it as the tool would, staged, its verdicts applied as they arrive. It refuses `--diffs`, `--bundles` and `--against-disk`, which only `--out` elsewhere or `--stage` take.
- **The Windows user name must never be in a published picture**, and a path on the tool's own folder is virtual (owner): how each run checks and rewrites, under [The IDE the tool drives](#the-ide-the-tool-drives) and [Capture](#capture).
- **Every picture is taken in two themes by one IDE, and both must say the same**; **the reference is the picture at git `HEAD` first, then the file** (owner). [Capture](#capture) and [The tool](#the-tool) say how.
- **Settle by a condition, never a fixed sleep, and a picture that shows some state sets it itself** rather than relying on the shots before it.
- **Every setup runs on a private desktop**, started only when a shot in it is selected; `web` is puppeteer's Chrome on one of its own, never headless and never on the user's desktop. `web`, `webpage` and the package-server setups need the network, and never publish.
- No wrapper; outside every gate and CI, as `try-help-addin.bat` is. Run `build.bat` first. Options and exit codes: [The tool](#the-tool).
- **The GitHub pictures of `Documentation/Building.md` are taken by the Chrome extension in `scripts/svgshot/` and by no session** (owner: only the owner signs in to GitHub; no session opens a pull request, posts anything on GitHub or uses the owner's account): [Pictures from a signed-in Chrome](#pictures-from-a-signed-in-chrome). **The folder `scripts/svgshot/` is the extension's root, and Chrome loads nothing from outside it and no Node module**: `capture.mjs`, `annotate.mjs`, `private-words.mjs`, `snapshot-svg.mjs`, `snapshot-trim.mjs`, `font-rules.mjs`, `colour-filter.mjs`, `gradient.mjs`, `util.mjs` and `chrome/` import nothing else, which `test/svgshot.test.mjs` checks by following the imports. **A capture or a bundle never goes under `docs/`**, and what is published is checked for the Windows user name, git's `user.name` and `user.email` and each `find` of `scripts/svgshot/private.json`, which git ignores: by `chromeshot.mjs` before it writes anything, and by `replay.mjs`.

## Open from the full runs

**Delete this section when its list is empty.** Failures of full runs (BETA 1060, 1063) not yet
explained; each passed on a retake.

- **Sample 1b's four Examples, "no browser of it had a renderer window"**: not seen again, under
  load or beside other setups. The error now says what the desktop showed.
- **Waits that may be too short on a loaded machine** (not explained; look again if the next full
  run fails them): `Safe_Mode` and
  `Configuration_List` (the build configuration did not settle), the light `Console_Exe`,
  `Console_Failed` and `Console_Locked` (the DEBUG CONSOLE was not cleared), `PackagePublishing` light ("never
  stopped flashing", the 5 s wait in `floatPanel`), `DTPicker` and VBFlexGrid's
  `ComboEditing_Calendar` (the window stayed inactive), `sample5-excel` (Excel not quitting in
  time). On 2026-12-21 (`1e48478b`), `Safe_Mode`, `PackagePublishing`, both `DTPicker`s and the
  two `ComboEditing` pictures passed two takes plain and three under `--system-load`.
- **A program's File menu that did not open** (`Preview_Window`, the VB package's `Menu_File`,
  `Sample_19`) is explained and recovered: the thread was in the menu bar's loop with no menu
  dropped down, as a bare Alt leaves it, so the `f` of the posted Alt+F was lost. `openFileMenu`
  posts Down then, and prints `[menu] ... opened only when asked again` with what the thread was
  doing. Why the letter is lost is not known; if those lines turn up often, that is next.
  - **`Safe_Mode`**: not explained: a failure said win64 after Ctrl+F2 too, which in every try
    went back to win32. The take prints its own error as well as that of its way back; look at
    both if it fails again.
- **`SignatureHelp` and `SignatureHelp_Expanded`, no signature help after the `(`** (through the
  pipe under `--system-load`, three runs in ten, 2026-12-21): not explained, not retried
  (owner). The completion sent on `(` went out 1 ms before its edit and came back empty. The
  shipped IDE failed once too, under heavy load; the compiler seems to answer against the old text
  when the completion and its edit arrive in one read ([WIP.BugHunt.md](WIP.BugHunt.md), "The
  IDE's requests to the compiler").
  `Breakpoint_Glyphs`, whose folding request went unanswered the same way, asks again by an edit
  undone (`foldingShown`).
- **`CefBrowser_Page`, "the page had not drawn its note after 20 s; events: Create Ready
  DOMContentLoaded"** (full review run with `--drover --share-ide`, 2026-12-21, `b43350e4`, the
  machine shared with another session's jobs): no `JsMessage` came, so the page's
  `postMessage('painted')`, sent from two nested `requestAnimationFrame` calls after `setNote`
  (`test/shots/cef`), never arrived. Passed on the retake. Not explained; a guess is that Chromium
  held the animation frames back while it took the page for hidden. If it fails again, have
  `frmCef` record whether `JsRun` returned and the page's `document.visibilityState`.
- **`ComboEditing_DropDown`** failed once ("there is no window") and passed since.
- **`f48a7254`, "OLE Guid and interface definitions stayed ticked"** (full run, 2026-12-21,
  `ae7e4007`): `untickPackage`'s click left the row ticked for its 30 s. `package-server` passed
  two takes whole beside each other right after. If it fails again, print the rows
  (`packageRows`) and where the click landed.

## What there is to retake

Every menu, dialog, panel and editor view of the IDE is HTML in the IDE's page, so all are
reachable over CDP; annotations are drawn on top by the tool, and a composite is assembled from
several clips. Running programs' windows and a few web pages are taken beside them.

### Pictures still outside the tool

- **The six GitHub walkthrough pictures** of `Documentation/Building.md` (compare-changes,
  create-pull-request, merge-pull-request, confirm-merge, choose-workflow, run-workflow): the
  owner's to take with the Chrome extension, signed in (owner, 2026-11-05;
  [Pictures from a signed-in Chrome](#pictures-from-a-signed-in-chrome)); no agent touches them
  or their prose. They show base `main`, the merge's target, the workflow's present name, and
  no e-mail address in confirm-merge.
- **`packPublishPackage1`**: `packagePublisherPublish` opens the sign-in form when no publisher
  is signed in, and a package is never actually published, so the old file stays.
  **`packPublishComplete1`** is the result of a real publish, so it stays too.
- **`favicon.png`** is never changed by this work (owner).

## Decisions (owner)

- **One tool.** `shoot_docs.mjs`; the help add-in's pictures are one setup among the others.
- **2x pictures, shown at half size**: every retaken picture gets `{:width="W" height="H"}` (half
  its pixel size) on its page, as `docs/IDE/AddIns/Help.md` has. A JPG retaken becomes a PNG.
- **Menus are transparent cut-outs**: the bar item and its drop-downs opaque, the rest alpha 0.
- **Annotations are redrawn by the tool in one house style**, anchored to what they point at,
  including the ones that only repeat the prose.
- **Composites are assembled by the tool** from element clips.
- **A blur hides what a picture must not show and cannot leave out** (owner, 2026-12-08): the
  start of a path, through the Windows user name, where a program shows a path it was given and
  no virtual path can stand in for it (Sample 5's COM Add-ins dialog). **A blur is for a PNG
  only, never an SVG**: an SVG keeps its text as text, under any blur drawn over it.
  `scripts/lib/shot-blur.mjs` blurs; a take that blurs marks its result `blurred`, and
  `shoot_docs.mjs` refuses an SVG of such a picture. Where the blur goes is proven, not guessed:
  [The Office hosts' pictures](#the-samples-pictures-office-hosts).
- **Pages are drawn in software** (owner, 2026-12-14): `--disable-gpu` for every IDE's WebView2,
  the help window's and the web setups' Chrome, so that a picture does not depend on the graphics
  card or its driver: [Software rendering](#software-rendering).
- **`fafaloneIDEscreenshot1.png`** (a community author's own annotated picture) and its downscaled
  copy are not used: a project-made full-IDE feature map with the same labels stands in their place.

## The IDE the tool drives

- **Fixed device scale.** `--force-device-scale-factor=1` in the WebView2 browser arguments
  (`Lane`'s `browserArgs`) gives `scale100` and integer sizes; `Emulation.setDeviceMetricsOverride`
  at `deviceScaleFactor: 2` then gives a clean 2x. Without it the page takes the host's scaling.
- **No-project start.** `Lane.openNoProject()` starts the IDE at its splash and New / Open
  Project. The lane's copy of the install leaves out `projects\`: a setup that shows the templates
  and samples copies `projects\` into the lane's copy.
- **Theme** (owner). Every picture is taken in the dark theme (`tbTheme_SwitchToDarkMode`) as
  `X.png`, and in the **Light** theme (`tbTheme_SwitchToLightMode`, not Classic) as `X.light.png`
  beside it. Pages are not edited; the build pairs the files by name
  ([WIP.Build.md, Pictures in two themes](modules/twinDocs/WIP.Build.md#pictures-in-two-themes)); the PDF has the
  light ones only. Drop-downs and dialog bodies are light in every theme. Light lays the window
  out a few pixels differently, so a light picture can be a few pixels off the dark one's size.
- **Opening things.** Menus open on a real mouse press on `#rootMenu<Title>`; submenus on a real
  mouse move onto the item (~500 ms). Dialogs by `executeIdeCommand`, closed by a real click on
  their Close / Cancel / OK button.
- **The New / Open Project dialog**, from BETA 1033, is `#fp2root` (`fp2-*`, the module at the end
  of `ide/main.js`). A card or row carries its item as `fp2Item` (`name`, `projectPath`): a
  sample's card shows its name without "Sample N.", so the tool finds a sample by `fp2Item.name`
  and anchors on the name as drawn (`SAMPLE_TITLE`).
- **What the user's machine leaks into a picture**, and the answer for each:
  - the recent-projects lists (twinBASIC and VB6) read the user's registry: every tool's IDE has
    them answered by the defaults hook (`scripts/lib/tb-defaults.mjs`), from the page's
    `window.__tbRecents` and `window.__tbVb6Recents`, or empty, nothing read or written. A shot
    sets them before it opens the dialog (`setRecents`), and that dialog's remembered section
    (`NEWFRONTPAGE`) is neither read nor saved (`PAGE_DEFAULTS`);
  - the IDE's settings and About's licence line: [Machine state in the pictures](#machine-state-in-the-pictures-owner);
  - the Windows user name: the page's visible text, text boxes included, is searched before the
    first capture and again when a capture is chosen, with the SVG under `--svg`, and for a
    program's window the texts of the window and its children; the run fails when it is there.
    The page can draw again in between (Project Settings puts the real build path back over the
    template a shot had set), so a shot that sets a value types it (`input` and `change`), and the
    `settings` setups open their project with the templates' own build path (`startSettings`).

## Capture

### Software rendering

Every page a picture is taken of is drawn with `--disable-gpu` (`NO_GPU` in `shoot_docs.mjs`: in
`BROWSER_ARGS`, in `TB_DOCS_HELP_WINDOW_ARGS` and in the web setups' Chrome). Office's windows are
captured as Windows draws them and are not affected.

- **Why:** with the GPU a capture waited for the compositor (1.0 or 2.0 s now and then; focus
  emulation, `Page.bringToFront` and the like did not remove the waits); in software a capture
  takes 18 ms and two captures of a still page agree at once.
- Pictures differ from a GPU's only in grey levels at the edges of text, icons and resampled
  bitmaps. Software drawing still differs between machines (Skia picks its code by processor, and
  the WebView2 build and fonts count), but not by driver.

### The clip and the capture

- **Modules usable outside Node** (owner, 2026-12-19): `shot-change.mjs`, `shot-caption.mjs`,
  `shot-settle.mjs`, `shot-geometry.mjs`, `shot-page.mjs`, `shot-menus.mjs`, `shot-theme.mjs`,
  `shot-panels.mjs`, `shot-explorer.mjs`, `shot-tabs.mjs`, `shot-code.mjs`, `shot-tooltip.mjs`,
  `shot-shown.mjs`, `shot-build.mjs`, `shot-open.mjs`, `shot-debug.mjs`, `shot-recipes.mjs`, `png-decode.mjs`, `tb-input.mjs` and `tb-editor.mjs` in `scripts/lib/`,
  `quiet.mjs` and `annotate.mjs` in `scripts/svgshot/`, and what they import, load in a web page as
  they are on disk. This repository's copy is the only one, so a change to one of them is a change for every user of it. They import only by relative
  names, written as statements, and use no `Buffer`, `process`, dynamic import, `import.meta` or
  top-level `await`; what needs Node is passed in (`settleCapture`'s `decode` and `sleep`,
  `shotRecipes`' `capture`, `report` and `userPattern`) or is
  in a module beside it (`shot-change-png.mjs`). `inDialog` takes the caller's own wait for the
  dialog as `settle`. A connection `c` given to one has
  `evaluate(expression, {awaitPromise, timeout})`, which returns the value and throws what the
  page throws, and `send(method, params)`, which returns the DevTools result.
  `test/svgshot.test.mjs` follows their imports and refuses the rest.
- **Opaque clip**: `Page.captureScreenshot` with a clip snapped outward to whole device pixels.
  Dialogs clip `.modalDialogContainer` (its 40 px shadow falls outside). **Cut-out**: a style
  sheet makes the page transparent and hides all but the kept elements, plus
  `Emulation.setDefaultBackgroundColorOverride` to alpha 0; both undone after. **Quiet page**:
  the style sheet against carets and animations goes into every shot, opaque ones included.
- **Write only on change.** The tool prints, for each picture, the `{:width height}` its page
  should have and warns where the page disagrees; it does not edit markdown.
- **A capture is not byte-stable.** `Page.captureScreenshot` of an unchanged screen alternates
  between versions a few grey levels apart (shadow edges, scaled bitmaps, rounded corners);
  `captureBeyondViewport` and `fromSurface: false` are stable but drop the scrollbars and the
  cut-outs' alpha, so neither is usable. So `capture` has no rest: it captures back to back until
  one equals the file on disk or two in a row agree, and a picture that has not changed costs one
  capture. **A picture two captures agree on that is within the picture's noise rule of the file is
  final too** (owner, 2026-12-20): the rule is the manifest entry's whole one (`pngRule`), so the
  file stays and the run reports noise. **A picture two captures agree on that is beyond that
  noise is not kept at once** (owner): `capture` captures on at `CAPTURE_GAPS` until one equals
  the file or 5.5 s have gone, and keeps the last two that agreed, because a raster drawn in
  several versions that turn over in the idle time between captures (the striped ground round a
  designer; About's gradient boxes) and a state still on its way when the shot's condition is met
  would otherwise fail a second run. With no two agreeing in 5.5 s, the last two within a
  capture's noise of each other (`withinNoise`) are taken, and the run's log says so (owner,
  2026-12-12); with none within noise either it fails. The settling is `settleCapture`
  (`scripts/lib/shot-settle.mjs`). So a picture is rewritten when the IDE draws something
  different, not when the noise flips. Under the full parallel load a run may settle on the other
  version of a picture and keep it through every capture, so longer captures do not help; so
  **a picture within a capture's noise of its file is left as it is** (`nearly`; `withinNoise` in
  `shot-change.mjs` has the limits), reported `unchanged but for a capture's noise`, with a
  `.noise` picture under `--diffs`. The same test decides that a light picture is the dark one.
- **A picture's two themes say the same.** A shot's passes show one state in two colours, so a
  picture whose text differs is a wrong state, not the theme, and fails as one of another size
  does, naming the words on each side, and is not kept (`runJob`, with or without `--svg`).
  `TEXT_IN_CLIP` reads the page, not the SVG, as each capture is chosen; `themeTextDifference`
  (`scripts/lib/shot-policy.mjs`) ignores white space and refuses only what one side has `whole`
  and the other shows none of, since Light lays a window out a few pixels differently. A
  composite's layer is not read; its parts are. A shot whose words must differ says so in
  `themeWords`, naming them (`SHOWS_ITS_THEME`). A window taken once has no pair.
- **The tool's folder is virtual in a picture** (owner). Nothing writes at a drive's root, so
  `PACKAGE_ROOT` is `TOOL_ROOT`, `%TEMP%\tbshots\<pid>` (under Drover in the job's own folder,
  as the owner proposed, 2026-12-20; removed at the end of a run), and every picture shows it as
  `SHOWN_ROOT`, `C:\tbshots`, which is never created (`scripts/lib/shot-root.mjs`). The rewrite
  is installed before a project loads and again by `capture`, for a page that has reloaded; the
  DOM's text setters and `TEXTtoHTML` rewrite at once, because the console measures a row in the
  task that writes it. A text box's value is rewritten just before each capture and put back
  after, so that the page never reads the shown name back and acts on it. A capture fails when the
  real folder is in the page's text, its text boxes, the SVG or a window's texts: what cannot be
  rewritten is fixed, and the guard is not relaxed. `startTidy` sweeps the folder's
  `ProjectState` entries.
- **Every picture shows the build as 1234** (owner, 2026-12-18), so that a picture does not
  change at a new BETA with nothing else changed: `BETA 1063` is shown `BETA 1234`, and the
  compiler's version `0.15.1063` is shown `0.15.1234` (`SHOWN_BUILD`, `buildPattern` in
  `scripts/lib/shot-build.mjs`). The page's `tbVersionInfo` is left alone (the IDE puts it in a
  problem report it copies). Only the build the IDE runs is rewritten, and only after `BETA` or
  as a version's third number, so a page that names another build keeps it. A capture whose page
  or SVG still shows the build is reported in the run's lines, not failed; the page's text is
  read in the clip, and a frame's in its own view, since a help page in the pane names builds in
  callouts below what the picture shows (MsgBox's). A `png.ignore`
  rectangle is not drawn over the build.
- **Every picture shows the tool's own times and the tool's own folder for the run's** (owner,
  2026-12-18), by the same rewrite (`SHOWN_TEXT` in `shoot_docs.mjs`, the patterns in
  `scripts/lib/shot-time.mjs`), for the same reason:
  - **A DEBUG CONSOLE line's time** is `SHOWN_CONSOLE_TIME`, `16:41:58.204`. A shot that sets other
    times names them to `consoleTimePattern`; what a CodeLens or a console run took is set by the
    shot (`fixTimeTaken`). **The import log's start time** is `SHOWN_IMPORT_TIME`.
  - **The run's folder** (`RUN_ROOT`, `%TEMP%\tbshoot-docs\<pid>`) is **not** rewritten, and must
    not be: the tool reads the build log back from the page (`buildProject`) and starts the
    program it names, which fails with "CreateProcess failed: The directory name is invalid". So a
    setup whose picture names its project's file opens it on a folder of the tool's own
    (`runFolder`, removed by `endBuilding`). A capture that still shows the run's folder is noted
    (`noteShown`); outside Drover it holds the Windows user name, which is refused.

  **A running program's window** is drawn by Windows, which no page rewrite reaches: the samples'
  times are pinned in their exported copy instead (`pinSampleClock`).
- **The reference is the picture at `HEAD`, then the file** (owner; `pictureFate` in
  `scripts/lib/shot-revision.mjs`). Compared with the file alone, a picture drifts from `HEAD`
  over the runs of one retake, each step within noise of the file before it. So `capture` stops
  at a capture equal to `HEAD`'s picture or the file's, and `keep` compares with `HEAD`'s first:
  within noise of it (or equal), the file becomes `HEAD`'s bytes, reported `restored as HEAD has
  it`, and its SVG goes back to `HEAD`'s (`restorePictures` in `scripts/lib/shot-apply.mjs`). A
  picture `HEAD` lacks has the file as its only reference. `--against <rev>` takes another
  revision, `--against-disk` turns it off; `--cleanup` applies the same rule with no IDE.
- **A shot may name where the page flickers of its own accord** (`unsteady` in `capture`'s
  options): a list of `{on, pad}`, `on` an annotation anchor and `pad` how far round its box in
  CSS px. Every comparison leaves those pixels out, and a capture that matches the file outside
  them keeps the file's bytes. Use it for a pixel no condition settles, as small as the element
  allows (the cases are in `shoot_docs.mjs`: the WebView2 download page's Version arrow, the
  "See your logo here!" boxes (owner; `VIP_GOLD_SPARES`), the GitHub release's relative time
  (owner), the splash's rounded corners in dark (owner), Designer_TabIndex's circles (owner;
  `tabIndexRings`)). A shot without it compares byte for byte. **Never use it for what differs
  between runs and shows**: the file keeps the old pixels there, and an SVG written in a later
  run would show the new ones beside them. Settle it instead: every project a setup opens has
  one id, `DOCS_PROJECT_ID` (Lane's `projectId`).
- **Settle by condition, not by sleep.** Fixed sleeps would be most of a run (a closed menu leaves
  a 2x8 px empty `#contextMenu`, so a wait for it to vanish always runs out its 2 s). A menu is
  closed when it holds no items; a dialog is still when a MutationObserver has seen no change and
  its images and fonts are loaded; a floated panel when `.flashElement` is gone; a help page when
  its fonts, images and body are settled. The page size is set only once `body` has its `scale100`
  class.
- **A picture that shows state sets that state itself** rather than relying on the shots before it,
  so a picture is the same whichever IDE or order takes it.

## Annotations

An SVG layer `scripts/svgshot/annotate.mjs` adds to the IDE page above everything before the
capture and removes after it, the clip growing to hold it. Anchors, primitives and their options
are in that module.

**House style** (CSS px at 1x): one red, `#E5252A`; 3 px strokes, round caps and joins, with a
1 px white halo; one solid triangular head, 5x the stroke long; boxes and rings 3 px with 4 px
padding; labels in the page's font (Segoe UI) 600 at 15 px on a pill (dark red `#8E161A` with
white text over dark UI, white with red text over light); badges a filled red circle of 22 px
with a white bold numeral. No hollow block arrows, no hand-drawn strokes. **A label's tone follows
the theme** unless the shot names one; one over a drop-down or a dialog's body, light in every
theme, says `tone: "light"`.

**Composites** (the five CustomControls code-to-property pictures, `Editor.png`,
`DebugConsole.png`): each part is captured as its own clip; the tool then lays the parts out in a
full-window layer in the same page, maps each part's anchors through its placement, draws the
overlay across, and captures the layer.

**Torn menus** (`scripts/lib/shot-tear.mjs`; Menu_View_PackagePublishing): the owner's choices:
each tooth 4 CSS px deep and 10 wide, the tear 6 wide, and **each tear cut through a row of text**,
3 px from its middle away from what is kept, never through the space between rows: the drop-downs
are near white in every theme, and a tear there reads as a gap in the border only. The same in
both themes. The tear is a CSS mask on the body, not on the menu (a mask shows nothing outside its
element's border box, and the menu's 1 px outline lies outside); svgshot draws it
(`bench/torn-menu.html`). `tearBelow` cuts off any part of the window by one such tear.

**Native `<select>` lists** open in an OS window no CDP capture holds: the tool draws a replica
list from the select's options, styled as the IDE's own pop-up list, beside the select.

## The tool

`scripts/shoot_docs.mjs [--only <regex>] [--out <dir>] [--ide <path>] [--jobs N] [--diffs <dir>] [--svg] [--against <rev> | --against-disk]`,
Exit codes: 0 every picture written or unchanged, 1 a picture failed, 2 the tool could not run,
3 not put back.

- **Cleanup** (owner): `shoot_docs.mjs --cleanup [--dry-run] [--only] [--out] [--against]`
  starts no IDE and no browser. Each PNG git reports modified against `HEAD` that is within noise
  of `HEAD`'s is reset to its bytes, with its SVG; added and deleted PNGs, one beyond noise and one
  whose SVG alone changed are left alone. The IDE options are refused with it. One noise rule: the
  capture's `nearly`, `--cleanup` and the review tool all call `withinNoise`
  (`scripts/lib/shot-change.mjs`).
- **The journal** (owner, 2026-12-13): what a run changes on the machine is written first to
  `tbshoot-docs-journal\<pid>.json` in the user's own temp folder (`homeTemp`, never the run's
  `TEMP`, which under Drover is the job's own and emptied with it; `scripts/lib/shot-journal.mjs`),
  each entry dropped as the run puts it back itself. A dead run's journal is put back by the next
  run before it records anything of its own, unless another run is alive, and by `--recover`.
  Kinds: `settings` (the add-ins' SaveSetting keys, written back only when they hold nothing or
  what the run left in them; owner: "Restore only when empty"), `remove` (the run's own folder;
  refused outside a temp folder), and for the Office setups `traces`, `key` and `registration`.
  A killed run's built DLL is gone with its folder, so `registrationPlan`
  (`scripts/lib/sample-host.mjs`) deletes instead the keys added since the setup's snapshot whose
  values name a temp folder, and writes back a key that was there before. These wait while any
  other run of the harness is alive (`othersAlive`). Why it exists: under Drover a kill is an
  ordinary end, and the end-of-run restores do not run then. Not tried: a killed run of an Office
  setup itself.
- **Setups**: one IDE each. The table in `shoot_docs.mjs` lists them (`--list` prints the shots);
  a setup is `{name, start, prepare}`, with `closing` to read what only its page can say before
  the IDE ends, `end` to check or give back what it holds after, and `noPage` for a setup with no
  IDE page, whose `start` returns a stand-in for the connection and whose shots are `once`. Every
  add-in a setup loads has its `SaveSetting` key (`tbDocsHelp`, `GlobalSearchAddIn`) snapshotted
  and emptied as the setup starts and restored once its IDE has ended, one such setup at a time
  (`takeSettings`). `global-search`'s results list is told through its own `notifyChangedItem`
  that every row changed once a search settles (owner), since it keeps a row's height from its
  first measure and under load a thumb shows over two results that fit. The `designer` setups set
  the page's `currentDPI` to the 2x ratio, or the IDE's 5 s DPI check covers every designer with
  RESYNC.
- **Jobs**: `--jobs N` (default 6) runs setups at once, each IDE in a slot of its own from
  `tbbroker` with a DevTools port Windows picks, and splits the big setups into parts (`PARTS`),
  queued longest first by `JOB_SECONDS`. `JOB_SECONDS` holds a full run's times (BETA 1052, under
  Drover); measure again when a full run's `result.json` shows a job far from its figure. A full
  run that should not wait on other projects is started when Warden has nothing else
  (`python -m drover status`). `--jobs 1` runs one IDE per setup in table order. Per-run state
  lives on the connection (`c.shot`), never in module variables.
- **Shared IDEs, the default of a staged run** (step B of the launcher work; owner, 2026-12-21:
  over the port and the pipe alike, capped groups; made the default after the full review run of
  `b43350e4` with them changed no picture). `--no-share-ide` gives each setup an IDE; a run
  without `--stage` always does; `--share-ide`, once the opt-in, is kept and does nothing (owner).
  The setups of `SHARED`,
  whole ones only, go in groups of at most `SHARE_SECONDS` of `JOB_SECONDS`, a group one job and
  one Drover unit. `Lane`'s `share` opens the next project the page's way (`switchProject` in
  `tb-session.mjs`). `backToStart` puts the page back as the IDE started before each later
  setup; `sharedRefusal` refuses the run if a setup of `SHARED` gains what cannot share. The
  theme's root properties are put back too: the IDE's theme switch leaves `DialogNavBarBackColor`
  from Light (WIP.BugHunt.md, "The IDE's themes"), which made Project Settings' dark pictures
  differ. With that, 2026-12-21: every one of `SHARED`'s 258 pictures byte-identical to one IDE a
  setup's, over the port, and through the pipe but `oHpCiV1`, whose shot now sets the editor's
  focus itself (`constantsShot`).
  Timed with `shot_ab --compare share` over the port, every `SHARED` setup, three rounds each way
  (2026-12-21, BETA 1063): IDE time 10.3 to 10.7 min one IDE a setup, 9.9 to 10.4 shared; wall
  168 to 178 s against 158 to 166; the compiles' own time 49 to 56 s against 41 to 45.
- **Under Drover** (owner, 2026-12-13; [WIP.md, Lanes](WIP.md#lanes)): `jobs/shots.job.json` runs
  `shoot_docs.mjs --drover`, its command line in `SHOOT_DOCS_ARGS` (as the job's parameters it
  would key Warden's history of each unit by the selection). **`--drover` has two sides.** Started
  outside Drover, the process takes no picture: once the session has had its say, it runs
  `python -m drover run jobs/shots.job.json --echo json` and stands in for it
  (`modules/twinDocs/scripts/lib/lanes.mjs`, `scripts/lib/shot-drover.mjs`; the stand-in's `stop` handling and exit
  codes are in that module). Started by Drover (`DROVER_SPEC`), the process is the run: its jobs,
  cut into parts as with `--jobs` above 1, are its Droverish units, served with `slots` = `--jobs`
  by `modules/PicoLanes/node/drover.mjs`. A unit expects its `JOB_SECONDS`, takes one lane, has a
  wall limit of six times that (at least 600 s), and fails when a picture or its setup failed.
  When Drover ends the process, the job file's `"leave": 45` gives it time: each unit's `signal`
  aborts, no further picture is taken, and the IDEs end and the registry is put back as at a
  stopped run's end. The four Office setups and `building-ax` ask for `tbdocs-office-host`, so that
  Warden runs them one at a time; the setups that empty an add-in's saved settings ask for
  `tb-addin-settings`, which the add-in and IDE tests hold too. **Two runs may overlap** (owner,
  2026-12-20), from one checkout or two, and a job of another project may run the tool if it
  declares those two resources: a run's folders are in its job's own, its journal is named for its
  process, and what else it changes on the machine is under one of the two. A run outside Drover
  holds neither. The process exits 0 once its units are reported, and 3 when the registry is not
  put back. Under Drover stdin is Droverish's, so no `stop` line is read there. The Office
  setups' DLL copies go in the user's own `TEMP` (`OFFICE_TEMP`, `homeTemp`), never the job's, so
  that the path the dialogs show, and its blur through the user name, are what they are outside
  Drover. The tbbroker shared service of Lanes is not declared: its holder would start the broker
  from Lanes' own copy of the executable, and our client starts the installed one when none
  answers. Not measured yet: how many lanes an IDE really uses.
- **Diffs**: `--diffs <dir>` (never under `docs/`) writes, for each picture that differs from the
  file on disk, the committed picture, the new one and an amplified difference map side by side
  (`scripts/lib/shot-diff.mjs`); `.noise` for one left as it is, `.restored` for one put back.
- **Shots**: a table of `{out, setup, take, annotate?}`, `out` the picture's path under `docs/`;
  `--only` matches it or its `.light.png`, and selects the shot in both themes. `take(ctx)` brings
  the IDE to the state and returns the clip (or the parts of a composite). A shot of a program's
  window says `window: true`, and one whose take and table disagree fails. The tool finds each
  name it presses F1 on by searching the demo's source, not by line. **`--list`** starts no IDE:
  it prints the table as one line of JSON (`[{out, setup, once, window}]`), which the review
  tool's page of every picture reads.
- **The manifest, `test/shots/manifest.json`** (`scripts/lib/shot-manifest.mjs`;
  [WIP.ShotReview.md](WIP.ShotReview.md#remembered-overrides)) records the build of each picture a
  run writes, and holds each picture's allowances and a review's decisions, each tied to the bytes
  it was made on; `decidePicture` and `decideSvg` (`scripts/lib/shot-policy.mjs`) judge with them,
  in a run, in `--cleanup` and in `replay.mjs`, so a run from a terminal and one from the review
  tool come out the same. It is read and written only for the default `--out`.
- **`--stage <dir>`** (a new or empty folder git ignores) writes nothing under `docs/`, to the
  bundle cache or to the manifest, and puts each capture, its SVG, bundle, difference pictures,
  strength maps and verdict there (`scripts/lib/shot-stage.mjs`), for the review tool to apply;
  **`--events`** prints a `@@shot-event` line per event, and a line `stop` on stdin then ends the
  run as at its normal end. `replay.mjs` takes both ([WIP.ShotReview.md](WIP.ShotReview.md#runs)).
- **Two themes**: each job takes its shots in dark, then `backToPrepared`, the IDE switched to
  Light by `tbTheme_SwitchToLightMode` (`ensureTheme`), and the same shots again: no second IDE
  start. A shot that leaves something only it can undo puts it back itself. A light picture with
  no file yet prefers a capture equal to the dark picture while its first is within a capture's
  noise of it; one with the dark picture's pixels is not kept (a light file there is removed); one
  more than 32 device pixels off the dark one's size fails, since that is a wrong state, not the
  theme. `--diffs` names a file `<path>.dark…` or `<path>.light…`.
- Shared helpers: `openMenu`, `hoverItem`, `closeMenus`, `waitModal`, `closeModal`, the cut-out,
  the snap.
- **Retry a failure once before looking into it.** These setups fail now and then and pass on a
  second run of the same selection: `package-server` (it needs the network), `help` ("the pane did
  not show /tB/Modules/Interaction/MsgBox"), `sample6` ("the Project Explorer has no row Sources"
  or "Packages"), and `web` and `webpage`, whose pages are live. A picture that fails the same way
  twice is a real fault. Under load a setup now and then fails with "the IDE's settings were not
  made the defaults: its page ran no hook, even after a reload": `checkDefaults` fails closed, so
  nothing of the user's reaches a picture. Retry such a setup once in a fresh IDE; if the retry
  fails too, stop and leave it to the owner (owner).

## The page code another runner loads (the launcher work)

- **This repository is canonical for the screenshot code** (owner, 2026-12-19). The launcher
  work's in-page script runner loads `scripts/lib` modules unchanged, from a `blob:` URL, and keeps
  no copy of what is a module. **A module it loads keeps its page-facing code free of Node-only
  imports.** It loads `tb-input`, `shot-page`, `shot-menus`, `shot-theme`, `shot-panels`,
  `shot-build`, `shot-shown`, `svgshot/annotate`, `shot-explorer`, `shot-tabs`, `tb-editor`,
  `shot-code`, `shot-change`, `shot-settle`, `shot-geometry` and `png`. **Tell the launcher session
  before changing any of them**, so that it can rerun its pictures. As each piece of step 3 lands,
  it loads the new export in place of its copy, reruns its pictures and reports the result.
- **The launcher's build embeds `shot-change.mjs`, `shot-caption.mjs`, `shot-settle.mjs` and
  `png-decode.mjs`, with their relative imports, as they are in the main checkout when it builds**
  (owner, 2026-12-21). A change to one of them reaches the launcher at its next install, and the
  pipe's client (`TB_PIPE_CLIENT`) at once, since it reads them from the main checkout as each
  connection is made; so it is told to that session first, as for the modules above. `png-decode.mjs` is the async PNG decoder
  both sides used to copy: `decodePng(bytes | ArrayBuffer | base64)`, on `DecompressionStream`,
  for 8-bit grey, grey with alpha, RGB and RGBA, not interlaced; null for anything else.
  `png.mjs`'s synchronous decoder stays for the rest of the tools.
- **Its time hook anchors on `runJob`, `setup.start`, `setup.prepare` and `shot.take`** in
  `shoot_docs.mjs`: keep them, or tell that session when one moves.
- **Step 3** (owner, 2026-12-20: the control channel, waits for events instead of fixed pauses,
  and page code into the shared modules, in close coordination with the launcher session):
  1. Done: the control channel as a second way in (`--pipe-launcher`, `2eb54eeb..7095ed8b`) and
     shared IDEs (`--share-ide`, `d674d886`). **The pipe path is gone again** (owner, 2026-12-26,
     tbIDEAutomation's decision 20): the port alone gives the same pictures, the pipe's only gain
     being no settings-hook race under load, which fails closed over the port. Its successor is the
     IDE automation protocol (WIP.md), over tblaunch's implementation.
  2. Done for 2026 (owner, 2026-12-21): the fixed pauses in `shoot_docs.mjs` and `scripts/lib`
     became waits for events, among them the capture rule (`57bcecb5`) and the compile wait's race
     (`9a3210d1`); **every edit there is made here.** `press(build)`'s 2 s quiet
     (`test/ide/building-kit.mjs`) is left for 2027 (owner).
  3. Done: the page code that was private to `shoot_docs.mjs` moved into `scripts/lib`
     exports, which the other runner loads in place of its copies. In this order: the
     project openers, done (`shot-open.mjs`: `prepareSamplePage`, `prepareProjectPage`,
     `prepareNoProjectPage`, `pageDefaults`; `shoot_docs.mjs`'s `prepareSample`,
     `prepareProject` and `prepareNoProject` call them and set `run.step` and `run.defaults`); the
     debugging states, done (`shot-debug.mjs`: `debugReset`, `pausedInTotal`, `pausedForMenu`,
     `runningForMenu`, and around them `startRun`, `stopRun`, `codeExecuting`, `isPaused`,
     `waitStop`, `treeValue`, `addWatch`, `consoleText`, `clearConsole`, `consoleRun`,
     `fixTimeTaken`, with the `debugging` setup's `CHAPTER_FILE` and `LOOP_LINE`); then the shot
     recipes, done (`shot-recipes.mjs`: `shotRecipes({capture, report, userPattern})` makes
     `menuShot`, `dialogShot`, `dialogStill`, `inDialog`, `annotatedPanelShot`, `settingsShot`,
     `glyphShot`, `linksShot` and `glyphShots`, each taking its pictures with the runner's own
     `capture`; `OUTLINE`, `CHANGED_COUNT`, `shownRect`, `noFlash`, `inDocked` and `userAsUserJs`
     are exported as they are). The docs pictures do not depend on it: the other side's picture
     checks run `shoot_docs.mjs` itself.

## Standing rules for what a picture shows (owner)

- **A state is reproduced as the IDE reaches it, never by editing what it draws.** The tool
  inspects the IDE's page first to see how a state can be reached. An image taken from the files
  under `ide/`, such as a badge's, counts as reached the way the IDE reaches it; what the page's
  DOM holds must be captured.
- **A picture of a running program comes from a program written to illustrate what the picture
  depicts, run while the picture is taken.** A running program's window is taken once, as the
  program draws it.
- **Network access is fine for the package-server pictures. Never actually publish a package**;
  everything short of that is allowed.
- **A picture not of the IDE is retaken where it can be reproduced.** A `.vbp` import uses a
  synthetic `.vbp` project, and the path is scrubbed from the picture.
- **Licence and LIMITED states are reached only by a route that never touches the user's real
  licence**, or the old pictures stay.
- **Byte-identical pictures are one file**, each page keeping its own alt text.
- **A run puts back the system colours the profile has saved** (the owner, 2026-12-21), for the
  session only, before its first setup (`sessionColors` in `tb-ide.mjs`, `tb_windows.py
  syscolors`), and prints each it put back: a program can set the session's colours without
  saving them, and a wake from sleep reloads the saved ones.
- **The IDE's `setTooltip` clears the timer it replaces** (the owner's exception to the first
  rule, 2026-12-21), in the page only and in every setup, by `TOOLTIP_ONE_TIMER_JS` in
  `shoot_docs.mjs`: the IDE starts a 1.5 s timer on each `mouseenter` without clearing the one
  before, so a tab drawn again under the pointer left timers `unsetTooltip` could not clear.
- **Sample 4's copy is changed for its pictures** (the owner, 2026-12-21), by `SAMPLE4_EDITS` in
  `shoot_docs.mjs`: its tool window's timer ticks first after 10 ms, not 1000, and goes back to
  1000 once it has filled the "Active Project" line. A text the edit does not find once fails the
  setup.
- **The Hex Editor's toolbar drop-downs are laid out again before its picture** (the owner's
  exception to the first rule, 2026-12-21), in the page only, by `hexToolbarSized` in
  `shoot_docs.mjs`: each is hidden and shown again, its style put back. The page now and then
  sizes the group drop-down before its LongLong option has its text, and never again, so the
  dark picture had two states.
- **A program window's caret is left out of its comparisons** (the owner, 2026-12-21), wherever
  Windows says it is at the capture: [WIP.ShotReview.md](WIP.ShotReview.md#remembered-overrides).
- **The IDE's tooltip fades in over 0.1 s, not 1 s** (the owner's exception to the first rule,
  2026-12-20), in the page only and in every setup, by `TOOLTIP_FADE_CSS` in `shoot_docs.mjs`: a
  picture of a tooltip waits for the fade's end (`getAnimations`), so this saves wall time and
  changes no picture.
- **The status bar is held at 27 px** (the owner's exception to the first rule, 2026-12-20), in
  the page only, by `STATUS_BAR_CSS` in `shoot_docs.mjs`: Ln, Col is capped at the height of the
  bar's other items, since the IDE takes it out when the editor loses the focus, which made the
  bar 28 or 27 px by the moment of the picture. 27 px is what most pictures had. The `community`
  setup is left without the rule, since its two pictures are the bar's own badges.
- `Documentation/Building.md`'s "Editing screenshots" section points at `shoot_docs.mjs`.

## The feature map

`Features/Images/IDE-FeatureMap.png` (setup `featuremap`, fixture `test/shots/featuremap/`
FeatureTour) is a project-made full-IDE feature map. Twelve labels, each anchored to an element
or code span; Problems is labelled Diagnostics, the panel's title. Sticky scroll, advanced hover
info, inline hints, folding always shown and the debugger's memory figures are switched on in the
page only; the memory figures, which change from run to run, are fixed in the page once real ones
are shown.

## The tour

`IDE/Images/IDE_Tour.png` (setup `tour`, fixture `test/shots/forms/` FormsDemo), the picture the
IDE's landing page opens on, is the whole window in the default layout with `frmMain` in its
designer. Its status bar is in the picture, so the compiler is restarted on `licenceKey = ""` as
in `community`, and the take fails on any other badge. The anchors are read from the page, so that
the labels follow the layout. `IDE/Images/IDE.png`, the window with no project, is on First Launch.

## The "Writing code" chapter

Setup `code-chapter`: FeatureTour's Inventory project with `test/shots/codechapter/` staged onto
it. Pictures under `docs/IDE/Code/Images/`, plus `Menu_Edit` and `Menu_View`.

- **Each picture starts from the default layout and its own tabs** (`chapterTabs`), and closes
  Monaco's find widget first: the editor is one for every file, so a widget left open shows over
  the next file's code.
- **The minimap is left out of every crop but Editor_Panel**: it is drawn a little differently
  according to what the editor showed before, so a crop with it changes with the shots' order.
- **A tab is tinted only when the compiler sends the file's diagnostics while it is open**, not
  when it opens on a file already reported.
- Edits are made in the page and undone (`editedThenUndone`) or discarded with their tab; the
  clipboard is the tool's own text (`FAKE_CLIPBOARD`), never the host's.
- **The Object Browser opens with its default settings** in every IDE: the setting
  `OBJECT_BROWSER` is in `BLANKED_KEYS`, and the IDE saves nothing, so the light pass opens it as
  the dark one did.

## The "Running and debugging" chapter

Setup `debugging`: the code-chapter project with `test/shots/debugging/` staged onto it as well. It
is a setup of its own because the code chapter's combo boxes list the project's modules. Pictures
under `docs/IDE/Debugging/Images/`, plus `Menu_Debug` and `Menu_Run`.

- **Each picture starts from nothing** (`debugReset`: the program stopped, no breakpoint, no
  watch, no tab, the default layout, an empty DEBUG CONSOLE) and leaves the IDE so.
- **What changes from run to run is set in the page before the capture**: an object's address
  (`OBJECT_ADDRESS`), the Variables tooltip's `Pointer` (`POINTER_TEXT`), the PROCESS box's id
  (`PROCESS_ID`), and the console's times (`fixConsoleTimes`).
- **The ping ends with the run** (`endPing`).
- A tree row is expanded with a click on its plus box, made again until the flip holds
  (`toggleRow`).
- The Variables tooltip is taken with the panel docked (a floating panel is drawn over it), once
  it has the class `visibleTooltip` and its fade has ended.
- The DEBUG CONSOLE is never cut out: a cut-out shows the line it measures text with. Its menu is
  opened inside the panel instead.
- A line for the console is put in its input row whole and entered (`consoleRun`): a space typed
  while the row's completion list is open accepts the list's first entry.
- **`Tutorials/Images/Assert_Failed`** (setup `assert`): the caret goes at the start of the
  `Debug.Print` line's code: four characters in, it is past the column where `End Sub` ends, and
  F6 finds no procedure (the defect Running.md states).

## The "Designing forms and reports" chapter

Setup `forms-chapter`: the fixture `test/shots/forms/`, FormsDemo. Pictures under
`docs/IDE/Forms/Images/` and `docs/IDE/Reports/Images/`. `Designer_PackageNeeded` is taken in
setup `settings`, whose project does not refer to the VB package.

- **Each picture starts from nothing** (`formsReset`), then opens its designer (`formsDesigner`)
  and selects with real clicks (`selectNamed`).
- **The striped ground round a designer is not steady**: it differs by a few dozen pixels from one
  capture to the next, so a picture with much of it never gets two equal captures.
  `groundUnsteady` gives `capture` the editor area as `unsteady`, less the form's boxes, the tabs
  and the overlay. A cut-out (`keep`) avoids the ground altogether.
- **The container's red outline is an animation** (`borderBlink`), which the quiet style sheet
  stops where the outline is transparent. Controls_Container holds it at its middle with a style
  of its own (`tbShotBlink`), removed afterwards.
- **The TabIndex circles show while Ctrl is held** (`rawKeyDown` of Control, settled by
  `designerShowTabIndex`, released after the capture). The pointer stays on the form where it
  clicked, and the shot waits for its readout: moved away, the readout shows or not by the moment
  the pointer left. A circle is drawn only on a control whose **TabStop** is True.
- **The designer reverses a menu's children from the file**: the fixture lists Exit, `-`, Open so
  that the drop-down shows Open, the separator, Exit.
- **The zoom box is set by a `change` event on `#zoomSelect`**, never by the arrow keys, which also
  move the selected controls. Designer_Zoom shows the box and four rows of its list only: the
  Light theme's list has a smaller font. The form at 50 % is a picture of its own, Designer_Zoom50,
  taken `once` (dark only, owner), with the grid turned off first
  (`tbFormDesigner_TurnGridIndicatorsOff`), because the scaled dots differ in every capture.
  `formsReset` discards the change. The converter's handling of the designer's inline `zoom` is
  `applyZoom` in `snapshot-svg.mjs`.
- **The Toolbox is scrolled with the mouse wheel**: a capture never holds more than the real
  window's height. Show Control Names is set from the panel's `...` menu and put back. The search
  of Toolbox_Search is ended (the box focused, Escape) after the capture, or every later
  picture's Toolbox lacks tools.
- **A report's PAGE WIDTH, LEFT MARGIN and RIGHT MARGIN bars show only under the pointer**:
  Report_Controls rests the pointer on PAGE WIDTH.
- **Preview_Window** is a running program's window, taken once with `captureWindow`, with its File
  menu open. A key pressed on a private desktop reaches no window, so the menu is opened as Alt+F
  opens it: `postWindowMessage` posts `WM_SYSCOMMAND` `SC_KEYMENU` `'f'` to the form's window; the
  menu is a top-level window of class `#32768` of the same process (`openMenuWindow`); both are
  captured (`windowPicture`) and `withMenu` lays the menu's picture over the form's.
  `WM_CANCELMODE` posted to the form closes it before the run is stopped.
- PROPERTIES shows no description line: in BETA 1005 its text is set in a footer of the designer's
  own properties box, which is 0 pixels wide.

## The "Projects and files" chapter

Setup `projects`: the fixture `test/shots/projects/`, MyProject, with the template icon staged as
`Resources/ICON/AppIcon.ico` and `Resources/BITMAP/Logo.bmp` (`bitmapOfIcon`), for
`Resource_Preview`: since BETA 1045 an `.ico` or `.cur` opens in the ICO Designer add-in, and as
text in the lanes, which load none. The project file the lane opens is `project.twinproj`.
`projects-refs`, `projects-addins` and `projects-start` are variants (their differences are in
the setups' code). `projects-addins` has the add-ins the IDE ships in the lane's copy, for
`RightClick-File` (owner, 2026-12-17): the IDE shows **Open with** only when an add-in offers an
editor for the file, and a reader's IDE has those add-ins. Its project is on a folder of the
tool's own, `PACKAGE_ROOT\Projects`, removed at the setup's end (`endBuilding`), because
`Store_Linked` shows the full path a linked file would be written to: under `SHOWN_ROOT` that is
`C:\tbshots\Projects\MyProject\...`. `FileStorage_Menu` and `Store_Linked` are in it for the same
reason as `RightClick-File`: **File storage** shows only where **Open with** does. Pictures under
`docs/IDE/Projects/Images/`; `Menu_File_Project` is the File menu with the project open.

**Since BETA 1064, moving the mouse off an item with a submenu closes the submenu**, so a shot
that shows one keeps the mouse on its item (`away: false` for `annotatedPanelShot`, as
`2b32ab8c` has; `RightClick-Add` and `FileStorage_Menu` never park it). With the mouse parked,
the submenu was gone by the capture and `2b32ab8c` came out with its ring over empty ground and no
error. A full run after a new BETA is looked at, not only read from its summary.

- **Each picture starts from nothing** (`projectsReset`) and opens the tree's folders it shows
  itself (`peFolders`).
- **What a picture changes in the project it undoes**: renames back, deletes what it added
  (`peDelete`), undoes the lines it typed. The project stays changed from the first of them on,
  which only Title_Changed and Close_Question show, and each makes the change itself when the
  title has no dot (`projectChanged`).
- **`headerButton` and `panelSel` name a floating panel only.** The docked Project Explorer's
  title-bar buttons are found inside `PE_SCOPE` (`peButton`).
- **The tree's tints are text colours and dots, not row colours**; in Light only the dot shows.
- **A rename box selects the base name a moment after it takes the focus**: Rename_Box waits for
  the selection, not the focus.
- **A row's priority arrows in Enabled Libraries show only under the pointer** (CSS `:hover`):
  References_Detail rests the pointer on Microsoft Scripting Runtime's name. It has no SVG
  (`c.shot.svg = null`): the converter does not draw a line-through.
- **The Recent tab's double-click on a project that is gone closes the New / Open dialog** before
  the box opens, so Failed_To_Load is the box alone. The entries are `RECENT_GONE`; Keep It closes
  the box (its Remove It would call `RemoveRecentsList`, which `PAGE_DEFAULTS` blocks anyway).
- **Export_Console** is File > Export Project with Export Verbose off (owner: the verbose `DONE`
  lines show `&#92;` for each backslash). `stageProjects` sets `project.exportPath` to
  `PACKAGE_ROOT\Export` (`PJ_EXPORT`), so that the first line names no user; the shot removes that
  folder before the export and after it, because a second export without Export Verbose into the
  folder the first one filled wrote no `COMPLETED` line within 60 s (BETA 1010; not narrowed, not
  queued: owner, record only). The console is floated (docked, it is too narrow) and emptied with
  its Clear button; the shot is the setup's last.

## The "Building" chapter

Several setups (`building`, `building-new`, `building-ax`, `building-hklm`, `building-llvm`,
`building-pkg`), fixtures under `test/shots/building/`, copied from the Building lanes'
`test/ide/probes/building-{exe,ax,pkg}`. The ActiveX fixture's class has GUIDs of its own (not the
lanes'), so that a lane and a shot run at once never share a registration. Each project is staged
in a folder of the tool's own on `PACKAGE_ROOT` named for its setup, with the templates' build
path, so that a console line names no user; the setup's `end` removes it. Pictures under
`docs/IDE/Building/Images/`.

- **The console is floated 900 wide and grown a row at a time until the picture's lines show
  whole** (`fitConsole`): its list keeps copies of rows that are not shown, so a row or a link is
  judged by where it is drawn (`elementFromPoint`). Only after it settles are its times and the
  LOCKED BY pid set in the page: a resize draws the rows again.
- **The console's scroll bar thumb is put at the top of its track in the page**
  (`fixConsoleThumb`); the shot fails if the thumb is not the whole track.
- **The IDE behind the console is hidden for the capture** (`visibility: hidden`), not cut out
  (`keep`): a cut-out sets everything inside the panel visible, and the console's hidden copies
  of its rows would show over the real ones; unhidden, the SVG draws the IDE under the panel,
  and the editor there is laid out a pixel taller or shorter from run to run.
- **The locked exe is started with Launch EXE** (a real click) and ended with Terminate after the
  capture; the shot waits for the exe's end by its pid and the console's `exited` line, and ends
  it by its pid if it still runs.
- **Safe_Mode** opens the box with a click and chooses with Down and Enter, twice (win64, then
  safeMode, each a compiler restart), and goes back with Ctrl+F2. After a switch the box has its
  new value at once, while `licenceIsSet` and `lockUICount` still speak of the old compiler for
  0.2 to 1 s, so `configSettled` is given the old compiler's pid and waits for another.
  **Configuration_List**'s list is a replica (`listClip`).
- **Every ActiveX build is followed by Clean**, in a `finally`. A setup's `end` checks that none of
  the fixture's registry keys (`axShotKeys`) exists, and reports one that does; nothing removes
  a key.
- **Compiling** holds the build's last progress event (-1) in the page until the capture. The setup
  leases the LLVM cache before its IDE starts (`holdLlvmCache`) and its `end` releases it; a
  Community or Personal licence fails the setup.
- **Nothing reaches the package server**: `building-pkg` installs the Building lanes' `guard`,
  and each picture fails on a recorded request or a `[PUBLISH] attempting` line. The saved
  publisher name and password are emptied in the page; Publish_Confirm sets a made-up publisher
  and a session id in the page and cancels the box; Publish_Result is the IDE's own
  `showModalNotification` with the success text.

## The "Starting a project" chapter

Several setups (`starting-first-run`, `starting`, `starting-new`, `starting-boxes`), fixtures under
`test/shots/starting/`. The `.vbp` fixtures are staged with CRLF, and every project is in a folder
of the tool's own on `PACKAGE_ROOT`, which the setup's `end` removes. Pictures under
`docs/IDE/Starting/Images/`.

- **`starting-first-run`**: the licence agreement, the reporting question and the first-run IDE
  Options. The IDE reads `--no-save-ide-settings` after those dialogs, so they run over the guard
  of `scripts/lib/shot-first-run.mjs`, in front of the defaults hook: it answers the three
  first-run keys, and records and blocks every call that writes or ends the IDE. The setup's `end`
  fails on an entry that got through or on a changed hash of `IDESettings` (`settingsHash`).
- **The guard's answers follow a real call to the host.** The page reads its theme files by host
  calls made before it asks for `GENERAL`; an answer made in the page alone overtakes those reads,
  and the dialogs have no frame and no background.
- **Each take makes a first start and ends with a page past it** (`SETTLED`), so that no first-run
  page runs on. The reporting question is answered **NO**: it leads to the same IDE Options, and
  `g_ErrorReporting` is never set.
- **Light**: a first start is always in the dark theme, so the Light picture is that dialog with
  the theme switched by its own command at the agreement.
- **`starting`**: the boxes are each cancelled, so that no ActiveX project is ever made; the shot
  checks the licence box is empty. The picker `OpenProjectVBP` is answered from `__shotAnswers`.
- **`starting-new`**: its compiler starts on `licenceKey = ""` in the page, as in `community`, and
  the take fails on any badge but COMMUNITY EDITION. `FormDesignerId` and the import log's first
  line differ from run to run and are set in the page (`fixDesignerId`, `fixImportTime`).
- **`starting-boxes`**: the compiler's two native boxes, `once: true`, `window: true`, closed with
  `BM_CLICK`. The box is unaware of the display's scaling, so PrintWindow draws it at 96 DPI in the
  corner of a bitmap of its scaled size (`drawnPart`). It is made the active window, and sent
  `WM_UPDATEUISTATE` to hide its focus cues.
- **`Damaged_Box`**: `Throwaway` packed, its `Settings` entry moved to the front and the file cut
  in the middle of its last source, so that `Settings` is read whole: damage inside that entry is
  an endless loop of the box. The take fails if the file changed.
- **Nothing of a project reaches the registry.** These setups add `AddRecentsList` and
  `SaveProjectMetaState` to `PAGE_DEFAULTS`' blocked calls.

## The "When something goes wrong" chapter

Setups `troubleshooting` and `troubleshooting-box`, fixture `test/shots/troubleshooting/Trouble`:
`Sub Crash` calls `RtlMoveMemory` with two bad addresses at line 10 of `MainMod`, the line the
page quotes. Pictures under `docs/IDE/Troubleshooting/Images/`.

- **`troubleshooting`**: its compiler restarted on `licenceKey = ""` as in `community`
  (`communityCompiler`), and `AddRecentsList` and `SaveProjectMetaState` blocked as in `starting`.
  Every take that shows the status bar fails on any licence badge but COMMUNITY EDITION, after its
  restarts too (`communityBadge`). It calls `defaultLayout` once as it prepares, because
  `Native_Exception`'s float ends with that call and the call moves Light's panels a device pixel.
- **`Services_Limited_Tooltip`, `Please_Wait`**: `whileConnectHeld` (which `Services_Limited` also
  uses) restarts with the button and holds one of the page's three `connect` calls.
- **`Crash_Loop`**: kills the compiler three times by the pid in `g_CurrentCompilerProcessId`
  (`killTree`), ends on the box's OK and Ctrl+F2 (`leaveSafeMode`). Start is never pressed in Safe
  Mode.
- **`Safe_Mode_Bar`** is a composite as `Title_Unsaved` is: in a whole window the box and the badge
  are at opposite ends and shrink with the page. Each theme's take comes back to win32.
- **`Native_Exception`**: `Crash` run as a line of the console runs it, the console floated 1060
  CSS px wide so that each line is one row. `debugConsoleContent` keeps a row's height from when
  it was first measured, so the take calls `recalcCachedItemHeights`, as a resize does. The time
  and the address are set in the page (`fixNativeLine`). The two yellow lines come only from the
  first exception with `g_TraceMode` off, and it then stays on: the take fails unless there are
  one red line and two yellow ones, and ends with TRACE mode off by Help's command, with the
  restart that brings.
- **Lane.close and the exception.** `Lane.close` counts the console's `NATIVE EXCEPTION` lines and
  throws. `Native_Exception` asserts that its own one is the only one and clears the console, and
  that is the whole allowance: any other exception stays in the console, and `closing` fails the
  setup on it.
- **`Menu_Help_Trace`**: TRACE mode switched by `before` and back by `after`, each with its
  restart; its `check` fails the picture unless the item reads Enabled with its `codicon-check`.
- **`Floating_Boxes`**: three messages sent by `msgBox` in the take; the boxes last 60 s, so the
  take closes them with their own close calls. The boxes alone, cut out on a transparent ground
  (owner, 2026-12-21): what showed behind them changed from run to run (CALL STACK's
  `MAIN_THREAD [IDLE]` row, a panel's columns 3 px apart).
- **`closing`** prints `__tbDefaults.reports`. The defaults hook answers `ALLOWERRORREPORTINGV3` no,
  so `postError` returns at once: anything else fails the setup, as does a request for the
  report's address (CDP's `Fetch` stops and counts it) and a JavaScript dialog. A take fails on a
  dialog too (`noAlert`): an alert cannot be captured.
- **`troubleshooting-box`** (`noPage`): the lane's copy with `bin\twinBASIC_ide_win32.dll` renamed.
  The take fails unless the box's text is the one the page describes. OK ends the process, and one
  that outlives the box is ended by its pid.

## Special IDE states

- **`Services_Unavailable`**: the badge in the `no-project` setup. With no project the badge's
  title reads each service `Not initialized`; all four read `Disconnected` only for the 0.1 s
  between a compiler ending and the IDE starting the next.
- **`Splash_Screen`** is the IDE's modal dialog (`showSplashWindow`), shown only when the IDE
  starts with no project and closed after 2.5 s by a timer. The shot calls `showSplashWindow`
  itself and holds the timer until the capture. It has a setup of its own (`splash`), because the
  sponsors' logos are scaled one of two ways by what drew them earlier in the same IDE, and the
  New / Open Project dialog its close shows leaves the status bar's badges a pixel shorter for the
  shots after it.
- **`Licence_CommunityEdition`** (setup `community`): the tool sets `licenceKey = ""` in the page
  and restarts the compiler with the toolbar's button: the registry value is never read, changed
  or removed by the tool, and the save is one `--no-save-ide-settings` stops (`LicenceKey`).
  `doCommunityNagScreens` runs; its only screen is dated 1-7 January 2026.
- **`Services_Limited`** (setup `community`): LIMITED is never a lasting state (about 0.6 s while a
  compiler starts). **Not routes:** closing one connection from the page (the browser takes 60 s
  to close it); `Network.setBlockedURLs` (does not stop a WebSocket); throttling the page's CPU
  (`Emulation.setCPUThrottlingRate` holds LIMITED but makes every evaluation time out). The shot
  holds the page's `fs.connect` call of a restart until the capture and then makes it as the IDE
  did (`whileConnectHeld`). The restart's DEBUG CONSOLE line names the project's folder, under the
  user's, and Clear does nothing until the compiler is connected, so `nameUserAsUserIn` replaces
  the name there in the page.
- **The tooltips** (`Services_Unavailable_Tooltip`, `Services_Operational_Tooltip`) are
  **replicas** (owner). A native `title` tooltip never appears on a private desktop: neither a CDP
  mouse move nor a `WM_MOUSEMOVE` posted to the page's windows made one appear, and real input
  reaches only the desktop on screen. So `tooltipOn` (`scripts/lib/shot-tooltip.mjs`) puts one
  `div` into the page, holding the badge's own `title` read live, styled by `TOOLTIP_CSS` (fitted
  to a real Windows tooltip: Segoe UI 12 px, `#242424` for the border **and** the text, whose
  darkest pixel is not black), placed as Windows places a tooltip by the cursor, captured alone
  and removed. **The text is the IDE's live one**, so the UNAVAILABLE picture says Not
  initialized. The replica does not follow the theme, so the Light pass takes the dark pixels and
  keeps no `.light.png` file.
- **Window capture, for the running programs and the Webpage pane**: `desktopWindows` and
  `captureWindow` in `tb-ide.mjs`, through `tb_windows.py` (Python and ctypes, owner: rather than
  PowerShell). On a private desktop `PrintWindow` with `PW_RENDERFULLCONTENT` (2) gives the
  window as drawn, WebView2 content included; flag 0 leaves the WebView2 areas white and black
  and draws a Windows 7 style frame. The picture is the window's rectangle at the desktop's DPI
  (144 here, so 1.5x, not 2x), including the invisible resize borders. It returns the window's
  and its children's texts for the user-name check; text a window draws itself is not among them.
  One helper per process stays running, since starting one for each took 0.7 s, so a loop around a
  call has a limit in time, never a count of tries, and rests between two of them.
  `activateWindow(desktop, hwnd)` makes a window the active one of its desktop and says whether
  its caption then is.
- **No window of a private desktop has the foreground, and one that asks for it flashes.**
  `SetForegroundWindow` on a desktop that is not on screen is refused, and Windows flashes the
  window instead, seven times at 530 ms (Chromium's own window in a CEF browser too). So the
  tooling never calls `SetForegroundWindow`, and `captureWindow` with `active: true` ends the
  flashing (`FLASHW_STOP`), has the frame drawn active (`WM_NCACTIVATE`) and takes the picture, in
  one request.
- **Two captures that must be equal are one blink of a text cursor apart** (`STABLE_GAP`,
  1060 ms): at 500 ms a blinking one is found on and off in turn.

## Stop-frame animations

A shot may take an animation: its steps one after another, a frame captured at each, written as
one lossless animated WebP (owner, 2026-12-24: "Animated WebP first", "Keep only the WebP").
`drawAnimationShot` is the one so far, `Tutorials/WebView2/Images/tbWebView2InAForm.webp`: a
WebView2 control drawn on a form and the form previewed.

- **The file is the picture.** `X.webp` and `X.light.webp` are picture files as `X.png` and
  `X.light.png` are (`scripts/lib/shot-kinds.mjs`, the one place that reads a picture's kind from
  its name), and the build pairs them the same way (`builder/theme-pictures.mjs`). Nothing else
  is kept under `docs/` for it.
- **The tools read it as the strip of its frames** (`scripts/lib/shot-pictures.mjs`): its
  pixels are the frames laid out in rows, so the difference maps and the review tool's pages
  take it as they take a PNG. The size a page declares, and the size held against the other
  theme's, is a frame's (`shownPixels`).
- **It is judged frame by frame, and decided whole** (owner, 2026-12-24). Each frame is held
  against the same frame of the other file by the noise rule, as a picture of its own
  (`frameChanges`; `picturesNear`, which `pngsNear` is): judged as one strip, a change in one
  frame would be a twenty-fifth of the share it is. The frames' times and the number of plays
  count too. *Keep old / take new* is for the whole file: a file is always one take's.
- **A frame is known by its name**, the step its take made it at, and no two have one: the
  manifest records them as the entry's `frames` when the file is written (`setFrames`), and a
  verdict carries the take's. With both, the same frame is the one of the same name, so a step
  added shows as added and the frames after it as they were; with either missing, the one at
  the same place. The verdict's `frameChanges` says which frames changed, were added, removed
  or shown for another time, and the run and the review tool's chip say it in a line
  (`frameChangesText`).
- **A rectangle left out is a place in the strip** (`frameRects` gives each frame its part), a
  manual allowance and the take's own alike. **The take leaves out where its last frame shows
  the running form's window** (the verdict's `live`, carried as a window's `carets` are and
  stored nowhere): the window shows a live site, and Windows draws its title's text at one
  size or another by chance. On 2026-12-24 a retake against the committed files came out
  byte for byte the same in both themes, so that rectangle has been tried only by the tests.
- **It has no SVG.** `svgOf` gives a name no tool writes, `X.webp.svg`, so what looks for a
  picture's SVG finds none, as for a program's window; a run with `--svg` reports
  `ANIMATION_WHY`. A frame is captured with `c.shot.noSvg` set, and with no rectangles left
  out, since the picture's are places in the strip.
- **`scripts/lib/webp.mjs` reads and writes lossless WebP only**, with no library, and is held
  against libwebp from both sides by `test/webp.test.mjs`. A lossy animation, as the file this
  one replaces was, cannot be measured: it is near nothing, and so is replaced (`readPicture`).
- **Every frame taken is a frame of the file** (`animationOf`, `every`), one that changes
  nothing too, so that a capture's noise in one take does not change how many frames the file
  has.
- **A previewed form's WebView2 needs variables of its own.** The tool starts the IDE with
  `WEBVIEW2_USER_DATA_FOLDER` and `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS`, a previewed form runs
  in the IDE's process and inherits them, and its control then makes no browser (8007139F, as
  `bug_repro.mjs`'s probe records). The staged form's `Sub New` gives the control a folder
  under the IDE's `TEMP` and clears the arguments (`test/shots/designer/webview2`).
- **The two themes lay the Toolbox out otherwise** (three columns of tiles in Light, four in
  dark), and a frame is 3 CSS pixels lower in Light. The pointer's way to a tile does not cross
  the form, whose readout of the pointer's place would differ between the themes.
- **The review tool's page of an animation** ([WIP.ShotReview.md](WIP.ShotReview.md#detail)):
  both animations playing, a filmstrip, one frame beside the one it is held against, and under
  them the strip, a PNG the server draws (`shownBytes`, `scripts/lib/shot-server.mjs`), on which
  the maps and the allowances' rectangles are. Still to come (owner, 2026-12-24): a collage of
  key frames as a PNG for the book.

## Pictures of a running program

- **The program's window is captured by the harness** (`captureWindow`), not by the program: no
  fixture needs a capture module, and the frame is the system's.
- **Sizing.** The picture is the window's pixels at the desktop's DPI (1.5x), cropped to its
  visible frame, and shown at its size at 96 DPI: `keep` takes a `scale` from the shot
  (`{png, scale}`), 2 for every page picture. Not upscaled to 2x, which would add nothing. A shot
  is `once: true`: taken in the dark pass only, any `.light.png` removed.
- **Setup `programs`**: `test/shots/programs`; each picture starts the exe on a private desktop of
  its own (`launchOnDesktop`) with its command line naming the form, and the two take turns
  through files (`TB_SHOT_SIGNALS`). **The foreground is not dependable on a private desktop**, so
  the form draws its frame as active (`WM_NCACTIVATE`) whenever it is not the foreground window; no
  control takes the focus (`TabStop` off), since a focused one draws a caret or a focus rectangle;
  and `programShot` makes the form the active window (`activateWindow`) before its captures and
  again whenever a capture finds the caption inactive (owner).
- **Setup `vbflexgrid`** (`flexShot`), **`xcalendar`** (`sceneShot`), **`vbccr`**, **`dialogs`**,
  **`vb`**, **`commonctls`**, **`webview2`**, **`cef`**, **`waynes`**: fixtures under
  `test/shots/<name>`, one scene per command line, as `programs` is. The package-embedding ones
  use `startWithPackages` (from TWINSERV through the `%LOCALAPPDATA%\tb-twinserv` cache). Rules
  that hold across them:
  - **A picture of one control has no form round it** (owner, 2026-11-19; `vbccr`): a scene is a
    *sheet*, a form with several controls, and `clipShot` cuts each control's picture out of the
    sheet's one capture, with `CLIP_MARGIN` pixels of ground round it, from the rectangles the
    program writes to the file `clips`. A control whose picture needs a pop-up gets a scene of its
    own: on a sheet the pop-up would cover its neighbours. **A picture of states, styles or an
    enumeration's values is a whole form** (owner), one control per value side by side, each
    labelled by the program with its setting. A folder control's pictures go in
    `<Control>/Images/`. A control's own designer properties go in its property bag
    (`_IPersistStreamData`, written by `kit/vbccr/make-shots.mjs`; [WIP.VBCCR18.md](WIP.VBCCR18.md),
    *The package*). **The fixture needs the visual-styles manifest** (`Resources/MANIFEST/#1.xml`):
    without it the package finds version 5 of the common controls, and LinkLabel and CommandLink
    make no window.
  - **A progress bar drawn with visual styles animates**, and no fixed wait stills it: `StillBars`
    gives each bar one more than its value and then its value, and stops its timers at once
    (`commonctls` stops every timer, `KillTimer` on ids 0 to 1000, and gives the marquee 30 ticks;
    its block still lands a few pixels apart, so its track is left out of the comparison,
    `png.ignore`, owner).
  - **An edit closes when its box loses the focus** (VBFlexGrid destroys it on `WM_KILLFOCUS`), and
    `activateWindow` gives the focus back to the grid: the fixture opens the edit again whenever
    it finds it closed (`KeepEditing`). A calendar's "Today:" line is set to a fixed date
    (`MCM_SETTODAY`), or the picture would change every day.
  - **xCalendar**: the calendars are reached through the form's extender (`As Object`): the type
    `xCalendar.xCalendar` has no `Move`, `Left` or `Width` (TB5027). Every calendar shows March 15,
    2026, set as `Value` to the 16th and then `PreviousDay`, since `Value` in another month and
    `FirstDay` leave the grid's dates as they were until the selection moves.
  - **`dialogs`**: **the Font dialog lists the machine's fonts**: its list is scrolled to start at
    Microsoft Himalaya (`CB_SETTOPINDEX`), so that the rows hold only fonts that come with Windows
    or Office. **File Open and File Save are taken hooked** (`HookEvents` True with
    `CdlOFNExplorer`): a hooked dialog is Windows' older one, whose places bar names no folder of
    the user's, while the newer one has a navigation pane and a breadcrumb of the real path, user
    name included: not taken (owner's idea, not started: intercept, in the program, the shell calls
    that fill both). **Page Setup** uses Microsoft Print to PDF. **The Print dialog is not taken**
    (owner): it lists the machine's printers by name. The Folder Browser's root is a folder the
    program makes in the folder of the signals.
  - **`vb`**: most controls are made in code (`Controls.Add`), which in BETA 1042 makes only a
    class that some form already holds (else error -2147467259): `frmScene` holds one hidden
    control of each class, and the five QRCodes, which `Controls.Add` does not make at all. The
    forms of `formborders` have their `BorderStyle` at design time: set at run time it gives the
    tool windows and the fixed dialog no extended style. A `.tbform` lists a menu's items last
    first, and `ShortcutId` shows its text only when set in the `.tbform`. A dialog's scene
    starts the program once per dialog (`vbDialogShot`); a timer in the program keeps the box's
    caption active and puts it in a mouse user's state (`WM_CHANGEUISTATE`: no focus rectangle, no
    access-key underlines). The system colours are Labels' `BackColor`, as twinBASIC paints them:
    `OleTranslateColor` refuses the indexes from 26 on. Not taken: the Report preview, whose first
    `DoEvents` after `Show` never returns on the tool's desktop (not narrowed).
  - **`commonctls`**: a ListView is filled once visible: filled while hidden, `lvwIcon` shows none
    of its items and `lvwSmallIcon` places them oddly (BETA 1042, not narrowed). Every date is
    January 14, 2025, 3:45 PM. The ImageList picture draws one list of ColorDepth32Bit and one of
    ColorDepth24Bit: an icon added to a 24-bit list draws on black (not narrowed: the stock icon's
    own mask, or the package's `RuntimeCreateScaledPicture`).
  - **`cef`**: the CEF runtime is not part of twinBASIC: the setup downloads the release the CEF
    page links into `.claude/tb-cef` of the main checkout once (owner: kept across reboots; the
    copy in `%TEMP%` had lost the files no program had read lately), and names its folder in
    `TB_SHOT_CEF_RUNTIME`. **The control's place and size are in the `.tbform`, never set in
    code**: a CefBrowser moved before it raises Ready crashes its browser process
    (`bugs/filed/cef-move-before-ready`, BETA 1042). A browser process that crashes is the exe itself,
    so its dump has no names: run the exe under `cdb -o` on a leased desktop (`launchOnDesktop`)
    and dump with `/ma`, then match the faulting procedure's calls against the package's source,
    exported with `impexp`.
  - **A browser that has not drawn** (`webview2`, `cef`): under load a picture once came out with
    the control one colour. The program waits for the page to draw (`setNote` posts `painted`;
    `Main` waits, `WaitForPaint`), and the tool fails a picture whose browser is one colour
    (`browserDrawn` in `scenePicture`, `BROWSER_INSET` pixels in from each side to leave the
    control's 3D border out) from the `browser` signal the program writes.
  - **`waynes`**: a form of the package is a window of class `tbForm`, has no default instance
    and is shown modally only. **A control's place and size must be in the `.tbform`**: one moved
    at run time is not drawn where it moves to, and the form's size and BorderStyle are fixed
    there too, so there is one form per scene; nor does a Caption set at run time retitle its
    window (`bugs/waynesform-window-ignores-code`). **A control read from a `.tbform` takes no
    defaults of its own**, so `Shots.Defaults` calls the public default routines of each state;
    a colour in a `.tbform` is ABGR, its alpha in the top byte (without it the form is black).
    `Controls` is Nothing at run time, so a control is reached by name with `CallByName`. A
    WaynesFrame keeps no ControlContext, so a fill set at run time is never drawn. Hover and focus
    are shown by mouse messages the program sends itself; **PressedState and a text selection
    cannot be shown**: the controls read the mouse button and Shift from the hardware. FontWeight
    is left out: with the renderer's one font, 100 to 500 draw alike and 600 to 900 alike.
- **`85f25aa2`** (Opacity 75, TransparencyKey red): `PW_RENDERFULLCONTENT` draws the key colour
  black and every pixel opaque, so the tool reads the key's pixels from a client-only capture
  (flags 1) and gives the picture the window's own alpha (191) and alpha 0 there.
- **`021f6cbf`** is the project run from the IDE (F5) with `debugger.immediateMemoryInvalidation`
  and `debugger.runtimeCommandLineArguments` "listview" in the fixture's Settings; built as an
  exe, the same code shows the old text.
- **CodeLens** (`b0724fe2`, `351d0147`; setup `codelens`): the bar clicked for real. The line times
  and the time taken are set in the page once shown. `Scale factor` prints what the lane's
  compiler reads, 1.50 on this machine.
- **`Memory_String`** (setup `memory`): `s` typed into the MEMORY box, which the IDE turns into
  `StrPtr(s)`. The string's address is set in the page once the rows are read
  (`MEMORY_ADDRESSES`). The shot waits for the cell at the address to take the focus, and then
  blurs it.
- **`8d74d820`** (setup `package`) and **Fusion's `569099635`** (setup `fusion`): the paths the
  console names are on `PACKAGE_ROOT`, removed at the end unless it was there before.
- **A Fusion host needs a Fusion reference that holds an ActiveX control.** `settings-fusion`'s
  three Fusion references (Windows Script Host Object Model, Shell Controls and Automation, ADO
  6.1) hold none; each on its own makes the host build fail, with no cause given. A reference to
  MSCOMCTL.OCX (32-bit only, registered by VB6) with `fusionAllTo32` builds the host:
  `test/shots/fusion` uses it, so the shot needs MSCOMCTL.OCX registered. Not queued: a failure
  message that names no cause may be worth an issue.

## The samples' pictures: running programs

The IDE's sample projects that run as programs are pictured by one setup each (`smp-<id>`, section
`// ---- samples: running programs` of `shoot_docs.mjs`), to `Tutorials/Samples/Images/Sample_<id>.png`.
Each setup exports the sample from the install (`lane.exportSample`), opens and builds it in the
IDE as `programs` does, starts the exe on a private desktop and takes its window. **The exported
copy has one change: each `Now` is `SAMPLE_NOW`, the date literal `#1/9/2026 4:41:58 PM#`** (owner,
2026-12-18; `pinSampleClock` in `scripts/lib/shot-time.mjs`), so that a time the program shows is
the same at every retake. The install is never changed, and the samples' pages show its code.
Each picture is `once`. The samples do not write the signal files the other fixtures do, so a
take finds the window itself and settles by what it can see.

- **The focus rectangle** (`mouseUser`, 2026-12-20). Windows gives a new window the state of whoever
  used the machine last, so a sample's button had its dotted rectangle after a key pressed on the
  owner's desktop and not after a click. The form and each of its controls are sent the mouse
  user's state (`WM_UPDATEUISTATE`), then told to draw themselves again (`redrawWindow`): without
  that the button keeps the rectangle. Not Examples 1 to 3 of Samples 1a and 1b, whose address bar
  has the focus. Message boxes are done likewise (`boxShot`). Excel's ribbon draws a ring of its
  own round the tab that has the focus, which no UI state takes away: `Sample_5_Ribbon` makes
  Excel's window active first.
- **Settling.** `sampleWindowPicture` captures until two captures in a row are equal, each with the
  frame drawn active. A message box is let settle once before it is told anything (`boxShot`).
- **A message box of a program that is not DPI aware** (Samples 1 and 17): `PrintWindow` draws the
  box at 96 DPI in the top left of a bitmap of the window's 150% size. The picture is the frame
  scaled by `info.dpi / systemDpi`, taken from that corner (`unaware` path of
  `sampleWindowPicture`). `__COMPAT_LAYER=HIGHDPIAWARE` changes nothing.
- **Clicking.** A button of the VB package is a window of class `ThunderRT6CommandButton`:
  `BM_CLICK` posted to it works. A menu item is chosen as a keyboard user does: `SC_KEYMENU` with
  the item's letter, then `WM_KEYDOWN` of Down and Return posted to the form. **A control of the
  CustomControls package (Samples 6 and 8) cannot be clicked on a private desktop**: the controls
  read the mouse button from the hardware, and posted messages did nothing. So Sample 8 is taken as
  it opens, with its grid empty, and Sample 6's first form is the picture.
- **Sample 0**: three pictures, the main form and each report's preview window (owner, 2026-12-08),
  each in a program of its own (`sampleReportShot`). The footer reads "1 of 999": **Pages** starts
  at 999 and the first page is drawn before the count is known.
- **Sample 6** is taken once, though `SAMPLE_NOW` stops its clock.
- **Samples 1a and 1b**: the main form and each example form (`Sample_<id>_Example<n>`, owner,
  2026-12-08), every example in a program of its own.
  - **The folders** (owner, 2026-12-08): Examples 2 to 4 copy their web files into Documents, and
    Sample 1b's CefBrowser takes its runtime and cache from LocalAppData, both by `SHGetFolderPathW`
    of `shfolder.dll`, which a changed `USERPROFILE` does not move. `shfolder.dll` is not a
    KnownDLL, so a stand-in of that name beside the exe is the one loaded: `test/shots/shfolder`,
    answering `CSIDL_PERSONAL` and `CSIDL_LOCAL_APPDATA` with the folders `TB_SHOT_DOCUMENTS` and
    `TB_SHOT_LOCALAPPDATA` name (`sampleEnvironment` copies it beside the exe once per setup).
  - **Taking an example** (`sampleExampleShot`, `sampleSettled`): `BM_CLICK` on the main form's
    button, then the other form of the program. Boxes the examples open are closed with
    `WM_CLOSE` as they appear, never captured (their text holds the run's path). A page still
    darkened behind a box is never taken (`dimmed`). **twinbasic.com's newsletter box is closed
    with Escape** (owner, 2026-12-14: "We don't want that in a documentation screenshot";
    `SAMPLE_ESCAPE`): `WM_KEYDOWN` and `WM_KEYUP` of Escape are posted to the browser's own window
    (`Chrome_WidgetWin_1`), made active first. Each part is needed: Escape stops a page that is
    loading, and posted to `Chrome_RenderWidgetHostHWND` without the focus it was ignored. The
    site's front page plays an MP4, which CEF draws as an empty panel; a page the tool cannot
    reach is judged only by not changing, so this one has to stay unchanged for 3 s
    (`SAMPLE_QUIET_LIVE`) where the others need 1.5.
  - **A CEF page is drawn at the desktop's scale by the stand-in `shfolder.dll`**: Chromium finds
    no display on a private desktop and draws at 100%; the DLL writes `--force-device-scale-factor`
    (from `TB_SHOT_SCALE`) into the browser process's command line before Chromium reads it again.
    WebView2 has the right scale by itself.
  - **What goes on after an example's page is there** is left out of the comparison (owner:
    excluded rectangles): the address bar's cursor, which blinks (`SAMPLE_CURSORS`), and Example
    3's stars, which have to be moving instead. The rectangles are in the picture's pixels at 144
    DPI.
  - **What changes from run to run** (owner: taken as it comes): Example 1 opens a live site
    (google.co.uk for 1a, in the language of the IP address's country; twinbasic.com for 1b). On a
    dark Windows theme CEF paints a dark background behind a page that sets none while its text
    stays black (1b's Examples 2 and 4; a lead in [WIP.BugHunt.md](WIP.BugHunt.md)); WebView2
    draws the same pages white. The pictures show what the programs draw (owner).
- **Sample 2** (owner, 2026-12-08): its box lists the machine's IPv4 addresses, which never reach a
  picture. A stand-in `iphlpapi.dll` beside the exe, `test/shots/iphlpapi` (`SAMPLE_STANDINS` names
  each sample's), exports `GetIpAddrTable` and answers with 127.0.0.1 and 192.168.1.20. The box shows
  the sample's own separator after the last address, its defect in
  [WIP.SampleBugs.md](WIP.SampleBugs.md).
- **Sample 22** asks for administrator rights in its manifest, and a program started on a private
  desktop is refused: it is run from the IDE (F5, `startRun`) and its `ThunderFormDC` window taken
  on the IDE's desktop. No button of its form is pressed.
- **Not done**: Sample 8's file dialog. Its grid lists the properties of the chosen file, which
  include the owner and the computer name; and the button cannot be pressed (above).

## The samples' pictures: IDE views

The Samples tutorials take one picture each of the samples that are best shown inside the IDE (the
code is `// ---- samples: IDE views` in `shoot_docs.mjs`). Each setup `sample<id>` opens the sample
exported from the install unchanged, with the project names of `SAMPLE_IDE_PROJECT` in its file
paths; `sample9` is the setup of the WebView2 tutorial's `tbWebView2CreateEvent` picture.

- **Nothing is built, but for Sample 9's picture.** A build of 3, 4, 5 and 9 registers COM classes
  for the current user, so the setups only open them, and never press Start on an ActiveX
  project. Only 18, 21 and 23 run, in the IDE.
- **Code views** are `codeLines` parts (`samplePart`), several lying one over another in a
  composite (`stackedParts`) so that the lines that teach the sample stand together.
- **`sampleRunShot`** (18, 23) is the code part over the DEBUG CONSOLE, floated, with the console's
  times set in the page and cleared before the run (`clearConsole`, so that no compiler-restart
  line naming the work folder shows). 23 has no `Main`, so the caret is put inside `DemoAnimals`
  and F6 runs it. The ages 23 prints follow today's date.
- **18 runs as win64.** Start in the default win32 configuration ends in an ACCESS_VIOLATION in
  `DeflateData` (BETA 1052; a lead in [WIP.BugHunt.md](WIP.BugHunt.md)), so the take sets the
  toolbar's build select to win64 as a person does (`sampleBuildConfiguration`) and leaves it there
  for the Light pass.
- **A program waiting in its `MsgBox` is not ended by Stop**: with the box open `tbDebug_Stop`
  leaves the IDE running for over 30 s. `closeRunBox` posts WM_CLOSE to the box and the program
  ends; both 18 and 21 do it in their `finally`. Nothing a box says is ever acted on.
- **`Sample_21`** is the message box the run shows in the IDE (`App.IsInIDE`), taken as the
  programs setups take a window, `once`. `PrintWindow` draws a grey caption and no border until
  the box is also sent WM_NCACTIVATE with wParam 1.
- **The layouts**: a code view sets a layout of the toolbar and the editor alone (`codeLines`
  refuses a line that reaches the minimap), a run view the CodeLens layout; both are put back by
  `defaultLayout`.
- **`Sample_4_References` and `Sample_5_References`** (owner, 2026-12-08): Project > References of
  each, clipped as `tbWebView2References` is (`referencesListClip`). The dialog draws in its light
  colours in both of the IDE's themes, so no light file is kept.
- **`Sample_9`** (setup `sample9-access`, `once`, a window of Access): the control hosted on an
  Access form, as the page's section "Hosting the control in Access" describes. The setup reuses
  `vba_host_test`'s pieces: `startSample9Access` records the registry first (`sampleRegistry` in
  `scripts/lib/sample-host.mjs`), refuses a start with Sample 9's keys already there, and builds
  Sample 9 for win64 from a copy (`buildSampleWin64`, which registers the control for the current
  user); the shot runs `test/vba-host/Sample9.bas`'s `RunTest` in 64-bit Access (`VbaSession`)
  from the Trusted Location, and a `hold.txt`/`release.txt` pair keeps the form open while the
  window is taken. **The picture is Access's form in Form view with some of Access around it**
  (owner, 2026-12-07): the navigation pane, the form's document tab, the editor, the DevTools and
  **Read** buttons, the record bar and the status bar. **Never Access's title bar, the ribbon, the
  Quick Access Toolbar or the account area at the top right**, which show the signed-in Office
  account's initials and can show its name and e-mail: the clip starts at the top of the
  `Navigation Pane Host` window and ends at the bottom right of the status bar. The take refuses
  another window size than the fixed 1440 by 1400, a box open over the form, and a scroll bar on
  the document area. Every window text of Access is searched for the Windows user name, git's
  `user.name` and `user.email`. Access draws the navigation pane and the status bar itself, so no
  window text holds what they say: the module logs the names of every object of the database and
  the form's view, and a path (a slash, a backslash or `x:`) or one of those words in either
  refuses the picture. `closingSample9Access` unregisters the control, puts back anything the
  unregistration removed, and fails the run unless the registry's blocks are as they were.

## The samples' pictures: Office hosts

Samples 4 and 5 are add-ins for Office (owner, 2026-12-08: show them loaded, Sample 5 in Excel,
Sample 4 in Access's VBA editor), and Sample 3 is a library called from Excel's VBA. Setups
`sample5-excel`, `sample4-access` and `sample3-excel` (`// ---- Sample 5 loaded in Excel` and the
like in `shoot_docs.mjs`). Each exports its sample from the install unchanged, builds it for win64
with `tbbuild --build` (which registers it for the current user), and starts the program by
automation on the setup's private desktop through `scripts/lib/office.mjs`, a PowerShell driver
taking one step at a time. Every picture is `once`.

- **Driving Office.** The ribbon is drawn by the program, with no window for a tab or a button, so
  the driver finds them through UI Automation. The VBA editor's menu bar is an old command bar
  whose items UI Automation does not see: its Add-Ins menu is opened as a keyboard user opens it,
  `SC_KEYMENU`, and Down moves the highlight. The menu is a window of its own, laid over the
  editor's capture where it is on the screen (`onScreen`); neither is made active, which would
  close the menu.
- **Never the title bar of Excel**: it holds the signed-in account's name (`MeControlWidget`).
  `Sample_5_Ribbon` starts at the row of tabs, whose top the driver reports and the take checks is
  below the account's bottom. The editor's title bar holds no account.
- **`Sample_5_COMAddins` and the blur.** The dialog shows the selected add-in's Location: the path
  of the DLL Excel loaded, not the registry's text. So the DLL is loaded from a copy at a fixed
  path, `%TEMP%\tbshots\MyCOMAddin\Build\`, which the setup refuses to start over and removes at
  its end, and the start of the path, through the Windows user name, is blurred (owner). The
  dialog draws its labels itself: no window holds their text, so neither the user-name check nor
  UI Automation can read it, and the blur's place is measured: the driver measures with GDI the
  whole path and the part through the user name in Segoe UI, Tahoma and Microsoft Sans Serif at
  every size from 7 to 10 points; **a font must draw the whole path as wide as the picture shows
  it (within 3 pixels), or the picture is refused**, and every font that does must agree on where
  the user name ends. The same check fails if another add-in were selected.
- **Sample 3 in Excel's VBA** (owner, 2026-12-08): a new workbook's VBA project is given the
  reference and a module with the page's `TestMyLibrary`. **Excel allows both only with "Trust
  access to the VBA project object model" on** (`AccessVBOM`), and the owner chose to switch it on
  for the run: Excel's whole `Security` key is exported before and put back exactly (`restoreKey`),
  as `Software\Microsoft\VBA` is.
  - **The References dialog**: the Location is a `Static` window cut off at its right edge; its
    text is the path, so `stableWindow`'s user-name check is told it is blurred (`blurring`), and
    the blur's width is what GDI gives the path's start in the label's own font (`textWidths`).
    The list shows every type library registered on this machine (owner: fine).
  - **Opening the dialog writes to the registry**: VBA registered a type library again, giving its
    version key a default value it had not had. `restoreLostBlocks` deletes the values a changed
    key gained, since an import only adds.
  - **The Object Browser's lists are owner-drawn with no strings**: UI Automation sees no item. It
    is opened as a person opens it on a word (View > Definition); the browser hides the details
    pane for 10 to 20 ms while it fills it, so its parts are waited for, never looked for once.
- **Excel quits only once the driver holds none of its objects** (`lib/office.mjs`): with a
  `VBProject` or a command-bar control left in a driver variable, Quit left Excel running, the
  driver ended it by force, and **Office started it again with `/restore` on the user's desktop**.
  The driver releases every COM object its variables hold before it waits, and `close` answers
  `forced`, which fails each Office setup.
- **One at a time**, with `sample9-access` too (`officeHostSetup`): each compares the registry with
  what it was before its build, and an Office program one starts loads the add-ins another has
  registered. `start` waits for the turn, `end` gives it back, and `end` also undoes a build whose
  `start` failed after it.
- **The registry**, which each setup leaves as it found it, checked at its end (the setup fails
  otherwise): `HKCU\Software\Classes` (but Local Settings and the `.twinproj` association), and
  the keys that name the add-in under `Software\Microsoft\Office`, `Software\Microsoft\VBA` and
  `Software\VB and VBA Program Settings` (`officeTraces`; what is new is deleted,
  `removeNewTraces`). The VBA editor's own settings are the user's: the key is put back exactly as
  it was exported (`restoreKey`). Office's own bookkeeping is left alone.

## The tbIDE package's pictures

- **Setup `tbide`**: `test/shots/tbide`, MyAddInDemo, an add-in built into the lane's copy with
  `lane.addAddin`: each picture is the sample of the page it goes on. **An add-in reads its
  resources with `LoadResDataInternal`**, as the install's add-in samples do: `LoadResData` is the
  VB package's, which neither an add-in sample nor the Standard DLL template references (TB5079
  without it); the class and the project must not share a name (TB5139).
- **`Restart_Without_Addins`**: a composite of the toolbar and the console's `[IDE] SHIFT KEY
  DETECTED: DISABLED LOADING OF ADDINS` line. The restart is real: Shift is held in the page by
  `Input.dispatchKeyEvent` (since BETA 1045 the page follows Shift by keydown and keyup, not by the
  `tbMisc_ShiftKeyState…` commands). The restart prints the project path above the line, so the
  setup opens its project in `TbIde` under the tool's folder (`runFolder`). The console is floated
  110 px tall: grown by `fitConsole` it came out 19 px taller in dark than in Light. It is emptied
  while floated, since docked its Clear button has no size.
- **Docking is a real drag** (`dockAboveProperties`): the mouse is pressed on the grip and moved
  with `Input.setInterceptDrags` on, and the drag Chromium begins is delivered with
  `Input.dispatchDragEvent`.
- **Setup `tbide-sample10`**: Sample 10 prints the project's path, under the user's profile, as it
  loads, so the setup empties the console first.
- The console picture shows the sample's "orange" line in yellow: PrintText ignores its colour
  (BUGS-TO-REPORT, `printtext-colorrgb-ignored`, a NOTE on DebugConsole.md).

## The samples' pictures: IDE add-ins

Samples 11 to 16 (`Tutorials/Samples/Images/Sample_<n>.png`, 2x, in both themes). Setups
`sample-addin-11` to `sample-addin-16` (`// ---- samples: IDE add-ins`): one each, because Samples
10 to 14 all name their button `ShowToolWindow`. Each builds its sample with `lane.addSample` into
the lane's copy (the samples' own build path resolves to the copy, never the install's or
`%APPDATA%`'s).

- **Sample 11 (chart)**: `Rnd` is never seeded, so the numbers are the same in every run. The shot
  wraps the chart object's `update` so that the update which fills the 30 places is the last that
  draws, and draws its copy again on each take, since a switch of theme clears the canvas. The
  window stays open between the two themes (`keep`), so that Light draws the same 30 numbers. The
  setup empties the console first.
- **Sample 13 (ListView)**: its rows are 51 px only once the IDE's `styles.css` is in the tool
  window (the sheet's `.icon` margin; the sample's icons have the class), and that sheet's `<link>`
  arrives after the rows about one take in six under load. The listview caps each row at the
  height it measured, so those rows stay 41 px and the window shows three more (J-3471, and
  `--system-load` runs on 2026-12-21). `saRowsMeasured` opens the window again while a row in
  view is cut short; a resize would leave the rows out of view, and the scrollbar's thumb, as
  measured.
- **Sample 14 (VirtualListView)**: every row reads `[object Promise]`, since the sample is broken
  ([WIP.SampleBugs.md](WIP.SampleBugs.md)), and the picture shows it, as what the sample does for
  now (owner, 2026-12-16). The shot takes the new `ClickedItem:` line in the console for the click.
  The window is torn off through the ninth row in view (owner, 2026-12-16), by `tearBelow`. The
  run's log says when the rows no longer read so: the page's warning and the picture's alt text are
  then due a change.
- **Sample 15 (GlobalSearch)** is built from the sample, which is not the add-in the install ships;
  its options are saved with `SaveSetting`, so the setup is in `ADDIN_SETTINGS`.
- **Sample 16 (TODO widgets)**: the notes are the add-in's project data, which the setup writes
  with fixed dates, so that no two runs differ; `Created` is printed in the machine's date format,
  and a machine with another locale retakes the picture with its own. The Add TODO button is not
  clicked: a widget it makes carries the date of the day.

## The shipped add-ins' pictures

- **Setup `global-search`** takes the install's own `tbGlobalSearchAddIn1.dll`, with Sample 15's
  project open. Until BETA 1045 it built Sample 15; BETA 1049 ships a redesigned add-in whose
  source Sample 15 is not. Its search box loses the key typed straight after its own Ctrl+A, and
  a key typed faster than its key-up handler answers, so `gsSearch` empties the box first and
  types at 150 ms a key. The status bar's time is unsteady in pixels and allowed in words
  (`GS_TOOK`, a pattern for `themeTextDifference`).
- **Setup `addins`**: the five DLLs of the install's `addins\win32` put into the lane's copy, as an
  install has them; a lane's copy otherwise has no add-ins, which is why `Menu_Add-Ins` shows *no
  addins loaded*. The setup writes the binary files (`Header.bin`, `Badge.ico`; the template's
  icon is 64 by 63, which the ICO Designer reports as non-square).
- **The Data Explorer reads a CSV file through the Jet text driver**, which every Windows has for
  the 32-bit compiler the lane runs; the CSV is in `AddinData` under `PACKAGE_ROOT`. The grid
  draws its rows on a canvas: a shot waits for the bar's *of 12 records*, not for a cell's text.
- **Diff Compare compares two `.twin` files, not text files**: on BETA 1045 Select for compare on a
  `.txt` file shows *Unable to publish comparison: Automation error* (a lead in
  [WIP.BugHunt.md](WIP.BugHunt.md)). Select for compare offers the file to every IDE of the same
  Windows user, the user's own included if it is open with the add-in; the pictures never open
  **Compare With**, which lists the other IDEs' offers.
- **`DiffCompare.light.png` shows the code very light grey on white.** The add-in's diff editor has
  the theme `vs-dark` whatever the IDE's theme (a lead in WIP.BugHunt.md); the picture shows what
  the IDE draws.
- **The Hex Editor's Shift+click selects up to the byte before the one clicked**, so the shot
  clicks byte 42 to select the 26 bytes from 10h.

## Package server

- **Setup `package-server`**: the sample with `test/shots/packages`, signed out, TWINSERV's live
  list. Its APPDATA is `PACKAGE_ROOT\AppData\Roaming`, a neutral root for the path the two
  linked-package questions name. Every shot ticks what it shows and unticks it again before it
  leaves the dialog (the IDE deletes the project's copy of an embedded package at once), and
  `packagesClean` empties the local packages folder (never the folder itself: the IDE does not
  make it, and an export fails with an alert) and fails a shot when an earlier one left a package.
- **The linked-package sequence is one project**, not two: the IDE asks "Local Package exists"
  whenever a package with a local copy is ticked (`g_UserPackagesInfo`), so tick, untick Embedded
  (the IDE writes the copy), untick, tick again gives `f48a7254`, and Download it from TWINSERV
  (EMBED) then Embedded unticked gives `8cf72685`.
- **`f66fb240`** (setup `settings-linked`): Restart the compiler (from MEMORY) with the copy deleted
  hangs at 5% then UNAVAILABLE for good, Apply Changes (from FILE) does not: an IDE defect, not
  yet in BUGS-TO-REPORT.md.
- **`db4636f6`** (setup `package-check`): the IDE downloads only the newest build, and a package
  imported from a file has no publisher, which the check needs. The tool downloads OLEGuids 1.0.0.9
  from TWINSERV by the IDE's own address and adds the reference the IDE writes for a TWINSERV
  package. OLEGuids replaces WinDevLib in the page (WinDevLib publishes weekly, and is 23 MB).
- **`e749e10f`**: the full dialog fills Available COM References (hidden), whose paths name the
  user: the shot waits for that list and then renames the user in the page.
- **`f48a7254`** starts at the question's left edge: the row being ticked shows an animated spinner
  no two captures hold alike. **`e2a65dfe`**: the completion list is the IDE's own, shows types as
  `...` until the compiler gives them, never asks for the row with lazy index 0
  (`bugs/completion-row-zero-no-type`: the shot asks for it, and retyping the dot would not help),
  and `triggerIntellisense` places it at the text cursor's box as drawn at the time, which is at
  the dot or, now and then, already after it: the shot moves it to where the cursor's box stood at
  the dot (owner).
- **Compiler crash, not narrowed**: about 3 runs in 10 of the setup, an Apply that embeds or removes
  CSharpishStringFormater meets `NATIVE EXCEPTION: ACCESS_VIOLATION {no-basic-code}
  [twinBASIC_win32.dll+0010BD3F]`; ten probe cycles of the same steps did not reproduce it. Not
  queued. `applyChanges` clears the DEBUG CONSOLE first, so one crash does not fail every later
  Apply, and prints the crash lines.

## Not of the IDE

- **`16833fae`** (setup `import`): `test/shots/vbp` (ImportDemo) staged with CRLF on
  `PACKAGE_ROOT\Projects`, with a `.res` the tool writes (`scripts/lib/res-file.mjs`). The IDE's Open
  dialog is native, so the take calls `importFileByPath` with the file. Cancel ends the import's
  compiler and the IDE then restarts its own, writing a DEBUG CONSOLE line that names the work
  folder: the take waits for the restart and clears the console, or the light pass's page fails
  the user-name check.
- **`IDE/Images/Webpage.png`** (setup `webpage`): the pane's page is a second WebView2 on the IDE's
  DevTools port. The take sets `liveWebpanelSettings` in the page (the user's saved settings are
  read by the IDE but never shown or written), floats the pane, freezes the pane's page from its
  target (`scripts/lib/shot-freeze.mjs`) and shows the copy in a frame of the IDE's page at the
  pane body's place, zoomed as the pane's page is ([Pictures as SVG](#pictures-as-svg), Frames).
  The IDE itself draws a host screenshot into the pane when something covers it
  (`AskForAdditionalWebview2Screenshot`): not used. The target's text is searched for the user
  name with the page's.
- **`94490c87`, `ac019c1a`** (setup `web`): no IDE; puppeteer's Chrome started by `launchOnDesktop`
  on a private desktop (not headless, so its user agent is the ordinary one) with
  `CalculateNativeWinOcclusion` and the backgrounding of occluded windows off: on a desktop nobody
  sees, Chrome otherwise draws no frame and a capture waits forever or holds a blank page. Both
  `once`, at 2x, light. A clip is in document coordinates (`pageClip`). Microsoft's page rebuilds
  itself after `load`, so `scrolledTo` waits for the page to stay still. Nothing is clicked on the
  cookie banner. The GitHub page is the repository's release list, whose first release is the
  newest (`releases/latest` skips pre-releases). Its numbers are the day's, so the FAQ's alt does
  not name them.
- `test/addin/help.test.mjs` fetches `/favicon.png` as its sample PNG, so `favicon.png` must stay a
  PNG.

## Machine state in the pictures (owner)

- **The IDE's settings** (View's ticks, IDE Options' values, the debugger options, user panel
  layouts and keyboard groups) are set to their defaults **in the page only** — `liveIDEOptions`
  and the like, in memory, never saved (`--no-save-ide-settings`, and the page's `PAGE_DEFAULTS`
  also blocks `RemoveRecentsList`, which the flags do not guard) — so no picture shows the user's
  choices and nothing is written to the registry.
- **About's licence line**: the tool waits for `licenceIsSet` before opening About, so it shows the
  edition, never NOT READY.
- **The window is shown maximized** (owner): the title bar's Restore button, not Maximize, whatever
  the user's own IDE window was. `PAGE_DEFAULTS` calls the page's
  `cefWindowChangeNotification("WINDOW-MAXIMIZED")`; the window itself is left alone, since the IDE
  saves its place in the registry whenever it is maximized or restored.
- **The language tick** stays on whatever language the IDE runs in.
- **`llvmdoc2`** shows the default thread count, 1.

## Project-setup pictures (owner)

Project Settings, the panels, Project Explorer, Sample 6, Sample 15 and Global Search. Sample 6's
control images are in the CustomControls package's Miscellaneous folder, not the project's, and
the tutorial says so.

- **History's times are fixed in the page**, as the recent lists are, and its project is a
  project-made fixture.
- **The glyph crops** are element clips, 2x, shown at half size.
- **A control's Toolbox icon is a picture of its own** (owner, 2026-11-18), taken like a glyph:
  setup `toolbox-icons`, each tile's 24-pixel icon box clipped (`toolboxIconShot`, the names in
  `TOOLBOX_ICONS`) into `docs/Reference/Images/Toolbox/<Control>.png`. With `--svg` the SVG holds
  the IDE's own icon file. The control's class page shows it before its opening sentence and
  Controls.md before the control's link, with an empty alt text, since the name stands beside it
  ([WIP.Authoring.md](WIP.Authoring.md#page-template)). A control added to the Toolbox gets a name
  in `TOOLBOX_ICONS`; one of a package FormsDemo does not reference (CustomControls, WebView2,
  CEF) has no picture yet.
- **A machine or account value becomes a neutral one** (Publisher blank or a project-made name; the
  COM list shows this machine's, under the username check), and prose that names the old value is
  changed to match.
- **An old-design picture is retaken in today's look**, with alt text and prose rechecked.

## Designers, code and composites (owner)

- **Composites** lay their parts out on the IDE's background in the picture's theme, with a gap,
  code on the left and the panel on the right, one red arrow across.
- **Replica select lists** take one style: a white list, 1 px grey border, the IDE's font, the
  current option on mid-grey `#6E6E6E` with white text.
- **The CustomControls tutorial's pictures** come from a project-made fixture,
  `test/shots/customcontrols/`, with a class using the tutorial's names (`MyField`, `MyEnum`); the
  Toolbox may list two grids.
- **No mouse pointer** is drawn in any picture.
- The designer pictures come from a `designer` setup that stages files onto the sample fixture at
  run time; controls are put on forms by hand-written `.tbform` files.
- **Designers and the Format menu.** Toolbox_Report is the *docked* Toolbox: a floating one lists
  every tool even with a report active (`reportDesignerMode` is set on `#bodyInner`, which a
  floating panel is outside) -- a possible IDE defect, not yet reproduced or queued. After the
  Format shots the designer marks frmControls changed with no control moved (cause unknown), so
  those shots close it with Discard Changes.
- **Properties and Toolbox.** Setup `forms` is `designer` without the add-in; `settings-webview2`
  also stages `test/shots/designer/webview2/`, since only that setup references the package.
  PROPERTIES is grouped by category only, and **a property's description is never shown at the
  panel's foot**: it goes to the designer's own `.proprtiesBoxFooter` inside the code panel, not
  the tool window -- a possible IDE defect, not reproduced or queued. The WebView2 tutorial points
  to the class reference instead.
- **Replicas and composites.** **Replicas** are the overlay's `list` primitive. **Composites** are
  `scripts/lib/shot-composite.mjs`: each part captured alone (a code part is the real editor with
  the other lines hidden and the line, bracket and occurrence highlights off in the page; a panel
  part a cut-out of PROPERTIES), anchors resolved while it shows, then laid out in columns 40 px
  apart on the IDE background. 1b adds ` = 42` in the page and reopens the form: an open designer
  never takes a new default and shows no RESYNC (the page's TIP says it does; only a default value
  was tested). A custom control's Left/Top/Width/Height read in twips, its `PixelCount` fields in
  pixels.
- **Code views.** `codePart` wraps `codeLines`. Setup `code` stages `test/shots/code/`;
  `buildConfiguration` clears the DEBUG CONSOLE, whose compiler-restart line names the user's
  folder. Inline hints need *Always show IDE Inline Code Hints* (`codeHintsVisibility2`), set in
  the page only. The ClassId hint shows only for `[ ClassId () ]` above a class, put in by
  `executeEdits`: typed, the IDE reformats it to `[ClassId()]` with no hint. The JSON view shows the
  file's text, so `frmCustomJson.tbform` holds `"MyField": 0` (in `frmCustom` it would override
  `= 42` in 1b).

## Pictures as SVG

`--svg` writes each picture a second time, as `X.svg` (and `X.light.svg`), drawn from the page the
PNG was just captured from, and the build shows it in place of the PNG
([WIP.Build.md, Pictures as SVG](modules/twinDocs/WIP.Build.md#pictures-as-svg)). **How a picture is drawn is in the
code**: `scripts/svgshot/capture.mjs` (`collectBundle`: what is read from the page),
`snapshot-svg.mjs` (`renderSvg`: each construct, with the Chromium function it follows), `fonts.mjs`
and `scripts/subset_font.py`, `diff.mjs` (the judge), `bundle.mjs`, `redraw.mjs`, and the pages
under `scripts/svgshot/bench/` that hold each construct's fitted figures (`node
scripts/svgshot/bench.mjs`, outside every gate, needs Edge and fontTools; figures in
`bench/baseline.json`, `--update` records them; `node scripts/svgshot/pixels.mjs <png> x y w h
--beside <png>` prints a rectangle of two pictures as letters).

**Owner's decisions:**

- Text is real text, in per-picture subsets of the fonts the IDE drew it with, cut by fontTools
  (`scripts/subset_font.py`), hinting kept. Glyph outlines render poorly and are not used; nor is
  harfbuzzjs ("don't mess with harfbuzz").
- The PNG and the SVG are both committed. One SVG per theme, not a single SVG switching on CSS
  variables.
- Pages name `X.png` and the build substitutes; `png` in the attribute block keeps the PNG.
- `picture_svg` in `_config.yml` per output: online and book on, offline (and so the help archive)
  off.
- No `<picture>` fallback for old browsers; the per-picture `png` instead.

**Rules the code cannot state:**

- **An embedded image keeps its pixels and any notice of whose it is, and nothing else** (owner).
  `renderSvg` passes each through `compactImage` (`scripts/lib/compact-image.mjs`, which
  `scripts/imagestrip/` matches; [WIP.SiteBuild.md](WIP.SiteBuild.md) beside `imagestrip`;
  `test/compact-image.test.mjs`). The 318 by 346 pixels of a 16-pixel icon such as tB-Red are the
  IDE's own asset at its own size, and stay so (owner).
- **The SVG's size is the PNG's**: `capture` gives `svgOfPage` the clip with the PNG's width and
  height (a clip half a CSS pixel past a whole one is captured a device pixel short).
- **The judge** (`diffSvg`) compares by luminance as seen over black and over white, a shift of one
  device pixel allowed, and draws a half-pixel picture at the whole size above it (BETA 1033
  centres its dialogs at half pixels). A canvas `drawImage` at the PNG's size is no answer:
  without the GPU it draws an SVG otherwise than an `<img>`. The boxes stay snapped to whole CSS
  px (`grid` 1): snapping to device pixels made 95 pictures worse and let none more pass the bar.
- **A converter change is tried with `replay.mjs`, not a retake** (owner). `--svg` saves every
  picture's bundle (everything the converter needs from the page) in `.svgshot-bundles/`
  (gitignored, never under `docs/`: a bundle holds the user name), one Brotli file per picture
  holding both themes (the light bundle is mostly the dark one, which gzip's 32 KB window does
  not find). A bundle answers only what the converter asked at capture; a question it has no
  answer for is a *miss*, and replay lists the pictures whose misses are new, with the `--only`
  command that retakes them. **A change to what is read from the page that no miss shows raises
  `BUNDLE_VERSION`**, in the same change: a bundle of an older version is not read, and replay
  lists it as needing a retake. A style a converter change newly reads goes in `MISSABLE_STYLES`.
  Drawing bundles in `tbdocs` is a later step, not done: it needs the bundles committed, so
  cleaned of the user name, and complete, since CI has no Windows fonts to measure with.
  `--jobs` of `replay` are processes, each with a browser started with `--disable-gpu`.
- **A filter of colour functions is baked, not drawn** (`colour-filter.mjs`; owner): Chromium's PDF
  backend cannot express an SVG `<filter>` and draws the whole filtered group as a bitmap, text
  included. A real filter stays only round an embedded image and over a group that blends or
  already holds one. One SVG serves screen and book.
- **The bar** (`SVG_FAITHFUL` in `scripts/lib/shot-policy.mjs`): an SVG with more than 0.25% of its
  pixels 96 grey levels or more off is not written, and an older one is removed. Anything not
  drawn falls to it. A picture's entry in `test/shots/manifest.json` can move it and leave
  rectangles out (`svgRule`).
- **An SVG changes with its PNG** (owner). The SVG of a picture whose PNG is not rewritten stays as
  it is, with its bundle, since it is drawn from the whole page, layers the picture does not show
  included, and those differ from run to run; a picture sitting on the bar would otherwise be
  written in one run and removed in the next (`bundleFollowsSvg`, owner, 2026-11-02). `replay.mjs`
  draws it again after a change to the converter. **A review that accepts a run's SVG writes it
  all the same** (owner, 2026-11-01; `svgFollowsPng`'s `accepted`): that is the way to replace an
  SVG drawn from a bundle the capture recorded wrongly. **So does a run whose picture's cached
  bundle cannot draw it again** (owner, 2026-11-02; `svgFollowsPng`'s `stale`, from `redraw.mjs`'s
  `staleBundle`): the run's SVG is judged and written as with its PNG, and its bundle cached.
- **One line** (`oneLine`): git checks an SVG out with CRLF where `core.autocrlf` says so, so an
  embedded icon and the annotation layer's XML are written with no line breaks; a checkout then
  changes only the last line ending, which `writeSvg` (`scripts/lib/shot-apply.mjs`) ignores.
- **A frame of another process is not in the snapshot** (owner: cross-origin frames in general): a
  picture that would have one is taken another way (owner, 2026-11-02: the shot substitutes a local
  copy for the remote page): `scripts/lib/shot-freeze.mjs` freezes the page from its own target
  into one document and `showFrozen` shows it in an `<iframe srcdoc>` of the page the picture is
  taken of. Help_Window's docs frame takes the copy by srcdoc; the Webpage pane, a second WebView2
  the host lays over the pane, gets a frame of the IDE's page at the pane body's place, zoomed by
  CSS as the pane's page is. **The help window's WebView2 gets `--force-device-scale-factor=1`
  too**: without it its snapshot is in the display's px and the whole SVG is drawn 1.5 times too
  large. The add-in takes further browser arguments under the test switch,
  `TB_DOCS_HELP_WINDOW_ARGS`.
- **A scrollbar rule in an `@media` or `@supports` that does not hold** (the site's dark theme only,
  in a light picture) is skipped, or the viewport's bar is drawn transparent.
- **`__COMPAT_LAYER` and Edge** (`withoutCompatLayer` in `bench.mjs`): Windows' application-health
  detection can put `__COMPAT_LAYER=DetectorsAppHealth` on a process; Edge started under it starts
  itself again without it and Puppeteer reports "Failed to launch the browser process: Code: 0".
  The bench starts Edge without the variable. A new Edge can move the pages' figures a little with
  the converter unchanged: record the baseline again (`--update`).
- **fontTools is patched** for the weight cut of a variable font (`patch_gvar_subset` in
  `subset_font.py`): the subsetter's `gvar` step (4.65.0) fails with `KeyError '.notdef'` when one
  axis of a font that keeps another is pinned. Delete the patch once fontTools does the same (no
  issue filed upstream yet).
- **Not drawn** (the run reports each under "not drawn"): the list is in the code's reports and
  `snapshot-svg.mjs`; among the known: a thin platform scrollbar, a textarea's resize grip, a
  number input's spin buttons, an indeterminate checkbox, conic gradients, `filter: hue-rotate`, an
  inset shadow's blur, and in an inline `<svg>` a `<foreignObject>`, text decoration and animation.
  A canvas is a raster. The WebView2 download page's Version arrow is an `unsteady` region.

## Pictures from a signed-in Chrome

The six GitHub pictures need the owner's account, so no agent can take them, and pictures taken by
hand are PNGs that cannot be drawn again. The owner's decision (2026-11-05): a Chrome extension
that does what `shoot_docs.mjs --svg` does in the IDE's WebView, so that a capture can be replayed
later. How to use it is in [Tools-IDE](docs/Documentation/Tools-IDE.md#svgshot-extension).
`node scripts/svgshot/chromeshot.mjs <capture | folder>` turns what the extension saves into
`X.png`, `X.light.png`, their SVGs and their bundles; `chrome_try.mjs` tries the extension on a
public page in a Chrome of its own.

**The folder `scripts/svgshot/` is the extension** (`manifest.json` there; its own files in
`chrome/`). An unpacked extension loads nothing from outside its root, and a build step that copied
the modules would be a second copy to go stale, so the capture code is one set of files, and the two
callers differ in their `conn`: `lib/tb-cdp.mjs`'s socket, and `chrome/conn.mjs`'s
`chrome.debugger.sendCommand`. Nothing in the extension draws. `test/svgshot.test.mjs` follows the
imports from the manifest and fails on a Node module or a path outside the folder.

**A side panel, not a popup**: it stays open while the page is set up, and a click in the page does
not close it. It is also a page: a service worker has no `URL.createObjectURL`, and a `data:` URL
over 2 MB does not reach `chrome.downloads`. Permissions are `debugger`, `downloads` and
`sidePanel`, with no host permission and no `tabs`.

**The display's scale is the one thing that differs from the IDE.** The IDE gets
`--force-device-scale-factor=1`; the owner's Chrome cannot, and the dev box is at 144 DPI. At 150%
a snapshot's boxes are 1.5 times the CSS pixels, so the converter would draw everything that much
too large. A tab's zoom of 1 over the display's scale brings the layout back to 1x (`bounds`
equals `innerWidth`), and then an emulated width w is w/zoom CSS pixels, `devicePixelRatio` is the
emulated scale times the zoom, so the emulated scale is 2/zoom, and a clip is in the emulated
size's units. `take.mjs`'s `layoutPlan` does this, and each capture refuses a page not at 1x. The
zoom is per tab, and goes back after the capture. The override's `scale` is left out (Chrome
enlarges the page inside the view and cuts off the right and the bottom), so on a display at 150%
the page takes two thirds of the tab during a capture, in its top left corner. A clip that starts
left of the page comes back with the page drawn at half its size and the rest black, so a drag's
clip stays inside the window (`unionWithin`).

**Masking** (2026-11-06). A black box would show that something was hidden, and a crop would limit
what a picture can show, so a private word is replaced in the page by a stand-in before the
capture, and the PNG and the SVG are of the same masked page. The list is
`scripts/svgshot/private.json`, in the extension's folder, so that the panel can read it, and
ignored by git; `private.example.json` shows its form. `maskPage` covers text, field values and
attributes in every shadow root and same-process frame, and shows a grey head for an `<img>` whose
alternative text, address, link or hover card holds a word. A page can draw a word again, as React
does, so `maskPage` runs again just before and just after each PNG, and a capture is taken again
when the second pass finds anything. Then come two checks and a scrub (`drawnWords`,
`scrubBundle`, and a search of the bundle's JSON), and `chromeshot.mjs` then asks the same of a
wider list, with the Windows user name and git's `user.name` and `user.email`
(`private-list.mjs`), of the bundle and of the SVG, before it writes anything, whether or not the
SVG is written: the PNG shows what it was drawn from. `replay.mjs` asks it of each SVG.

**What the mask cannot do:** text in a raster or a canvas, and a frame of another process. No OCR
reads a PNG, so the owner looks at the preview. A bundle holds the rest of the page, ids and all: it
stays in the gitignored cache, and `chromeshot.mjs` refuses to read a capture under `docs/` or from
where git would take it.

**Images.** The converter draws only a `data:` image, so `take.mjs` reads each `<img>` in the clip
with `Page.getResourceContent` and shows it as a `data:` URL for the capture. A CSS
`background-image` of another address is not embedded: the judge sees it missing, and GitHub's six
pictures have none.

**A theme** is `Emulation.setEmulatedMedia`, and on GitHub the attributes `data-color-mode`,
`data-light-theme` and `data-dark-theme`, since the account's own setting can name one theme
whatever the preference says. `quietPage` is a constructed style sheet, because the page's
Content-Security-Policy can refuse a `<style>` a script adds.

**A picture is trimmed from the whole window** (owner, 2026-11-06). A rectangle dragged by hand
comes out a little different at every retake, so a shot of the table is taken with **Whole
viewport** and `chromeshot.mjs` cuts it down (`trim.mjs`): the box round the anchors of the shot's
`trim` and the marks drawn, with 8 CSS px round it, in document coordinates, so that a scroll
changes nothing. The area is worked out from the capture and not in the page, so that a change to
the table trims the same file again, which is why `trim.mjs` has its own small CSS matcher. The six
are laid out at `PAGE_WIDTH`, 1280.

**A take is driven from the tools** (owner, 2026-11-06). `chromeshot.mjs --take`, which
`shot_review.mjs` runs ([WIP.ShotReview.md, Runs](WIP.ShotReview.md#runs)), does what a person did
by hand round the capture, and nothing of the capture: only the person signed in takes it.
`chrome-take.mjs` keeps the extension in `%LOCALAPPDATA%\svgshot\extension`, a folder of its own, so
that Chrome's unpacked copy does not go when a worktree does; a folder that is not the extension is
refused, since files are removed from it. Each shot has its `url` in the table, opened with
`rundll32 url.dll,FileProtocolHandler`. A capture is noticed by the download folder's mtimes (the
user's known folder for downloads, read from the registry); the extension keeps the permissions it
had, so the run tells the panel which picture is next in `next.json`, which the panel reads every
two seconds. `chrome_try.mjs --follow` shows that this works in a real panel.

**The signed-in pages** differ from logged-out ones. A capture holds the page's whole DOM, so the
anchors are read from it. GitHub's class names are hashed, so an anchor uses `data-testid`,
`data-component`, an id or `[class*=...]`. An anchor that finds nothing asks the owner to click, and
a click can take a whole drop-down, so a mark on anything over 48 px tall is a box. Two buttons say
**Run workflow**, the first in the DOM the one in `#__primerPortalRoot__`. **A mark is drawn on
whole CSS px** (`wholeBox`): in the owner's Chrome a mark at a quarter pixel is drawn on device
pixels in the PNG and half a device pixel away in the SVG, which Chrome for Testing 148 does not
show, so `chrome_try` cannot catch it. A trim's `pad` can name a side, and a badge on the left of a
link covers the word before it, so each mark has a `side`.

**Not tested by a session:** the trim of a signed-in capture from end to end, since the signed-in
captures made so far were dragged. `chrome_try` cannot drive the owner's branded Chrome, which
ignores `--load-extension` since Chrome 137, and signs in to nothing. A wrong anchor costs a click.
Marks use `ring`, `box` and `badge`; the old pictures' arrows are not copied. No pair of trims of
one scrolled page has been compared.

**A second address.** `confirm-merge`'s Commit email list holds every address of the account, and
only the selected one is drawn. `chromeshot.mjs` counts each option as shown, so an address
`private.json` does not list refuses the capture, though neither its PNG nor its SVG shows it. That
is kept strict: it costs a line in the list.

**After the six are retaken** (the owner's): the page's `{:width height}`, which `chromeshot.mjs`
prints, the alt text of each picture against what it now shows, and any other mention of `main` as
the base branch.

**Open, the owner's:**
- The SVGs are to be checked in browsers other than Chromium's, with an online tool; leave them as
  they are until then.
- fontTools' `gvar` subsetting bug, worked round by `patch_gvar_subset`, is to be reported
  upstream: one line in `subset/__init__.py` (a glyph missing from `gvar.variations` read as having
  no variation), with a reproducer on a font with two axes under a free licence, such as Inter 4's
  variable file, never a Microsoft font.
- Whether the licences of the Microsoft fonts the pictures embed subsets of allow publishing them in
  the SVGs. Their embedding flags (OS/2 `fsType`) allow it: Segoe UI (regular, bold, semilight),
  Consolas, Segoe MDL2 Assets, Segoe UI Symbol and the web's Segoe UI Variable are 0x8, editable
  embedding; Cascadia Mono is 0x0, installable. The flags are not the licence.
