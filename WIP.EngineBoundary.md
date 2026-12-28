# twinDocs: the boundary

Every tracked file of the repository, by the layer it belongs to: phase 2 of
[WIP.Engine.md](WIP.Engine.md). Later phases move files and cut mixed ones apart;
this table says where each is going.

## The classes

| Class | What it is | Where it goes |
|---|---|---|
| **A** | the engine: builds and checks a site, and the tools for developing the engine; its core and its own plug-ins alike (see [The engine's own plug-ins](#the-engines-own-plug-ins)) | twinDocs |
| **B plug-in** | twinBASIC code or data that the build loads | a twinBASIC plug-in of twinDocs |
| **B tool** | a twinBASIC tool that checks or feeds the documentation, and its data; the build does not load it | stays with the twinBASIC documentation |
| **C** | operates the IDE, the compiler, VB6 or Office, or takes screenshots | tbLauncher and PicoLanes, on their schedule |
| **Site** | the twinBASIC documentation itself: its pages, pictures, config, notes, CI, and its own tools that are not twinBASIC-specific | stays |

**Mixed** marks an A file with B or Site parts. The note says which parts, and phases 3 to 6
take them out ([WIP.Engine.md](WIP.Engine.md#where-the-engine-is-tied-to-this-repository) says
which phase takes which). A row ending in `/` covers the folder; a `*` stands for any characters within a
name; a name with no `/` is in the folder of the path before it in the same cell. When several
rows match a file, the most specific row wins: a file's own path, then a pattern, then the
deepest folder.

**A B tool may depend on C**: `check_examples`, `package_tests`, `bug_repro` and their tests run
the compiler through the harness. When C leaves for tbLauncher, they move onto tblaunch with it.

**`scripts/check_engine_boundary.mjs` keeps the table true**, in `test.bat`: it fails on a
tracked file no row covers, a row that matches no file, two equally specific rows that give one
file different classes, and a class not in the table above. A new file gets its row in the
commit that adds it.

## The engine's own plug-ins

Class A is everything that ships with twinDocs: its core, and the plug-ins of its own that
[WIP.Engine.md](WIP.Engine.md#plug-ins-by-level) names. Phases 4 and 5 make the cut between them;
until then the plug-ins are these files:

| Plug-in | Its files now |
|---|---|
| the docs theme | `builder/template.mjs`, `builder/nav.mjs`, `builder/vendor/just-the-docs/`, `docs/_sass/`, `docs/assets/css/`, `docs/assets/js/`, `docs/assets/fonts/` |
| search | `builder/search.mjs`, `builder/search-index.mjs` |
| the PDF book | `builder/book.mjs`, `book-payload.mjs`, `book-typeset.mjs`, `pdf.mjs`, `book/`, `docs/book.html` |
| the offline tree | `builder/offline.mjs`, `offline-rewrite.mjs` |
| the offline archive | `builder/help-archive-step.mjs`, `lib/help-archive.mjs` |
| markdown copies and `llms.txt` | `builder/markdown-copy.mjs`, `llms-txt.mjs` |
| highlighting | `builder/highlight.mjs`, `highlight-theme.mjs` |
| diagrams and two-theme pictures | `builder/dot.mjs`, `dot-metrics.mjs`, `inline-diagram.mjs`, `theme-pictures.mjs`, `vendor-assets.mjs` |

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
| `.githooks/pre-commit` | A | runs the engine's lint gate; the scope it lints, `biome.jsonc`, is the site's |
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
| `builder/addin-index.mjs`, `builder/addin-project.mjs` | B plug-in | the help add-in's project; `addin-project.mjs` imports `scripts/impexp.mjs` |
| `builder/help-archive-step.mjs` | A | the offline archive, which `_config.yml`'s `offline_archive:` turns on; the docs' is the help add-in's, and the twinBASIC plug-in refuses one that holds a download (`refuseArchive`) |
| `builder/package-tests.mjs` | B plug-in | the contributed packages' published test projects; imports `scripts/impexp.mjs`. These two are the only imports from `builder/` into `scripts/`; within the engine's own folders, A modules also import B plug-ins (`lib/callout-labels.mjs`, `symbols.mjs`, the B tasks' handlers), which the mixed rows name |
| `builder/twinbasic.tmLanguage.json` | B plug-in | the tB grammar |
| `builder/themes/` | B plug-in | the IDE's own colour themes, from which the tB highlighting is drawn |
| `builder/highlight-theme.mjs` | A, mixed | turning a theme into CSS is the engine's; reading the IDE's `.theme` format, its symbols (`SCOPE_TO_SYMBOL`) and the stylesheet's "twinBASIC" header are the tB plug-in's. The folder is `_config.yml`'s `highlight.themes` since phase 3 |
| `builder/plugins.mjs` | A | loads the plug-ins `_config.yml`'s `plugins:` names and adds their tasks to the graph |
| `builder/tbdocs.mjs` | A, mixed | the `TASKS` graph holds the help archive's tasks; it assigns the package versions of callout labels (`lib/callout-labels.mjs`) |
| `builder/cpu-worker.mjs` | A, mixed | imports `symbols.mjs` for the render's headings; a plug-in's lane handlers come from its `lane` module |
| `builder/command-line.mjs` | A, mixed | `--no-help-archive`, `--update-symbol-baseline`, `--symbol-gaps` |
| `builder/counts.mjs` | A, mixed | `PACKAGE_ROOTS`, the package counts, the help add-in's download |
| `builder/template.mjs` | A, mixed | the docs theme's page template; the help add-in's `?pane=1` view and its theme, and the link to `tb-highlight.css` are the twinBASIC layer's |
| `builder/check-tree.mjs` | A, mixed | names `tB/symbols.json`, and excepts the add-in project and the package test projects |
| `builder/render.mjs` | A, mixed | the `addin` callout box, the `tb:` link form, the callout labels that name a twinBASIC build or a package version (`lib/callout-labels.mjs`), and the `hidden` and `probe` fence tokens of `check_examples`' markup |
| `builder/markdown-copy.mjs` | A, mixed | the `hidden` and `probe` fence tokens of `check_examples`' markup |
| `builder/nav.mjs` | A, mixed | the docs theme's nav; its rule that every page has a permalink rests on this site's layout and the help add-in |
| `builder/search.mjs` | A, mixed | joins the symbol index to the search entries |
| `builder/llms-txt.mjs` | A, mixed | links the symbol index |
| `builder/publish-policy.mjs` | A, mixed | knows the add-in project and `impexp.py` |
| `builder/gantt.mjs` | A, mixed | names the B tasks in its rows |

## lib/ and book/

| Path | Class | Notes |
|---|---|---|
| `lib/` | A | all but the three below: `cli`, `ci`, `frontmatter`, `markdown`, `markdown-files`, `repo-paths`, `sse`, `zip` and the README |
| `lib/callout-labels.mjs` | B plug-in | callouts labelled with a twinBASIC build or a package version; the build renders them (`render.mjs`, `tbdocs.mjs`), and the indexer and `check_callout_evidence.mjs` read them |
| `lib/help-archive.mjs` | A | the offline archive's zip writer and its check; its format is the help add-in's contract, and the add-in test lanes write an archive with it |
| `lib/package-tests.mjs` | B plug-in | shared by the build's package-tests task and `scripts/package_tests.mjs` |
| `book/` | A | the typesetter and its fonts. `book/typeset/volumes.mjs` imports `builder/book-typeset.mjs` and `builder/highlight-theme.mjs`, so `book/` and `builder/` depend on each other |
| `book/typeset/read.mjs`, `blocks.mjs`, `style.mjs` | A, mixed | read and set the help add-in's `ide-addin` box |

## docs/

| Path | Class | Notes |
|---|---|---|
| `docs/` | Site | every page and picture not named below |
| `docs/_config.yml`, `docs/_book.yml`, `docs/CNAME`, `docs/404.html`, `docs/favicon.png`, `docs/.gitignore` | Site | |
| `docs/book.html` | A | the page of layout `book-combined` that the book's assembler fills (`builder/book.mjs`); its body is a stale comment from the Jekyll build |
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
| `scripts/check_a11y.mjs`, `check_a11y_fingerprint.mjs`, `check_axe_patch_equiv.mjs`, `sweep_a11y.mjs` | A | the accessibility scan |
| `scripts/pick_a11y_sample.mjs` | A, mixed | its trait for the help add-in's box, `class="ide-addin"` |
| `scripts/check_links.mjs`, `crawl_check.mjs` | A | |
| `scripts/check_links_diff.mjs` | A, mixed | names `/twinBASIC-docs` and `https://docs.twinbasic.com` |
| `scripts/check_book_coverage.mjs`, `check_code_regions.mjs`, `check_dot_fit.mjs`, `check_page_baseline.mjs`, `check_regex_safety.mjs` | A | |
| `scripts/check_publish_policy.mjs` | A, mixed | probes the add-in project's exemption |
| `scripts/check_tree_fresh.mjs` | A, mixed | its inputs name `add-in/`, `scripts/impexp.mjs`, `scripts/lib/twin-api.mjs`, `twin-declarations.mjs`, `test/package-tests/` and `test/example-projects/`, and it ignores two paths under `add-in/Resources/` |
| `scripts/check_lint.mjs`, `check_cli.mjs`, `run_gates.mjs`, `compare_trees.mjs`, `build_speed.mjs`, `scripts/build-speed/`, `survey_tooling.mjs`, `drover_one.mjs` | A | the engine's development tools |
| `scripts/build-speed/parts.mjs` | A, mixed | times the recheck of the help add-in's `site.zip` |
| `scripts/check_engine_boundary.mjs` | A | keeps this table true |
| `scripts/check_gate_lists.mjs`, `check_ci_workflows.mjs` | A, mixed | read this repository's `Tools.md`, `README.md` and workflows |
| `scripts/convert_em_dash_separators.mjs` | A | |
| `scripts/build_dot_metrics.mjs`, `build_fonts.py`, `build_book_fonts.py` | A | the font and diagram generators |
| `scripts/impexp.mjs` | B plug-in | the build's B plug-ins import it to pack projects; also published to readers |
| `scripts/impexp.py`, `scripts/impexp/` | B tool | published to readers; tblaunch compiles `scripts/impexp/` |
| `scripts/check_examples.mjs`, `check_errors.mjs`, `errors.mjs`, `check_callout_evidence.mjs`, `recheck_callouts.mjs` | B tool | |
| `scripts/check_package_tests.mjs`, `package_tests.mjs`, `patch_twinproj.mjs` | B tool | |
| `scripts/check_symbol_index.mjs`, `check_twin_parsers.mjs`, `census_attributes.mjs`, `sweep_attributes.mjs`, `check_attribute_sweep.mjs`, `gen_attribute_probes.mjs`, `compare_sweeps.mjs` | B tool | |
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
| `scripts/lib/a11y-workers.mjs`, `browser.mjs`, `inter-page.mjs`, `regex-fold.mjs` | A | |
| `scripts/lib/axe-scan.mjs` | A, mixed | `SAMPLE_PAGES` and `FULL_NAV_PAGE` are this site's pages; the site should configure them |
| `scripts/lib/png.mjs`, `webp.mjs` | A | codecs with nothing twinBASIC in them; an engine test (`test/render.test.mjs`) uses them, as do the bug reproducers and the screenshots |
| `scripts/lib/gate-probes.mjs`, `gate-roster.mjs`, `gate-runner.mjs` | A | |
| `scripts/lib/gates.mjs` | A, mixed | the one list of every gate, of every class |
| `scripts/lib/cli-cases.mjs` | A, mixed | the recorded command-line cases of every tool, of every class |
| `scripts/lib/lanes.mjs`, `drover-one.mjs`, `record-lines.mjs` | A | the PicoLanes client, which C shares |
| `scripts/lib/attribute-probe-kit.mjs`, `attribute-sites.mjs`, `attribute-sweep.mjs`, `attributes-doc.mjs`, `census-scan.mjs` | B tool | |
| `scripts/lib/twin-api.mjs`, `twin-declarations.mjs`, `twinserv-cache.mjs`, `local-package.mjs`, `tb-fences.mjs` | B tool | |
| `scripts/lib/example-batches.mjs`, `example-run.mjs`, `errors-data.mjs`, `test-markers.mjs`, `recheck.mjs` | B tool | |
| `scripts/lib/package-test-cases.mjs`, `package-tests-drover.mjs`, `bug-repro-cli.mjs`, `repro-images.mjs` | B tool | |
| `scripts/lib/tb-*.mjs`, `tb_windows.py`, `harness-settings.mjs` | C | all but `tb-fences.mjs` |
| `scripts/lib/llvm-cache/` | C | vendored from tbLauncher |
| `scripts/lib/shot-*.mjs`, `compact-image.mjs`, `png-decode.mjs`, `file-holders.mjs` | C | the screenshots; tblaunch copies `png-decode.mjs`, a generic decoder, and three `shot-*` modules |
| `scripts/lib/lane-runner.mjs`, `lane-report.mjs` | C | the add-in and IDE test runner |
| `scripts/lib/vb6.mjs`, `vba.mjs`, `office.mjs`, `sample-host.mjs`, `res-file.mjs`, `win-fault.mjs` | C | VB6, Office and Windows' fault records |

## test/

| Path | Class | Notes |
|---|---|---|
| `test/README.md` | A, mixed | describes every test folder |
| `test/discover.test.mjs`, `search-index.test.mjs`, `strftime.test.mjs`, `typeset.test.mjs`, `run-gates.test.mjs`, `build-speed.test.mjs` | A | |
| `test/render.test.mjs` | A, mixed | imports `lib/callout-labels.mjs`, a B plug-in, for the callout labels |
| `test/search.test.mjs` | A, mixed | imports `eval/site_search.mjs`, the site's evaluation harness, and reads its source |
| `test/fixtures/check-src/`, `test/fixtures/typeset/` | A | |
| `test/addin-project.test.mjs` | B plug-in | |
| `test/indexer.test.mjs`, `example-batches.test.mjs`, `png.test.mjs` | B tool | |
| `test/example-projects/`, `test/package-tests/`, `test/repro-templates/`, `test/llvm/`, `test/services/`, `test/static-linking/` | B tool | |
| `test/broker.test.mjs`, `ide-folders.test.mjs`, `ide-js.test.mjs`, `listen.test.mjs`, `shot-review.test.mjs`, `svgshot.test.mjs`, `compact-image.test.mjs`, `webp.test.mjs`, `vba-host.test.mjs`, `tb-automation.test.mjs` | C | |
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
| `plugins/twinbasic/` | B plug-in | the twinBASIC plug-in, which `docs/_config.yml`'s `plugins:` names; the B plug-in modules of `builder/` and `lib/` move here in phase 4 |

### jobs

| Path | Class |
|---|---|
| `jobs/gates.job.json`, `one.job.json`, `one-wide.job.json`, `one-timing.job.json`, `book.job.json`, `axe-parallel-timing.job.json` | A |
| `jobs/package-tests.job.json`, `sweep-protocol.job.json` | B tool |
| `jobs/addin-test.job.json`, `ide-test.job.json`, `shots.job.json`, `shots-load.job.json`, `shots-timing.job.json` | C |
