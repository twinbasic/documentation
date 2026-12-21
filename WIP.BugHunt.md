# Bug hunt: leads not yet investigated

Documenting is the main job. A suspected defect met along the way is written down here, in a
few lines, and left. Nothing in this file goes upstream, and nothing in it is evidence for a
page: a callout needs a reproducer, a lane or a case, never a lead.

[BUGS-TO-REPORT.md](BUGS-TO-REPORT.md) is the next stage, for a defect that has been narrowed
and confirmed. The owner decides what is filed from there, and when, so that twinBASIC's
developers get a few reports they can act on rather than everything a session saw.

## How a lead moves on

1. **Write it down and go back to the page.** Each lead has: the build it was seen on, where
   it was seen (the fixture, setup, probe or page), what was seen, and what is not known yet
   (VB6 not checked, may be a misuse). Mark it **page affected** when a page now says something
   the lead contradicts.
2. **A lead is investigated only when** a page it affects is being worked on and needs it
   settled, or the owner picks it. A lead does not get investigated just because it is there.
3. **Investigating** means narrowing it to a reproducer with nothing else in it, on the newest
   BETA installed, with VB6 checked where VB6 has the feature, and misuse ruled out. It ends in
   one of these, and the lead leaves this file:
   - **Misuse or a wrong expectation**: the lead is deleted, and a page that said the wrong
     thing is fixed.
   - **A defect of a contributed package**: a failing case in the package's test project,
     recorded in its `expect.json` ([test/package-tests/README.md](test/package-tests/README.md)),
     and a callout on the page if a reader would meet it. Not a BUGS-TO-REPORT entry, unless
     the cause turns out to be twinBASIC's.
   - **A defect of twinBASIC** (the compiler, the IDE, or a default or built-in package): an
     entry in BUGS-TO-REPORT.md with its reproducer under `bugs/<slug>/`, made with
     `node scripts/bug_repro.mjs new`, and a callout on the page if a reader would meet it.
4. **A lead nobody can reproduce on the newest BETA** is deleted, with a line in the commit
   message saying so.

## Reproducers

