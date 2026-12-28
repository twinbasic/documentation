# twinDocs: the boundary

Every tracked file of the repository, by the layer it belongs to: phase 2 of
[WIP.Engine.md](WIP.Engine.md). Later phases move files and cut mixed ones apart;
this table says where each is going.

## The classes

| Class | What it is | Where it goes |
|---|---|---|
| **A** | the engine: builds and checks a site, and the tools for developing the engine | twinDocs |
| **B plug-in** | twinBASIC code or data that the build loads | a twinBASIC plug-in of twinDocs |
| **B tool** | a twinBASIC tool that checks or feeds the documentation, and its data; the build does not load it | stays with the twinBASIC documentation |
| **C** | operates the IDE, the compiler, VB6 or Office, or takes screenshots | tbLauncher and PicoLanes, on their schedule |
| **Site** | the twinBASIC documentation itself: its pages, pictures, config, notes, CI, and its own tools that are not twinBASIC-specific | stays |

**Mixed** marks an A file with B or Site parts. The note says which parts, and phases 3 to 5
take them out. A row ending in `/` covers the folder; a `*` stands for any characters within a
name; a name with no `/` is in the folder of the path before it in the same cell. When several
rows match a file, the most specific row wins: a file's own path, then a pattern, then the
deepest folder.

**`scripts/check_engine_boundary.mjs` keeps the table true**, in `test.bat`: it fails on a
tracked file no row covers, a row that matches no file, two equally specific rows that give one
file different classes, and a class not in the table above. A new file gets its row in the
commit that adds it.

## Top level

| Path | Class | Notes |
|---|---|---|
| `README.md`, `REVIEW.md`, `LICENSE`, `CNAME` | Site | twinDocs takes a copy of the licence at extraction |
| `.gitignore`, `.gitattributes`, `.git-blame-ignore-revs`, `.gitmodules` | Site | |
| `biome.jsonc` | Site | the lint scope of the whole repository; twinDocs gets its own in phase 6 |
| `package.json`, `package-lock.json` | Site | twinDocs gets its own in phase 6 |
| `build.bat`, `serve.bat`, `check.bat`, `test.bat` | Site | the site's wrappers around the engine and its gates |
| `examples.bat`, `package-tests.bat` | B tool | |
| `addin-test.bat`, `ide-test.bat`, `try-help-addin.bat` | C | |
| `BUGS-TO-REPORT.md` | B tool | |
| `modules/PicoLanes` | external | a submodule; every consumer may take it |
| `upstream/` | B tool | the compiler's diagnostic codes |
| `.github/` | Site | `actions/run-gates` and `actions/cpu-max` are generic and may serve twinDocs' own CI |
| `.githooks/pre-commit` | A | runs the lint gate |
| `.githooks/reference-transaction` | C | guards `staging` for the screenshot ledger |

