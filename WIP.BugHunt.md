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
   settled, or the owner picks it.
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

`node scripts/bug_repro.mjs` makes, packs, builds, runs and verifies the reproducer projects
under `bugs/<slug>/`; its commands, modes and `repro.json` keys are in its header comment and
[Tools-Defects](docs/Documentation/Tools-Defects.md#bug-repro).

- **No reproducer should need a person at the IDE** (owner): a bug the IDE has to be operated
  for gets a lane test, and `manual` is left for what cannot be automated at all.
- **`verify` is run by a person only**, never by a gate or CI: it needs a twinBASIC install,
  like `examples.bat`. It has no wrapper.
- **VB6 is started only by `scripts/lib/vb6.mjs`**, never from a shell.
- Each `tbbuild` and `tbrun` it starts takes a slot of its own from `tbbroker`; `--jobs N` runs
  N at once. Its command-line cases (`scripts/lib/cli-cases.mjs`) need no IDE.

## Leads

### CEF package

Seen on BETA 1052 by the `smp-1b` setup of `shoot_docs` (Sample 1b, CEF v145 win32, built
unchanged), with Windows' app theme dark. Not narrowed, not checked with a light theme.

- **A CefBrowser paints a page that sets no background dark grey (#1E1E1E), and the page's
  text stays black.** Sample 1b's Examples 2 and 4 are hard to read; the same pages in Sample
  1a's WebView2 are white. May be the package's default background following the Windows
  theme, CEF's own default, or the pages' missing `color-scheme`. **Page affected**: the
  Sample 1b tutorial's pictures of Examples 2 and 4 show it (owner: keep them as drawn).

Read in cefPackage v145's sources (BETA 1063's, unchanged in 1064) by the package reviews. None
run.

- **A `Date` argument of `JsRun` or `JsRunAsync` reaches JavaScript as the current time**:
  `CEF/Misc.twin` 128-138, `Case vbDate`, fills the CEF time from `Dim dtNow = Now()`, never from
  the value passed. **Page affected**: the JsRun argument table leaves `Date` out.
- **`PrintToPdf` puts three margins in the wrong place**: `BrowserOM.twin` 334-337 assigns
  *MarginBottom* to `margin_right`, *MarginLeft* to `margin_bottom` and *MarginRight* to
  `margin_left`. **Page affected**: the PrintToPdf entry states the mapping as it is, with no
  callout. Not known either: the unit of the page size and the margins (the page says microns;
  CEF's own may be inches).

### WebView2 package

Read in the package's sources (BETA 1063's) by the package reviews. Not run.

- **`PrintToPdf` uses its page size and margins only when *ScaleFactor* is passed**:
  `WebView2.twin` 1206-1212 tests `IsMissing(ScaleFactor)` on every line, so without it
  *PageWidth*, *PageHeight* and the margins are ignored, and with it each of the others goes
  through `CDbl` whether it was passed or not, which should raise 13 for a missing one. **Page
  affected**: the PrintToPdf entry.

### VB package

Seen on BETA 1064 by `tbrun` probes of the package reviews (win32 and win64, a form with controls
added by `Controls.Add`), or read in the sources where the lead says so.

- **`ListBox` `ItemCheck` at index 32768**: the guard is `If Index <= 32768 Then RaiseEvent
  ItemCheck(CInt(Index))` (ListBox.twin 805-807, 817-819), and `CInt(32768)` overflows. Read in
  the source, not run.
- **A Report never raises `Resize`**: Report.twin declares the event, has no `RaiseEvent Resize`
  and does not implement the `RaiseResize` hook Form and MDIForm use (its `HandleResize`,
  1954-1960, only moves the scroll bars and repaints). Read in the source. **Page affected**:
  Report/index.md says the event is declared and not raised.
- **Assigning `Printer.Width` or `Height` writes `dmPaperSize = 0`**, where VB6 sets PaperSize to
  `vbPRPSUser` (256): Printer.twin 499-506 and 531-538. Read in the source; a run needs a
  printer. **Page affected**: Printer/index.md still says 256.
- **`[Unimplemented]` is on members that work**: OLE's Initialize, GotFocus, LostFocus, the
  three Key and the three Mouse events are raised for a control placed at design time (Click and
  DblClick are not), though OLE.twin 190-231 marks all of them; `Frame.WhatsThisHelpID` keeps its
  value, and each use of it gets warning TB0009 (Frame.twin 66).
- **`App.Title` with no `project.appTitle` in Settings** was the `project.description` value.
  One run; every template sets the title.
- **`CurDir$` in a run from the IDE** was the project's folder on win32 and the IDE's install
  folder on win64. One run each.
- **A PictureBox's `BackColor` set to the colour it already has still erases the drawing**,
  though BETA 1034's notes say it was fixed to match Form ("fixed: (regression) setting
  PictureBox.BackColor always implicitly clears the existing content, regardless of if the value
  has not changed"). One `tbrun` run on BETA 1064, win32, `AutoRedraw` True, the
  `backcolor-resets-current-xy` project with its `Main` swapped: `PSet (5, 5), vbRed`, then
  `BackColor = vbWhite` again; `Point(5, 5)` was `&HFF` before and `&HFFFFFF` after on a
  PictureBox, `&HFF` after on the Form. Not tried with `AutoRedraw` False or on a visible form,
  which may be the case the fix covers. **Page affected**: PictureBox/index.md, BackColor, says
  "even when the colour is the one already set", which this run bears out.

### VBRUN package

Seen on BETA 1064 by the package reviews.

- **`MenuAccelConstants` and `ShortcutConstants` number Ctrl+F1 to F12 and Shift+F1 to F12 the
  other way round** (Constants.twin 596-676 and 1090-1168: 38-48 and 49-59 swapped), so
  `Menu.ShortcutId = vbMenuAccelCtrlF1` gives Shift+F1. Read in the source. May be meant:
  ShortcutId takes ShortcutConstants. **Page affected**: MenuAccelConstants.md says how the
  values differ.

### VBA package

Seen on BETA 1064 by `tbrun` and `tbrun --exe` probes of the package reviews, win32 and win64,
the IDE and the exe agreeing. VB6 by `vb6run` where it is named.

- **`IRR` with *guess* left out starts from 0, not 0.1.** For the cash flows -100, 210, -110,
  `IRR(v)` is 0 (1.69E-21 on win64), as `IRR(v, 0)` is, and `IRR(v, 0.1)` is 0.1; VB6's `IRR(v)`
  is 0.1. Financial.twin 177 declares `Optional ByVal Guess As Double` with no default. Not
  known: 64-bit VBA, and whether Rate and MIRR have the same. **Page affected**: IRR.md has a
  WARNING with the probe sample `irr-guess-omitted`.
- **`RaiseEventByName` and `RaiseEventByName2` do nothing when the arguments do not fit the
  event**: with a handler for `Query(ByRef Value As Long)`, a call with two arguments, with none,
  or with `"abc"` calls no handler and leaves `Err.Number` 0. A handler's change to a `ByRef`
  parameter never reaches the element of *argsarray* (it does reach a variable passed to the `2`
  form); that part may be meant. No VB6 counterpart. **Page affected**: both pages have a
  WARNING with the probe sample `raiseeventbyname-arguments`.
- **`RaiseEventByNameAndIID` and `RaiseEventByNameAndIID2` do nothing unless the IID is the
  class's own, in braces**: without braces, with the zero GUID, IDispatch's IID, `""` or `"not a
  guid"`, and with a name the class does not declare, no handler is called and no error is
  raised; nor is one raised when no handler is attached, where `RaiseEventByName` raises
  -2147467259. Not run: an object with no events, which crashes `RaiseEventByName`. **Page
  affected**: both pages have a WARNING with the probe sample
  `raiseeventbynameandiid-arguments`.
- **`MacScript` raises -2147467259, *Unspecified error***, where VB6 raises 5. 64-bit VBA not
  run. It waits for the next errors batch (WIP.Errors.md, Batches). **Page affected**:
  MacScript.md names no error.

### Language

- **A named argument that no overload has is reported as TB5073, an ambiguity.** BETA 1064,
  GdiPlus 1.0.2.0: `New HueSaturationLightness(hue:=10, saturation:=0, lightness:=0)`, where the
  three-argument constructor names its third parameter *brightness*, gets TB5073 (the package's
  compile case `HslNewNamedLightness`); with `brightness:=0` it compiles. Not the cause of
  `overload-exact-match-lost-to-conversion` (BUGS-TO-REPORT.md): here no overload fits, and the
  message should say the name is unknown. Not narrowed outside the package. **Page affected**:
  HueSaturationLightness.md has a NOTE on the two names.

- **A String is accepted for a `ByRef Byte()` parameter**, which VB6 refuses: the procedure gets
  a temporary copy of the string's UTF-16 bytes (`"hello"` arrives as 10 bytes). BETA 1064, met
  with WinNamedPipesLib's `AsyncBroadcast`. May be meant. **Page affected**: NamedPipeServer.md
  says so for *Data*; no language page does.

### VB package (earlier builds)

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

Seen on BETA 1055 by `tbrun` probes of what BETA 1053 to 1055 added (an empty `Form1`, Runtime
SVG support on). VB6 has none of these members.

- **`QRCodegenResizePicture` ends the run with an access violation.** `Set small =
  QRCodegenResizePicture(pic, 64, 64)`, with `pic` the StdPicture `QRCodegenBarcode("HELLO
  WORLD", ModuleSize:=10)` returns (an enhanced metafile): `ACCESS_VIOLATION
  /QRCodeHelper.twin; QRCodeHelper.QRCodegenResizePicture LINE 000455`, win32, one run. Not
  known: whether the `ByRef pPicture As IPicture` parameter given a StdPicture variable is the
  cause, whether a bitmap crashes too, whether `QRCodegenConvertToData(pic, w, h)`, which calls
  it, crashes, and win64. Start with this: it passes `IID_IPicture(0)` to
  `OLEAUT32.OleCreatePictureIndirect`, where `QRCodegenConvertToPicture`, which works, passes
  `VarPtr(IID_IPicture(0))`. **Page affected**: QRCodeHelper.md documents the function with no
  example and no word of the crash.
- **`Form.TopLevelWindow = False` after `True` does not give the form its owner back.**
  `GetWindow(hWnd, GW_OWNER)` is non-zero on a loaded form, zero after `True`, and still zero
  after `False`. The source sets `GWL_HWNDPARENT` to `InternalOrigParentHwnd`, a field nothing
  assigns, in Form.twin and MDIForm.twin alike. The MDIForm not run. **Page affected**: the
  Form and MDIForm pages say only what `True` does.
- **`PSet` on a form with `ScaleLeft` and `ScaleTop` set to 100 over a pixel scale** left no
  blue pixel at (30, 30) nor at (130, 130) after `Form1.PSet (130, 130), vbBlue`, where
  `Point(130, 130)` in the same scale read the pixel at (30, 30). One run, an unshown form with
  `AutoRedraw` True; `Err` not read after the call.

Seen on BETA 1063 by `tbrun --exe` probes of App logging and Clipboard pictures (win32), each
run beside the same code in VB6 through `vb6run`.

- **Calling an `App` member late-bound crashes**: `CallByName(App, "LogEventSource", VbGet)` is
  an access violation in the IDE and in the exe. `_App` extends `IUnknown`, not `IDispatch`
  (its declaration's FIXME says so), and `TypeName(App)` is `Unknown`. VB6 not checked; may be
  the same for `Clipboard` and `Screen`.
- **An exe that uses `Clipboard` opens a box**, *Failed to create window with class
  ThunderRT6Main.*, on tbrun's private desktop, at every run, and exits as it would without it.
  An exe that uses `App` logging and no `Clipboard` opens none, nor does VB6's exe of the same
  code. Not narrowed: may be the private desktop. Seen with `bug_repro.mjs run --exe` of a
  project like `bugs/clipboard-error-descriptions/`.

Seen on BETA 1042 by a `tbrun` probe of the Data control (`Data1` and `TextBox1`, a three-row
table made with DAO). None checked in VB6. On win32 with Jet the control opens the database,
moves through it, and the bound TextBox shows each record.

- **`TextBox.DataField` set before the Data control has a recordset** raises 545, *Unable to
  bind to field or DataMember*; set after `Data1.Refresh` it binds. **Page affected**: the
  first sample of the Data page binds in `Form_Load` with no `Refresh`. May be the order VB6
  needs too.
- **A bound TextBox's `Text` assigned in code**, then `Data1.Recordset.MoveNext`: the record
  keeps its old value. May be misuse (VB6 may save only on a move by the control's buttons).
- **win64, `DefaultType = vbUseACE`**: `Data1.Recordset.MoveLast` after a `Refresh` that opened
  an `.accdb` is a native exception, and the run ends. The same probe passes on win32 with Jet.
  Not narrowed: late-bound call, ACE or 64-bit.

### UserControl (from the xCalendar work)

Seen on BETA 1052 and 1055 with xCalendar 1.0.0.17's control on a form, win32 and win64; not on
1034. Not narrowed to a UserControl of our own; VB6 not checked.

- **A UserControl whose window is resized with `MoveWindow` does not lay itself out again.**
  xCalendar moves its picture box and its lists in `UserControl_Resize`. After `MoveWindow` the
  window has the new size and the lists stay where they were; on 1034 they moved. A resize with
  the control's own `Move` lays it out on every build checked. Whether `UserControl_Resize` is
  raised at all was not looked at. The package's cases resize with `Move` (`Rig.ResizeCal`).

### UserControl (from the VBCCR18 work)

Seen on BETA 1042 with VBCCR18 1.8.0.136's controls on a form. None checked in VB6, none
narrowed to a UserControl of our own.

- **A form does not make option buttons that are UserControls exclusive.** OptionButtonW's
  `Value` is `OLE_OPTEXCLUSIVE`, and the control calls `UserControl.PropertyChanged "Value"`
  when it becomes True, on which a VB6 form clears the other such controls of the container.
  Two OptionButtonW on one form stay True together, set by code or clicked, win32 and win64.
  The OptionButtonW page has a WARNING and a probe sample (`optionbuttonw-group`). Still so
  after BETA 1052 fixed the `Err.Number` 438 that `PropertyChanged` left in the caller.
- **A UserControl buddy's default member is not reached through `As Control`.** VBCCR18's
  `UpDown.SyncBuddy = True` with a TextBoxW buddy and no BuddyProperty raises 380: its Let calls
  `CallByName BuddyControl, "", vbGet` on `Dim BuddyControl As Control` (UpDown.ctl.twin
  834-860). Since BETA 1052 a named property of the buddy's own class (`Text`) is reached that
  way; the default member is not. The case passed in one run on 1052 and failed in the next
  two, so something that varies between runs decides. NOTE and failing case on UpDown.md
  (`UpDownTests.SyncBuddy_True_UsesTheDefaultPropertyOfTheBuddy`).
- **A process stops returning after about ten thousand loads of a VBCCR18 control.** A form
  with one control (ToolBar, LabelW), made with `New`, loaded, unloaded and set to Nothing in a
  loop inside one `[TestCase]`, does not return from a load after about 9,000 to 9,500 loads,
  win32; the test project's HostForm, with one of every control, stops after about 270. A form
  with a VB Label or CommandButton runs 30,000 times. GDI and USER objects, kernel handles and
  atoms stay flat; private memory grows by about 30 KB a load and the time of a load grows
  linearly, so each load leaves something on a list that a later load goes through. Not
  narrowed: a UserControl of our own, win64, a built exe, where the process waits.
  `package_tests` avoids it with `CASES_PER_IDE` (`lib/package-tests.mjs`).
- **Some VBCCR18 controls leave handles behind at each load and unload** of their form (win32,
  `GetGuiResources`, 300 loads): Animation, ImageList and SysInfo 4 GDI and 1 USER a load;
  FrameW and WindowedLabel 2 GDI; LinkLabel 1 GDI. They do not cause the stop above. Not
  checked in VB6.
- **`Visible` reads False** for a control on a form that is loaded and not shown
  (`Extender.Visible`).
- **A control named through its form is not `Is` its own object.** The sub-objects' `Tag`
  setters refuse their own control with `If Value Is Shadow<Control> Then Err.Raise 35700`
  (`LvwListItem.cls` 111-118, `ImcComboItem.cls` 85, the same in TvwNode, ImlListImage and the
  other `Tag`s). `Set f.ListView1.ListItems(1).Tag = f.ListView1` raises nothing, nor `Set n.Tag
  = f.TreeView1`; the same control first put in a variable declared `As VBCCR18.ImageCombo` is
  refused. So the object the form gives out and the one the control keeps of itself differ to
  `Is`. Whose doing (twinBASIC's extender, its `Is`, or the package's `Shadow...` reference) is
  not known. The pages say nothing of 35700 until this is settled.
- **MCIWnd's string getters give Windows twice the buffer's length**: `LenB(Buffer)` (512) for a
  256-character buffer, where the MCIWnd messages take a count of characters (MCIWnd.ctl.twin
  1288, 1303, 1339, 1375, 1439, 1464). A value over 255 characters would be written past the
  string. The package's, not twinBASIC's; not reproduced.

### Late binding (from the VBCCR18 work)

- **An unknown member of a `Collection` reached late never returns.** Narrowed, BETA 1042, a
  console project with no package, win32 and win64:
  `Dim o As Object: Set o = New Collection: On Error Resume Next: Debug.Print o.Foo` does not
  return; with `On Error GoTo` a handler, the same. With `New StdFont` it prints error 438.
  Found from VBCCR18's Pager: `BuddyControl = <a Collection>` hangs in `ControlIsValid`'s
  `Control.Container`. VB6, expected to raise 438, not checked. Next: a reproducer under
  `bugs/`.

### WinNativeCommonCtls

Seen on BETA 1042 by the `commonctls` setup (fixture `test/shots/commonctls`).

- **A ListView filled while hidden** shows no items in `lvwIcon` view.
- **`MonthView.DayBold`** raises error 380 for a month scrolled into view by setting `Value`.
- **An icon in an ImageList with `ColorDepth24Bit`** draws on black.
- **The DTPicker's long date format** draws its fields with wide gaps.
- **`DTPicker.HandleDropDown`** tests `styles And MCS_NOTODAY = 0`, which by operator
  precedence is `styles And (MCS_NOTODAY = 0)` and never true. Seen in the source, not run.

Read in the sources by the package reviews, not run. (What their probes confirmed on BETA 1064
is in BUGS-TO-REPORT.md: ListImages, ListImage.Draw, MaskColor, StartLabelEdit, FlatScrollBar,
error 35602, DTPicker's zero.)

- **ListView's `AllowColumnReorder` carries `CustomDesigner("designer_RestrictedOLEDropMode")`**,
  another property's designer.
- **Assigning Null to a DTPicker's `Value` with `CheckBox` True reaches `CDate(Null)`**
  (DTPicker.twin 562).

- **`Cancel` set in `BeforeExpand` or `BeforeCollapse` may be ignored when code expands a
  node**: Node.twin 271 raises the event through `RaiseEventByName` with `Array(Node, Cancel)`
  and then tests `Cancel`, and a handler's `ByRef` change does not reach the array (the VBA lead
  above).
- **`Nodes.Add` sets the new node's Parent only for `tvwChild`, and its sort on insert reads the
  sibling's `Sorted`** (Nodes.twin 40-42, 53, 133-137).

### WinServicesLib and WinNamedPipesLib (from the Windows Services tutorials)

Seen on BETA 1052 by `test/services/run.mjs` (elevated) and `tbrun` probes. Not narrowed.

- **`NamedPipeServer.Stop` leaves the pipe behind once a client has connected.** With no client,
  `Stop` removes the pipe (`WaitNamedPipeW` then answers error 2). After a
  `NamedPipeClientManager.Connect` and `AsyncClose`, `Stop` leaves a busy instance:
  `WaitNamedPipeW` answers error 121 and the name stays listed in `\\.\pipe\`. `Start` again
  works, and the second `Stop` of the same object, or its release, then hangs the run. In a
  service: Sample 22's TBSERVICE002 paused after a client had asked it something keeps its pipe
  listed. **Page affected**: `Windows-Service-Complex.md`, *Pause and continue*, no longer says
  the pipe disappears.
- **`ServiceManager.Install` reports nothing when the service is marked for deletion.**
  `CreateServiceW` fails (1072), `DeleteService` on the marked service fails, and `Install`
  closes the handle twice and returns without raising, so the service is gone once it stops.
  Seen in the source, and in `run.mjs`'s `first.install-marked`. **Page affected**:
  `First-Service.md`, the IMPORTANT under *Remove it*.

Met on BETA 1064 in the package reviews.

- **After a `NamedPipeClientManager` is released in a run from the IDE, the compiler has ended
  with a native access violation** (USER32 on win32, KERNEL32 on win64) and restarted, in 2
  runs of 4. The release fails in `Class_Terminate`
  (BUGS-TO-REPORT.md, `namedpipeclientmanager-stop-raises-13`), which leaves the manager's
  hidden window subclassed with a procedure of a released object: likely the cause. Not
  narrowed.
- **The server's `RemoveClientConnection` frees the list item without `Set .Connection =
  Nothing`** (NamedPipeServer.twin 461-470), which the client's does: perhaps a reference kept
  for each client that disconnects. Read in the source, not run.

### CustomControls

- **`Class_Initialize` and `Sub New` together in a WaynesForm class** give TB5135. BETA 1042,
  the `waynes` setup.

Read in the package's sources (BETA 1063's) by the package reviews. None run.

- **A WaynesForm shows a message box when it is released**: `Class_Terminate` in
  WaynesForm.twin is `MsgBox "WaynesForm::Terminated"`. **Page affected**: the WaynesForm page
  says nothing of it.
- **A WaynesButton prints to the DEBUG CONSOLE at every hover**: `Debug.Print "WaynesButton
  Hover: ..."` in `BtnMouseEnter` and `BtnMouseLeave`.
- **Nothing calls an `ICustomForm`**: the sources only declare it, and WaynesForm implements
  `ICustomControl`. Whether the runtime calls an implementation is not known. **Page
  affected**: Framework/index.md recommends it, and ICustomForm.md says when the framework
  calls **Destroy**.

### tbIDE and the add-ins that ship with the IDE

BETA 1045, read from the tbIDE sources, Samples 24 to 27 and `ide/main.js`. None run yet.

- **`DesignerHost` and `DesignerFactory` have one CoClassId**, `30262402-4D7A-4170-9E63-FE158040EC0F`
  (`Designers.twin`, lines 30 and 101); every other CoClass has its own. Whatever looks a
  CoClass up by its id may find the wrong one.
- **`"monacoDiff"` creates its editor with `theme: "vs-dark"`** (`main.js`, the
  `toolWindowElementAddChild` branch). Monaco's theme is global, so Diff Compare in a light IDE
  theme may turn the code editor dark too. In the Light theme the comparison draws its code
  very light grey on a white ground, hardly readable (`DiffCompare.light.png`, the `addins`
  setup). Not yet seen whether the code editor turns dark. **Page affected**: none states a
  colour yet.
- **Select for compare on a `.txt` file shows "Unable to publish comparison: Automation
  error"** (Diff Compare, the `addins` setup in a lane IDE): the same command on a `.twin` file
  works. Not narrowed: `MenuSelectForCompare_Click` (`DiffCompareAddin.twin` 110) reads
  `file.Text`, `Host.CurrentProject.Name` and publishes a pipe, and the error is a bare COM one.
  **Page affected**: DiffCompare.md says the add-in compares "the text of two files".
- **Sample 24's `HexEditorFactory.New` writes `Set Addin = Addin`** where Sample 25's writes
  `Set Me.Addin = Addin`. The parameter hides the field (a `tbrun` probe: the field stays
  **Nothing**), so the Hex Editor's designers get **Nothing** for their `Addin`, and its message
  boxes (an invalid Find text) should fail. Not run in the add-in: a Find of `zz` in the Hex
  Editor shows what the user sees.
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
- **With no add-in loaded, the Project Explorer cannot open a file with JSON Preview, Monaco
  editor or Markdown Preview** (BETA 1045 to 1061, read in `main.js`): `onRightClickItem` hides
  **Open with** when `getAllDesignersForExtension` finds no add-in designer for the file, and
  the three built-in entries are only in that submenu. The commands are still there. The
  shipped Hex Editor offers itself for every file, which hides the fault in a default IDE. Not
  tried by hand. **Page affected**: Files-and-Folders.md says Open with is shown "when an
  add-in offers an editor for it", which is true, and does not say the built-in entries need
  that too.
- **The Hex Editor's grid tooltip** says Ctrl+C "uses that column", but Ctrl+C always copies
  hex. **Page affected**: HexEditor.md says what the code does.

BETA 1052, met running `test/addin/integration.test.mjs`.

- **Turning a command, two hover providers and a CodeLens provider back on together can end the
  IDE's page.** Twice in five runs, the DevTools connection closed while the add-in set the four
  `Enabled = True` in one handler and the test then rested the mouse on code; no alert and no
  compiler crash. One at a time (`integration-toggle.test.mjs`) never did. The lane now does it
  last, and only off. Not narrowed: which of the four, the order, and whether a hover or a lens
  request pending at the moment matters. **Page affected**: none says the three may be turned
  on together.
- **A command run through Monaco that does not exist ends the page**: the rejected promise of
  `editor._commandService.executeCommand` is unhandled, and the IDE reports *IDE startup
  failure*, then the page goes. A user meets it by clicking a lens or a hover's link whose
  command the add-in removed (`SourceCommand.Enabled = False`). Not yet tried from a real click.
- **The Global Search add-in (BETA 1049 on) loses the first key typed after Ctrl+A in its
  box**: Ctrl+A, then `Button1` at 150 ms a key, gave `utton1`, in both themes, every time
  (`shoot_docs.mjs`'s `gsSearch` now empties the box first). Keys sent with no delay lost more.
  Its `HandleSearchSelectAll` is the likely place. Not yet tried by hand. **Page affected**:
  GlobalSearch.md says nothing of Ctrl+A.

### The IDE's tooltips

- **A tooltip shows by itself, with the text of the last hover, 1.5 s after an element got
  `mouseenter` twice.** BETA 1063, `main.js`: `setTooltip` sets `tooltipTimer =
  setTimeout(showTooltipNow, 1500)` without clearing the timer already there, and
  `unsetTooltip` clears only the last one. Seen in `shoot_docs.mjs`'s `code-chapter` setup: the
  preview tab got three `mouseenter` events with no `mouseleave`, two timers were lost, and each
  fired 1.5 s after it was set, showing another tab's path over the next picture. The fix is
  one `clearTimeout` at the top of `setTooltip` (what `TOOLTIP_ONE_TIMER_JS` does in the page).
  Not yet tried by hand: a tab redrawn under a resting pointer. **Page affected**: none.

### The IDE's tool windows

- **An add-in's list rows can stay short of their height for good.** BETA 1063, `main.js`:
  `createToolWindowById` gives each tool window's shadow root a `<link>` to `styles.css`, which
  loads asynchronously, and `createListView`'s `onAsyncGetItemHeight` caches each row's
  `offsetHeight` by the list's width, the row capped at it (`max-height`), and measures again only
  at another width. Rows added before the sheet loads keep the height they had without it. Seen in
  Sample 13 about one take in six under `--system-load`: its icons have the class `icon`, which the
  sheet gives 5 px margins, so the rows stayed 41 px instead of 51 (`saRowsMeasured` in
  `shoot_docs.mjs`). Not narrowed: a reproducer would add rows to a list in a new tool window
  before its `styles.css` has loaded, and compare their heights with those of a list made after.
  **Page affected**: none.

### The IDE's requests to the compiler

- **A request about a version sent just before the edit that makes it can be answered empty or
  not at all**, seen mostly under `tblaunch --pipe`, which hosts the compiler itself. BETA 1063,
  `main.js`: `ourChangeContentHandler` sends each edit (`textDocument/didChangeV2`, the file's new
  `ideVersionId`) from a `setTimeout(0)`, but a key that triggers intellisense sends
  `textDocument/completion` for that version at once, and Monaco's folding provider sends
  `textDocument/foldingRange` from its own timer. Seen in `shoot_docs.mjs` through the pipe
  launcher under `--system-load`, 2026-12-21, six runs in ten: `SignatureHelp` (the line held
  `i = InStr()`, `completion` sent 1 ms before its edit and answered empty 12 ms later, the edit
  answered 160 ms later; no signature help opened) and `Breakpoint_Glyphs` (`foldingRange` and
  its edit sent in the same millisecond, the edit answered, the folding never). Since opening a
  file empties `cachedFoldingRangesRaw` (`getSemanticTokensForCurrentFile`), an unanswered
  folding request leaves the margin without arrows until the next edit asks again. Over the
  port, two runs passed, and the folding request went out 50 to 120 ms after the edit in every
  trace; through the pipe it went out in the same millisecond, sometimes first. **The order
  alone is harmless on the stock IDE** (tbdocs-10, BETA 1063, an `ide-test` lane over the port):
  with the edit held back 1 s after `(`, the compiler held `completion` and `foldingRange` until
  the edit came and answered both normally. **The shipped IDE failed too**, once
  (`SignatureHelp_Expanded.light`, the launcher session's 20 `code-chapter` units side by side
  under system load, 2026-12-21). The launcher session's capture of the messages, in its relay:
  the compiler answered a completion against the old text only when the completion and its edit
  arrived in the same read; when they arrived in separate reads, even 0.2 ms apart, it waited for
  the edit, 69 pairs of 69. Its relay made the same read more likely through the pipe, which it is
  fixing on its side. **Narrowed** (the launcher session, 2026-12-22, BETA 1063): the compiler
  answers a completion against the old text only when the completion and the edit that makes its
  version reach it in one read of its connection. With nothing between the page and the compiler,
  a raw client that sent each pair in one write got the answer against the old text 6 times in
  120 (32 and 64 bits, idle and under system load), and the first pair after the compiler started
  in 4 runs of 4; pairs sent 20 ms apart, 0 in 120. The launcher session has offered to write the
  reproducer for `bugs/`, against the stock IDE; BETA 1064 not tried. `Breakpoint_Glyphs` asks
  again by an edit undone (`foldingShown`); `SignatureHelp` does not retry. **Page affected**:
  none.

### The IDE's modified mark

- **The title keeps its "• " after the only modified file is closed with Discard Changes.**
  BETA 1063, `main.js`: `closeFile`'s Discard Changes calls `closeFileNow(e, false)`, which
  removes the tab and never calls `resyncProjectDirtyState`, the one function that clears
  `projectIsDirty` when no tab is modified and `g_SessionFilesystemTransactions` is empty. Seen in
  `shoot_docs.mjs`'s `sample` setup taken whole: after the dark pass's edits were discarded, the
  light pass's title had the mark, with no modified tab open and no change in the list;
  `resyncProjectDirtyState()` cleared it (`DIRTY_BACK_JS`). Confirmed by hand on BETA 1063
  (owner, 2026-12-21): type in a file, close its tab with Discard Changes, and the project stays
  modified. Its lane test (`ide-test.bat`) and BUGS-TO-REPORT entry wait until 2027 (owner). The fix is a call to
  `resyncProjectDirtyState` once the tab is closed. **Page affected**: none.

### The IDE's themes

- **A switch of theme leaves the old theme's properties that the new theme's file does not
  have.** BETA 1063, `main.js`: `buildThemeData` sets `--theme<Key>` on the document's root for
  each key of the new theme's file and removes none. Only `Light.theme` has
  `DialogNavBarBackColor`, so after Light and back to dark, Project Settings' navigation column
  keeps Light's background, lighter than in an IDE started in dark. Seen in `shoot_docs.mjs
  --share-ide`, where the next setup's dark pictures came after the last one's Light pass (its
  `backToStart` puts the root's style back). Not yet tried by hand: the Light theme, then the dark
  one, then Project Settings. The fix is to remove the `--theme` properties before applying the
  new ones. **Page affected**: none.

### Importing and exporting in the Project Explorer

BETA 1055, the import and export calls made with the page's own functions and boxes; the host's
file and folder pickers not shown.

- **Export of selected items writes beside the chosen folder.** The compiler joins the folder
  and the file's name with nothing between them: exporting `Clean.twin` to `...\expfile` wrote
  `...\expfileClean.twin`; `...\expfile\` wrote `expfile\Clean.twin`. The folder picker gives a
  path with no trailing backslash, so the command most likely writes `<folder><name>` in the
  folder's parent. Export Project with `exportPathIsV2` does not do this (its v1 form has an
  entry, `export-path-v1-no-separator`). **Page affected**: Files-and-Folders.md, under Export a
  file, says the files go into the folder you choose.

### Linked files

BETA 1064, the lane `ide:projects-linked` (test/ide/projects-linked.test.mjs), win32, the
project ProjectsProbe with the Hex Editor in the lane's copy. The first two are asserted by the
lane and carry WARNINGs on Linked-Files.md; they want reproducers under `bugs/` and entries.

- **A file linked during the session is not watched.** After Store as Linked File or Import
  Files (Link)..., a change written to the file by another program does not reach the open tab or
  the compiler's copy within 10 s, and the next Ctrl+S writes the IDE's text over it with no box.
  After `tbCompiler_Restart` ("restarting from FILE") the same file is watched: the change reaches
  the tab within a few seconds. **Page affected**: Linked-Files.md, the first WARNING.
- **Rename of a linked file makes it embedded.** The row loses `isLinked` at once; the next save
  writes an entry of flags 0 holding the text under the new name, and the file on disk keeps its
  old name. Rename in `main.js` is `fs.moveItem` with no link handling. **Page affected**:
  Linked-Files.md, the second WARNING.
- **A file put back after a delete is not always noticed.** Of three runs that reached it, two
  cleared the error mark within 7 s and one kept it for 30 s; in that one, Ctrl+S asked "the file
  on disk has changed" (`-10` in `doCommonDesignerSave`). Not narrowed. The page says nothing of
  putting a file back.
- **Cancel in "the file on disk is no longer available" clears the tab's changed mark**, though
  the tab still holds the unsaved edit (it was saved by a later Ctrl+S). One run each way.
- **File storage is shown only when an editor is offered for the file**: its `isHidden` is the
  same expression as Open with's (`c.length === 0`, `getAllDesignersForExtension`), so with no
  editor add-in loaded no file has it. Read in the code; seen in a lane copy with no add-ins.
  Most likely copied from Open with. **Page affected**: Linked-Files.md and Files-and-Folders.md
  state the condition.
- **A restart with a linked file missing prints `restarting from MEMORY [<project file>]`**, not
  `from FILE`, and the compiler holds the file as empty text. One run.

### VBFLXGRD18

- **Without an explicit `Load Form1`**, `Form1.VBFlexGrid1` through the implicit instance
  raises -2147467262 at the grid's first property. BETA 1042, the samples' template project.
  May be twinBASIC's implicit form instance rather than the package.

### tbSkiaPackage

BETA 1064, win64, tbSkiaPackage 0.0.2.0, met writing its section (`OwnershipTests` in its test
project).

- **`b = a` on an SkPath that holds a point never returns**, inside the assignment; `b.CopyFrom a`,
  which the type's `Type_Assignment` calls, returns, and so does `=` on an empty SkPath, an
  SkImage, an SkPaint and an SkRect. A UDT of our own with a `Type_Assignment`, no Skia in it, gets
  one call with the target's own fields and no `Type_Terminate`, as it should. Not known: whether
  the other types that clone on copy (SkPathIter, SkPathMeasure, a non-empty SkParagraphBuilder)
  hang too, and whether it is the package's or twinBASIC's. **Page affected**: the section says
  to copy with **CopyFrom** (its own source says so for BETA 1063), with a WARNING on SkPath.
- **A `ByVal` argument of a UDT calls neither `Type_Assignment` nor `Type_Terminate`**: the
  callee gets a copy of the fields, so an owning type's callee works on the caller's native
  object (a UDT of our own: no call of either, the field as the caller had it). May be by design;
  no twinBASIC page says what `ByVal` does with these procedures. **Page affected**: the section
  says to pass the types `ByRef`.

### tbKMode

BETA 1042, met moving the section to 0.3.6.0, still in 0.3.8.0.

- **SE_SELF_RELATIVE** (`SECURITY_DESCRIPTOR_CONTROL`, modWDM.twin line 4964) is `&H8000&`, a
  Long 32768, which an Integer cannot hold: **SECURITY_DESCRIPTOR.Control** (line 236) and the
  *Control* of RtlGetControlSecurityDescriptor and RtlSetControlSecurityDescriptor (lines
  5164-5165) are Integers, so assigning the flag to one may raise overflow, and comparing one
  with it is never true. Not run. By the package's convention for 16-bit values (0.3.8.0's
  ImageMachineType) it would be `&H8000`.

### tbCairo

BETA 1063, met documenting tbCairo 0.18.4.0. Not run here.

- **A member of a Type, called on an array element, crashes**: the guide of bclothier/tbBlob,
  the generator tbCairo is made with (`docs/USAGE.md`, *Unions*), says that calling a Type's
  property on an array element, `data(i).header` where `header` is a **Property Get** of the
  union Type `_cairo_path_data_t`, "was tested on twinBASIC BETA 1011 and shown to crash" (its
  D-069), and that copying the element into a variable first is safe. The tbCairo pages and samples
  copy first, so nothing on them depends on it. Narrow it on the newest BETA with a Type of one
  `LongLong` field and a property, called on an element of a fixed and a dynamic array.

### Declares and Delegates (from the libgit2tB work)

BETA 1063, met documenting libgit2tB 0.0.0.1. **Page affected**: none states a number; the
libgit2tB section's NOTEs say only "a run-time error, *Unable to find DLL entry point*".

- **A Declare whose entry point or DLL is missing raises -353703418 (`&HEAEAEA06`)**, with the
  description *Unable to find DLL entry point* or *Unable to load DLL*, where VB6 raises 453
  (*Can't find DLL entry point NoSuchPlain in kernel32*) and 53 (*File not found:
  no_such_library_xyz*). Narrowed: one `Declare PtrSafe Function NoSuchPlain Lib "kernel32" ()
  As Long` and a call, the same for `CDecl`, `DeclareWide` and both, win32 and win64, in the IDE
  and in a built exe (`tbrun` and `tbrun --exe`); VB6 checked with `vb6run.mjs`. One number for two
  errors, and a program ported from VB6 that traps 453 or 53 no longer does. The probe was not
  kept; it is a dozen lines. The same number appears in the IDE's own box when
  `twinBASIC_win32.dll` is missing (BUGS-TO-REPORT.md, *a box titled shutdown*).
- **A Delegate with two parameters of the same name compiles**: libgit2tB's
  `git_config_backend_snapshot_cb` (git2_sys_config.twin line 56) has `ByRef git_config_backend
  As LongPtr` and `ByRef git_config_backend As git_config_backend`. A Sub with two parameters of
  one name is *Duplicate declaration in current scope* in VB6. Not narrowed outside the package.

### Statically linked libdeflate in a win32 run

Seen on BETA 1052 by `tbrun --arch win32` on Sample 18 (`tbLibDeflate`). Not checked in VB6.
**Page affected**: Sample 18's tutorial page has a WARNING.

- **`libdeflate_alloc_compressor(level)`** ends with `NATIVE EXCEPTION: ACCESS_VIOLATION` (at
  address 0, or in ntdll) for levels 1, 2 and 6 in a win32 run; levels 0 and 12 return a
  pointer, 99 returns 0, and `libdeflate_alloc_decompressor` and `libdeflate_crc32` work. win64
  runs everything. The 32-bit symbols are undecorated, so `CDecl` is right and the declaration
  has one `Long` parameter. Whether it crashes depends on small changes to the program, and it
  was seen inside ntdll's heap code and once in `libdeflate_crc32` with real data: it looks like
  heap corruption in 32-bit static code. Not narrowed: a guess is the alignment or size of
  stdlib's `malloc`, or the shipped `libdeflate_32.a`.
- **Start in the IDE** crashes the same way: Sample 18 opened unchanged in the default win32
  configuration ends with the exception in `MainModule.DeflateData` or `InflateData`, and
  TRACE-MODE switches on (the `sample18` setup of `shoot_docs` therefore takes its picture in
  win64).

### Declare calls in 64-bit LLVM (from the Variant argument work)

Seen on BETA 1063, win64 with LLVM only. Not narrowed, the probe not kept.

- **A `CallWindowProcA` Declare given `AddressOf` a callback ended the run at its first call**,
  before any output: `NATIVE EXCEPTION: ACCESS_VIOLATION {unknown}
  [$0000000200000000?USER32.dll+0000EF5C]`, a jump to 0x200000000. The call was made under
  `On Error Resume Next`, with a `Variant` for a `ByRef Long` parameter and the literal `0` for
  the fifth parameter, `ByVal ... As LongPtr`. The same module ran to its end without LLVM, and
  on win32 with it. A small module with the same Declare, callback and arguments, and no error
  handler, works (`bugs/filed/win64-variant-byref-declare-truncated/`). May be the truncated
  Variant address of that entry, the error handler, or the stack argument. **Page affected**:
  none.

### Runtime (met building and running programs outside the docs tools)

Each was seen on the build named and none has been checked on the newest; none is narrowed to a
reproducer unless it says so, and the probes behind them were not kept.

- **`Debug.TracePrint` in a built exe writes the runtime's own pieces of a line as UTF-16 into
  its UTF-8 trace file**: the padding of `,` print zones, `Tab`, `Spc`, the spaces around a
  number, `Null` and a date's space each come out as a character followed by a NUL byte, on win32
  and win64, with and without LLVM. With the NULs removed, the `,` zones from the second on pad to
  the wrong column (13 spaces then 14, 11 where 13 is due, 10 for 12). In the compiler's own run
  the trace matches `Debug.Print`, except that a trailing `;` or `,` does not join the next
  statement. BETA 1005, `compiler.traceFlags` 32. VB6 has no `TracePrint`.
- **`TakeD ByVal 0#` for a `ByRef Double` parameter** of a twinBASIC procedure ends a plain win32
  exe at once with c0000005. `ByVal 0&` for a `Long`, and `ByVal 0` for an `Integer` or a `Byte`,
  are fine. BETA 1010; win64 not tried. VB6 refuses `ByVal` for a `ByRef` parameter of its own
  procedure, so this may be a call twinBASIC should refuse too.
- **An error raised in a procedure Windows calls, with no handler, is lost**: a `TIMERPROC` given
  to `SetTimer` shows no box and the program goes on. The box comes only on `Main`'s own call
  chain. BETA 997. VB6 not checked.
- **Setting a maximized form's `Caption` makes the maximized rectangle the one Restore goes back
  to**, so the form keeps the screen's size after a restore. BETA 1063, win32 and win64, in a
  program's own form; `SetWindowTextW` on the form's window does not do it. Not narrowed to a small
  project; VB6 not checked.
- **Error 5 raised by one `Collection.Add` in a generic class on an auto-instantiated local**
  (`Dim a As New MyList(Of String)`) reads *Automation error* in the 32-bit compiler run only; the
  exe, the 64-bit run and VB6 say *Invalid procedure call or argument*. The number is 5 everywhere.
  BETA 1005 and 1007. The reproducer is here already, `bugs/list-error5-automation-text/`, with no
  entry in BUGS-TO-REPORT.md. **Page affected**: none since `TBMANLIB_Diagnostic/List.md#3` prints
  only `Err.Number`.

### LLVM (met building and running programs outside the docs tools)

Same terms as the section above.

- **A comment for the filed twinbasic/twinbasic#2513**: `ByVal <numeric literal>` for a `ByRef`
  parameter of a twinBASIC procedure is an LLVM codegen error (*Call parameter type does not match
  function signature!*) in a constructor too, and for a `Byte`, `Integer`, `Long`, `Double` or
  `Object` (`ByVal Nothing`) parameter. The build exits 0 and writes the exe; the compiler's own run
  ends before `Main`; the exe faults on entering the procedure that makes the call. A class whose
  `Sub New(w)` calls `Impl w, ByVal 0` is enough. On win32 `ByVal vbNullPtr` for a `ByRef Byte` does
  it too; on win64 that is TB5001. BETA 1010, win32 and win64. GdiPlus 0.9.45.0's `Bitmap.New`
  does this (`NewImpl2(..., ByVal 0)` for `scan0 As Byte`), which is why the harness excludes
  GdiPlus under LLVM.
- **Wrong results in LLVM exes**, right in a plain exe: TBMANLIB `cCsv.md#1` and `#4` (`0` for `3`,
  `1` for `x,y`, `[1]` for `[]`; no `GoSub` in them), and GdiPlus `Types/GpRect.md#3` (`2,3,10,20`
  for `2,2,10,20`), `GpRectF.md#3` (`2,3,4,5` for `2,2,4,4`), `GpSize.md#1` and `GpSizeF.md#3`
  (`3,4` for `2,4`). BETA 1005 to 1010.
- **`Single.md#4` (and `#1`) end a win32 LLVM exe with an unhandled *Overflow*, c0000005, only after
  other samples in the same project**: 9 builds of 9; alone it passes. The smallest set found is 16
  samples of the Data Types pages (`Integer.md#5`, `Long.md#1-4` and `#6`, `LongLong.md#1-5`,
  `LongPtr.md#1`, `Object.md#1` and `#3`, `Single.md#2` and `#4`); both samples that die compare
  `Single` values. Not `Double.md#7`'s overflow (twinbasic/twinbasic#2477). Something adding up
  from sample to sample (the x87 stack, say) is a guess. BETA 1063.
- **After an LLVM build that is refused** (*a feature used in your code is not yet supported*), a
  compiler kept open for later work writes `NATIVE EXCEPTION: ACCESS_VIOLATION` (at 0 or
  0x200000000) some time later, in the next edit, the next run, or between: 91 rounds of 160 of
  refuse, edit to right code, run, on win32 and win64 alike. The same texts edited in and never
  built: none in 200 rounds. BETA 1063. Not tried in the IDE, which keeps its compiler too.
- **The LLVM cache server repeats its first work for each build that asks at once**: four first
  builds of VBCCR18 on a fresh server took 16.4 to 17.6 s each and 50 s of its CPU, against 6.5 s
  and 18.7 s for one alone; every later build took 1.2 to 4.2 s. A small project with the same
  references costs a fresh server nothing, so the repeated work is the package's own code. An
  inefficiency, not a hang: the silent LLVM builds seen on BETA 995 were not reproduced. BETA 1055.
- **Several editor features asked for at once crashed a win32 LLVM compiler** with a native
  exception, 8 runs of 8: folding ranges, decorations, semantic colouring, hover, go to definition,
  signature help and the object list's range, all as a compile ended, for a file the compiler had
  not been told was open, with guessed arguments. May be misuse; which one does it is not known.
  BETA 1007.

### The IDE (met driving the IDE's page by machine)

Same terms as the sections above.

- **The WEBPAGE panel's site stays hidden after something covered it very briefly**: when a cover
  goes within about 50 ms of the panel's picture arriving, the page's timer hides the site though
  nothing covers it, until the panel is covered and uncovered again. The timer is not cancelled on
  uncovering. BETA 1063, read in `main.js` and seen with the page in a test host; not yet seen in
  the shipped IDE.
- **The command `tbWebpage_FocusPanel` only throws**: it reads `webpagePanel.tree`, which the panel
  does not have. BETA 1063, `main.js`.
- **Of two project exports started at once only one is written**, and both are reported as done;
  which one is written changes from run to run. The page's own export function called twice
  without waiting. BETA 1055 and 1063.
- **The IDE's page server and compilers listen on any port Windows gives**, one a browser refuses
  included (the Fetch standard's bad ports, 3659 say). The page then never loads, or about 5 s is
  lost for each such compiler. Only on a machine whose dynamic port range starts low: the default,
  49152, is above them all. Seen on BETA 1052 with the install's page server and page; not tried in
  the shipped IDE.
- **The DEBUG CONSOLE refuses a single-line `If`, and a `For ... Next` on one line**, which VBA's
  Immediate window runs. BETA 995.
- **Typing block statements key by key into `Main` in the code editor crashed the compiler** once.
  BETA 995.
- **An Apply that embeds a package with no Packages folder restarted the compiler twice**, where
  it restarts it once: two `restarting from FILE` lines, no crash, no Safe Mode. Once in three
  takes of `ide-test`'s `packages` lane (2026-12-21, BETA 1063, a full run with every lane at
  once); its two takes alone passed. The lane's test is twinbasic#2442's.
