---
title: Code Samples and Attributes
parent: Tools and Scripts
grand_parent: Documentation Development
nav_order: 5
permalink: /Documentation/Development/Tools-Samples
---

# Code Samples and Attributes
{: .no_toc }

Compiles the documentation's own code samples, and surveys and probes where the compiler accepts each attribute. The command-line conventions every tool shares are under [Command-line conventions](Tools#command-line-conventions).

* TOC goes here
{:toc}

## check_examples.mjs
{: #check-examples }

    node scripts/check_examples.mjs [--only <regex>] [--census] [--propose [--apply]]
                                    [--report <file>] [--jobs N] [--batch N]
                                    [--ide <path>] [--build | --llvm] [--keep] [--fresh]
                                    [--verbose] [--json] [--drover]

Compiles the documentation's own code samples. No other gate evaluates a ` ```tb ` fence ([`check_code_regions.mjs`](Tools-Toolchain-Tests#check-code-regions) only protects its contents), so a sample that does not compile can ship with every gate green. This tool asks the compiler. [`examples.bat`](Tools#examplesbat) is how it is usually run, and [Authoring Pages](Authoring#checking-that-a-sample-compiles) is where a sample opts in.

Each marked sample is generated into its own `Module tbx_<hash>`, packed with a template project, and built the way [`tbbuild.mjs`](Tools-Compiler#tbbuild) builds. The report converts the generated file and line of each diagnostic back to the page and the line in it:

    FAIL  docs/Reference/Core/Unload.md:24  (Reference/Core/Unload.md#1)
            does not compile (module, inferred, console)
            docs/Reference/Core/Unload.md:32: TB5134 duplicate definition [UserForm_Click]

**The shape of the sample decides what is generated around it.** A whole `Class` becomes a file of its own; procedures and module-level declarations go inside the generated module; loose statements go inside a `Private Sub` in it. The markup states the slot only when the inference is wrong, and the report names the slot used either way.

**Samples that belong to one program are grouped with `projname`**, and a group is compiled as its own project with nothing else in it. Otherwise a page that presents one program in pieces passes only if its pieces happen to share a generated project, so the same page can pass a full run and fail an `--only` one. A group that is only half marked is reported as such. An `--only` that leaves part of a group out of a run says so, because what that run reports about the rest of the group differs from a full run's.

| Flag | Effect |
|---|---|
| `--only <regex>` | Restrict to pages whose path matches. The path is page-relative, as in `^Reference/Core`. |
| `--census` | Count the `tb` fences, those marked `check_build` (compiled) and those of them also marked `check_run` (built and run), then classify every fence and print the table --- how many are whole files, procedures, statement runs, and how many are fragments no wrapper can rescue --- then the fences marked `inert` by reason, and finally the **undecided** ones: classifiable, unmarked, and not inert. That last number is the backlog. No compiler, no IDE, well under a second. |
| `--propose` | Compile the unmarked samples too, and list the ones that would pass. An unmarked sample that fails does not fail the run; a marked one does. It ends with the grouping `--report` prints. |
| `--apply` | With `--propose`, add the bare marker to the fences that passed in that run. It never touches a fence that already carries markup, so a re-run is a no-op. Read the diff. |
| `--report <file>` | Group the findings of a survey saved with `--propose --json`: by diagnostic, section, unresolved name, wrapper and page. It needs no compiler, so the slow run happens once and the grouping can be iterated on. |
| `--jobs <n>` | Concurrent IDE lanes. Default 4. Each lane has its own workspace and slot from [`tbbroker`](Tools-Compiler#tbbroker) (a private desktop), and each IDE a DevTools port Windows picks. A lane opens its projects one after another in one IDE. |
| `--batch <n>` | Upper bound on samples per generated project. Default 120. The batcher packs fewer when there are lanes to fill. |
| `--ide <path>` | `twinBASIC.exe`. Default: `$TB_IDE`, else the newest `twinBASIC_IDE_BETA_<n>` on the Desktop. |
| `--build` | Also build each project that compiles without errors. A project whose build fails is cut down, as for a crash, to the samples that fail it. A project whose compile has errors is not built: the run names its first error and counts its samples as "compiled but not built". |
| `--llvm` | Build with LLVM (implies `--build`) by setting each project's compiler options to `+llvm`. It needs a Professional or Ultimate licence and exits 2 without one. A sample that fails under `--llvm` but not under a plain `--build` is one LLVM cannot generate code for. The run holds one lease on the LLVM cache server, which every lane's compiler shares, for its whole length, so that the server never ends with one lane's IDE. |
| `--keep` | Leave the generated projects on disk and print where. The folder stays until it is deleted by hand: a later run removes the folder of an earlier run that has ended, but not one that run was told to keep. |
| `--fresh` | Start a new IDE for every project, as `tbbuild` does, instead of opening each lane's projects one after another in one IDE. It reports the same findings, more slowly. It cannot be given with `--census` or `--report`, which start no IDE. |
| `--verbose` | Report warnings as well as errors. Only errors ever fail the run. |
| `--json` | One object on stdout; every report line moves to stderr. |
| `--drover` | Run under Drover, as [`drover_one.mjs`](Tools-Compiler#drover-one) runs a command, as the one unit of `jobs/one-wide.job.json`, which asks for a width of the processors: `--jobs` is then at most the width given. |

**Templates live in `test/example-projects/`**, one directory per template, each an exported project tree --- a `Settings` file and a `Sources/` folder. A fence names one with `project=`.

- `console` is the default.
- `packages` references every package the IDE ships. A page under `Reference/Built-In/` or a package tutorial gets it without asking.
- `form` is `console` with a real, empty `Form1`, for the samples that draw on a form or read its properties: a form made in code has no designer file and cannot be drawn on.
- `form-svg` is `form` with the project's Runtime SVG support feature flag on, for the samples that load or show an SVG.
- `contributed-<Package>` is `console` with a reference to one contributed package, at the version its section's `indexed_from` names, and to what that package's samples name besides (WinReg's need WinDevLib's types and declarations). A page under `Reference/Contributed/<Package>/` gets it without asking, so each package's samples compile in a project that references that package alone, as a reader's does. The packages are not in the repository: the tool downloads each version from TWINSERV the first time it is needed, keeps it in `%LOCALAPPDATA%\tb-twinserv\` (unpacking it again if a file of it goes missing), and embeds it in every project built from the template. So the first run of these samples needs the network. An error inside an embedded package's own source fails nothing: the run reports it as a note naming the package, since the package is someone else's code, and the package's page says it does not compile.

After each `check_run` sample the run unloads every form the sample left loaded, so a sample that forgets `Unload Form1` neither keeps the run waiting nor leaves its drawing for the next sample.

Each template also carries a **stage set**: a module declaring the control instances the samples assume, `Text1`, `ListView1`, `CefBrowser1` and the rest. A sample that says `Text1.Text = "hi"` is form code-behind and cannot compile alone, because the designer declares `Text1`. Declaring the instances lets the compiler check that the member exists, takes those arguments and has matching types. The list is written out, not inferred from identifiers ending in a digit, which would also declare `Var1`, `Arg1`, `Line2` and `VBA7`.

**A sample can take the compiler down**, and one in this corpus does. twinBASIC runs the compiler in the same process as user code, so in a batch of a hundred a crash costs the other ninety-nine their result. `tbbuild` reports a crash as exit 4 and names the file the compiler was parsing when it died. That file's sample is built on its own and the rest of the batch without it, which usually costs two extra builds. When no sample is named, the batch is split in half repeatedly until the offending sample is alone (O(log n) extra builds). A crash that needs several samples at once is searched for as a set, and all of them are reported. The finding names the sample or set and points at `BUGS-TO-REPORT.md`.

**A sample can compile and still fail the build.** The front end accepts constructs that code generation refuses, so `--build` presses Build on each project that compiled without errors, and `--llvm` does the same with LLVM switched on. A build can fail once and pass when repeated, so a failed build is repeated once, and only a second failure counts. `tbbuild` reports a failed build as exit 5 and names no sample, so the project is cut by halving, as for a crash, until one sample is left or the samples a failure needs together are found. The finding says "fails the build", and its second line says "the LLVM build" under `--llvm` and "the build" otherwise.

**`test/harness.json` names the samples a mode does not take to a stage, and each phase's limit**, which the options `--compile-timeout`, `--build-timeout`, `--compiler-run-timeout` and `--compiler-run-quiet` override. An LLVM refusal fails the build wherever it is printed, and each excluded package has a canary that says when it is fixed: [test/harness.md](https://github.com/twinbasic/documentation/blob/main/test/harness.md) is the file's contract.

A build refuses three things a compile accepts, so batches are arranged around them:

- an `expect-error` sample is batched apart from the samples that should build;
- a sample or group that declares its own `Sub Main` gets a project of its own without the template's `Main`, because two make the startup object ambiguous;
- two samples that export one `[DllExport]` name are kept in different projects.

**A sample can be run.** A statement sample marked `check_run` is built and run in every mode, and what it prints is compared with what the page says it prints: a trailing comment on a `Debug.Print` line, up to a ` -- ` that starts a note, or the comment lines under an `' Output:` line ([Authoring Pages](Authoring#checking-that-a-sample-compiles) has the markup). A project may have only one `[RunAfterBuild]` Sub (TB5114), so run samples are batched apart from the rest. Each run batch gets one generated `Module tbxRun` whose `[RunAfterBuild]` Sub calls each sample's body in turn. It prints a marker line before and after each call, and an `On Error GoTo` handler around each call keeps one sample's error from ending the rest.

The handler is reached only by an error the sample does not handle itself, so a sample can demonstrate an error under its own `On Error Resume Next` and print `Err.Number`. (Checking `Err.Number` after the call could not tell the two apart: a procedure that handles an error with `On Error Resume Next` returns with `Err` still set, in VB6 and in twinBASIC alike.)

The run's console output is captured as [`tbrun.mjs`](Tools-Compiler#tbrun) captures it and split by the markers, so each line is charged to the sample that printed it. A sample that raises an error, does not return, or prints something other than the page says is a finding at the page line that states the value. A run sample is refused without being built if it is not `slot=sub`, is marked `expect-error`, calls `MsgBox` or `InputBox`, or contains an `End` statement: a message box waits for a click on a desktop nobody sees, and `End` ends every sample after it.

**A run sample can name the architectures it is run in.** `arch=win32,win64` runs it in a 32-bit and in a 64-bit project, and `arch=win64` in a 64-bit one only; without it a sample runs in a 32-bit one, as a new project is built. The 64-bit run is a copy of the sample, reported under its id with `@win64` after it, and batched apart, with its page's `hidden` context and staged files, in projects whose build target is win64. A sample in a `projname` or `concat_group` group, and one that is not run, may not ask: a sample that is only compiled is compiled the same for either target.

**A template whose package builds for one target alone builds every batch for that target**: `TEMPLATE_ARCH` in `scripts/lib/example-batches.mjs` names it. `contributed-tbSkiaPackage` is built for win64, compile-only samples and run samples alike, since that package stops a 32-bit build with `#Error`; its samples need no `arch=`.

**A probe is a sample the reader never sees.** A fence marked `probe` is not rendered, as a `hidden` one is not, but it is a sample of its own, built (and with `check_run` run and judged) as any other is, where a `hidden` fence is context that only travels with the page's samples. It checks a statement the page makes in prose or in a callout, whose code would tell the reader nothing: that a `Declare` of msvbvm60's `GetMem4` works in a 64-bit build, or that a conversion draws no warning, with the warning made an error by `[EnforceErrors]` in a probe that must compile. A probe has an `id=`, and a [marker](Tools-Toolchain-Tests#check-callout-evidence) beside the statement names it, `<!-- test: sample <id> -->`; a probe no marker names fails `test.bat`. One marked `hidden` too, or with no `id=`, is refused.
{: #probes }

    FAIL  docs/Reference/Default/VBA/Strings/InStr.md:77  (Reference/Default/VBA/Strings/InStr.md#3)
            prints "3", the page says "7"

**A batch can report nothing when it should report something.** `tbbuild` does not wait for a build: it reads the IDE's window, status bar and Problems panel once the compiler's status reads OPERATIONAL and either the IDE's traffic shows the compile has ended and the window agrees, or the window has stopped changing for five seconds. An IDE under load can be OPERATIONAL with an empty panel before it has published its diagnostics, and a read then reports every sample as compiling, which looks exactly like a batch with nothing wrong.

So every batch carries a canary: a module holding a `#Warning` directive, whose warning (`TB0005`) is known. A read with no errors in it must report the canary, or it is not believed. The module carries `[EnforceWarnings(TB0005)]`, so a project setting cannot ignore the warning or turn it into an error, and nothing else in the batch hides it. It is a warning, not an error, so a batch with nothing wrong still builds clean.

A read that holds real errors needs no canary, because the IDE was plainly not silent. Real errors are errors in the batch's samples, and errors outside every sample that the template does not draw by itself. A canary missing beside real errors is printed as a note.

A read with no errors and no canary is built once more, and if it is silent again, the batch is split in half repeatedly, as for a crash, until each part reports the canary or errors of its own. A single unit --- one sample, or a group compiled as one program --- that is still silent stops the run with exit code 2 and its name, because its clean result cannot be trusted. The template built with no samples, which is how the tool learns the errors a template draws by itself, follows the same rule.

**A sample can be compiled against a file.** A fence carrying `resource=<project-relative
path>` --- in any language, typically ` ```json ` --- is written into the generated project at that path instead of being compiled, and travels with its page as a `hidden` fence does. It is for the compile-time attributes that read a project file: `[PopulateFrom("json", "/Resources/MESSAGETABLE/Strings.json", …)]` fills an **Enum**'s members from that JSON while compiling, so the members the page's other samples name are checked against the file the page shows. The path may not escape the project --- no `..`, no drive letter, no UNC --- and a refused path is a finding.

**A diagnostic can also land outside every sample**, inside a referenced package's own source. For example, a generic instantiated with a type the project does not have is reported against the generic's own type parameter, in the package's file, and the sample that provoked it has no diagnostic of its own. The run fails with a row naming no page, and the same splitting isolates the sample, after one build of the empty template decides whether the row is the template's own. A split never cuts a `projname` group in half, and never separates a page's `hidden` context from the samples that need it.

**A lane opens project after project in one IDE.** Starting an IDE costs more than compiling a batch, so each lane starts one and opens every later project through the IDE's own **File > Open Project**, which closes the previous project and its compiler first. Before each switch the lane undoes what a project can leave in the IDE: the Safe Mode a compiler crash loop sets, and the trace mode a native exception turns on. A project that crashed the compiler is closed at once and never opened again in that IDE; the halves of its batch are other projects, and are. A lane gives its IDE up and starts a new one when a switch fails, after a harness fault, and after a compile that never settled, and a project that a reused IDE never reported open, or met a harness fault in, is built again in a new IDE before its result counts. The run's summary says how many IDEs were started and how many projects were opened in one already running. `--fresh` starts a new IDE for every project instead; the session that does this is `scripts/lib/tb-session.mjs`.

**A batch can meet its time limit.** A batch whose compile does not settle within `test/harness.json`'s `compile` limit, or that the IDE never reports open, is not judged. It is one finding, against its first sample, and the run goes on. Splitting it would not help: a template can meet the limit with no samples in it, when what is slow is loading the template and the package it embeds. The same holds for the build of a template with no samples in it, which tells a template's own errors from a batch's: when it meets the limit twice, the batch that asked is not judged, and the next batch of that template asks again.

These files under `scripts/lib/` belong to the tool:

- `tb-fences.mjs` needs no compiler --- fence extraction, the markup and the classifier --- and is where a new key or slot goes.
- `example-batches.mjs` packs samples into batches, cuts a crashed batch down, and holds the probes, which run before every run and in [`example-batches.test.mjs`](Tools-Toolchain-Tests#example-batches-test).
- `example-run.mjs` is what `check_run` needs without an IDE: which samples may be run, what a sample says it prints, the generated dispatcher, and the reading of the run's markers.
- `tb-install.mjs` finds the IDE and the compiler beside it, and is shared with the two other IDE-driving tools.
- `twinserv-cache.mjs` keeps the packages a template embeds in `%LOCALAPPDATA%\tb-twinserv`, shared with [`package_tests.mjs`](#package-tests) and `shoot_docs.mjs`: each version downloaded from TWINSERV once, and its tree unpacked again whenever it no longer holds exactly the files, at the sizes, that the manifest written beside it lists.

Exit codes: **0** every marked sample compiles, or none is marked (`--report` always, and `--propose` when it found only unmarked samples that fail, which is advisory); **1** a marked sample does not compile, a marker is misused, a template does not compile, the compiler crashed on a project, `--build` or `--llvm` found a sample that fails the build, a batch met its time limit, or a `check_run` sample raised an error, did not return or printed something other than the page says (the report names each); **2** the harness could not run: a refused command line, a failed self-test probe, no IDE, an unreadable `--report` file, a work folder it could not clear, an `--llvm` run on a Community or Personal licence, or a crash.

## package_tests.mjs
{: #package-tests }

    node scripts/package_tests.mjs (<Package> ... | --all-packages) [--arch win32|win64|both] [--timeout S] [--hang-timeout S] [--update] [--package-from <path>] [--drover] [--ide <path>] [--json]

It runs the packages named, each matched to its folder in any case (`tbregexp` is `tbRegExp`), or with `--all-packages` every package that has a test project but GdiPlus, which runs only when named (its known defects include cases that never return); a whole run takes several minutes a package, so it is never the default. With neither, or with both, it refuses and lists the packages that have a test project.

Runs the contributed packages' test projects. Each package the reference documents under `docs/Reference/Contributed/` has one in `test/package-tests/<Package>/`: `[TestCase]` Subs of `[TestFixture]` modules that check every claim the NOTEs and WARNINGs of its section make, a generated `RunAll` module, and `expect.json`. The README in that folder says how a case is written. Each case checks what is correct, so a defect of the package is a failing case, and `expect.json` records how each case fails, or that it never returns, on the version the section documents.

For each package and architecture (both by default), the tool stages the project with the package embedded, downloading it from TWINSERV into `%LOCALAPPDATA%\tb-twinserv` the first time, and runs it with [`tbrun --tests`](Tools-Compiler#tbrun).

**Testing a build that is not published.**{: #package-from } `--package-from <path>` embeds the one package named from a local copy instead of TWINSERV's: the package's exported folder, which the IDE writes beside its `.twinproj` and which holds its `Settings` and `Sources`, or a `.twinproj` or `.twinpack` file. Its project id must be the one the test project references. The folders that the IDE exports into its `Packages` for the default packages are left out, as a published `.twinpack` leaves them out. The cases are judged against `expect.json` as usual, so a case that a change of the package mends is reported *fixed*. The option is refused with `--update`, since `expect.json` is for the version the section documents.

Each case is then judged:

- **documented** --- as `expect.json` says;
- **fixed** --- `expect.json` says it fails or never returns, and it passes: the page's callout and the entry go;
- **changed** --- anything else: a claim of the page is no longer true, or the case is wrong.

A compile case that expects an error is in the package folder's `compile/`, a second project of compile cases only, because a project with compile errors runs none of its test cases. The tool stages it with the package embedded as well and judges its cases with the others; it is not published. A package that does not compile has that folder and no project, and its cases name the rows the compiler reports in the package's own sources; the tool runs it like any other.

A case that the IDE's own process would change is in the package folder's `exe/`, a third project, which the tool builds and runs with [`tbrun --exe`](Tools-Compiler#tbrun), every case in order in one process, and judges with the others. A `server.mjs` in that folder is started first, for the cases to call: it prints its port on its first line, and the exe reads the port from `PACKAGE_TEST_PORT`. This project is not published either.

What a package needs from the machine, such as a DLL it declares functions in and does not include, is named to its cases by an `environment.mjs` in the package folder: the tool runs it once for each architecture, before the first case, and gives the variables it returns to every run of the package's cases, in the IDE and in an exe. A case cannot find such a file from `TEMP`, because each IDE has a `TEMP` of its own. libgit2tB's names the folder of `libgit2tB.dll`, and builds the DLL there when it is missing.

A case that never returns stops the compiler. The tool catches it, runs the cases after it again in a new IDE, and from then on, once `expect.json` says so, runs it alone with `--hang-timeout`. A package listed in `CASES_PER_IDE` (`plugins/twinbasic/package-test-projects.mjs`) gets a new IDE every so many cases, for a package whose cases one process cannot all run. `--update` writes `expect.json` from the run, for the architectures run. The run also writes `RunAll.twin` again whenever the cases or `expect.json` change; [`check_package_tests.mjs`](Tools-Toolchain-Tests#check-package-tests) fails while it is out of date.

The build publishes each project as `<Package>-tests.twinproj` beside the package's section, and the section's landing page links to it. It carries none of the package's code: it references the package as a [linked package](../../Features/Packages/Linked), which the IDE loads from `%APPDATA%\twinBASIC\packages`. With the package's file there, the project's `Sub Main` runs every case and prints `PASS`, `FAIL` or `SKIP` for each in the DEBUG CONSOLE.

**Under Drover.**{: #package-tests-drover } On a machine with Lanes, the runner that shares the processors among several projects' builds and tests, `--drover` runs the same work as the job `jobs/package-tests.job.json`. The process started by hand writes `RunAll.twin` and, with `--update`, `expect.json`, starts Drover on the job and prints what the run prints. Drover starts the script again, and that process lists its work as units: one that makes the package's trees ready, then for each package and architecture the `compile` and `exe` projects, the run-time cases of each fixture module, and each case that never returns, and last a `report` unit that judges every case. Drover runs the units as the machine has room, several at once. The verdicts, `--json` and the exit codes are those of a run without Drover; each unit also says which of its cases are not as `expect.json` says as it ends. Drover's own logs and `result.json` go to a folder under `%TEMP%\tb-package-tests-drover` that the first line names. Without Lanes the option is refused.

It is outside every gate and CI: it needs Windows and a twinBASIC install. [`package-tests.bat`](Tools#package-testsbat) runs it.

Exit codes: **0** every case did what `expect.json` says; **1** a case was fixed or changed; **2** a refused command line, a package with no test project, or the harness failed.

## skia_pictures.mjs
{: #skia-pictures }

```text
node scripts/skia_pictures.mjs [--drover] [--dry-run]
```

Draws the pictures of the [tbSkiaPackage](../../tB/Packages/Contributed/tbSkiaPackage/) section with the package itself, and writes them into `docs/Reference/Contributed/tbSkiaPackage/Images/`. The drawing is the twinBASIC module `scripts/skia-pictures/Pictures.twin`. The tool stages it in a copy of the `contributed-tbSkiaPackage` sample template, with the package from the TWINSERV cache that [`check_examples.mjs`](#check-examples) uses, and runs it with `tbrun` for **win64**, the one target the package builds for.

Each picture is written twice, `<Name>.png` for the dark theme and `<Name>.light.png` for the light one, each on a background of its theme and in colours of its own, at twice the size a page shows it at. The tutorial's card is written once: it is the output of the tutorial's own program. The tool lists each file with its size, and the `{:width height}` that a page gives the dark one.

`--drover` runs `tbrun` under Drover. `--dry-run` leaves the pictures in the temp folder, `%TEMP%\skia-pictures\out`, and copies nothing.

It is outside every gate and CI: it needs Windows and a twinBASIC install. Run it after a change to the module, or when the section moves to a new version of the package, and look at the pictures before committing them.

Exit codes: **0** every picture was drawn; **1** the program did not run, or a picture it names is missing; **2** a refused command line, or the package could not be had.

## vba_host_test.mjs
{: #vba-host-test }

    node scripts/vba_host_test.mjs check [--sample 9]
    node scripts/vba_host_test.mjs run [--sample 9] [--dir <folder>] [--form <file>|--no-form] [--security 1|2|3] [--timeout S]
    node scripts/vba_host_test.mjs export-forms <database> [--out <folder>]
    node scripts/vba_host_test.mjs probe-class [--out <folder>]

Hosts the control of an ActiveX sample on an Access form, by automation, and reads back what it did. Only Sample 9 (the Monaco control) has a module so far: `test/vba-host/Sample9.bas`.

The tool makes its database in a **Trusted Location** that the owner has added to Access: by default `.claude/vba-host` of the main checkout, which git ignores. The tool makes the default folder when it is missing, and Access trusts it again, since a Trusted Location is a path. A folder given with `--dir` must exist. A Trusted Location does not include its subfolders, so the database sits directly in the folder. The tool never changes an Office setting. A form made by `CreateControl` has no control object (error 2683), so the test loads a form that Access saved with the control placed by hand: `test/vba-host/Sample9Form.txt`, or `--form`. The fixture is the form text of such a form with its printer settings removed and the control's CLSID and class name changed to the sample's; `export-forms` makes the text.

`check` starts nothing. It reads the registry, and says whether 64-bit Access and the folder exist and whether the control is registered in the 64-bit view with a file that exists. The tool registers nothing and builds nothing: the sample is built for win64 by hand, which registers it, and unregistered after.

`run` makes a fresh `Sample9Host.accdb` in the folder, imports the module and runs its `RunTest` through `scripts/lib/vba.mjs`, so Access starts on a private desktop leased from [`tbbroker`](Tools-Compiler#tbbroker). `RunTest` loads the form, adds the event handlers of the [Hosting the control in Access](../../Tutorials/Samples/WebView2-Monaco-Control#hosting-the-control-in-access) code, opens it in Form view, and writes a `RESULT` line each for the form, `MonacoReady`, a `SetMonacoData` followed by `GetMonacoData`, and `MonacoContentChanged` after each of two `SetMonacoData` calls. When a `hold.txt` is beside the module's output file, `RunTest` keeps the form open after the second step until a `release.txt` appears, which is how `shoot_docs.mjs` takes a picture of the hosted control. The tool answers the control's own "WebView2 Runtime Error" boxes, which the control shows while the form loads without a window, and prints the driver's log, the boxes and those lines. `--security` is Access's `AutomationSecurity` (default 2, by the user interface).

`probe-class` makes a database of its own in the Trusted Location and, for each way of giving a control its class (the `Class` property, the read-only `OLEClass`, the `ControlSource` argument of `CreateControl`, Microsoft's Web Browser control), writes what Access accepted and read back, and the saved form's text, to `--out`.

`export-forms` opens a database, which must be a copy and never an original, with automation security low, and writes each form's `SaveAsText` (UTF-16) to `--out`, the way a fixture is made.

Outside every gate and CI: it needs Windows, 64-bit Access and the owner's Trusted Location. Exit codes: **0** every `RESULT` line passed; **1** one failed, or `check` found something missing; **2** a refused command line or a harness failure.

## gen_attribute_probes.mjs
{: #gen-attribute-probes }

    node scripts/gen_attribute_probes.mjs <out_dir> [key.md]

Generates twinBASIC probe projects from the `Applicable to:` lines in `Reference/Attributes.md`, for [`tbbuild.mjs`](Tools-Compiler#tbbuild) to compile. Each line is a claim about the compiler, and only the compiler can confirm it. The tool writes one source file per claimed target, so a single build answers every claim. A `Syntax:` or `Applicable to:` line inside a code fence is not read ([`census_attributes.mjs`](#census-attributes) reads the page through the same code, `scripts/lib/attributes-doc.mjs`).

A misplaced attribute comes back as `This attribute is not supported in this context` (TB5155) or `Syntax error.  No handler for this symbol` (TB5182). Which of the two arrives says nothing about whether the attribute exists, only that it is not accepted there.

The trees that come out are on two contracts that must not be mixed:

| Tree | Contract |
|---|---|
| `<out_dir>` | `AttributeProbes` --- every probe is expected to compile, so a diagnostic naming a probe module is a documentation defect. |
| `<out_dir>-2`, `<out_dir>-3`, ... | `AttributeProbes2`, `AttributeProbes3`, ... --- the same contract, one for each further target of an attribute a project may hold only once (one `[RunAfterBuild]` per project). |
| `<out_dir>-explore` | `AttributeExplore` --- **a diagnostic is the answer.** Questions the page cannot settle; each source file carries its own header saying how to read its result. |

Red in `AttributeProbes` is a defect; red in `AttributeExplore` is a result.

The tool also writes a key naming the `Attributes.md` line each probe came from, beside the tree rather than inside it, because anything inside gets packed into the `.twinproj` as a stray project file. Pack a tree into a project with [`impexp.mjs`](Tools-Compiler#impexp) before building it:

    node scripts/impexp.mjs import AttributeProbes.twinproj <out_dir> --overwrite

`impexp.mjs` exits non-zero when the pack fails. The compiler's own `import` verb takes the same command line, but **its exit code is `0` after every failure it reports**, so a script that packs with it and then builds will compile the previous `.twinproj`. (The one failure it does not report, a tree holding an embedded package, exits `999`.) Test the last line of its output for `... DONE` instead; [Import/Export Tool](../../Features/Packages/Import-Export-Tool#checking-the-result) has the caveat in full and a batch-file form of the test. Re-run the generator after editing `Attributes.md`.

Exit codes: **0** the probe project and the key were written, **2** a refused command line (no output directory included), or a crash.

## census_attributes.mjs
{: #census-attributes }

    node scripts/census_attributes.mjs [--ide <install>] [--exported <dir>] [--cache <dir>]
                                       [--refresh] [--samples] [--attr <name>]
                                       [--json] [--out <file>] [--dump-sites <file>] [--quiet]

Reports, for every attribute the twinBASIC packages use, **which enclosing construct and which kind of declaration it decorates**. It unpacks each package of an IDE install with [`impexp.mjs`](Tools-Compiler#impexp), scans the `.twin` sources, and writes a Markdown or JSON report. No arguments are needed: it finds the newest `twinBASIC_IDE_BETA_*` as [`tbbuild.mjs`](Tools-Compiler#tbbuild) does and caches the export under the build number. It is not part of the site build.

Against BETA 1010 that is 661 files, 9,788 attribute sites and 55 distinct attributes.

**A census is evidence, not applicability.** It says where an attribute *is* used, never where it *may* be used, and the two differ in both directions. The packages contain no use of `[Hidden]` on a whole **Class**, yet the compiler accepts one. They contain many on **Class** and **Interface** members, yet the compiler refuses the same attribute on the **Interface** lines inside a **CoClass**. To find out what the compiler accepts, use [`gen_attribute_probes.mjs`](#gen-attribute-probes) and [`tbbuild.mjs`](Tools-Compiler#tbbuild), which ask it directly.

Grouping is by enclosing construct *and* declaration keyword, because the keyword alone misleads. `[RedirectToStaticImplementation]` has 82 uses, on "a Property Get, a Function and a Sub", which by keyword suggests *procedure in a Class*. The compiler rejects that with TB5155, because every one of those uses is inside an **Interface**.

| Flag | Effect |
|---|---|
| `--ide <install>` | The install root to census. Defaults to `$TB_IDE`, else the newest `twinBASIC_IDE_BETA_*` on the Desktop. |
| `--exported <dir>` | Census an already-exported tree and skip the export entirely. |
| `--cache <dir>` | Where exports are kept. Defaults to a per-build folder under the system temp directory. |
| `--refresh` | Re-export even when the cache already holds this build. |
| `--samples` | Also census `projects/` and `addins/`, not only `packages/`. |
| `--attr <name>` | Report one attribute in detail instead of the whole table. |
| `--dump-sites <file>` | Write every raw site as JSON --- which file and line produced each row. |
| `--json` | Emit JSON instead of Markdown. |
| `--out <file>` | Write to a file instead of standard output. |

The report ends with what the scanner could not resolve, and **that section is expected to be empty**: an unresolved site is a scanner bug, not something to absorb. The scanner handles what this corpus does that a simpler sweep gets wrong: attributes spanning lines (`[Description("..." & vbCrLf & _` accounts for 3.8% of all attribute lines), comma-separated lists, arguments containing commas, escaped identifiers that look like attributes (`[_HiddenModule].Foo`, and Enum members genuinely named `[A4 Portrait]`), comments in four different positions, and block-tracking traps such as a UDT field called `Type As Long` or a module named `[_HiddenModule]`.

Exit codes: **0** the report was produced, **2** a refused command line, no install, an install with no package project, or a crash (a package that fails to export is left out of the census).

## sweep_attributes.mjs
{: #sweep-attributes }

    node scripts/sweep_attributes.mjs [--ide <twinBASIC.exe>] [--names <a,b,...>] [--sites <a,b,...>]
                                      [--forms bare|smart|all] [--no-tokens] [--jobs <n>]
                                      [--batch-size <n>] [--verify <n>] [--out <file>]
                                      [--dump-results <file>] [--work <dir>] [--keep] [--preflight]
                                      [--dry-run] [--list-sites] [--show | --hide] [--timeout <secs>]
                                      [--arch win32|win64] [--protocol <exe> [--protocol-args <JSON>]]

Asks the compiler where every attribute is legal. It writes each attribute name at each declaration site --- a Module, a Class member, an API `Declare`, a Type field, a parameter, an `Implements ... Via` statement, and so on --- in each argument shape, builds the projects the way [`tbbuild.mjs`](Tools-Compiler#tbbuild) does, and compares the answers with the `Applicable to:` lines in `Reference/Attributes.md`. The report lists the documented targets the compiler refuses, the targets that hold only partly, and the sites it accepts that the page never mentions.

It exists because the older tools leave a gap. [`census_attributes.mjs`](#census-attributes) says where the shipped packages *use* an attribute, and [`gen_attribute_probes.mjs`](#gen-attribute-probes) probes only the targets the page already *claims*: a line checked against only a Sub and a Const says nothing about an API `Declare`. This tool asks every question, so a missing target shows up as a row of the report.

The names come from every entry in `Attributes.md`, every name in the compiler's own token table (a pipe-separated string in the compiler binary, holding keywords, attributes and object members together), and `--names`. A token-table name is a *candidate*: it is an attribute only if some site accepts it. `Debug` is in the table and is not one.

**How an answer is made readable.** A clean build is not proof by itself, so the tool guards against the ways one goes wrong:

- **Baselines.** Every site is built with no attribute first, and one that does not build clean is voided, so a wrong skeleton cannot read as "every attribute is refused here".
- **Controls.** TB5155 and TB5182 do not separate "wrong place" from "no such attribute". An invented name is built at every site, and a probe that draws exactly what the control draws is a refusal whatever its code. A site whose control compiles is voided.
- **Canaries.** Three probes (one clean, one refused for context, one unknown) ride in every batch. What they must draw is fixed in the script, and the tool builds them alone first and stops unless they draw it. A batch whose canaries differ, or that holds an error row belonging to no probe, is halved rather than believed. That catches a compiler that stops reporting after so many errors, or a syntax error that suppresses the diagnostics of other files.
- **Isolation.** Halving also finds the probe behind a compiler crash or hang, and a crash that needs several probes together is reported as such.
- **Batching.** Batches are shuffled, and an attribute the compiler allows once per project (`[RunAfterBuild]`) goes in one probe to a batch, or its TB5114 would read as acceptance.
- **`--verify N`** rebuilds N random probes in fresh batches and compares.

| Flag | Effect |
|---|---|
| `--names`, `--sites` | Restrict to these attribute names (any case) or site ids. `--list-sites` prints the ids. |
| `--forms` | `bare`, `smart` (the default) or `all`. Smart gives every documented attribute every argument shape, a token-table name its bare form, and more shapes only where a site recognised it. A shape known to be required is always tried. |
| `--no-tokens` | Leave out the token table. |
| `--jobs` | Concurrent IDE lanes (default 4), each in a slot of its own from [`tbbroker`](Tools-Compiler#tbbroker). |
| `--batch-size` | Probes per project (default 400). |
| `--verify N` | Rebuild N random probes and compare. |
| `--out <file>` | Write the Markdown report there. Without it the report goes to standard output. |
| `--dump-results <file>` | Also write every result, raw, as JSON: each name at each site with the answer for each argument shape. |
| `--work`, `--keep` | Where projects are staged, which must be under the system temp folder, and whether to keep them. Kept projects stay until they are deleted by hand: a later run clears the default folders of runs that have ended, but not a kept one. |
| `--preflight` | Build only the canaries, baselines and controls, and stop. About 20 seconds, and the way to check a change to a site. |
| `--dry-run` | Count the probes and build nothing. |
| `--timeout <secs>` | The compile's limit for one build. Default: `compile` in `test/harness.json`. |
| `--show` / `--hide` | As for [`tbbuild.mjs`](Tools-Compiler#tbbuild). |
| `--arch` | `win32` (the default) or `win64`: the target the probes are compiled for. |
| `--protocol <exe>` | Compile over the IDE automation protocol in this IDE, `tblaunch.exe` or `tblaunch64.exe` of a tblaunch install, instead of over the DevTools protocol in `twinBASIC.exe`. `--ide` still names the install whose token table and build number are read. Not with `--show`. |
| `--protocol-args <JSON>` | With `--protocol`: the IDE's arguments, a JSON array of strings in which `{pipe}`, `{profile}` and `{project}` are filled in. The default is tblaunch's, `["ide","{project}","--automation","{pipe}","--profile","{profile}"]`. |

**`--protocol` is the sweep's port to the IDE automation protocol**, which is to replace the DevTools protocol when the IDE no longer runs in WebView2. It stays behind its flag until its runs agree with the runs without it. [`jobs/sweep-protocol.job.json`](#compare-sweeps) runs a narrowed sweep both ways on each target and compares the two.

**An Enum member cannot be tested.** On a line of its own inside an Enum, a bracket group is not an attribute but a member named by its text, so that form compiles whatever it names, an attribute that applies nowhere included; written inline, every attribute is refused. The site is voided, and a target on an Enum member is reported as one the sweep could not test.

**A clean build says the compiler accepts an attribute at a site, not that the attribute does anything.** The sweep reads the IDE's background compile, so a check made only when linking is not seen. To show an attribute's effect, use an A/B probe like X29 to X33 in `gen_attribute_probes.mjs`.

Like [`check_examples.mjs`](#check-examples), it needs a twinBASIC install and Windows with a private desktop, so it is outside every gate and CI. **Pass `--out` and `--dump-results`:** the report is the only product, and a run piped through `tail` keeps one line of it.

Exit codes: **0** the report was produced and its self-checks held; **1** a self-check found a fault --- a probe disturbed the canaries even beside nothing else, or `--verify` found a probe that answered differently the second time; **2** a refused command line, no install, canaries that do not draw what the script records, a harness failure, a run cut short (its report is written all the same, and says so at the top), or a crash.

## compare_sweeps.mjs
{: #compare-sweeps }

    node scripts/compare_sweeps.mjs <a.json> <b.json>

Compares the raw results of two runs of [`sweep_attributes.mjs`](#sweep-attributes), the files its `--dump-results` writes, and prints each member where they differ. The two agree when the build, the target, the forms, the voided sites, each site's control and every name's answer at every site in every form, with its codes and messages, are the same, and so are the crashes, hangs and stray rows. The lists whose order is the order the lanes finished in are compared without their order. The Markdown reports are not compared: they also count builds and splits, which depend on how the shuffled batches fell.

It is how a sweep over the IDE automation protocol (`--protocol`) is held against one over the DevTools protocol. `jobs/sweep-protocol.job.json` runs both on each target, under Drover, and this on each pair:

    python -m drover run jobs/sweep-protocol.job.json --param tblaunch=<tblaunch install> --param out=<folder>

`tblaunch` is the folder that holds `tblaunch.exe` and `tblaunch64.exe`, and `out` the folder the reports and results go to, outside the repository. `ide` names the `twinBASIC.exe` whose token table is read (by default the newest on the Desktop), and `names` the attributes swept (by default `Description,Hidden,ComExport`).

Exit codes: **0** the two agree, **1** they differ, **2** a refused command line or a file that cannot be read.
