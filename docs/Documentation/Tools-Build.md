---
title: Build and Generation Tools
parent: Tools and Scripts
grand_parent: Documentation Development
nav_order: 1
permalink: /Documentation/Development/Tools-Build
---

# Build and Generation Tools
{: .no_toc }

Builds the site and the PDF book, compares two builds, and regenerates the committed files that the build or a maintainer reads: the webfonts, the book's fonts and the diagram font metrics. The command-line conventions every tool shares are under [Command-line conventions](Tools#command-line-conventions).

Paths that start with `builder/`, `lib/`, `book/` or `perf/` are in the build engine's folder, [`modules/twinDocs/`](https://github.com/twinbasic/documentation/tree/main/modules/twinDocs).

* TOC goes here
{:toc}

## tbdocs --- node modules/twinDocs/builder/tbdocs.mjs
{: #tbdocs }

Entry point for the static site generator. Each caller adds its own flags to the bare `--src docs`, so take the invocation from the caller:

| Caller | Invocation |
|---|---|
| `build.bat` | `--src docs --check-audit-index` (plus anything passed through) |
| `checks.yml` (PR checks) | `--src docs --no-fetch-assets --check-audit-index` |
| `tbdocs-gh-pages.yml` (deploy) | the same, plus `--url` and `--baseurl` from the Pages environment |

Full invocation:

    node modules/twinDocs/builder/tbdocs.mjs [--src <path>] [--dest <path>]
                            [--baseurl <prefix>] [--url <origin>]
                            [--dry-run]
                            [--no-offline] [--no-pdf] [--no-book] [--no-offline-archive]
                            [--tolerate-missing-images]
                            [--fetch-assets] [--no-fetch-assets]
                            [--profile-offline]
                            [--check] [--no-check] [--check-audit-index]
                            [--check-findings <path>]
                            [--update-page-baseline] [--update-symbol-baseline]
                            [--symbol-gaps <path>]
                            [--serve] [--port <N>]
                            [--stall-timeout <seconds>]

A flag that takes a value accepts it as the next argument or as `--flag=value`; as the next argument, the value may not start with a dash.

| Flag | Effect |
|---|---|
| `--src <path>` | Source root. Default: `docs` relative to the working directory. |
| `--dest <path>` | Online-tree destination. Default: `<src>/_site`. The offline tree goes to `<dest>-offline`, the PDF tree, with the book's volumes, to `<dest>-pdf`; with `--no-offline` or `--no-pdf` that folder is removed rather than written, so no tree from an earlier build is left beside the new one. Only a build into `docs/_site` updates the committed files a build compares with --- `docs/_page-baseline.json`, `plugins/twinbasic/symbol-baseline.json` and the help add-in's copy of the symbol index --- and writes the [help archive](#the-help-archive). A build into another destination checks against them and says what a build into `docs/_site` would change, so builds into folders of their own can run side by side without changing the working copy (see [where the drift guard compares but does not write](Building#where-it-compares-but-does-not-write)). The build refuses a destination that is or contains `<src>`. Inside `<src>`, the destination must be, or be inside, a folder directly under it whose name starts with `_site`, `_serve` or `_pdf`; anywhere else there, the next build or `--serve`'s watcher would read the output back as source. |
| `--baseurl <prefix>` | Overrides `_config.yml`'s `baseurl`. CI uses it to set the GitHub Pages base path on fork deployments. |
| `--url <origin>` | Overrides `_config.yml`'s `url`; an absolute `http` or `https` URL. CI uses it so canonical URLs match the deployment origin. |
| `--dry-run` | Skip every filesystem write. |
| `--no-offline` | Skip the offline tree pass. |
| `--no-pdf` | Skip the PDF tree pass, and so [the book](#the-pdf-book). |
| `--no-book` | Write the PDF tree but do not set [the book](#the-pdf-book) from it. CI never passes it. |
| `--no-offline-archive` | Do not write the [help archive](#the-help-archive). CI never passes it. |
| `--tolerate-missing-images` | Downgrade Phase 8's missing-image error to a warning, for a source tree that is mid-edit. |
| `--fetch-assets` / `--no-fetch-assets` | Force remote-asset vendoring on or off. Without either flag, a dev machine downloads missing YouTube thumbnails and GitHub user-attachment images, and a build with `$CI` set downloads nothing: a referenced but uncommitted asset is a hard error there. See [Authoring Pages](Authoring#committing-downloaded-assets). |
| `--profile-offline` | Print per-substep timing for the offline tree pass. |
| `--check` | Run the link and site-integrity check over every tree the build produced. A failing check does not abort the build; it sets the exit code to 1, and its summary lines say whether links, integrity or both failed. |
| `--no-check` | Turn the check off again. Flags are read in order, so this wins over the `--check` in `build.bat`. |
| `--check-audit-index` | Implies `--check`, and also diffs the tree index the build derives from its own records against what was written to disk. A spurious entry would make the link check answer "exists" for a path that 404s in production. `build.bat` passes this. |
| `--check-findings <path>` | Implies `--check`, and writes the findings as JSON. Used by [`modules/twinDocs/scripts/check_links_diff.mjs`](Tools-Site-Checks#check-links-diff). |
| `--update-page-baseline` | Record this build's page and static-file counts in `docs/_page-baseline.json` as the drift guard's new baseline. An ordinary build raises the baseline itself, so only a **fall** needs this flag. See [the page-count drift guard](Building#the-page-count-drift-guard). |
| `--update-symbol-baseline` | An option of the twinBASIC [plug-in](Extending#writing-a-plug-in). Record this build's symbol-index URLs in `plugins/twinbasic/symbol-baseline.json`. An ordinary build records new URLs, so only a URL the index has **stopped** publishing needs this flag --- and usually a pinned heading id instead. See [the symbol index and its drift guard](Building#the-symbol-index). |
| `--symbol-gaps <path>` | An option of the twinBASIC plug-in. Write the public symbols no page documents to a JSON file: each one's package, container, name, kind, and the page its container is on. Names in a package's `exclude_from_docs:` list are left out. |
| `--stall-timeout <seconds>` | How long the build waits with no task completing before it names the outstanding tasks and exits 2. Default: 120; fractions allowed. `0` disables the watchdog, and a wedged worker then hangs the build in silence. See [when a build stops instead of failing](Building#when-a-build-stops). |
| `--serve` | Start the dev server (watch, rebuild, SSE live-reload). Each rebuild skips the offline and PDF passes, so it never sets the book. |
| `--serve-book` | With `--serve`, write the PDF tree to `<dest>-pdf` and set the book's volumes on each rebuild, which is most of a full build's time. |
| `--port <N>` | HTTP port for `--serve`, a whole number from 1 to 65535. Default: 4000. |

A command-line error is reported on standard error before any work starts. These are errors:

- an unknown flag, or an unexpected argument;
- a flag without its value, or with an empty one (only `--baseurl` accepts an empty value, meaning the site root);
- a value the flag cannot use: a `--port` that is not a port number, a negative or non-numeric `--stall-timeout`, a `--url` that is not an absolute `http` or `https` URL;
- a `--dest` the build refuses.

Exit codes: **0** nothing to report (with `--serve`, the server was stopped with Ctrl+C); **1** the build or its check found a problem: a link or integrity failure, a failed build step, a fall in the page count, a symbol-index URL lost, or a book the typesetter refused or reported a problem in; **2** a refused command line (a `--dest` the build refuses included), a build stopped by the stall watchdog, with `--serve` a failed first build or a port in use, or a crash.

### The PDF book
{: #the-pdf-book }

A build that writes the PDF tree also assembles the book's source, `book.html`, in memory, and sets the PDF book from it with the book's typesetter, the Node modules under `book/typeset/`. Pieces of each volume are tasks on the build's lanes, and a join for each volume writes its PDF into the PDF tree under the file name `_book.yml` gives it; `book-report.json` there lists every problem and the pages of each section. `--book-html` also writes `book.html` and its pictures there ([Checking the book's source](PDF-Generation#checking-the-books-source)). The typesetter starts no browser and uses no layout or PDF library. Its fonts are the static instances committed under `book/fonts/`, and it uses no font of the machine, so the same `book.html` gives the same PDFs on every machine.

The typesetter's reader refuses a tag, class or attribute of `book.html` that it has no rule for, and the layout reports what it cannot set as the book means it: a character no face has, a line outside its column, a picture it cannot draw. Either makes the exit code 1; see [When the book fails](PDF-Generation#book-troubleshooting). `--no-book`, or `also_build_book: false` in `_config.yml`, leaves the volumes out; `--serve` (unless given `--serve-book`), `--no-pdf` and `--dry-run` set none. [PDF Generation](PDF-Generation#setting-the-book) describes how it works, and [`typeset.test.mjs`](Tools-Toolchain-Tests#typeset-test) tests its modules.

### The help add-in's project file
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
- **The archive.** The [help archive](#the-help-archive) this build wrote, so the add-in built from the file serves the pages without the internet. A build that wrote no archive packs none, and its line says `without the offline archive`; the add-in then shows the pages from the website.
- **The symbol index.** The `tB/symbols.json` this build wrote replaces `Resources/SYMBOLS/symbols.json`.

Line endings are normalised, so a Windows build and a Linux build write the same file. Packing needs Node and git, and neither twinBASIC nor Python.

`--dry-run` writes no file, and a source tree whose `_config.yml` declares no `addin_project` (the test fixtures) packs nothing. `--serve` writes the file into its one tree. A failed pack --- `git` missing, say --- fails the build with exit code 1, after the trees are written.

A `.twinproj` is not a publishable type. The [publish allowlist](Tools-Toolchain-Tests#check-publish-policy) exempts this one path in the output trees and refuses a `.twinproj` anywhere else, or in `docs/`. [`test/addin-project.test.mjs`](Tools-Documentation#addin-project-test) tests what the file holds.

### The help archive
{: #the-help-archive }

Every build writes the zip the IDE help add-in serves the documentation from. The add-in embeds `add-in/Resources/HELP/site.zip` as a resource, and the build writes that file from the offline tree, before the build-time chart is added to `BuildInfo.html`. The step prints one line:

    help archive: add-in/Resources/HELP/site.zip, 2098 entries, 47.6 MB (0.7 s)

The archive leaves out what nobody looks up from the IDE: this Documentation Development section (`BuildInfo.html` and its chart, `assets/images/gantt.svg`, among it), the Videos pages and their poster frames, and the Challenges. It also leaves out every file readers download, which stays on the website: each is in a `downloads` folder beside the page that documents it. `offline_archive.skip` in `docs/_config.yml` lists them, as patterns in the form `offline_exclude` takes. Every page still links to them, from the navigation, the search and the text; the add-in's server answers a request for a file the archive lacks with a redirect to the same file on the website. A file the Downloads page offers that the archive would hold fails the build, which names it.

The zip is too large to commit; `add-in/Resources/HELP/` is in `.gitignore`.

A site that offers the archive to its readers gives `offline_archive` a `site_path`, such as `files/offline.zip`, in place of `dest`. The archive is then a file of the online tree at that path, and a build into any folder writes it.

Only a build of the documentation tree into `docs/_site-offline` writes the archive. Builds of another source tree or `--dest`, `--serve`, `--dry-run` and builds without an offline tree skip it, and so does `--no-offline-archive`. CI must not pass `--no-offline-archive`, or the project file it publishes would hold no archive; `check_ci_workflows.mjs` fails when one does.

A file the build cannot write, or an archive that does not match the tree, fails the build with exit code 1. The build ends by checking the offline tree on disk against the archive again, now that the chart is in: the same files must be listed, less the ones the archive leaves out, and only `BuildInfo.html` and `assets/images/gantt.svg` may differ in size or CRC-32 from the archive's entry.

The build's lanes deflate the files, as tasks of its graph: the [Pipeline Stages](Pipeline-Stages#helparchive-worker) page lists them. The offline tree is deflated while the search index is built, and the index's own file, `assets/js/search-index.js`, once it is written.

The reader on the twinBASIC side does no inflating of its own, so the zip format is fixed:

- One entry per file, no directory entries. A name is relative to the tree root, uses forward slashes and is UTF-8, with general-purpose flag bit 11 set. Entries are sorted by name in code-unit order.
- The DOS date and time are always 1980-01-01 00:00, and the version made by and needed is 20.
- No extra fields, comments or data descriptors: the CRC-32 and both sizes are in the local header and in the central directory.
- No zip64, so a tree of more than 65,535 files, or an archive of 4 GB, is refused.
- Files that are compressed already (`.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.ico`, `.woff2`, `.woff`, `.mp4`, `.zip`, `.pdf`) are stored. Every other file is deflated, and stored instead when the deflated data is not smaller than the file. The level is 9 for a file deflated whole and 6 for one deflated in pieces, which is a file larger than 1 MB: the offline search index.
- A deflated file larger than 1 MB is deflated in pieces of 1 MB, which are joined into one deflate stream. Every piece but the last ends with a sync flush, and each piece is primed with the 32 KB of the file before it, so the stream is about the size of one made in a single pass. The bytes depend only on the piece size, not on how many pieces were deflated at a time.

Each file, or piece, is inflated again after it is deflated and compared with the bytes read. The build then reads the zip back, compares it with what it assembled, and checks every entry's headers against the list of files; it names any that differ. The writer is `lib/offline-archive.mjs`.

## build_fonts.py
{: #build-fonts }

    python -m pip install "fonttools[woff]"
    python modules/twinDocs/scripts/build_fonts.py

Regenerates the subset webfonts under `builder/themes/docs/assets/fonts/` from pinned upstream releases (SHA-256 verified), pinning the optical-size axis and keeping `wght` variable. The `.woff2` files are committed, so `build.bat` needs neither Python nor a network.

**Regenerating Inter means regenerating the diagram metrics too** --- see below. **Regenerating any face means regenerating the book's fonts too** --- see [`build_book_fonts.py`](#build-book-fonts). Changing a face, rather than refreshing one, reaches beyond this script; [Changing a typeface](Builder#changing-a-typeface) lists every place the build names one. The script takes no options except `-h` and `--help`, which print the usage and start nothing.

Exit codes: **0** the faces were written; **1** a dependency is missing, an archive's SHA-256 differs from the pinned one, or a build step failed; **2** a refused command line.

## build_book_fonts.py
{: #build-book-fonts }

    python -m pip install "fonttools[woff]"
    python modules/twinDocs/scripts/build_book_fonts.py

Writes the static fonts the PDF book embeds, under `book/fonts/`, from the committed webfonts in `builder/themes/docs/assets/fonts/`. A PDF cannot hold a variable font, so the book has one `.ttf` for each family, weight and style its design sets text in. The script pins the weight axis of each webfont, converts Source Serif 4's outlines to TrueType ones, and names each font. It downloads nothing. [Fonts](PDF-Generation#fonts) on the PDF Generation page explains each step.

The files are committed, so [the build's book](#the-pdf-book) needs neither Python nor this script. The same webfonts give the same bytes on every run. Run it after `build_fonts.py` has changed a webfont, or after adding a face to `FAMILIES`, the script's list of the faces the book uses. The script takes no options.

Exit codes: **0** the fonts were written; **1** a webfont is not as the script expects: it has an axis other than weight, or its instance is not a static TrueType font.

## build_dot_metrics.mjs
{: #build-dot-metrics }

    node modules/twinDocs/scripts/build_dot_metrics.mjs            # regenerate
    node modules/twinDocs/scripts/build_dot_metrics.mjs --check    # fail if stale

Measures Inter's advance widths in a browser, from the committed `.woff2` files, and writes `builder/inter-metrics.json`, the table `builder/dot-metrics.mjs` installs into Graphviz before any layout runs. The JSON is committed and the build never runs the generator.

Run it after [`build_fonts.py`](#build-fonts) changes Inter. Forgetting shows up as [`check_dot_fit.mjs`](Tools-Site-Checks#check-dot-fit) failing, with nothing naming the metrics. The script measures Inter by name, so giving the diagrams a different face means editing it; see [Changing a typeface](Builder#changing-a-typeface).

Exit codes: **0** the table was written or is unchanged (with `--check`, it is current); **1** with `--check`, the table is stale; **2** a refused command line, a browser that would not start, or a crash.

## convert_em_dash_separators.mjs
{: #convert-em-dash-separators }

    node modules/twinDocs/scripts/convert_em_dash_separators.mjs            # rewrite in place
    node modules/twinDocs/scripts/convert_em_dash_separators.mjs --check    # report, change nothing

Converts literal en-dash and em-dash characters in markdown source, under `docs/` and in the folders of `source_folders:` with `pages: true`, to the ASCII forms (`--` for en-dash, `---` for em-dash) that markdown-it's typographer converts at build time. The site forbids literal `–` and `—` in source, and this is the fixer if any slip back in.

It skips fences, indented code blocks, HTML blocks and inline code spans, and preserves each file's line endings. Its probes run in [`check_code_regions.mjs`](Tools-Toolchain-Tests#check-code-regions). `--check` reports what it would change without writing, so it can serve as a gate.

Exit codes: **0** the dashes were converted (with `--check`, there were none); **1** with `--check`, a file holds a literal dash; **2** a refused command line, or a crash.

## survey_tooling.mjs
{: #survey-tooling }

    node modules/twinDocs/scripts/survey_tooling.mjs                  # the summary, then every listing
    node modules/twinDocs/scripts/survey_tooling.mjs --summary        # the summary only
    node modules/twinDocs/scripts/survey_tooling.mjs --root <dir>     # measure another checkout

Measures the repository's own tooling for repetition and structure:

- code duplicated between files (matched token by token, so renamed copies still match);
- top-level functions defined under one name in several files;
- how the command-line tools read their arguments;
- packages imported without being declared in the nearest `package.json` above the file;
- the import graph: imports that cross directories, files nothing imports, and the most imported modules.

It is not a gate, and nothing runs it: take a measurement before and after a refactoring. It reads only the files git tracks. `--root` measures another checkout, such as a worktree at an older commit that lacks the script. `perf/` is counted separately in the summary and left out of the listings unless `--include-perf` is given.

Exit codes: **0** the survey was printed, **2** a refused command line, a folder that is not a git checkout, or a crash.

## compare_trees.mjs
{: #compare-trees }

    node modules/twinDocs/scripts/compare_trees.mjs                      # HEAD against the working tree
    node modules/twinDocs/scripts/compare_trees.mjs --before <ref>       # any commit against the working tree
    node modules/twinDocs/scripts/compare_trees.mjs --keep               # leave both trees and both build logs
    node modules/twinDocs/scripts/compare_trees.mjs -- --baseurl /docs   # extra tbdocs arguments, for both builds
    node modules/twinDocs/scripts/compare_trees.mjs --before-tree <dir>  # a tree kept from an earlier run against the working tree

Builds the site twice and compares the online, offline and PDF trees byte for byte. One build is at a commit (`HEAD` unless `--before` names another), the other from the working tree as a commit would hold it, untracked files included. Use it on a change to `builder/` that should leave the output alone, or change it only where intended.

Both builds load their packages from the one `node_modules`, so a change to a dependency looks the same on both sides. For one, run the tool with `--keep` before the change and copy `.compare-trees/before/.compare-out` to a folder outside `.compare-trees/`. After the change, `--before-tree <copy>/site` builds only the working tree and compares it with the copy, whose `site-offline` and `site-pdf` folders sit beside `site`.

Both builds run from git worktrees under `.compare-trees/` (gitignored), without touching the index or the working tree, with `tbdocs --no-fetch-assets` and `CI=1`, so the committed baselines are never written.

Three regions differ between any two builds and are replaced before the comparison: the build's timings in `assets/images/gantt.svg`, the same chart inlined into the [Build Info](BuildInfo) page, and the PDF title page's build line. Everything else must match.

A run takes about ten seconds. It is not a gate, and nothing runs it. A failed run leaves `.compare-trees/` for inspection; the next run removes it.

Exit codes: **0** the trees match; **1** the trees differ; **2** a refused command line, a git command or a build that failed to produce its tree, or a crash.

## build_speed.mjs
{: #build-speed }

    node modules/twinDocs/scripts/build_speed.mjs bench [--tree <dir>]... [--runs <n>] [--cpus all,4] [--task a,b] [--out <dir>]
    node modules/twinDocs/scripts/build_speed.mjs serve [--tree <dir>]... [--builds <n>] [--task a,b] [--out <dir>]
    node modules/twinDocs/scripts/build_speed.mjs times <gantt.svg>... [--task a,b]
    node modules/twinDocs/scripts/build_speed.mjs png <gantt.svg>...
    node modules/twinDocs/scripts/build_speed.mjs profile <file.cpuprofile> --fn <name,name> [--depth <n>]
    node modules/twinDocs/scripts/build_speed.mjs part <name> [--tree <dir>] [--file <file>]

Measures the build, for work on its speed: how long it takes, where in it the time is, and what one part of it costs alone. The times come from each build's [Gantt chart](BuildInfo), since the build writes no timings file.

| Command | What it does |
|---|---|
| `bench` | Builds each tree as `build.bat` does, `--runs` times (default 3), on every CPU and on the first four, which is the nearest thing a development machine has to a CI runner. `--cpus` gives other counts, as `all` or a number. |
| `serve` | Builds each tree `--builds` times (default 5) on one pool of lanes, as `tbdocs --serve` rebuilds, without the offline and PDF trees. The first build is cold; the summary is of the rebuilds. |
| `times` | Prints the times in charts kept from earlier runs. |
| `png` | Renders charts to PNG files beside them, with puppeteer. |
| `profile` | Prints the inclusive time of each function `--fn` names in a V8 CPU profile, with what it calls to `--depth` levels (default 3). A function that calls itself is counted once. |
| `part` | Times one part of the build alone on one thread. |

`bench` and `serve` print one line for each build and then the range of each figure over the runs: when the first page is rendered, when the render ends and when the build ends. `--task` names main-thread tasks whose times are reported as well. One build's total says little on a machine that is doing other work, so compare ranges, and look at the charts. Each build's chart, and each `bench` build's log, is kept under `--out` (default `.build-speed/` in the checkout, gitignored).

A tree is a checkout: the one the tool is in, unless `--tree` names another. Repeat `--tree` to compare two, such as a branch's worktree and the main checkout. The trees are built in turn within each run, so that other work on the machine affects both. `bench` builds a tree in place, as `build.bat` does; `serve` builds into a folder of its own in the tree and removes it.

Take a profile for `profile` with Node's own option; the main thread's file is the one whose name ends `.0.001.cpuprofile`:

    node --cpu-prof --cpu-prof-interval 100 --cpu-prof-dir <dir> builder/tbdocs.mjs --src docs

The parts `part` knows:

| Part | What it times |
|---|---|
| `markdown-init` | The pieces of the `markdownInit` task: the link tables, the counts, the parser and the scan for placeholders. |
| `nav` | `computeNav`, each call on a fresh copy of the pages. |
| `index-slices` | The search index's add step against the slice count: its CPU in all and its longest slice. |
| `index-add` | The add step split into making the entries, tokenizing and stemming, lunr's `Builder.add`, and the postings written as JSON. |
| `index-terms` | What follows the adds: the merge, the inverted index's JSON, the vectors, the file's assembly and the offline copy. |
| `deflate` | A file deflated as one stream and as pieces, by level, piece size and priming. `--file` names the file; the default is the offline search index. |
| `archive` | The help archive's deflating on one thread, whole files and pieces apart, and the recheck of the archive. |

A part runs the modules of the tree it is given, so one checkout's tool measures another's code. The index parts, `deflate` without `--file`, and `archive` read files a build wrote: build the tree first. A part's time alone is not its time in a build, where it shares the machine with every lane.

It is not a gate, and nothing runs it. Its readers of the chart and of a profile are tested by [`build-speed.test.mjs`](Tools-Toolchain-Tests#build-speed-test).

Exit codes: **0** done; **1** a build failed; **2** a refused command line, or a crash.