- `node scripts/bug_repro.mjs` --- the reproducer projects under `bugs/<slug>/` for the entries of [BUGS-TO-REPORT.md](BUGS-TO-REPORT.md): `new`, `pack` (impexp, then the zip, written in Node), `compile`, `build` and `run` through `tbbuild` and `tbrun`, `vb6` (builds the optional `vb6/` VB6 project beside the twinBASIC one in a temp copy, runs its exe on a private desktop, and prints its `out.txt`; a project with a form or a user control is built without Unattended Execution, which VB6 refuses for it; `pack` zips its sources into `<slug>-vb6.zip`; VB6 is started only by `scripts/lib/vb6.mjs`, never from a shell; a graphical defect's `images` key makes `run` and `vb6` keep what the `PngDump` modules of `test/repro-templates/png/` draw as `images/<name>-tb.png` and `-vb6.png`, with a `-compare.png` of both, tested by `test/png.test.mjs`), `file` (moves a filed entry and its reproducer to `bugs/filed/<slug>/`; `file --marked` does every marked entry), and `verify`, which reads each `bugs/*/repro.json` and `bugs/filed/*/repro.json` and says whether the bug still reproduces on the newest beta; a `lane` reproducer names the `ide-test` or `addin-test` lane and tests that assert its bug, which `verify` runs last through that runner, a `probe` one a script under `scripts/`, and a `test` one its own `[TestCase]` Subs and compile cases through `tbrun --tests`, judged by the `PASS` lines of what is fixed and the `FAIL` lines of the bug (`new --template tests` starts one). **No reproducer should need a person at the IDE** (owner): a bug the IDE has to be operated for gets a lane test, and `manual` is left for what cannot be automated at all. It has no wrapper. **`verify` is run by a person only**, never by a gate or CI: it needs a twinBASIC install, like `examples.bat`. Each `tbbuild` and `tbrun` it starts takes a slot of its own from `tbbroker`; `--jobs N` runs N at once. Its command-line cases are in `scripts/lib/cli-cases.mjs`, and need no IDE.

## Leads

### CEF package

Seen on BETA 1052 by the `smp-1b` setup of `shoot_docs` (Sample 1b, CEF v145 win32, built
unchanged), with Windows' app theme dark (`AppsUseLightTheme` 0). Not narrowed, not checked
with a light theme.

- **A CefBrowser paints a page that sets no background dark grey (#1E1E1E), and the page's
  text stays black.** Sample 1b's Examples 2 ("Welcome to WaynesWorld!") and 4 (the Markdown
  preview) are hard to read; the same pages in Sample 1a's WebView2 are white. May be the
  package's default background colour following the Windows theme, CEF's own default, or the
  pages' missing `color-scheme`; not separated. **Page affected**: the Sample 1b tutorial's
  pictures of Examples 2 and 4 show it (owner: keep them as drawn).

### VB package

Seen on BETA 1042 by the `vb` setup of `shoot_docs` (fixture `test/shots/vb`). None checked in
VB6.

- **`Controls.Add` of a control class no form holds** raises -2147467259, and never makes a
  QRCode.
- **`TypeOf <MDIForm> Is Form`** is True.
- **`Form.BorderStyle` set at run time** gives the tool-window styles and the fixed dialog
  style no extended window style.
- **A menu's `ShortcutId` set at run time** shows no shortcut text. **Page affected**: the
  Menu page says it does.
- **`MousePointer` `vbIconPointer` and `vbSizePointer`** set a null cursor.
- **A Report's preview** never returns from its first `DoEvents` on a private desktop. May be
  misuse, or the private desktop.

Seen on BETA 1055 by `tbrun` probes of what BETA 1053 to 1055 added to the VB package (a
project with an empty `Form1`, Runtime SVG support on; not kept). None can be checked in VB6,
which has none of these members.

- **`QRCodegenResizePicture` ends the run with an access violation.** `Set small =
  QRCodegenResizePicture(pic, 64, 64)`, with `pic` the StdPicture `QRCodegenBarcode("HELLO
  WORLD", ModuleSize:=10)` returns (an enhanced metafile, `Type` 4): `NATIVE EXCEPTION:
  ACCESS_VIOLATION /QRCodeHelper.twin; QRCodeHelper.QRCodegenResizePicture LINE 000455
  [ole32.dll+000A051B]`, win32, one run. The module became public in BETA 1053. Not known: whether
  it is the `ByRef pPicture As IPicture` parameter given a StdPicture variable (an `IPicture`
  variable not tried), whether a bitmap picture crashes too, whether
  `QRCodegenConvertToData(pic, w, h)`, which calls it, crashes, and win64. A place to start:
  it passes `IID_IPicture(0)` to `OLEAUT32.OleCreatePictureIndirect`, where
  `QRCodegenConvertToPicture`, which works, passes `VarPtr(IID_IPicture(0))`. **Page affected**:
  QRCodeHelper.md documents the function with no example and no word of the crash.
- **`Form.TopLevelWindow = False` after `True` does not give the form its owner back.**
  `GetWindow(hWnd, GW_OWNER)` is non-zero on a loaded form, zero after `TopLevelWindow = True`,
  and still zero after `TopLevelWindow = False`. The source sets `GWL_HWNDPARENT` to
  `InternalOrigParentHwnd`, a field nothing assigns, in Form.twin and MDIForm.twin alike. The
  MDIForm not run. **Page affected**: the Form and MDIForm pages say only what `True` does.
- **`PSet` on a form with `ScaleLeft` and `ScaleTop` set to 100 over a pixel scale** left no
  blue pixel at pixel (30, 30) nor at (130, 130) after `Form1.PSet (130, 130), vbBlue`, where
  `Point(130, 130)` in the same scale read the pixel at (30, 30). One run, an unshown form with
  `AutoRedraw` True; where the point went is not known, and `Err` was not read after the call.

Seen on BETA 1063 by `tbrun --exe` probes of what BETA 1063 implemented in the VB package
(App logging, Clipboard pictures; a Standard EXE referencing VB, win32; not kept), each run
beside the same code in VB6 through `vb6run`.

- **Calling an `App` member late-bound crashes**: `CallByName(App, "LogEventSource",
  VbGet)` is an access violation in the IDE and in the exe. `_App` extends `IUnknown`, not
  `IDispatch` (its declaration's FIXME says so), and `TypeName(App)` is `Unknown`. VB6 not
  checked; may be the same for `Clipboard` and `Screen`.
- **An exe that uses `Clipboard` opens a box**, *Failed to create window with class
  ThunderRT6Main.*, on tbrun's private desktop, at every run, and exits as it would
  without it. An exe that uses `App` logging and no `Clipboard` opens none, and VB6's exe of
  the same code none either. Not narrowed: may be the private desktop. Seen with
  `bug_repro.mjs run --exe` of a project like `bugs/clipboard-error-descriptions/`.

Seen on BETA 1042 by a `tbrun` probe of the Data control (a form with `Data1` and `TextBox1`,
a three-row table the probe makes with DAO; not kept). None checked in VB6. On win32 with Jet
the control opens the database, moves through it, and the bound TextBox shows each record.

- **`TextBox.DataField` set before the Data control has a recordset** raises 545, *Unable to
  bind to field or DataMember*; set after `Data1.Refresh` it binds. **Page affected**: the
  first sample of the Data page binds in `Form_Load` with no `Refresh`. May be the order VB6
  needs too.
- **A bound TextBox's `Text` assigned in code**, then `Data1.Recordset.MoveNext`: the record
  keeps its old value. May be misuse (VB6 may save only on a move by the control's buttons).
- **win64, `DefaultType = vbUseACE`**: `Data1.Recordset.MoveLast` after a `Refresh` that
  opened an `.accdb` is a native exception, and the run ends. The same probe passes on win32
  with Jet. Not narrowed: late-bound call, ACE or 64-bit.

### UserControl (from the xCalendar work)

Seen on BETA 1052 and 1055 with xCalendar 1.0.0.17's control on a form, win32 and win64; not on
1034, and 1042 and 1045 not checked. Not narrowed to a UserControl of our own; VB6 not checked.

- **A UserControl whose window is resized with `MoveWindow` does not lay itself out again.**
  xCalendar moves its picture box and its lists in `UserControl_Resize`. After `MoveWindow` on the
  control's window the window has the new size, and the lists stay where they were; on 1034 they
  moved. A resize with the control's own `Move` lays it out on every build checked, so a program
  that sizes a control by its properties is not affected. Whether `UserControl_Resize` is not
  raised at all was not looked at. The package's cases resize with `Move` (`Rig.ResizeCal`).

### UserControl (from the VBCCR18 work)

Seen on BETA 1042 with VBCCR18 1.8.0.136's controls on a form. None checked in VB6, and none
narrowed to a UserControl of our own.

- **A form does not make option buttons that are UserControls exclusive.** OptionButtonW's
  `Value` is `OLE_OPTEXCLUSIVE`, and the control calls `UserControl.PropertyChanged "Value"`
  when it becomes True, on which a VB6 form clears the other such controls of the container.
  Two OptionButtonW on one form stay True together, set by code or clicked (`BM_CLICK`), the
  form loaded or shown, win32 and win64. The OptionButtonW page has a WARNING and a probe
  sample (`optionbuttonw-group`). Not the `Err.Number` 438 that `PropertyChanged` left in the
  caller: BETA 1052 fixed that, and the sample still shows two buttons True.
- **A UserControl buddy's default member is not reached through `As Control`.** VBCCR18's
  `UpDown.SyncBuddy = True` with a TextBoxW buddy and no BuddyProperty raises 380: its Let calls
  `CallByName BuddyControl, "", vbGet` on `Dim BuddyControl As Control` (UpDown.ctl.twin 834-860)
  and tests `Err.Number`. Since BETA 1052 a named property of the buddy's own class (`Text`) is
  reached that way; the default member is not. One run of the package's cases on 1052 (the
  recheck's) passed the case on win32 and win64, and the two after it (win64; win32 and win64)
  failed it, so something
  that varies between runs decides. NOTE and failing case on UpDown.md
  (`UpDownTests.SyncBuddy_True_UsesTheDefaultPropertyOfTheBuddy`). Not narrowed to a UserControl
  of our own; VB6 not checked.
- **A process stops returning after about ten thousand loads of a VBCCR18 control.** A form with
  one control (ToolBar, LabelW), made with `New`, loaded, unloaded and set to Nothing in a loop
  inside one `[TestCase]`, runs at a steady speed (about 3 to 5 ms a load) and does not return
  from a load between the 9,000th and the 9,500th, win32; the test project's HostForm, with one
  of every control, stops between its 270th and 280th. The same loop over a form with a VB
  Label or CommandButton runs 30,000 times. In the LabelW loop, which stops between its 9,140th
  and 9,160th load, nothing counted runs out: GDI objects stay at 26 (peak 32), USER objects at
  116 (peak 119), kernel handles at 664, and the atoms of the table that window classes and
  window properties share at 1,015. Two things do grow: private memory, by about 30 KB a load
  (545 MB to 826 MB, in a 32-bit process), and the time of a load, linearly (500 loads take
  0.84 s at first and 2.2 s at the end), so each load leaves something on a list that a later
  load goes through. Not narrowed: a UserControl of our own (twinBASIC's or the
  package's), win64, a built exe, where the process waits. `package_tests` avoids it with
  `CASES_PER_IDE` (`lib/package-tests.mjs`).
- **Some VBCCR18 controls leave handles behind at each load and unload** of their form (win32,
  `GetGuiResources`, 300 loads): Animation, ImageList and SysInfo 4 GDI and 1 USER a load;
  FrameW and WindowedLabel 2 GDI; LinkLabel 1 GDI. The others leave none. They do not cause the
  stop above (2,100 such loads change nothing in the time of a HostForm load). Not checked in
  VB6.
- **`Visible` reads False** for a control on a form that is loaded and not shown
  (`Extender.Visible`).
- **`CallByName Control, "FontQuality", VbLet, 7`** gives -2147352567 where the property raises
  380, the direct assignment's error.
- **A control named through its form is not `Is` its own object.** The sub-objects' `Tag`
  setters refuse their own control with `If Value Is Shadow<Control> Then Err.Raise 35700`
  (`LvwListItem.cls` 111-118, `ImcComboItem.cls` 85, the same in TvwNode, ImlListImage and the
  other `Tag`s). `Set f.ListView1.ListItems(1).Tag = f.ListView1` raises nothing, nor
  `Set n.Tag = f.TreeView1`; the same control first put in a variable declared
  `As VBCCR18.ImageCombo` is refused. So the object the form gives out and the one the control
  keeps of itself are different objects to `Is`. Whose doing (twinBASIC's extender, its `Is`,
  or the package's `Shadow...` reference) is not known; VB6 not checked. The pages say nothing
  of 35700 until this is settled.
- **MCIWnd's string getters give Windows twice the buffer's length**: `LenB(Buffer)` (512) for a
  256-character buffer, where the MCIWnd messages take a count of characters
  (MCIWnd.ctl.twin 1288, 1303, 1339, 1375, 1439, 1464). A value over 255 characters would be
  written past the string. The package's, not twinBASIC's; not reproduced.

### Late binding (from the VBCCR18 work)

- **An unknown member of a `Collection` reached late never returns.** Narrowed, BETA 1042, a
  console project with no package, win32 and win64:
  `Dim o As Object: Set o = New Collection: On Error Resume Next: Debug.Print o.Foo` does not
  return; with `On Error GoTo` a handler, the same. The same statements with `New StdFont`
  print error 438. Found from VBCCR18's Pager: `BuddyControl = <a Collection>` hangs in
  `ControlIsValid`'s `Control.Container`. VB6, expected to raise 438, not checked; a reproducer under
  `bugs/` is the next step (WIP.BugHunt.md's steps).
- **`CallByName obj, "", VbGet`** (the default member, by an empty name) raises 438. Found from
  VBCCR18's `UpDown.SyncBuddy = True`, which reads the buddy's default property so
  (UpDown.ctl.twin 831-866) and raises 380; NOTE and failing case on UpDown.md
  (`UpDownTests.SyncBuddy_True_UsesTheDefaultPropertyOfTheBuddy`). Whether VB6 accepts an empty
  name is not checked: that decides whether this is a defect.

### WinNativeCommonCtls

Seen on BETA 1042 by the `commonctls` setup (fixture `test/shots/commonctls`).

- **A ListView filled while hidden** shows no items in `lvwIcon` view.
- **`MonthView.DayBold`** raises error 380 for a month scrolled into view by setting `Value`.
- **An icon in an ImageList with `ColorDepth24Bit`** draws on black.
- **The DTPicker's long date format** draws its fields with wide gaps.
- **`DTPicker.HandleDropDown`** tests `styles And MCS_NOTODAY = 0`, which by operator
  precedence is `styles And (MCS_NOTODAY = 0)` and never true. Seen in the source, not run.

### WinServicesLib and WinNamedPipesLib (from the Windows Services tutorials)

Seen on BETA 1052 by `test/services/run.mjs` (elevated) and `tbrun` probes. Not narrowed.

- **`NamedPipeServer.Stop` leaves the pipe behind once a client has connected.** With no client,
  `Stop` removes the pipe (`WaitNamedPipeW` then answers error 2). After a
  `NamedPipeClientManager.Connect` and `AsyncClose`, `Stop` leaves a busy instance:
  `WaitNamedPipeW` answers error 121, and the name stays listed in `\\.\pipe\`. `Start` again
  works, and the second `Stop` of the same object, or its release, then hangs the run. In a
  service: Sample 22's TBSERVICE002 paused after a client had asked it something keeps its pipe
  listed. **Page affected**: `Windows-Service-Complex.md`, *Pause and continue*, no longer says the
  pipe disappears.
- **`ServiceManager.Install` reports nothing when the service is marked for deletion.**
  `CreateServiceW` fails (1072), `DeleteService` on the marked service fails, and `Install` closes
  the handle twice and returns without raising, so the service is gone once it stops. Seen in
  the source, and in `run.mjs`'s `first.install-marked`. **Page affected**: `First-Service.md`,
  the IMPORTANT under *Remove it*.

### CustomControls

- **`Class_Initialize` and `Sub New` together in a WaynesForm class** give TB5135. BETA 1042,
  the `waynes` setup.

### tbIDE and the add-ins that ship with the IDE

BETA 1045: met in its update, reading the tbIDE sources, Samples 24 to 27 and `ide/main.js`.
None of them run yet.

- **`DesignerHost` and `DesignerFactory` have one CoClassId**, `30262402-4D7A-4170-9E63-FE158040EC0F`
  (`Designers.twin`, lines 30 and 101); every other CoClass has its own. Whatever looks a
  CoClass up by its id may find the wrong one.
- **`"monacoDiff"` creates its editor with `theme: "vs-dark"`** (`main.js`, the
  `toolWindowElementAddChild` branch). Monaco's theme is global, so opening Diff Compare in a
  light IDE theme may turn the IDE's code editor dark too. **Page affected**: none states a
  colour yet. Seen since (BETA 1045, the `addins` setup of `shoot_docs.mjs`): in the Light
  theme the comparison draws its code very light grey on a white ground, hardly readable
  (`DiffCompare.light.png`). Not yet seen whether the code editor turns dark.
- **Select for compare on a `.txt` file shows "Unable to publish comparison: Automation
  error"** (Diff Compare, BETA 1045, the `addins` setup in a lane IDE): the same command on a
  `.twin` file works. Not narrowed: `MenuSelectForCompare_Click` (`DiffCompareAddin.twin` 110)
  reads `file.Text`, `Host.CurrentProject.Name` and publishes a pipe, and the error is a bare
  COM one. **Page affected**: DiffCompare.md says the add-in compares "the text of two files".
- **Sample 24's `HexEditorFactory.New` writes `Set Addin = Addin`** where Sample 25's writes
  `Set Me.Addin = Addin`. The parameter hides the field (a `tbrun` probe on BETA 1045: the
  field stays **Nothing**, `Set Me.` sets it), so the Hex Editor's designers get **Nothing** for
  their `Addin`, and its message boxes (an invalid Find text) should fail. Not run in the add-in:
  a Find of `zz` in the Hex Editor shows what the user sees.
- **Sample 25's Undo back to an empty new icon passes an erased array to `SetFileData`**
  (`IcoEditorDesigner.twin` 2423), where Sample 24's comment says the bridge needs a real
  zero-element array. New, draw, Undo.
- **A package's JSON view is gone from the Project Explorer's menu.** BETA 1042's **View As
  JSON** worked on the rows under `Packages`; 1045 moves it into **Open with → JSON Preview**,
  which lists it only for the four form extensions, and hides **Open with** on a read-only row,
  which a package's is (`showContextMenuOpenWithComponent`). The command
  `tbProjectExplorer_SelectedItemsViewAsJSON` still exists: a key bound to it may still work.
  **Page affected**: Features/Compiler-IDE/IDE-Features.md and Projects/Files-and-Folders.md
  now describe forms only; their package pictures are removed.
- **Open with is hidden when no add-in offers an editor for the file**, and with it **JSON
  Preview** and **Markdown Preview**: in an IDE whose add-ins did not load (Shift held), a form's
  JSON view and a `.md` file's preview cannot be reached from the menu.
- **The Hex Editor's grid tooltip** says Ctrl+C "uses that column", but Ctrl+C always copies hex.
  **Page affected**: HexEditor.md says what the code does.

BETA 1052: met in its update, running `test/addin/integration.test.mjs`.

- **Turning a command, two hover providers and a CodeLens provider back on together can end the
  IDE's page.** Twice in five runs, the DevTools connection closed while the add-in set the four
  `Enabled = True` in one handler and the test then rested the mouse on code; the lane's close found
  no alert and no compiler crash. One at a time (`integration-toggle.test.mjs`, three cycles each)
  never did. The lane now does it last, and only off. Not narrowed: which of the four, the order,
  and whether a hover or a lens request pending at the moment is what matters. **Page affected**:
  none says the three may be turned on together.
- **A command run through Monaco that does not exist ends the page**: the rejected promise of
  `editor._commandService.executeCommand` is unhandled, and the IDE reports it as *IDE startup
  failure*, then the page goes. A user meets it by clicking a lens or a hover's link whose command
  the add-in removed (`SourceCommand.Enabled = False`). Not yet tried from a real click.
- **With no add-in loaded, the Project Explorer cannot open a file with JSON Preview, Monaco
  editor or Markdown Preview** (BETA 1045 to 1061, read in `main.js` and met in
  `shoot_docs.mjs`'s `customcontrols` setup): `onRightClickItem` hides **Open with** when
  `getAllDesignersForExtension` finds no add-in designer for the file (`s.length===0`), and the
  three built-in entries are only in that submenu, so they go with it. The commands are still
  there: `tbProjectExplorer_SelectedItemsViewAsJSON` opens the JSON tab. The shipped Hex Editor
  offers itself for every file, which hides the fault in a default IDE. Not tried by hand.
  **Page affected**: Files-and-Folders.md says Open with is shown "when an add-in offers an
  editor for it", which is true, and does not say the built-in entries need that too.
- **The Global Search add-in (BETA 1049 on) loses the first key typed after Ctrl+A in its box**:
  Ctrl+A, then `Button1` at 150 ms a key, gave `utton1`, in both themes, every time
  (`shoot_docs.mjs`'s `gsSearch`, which now empties the box first). Keys sent with no delay lost
  more of the start. Its `HandleSearchSelectAll` is the likely place. Not yet tried by hand.
  **Page affected**: GlobalSearch.md says nothing of Ctrl+A.

### The IDE's tooltips

- **A tooltip shows by itself, with the text of the last hover, 1.5 s after an element got
  `mouseenter` twice.** BETA 1063, `main.js`: `setTooltip` sets `tooltipTimer =
  setTimeout(showTooltipNow, 1500)` without clearing the timer already there, and `unsetTooltip`
  clears only the last one. Logged in `shoot_docs.mjs`'s `code-chapter` setup (2026-12-21): the
  preview tab `Ev.twin` got three `mouseenter` events with no `mouseleave` between, two timers were
  lost, and each fired `showTooltipNow` exactly 1.5 s after it was set, showing another tab's path
  over the next picture; it stayed until the pointer entered and left the tooltip. The fix is one
  `clearTimeout` at the top of `setTooltip` (what `TOOLTIP_ONE_TIMER_JS` does in the page). Not
  yet tried by hand: a tab redrawn under a resting pointer (Single-Click Preview, click a file in
  the Project Explorer with the pointer then left on the tab strip). **Page affected**: none.

### Importing and exporting in the Project Explorer

BETA 1055: met driving the IDE's page by machine, the import and export calls made with the
page's own functions and the page's own boxes answered; the host's file and folder pickers not
shown.

- **Export of selected items writes beside the chosen folder.** The compiler joins the folder and
  the file's name with nothing between them: exporting `Clean.twin` to `...\expfile` wrote
  `...\expfileClean.twin`; `...\expfile\` wrote `expfile\Clean.twin`. The folder picker
  (`ChooseFolder`, a Windows folder browser) gives a path with no trailing backslash, so the
  command most likely writes `<folder><name>` in the folder's parent. Export Project with
  `exportPathIsV2` does not do this (its v1 form has an entry, `export-path-v1-no-separator`).
  **Page affected**: Files-and-Folders.md, under Export a file, says the files go into the folder
  you choose.

### VBFLXGRD18

- **Without an explicit `Load Form1`**, `Form1.VBFlexGrid1` through the implicit instance
  raises -2147467262 at the grid's first property. BETA 1042, the samples' template project.
  May be twinBASIC's implicit form instance rather than the package.

### tbKMode

BETA 1042: met while moving the section to 0.3.6.0, and still in 0.3.8.0, which fixed the other
two leads of 0.3.6.0 (RtlFailFast's fixed reason, MmCopyMemory's 4-byte *NumberOfBytes*).

- **SE_SELF_RELATIVE** (`SECURITY_DESCRIPTOR_CONTROL`, modWDM.twin line 4964) is `&H8000&`, a
  Long 32768, which an Integer cannot hold: **SECURITY_DESCRIPTOR.Control** (line 236) and the
  *Control* of RtlGetControlSecurityDescriptor and RtlSetControlSecurityDescriptor (lines
  5164-5165) are Integers, so assigning the flag to one may raise overflow, and comparing one with
  it is never true. Not run. By the package's convention for 16-bit values (0.3.8.0's
  ImageMachineType) it would be `&H8000`.

### Statically linked libdeflate in a win32 run

Seen on BETA 1052 by `tbrun --arch win32` on Sample 18 (`tbLibDeflate`, exported from the install). Not checked in VB6. **Page affected**: Sample 18's tutorial page has a WARNING.

- **`libdeflate_alloc_compressor(level)`** ends with `NATIVE EXCEPTION: ACCESS_VIOLATION` (at address 0, or in ntdll) for levels 1, 2 and 6 in a win32 run; levels 0 and 12 return a pointer, 99 returns 0, and `libdeflate_alloc_decompressor` and `libdeflate_crc32` work. win64 runs everything. The 32-bit symbols are undecorated (`_libdeflate_alloc_compressor`), so `CDecl` is right and the declaration has one `Long` parameter. In the sample's own `Main` the crash is at level 12. Whether it crashes depends on small changes to the program (one more line, one fewer `Debug.Print`, a different input), and it was seen inside ntdll's heap code and once in `libdeflate_crc32` with real data: it looks like heap corruption in 32-bit static code. Not narrowed to a reproducer: a guess is the alignment or size of stdlib's `malloc`, or the shipped `libdeflate_32.a`.
- **Start in the IDE** crashes the same way: Sample 18 opened unchanged in the default win32 configuration ends with the exception at `MainModule.DeflateData` line 50, after `INPUT LEN: 170`, and TRACE-MODE switches on. On BETA 1055, three such starts in a lane: two ended there, and one at `MainModule.InflateData` line 63, after the `COMPRESSED DATA` line (the `sample18` setup of `shoot_docs`, which therefore takes its picture in win64).

### User-defined types (from the GdiPlus work)

Seen on BETA 1005, 32-bit, by the agents documenting GdiPlus; not seen again since. Check on
the newest BETA first: each may be gone. The GdiPlus samples avoid every form below.

- **An element of a UDT array passed as a `ByVal` UDT argument** never returns:
  `pts(1).Diff(pts(2))`, `g.DrawLine p, pts(1), pts(2)`, with `pts` a `GpPointF` array and no
  GDI+ call involved.
- **A property read on an element of a UDT array** never returns: `types(1).CloseSubpath`,
  with `types` a `PathPointType` array. Copying the element to a local first works. Another
  agent got an access violation for the same read on a local array. Probably the same cause
  as the lead above.
- **`m.Scale(2, 3)` as a statement**, with parentheses and no `Call`, does nothing and raises
  nothing, on any class with a `Scale` method (also on a test class of its own).
- **`p.Scale(2)`** is a syntax error on `GpPointF` and `GpSizeF`; `p.Scale 2` compiles.
  Probably related to the lead above.
- **GdiPlus's `PathIterator.NextSubpathPath`** gives a LINKER code generation error for any
  project that uses `PathIterator`, though `tbbuild --build` still makes an exe.
- **Some UDT members do not link** ("compilation (codegen) error in Types.X"):
  `GpPointF.Normalized`, and `OffsetBy`, `OffsetByPt`, `InflatedBy` and `InflatedByPt` on
  `GpRect` and `GpRectF`.

### Declare calls in 64-bit LLVM (from the Variant argument work)

Seen on BETA 1063, win64 with LLVM only. Not narrowed, the probe not kept.

- **A `CallWindowProcA` Declare given `AddressOf` a callback ended the run at its first call**,
  before any output: `NATIVE EXCEPTION: ACCESS_VIOLATION {unknown}
  [$0000000200000000?USER32.dll+0000EF5C]`, a jump to 0x200000000. The call was made under
  `On Error Resume Next`, with a `Variant` for a `ByRef Long` parameter and the literal `0` for
  the fifth parameter, `ByVal ... As LongPtr`. The same module ran to its end without LLVM, and
  on win32 with it. A small module with the same Declare, callback and arguments, and no error
  handler, works (`bugs/filed/win64-variant-byref-declare-truncated/`). May be the truncated Variant
  address of that entry, the error handler, or the stack argument. **Page affected**: none.
