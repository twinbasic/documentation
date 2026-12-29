# Compiling the Documentation's Code Samples

The tool that answers *does this sample build*. `examples.bat` runs
[scripts/check_examples.mjs](scripts/check_examples.mjs).
[scripts/lib/tb-fences.mjs](scripts/lib/tb-fences.mjs) holds the half that needs no
compiler, and [test/example-projects/](test/example-projects/) holds the template trees.
Reader-facing documentation is the [`check_examples.mjs`
entry](docs/Documentation/Tools-Samples.md#check-examples) in Tools-Samples.md (options, the
markup's behaviour, batching, crash isolation, the canary, `--build`, `--llvm`, `check_run`) and
[Checking that a sample compiles](docs/Documentation/Authoring.md) in Authoring.md (every marker
key). This file holds the rules and the reasons those pages do not.

## State

`examples.bat --census` gives the current figures: `tb` fences, marked `check_build` (and
`check_run`), `inert` with a reason, undecided, `excerpt`. Every marked fence compiles. The run
takes about three minutes on four lanes. Only **undecided** is a backlog; keep it at zero.

New marked samples should come from editing pages, not from marking: the unmarked fences that
are left are not programs (see [What cannot be marked](#what-cannot-be-marked)).

## Why this is not part of a build

WIP.md gives the rule (never in a wrapper or CI). Besides its reasons: an IDE cold start is
6--8 s per project, flat in project size, against ~4 s for `build.bat`, and `npm install` must
stay sufficient to build the docs. A sample regression is caught when someone runs it, as with
`sweep_a11y.mjs`.

## Opt-in, because the corpus says so

**Opt-in is right because many samples are correct as documentation and incomplete as
programs**: a `With MyLabel` block with no `MyLabel`, a handler for a class the page does not
define. Marking every fence would be wrong, and opting the incomplete ones out one by one would
be a list of hundreds of exceptions.

`--census` prints the fences by slot, by template, the inert ones by reason, and **which
classifiable fences carry no marker, by section and by page**: the marking work is planned from
that list. It claims no fence would compile; only `--propose` knows that.

A fence that reads as unbalanced is usually a classifier that does not know the language. What
it must know (each has a probe in `scripts/lib/example-batches.mjs`, run by `check_examples.mjs`
and `test.bat`):

- **an `Interface` body holds prototypes**: `Sub Bar()` in one has no `End Sub`.
- **a `Type` is a container in twinBASIC** (`Type_Initialize` and the like), and a UDT field may
  be called `Type As Long`; so every opener demands a name after the keyword.
- **`Overridable` is a modifier.** A missed opener surfaces as a mismatch somewhere later, never
  where it happened.

What is left as fragment is really fragmentary: an elision (`...`), a signature without a body,
a skeleton with `<placeholders>`. The classifier refuses a `<placeholder>` as a declaration
name, so such a skeleton that should reach the compiler takes an explicit `slot=`.

## The markup

**It lives in the fence info string, after `tb`**, because `builder/render.mjs` reads only the
first token. Probes on every run hold that: a marked fence renders byte-identical HTML to a plain
one, `maskCode` still hides the body, and `applyPreRenderRewrites` leaves it alone. So the markup
cannot reach the HTML or perturb `check_code_regions.mjs`.

**No backticks in it**: CommonMark forbids them in a backtick fence's info string, and
markdown-it then reads the line as prose.

`project=` (the template to build into) and `projname=` (the group to build with) are one
character apart and mean different things.

**`slot` and `project` are inferred and stated only when inference is wrong.** A misinference
is self-reporting (a compile error, and the reporter names the slot). `project` follows the
page: anything under `Reference/Built-In/` or in a package tutorial gets the template that
references every package, because that is what the page is about.

**A mistyped marker is a finding.** `check_bild` renders like no marker, so the sample would
never be compiled and nothing would say so. It is the design's one failure invisible by
construction, so it is checked in every mode, `--census` included.

### `inert` is a decision, not a suppression

Without `inert`, an unmarked fence means both *nobody has looked* and *somebody looked and there
is nothing to compile*. `inert=<reason>` records the second, and **takes a reason rather than
being a bare flag**, so a later reader can disagree with a specific judgement. An unknown reason
is refused as a bad `slot=` is, and `inert` beside `check_build` is refused. The inert count
should sit still.

**`blocked` is the one reason that is not about the fence, and nothing carries it today.** It
marks correct code that a *product* defect stops compiling, so that the sample is not rewritten
until the compiler accepts it. Do not reach for it early. An enum member a default project
cannot name (the enum sits in a `Private Module` or private base class) is not `blocked`: the
reader writes the asterisk (`*WinNativeCommonCtls`), and the templates `vb-private`,
`cc-private`, `wnc-private` and `cef-private` build such pages, each page carrying an IMPORTANT
saying which library symbol to set. **The rule: documenting a call and leaving no way to make
it work is worse than either fixing it or deleting it.** `blocked` is for a defect with no
workaround at all (BUGS-TO-REPORT.md carries the defect).

### A sample can be compiled against a file (`resource=`)

`[PopulateFrom("json", ...)]` fills an empty `Enum` from a project file **while compiling**
(`WinEventLogLib/index.md`'s `MESSAGETABLE.EVENTS.service_started` comes from the JSON the page
prints). `resource=<path>` on that ` ```json ` fence stages it; the JSON's shape is checked
against the code that reads it, on the page that documents both. Rules:

- **It is a file, not a sample.** Never compiled or counted, absent from the census.
- **It travels with its page**, as `hidden` does, so no `projname` is needed.
- **It keeps its own id series** (`<page>#r1`): numbering it with the `tb` fences would
  renumber every sample below it, and a sample's generated module name is a hash of its id.
- **The path may not leave the project.** No `..`, drive letter or UNC. The guard tests for `//`
  *before* stripping leading slashes, or `//server/share/x.json` passes. Probes cover it.

### One construct across several fences (`concat_group=`)

The fences are joined, in page order, **before `classify` runs**, because each part of a split
`Class` is an unclosed block and classifies as nothing. The joined fence keeps `concatParts`
(the generated-line range of each part) and `partOf` maps a diagnostic to its part's page line;
several concat probes are nothing but line mapping, since an off-by-one points findings at a
plausible wrong line.

A fence one closing line short of compiling gets `' ...` and the closer (in the public
authoring guide), not `inert` and not a concat group.

Its use is **hidden parts around a visible one**: a `hidden` fence cannot supply a class
containing the sample, being a unit of its own, context a sample *refers to*, never a container
a sample goes *inside*. The Painting tutorial's `OnPaint` needs the class-level `Implements`
(else `TB5016`), and the CustomControls `Framework/` excerpts each sit between a hidden header
and a hidden footer. An `implements=` key could not do this: the wrapper cannot synthesize stubs
for an interface whose shape the tool does not know (`TB5000 Missing implementation`).

- **A group is its page's own.** Keyed by name alone, two pages choosing one name would silently
  become one unit, since the join precedes classification.
- **The unit is its first *visible* part.** A unit inheriting `hidden` from a hidden first part
  would become page context, which is compiled only if the page has another sample, and
  `splitBatch` cannot isolate a failure to it.

### `hidden`: a page's own context

A `hidden` fence is compiled with the page's other samples and **rendered to nothing**
(`builder/render.mjs` returns `""`, so it is absent from the HTML, search index, offline mirror
and PDF; the markdown copy leaves it out by the same rule, `isHiddenFence`,
`builder/markdown-copy.mjs`). It exists for fiction invented for one page, which in a shared
stage set would burden a template hundreds of pages build into.

- **A hidden fence is the PAGE's context, not a unit.** It joins every batch holding a sample
  from that page and is never compiled alone (a hidden block compiled by itself passes and
  helps nobody).
- **Its declared names are charged per page, not per unit.** Per unit, the *second* sample on a
  page "collides" with the first's context, and every page with hidden context splits into one
  project (one IDE start) per sample.
- **They still have to be counted**: two pages whose hidden blocks both declare `ClientSession`
  must not share a project (a probe says so).
- **`hidden` implies `check_build`**: a hidden fence nobody compiles is text nothing checks.
- **A page cannot hide what it also shows: rename the placeholder.** A visible sample declaring
  a hidden fence's name meets it (`TB5137 'IFoo' is ambiguous`; `Core/CoClass.md` uses
  `IShape` and `IDrawable` for that reason). **When hidden context collides with a visible
  sample, check whether the name is load-bearing before working around it.**
- **Write hidden declarations at the top of their fence**, not in a `Module` wrapper, so the
  batcher can read their names (`COLLIDES` records a fence's outermost container). This matters
  for a name the sample cannot change, like Win32 `POINT`.

The line between a stage entry and a hidden fence: **a local goes in the sample; anything the
reader already has elsewhere in their program (a helper, a module-level flag, the class the
page asks them to insert) goes in a `hidden` fence; a control instance goes in the stage set.**
Avoid a single-letter name in a hidden fence: `COLLIDES` tracks type names only, so nothing
separates two pages that both declare a module-level `A`.

### `expect-error`

**Assert the code, not only the failure** (`Reference/Core/Option.md` carries
`expect-error=TB5079`): a renumbering in a future BETA then fails the gate loudly, rather than
a sample quietly demonstrating nothing. Codes: [upstream/twinbasic-diagnostic-ids.h](upstream/twinbasic-diagnostic-ids.h).

## Template projects

Exported trees under `test/example-projects/<name>/` (`Settings` plus `Sources/`, what
`node scripts/impexp.mjs export` produces). Two whole ones exist, `console` and `packages`;
every other template is a delta over one of them, and the full list is `TEMPLATE_BASE` in
`scripts/lib/example-batches.mjs` (which finds the `contributed-<Package>` ones by directory).
Tools-Samples.md describes `console`, `packages`, `form`, `form-svg` and `contributed-<Package>`.
The others, all **never inferred** (a fence says `project=`):

| template | a delta over | for |
|---|---|---|
| `wnc-form` | `packages`: `form`'s Form1 with a ListView, `ListView1`, on it | a `check_run` sample that looks at what a WinNativeCommonCtls control draws |
| `activex-control` | `console`: an ActiveX Control project with a property page `ProbePage` and a UserControl designer file `ProbeControl` | a UserControl sample: its `slot=file` fence is the class, naming that designer id, and its own `projname=` keeps it the only one in its project |
| `form-svg` | `form`: `console`'s `Settings` with Runtime SVG support on (`project.featureFlagsUI2` 4294950911: bit 16384 cleared, the one flag that is off when its bit is set) | a `check_run` sample that loads or shows an SVG (BETA 1053) |

**`contributed-<Package>`: packages embedded, not committed.** A project uses a TWINSERV package
by embedding its whole exported tree under `Packages/<symbolId>/`, with a reference whose
`path32` and `path64` are `/Packages/<symbolId>`. A template commits only that `Settings`;
`embeddedPackages` reads the references and `fetchEmbedded` (`check_examples.mjs`) copies each
package, at the reference's version, from the cache below into every batch staged from the
template. The code is not the repository's to commit: some ship no licence file, and WinReg
embeds WinDevLib, 14 MB.

- **A control package's template also declares the control its samples name**
  (`contributed-xCalendar`'s `Sources/tbxStageXCalendar.twin`: `Public xCalendar1 As
  xCalendar.xCalendar`).
- **One template per package, because a reader's project references one.** Together, VBA_JSON's
  `Dictionary` hides the `Scripting.Dictionary` WinReg's samples name.
- **A project does not see the names a package's own references declare.** WinReg's samples
  need `contributed-WinReg` to reference WinDevLib (at the version WinReg embeds) and the
  Scripting Runtime itself.
- **An error inside an embedded package is the package's, and fails nothing**
  (`splitPackageFaults`): the run prints it as a note naming the package, every other template
  row still fails, and samples are judged by their own rows. WinReg and ArrayListLib do not
  compile (TB5001, a pointer to a `ByRef` structure without `ByVal`); their landing pages say
  so in a NOTE and both sections stay under Experimental Packages until they compile.
- **A package that builds for one target alone gets that target for its template's every batch**
  (`TEMPLATE_ARCH`, `scripts/lib/example-batches.mjs`): tbSkiaPackage's `#Error` stops a win32
  build, and `arch=` copies only run samples, so without it a compile-only sample could not be
  checked. `stageBatch` takes a batch's own `arch` first, then the template's, then win32.
- **When a section's `indexed_from` moves to a new version, change the version fields in its
  `test/example-projects/contributed-<Package>/Settings` with it**, or its samples compile
  against the old package. A new contributed section needs a template: a copy of another's
  `Settings` with the reference's `id`, `name`, `symbolId`, `path32`, `path64` and version
  fields (strings) changed, from the package's own `Settings` and its TWINSERV version.

### Embedded packages: the TWINSERV package cache

`scripts/lib/twinserv-cache.mjs` keeps the packages a template embeds, and it alone names the
folder: `%LOCALAPPDATA%\tb-twinserv` (see WIP.md's Don'ts for the owner's exception: every
checkout and tblaunch share it, and Windows' Storage Sense empties trees in `%TEMP%`, so batches
were skipped until a run refilled it). `check_examples`, `package_tests`, `shoot_docs` and the
xCalendar probe call its `ensurePackage`; the tblaunch run check reads and never fills it. For
each version `<key>` (`<GUID>_<a.b.c.d>`) it holds `<key>.twinpack` (downloaded once), `<key>\`
(the unpacked tree, copied into a project's `Packages\<folder>\`) and `<key>.files.json`
(`{"format":1,"files":{"<path>":<size>,...}}`, beside the tree so it is never copied).

**A tree is used only when it is complete** (`treeComplete`: its manifest is there and its files
are exactly those listed, at the listed sizes). `Settings` alone is not enough: an age-based
cleaner can delete some files and keep it. A tree that fails is unpacked again into a folder of
its own and moved into place, manifest last; a `.twinpack` that is gone or does not unpack is
downloaded again. A reader that does not fill the cache treats a failing tree as missing. The
indexer's `indexer/.packages/downloads/` is a separate cache.

**Template inheritance** is in the tool (`TEMPLATE_BASE`), not the tree: the stager copies
base-first, delta-over, so a template holds only what differs. A marker file in a template
directory would be packed by impexp into every batch built on it.

**`project.references` is a plain JSON array, and a hand-written entry works** (id, name,
version, `symbolId`, `isCompilerPackage: true`): a template is made by appending to it, no IDE
session needed.

**`overrideSymbol`** (alongside `symbolId`; the IDE resolves `r.overrideSymbol ||
r.symbolId`) is how a project exposes a package's `Private` top-level components (the reader's
`*VB` asterisk); the `vb-private` template sets it.

**Two templates for one control name**: both browser tutorials say to rename a control
`WebView`, one a CefBrowser, one a WebView2, so `cef` and `webview2` each have their own
`tbxStageBrowser.twin`, routed by path in `defaultProject`.

### The `form` template

`form` is `console` plus a real `Form1` (`Sources/Form1.twin` with `FormDesignerId`, and
`Form1.tbform`) and a `tbxStage.twin` that is console's less `Public Form1 As Form`. A form made
with `New Form` in code has no designer file and cannot be drawn on (`Load` raises 361). A probe
holds the two stage sets to "console's less that line". Facts (BETA 1010):

- An empty form needs no `_children` key.
- With the stand-in line and a real `Form1` class, `Form1` reaches the class's predeclared
  instance; the `form` stage drops the line so that no second `Form1` exists at project scope.
- **Fences for `form` go in a run project of their own**: batches are grouped by template, and
  `checkGroups` refuses a `projname=` group of two templates (a `slot=file` module fence of a
  form group says `project=form` too).
- **The dispatcher unloads every form each sample leaves loaded** (`tbxRun` calls
  `tbxUnloadForms` before each end marker), or a loaded form keeps the run waiting and the next
  sample finds the previous one's drawing. The VB6 harness does the same.

### The stage set

Each template carries `Sources/tbxStage.twin` declaring the control instances samples assume
(`Text1`, `ListView1`, `CefBrowser1`). **The list is written out rather than inferred, and that
is the point**: a rule over "an identifier ending in a digit" would also declare `Var1`, `Arg1`,
`SQLITE3`, `IShellView2`. It is the tool's one deliberate fiction, so it stays explicit and
greppable. **Stage entries are the biggest lever**: a VB control instance (`lblName`,
`mnuFileSaveAs`) used on one or two pages costs one file edit and fixes every sample naming it.
A control used by exactly one page (`picCanvas`, `hsbVolume`) still goes in the stage set, one
line each; invented *classes* go in `hidden` fences. The line between the two is a judgement.

## Batching, which is the whole cost question

One project per fence is unaffordable; **IDE cost is flat in project size**, so batches are
big.

**A lane starts its IDE once**, an `IdeSession` ([scripts/lib/tb-session.mjs](scripts/lib/tb-session.mjs))
opening each project through File > Open Project; why, and the rules for giving an IDE up:
[WIP.Harness.md](WIP.Harness.md#one-ide-per-project-or-one-per-lane). `--fresh` is the control:
a full run with it and one without must report the same findings.

**A batch that meets its limit is a finding, not the end of the run**, and it is not split (a
slow template's batches meet the `compile` limit with no samples in them). The template built
with no samples (`ownRowsOf`) is built once more on the limit; met twice, the batch that asked
is not judged and the template is forgotten, so the next batch asks again. An empty read is not
a clean template: taken as one, it blames every sample of a package that does not compile on
its own for the package's own rows.

**Fill the lanes, not the batches**: the batcher sizes to `ceil(total / jobs)`, since a run
takes as long as its biggest batch.

### A sample can pass on its neighbour's declarations

A `module`-slot sample's declarations are **visible to every other sample in its project**, and
which samples share a project depends on the selection, so the same page can pass one run and
fail the next. `projname=` is the answer, and is markup rather than a heuristic because the
grouping is a fact about the page no scan recovers:

- samples sharing a `projname` are compiled **as one project**, and **nothing else with them**;
- a group that is only **half marked** is a finding naming the missing members;
- a page-atomic rule is worse: it silently merges samples on pages that deliberately show two
  versions of one class, and still lets a page pass on another page's declarations.

Probes cover the batcher: a grouping that stops holding gives a green run whose samples were
compiled apart.

- **A `projname` group puts two definitions of one procedure into one project and cannot keep
  them apart** (`Tutorials/Arrays.md`'s two `ArrayLen`: `TB5073`); `COLLIDES` does not track
  procedure names.
- **The residual is stated rather than closed**: two *ungrouped* samples still share a project
  and can see each other; the only complete fix is a project per sample. A real dependency is
  written down with `projname=`.
- **The gate is the detector.** A `--propose` survey compiles every classifiable fence together
  and the gate only marked ones, so they disagree by construction. **Always run the gate after
  `--apply`**, and finish a batch of edits with a full run: a `--only` run packs different
  batches.
- **A `projname` is global**, so two pages choosing `demo` would merge without saying so.
  Scoping it to the page would also forbid a group spanning pages, which a multi-page tutorial
  wants. Left global and documented; revisit on a collision.

### Collision rules

All forced by putting unrelated samples in one compilation unit:

- **One generated `Module tbx_<hash>` per fence**, the hash covering the fence's id (stable,
  traceable without a table).
- **Everything generated is `Private`.**
- **`Sub Main` comes from the template, and a fence may bring its own**: two `Public Sub Main`s
  in different modules compile. (A *build* adds a rule; see [`--build` and `--llvm`](#--build-and---llvm-what-a-compile-does-not-ask).)
- Generated modules are `tbx...`, projects `DocSamples<n>`; that is only a naming scheme.

**What collides is narrower than it looks, and guessing it wide is expensive.** Two modules may
each declare `Public Function Foo`, `Public Type Rec`, `Public Const Answer`; two Enums may share
a member name; two Enums with the *same name* are `TB5000`. So only type-level names (`Class`,
`Module`, `Interface`, `CoClass`, `Library`, `Namespace`, `Enum`, and `Type` and `Structure`)
force two samples apart. A rule that also tracked procedures would split batches, each costing
an IDE startup, for nothing.

**A collision rule has to cover the names a sample can be made ambiguous *by*.** A
module-scoped `Type Foo` and a project-scoped `CoClass Foo` are both in scope in that module, so
`Foo` is `TB5137 ambiguous`; that is why `Type` and `Structure` are in the set.

**`COLLIDES` reads a fence's *outermost container*, so it is too narrow for nested enums**
(`Module MESSAGETABLE`, not the `Enum EVENTS` inside, whose members twinBASIC puts in project
scope): two pages whose hidden context each declare `EVENTS` land in one batch (`TB5000`,
`TB5073`). The fix is `projname=` on each page. Tracking nested enum names would be the general
version, at the cost of splitting batches for names that usually do not collide.

### `check_run`

**`[RunAfterBuild]` is one per project** (`TB5114`), so one generated dispatcher per run batch
(`Module tbxRun`, `lib/example-run.mjs`'s `dispatcherText`) calls each sample's `tbxBody`, with
marker lines so output is attributed and a throwing sample does not swallow the rest.

**Each call has an `On Error GoTo` handler of its own, not `On Error Resume Next` and a test of
`Err.Number` after the call.** A procedure that handles an error with `On Error Resume Next` and
returns leaves `Err` set for its caller, in VB6 and twinBASIC alike; only a `Resume` from an
`On Error GoTo` handler, or any `On Error` statement, clears it. So a test after the call would
report InStr.md's error-5 demonstration as raising. `Resume tbxNext<n>` clears it before the next
call.

**`arch=` copies a run sample, it does not switch a batch**: `splitArches`
(`lib/example-run.mjs`) makes `<id>@win64` with its page's `hidden` fences and staged files;
copies are batched by themselves, and `stageBatch` hands each batch's `arch` to `compileProject`
(`setBuildTarget`), so a lane's IDE can open a win64 project after a win32 one. The check that a
win64 run is not a relabelled 32-bit one: a `Declare` of msvbvm60's `rtcBeep` runs in win32 and
raises `-353703418 Unable to load DLL` in win64. `--json` writes `ids.passed` and `ids.unrun`,
which `recheck_callouts.mjs` judges a `sample` item by.

### `vb6run.mjs`

`node scripts/vb6run.mjs <file | ->` and `--docs [--only <regex>]` build and run VB6 code, or
say for each `check_run` fence whether VB6 prints what its page says (`same`, `differs`, `not
VB6`, `error`, `refused`). No wrapper, outside every gate and CI; it needs VB6 (`--vb6`,
`VB6_EXE`, or the standard install folder). It spawns `VB6.EXE` from Node with an argument array
(never from a shell; WIP.md says why), and refuses `MsgBox`, `InputBox` and `End`. Probes of its
`Debug.Print` rewrite and file translation are in `test/example-batches.test.mjs`, its
command-line cases in `scripts/lib/site-cli-cases.mjs`; neither needs VB6.

**`--docs` compares the same fences with VB6**, reading them through `collectFences` and
`joinConcatGroups`, refusing with `runRefusal`, and judging with `expectedOutput` and
`judgeOutput`, so it is the comparison `check_run` makes against a second implementation. A
`projname=` group is built as a project of its own (groups are never batched together: class
and module names collide); `slot=file` fences become VB6 components by `translateTwinFile`
(each `Class` a `.cls`, each `Module` a `.bas`, the rest one more `.bas`). Nothing else is
translated: an `Interface`, attribute line or generic stays and VB6 refuses it, so such a group
ends with every run fence `not VB6`. Most twinBASIC syntax is not VB6; `not VB6` is information,
and `differs` is what the tool is for. Facts about building in VB6 (`scripts/lib/vb6.mjs` has
the list):

- `Debug.Print` writes nothing in a compiled exe, so each becomes `Print #511,` (the comma stays
  on a bare one).
- The project is built `Unattended=-1` so a box goes to the event log.
- A compile error's line is the file's less two (VB6 numbers from 0 and skips `Attribute` lines).
- `Err.Source` of an error raised in the exe is the project name (`ErrObject/Raise.md` differs).
- `Close` with no argument also closes the output file, so the next `Debug.Print` raises 52.
- The dispatcher opens the output file before each sample and closes it after, so
  `Class_Terminate` prints into it.
- **A `project=form` fence gets a blank `Form1.frm`**, which VB6 refuses together with
  `Unattended=-1`, so the exe is run on a private desktop (`runOnDesktop`) and the time limit
  ends one waiting on a box. A group takes the form when any fence says `project=form`. The
  harness unloads each sample's forms, since a loaded form keeps a VB6 exe running.
- `Declare PtrSafe` is not VB6: `declaresForVb6` drops `PtrSafe` and reads `LongPtr` as `Long`
  on Declare lines only.

### What a batch runner must do

- **Keep a source map**, emitted while generating and not reconstructed; the arithmetic must
  agree for all slots (a probe).
- **Isolate a compiler crash, starting from the sample it names**: `tbbuild`'s crash report names
  the file the compiler died parsing, so that unit is built alone and the rest without it (two
  builds); with no sample named, halve and recurse. **The split goes by unit, not by slicing the
  fence array**: a `projname` group is one program and a page's `hidden` fences sit at the *end*
  of `batch.fences`, so plain halving manufactures the failure it reports.
- **A batch that reports nothing is not a clean batch: a canary rides in every one.** An IDE
  under load can sit OPERATIONAL with an empty Problems panel before publishing anything
  (cause not established), and every sample then reads as compiling. Each batch carries
  `tbxCanary`, a module with `[EnforceWarnings(TB0005)]` and a `#Warning` directive, which must
  draw TB0005; its rows are taken out, at any severity, first. **A warning, enforced**, because a
  plain `#Warning` vanishes in a project that ignores TB0005 and becomes an ERROR in one that
  promotes it; an error canary would put an error in every batch so `tbbuild` never exits 0; an
  undefined-symbol canary is only a warning under Option Explicit off (a sample such as
  `Core/Deftype.md:56` in the `[implicit]` template would fail it). A crashing batch returns no
  rows, canary included; `runBatch` hands it to `isolateCrash` first.

  **The canary is required only by a read with no errors in it**: it proves the IDE published
  something, not everything. So a read holding real errors is taken as read (`heard()` decides
  what is real: an ERROR in one of the batch's samples, or an unattributed row the template does
  not draw by itself; **the template's own rows do not count**, or a template that always draws
  one would switch the canary off). A canary missing *beside* real errors is a note.

  A silent read (no errors, no canary) is built once more, then split as for a crash. A unit
  still silent stops the run (exit 2, its name) without being blamed: a finding would claim
  something about its code that a build with no diagnostics cannot. A `projname` group cannot
  be split and needs no splitting. `ownRowsOf`'s empty-template build follows the same rule and
  is memoised for the run: a silent read believed there would leave `own` empty and bisect every
  batch with a template-own row to single samples. Fake-lane probes in
  `test/example-batches.test.mjs` cover each case.
- **A crash that needs two samples must not vanish.** Halving separates any pair, both halves
  build clean, and every sample would count as compiling; so when neither part crashes alone,
  `together` searches for the samples the crash needs (holding one part fixed, whichever half of
  the other still crashes with it) and one finding names them all. **No real crash of that shape
  is known**: its tests are probes against a fake lane. Inheritance cycles and the fixture's
  placeholder name are not one (the interface cycle is accepted without a word, queued in
  [BUGS-TO-REPORT.md](BUGS-TO-REPORT.md)).

### A diagnostic that lands in a package's own source

A generic instantiated with a type the project does not have is reported against the
*generic's own type parameter*, inside the package (`Packages/WinServicesLib/Sources/ServiceCreator.twin
[10,20]: TB5079 ... 'T'` for `New ServiceCreator(Of MyService)`), and **the sample gets no
diagnostic of its own**. Treated as a template fault, the row would count the sample as one that
compiled: a false pass of the kind this tool exists to end. (`WinServicesLib/index.md#1` has
this shape and is unmarked.) The handling:

- **An unreadable row and an unattributable one are different.** A row that names no file is no
  sample's to find by splitting; an ERROR against a file that is not one of the batch's generated
  samples has a cause among them.
- **One build of the template with nothing in it decides whose row it is**, memoised per
  template, shared across lanes, lazy. Without it the leaf is ambiguous (a sample that provoked
  the row and a template that emits it look identical) and guessing the first would bisect every
  batch to single samples.

**`--only` cuts a `projname` group** (narrowing to `WinServicesLib/ServiceCreator` drops the
page that declares `MyService`, so the isolation blames a sample the full gate passes);
`checkGroups` says so as an advisory finding. **A narrowed run's results are not a full run's,
and the tool has to be the thing that says which.**

### `--build` and `--llvm`: what a compile does not ask

A compile asks the front end; code generation runs in a build. `--build` presses Build on each
project whose compile has no errors (`compileProject`'s `build` option); `--llvm` (implies
`--build`) writes `+llvm` into each batch's `compiler.buildOptions` and `debugOptions`. A plain
`--build` run is the control for an `--llvm` one.

**A run that builds with LLVM holds one lease on the LLVM cache server for its whole length**
(`holdLlvmCache`, [WIP.Harness.md](WIP.Harness.md#the-llvm-cache-server-and-the-lease-every-llvm-run-holds)),
taken after the install check and before the first lane starts, released once every lane's IDE
has ended. Without it the first lane's compiler starts the server as its own child, and when that
IDE ends every other lane's compiler loses its cache and abandons its build, reported as a
harness failure.

**`test/harness.json`'s exclusions name the samples a mode does not take to a stage, and its
timeouts each phase's limit**; [test/harness.md](test/harness.md) is the contract for both.
`lib/harness-settings.mjs` reads and checks the file (a fault is exit 2); the logic is
`applyExclusions`, `failureStage`, `canaryBatchStage` and `canaryVerdict` in
`lib/example-batches.mjs`. `check_examples` runs no exe, so it ignores `exe-run` entries, and a
`build` canary's run batches are taken through the compiler run's compile, where LLVM refuses the
code a `[RunAfterBuild]` Sub reaches.

- **A failed build is a crash, for isolation**: `compileProject` returns 5, `buildStaged`
  turns it into `{ crashed: true, buildFailed: true, named: <empty set> }`, since a build log
  names no sample; `runBatch` halves and `together` finds combinations. Findings are worded by
  kind ("fails the build"; "the LLVM build" under `--llvm`).
- **The canary does not stop a build**: a warning does not stop the IDE building.
- **A project with compile errors is compiled and not built**; the run counts the samples that
  only ever sat in such a project (a sample counts as built if any project that held it,
  isolation's smaller ones included, was built).
- **`--llvm` needs a Professional or Ultimate licence** (`llvmLicence`, `tb-ide.mjs`, shared with
  `tbrun`); `compileProject` returns 2 otherwise.
- **A build that ends the compiler writes no failure line** (`NATIVE EXCEPTION: ACCESS_VIOLATION`
  then "restarting from MEMORY"), so `buildProject` treats the exception line as a failure.
- **A `[RunAfterBuild]` that calls `Debug.Cls` would erase the build log**: `buildProject` wraps
  `clearDebugConsole` (`keepClears`, as `tbrun` does).
- **A failed build is believed when it repeats** (`buildTwiceOnFailure`, and every part the
  halving builds): a build can fail once and pass when repeated.
- **Each IDE has a temp folder of its own**, `%TEMP%\tbbuild-tmp-<slot>`, as `TEMP` and `TMP`
  (`launchIde`), emptied at launch and removed when the IDE ends; each lane holds a `tbbroker`
  slot for the whole run ([WIP.Broker.md](WIP.Broker.md)).
- **A build adds collision rules a compile does not have**:
  - **`expect-error` samples are batched apart** (a project with an error is not built).
  - **A unit declaring its own `Sub Main` gets a project of its own, without `tbxMain`**: two
    Mains compile, but binding the startup object fails ("'Main' is ambiguous"). `makeBatches`'
    `alone` picks the unit, the batch carries `noMain`, `stageBatch` leaves out `tbxMain.twin`.
  - **A `[DllExport]` name counts among a sample's names** (the linker refuses duplicates).
- **A marked `Sub Main` in a class slot is a finding**, in a compile as in a build: a method of
  the class is never the startup object, so the sample is no program (usually a class and the
  module that starts it in one fence). `select` refuses it before batching; split it. The class
  slot may come from `inherits=` or inference: a top-level `WithEvents` field is TB5182 in a
  module, whether `Private`, `Dim` or `Public`.

## Traps

- **A project that crashes the compiler can look like a clean build.** After the third restart
  the IDE gives up and leaves the status at OPERATIONAL with the counters at zero, byte-identical
  to a clean build, and a crash-restart cycle (~1.3 s) is shorter than a 1 Hz status sample.
  `tbbuild` reads the DEBUG CONSOLE, which nothing removes an entry from, and exits 4 naming the
  file. **Treat any tooling that infers "finished" from "stopped changing" as suspect on this
  compiler.**
- **`project.buildPath` must be an explicit file.** The default `${SourcePath}\Build\...` opens a
  native Save dialog, invisible and unreachable on the private desktop, so the build silently
  never happens while the WebView2 stays responsive. The generator pins it in the staged copy.
- **`MsgBox` hangs a run-mode probe, invisibly**, so run-mode fences are screened for `MsgBox` /
  `InputBox` and refused, not discovered at the timeout.
- **Two IDEs must not hold one source tree.** `tbbuild` does not stage a copy as `tbrun` does, so
  two builds on one folder both wedge. Each lane owns a workspace, not just a slot.
- **A run's folder is named for its process**, `tbexamples\<pid>`; a later run removes those of
  ended processes. A `--keep` run marks its folder with `.keep` from the start (`keepRunFolder`,
  `scripts/lib/tb-registry.mjs`) and the sweep leaves it for good. `sweep_attributes.mjs` sweeps
  `tbsweep\<pid>` the same way.
- **Batches are packed in process by impexp** (`packTree`, `scripts/lib/tb-project.mjs`), never
  by the compiler's `import`: [WIP.Harness.md](WIP.Harness.md#getting-at-the-twin-sources). A
  `resource=` fence staged under `Packages/` packs like any other.
- **Office examples leak one process per run.** Each `CreateObject` starts a *separate*
  `EXCEL.EXE`; `Quit` is not enough (it exits only once every COM reference is released); they
  sit on the user's real desktop, hidden only by `Visible = False`. DCOM does not reclaim them on
  a timer (the ping protocol is for remote references) and a job object is no answer (the server
  is not a descendant). `tbrun` harvests them with a before/after snapshot diff restricted to new,
  allowlisted, windowless processes; a concurrent run-mode batch must pass `--no-reap` and sweep
  once at the end.
- **`@($null).Count` is 1 in PowerShell**: count with the tool whose empty result is empty
  (`grep -c`).
- **The shell eats backslashes** in a regex passed through `node -e` from bash, producing a
  plausible table of single-letter "undeclared symbols". Write the script to a file.

## Rules from the survey passes

**Count diagnostics, then try the fix.** A guess from counting diagnostics is not a result:
"`[Me]` wants a fourth slot" (27 samples, TB5025) fixed only 5 with a bare `Class` wrapper,
because the wrapper has no `Caption` (`TB5027`).

### The Class row, and why it needs a base

`class` and `method` are `module` and `sub` with a `Class` container, inferred from signals that
are language rules: **`Me`** (TB5025: only in class modules), **a top-level `WithEvents` field**
(not legal in a standard module; TB5182, then TB5079 on every later use, so four diagnostics and
none names the cause; the whole WinNamedPipesLib reference is this shape), and **`Implements` /
`Inherits` at fence top level**. **Neither inference can regress a passing sample**: a fence with
either signal already fails, so the Class row can only change its diagnostic or fix it. A
file-slot fence brings its own container and is never reclassified.

**`inherits=` is what pays.** Of 46 class/method fences, 5 compile in a bare `Class`, 12 in one
that `Inherits Form` (`Me.Caption`, `Me.Controls`, `Me.Print` need the wrapper to *be* a form;
`inherits=PropertyPage` and `MDIForm` likewise). A generated `Class` carries
`[COMCreatable(False)]`: else `Public Sub New(ByVal Host As Host)` (tbIDE's `Host.md`) fails
`TB5135`, about the wrapper.

What the base cannot rescue:

- **A `Handles X.Y` clause binds to a field named `X` in the same class**: a generated
  `Class ... Inherits Form` has no field `Form`, so `Handles Form.Load` is TB5019 (it compiles
  in a generated Module). A sample using `Handles` and a form intrinsic needs a real designer
  form (designer JSON, TB5247).
- **A `WithEvents` handler has the same requirement**, which is why the browser stage sets
  declare `WebView` plainly.
- **`UserControl.PreKeyEvents = True` is `TB5096 ReadOnly binder`** against the stage's
  `UserControl` variable; the sample stays unmarked.

### What editing a page fixes

When the survey says no unmarked sample compiles, the gain comes from changing pages. In the
order to try them:

| move | what it is |
|---|---|
| **declare the local** | `Dim I As Long` in a VBA-derived loop; a reader would write it, the VBA original left it implicit |
| **`hidden` fence** | what a reader has *elsewhere* in their program |
| **stage entry** | a control instance |
| **put the statements in a `Sub`** | a fence mixing a `Type` or `Enum` with executable code is not a module a reader can paste |
| **`projname`** | when a page's fences really are one program |

Shown versus hidden: *would a reader need to see this?* **Shown**: whatever the reader writes,
or needs to know where an object comes from (an event handler's header, the `With` subject a
leading-dot line depends on, the `WithEvents` field a handler's name is built from, the
interface member implemented); where the page already shows a header, repeat it rather than
invent one. **Hidden**: what the reader brings from elsewhere (their helpers, what the form
designer declares, stand-ins for an external library's declarations, the class boilerplate
around the method the page is about).

Language rules:

- **`Dim x As New Foo(args)` is not valid twinBASIC**; use `Set x = New Foo(args)`
  (`twinBASIC-Additions.md`'s **Parameterised New** says so in a NOTE, and its class carries
  `[COMCreatable(False)]`).
- **The elision the VBA-derived pages use is `. . .`, spaced.** A classifier knowing only `...`
  proposes them as markable and they fail on "Expected a symbol following the dot operator".
- **A class cannot implement an interface member marked `[PreserveSig]`** (BUGS-TO-REPORT.md has
  the reproduction). Examples do not put the attribute on an implemented member, and both pages
  that describe it say why.
- **An Assert call needs both qualifiers**, `Assert.Exact.AreEqual`: `Assert.` is the package
  namespace and `Exact.` is there because each module carries `[MustBeQualified(True)]`;
  `Strict.IsTrue`, `Assert.IsTrue` and `IsTrue` alone are `TB5079` / `TB5027`. **When a sample
  is wrong across a whole package, check whether a sentence taught it**: prefixing the calls
  without rewriting that sentence leaves the prefixes reading as optional noise. All `Syntax:`
  lines carry the namespace too (a mixed convention cannot be checked by grep). The harness
  cannot say which way to fix such a page; that is a judgement about the reader.

### What cannot be marked

`inert` fences are not programs: skeletons with `<placeholder>` names, property-assignment
lines shown outside their `With`, continuation fences that deliberately reuse the previous
fence's variables, pseudo-code, external-library declarations and designer-only content (the
`inert=` values name the reasons). `--propose --json` writes a survey and `--report <file>`
groups it by diagnostic, section and unresolved name. A genuine fragment (`TB5182`) needs the
same page-by-page judgement (`VB/MDIForm/index.md` shows its menu table as four real handlers,
not pseudo-code).

## Open questions

- Where does compile time stop being flat in fence count? 120 per project is the default and
  275 worked; the knee is not measured.
- Which pages should carry `check_run`? A sample states its output in its own text (a trailing
  comment on a `Debug.Print` line, or the comment lines under `' Output:`); the comparison is
  only as useful as the pages that state a printed value.
