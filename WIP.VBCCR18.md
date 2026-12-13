# VBCCR18 --- working notes

The contributed VBCCR18 package, documented at `docs/Reference/Contributed/VBCCR18/`. This file
holds what its section decided and what is known about the package beyond its pages; the rules
for every contributed package are in [WIP.Contributed.md](WIP.Contributed.md).

The section (twinbasic/documentation#27) has a page for every control, and documents 1.8.146.0.

## What the section decided (owner, 2026-11-18)

- **One page per control**, as WinNativeCommonCtls: `<Control>.md`, its properties, methods and
  events as `###` entries under `Properties`, `Methods` and `Events`, and the enumerations its
  file declares at the end, each a `##` section. A control with sub-objects is a folder,
  `<Control>/index.md`, with a page for each collection and item class. `ProgressBar.md` is the
  model page.
- **ListView and RichTextBox are folders of topic pages**, as VBFLXGRD18's VBFlexGrid is.
- **`Common.md` holds the members nearly every control has**, in groups, and the enumerations
  several controls use (the `CC...` ones and `OLEDropModeConstants`, declared in
  `ISubclass.cls`). A control's page says in one paragraph which groups it has, and documents a
  common member only where the control does something of its own with it.
  `kit/vbccr/common-members.mjs` (in `.claude/resume-agents/`) prints, for one control, the
  common members it has and lacks.
- **CommonDialog is one page**, saying how it relates to the VBComDlg package's class.
- **Every control has a picture** of a built program, from a `shoot_docs` setup of its own
  (not written yet).
- The modules (`ComCtlsBase`, `Common`, `RichTextBoxBase`, `VirtualComboBase`, `VisualStyles`,
  `VTableHandle`) and the class `ISubclass` are the controls' helper code: in
  `exclude_from_docs`, not documented.

## The package

- 1.8.146.0 compiles on BETA 1055 and 1060 for win32 and win64, embedded with its own copy of OLEGuids.
- The controls are the classes marked `[COMControl]`. Each is a VB6 UserControl that makes a
  window of Windows' own control inside itself, so `hWnd` (that window) and `hWndUserControl`
  differ.
- **The source describes each member** in a VB6 `Attribute <Member>.VB_Description = "..."`
  line after its declaration. The indexer does not read those lines, so the snapshot has no
  descriptions. They are raw material for a page, to be checked against the code under them.
- A property's default is in `UserControl_InitProperties` (a control newly drawn on a form)
  and again in `UserControl_ReadProperties` (a property the form's file does not hold), and the
  two can differ: ProgressBar's `Step` is 10 in the first and 1 in the second. A control of the
  sample template, whose `.tbform` holds its name and place only, has the first.
- Mouse events give X and Y in twips, whatever the container's scale (`ScaleX(..., vbPixels,
  vbTwips)`; checked by a run on CheckBoxW with the form's ScaleMode in pixels); the OLE drag
  events give the container's units (`vbContainerPosition`).
- **Code run in the IDE and a built exe can load different common controls.** The IDE's process
  has comctl32 6 (visual styles); an exe has it only with a `Microsoft.Windows.Common-Controls`
  6.0 manifest (the picture fixture has one; `tbrun --exe`'s probe has not, and gets 5.82).
  The package takes another branch for each (`ComCtlsSupportLevel()`). MonthView's MonthColumns
  WARNING comes from this: with comctl32 6 `GetReqRect` asks `MCM_SIZERECTTOMIN` for n times
  `MCM_GETMINREQRECT`'s width, leaving out the gaps. Measured on BETA 1042 at 144 DPI: in the IDE
  a month is 254 px with a 4 px gap, and 2, 3, 4 give 1, 2, 3 months; in an exe with the manifest
  303 px with a 1 px gap, and 2, 3, 4 give 2, 3, 3; without it 2, 3, 4. So the page's workaround
  reads CalendarCount back rather than always adding one. A run-time claim about a VBCCR18 control
  whose look depends on visual styles is checked both ways.

## What Krool said (2026-12, through the owner)

- **TreeView's `Root` is the tree's first item on purpose**: the Microsoft TreeView also asks
  for `TVGN_ROOT`, which is the first top-level item, not the top of a node's branch. The page
  says so in prose, and its case expects it (until 1.8.145.0 the page had a WARNING and the case
  failed). That MSCOMCTL behaves so is his word, not checked here: `vb6run` cannot build a form
  with MSCOMCTL's TreeView on it. WinNativeCommonCtls' `Node.Root` also sends `TVGN_ROOT`
  (`SUPPORT/Node.twin`), and its page, which said "the root node of the subtree", now says
  the same as VBCCR18's. He may add a `TopParent`
  property one day: document it when it comes.
- **LinkLabel's link rectangle is one `RECT`** (`GetLinkRect`), so a link that wraps onto a
  second line has a place, and a tooltip area, of one of its parts. The scan takes the leftmost
  column holding the link, then goes right along that row and down that column. Measured on BETA
  1060, win32, 144 DPI, the control 174 px wide, by `HitTest` row by row (a probe case, not kept):
  `Read the <A>documentation of the package</A>.` has the link at x 65--169 on line 1 and 0--100
  on line 2, and the rectangle and tooltip are (0,21)-(101,42), line 2 alone;
  `<A>documentation of the package</A>.` (0--148, 0--56) gets (0,0)-(149,42), both lines;
  `Read the <A>documentation of</A> the package.` (65--169, 0--13) gets (0,21)-(14,42), the word
  "of" alone. The NOTE on `LlbLink` and `Link_WrappedOverTwoLines_PlaceAndTipCoverTheFirstLine`.
  **A case of the host form must send `WM_PAINT` to the link window after setting the caption**:
  the form is never shown, and the link window lays out its text only when it paints, so before
  that every link's rectangle is (0,0)-(0,0) (the package sends one `WM_PAINT` at start for the
  same reason).
- 1.8.146.0 changed only IPAddress: its MouseDown, MouseMove and MouseUp over the border and the
  dots give twips, as over a field; the WARNING went.

## Pictures

- **Each control's picture is the control alone, without a form's frame** (owner, 2026-11-19),
  at `Images/<Control>.png`, from the `shoot_docs` setup `vbccr`
  ([WIP.Screenshots.md](WIP.Screenshots.md), *Pictures of a running program*). A picture of
  states, styles or borders is a whole form, as the other sections' are. The scenes of `vb` and
  `commonctls` are the models for those: the package's members have the same names.
- The sheets so far are `buttons`, `text`, `lists` and `bars`, with the controls that have
  pages. Each page shows its picture under its opening paragraph. A control added to a sheet
  gets its shot in `vbccrShots`, a run through the review session, and that line on its page.
  ImageList and SysInfo show nothing at run time, so ImageList's picture is its drawing styles
  and SysInfo has none.
- **LabelW is never moved by the fixture**: it is the package's one windowless control among
  those written, and one whose `Left` or `Top` is set at run time is no longer drawn (owner's
  finding, 2026-11-19). The sheet's designer file has it at its place (`make-shots.mjs`, a
  control's third entry), and `Place` is told `Fixed`. The page has a WARNING, checked by
  `LabelWTests.Moved_IsDrawnAtItsNewPlace`, which shows the host form, reads the form's pixels
  for the label's back color, and passes once anything is drawn at the new place (owner: good
  enough to tell a fix). The owner filed the defect upstream as Kr00l/VBCCR#40, from the
  reproducer in `.claude/drafts/vbccr-labelw-move/` (not committed). Whether twinBASIC or the package is at
  fault is not known: VB6 is not checked, nor a windowless UserControl of our own. On a form in
  twips a moved label is not drawn at all; on one whose ScaleMode is pixels the label whose
  `Left` was set was drawn at its new place about an eighth as wide. Kr00l closed #40: in his
  view the fault is twinBASIC's. Parked (owner, 2026-11-19).
- **A control's own designer properties are in `_IPersistStreamData`, not in its flat keys.**
  The IDE writes every property of a control flat in its `.tbform` entry, and for a VB6-style
  UserControl also `_IPersistStreamData`: the base64 of the property bag `WriteProperties`
  filled. At load the runtime gives that bag to `ReadProperties`; an entry without it gets
  `InitProperties`, whatever its flat keys say (checked on BETA 1042 with a UserControl of our
  own, in the IDE and an exe). A property that raises 382 at run time (the Style of ImageCombo,
  ComboBoxW and ListBoxW) is set in a picture through a bag: `make-shots` writes one from a
  control's `bag` (`kit/vbccr/bag.mjs`), and the control then has `ReadProperties`' defaults for
  everything else (ProgressBar's Step, for one, differs from `InitProperties`'). **The bag is
  `EAEAEAEA` followed by `PropertyBag.Contents`**, byte for byte (BETA 1042). Contents:
  `93B20000`, a Long with the length of the whole; then per property, in the order written, its
  VARTYPE (Integer), the name's length in characters (Integer), a hash of the lowercased name
  (Long: `h = rotl(h, 13) xor c` over its UTF-16 units), a link (Long: the entry's own size; the
  last entry's is minus the distance back to the first, 0 when it is the only one), the name
  lowercased in UTF-16, and the value (I2 and BOOL 2 bytes, I4 4, BSTR a Long count of
  characters and the characters); each entry padded to 4 bytes. `bag.mjs --self-test` checks
  the encoder against what `PropertyBag.Contents` returned for eleven bags.
- Found by the pictures, and now on the pages:
  - **A built program needs the visual-styles manifest** (the landing page, *Adding a control
    to a form*). Without it `ComCtlsSupportLevel` is 0, LinkLabel and CommandLink make no window
    and draw a hatch. No case can show it: the IDE's process, where the cases run, has the
    manifest.
  - **CommandLink's `GetIdealHeight` gives the height of a note on one line**, whatever the
    control's width (the package sends `BCM_GETIDEALSIZE` with a width of 0): a NOTE on its
    page, checked by `CommandLinkTests.GetIdealHeight_NoteThatWraps_IsHigher`.

## Samples and test cases

- The sample template `contributed-VBCCR18` has a real form for each control, `frm<Control>`,
  with that one control on it, named as the designer names the first one (`ProgressBar1`,
  `TextBoxW1`), and `tbxStageVBCCR18.twin`, a property per control that loads its form and
  returns the control. `frmOptionButtonW` has a second one, `OptionButtonW2`. All are written by
  `kit/vbccr/make-template.mjs <worktree>` from the snapshot. **One form with every control was
  tried first and is too slow**: it loads in about a quarter of a second, each run sample
  loads it again, and a batch of run samples met the harness's 10 s run limit now and then
  ("did not return" at a varying sample). Nothing crashes: that form survives 60 loads and
  unloads, and each control alone 40.
- **Option buttons are not exclusive on BETA 1042** (WIP.BugHunt.md, *UserControl*): the
  OptionButtonW page has a WARNING with a probe sample. What a VB6 form does with the same
  control is not checked (it needs a UserControl with an `OLE_OPTEXCLUSIVE` property built in
  VB6, which is also the reproducer the lead wants), so the page does not say.
- The test project's `HostForm` has the same controls (`kit/vbccr/make-test-host.mjs`). A case
  gets a form from `Rig.NewForm()`, and looks at events through a class of its own that holds
  the control `WithEvents` and writes to `Rig.Ev` (`ProgressBarSink`). No case edits
  `HostForm.twin`.
- **`package_tests` gives this package a new IDE every 120 cases** (`CASES_PER_IDE` in
  `lib/package-tests.mjs`). A process that has loaded about ten thousand of the package's
  controls does not return from the next load (WIP.BugHunt.md, *UserControl*), and each case
  loads a HostForm, which has one of every control: the limit is near the 275th case. Before
  the setting, a run of 276 cases had one of its last cases (WindowedLabelTests, the last
  fixture) "not return" on win32 in some runs, a different one each time. A case that loads
  HostForm many times itself counts against the same limit.
- **`HotKeyTests.SetRules_KeyWithAnInvalidCombination_GetsTheDefaultModifiers` can fail once
  on win64 with modifiers 4 (`vbAltMask`)**, a modifier the case never sends: the control
  reads the keyboard's state, which a key held elsewhere changes. Seen once in three runs of
  1.8.142.0, whose HotKey is unchanged from 1.8.141.0; it passed on the run after. Before
  `--update` records it, run win64 again.
- **A case does not read `Err.Number` after an assignment that succeeds**: twinBASIC leaves 438
  there (WIP.BugHunt.md, *UserControl*). It checks the value the property then has. A case
  assigns directly, not through `CallByName`, which reports another error number.
