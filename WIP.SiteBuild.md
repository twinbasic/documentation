# twinBASIC Documentation --- What This Site Adds to the Build

Why this site's own gates, tools and build steps are the way they are. The pipeline, the engine's
gates and the rules for a new gate are in the engine's notes, [WIP.Build.md](modules/twinDocs/WIP.Build.md).
**Read that file too before adding a gate, changing one, or adding any rewrite over markdown source
or rendered HTML.** [WIP.md](WIP.md) keeps the wrapper commands and the rules every session follows.

## The gate roster

**The Tools and Scripts page is a landing page and group pages.**
`Tools.md` holds the batch wrappers (and with them the two numbered gate lists
`check_gate_lists.mjs` reads from that file and no other), the command-line
conventions and the configuration files. Every other tool's entry is on one of
`Tools-<Group>.md`, in `docs/Documentation/` or, for the engine's three, in `modules/twinDocs/docs/Documentation/` --- Build, Site-Checks, Toolchain-Tests,
Compiler, Samples, IDE, Defects --- published at
`/Documentation/Development/Tools-<Group>`. The permalinks are flat, as the
tbdocs Builder's children are, because a `Tools/` folder beside `Tools.html`
makes the link check resolve `Tools#anchor` to the folder. **A new tool gets an
entry on the group page it fits and a node in
`docs/Documentation/Images/Tools-Groups.dot`**, the map on the landing page; a
link to a tool's entry names the group page, never `Tools#<tool>`.

