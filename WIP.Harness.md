# twinBASIC Documentation --- The Compiler Harness

How the twinBASIC compiler is reached without a person driving the IDE: getting
at the package sources, censusing what they contain, compiling a probe,
capturing what one prints, and testing an IDE add-in. [WIP.md](WIP.md) keeps the
invocations and the rules that protect the machine under
[Driving the twinBASIC compiler](WIP.md#driving-the-twinbasic-compiler); the rest
of the rules are under [Rules](#rules) below, and the rest of this file is why they
are what they are. The code's own header comments say how each module works; this
file says what they cannot.

Read it before changing `scripts/tbbuild.mjs`, `scripts/tbrun.mjs`,
`scripts/addin_test.mjs`, `scripts/census_attributes.mjs`, `scripts/ide_js.mjs`,
`scripts/ide-js/lib.mjs`, anything in `scripts/lib/` whose name starts `tb-` (and
`tb_windows.py`), anything under `test/addin/`, and before concluding anything about
twinBASIC syntax from a sweep of exported sources.

## Rules

WIP.md states the flags, the BETA 1007 floor, ports and slots, and ending an IDE by its pid. Beyond those:

- **An install older than BETA 1007 is never a fallback.** `findIde` passes it over, and one named by `--ide` or `TB_IDE` is refused with exit 2 before an IDE starts (`MIN_BUILD`, `unsupportedIde`); there is no switch to allow it, and the control for a probe is BETA 1007 itself. An unknown `--` flag is ignored without a word, and a second positional argument opens a modal box nobody can answer.
- **The flags stop the IDE writing its settings, and a hook stops it reading them** (`scripts/lib/tb-defaults.mjs`): every tool's IDE runs with the defaults and reports no crash. `attachIde` fails the run when the page did not run the hook; `userSettings: true`, passed by `try-help-addin` only, is the opt-out. **The hook also fixes, in the page, the IDE defects in `IDE_FIXES`**, each only where the build still has it; the lane that asserts such a defect passes `unfixed: [<slug>]`, and a retired entry's fix leaves `IDE_FIXES` with that lane's `unfixed`. Why, and what the flags leave for the tidy: [What a run leaves in the registry](#what-a-run-leaves-in-the-registry-and-putting-it-back) and [Default settings, whatever the user saved](#default-settings-whatever-the-user-saved).
- **`tbbuild`'s exit codes are in its `--help`.** `--json` returns one object, `--keep` leaves the IDE running. **`--build` and `--llvm` (which implies it) build the project after a clean compile**, because LLVM code generation runs in a build and a compile never asks for it. They first stage a copy with an explicit build path (`%TEMP%\tbbuild\<port>\`), so the given `.twinproj` is untouched. **A tool that uses the built file after `tbbuild` has ended passes `--out <dir>`**, a folder of its own: the slot goes back as `tbbuild` ends, and the next build given it empties its folder, or fails with EPERM while a program has the file loaded. A plain `--build` is the control for an `--llvm` run. `--llvm` refuses a Community or Personal licence.
- **It runs the IDE on a private Windows desktop**, so it cannot seize focus. Set `TBBUILD_SHOW=1` while working interactively and leave it unset for unattended runs: a wedged IDE nobody can see is expensive to diagnose.
- **`tbbuild` and `tbrun` start one IDE per project; `examples.bat` opens project after project in one IDE per lane** (`IdeSession`; `--fresh` starts one per project). Never switch projects with `root.loadProject` over CDP: it skips the close, and the tree keeps the old project. A project that put the IDE into Safe Mode is never opened again in that IDE. A failed switch, a harness fault (2) or a compile that never settled (3) ends the IDE by pid, and the next project starts cold ([One IDE per project, or one per lane](#one-ide-per-project-or-one-per-lane)). `shutdownIde` removes the slot's temp folder (`%TEMP%\tbbuild-tmp-<slot>`) and user-data folder (`%TEMP%\tbbuild-wv2-<slot>`) once the IDE has ended, and `launchIde` empties both again at the next launch in the slot; a kept IDE's stay until the next run.
- **`tbrun` takes an exported tree, not a `.twinproj`**, because it pins `project.buildPath` in its own staged copy, to know where the built file is. The probe is a module with a `[RunAfterBuild]` Sub, and must start with `Debug.Cls`. Its exit codes are in its `--help`. **Every phase's limit is in `test/harness.json`**, with an option and a `TB_<PHASE>` variable over it: [test/harness.md](test/harness.md).
- **A project's own unit tests: `tbrun --tests`.** It builds nothing: it runs each `[TestCase]` Sub of each `[TestFixture]` Module in the compiler's test mode, the debugger's `evaluate` request with `isTest`, which the IDE itself never sends, and prints `PASS` or `FAIL` for each. A failed assertion, an unhandled error and an access violation each end only their case. A defect that is a diagnostic is a compile case instead, a line ending `' CASE <Name>: <codes | error | none>`. A follow-up issue's regression tests are written this way: [Running a project's test cases](#running-a-projects-test-cases).
- **Measuring LLVM: `tbrun --llvm`** (or `--compiler-options "<s>"`) compiles the whole probe with LLVM, by setting `compiler.debugOptions` (what a `[RunAfterBuild]` run is compiled with; `compiler.buildOptions` alone does not reach it) and `compiler.buildOptions` (the exe). It refuses a Community or Personal licence. `--exe` also runs the built exe on a private desktop; the exe runs `Sub Main` and prints with `TbRun.Out`, a module `tbrun` adds, because `Debug.Print` writes nothing in an exe ([Measuring LLVM](#measuring-llvm)).
- **A census is evidence, not applicability.** The corpus not using an attribute somewhere does not mean the compiler refuses it there, and the reverse also holds. Only a probe settles that.
- **The sweep is the probe for a whole attribute.** Before writing or changing an attribute's `Applicable to:` line, run `sweep_attributes.mjs --names <Name>` (a minute or a few; the once-per-project ones, `RunAfterBuild` and `RunBeforeStartupObject`, take several); it tries every declaration site, not only the ones already claimed. A clean build there means the compiler accepts the attribute, not that it does anything, and an Enum member cannot be tested at all (see [Sweeping every attribute at every site](#sweeping-every-attribute-at-every-site)).

### Testing an IDE add-in, and the IDE itself

**Testing an IDE add-in** is `addin-test.bat` (`--only <lane>` for one lane), the plan it
serves is [WIP.HelpAddin.md](WIP.HelpAddin.md), and how it works is
[The add-in test runner](#the-add-in-test-runner).

- **Name in `lanes.mjs` every application an add-in under test passes to `SaveSetting`**, or its settings stay changed after the run: `SaveSetting` writes the key the user's own copy of the add-in reads.

**Testing the IDE itself** (the debugger, Export Project, the Packages dialog) is
`ide-test.bat`, the same runner (`scripts/lib/lane-runner.mjs`) over `test/ide/lanes.mjs`,
under the same rules. Its work folders are under one named for the runner's process, so runs
of either runner at once share nothing. Its scenario files import `scenario` from
`test/addin/scenario.mjs`.

**Fixing the IDE itself** with `scripts/ide_js.mjs` (the rules that bind every session are in [WIP.md](WIP.md#driving-the-twinbasic-compiler)):

- **A fix is `bugs/<slug>/fix.js`**, whole units in the map's names, beside the entry's reproducer. Name in the map every local the fix shows, so the fix shape reads as code.
- **Run `shape` before patching any build but the fix's own.** Every difference between the fix's unit and the build's becomes an edit, so a unit the later build changed would have that change taken out; `shape`'s diff is exactly what the patch changes.

**Trying the help add-in by hand** is `try-help-addin.bat` (`scripts/try_help_addin.mjs`):
one IDE set up as a lane is (`Lane` from `scripts/lib/tb-lane.mjs`), on the user's desktop,
opened on `test/addin/helphost` with `docs/_site` served to the pane.
It waits for the IDE to close, then puts the registry and `tbDocsHelp` back. The lanes stay
on the private desktop by default (owner); only this tool shows its IDE, and only
the one it opens the project in: the IDE that builds the add-in stays on a private desktop.

### The wrappers

- `addin-test.bat` — every lane in `test/addin/lanes.mjs`, the help add-in's twice (`help` serves the built `docs/_site` on localhost to the add-in's pane; `help-offline` builds the add-in with a help archive of `docs/_site-offline`, and the pane's pages come from the add-in's own server). So run `build.bat` first. Outside every gate and CI, as `examples.bat` is. Exit 0 every lane passed and the registry is as it was found, 1 a lane failed, 2 the harness failed, 3 the registry or a work folder was not put back.
- `ide-test.bat` --- every lane in `test/ide/lanes.mjs`; the same exit codes and standing.
- `try-help-addin.bat` --- needs `build.bat` first. Exit 0 closed and put back, 1 the add-in or the project did not compile, 2 the tool could not run, 3 not put back.
- `node scripts/ide_js.mjs <command>` ([Tools-Defects](docs/Documentation/Tools-Defects.md#ide_jsmjs); its commands are in its `--help`). `keymap` writes the sections of `docs/IDE/Reference/Keyboard-Shortcuts.md` from the build, each description from `scripts/ide-js/command-text.json` (`--check` fails for a command with no entry there). It reads files and starts nothing. No wrapper, outside every gate and CI, since it needs an install; its tests are `test/ide-js.test.mjs`, in `test.bat`. What to run on it after a new BETA is in [WIP.NewBeta.md](WIP.NewBeta.md).

## Getting at the `.twin` sources

[scripts/impexp.mjs](scripts/impexp.mjs) unpacks any `.twinproj` an install ships without
opening the IDE (`node scripts/impexp.mjs export <some>.twinproj <out-dir>`): the packages under `packages/` and the sample and template
projects under `projects/`. The compiler accepts all of this code, which makes it the strongest
available evidence for what is legal syntax. Samples matter as much as packages: several
constructs appear in exactly one sample.

The tooling unpacks and packs in process, through `unpackProject` and `packTree` in
[scripts/lib/tb-project.mjs](scripts/lib/tb-project.mjs), which call impexp's
`exportProject` and `importProject`.

**Linked files** (flag `0x08`, `FLAGS.Linked`; the entry's content is the stored path, with a
leading backslash for one relative to the folder holding the `.twinproj`) round-trip through a
sidecar, decided with the owner (option B): `export` writes each linked file's text in its place
and lists the links in `.links` at the top of the tree (`<path in project>` TAB `<stored path>`
CRLF, in tree order); `import` turns each listed file back into a link and does not pack
`.links`. The linked file on disk is the authoritative copy, since it is what the IDE reads:
`import` refuses (exit 5) when the tree's copy differs from it, line endings aside, and both
verbs refuse (exit 4) a link they cannot read, so an edit made only to the tree is never lost
in silence. A relative link resolves against the project file being read or written, so
**`packTree` passes `{ embedLinks: true }`**, which ignores `.links` and packs the tree's copies
as ordinary files: a staged copy lives in another folder, where the links would name nothing.
`unpackProject` keeps `.links`, and refuses a project whose linked file is missing. `packFiles`
refuses a `.links`; the twinBASIC edition's `PackTree` (tblaunch's) packs it as a plain file.
All three editions do this, and `check_impexp_parity.mjs` compares a linked project.

Only `bug_repro`'s `cli` mode, which runs a reproducer's
own command line, and `test/ide/export.test.mjs` run the executable's `import` or `export`.
The tooling does not, because:

- `import` exits 999 and writes nothing on a tree whose top-level `Packages` folder holds a
  folder, which is any project that embeds a package (twinbasic/twinbasic#841).
- Both verbs exit 0 after every failure they report, and only a last line of `... DONE` says
  one worked. impexp throws instead.
- Neither verb writes a path of 260 characters or more (the path-limit entry in
  [BUGS-TO-REPORT.md](BUGS-TO-REPORT.md)). impexp does.
- `import` packs a folder's files in reverse alphabetical order, and impexp in alphabetical
  order. The order can decide what compiles (the `static-ctor-args` entry in
  [BUGS-TO-REPORT.md](BUGS-TO-REPORT.md)), so a tree packed by the two can compile
  differently.

Anything that runs the executable follows two rules. **Use backslashes.** A folder named with forward slashes fails with
`output folder does not exist and could not be created` whether it exists or not, creates
nothing, and still exits 0. The project path must be a full one, because `export`
prefixes it with `\\?\`. And **redirect stdin** when looping (`</dev/null`), or the
executable consumes the loop's input and the second iteration never runs.

**Export settles what the pages cannot.** Every form code-behind in the shipped samples is a
`Class` with designer attributes (`[FormDesignerId(...)]`, `[PredeclaredId]`), so a page that
wraps its samples in one is right and a bare-handler page shows an excerpt. `Form_Load` is what
the samples use; `UserForm_Initialize` appears in none.

## Censusing every attribute at once

[scripts/census_attributes.mjs](scripts/census_attributes.mjs) exports every package of the
current install (cached by build number) and reports, per attribute, **which enclosing
construct and which kind of declaration it decorates** (`--help` for its options). Some
documented attributes are used by no package: the census offers no evidence for their
`Applicable to:` lines, and a probe is the only check. The census unpacks with impexp, which
throws on a failure, so a package that fails is removed from the cache and left out, never
scanned half-exported.

**A census and the compiler disagree in both directions.** The corpus has no `[Hidden]` on a
whole `Class`, yet the compiler accepts one; it has plenty on Class and Interface *members*,
and the compiler refuses the same attribute on the `Interface` lines inside a `CoClass`
(TB5155). `gen_attribute_probes.mjs` records the converse trap under
`[RedirectToStaticImplementation]`: a census grouped by *declaration keyword* said "a
Property Get, a Function and a Sub", and the probe returned TB5155 because every use is
inside an Interface. Group by enclosing construct.

**How a sweep of this corpus gets a wrong answer**, each a comment in
`scripts/lib/census-scan.mjs` or the file that meets it:

- A **line matcher misses attribute lines that continue** (`[Description("..." & vbCrLf & _`
  closes several lines later). The miss is silent, so the count still looks plausible.
- An attribute list is **comma-separated** (`[DispId(126), Hidden]`), and **argument text has to
  go before the comma split**, or a comma in a `Description` string becomes an attribute.
- An **escaped identifier is spelled like an attribute**: `[_HiddenModule].Foo`, `[_MAX] = 0`.
  The tail after the `]` separates them: an attribute is followed by a declaration, an escaped
  identifier by `.`, `=` or `(`. **A bracket group alone on its line in an Enum body is always a
  member, whatever is inside the brackets** (BETA 1010): `[Hidden]` is the member `Hidden`, and
  `[Description("x")]` a member of that name. Code after the group (`[Hidden] Red = 5`) is
  refused, TB5182 at `Red`. So the census records no attribute for such a group
  (`scripts/lib/census-scan.mjs`, probes in `check_twin_parsers.mjs`).
- **A comment can sit anywhere**: inline before a declaration, trailing after a `]`, a whole `'`
  line *between* two attribute groups, or a `#If` between an attribute and what it decorates.
- **The block stack is where silent misattribution lives.** A UDT field called `Type As Long`
  reads as an opener that never closes. `Module [_HiddenModule]` names its block with an escaped
  identifier, so a bare-identifier pattern misses the open and its `End Module` pops somebody
  else's block. `NotDispatchable` is a modifier, and a modifier the list does not know has the
  same effect. An `Interface X` line inside a `CoClass` is a **member reference with no body**;
  pushed as a block it eats the `End CoClass` after it.
- **Do not assume a row is impossible.** `Type / DeclareWide` looks like a stack fault and is a
  real construct (`CustomControls.twin`'s `Type SerializeInfo`).

Anything the census cannot resolve is **reported, never bucketed**: a census that hides its
own confusion publishes a wrong number with nothing to notice it by. The bar is an
unresolved count of **0**; a non-zero count is a scanner bug, not a corpus oddity.

## Sweeping every attribute at every site

A census says where the packages *use* an attribute, and `gen_attribute_probes.mjs` probes
only the targets `Attributes.md` already claims, so an entry that is too short stays too
short. [scripts/sweep_attributes.mjs](scripts/sweep_attributes.mjs) asks every question ---
every name (the page's, the compiler's token table's, `--names`) at each declaration site in
[scripts/lib/attribute-sites.mjs](scripts/lib/attribute-sites.mjs), in each argument shape ---
and lays the answers against the page. Its reader-facing description is
[Tools and Scripts](docs/Documentation/Tools-Samples.md#sweep-attributes). The whole matrix is
cheap (minutes on four lanes), so nothing needs sampling; an attribute the compiler allows once
per project (`[RunAfterBuild]`, `[RunBeforeStartupObject]`) goes in one probe per batch, so a
run of one of them takes about a hundred builds.

**The token table is a string of candidates.** The compiler binary has one long run of
pipe-separated identifiers (`On|Off|Explicit` ... `DllExport|ComExport` ...), mixing keywords,
attributes and object members (`Debug`, `Circle`, `PSet`), so a name in it is only a candidate;
it is called an attribute only if some site accepts it.

**What the sweep has to get right, each of which gives a wrong report when missed:**

- **`parseCli` camel-cases its keys.** `values["dry-run"]` is `undefined`, so `--dry-run` is
  ignored and a "dry run" becomes a full sweep. Read `values.dryRun`; run a new tool that takes
  a hyphenated option once with each of them before trusting it.
- **A control must be refused for a site to mean anything.** An unknown name is built at every
  site, and a site whose control *compiles* is voided. An Enum body accepts any own-line
  `[...]` because the line is a member, not an attribute, and nothing accepted there is
  evidence. Inline, `[Name] X = 1`, the compiler refuses every attribute (TB5182), `[Hidden]`
  included, though the page documents it on an Enum member. An Enum member target is therefore
  reported as one the sweep cannot test. A local variable is different: an own-line `[Name]` in
  a Sub is a *call* statement, so that variant is dropped and only the inline one is kept.
- **A probe that draws what the control draws is a refusal, whatever the code.** The signature
  compared has the attribute's name (whole word, any case) and the probe's own generated names
  (`S000062`, `S000062_U`) taken out, or the control's message never equals the probe's.
- **What a canary must draw is fixed in the script.** Reading it from the preflight lets a
  build that contains the very masking the canaries exist to catch calibrate the check to it.
  The tool builds the canaries alone first and stops unless they draw what is recorded.
- **Batch by shuffle, and one probe per singleton.** `[RunAfterBuild]` is once per project
  (TB5114), read as acceptance if a second reaches the same batch, and `[PopulateFrom]` fills
  an enum with the same two members every time, and enum members are project-global. Member
  names are unique per probe (`Probe` becomes `S000062_m`) for the same reason.
- **A form nobody built cannot be refused.** A cell whose other forms were refused and whose
  one form able to pass never compiled is inconclusive, not refused, and the same holds for a
  run cut short.
- **A crash in a batch is isolated** by halving down to one probe beside the canaries.

**Read the report's "accepted at most sites" section before believing an acceptance.**
`[Description]`, `[Hidden]` and `[Restricted]` are taken at most sites: either they apply nearly
everywhere or the compiler tolerates what it does not check. The sweep cannot say which, and
neither can a clean build, which is why *accepted but not documented* is a list to read and not
a list to copy into the page.

### The accepted sites already judged

Every *accepted but not documented* site of the BETA 1005 sweep was judged by asking what the
attribute does there against a control without it: the type library of an ActiveX DLL built
with `project.dllRegisterAfterBuild: false` and dumped with TLI (`C:\Windows\SysWOW64\cscript.exe`
and `TLI.TypeLibInfoFromFile`, since `tlbinf32.dll` is 32-bit), diagnostics from `tbbuild`, and
output from `tbrun` and `tbrun --exe`. Where it did something, the page names the site. **The
sites below were accepted and did nothing, or nothing anyone could see, so the page leaves them
out; a later sweep that lists them again is not news.** Read a new sweep's list against this
one and judge only what is not here.

- **Nothing reaches a type library from** a Module or its members, a CoClass (even with
  `[CoClassId]` or `[COMCreatable]`), a generic or Private class, a Friend or Private member,
  `Class_Initialize`, a WithEvents variable, an Enum, a Type, a Type field or a parameter. So a
  type-library attribute there is accepted to no effect: `Restricted`, `Hidden` and
  `Description` at those sites (the Module-member `Hidden` sites stay on the page, from the
  packages' use, for IntelliSense), `DispId` on a Friend Sub, `COMExtensible`, `ComImport`
  and `InterfaceId` on a generic or Private class.
- **On an Interface:** `ClassId`, `COMCreatable`, `CustomControl`, `EventInterfaceId`,
  `EventsUseDispInterface`, `WindowsControl`, `SetDllDirectory`, `Debuggable`, and the three
  run-time checks (they do not reach an implementing class). `AppObject` and `PredeclaredId`
  there make the interface's bare name resolve, with no object behind it, and `PredeclaredId`
  on a CoClass does the same given a `[Default]` interface line (TB5044 without): left off as
  meaningless.
- **On a Class:** `ComImport`, `OleAutomation` (a class's interfaces are dual), and
  `SetDllDirectory`, which shows nothing even at its documented sites.
- **On an Event:** `AllowUnpopulatedVtableEntry`, `BindOnlyIfNoArguments`,
  `BindOnlyIfStringSuffix`, `CompilerOptions`, `Debuggable`, `DebugOnly`, `Enumerator`,
  `IgnoreWarnings`, `EnforceErrors`, `EnforceWarnings`, the run-time checks, `TypeHint`,
  `Unimplemented`. `DefaultMember` on an Event gives it DISPID 0 in the event interface,
  which no client uses: left off.
- **On a Declare:** the run-time checks, `IgnoreWarnings`, `EnforceErrors`,
  `EnforceWarnings`, `Debuggable`, `BindOnlyIfStringSuffix`, `SimplerByVals`, `IdeButton`,
  `TestCase`, `ConstantFoldable` on a Declare Sub. `ConstantFoldable` on a Declare Function
  crashes the build (the page's WARNING).
- **On a Const:** `BindOnlyIfNoArguments`, `Unimplemented`. **On a module, Private or
  WithEvents variable:** `Unimplemented`. **On a public class variable:** `NonBrowsable`
  sets no type library flag, though it stays on the page from the packages' use.
- **On a procedure:** `DLLStackCheck` (the exe is the same size), `ConstantFoldable` on a Sub
  or a generic Function, `RunAfterBuild` on a generic Sub (never runs: the page's WARNING),
  `RunBeforeStartupObject` on a generic Sub (fails the build on BETA 1010: NOTE), `TypeHint` on a Sub
  (its argument is not even checked; on a Function or a Property Get it is, and its effect
  there is IntelliSense, which no tool here reads), `TestCase` anywhere but a Sub of a
  `[TestFixture]` Module (`tbrun --tests` never asks the compiler about it).
- **On a Delegate:** `SimplerByVals`.
- `BindOnlyIfStringSuffix` showed no effect at its documented site either, and
  `ConstantFoldableNumericsOnly` folded a call with a String argument: both are on the page
  without a claim the probes could make.

**An `Applicable to:` line is read by `parseTargets`** (`scripts/lib/attributes-doc.mjs`),
one target per phrase between commas and `and`s, from a short list of phrasings. Before
committing a changed line, read it back: `targetsOf` from `scripts/lib/attribute-sweep.mjs`
over `parseAttributes` of the page. The phrasings that misread: a leading article before
a word the rules anchor (`a Const` reads as nothing, `Const` as a module Const), a place
named in a later phrase (`procedure, variable in a Class` turns the bare `procedure` into
one in a Module), and `variables and procedures in a Class` anywhere in a line, which
returns those two targets and drops the rest. Pin each new line in `check_attribute_sweep.mjs`'s
`LINES`.

## Compiling a twinBASIC project without the IDE in front of you

[scripts/tbbuild.mjs](scripts/tbbuild.mjs) compiles a project unattended, for a question no
shipped source answers. It looks for the IDE on `%USERPROFILE%/Desktop`, where the IDE's zip
says to unpack it; an install kept anywhere else needs `--ide` or `TB_IDE`. Exit codes: 0
clean, 1 the project has errors, 2 the harness failed or the project file cannot be read, 3 the
compile never settled, 4 the project crashes the compiler. `--show` and `--hide` override
`TBBUILD_SHOW` for one run.

**A project file the IDE cannot read is refused before an IDE starts**: `tbbuild` reads the
container with impexp's reader (`checkProject`, `scripts/lib/tb-project.mjs`) and exits 2
naming the fault. Otherwise the IDE answers an empty, truncated or corrupt file with a message
box nobody can see on the private desktop, the status bar never settles, and a wait that ends
at its deadline reads as a compile with no diagnostics, because `waitForCompile` does not report
that it ran out of time. Only the container is checked; making `waitForCompile` say that it ran
out of time would cover every such wedge, and is not done.

**How it works:** the IDE's user interface is a WebView2 page, WebView2 honours
`WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS`, so the IDE starts with a Chrome DevTools port and is
driven over CDP. The diagnostics come from the IDE's own *copy compilation error report*
walk, minus the clipboard write. The CDP client is
[scripts/lib/tb-cdp.mjs](scripts/lib/tb-cdp.mjs) --- raw rather than puppeteer, because a
pending `alert()` blocks the renderer and puppeteer's `connect()` handshake talks to the
renderer, so it hangs on exactly the state that needs recovering.

**How the wait for the compile ends.** Nothing in the IDE's window says that a compile has
finished. The harness watches the window (the compiler's status, the four counters, the
Problems panel) and the page's own traffic through CDP, and stops once the traffic shows the
compile has ended and the window agrees: the same four counts, and a row in the panel for each.
Three rules keep that from ending a wait too soon:

- a compile that had already ended when the wait began does not count;
- a compile is believed only once it has been the latest for 300 ms, because every keystroke
  starts a compile of its own;
- a compile from before the compiler restarted (a crash, a change of target, the restart
  button) never counts.

A project whose traffic never shows a compile ending (the reproducer `interface-extends-itself`
is one), and a page that a dialog has blocked, fall back to waiting for the window to read
OPERATIONAL and stand still for five seconds.

**The mechanics are one library, [scripts/lib/tb-ide.mjs](scripts/lib/tb-ide.mjs)**: starting
the IDE, attaching, waiting for the compile, reading the diagnostics and the DEBUG CONSOLE,
clicking, building, and ending the process tree. `tbbuild` and `tbrun` are command lines
around it, and the add-in test runner is built on it.

**A build is also a function, `compileProject` in [scripts/lib/tb-build.mjs](scripts/lib/tb-build.mjs)**,
which is `tbbuild` without its command line and returns `{code, message, rows, counts,
dialogs, crashFiles, ...}`. `check_examples` and `sweep_attributes` call it rather than start
`tbbuild` as a subprocess, because a harness failure and a compile error would both arrive as
an exit code. Running in one process gives these rules:

- **The function never tidies the registry and never exits.** The caller owns both; a tool that
  builds many projects calls `startTidy` once, and `tbbuild` does it for its one.
- **It ends its IDE with `shutdownIdeAsync`.** `shutdownIde`'s `taskkill` and its wait hold the
  event loop still (up to five seconds), which with four lanes lets the others' CDP timers run
  out with their answers unread in a socket. The sync version stays for the paths that end in
  `process.exit()`.
- **An uncaught exception ends every lane's work, not one child's.** `exitOnCrash(cleanup)` runs
  a cleanup first (`sweep_attributes` writes the report of what it had learned: `salvage`), and
  `tb-cdp` drops a frame that is not JSON instead of throwing from an event callback.
- **The name.** tb-ide exports a `buildProject(c)` that builds an exe through an open
  connection; `compileProject` is the compile-only function.
- **Resolve a relative project path before comparing it.** The IDE echoes the resolved path
  back, and the wait loop compares that echo with the argument; with the argument as typed,
  `tbbuild clean.twinproj` waits out its whole timeout and exits 3.
- **`tbrun` calls the library directly and never runs `tbbuild` as a child**, which without
  `--ide` passed on could find a different install from the one `tbrun` packed with.

**Do not use `--buildAndExit32` instead.** `parseCommandLine()` reads it (and refuses
Personal Edition by name), but **it writes nothing to stdout or stderr**, exits 0 with the
`.exe` written when the error is in code nothing calls, and for an error the build reaches ---
an unknown procedure or type, an undeclared variable, no `Sub Main` --- never exits: it sits on
a "Please wait…" dialog at 100% (the BUGS-TO-REPORT entry on `--buildAndExit32`).

**Why a private desktop.** The IDE calls `HostForceFocus()` from its own `window.onload`, so
no window style keeps it from seizing the keyboard, `start /min` included. A process on
another desktop has no foreground to take, and the compile does not care whether anything is
on screen.

The desktop is the one piece of the harness that cannot be JavaScript: it is `CreateDesktop`
plus `CreateProcess` with `STARTUPINFO.lpDesktop`, and the job object calls ([The IDE runs
inside a job](#the-ide-runs-inside-a-job)), and Node has no FFI without a native addon.
[scripts/lib/tb_windows.py](scripts/lib/tb_windows.py) holds those calls through Python's
`ctypes` and its standard library alone (owner, 2026-12-15: rather Python than PowerShell with a
C# helper compiled at each start). `tb-ide.mjs` runs `tb_windows.py launch <JSON>`, one process
for each program: the program's job is its handle's, and `tbbroker` is given its pid to hold the
slot for, so the two end together. The JSON is what `launchOnDesktop` was given (its header says
which fields); `dialogs: "close"` presses OK on any `#32770` box of the program, which `bug_repro`'s
`cli` mode uses for a compiler that opens a modal box on a damaged project.

**Python is asked for its own path once** (`pythonExe`), and that program is what runs: `python` on
the `PATH` can be a stub that starts the real one and waits for it, and ending the stub would then
not be ending the launcher. `$PYTHON` names another. A launch that fails prints no pid, and its
cause as one line on stderr, which `launchIde` reports.

Rules about the harness, each a comment in the file:

- **Pass the project on the IDE's command line, and spawn with an argv array.**
  `parseCommandLine()` splits the raw command line on `" "` and pushes every token, so a
  *trailing space* becomes an empty second file argument and the IDE refuses the launch with
  `Bad command line syntax.` PowerShell's `Start-Process` appends exactly that space;
  `spawn(exe, [path])` does not. Loading through `root.loadProject` afterwards also works, but
  flashes the splash and the New/Open Project dialog on screen.
- **Read every severity out of the problems panel, not the IDE's error-report helper.** The
  helper filters to errors only and the panel hides hints and info by default, so `rows` would
  hold only errors while the status-bar counters hold all four, and the invariant below is
  **unsatisfiable on any project with a warning**. The walk therefore clears the four group
  flags, reads severity, line and character straight off each node's data, and restores the
  flags, all inside one synchronous evaluate. **Read the panel's backing data, not the view the
  IDE renders for a human.**
- **Read the counters and the diagnostic rows in one `Runtime.evaluate`.** Read as two calls
  they race: the compile can finish between them. The harness refuses a sample where the two
  disagree rather than reporting either number.
- **Files of one base name are listed in the order of their full names** (`orderSameNamedFiles`
  in `scripts/lib/tb-ide.mjs`, so `tbrun` and `tbbuild` alike). The panel lists files by base
  name and puts a file whose name it already holds before the other (WinReg embeds WinDevLib
  twice), in the order their diagnostics reached the IDE; tblaunch, a client of the compiler's
  own sockets, receives them the other way round, so both tools break that tie by the full
  name (owner, 2026-11-14; tblaunch's contract 20). Every other row keeps the panel's order.
- **Watch for the compiler going down, in the DEBUG CONSOLE and not in the status bar.**
  twinBASIC runs the compiler in the same process as user code, so a probe can crash it, and
  the IDE then restarts it three times before giving up. The whole crash-restart cycle takes
  about 1.3 s against a 1 Hz sample, and after the third restart the IDE leaves the status at
  OPERATIONAL with the counters at zero --- byte-identical to a clean build. The console is the
  record that sampling cannot miss, because nothing removes an entry from it: `NATIVE
  EXCEPTION` and `restarting from MEMORY`, three times over, with a thread dump naming the file
  being parsed from the second crash on; that file is what the exit-4 message reports.
- **Poll for the crashed file's name; the first crash never carries it.** Only a compiler in
  TRACE-MODE writes the thread dump that names the file, and the IDE switches that on in
  answer to the first `NATIVE EXCEPTION`, so the restarted compiler's crash is the first to
  name one. `awaitCrashName` polls every 250 ms for up to 5 s (a single re-read misses the name
  about a third of the time); the add-in lanes' `closeProject` uses it too.
- **Kill the process tree, forcibly.** An IDE showing a modal ignores a normal close, and the
  launcher is not the process holding the compiler, so `taskkill /T /F`. A tree kill still
  misses a process started while it runs; the job the IDE runs in catches that ([The IDE runs
  inside a job](#the-ide-runs-inside-a-job)).
- **Give each probe project its own `project.id`.** Two sharing one confuses the IDE's
  recents list.
- **Adopt the IDE's pid; do not assume it is the child.** Launched through the desktop
  helper the IDE is not a descendant of anything the harness spawned, so the helper reports
  the pid on stdout and the harness kills that.

### Why it drives the WebView rather than the compiler directly

The compiler has websockets, and a harness could talk to them without the browser. **It can
be done, and the harness does not do it yet.** The compiler chooses its own address and key and
tells the process that started it, so a program that starts a compiler itself can connect to it
(`--compiler=` need not name a real window). What stands in the way is the work the page does
over those connections: it loads the project, gives the compiler every package it needs,
answers what the compiler asks, and works out when a compile has finished, in a protocol that is
the IDE's own and may change with any beta, while the IDE always speaks its own build's. So the
harness drives the IDE. Watching the page's traffic is another matter: CDP shows it with no key,
and the wait for a compile ends on it.

### One IDE per project, or one per lane

A tool that builds one project gains nothing from keeping its IDE. For one that builds a
hundred, the IDE's start is most of what it pays: **6 to 8 seconds per project, flat in project
size.** Time it before quoting it.

**The switch is the page's own File > Open Project** (`IdeSession`,
[scripts/lib/tb-session.mjs](scripts/lib/tb-session.mjs), whose header says how and what it
undoes before each switch). Rules it rests on:

- **`root.loadProject` called over CDP is not a switch** (BETA 1010, the shipped IDE and
  tblaunch alike): it skips `closeProjectSafely`, so it sends a second LoadProject on the
  compiler connection that still holds the old project; the page loads the new project's saved
  state, but the tree keeps the old project and shows no dialog. The page also holds about 90
  `debugger;` statements: a CDP client with the Debugger domain enabled stops at them, which
  looks like a hang.
- **Safe Mode** (the build box reads `nocompile` after a compiler crash loop) is kept by the
  page's `loadProject`, so every later project would read as a crash. The remedy (owner): close
  the project, set the box to win32 with no project open, then open the next. A project that
  put the IDE into Safe Mode crashes back into it when opened again, so it never is; a bisect
  half is another project and goes to the same IDE.
- **TRACE-MODE** stays on for the session after any native exception, so a later crash prints a
  thread dump where a fresh IDE prints two `[IDE] auto-activated TRACE-MODE` lines; the session
  sets `g_TraceMode` back to false.
- **File > Close Project** (`tbProject_Close`) sends the compiler nothing and ends it with
  `taskkill`. The harness's own page state is reset by `keepClears` (a new record per call) and
  by `compileProject` reading the page's dialogs from a mark taken after the switch.

**When the session gives its IDE up.** A switch that fails (the page does not answer, the IDE
has ended, `openProject()` did not ask for a path), a harness fault (2) and a compile that never
settled (3) end the IDE by its pid, and the next project starts cold. A project opened by a
switch that ended in a harness fault, or that the IDE never reported open, is built again in a
new IDE before its result counts. A compile that met its limit after the project opened is not:
WinReg's batches meet it in a fresh IDE as well. A compiler crash (4) is recovered in place: the
project is closed at once, so that its compiler stops restarting.

**Runs at once do not collide**, because each has its slot (a private desktop, and the number
its WebView2 user-data folder, temp folder and work folder are named by) and a DevTools port
Windows picks. A fixed port would collide: Windows hands out ports from 1024 up, so a
compiler's or a browser's socket can sit on one.

**A port given with `--port` that another IDE holds is refused.** The harness attaches to
whatever page answers on its port, so an IDE already there would be the one read and
operated. `launchIde` binds a given port for a moment first, and gives up after ten seconds
with a message saying which port and why. A port Windows picks needs none of that.

### Capturing what a probe prints, not just whether it compiles

[scripts/tbrun.mjs](scripts/tbrun.mjs) answers *what does this print*. It stages a copy of an
exported tree ([scripts/lib/tb-project.mjs](scripts/lib/tb-project.mjs), which the add-in
harness shares), pins the build path in it, packs it, compiles it as `tbbuild` does, clicks
Build, then reads the DEBUG CONSOLE back over CDP; the IDE runs the probe's `[RunAfterBuild]`
Sub once the exe is linked. Reader-facing documentation is the [`tbrun.mjs` entry in
Tools-Compiler.md](docs/Documentation/Tools-Compiler.md#tbrun). The default
`${SourcePath}\Build\...` path opens no dialog, and the compiler makes `Build\` itself.

Rules it follows:

- **`element.click()` on `#buildIcon` does nothing.** It is a plain DIV behind the IDE's own
  pointer handling and needs real `Input.dispatchMouseEvent` presses at its centre.
- **Build is pressed through `pressBuild` (`tb-ide.mjs`), which waits up to 60 s for the page
  globals `licenceIsSet` to be true and `lockUICount` to be 0.** `tbBuild_Start` waits only
  about five seconds for the compiler to answer the licence key's validation (reset on every
  compiler connection), and then builds nothing ("[BUILD] failed due to licence error").
  `#appOverlay`, a transparent element over the page, is shown while `lockUICount` is above
  zero (every modal and progress dialog, an open menu), and a press under it fails. A licence
  still unset after the wait throws; an overlay still up is left to `click`, which names it.
- **A click that fails saves a picture of the page** (`pagePicture` in `tb-click.mjs`, CDP
  `Page.captureScreenshot`, which works on the private desktop) under `%TEMP%\tb-click\`, and
  its error names the file.
- **Read the console's backing array, not the pane.** The DEBUG CONSOLE is a
  `createListView()`, which keeps only the rows that fit in the DOM, so scraping its
  `innerText` returns the *tail* of a long probe and looks exactly like a complete capture.
  `debugConsoleContent.dataNodes` is the whole log (nothing removes an entry but `Debug.Cls`),
  and the walk `tbrun` does over it is the IDE's own *Copy All* minus the clipboard write; the
  timestamp comes off in the same step (`--raw` is a different slice). Do not "fix" the
  truncation by turning *Show Timestamps* off: it only sets a CSS variable, and the row budget
  does not move (see [WIP.ExamplesBuild.md](WIP.ExamplesBuild.md)).
- **A probe must start with `Debug.Cls`.** The IDE logs its own build to the same console
  and the linker writes there *after* the build, so without a clear you capture your output
  interleaved with `[LINKER]` lines. The script warns rather than guessing which lines are
  yours.
- **A failed build is not output.** A build that fails after a clean compile never runs the
  probe: `tbrun` exits 2 on any line `buildProject`'s `BUILD_FAILED` matches (`[BUILD] failed`,
  `[LINKER] FAILED`, `[BUILD] ERROR`, `[LINKER] compilation (codegen) error`). The codegen case
  builds with `[LINKER] SUCCESS` (a `[RunAfterBuild]` Sub that shifts a `Single`, in
  BUGS-TO-REPORT.md), and nothing in the Sub runs.
- **A callee's code-generation failure is erased by the probe's own `Debug.Cls`.** The codegen
  line naming a failing procedure the probe calls comes before the probe's first statement, and
  the `Debug.Cls` erases it. So `tbrun` wraps the page's global `clearDebugConsole()` before it
  presses Build and keeps what each clear erases (`keepClears` in `tb-ide-console.mjs`); a
  `BUILD_FAILED` line in that record after the last `[BUILD] Executing` line exits 2, naming
  the line and printing the partial output. `main.js` calls that function by name from the
  compiler's `event_clearDebugConsole` (`Debug.Cls`), the pane's Clear command and closing the
  project; no other path that empties the console is known. The IDE does not clear the console
  when a build starts, and the record of a second `Debug.Cls` begins with an empty line.
- **`tbrun` exits 4 when the compiler crashed**, as `tbbuild` does: a crash and a failed build
  after a clean compile have different remedies, and `check_examples` isolates a sample on
  `tbbuild`'s 4. It exits 3 for no output at all, and 2 for a compile that never settled
  (`tbbuild`'s 3).
- **`tbrun` exits 5 when the probe ended before it returned.** The quiet period cannot see it:
  `Err.Raise` with no handler in a `+llvm` procedure, `End` and an unhandled error in plain code
  end the run with nothing in the console. `lib/tb-probe.mjs`'s `wrapProbe` moves the attribute,
  blanked to spaces so diagnostics keep their positions, to a Sub appended to the same module
  (so a Private probe Sub can still be called) that prints a sentinel after the call. A probe
  that leaves a form loaded returns too: the IDE then prints `[DEBUGGER] Waiting for remaining
  forms to close...` after the sentinel, which `sentinelIndex` allows. `check_twin_parsers` has
  fixtures for both.
- **An unhandled error in plain code stops the run at the IDE's error panel**, which waits
  for a person, so `captureRun` ends the wait once the panel is open and `tbrun` names the
  error (exit 5). The page holds the panel's text in `activeDebuggingErrorHeader` and
  `activeDebuggingError`; `clearDebuggingCallframe` resets `activeDebuggingFrameId` and not
  the text, so a set frame is what says the panel is open. The erased Executing line is looked
  for on every poll of the build, not only when the console changed: for a probe that prints
  nothing first, the build, its `Debug.Cls` and the stop can all fall between two polls.
- **`tbrun --exe` exits 6 when the exe exited with a code other than 0**, when the event
  log records that it faulted, when it opened a box, or when it was still running at
  `--timeout` and was ended. A run that would exit 5 exits 5 first.

A reader of the console that is not `tbrun` should **compare the whole console before and
after, not read on from an index**: new text can be appended to an entry that is still open.
`readConsole`'s `since` does compare, and it is what `buildProject` and `openedUrls` read
with: the mark `consoleMark` takes holds the last entry as well as the count, and the text
appended to that entry comes back as the first line. Everything the compiler's process writes
(a program's `Debug.Print`, an add-in's `PrintText`) goes through `debugOutputPartial`, which
adds to the last entry in place while its line is open; output that ends in a line break closes
the line. **The IDE escapes that continued text twice**
([BUGS-TO-REPORT.md](BUGS-TO-REPORT.md)), so a probe printing `&`, `<` or `>` after a
`Debug.Print ...;` reads them back as `&amp;`, `&lt;` and `&gt;`, which is also what the
console shows.

`tbrun` settles on the wrapper's sentinel, or else on a quiet period, so no probe has to print
a marker of its own. Probes run concurrently: the workspace and `project.id` are keyed to the
run's slot. `tbbuild` reports the IDE's pid as `ide-pid:` in text and `idePid` in `--json`, for
a caller that inherits a kept IDE.

`tbrun` also **harvests COM servers a probe leaves behind**, because nothing else can: an
`EXCEL.EXE` from `CreateObject` has `svchost.exe` for a parent, so no tree kill reaches it,
and `Quit` does not end one while any reference is outstanding. The sweep is a before/after
snapshot diff restricted to processes that are new, on an image allowlist, *and* windowless
--- a new one that has a window is reported and left alone, since that cannot be told from a
copy the user opened. `--no-reap` turns it off, and concurrent runs driving the same server
should use it and sweep once at the end.

### Running a project's test cases

twinBASIC's own unit-test form is a Module marked `[TestFixture]` whose parameterless Subs
are marked `[TestCase]` and check with the Assert package. **BETA 1010 has no way for a
person to run one**: a `[TestCase]` Sub gets no CodeLens "run" link, and the IDE's handler for
the compiler's `custom/provideTests` request is an empty function. Called from `Sub Main` or a
`[RunAfterBuild]` Sub, a failed assertion raises -353703420 (`&HEAEAEA04`, *Assertion FAILED*)
and stops the run at the error panel; `On Error` does not catch it, so a probe cannot count
failures itself.

**The compiler has a test mode, and `tbrun --tests` uses it.** The CodeLens "run" link sends
the debugger socket `evaluate` with the procedure's name as the expression (`twinbasic.runCode`
in `main.js`); with `isTest: true` the compiler runs the procedure as a test. The response is
`success` with no `body.error` for a pass, and for a failure `body.error` with `body.lineNumber`
(an access violation: `(runtime error -2147467259: NATIVE EXCEPTION: ACCESS_VIOLATION)`, line
-1); the case ends there and nothing stops. `Inconclusive "x"` reads `ASSERTION FAILED:
[INCONCLUSIVE] x`, and an assertion under `On Error Resume Next` still reports its message.
A case that fails at its first assertion runs no further; the next case runs normally, even
after an access violation. `Debug.Print` in a case writes to the DEBUG CONSOLE. A name that is
not there is `success: false` with a compile-error message. An unmarked Sub runs the same way,
so the attributes matter only to the runner that lists the cases: `scripts/lib/tb-tests.mjs`
finds them in the sources and refuses one it cannot call.

**`Assert.Exact` compares the type too**: `Assert.Exact.AreEqual 5, Err.Number` fails, 5 is
an `Integer` and `Err.Number` a `Long`. The tests here use `Assert.Strict`.

**A compile-time defect is a compile case**: a line ending `' CASE <Name>: <codes>`,
`: error` or `: none`, judged against the diagnostics of the compile (`judgeCompiles`). `error`
is for a defect whose fix may choose its own diagnostic, so the case does not fail on a code it
cannot predict. A project with compile errors runs none of its `[TestCase]`s. A comment
`' CASE <Name>: package <code> <file>:<line>` names a row of an embedded package's sources, since
a package that does not compile has no line of the project's to end in a comment.

### Measuring LLVM

`tbrun --llvm` sets `compiler.debugOptions` and `compiler.buildOptions` to `+llvm` in the
staged Settings; `--compiler-options` sets any other string. **`debugOptions` is what the
`[RunAfterBuild]` run is compiled with** (BETA 1010: with `+llvm` only in `buildOptions`,
`Debug.Assert`'s condition was evaluated once, as with neither). The speed of a plain loop does
not tell the variants apart: `+llvm` alone is not `+llvm +optimize`.

**`+llvm` is lower case only, in the options and in an attribute.** On BETA 1055 `+LLVM` builds
with the default compiler in each place: `compiler.debugOptions`, `--compiler-options` and
`[CompilerOptions("+LLVM")]` on a procedure. So `asksForLlvm` (`scripts/lib/tb-llvm-cache.mjs`)
matches `+llvm` case-sensitively in all of them, the attribute's name in any case, and a `+LLVM`
takes neither the cache lease nor the licence refusal.

**The licence is in the status bar's `compilerLicence`:** one of `COMMUNITY EDITION`,
`PERSONAL EDITION`, `PROFESSIONAL EDITION`, `ULTIMATE EDITION`, and `tB Licence: ...`
until the IDE knows. The licence key is in HKCU, so a lane IDE sees the user's. `tbrun`
refuses an LLVM run on the first two, which compile no user code with LLVM; it cannot be
tested with a real Community licence here, only through a fault.

**`--exe` runs the exe on a private desktop**, through `launchOnDesktop`, which reports the
program's exit code on a second line (`exit <n>`). Nothing reaches the exe's standard output:
the launcher creates it with no inherited handles. So `TbRun.Out` writes UTF-8 to the file
`TBRUN_OUT` names, and to standard output only when there is none. A hung exe is ended at
`--timeout` with nothing left running, and **the exe never evaluates `Debug.Assert`, with or
without LLVM**, as VB6 drops `Debug` statements from a compiled program.

**An unhandled error in the exe opens a box and waits for it**, so `--exe` passes
`dialogs: "close"`: the launcher records each box and presses OK. The box is the only sign of
the error: a plain exe shows `Run-time error '11' <description>` and exits with code 0 once
the box is closed; an LLVM-compiled one shows *_TB_ERROR_HANDLER* and `unhandled error in
<Module>.<Proc>`, with no number or description, and then dies of an access violation
(`0xC0000005`). `tbrun` also reads the Application log for a fault the exe ended on
(`lib/win-fault.mjs`), since an exit code need not say it.

**`TbRun.Out` knows it is in the IDE because the wrapper says so**: the wrapper sets
`TbRun.tbrun_InIDE` before it calls the probe, and the exe runs `Sub Main`, never the wrapper.
`App.IsInIDE` would say the same, but `App` exists only in a project that references the VB
package or the AppGlobalClassObject package: in any other, `TbRun` fails to compile (TB5079)
and `tbrun` exits 1 on a probe that is fine. Adding that reference to the staged copy would
change what the probe's own names resolve to, and the VB6 idiom, a `Debug.Assert` whose
condition sets a variable, fails under `--llvm`, because LLVM-compiled code skips `Debug.Assert`
in the IDE too. A tree with a `TbRun` module of its own keeps it, and its wrapper sets no flag.

### The LLVM cache server, and the lease every LLVM run holds

**An LLVM build uses a cache server, a process of its own** (`<install>\bin\twinBASIC_win64.exe
--cache=1 ...`). Every compiler on the machine finds it through one machine-wide pipe,
`\\.\pipe\twinBASIC.LLVMCache.Registration.v<n>` (`v6` for BETA 1007 to 1010; the name is read
from the install's compiler DLL). A compiler that needs the server and finds none starts it
**as its own child**, so it lives in that IDE's job ([The IDE runs inside a
job](#the-ide-runs-inside-a-job)). When that IDE ends, the server ends with it, and every other
IDE's compiler writes `[LLVM] The LLVM cache process has terminated abruptly.  Restarting the
compiler...` and abandons its build. Runs at once without a lease therefore stop with exit 2 in
one of these ways: "the run wrote no [tbx-run] line", "the IDE never reported ... as open",
"the IDE never showed its licence", "timeout: the build started and did not end within ...".

**So every tool that builds with LLVM holds a lease on the server** before its IDE starts,
through `holdLlvmCache` in [scripts/lib/tb-llvm-cache.mjs](scripts/lib/tb-llvm-cache.mjs), over
the library vendored in `scripts/lib/llvm-cache/` (its `README.md` states the contract, and its
`VENDORED.md` the commit it was copied from). When no server answers, the library starts one
detached, outside every IDE's job, under a start lock. The server counts the processes
registered with it; a lease is a small holder process of the tool's own, ended when the tool
ends however it ends. The server ends about 15 s after the last registered process has ended. A
server of another install on the same pipe is used: the pipe's name is the protocol.

The lease is taken always after the arguments and the install have been checked, with the
install the tool found (`findIde`), never a searched one:

- **`tbbuild`**, for a build with LLVM in it: `--llvm`, or `+llvm` in the project's own compiler
  options, or a procedure's `[CompilerOptions("... +llvm ...")]` (`asksForLlvm`). Released once
  `compileProject` has ended the IDE; a kept IDE's lease ends with `tbbuild`. A compile without
  `--build` generates no LLVM code and takes none.
- **`tbrun`**, for a run with LLVM in it (the same triggers), released in its `shutdown`, after
  the IDE has ended.
- **`check_examples`**, once for its whole run, when it builds with LLVM: its lanes are in its
  own process, so one lease covers them all, and the server never ends between batches.
- **`bug_repro verify`**, once for its run when a reproducer it runs has `llvm: true`; each
  `tbbuild` and `tbrun` it starts holds its own as well.

A failure to take a lease is a harness failure, exit 2, with the reason. A run without LLVM
takes none. The `--json` reports of `tbbuild` and `tbrun` give the lease as `llvmCache`, or null.
The library starts the server from the tool's own Node process, which puts a child it spawns
detached in no job; a tool started inside a job that allows no breakaway would still have the
server in that job (the vendored README's open item).

### Timeouts: `test/harness.json`

**Every limit a phase has comes from `test/harness.json`'s `timeouts`**, in seconds, and no
default stays in the code; [test/harness.md](test/harness.md) is the contract (each phase's
start and end, the values, the options and variables, the precedence).
`scripts/lib/harness-settings.mjs` resolves a limit: the tool's option, then the variable, then
the file. A missing or malformed file, and a variable that is not a number of seconds greater
than 0, is exit 2. A limit that ends a wait is reported as a timeout: `tbbuild` exits 3 for the
compile's and 5 for the build's, `tbrun` 2 for either, and 6 for the exe's. A compiler run that
meets its limit is a run that never returned (`tbrun` exit 5, a `check_examples` finding).

The waits that are no phase keep their numbers in the code: the licence and overlay before a
press (`pressBuild`, 60 s), a compiler restart (`awaitNewCompiler`, 60 s), the licence's name
(`llvmLicence`, 15 s), a crash's file name (`awaitCrashName`, 5 s), `waitForCompile`'s 5 s
stand-still and 300 ms early quiet, the two seconds a failure line is given before a build is
taken as failed, and the operation waits of the lanes and `shoot_docs`. The build of the help
add-in with its help archive (90 MB: the compiler's start takes 6 to 7 s, then the wait stands
still for its 5 s) gets the file's `compile` plus 20 s (`ARCHIVE_COMPILE_MS` in
`scripts/lib/tb-addin.mjs`).

**A project over 75 MB costs the DevTools connection, not the IDE.** The compiler sends the page
the whole project in one websocket frame, as base64, and `Network.enable` passes every frame on
to us as base64 again, so the message is 16/9 of the file, and Node's WebSocket closes the
connection at a message over 128 MiB. It looks like an IDE that died ("the DevTools connection is
closed", no compile seen) while the IDE compiles the project. So `buildAddin` turns the Network
domain off for a project over 64 MiB (`WIRE_PROJECT_MAX`), and `waitForCompile` goes by the page
alone. `Lane.open`, `tbbuild` and `tbrun` have no such guard: nothing they open is that large.

### What a wait that met its limit records

When `projectOpen` or `compile` ends `waitForCompile`, **the failure message says what the IDE
was doing and whether it finished afterwards** (`scripts/lib/tb-wait-record.mjs`, whose header
says how). It decides nothing: the verdict and the exit code are those of the timeout, but an IDE
starved of CPU meets a limit as a stuck IDE does, and the record tells the two apart. It costs
time only on a failure (at most about 10 s), **holds no path** (a failure message can end up in a
committed file), is printed by every caller of `compileOutcome`, and is the `compile` line's
`record` in `TB_TIMINGS`.

### Timing each phase: `TB_TIMINGS`

**Set `TB_TIMINGS=<file>` and every tool that goes through `tb-ide.mjs` appends one JSON line per
phase to that file** (`scripts/lib/tb-timings.mjs` lists the phases and fields). Unset, nothing is
written and nothing else changes.

**Two rules keep `waitForCompile`'s early ending from falling back to the 5 s stand-still**, both
pinned in `test/example-batches.test.mjs` with a fake page and its traffic. The `compile` line's
`check` field shows why a wait did not end early.

- **The wire counts only the listed sources, `src`, and `unlistedRows` everything else.** `src`
  leaves out Packages because a package loaded from the compiler's cache publishes once, at
  load. But a compile that reaches a package's code publishes for that package file again
  (Generics' `Tuple.twin`), so summing every file the compile published, beside the panel's rows
  of every file outside `src`, counts such a file twice and the wait never agrees.
- **The quiet period runs from when the sample comes back** (the deadline still runs from when it
  was asked for), and a later publish in the same compile, of any file, restarts it, as
  tblaunch's settle does. The evaluate in `readBuildState` can take 480 ms while the page
  compiles, and timed from before it the agreement is dated before the compile it agrees with.

### Building for win64

**`tbrun` and `tbbuild` take `--arch win32|win64`, and set it on every run, win32
included.** Without it they build whatever target the IDE has for the project: win32 for a
fresh probe, so no probe could measure 64-bit behaviour, and a target the IDE remembered for
a reused path would decide the build without a word. `tbbuild` needs it as much as `tbrun`:
`#If Win64` and `LongPtr`'s size change what compiles.

**The target is the toolbar's build configuration box**, the page global
`buildConfigSelector`, whose options are `win32`, `win64` and `nocompile` --- safe mode,
which the IDE sets itself after four compiler crashes in a minute. `setBuildTarget` in
`tb-ide.mjs` does what the IDE's `tbBuild_SwitchToWin64` / `tbBuild_SwitchToWin32` do: set the
box and call its `onchange`. The handler (`changedActiveBuildConfig` in `ide/main2.js`) saves
the target for the project's path and calls `restartCompilerSafely`: **every switch restarts the
compiler**, as the target's own, `twinBASIC_win64_noDEP.exe` for win64, and the project compiles
again. A project opening with a remembered target goes through the same switch before it loads.

**Wait for the restart by the compiler's pid, not by the clock.** After a switch the status bar
stays OPERATIONAL for about 250 ms, reads UNAVAILABLE until the new compiler's pid appears in
`g_CurrentCompilerProcessId`, and LIMITED until OPERATIONAL at about 1.4 s. A `waitForCompile`
started straight after the switch can sample that downtime twice after having seen OPERATIONAL
and count it as the compiler going down twice: exit 4, a crash that did not happen. A fixed pause
is a guess. `setBuildTarget` waits for the pid to change, then for the compile (`awaitNewCompiler`
in `tb-ide.mjs`, which `restartCompiler` in `tb-operate.mjs` uses too).

**A win64 probe runs as a 64-bit process**: `[RunAfterBuild]` code runs in the compiler that
built it, not in the binary. `LenB(LongPtr)`, `#If Win64` and `ProcessorArchitecture()` are
decided when compiling; the process's own architecture, `IsWow64Process`, its module path
(`bin\twinBASIC_win64_noDEP.exe`) and the built file's PE machine (0x14c, 0x8664) can come only
from the running process, and they agree.

**The build path's file name need not be explicit.** `tbrun` builds into its own `out` folder
under the IDE's own name, `${ProjectName}_${Architecture}.${FileExtension}`; the name is looked
for after the build rather than assumed, because `${FileExtension}` follows the build type.

**A switch of target is not saved**: `--no-save-ide-settings` stops the IDE saving the target it
last built a project for, so a harness switch leaves `targetArchitectureMemory` as it was.

## What a run leaves in the registry, and putting it back

An IDE keeps all its settings in the registry, under
`HKCU\Software\VB and VBA Program Settings\twinBASIC_IDE` (`IDESettings`, `ProjectState`,
`RecentlyOpened`, `Window`; there is no settings file), and the same key serves every
installed build. Left to itself, an IDE a harness starts writes the user's options, panel
layouts, keyboard groups, the build target it remembers for each project path, its recent list
and its licence answers. BETA 1007's IDE has the command-line flags that stop it:
`--no-save-ide-settings` stops every `hostAppObject.SaveIDESetting` call in the page, and
`--no-update-recent-files` the `AddRecentsList` calls. `IDE_FLAGS` in
[scripts/lib/tb-ide.mjs](scripts/lib/tb-ide.mjs) holds both. `launchIde` passes them on both
branches (the argv array of `--show`, and `launchOnDesktop`'s `args`), and
`test/ide/build-and-exit-silent.test.mjs`, which starts the IDE itself with `--buildAndExit32`,
passes them too. Nothing else starts a `twinBASIC.exe`. About the command line (read in
`ide/main2.js`): a `--` flag may stand anywhere; an unknown one is ignored without a word, so
a misspelt flag protects nothing; and the parser allows one positional argument, the project
(a second, or a trailing space, gives the modal "Bad command line syntax" box). **Never pass
`--reset-ide-settings`**: it writes empty `GENERAL` and `GENERAL2` to the real registry, even
after `--no-save-ide-settings`.

**The floor is `MIN_BUILD` (1007) in [scripts/lib/tb-install.mjs](scripts/lib/tb-install.mjs)**
(owner: "we never run anything before that"), because an older IDE ignores both flags and
writes the settings. `unsupportedIde` says why an install may not run, every tool that starts
an IDE refuses it before anything starts, and `launchIde` refuses it again, as the last
resort. The build is read by `buildNumber`, the one place: `ide/build.js` beside the
executable, else the folder name `twinBASIC_IDE_BETA_<n>`. A lane's copy of an install ([next
section](#a-private-ide-for-every-lane)) carries both. A build that neither gives is not
refused here.

**What the flags do not guard** is what the tidy ([scripts/lib/tb-registry.mjs](scripts/lib/tb-registry.mjs),
whose header says more) puts back, or what a test blocks:

- **`ProjectState`**, written by `SaveProjectMetaState`: each project an IDE opens leaves its
  open tabs, watch expressions and DEBUG CONSOLE history. Nothing removes them, so harness temp
  projects would accumulate.
- **The `.twinproj` association** (`Software\Classes\.twinproj` and `twinBASIC.ProjectFile`),
  which the executable registers, not the page, when it starts from a path other than the
  registered one: a lane's private copy re-points it at the copy.
- **The `Window` key** (`Left`, `Top`, `Width`, `Height`, `State`, `RealTitlebar`), the
  geometry the user's own IDE opens its window at. The executable writes it when its window is
  resized, maximized or restored (on a private desktop as much as on the user's), and the page's
  `ChangeWindowSetting("RealTitlebar", ...)` writes when the value differs. A move alone, an
  idle IDE, a graceful close and `taskkill /F` write nothing. No harness path resizes an IDE's
  window, and the `test/ide` scenarios that change options block the call (`GUARD_JS`). The tidy
  puts the key back all the same.
- **`RemoveRecentsList`**, which the start page and the error dialogs call. `shoot_docs.mjs`
  and the `test/ide` scenarios block it in their pages.
- **`SaveIDESetting("PUBLISHER", ...)`**, the package publisher's name and password, which
  has no guard (`savePublisherInfo`). No harness path publishes a package.

**What the tidy does, by the rule to leave everything as it was found:**

- **A folder only the harness writes to is swept by prefix**, from `ProjectState` ---
  `check_examples`' and `tbrun`'s work folders. The sweep also runs at the start of a run, which
  catches what an earlier run left when it died. A prefix must lie inside the temp folder, or it
  is refused.
- **A named project is restored, not deleted.** `tbbuild` is pointed at the user's own
  projects too, and deleting one of those entries would throw away somebody's open tabs and
  watches. So it snapshots the project's entry first, and afterwards puts back the old state
  if there was one, and deletes the entry only if there was not.
- **The `.twinproj` association and the `Window` key are restored value by value**, writing only
  what differs, so an untouched key is never written (`window: 0` in `finishTidy`'s result).
  `try_help_addin` passes `window: false`: its IDE is on the user's desktop, the user moves and
  closes it, and the geometry it leaves is the user's; its record says so (`keepWindow`), and no
  run that ends with it puts the key back, whichever is last.
- **An association that names the temp folder is put back pointing at the newest install.** A
  run that starts while another run's IDE copy is open finds the association pointing at that
  copy; put back as found, it would point `.twinproj` files at a folder that has been deleted,
  and the overlap is ordinary. `finishTidy` puts it back with every path to a copy's
  `twinBASIC.exe` replaced by `findIde()`'s, the newest install on the Desktop (owner); with no
  install outside the temp folder it leaves the association as the IDEs set it and says so.

**The recent list and the remembered build targets are checked and never repaired.** `ideLists`
and `rememberedTargets` only read. The lane runner calls them after the put-back and fails the
run (exit 3) when an entry names a lane's folder, because that means the flags did not do their
work, or an IDE started without them wrote it. A repair would hide exactly that.

**A build target is never saved by a harness IDE, and is still read.** A project opens in the
target the IDE remembers for its path (`IDESettings\targetArchitectureMemory`, keyed by project
path), and in win32 when it remembers none. A named project the user opened in win64 in their
own IDE has an entry. So `setBuildTarget` still sets the target on every run, win32 included:
otherwise that entry would decide the build, and nothing would say so ([Building for
win64](#building-for-win64)).

**One process owns the registry per run.** `check_examples` and `sweep_attributes` run four
lanes of builds at once, in one process (`compileProject`, which never tidies); each
restoring its own snapshot would put back whatever the registry held when that lane started.
The tool calls `startTidy` once, which sets `TB_REGISTRY_OWNER` --- a `tbbuild` started from that
process inherits it and leaves the registry alone --- and sweeps once after the last lane. An
owner pid that is no longer running does not count. Under `--keep` nothing is tidied, because
the kept IDE is still writing. `shutdownIde` waits for the IDE's process to be gone before
anything is tidied, because `taskkill` only asks.

**The last of several runs puts back for all of them.** Two runs at once (two `ide_test`, a
`tbrun` beside a lane run, another session's) cannot each put back on their own: the
association one found may be another run's IDE copy's, and an IDE of the first run still open
writes its project's state after the second run removed it. So the runs share one record in
`%TEMP%\tb-registry\<key>`, read and written one run at a time under its `busy` folder: the
first run to start records the association and the `Window` key (`base.json`); every run adds
its folders and named projects (`<pid>-<n>.json`); a run that ends while another is running
marks its record finished, puts nothing back and gets `{ deferred: [pids] }` from `finishTidy`,
which the lane runner reports instead of checking the lists; and the last run to end puts back
for all. A record whose process died unfinished is swept by folder when the next run starts
alone, and its record of the association and the `Window` key is dropped, since it may be days
old. `tbbuild --keep` takes no part, so its IDE can still write its project state after the last
run has put it back.

**The record is in the user's own `TEMP`, not the run's** (owner, 2026-12-13). A run under
Drover has a `TEMP` of its job's own under Warden's root, which is emptied when the job ends,
so `%TEMP%` there would be a record shared with nobody and lost with the job. `homeTemp()`
reads the folder from `HKCU\Environment` once and hands it to child processes in
`TB_HOME_TEMP`. A run's own folders may be in any of `tempRoots()`: its own `TEMP`, the
user's, and Warden's root from `%LOCALAPPDATA%\Lanes\warden.json`, which is read, never
written; that root is also where an IDE copy of another job can be, which the association may
name.

**Why .NET through PowerShell and not `reg.exe`.** Node has no registry API. `reg.exe` prints
value names in the console code page when its output is piped, so a path containing a character
outside it (an accented user name in `%TEMP%`) comes back mangled, and a value cannot be deleted
by a name that no longer matches it. The request goes in on stdin, because a project's state can
reach 34 KB and an environment variable stops at 32 K characters, passed with `-EncodedCommand`
and inline in the `.mjs` rather than a second `.ps1`.

**Three rules in `tb-registry.mjs`:**

- **Silence PowerShell's progress and return failures as `{"error": ...}` on stdout.** With
  redirected streams, progress records and errors arrive on stderr as `#< CLIXML`.
- **Refuse a restore near the root.** Restoring deletes whatever the snapshot does not list,
  so an empty or short key path would take everything under `HKCU` or `Software`. Anything
  shallower than three segments is refused, in JavaScript and again inside the script.
- **Every delete tolerates a missing value.** Concurrent runs deleting one value race, and the
  loser's `DeleteValue` throws "No value exists with that name", which would abort the tidy.

**The IDE has its own bug with the recent list**, in [BUGS-TO-REPORT.md](BUGS-TO-REPORT.md):
when the list has fewer than 21 entries, the IDE fills every empty slot with a copy of the
last one. The harness's IDEs do not write the list, so they cannot cause it.

**Two limits remain, both about IDEs the tidy does not own:**

- Two *standalone* `tbbuild`s on the same project at once: the second sees the first's entry
  as the user's, and puts it back. `check_examples` is immune, because its lanes are owned,
  and a check of the tidy runs its fixture cases one at a time for this reason.
- An IDE the user has open, or one of another session's runs started without the flags, is
  not controlled by any of this, which is why a check of the registry waits until no other
  session's run is going. A window the user resizes in their own IDE while a run is going is
  put back to its old geometry when the run ends, since the tidy cannot tell whose IDE wrote
  the `Window` key.

**Verified** by [scripts/check_tb_registry.mjs](scripts/check_tb_registry.mjs), which plays
out a run on a scratch key and checks every rule above. It writes only its scratch keys. It is
not a gate: it needs Windows and a real registry, and the CI runners are Ubuntu. Run it after
changing `tb-registry.mjs`.

## Default settings, whatever the user saved

The IDE reads its options, panel layouts, keyboard groups and a few more keys through
`hostAppObject.GetIDESetting(key)` from the user's registry key, so unhooked, a font size the
user set in their own IDE shows in every IDE the tools start. `scripts/lib/tb-defaults.mjs`
makes every IDE `launchIde` starts run with the defaults, in the page only and with no write to
the registry; its header says how (a CDP auto-attach hook that adds a script to each page at
document start and wraps `hostAppObject`, polling for `DevToolsActivePort`, or asking
`/json/version` for a port the caller chose). Rules that code cannot state:

- **`GENERAL` and `GENERAL2` are answered `"{}"`, never `""`**, which the IDE reads as a first
  run and opens its Options dialog. The keys it leaves unanswered are the licence's,
  `LICENCEAGREEMENTV3`, `PUBLISHER` and `NEWYEAR_*`. The recent lists are not blanked:
  `shoot_docs.mjs`'s `PAGE_DEFAULTS` empties them where a picture shows them.
- **No error report leaves a tool's IDE.** The IDE posts one to `https://twinbasic.com/notify`
  for each native exception and page error when `ALLOWERRORREPORTINGV3` says `AGREED_`, and a
  reproducer that crashes the compiler is such an exception. The hook answers that key
  `DISAGREED_TOOLS`, and `window.fetch` answers a request for that address itself and counts it
  in `__tbDefaults.reports`. `test/ide-folders.test.mjs` tests both with a stand-in `fetch`, so
  it never sends anything.
- **The saves of those keys are dropped as well**, because `main.js` tests `g_DontSaveIdeSettings`
  before every save but those of `OBJECT_BROWSER`, `NEWFRONTPAGE` and `PUBLISHER`.
- **The flag does not cover a first run.** The page reads it in `parseCommandLine`, after the
  first-run questions, so while the licence agreement, the error-reporting question and the
  first-run IDE Options are up, `LICENCEAGREEMENTV3`, `ALLOWERRORREPORTINGV3` and `GENERAL` are
  written (`bugs/no-save-flag-unguarded-saves`). A tool's IDE is not a first run. A test or a
  shot that makes one answers those keys `""` from a proxy in front of the hook, in from the
  document's start, and that proxy blocks every `SaveIDESetting` (`test/ide/starting-kit.mjs`).
- **After a new BETA, list the keys the page passes to `GetIDESetting`** (a search of the
  install's `ide/*.js` for the call) and compare them with `BLANKED_KEYS`; a new key is read from
  the user's registry until it is blanked, as `OBJECT_BROWSER` and `NEWFRONTPAGE` were. List the
  `SaveIDESetting` calls that do not test `g_DontSaveIdeSettings` too.
- **The marker check.** A page's document can begin before the script is added, so `attachIde`
  checks `window.__tbDefaults` (it lists the keys answered, never their values) and reloads the
  page once when it is missing. Three things keep the reload from loading an unhooked page again,
  each needed when many IDEs start at once (`shoot_docs --jobs 10` and more): the reload waits
  for the hook to be installed (`hook.ready`); `checkDefaults` adds the script on its own
  connection to the page before the reload; and it first waits, a minute at most, for the page to
  commit `main.htm` (a reload of a page whose navigation is still pending loads `about:blank`
  and cancels it). A marker still missing after that is a harness error, exit 2, since the run
  would have the user's settings; the message carries the page's state and the hook's `trace`.
  The hook's connection lives as long as the process, so a `tbbuild --keep` IDE is hooked until
  `tbbuild` ends.

**The same script fixes defects of the IDE that would mislead every tool** (`IDE_FIXES` in
`tb-defaults.mjs`, each named by its BUGS-TO-REPORT.md entry's slug and applying that entry's
`bugs/<slug>/fix.js` in the page rather than to the install, so that it reaches every tool that
reads the console at an open, which a patched copy of the install would not). One is
*console-cleared-at-open*: BETA 1042 empties the DEBUG CONSOLE a second time as the first project
opens, which erases an add-in's loaded line and would fail `help`, `help-offline`, `keys-help` and
`parent` on the plain install. **A fix never hides its defect:** it acts only where the build
still has the defect, it is listed in `__tbDefaults.fixes` only when it acted, and the lane that
asserts the defect leaves it out (`unfixed`, which `launchIde` and `Lane.open`/`openNoProject`
take), so `bug_repro.mjs verify` still judges the plain build. When the entry is retired, its fix
goes from `IDE_FIXES`, and the lane's `unfixed` then throws until it goes too. `try-help-addin`
(`userSettings`) has no hook, so no fixes: it is the user's own IDE. `test/ide-folders.test.mjs`
tests the fix and its controls.

## A private IDE for every lane

**The compiler loads every DLL in `<install>\addins\win32` or `\win64` as it starts.** A
test add-in put there would load into every IDE the user starts from that install, and two
lanes testing different add-ins could not share the folder at all. So the add-in harness
([WIP.HelpAddin.md](WIP.HelpAddin.md)) runs each lane on its own copy of the install, made
by [scripts/lib/tb-ide-copy.mjs](scripts/lib/tb-ide-copy.mjs), whose `addins` folders hold
exactly what the lane puts there. The compiler loads the DLLs in
`%APPDATA%\twinBASIC\addins\<arch>` as well (P6), and the `APPDATA` each lane gives its
IDEs keeps the user's out ([The add-in test runner](#the-add-in-test-runner)).

- **An IDE session writes nothing into its install** (BETA 1010), apart from the default
  WebView2 profile folder (`bin\twinBASIC_win32_noDEP.exe.WebView2`), which the harness's IDEs,
  started with their own `WEBVIEW2_USER_DATA_FOLDER`, do not write. A compile's whole footprint
  outside its temp folders is the registry, which the flags and [the
  tidy](#what-a-run-leaves-in-the-registry-and-putting-it-back) keep as it was.
- **Starting the copy re-points the `.twinproj` association at it.** The real install's IDE
  leaves the keys alone. The tidy restores them.
- **A copy, not hardlinks**: hardlinks would share every file with the user's install, so any
  write the IDE made into its own folder would land in the real one. `projects\` (samples and
  templates, which a test that opens its project on the command line never shows) and `addins\`
  (recreated) are left out of the copy.
- A copy keeps the install's folder name, `twinBASIC_IDE_BETA_<n>`, so that `buildNumber()`
  still reads the build off its path. It is made and deleted only inside the temp folder, and
  deleted only where the module left its marker file, so a wrong path cannot empty a folder
  anybody cares about. Deleting one that an IDE still holds fails with `EPERM`, and that is the
  right report: it is how a leaked compiler process shows up.
- **`removeTree` retries the delete itself, because `rmSync` does not**: on Node 24.13 its
  `maxRetries` and `retryDelay` do nothing here, and it fails with `EPERM` within a millisecond
  on a folder holding a file another process has open. `removeTree` in `tb-ide-copy.mjs` retries
  for up to five seconds, and `removeIdeCopy` and the add-in runner both use it.
- **`loadedAddins(c)`** in `tb-ide-addins.mjs` is the check that the copy is what it claims to be:
  it asks the page's `root.getAddinsList`, which asks the compiler, so the answer is the
  compiler's own, not an inference from files on disk.

## The IDE runs inside a job

**A tree kill races the IDE's compiler restarts.** After a crash the IDE restarts its compiler,
and `tbbuild` ends the IDE as soon as it sees the crash. A compiler started while `taskkill /T`
is walking the tree is not in the tree it walked, so it outlives the kill, still holding the
install's files open.

**The fix is a job object**: [tb_windows.py](scripts/lib/tb_windows.py) creates one with
`JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`, starts the IDE suspended, puts it in the job before it
runs an instruction, and resumes it. Everything the IDE starts from then on is in the job, and
when the launcher's handle to the job closes, Windows ends everything still in it, with nothing
to race. The evidence is what a kill does, not an `IsProcessInJob` check, which cannot say
*which* job a process is in.

**How long the launcher lives is how long the IDE lives, and Node decides that.** Node puts the
children it spawns into a kill-on-close job of its own, so when the Node process ends, the
launcher ends with it, closing the IDE's job. Killing only `tbbuild` in the middle of a compile
therefore takes its whole IDE down with it, and so do `check_examples` and `sweep_attributes`,
whose IDEs are launched by their own process.

**A kept IDE is the exception, and it gets no job.** Under `--keep` the job would end with
`tbbuild` (the kept IDE would be gone before anything could attach to it), and a launcher
detached from Node so that it outlives `tbbuild` exits at once, printing no pid. So under
`--keep` the launcher makes no job, and a kept IDE is unprotected: killed while its compiler is
restarting, it can still orphan one. `--show` starts the IDE directly, without a launcher or a
job: it is for a person watching, and putting an untested window on somebody's screen is not
done.

## Building an add-in and loading it

**An add-in is tested with two IDEs of the lane's copy, one after the other**, because the
compiler loads add-ins only as it starts, and an IDE holds one project:

1. `buildAddin` in [scripts/lib/tb-addin.mjs](scripts/lib/tb-addin.mjs) stages the add-in's
   exported tree through [scripts/lib/tb-project.mjs](scripts/lib/tb-project.mjs), with the
   build path pinned to `<work>\out\<project name>.dll`. It starts the copy on it, with the
   lane's own `APPDATA` when given one (`appdata`), sets the build target, refuses a project with
   compile errors (exit code 1, every diagnostic listed), builds, and ends the IDE.
   `Lane.buildAddin` stops there; `Lane.addAddin` goes on to step 2.
2. `addAddin` in `tb-ide-copy.mjs` puts the DLL in the copy's `addins\win32` or `addins\win64`,
   under its own name or one the caller gives (`Lane.placeAddin`). It refuses any folder that is
   not a marked copy, so a test add-in cannot reach the real install.
3. The copy starts again, on the project the test opens, and `loadedAddins` asks its compiler
   what it loaded.

**The DLL is built into the work folder, not into `addins`**, because the IDE that builds is the
lane's copy too: on a rebuild its compiler would hold the previous build while the linker tried
to replace it. **A compiler holds every add-in it loaded** (P8 in WIP.HelpAddin.md): while the
IDE runs, overwriting the file fails with `EBUSY` and deleting it with `EPERM`, though renaming
it works. The hold also outlasts the process: with every process of the IDE gone, the first
overwrite can still fail. So `addAddin` retries for two seconds, and its copy fails with `EIO`
rather than `EBUSY`, so the retry has to listen for `EIO`.

**Whether the build worked is read from the build log.** `buildProject` in `tb-ide.mjs` clicks
Build, as `tbrun` does, and waits for the DEBUG CONSOLE. For a binary the log ends in `[LINKER]
SUCCESS created output file '<path>'` or one of about twenty failure lines (`BUILD_FAILED`); a
package writes `[BUILD] Creating TWINPACK file '<path>'` then `[BUILD] successful.`.
`buildProject` matches the success line whole, because `[BUILD] successfully built Fusion
server file` is another line, and only after the TWINPACK line. An output file another process
holds open gives `[LINKER] FAILED to create output file '...' (error code 32)`, `LOCKED BY:` and
a line naming the process. Two details:

- **Only lines added after the click count.** Nothing removes a console entry but a clear.
  So the entries from the pre-click count on are new, unless the first entry changed or the
  count fell: that means a clear, and then everything is new. Text the IDE appends to the entry
  that was last at the click counts as new too (`readConsole`'s `since`).
- **A failure line waits two seconds for a success line after it.** The strings include
  `[BUILD] failed to use project.iconForm setting`, and whether a build goes on after that
  one has not been seen.

**Either target, set on every build and checked in the file.** `buildAddin` takes `arch`,
`win32` by default, and sets it with `setBuildTarget` as `tbrun`'s `--arch` does, even when the
project opened in it. A win64 build is a switch, which restarts the compiler and compiles the
add-in again before the build. `dllInfo` reads the DLL's PE headers: its machine type has to be
the target's (`0x14c`, `0x8664`), and it has to export one of the three names the IDE's loader
takes (P14), which is what makes it an add-in at all. The linker's SUCCESS line says only that a
file was written.

**The target decides which folder is read** (P7): a copy holding an add-in as `<name>_win32.dll`
in `addins\win32` and `<name>_win64.dll` in `addins\win64` loads the first alone when it opens a
project with no memory. A project remembered as win64 starts `twinBASIC_win64_noDEP.exe`, which
tries the second alone and fails, since the add-in is 32-bit. A switch of an open project loads
the other folder.

**A DLL that fails to load still appears in `loadedAddins`, as `Unknown Addin`.** The DEBUG
CONSOLE says why, on a line that starts with the file name (`[<file>.dll] Failed to load addin.
LoadLibrary() failed.`). So a test looks for the name it expects rather than counting, and reads
the console for the reason when that name is missing.

## Operating the IDE and reading it

**A scenario is written with [scripts/lib/tb-operate.mjs](scripts/lib/tb-operate.mjs)**:
click, press keys, type, read the add-ins' tool windows, message boxes, notifications and
list views, open a file, move or read the code editor's cursor, and restart the compiler
with the toolbar's button (`restartCompiler`). A lane restarts it, or switches the build
target, through `Lane.restartCompiler` and `Lane.setBuildTarget`, which also refuse a
compile afterwards that crashed or has errors. `readCrash` in `tb-ide.mjs` says whether the
compiler crashed, from the same console record `tbbuild` reads. Every call takes a connection
from `attachIde`.

**Input is real input; reading is from the page's data.** A click is the pointer moving to
the element's centre, pressing and releasing, and a key press is the key-down and key-up a
keyboard sends, because the IDE's own controls ignore `element.click()` and an add-in's
shortcut is matched on the real pair of key events. Reading is the other way round: a list
view draws only the rows that fit, and a tool window is a shadow root that
`document.querySelector` cannot see into, so the calls read `toolWindowsById`, a list
view's `dataNodes` and `window.editor` rather than what is drawn.

The rules (`scripts/lib/tb-click.mjs`'s header has the target syntax):

- **A click scrolls its target into view, and checks what is at the point before it
  clicks.** It finds the element at the centre point through every shadow root, and throws,
  naming both, when something else is there, when there is no such element, or when the element
  has no size (a hidden tool window's). It scrolls only a target that is partly hidden or whose
  centre is covered: scrolling every target to the centre also scrolls whatever holds a target
  in full view (in the code editor, each click on the error panel scrolled the code).
- **A click waits for its target, up to five seconds.** What an add-in adds is in the page's
  data a moment before it is drawn, so `click` tries again every 100 ms until the target is
  there, has a size and is not covered, and only then throws, with the last reason.
- **Of the elements a selector finds, the target is the first one on screen**: a list view keeps
  rows it has drawn before, and a kept row is not on screen. A target can also be narrowed by
  its exact text, and can take the last match, for a dialog stacked on another.
- **Which element carries the handler decides what a click does.** Sample 15 puts each match's
  `[line,col]` label beside the clickable line, not inside it, so a click on the label runs the
  handler of the file's whole entry. Click the line.
- **Typing is one key press per character.** Sample 15 searches on key-up, once typing pauses
  for a second, so text put into its box any other way is never searched. `pressKey` sends a US
  keyboard's `key`, `code` and virtual key code, since the IDE names an add-in shortcut's
  letters from `code` and every other key from `key`. Modifiers go down before the key and come
  up after it, in reverse.
- **The editor is `window.editor`**, one Monaco editor given the model of the selected tab,
  and `openEditors.selectedEditorNode.name` is that tab's file, `/<Project>/Sources/<file>`.
  Opening a file the way the IDE's Find in Files does (`fs.tree.resolvePath("twinbasic:" +
  path)`, then `openEditors.openFile(node, false, false, false, line, column)`) puts the cursor
  at the line and column given, counted from 1.
- **Opening a file at a place leaves the cursor unsettled for 700 ms** (P2 in
  WIP.HelpAddin.md). Whenever the compiler's decorations for the document arrive less than 700 ms
  after the IDE's last `revealLineInEditor`, `parseDocumentDecorations` calls it again: the
  cursor goes back to the opened place, and the 700 ms start over. Every edit brings new
  decorations, so a `setCursor` made in that time is undone, and text typed in it goes in at the
  opened place, each key in front of the last. So `openFile` waits for the IDE's own callback,
  `openEditors.openFile`'s eighth argument, and then for the 700 ms to pass (about 0.8 s for a
  file not yet open). `setCursor` and `select` first wait out any time left from something else
  that opened a file, such as an add-in's `Editors.Open`, and `afterReveal` does the same wait
  for anything else. When the IDE is still revealing lines 10 s later, `openFile`, `setCursor` and
  `select` throw, naming the file and the place; `afterReveal` itself returns `false`. The IDE's
  side of it is in BUGS-TO-REPORT.md.
- **A breakpoint set straight after an edit is lost.** The compiler's answer to an edit goes to
  `parseDocumentDecorations` too, which redraws every breakpoint glyph from the answer's own
  list. An F9 pressed in the 20--60 ms before the answer arrives loses its glyph, and the next F9
  in that file sends a list without it. So a script that edits and then sets a breakpoint calls
  `waitForEditAnswer` first, as `shoot_docs.mjs`'s `breakpointOn` and the `debugging` lane do. A
  person rarely presses F9 that fast, and the defect is not queued (owner).
- **A click checks where its press lands** (the `assert` lane of `ide-test.bat` shows it). The
  page can change between the call that aims and the press: in an editor the debugger has just
  opened, the error panel goes on moving after it is drawn, and a click on Stop made as soon as the
  panel is there lands on the panel's header, which looks like the IDE ignoring the click. So the
  call that aims also puts a one-shot capture-phase `pointerdown` listener on the window, which
  records the element the press lands on, and `click` throws, naming that element, when it is
  not in the target. A press in what the target's selector finds by then also counts. The release
  is not checked, because a control may act on the press and close before it. A press a window
  listener of the page's own stops first is not seen, and not reported. The `assert` lane itself
  waits for the panel to stop moving (`panelStill` in `test/ide/assert.test.mjs`).

**The connection has three properties**, and they matter once a harness clicks into dialogs
on purpose:

- **Every CDP call has a time limit**, thirty seconds unless a call passes its own, and a
  connection that closes fails its waiting calls at once. Without it, a page blocked by a
  dialog or a synchronous host call hangs the caller for good.
- **`attachIde` records and dismisses every javascript dialog**, in `c.dialogs`, after
  sending `Page.enable` (without it CDP reports no dialogs). The IDE only ever calls `alert()`,
  so every dialog is accepted; a `confirm()` or `prompt()`, which only an add-in could open,
  would be cancelled.
- **An alert that opened before the connection existed cannot be answered.** `Page.enable`
  gets no answer while it is open, and `Page.handleJavaScriptDialog` replies "No dialog is
  showing" while the page stays blocked. `attachIde` marks such a page (`c.pageBlocked`), and a
  compile that then never reports its project open says why. The candidates are the IDE's "IDE
  startup failure" alert and "Bad command line syntax."; `--show` puts either where it can be
  read.

## An add-in under test opens nothing

**Every IDE the harness starts has `TB_ADDIN_TEST=1` in its environment**, set by
`launchIde` (`ADDIN_TEST_ENV` in [tb-ide.mjs](scripts/lib/tb-ide.mjs)). An add-in that sees
it does nothing outside the IDE and prints each such action to the DEBUG CONSOLE instead:
`open <url>` for a URL it would have opened in a browser, which on the private desktop would
open where nobody can see it, and outlive the run. `openedUrls` in
[tb-operate.mjs](scripts/lib/tb-operate.mjs) reads those lines back, and with a mark from
`consoleMark` only the ones printed after it.

**Every IDE, not only the add-in runner's.** `tbbuild`, `tbrun` and `examples.bat` start the
real install, whose compiler loads whatever add-ins the user has put in its `addins` folders or
in `%APPDATA%\twinBASIC\addins` (P6), and none of those IDEs is on a desktop anybody watches. A
caller can still set the variable otherwise, or leave it out by passing `undefined` as its
value: Node leaves such a variable out of a child's environment even when its own environment
has it. The variable reaches the add-in because `tb_windows.py` calls `CreateProcess` with no
environment block of its own, the IDE starts the compiler as a direct child, and the add-in runs
inside the compiler's process (P10 in WIP.HelpAddin.md, held by the `env` lane).

**The console gives back exactly what was printed, a whole line at a time.** `PrintText`
stores an add-in's text escaped, `<b>` as `&lt;b&gt;` and `&` as `&amp;`, and `readConsole`
decodes it. Text that continues a line left open is the exception: the IDE escapes it twice
(under `tbrun` above). Each `PrintText` ends its own line, so it is affected only when something
else, such as a program's `Debug.Print ...;`, left a line open just before it. `openedUrls`
counts a line only when what follows `open ` holds no white space, so an ordinary line that
happens to start with the word is not taken for a URL.

## The add-in test runner

**`addin-test.bat` runs [scripts/addin_test.mjs](scripts/addin_test.mjs) over the lanes in
[test/addin/lanes.mjs](test/addin/lanes.mjs).** A lane is one scenario file, a `node:test`
file, and the runner starts each in a process of its own (`node --test`), a few at a time
(`--jobs`, default 2), handing it its lane in `TB_ADDIN_LANE`: a slot from `tbbroker` (its
private desktop and number; the runner leases it as the lane starts), a work folder at
`%TEMP%\tbaddin\<runner's pid>\<lane>`, and the install to copy. Each IDE's DevTools port is one
Windows picks; `lane.port` is the open IDE's. What the scenario does with that is
[scripts/lib/tb-lane.mjs](scripts/lib/tb-lane.mjs), whose header says how a lane works: it makes
the lane's copy of the install on first use, exports an install sample project, builds an
add-in and puts it in the copy (`addAddin`), and opens a project (`open`), one IDE at a time,
refusing one that does not compile. `close` ends the IDE and then fails the lane if the compiler
crashed meanwhile, or if a javascript dialog opened that the scenario did not take out of
`c.dialogs`, since the IDE opens one only on an error path; then it deletes the copy. A scenario
file is one `scenario()` block, from [test/addin/scenario.mjs](test/addin/scenario.mjs), which
gives it the lane and closes the lane in the block's last test. **What the close finds fails the
lane only because the close is a test:** a throw from an `after` hook marks the file `✖` but
leaves `node --test`'s exit code 0, and the runner judges a lane by that code. The block's
`after` hook closes the lane only when that test never ran. Run outside the runner, the block is
skipped, so a bare `node --test` never starts an IDE.

**A process per lane, not `node:test`'s own concurrency**: `node --test` cannot hand each file
an environment of its own, and the runner has to choose which lanes may run together. A lane's
output is held until it ends and then printed whole. `--timeout` (default 600 s) ends a lane
still running; its process's job takes the IDE with it.

**Every IDE a lane opens has a page of 1600 by 1000 CSS pixels**, in `ide-test` and
`addin-test` alike (`PAGE` and `fixPageSize` in `scripts/lib/tb-lane.mjs`, called by
`Lane.open` and `Lane.openNoProject` as they attach, so before any tool window shows). The IDE
opens its window at the geometry in the user's `Window` key, which the harness puts back but
never sets, so without a fixed page a scenario that clicks or hovers over a floating tool window
passes on one machine and fails on another. A lane in `lanes.mjs` names another size with `page`
(`null` keeps the window's own), `Lane.open` takes `page` for one IDE, and `fixPageSize(c, size)`
changes it while the IDE is open. The window keeps the user's position too, so a screen
coordinate is not the page's: a scenario that checks one adds the page's `screenX` and `screenY`.
Only a runner's lane has the size by default (`addinLane`): a `Lane` made elsewhere
(`try_help_addin`, `shoot_docs`, `svgshot/probe`) leaves the page alone unless it is given `page`.

**The runner owns the registry, and checks it afterwards.** It calls `startTidy` with every
lane's folder before the first lane starts, so the lanes inherit `TB_REGISTRY_OWNER` and
leave the registry alone, and `finishTidy` once the last has ended; the summary line counts the
writes of each. Then it checks rather than trusts: no project-state or recent-list entry may
name a lane's folder, no build target may be remembered for one (both read only: an IDE with
`IDE_FLAGS` writes neither, so an entry means the flags failed), and the add-ins' settings must
be as recorded. Any failure is exit code 3, which wins over a lane's failure (1): the registry is
what to repair. While another harness run is still running, the lists and targets are that run's
to put back and are not checked; the report line says which pid.

**An add-in's own settings are the runner's too.** `SaveSetting` writes under
`HKCU\Software\VB and VBA Program Settings\<app>`, the same key as any installed copy of the
add-in, so a lane names its add-ins' application names in `lanes.mjs` (`settings`). The runner
records and deletes those keys before each lane that names them, so that the add-ins start from
their defaults, and puts them back as the lane ends, the record in a journal meanwhile
(`shot-journal.mjs`, under the user's own `TEMP` in `tb-lanes-journal`), from which the next run
puts back what a killed one left. Two lanes that name the same application never run at once,
because each deletes the key its add-in reads. **Two runs at once are kept apart only under
Drover**: two `help-offline` lanes, of this repository and of another project, once cleared
`tbDocsHelp` under each other, and both failed. So the wrappers pass `--drover` when the Lanes
clone is usable (owner), and a lane with `settings` holds the machine-wide resource
`tb-addin-settings`, declared in `jobs/addin-test.job.json` and `jobs/ide-test.job.json`; a job
of another project that runs such lanes declares it too. The lanes are units of a process that
speaks Droverish, not one plain unit: only the lanes that clear settings wait, and only such a
process is given time to put the settings back when it is stopped (`leave`). An application key
that appears during the run and that no lane named is reported (it is almost certainly an
add-in whose settings will stay behind) and left. `settingsKey` refuses the IDE's own
`twinBASIC_IDE`, which holds all of the IDE's settings and which the tidy puts back only value
by value.

**Every IDE a lane starts has an `APPDATA` of its own**, `<work>\appdata`. The compiler also
loads the add-ins in `%APPDATA%\twinBASIC\addins\<arch>` (P6 in WIP.HelpAddin.md), from the
folder the page sends it, which the page makes by expanding `%APPDATA%` in the IDE's own
environment. So `Lane.open` and `Lane.buildAddin` start their IDEs with `APPDATA` naming the
lane's folder, and each checks, once the compile has settled, that the page's folder is under it
(`checkAddinsRoot` in `tb-ide-addins.mjs`): an IDE that stopped taking the folder from its
environment may have loaded the user's add-ins, and the lane fails rather than test something
else. The check runs after the fact, because the add-ins load while the project opens. The user
does not have to move their add-ins out to run the tests: the runner never writes to the user's
`APPDATA` folder. `tbbuild`, `tbrun` and `examples.bat` keep the user's `APPDATA`, since the same
folder holds the packages the user has downloaded; `TB_ADDIN_TEST` is what keeps a user's add-in
from acting outside the IDE there.

**Ctrl+C ends the lanes and still puts everything back.** The runner handles `SIGINT`: it
starts no more lanes, ends the running ones, waits, and tidies. Testing it needs care: Windows
passes a process's "ignore Ctrl+C" setting on to the processes it starts, so a `CTRL_C_EVENT`
sent with `GenerateConsoleCtrlEvent` into the runner's own hidden console reaches nothing. Start
the test through a PowerShell that first clears the setting (`SetConsoleCtrlHandler(NULL,
FALSE)`).

**The scenarios.** Each lane's file under `test/addin/` says in its header what it asserts, and
`lanes.mjs` lists the lanes. Facts that are not obvious from there:

- `sample10` and `sample15` (Stage 1 of WIP.HelpAddin.md) test Samples 10 and 15 as installed.
  Sample 15's tool window opens with every option off, which also shows the runner deleted its
  saved settings.
- The probe lanes (Stage 2) each build their own probe add-in from `test/addin/probes/<name>`
  and answer one numbered probe of WIP.HelpAddin.md. `panes` (P3, P4, P12) serves its pages from
  an HTTP server of its own on `localhost`, because the IDE's page is, so the frame is on the
  same site and `Page.getFrameTree` lists it; a frame on another site is a DevTools target of
  its own (type `iframe` in `/json/list`), which a check of a live site has to attach to
  separately. `keys` presses each key after a 600 ms wait so no press pairs with the one before,
  then `q`, whose shortcut always fires, to prove that a silent key fired nothing. `reload`
  (P8, P9) writes whether `Class_Terminate` runs to `TB_RELOAD_FILE`, not the DEBUG CONSOLE.
  `env` (P10): its third test is the control, `Lane.open` with `env: { TB_ADDIN_TEST: undefined
  }`, which the probe makes safe because it opens nothing.
- `toolwindow-layouts` asserts the IDE defects `toolwindow-show-suggested-size` and
  `layout-loses-addin-toolwindow` of BUGS-TO-REPORT.md, which the help add-in works round in
  `layouts.js`. A floating window the IDE loses stays lost through a compiler restart, so the
  docked case opens a second IDE. `console-colour` asserts `printtext-colorrgb-ignored`.
- The tbIDE lanes of BETA 1045 are described in
  [WIP.tbIDE.md](WIP.tbIDE.md#the-beta-1045-surface).

**Known gaps and behaviours:**

- The runner does not compare the IDE's own `IDESettings`. Compare them by hand around a
  lane that could change them, such as the panes lane, whose floating tool window has a
  persistence id.
- An application key a lane's add-in writes that `lanes.mjs` does not name makes the run
  fail and name the key.
- An `--only` that matches nothing is refused with exit code 2.

## Reading and patching the IDE's main.js

`scripts/ide_js.mjs` and its library `scripts/ide-js/lib.mjs` (the rules are in
[WIP.md](WIP.md#driving-the-twinbasic-compiler), *Fixing the IDE itself*, and under
[Rules](#rules) above; the usage is on
[Tools-Defects](docs/Documentation/Tools-Defects.md#ide_jsmjs)).

**What the file is.** `ide/main.js` is one line of about a megabyte: no comment, no source map,
about 1,300 units (functions and class methods), nearly all locals one letter long. The
minifier removed whitespace and renamed locals and parameters, and nothing else: every
top-level name, property and global survives, which is why a unit's name is the anchor of the
map.

**Why edits are splices, never a print.** Any printer (prettier, recast, astring) rewrites the
whole file, so a patched copy would differ from the install in every byte, and a lane result
could not be put down to the fix. acorn's tokens with their ranges, the comments and the
whitespace between them make up every byte of the file (`survey`'s `coverage`), and an edit
replaces a range of the original text, so a patched `main.js` differs from the install only
inside its edits. The view is prettier's, for reading and for writing a fix, and nothing goes
back from it character by character: a fix comes back as the token diff of the unit.

**Why a local is keyed by where it is declared.** The minifier gives the same local another
letter in another build, so a minified name keys nothing. A scope path and a place in the
scope's declarations do not change while the code does not, and a unit's shape (its syntax tree
with every local replaced by its key, hashed) says whether it did.

**Why a `review` name is not applied.** A local used more or less often in a changed unit is
probably the same variable, but may not be, and a wrong name in a view misleads more than a
minified one does. `seal` after a look applies it again.

**Why the patch checks shapes twice.** First, the fix in our names and the fix turned back into
the build's names must have the same shape: a new variable the fix names like one of the
build's minified names would otherwise take over that name's references. Second, each patched
unit must have the shape of the fix, so the patched file runs what the fix shows.

**Why tokens compare strings by value.** prettier writes `"x"` for `'x'` and `0.5` for `.5`, so
a fix copied from the view would otherwise rewrite every literal it touches. Parentheses are
not normalised: prettier adds them around mixed `&&` and `||`, and such a fix comes back with
edits that add them. They change no shape, so the patch is right, just not the smallest.

**The IDE does not check `main.js`**: a patched copy runs, so a lane's result on a patched copy
against an unpatched one tells whether the fix works.

**The packages.** eslint-scope does the scope analysis, which decides which identifiers are
one variable (hoisting, block and class scopes and `catch` all have to be right for a rename
to be). prettier prints the view and the fix shape only, and is loaded on first use. Both are
in `package.json` (owner, 2026-10-18), prettier at an exact version: another version may print
a unit otherwise, and a fix shape's diff and line numbers are what it prints.
