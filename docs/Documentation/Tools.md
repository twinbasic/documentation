---
title: Tools and Scripts
parent: Documentation Development
nav_order: 4
has_children: true
has_toc: false
permalink: /Documentation/Development/Tools
---

# Tools and Scripts
{: .no_toc }

Reference for every executable in the documentation repository. This page covers the nine Windows batch wrappers at the repository root, the conventions every command-line tool shares, and the configuration files the tools read. The tools themselves --- the Node and Python scripts under `scripts/`, the twinBASIC programs [`imagestrip`](Tools-IDE#imagestrip), [`impexp`](Tools-Compiler#impexp) and [`tbbroker`](Tools-Compiler#tbbroker), `tbdocs` and its flags, and the PDF render driver --- are on group pages, grouped by what they work on. For the day-to-day workflow, see [Building and Deployment](Building). To modify the build pipeline, see [tbdocs Internals](Builder).

Paths that start with `builder/`, `lib/`, `book/` or `perf/` are in the build engine's folder, [`modules/twinDocs/`](https://github.com/twinbasic/documentation/tree/main/modules/twinDocs).

* TOC goes here
{:toc}

## Tool groups

![Nine rounded boxes, one per group of tools, each holding a smaller rounded box for every tool in the group. Batch wrappers holds the .bat files at the repository root. Build and Generation holds tbdocs, compare_trees, build_speed and the generators of committed files. Site Checks holds the link, freshness, diagram and accessibility checks. Toolchain Tests holds the gates of the build engine that test.bat runs. Documentation Tools and Tests, the largest group, holds twin-index and the gates and tests of the documentation's own tools. Compiler Harness holds tbbuild, tbrun, impexp, tbbroker and the probes of the harness itself. Code Samples and Attributes holds check_examples and the three attribute tools. IDE Automation holds the add-in and IDE test runners, try_help_addin, shoot_docs, imagestrip, probe_theme_semicolon, the SVG replay, and the Chrome extension's chromeshot and chrome_try. Defect Reproducers holds bug_repro and vb6run. Each group's name links to its page, and each tool's box to its entry.](Images/Tools-Groups.svg)

- [Build and Generation Tools](Tools-Build) -- `tbdocs`, which also sets the PDF book, the build comparison, and the generators of committed files.
- [Site Checks](Tools-Site-Checks) -- the link, freshness, diagram and accessibility checks over a built site.
- [Toolchain Tests](Tools-Toolchain-Tests) -- the build engine's gates that `test.bat` runs, which test the engine rather than the pages.
- [Compiler Harness](Tools-Compiler) -- `tbbuild`, `tbrun`, `impexp`, and the probes of the harness itself.
- [Code Samples and Attributes](Tools-Samples) -- `check_examples` and the attribute census, probe generator and sweep.
- [IDE Automation](Tools-IDE) -- the add-in and IDE test runners, the help add-in tryout, the screenshot tools and their review tool, and the IDE's embedded images.
- [Defect Reproducers](Tools-Defects) -- `bug_repro` and `vb6run`.
- [Documentation Tools and Tests](Tools-Documentation) -- the package indexer, and the gates and unit tests of the documentation's own tools.

## Command-line conventions

Every Node tool answers `--help` or `-h` by printing its usage to standard output and exiting 0, without doing any work.

Every Node tool refuses an unusable command line the same way: it reports the problem on standard error and exits **2**, before doing any work. A crash also exits 2. The refused cases are:

- an unknown flag, a flag without its value or with an empty one, and an unexpected argument;
- a number that is not a number, is out of range, or is a fraction where a whole number is needed;
- a regular expression that does not compile;
- a URL that is not an absolute `http` or `https` one;
- a date that is not ISO 8601;
- a value outside a fixed set;
- options that exclude each other.

A tool that reads its command line through `lib/cli.mjs` and takes search terms, file names or folder names accepts one that starts with a dash after `--`.

## Batch wrappers at the repository root
{: #batch-wrappers }

All of them sit at the repository root, beside `package.json`. Each uses `@pushd "%~dp0"` to run from that root wherever it is invoked, and each entry below gives the POSIX equivalent of what it runs. The equivalents have no `pushd`, so **run them from the repository root**: `tbdocs`'s `--src docs` and [`check_publish_policy.mjs`](Tools-Toolchain-Tests#check-publish-policy)'s default source root resolve against the working directory.

`examples.bat`, `package-tests.bat`, `addin-test.bat`, `ide-test.bat` and `try-help-addin.bat` have no POSIX equivalent. They need a twinBASIC install and drive the IDE, so they run only on Windows and are not part of the site build. These tools are Windows-specific for the same reason and are not part of the build either:

- [`scripts/tbbuild.mjs`](Tools-Compiler#tbbuild) and [`scripts/tbrun.mjs`](Tools-Compiler#tbrun) drive the twinBASIC IDE.
- [`census_attributes.mjs`](Tools-Samples#census-attributes) unpacks the packages of a twinBASIC install. It is cross-platform when given an already-exported tree with `--exported`.
- [`imagestrip`](Tools-IDE#imagestrip) is a twinBASIC program.
- [`tbbroker`](Tools-Compiler#tbbroker) is a twinBASIC program that hands out private desktops.

The twinBASIC edition of [`impexp`](Tools-Compiler#impexp) is a Windows program too. Built, it needs no twinBASIC install, Node or Python to run.

`tbdocs` and every gate in both wrappers is a Node script. CI runs all of them on `ubuntu-latest` except [`check_tree_fresh.mjs`](Tools-Site-Checks#check-tree-fresh), which guards against a failure CI cannot have.

### build.bat

    build.bat [extra tbdocs flags]

POSIX:

    node modules/twinDocs/builder/tbdocs.mjs --src docs --check-audit-index [extra tbdocs flags]

Renders the documentation, forwarding extra arguments through `%*`. Produces `_site/`, `_site-offline/` and `_site-pdf/`, unless `--no-offline` / `--no-pdf` or the `also_build_offline` / `also_build_pdf` keys in `_config.yml` turn one off. It sets [the PDF book](Tools-Build#the-pdf-book) into `_site-pdf/`, one PDF per volume, unless `--no-book` or `also_build_book: false` turns it off. Each volume's file is named in [`_book.yml`](Book-Configuration); to rename one, change its `file:` there, and the release's file names in `tbdocs-gh-pages.yml` and the Downloads page's links where they no longer match. A local build also writes the [help archive](Tools-Build#the-help-archive), unless `--no-offline-archive` is given.

Keep `--check-audit-index` when running `tbdocs` by hand. It implies `--check`; without it the same three trees are written, no link check runs, and the build reports success.

Every run prints its own time (`Done in …`, with the page and static-file counts). The time depends on page count, core count and which passes ran: `--no-check`, `--no-offline`, `--no-pdf`, `--no-book` and `--no-offline-archive` each remove one. Setting the book's first volume, which holds most of the screenshots, is most of a full build's time; `--no-book` is the quick build while editing pages.

Exit codes, those of [`tbdocs`](Tools-Build#tbdocs): **0** nothing to report; **1** the build or its check found a problem: a link or integrity failure, a failed build step, a fall in the page count, a symbol-index URL lost, or a book the typesetter refused or reported a problem in; **2** a refused command line, a build stopped by the stall watchdog, or a crash.

### serve.bat

    serve.bat [extra tbdocs flags]

POSIX:

    node modules/twinDocs/builder/tbdocs.mjs --src docs --serve [extra tbdocs flags]

Starts a live preview, forwarding extra arguments through `%*`. After an initial build it serves the site on port 4000 (`--port <N>` changes it), rebuilds on each change under `docs/`, and reloads a connected browser after each successful rebuild. The offline and PDF passes are skipped. Ctrl+C stops it. **Only failures (4xx, 5xx, server exceptions) are logged.** **An edit under `builder/` does not reach a running preview**; restart it --- see [why `serve.bat` does not show a builder change](Extending#serve-does-not-reload).

Exit codes, those of `tbdocs`: **0** the server was stopped with Ctrl+C, **2** a refused command line, a failed first build, a port already in use, or a crash.

### check.bat

    check.bat

The gates that read the built site; run `build.bat` first. Link and integrity checking is in `build.bat` (see [tbdocs](Tools-Build#tbdocs)), and tests of the toolchain are in [`test.bat`](#testbat). Five steps, the check set of `twindocs.site.mjs`, which [`run_gates.mjs`](Tools-Toolchain-Tests#run-gates) runs: the first alone, and if it passes the others several at a time, each to its end:

1. [`modules/twinDocs/scripts/check_tree_fresh.mjs`](Tools-Site-Checks#check-tree-fresh) --- refuses a tree older than the sources that produced it.
2. [`modules/twinDocs/scripts/check_dot_fit.mjs`](Tools-Site-Checks#check-dot-fit) --- re-renders every committed diagram with the real webfont and fails if a label sits outside its box.
3. [`modules/twinDocs/scripts/pick_a11y_sample.mjs --check`](Tools-Site-Checks#pick-a11y-sample) --- verifies the sample still covers every markup construct the site uses.
4. [`scripts/check_shot_sizes.mjs`](Tools-Documentation#check-shot-sizes) --- fails a page whose declared size for a screenshot is not its pixels over its scale.
5. [`modules/twinDocs/scripts/check_a11y.mjs`](Tools-Site-Checks#check-a11y) --- the puppeteer + axe-core accessibility scan.

POSIX:

    node modules/twinDocs/scripts/run_gates.mjs --set check

Exit codes: **0** every step passed, **1** a step failed, **2** the steps could not run, as [`run_gates.mjs`](Tools-Toolchain-Tests#run-gates) gives them; each step's own code is in its entry.

A local pass of [`check_a11y.mjs`](Tools-Site-Checks#check-a11y) does not predict CI's. Its `target-size` rule measures rendered boxes, and an inline element's height depends on the font `system-ui` resolves to on the machine running the scan. Both workflows install `fonts-liberation`, and the site's padding is calibrated against the smallest face in that band. Larger local metrics clear controls that CI then fails. See [Building and Deployment](Building#fonts-liberation-installed-on-purpose).

### test.bat

    test.bat

The tests the toolchain has to pass. Forty-five steps, the test set of `twindocs.site.mjs`, which [`run_gates.mjs`](Tools-Toolchain-Tests#run-gates) runs several at a time, each to its end:

1. [`modules/twinDocs/scripts/check_publish_policy.mjs`](Tools-Toolchain-Tests#check-publish-policy) --- verifies the publish allowlist still refuses the types it should. Needs neither a browser nor a built tree.
2. [`modules/twinDocs/scripts/check_gate_lists.mjs`](Tools-Toolchain-Tests#check-gate-lists) --- verifies the two gate lists on this page still match the wrappers that run them.
3. [`modules/twinDocs/scripts/check_ci_workflows.mjs`](Tools-Toolchain-Tests#check-ci-workflows) --- verifies both CI workflows run the gates the wrappers run, build as `build.bat` does, and set the test reporter for their build job.
4. [`modules/twinDocs/scripts/check_lint.mjs`](Tools-Toolchain-Tests#check-lint) --- runs Biome's linter and formatter check over the tooling and fails on any finding, warnings and layout included.
5. [`modules/twinDocs/test/search.test.mjs`](Tools-Toolchain-Tests#search-test) --- unit tests for the site search: what the search entries hold, and that the page loads and queries the index as the build writes it.
6. [`modules/twinDocs/test/search-index.test.mjs`](Tools-Toolchain-Tests#search-index-test) --- verifies the search index the build writes on several threads is, byte for byte, the index lunr makes on one.
7. [`modules/twinDocs/test/render.test.mjs`](Tools-Toolchain-Tests#render-test) --- unit tests for the markdown-it plugins, on inputs no page holds.
8. [`modules/twinDocs/test/plugins.test.mjs`](Tools-Toolchain-Tests#plugins-test) --- unit tests for the interface to the site's plug-ins: how they are loaded and refused, and where their tasks go in the build's graph.
9. [`modules/twinDocs/test/theme.test.mjs`](Tools-Toolchain-Tests#theme-test) --- unit tests for the interface to the site's theme: which one is loaded and what is refused, a site's own file in place of the theme's, and the plain page of a site that names no theme.
10. [`modules/twinDocs/test/source-watch.test.mjs`](Tools-Toolchain-Tests#source-watch-test) --- unit tests for how `serve.bat` hears of an edit: every one is reported, and nothing a rebuild writes.
11. [`modules/twinDocs/test/serve.test.mjs`](Tools-Toolchain-Tests#serve-test) --- unit tests for what `serve.bat` sends: the answer to a missing page, and the reload script under a page's own content security policy.
12. [`modules/twinDocs/test/strftime.test.mjs`](Tools-Toolchain-Tests#strftime-test) --- unit tests for the footer's date formatter, which no build calls.
13. [`modules/twinDocs/test/discover.test.mjs`](Tools-Toolchain-Tests#discover-test) --- unit tests for the source tree's inventory, which the build reads in pieces on its lanes: the same in any number of pieces, on a small tree of the tests' own.
14. [`modules/twinDocs/test/build-speed.test.mjs`](Tools-Toolchain-Tests#build-speed-test) --- unit tests for the modules of [`build_speed.mjs`](Tools-Build#build-speed) that read the build's Gantt chart and a CPU profile: a chart drawn with the build's writer is read back to the same times.
15. [`modules/twinDocs/test/typeset.test.mjs`](Tools-Toolchain-Tests#typeset-test) --- unit tests for the book's typesetter, with which the build writes the PDF book: its font reader, its PDF syntax, its PDF writer, its reader of `book.html` and its layout.
16. [`modules/twinDocs/test/run-gates.test.mjs`](Tools-Toolchain-Tests#run-gates-test) --- unit tests for the gate runner, `modules/twinDocs/scripts/run_gates.mjs`, with which CI runs every gate of this list and of `check.bat`: the gates read from the wrappers, the order they start in, and running them several at a time.
17. [`modules/twinDocs/scripts/check_regex_safety.mjs`](Tools-Toolchain-Tests#check-regex-safety) --- refuses a regex that can backtrack exponentially, written as a literal or built from constants.
18. [`modules/twinDocs/scripts/check_code_regions.mjs`](Tools-Toolchain-Tests#check-code-regions) --- verifies no pre-render rewrite alters the contents of a code fence or code span, that the rewrites over rendered HTML leave a raw `<pre>` or `<code>` alone, and that `lib/markdown.mjs` and `lib/frontmatter.mjs` pass their probes.
19. [`modules/twinDocs/scripts/check_page_baseline.mjs`](Tools-Toolchain-Tests#check-page-baseline) --- verifies the page-count drift guard still refuses a fall.
20. [`modules/twinDocs/scripts/check_book_coverage.mjs`](Tools-Toolchain-Tests#check-book-coverage) --- verifies the build still warns about a page `docs/_book.yml` does not mention.
21. [`modules/twinDocs/scripts/check_cli.mjs`](Tools-Toolchain-Tests#check-cli) --- verifies `lib/cli.mjs`, the command-line parser, and each tool's recorded command-line errors.
22. [`modules/twinDocs/scripts/check_axe_patch_equiv.mjs`](Tools-Toolchain-Tests#check-axe-patch-equiv) --- verifies the vendored axe source patch still produces identical colour values.
23. [`test/png.test.mjs`](Tools-Documentation#png-test) --- unit tests for the pictures of a bug reproducer: PNG decoding, comparing and the side-by-side image, the files behind `images` and `expect.imagesDiffer`, and the refusals of `bug_repro.mjs`.
24. [`test/compact-image.test.mjs`](Tools-Documentation#compact-image-test) --- unit tests for what an embedded image keeps: an editor's metadata goes, a notice of ownership and terms stays. The half that runs [`imagestrip`](Tools-IDE#imagestrip) is skipped unless its exe is named.
25. [`test/svgshot.test.mjs`](Tools-Documentation#svgshot-test) --- unit tests that an SVG screenshot is written on one line, that its underlines are placed as Chromium places them, that a background image is sized by its bytes, that a frame's page is placed inside its frame, that a web font is found and cut as the page uses it, that the page's own `<svg>` icons are found and kept apart, that a colour filter is baked into the colours it paints, and that a picture is drawn again from its bundle as the SVG tools need.
26. [`test/shot-review.test.mjs`](Tools-Documentation#shot-review-test) --- unit tests for the [screenshot review tool](Tools-IDE#shot-review): its session, what its pages show, its writes under `docs`, and its server, with a stand-in run in place of the screenshot tools and the commit in a scratch repository.
27. [`test/example-batches.test.mjs`](Tools-Documentation#example-batches-test) --- runs `check_examples.mjs`'s probes, which test how samples are batched and how a crashed batch is cut down, without an IDE.
28. [`test/ide-folders.test.mjs`](Tools-Documentation#ide-folders-test) --- unit tests for the temp folder and profile an IDE leaves behind, and that ending it removes them and no other folder, without an IDE.
29. [`test/broker.test.mjs`](Tools-Documentation#broker-test) --- tests [`tbbroker`](Tools-Compiler#tbbroker), which hands out private desktops, slots and ports, and its Node client. Skipped unless `TBBROKER_EXE` names a built broker.
30. [`test/addin-project.test.mjs`](Tools-Documentation#addin-project-test) --- unit tests for how the build packs the help add-in's project file: exactly the files git tracks in `add-in/`, never `Resources/HELP/`, the same bytes from any checkout.
31. [`test/twinbasic-plugin.test.mjs`](Tools-Documentation#twinbasic-plugin-test) --- unit tests for what the twinBASIC plug-in gives the renderer and the search: the callout labels, the `> [!ADDIN]` box, and which names the search ranks first.
32. [`test/indexer.test.mjs`](Tools-Documentation#indexer-test) --- unit tests for the package indexer: the VB6 preprocessing, the files of a package, the `api.json` built from them (sorted by code unit, nested types by their path, values and fields in declaration order, the same bytes from the same files) and the differ that compares two of them.
33. [`test/ide-js.test.mjs`](Tools-Documentation#ide-js-test) --- unit tests for [`ide_js.mjs`](Tools-Defects#ide-js), which reads, names and patches the IDE's minified `main.js`: the byte-exact round trip, how a name carries to another build, and a fix patched in as the smallest edit, on a few lines written in the test.
34. [`test/wisdom-merge.test.mjs`](Tools-Documentation#wisdom-merge-test) --- unit tests for the merge of [Wisdom](Wisdom), which grafts the drafts of an extract run into `staging.md`: two drafts of one run for the same page, section and thread are both kept.
35. [`test/listen.test.mjs`](Tools-Documentation#listen-test) --- unit tests for `listen`, through which the tools hear an IDE's protocol events, and a check that no listener goes around it.
36. [`test/webp.test.mjs`](Tools-Documentation#webp-test) --- unit tests for the reader and writer of lossless WebP that the screenshot tools' animations use: files written by libwebp are read, and what the module writes it reads back.
37. [`test/tb-automation.test.mjs`](Tools-Documentation#tb-automation-test) --- unit tests for the client of the IDE automation protocol: a compile's rows and counts in the forms the CDP code gives, the IDE's arguments, and the pipe client against a stand-in server.
38. [`scripts/check_package_tests.mjs`](Tools-Documentation#check-package-tests) --- verifies every NOTE and WARNING of a contributed package's section names the test cases behind it, and that each package test project is in order.
39. [`scripts/check_callout_evidence.mjs`](Tools-Documentation#check-callout-evidence) --- verifies every callout labelled with a twinBASIC build names what checks it, and that every marker names a reproducer, lane, sample, error data file or LLVM probe mode that exists.
40. [`scripts/check_errors.mjs`](Tools-Documentation#check-errors) --- verifies every page's Common Errors section is what the run-time error data under `errors/` writes, and that the data is in order.
41. [`scripts/check_symbol_index.mjs`](Tools-Documentation#check-symbol-index) --- verifies the symbol index still places each kind of symbol, and its drift guard still refuses a lost URL.
42. [`scripts/check_twin_parsers.mjs`](Tools-Documentation#check-twin-parsers) --- verifies the scanners of twinBASIC source and of the attribute reference still read the shapes each once misread.
43. [`scripts/check_attribute_sweep.mjs`](Tools-Documentation#check-attribute-sweep) --- verifies the logic of the attribute sweep: its site skeletons, how it reads a probe's diagnostics, how it batches probes, and how it compares the answers with `Attributes.md`.
44. [`scripts/check_impexp_parity.mjs`](Tools-Documentation#check-impexp-parity) --- verifies the editions of the impexp tool pass the same built-in tests, and exit, print and write the same for one sequence of commands. Without Python it reports itself skipped and passes, except in CI. It compares the twinBASIC edition too, when `IMPEXP_EXE` names its built exe.
45. [`scripts/check_engine_boundary.mjs`](Tools-Documentation#check-engine-boundary) --- verifies the table of the engine's boundary puts every file git tracks in exactly one class.

POSIX:

    node modules/twinDocs/scripts/run_gates.mjs --set test

Exit codes: **0** every step passed, **1** a step failed, **2** the steps could not run, as [`run_gates.mjs`](Tools-Toolchain-Tests#run-gates) gives them; each step's own code is in its entry.

**All but five cannot be affected by an edit confined to `docs/`**, which is why they are separate from `check.bat`. Run this one when the change touches `builder/`, `scripts/`, `lib/`, `book/`, `plugins/`, `eval/`, `wisdom/`, `indexer/` or `test/`, the help add-in's source in `add-in/`, a contributed package's section, a callout labelled with a twinBASIC build or its marker, a wrapper, or a workflow. Both CI workflows run every step unconditionally.

The five exceptions are [`check_code_regions.mjs`](Tools-Toolchain-Tests#check-code-regions), [`check_errors.mjs`](Tools-Documentation#check-errors), which compares the reference pages' Common Errors sections with their data, [`check_gate_lists.mjs`](Tools-Toolchain-Tests#check-gate-lists), which reads this page, [`check_package_tests.mjs`](Tools-Documentation#check-package-tests), which reads the callouts of the contributed packages' sections, and [`check_callout_evidence.mjs`](Tools-Documentation#check-callout-evidence), which reads every labelled callout and every marker.

`check_code_regions.mjs` has two halves. Its corpus sweep tokenises every markdown file under `docs/`, so a page that provokes a rewrite into altering a code region fails it. Its fixed probes run against their own sources whatever the tree holds, and cover the *mirror* fault, where a rewrite silently stops firing; the sweep cannot see that one. After adding a page with an unusual code construct, run `test.bat` and read the built page too.

A gate belongs in `test.bat` rather than `check.bat` if it would still mean something against an empty `docs/`. `check_axe_patch_equiv.mjs` needs a built page and Chromium only because its probe needs some document to run inside; it tests the axe patch.

### examples.bat
{: #examplesbat }

    examples.bat [flags]

One invocation of [`check_examples.mjs`](Tools-Samples#check-examples), with every flag passed straight through:

    node scripts/check_examples.mjs [flags]

Compiles the documentation's own twinBASIC code samples --- every ` ```tb ` fence marked `check_build` --- and reports the ones the compiler refuses, against the line in the page they came from. A sample also marked `check_run` is run, and what it prints is checked against the page. To mark a sample, and for what a pull request that changes one shows, see [Authoring Pages](Authoring#checking-that-a-sample-compiles).

**It is not one of the gates, and must not become one.** It is absent from `build.bat`, `check.bat`, `test.bat` and both CI workflows, because it needs a twinBASIC install (`npm install` alone must suffice to build the docs) and Windows with a private desktop and a CDP-reachable WebView2 (the CI box has neither). An IDE cold start also takes 6 to 8 seconds, against four for a whole site build. A person runs it, as with [`sweep_a11y.mjs`](Tools-Site-Checks#sweep-a11y).

Exit codes, those of [`check_examples.mjs`](Tools-Samples#check-examples): **0** clean, **1** a sample does not compile, does not run as its page says, or is in a batch that met its time limit, **2** the harness failed.

### package-tests.bat
{: #package-testsbat }

    package-tests.bat <Package> [<Package> ...] [flags]
    package-tests.bat --all-packages [flags]

One invocation of [`package_tests.mjs`](Tools-Samples#package-tests), with every argument passed straight through:

    node scripts/package_tests.mjs <Package> [<Package> ...] [flags]

Runs the contributed packages' test projects under `test/package-tests/`, which back the NOTEs and WARNINGs of each package's section with test cases, and says which cases no longer do what the package's `expect.json` records: fixed, so the page's callout goes, or changed, so a claim of the page is no longer true.

**It is not one of the gates**, for the reasons `examples.bat` is not, and is absent from `build.bat`, `check.bat`, `test.bat` and both CI workflows. The gate that ties each callout to its cases, [`check_package_tests.mjs`](Tools-Documentation#check-package-tests), needs no install and is in `test.bat`.

Exit codes, those of [`package_tests.mjs`](Tools-Samples#package-tests): **0** every case as documented, **1** a case fixed or changed, **2** the harness failed.

### addin-test.bat
{: #addin-testbat }

    addin-test.bat [flags]

One invocation of [`addin_test.mjs`](Tools-IDE#addin-test), with every flag passed straight through:

    node scripts/addin_test.mjs [--drover] [flags]

It adds `--drover` when Lanes is available: a usable checkout of the [PicoLanes](https://github.com/Sunderland-Ober-Consulting/PicoLanes) submodule in `modules/PicoLanes`, of this checkout or, in a git worktree, of the main one ([`drover_one.mjs --available`](Tools-Compiler#drover-one) says so).

Tests twinBASIC IDE add-ins by machine: it builds each add-in under test, loads it into an IDE, operates the IDE as a person would, and checks what the add-in did.

**It is not one of the gates**, for the reasons `examples.bat` is not, and is absent from `build.bat`, `check.bat`, `test.bat` and both CI workflows.

Exit codes, those of [`addin_test.mjs`](Tools-IDE#addin-test): **0** every lane passed and the registry is as it was found, **1** a lane failed, **2** the harness failed (an IDE older than BETA 1007 included), **3** the registry or a work folder was not put back, or the recent list or a remembered build target names a lane's folder.

### ide-test.bat
{: #ide-testbat }

    ide-test.bat [flags]

One invocation of [`ide_test.mjs`](Tools-IDE#ide-test), with every flag passed straight through:

    node scripts/ide_test.mjs [--drover] [flags]

It adds `--drover` when Lanes is available: a usable checkout of the [PicoLanes](https://github.com/Sunderland-Ober-Consulting/PicoLanes) submodule in `modules/PicoLanes`, of this checkout or, in a git worktree, of the main one ([`drover_one.mjs --available`](Tools-Compiler#drover-one) says so).

Tests the twinBASIC IDE itself by machine: it opens a project in an IDE, operates the IDE as a person would (the debugger, Export Project, the Packages dialog), and checks what the IDE did. It is [`addin-test.bat`](#addin-testbat)'s runner for scenarios that test the IDE rather than an add-in.

**It is not one of the gates**, for the reasons `examples.bat` is not, and is absent from `build.bat`, `check.bat`, `test.bat` and both CI workflows.

Exit codes, those of [`ide_test.mjs`](Tools-IDE#ide-test): **0** every lane passed and the registry is as it was found, **1** a lane failed, **2** the harness failed (an IDE older than BETA 1007 included), **3** the registry or a work folder was not put back, or the recent list or a remembered build target names a lane's folder.

### try-help-addin.bat
{: #try-help-addinbat }

    try-help-addin.bat [flags]

One invocation of [`try_help_addin.mjs`](Tools-IDE#try-help-addin), with every flag passed straight through:

    node scripts/try_help_addin.mjs [flags]

Opens an IDE on your desktop with the help add-in built and loaded, to try it by hand, and puts the registry back once the IDE is closed. **It is not one of the gates**: it needs a twinBASIC install and Windows.

Exit codes, those of [`try_help_addin.mjs`](Tools-IDE#try-help-addin): **0** the IDE was closed and the registry is as it was found, **1** the add-in did not build or the project does not compile, **2** the tool could not run, **3** the registry or the work folder was not put back.

## Configuration files

The build also reads these declarative files.

| File | Effect |
|---|---|
| `docs/_config.yml` | Site config. `tbdocs` reads `url`, `baseurl`, `title`, `logo`, `also_build_offline`, `also_build_pdf`, `offline_exclude`, `exclude` (which filters the source walk but is **not** the publish safety net --- see [`check_publish_policy.mjs`](Tools-Toolchain-Tests#check-publish-policy)), the footer / aux-link knobs, the GitHub edit-link knobs, and the footer's **Read Offline** link (`read_offline_link`). `theme` names [what draws the pages](Extending#writing-a-theme). Jekyll-only keys (`kramdown`, `highlighter`, the `defaults` block, the `compress_html` block) are ignored. |
| `docs/_book.yml` | The PDF book's chapter manifest. Entries are resolved to pages via the selector schema (`page` / `pages` / `nav_page` / `nav_pages` / `no_descent`) and control PDF outline behaviour via `landing_page:`, `landing_is_target:`, `no_outline_entry:`, `no_heading_shift:`, and `outline_closed:`. Its `left_out:` list names the pages not in the book, each with a `reason:`; the build warns about a page that is in neither. The file header documents the full schema. |
| `plugins/twinbasic/themes/Light.theme`, `Dark.theme` | twinBASIC IDE theme files, copied unchanged from the `themes` folder of a BETA install (BETA 1007). `plugins/twinbasic/ide-theme.mjs` reads them, and `builder/highlight-theme.mjs` makes of them the palette behind the renderer's scope-to-class mapping and the generated `tb-highlight.css`. Refresh them from the installer when the IDE adds palette entries. |
| `plugins/twinbasic/twinbasic.tmLanguage.json` | TextMate grammar for the twinBASIC language. Shiki uses it to tokenise every ` ```tb ` code block. |