The roster of this site's own gates, by wrapper. The engine's, which the same wrappers run, are in
[its notes](modules/twinDocs/WIP.Build.md#the-gate-roster). [Tools and Scripts](docs/Documentation/Tools.md) owns the lists;
[WIP.md](WIP.md#the-gates-and-where-their-internals-are) says what that means for a page.

| wrapper | gate | asks |
|---|---|---|
| `build.bat` | symbol-index URLs | every URL `tB/symbols.json` has published is still in it; a lost one (most often a reworded member heading) fails the build |
| `check.bat` | `check_shot_sizes` | every page that shows a screenshot of `test/shots/manifest.json` declares the size its pixels and scale give ([WIP.ShotReview.md](WIP.ShotReview.md#one-way-to-take-pictures), rule 4) |
| `test.bat` | `check_package_tests` | every NOTE and WARNING of a contributed section with a test project names its cases, every case is named and well formed, `expect.json` is for the documented version, `RunAll.twin` is current; `PENDING` only shrinks |
| `test.bat` | `check_callout_evidence` | every callout labelled `BETA <n>` names what checks it, every marker's item exists, and `scripts/lib/recheck.mjs` relabels as it should |
| `test.bat` | `check_symbol_index` | the symbol index still places each kind of symbol, from fixtures |
| `test.bat` | `check_twin_parsers` | the three scanners of twinBASIC source agree on the shared modifiers, and hold for the shapes each is known to misread |
| `test.bat` | `check_attribute_sweep` | the attribute sweep's skeletons, its reading of diagnostics and its isolating runner behave, against fixtures and a scripted fake IDE |
| `test.bat` | `test/twinbasic-plugin.test.mjs` | the twinBASIC plug-in's callout labels, `[!ADDIN]` box and search names, on inputs no page holds |
| `test.bat` | `test/compact-image.test.mjs` | what an embedded image keeps (`scripts/lib/compact-image.mjs`), and, with `IMAGESTRIP_EXE` set, that `scripts/imagestrip/` does the same |
| `test.bat` | `test/svgshot.test.mjs` | the SVG screenshot converter, its bundles and font cuts, and the shared screenshot modules (`shot-change`, `shot-settle`, `shot-queue`, `shot-stage`, `shot-policy`, `shot-manifest`, `shot-revision`), and that those usable outside Node import nothing that needs it |
| `test.bat` | `test/shot-review.test.mjs` | the screenshot review tool (`scripts/shot_review.mjs`): its session, pages, runs, writes under docs and commit. Needs git |
| `test.bat` | `test/example-batches.test.mjs` | `check_examples.mjs`'s probes: batching, crash isolation, the canaries, the fence classifier and `check_run`, with no IDE |
| `test.bat` | `test/ide-folders.test.mjs` | `shutdownIde` and `shutdownIdeAsync` remove the IDE's temp folder and profile once it is gone, and no other folder |
| `test.bat` | `test/broker.test.mjs` | `tbbroker` and its client (`scripts/lib/tb-broker.mjs`); skipped unless `TBBROKER_EXE` names a built broker |
| `test.bat` | `test/addin-project.test.mjs` | `plugins/twinbasic/addin-project.mjs` packs exactly the files git tracks in `add-in/`, the same bytes from a CRLF and an LF checkout. Needs git |
| `test.bat` | `test/indexer.test.mjs` | the package indexer (`indexer/lib/`) changes a snapshot only when the API changes |
| `test.bat` | `test/ide-js.test.mjs` | `scripts/ide_js.mjs` and `scripts/ide-js/lib.mjs` on a few lines of minified JavaScript, and that the tool writes only under `%TEMP%` |
| `test.bat` | `test/wisdom-merge.test.mjs` | `wisdom/extract/merger.mjs` keeps every draft of a run: those that share a page, section and threads are joined in one section, and a later run replaces it |
| `test.bat` | `test/listen.test.mjs` | `listen` (`scripts/lib/tb-cdp.mjs`) asks for each event once and gives it up with its last listener; no file compares a protocol event's name outside it, since on a connection that delivers only what was asked for, as the IDE automation protocol's is to, such a listener hears nothing |
| `test.bat` | `test/webp.test.mjs` | `scripts/lib/webp.mjs` reads the lossless WebP files libwebp wrote (`test/fixtures/webp`) and reads back what it writes, a still picture and an animation's frames |
| `test.bat` | `test/tb-automation.test.mjs` | the protocol client's compile answer has the CDP code's row and count forms, which the sweep sorts by; its arguments' template is filled; the pipe client matches answers by id, keeps events for whoever waits, and ends a wait when the pipe closes |
| `test.bat` | `check_impexp_parity` | the Node and Python editions of `impexp` (and, with `IMPEXP_EXE`, the twinBASIC one) behave alike |
| `test.bat` | `check_engine_boundary` | `WIP.EngineBoundary.md` puts every tracked file in exactly one class ([WIP.Engine.md](modules/twinDocs/WIP.Engine.md), phase 2) |

What each gate checks in full is in its entry on its `Tools-<Group>.md` page. Which wrapper a new gate goes
in, and how CI runs them: [What belongs in test.bat rather than check.bat](modules/twinDocs/WIP.Build.md#what-belongs-in-testbat-rather-than-checkbat).

## Tooling policy

### Tooling is JavaScript, and what is not has a reason

A tool that rewrites a file preserves its line endings, and the engine's two `.py` files have
their reasons ([the engine's notes](modules/twinDocs/WIP.Build.md#tooling-is-javascript-but-for-the-font-generators)).

These `.py` files stay, each for a reason:

- **`scripts/impexp.py`** is a published download (`_config.yml`'s `bundle_extra`, beside
  `impexp.mjs`), offered on [Import/Export Tool](docs/Features/Packages/Import-export%20tool.md)
  as the Python edition. Porting it would delete a deliberate offering.
- **`scripts/subset_font.py`** cuts each font an SVG screenshot embeds down to the characters it
  draws (`shoot_docs --svg`, [WIP.Screenshots.md](WIP.Screenshots.md)), with fontTools, as
  `build_fonts.py` does, not harfbuzzjs (owner: "don't mess with harfbuzz"). It loads a font
  without recalculating glyph bounds (the IDE's icon font stores loose glyph boxes, and
  recalculating moved icons a pixel), and keeps the hinting (owner's decision) and the font's
  timestamp, so a picture's SVG is the same bytes from one run to the next.
- **`scripts/extract_engine_history.py`** makes the history of the engine's own repository with
  git-filter-repo, which is a Python module. It goes when the engine is a submodule.
- **`scripts/lib/tb_windows.py`** is Win32 calls (`CreateDesktop`, `CreateProcess` with
  `STARTUPINFO.lpDesktop`, the IDE's job object, window listing and capture) that Node cannot
  make without a native FFI addon, which would mean `npm install` no longer suffices; Python
  has them in `ctypes`. `scripts/lib/tb-ide.mjs` starts it. See [Compiling a
  twinBASIC project without the IDE in front of
  you](WIP.Harness.md#compiling-a-twinbasic-project-without-the-ide-in-front-of-you).

Some folders hold a program written in twinBASIC itself, each for a reason of its own.
**`scripts/imagestrip/`** strips the metadata from an SVG file and from the images a CSS or
SVG file embeds as `data:` URIs, at any depth, for the IDE's own stylesheets. Its users are
the twinBASIC developers, who run it in their own build and need not have Node. Nothing in
this repository runs it but the half of `test/compact-image.test.mjs` skipped unless
`IMAGESTRIP_EXE` names its exe, because no gate can build it. It is laid out as a reproducer
under `bugs/` is, an exported tree in `src/` with `imagestrip.twinproj` packed from it
beside it, both checked out byte for byte; nothing checks that they agree, so a change to
`src/` is packed again by hand. See [Tools and
Scripts](docs/Documentation/Tools-IDE.md#imagestrip).

**Its unit tests are twinBASIC `[TestFixture]` modules in `src/Sources/Tests/`**, run by
`tbrun --tests` (owner). `TestImages.Cat` copies each `ParamArray` element through a
`Variant` before assigning it to an array, around a twinBASIC defect queued in
BUGS-TO-REPORT.md.

**Its reference is `stripFile` in `scripts/lib/compact-image.mjs`.** The test compares the
program's output, summary line and reports with `stripFile`'s byte for byte over a corpus of
CSS and SVG files and the newest install's stylesheets. The two are kept in step by hand: a
change to what one strips is a change to both. `compactImage` in the same module is what the
SVG screenshots (`scripts/svgshot/snapshot-svg.mjs`, [Pictures as SVG](modules/twinDocs/WIP.Build.md#pictures-as-svg))
embed their images through, so a change to what it strips reaches their SVGs on the next
`shoot_docs --svg` run. What both strip was decided by the owner:

- **An embedded image keeps its pixels and any notice of whose it is, and nothing else.**
  The IDE's icons carry editors' EXIF, IPTC and XMP profiles, "Created with ..." strings and
  the like; its lock icon carries a CC BY-NC-SA attribution that must stay with it. So a PNG
  keeps its image and colour chunks and the text chunks that name a picture, its author,
  source or terms (colour chunks go when they say only sRGB); a JPEG keeps its coding
  segments, JFIF, ICC and Adobe's; a GIF all but its comments; an SVG all but its
  declaration, an empty DOCTYPE, comments and metadata; and any profile, comment or metadata
  that gives a value to an author or a rights field stays whole, as does an EXIF that turns
  the picture.
- **An image is named by its bytes**, because a `data:` URI's label can name another type, or
  none (`/png`).
- **Recursive, so that CSS and SVG are handled alike**: an SVG image is stripped as an SVG
  file is, images inside it included, and base64 is read as a browser reads it (CR LF
  inside it is skipped).

Two differences between the program and `compactImage` are deliberate and are `stripFile`'s
too: a BMP is only relabelled, not converted to a PNG, and an image keeps its encoding
(base64 rewritten only when its image changed, a text SVG cut in place) where `compactImage`
writes every SVG as percent-encoded text.

**`scripts/impexp/`** is the third edition of the impexp tool, a twinBASIC console program: a
published download for readers who have twinBASIC and neither Node nor Python, offered on
[Import/Export Tool](docs/Features/Packages/Import-export%20tool.md) as `impexp.twinproj`
(`bundle_extra`, `docs/_config.yml`). Laid out as `scripts/imagestrip/` is; a change to `src/`
is packed again by hand ([below](#what-is-not-javascript-and-how-each-is-rebuilt)). It has the
same command line, output, exit codes and `--self-test` as `impexp.mjs` and `impexp.py`, and
writes byte-identical project files. `check_impexp_parity.mjs` compares it only when
`IMPEXP_EXE` names its built exe; CI never sets the variable. The check runs the exe through
`launchOnDesktop` with `cwd` set to each case's scratch folder, so it never runs on the user's
desktop. See [Tools and Scripts](docs/Documentation/Tools-Compiler.md#impexp).

**`scripts/skia-pictures/Pictures.twin`** draws the pictures of the tbSkiaPackage section with
the package itself, which only twinBASIC can call: a picture of what Skia draws is then Skia's
own output. It is one module, not a project: `scripts/skia_pictures.mjs` stages it in a copy of
the `contributed-tbSkiaPackage` sample template and runs it with `tbrun`
([WIP.tbSkiaPackage.md](WIP.tbSkiaPackage.md#pictures)).

Two `.mjs` files also run a little PowerShell inline, for Windows state Node has no API
for, and neither adds a file: `scripts/tbrun.mjs` takes a process snapshot with
`Get-Process`, and `scripts/lib/tb-registry.mjs` reads and restores the IDE's registry
keys through .NET, because `reg.exe` mangles names outside the console code page. See
[What a run leaves in the registry](WIP.Harness.md#what-a-run-leaves-in-the-registry-and-putting-it-back).

What each tooling folder may import is in the engine's notes too, and `biome.jsonc` refuses the rest.
`plugins/` may not import `scripts/`, with one
exception by name, `scripts/impexp.mjs`, a
published standalone tool that must stay one dependency-free file, which the twinBASIC plug-in packs the
help add-in's project file with (see [The help add-in's
project file](#the-help-add-ins-project-file)).

`wisdom/` and `indexer/` are Node-only tools outside the build ([WIP.Wisdom.md](WIP.Wisdom.md),
[WIP.Indexer.md](WIP.Indexer.md)); both are under the lint, format and regex-safety gates,
and `indexer/`'s committed snapshots are data, not scripts.

`eval/` --- use-case evaluation of the developer documentation ([eval/README.md](eval/README.md)).
**It asks whether the docs *work*, which is orthogonal to whether they are accurate**: most
findings involve sentences that are individually true. Mine this file and the engine's notes for cases: much of them
is a catalogue of "this shipped broken and nobody noticed", and each entry is a use case to write.

### What is not JavaScript, and how each is rebuilt

The section above says why each exception exists. What a change to each needs, since no gate
can build the twinBASIC ones:

- **`scripts/lib/tb_windows.py`** starts programs on a private desktop (`launchOnDesktop` in
  `tb-ide.mjs`) and lists and captures the windows there (`desktopWindows`, `captureWindow`), one
  helper per Node process. After a change to it, run a setup of `shoot_docs.mjs` that takes a
  program's window and `ide-test.bat`.
- **`scripts/imagestrip/`**: after a change to its `src/`, pack `imagestrip.twinproj` again
  with `impexp`, run its own `[TestCase]`s with `tbrun --tests`, and run the half of
  `test/compact-image.test.mjs` that tests it with `IMAGESTRIP_EXE` set to its exe.
- **`scripts/impexp/`**: after a change to its `src/`, pack `impexp.twinproj` again with
  `impexp` (`node scripts/impexp.mjs import scripts/impexp/impexp.twinproj scripts/impexp/src --overwrite`)
  and run `node scripts/check_impexp_parity.mjs` with `IMPEXP_EXE` set to its exe, whose
  `--self-test` and command sequence are its tests. **A change to what impexp does, or to its
  self-test, is made in all three editions** in one commit; CI compares only the Node and
  Python ones.
- **`scripts/broker/`** is a twinBASIC program too, `tbbroker`, which hands out private
  desktops, slots and ports to every tool on the machine, tbLauncher's `tblaunch` among them,
  and needs desktops, process handles and overlapped pipes, which Node cannot make without a
  native addon (owner: twinBASIC). Laid out as imagestrip is. After a change to its
  `src/`, pack it (`node scripts/impexp.mjs import scripts/broker/tbbroker.twinproj scripts/broker/src --overwrite`),
  install it with `node scripts/tbbroker.mjs install`, and run `test/broker.test.mjs` with
  `TBBROKER_EXE` set to `%LOCALAPPDATA%\tbbroker\tbbroker.exe`.
- **tblaunch (the launcher repository) compiles every file of `scripts/impexp/src/Sources/` but
  `Program.twin`, by name, from this checkout**, under a `Sub Main` of its own: renaming or
  adding a module there, or giving one a public name tblaunch also has (`Json`, `Launcher`,
  `Container`, `Pack`, `Session`, `Install`, `Fmt`, `StdIo` and others), breaks its build, so
  tell the tblaunch session first. tblaunch packs a folder with `Impexp.PackTree`, through a
  class of its own that implements `ImpexpSource`: a change to the members of either is made
  with the tblaunch session too.
- **tblaunch compiles every file of `scripts/broker/src/Sources/` but `Program.twin` and
  `BrokerHost.twin`, by name, from this checkout**, as it does impexp's, and has a `BrokerHost`
  of its own: what differs between the two programs (the name in messages, the output, the
  version's suffix, the server's command line) is in `BrokerHost` and nowhere else, so a change
  to its members, a renamed or added module, or a public name tblaunch also has, is made with
  the tblaunch session.
- **`scripts/skia-pictures/Pictures.twin`**: after a change to it, run
  `node scripts/skia_pictures.mjs --drover`, look at every picture it writes in both themes, and
  commit them with the change.

## What the build does for this site

### The symbol index, and the drift guard on its URLs

`tB/symbols.json` is written by the `symbolIndex` task
([plugins/twinbasic/symbols.mjs](plugins/twinbasic/symbols.mjs)) for the IDE help add-in; why it exists and what it has
to say is [WIP.HelpAddin.md, Stage 3](WIP.HelpAddin.md#stage-3-the-symbol-index-generated-by-the-docs-build).
Decisions about the build side, each with the alternative it rules out:

- **The entries come from the rendered pages, and the packages only annotate them.** A URL is a
  `permalink:` as written or that plus the id the render gave a heading, read out of
  `renderedContent` --- never recomputed with `kramdownSlug`, which would disagree with the page on
  every pinned `{: #id }` and every `-1` duplicate. What the pages cannot say comes from
  `plugins/twinbasic/package-api.json`. Not an index built from the packages: it would list thousands of
  symbols with no page and put the docs' own layout (Array filed under Information, the Styles
  classes documented though declared `Private`) in the wrong place.
- **The snapshot is committed, like `inter-metrics.json`, because making it needs a twinBASIC
  install** (`node indexer/twin-index.mjs derive`). `package-api.json` is a build *input*, so
  `check_tree_fresh.mjs` watches it; `symbol-baseline.json` is an output and is in its
  `IGNORED_FILES`.
- **The heading scan is `indexOf`, not a regex**: `/<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/` is cubic
  in the regex gate's census, and the scan gives a byte-identical index.

**The drift guard is the page-count guard's shape applied to URLs**
([plugins/twinbasic/symbol-baseline.mjs](plugins/twinbasic/symbol-baseline.mjs)): `plugins/twinbasic/symbol-baseline.json` lists
every URL the index has published, one to a line. A build that loses one fails and names it; a
build that adds one rewrites the list; CI, `--serve`, `--dry-run` and a build into another
`--dest` never write; a source root other than `docs` is skipped; `--update-symbol-baseline`
records a removal. It exists because **an anchor has no `redirect_from:`** --- a reworded member
heading moves its id, an installed add-in keeps the old URL, and the link check only follows links
made inside the site. The failure message leads with the usual fix, pinning the old id on the
reworded heading.

**The help add-in's copy of the index** ([plugins/twinbasic/addin-index.mjs](plugins/twinbasic/addin-index.mjs)):
`add-in/Resources/SYMBOLS/symbols.json` is committed so that the add-in builds from its tree as it
is, and a build of `docs` rewrites it whenever it differs from the index the build wrote, under
the guards' write rules. A difference is reported, never a failure: a stale copy is an older
index, not a broken one. The comparison is byte for byte, which is why `.gitattributes` checks
`add-in/Resources/` out `-text`.

`scripts/check_symbol_index.mjs` is the gate on all three pieces: probes on fixtures, no tree, no
install. They hold the traps the packages' `.twin` sources contain (the forms `parseTwin` could
lose without a word, each with the compiler's answer in its comment, checked with `tbrun --tests`
on BETA 1010; identifiers with characters past ASCII, for which `\b` is no word boundary; the
condition each `#If` branch gives its members) and the derivation's rules that the real site
exercises only once or twice. Two placement rules each hold a probe, because the wrong answer is
a URL that leaves the index or moves. **A heading is a member only when it is one level under its
Properties or Methods section and is not named like prose** (`### Example` among a class's
members is prose). **Headings under a section of members are placed before the rest**, so a
member's URL is the heading under Properties and not a prose section of the same name above it
(`Screen.Fonts` is `#fonts-1`, not a prose `#fonts`).

### The Downloads page

Cards are `<div class="download-card">` inside `<div class="download-grid">` (styles at the end of
`docs/_sass/custom/custom.scss`), with the theme's `.btn` for each file. The release job publishes every same-site
link on the built page that has the `download` attribute, beside the zip and the PDF, so a new
download needs no change to the workflow. `{{tbdocs:size:<site path>}}` gives a published file's
size and `{{tbdocs:packageTestRows}}` the test projects' rows, both expanded before render; the
help add-in's size is prose ("about 87 MB"; it is also on the Help Add-In page, with the archive's
"about 86 MB"), because its project embeds the offline tree, this page included, so it cannot be
known before render. The book's volumes are `twinBASIC-Book-<n>.pdf`, names with no space,
because GitHub turns a space in a release file's name into a dot (the old single
`twinBASIC Book.pdf` was published as `twinBASIC.Book.pdf`), and the volumes' links to one
another name the files. The footer's **Read Offline** link (`read_offline_link` in
`_config.yml`) goes to the page's `#read-offline`.

### The help add-in's project file

Every build of `docs`, CI's included, writes `tB/IDE/AddIns/downloads/tbDocsHelp.twinproj` into
the online tree: the `addinProject` task ([plugins/twinbasic/addin-project.mjs](plugins/twinbasic/addin-project.mjs)),
declared by `addin_project` in `_config.yml`, so the test fixtures' configs get none. The Help
Add-In page offers it. The decisions, each with what it rules out:

- **What goes in is `git ls-files` of `add-in/`, read from the working folder.** Not a plain walk,
  which packs whatever lies there (a stale `Resources/HELP/site.zip`, a `Build/` folder an IDE
  wrote); not git's blobs, which would leave a local build's download one commit behind the
  add-in being edited. `Resources/HELP/` is also refused by name. A file git does not track is
  named in the build's output.
- **The archive in the project is the one this build wrote, handed over in memory**:
  `offlineArchive` returns the zip as bytes and `addinProject` packs them as `Resources/HELP/site.zip`.
  Not read back from `add-in/Resources/HELP/`, which could be an earlier build's whenever this one
  wrote none (`--no-offline-archive`, `--serve`, another `--dest`, a fixture): that case packs no
  archive, and the summary line says `without the offline archive`. The archive is made **before**
  the Gantt injection and leaves out both files the injection writes, `BuildInfo.html` and
  `assets/images/gantt.svg` ([The help archive](modules/twinDocs/WIP.Build.md#the-help-archive)), or the download would differ
  from one build of a tree to the next. `recheckOfflineArchive` checks at the end of `runBuild` that
  the offline tree still lists the archive's files and that only those two differ.
- **The archive waits for every writer of the offline tree, and takes each file once its writer
  is done** (owner, 2026-12-27: the archive's pages deflated right after the render). `archivePlan`
  waits for `flushJoin` and `scss` and takes the files they report writing, with their sizes, never
  a walk of the tree, which could take a file a running task is writing; `archiveMid` waits for
  `writeOffline` and takes every other file but `LATE_FILES`; `archiveLate` waits for `searchIndex`
  (`search-index.js`, the one file in `LATE_FILES`). A writer added later and missed fails the build
  in `recheckOfflineArchive`, which compares every file's size and CRC-32. **A file a new task writes
  into the offline tree after `writeOffline` goes in `LATE_FILES`**, with `archiveLate` waiting for
  that task; one written before `flushJoin` is a file `archivePlan`'s inputs must report.
- **The pages are deflated before the search index is built.** `archivePlan` is declared before the
  index's main-thread tasks, and `indexSlices` waits for it, so the lanes take the pages' groups
  (priority 3) as soon as the last chunk is flushed. Deflated later, they held the lanes when the
  book's bakes wanted them. `archiveMid`'s groups are of priority 1 and fill the lanes' gaps.
- **The offline tree has no copy, and its link goes to the website.** A copy there would be inside
  its own archive. `deriveTreeRels` takes the path as an online-only file; the offline rewrite
  (`computeWebsiteUrl` in `offline-rewrite.mjs`) writes any URL the offline tree lacks and the
  online tree holds as `site.url` + base path + path, and the offline link check's worker env
  carries `forbidExempt` (`isWebsiteOnlyLink`), which excuses a website URL only when the online
  tree holds the path and the offline tree does not: a live-site link to a page the offline tree
  holds is still a missed rewrite. `modules/twinDocs/scripts/check_links.mjs` makes the same exemption when
  `--online-root` names the online tree, and `check_links_diff.mjs`'s two offline cases pass it.
- **Line endings are git's, not the checkout's.** `.gitattributes` checks `add-in/Resources/` out
  `-text`, but not `Settings`, `Sources/*.twin` or the `.tbform`: under `core.autocrlf` a Windows
  checkout holds them with CRLF and CI's Linux one with LF. So CRLF becomes LF outside `Resources/`
  before packing, and `impexp` then gives the code files CRLF, or the published file and a local
  build differ, and so do `compare_trees` sides built on different machines.
- **The index is the build's, not the committed copy**: `syncAddinIndex` never writes in CI, so the
  committed copy is one build behind whenever a page changed. The task packs `symbolIndex`'s
  `json`, so it runs after `symbolIndex` and `checkReport` waits for it.
- **The path is in the online tree from `dispatch` on** (`onlineOnlyRels` into `deriveTreeRels`), so
  the link check resolves the page's link to it and the publish sweep sees it. If the task stops
  writing, `--check-audit-index` reports the file as indexed but not on disk.
- **The pack is `impexp.mjs`'s `packFiles`, in process and in memory**, the same bytes as
  `importProject` from a folder (`test/addin-project.test.mjs` pins it); no copy through `%TEMP%`.
  `plugins/` may not import `scripts/` (`biome.jsonc`), because `check_tree_fresh.mjs` would not see
  a change to what the build imports; `impexp.mjs` is the one exception, by name: it imports
  nothing, the build already publishes it through `bundle_extra`, and `check_tree_fresh.mjs`
  watches it. Not the compiler executable, which CI does not have, and not `impexp.py`.
- **`--serve` writes it, `--dry-run` does not**; the help archive is skipped under `--serve` (it
  takes seconds and writes into `add-in/`), so the `--serve` download holds no archive.
- **Deterministic by construction**: `impexp` writes no time, numbers every revision with a
  constant and sorts every folder by code point; `git ls-files` is sorted too.

The download is about 87 MB with the archive, 1 MB without. The publish allowlist exempts its one
path in the trees only ([The publish allowlist](modules/twinDocs/WIP.Build.md#the-publish-allowlist)). A failure (no git) fails
the build with exit 1 and the index audit names the missing file. **Don't build the DLLs in CI from
it**: that needs a twinBASIC install; the download is the project, and the reader builds it.
`test/addin-project.test.mjs` is the gate.

### The twinBASIC plug-in's counts

How counts work is in [the engine's notes](modules/twinDocs/WIP.Build.md#build-time-counts-as-named-values). The names are in
`plugins/twinbasic/counts.mjs`, and [Authoring Pages](docs/Documentation/Authoring.md#counts) lists them.

`enumerations` counts the bullets in `Reference/Enumerations.md`'s alphabetical index (a scan of one
page's `rawContent`, legitimate because the page *is* the list); it reads the index alone, so an
entry added only to the by-package section above it is a half-edit nothing reports. `samples`
counts the rows of the table under `## The samples` in `IDE/Starting/Samples.md`, each starting
with the sample's number in bold. `defaultPackages` and `builtInPackages` exist because `packages`
alone cannot express both sentences the site writes ("built-in" is reserved for the ones the IDE
ships but a project references on demand). **A count name is also a way of naming the set**, besides
not going stale.