The job files under `jobs/` are of several classes: see [jobs](#jobs).

### The notes

| Path | Class |
|---|---|
| `WIP.md`, `WIP.Authoring.md`, `WIP.IDE.md`, `WIP.Wisdom.md` | Site |
| `WIP.Engine.md`, `WIP.EngineBoundary.md` | A |
| `WIP.Build.md` | A, mixed |
| `WIP.BuildSpeed.md`, `WIP.BookTypeset.md`, `WIP.Typography.md`, `WIP.Fonts.md`, `WIP.A11y.md`, `WIP.AxeCompat.md`, `WIP.Search.md`, `WIP.TextBrowsers.md` | A |
| `WIP.Indexer.md`, `WIP.Errors.md`, `WIP.ExamplesBuild.md`, `WIP.Contributed.md`, `WIP.PackageTests.md`, `WIP.BugHunt.md`, `WIP.SampleBugs.md`, `WIP.NewBeta.md`, `WIP.HelpAddin.md` | B tool |
| `WIP.*.md` of a package (the package API notes and the contributed packages' files) | B tool |
| `WIP.Harness.md`, `WIP.Broker.md`, `WIP.Screenshots.md`, `WIP.ShotReview.md` | C |

`WIP.Build.md` is the engine's, but its notes on rebuilding the twinBASIC programs, and the B and
C gates in its gate roster, stay with the twinBASIC documentation.

## builder/

| Path | Class | Notes |
|---|---|---|
| `builder/` | A | every module not named below; its `PLAN*.md`, `REVIEW*`, `FUTURE-WORK.md` and `README.md` too |
| `builder/vendor/just-the-docs/` | A | the docs theme |
| `builder/symbols.mjs`, `builder/symbol-baseline.mjs`, `builder/symbol-baseline.json`, `builder/package-api.json` | B plug-in | the symbol index |
| `builder/addin-index.mjs`, `builder/addin-project.mjs`, `builder/help-archive-step.mjs` | B plug-in | the help add-in's project and archive; `addin-project.mjs` imports `scripts/impexp.mjs` |
| `builder/package-tests.mjs` | B plug-in | the contributed packages' published test projects; imports `scripts/impexp.mjs`. These two imports are the only ones the engine makes outside its own folders |
| `builder/twinbasic.tmLanguage.json` | B plug-in | the tB grammar |
| `builder/themes/` | B plug-in | the IDE's own colour themes, from which the tB highlighting is drawn |
| `builder/highlight-theme.mjs` | A, mixed | turning a theme into CSS is the engine's; reading the IDE's `.theme` format is the tB plug-in's |
| `builder/highlight.mjs` | A, mixed | loads only the tB grammar |
| `builder/tbdocs.mjs` | A, mixed | the `TASKS` graph holds the B tasks: symbol index, add-in project, help archive, package tests |
| `builder/cpu-worker.mjs` | A, mixed | loads the B tasks' worker handlers |
| `builder/command-line.mjs` | A, mixed | `--no-help-archive`, `--update-symbol-baseline`, `--symbol-gaps` |
| `builder/counts.mjs` | A, mixed | `PACKAGE_ROOTS`, the package counts, the help add-in's download |
| `builder/template.mjs` | A, mixed | the VBA-Docs footer |
| `builder/book.mjs` | A, mixed | the book's title and introduction text |
| `builder/check.mjs` | A, mixed | forbids `https://docs.twinbasic.com` literally |
| `builder/check-tree.mjs` | A, mixed | names `tB/symbols.json` |
| `builder/render.mjs` | A, mixed | the `addin` callout box and the `tb:` link form |
| `builder/search.mjs` | A, mixed | joins the symbol index to the search entries |
| `builder/llms-txt.mjs` | A, mixed | links the symbol index |
| `builder/publish-policy.mjs` | A, mixed | knows the add-in project and `impexp.py` |
| `builder/gantt.mjs` | A, mixed | names the B tasks in its rows |

## lib/ and book/

| Path | Class | Notes |
|---|---|---|
| `lib/` | A | `cli`, `ci`, `frontmatter`, `markdown`, `markdown-files`, `repo-paths`, `sse`, `zip` and the README |
| `lib/callout-labels.mjs` | B tool | callouts labelled with a twinBASIC build |
| `lib/help-archive.mjs` | B plug-in | the help add-in's archive |
| `lib/package-tests.mjs` | B plug-in | shared by the build's package-tests task and `scripts/package_tests.mjs` |
| `book/` | A | the typesetter and its fonts |

## docs/

| Path | Class | Notes |
|---|---|---|
| `docs/` | Site | every page and picture not named below |
| `docs/_config.yml`, `docs/_book.yml`, `docs/CNAME`, `docs/404.html`, `docs/favicon.png`, `docs/.gitignore` | Site | |
| `docs/book.html` | A | the book's entry page |
| `docs/_sass/` | A, mixed | the docs theme; `.ide-addin` in `admonitions.scss`, the `tb-` names and `.video-link` in `custom.scss` are the site's |
| `docs/assets/css/`, `docs/assets/js/`, `docs/assets/fonts/` | A | the docs theme |
| `docs/assets/images/dot/`, `docs/assets/images/gantt.svg` | A | the engine's own diagrams and its build chart |
| `docs/assets/thumbnails/` | Site | video poster frames |
| `docs/Documentation/` | Site | `index.md`, `Authoring.md`, `Building.md`, `Permanent-Links.md`, `Wisdom.md`, and `Images/` |
| `docs/Documentation/Builder.md`, `Pipeline-Stages.md`, `Extending.md`, `PDF-Generation.md`, `Book-Configuration.md`, `BuildInfo.md`, `Tools-Build.md`, `Tools-Site-Checks.md`, `Tools-Toolchain-Tests.md` | A | the engine's public documentation |
| `docs/Documentation/Contributed-Packages.md`, `Tools-Compiler.md`, `Tools-Defects.md`, `Tools-Samples.md` | B tool | |
| `docs/Documentation/Tools-IDE.md` | C | |
| `docs/Documentation/Tools.md` | A, mixed | the gate lists hold A, B and C gates |

## scripts/

| Path | Class | Notes |
|---|---|---|
| `scripts/check_a11y.mjs`, `check_a11y_fingerprint.mjs`, `check_axe_patch_equiv.mjs`, `pick_a11y_sample.mjs`, `sweep_a11y.mjs` | A | the accessibility scan |
| `scripts/check_links.mjs`, `check_links_diff.mjs`, `crawl_check.mjs` | A | |
| `scripts/check_book_coverage.mjs`, `check_code_regions.mjs`, `check_dot_fit.mjs`, `check_page_baseline.mjs`, `check_publish_policy.mjs`, `check_regex_safety.mjs`, `check_tree_fresh.mjs` | A | |
| `scripts/check_lint.mjs`, `check_cli.mjs`, `run_gates.mjs`, `compare_trees.mjs`, `build_speed.mjs`, `scripts/build-speed/`, `survey_tooling.mjs`, `drover_one.mjs` | A | the engine's development tools |
| `scripts/check_engine_boundary.mjs` | A | keeps this table true |
| `scripts/check_gate_lists.mjs`, `check_ci_workflows.mjs` | A, mixed | read this repository's `Tools.md`, `README.md` and workflows |
| `scripts/convert_em_dash_separators.mjs` | A | |
| `scripts/build_dot_metrics.mjs`, `build_fonts.py`, `build_book_fonts.py` | A | the font and diagram generators |
| `scripts/impexp.mjs`, `scripts/impexp.py`, `scripts/impexp/` | B tool | published to readers; tblaunch compiles `scripts/impexp/`; the build's B plug-ins import `impexp.mjs` |
| `scripts/check_examples.mjs`, `check_errors.mjs`, `errors.mjs`, `check_callout_evidence.mjs`, `recheck_callouts.mjs` | B tool | |
| `scripts/check_package_tests.mjs`, `package_tests.mjs`, `patch_twinproj.mjs` | B tool | |
| `scripts/check_symbol_index.mjs`, `check_twin_parsers.mjs`, `census_attributes.mjs`, `sweep_attributes.mjs`, `check_attribute_sweep.mjs`, `gen_attribute_probes.mjs` | B tool | |
| `scripts/check_impexp_parity.mjs`, `bug_repro.mjs`, `probe_build_twice.mjs` | B tool | |
| `scripts/skia_pictures.mjs`, `scripts/skia-pictures/` | B tool | draws the tbSkiaPackage section's pictures with the package |
| `scripts/imagestrip/` | B tool | a twinBASIC program for the twinBASIC developers |
| `scripts/tbbuild.mjs`, `tbrun.mjs`, `tbbroker.mjs`, `scripts/broker/` | C | the broker goes to PicoLanes |
| `scripts/ide_js.mjs`, `scripts/ide-js/`, `ide_test.mjs`, `addin_test.mjs`, `try_help_addin.mjs`, `probe_theme_semicolon.mjs`, `check_tb_registry.mjs` | C | |
| `scripts/shoot_docs.mjs`, `shot_ab.mjs`, `shot_ledger.mjs`, `shot_prune_decisions.mjs`, `shot_review.mjs`, `shot_rule_eval.mjs`, `check_shot_sizes.mjs`, `scripts/svgshot/`, `subset_font.py` | C | the screenshots |
| `scripts/vb6run.mjs`, `vba_host_test.mjs` | C | VB6 and Office |
| `scripts/.gitignore` | Site | ignores Python's `__pycache__/` |

### scripts/lib/

| Path | Class | Notes |
|---|---|---|
| `scripts/lib/a11y-workers.mjs`, `axe-scan.mjs`, `browser.mjs`, `inter-page.mjs`, `regex-fold.mjs` | A | |
| `scripts/lib/gate-probes.mjs`, `gate-roster.mjs`, `gate-runner.mjs` | A | |
| `scripts/lib/gates.mjs` | A, mixed | the one list of every gate, of every class |
| `scripts/lib/cli-cases.mjs` | A, mixed | the recorded command-line cases of every tool, of every class |
| `scripts/lib/lanes.mjs`, `drover-one.mjs`, `record-lines.mjs` | A | the PicoLanes client, which C shares |
| `scripts/lib/attribute-probe-kit.mjs`, `attribute-sites.mjs`, `attribute-sweep.mjs`, `attributes-doc.mjs`, `census-scan.mjs` | B tool | |
| `scripts/lib/twin-api.mjs`, `twin-declarations.mjs`, `twinserv-cache.mjs`, `local-package.mjs`, `tb-fences.mjs` | B tool | |
| `scripts/lib/example-batches.mjs`, `example-run.mjs`, `errors-data.mjs`, `test-markers.mjs`, `recheck.mjs` | B tool | |
| `scripts/lib/package-test-cases.mjs`, `package-tests-drover.mjs`, `bug-repro-cli.mjs`, `repro-images.mjs`, `png.mjs` | B tool | |
| `scripts/lib/tb-*.mjs`, `tb_windows.py`, `harness-settings.mjs` | C | all but `tb-fences.mjs` |
| `scripts/lib/llvm-cache/` | C | vendored from tbLauncher |
| `scripts/lib/shot-*.mjs`, `compact-image.mjs`, `png-decode.mjs`, `webp.mjs`, `file-holders.mjs` | C | the screenshots; tblaunch copies `png-decode.mjs` and three `shot-*` modules |
| `scripts/lib/lane-runner.mjs`, `lane-report.mjs` | C | the add-in and IDE test runner |
| `scripts/lib/vb6.mjs`, `vba.mjs`, `office.mjs`, `sample-host.mjs`, `res-file.mjs`, `win-fault.mjs` | C | VB6, Office and Windows' fault records |

## test/

| Path | Class | Notes |
|---|---|---|
| `test/README.md` | A, mixed | describes every test folder |
| `test/discover.test.mjs`, `render.test.mjs`, `search.test.mjs`, `search-index.test.mjs`, `strftime.test.mjs`, `typeset.test.mjs`, `run-gates.test.mjs`, `build-speed.test.mjs` | A | |
| `test/fixtures/check-src/`, `test/fixtures/typeset/` | A | |
| `test/addin-project.test.mjs` | B plug-in | |
| `test/indexer.test.mjs`, `example-batches.test.mjs`, `png.test.mjs` | B tool | |
| `test/example-projects/`, `test/package-tests/`, `test/repro-templates/`, `test/llvm/`, `test/services/`, `test/static-linking/` | B tool | |
| `test/broker.test.mjs`, `ide-folders.test.mjs`, `ide-js.test.mjs`, `listen.test.mjs`, `shot-review.test.mjs`, `svgshot.test.mjs`, `compact-image.test.mjs`, `webp.test.mjs`, `vba-host.test.mjs` | C | |
| `test/addin/`, `test/ide/`, `test/shots/`, `test/vba-host/`, `test/fixtures/webp/`, `test/harness.json`, `test/harness.md` | C | |
| `test/wisdom-merge.test.mjs` | Site | |

## The other folders

| Path | Class | Notes |
|---|---|---|
| `perf/` | A | the engine's lab notebook (decision 1 of `builder/PLAN-TOOLING-REVIEW.md`) |
| `eval/` | Site | the use-case evaluation of this documentation |
| `wisdom/` | Site | the Discord harvester |
| `indexer/` | B tool | |
| `errors/` | B tool | the run-time error data |
| `bugs/` | B tool | the reproducers |
| `add-in/` | B plug-in | the help add-in's sources, which the build packs |

### jobs

| Path | Class |
|---|---|
| `jobs/gates.job.json`, `one.job.json`, `one-wide.job.json`, `one-timing.job.json`, `book.job.json`, `axe-parallel-timing.job.json` | A |
| `jobs/package-tests.job.json` | B tool |
| `jobs/addin-test.job.json`, `ide-test.job.json`, `shots.job.json`, `shots-load.job.json`, `shots-timing.job.json` | C |
