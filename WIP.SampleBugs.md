# Defects in the shipped samples

The sample projects the IDE ships are published at https://github.com/twinbasic/samples, and
documented as tutorials under `docs/Tutorials/Samples/`. Writing those tutorials turns up
defects in the samples' own code. **They are kept apart from defects in twinBASIC and its IDE**
(owner, 2026-12-07): those go to [WIP.BugHunt.md](WIP.BugHunt.md) and
[BUGS-TO-REPORT.md](BUGS-TO-REPORT.md), these come here. A defect whose cause is not yet known
(the sample's code or twinBASIC) stays a lead in WIP.BugHunt.md until it is narrowed.

## Rules

- **A bug is wrong behaviour; a shortcut is code that works but should not be copied.** A bug
  gets a pull request to twinbasic/samples. A shortcut is flagged on the sample's tutorial page,
  with the correct technique beside it, and gets no pull request unless the owner asks.
- **Pull requests are prepared in the clone `D:\OCP\wc\twinBASIC-samples`** (owner), one branch
  per pull request, each in a worktree of its own under the clone's `.claude/worktrees/`, with
  its title and description, 250 words at most, in `.claude/pr-<branch>.md`. `.claude/` is
  excluded from git through the clone's `.git/info/exclude`. **The owner files the pull
  requests**; no session pushes or posts (WIP.md, Don'ts). The clone has a local `CLAUDE.md`,
  excluded the same way, which imports this file and lists this repository's tools that the
  work needs; keep it in step when a rule here changes.
- **A sample's `src/` tree and its `.twinproj` change together, and the `.twinproj` changes in
  the edited entries only.** Never repack it with `packTree`: measured on the clone, it drops
  the original's `.meta` (the IDE's editor state), reorders the entries and resets their
  revision numbers, and under the clone's `core.autocrlf=true` turns the files git stores with
  LF (`Settings`, `.tbform`, `README.md`, `Resources/MANIFEST/#1.xml`, `Strings.json`) into
  CRLF. Instead start from `main`'s `.twinproj` and change it in place with
  `node scripts/patch_twinproj.mjs <project> <entry>=<file>... [--drop <entry>]`
  ([Tools-Compiler](docs/Documentation/Tools-Compiler.md#patch-twinproj)), which replaces the
  named entries only, each keeping its own line endings, and refuses a project that does not
  round-trip byte for byte. Then export the original and the result and diff them: only the
  change may differ. Measured on 2026-12-07: from `main`'s file and the branch's sources, it
  gives the committed project of `sample18-fixes` and of `sample16-todo` (three entries
  replaced, two dropped) byte for byte.
- **A fix is checked by running it** (`tbrun`, or `tbbuild` for a library), in win32 and win64,
  and the description says how. A sample that registers anything (3, 4, 5, 9) is unregistered
  after, and the registry checked (WIP.Harness.md).
- **An ActiveX sample is hosted in Access by automation, from a form Access saved**
  (2026-12-07). `node scripts/vba_host_test.mjs run` ([Tools-Samples](docs/Documentation/Tools-Samples.md#vba-host-test))
  makes a database in `.claude/vba-host` of the main checkout, which the owner has made a
  Trusted Location in Access (its subfolders are not included), and runs the checks there on
  a leased private desktop. A session never changes an Office security setting.
  - **`CreateControl` cannot place an ActiveX control**, trusted location or not: the control
    has no object (error 2683, "There is no object in this control"). The text Access saves for
    such a form shows why: the fifth argument is the control's `ControlSource`, not its class,
    and the block has no `OLEClass`, `Class` or `OleData`. The documented way, `CreateControl`
    with no ControlSource and then `ctl.Class = "<ProgID>"`, was tried too (2026-12-07, win64
    registered, form in Design view; `node scripts/vba_host_test.mjs probe-class`, which also
    tried a saved form reopened in Design view and a pause between the calls): the assignment
    itself raises 2683 "There is no object in this control", the property then reads back the
    ProgID, the form is saved without `Class`, `OLEClass` or `OleData`, and the reopened control
    has an empty `Class`. Microsoft's `Shell.Explorer.2` behaves the same, and `OLEClass` is
    read-only (error 2167). So no fixture-less route is known. A form saved after the owner
    placed the control by hand (**ActiveX Controls...**) holds `OLEClass`, `Class` and an
    `OleData` of 3592 bytes (an OLE storage that names the control's CLSID twice), and
    `LoadFromText` of it gives a control that works.
  - **So the test loads `test/vba-host/Sample9Form.txt`**: the form text the owner's form
    exported to, with the printer blocks removed (a machine's printer, not the control), the
    two CLSIDs inside `OleData` changed from the owner's own build's to the sample's
    (`{EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA02}`), and its `Class` and `OLEClass` set to
    `NewProject.myMonacoControl`. The test replaces the form's code with its own handlers. It
    needs the sample registered for win64 (built by hand with `tbbuild --arch win64 --build`,
    `dataPath` under `%TEMP%`, and unregistered after). A new fixture is made the same way:
    place the control by hand, `node scripts/vba_host_test.mjs export-forms <a copy of the
    database>`, and change the same three things.
  - **Two boxes appear while the form loads**, "WebView2 Runtime Error 80040205 Error occurred
    creating the WebView2 controller", from the control's own **Error** handler: the control is
    created twice without a window, at load and in design view. The tool answers them, and the
    control works in Form view.
  - **The picture of the hosted control** (`Tutorials/Samples/Images/Sample_9.png`, 2026-12-07) is
    taken by `shoot_docs`'s setup `sample9-access` from the same module and fixture: Sample9.bas
    holds the form open on a `hold.txt` until a `release.txt` appears. Hosting needs no change to
    the sample but the one `dataPath` line, moved under `%TEMP%` in the build the picture uses.
    Registering Sample 9 for win64 and unregistering it with `regsvr32 /u` leaves the registry's
    `NewProject.*` and `{EAEAEAEA-...}` keys as they were, both views (0 lines differ; the
    template's `NewProject.MyClass` key is there before and after).
  - The first run on the fixture, against the sample's own control (BETA 1052 sample, win64):
    form, `MonacoReady`, `SetMonacoData` then `GetMonacoData`, and `MonacoContentChanged`
    after each of two `SetMonacoData` calls all PASS. The event also fires for a change made
    through `SetMonacoData`, so no user edit is needed.
- **When a fix is merged upstream and ships in a BETA**, the tutorial page's note about the
  defect is updated, and the entry here removed.

## Bugs

Each names the sample, the file, what goes wrong, and the state of its pull request.

- **Sample 0 (Reports)**, `CustomReport.twin`: `ITbRecordset_EOF` returns True while the
  index is on the last entry, and the report checks `EOF` before reading each record, so the
  last record (Afghanistan, the 101st) is never shown. Settled by a probe (BETA 1052). Fix:
  `m_index > UBound(...)`. Branch `sample0-eof`, filed as twinbasic/samples#1.
- **Samples 1a and 1b**, the browser form: **PDF** reports "PDF created" before the file
  exists; `SyncBackForwardsButtons` runs straight after `Navigate`, so it reads the old page's
  history. Forms 2 and 4 both write `index.html` into `tbVirtualHostDemo`, so the second
  overwrites the first's. Branch `sample1a-browser-form` and `sample1b-browser-form`, filed as twinbasic/samples#2 and #3.
- **Sample 1b**, the Monaco form: its **Error** handler, copied from 1a, tells the user to
  install the WebView2 runtime. Branch `sample1b-browser-form`, filed as twinbasic/samples#3.
- **Sample 2**: every address is followed by `";     "`, the last too. Branch `sample2-separator`, filed as twinbasic/samples#4.
- **Sample 6**, the anchoring form: the button captioned "Anchored top, left" is anchored top,
  left and right, the same as its neighbour. Branch `sample6-anchor-caption`, filed as twinbasic/samples#5.
- **Sample 8**: **Choose File** raises error 91 when the dialog is cancelled
  (`BrowseAndOpenFile` returns **Nothing**). Branch `sample8-cancel`, filed as twinbasic/samples#6.
- **Sample 9**: the header comment names the events `EventContentChanged` and
  `EventMonacoReady`; they are `MonacoContentChanged` and `MonacoReady`. Branch `sample9-vba-host`, filed as twinbasic/samples#16: the event names, and `VBA-Host.md` beside the
  project, the Access host that the Sample 9 tutorial page shows too.
- **Sample 11**: its log lines carry Sample 10's prefix, `[WaynesWorldAddin]`. Branch `sample11-log-prefix`, filed as twinbasic/samples#7.
- **Sample 13**: the first row ends in `<b>` instead of `</b>`; the hover rule's selector is
  `listitem`, the first rule's `listItem`. Branch `sample13-html`, filed as twinbasic/samples#8.
- **Sample 14**: the list draws every row as `[object Promise]` on BETA 1055, and still on 1063 (the 5 million rows
  are there, the wheel and a click reach the add-in; only the row text is wrong). The sample is
  broken and needs a pull request (owner, 2026-12-08), but the fault is not found yet, there is no
  branch, and the owner does not want it pursued now. The page keeps its WARNING, and
  the picture shows the Promise text for now (owner, 2026-12-16; [WIP.Screenshots.md](WIP.Screenshots.md)).
- **Sample 16**: a note's text and path go into the list's HTML unescaped; `On Error Resume
  Next` stays on for the rest of `OnProjectLoaded`; a comment in `MainModule.twin` is garbled
  ("You mFor return an Forect..."); the project ships a stored note whose path names another
  project, so it shows in the list and in no editor. Branch `sample16-todo`, filed as twinbasic/samples#9.
- **Sample 17**: `Utf8PtrToBSTR` returns a string ending in `Chr(0)` (`Len` 15 for "Hello,
  World1!"); no statement is finalized and the database is never closed; a NULL from
  `sqlite3_column_text` is not handled. Branch `sample17-sqlite`, filed as twinbasic/samples#10.
- **Sample 18**: `ReDim decompressed_data(expectedOutputSize)` makes one element too many;
  bytes below 16 print with one hex digit; `libdeflate_deflate_decompress`'s result is not
  checked; `libdeflate_crc32` takes `Len As Long` for a `size_t`. Branch `sample18-fixes`, filed as twinbasic/samples#11, checked in win64. Its win32 crash is not the sample's: a lead in WIP.BugHunt.md.
- **Sample 20**: `CLng(Rnd*(n-1)+1)` makes the first and last picture half as likely as the
  others, and `Int(Rnd*255)` never gives 255. Branch `sample20-random`, filed as twinbasic/samples#12.
- **Sample 22**: only `TBSERVICE001`'s event-log source is registered at install;
  `btnUninstall001` calls `RegisterEventLog("Application\TBSERVICE002")`, which registers a
  source and removes nothing. Branch `sample22-eventlog`, filed as twinbasic/samples#13.
- **Sample 22**, `MISC/MD5.twin`: `CryptoMd5Text("Hello")` is `bd18c1af56d5ab9fe86c9a48114aae58`,
  not `8b1a9953c4611296a827abf8c47804d7`, because the twinBASIC branch rotates with
  `(lE << lS) Or (lE >> (32 - lS))` and `>>` on a **Long** is arithmetic. With
  `ShiftUnsignedRight(lE, 32 - lS)` in its place, `tbrun` gives the right digests of `Hello`, `""`
  and `abc` (BETA 1052, win32). No branch yet. The page says so under *Answering requests with a
  PropertyBag*.
- **Sample 24**: `HexEditorFactory.New` does `Set Addin = Addin`, which assigns the parameter to
  itself (a probe, BETA 1052), so the designer's field stays **Nothing**: `Trace` prints nothing,
  and the invalid-search message box fails. Fix: `Set Me.Addin = Addin`, as Samples 25 to 27
  write it. Branch `sample24-factory`, filed as twinbasic/samples#14.
- **Sample 25**: `.cur` is registered as a file type, and `DecodeIco` refuses it. Branch `sample25-cur`, filed as twinbasic/samples#15.

### The README

The repository's `README.md` (one file, at its root) is corrected where it differs from the
samples (owner, 2026-12-08: in the per-sample branches). Each change is one line of the README,
committed on its own after the branch's fix:

- **Samples 1a and 1b**: the folders in Documents gain `tbMarkdownDemo`, which the fix of
  Form 4 makes. Both branches change the line identically, so they merge in either order. On
  `sample1a-browser-form` and `sample1b-browser-form`; not pushed yet.
- **Sample 8**: the FileProps package is the project's own embedded copy, not a reference. On
  `sample8-cancel`; not pushed yet.
- **Sample 9**: the entry links `VBA-Host.md`, and the WebView2 user data folder tutorial. On
  `sample9-vba-host`; not pushed yet.
- **Sample 15**: an earlier version of Global Search, not the source of the add-in shipped since
  BETA 1049. Branch `sample15-readme`, not filed.
- **Sample 27**: the project embeds Tim Hall's VBA-JSON library as the package `VBA_JSON`.
  Branch `sample27-readme`, not filed.

## Not the sample's

- **Sample 27**, `AddFileUI` returns an empty string on cancel instead of raising the error the
  sample's `Canceled:` label expects: twinBASIC's (`addfileui-cancel-no-error`).

## Shortcuts

Flagged on the tutorial pages, no pull request: unchecked results and `MsgBox` inside library
or registration code (Samples 2, 3, 4, 5, 7); `Rnd` without `Randomize` (11, 20); hard-coded
white backgrounds (11, 12); handlers duplicated across forms (19); a `Sleep` loop where an event
object belongs (21, 22); a thread per request and handlers never attached (27); a pipe timer
that never stops (26); placeholder GUIDs (3, 7, 9). Each page says what to write instead.
