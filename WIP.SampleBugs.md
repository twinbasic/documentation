# Defects in the shipped samples

The sample projects the IDE ships are at https://github.com/twinbasic/samples and documented as tutorials under `docs/Tutorials/Samples/`. Defects in the samples' own code are **kept apart from defects in twinBASIC and its IDE** (owner, 2026-12-07): those go to [WIP.BugHunt.md](WIP.BugHunt.md) and [BUGS-TO-REPORT.md](BUGS-TO-REPORT.md), these here. A defect whose cause is not yet known (sample or twinBASIC) stays a lead in WIP.BugHunt.md until narrowed.

## Rules

- **A bug is wrong behaviour; a shortcut is code that works but should not be copied.** A bug gets a pull request to twinbasic/samples. A shortcut is flagged on the sample's tutorial page, with the correct technique beside it, and gets no pull request unless the owner asks.
- **Pull requests are prepared in the clone `D:\wc\twinBASIC-samples`** (owner), one branch per pull request, each in a worktree of its own under the clone's `.claude/worktrees/`, with its title and description (250 words at most) in `.claude/pr-<branch>.md`. `.claude/` is excluded through the clone's `.git/info/exclude`. **The owner files the pull requests**; no session pushes or posts (WIP.md, Don'ts). The clone's local `CLAUDE.md`, excluded the same way, imports this file and lists the tools the work needs; keep it in step when a rule here changes.
- **A sample's defect queued in BUGS-TO-REPORT.md before this file existed is filed with the number of its pull request** (owner, 2026-12-26): `node scripts/bug_repro.mjs file <slug> <n>`, which takes a number below 1000 as an item of twinbasic/samples. `sample22-event-log-wrong-button` is filed as #13.
- **A sample's `src/` tree and its `.twinproj` change together, and the `.twinproj` changes in the edited entries only.** Never repack it with `packTree`: it drops the original's `.meta`, reorders the entries, resets their revision numbers, and under the clone's `core.autocrlf=true` turns the LF files git stores (`Settings`, `.tbform`, `README.md`, `Resources/MANIFEST/#1.xml`, `Strings.json`) into CRLF. Start from `main`'s `.twinproj` and use `node scripts/patch_twinproj.mjs <project> <entry>=<file>... [--drop <entry>]` ([Tools-Compiler](docs/Documentation/Tools-Compiler.md#patch-twinproj)), which replaces the named entries only, each keeping its line endings, and refuses a project that does not round-trip byte for byte. Then export the original and the result and diff them: only the change may differ.
- **A fix is checked by running it** (`tbrun`, or `tbbuild` for a library), in win32 and win64, and the description says how. A sample that registers anything (3, 4, 5, 9) is unregistered after, and the registry checked (WIP.Harness.md).
- **An ActiveX sample is hosted in Access by automation, from a form Access saved.** `node scripts/vba_host_test.mjs run` ([Tools-Samples](docs/Documentation/Tools-Samples.md#vba-host-test)) makes a database in `.claude/vba-host` of the main checkout (the owner's Trusted Location in Access; its subfolders are not included) and runs the checks on a leased private desktop. A session never changes an Office security setting.
  - **`CreateControl` cannot place an ActiveX control** (error 2683), nor can the documented way, `CreateControl` with no ControlSource and then `ctl.Class = "<ProgID>"` (`vba_host_test.mjs probe-class`; Microsoft's `Shell.Explorer.2` fails the same), and `OLEClass` is read-only (error 2167). No fixture-less route is known; a form saved after the owner placed the control by hand (**ActiveX Controls...**) loads with `LoadFromText`.
  - **So the test loads `test/vba-host/Sample9Form.txt`**: the owner's exported form text with the printer blocks removed, the two CLSIDs inside `OleData` changed to the sample's (`{EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA02}`), and `Class` and `OLEClass` set to `NewProject.myMonacoControl`. The test replaces the form's code with its own handlers and needs the sample registered for win64 (`tbbuild --arch win64 --build`, `dataPath` under `%TEMP%`, unregistered after). A new fixture is made the same way: place the control by hand, `node scripts/vba_host_test.mjs export-forms <a copy of the database>`, change the same three things.
  - Two "WebView2 Runtime Error 80040205" boxes appear while the form loads (the control is created twice without a window, at load and in design view); the tool answers them and the control works in Form view. `MonacoContentChanged` also fires for `SetMonacoData`, so the test needs no user edit.
  - The hosted control's picture (`Tutorials/Samples/Images/Sample_9.png`) is taken by `shoot_docs`'s setup `sample9-access` from the same module and fixture (Sample9.bas holds the form open on `hold.txt` until `release.txt` appears); the sample changes only its `dataPath` line.
- **When a fix is merged upstream and ships in a BETA**, the tutorial page's note about the defect is updated and the entry here removed.

## Bugs

Each names the sample, the file, the defect, and its pull request (twinbasic/samples#N).

- **Sample 0 (Reports)**, `CustomReport.twin`: `ITbRecordset_EOF` returns True while the index is on the last entry and the report checks `EOF` before reading each record, so the last record (the 101st) is never shown (settled by a probe, BETA 1052). Fix `m_index > UBound(...)`. Branch `sample0-eof`, #1.
- **Samples 1a, 1b**, browser form: **PDF** reports "PDF created" before the file exists; `SyncBackForwardsButtons` runs straight after `Navigate` and reads the old history; Forms 2 and 4 both write `index.html` into `tbVirtualHostDemo`. Branches `sample1a-browser-form`, `sample1b-browser-form`, #2, #3.
- **Sample 1b**, Monaco form: its **Error** handler, copied from 1a, tells the user to install the WebView2 runtime. Branch `sample1b-browser-form`, #3.
- **Sample 2**: every address is followed by `";     "`, the last too. Branch `sample2-separator`, #4.
- **Sample 6**, anchoring form: the button captioned "Anchored top, left" is anchored top, left and right. Branch `sample6-anchor-caption`, #5.
- **Sample 8**: **Choose File** raises error 91 on cancel (`BrowseAndOpenFile` returns **Nothing**). Branch `sample8-cancel`, #6.
- **Sample 9**: the header comment names the events `EventContentChanged` and `EventMonacoReady`; they are `MonacoContentChanged` and `MonacoReady`. Branch `sample9-vba-host`, #16 (the names, and `VBA-Host.md` beside the project, the Access host the tutorial page also shows).
- **Sample 11**: its log lines carry Sample 10's prefix `[WaynesWorldAddin]`. Branch `sample11-log-prefix`, #7.
- **Sample 13**: the first row ends in `<b>` instead of `</b>`; the hover rule's selector is `listitem`, the first rule's `listItem`. Branch `sample13-html`, #8.
- **Sample 14**: the list draws every row as `[object Promise]` (BETA 1055, still on 1063; the rows are there, only the text is wrong). The sample needs a pull request (owner, 2026-12-08) but the fault is not found, there is no branch, and the owner does not want it pursued now. The page keeps its WARNING, and the picture shows the Promise text for now (owner, 2026-12-16; [WIP.Screenshots.md](WIP.Screenshots.md)).
- **Sample 16**: a note's text and path go into the list's HTML unescaped; `On Error Resume Next` stays on for the rest of `OnProjectLoaded`; a garbled comment in `MainModule.twin`; a stored note's path names another project, so it shows in the list and in no editor. Branch `sample16-todo`, #9.
- **Sample 17**: `Utf8PtrToBSTR` returns a string ending in `Chr(0)`; no statement is finalized and the database is never closed; a NULL from `sqlite3_column_text` is not handled. Branch `sample17-sqlite`, #10.
- **Sample 18**: `ReDim decompressed_data(expectedOutputSize)` makes one element too many; bytes below 16 print one hex digit; `libdeflate_deflate_decompress`'s result is unchecked; `libdeflate_crc32` takes `Len As Long` for a `size_t`. Branch `sample18-fixes`, #11 (checked in win64; its win32 crash is not the sample's, a lead in WIP.BugHunt.md).
- **Sample 20**: `CLng(Rnd*(n-1)+1)` makes the first and last picture half as likely; `Int(Rnd*255)` never gives 255. Branch `sample20-random`, #12.
- **Sample 22**: only `TBSERVICE001`'s event-log source is registered at install; `btnUninstall001` calls `RegisterEventLog("Application\TBSERVICE002")`, which registers and removes nothing. Branch `sample22-eventlog`, #13.
- **Sample 22**, `MISC/MD5.twin`: `CryptoMd5Text("Hello")` is `bd18c1af56d5ab9fe86c9a48114aae58`, not `8b1a9953c4611296a827abf8c47804d7`: the twinBASIC branch rotates with `(lE << lS) Or (lE >> (32 - lS))` and `>>` on a **Long** is arithmetic. `ShiftUnsignedRight(lE, 32 - lS)` gives the right digests. No branch yet. The page says so under *Answering requests with a PropertyBag*.
- **Sample 24**: `HexEditorFactory.New` does `Set Addin = Addin` (the parameter to itself), so the designer's field stays **Nothing**: `Trace` prints nothing and the invalid-search message box fails. Fix `Set Me.Addin = Addin`, as Samples 25 to 27. Branch `sample24-factory`, #14.
- **Sample 25**: `.cur` is registered as a file type, and `DecodeIco` refuses it. Branch `sample25-cur`, #15.

### The README

The repository's `README.md` is corrected where it differs from the samples (owner, 2026-12-08: in the per-sample branches), one line per change, committed on its own after the branch's fix:

- **1a and 1b**: the folders in Documents gain `tbMarkdownDemo` (both branches change the line identically). On `sample1a-browser-form` and `sample1b-browser-form`; not pushed.
- **8**: the FileProps package is the project's own embedded copy, not a reference. On `sample8-cancel`; not pushed.
- **9**: links `VBA-Host.md` and the WebView2 user data folder tutorial. On `sample9-vba-host`; not pushed.
- **15**: an earlier version of Global Search, not the add-in shipped since BETA 1049. Branch `sample15-readme`, not filed.
- **27**: the project embeds Tim Hall's VBA-JSON library as the package `VBA_JSON`. Branch `sample27-readme`, not filed.

## Not the sample's

- **Sample 27**: `AddFileUI` returns an empty string on cancel instead of raising the error the sample's `Canceled:` label expects: twinBASIC's (`addfileui-cancel-no-error`).

## Shortcuts

Flagged on the tutorial pages, no pull request, each page saying what to write instead: unchecked results and `MsgBox` in library or registration code (2, 3, 4, 5, 7); `Rnd` without `Randomize` (11, 20); hard-coded white backgrounds (11, 12); handlers duplicated across forms (19); a `Sleep` loop where an event object belongs (21, 22); a thread per request and handlers never attached (27); a pipe timer that never stops (26); placeholder GUIDs (3, 7, 9).
