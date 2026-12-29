---
title: Documentation Tools and Tests
parent: Tools and Scripts
grand_parent: Documentation Development
nav_order: 8
permalink: /Documentation/Development/Tools-Documentation
---

# Documentation Tools and Tests
{: .no_toc }

The package indexer, the help add-in's project file, and the gates and unit tests of this documentation's own tools: its symbol index, code samples, callouts, screenshots and package tests, and the tools that operate the twinBASIC compiler and IDE. [`test.bat`](Tools#testbat) runs all of the gates and tests but `check_shot_sizes.mjs`, which [`check.bat`](Tools#checkbat) runs. The tests of the build engine are on [Toolchain Tests](Tools-Toolchain-Tests). The command-line conventions every tool shares are under [Command-line conventions](Tools#command-line-conventions).

Paths that start with `builder/`, `lib/`, `book/` or `perf/` are in the build engine's folder, [`modules/twinDocs/`](https://github.com/twinbasic/documentation/tree/main/modules/twinDocs).

* TOC goes here
{:toc}

## twin-index.mjs
{: #twin-index }

    node indexer/twin-index.mjs sync [--package <name> | --packages <a>,<b>] [--upgrade] [--ide <path> | --release]
    node indexer/twin-index.mjs sync --query [--builtin] [--package <name> | --packages <a>,<b>] [--ide <path> | --release]
    node indexer/twin-index.mjs analyze [--package <name> | --packages <a>,<b> | --all]
    node indexer/twin-index.mjs draft [--package <name> | --packages <a>,<b>]
    node indexer/twin-index.mjs derive [--check] [--out <file>] [--ide <path> | --release]

The package indexer, which finds the documentation work that a new twinBASIC build leaves. `sync` reads the sources of the packages and writes an `api.json` snapshot of each: every type the package declares and every member of each, with its visibility, kind and declaration. `analyze` compares the current snapshot of each documented package with the one the reference was last brought up to date with, and reports the public symbols to create a page for, to update and to remove. `draft` turns that report into the list of pages to write or change, each with its file, its parent and its permalink. `derive` writes `plugins/twinbasic/package-api.json`, the package half of the [symbol index](Building#the-symbol-index); see [The symbol index's packages](#package-api) below.

The build does not run it and it is not a gate. It sits in `indexer/` rather than `scripts/` because it keeps state of its own. It reads the sources with `scripts/lib/twin-api.mjs`, the repository's one scanner of twinBASIC declarations, which [`check_symbol_index.mjs`](#check-symbol-index) and [`check_twin_parsers.mjs`](#check-twin-parsers) test. [`test/indexer.test.mjs`](#indexer-test) tests it without a network, git or a twinBASIC install. The layout of `indexer/` and the format of `api.json` are in [`indexer/README.md`](https://github.com/twinbasic/documentation/blob/main/indexer/README.md).

**Where the packages come from.** The built-in and default packages (`VB`, `VBA`, `VBRUN` and the ones the IDE ships) are read from the files of a twinBASIC install, the unzipped IDE release. The newest build is the install `--ide` names, as its folder or its `twinBASIC.exe`; without it the tool takes `TB_IDE`, and then the newest `twinBASIC_IDE_BETA_<n>` folder on the Desktop. An older build is read from its `twinBASIC_IDE_BETA_<n>` folder on the Desktop. The BETA number comes from the install's `ide/build.js`, else from its folder name. `--release` downloads the same packages from GitHub releases instead, the latest and any older one by its tag, for a machine with no install; an install and the release zip of its build hold the same files, so either gives the same `api.json`. Nothing starts the IDE. The contributed packages are downloaded from TWINSERV, the package repository. A run that names only built-in or default packages does not contact it, so `sync --package VBA` works offline.

**Pinned versions.**{: #pins } A package the reference documents is pinned at the version its section's `indexed_from` names: a release tag such as `beta-x-1042` for a built-in or default package, a TWINSERV version such as `1.0.0.13` for a contributed one, its four numbers in the order the IDE shows them: Major, Minor, Build, Revision. `sync` reads each documented package at its pin, however new the newest version is, and lists the packages that have a newer version. `--upgrade` moves the packages named by `--package` or `--packages`, or every package without them, to the newest version instead. A package no section documents always follows the newest. So indexing everything again, after a change to the scanner, writes each snapshot from the version its pages describe, and no section moves to a new version until someone moves it. A package the store holds past its pin, after `--upgrade`, goes back to its pin at the next `sync` without `--upgrade`, and says so.

| Option | Command | Effect |
|---|---|---|
| `--package <name>` | `sync`, `analyze`, `draft` | Limits the command to one package, by the name the store has. |
| `--packages <a>,<b>` | `sync`, `analyze`, `draft` | The same for a comma-separated list. Not with `--package`. |
| `--all` | `analyze` | Covers every package in the store, not only the documented ones. Not with `--package` or `--packages`. |
| `--upgrade` | `sync` | Moves the packages named, or every package, to the newest version instead of keeping each at its [pin](#pins). |
| `--query` | `sync` | Lists what has changed upstream, and writes nothing; see [What `sync --query` lists](#sync-query). Not with `--upgrade`. |
| `--builtin` | `sync --query` | Compares the built-in and default packages too. |
| `--ide <path>` | `sync`, `derive` | `sync`: the twinBASIC install of the newest build. `derive`: the install to read, instead of that of the pinned build. Not with `--release`. |
| `--release` | `sync`, `derive` | Downloads the built-in and default packages from GitHub releases instead of reading an install. |
| `--check` | `derive` | Fails if `plugins/twinbasic/package-api.json` is stale, instead of writing it. |
| `--out <file>` | `derive` | Writes somewhere other than `plugins/twinbasic/package-api.json`. |

A name that matches no package is reported, the other packages are done, and the exit code is 1.

**What `sync` writes.** `sync` reads again only what changed.

| Path | Committed | Holds |
|---|---|---|
| `indexer/.packages/` | no | The store, a git repository of its own that `sync` creates. Each package has its `sources/`, its `Settings` file, its `api.json` and an `indexer.json` that records which version of the scanner wrote the `api.json`. A new store starts from the committed snapshots, so its history shows what changed in each package's API. |
| `indexer/.packages/manifests/` | no | What was last read: `built-in.json` (the newest build, its source, `install` or `release`, and its packages) and `contributed.json` (each TWINSERV package's publisher and the version the store holds). They never hold the path of an install, which contains a user name. |
| `indexer/.packages/downloads/` | no | Each package downloaded from TWINSERV, by name and version, so that moving a package to a new version and back downloads nothing twice. The store's history leaves it out. |
| `indexer/.packages/report.json` | no | The report of the last `analyze`. |
| `indexer/.packages/callouts.json` | no | The callouts labelled with a build older than the store's, from the last `analyze` of the whole reference. |
| `indexer/.packages/draft/` | no | What the last `draft` placed: a plan for each package, its pages in batches, and `manifest.json`, which lists them. |
| `indexer/snapshots/<group>/<package>/api.json` | yes | A copy of the `api.json` of each package the reference documents, of its pinned version, for `analyze` to compare with. `<group>` is `default`, `built-in` or `contributed`. |

`sync` judges a package by what the store holds, never by the manifest. A package is read again when the store lacks its sources or its `api.json`, or holds an `api.json` in an older format or of another version than the one wanted. A package whose `api.json` another version of the scanner wrote is indexed again from the sources already in the store, with no download. A clone has no store, so its first `sync` reads every package. A pinned version that TWINSERV no longer lists, and the store does not hold, cannot be read: `sync` reports it, and the exit code is 1.

**What `sync --query` lists.**{: #sync-query } With `--query`, `sync` reads nothing into the store and writes nothing at all: no sources, manifest, download or snapshot. It lists the contributed packages whose newest version on TWINSERV is not their baseline, with the date it was published: the baseline is the pin of a documented package, and the version the store holds of any other. It also lists the packages TWINSERV lists that the store does not hold, and those the store holds or the reference documents that TWINSERV no longer lists. The built-in and default packages are left out unless `--builtin` is given, or `--package` or `--packages` names one of them. They carry no version of their own, only the build's, so each package of the newest build is compared with its baseline build by content: its source files with those the store holds, and its public API, the symbols added, removed or changed as `analyze` counts them, with the API of the stored sources. A package with no stored sources of its baseline is compared by its API alone, with the committed snapshot. The newest build is the install `sync` would read, or the latest release with `--release`. A run that names only built-in or default packages does not contact TWINSERV.

**Which packages are documented.** A section of the reference documents a package when its folder under `docs/Reference/Default/`, `Built-In/` or `Contributed/` has an `index.md`, and the landing page's `package_name` lists the package (without that key, the folder's name is the package's). The page's `package_name`, `indexed_from`, `exclude_from_docs` and `exclude_kinds` are described under [Frontmatter and permalinks](Authoring#frontmatter-and-permalinks); the indexer reads them and the build does not put them into any page. `sync` copies a package's `api.json` to `indexer/snapshots/` when the reference documents the package, the store holds it at its pin, indexed by the current scanner, and the two files differ. So a snapshot is only ever of the version the section's pages describe: a package moved past its pin by `--upgrade` keeps its snapshot until `indexed_from` names the new version, and a new section gets its snapshot from the next `sync`, even when the store was brought up to date before the section existed.

**What `analyze` reports.** By default it covers the documented packages and says how many others it left out. `--package` and `--packages` name any package. A package that no section documents has no pages to compare with, so every public symbol of it is listed as one to create, and so it is for every package under `--all`. A symbol is a type, or a name that a type declares: the Get, Let and Set of a property, and the overloads of a name, are one symbol, as the reference has one page for each. Only Public and Protected members of public types count, less what `exclude_from_docs` and `exclude_kinds` name. Each package is analyzed in one of two modes.

- **Update mode**, for a section whose landing page has `indexed_from`. The current `api.json` is compared with the snapshot committed at `HEAD`, provided that snapshot's `version` is the `indexed_from` tag. The report lists the symbols added (to create), changed (to update) and removed (to flag).
- **Audit mode**, for a section with no `indexed_from`, and when update mode has nothing to compare with: no committed snapshot, one in an older format, or one of another version, each with a warning. Every public symbol is matched by name with the `title:` of the pages in the section, and those with no page are to create.

**The callouts to check again.** A callout's label says which build of twinBASIC or which version of its package it is true of (see [What a callout applies to](Authoring#what-a-callout-applies-to)). When the store holds a version of a package other than its section's `indexed_from`, the report lists each callout of the section labelled with another version, as a `recheck_callout` task: the build refuses the section's new `indexed_from` until each is checked and its label moved, or the callout removed. An `analyze` with no `--package`, `--packages` or `--all` also lists the callouts of the whole documentation labelled `BETA <n>` below the build the store's built-in packages were read from, and writes them to `indexer/.packages/callouts.json`. A `since BETA <n>` label is never listed, and neither is `timeless`: both stay true.

`analyze` exits 0 whenever it writes its report, whatever the report lists: the list is the product, not a failure.

**What `draft` places.** `draft` reads the last report and, for each package in it (or each one `--package` or `--packages` names), writes the plan `indexer/.packages/draft/<package>.json`. Each entry names the page file to write or change, the title of its parent, and its permalink, all taken from what most of the section's pages do: a new type goes in the folder the section keeps that kind of type in (an `Enumerations/` folder, or beside the classes), as a folder with an `index.md` or as one page as those types are; a type that another type returns, such as a collection's item, goes in that type's folder when the folder already holds a type; and a new member gets a page of its own or goes on its type's page, as that type's other members do. A permalink is filled in only when every page of the section has the permalink its folders give it, which is so for every section except VBA's; otherwise it is left to follow the sibling pages. Each entry also names a page of the same kind in the section to follow, and the source file that declares the symbol. A package with no section gets one in its group's folder, with a landing page titled and placed like those of the group's other sections. A symbol no page can be found for, such as a member of a type that has no page, is listed as unplaced. A symbol the build no longer declares is listed with the page that documents it. The pages are also split into batches, one file each, for whoever writes them in parallel.

**Moving the reference to a new build**, or one package to a new version:

1. `sync --query --builtin` lists what has changed. Run `sync --upgrade` with the new install, or `sync --upgrade --package <name>` for one package. The store moves to the newest versions; the snapshots stay at the pins, and `analyze` compares with the ones at `HEAD`.
2. Run `analyze`, then `draft`, and write the pages the plans list, where they say. Check each callout `analyze` lists as labelled with an older build or version on the new one, and move its label or remove it.
3. Set `indexed_from` on each section to the new build's tag (`beta-x-1005` is BETA 1005) or the package's new version. Run `sync` again, which writes the new snapshots now that the store holds each package at its new pin, and, for a new build, `derive`, which reads the newly pinned build. Commit the pages, the new `indexed_from`, the new snapshots and `plugins/twinbasic/package-api.json` together. A snapshot committed on its own, or an `indexed_from` that is not the snapshot's `version`, sends the next `analyze` into audit mode.

**After a change to the scanner or the model.** The code that writes `api.json` is `scripts/lib/twin-api.mjs`, `scripts/lib/twin-declarations.mjs`, `indexer/lib/api-model.mjs` and `indexer/lib/vb6-preprocess.mjs`. A change to any of them, the `format` number of `api.json` included, can change what the same sources index to. The next `sync` indexes every package again, each documented one at its [pin](#pins), and writes again each committed snapshot that changes; commit them in the same commit as the change, with what `derive` writes. Otherwise `analyze` compares the output of the new code with that of the old and reports the difference as changes to the API. Run it without `--upgrade`, which would move the packages to their newest versions as well.

**The symbol index's packages.**{: #package-api } `derive` writes `plugins/twinbasic/package-api.json`: every type the built-in and default packages declare, public or not, and the public members of each with their kinds, in declaration order. The [symbol index](Building#the-symbol-index) takes its entries from the pages, and this file adds the kind of a member documented on a page of its own, an enumeration's values, and the interface a CoClass's members are declared on. It also says which public symbols no page documents. `derive` reads every package of the build the default and built-in sections are pinned at, from its `twinBASIC_IDE_BETA_<n>` folder on the Desktop, else from that build's release, which `--release` always downloads; `--ide` names another install. Sections pinned at more than one build make it refuse, unless `--ide` names one. It parses the packages as `sync` does, so it needs no store and no `sync` first. The snapshots cannot serve instead: they hold only the documented packages, and keep no declaration order. Packages are keyed by the project name, which is not always the package's: TwinBasicAssertions is `Assert`, and the three CEF builds are one `cefPackage`, whose APIs `derive` checks are identical. The file is committed and the build never writes it, because that needs the packages. Run `derive` when the reference moves to a new build, once `indexed_from` names it, and commit the file with the pages and the snapshots. `--check` compares instead of writing.

Exit codes: **0** the command finished: `sync` wrote every package it was asked for, or found it up to date; `analyze` wrote its report; `draft` placed its pages; `derive` wrote the file, or with `--check` found it up to date. **1** a package failed to sync (a pinned version that can no longer be had included), or one named by `--package` or `--packages` does not exist, or is not in the report (`draft`), and the others were done; with `derive --check`, the file is stale. **2** a refused command line, no twinBASIC install found, no snapshots to analyze (run `sync` first), no report to place pages from (run `analyze` first), packages that declare different APIs under one project name (`derive`), sections pinned at more than one build (`derive` without `--ide`), or a crash.

## The help add-in's project file
{: #the-help-add-ins-project-file }

Every build packs the IDE help add-in's source folder, `add-in/`, into a project file and publishes it, so that [Help Add-In](../../tB/IDE/AddIns/Help) can offer it as a download. `_config.yml` declares it:

```yaml
addin_project:
  src: ../add-in
  dest: tB/IDE/AddIns/downloads/tbDocsHelp.twinproj
```

`src` is relative to `docs/`; `dest` is the file's path in the online tree. The offline tree holds no copy. Its links to the file become the website's absolute URL and are not counted as unresolved. The build prints one line:

    add-in project: tB/IDE/AddIns/downloads/tbDocsHelp.twinproj, 21 files, 26.9 MB, with the offline archive, in 1 tree (143 ms)

The project holds:

- **Source files.** The files git tracks in `add-in/`, as they are in the working folder: an uncommitted edit is in, an unadded file is not. A second line names any untracked file left out. A `site.zip` in `Resources/HELP/` on the disk is never packed.
- **The archive.** The [help archive](Tools-Build#the-help-archive) this build wrote, so the add-in built from the file serves the pages without the internet. A build that wrote no archive packs none, and its line says `without the offline archive`; the add-in then shows the pages from the website.
- **The symbol index.** The `tB/symbols.json` this build wrote replaces `Resources/SYMBOLS/symbols.json`.

Line endings are normalised, so a Windows build and a Linux build write the same file. Packing needs Node and git, and neither twinBASIC nor Python.

`--dry-run` writes no file, and a source tree whose `_config.yml` declares no `addin_project` (the test fixtures) packs nothing. `--serve` writes the file into its one tree. A failed pack --- `git` missing, say --- fails the build with exit code 1, after the trees are written.

A `.twinproj` is not a publishable type. The [publish allowlist](Tools-Toolchain-Tests#check-publish-policy) exempts this one path in the output trees and refuses a `.twinproj` anywhere else, or in `docs/`. [`test/addin-project.test.mjs`](#addin-project-test) tests what the file holds.

### What the help archive leaves out

The build also writes the [help archive](Tools-Build#the-help-archive), which the add-in serves the pages from. The archive leaves out what nobody looks up from the IDE: this Documentation Development section (`BuildInfo.html` and its chart, `assets/images/gantt.svg`, among it), the Videos pages and their poster frames, and the Challenges. It also leaves out every file readers download, which stays on the website: each is in a `downloads` folder beside the page that documents it. `offline_archive.skip` in `docs/_config.yml` lists them, as patterns in the form `offline_exclude` takes. Every page still links to them, from the navigation, the search and the text; the add-in's server answers a request for a file the archive lacks with a redirect to the same file on the website. A file the Downloads page offers that the archive would hold fails the build, which names it.

## check_shot_sizes.mjs
{: #check-shot-sizes }

    node scripts/check_shot_sizes.mjs [--docs <dir>] [--manifest <file>]

`check.bat`'s last gate. Every page that shows a screenshot recorded in `test/shots/manifest.json` must declare the size its pixels are shown at, `{:width="..." height="..."}`: its width and height in pixels divided by its scale, rounded. The scale is 2 for a picture of the IDE's page, which [`shoot_docs.mjs`](Tools-IDE#shoot-docs) takes at twice its size. For a picture of a program's window it is the display's DPI over 96, which the manifest records as the picture's `scale`. A wrong size makes the picture blurred or stretched, and the build, which checks only that the link resolves, stays green.

The screenshot tools set these sizes themselves whenever they write a picture: `shoot_docs.mjs` at the end of a run and after `--cleanup`, and the [screenshot review tool](Tools-IDE#shot-review) as it applies each verdict. The review tool's commit takes a page's size changes without its other edits. So the gate catches a size typed by hand, a picture copied in, or a page that starts showing a picture after it was taken. Each failure names the page, the line, and the size to write. It reads the pages and the pictures' PNG headers, not the built site, so it needs no browser.

Exit codes: **0** every reference declares its picture's size; **1** at least one reference declares another size; **2** the gate could not run: a refused command line, a manifest that cannot be read, or a crash.

## check_package_tests.mjs
{: #check-package-tests }

    node scripts/check_package_tests.mjs

Verifies that every NOTE and WARNING of a contributed package's section names the test cases behind it, and that each [package test project](Tools-Samples#package-tests) is in order. It reads only the sources --- the section's pages, the project's files and the sample template that names the package's version --- so it needs no install, no browser and no built tree, and takes well under a second.

A callout names its cases in an HTML comment on the line above it:

    <!-- test: FileSystemTools.GetRelativePath_LongBase, compile NoWin64 -->
    > [!WARNING]

The same comment anywhere else opens a region, which `<!-- /test -->` closes: it ties the paragraphs, lists, tables and samples between them, which describe how the package works, to the cases that check them. Regions do not nest, and a callout inside one is marked by it.

Each item is a `Fixture.Sub` for a `[TestCase]`, `compile <Name>` for a compile case, `probe <id>` for a scenario of the package's `probe/` harness, or `none -- <reason>` for a callout no program can check; an item any page's marker may hold, such as a reproducer under `bugs/`, is [`check_callout_evidence.mjs`](#check-callout-evidence)'s to check. For a package with a test project, the gate fails when a callout has neither a marker nor a region around it, when a region is not closed or opens inside another, when an item names nothing that exists, when a case is named by no marker (a compile case of the package's `compile/` project included), when `compile/` holds a `[TestCase]`, when a `[TestCase]` does not start with `Expect.Begin` and end with `Expect.Done`, when `expect.json` is for another version than the section's `indexed_from` or names a case that does not exist, and when the generated `RunAll.twin` is out of date. A section with no test project yet is listed in the script's `PENDING` set; the gate fails on a name there with a project, and on a section neither there nor with one, so the list only shrinks.

Probes run first, on pages, sources and an `expect.json` built in memory: how a marker, a region and their items are read, the RunAll module, how `expect.json` is read and written, and how a case's result is judged.

Exit codes: **0** every probe passed and every test project is in order, **1** a probe failed, or a section or test project is not in order, **2** the gate could not run: a refused command line, or a crash.

## check_callout_evidence.mjs
{: #check-callout-evidence }

    node scripts/check_callout_evidence.mjs

Verifies that every callout labelled `BETA <n>`, which states what that twinBASIC build does, names what checks it, so that [`recheck_callouts.mjs`](Tools-Defects#recheck-callouts) can check it again on a new build. It reads only the sources --- the pages, the reproducers under `bugs/`, the lane lists, the error data and the LLVM probe's results --- so it needs no install, no browser and no built tree, and takes a few seconds.

A callout names its evidence in the same HTML comment a contributed package's callout names its cases in, on the line above it, or by a region around it ([`check_package_tests.mjs`](#check-package-tests) has the grammar):

    <!-- test: bug lset-variant-destination-types, sample lset-boolean -->
    > [!WARNING] BETA 1034

Besides a contributed package's own cases, an item is `bug <slug>` for a reproducer under `bugs/` or `bugs/filed/`, `lane <suite>:<lane>` for a lane of `test/ide/lanes.mjs` (`ide`) or `test/addin/lanes.mjs` (`addin`), `sample <id>` for the one `tb` fence under `docs/` with that `id=`, built by [`examples.bat`](Tools#examplesbat), `errors <name>` for the run-time error data `errors/<name>.yml`, `llvm <mode>` for a mode of the LLVM claims probe, `test/llvm/run.mjs`, `static <mode>` for a mode of the static linking claims probe, `test/static-linking/run.mjs`, or `none -- <reason>` for a callout no program can check. The callouts of a generated Common Errors section need no marker: the data file the section's opening comment names is theirs.

The gate fails when a callout labelled `BETA <n>` outside a generated section has neither a marker nor a region around it, when an item names nothing that exists, when a `sample` names a fence that is hidden context or an id two fences share, when a page outside a contributed package's section names a package's test case, when a region outside those sections is not closed or opens inside another, when a page still has the old `<!-- bug: <slug> -->` comment, and when a fence marked [`probe`](Tools-Samples#probes), which the reader never sees, is named by no marker.

Probes run first, on pages, an index of what exists and tool reports built in memory: how a marker, a region, an errors section and their items are read, that a marker in a fence or in indented code is text, what an item that names nothing is, and, for `recheck_callouts.mjs`, how each tool's report is read, how a callout's verdict is taken from its items, and how its label is moved.

Exit codes: **0** every probe passed and every labelled callout and marker is in order, **1** a probe failed, or a callout or marker is not in order, **2** the gate could not run: a refused command line, or a crash.

## check_errors.mjs
{: #check-errors }

    node scripts/check_errors.mjs

Verifies that every reference page's Common Errors section is what [`errors.mjs write`](Tools-Defects#errors) makes of the run-time error data under `errors/`, and that the data is in order: every file reads, with no key it does not know; every error number it names has its message in `errors/messages.yml`; a row that differs from VB6 names its reproducer under `bugs/`, or says `pending`; every page it names exists, has a title and a permalink, and is named by one file only; no page under `docs/` has a section that no data file names; and the index of the numbers on the central page, [Run-time Errors](../../Reference/Run-time-Errors), is what `write` makes of the data and `errors/messages.yml`. It reads only the sources, so it needs no twinBASIC, no VB6 and no built tree. Measuring the data is `errors.mjs run`, and measuring the messages `errors.mjs messages`; neither is a gate.

Probes run first, on data and pages built in memory: how the data and the messages are read and refused, the section with its numbers linked to the central page, its rows for one number merged into one, and its VB6 note, where a new section goes and that a marker inside a fence is not one, that writing twice changes nothing and removing a section gives the page back, the links between permalinks, the central page's index and its markers, how the probe modules and their output are read, and how the measured messages are compared with the list.

Exit codes: **0** every probe passed and every section matches its data, **1** a probe failed, or the data or a section is not in order, **2** the gate could not run: a refused command line, or a crash.

## check_symbol_index.mjs
{: #check-symbol-index }

    node scripts/check_symbol_index.mjs

Verifies the [symbol index](Building#the-symbol-index) still places each kind of symbol, and that its drift guard still refuses a URL the index has stopped publishing. Every probe is a fixture of its own --- a few lines of twinBASIC, a page or three, a scratch baseline file --- so it needs no built tree and no twinBASIC install, and never touches `plugins/twinbasic/symbol-baseline.json`. Under a second.

A build that indexes the reference cleanly says nothing about the rules that did not fire on it, so each rule is asserted against the case that made it necessary:

- **The `.twin` scanner:** a `Type` whose `Sub`s have bodies, an `Interface` line inside a `CoClass`, `[Hidden]` on a module whose members are global, a `$` name escaped in brackets, an `Alias`, a field named for a keyword, a procedure whose body shares its line, an enumeration value named for a modifier, an enumeration value written as `[Name]` on a line of its own (a value, as the compiler reads it, and not the attribute of the next line), and what the record of a declaration says: its signature, the arguments of its attributes, its description, its return type and its accessor. Also the forms the scanner once lost without a word: `Inherits A, B` and `Implements A, B`, a CoClass's `Interface stdole.IUnknown`, `[Hidden(False)]`, a field in a `Type` named for a modifier, a variable with an initialiser and no `As`, a bracket group at the start of a `Type` member's line, a result type before an `Overrides` clause, a `Declare` with no modifier, and the branches of an `#If`, which are alternatives: two headers that share a body, an `End Sub` in each branch, alternative `Class` headers, and the attributes before and inside the `#If`, and the condition each branch gives the members declared in it (`Win64`, then `Not (Win64)`). Also declarations joined by colons (`Private x As Long: Private y As Long`, `Class C: End Class`, `Enum E: A: B: End Enum`, an `End Sub` after a label), identifiers with characters past ASCII (`Größe`, and `Publicé`, which is a name and not the modifier `Public`), and a type-declaration character on a name (`Function Size%()` returns an Integer and is called `Size`). The words `Abstract` and `Virtual` are checked too, as words the compiler does not accept as modifiers.
- **The derivation:** a member on a page of its own and under a heading, an inherited member found on its declaring type's page, a page filed under one module and declared in another, a `$` form, a `## Properties` heading on a type that has a `Properties` property, and the ellipsis the typographer puts in a Core page's heading.
- **The guard:** a lost anchor fails and is named, and CI never writes the list.

Exit codes: **0** every probe passed, **1** a probe failed, **2** the gate could not run: a refused command line, or a crash.

## check_twin_parsers.mjs
{: #check-twin-parsers }

    node scripts/check_twin_parsers.mjs

Verifies that the scanners that read twinBASIC source and the attribute reference still read the shapes each of them once misread. A misreading is silent: a line read as the wrong kind is counted, generated or skipped as that kind. Every probe is a fixed input: no built tree, no twinBASIC install. Under a second.

The modifier words that may precede a declaration keyword are one list, in `scripts/lib/twin-declarations.mjs`, and a word missing from it makes the keyword after it invisible. So each word is run through all three scanners that use the list: the attribute census's `declarationKind`, `scripts/lib/twin-api.mjs`'s `parseTwin` and `scripts/lib/tb-fences.mjs`'s `classify`.

The census's declaration kinds are asserted too, including an inline block comment before the keyword and a `Const` kept apart from a variable. So is what the census scanner, `scripts/lib/census-scan.mjs`, records for a bracket group alone on its line: an attribute in a Module or a **Type**, and nothing in an **Enum**, where the group is a member. So are the targets `parseTargets` in `scripts/lib/attributes-doc.mjs` reads from an `Applicable to:` line, including the phrases that must be matched before the line is split on commas and "and".

Exit codes: **0** every probe passed, **1** a probe failed, **2** the gate could not run: a refused command line, or a crash.

## check_attribute_sweep.mjs
{: #check-attribute-sweep }

    node scripts/check_attribute_sweep.mjs

Verifies the logic of [`sweep_attributes.mjs`](Tools-Samples#sweep-attributes), the tool that asks the compiler where every attribute is legal. None of that tool's failures announces itself: a wrong site skeleton reads as "every attribute is refused here", a control the classifier ignores reads as a recognised attribute, and a refusal taken for an acceptance is published as a finding about the compiler. The parts that decide what an answer *means* live in `scripts/lib/attribute-sweep.mjs` and `scripts/lib/attribute-sites.mjs`, and every probe is a fixed input: no IDE, no built tree, no twinBASIC install. Under a second.

The probes cover:

- **The site skeletons.** What each renders; that the attribute lands on the line `attributeLine` names; that every name a skeleton declares belongs to its probe alone; that a `$&` in an attribute is written literally; and that every site is in a family of `Applicable to:` targets or is listed in the gate as being in none, so a new site is a decision and not an accident.
- **How a probe's diagnostics are read.** Which refusal wins, what counts as accepted, the errors a skeleton draws by itself, and what the control's fold does and does not fold.
- **Which probe each of the compiler's rows belongs to.**
- **The argument shapes and the batches.** Every probe appears once, and none holds two of an attribute the compiler allows once per project.
- **One cell per site.** A form nobody built and the `(False)` form must not decide the answer.
- **How an `Applicable to:` line is read and laid against the cells**, including every such line the page has, each pinned to the targets it reads to.
- **The runner that isolates failures.** It runs against a scripted fake in place of the IDE, which lets each failure be checked, along with the cap on it: a crash that names the probe, one that names an innocent one, one that needs two probes together, a hang, a disturbed canary, a stray error row and a build that could not run.
- **The preflight's verdict on a site and the comparison `--verify` makes.**

A fault injected into the code the probes guard, one at a time, fails at least one probe.

Exit codes: **0** every probe passed, **1** a probe failed, **2** the gate could not run: a refused command line, or a crash.

## check_impexp_parity.mjs
{: #check-impexp-parity }

    node scripts/check_impexp_parity.mjs

Verifies that the editions of the [impexp tool](Tools-Compiler#impexp) behave the same, as that section promises: `scripts/impexp.mjs`, `scripts/impexp.py` and, when it is named, the built exe of the twinBASIC edition, `scripts/impexp/`. Every `--self-test` suite must pass, with the same test names in the same order. Then one sequence of commands runs through each edition, each in a scratch folder of its own holding copies of `indexer/sample.twinpack` and `test/example-projects/console`: export and import, the printing commands, and each refusal, failure and warning the exit codes name.

After every command, every edition must give the exit code the command is there for, print the same on each stream, and leave the same files, compared as bytes. On Windows, Python writes CRLF to the console, so a CRLF in the printed output is read as LF in every edition; on Linux, as in CI, the output is compared as written. About four seconds for the two scripts, most of it Python starting once per command.

**The twinBASIC edition is compared only when `IMPEXP_EXE` names its built exe**, on Windows, because no gate can build it, as none can build [`imagestrip`](Tools-IDE#imagestrip). The exe runs in the scratch folder of each command, on a private desktop of its own through `launchOnDesktop`, so it cannot open anything on the desktop in use; a message box it opens counts as a difference. CI never sets the variable. With it, a run takes about 30 seconds.

    set IMPEXP_EXE=<path of impexp_win32.exe>
    node scripts/check_impexp_parity.mjs

Without Python 3.6 or later on the `PATH` (it tries `python3`, then `python`, then `py -3` on Windows), the gate prints `SKIPPED` and exits 0, so `test.bat` passes on a machine without Python. The Python found is run by its own full path (`sys.executable`), not through the name on the `PATH`: on Windows that name is often an app execution alias in `WindowsApps`, and Windows now and then refuses to start a process through one. An alias is used only when no other Python is found. When `CI` is `true`, as GitHub sets it, the same case fails instead: CI must compare the two scripts. With `IMPEXP_EXE` set and no Python outside CI, the gate compares `impexp.mjs` with the exe and reports that `impexp.py` was not compared.

Exit codes: **0** the editions agree, or the check was skipped because no Python was found; **1** the editions differ, or a built-in test failed; **2** the check could not run: a refused command line, no Python when `CI=true`, an `IMPEXP_EXE` that is not a file or is set off Windows, or a crash.

## check_engine_boundary.mjs
{: #check-engine-boundary }

    node scripts/check_engine_boundary.mjs

Verifies that `WIP.EngineBoundary.md`, the table that puts each file of the repository in the build engine, a twinBASIC plug-in or tool, the IDE harness or the site, still covers every file git tracks. It fails on a tracked file that no row covers, on a row that matches no file, on two equally specific rows that give one file different classes, and on a class the table does not define. A new file gets its row in the commit that adds it. No browser, no built tree.

A row names files, folders (ending in `/`) or patterns (with `*`), and when several rows match a file the most specific wins. The gate's probes plant tables of their own to show that it still reads them that way, and that each kind of finding is still reported.

Exit codes: **0** the probes pass and the table covers every tracked file, **1** a probe failed or the table has a finding, **2** the gate could not run: a refused command line, git failed, or a crash.

## addin-project.test.mjs
{: #addin-project-test }

    node --test test/addin-project.test.mjs

Unit tests for `plugins/twinbasic/addin-project.mjs`, which packs the help add-in's folder, `add-in/`, into the project file the build publishes beside [Help Add-In](../../tB/IDE/AddIns/Help) (see [The help add-in's project file](#the-help-add-ins-project-file)). The build's index audit says only that the file is in each tree; nothing else reads what it holds.

The first test packs the real `add-in/` and compares the project, file by file, with the files git tracks there. A file lost or gained, a changed file or a `Resources/HELP/` file in the project fails it.

The others pack fixture folders, each a git repository of its own:

- a file git does not track, and a `Resources/HELP/site.zip` on the disk (tracked or not), are left out;
- the archive the build hands over is packed as `Resources/HELP/site.zip`, byte for byte;
- the index the build passes replaces the folder's copy;
- a CRLF checkout packs to the same bytes as an LF one, and two packs are identical;
- the file is written into exactly the trees it is given.

A second group writes small archives with `lib/offline-archive.mjs` and checks them against their tree, as the build does at its end. A tree as it was archived has no differences, only the files named may differ in content, and any other changed, added or removed file is named. A file larger than the archive's piece size is deflated in pieces: its entry inflates in one pass to the file, with the file's CRC-32, and the archive's bytes are the same however the pieces are grouped and ordered.

Needs git; no browser, no built tree, no twinBASIC, about 1 s.

Exit codes: **0** every test passed, **1** a test failed.

## twinbasic-plugin.test.mjs
{: #twinbasic-plugin-test }

    node --test test/twinbasic-plugin.test.mjs

Unit tests for what the twinBASIC plug-in, `plugins/twinbasic/`, gives the renderer and the search:

- the labels of a callout, such as `> [!WARNING] BETA 1005`: which are read, in what order they are drawn, which are refused and why, and that a package version is the one its section documents;
- the `> [!ADDIN]` box: its markup, and that it needs a title;
- which names the search ranks first: types and language elements, not a class's members or an enumeration's constants.

How the build draws a label or a box for any plug-in is tested in [`render.test.mjs`](Tools-Toolchain-Tests#render-test).

No browser, no built tree, well under a second.

Exit codes: **0** every test passed, **1** a test failed.

## indexer.test.mjs
{: #indexer-test }

    node --test test/indexer.test.mjs

Unit tests for the [package indexer](#twin-index) in `indexer/lib/`, which turns the packages' sources into the `api.json` files the documentation is maintained from. The indexer promises that a snapshot changes only when the API does, and each test is a case where that promise fails without a sound if a rule stops working. The VB6 preprocessing is tested for the name a file gets (its `VB_Name`, else its file's name, as for a file that is commented out whole), the header it drops, and the extension that decides whether it is a Module or a Class. The reading of a package's files is tested on `indexer/sample.twinpack` and on a project packed for the test: the files come back in code-unit order and not in the order of any locale, and whatever sits under a `Packages` folder, a copy of another package, is left out. The model is tested on hand-made sources and on the sample: types sorted by their path, with the type they are declared in as `in`; members sorted by name, uppercase first; the values of an enumeration and the fields of a `Type` in the order they are written; a type-declaration character stripped from an unbracketed name and kept in a bracketed one; the public flag of a type; the VB6 files and the designer files in a package; and the same bytes from the same files in any order. The differ is tested on small `api.json` objects: what is added, removed and modified, and in what (signature, attributes or detail); a property's accessors as one symbol; a nested type told apart from a type of the same name elsewhere; a `Declare`; Private and Protected members; and the coverage audit of the public symbols against a map of page titles. It needs no network, no git, no twinBASIC install and no built tree, and runs in well under a second.

Exit codes: **0** every test passed, **1** a test failed.

## example-batches.test.mjs
{: #example-batches-test }

    node --test test/example-batches.test.mjs

Runs the probes of [`check_examples.mjs`](Tools-Samples#check-examples) under Node's own test runner. `check_examples.mjs` runs them before every run too, but it needs a twinBASIC install, so it runs only by hand and never in CI.

The probes live in `scripts/lib/example-batches.mjs`. They cover how samples are packed into projects, how a batch whose build crashed the compiler is cut down to the samples that crash it, a batch that meets its time limit, the canary every batch carries, the fence classifier, how a `check_run` sample is refused, read for what it says it prints, called and judged, and how a lane's IDE opens project after project: the switch, each case in which it starts a new IDE instead, and what it resets after a compiler crash, and the sweep at the start of a run, which removes an ended run's folder but not one kept with `--keep`. They need no IDE: crash isolation runs through a fake lane whose builds crash on the samples a probe chooses, and the lane's IDE through a page that is a plain object.

The same file runs the probes of [`vb6run.mjs`](Tools-Defects#vb6run), from `scripts/lib/vb6.mjs`: the `Debug.Print` rewrite on strings, comments, statement separators, single-line `If` and a bare `Debug.Print`, the generated modules, the reading of VB6's build log and the Windows-1252 encoding. It also holds the probes for a bug reproducer's VB6 project (see [`bug_repro.mjs`](Tools-Defects#bug-repro)): which files go into its zip, what refuses a project (the `PngDump.bas` picture module among the sources that must pass), and the project file the build copy gets. They need no VB6.

The file also tests the wait for a compile (`waitForCompile`) on a page that is a plain object: when it ends early, and what it records when a limit ends it. And it tests the TWINSERV package cache that `check_examples.mjs` takes a template's embedded packages from (`scripts/lib/twinserv-cache.mjs`, in `%LOCALAPPDATA%\tb-twinserv`): a tree is used only when it holds exactly the files its manifest lists, at the sizes it lists, and is unpacked again when a file is gone, of another size or not listed, or when the manifest is gone; the package is downloaded again when its `.twinpack` is gone or does not unpack. A stand-in for TWINSERV serves the indexer's sample package. No browser, no built tree, a few seconds.

Exit codes: **0** every test passed, **1** a test failed.

## ide-folders.test.mjs
{: #ide-folders-test }

    node --test test/ide-folders.test.mjs

Unit tests for what an IDE leaves under the system temp directory. `launchIde` gives each IDE a temp folder and a WebView2 profile named for its slot (the private desktop and number each run gets from [`tbbroker`](Tools-Compiler#tbbroker)), and `shutdownIde` and `shutdownIdeAsync` remove both once the IDE's process has gone. The tests give them a handle for a process that cannot exist, and check that its two folders are removed and a third is not, and that a folder already gone, a handle with no folders and no handle are no error.

Starts no IDE. No browser, no built tree, well under a second.

Exit codes: **0** every test passed, **1** a test failed.

## broker.test.mjs
{: #broker-test }

    set TBBROKER_EXE=%LOCALAPPDATA%\tbbroker\tbbroker.exe
    node --test test/broker.test.mjs

Tests [`tbbroker`](Tools-Compiler#tbbroker), which hands out private desktops, slots and ports, and its Node client, `scripts/lib/tb-broker.mjs`. It needs a built broker and Windows, so it reports itself skipped unless `TBBROKER_EXE` names the exe; no gate builds it, and CI never sets the variable. Each run starts brokers on pipes and desktop names of its own, never your broker, and stops them.

It checks that one broker serves a pipe and a second start finds it, the exit codes of `start`, `status` and `stop`, and that the client starts a broker when none answers; that a slot's desktop is made once and handed out again; that a lease ends when its connection closes, or, with a process held for it, when that process ends; that a lease is refused to a connection that did not take it and for a process that is not there; that with every slot taken a lease fails, or waits its turn; that a port skips the leased ones and one something listens on; that a request the broker cannot read is answered; that a desktop left with a window on it (Notepad, on that desktop) is not handed out until the window goes; and that a broker started while a desktop of its pool is still in use waits for it to empty.

Starts no IDE. No browser, no built tree, about 7 s.

Exit codes: **0** every test passed, or the file was skipped, **1** a test failed.

## ide-js.test.mjs
{: #ide-js-test }

    node --test test/ide-js.test.mjs

Unit tests for [`ide_js.mjs`](Tools-Defects#ide-js) and its library, `scripts/ide-js/lib.mjs`, which read, name and patch the twinBASIC IDE's minified `ide/main.js`. The "builds" are a few lines of minified JavaScript written in the test: one program under two sets of local names, and three changes a later build can make to one of its functions. No copy of an IDE's `main.js` is in the repository. The round trip is tested on a text with comments, a template literal and a regular expression: the tokens, the comments and the whitespace between them are every byte of it. The keys are tested for what they promise: a local's key says where it is declared, so it is the same under other names, and the same code under other names has the same shape. The name map is tested on each verdict: a name is *exact* in an unchanged function, *carried* when the function changed but the variable is used as often, *review* when it is used more or less often, and *lost* when its key finds a binding of another kind, none, or no function at all. The names the map refuses are tested too: one that is not an identifier, a reserved word, one given to two variables, and one that would hide another name the function uses. A fix is tested as it is written from the view, in our names and with the printer's quotes and semicolons: it becomes the smallest token edit of the minified text, every other byte kept, and a function the fix leaves as it was gives no edit. A fix of a function the build does not have, and a new variable named like one of the build's minified names, are refused. The line diff of a fix shape is tested for its context and its hunk headers. The command line is tested by running the tool on a small install in the temp folder: `check`'s exit codes, `patch` writing a `main.js` under the temp folder and a copy of the install there, and refusing the repository and a folder outside the temp folder. No twinBASIC install, no built tree, about 1 s.

Exit codes: **0** every test passed, **1** a test failed.

## tb-automation.test.mjs
{: #tb-automation-test }

    node --test test/tb-automation.test.mjs

Unit tests for `scripts/lib/tb-automation.mjs`, the client of the IDE automation protocol, through which [`sweep_attributes.mjs --protocol`](Tools-Samples#sweep-attributes) compiles:

- **The answer's forms.** A problem the protocol gives becomes the row the problems panel shows: its code before its message, each run of whitespace one space. The counts are in the order the CDP code reads them: errors, warnings, hints, infos. The sweep sorts rows into its probes by these forms, so a row in another form would be read as a stray.
- **The IDE's arguments.** A template's `{pipe}`, `{profile}` and `{project}` are filled in, and a template without `{project}` gets the project first. The project the IDE reports open is matched by name, in any case, with or without an extension.
- **The pipe client.** Against a stand-in server on a pipe of the test's own: answers are matched to their requests by id, an event that came before an answer waits for whoever asks for it and is given out once, a line split over two reads is read whole, a wait ends when the pipe closes, and a pipe that never appears fails after its timeout. These are skipped off Windows, where a named pipe does not exist, so on CI only the first two parts run.

Starts no IDE and no other program. No browser, no built tree, under a second.

Exit codes: **0** every test passed, **1** a test failed.

## listen.test.mjs
{: #listen-test }

    node --test test/listen.test.mjs

Unit tests for `listen` in `scripts/lib/tb-cdp.mjs`, through which every tool hears the protocol events of an IDE's page. A connection that carries only the events it asked for, as the coming IDE automation protocol's does, gives a listener added without asking nothing, and no error says so. `listen` asks for an event when its first listener is added and gives it up when its last one is removed. The tests check that on a stand-in connection, and that `listen` works on a connection that cannot ask, as a DevTools port's cannot.

The file also reads the tooling's JavaScript and fails on a protocol event's name compared anywhere, since such a comparison is a listener written around `listen`. Two tests whose stand-in pages check the commands they were sent, not events, are allowed by name.

No IDE, no browser, no built tree, well under a second.

Exit codes: **0** every test passed, **1** a test failed.

## png.test.mjs
{: #png-test }

    node --test test/png.test.mjs

Unit tests for the pictures a bug reproducer carries (see [`bug_repro.mjs`](Tools-Defects#bug-repro)).

`scripts/lib/png.mjs` reads and writes PNG files, compares two pictures and draws the side-by-side image. The tests build PNG files by hand for each filter type, for RGB and for palette images, and check that a wrong checksum and every unsupported kind of file is refused, that `comparePngs` counts each differing pixel once, and that the comparison image has the size, labels and red pixels it should.

`scripts/lib/repro-images.mjs` holds the files and judgements behind `images` and `expect.imagesDiffer`: the check of a reproducer's `PngDump` modules, the `Probe.vbp` line, and the rule that decides whether a run reproduces. The last group runs `bug_repro.mjs` over fixture reproducers in a temp folder (`BUG_REPRO_BUGS` names it), through `new --with-images` and the refusals of `verify`, which end before any IDE is looked for.

No twinBASIC, no VB6, no browser, no built tree, a few seconds.

Exit codes: **0** every test passed, **1** a test failed.

## webp.test.mjs
{: #webp-test }

    node --test test/webp.test.mjs

Unit tests for `scripts/lib/webp.mjs`, which reads and writes lossless WebP: a still picture's pixels, and the frames of an animation with the time each is shown. The screenshot tools' animations are written with it.

The module is checked against libwebp, the reference library, from both sides:

- **What libwebp wrote, the module reads.** `test/fixtures/webp/` holds pictures written by libwebp, each beside the PNG it was made from: pictures of few colours, gradients, text on flat grounds, noise, a picture narrower than a reference's nearest places are apart, and an animation with its frames. One more animation is put together by hand in the test, with frames drawn half transparent over the ones before and cleared after their time; its frames as libwebp shows them are fixtures too.
- **What the module writes, it reads back**, with the same bytes from the same picture every time: flat colour, rows of marks like text, a cut-out with a soft edge, noise, pictures of one row and of one column, and each fixture's picture. An animation's frames come back with their times, a repeated picture's time added to the one before, and each frame after the first holds only the rectangle that changed.
- **What is not a lossless WebP is refused and named**: lossy data, a file cut short, bytes that are no WebP.

No gate has libwebp, so its reading of what the module writes is checked by hand. Run the tests with `WEBP_OUT` set to a folder, and they keep every file they write there with its picture; `test/fixtures/webp/libwebp.py`, which needs Python with Pillow, then reads each with libwebp:

    WEBP_OUT=<dir> node --test test/webp.test.mjs
    python test/fixtures/webp/libwebp.py check <dir>

The same script wrote the fixtures (`make`), and its first lines say how.

No browser, no built tree, under a second.

Exit codes: **0** every test passed, **1** a test failed.

## compact-image.test.mjs
{: #compact-image-test }

    node --test test/compact-image.test.mjs

Unit tests for what an embedded image keeps: `compactImage`, `stripFile` and the functions behind them in `scripts/lib/compact-image.mjs`, and [`imagestrip`](Tools-IDE#imagestrip), which does to a CSS or SVG file in twinBASIC what `stripFile` does. The IDE's icons contain an editor's metadata --- EXIF, IPTC and XMP profiles, "Created with GIMP", CorelDRAW's and Illustrator's comments --- that is dropped. One icon has a licence's attribution that must stay with it.

The tests build PNG, JPEG, GIF and SVG images with both kinds of metadata and check what comes out:

- the metadata is gone;
- the pixels, an animated PNG's frames and any colour space but sRGB are kept;
- a JPEG or a GIF is labelled by its bytes;
- a title, author, source, copyright or licence is kept whole, in a text chunk, a comment, or an EXIF, IPTC or XMP profile of its own.

For `stripFile` they also check that:

- an image inside an SVG inside a CSS file is stripped and keeps its encoding;
- base64 is read as a browser reads it;
- a `data:` URI is read only where it follows a quote or `url(`;
- a style sheet in a `data:` URI is stripped as a CSS file is, and an SVG's style elements and attributes are read as CSS;
- an SVG file loses its own metadata and that of the images inside it.

The `imagestrip` tests run only on Windows, and only when `IMAGESTRIP_EXE` names its built exe; `test.bat` and CI skip them. They write every image the other tests build into one CSS file, together with what a stylesheet can hold around them: CRLF line ends, UTF-8 outside the images, wrong and upper-case labels, a PNG cut short, a BMP, a font, SVGs in base64 and as text, base64 with white space and an escape inside it, and URIs that cannot be read.

They run the program on that file and on SVG files on a private desktop, and check that its output, messages and reports equal what `stripFile` gives, byte for byte. They also check that a second run changes nothing, that the output may be the input, that the program strips the stylesheets of the newest twinBASIC install as `stripFile` does, and its exit codes and messages for empty files, a wrong command line and a file it cannot read or write. About ten seconds.

Exit codes: **0** every test passed, **1** a test failed.

## svgshot.test.mjs
{: #svgshot-test }

    node --test test/svgshot.test.mjs

Unit tests for the SVG screenshot converter. They cover:

- `oneLine` in `scripts/svgshot/snapshot-svg.mjs`, which writes a picture's SVG on one line (see [A picture as SVG](Page-Features#a-picture-as-svg)). A line break inside a tag becomes a space, and one in text becomes a character reference, so the picture looks the same. Git may check an SVG out with Windows line endings, and on one line only its last line ending changes.
- Underlines: `underlineBand` gives the distance below the baseline and the thickness from the font size, by figures checked against Edge, and `decoratingBoxes` finds the boxes whose underline applies to a text.
- `naturalSize`, which reads a background image's size from its bytes rather than from the type its URL names, since the IDE labels a JPEG as `image/png`.
- A page inside an `<iframe>`, such as the help add-in's pane: drawn inside the frame's content box, moved by the frame's scroll position, scaled when the frame is zoomed, over the frame's own background.
- Web fonts: the `@font-face` rule that CSS font matching picks for the text, read from a WOFF2 file and cut at each weight a variable font is drawn at. When a font is split into files by `unicode-range`, each character is drawn from the file whose range holds it.
- How the `<svg>` icons inside a page are found and kept apart.
- `scripts/svgshot/colour-filter.mjs`, which turns a CSS filter such as `brightness()` or `invert()` into the colours it produces, so the picture needs no SVG filter (a PDF viewer would show one as a bitmap). The tests check the colours step by step, and that an embedded image keeps a real filter.
- The [Chrome extension](Tools-IDE#svgshot-extension), without a Chrome: that every module it loads imports no Node module and stays inside its folder, the files its manifest names, how `scripts/svgshot/chrome/take.mjs` lays a page out at 1x on a display of any scale, its connection through `chrome.debugger`, its capture file, and the six pictures it names.
- The private words: masking them in any case and longest first, what counts as shown, and what [`chromeshot.mjs`](Tools-IDE#chromeshot) refuses before it writes anything.
- `scripts/svgshot/trim.mjs`, which trims a capture of the whole window to its picture: finding an element by the part of CSS the table uses, the area, what it refuses, and the PNG and the bundle cut to it.
- `scripts/svgshot/redraw.mjs`, which [`replay.mjs`](Tools-IDE#replay) draws with: a picture drawn again from its bundle, or listed as needing a retake, and failed when its SVG holds the Windows user name. What differs from a git revision is tested the same way, with no git and no browser: the change list read from git's output (the PNGs only, untracked ones added), the calls made to git, the noise rule of `scripts/lib/shot-change.mjs`, a picture's allowance applied to it as `--cleanup` applies it, and the colours of the difference map, for pictures of one size and of two.
- `scripts/lib/shot-revision.mjs`, which [`shoot_docs.mjs`](Tools-IDE#shoot-docs) compares a new capture with: what becomes of a capture with the picture at a git revision or without one, within the noise of it, of the file on disk or of neither; the SVG that goes with a picture put back as the revision has it; which modified pictures `--cleanup` puts back; git's batch output, a name with spaces and a missing one included; and, in a scratch git repository, a revision's files read in one process and a text file put back as a checkout writes it, with the index left alone.
- `scripts/lib/shot-policy.mjs`, which decides what becomes of a capture and of its SVG, and `scripts/lib/shot-manifest.mjs`, which reads and writes `test/shots/manifest.json`: a light picture compared with the dark one first; a picture's own noise rule and SVG bar passed to the comparison; a review's decision used for the bytes it was made on and for no others, in a run and in `--cleanup`; the manifest written in a fixed order and read back the same, from an LF or a CRLF checkout; every malformed entry refused with its key named; a build recorded and the file saved only when it changes; and the repository's own manifest read.
- The strength map, a byte per pixel saying how far one picture is from another, which `scripts/lib/shot-change.mjs` makes of two captures and `scripts/svgshot/diff.mjs` of an SVG against its PNG: the share of its pixels at a level, with rectangles left out, and its regions of change. The tests draw small maps by hand: a line up to 4 pixels thick leaves no core after the erosion and a block keeps its middle, the strokes of a word are joined into one block, every changed pixel is kept along the picture's edge, and regions that touch at a corner are one. `scripts/lib/shot-queue.mjs` then says which pictures the review tool shows first: a capture taken with nothing surviving or only a word or two, a capture kept as within noise with something 2 grey levels off or more surviving, an SVG accepted with a part surviving or refused with nothing; and the regions of a capture measured against the picture it was compared with, when that is of its size.
- `settleCapture` in `scripts/lib/shot-settle.mjs`, which settles on one capture of a page, over captures made in the test and a clock that does not wait.
- The screenshot modules usable outside Node, which a web page can load as they are: that they, and every module they import, import nothing but modules beside them and use nothing only Node has.
- `scripts/lib/shot-stage.mjs`, the folder `--stage` writes into instead of `docs`: each picture's files named, both parts of its verdict kept, a strength map written and read back, and a folder refused under `docs`, where git would take it, or when it holds anything. And the line `stop` that ends a run with `--events`, read across chunks and acted on once (`modules/twinDocs/scripts/lib/record-lines.mjs`).
- What a picture held before a verdict was applied, kept and put back with its SVG, its bundle and its build (`holdPicture` and `unholdPicture` in `scripts/lib/shot-apply.mjs`), and a bundle copied from one folder to another naming another PNG (`copyBundle`).
- `git status` read (`parseStatus`), and, in a scratch git repository, a commit of the paths named and nothing else (`commitPaths` in `scripts/lib/shot-revision.mjs`): a file git does not track added first, one removed committed as a deletion, another change and a staged file left as they were, and the process not held up while git runs.

The screenshot review tool's own modules are tested in [`shot-review.test.mjs`](#shot-review-test). What the SVG keeps of an image it embeds is `compactImage`'s, from `scripts/lib/compact-image.mjs`, which [`compact-image.test.mjs`](#compact-image-test) tests. No browser and no built tree; about three seconds.

Exit codes: **0** every test passed, **1** a test failed.

## shot-review.test.mjs
{: #shot-review-test }

    node --test test/shot-review.test.mjs

Unit tests for the [screenshot review tool](Tools-IDE#shot-review), `scripts/shot_review.mjs`, with no IDE and no browser. The decisions and writes it shares with [`shoot_docs.mjs`](Tools-IDE#shoot-docs) and [`replay.mjs`](Tools-IDE#replay) are tested in [`svgshot.test.mjs`](#svgshot-test). They cover:

- The tool's writes under `docs` (`scripts/lib/shot-verdicts.mjs`): a run's verdicts applied as they arrive, judged again after a review keeps the old picture, takes the new one or refuses its SVG, and a replay's SVG dropped once the PNG it was drawn against is no longer the file's.
- The session, the model of what its pages show, and the server (`scripts/lib/shot-session.mjs`, `shot-review.mjs`, `shot-pages.mjs` and `shot-server.mjs`). A session is made with its baseline, numbers its runs, and marks a run that was still going when the tool closed as interrupted. Its lock refuses a second tool while the first runs, and is taken over from one that ended. When several runs reported a picture, it shows the newest verdict on each part, and a newer run that takes the PNG again drops the older SVG. The tests also cover the overview's groups and their order, a picture whose job failed before reaching it, the filters, a picture's allowances shown as chips, a loupe's crop, and a strength map drawn as the difference map of the two pictures it came from. The server is tested with a stand-in run that reports as `shoot_docs.mjs --stage --events` does: the server follows it, serves its pages and files, refuses a request addressed to any host but the loopback address, stops the run through its stdin, and reads the run back when the session is opened again. A second stand-in run checks that the server applies its verdict as it arrives, refuses a POST from another origin or not of JSON, takes a review's decision and its allowances (refusing one out of range), lists a picture no run reported as changed outside the runs, and moves the session to HEAD, after which a verdict judged against the old baseline needs a look until it is judged again. A third, with a stand-in clean-up, checks the runs page: a run started from a request (`runOf` in `scripts/lib/shot-runs.mjs`, which makes the pictures selected on the overview a pattern that matches each of them alone), one run at a time, a clean-up's dry-run list with its button that puts the pictures back, a review's actions refused while a clean-up runs, a retake's progress by job, and Stop before Kill. A fourth, in a scratch git repository, checks the commit: what a commit takes (`commitPlan` in `shot-review.mjs`: the session's own files that git reports changed, the working tree's other changes left out) and its default message (`commitMessage`), a commit refused while a run runs, for another list of files than the page showed, or with an empty message, then a commit of those files and nothing else, held open by a `pre-commit` hook while the tests check that the server goes on answering, that its commit page, overview and runs page say the commit is under way, and that a review's action, a run and a second commit are refused, after which the session is archived (`archive` and `listArchived` in `shot-session.mjs`), the server serves the next one, and the archived session, opened again, refuses every change.

- The review folder every checkout shares and the ledger (`scripts/lib/shot-session.mjs`, `scripts/lib/shot-ledger.mjs`): a worktree's session in the main checkout's folder, the shared archive, and, in a scratch repository with copies of the hook and [`shot_ledger.mjs`](Tools-IDE#shot-ledger), a fast-forward, a commit and a removal on `staging` refused while their screenshots are not on record, and let through once they are, after a rebase too.

No browser and no built tree; git for the scratch repositories. About eight seconds, most of them the server's stand-in runs and the scratch repositories, three of them the hook's.

Exit codes: **0** every test passed, **1** a test failed.

## wisdom-merge.test.mjs
{: #wisdom-merge-test }

    node --test test/wisdom-merge.test.mjs

Unit tests for `wisdom/extract/merger.mjs`, which grafts the drafts of an extract run into `staging.md` ([Wisdom](Wisdom#merge)). A draft that the merge drops is lost without a message, because its thread counts as read and no later run reads it again. The tests write a `staging.md` of their own under the temp folder:

- drafts of one run for the same page, section and threads are joined in one section, with the widest dates, the highest confidence and every reviewer note;
- drafts that differ in page, section or thread stay apart;
- a later run replaces the section with the same key, leaves a `[LOCKED]` one, and marks a draft whose section was removed with `[REFINED?]`.

Exit codes: **0** every test passed, **1** a test failed.
