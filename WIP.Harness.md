# twinBASIC Documentation --- The Compiler Harness

How the twinBASIC compiler is reached without a person driving the IDE: getting
at the package sources, censusing what they contain, compiling a probe,
capturing what one prints, and testing an IDE add-in. [WIP.md](WIP.md) keeps the
invocations and the rules that protect the machine under
[Driving the twinBASIC compiler](WIP.md#driving-the-twinbasic-compiler); the rest
of the rules for running the harness are under [Rules](#rules) below, and the rest
of this file is why they are what they are.

Read it before changing `scripts/tbbuild.mjs`, `scripts/tbrun.mjs`,
`scripts/addin_test.mjs`, `scripts/lib/tb-ide.mjs`, `scripts/lib/tb-cdp.mjs`,
`scripts/lib/tb_windows.py`, `scripts/lib/tb-registry.mjs`,
`scripts/lib/tb-ide-copy.mjs`, `scripts/lib/tb-project.mjs`,
`scripts/lib/tb-addin.mjs`, `scripts/lib/tb-click.mjs`, `scripts/lib/tb-operate.mjs`,
`scripts/lib/tb-lane.mjs`, `scripts/ide_js.mjs`, `scripts/ide-js/lib.mjs`,
anything under `test/addin/`, or `scripts/census_attributes.mjs`, and before
concluding anything about twinBASIC syntax from a sweep of exported sources.

## Rules

WIP.md states the flags, the BETA 1007 floor, ports and slots, and ending an IDE by its pid. Beyond those:

- **An install older than BETA 1007 is never a fallback.** `findIde` passes it over, and one named by `--ide` or `TB_IDE` is refused with exit 2 before an IDE starts (`MIN_BUILD`, `unsupportedIde`); there is no switch to allow it, and the control for a probe is BETA 1007 itself. An unknown `--` flag is ignored without a word, and a second positional argument opens a modal box nobody can answer.
- **The flags stop the IDE writing its settings, and a hook stops it reading them** (`scripts/lib/tb-defaults.mjs`): every tool's IDE runs with the defaults and reports no crash. `attachIde` fails the run when the page did not run the hook; `userSettings: true`, passed by `try-help-addin` only, is the opt-out. **The hook also fixes, in the page, the IDE defects in `IDE_FIXES`**, each only where the build still has it; the lane that asserts such a defect passes `unfixed: [<slug>]`, and a retired entry's fix leaves `IDE_FIXES` with that lane's `unfixed`. Why, and what the flags leave for the tidy: [What a run leaves in the registry](#what-a-run-leaves-in-the-registry-and-putting-it-back) and [Default settings, whatever the user saved](#default-settings-whatever-the-user-saved).
- **`tbbuild`'s exit codes are in its `--help`.** `--json` returns one object, `--keep` leaves the IDE running. **`--build` and `--llvm` (which implies it) build the project after a clean compile**, because LLVM code generation runs in a build and a compile never asks for it. They first stage a copy with an explicit build path (`%TEMP%\tbbuild\<port>\`), so the given `.twinproj` is untouched. **A tool that uses the built file after `tbbuild` has ended passes `--out <dir>`**, a folder of its own: the slot goes back as `tbbuild` ends, and the next build given it empties its folder, or fails with EPERM while a program has the file loaded (both happened in one run of `shoot_docs`, 2026-12-15). A plain `--build` is the control for an `--llvm` run. `--llvm` refuses a Community or Personal licence.
- **It runs the IDE on a private Windows desktop**, so it cannot seize focus. Set `TBBUILD_SHOW=1` while working interactively and leave it unset for unattended runs: a wedged IDE nobody can see is expensive to diagnose.
- **`tbbuild` and `tbrun` start one IDE per project; `examples.bat` opens project after project in one IDE per lane** (`IdeSession`; `--fresh` starts one per project). Never switch projects with `root.loadProject` over CDP: it skips the close, and the tree keeps the old project. A project that put the IDE into Safe Mode is never opened again in that IDE. A failed switch, a harness fault (2) or a compile that never settled (3) ends the IDE by pid, and the next project starts cold ([One IDE per project, or one per lane](#one-ide-per-project-or-one-per-lane)). `shutdownIde` removes the slot's temp folder (`%TEMP%\tbbuild-tmp-<slot>`) and user-data folder (`%TEMP%\tbbuild-wv2-<slot>`, 28 MB) once the IDE has ended, and `launchIde` empties both again at the next launch in the slot; a kept IDE's stay until the next run.
- **`tbrun` takes an exported tree, not a `.twinproj`**, because it pins `project.buildPath` in its own staged copy, to know where the built file is. The probe is a module with a `[RunAfterBuild]` Sub, and must start with `Debug.Cls`. Its exit codes are in its `--help`. **Every phase's limit is in `test/harness.json`**, with an option and a `TB_<PHASE>` variable over it: [test/harness.md](test/harness.md).
- **A project's own unit tests: `tbrun --tests`.** It builds nothing: it runs each `[TestCase]` Sub of each `[TestFixture]` Module in the compiler's test mode, the debugger's `evaluate` request with `isTest`, which the IDE itself never sends (BETA 1010 has no test runner a person can use), and prints `PASS` or `FAIL` for each. A failed assertion, an unhandled error and an access violation each end only their case. A defect that is a diagnostic is a compile case instead, a line ending `' CASE <Name>: <codes | error | none>`. A follow-up issue's regression tests are written this way: [Running a project's test cases](#running-a-projects-test-cases).
- **Measuring LLVM: `tbrun --llvm`** (or `--compiler-options "<s>"`) compiles the whole probe with LLVM, by setting `compiler.debugOptions` --- what a `[RunAfterBuild]` run is compiled with; `compiler.buildOptions` alone does not reach it (BETA 1010) --- and `compiler.buildOptions`, for the exe. It refuses a Community or Personal licence. `--exe` also runs the built exe on a private desktop; the exe runs `Sub Main` and prints with `TbRun.Out`, a module `tbrun` adds, because `Debug.Print` writes nothing in an exe.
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

- `addin-test.bat` — every lane in `test/addin/lanes.mjs`: Samples 10 and 15, the probe lanes behind the answers in [WIP.HelpAddin.md](WIP.HelpAddin.md) (`keys-help` is `keys` with the help add-in loaded), the lanes that assert IDE defects an add-in meets (`toolwindow-layouts`, `console-colour`), and the help add-in in `add-in/` twice, built with its committed copy of the symbol index, `add-in/Resources/SYMBOLS/symbols.json`, which a local build rewrites whenever the index changes. The `help` lane serves the built `docs/_site` on localhost to the add-in's pane; `help-offline` builds the add-in with a help archive of `docs/_site-offline`, and the pane's pages come from the add-in's own server. So run `build.bat` first. Outside every gate and CI, as `examples.bat` is. Exit 0 every lane passed and the registry is as it was found, 1 a lane failed, 2 the harness failed, 3 the registry or a work folder was not put back.
- `ide-test.bat` --- every lane in `test/ide/lanes.mjs`; the same exit codes and standing.
- `try-help-addin.bat` --- one IDE on the user's desktop with the help add-in built and loaded, the registry put back once it is closed. Needs `build.bat` first. Exit 0 closed and put back, 1 the add-in or the project did not compile, 2 the tool could not run, 3 not put back.
- `node scripts/ide_js.mjs <command>` ([Tools-Defects](docs/Documentation/Tools-Defects.md#ide_jsmjs)): `survey`, `units`, `list`, `name`, `seal`, `check`, `view`, `patch`, `shape` and `keymap`, which writes the sections of `docs/IDE/Reference/Keyboard-Shortcuts.md` from the build, a table for each prefix of a command's name, each description from `scripts/ide-js/command-text.json` (`--check` fails for a command with no entry there). It reads files and starts nothing. No wrapper, outside every gate and CI, since it needs an install; its tests are `test/ide-js.test.mjs`, in `test.bat`, and its command-line cases are in `scripts/lib/cli-cases.mjs`. What to run on it after a new BETA is in [WIP.NewBeta.md](WIP.NewBeta.md).

## Getting at the `.twin` sources

[scripts/impexp.mjs](scripts/impexp.mjs) unpacks any `.twinproj` an install ships without
opening the IDE (`node scripts/impexp.mjs export <some>.twinproj <out-dir>`). On BETA 1010 that yields **820 `.twin` files**: 661 from the sixteen
packages under `packages/`, and 159 from the thirty-two sample and template projects under
`projects/` (`addins/` holds no `.twinproj`). The compiler accepts all of this code, which
makes it the strongest available evidence for what is legal syntax.

The tooling unpacks and packs in process, through `unpackProject` and `packTree` in
[scripts/lib/tb-project.mjs](scripts/lib/tb-project.mjs), which call impexp's
`exportProject` and `importProject`: the census, `tbbuild --build`,
`tbrun`, `check_examples`, `sweep_attributes`, `bug_repro`'s `pack`, and the add-in and IDE
lanes. The compiler executable's `export` verb writes the same tree: the two
unpack the install's sixteen packages and thirty-two samples to identical trees, 1,633 files
byte for byte.

Only `bug_repro`'s `cli` mode, which runs a reproducer's own command line, and
`test/ide/export.test.mjs` run the executable's `import` or `export`. The tooling does not,
because:

- `import` exits 999 and writes nothing on a tree whose top-level `Packages` folder holds a
  folder, which is any project that embeds a package (twinbasic/twinbasic#841). The
  install's Samples 8, 17 and 23 and the VBCCR template are such projects; Sample 23 then
  fails its own build, because it has no `Sub Main`.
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
nothing, and still exits 0. Given backslashes, `export` creates every missing level (tested
three deep). The project path must be a full one, because `export`
prefixes it with `\\?\`. And **redirect stdin** when looping (`</dev/null`), or the
executable consumes the loop's input and the second iteration never runs.

The samples matter as much as the packages: several constructs appear in exactly one sample
and nowhere else. `[PopulateFrom]`'s only real use in the whole corpus is in Sample 22, and
the only prose anywhere explaining `[WithDispatchForwarding]` is a comment in Sample 5.

**Export settles what the pages cannot.** Every form code-behind in the shipped samples is:

```
[Description("")]
[FormDesignerId("EAEAEAEA-EAEA-EAEA-EAEA-EAEAEAEAEA02")]
[PredeclaredId]
Class ChildBlue
    Private Sub Cascade_Click()
    ...
End Class
```

So a form's `.twin` file **is** a `Class` with designer attributes, a page that wraps
its samples in one is right, and a bare-handler page shows an excerpt. `Form_Load` is what the
samples use; `UserForm_Initialize` appears in none of them.

## Censusing every attribute at once

[scripts/census_attributes.mjs](scripts/census_attributes.mjs) exports every package of the
current install (cached by build number) and reports, per attribute, **which enclosing
construct and which kind of declaration it decorates**.

```sh
node scripts/census_attributes.mjs --out census.md
node scripts/census_attributes.mjs --attr Hidden          # one attribute
node scripts/census_attributes.mjs --attr Hidden --dump-sites sites.json
```

Against BETA 1010: **661 files, 9,788 attribute sites, 55 distinct attributes**, and every
one of the 55 is already in `Attributes.md` --- the "used but undocumented" section comes
back empty. Seventeen documented attributes are used by no package. That is not a defect, but
the census offers no evidence for their `Applicable to:` lines, and a probe is the only
check available.

The census unpacks with impexp, which throws on a failure, so a partial export is never
scanned as though it had finished: a package that fails is removed from the cache and left
out of the census.

**A census and the compiler disagree in both directions.** The corpus contains no use of `[Hidden]` on a whole `Class`, yet the compiler accepts one; it
contains plenty on Class and Interface *members*, and the compiler refuses the same
attribute on the `Interface` lines inside a `CoClass` (TB5155). Neither fact is reachable
from the other tool. `gen_attribute_probes.mjs` records the converse trap under
`[RedirectToStaticImplementation]`: a census grouped by *declaration keyword* said "a
Property Get, a Function and a Sub", and the probe returned TB5155 because all 82 uses are
inside an Interface. Group by enclosing construct.

**How a sweep of this corpus gets a wrong answer**, each measured and each a comment in
the file:

- A **line matcher misses 292 of 7,604 attribute lines (3.8%)**, because
  `[Description("..." & vbCrLf & _` closes several lines later. The miss is silent, so the
  count still looks plausible.
- An attribute list is **comma-separated** --- `[DispId(126), Hidden]` --- and DAO.twin
  writes most of its `Hidden` uses that way.
- **Argument text has to go before the comma split**, or `[Description("Returns an array
  of child controls, given the container")]` contributes an attribute named `given`.
- An **escaped identifier is spelled like an attribute**: `[_HiddenModule].Foo`,
  `[_MAX] = 0`. The tail after the `]` separates them: an attribute is followed by a
  declaration, an escaped identifier by `.`, `=` or `(`. An Enum member may *be*
  one --- `Report.twin` declares `[ ]`, `[A4 Portrait]`, `[Letter Landscape]` as member
  names --- and **a bracket group alone on its line in an Enum body is always a member,
  whatever is inside the brackets** (BETA 1010): `[Hidden]` is the member `Hidden`,
  `E.[Hidden]` and `E.Hidden` are 0, `[Description("x")]` is a member of that name, and
  `[NoSuchAttribute]` too. Code after the group (`[Hidden] Red = 5`) is refused, TB5182 at
  `Red`. So the census records no attribute for such a group (`scripts/lib/census-scan.mjs`,
  probes in `check_twin_parsers.mjs`), the 35 `[_]` members VBCCR's `LongPtr` Enum declares
  in the samples included.
- **A comment can sit anywhere**: inline `/* voffset &H00A8*/ Property Get X()` before a
  declaration (DAO.twin), a trailing `' NOTE: ...` after a `]`, a whole `'` line *between*
  two attribute groups (VBA/Strings.twin; 142 sites), or a `#If` between an attribute and
  what it decorates (DTPicker.twin).
- **The block stack is where silent misattribution lives.** Four UDTs declare a field
  called `Type As Long`, which reads as an opener that never closes and swallows the rest
  of the file --- one put 368 `Declare`s inside a phantom `Type`. `Module [_HiddenModule]`
  names its block with an escaped identifier, so a bare-identifier pattern misses the open
  and its `End Module` 1,277 lines later pops somebody else's block. `NotDispatchable`
  is a modifier, and a modifier the list does not know has the same effect. An
  `Interface X` line inside a `CoClass` is a **member reference with no body**; pushed
  as a block it eats the `End CoClass` after it (31 files).
- **Do not assume a row is impossible.** `Type / DeclareWide` looks like proof of a stack
  fault and is a real construct: `CustomControls.twin`'s `Type SerializeInfo` has a dozen
  `DeclareWide` members.

Anything the census cannot resolve is **reported, never bucketed**: a census that hides its
own confusion publishes a wrong number with nothing to notice it by. The bar is an
unresolved count of **0**, which it currently is; a non-zero count is a scanner bug, not a
corpus oddity.

## Sweeping every attribute at every site

A census says where the packages *use* an attribute, and `gen_attribute_probes.mjs` probes
only the targets `Attributes.md` already claims, so an entry that is too short stays too
short: an entry written from the two targets someone tried, a Sub and a Const, says
"constants in a Module" and never meets the API `Declare` the attribute also takes.
[scripts/sweep_attributes.mjs](scripts/sweep_attributes.mjs) asks every question --- every
name (the page's, the compiler's token table's, `--names`) at each of about 60 sites in
[scripts/lib/attribute-sites.mjs](scripts/lib/attribute-sites.mjs), in each argument shape ---
and lays the answers against the page. Its reader-facing description is
[Tools and Scripts](docs/Documentation/Tools-Samples.md#sweep-attributes); this is why it is built as
it is.

**Against BETA 1010: 34,648 probes in 126 builds, 189 s on four lanes, with no crash and no
interference.** That is the whole matrix; nothing in it is slow enough to need sampling. **A run of one name is a
minute or a few, not always one:** an attribute the compiler allows once per project
(`[RunAfterBuild]`, `[RunBeforeStartupObject]`) goes in one probe per batch, so it needs
about a hundred builds by itself.

**The token table is a string, and it holds the names you cannot guess.** The compiler binary
has one 2,514-character run of 263 pipe-separated identifiers, from `On|Off|Explicit` to
`UserDefinedTypeIsAnAlias`, with `DllExport|ComExport` in the middle of it. It mixes
keywords, attributes and object members (`Debug`, `Circle`, `PSet`), so a name in it is only a
candidate. Swept, exactly one name the page did not document was accepted anywhere:
`[PropertyPage]`, at eighteen sites, all of them members of a Class or an Interface, with a
String argument only (any other is TB5163), and it has an entry. The other 195 are refused at
every site.

**What the sweep has to get right, each of which gives a wrong report when missed:**

- **`parseCli` camel-cases its keys.** `values["dry-run"]` is `undefined`, so `--dry-run` is
  ignored and a "dry run" becomes a full four-lane sweep. Read `values.dryRun`; run a new
  tool that takes a hyphenated option once with each of them before trusting it.
- **A control must be refused for a site to mean anything.** An unknown name is built at every
  site, and a site whose control *compiles* is voided. An Enum body accepts any own-line
  `[...]` --- `[ClassId("guid")]` and `[Hidden(True)]` included --- because the line is a
  member, not an attribute (BETA 1010: `E.[Description("x")]` compiles and is 0, so such a
  group is a legal member name), and nothing accepted there is evidence. Inline,
  `[Name] X = 1`, the line is the member `[Name]` followed by text the parser has no
  handler for (TB5182, at `X`), so the compiler refuses every attribute, `[Hidden]` included,
  though the page documents it on an Enum member. An Enum member target is therefore reported
  as one the sweep cannot test, which is true. A local variable is different: an own-line
  `[Name]` in a Sub is a *call* statement, so that variant is dropped and only the inline one
  is kept.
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

**It finds compiler crashes the documentation never would:** a crash in a batch is
isolated by halving down to one probe beside the canaries.

**Read the report's "accepted at most sites" section before believing an acceptance.**
`[Description]` is taken at 53 of 61 sites and `[Hidden]` and `[Restricted]` at 42: either
they apply nearly everywhere or the compiler tolerates what it does not check. The sweep
cannot say which, and neither can a clean build, which is also why *accepted but not
documented* is a list to read and not a list to copy into the page.

### The accepted sites already judged

Every *accepted but not documented* site of the BETA 1005 sweep was judged by asking what
the attribute does there against a control without it: the type library of an ActiveX DLL
built with `project.dllRegisterAfterBuild: false` and dumped with TLI
(`C:\Windows\SysWOW64\cscript.exe` and `TLI.TypeLibInfoFromFile`, since `tlbinf32.dll` is
32-bit), diagnostics from `tbbuild`, and output from `tbrun` and `tbrun --exe`. Where it did
something, the page names the site. **The sites below were accepted and did nothing, or
nothing anyone could see, so the page leaves them out; a later sweep that lists them again
is not news.** Read a new sweep's list against this one and judge only what is not here.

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
says to unpack it; an install kept anywhere else needs `--ide` or `TB_IDE`. Exit codes are 0
clean, 1 the project has errors, 2 the harness failed or the project file cannot be read, 3 the
compile never settled, 4 the project crashes the compiler.

**A project file the IDE cannot read is refused before an IDE starts.** `tbbuild` reads the
container with impexp's reader (`checkProject`, in
[scripts/lib/tb-project.mjs](scripts/lib/tb-project.mjs)) and exits 2 within a moment,
naming the file and the fault. Without that, the IDE gives exit 0, a clean compile with no
rows, after the whole `--timeout` (66 s at `--timeout 60`) for an empty file, a file cut off
halfway and a file with its first byte changed, and exit 3 for a text file. The IDE answers
such a file with a message box, which nobody can see or answer on the private desktop. The
status bar never settles, and a wait that ends at its deadline is read as a compile with no
diagnostics, because `waitForCompile` does not report that it ran out of time. Only the
container is checked: a file that reads as a project and that the IDE still cannot load is
not covered. `launchOnDesktop`'s `dialogs: "close"` can record a box, but only by pressing OK
on it, `launchIde` does not ask for it, and the job it matches boxes against is absent under
`--keep`. Making `waitForCompile` say that it ran out of time would cover every such wedge,
and is not done.

`--show` and `--hide` override `TBBUILD_SHOW` for one run.

**How it works:** the IDE's user interface is a WebView2 page, WebView2 honours
`WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS`, so the IDE starts with a Chrome DevTools port and is
driven over CDP. The diagnostics come from the IDE's own *copy compilation error report*
walk, minus the clipboard write, so the text is exactly what that command would hand a human.
The CDP client is [scripts/lib/tb-cdp.mjs](scripts/lib/tb-cdp.mjs) --- raw rather than
puppeteer, because a pending `alert()` blocks the renderer and puppeteer's `connect()`
handshake talks to the renderer, so it hangs on exactly the state that needs recovering.

**How the wait for the compile ends.** Nothing in the IDE's window says that a compile has
finished. The harness watches the window --- the compiler's status, the four counters and
the Problems panel --- and the IDE page's own traffic through CDP. It stops once the traffic
shows the compile has ended and the window agrees: the same four counts, and a row in the
panel for each. Three rules keep that from ending a wait too soon:

- a compile that had already ended when the wait began does not count, so a wait that follows
  an Apply or an edit takes the compile after it, not the one before;
- a compile is believed only once it has been the latest for 300 ms, because every keystroke
  starts a compile of its own;
- a compile from before the compiler restarted --- after a crash, a change of target or the
  restart button --- never counts.

A project whose traffic never shows a compile ending falls back to waiting for the window to
read OPERATIONAL and stand still for five seconds, and so does a page that a dialog has
blocked. The reproducer `interface-extends-itself` is one such project: its compiler never
reports a result at all. The traffic wait takes about five seconds less per project than the
fallback: `tbbuild` on a one-file template takes 6 s, and a full `examples.bat` about 190 s
(2,660 samples on four lanes, BETA 1010).

**The mechanics are one library, [scripts/lib/tb-ide.mjs](scripts/lib/tb-ide.mjs)**:
starting the IDE, attaching, waiting for the compile, reading the diagnostics and the DEBUG
CONSOLE, clicking, building, and ending the process tree. `tbbuild` and `tbrun` are command lines
around it, and the add-in test runner ([WIP.HelpAddin.md](WIP.HelpAddin.md)) is built
on it.

**A build is also a function, [scripts/lib/tb-build.mjs](scripts/lib/tb-build.mjs)'s
`compileProject`**, which is `tbbuild` without its command line and returns
`{code, message, rows, counts, dialogs, crashFiles, ...}`. `check_examples` and
`sweep_attributes` call it rather than start `tbbuild` as a subprocess: a subprocess costs no
speed (about 100 ms against an IDE start of about 10 s), but a harness failure and a compile
error would both arrive as an exit code. Running in one process gives these rules:

- **The function never tidies the registry and never exits.** The caller owns both; a tool that
  builds many projects calls `startTidy` once, and `tbbuild` does it for its one.
- **It ends its IDE with `shutdownIdeAsync`.** `shutdownIde`'s `taskkill` and its wait hold the
  event loop still (up to five seconds), which with four lanes lets the others' CDP timers run
  out with their answers unread in a socket. The sync version stays for the paths that end in
  `process.exit()`.
- **An uncaught exception ends every lane's work, not one child's.** `exitOnCrash(cleanup)` runs
  a cleanup first; `sweep_attributes` uses it to write the report of what it had learned
  (`salvage`), and `tb-cdp` drops a frame that is not JSON instead of throwing from an event
  callback.
- **The name.** tb-ide exports a `buildProject(c)` that builds an exe through an open
  connection, and the notes below mean that one; `compileProject` is the compile-only function.
- **Resolve a relative project path before comparing it.** The IDE is given the resolved path
  and echoes it back, and the wait loop compares that echo with the argument; with the
  argument as typed, `tbbuild clean.twinproj` waits out its whole timeout and exits 3.
- **`tbrun` calls the library directly and never runs `tbbuild` as a child.** As a child
  without `--ide` passed on, the build could find a different install from the one `tbrun`
  packed with, and print the child's `ide-pid:` line for an IDE already killed.

**Do not use `--buildAndExit32` instead.** `parseCommandLine()` reads it (and refuses
Personal Edition by name), but **it writes nothing to stdout or stderr**, exits 0 with the
`.exe` written when the error is in code nothing calls, and for an error the build reaches ---
an unknown procedure or type, an undeclared variable, no `Sub Main` --- never exits: it sits on
a "Please wait…" dialog at 100% (the BUGS-TO-REPORT entry on `--buildAndExit32`).

**Why a private desktop.** The IDE calls `HostForceFocus()` from its own `window.onload`, so
no window style keeps it from seizing the keyboard, `start /min` included. A process on
another desktop has no foreground to take, and the compile does not care whether anything is
on screen.

The desktop is the one piece of the harness that cannot be JavaScript, because it is
`CreateDesktop` plus `CreateProcess` with `STARTUPINFO.lpDesktop` --- and the job object
calls ([The IDE runs inside a job](#the-ide-runs-inside-a-job)) --- and Node has no FFI
without a native addon.
[scripts/lib/tb_windows.py](scripts/lib/tb_windows.py) holds those calls, through Python's `ctypes`
and its standard library alone (owner, 2026-12-15: rather Python than PowerShell, which it was until
then, with a C# helper compiled at each start: a launch took 0.6 s and takes 0.14). `tb-ide.mjs` runs
`tb_windows.py launch <JSON>`, one process for each program: the program's job is its handle's, and
`tbbroker` is given its pid to hold the slot for, so the two end together. The JSON is what
`launchOnDesktop` was given: the program and its arguments, `cwd`, `stdout` and `stderr` (files for
the program's output and error), and `dialogs: "close"`, which
polls the private desktop every 250 ms for visible `#32770` boxes belonging to the program or
its job, prints each as `dialog <base64 of JSON {title, text}>` and presses its OK button:
`bug_repro`'s `cli` mode uses it for a compiler that opens a modal box on a damaged project.
The program's working folder is its own when `cwd` is left out; `check_impexp_parity.mjs` sets it so
that the built impexp exe runs in the scratch folder of its commands.

**Python is asked for its own path once** (`pythonExe`), and that program is what runs: `python` on
the `PATH` can be a stub that starts the real one and waits for it, and ending the stub would then
not be ending the launcher. `$PYTHON` names another.

A launch that fails prints no pid, and its cause as one line on stderr, which `launchIde`
reports. The error is read by `ctypes` as the call returns (`use_last_error`), since the interpreter
makes calls of its own before the next line runs.

Rules about the harness, each a comment in the file:

- **Pass the project on the IDE's command line, and spawn with an argv array.**
  `parseCommandLine()` splits the raw command line on `" "` and pushes every token, so a
  *trailing space* becomes an empty second file argument and the IDE refuses the launch with
  `Bad command line syntax.` PowerShell's `Start-Process` appends exactly that space;
  `spawn(exe, [path])` does not. Loading through `root.loadProject` afterwards also works, but
  lets the IDE's no-project startup run first and flashes the splash and the New/Open Project
  dialog on screen.
- **Read every severity out of the problems panel, not the IDE's error-report helper.**
  The helper's walk calls `generateCopyPasteTextForProblem(node, true)`, and that second
  argument is an *errors-only* filter --- the function's body is `if (t && severity !== 1)
  return;`. The panel also hides hints and info by default (`hideGroup3` / `hideGroup4`).
  Reading through the helper, `rows` holds only errors while the status-bar counters hold all
  four, and the invariant below is **unsatisfiable on any project with a warning**: 0 errors
  and 2 warnings read as `0 rows against 0/2/0/0` and exit 3, which looks like a compile
  that never settled. The walk therefore clears the four group flags, reads severity, line
  and character straight off each node's custom data, and restores the flags --- all inside
  one synchronous evaluate, so the IDE never renders the intermediate state. This is the
  same lesson as `tbrun`'s DEBUG CONSOLE reading: **read the panel's backing data, not the
  view the IDE renders for a human.**
- **Read the counters and the diagnostic rows in one `Runtime.evaluate`.** Read as two calls
  they race: the compile can finish between them and give two diagnostics beside a zero error
  count. The harness refuses a sample where the two disagree rather than reporting either
  number.
- **Files of one base name are listed in the order of their full names** (`orderSameNamedFiles`
  in `scripts/lib/tb-ide.mjs`, in `compileOutcome`, so `tbrun` and `tbbuild` alike). The panel
  lists files by base name and puts a file whose name it already holds before the other, so two
  files of one name (WinReg embeds WinDevLib twice: `wdAPIComCtl.twin` under
  `/Packages/WinDevLib/` and under `/Packages/WinReg/Packages/WinDevLib/`) come in the order
  their diagnostics reached the IDE: on BETA 1042, the nested copy first. tblaunch, a client of
  the compiler's own sockets, receives them the other way round and cannot see the IDE's order,
  so both tools break that tie by the full name (the owner, 2026-11-14; tblaunch's contract 20).
  Every other row keeps the panel's order.
- **Watch for the compiler going down, in the DEBUG CONSOLE and not in the status bar.**
  twinBASIC runs the compiler in the same process as user code, so a probe can crash it, and
  the IDE then restarts it three times before giving up. Untreated that is a silent
  two-minute wait; treated it is exit code 4. **Watching the status bar is not treating it.**
  The status does flap to UNAVAILABLE on the way, but the whole crash-restart cycle takes
  about 1.3 s against a 1 Hz sample, and after the third restart the IDE leaves the status at
  OPERATIONAL with the counters at zero --- byte-identical to a clean build. A 275-file
  project reads `0 errors, 0 warnings` and exit 0, reproducibly, while its quarters
  report 129, 0, 294 and 448 errors. The console is the record that sampling cannot miss,
  because nothing removes an entry from it: `NATIVE EXCEPTION` and `restarting from
  MEMORY`, three times over, with a thread dump naming the file being parsed from the second
  crash on, and that file is what the exit-4 message reports.
- **Poll for the crashed file's name; the first crash never carries it.** Only a compiler in
  TRACE-MODE writes the thread dump that names the file, and the IDE switches that on in
  answer to the first `NATIVE EXCEPTION` and passes it to a compiler as it starts, so the
  restarted compiler's crash is the first to name one. A single re-read of the console after
  the crash misses the name 31% of the time (measured: the second crash comes 1.6 to 1.9 s
  after the first on an idle machine, 1.8 to 3.0 s with four IDEs compiling at once).
  `awaitCrashName` polls instead, every 250 ms for up to 5 s: it misses none and needs
  at most 3.25 s; the add-in lanes' `closeProject` uses it too. If a run ever has a second
  crash without a name, the third crash names the file as well, but under four lanes it came
  as late as 6.4 s, after the poll has given up.
- **Kill the process tree, forcibly.** An IDE showing a modal ignores a normal close, and the
  launcher is not the process holding the compiler, so `taskkill /T /F`. A tree kill still
  misses a process started while it runs, which a compiler restart can be; the job the IDE
  runs in is what catches that ([The IDE runs inside a job](#the-ide-runs-inside-a-job)).
- **Give each probe project its own `project.id`.** Two sharing one confuses the IDE's
  recents list.
- **Adopt the IDE's pid; do not assume it is the child.** Launched through the desktop
  helper the IDE is not a descendant of anything the harness spawned, so the helper reports
  the pid on stdout and the harness kills that.

### Why it drives the WebView rather than the compiler directly

The compiler has websockets, and a harness could talk to them without the browser. **It can
be done, and the harness does not do it yet.** The IDE is three processes, and their command lines say how they relate:

| process | command line | role |
|---|---|---|
| `twinBASIC.exe` | `<project.twinproj>` | shell; hosts the WebView2, and the only one given the project |
| `twinBASIC_win32.exe` | `--ide=<shell pid>` | serves `ide/` over HTTP on an ephemeral port |
| `twinBASIC_win32_noDEP.exe` | `--compiler=<window handle>` | the compiler; the page talks to it over websockets |

The page's websockets carry everything the window shows about a compile, the diagnostics and
their counts included.

**The compiler chooses its own address and key, and tells the process that started it.** So
a program that starts a compiler itself can connect to it, and `--compiler=` need not name a
real window for a compile or a build.

What stands in the way is the work the page does over those connections. It loads the
project, gives the compiler every package the project needs, answers what the compiler asks,
and works out when a compile has finished. A client without the WebView has to do all of
that itself, in a protocol that is the IDE's own and may change with any beta, while the IDE
always speaks its own build's. So the harness drives the IDE.

Watching the page's traffic is another matter: CDP shows it to the harness with no key, and
the wait for a compile ends on it (*How the wait for the compile ends*, above). The
diagnostics still come from the IDE's own report walk.

### One IDE per project, or one per lane

A tool that builds one project gains nothing from keeping its IDE. For one that builds a
hundred, the IDE's start is most of what it pays: **6 to 8 seconds per
project, and flat in project size** --- a one-file template and the template that carries the
whole of VBCCR both land at about six seconds. In a full `examples.bat` run on four lanes
(BETA 1010), each project's start and teardown took 1.94 s beside its compile wait. Time it
before quoting it.

**The switch is the page's own File > Open Project** (`IdeSession`,
[scripts/lib/tb-session.mjs](scripts/lib/tb-session.mjs)). `openProject()` calls
`hostAppObject.OpenProject` (a native file dialog, which nobody can answer on a private
desktop) and then `closeProjectSafely(() => root.loadProject(path))`. The session replaces
`hostAppObject`, for that one synchronous call, with an object whose `OpenProject` returns the
path, and puts the real one back in the same evaluate. `closeProjectNow` ends the old compiler
(`root.forceTerminate`), and the restart's `isClosingProject` branch clears the console, unsets
`projectFilePath` and runs the callback, which loads the new project in a new compiler. A changed
project first gets the page's own HTML modal (*Save now?*), which the session answers Discard
Changes; no switch in the measurements below found a project changed (0 of 158). File > Close
Project (`tbProject_Close`) sends the compiler nothing and ends it with `taskkill`.

**`root.loadProject` called over CDP is not a switch** (BETA 1010, the shipped IDE and tblaunch
alike): it skips `closeProjectSafely`, so it sends a second LoadProject on the compiler
connection that still holds the old project. The page loads the new project's saved state, but
the tree keeps the old project; the page stays responsive and shows no dialog. The page also
holds about 90 `debugger;` statements, `openProject`'s callback among them: a CDP client with
the Debugger domain enabled stops at them, which looks like a hang.

**Measured** (BETA 1010, the 74 batch projects of a full `examples.bat` run, and a set of
probe projects: errors, an embedded package, a compiler crash, `[RunAfterBuild]` runs that
print, raise an access violation, run `End` and raise an unhandled error). Every project gave
the same diagnostics and run output after a switch as in a fresh IDE, with the resets below. One after another, the 74 took 351 s in fresh IDEs and 213 s in one IDE; on four
lanes at once, 134 s (the `examples.bat` run itself, 71 of them) against 72.6 s. In a switch the
new compile starts about 1.4 s after `openProject()`. Over 74 switches the IDE's processes stayed
at 13, its working set between 0.99 and 1.25 GB with no trend, its temp folder at 2 or 3 files; a
`Static` in a `[RunAfterBuild]` Sub read 1 on every visit, since each project has a new
compiler process; the registry's association, `IDESettings` and recent list were unchanged.

**What a project leaves in the IDE, and the session undoes before each switch:**

- **Safe Mode.** After a compiler crash loop the build box reads `nocompile`, and the page's
  `loadProject` keeps the target when it does: every project opened after it read as a crash. The
  remedy (owner): close the project, set the box to win32 with no project open, then open the
  next (0.22 s). The compiler's pid does not change when the box is set with no project open, so
  nothing waits for one. A project that put the IDE into Safe Mode crashes back into it when it
  is opened again, so it never is; a bisect half is another project and goes to the same IDE.
- **TRACE-MODE.** Any native exception, at compile or in a run, sets the page's `g_TraceMode` for
  the rest of the session, and each new compiler starts with it (`RequestPreInitialize`). A later
  crash then prints a thread dump where a fresh IDE prints two `[IDE] auto-activated TRACE-MODE`
  lines. The session sets it back to false: the Help menu's toggle without its restart.
- **The harness's own page state.** `keepClears` starts a new record on each call
  (`tb-ide-console.mjs`), because the close clears the console and that clear is the last
  project's. `compileProject` reports the page's dialogs from a mark it takes after the switch.

**When the session gives its IDE up.** A switch that fails (the page does not answer, the IDE
has ended, `openProject()` did not ask for a path), a harness fault (2) and a compile that never
settled (3) end the IDE by its pid, and the next project starts cold. A project opened by a
switch that ended in a harness fault, or that the IDE never reported open, is built again in a
new IDE before its result counts. A compile that met its limit after the project opened is not:
WinReg's batches meet it in a fresh IDE as well. A compiler crash (4) is recovered in place: the
project is closed at once, so that its compiler stops restarting.

**Runs at once do not collide**, because each has its slot (a private desktop, and the number
its WebView2 user-data folder, temp folder and work folder are named by) and a DevTools port
Windows picks. A fixed port would collide: Windows hands out ports from 1024 up on the dev
box, so a compiler's or a browser's socket can sit on one. Three projects took **26 s one
after another, 10 s at once**, each run reporting its own diagnostics.

**A port given with `--port` that another IDE holds is refused.** The harness attaches to
whatever page answers on its port, so an IDE already there would be the one read and
operated. `launchIde` binds a given port for a moment first, and gives up after ten seconds
with a message saying which port and why. A port Windows picks needs none of that: no other
socket can have it.

### Capturing what a probe prints, not just whether it compiles

[scripts/tbrun.mjs](scripts/tbrun.mjs) answers *what does this print* (for example the width
of a `Debug.Print` print zone). It stages a copy of an exported tree
([scripts/lib/tb-project.mjs](scripts/lib/tb-project.mjs), which the add-in harness shares),
pins the build path in it, packs it, compiles it as `tbbuild` does, clicks Build, then reads
the DEBUG CONSOLE back over CDP; the IDE runs the probe's `[RunAfterBuild]` Sub once the exe
is linked. Reader-facing documentation is the [`tbrun.mjs` entry in
Tools-Compiler.md](docs/Documentation/Tools-Compiler.md#tbrun). The default `${SourcePath}\Build\...` path opens no dialog: a
project opened from a `.twinproj` with it builds, and the compiler makes `Build\` itself
(BETA 1010 and 1007, packed by `impexp` or from the template, in a new folder, built twice).

Rules it follows:

- **`element.click()` on `#buildIcon` does nothing.** It is a plain DIV behind the IDE's own
  pointer handling and needs real `Input.dispatchMouseEvent` presses at its centre.
- **Build is pressed through `pressBuild` (`tb-ide.mjs`), which waits up to 60 s for the
  page globals `licenceIsSet` to be true and `lockUICount` to be 0.** `tbBuild_Start` waits
  only about five seconds for the compiler to answer the licence key's validation, which
  `afterSocketsAreConnected` resets on every compiler connection, and then writes "[BUILD]
  failed due to licence error" and builds nothing. `#appOverlay` is a transparent element
  over the whole page, shown while `lockUICount` is above zero: by every modal dialog, the
  "Compiling..." and project-loading progress dialogs among them, and by an open menu. A press
  then fails with "its centre is covered by #appOverlay". A licence still unset after the wait throws; an overlay still up is
  left to `click`, which names it.
- **A click that fails saves a picture of the page** (`pagePicture` in `tb-click.mjs`, CDP
  `Page.captureScreenshot`, which works on the private desktop) under `%TEMP%\tb-click\`, and
  its error names the file.
- **Read the console's backing array, not the pane.** The DEBUG CONSOLE is a
  `createListView()`, which keeps only the rows that fit in the DOM, so scraping its
  `innerText` returns the *tail* of a long probe and looks exactly like a complete capture
  (a probe printing 120 lines came back with 11).
  `debugConsoleContent.dataNodes` is the whole log (`addItem()` appends and nothing ever
  removes, so only `Debug.Cls` empties it), and the walk `tbrun` does over it is the IDE's
  own *Copy All* minus the clipboard write. The timestamp comes off in the same step,
  because it is a nested `<span>` in each entry rather than a line of its own, so `--raw`
  is a different slice of that string. Do not "fix" the truncation by turning *Show
  Timestamps* off: that option only sets a CSS variable, and the row budget does not move
  --- see [WIP.ExamplesBuild.md](WIP.ExamplesBuild.md) for the measurement.
- **A probe must start with `Debug.Cls`.** The IDE logs its own build to the same console
  and the linker writes there *after* the build, so without a clear you capture your output
  interleaved with `[LINKER]` lines. The script warns rather than guessing which lines are
  yours.
- **A failed build is not output.** A build that fails after a clean compile never runs the
  probe, and the IDE's own log stays in the console: `[BUILD] Starting...`,
  `[LINKER] FAILED`, `[BUILD] failed`. `tbrun` exits 2 on any line `buildProject`'s `BUILD_FAILED`
  matches: `[BUILD] failed`, `[LINKER] FAILED`, `[BUILD] ERROR` and `[LINKER] compilation
  (codegen) error`. The codegen case builds with `[LINKER] SUCCESS`: a `[RunAfterBuild]` Sub
  that shifts a `Single` (BUGS-TO-REPORT.md) adds `[BUILD] Executing 'DocSamples.Probe.Run'...`
  and the codegen line to the console, and nothing in the Sub runs.
- **A callee's code-generation failure is erased by the probe's own `Debug.Cls`.** When the
  failing shift is in a procedure the probe calls, the codegen line naming that procedure
  comes straight after the `[BUILD] Executing` line, before the probe's first statement runs.
  The probe's `Debug.Cls` erases it, and the probe prints what comes before the call and stops
  there. (BETA 1010: with `Debug.Cls` the probe prints exactly its lines; without it
  `tbrun` warns and the build log lines precede them.) So `tbrun` wraps the page's global `clearDebugConsole()` before it presses Build,
  and keeps what each clear erases (`keepClears` in `tb-ide-console.mjs`). A `BUILD_FAILED`
  line in that record after the last `[BUILD] Executing` line exits 2, naming the line and
  printing the partial output. `main.js` calls that function by name from the compiler's
  `event_clearDebugConsole`, which `Debug.Cls` raises, from the pane's Clear command, and on
  closing the project; no other path that empties the console is known. The IDE does not
  clear the console when a build starts, so the probe's first `Debug.Cls` erases the build log
  from `[BUILD] Starting...` on. `event_clearDebugConsole` writes an empty line after its
  clear, so the record of a second `Debug.Cls` begins with one.
- **`tbrun` exits 4 when the compiler crashed**, as `tbbuild` does. A crash and a failed
  build after a clean compile are different faults with different remedies (rerun the
  second, isolate the probe for the first), and `check_examples` isolates a sample on
  `tbbuild`'s 4. `tbrun` exits 3 for no output at all, and 2 for a compile that never
  settled, which `tbbuild` reports as 3.
- **`tbrun` exits 5 when the probe ended before it returned.** The quiet period cannot see
  it: on BETA 1010, `Err.Raise` with no handler in a `+llvm` procedure ends the run with
  nothing in the console. `End` does the same, and so does an unhandled error in plain code,
  with `tbrun` taking the run as over after the 8 s quiet period (17.0 s against 9.1 s for a
  probe that returns, one run each on BETA 1010). `lib/tb-probe.mjs`'s `wrapProbe` moves the attribute, blanked to spaces so
  diagnostics keep their positions, to a Sub appended to the same module, so a Private probe
  Sub can still be called; that Sub prints a sentinel after the call. A probe that leaves a
  form loaded returns too: the IDE then prints `[DEBUGGER] Waiting for remaining forms to
  close...` after the sentinel, which `sentinelIndex` allows and `tbrun` prints (BETA
  1010). `check_twin_parsers` has fixtures for both.
- **An unhandled error in plain code stops the run at the IDE's error panel**, which waits
  for a person, so `captureRun` ends the wait once the panel is open and `tbrun` names the
  error (exit 5). The page holds the panel's text in `activeDebuggingErrorHeader` and
  `activeDebuggingError`; `clearDebuggingCallframe` resets `activeDebuggingFrameId` and not
  the text, so a set frame is what says the panel is open (BETA 1034). The erased Executing
  line is looked for on every poll of the build, not only when the console changed: for a
  probe that prints nothing first, the build, its `Debug.Cls` and the stop can all fall
  between two polls, and the console then reads as empty before and after.
- **`tbrun --exe` exits 6 when the exe exited with a code other than 0**, when the event
  log records that it faulted, when it opened a box, or when it was still running at
  `--timeout` and was ended. A run that would exit 5 exits 5 first, since the
  IDE's run is the one `--exe` follows.

A reader of the console that is not `tbrun` should **compare the whole console before and
after, not read on from an index**: new text can be appended to an entry that is still open.
`tbrun` re-reads the whole backing array on every poll.

`readConsole`'s `since` does compare, and it is what `buildProject` and `openedUrls` read
with: the mark `consoleMark` takes holds the last entry as well as the count, and the text
appended to that entry comes back as the first line, before the entries after it. The
mechanism is in `ide/main.js`. Everything the compiler's process writes, a program's
`Debug.Print` and an add-in's `PrintText` alike, arrives as an output event and goes through
`debugOutputPartial`, which adds to the last entry in place (`updateItem`) while its line is
open. Output that ends in a line break closes the line, which is why each `PrintText` makes
an entry of its own, and so does `debugOutputLine`, the IDE's own messages, which starts a
new entry. **The IDE escapes that continued text twice**
([BUGS-TO-REPORT.md](BUGS-TO-REPORT.md)), so a probe printing `&`, `<` or `>` after a
`Debug.Print ...;` reads them back as `&amp;`, `&lt;` and `&gt;`, which is also what the
console shows.

`tbrun` settles on the wrapper's sentinel, or else on a quiet period, so no probe has to print
a marker of its own. Probes run concurrently: the workspace and `project.id` are keyed to the
run's slot, so a second run cannot delete the first one's tree. `tbbuild` reports the IDE's
pid as `ide-pid:` in text and `idePid` in `--json`, for a caller that inherits a kept IDE.

`tbrun` also **harvests COM servers a probe leaves behind**, because nothing else can: an
`EXCEL.EXE` from `CreateObject` has `svchost.exe` for a parent, so no tree kill reaches it,
every activation is its own process, and `Quit` does not end one while any reference is
outstanding. The sweep is a before/after snapshot diff restricted to processes that are new,
on an image allowlist, *and* windowless --- a new one that has a window is reported and left
alone, since that cannot be told from a copy the user opened. `--no-reap` turns it off, and
concurrent runs driving the same server should use it and sweep once at the end.

### Running a project's test cases

twinBASIC's own unit-test form is a Module marked `[TestFixture]` whose parameterless Subs
are marked `[TestCase]` and check with the Assert package. **BETA 1010 has no way for a
person to run one.** A `[TestCase]` Sub gets no CodeLens "run" link (an unmarked Sub in the
same module gets one), the IDE's handler for the compiler's `custom/provideTests` request is
an empty function in `main.js`, and the compiler never sent it in the runs here. Called from
`Sub Main` or a `[RunAfterBuild]` Sub, a failed assertion raises -353703420 (`&HEAEAEA04`,
*Assertion FAILED*) and stops the run at the error panel; `On Error` does not catch it, so a
probe cannot count failures itself. (Measured with `tbrun`: the run ends at the first failed
assertion, exit 5.)

**The compiler has a test mode, and `tbrun --tests` uses it.** The CodeLens "run" link sends
the debugger socket `evaluate` with the procedure's name as the expression
(`twinbasic.runCode` in `main.js`). The compiler also reads `isTest` in that request (its
strings list `expression`, `context`, `isTest`, `isStartupExecution`), and with `isTest: true`
it runs the procedure as a test: the response is `success` with no `body.error` for a pass,
and for a failure `body.error` with `body.lineNumber`, the case ends there and nothing stops:

| the case | `body.error` |
|---|---|
| a failed `AreEqual` | `ASSERTION FAILED: the two values are not equal. \r\n Expected: 3 [Integer]\r\n   Actual: 2 [Integer]. ` |
| `Inconclusive "x"` | `ASSERTION FAILED: [INCONCLUSIVE] x` |
| an unhandled `Err.Raise 5` | `(runtime error 5: Invalid procedure call or argument)` |
| an access violation | `(runtime error -2147467259: NATIVE EXCEPTION: ACCESS_VIOLATION)`, line -1 |
| a failed assertion under `On Error Resume Next` | the assertion's message: `On Error` does not hide it |

A case that fails at its first assertion runs no further. The next case runs normally, even
after an access violation. `Debug.Print` in a case writes to the DEBUG CONSOLE. A name that is
not there is `success: false` with a compile-error message. An unmarked Sub runs the same way,
so the attributes matter only to the runner that lists the cases: `scripts/lib/tb-tests.mjs`
finds them in the sources (`[TestFixture]` before `Module`, `[TestCase]` before a
parameterless `Sub`) and refuses one it cannot call. All measured on BETA 1010 over CDP.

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
staged Settings; `--compiler-options` sets any other string. Measured on BETA 1010 with no
per-procedure attributes, one probe in four variants of Settings: **`debugOptions` is what
the `[RunAfterBuild]` run is compiled with.** With `+llvm` there, `Debug.Assert`'s condition
was evaluated 0 times; with it only in `buildOptions`, 1 time, as with neither. A
200-million-step loop took 375 ms with neither, 371 ms with `buildOptions` only, 430 ms with
`debugOptions` only and 445 ms with both, so on this build the speed of a plain loop does not
tell the variants apart. (`+llvm` alone is not `+llvm +optimize`, which took the same loop to
20 ms.)

**`+llvm` is lower case only, in the options and in an attribute.** The launcher session
measured on BETA 1055 that `+LLVM` builds with the default compiler (`Debug.Assert`'s condition
evaluated once, against none with `+llvm`) in each place: `compiler.debugOptions`,
`--compiler-options` and `[CompilerOptions("+LLVM")]` on a procedure. So `asksForLlvm`
(`scripts/lib/tb-llvm-cache.mjs`) matches `+llvm` case-sensitively in all of them, the attribute's
name in any case, and a `+LLVM` takes neither the cache lease nor the licence refusal.

**The licence is in the status bar's `compilerLicence`:** one of `COMMUNITY EDITION`,
`PERSONAL EDITION`, `PROFESSIONAL EDITION`, `ULTIMATE EDITION`, and `tB Licence: ...`
until the IDE knows (`ide/main.js`, BETA 1010). The licence key is in HKCU, so a lane IDE
sees the user's. `tbrun` refuses an LLVM run on the first two, which compile no user code
with LLVM; it cannot be tested with a real Community licence here, only through a fault.

**`--exe` runs the exe on a private desktop**, through `launchOnDesktop`, the part of
`launchIde` that calls `tb_windows.py`, which reports the program's exit code on a
second line (`exit <n>`) once it ends. Nothing reaches the exe's standard output: the
launcher creates it with no inherited handles. So `TbRun.Out` writes UTF-8 to the file
`TBRUN_OUT` names, and to standard output only when there is none. Measured on BETA 1010:
the exit code from `ExitProcess 7` comes back as 7, a hung exe is ended at `--timeout`
with nothing left running, and **the exe never evaluates `Debug.Assert`, with or without
LLVM**, as VB6 drops `Debug` statements from a compiled program.

**An unhandled error in the exe opens a box and waits for it**, so `--exe` passes
`dialogs: "close"`: the launcher records each box and presses OK. Without that the exe
sits until `--timeout`. The box is the only sign of the error. In BETA 1010 a plain exe
shows a box titled with the project's application title, `Run-time error '11' <description>`,
and exits with code 0 once the box is closed; an LLVM-compiled one shows *_TB_ERROR_HANDLER*,
`unhandled error in ProbeMod.Oops` (the module and procedure), with no number or
description, and then dies of an access violation at address 0 (`0xC0000005`). `tbrun` also reads the Application log for a fault the exe
ended on (`lib/win-fault.mjs`), since an exit code need not say it; the record is written
because the launcher, not Node, starts the exe.

**`TbRun.Out` knows it is in the IDE because the wrapper says so.** The wrapper sets
`TbRun.tbrun_InIDE` before it calls the probe; the exe runs `Sub Main`, never the wrapper.
`App.IsInIDE` would say the same, but `App` exists only in a project that references the
VB package or the AppGlobalClassObject package: in any other, `TbRun` fails to compile
(TB5079, `Unrecognized symbol 'App'`) and `tbrun` exits 1 on a probe that is fine (BETA 1010;
either package alone is enough, and the install's Samples 6 and 8 have neither).
Adding that reference to the staged copy would change what the probe's own names resolve
to, and the VB6 idiom, a `Debug.Assert` whose condition sets a variable, fails under
`--llvm`, because LLVM-compiled code skips `Debug.Assert` in the IDE too. A tree with a
`TbRun` module of its own keeps it, and its wrapper sets no flag.

### The LLVM cache server, and the lease every LLVM run holds

**An LLVM build uses a cache server, a process of its own:**
`<install>\bin\twinBASIC_win64.exe --threads=<n> --keepalive=0|1 --cache=1`. Every compiler on
the machine finds it through one machine-wide pipe,
`\\.\pipe\twinBASIC.LLVMCache.Registration.v<n>` (`v6` for BETA 1007 to 1010; the name is read
from the install's compiler DLL), so one server serves every IDE, of any install whose DLL
names the same pipe. A compiler that needs the server and finds none starts it **as its own
child**, so it lives in that IDE's job (kill-on-close, no breakaway: [The IDE runs inside a
job](#the-ide-runs-inside-a-job)). When that IDE ends, the server ends with it, and every other
IDE's compiler writes `[LLVM] The LLVM cache process has terminated abruptly.  Restarting the
compiler...`, restarts and abandons its build. Runs at once without a lease therefore stop with
exit 2 in one of these ways: "the run wrote no [tbx-run] line", "the IDE never reported ... as open",
"the IDE never showed its licence", "timeout: the build started and did not end within ...".

**So every tool that builds with LLVM holds a lease on the server** before its IDE starts,
through `holdLlvmCache` in [scripts/lib/tb-llvm-cache.mjs](scripts/lib/tb-llvm-cache.mjs), over
the library vendored in `scripts/lib/llvm-cache/` (its `README.md` states the contract, and its
`VENDORED.md` the commit it was copied from). When no server answers, the library starts one
detached, outside every IDE's job, under a start lock, so that two tools starting at once start
one server. The server counts the processes registered with it, not their connections; a lease
is a small holder process of the tool's own, registered with the server, and releasing it ends
the holder, as does the tool ending however it ends. The server ends about 15 s after the last
registered process has ended. A server of another install on the same pipe is used: the pipe's
name is the protocol, and BETA 1007 and 1010 share `v6`.

Where the lease is taken, always after the arguments and the install have been checked, with the
install the tool found (`findIde`), never a searched one:

- **`tbbuild`**, for a build with LLVM in it: `--llvm`, or `+llvm` in the project's own compiler
  options, or a procedure's `[CompilerOptions("... +llvm ...")]` (`asksForLlvm`). Released once
  `compileProject` has ended the IDE; a kept IDE's lease ends with `tbbuild`. A compile without
  `--build` generates no LLVM code and takes none.
- **`tbrun`**, for a run with LLVM in it (`--llvm`, a `--compiler-options` string with `+llvm`,
  or the project's or a procedure's own), released in its `shutdown`, after the IDE has ended.
- **`check_examples`**, once for its whole run, when it builds with LLVM (`--llvm`, or a sample
  it builds that turns LLVM on for a procedure): its lanes are in its own process, so one lease
  covers them all, and the server never ends between batches.
- **`bug_repro verify`**, once for its run when a reproducer it runs has `llvm: true`; each
  `tbbuild` and `tbrun` it starts holds its own as well.

A failure to take a lease is a harness failure, exit 2, with the reason. A run without LLVM
takes none. The `--json` reports of `tbbuild` and `tbrun` give the lease as `llvmCache`
(`pipe`, `serverPid`, `started`), or null.

The library starts the server from the tool's own Node process. Node puts a child it spawns
detached in no job, so the server outlives the tool's own job too; a tool started inside a job
that allows no breakaway would still have the server in that job (the vendored README's open
item).

### Timeouts: `test/harness.json`

**Every limit a phase has comes from `test/harness.json`'s `timeouts`**, in seconds, and no
default stays in the code; [test/harness.md](test/harness.md) is the contract (each phase's start
and end, the values, the precedence). `scripts/lib/harness-settings.mjs` reads the file once per
process and resolves a limit: the tool's option, then the variable, then the file. A missing or
malformed file, and a variable that is not a number of seconds greater than 0, is exit 2.

| phase | key | where | option | variable |
|---|---|---|---|---|
| project open | `projectOpen` | `waitForCompile`, from the call to the project reported open | none | none |
| compile | `compile` | `waitForCompile`, from the project reported open to the compile settled | `--compile-timeout` (tbbuild's `--timeout` too) | `TB_COMPILE_TIMEOUT` |
| build | `build` | `buildProject`, the press to linked or failed; `captureRun`, the press to `[BUILD] Executing` | `--build-timeout` | `TB_BUILD_TIMEOUT` |
| compiler run | `compilerRun` | `captureRun`, from Executing; `tbrun --tests`, each case | `--compiler-run-timeout` (tbrun's `--timeout` too) | `TB_COMPILER_RUN_TIMEOUT` |
| quiet period | `compilerRunQuiet` | `captureRun`, from the later of Executing and the last output | `--compiler-run-quiet` | `TB_COMPILER_RUN_QUIET` |
| exe run | `exeRun` | `tbrun --exe` | `--exe-run-timeout` (tbrun's `--timeout` too) | `TB_EXE_RUN_TIMEOUT` |

`tbbuild` has the compile and build options, `check_examples` those and the two run options,
`tbrun` all five; the lanes, `shoot_docs` and `try-help-addin` have none, and read the variables.
A limit that ends a wait is reported as a timeout: `tbbuild` exits 3 for the compile's and 5 for
the build's, `tbrun` 2 for either, and 6 for the exe's. A compiler run that meets its limit is a
run that never returned (`tbrun` exit 5, a `check_examples` finding). The waits that are no
phase keep their numbers in the code: the licence and overlay before a press (`pressBuild`,
60 s), a compiler restart (`awaitNewCompiler`, 60 s), the licence's name (`llvmLicence`, 15 s),
a crash's file name (`awaitCrashName`, 5 s), `waitForCompile`'s 5 s stand-still and 300 ms
early quiet, the two seconds a failure line is given before a build is taken as failed, and the
operation waits of the lanes and `shoot_docs`.
One compile has more than the file's limit: the build of the help add-in with its help archive,
by the `help-offline` lane and `try-help-addin`, gets the file's `compile` plus 20 s
(`ARCHIVE_COMPILE_MS` in `scripts/lib/tb-addin.mjs`, through `Lane.addAddin`'s `timeout`). The
archive (90 MB on 2026-12-19) holds the compiler's start, 6 to 7 s on BETA 1063, and the wait then
stands still for its 5 s, because a project this large is not followed on the wire (next).

**A project over 75 MB costs the DevTools connection, not the IDE.** The compiler sends the page
the whole project in one websocket frame, as base64, and `Network.enable` passes every frame on to
us as base64 again, so the message is 16/9 of the file. Node's WebSocket closes the connection at a
message over 128 MiB. It looks like an IDE that died: samples fail, then "the DevTools connection is
closed", with no compile seen, while the IDE compiles the project and is OPERATIONAL (measured with
a 91.5 MB project: one message of 155 MiB, which a client with no limit reads). So `buildAddin` turns
the Network domain off for a project over 64 MiB (`WIRE_PROJECT_MAX`), and `waitForCompile` goes by
the page alone. `Lane.open`, `tbbuild` and `tbrun` have no such guard: nothing they open is that large.

### What a wait that met its limit records

**When `projectOpen` or `compile` ends `waitForCompile`, the failure message says what the IDE was
doing and whether it finished afterwards** (`scripts/lib/tb-wait-record.mjs`): the wait's samples and
the slowest of them, its last sample, the page's state at the limit and after it, and the compiles the
wire saw, in seconds from the start of the wait. The limits are seconds on the clock, so an IDE
starved of CPU meets one as a stuck IDE does; on an overloaded machine, IDEs that failed had finished
a few seconds later. The record is what tells the two apart, and it decides nothing: the verdict and
the exit code are those of the timeout.

- **It costs time only on a failure**: the IDE is read once a second until its compile has finished,
  for at most about 10 s.
- **It holds no path**, because a failure message can end up in a committed file.
- Every caller of `compileOutcome` prints it, and the `compile` line of `TB_TIMINGS` has it as
  `record`. A project that `compileProject` opens by a switch and then builds again in a new IDE
  (`retried`) leaves it only there.

### Timing each phase: `TB_TIMINGS`

**Set `TB_TIMINGS=<file>` and every tool that goes through `tb-ide.mjs` appends one JSON line per
phase to that file** (`scripts/lib/tb-timings.mjs`): `launch` (slot lease and IDE start),
`compile` (`waitForCompile`: load, the compile as the wire saw it, and how the wait ended:
`early`, `still`, `safe`, `drops`, `crash` or `timeout`), `target`, `build` (`buildProject`),
`run` (`captureRun`: press, build, link, Executing, last output), `project` (`compileProject`'s
whole call) and, in `check_examples`, `batch` (what the batch holds). Every line has `at`, `pid`,
`tool`, `phase` and `project`, and is appended whole, so lanes and processes share one file.
Unset, nothing is written and nothing else changes.

What it showed on BETA 1010 (350 compiles: `check_examples --build` and `--llvm`, every
`addin_test` lane, `tbbuild`/`tbrun` probes on both arches), median / p95 / max in seconds: IDE
start to project open 2.85 / 3.46 / 4.04; the compiler's own compile, `compilationStarted` to the
last file's diagnostics, 0.03 / 0.08 / 0.30; the whole compile wait, project load included, 3.33 / 5.34 /
13.8, its tail the compiler's start-up for a project that embeds a large package (WinReg,
ArrayListLib; the early path agrees for a package whose own files have errors, by adding the
panel's rows of files the wire does not report on, `unlistedRows`); a build, Build pressed to linked, at
most 1.0 (4.97 with LLVM); a `[RunAfterBuild]` run at most 0.83 (25.3 with LLVM, one of them
printing for 15 s and finishing). None reached a timeout.

**Two rules keep `waitForCompile`'s early ending from falling back to the 5 s stand-still**, both
pinned in `test/example-batches.test.mjs` with a fake page and its traffic. The `compile` line's
`check` field (the wire's counts, the unlisted rows' counts, the page's counts, its rows and their
expected total, from the last sample compared) shows why a wait did not end early. tblaunch, which
ends the same compile once every source has published, plus 150 ms, takes its rows from each file's
latest publish and its done and late-publish times when the event is read (`CompileDone.twin`), so
neither rule concerns it.

- **The wire counts only the listed sources, `src`, and `unlistedRows` everything else.** `src`
  leaves out Packages because a package loaded from the compiler's cache publishes once, at load
  (WinDevLib's TB0003 rows). But a compile that reaches a package's code publishes for that package
  file again: Generics' `Tuple.twin`, 4 errors, in every compile of its tests. Summing every file
  the compile published, beside the panel's rows of every file outside `src`, counts such a file
  twice (9 + 10 = 19 against the page's 15), and the wait never agrees.
- **The quiet period runs from when the sample comes back** (the deadline still runs from when it
  was asked for), and a later publish in the same compile, of any file, restarts it, as tblaunch's
  settle does (`check`'s `last`). The evaluate in `readBuildState` can take 480 ms while the page
  compiles, and the wire can hear the compile end during that time; timed from before it, the
  agreement is dated before the compile it agrees with, and the wait ends 10 ms after the last
  publish, not 300 ms.

With both, Generics' compile waits on BETA 1042 (12, both arches) end `early`, each about 320 ms
after the compile's last publish, with `waitMs` 3.2 to 8.9 s: the spread is in when the compile
started (2.9 to 8.5 s into the wait, on a loaded machine), not in the wait.

### Building for win64

**`tbrun` and `tbbuild` take `--arch win32|win64`, and set it on every run, win32
included.** Without it they build whatever target the IDE has for the project: win32 for a
fresh probe, so no probe could measure 64-bit behaviour, and a target the IDE remembered for
a reused path would decide the build without a word. `tbbuild` needs it as much as `tbrun`:
`#If Win64` and `LongPtr`'s size change what compiles. Measured with a module declaring a
variable of an undeclared type under both branches of `#If Win64`: win32 reported line 6's
`OnlyUnder32Bit`, win64 line 4's `OnlyUnder64Bit`.

**The target is the toolbar's build configuration box**, the page global
`buildConfigSelector`, whose options are `win32`, `win64` and `nocompile` --- safe mode,
which the IDE sets itself after four compiler crashes in a minute, with a message box. The
IDE's own `tbBuild_SwitchToWin64` and `tbBuild_SwitchToWin32` (Ctrl+F1, Ctrl+F2) set the box
and call its `onchange`, and `setBuildTarget` in `tb-ide.mjs` does the same. The handler,
`changedActiveBuildConfig` in `ide/main2.js`, saves the target for the project's path and
calls `restartCompilerSafely`, which kills the compiler: **every switch restarts it**, as the
target's own compiler, `twinBASIC_win64_noDEP.exe` for win64, and the project compiles
again. A project opening with a remembered target goes through the same switch before it
loads.

**Wait for the restart by the compiler's pid, not by the clock.** Measured at
50 ms: the status bar stays OPERATIONAL for about 250 ms after the switch, reads UNAVAILABLE
until the new compiler's pid appears in `g_CurrentCompilerProcessId` at about 510 ms, and
LIMITED until OPERATIONAL at 1.4 s. A `waitForCompile` started straight after the switch can
sample that second of downtime twice after having seen OPERATIONAL, and counts it as the
compiler going down twice: exit 4, a crash that did not happen. A fixed three-second pause is
a guess. `setBuildTarget` waits for the pid to change, then for the compile. The wait is
`awaitNewCompiler` in `tb-ide.mjs`, which `restartCompiler` in `tb-operate.mjs` uses too,
after the toolbar's restart button.

**A win64 probe runs as a 64-bit process.** `[RunAfterBuild]` code runs in the compiler that
built it, not in the binary:

| | win32 | win64 |
|---|---|---|
| `LenB` of a `LongPtr` | 4 | 8 |
| `#If Win64` | False | True |
| `ProcessorArchitecture()` | 0, `vbArchWin32` | 1, `vbArchWin64` |
| `Environ$("PROCESSOR_ARCHITECTURE")` | x86 | AMD64 |
| `IsWow64Process` | 1 | 0 |
| module path of the process | `bin\twinBASIC_win32_noDEP.exe` | `bin\twinBASIC_win64_noDEP.exe` |
| PE machine of the built file | 0x14c | 0x8664 |

The first three are decided when compiling; the last three can only come from the running
process, and they agree.

**The build path's file name need not be explicit.** `tbrun` builds
into its own `out` folder under the IDE's own name,
`${ProjectName}_${Architecture}.${FileExtension}`, giving `ArchProbe_win32.exe` and
`ArchProbe_win64.exe`. The name is looked for after the build
rather than assumed, because `${FileExtension}` follows the build type.

**A switch of target is not saved.** The IDE saves the target it last built a project for
(`setProjectLastUsedTargetArchitecture`, called from the build box's `onchange`), and
`--no-save-ide-settings` stops it, so a harness switch leaves `targetArchitectureMemory`
as it was ([What a run leaves in the registry](#what-a-run-leaves-in-the-registry-and-putting-it-back)).

## What a run leaves in the registry, and putting it back

An IDE keeps all its settings in the registry, under
`HKCU\Software\VB and VBA Program Settings\twinBASIC_IDE` (`IDESettings`, `ProjectState`,
`RecentlyOpened`, `Window`; there is no settings file), and the same key serves every
installed build. Left to itself, an IDE a harness starts writes the user's options (the theme
included), panel layouts, keyboard groups, the build target it remembers for each project
path, its recent list and its licence answers. BETA 1007's IDE has the command-line flags
that stop it:

| flag | stops |
|---|---|
| `--no-save-ide-settings` | every `hostAppObject.SaveIDESetting` call in the IDE's page: `GENERAL` (the theme), `GENERAL2`, `LAYOUT`, `LAYOUTv2`, `ACTIVE_PANEL_LAYOUT_NAME`, `CUSTOM_PANEL_LAYOUTS`, the keyboard groups, `WEBPANEL_SETTINGS`, `FORMS_windowsPalette`, `targetArchitectureMemory`, `LicenceKey` and the licence and error-reporting agreements |
| `--no-update-recent-files` | the three `AddRecentsList` calls (a project loaded, saved as, and the retry of a save that failed) |

`IDE_FLAGS` in [scripts/lib/tb-ide.mjs](scripts/lib/tb-ide.mjs) holds both. `launchIde` passes
them on both branches (the argv array of `--show`, and `launchOnDesktop`'s `args` on a private
desktop), and `test/ide/build-and-exit-silent.test.mjs`, which starts the IDE itself with
`--buildAndExit32`, passes them too. Nothing else starts a `twinBASIC.exe`. Three facts about
the command line, read in `ide/main2.js`: a `--` flag may stand anywhere; an unknown one is
ignored without a word, so a misspelt flag protects nothing; and the parser allows one
positional argument, the project, so a second gives the modal "Bad command line syntax" box,
which nobody answers on a private desktop (and a trailing space is read as an empty second
argument, the trap noted at `launchIde`). **Never pass `--reset-ide-settings`**: it writes
empty `GENERAL` and `GENERAL2` to the real registry, even after `--no-save-ide-settings`.

**The floor is `MIN_BUILD` (1007) in [scripts/lib/tb-install.mjs](scripts/lib/tb-install.mjs)**
(owner: "we never run anything before that"), because an older IDE ignores both flags and
writes the settings. `unsupportedIde` says why an install may not run, every tool that starts
an IDE refuses it before anything starts, and `launchIde` refuses it again, as the last
resort. The build is read by `buildNumber`, which is the one place: `ide/build.js` beside
the executable (`var tbVersionInfo = 'twinBASIC IDE BETA 1007';`), else the folder name
`twinBASIC_IDE_BETA_<n>`. A lane's copy of an install ([next section](#a-private-ide-for-every-lane))
carries both, so it reads as its source does. A build that neither gives is not refused here;
it is whatever the path checks say.

**What the flags do not guard** is what the tidy ([scripts/lib/tb-registry.mjs](scripts/lib/tb-registry.mjs))
puts back, or what a test blocks:

- **`ProjectState`**, written by `SaveProjectMetaState`: each project an IDE opens leaves
  its open tabs, watch expressions and DEBUG CONSOLE history (up to 34 KB for a real
  project). Nothing removes them, so harness temp projects would accumulate.
- **The `.twinproj` association** (`Software\Classes\.twinproj` and `twinBASIC.ProjectFile`),
  which the executable registers, not the page, when it starts from a path other than the
  registered one: a lane's private copy re-points it at the copy.
- **The `Window` key** (`Left`, `Top`, `Width`, `Height`, `State`, `RealTitlebar`), the
  geometry the user's own IDE opens its window at. On BETA 1007 the executable writes the four
  numbers and `State` the moment its window is resized, maximized or restored, on a private
  desktop as much as on the user's; a move alone, an idle IDE, a graceful close (the window's
  close button, or `--buildAndExit32`'s own exit) and `taskkill /F` write nothing (key
  timestamps, through a probe of each). The page's `ChangeWindowSetting("RealTitlebar", ...)`
  runs in `changedIdeOptions`, at start-up and on every options change (a theme switch, a font
  size, any toggle), and writes the value when the page's `showRealTitlebar` differs from it;
  with the same value it writes nothing. No harness path resizes an IDE's window, and the
  `test/ide` scenarios that change options block the call in their page (`GUARD_JS`). The tidy
  puts the key back all the same (below).
- **`RemoveRecentsList`**, which the start page and the error dialogs call. `shoot_docs.mjs`
  and the `test/ide` scenarios block it in their pages.
- **`SaveIDESetting("PUBLISHER", ...)`**, the package publisher's name and password, which
  has no guard (`savePublisherInfo`). No harness path publishes a package.

**What the tidy does, by the rule to leave everything as it was found:**

- **A folder only the harness writes to is swept by prefix**, from `ProjectState` ---
  `check_examples`' and `tbrun`'s work folders. The sweep also runs at the start of a run, which
  catches what an earlier run left when it died. A prefix must lie inside the temp folder, or it
  is refused: a caller passing the wrong folder cannot sweep away real projects.
- **A named project is restored, not deleted.** `tbbuild` is pointed at the user's own
  projects too, and deleting one of those entries would throw away somebody's open tabs and
  watches. So it snapshots the project's entry first, and afterwards puts back the old state
  if there was one, and deletes the entry only if there was not.
- **The `.twinproj` association is restored value by value**, writing only what differs,
  so an untouched key is never written. The IDE does not rewrite it on every launch (key
  timestamps show `DefaultIcon` and `shell\open\command` last written at installation,
  through a day of launches of that build). It rewrites them when its own path differs, which
  is why starting a lane's private copy re-points the association at the copy ([A private
  IDE for every lane](#a-private-ide-for-every-lane)).
- **The `Window` key is restored the same way**, value by value and only where it differs,
  as the first run found it, so a run that leaves it alone writes nothing (`window: 0` in
  `finishTidy`'s result, and the lane runner's line says how many window writes it made). It
  is put back although no harness path is known to change it, because the IDE's own code
  writes it (a resize, an options change) and no flag stops that. `try_help_addin` passes
  `window: false`: its IDE is on the user's desktop, the user moves and closes it, and the
  geometry it leaves is the user's. Its record says so (`keepWindow`), and then no run that
  ends with it puts the key back, whichever is last.

**The recent list and the remembered build targets are checked and never repaired** (the
theme and the other options are not written, so there is nothing to check).
`ideLists` and `rememberedTargets` only read. The lane runner calls them after the put-back
and fails the run (exit 3) when an entry names a lane's folder, because that means the flags
did not do their work, or an IDE started without them (another session's, an older install's)
wrote it. A repair would hide exactly that. No test needs the recent list to change: the one that
did, of the slots filled with copies of the last entry, was retired at BETA 1052, whose lane IDE
writes no recent list on open, close or exit even with neither flag (a probe the owner allowed
once, 2026-12-04).

**A build target is never saved by a harness IDE, and is still read.** A project opens in the
target the IDE remembers for its path (`IDESettings\targetArchitectureMemory`, one JSON object
keyed by project path), and in win32, the box's first option, when it remembers none. The
harness's IDEs never write the value, so a harness path (`tbrun`'s work folder is keyed to
its port, and is used run after run) never gains an entry; a named project the user opened in
win64 in his own IDE does have one. So `setBuildTarget` still sets the target on every run,
win32 included: otherwise that entry would decide the build, and nothing would say so
([Building for win64](#building-for-win64)).

**One process owns the registry per run.** `check_examples` and `sweep_attributes` run four
lanes of builds at once, in one process (`compileProject`, which never tidies); each
restoring its own snapshot would put back whatever the registry held when that lane started,
in whatever order the lanes finished. The tool calls `startTidy` once, which sets
`TB_REGISTRY_OWNER` --- a `tbbuild` started from that process would inherit it and leave the
registry alone --- and sweeps once after the last lane. An owner pid that is no longer running does not count, or a
variable left set in a shell would switch tidying off for good. Under `--keep` nothing is
tidied, because the kept IDE is still writing. `shutdownIde` waits for the IDE's process to
be gone before anything is tidied, because `taskkill` only asks.

**The last of several runs puts back for all of them.** Two runs at once --- two `ide_test`,
a `tbrun` beside a lane run, another session's --- cannot each put back on their own: the
association one found may be another run's IDE copy's, and an IDE of the first run that is
still open writes its project's state after the second run removed it. So the runs share one
record in `%TEMP%\tb-registry\<key>`, read and written one run at a time under its `busy`
folder: the first run to start records the association and the `Window` key (`base.json`); every run adds its
folders and named projects (`<pid>-<n>.json`); a run that ends while another is running marks
its record finished, puts nothing back and gets `{ deferred: [pids] }` from `finishTidy`,
which the lane runner reports instead of checking the lists; and the last run to end puts
back for all, a named project from its oldest record. A record whose process died unfinished
is swept by folder when the next run starts alone, and its record of the association and the
`Window` key is dropped, since it may be days old. `check_tb_registry.mjs` plays out both. `tbbuild --keep`
takes no part, so its IDE can still write its project state after the last run has put it back.

**The record is in the user's own `TEMP`, not the run's** (owner, 2026-12-13). A run under
Drover has a `TEMP` of its job's own under Warden's root, which is emptied when the job ends,
so `%TEMP%` there would be a record shared with nobody and lost with the job. `homeTemp()`
reads the folder from `HKCU\Environment` once and hands it to child processes in
`TB_HOME_TEMP`. A run's own folders may be in any of `tempRoots()`: its own `TEMP`, the
user's, and Warden's root from `%LOCALAPPDATA%\Lanes\warden.json`, which is read, never
written. That root is also where an IDE copy of another job can be, which the association may
name. `check_tb_registry.mjs` plays out a run with a job's `TEMP` that dies.

**Why .NET through PowerShell and not `reg.exe`.** Node has no registry API. `reg.exe`
prints value names in the console code page when its output is piped, so a path containing a
character outside that code page (an accented user name in `%TEMP%` is enough) comes back
mangled, and a value cannot be deleted by a name that no longer matches it. The request goes
in on stdin, because a project's state can reach 34 KB and an environment variable stops at
32 K characters. It is passed with `-EncodedCommand`, and it is
inline in the `.mjs` rather than a second `.ps1`, like `tbrun`'s process snapshot.

**Three rules in `tb-registry.mjs`:**

- **Silence PowerShell's progress and return failures as `{"error": ...}` on stdout.** With
  redirected streams, progress records arrive on stderr as `#< CLIXML`, and so do errors, so a
  failure message taken from stderr reads `#< CLIXML`.
- **Refuse a restore near the root.** Restoring deletes whatever the snapshot does not list,
  so an empty or short key path would take everything under `HKCU` or `Software`. Anything
  shallower than three segments is refused, in JavaScript and again inside the script.
- **Every delete tolerates a missing value.** Concurrent runs deleting one value race: one
  deletes it and the next `DeleteValue` throws "No value exists with that name". That would
  abort the whole tidy.

**The IDE has its own bug with the recent list**, in [BUGS-TO-REPORT.md](BUGS-TO-REPORT.md):
when the list has fewer than 21 entries, the IDE fills every empty slot with a copy of the
last one. A new installation has the same list, and it cannot be fixed from outside the IDE.
The harness's IDEs do not write the list (`--no-update-recent-files`), so they cannot cause it.

**Two limits remain, both about IDEs the tidy does not own:**

- Two *standalone* `tbbuild`s on the same project at once: the second sees the first's entry
  as the user's, and puts it back. `check_examples` is immune, because its lanes are owned,
  and a check of the tidy runs its fixture cases one at a time for this reason.
- An IDE the user has open, or one of another session's runs started without the flags, is
  not controlled by any of this, which is why a check of the registry waits until no other
  session's run is going. A window the user resizes in his own IDE while a run is going is
  put back to its old geometry when the run ends, since the tidy cannot tell whose IDE wrote
  the `Window` key.

**An association that names the temp folder is put back pointing at the newest install.** A
run that starts while another run's IDE copy is open finds the association pointing at that
copy. Put back as found, it would point `.twinproj` files at a folder that has been deleted,
and other sessions run `examples.bat` while add-in tests run copies, so the overlap is
ordinary. `startTidy` notes whether the association it recorded names the temp folder, and if
it did, `finishTidy` puts it back with every path to a copy's `twinBASIC.exe` replaced by
`findIde()`'s, the newest install on the Desktop (owner): what that install's IDE
writes when it is next started. With no install outside the temp folder it leaves the
association as the IDEs set it and says so.

**Verified** by [scripts/check_tb_registry.mjs](scripts/check_tb_registry.mjs), which plays
out a run on a scratch key and checks every rule above, the guards and the ownership rule
included: a named project's state, the sweep of a folder in both separators and a lookalike
folder's survival, the association, the `Window` key (changed, added and deleted values, an
untouched key not written, a created key deleted, `window: false` honoured by the run that
ends last), two runs at once, a run that died, and that the tidy leaves the recent list, the
options and the remembered targets exactly as they are. It writes only its scratch keys. It is not
a gate: it needs Windows and a real registry, and the CI runners are Ubuntu. Run it after
changing `tb-registry.mjs`.

## Default settings, whatever the user saved

The IDE reads its options, panel layouts, keyboard groups and a few more keys through
`hostAppObject.GetIDESetting(key)` from the user's registry key, so unhooked, a font size the user
set in their own IDE shows in every IDE the tools start. `scripts/lib/tb-defaults.mjs` makes every
IDE `launchIde` starts run with the defaults, in the page only and with no write to the registry.

The script has to run before `main.js` reads the keys, and `main.htm` commits 0.2 to 0.8 s after the
IDE's browser process writes `DevToolsActivePort`. So `installDefaultsHook` starts before the IDE does,
polls that file every 5 ms (`launchIde`'s own poll is at 100 ms and answers too late), connects to the
browser target, auto-attaches to every target with `waitForDebuggerOnStart`, adds the script to each page
with `Page.addScriptToEvaluateOnNewDocument` and resumes it. For a port the caller chose (`tbbuild
--port N`, `tbrun --port N`) WebView2 writes no `DevToolsActivePort`, so the hook asks
`http://127.0.0.1:<port>/json/version` every 20 ms for the browser's address instead. The page is
`about:blank` when attached, and
never navigates twice. The script puts a setter on `window.hostAppObject`, which `main2.js` assigns, and
wraps the host object: `GetIDESetting` answers `""` for the blanked keys and `"{}"` for `GENERAL` and
`GENERAL2` (never `""`, which the IDE reads as a first run and opens its Options dialog), `SaveIDESetting` of those keys does nothing, and every other call goes through with `this`
bound to the real object. The keys it left unanswered are the licence's, `LICENCEAGREEMENTV3`,
`PUBLISHER` and `NEWYEAR_*`.
**No error report leaves a tool's IDE.** The IDE posts one to `https://twinbasic.com/notify` for each
native exception and page error when `ALLOWERRORREPORTINGV3` says `AGREED_`, and a reproducer that crashes
the compiler is such an exception, so on a machine whose owner agreed, a tool's IDE would report its
test crashes. The hook answers that key `DISAGREED_TOOLS`, and `window.fetch` answers a request for that
address itself and counts it in `__tbDefaults.reports`, in case a page turns reporting on.
`test/ide-folders.test.mjs` tests both with a stand-in `fetch`, which is why it never sends anything.
The saves are dropped for two keys' sake. `main.js` tests `g_DontSaveIdeSettings`, which is what
`--no-save-ide-settings` sets, before every save but those of `OBJECT_BROWSER`, `NEWFRONTPAGE` and
`PUBLISHER`, so a tool's IDE would write the first two to the user's registry (BETA 1034): `NEWFRONTPAGE`
as soon as the New / Open Project dialog changes section or closes. `PUBLISHER` is written only when
someone signs in on the Package Publishing panel.
**The flag does not cover a first run.** The page reads it in `parseCommandLine`, after the first-run
questions, so while the licence agreement, the error-reporting question and the first-run IDE Options
are up, `g_DontSaveIdeSettings` is false and `LICENCEAGREEMENTV3`, `ALLOWERRORREPORTINGV3` and `GENERAL` are
written (`bugs/no-save-flag-unguarded-saves`). A tool's IDE is not a first run, because the hook answers
`GENERAL` and the machine's registry holds both answers. A test or a shot that makes one answers those keys
`""` from a proxy in front of the hook, in from the document's start, and that proxy blocks every
`SaveIDESetting` (`test/ide/starting-kit.mjs`).
A new build can add a key, which is read from the user's registry until it is blanked, as
`OBJECT_BROWSER` (the Object Browser's view, filters, sorts and pane sizes) and `NEWFRONTPAGE` (the
New / Open Project dialog's section) were. After a new BETA, list the keys the page passes
to `GetIDESetting` (a search of the install's `ide/*.js` for the call) and compare them with `BLANKED_KEYS`, and list
the `SaveIDESetting` calls that do not test `g_DontSaveIdeSettings`.
The recent lists are not blanked: `shoot_docs.mjs`'s `PAGE_DEFAULTS` empties them where a picture
shows them.

A page's document can begin before the script is added (a probe of 50 launches hooked 49).
`attachIde` therefore checks `window.__tbDefaults`, the marker the script sets (it lists the keys
answered, never their values), and reloads the page once when it is missing: the hook's session still holds
the script, the reload takes about 40 ms, and the UI and the command-line project come back. Three
things keep the reload from loading an unhooked page again, each needed when many IDEs start at
once (`shoot_docs --jobs 10` and more):

- **The reload waits for the hook to be installed** (`hook.ready`), since the hook connects on its
  own. `ready` also waits for the pages being prepared: a page that existed before the auto-attach
  is attached by `setAutoAttach` itself and prepared from its event. A page that could not be
  prepared is named in the error.
- **`checkDefaults` adds the script on its own connection to the page before the reload**, which is
  open while the page reloads whatever became of the hook's session.
- **`checkDefaults` first waits, a minute at most, for the page to commit `main.htm`.** `attach`
  takes the target listed as `main.htm`, which it is while its navigation there is still pending;
  the check would find `about:blank` with no marker, and a reload then loads `about:blank` again and
  cancels the navigation. The committed document may have run the hook after all; a page that never
  commits fails with "its page never loaded main.htm" rather than be reloaded.

A marker still missing after that reports the page's address and state, the last check's error, the
check's steps and the hook's (`trace`: connected, each page attached and prepared, ready, a closed
connection), each with its time, and is a harness error, exit 2, since the run would have the user's
settings. The hook's connection lives as long as the process, so a `tbbuild --keep` IDE is hooked
until `tbbuild` ends.

**The same script fixes defects of the IDE that would mislead every tool** (`IDE_FIXES` in
`tb-defaults.mjs`, each named by its BUGS-TO-REPORT.md entry's slug and applying that entry's
`bugs/<slug>/fix.js` in the page rather than to the install, so that it reaches every tool that
reads the console at an open, which a patched copy of the install would not). One is
*console-cleared-at-open*: BETA 1042 empties the DEBUG CONSOLE a second time as the first project
opens, which erases an add-in's loaded line and would fail `help`, `help-offline`, `keys-help` and
`parent` on the plain install. The console's list is assigned to
`debugConsoleContent`, a `var` of `main.js` with no initialiser, so the setter the script puts on
`window` stays and sees the assignment; it sets the list's `useCachedItemHeights` to `false` when the
build left it unset, which is the fix's one line. **A fix never hides its defect:** it acts only where
the build still has the defect (BETA 1034's list, or a fixed build's, has the flag set, and is left
alone), it is listed in `__tbDefaults.fixes` only when it acted, and the lane that asserts the defect
leaves it out (`unfixed`, which `launchIde` and `Lane.open`/`openNoProject` take), so `bug_repro.mjs
verify` still judges the plain build. When the entry is retired, its fix goes from `IDE_FIXES`, and the
lane's `unfixed` then throws until it goes too. `try-help-addin` (`userSettings`) has no hook, so no
fixes: it is the user's own IDE. `test/ide-folders.test.mjs` tests the fix and its controls.

## A private IDE for every lane

**The compiler loads every DLL in `<install>\addins\win32` or `\win64` as it starts.** A
test add-in put there would load into every IDE the user starts from that install, and two
lanes testing different add-ins could not share the folder at all. So the add-in harness
([WIP.HelpAddin.md](WIP.HelpAddin.md)) runs each lane on its own copy of the install, made
by [scripts/lib/tb-ide-copy.mjs](scripts/lib/tb-ide-copy.mjs), whose `addins` folders hold
exactly what the lane puts there. The compiler loads the DLLs in
`%APPDATA%\twinBASIC\addins\<arch>` as well (P6), and the `APPDATA` each lane gives its
IDEs keeps the user's out ([The add-in test runner](#the-add-in-test-runner)).

**Measured:**

- **An IDE session writes nothing into its install.** A compile, a compiler crash and a
  `tbrun` build-and-run each left every file byte-identical, down to the mtimes; on
  BETA 1010 the install's 235 files outside the default WebView2 profile folder
  (`bin\twinBASIC_win32_noDEP.exe.WebView2`, which the user's own IDE writes and the harness's
  IDEs, started with their own `WEBVIEW2_USER_DATA_FOLDER`, do not) were byte-identical
  after a `tbbuild` and a `tbrun`. A compile also left the per-user `%APPDATA%\twinBASIC` unchanged; that folder
  holds the user's downloaded packages and empty `addins`, `locale` and `themes` folders, and
  is shared by every install. So a compile's whole footprint outside its temp folders is the
  registry, which the flags and [the tidy](#what-a-run-leaves-in-the-registry-and-putting-it-back)
  keep as it was.
- **The copy is isolated.** Asked which add-ins it had loaded (`loadedAddins`, below), the
  real install's compiler answered `GlobalSearchAddIn AddIn` and the copy's answered
  nothing. All 14 fixture cases gave the same output from the copy as from the real install,
  and the real install was byte-identical afterwards.
- **Starting the copy re-points the `.twinproj` association at it.** The real install's IDE
  leaves the keys alone. The tidy restores them with three writes.

**A copy, not hardlinks.** The install is 235 files and 116 MB (BETA 1010, leaving out the
default WebView2 profile folder); leaving out `projects\` (the
samples and New Project templates, 29 MB, which a test that opens its project on the command
line never shows) and `addins\` (recreated), it copies in about **250 ms** (214 to 313 ms in
five runs), that folder included. Hardlinks would save
that at the price of sharing every file with the user's install, so that any write the IDE
made into its own folder would land in the real one. A copy makes the question irrelevant
instead of merely answered.

A copy keeps the install's folder name, `twinBASIC_IDE_BETA_<n>`, so that
`tb-install.mjs`'s `buildNumber()` still reads the build off its path. It is made and
deleted only inside the temp folder, and deleted only where the module left its marker
file, so a wrong path cannot empty a folder anybody cares about. Deleting one that an IDE
still holds fails with `EPERM`, and that is the right report: it is how a leaked compiler
process (next section) shows up.

**`removeTree` retries the delete itself, because `rmSync` does not.** An IDE ended a
moment ago still holds some of its files for a while. On Node 24.13 `rmSync`'s `maxRetries`
and `retryDelay` do nothing here: it fails with `EPERM` within a millisecond on a folder
holding a file another process has open (measured). Nothing slow sits between ending the
IDE and deleting the copy to hide this: the lane code deletes the copy the moment the IDE
has gone. `removeTree` in `tb-ide-copy.mjs` retries
for up to five seconds, and `removeIdeCopy` and the add-in runner both use it.

**`loadedAddins(c)`** in `tb-ide-addins.mjs` is the check that the copy is what it claims to be.
It asks the page's `root.getAddinsList`, which asks the compiler, so the answer is the
compiler's own, not an inference from files on disk. It is the same list the Add-Ins menu
shows.

## The IDE runs inside a job

**A tree kill races the IDE's compiler restarts.** After a crash the IDE restarts its
compiler, and `tbbuild` ends the IDE as soon as it sees the crash. A compiler started while
`taskkill /T` is walking the tree is not in the tree it walked, so it outlives the kill: a
`twinBASIC_win32_noDEP.exe --compiler=...` whose parent is gone, with
`twinBASIC_nativedbg_win32.exe` attached, still holding the install's files open (about one
crash-fixture run in a dozen). The same race in `tbbuild` against the real install would
leave such a process holding the real install's files.

**The fix is a job object**, the Windows primitive for "this process and everything it ever
starts". [tb_windows.py](scripts/lib/tb_windows.py) creates one with
`JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`, starts the IDE suspended, puts it in the job before it
runs an instruction, and resumes it. Everything the IDE starts from then on is in the job,
and when the launcher's handle to the job closes, Windows ends everything still in it, at
once and with nothing to race. The evidence is what a kill does, not an `IsProcessInJob`
check, which cannot say *which* job a process is in and answers yes for every process this
session starts. Killing only `tbbuild` in the middle of a compile ended all thirteen
processes of its IDE: the shell, the page server, the compiler, the native debugger, seven
WebView2 processes and two console hosts. WebView2 runs inside the job without complaint.

**How long the launcher lives is how long the IDE lives, and Node decides that.** Node puts
the children it spawns into a kill-on-close job of its own, so when the Node process ends,
the launcher ends with it, closing the IDE's job. Killing only `tbbuild` in the middle of a
compile therefore takes its whole IDE down with it. `check_examples` and `sweep_attributes`
build in their own process (`compileProject`), so their IDEs are launched by it and go when
it does, by the same mechanism (not measured separately).

**A kept IDE is the exception, and it gets no job.** Both other arrangements fail:

- **The job under `--keep`**: the kept IDE is gone before anything can attach to it. The
  launcher dies with `tbbuild`, as above, and takes the job with it.
- **The launcher detached from Node**, so that it outlives `tbbuild`: PowerShell exits at
  once, printing no pid and nothing on stderr.

So under `--keep` the launcher makes no job, and the IDE escapes Node's job the way anything
the launcher starts does. A kept IDE is therefore unprotected: killed while its compiler is
restarting, it can still orphan one.

`--show` starts the IDE directly, without a launcher or a job: it is for a person watching,
and is kept off the launcher because that would mean putting an untested window on somebody's
screen.

## Building an add-in and loading it

**An add-in is tested with two IDEs of the lane's copy, one after the other.** The compiler
loads add-ins only as it starts, and an IDE holds one project, so:

1. `buildAddin` in [scripts/lib/tb-addin.mjs](scripts/lib/tb-addin.mjs) stages the add-in's
   exported tree through [scripts/lib/tb-project.mjs](scripts/lib/tb-project.mjs) --- the
   staging `tbrun` does --- with the build path pinned to
   `<work>\out\<project name>.dll`. It starts the copy on it, with the lane's own `APPDATA`
   when given one (`appdata`), sets the build target, refuses a project with compile errors
   (exit code 1, every diagnostic listed), builds, and ends the IDE. `Lane.buildAddin` stops
   there and leaves the DLL in the work folder; `Lane.addAddin` goes on to step 2.
2. `addAddin` in `tb-ide-copy.mjs` puts the DLL in the copy's `addins\win32` or
   `addins\win64`, under its own name or one the caller gives (`Lane.placeAddin`). It
   refuses any folder that is not a marked copy, so a test add-in cannot reach the real
   install.
3. The copy starts again, on the project the test opens, and `loadedAddins` asks its
   compiler what it loaded.

Sample 10 and Sample 15 each build in about nine seconds, IDE start included; the next IDE
reports `WaynesWorld AddIn` and `GlobalSearchAddIn AddIn`.

**The DLL is built into the work folder, not into `addins` as the samples' own build path
has it**, because the IDE that builds is the lane's copy too: on a rebuild its compiler
would hold the previous build, loaded from that folder, while the linker tried to replace
it. **A compiler holds every add-in it loaded** (P8 in WIP.HelpAddin.md): while the IDE
runs, overwriting the file fails with `EBUSY` and deleting it with `EPERM`, though renaming
it works. The hold also outlasts the process: with every process of the IDE gone, the first
overwrite still fails and one 25 ms later works, four runs out of four. So `addAddin`
retries for two seconds. Its copy fails with `EIO` rather than `EBUSY`, and a retry that does
not listen for `EIO` fails.

**Whether the build worked is read from the build log.** `buildProject` in `tb-ide.mjs`
clicks Build, as `tbrun` does, and waits for the DEBUG CONSOLE. The wording is in the
compiler's strings: `[BUILD] Starting...`, then for a binary either `[LINKER] SUCCESS created
output file '<path>'` or one of about twenty failure lines --- `[LINKER] FAILED ...`,
`[BUILD] FAILED ...`, `[BUILD] ERROR ...`, `[BUILD] failed`, `[LINKER] compilation (codegen)
error ...`. An output file another process holds open gives `[LINKER] FAILED to create output
file '...' (error code 32)`, then `LOCKED BY:` and a line naming the process, then `[BUILD]
failed`. A package writes `[BUILD] Creating TWINPACK file '<path>'` and then `[BUILD]
successful.` (BETA 1010), and its failures are `[BUILD] FAILED ...` and `[BUILD] failed` lines
like a binary's. `buildProject` matches the success line whole, because `[BUILD] successfully
built Fusion server file` is another line, and only after the TWINPACK line. Two details:

- **Only lines added after the click count.** Nothing removes a console entry but a clear.
  So the entries from the pre-click count on are new, unless the first entry changed or the
  count fell: that means a clear, and then everything is new. A previous build's SUCCESS
  line can never be taken for this build's. Text the IDE appends to the entry that was last
  at the click counts as new too, since the IDE adds to a line that is still open in place
  (`readConsole`'s `since`, under `tbrun` above).
- **A failure line waits two seconds for a success line after it.** The strings include
  `[BUILD] failed to use project.iconForm setting`, and whether a build goes on after that
  one has not been seen.

**Either target, set on every build and checked in the file.** `buildAddin` takes `arch`,
`win32` by default, and sets it with `setBuildTarget` as `tbrun`'s `--arch` does, even
when the project opened in it: a project path the IDE has no memory of opens in win32, and
a target the tidy missed would otherwise decide the build without a word. A win64 build is
a switch, which restarts the compiler and compiles the add-in again before the build.
`dllInfo` reads the DLL's PE headers: its machine type has to be the target's (`0x14c`,
`0x8664`), and it has to export one of the three names the IDE's loader takes (P14),
which is what makes it an add-in at all. The linker's SUCCESS line says only that a file
was written.

**The target decides which folder is read** (P7): a copy holding Sample 10 as
`InFolder_win32.dll` in `addins\win32` and `InFolder_win64.dll` in `addins\win64` loads the
first alone when it opens a project with no memory. When it opens a project remembered as
win64, it starts `twinBASIC_win64_noDEP.exe` with `twinBASIC_nativedbg_win64.exe`, which
tries the second alone and fails, since the add-in is 32-bit. A switch of an open project
loads the other folder; the P7 lane checks it with a build of each bitness.

**A DLL that fails to load still appears in `loadedAddins`, as `Unknown Addin`.** The DEBUG
CONSOLE says why, on a line that starts with the file name: `[InFolder_win64.dll] Failed to
load addin.  LoadLibrary() failed.` So a test looks for the name it expects rather than
counting, and reads the console for the reason when that name is missing.

## Operating the IDE and reading it

**A scenario is written with [scripts/lib/tb-operate.mjs](scripts/lib/tb-operate.mjs)**:
click, press keys, type, read the add-ins' tool windows, message boxes, notifications and
list views, open a file, move or read the code editor's cursor, and restart the compiler
with the toolbar's button (`restartCompiler`). A lane restarts it, or switches the build
target, through `Lane.restartCompiler` and `Lane.setBuildTarget`, which also refuse a
compile afterwards that crashed or has errors. `readCrash` in
`tb-ide.mjs` says whether the compiler crashed, from the same console record `tbbuild`
reads, and `awaitCrashName` waits for that record to name the file being parsed, which no
first crash does. Every call takes a connection from `attachIde`.

**Input is real input; reading is from the page's data.** A click is the pointer moving to
the element's centre, pressing and releasing, and a key press is the key-down and key-up a
keyboard sends, because the IDE's own controls ignore `element.click()` and an add-in's
shortcut is matched on the real pair of key events. Reading is the other way round: a list
view draws only the rows that fit, and a tool window is a shadow root that
`document.querySelector` cannot see into, so the calls read `toolWindowsById`, a list
view's `dataNodes` and `window.editor` rather than what is drawn.

The rules:

- **A click scrolls its target into view, and checks what is at the point before it
  clicks.** Sample 10's tool window is taller than it is shown: its eleventh button has a
  size and a place, but the place is under the window's bottom edge, and a click there goes
  to the window's resize handle and does nothing. `click` calls `scrollIntoView`,
  finds the element at the centre point through every shadow root, and throws, naming both,
  when something else is there. It also throws when there is no such element, or the
  element has no size, which is what a hidden tool window's elements have. It scrolls only
  a target that is partly hidden --- outside the viewport, or clipped by an ancestor --- or
  whose centre is covered: scrolling every target to the centre also scrolls whatever
  holds a target in full view (in the code editor, each click on the error panel scrolled
  the code by 110 to 158 px).
- **A click waits for its target, up to five seconds.** What an add-in adds is in the page's
  data a moment before it is drawn: a click made the moment a list view's data held a row
  fails with "there is no such element", because the row is not drawn yet. So
  `click` tries again every 100 ms until the target is there, has a size and is not
  covered, and only then throws, with the last reason.
- **Of the elements a selector finds, the target is the first one on screen.** A list view
  keeps rows it has drawn before, and a kept row is not on screen (Sample 15's results list
  held one file's entry twice in the page while its rendered text had it once). A target can
  also be narrowed by its exact text, and can take the last match rather than the first,
  for a dialog stacked on another.
- **Which element carries the handler decides what a click does.** Sample 15 puts each
  match's `[line,col]` label beside the clickable line, not inside it, so a click on the
  label runs the handler of the file's whole entry and opens the file's first match. Click
  the line.
- **Typing is one key press per character.** Sample 15 searches on key-up, once typing
  pauses for a second, so text put into its box any other way is never searched.
  `pressKey` sends a US keyboard's `key`, `code` and virtual key code, since the IDE names
  an add-in shortcut's letters from `code` and every other key from `key`. Modifiers go down
  before the key and come up after it, in reverse. Measured in the code editor: End moved
  to the end of the line, Shift+End selected to it, Ctrl+A selected all 152 characters, and
  a typed `x` followed by Backspace left the text as it was.
- **The editor is `window.editor`**, one Monaco editor given the model of the selected
  tab, and `openEditors.selectedEditorNode.name` is that tab's file,
  `/<Project>/Sources/<file>`. Opening a file the way the IDE's Find in Files does ---
  `fs.tree.resolvePath("twinbasic:" + path)`, then `openEditors.openFile(node, false,
  false, false, line, column)` --- puts the cursor at the line and column given, counted
  from 1.
- **Opening a file at a place leaves the cursor unsettled for 700 ms** (P2 in
  WIP.HelpAddin.md). Whenever the compiler's decorations for the document arrive less than
  700 ms after the IDE's last `revealLineInEditor`, `parseDocumentDecorations` calls it
  again: the cursor goes back to the opened place, and the 700 ms start over. Every edit
  brings new decorations, so a `setCursor` made in that time is undone, and text typed in it
  goes in at the opened place, each key in front of the last: `MsgBox(` comes out `gBox(s`
  (`xyz` typed at 3:1 0.3 s after opening at 4:9 went in as `x` at 3:1 and `zy` at 4:9).
  So `openFile` waits for the IDE's own callback, `openEditors.openFile`'s eighth
  argument, and then for the 700 ms to pass --- about 0.8 s in all for a file not yet open.
  `setCursor` and `select` first wait out any time left from something else that opened a
  file, such as an add-in's `Editors.Open`, and `afterReveal` does the same wait for
  anything else. When the IDE is still revealing lines 10 s later, `openFile`, `setCursor` and
  `select` throw, naming the file and the place, rather than go on while the cursor can still
  move; `afterReveal` itself returns `false`. The IDE's side of it is in BUGS-TO-REPORT.md.
- **A breakpoint set straight after an edit is lost.** The compiler's answer to an edit goes to
  `parseDocumentDecorations` too, which redraws every breakpoint glyph from the answer's own
  list. An F9 pressed in the 20--60 ms before the answer arrives loses its glyph, though the
  compiler keeps the breakpoint. The next F9 in that file sends a list without it, and it is
  gone. So a script that edits and then sets a breakpoint calls `waitForEditAnswer` first, as
  `shoot_docs.mjs`'s `breakpointOn` and the `debugging` lane do. It waits until the file is no
  longer `pendingChangeConfirmation`. A person rarely presses F9 that fast, and the defect is
  not queued (owner).
- **A click checks where its press lands** (the `assert` lane of
  `ide-test.bat` shows it). The page can change between the call that aims and the press, a few
  milliseconds to a hundred later on a busy page. In an editor the debugger has just
  opened, the error panel goes on moving after it is drawn: the file's decorations bring
  code lenses above the failing line and push it down 48 px. A click on Stop made as soon as
  the panel is there lands on the panel's header, and the run goes on, which looks like the
  IDE ignoring the click. So the call that aims also puts a one-shot `pointerdown` listener
  on the window, in the capture phase, which records the element the press lands on before
  the page's own handlers on it run, and `click` throws, naming that element, when it is not
  in the target. A press in what the target's selector finds by then also counts, so a
  target the page draws again in place is still hit. The release is not checked, because a
  control may act on the press and close before it. A press a window listener of the page's
  own stops first is not seen, and not reported. The `assert` lane itself waits for the panel
  to stop moving (`panelStill` in `test/ide/assert.test.mjs`).

**The connection has three properties**, and they matter once a harness clicks into dialogs
on purpose:

- **Every CDP call has a time limit**, thirty seconds unless a call passes its own, and a
  connection that closes fails its waiting calls at once. Without it, a page blocked by a
  dialog or a synchronous host call hangs the caller for good. On a page an `alert()` was
  blocking, a call with a three-second limit failed after 3.0 s, with a message naming the
  likely causes.
- **`attachIde` records and dismisses every javascript dialog**, in `c.dialogs`, after
  sending `Page.enable`. Without `Page.enable`, CDP reports no dialogs. The IDE only ever
  calls `alert()`, from 37 places, so every dialog is accepted; a `confirm()` or `prompt()`,
  which only an add-in could open, would be cancelled.
- **An alert that opened before the connection existed cannot be answered.** `Page.enable`
  gets no answer while it is open, the connection is told of no dialog, and
  `Page.handleJavaScriptDialog` replies "No dialog is showing" while the page stays
  blocked. `attachIde` marks such a page (`c.pageBlocked`), and a compile that then never
  reports its project open says why, instead of looking like a slow compile. The IDE's
  candidates are its "IDE startup failure" alert and "Bad command line syntax.", which
  `launchIde`'s single argument never provokes; `--show` puts either where it can be read.

## An add-in under test opens nothing

**Every IDE the harness starts has `TB_ADDIN_TEST=1` in its environment**, set by
`launchIde` (`ADDIN_TEST_ENV` in [tb-ide.mjs](scripts/lib/tb-ide.mjs)). An add-in that sees
it does nothing outside the IDE and prints each such action to the DEBUG CONSOLE instead:
`open <url>` for a URL it would have opened in a browser. A browser started from an IDE on
the private desktop would open where nobody can see it, and outlive the run. `openedUrls` in
[tb-operate.mjs](scripts/lib/tb-operate.mjs) reads those lines back, and with a mark from
`consoleMark` only the ones printed after it; `readConsole` takes the same mark as `since`,
and `buildProject` reads its build log that way.

**Every IDE, not only the add-in runner's.** `tbbuild`, `tbrun` and `examples.bat` start the
real install, whose compiler loads whatever add-ins the user has put in its `addins`
folders or in `%APPDATA%\twinBASIC\addins` (P6), and none of those IDEs is on a desktop
anybody watches. A caller can still set the variable otherwise, or leave it out by passing
`undefined` as its value: Node leaves such a variable out of a child's environment even
when its own environment has it (measured).

**Measured (P10 in WIP.HelpAddin.md), and held by the `env` lane** (below). The path the
variable travels: `tb_windows.py` calls `CreateProcess` with no environment block
of its own, so the IDE inherits the launcher's; the IDE starts the compiler,
`twinBASIC_win32_noDEP.exe`, as a direct child; and the add-in runs inside the compiler's
process; the compiler a restart starts gets it too. The control, `WEBVIEW2_USER_DATA_FOLDER`, arrives
with the lane's slot in it.

**The console gives back exactly what was printed, a whole line at a time.** `PrintText`
stores an add-in's text escaped, `<b>` as `&lt;b&gt;` and `&` as `&amp;`, and `readConsole`
decodes it, so a URL with `&` in its query string comes back unchanged. Text that continues
a line left open is the exception: the IDE escapes it twice (under `tbrun` above). Each
`PrintText` ends its own line, so it is affected only when something else, such as a
program's `Debug.Print ...;`, left a line open just before it. `openedUrls` counts a line only when what
follows `open ` holds no white space: a URL has none, so an ordinary line that happens to
start with the word is not taken for one.

## The add-in test runner

**`addin-test.bat` runs [scripts/addin_test.mjs](scripts/addin_test.mjs) over the lanes in
[test/addin/lanes.mjs](test/addin/lanes.mjs).** A lane is one scenario file, a `node:test`
file, and the runner starts each in a process of its own (`node --test`), a few at a time
(`--jobs`, default 2), handing it its lane in `TB_ADDIN_LANE`: a slot from `tbbroker` (its
private desktop and number; the runner leases it as the lane starts and hands it to the lane's
process), a work folder at `%TEMP%\tbaddin\<runner's pid>\<lane>`, and the install to copy.
Each IDE's DevTools port is one Windows picks; `lane.port` is the open IDE's. What the scenario does with that is
[scripts/lib/tb-lane.mjs](scripts/lib/tb-lane.mjs): it makes the lane's copy of the install
on first use, exports an install sample project (`addSample("Sample 15")`, the install only
read), builds an add-in and puts it in the copy (`addAddin`), and opens a project (`open`),
one IDE at a time, refusing one that does not compile. `close` ends the IDE and then fails
the lane if the compiler crashed meanwhile, or if a javascript dialog opened that the
scenario did not take out of `c.dialogs`, since the IDE opens one only on an error path;
then it deletes the copy. A scenario file is one `scenario()` block, from
[test/addin/scenario.mjs](test/addin/scenario.mjs), which gives it the lane and closes the
lane in the block's last test. **What the close finds fails the lane only because the close is
a test:** a throw from an `after` hook marks the file `✖` but leaves `node --test`'s exit code
0, and the runner judges a lane by that code. The block's `after` hook closes the lane only
when that test never ran, as when a `before` hook fails. Run outside the runner, the block is
skipped, so a bare `node --test` never starts an IDE.

**A process per lane, not `node:test`'s own concurrency.** `node --test` can run files in
parallel, but it cannot hand each file an environment of its own, and the runner has to
choose which lanes may run together (below). A lane's output is held until it ends and then
printed whole, so two lanes' reports never interleave. `--timeout` (default 600 s) ends a
lane still running; its process's job takes the IDE with it.

**Every IDE a lane opens has a page of 1600 by 1000 CSS pixels**, in `ide-test` and
`addin-test` alike. `Lane.open` and `Lane.openNoProject` call `fixPageSize`
(`Emulation.setDeviceMetricsOverride`, `deviceScaleFactor: 0`, so at the display's own
density) as soon as they attach, before the compile settles and before any tool window
shows; `PAGE` and `fixPageSize` are in `scripts/lib/tb-lane.mjs`. The reason: the IDE opens
its window at the geometry in the user's `Window` key, which the harness puts back but never
sets, and the private desktop has the display's size, so the window opens there unmoved and
unclamped. At the user's 1200 by 900, 150%, the page is 800 by 606, where a tool window floats
over the toolbar's buttons and most of the code editor, and a scenario that clicks or hovers
there passes on one machine and fails on another. A lane in `lanes.mjs` names another size
with `page` (`null` keeps the window's own), `Lane.open` takes `page` for one IDE (the help
lane's 800 by 600 case), and `fixPageSize(c, size)` changes it while the IDE is open (the
help lane's short page for its hover case). The window keeps the user's position too, so a screen
coordinate is not the page's: a scenario that checks one adds the page's `screenX` and `screenY`
(`datasheet`; 92 and 47 px for a window at 128, 70 and 150%). Only a runner's lane has the size by default
(`addinLane`): a `Lane` made elsewhere (`try_help_addin`, whose IDE is on the user's desktop;
`shoot_docs` and `svgshot/probe`, which set 1280 by 880 at 2x themselves) leaves the page
alone unless it is given `page`.

**The runner owns the registry, and checks it afterwards.** It calls `startTidy` with every
lane's folder before the first lane starts, so the lanes inherit `TB_REGISTRY_OWNER` and
leave the registry alone, and `finishTidy` once the last has ended, which puts back the
project state, the association and the `Window` key; the summary line counts the writes of
each. Then it checks rather
than trusts: no project-state or recent-list entry may name a lane's folder, no build target
may be remembered for one (both read only: an IDE with `IDE_FLAGS` writes neither, so an
entry means the flags failed), and the add-ins' settings must be as recorded. Any failure
is exit code 3, which wins over a lane's failure (1): the registry is what to repair.
While another harness run is still running, the lists and targets are that run's to put back
and are not checked; the report line says which pid.

**An add-in's own settings are the runner's too.** `SaveSetting` writes under
`HKCU\Software\VB and VBA Program Settings\<app>`, the same key as any installed copy of the
add-in, so a lane names its add-ins' application names in `lanes.mjs` (`settings`). The
runner records and deletes those keys before each lane that names them, so that the add-ins
start from their defaults, and puts them back as the lane ends, the record in a journal
meanwhile (`shot-journal.mjs`, under the user's own `TEMP` in `tb-lanes-journal`), from which
the next run puts back what a killed one left. Two lanes that name the same application never
run at once, because each deletes the key its add-in reads. **Two runs at once are kept apart
only under Drover**: two `help-offline` lanes, of this repository and of another project, once
cleared `tbDocsHelp` under each other, and both failed. So the wrappers pass `--drover` when the
Lanes clone is usable (owner), and a lane with `settings` holds the machine-wide resource
`tb-addin-settings`, declared in `jobs/addin-test.job.json` and `jobs/ide-test.job.json`; a job of
another project that runs such lanes declares it too. The lanes are units of a process that
speaks Droverish, not one plain unit, for two reasons: only the lanes that clear settings wait,
and only such a process is given time to put the settings back when it is stopped (`leave`). An application key that appears during the run and that no lane named is
reported, since it is almost certainly an add-in whose settings will stay behind; the
report names it and leaves it. `settingsKey` refuses the IDE's own `twinBASIC_IDE`, which
holds all of the IDE's settings and which the tidy puts back only value by value.

**Every IDE a lane starts has an `APPDATA` of its own**, `<work>\appdata`. The compiler
also loads the add-ins in `%APPDATA%\twinBASIC\addins\<arch>` (P6 in WIP.HelpAddin.md),
from the folder the page sends it, which the page makes by expanding `%APPDATA%` in the
IDE's own environment. So `Lane.open` and `Lane.buildAddin` start their IDEs with `APPDATA`
naming the lane's folder, and each checks, once the compile has settled, that the page's
folder is under it (`checkAddinsRoot` in `tb-ide-addins.mjs`): an IDE that stopped taking the
folder from its environment may have loaded the user's add-ins, and the lane fails rather
than test something else. The check runs after the fact, because the add-ins load
while the project opens.

The user does not have to move their add-ins out to run the tests: the runner never writes to
the user's `APPDATA` folder, and a lane's IDE loads only what its own folders hold.
`tbbuild`, `tbrun` and `examples.bat` keep the user's `APPDATA`: they build the user's
projects, and the same folder holds the packages the user has downloaded. `TB_ADDIN_TEST` is
what keeps a user's add-in from acting outside the IDE there.

**Ctrl+C ends the lanes and still puts everything back.** The runner handles `SIGINT`: it
starts no more lanes, ends the running ones, waits, and tidies (with two lanes' IDEs open it
ends both and puts everything back within two seconds). Testing it needs care: Windows passes
a process's "ignore Ctrl+C" setting on to the processes it starts, and every process started
from the session that ran the test has it, so a `CTRL_C_EVENT` sent with
`GenerateConsoleCtrlEvent` into the runner's own hidden console reaches nothing. Start the
test through a PowerShell that first clears the setting (`SetConsoleCtrlHandler(NULL,
FALSE)`).

**The scenarios.** `sample10` and `sample15` cover Stage 1 of WIP.HelpAddin.md, and the
others are Stage 2's probe lanes:

- [test/addin/sample10.test.mjs](test/addin/sample10.test.mjs): the add-in loads and prints
  its five `OnProjectLoaded` lines, naming the project; its image button's message box; its
  tool window; the three-button message box answered `button2`, then the follow-up
  answered `ok`; a notification; a DEBUG CONSOLE line, read from a mark.
- [test/addin/sample15.test.mjs](test/addin/sample15.test.mjs): the add-in loads; its tool
  window opens with every option off, which also shows the runner deleted its saved
  settings; a typed search lists all nine matches in both files of
  [test/addin/host](test/addin/host), each with its `[line,column]`; a click on a match
  opens `Haystack.twin` at 4:13; and Match case narrows the results to seven and is saved,
  read back through `savedSettings`.
- [test/addin/keys.test.mjs](test/addin/keys.test.mjs), P1 and P2: it builds its own probe
  add-in from [test/addin/probes/keys](test/addin/probes/keys), which registers eight key
  strings and prints a line to the DEBUG CONSOLE when one fires. It checks that they were
  stored lowercased, then presses each key with nothing focused, followed by `q`, whose
  shortcut always fires: once `q`'s line is back, a key that has printed nothing has fired
  nothing. Each press waits 600 ms first, so that no press is paired with the one before
  it; the last P1 test does the opposite on purpose. Then F1 and a letter in the code
  editor, and F1 with signature help showing, from Ctrl+Space inside `FindTheNeedle(`.
- [test/addin/panes.test.mjs](test/addin/panes.test.mjs), P3, P4 and P12: its probe add-in,
  from [test/addin/probes/panes](test/addin/probes/panes), opens a tool window holding HTML
  set through `innerHTML`, an element given `onclick` as a property, two ways of raising a
  custom event from plain HTML, and an iframe whose `src` is `TB_PANES_URL`. The scenario
  hands the IDE that variable through `Lane.open`'s `env`, which `Environ$` then reads in
  the add-in (P10), and serves the pages itself, from an HTTP server of its own on both
  loopback addresses of one port, recording each request's `sec-fetch-dest`. The server is
  on `localhost` because the IDE's page is: the frame is then on the same site, in the
  page's process, where `Page.getFrameTree` lists it and `Page.createIsolatedWorld` reads
  its document without touching the page's script. A frame on another site is a DevTools
  target of its own, type `iframe` in `/json/list`, which the parent's frame tree does not
  list --- a check of a live site has to attach to it separately. The scenario
  turns on `Runtime` to record page exceptions, which is how P12's `TypeError` is seen. Its
  last test is not a numbered probe: a third button opens two tool windows given no id,
  which are one window.
- [test/addin/symbols.test.mjs](test/addin/symbols.test.mjs), P5: no add-in. It opens the
  project in [test/addin/probes/symbols](test/addin/probes/symbols), which references tbIDE
  and is never built, and asks the compiler about names in it the way the IDE's own code
  does: hover, Go To Definition, signature help and a completion's details, each with the
  parameters the IDE's own code sends. The page's call answers through a callback, so each
  question is one `Runtime.evaluate` of a promise. Positions are found in the source by
  text, so an edit to the probe project does not shift them.
- [test/addin/ideserver.test.mjs](test/addin/ideserver.test.mjs), P13: no add-in either. It
  writes fifteen files under `ide\p13\` in the lane's copy before the IDE starts, and one
  more after, then fetches each from the page, relative to its base URL, and compares a
  SHA-256 of the body with the file's. The guard before the writes checks that the folder
  is inside the lane's own folder, since the real install's `ide\` is one wrong path away.
- [test/addin/appdata.test.mjs](test/addin/appdata.test.mjs), P6: it builds the AppDataProbe
  add-in from [test/addin/probes/appdata](test/addin/probes/appdata) with `Lane.buildAddin`,
  which leaves the DLL in the work folder, and copies it into the lane's own `APPDATA`
  rather than the copy of the install. The probe prints the file it was loaded from, found
  with `GetModuleHandleExW` on one of its own functions, and the `APPDATA` it sees. The last
  test points the page's `commonFolderRootPath` at a second folder and restarts the
  compiler with the toolbar's button, so the new compiler inherits the old `APPDATA` but is
  sent the new folder.
- [test/addin/arch.test.mjs](test/addin/arch.test.mjs), P7: it builds the ArchProbe add-in
  from [test/addin/probes/arch](test/addin/probes/arch) twice, with `Lane.buildAddin`'s
  `arch` set to each target, and puts each build in both add-in folders of its bitness, the
  copy's (`Lane.placeAddin`) and the lane's `APPDATA`'s, under two names. The probe prints
  its bitness, from `LenB` of a `LongPtr`, the process's executable and its own file. The
  scenario opens the host, switches it to win64 and back with `Lane.setBuildTarget`, and
  after each checks which copies loaded.
- [test/addin/reload.test.mjs](test/addin/reload.test.mjs), P8 and P9: it builds the
  ReloadProbe add-in from [test/addin/probes/reload](test/addin/probes/reload) as it is and
  again from a copy with its `BUILD` constant changed, so the two builds name themselves in
  everything they add to the IDE. With build A loaded, it tries to overwrite and delete the
  file, renames it aside, and restarts the compiler (`Lane.restartCompiler`); then it puts
  build B in its place and restarts again. After each step it reads the page's toolbar
  buttons, `addinKeys`, `toolWindowsById` with each window's body and empty body, and a
  press of Shift+F1. Whether the add-in's `Class_Terminate` runs is written to a file,
  `TB_RELOAD_FILE`, not to the DEBUG CONSOLE, and an object the add-in drops as it loads
  shows that a `Class_Terminate` that does run reaches the file.
- [test/addin/entry.test.mjs](test/addin/entry.test.mjs), P14: it builds the EntryProbe
  add-in from [test/addin/probes/entry](test/addin/probes/entry) once, reads its exports with
  `dllInfo`, and writes four copies with the one export name patched in place: the plain
  name, `_v2`, `_v3` as built, and `_v4`, none longer than the original, with NULs after
  it. The export table has one name, so its sorted order, which `GetProcAddress`
  searches, cannot change.
- [test/addin/env.test.mjs](test/addin/env.test.mjs), P10: it builds the EnvProbe add-in
  from [test/addin/probes/env](test/addin/probes/env), which prints one line as the project
  loads: `Environ$("TB_ADDIN_TEST")`, the same through `GetEnvironmentVariableW` (`(unset)`
  when absent) and its process id. The first test asserts `1` twice and that the id is the
  compiler's; the second restarts the compiler with `Lane.restartCompiler` and asserts `1`
  twice and a different id; the third is the control, `closeProject` and then `Lane.open`
  with `env: { TB_ADDIN_TEST: undefined }`, and asserts an empty `Environ$` and `(unset)`.
  The probe opens nothing, so running an IDE without the variable is safe. The second IDE
  takes the lane's slot once the first has been ended.
- [test/addin/toolwindow-layouts.test.mjs](test/addin/toolwindow-layouts.test.mjs): two IDE
  defects of BUGS-TO-REPORT.md, `toolwindow-show-suggested-size` and
  `layout-loses-addin-toolwindow`, which the help add-in works round in `layouts.js`. Its
  LayoutsProbe add-in ([test/addin/probes/layouts](test/addin/probes/layouts)) has one tool
  window with a suggested size, two buttons that show and hide it, and an `OnClose` that
  prints `closed` and makes the window again. The scenario makes layouts in
  `customPanelLayouts`, applies them with `setActivePanelLayoutName`, resizes the floating
  window with mouse events on its resize bars, and reads `toolWindowsById`. A floating window
  the IDE loses stays lost through a compiler restart, so the docked case opens a second IDE.
  About 35 s.
- [test/addin/console-colour.test.mjs](test/addin/console-colour.test.mjs): the IDE defect
  `printtext-colorrgb-ignored` of BUGS-TO-REPORT.md. Its ConsoleColourProbe add-in
  ([test/addin/probes/consolecolour](test/addin/probes/consolecolour)) has two buttons: one
  prints a line with `DebugConsole.PrintText` for no colour, 0, four RGB colours and four of the
  five codes `event_output` reads from the compiler's own output, the other for `&HFD0000`, the
  native-exception code. The scenario reads each line's HTML from
  `debugConsoleContent.dataNodes` and the colour its class gives, and `g_TraceMode`. About 15 s.
- The tbIDE lanes of BETA 1045, `designers`, `menus`, `datasheet` and `ico-cur`, are described in
  [WIP.tbIDE.md](WIP.tbIDE.md#the-beta-1045-surface), with their times. The lanes `references`,
  `parent`, `widgets`, `detach`, `help` and `help-offline` are described in their files' headers.

**Timing:** the lanes before BETA 1045's, other than widgets (24 s alone), take about two minutes at the default two at a time
(the env lane is 16 s alone, the help lane 15 to 18 s, of which its cases are about 6 s). Typical lane costs: an add-in build about 10 s, a host IDE
about 9 s, a scenario 2 s; the slowest lanes are arch (56 s: two builds and two switches of
target) and reload (47 s: two builds and two restarts).

**Known gaps and behaviours:**

- The runner does not compare the IDE's own `IDESettings`. Compare them by hand around a
  lane that could change them, such as the panes lane, whose floating tool window has a
  persistence id (13 values, identical afterwards).
- An application key a lane's add-in writes that `lanes.mjs` does not name makes the run
  fail and name the key (tested with `GlobalSearchAddIn`); a planted extra value in a named
  key comes back exactly.
- An `--only` that matches nothing is refused with exit code 2. `--timeout 8` ends lanes
  mid-build and leaves the registry as found and nothing running.
- Exporting the samples leaves the install's `projects` folder as it was, mtimes included.

## Reading and patching the IDE's main.js

`scripts/ide_js.mjs` and its library `scripts/ide-js/lib.mjs` (the rules are in
[WIP.md](WIP.md#driving-the-twinbasic-compiler), *Fixing the IDE itself*, and under
[Rules](#rules) above; the usage is on
[Tools-Defects](docs/Documentation/Tools-Defects.md#ide_jsmjs)).

**What the file is.** BETA 1010's `ide/main.js` is one line of 1,263,324 bytes: 314,309
tokens, no comment, no source map. Its top level is 979 function declarations, 46 classes
and 793 `var`/`const` declarations, so 1,295 units (functions and class methods). It has
9,346 locals, 9,245 of them one letter long. The minifier removed whitespace and renamed
locals and parameters, and nothing else: every top-level name, property and global
survives, which is why a unit's name is the anchor of the map.

**Why edits are splices, never a print.** Any printer (prettier, recast, astring) rewrites
the whole file --- quotes, parentheses, spacing --- so a patched copy would differ from the
install in every byte, and a lane result could not be put down to the fix. acorn's tokens with
their ranges, the comments and the whitespace between them make up every byte of the file
(`survey`'s `coverage`, exact on 1007 and 1010), and an edit replaces a range of the original
text, so a patched `main.js` differs from the install only inside its edits. The view is
prettier's, for reading and for writing a fix, and nothing goes back from it character by
character: a fix comes back as the token diff of the unit.

**Why a local is keyed by where it is declared.** The minifier gives the same local another
letter in another build, so a minified name keys nothing. A scope path and a place in the
scope's declarations do not change while the code does not, and a unit's shape (its syntax
tree with every local replaced by its key, hashed) says whether it did. From 1007 to 1010,
1,294 of the 1,295 units have the same shape; the one that changed is `designer_PropertyPage`.
The committed map's 13 names, named on 1007, check on 1010 as 9 exact, 1 carried and 3 for
review, all three in `designer_PropertyPage`.

**Why a `review` name is not applied.** A local used more or less often in a changed unit is
probably the same variable, but may not be, and a wrong name in a view misleads more than a
minified one does. `seal` after a look applies it again.

**Why the patch checks shapes twice.** First, the fix in our names and the fix turned back into
the build's names must have the same shape: a new variable the fix names like one of the
build's minified names would otherwise take over that name's references. Second, each patched
unit must have the shape of the fix, so the patched file runs what the fix shows, whatever the
token diff and the spaces it glues in did.

**Why tokens compare strings by value.** prettier writes `"x"` for `'x'` and `0.5` for `.5`, so
a fix copied from the view would otherwise rewrite every literal it touches. Parentheses are
not normalised: prettier adds them around mixed `&&` and `||`, and such a fix comes back with
edits that add them. They change no shape, so the patch is right, just not the smallest.

**The IDE does not check `main.js`.** A copy of BETA 1010 patched with the two edits of
`export-verbose-done-escaped`'s fix (in git history) ran the export lane: the defect's test
reported that it no longer reproduced, its two controls and the lane's other tests passed, and
`bug_repro.mjs verify debug-print-escaped-twice` said NO LONGER REPRODUCES, where an unpatched,
byte-identical copy reproduces it. `patch` writes that fix byte for byte the same.

**The packages.** eslint-scope does the scope analysis, which decides which identifiers are
one variable: hoisting, block and class scopes and `catch` all have to be right for a rename
to be, and it is ESLint's own. prettier prints the view and the fix shape only, and is loaded
on first use. Both are in `package.json` (owner, 2026-10-18), prettier at an exact version:
another version may print a unit otherwise, and a fix shape's diff and line numbers are what
it prints.
