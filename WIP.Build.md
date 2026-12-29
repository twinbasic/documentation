# twinBASIC Documentation --- The Build Pipeline and Its Gates

Why the pipeline and each gate are built the way they are: what each one checks,
the failure it guards against, and the rule that follows. It keeps the roster,
under [The gate roster](#the-gate-roster); [WIP.md](WIP.md) keeps the wrapper
commands and the rules every session follows, under [The gates, and where their
internals are](WIP.md#the-gates-and-where-their-internals-are).

**Read this before adding a gate, changing one, or adding any rewrite over
markdown source or rendered HTML.** Each gate here guards a failure that every
other gate passes. The recurring shape is a check that quietly stops checking,
which reports exactly what a healthy tree reports.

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

The roster, by wrapper ([Tools and Scripts](docs/Documentation/Tools.md) owns the lists;
[WIP.md](WIP.md#the-gates-and-where-their-internals-are) says what that means for a page):

| wrapper | gate | asks |
|---|---|---|
| `build.bat` | link + integrity check | broken intra-site links, missing pages, malformed `redirect_from`, duplicate ids, remote `<img src>`, sitemap / search-index gaps, canonical mismatches; it runs on the worker lanes that produced the HTML |
| `build.bat` | publish allowlist | refuses any file that may not ship, and aborts the build rather than flipping an exit code |
| `build.bat` | page-count baseline | a rise rewrites `docs/_page-baseline.json` and says so; a fall fails the build. Only a build into `docs/_site` writes it |
| `build.bat` | symbol-index URLs | every URL `tB/symbols.json` has published is still in it; a lost one (most often a reworded member heading) fails the build |
| `build.bat` | nav integrity | every nav-visible `parent:` resolves to exactly one page |
| `build.bat` | Gantt sections | every task handed to the build's Gantt chart has a section and a place in the chart |
| `check.bat` | `check_tree_fresh` | the tree is not older than the sources that produced it |
| `check.bat` | `check_dot_fit` | every diagram label sits inside the box Graphviz drew for it |
| `check.bat` | `pick_a11y_sample --check`, `check_a11y` | see [WIP.A11y.md](WIP.A11y.md) |
| `check.bat` | `check_shot_sizes` | every page that shows a screenshot of `test/shots/manifest.json` declares the size its pixels and scale give ([WIP.ShotReview.md](WIP.ShotReview.md#one-way-to-take-pictures), rule 4) |
| `test.bat` | `check_code_regions` | no source or HTML rewrite alters a code region, and a rewrite still fires on prose beside a fence (the mirror fault) |
| `test.bat` | `check_regex_safety` | no regex in the tree can backtrack exponentially |
| `test.bat` | `check_package_tests` | every NOTE and WARNING of a contributed section with a test project names its cases, every case is named and well formed, `expect.json` is for the documented version, `RunAll.twin` is current; `PENDING` only shrinks |
| `test.bat` | `check_callout_evidence` | every callout labelled `BETA <n>` names what checks it, every marker's item exists, and `scripts/lib/recheck.mjs` relabels as it should |
| `test.bat` | `check_symbol_index` | the symbol index still places each kind of symbol, from fixtures |
| `test.bat` | `check_twin_parsers` | the three scanners of twinBASIC source agree on the shared modifiers, and hold for the shapes each is known to misread |
| `test.bat` | `check_attribute_sweep` | the attribute sweep's skeletons, its reading of diagnostics and its isolating runner behave, against fixtures and a scripted fake IDE |
| `test.bat` | `check_cli` | every tool parses its command line strictly, refuses an unknown flag or an empty value, prints its recorded errors, and has a `--help` that ends in one `Exit codes:` block |
| `test.bat` | `check_ci_workflows` | both CI workflows run every wrapper gate, with the same arguments and order, build with `build.bat`'s flags, and set the test reporter for their build job |
| `test.bat` | `check_lint` | Biome finds nothing in the tooling, warnings included, and the formatter would change no file |
| `test.bat` | `modules/twinDocs/test/search.test.mjs` | the search entries, the page's tokenizer and query code, and the index all behave as the build's (a `node --test` line is a gate, named by its path) |
| `test.bat` | `modules/twinDocs/test/search-index.test.mjs` | the search index built on several threads is, byte for byte, the one `lunr()` builds on one |
| `test.bat` | `modules/twinDocs/test/render.test.mjs` | `builder/render.mjs`'s markdown-it plugins, and the links of a page's markdown copy, on inputs no page holds |
| `test.bat` | `test/twinbasic-plugin.test.mjs` | the twinBASIC plug-in's callout labels, `[!ADDIN]` box and search names, on inputs no page holds |
| `test.bat` | `modules/twinDocs/test/plugins.test.mjs` | `builder/plugins.mjs`'s loading and refusals of plug-ins, where their tasks go in the graph, and their lane handlers' ids: the build loads one plug-in, which is in order |
| `test.bat` | `modules/twinDocs/test/theme.test.mjs` | `builder/theme.mjs`'s loading and refusals of themes, a site's own file and partial in place of the theme's, and the bare theme's page: the build uses the docs theme |
| `test.bat` | `modules/twinDocs/test/source-watch.test.mjs` | `builder/source-watch.mjs` reports every edit `serve` must rebuild for, one made while an output tree is written included, and nothing of that tree: one recursive watch on `docs/` overflowed on Windows with the rebuild's own writes, and lost the edit |
| `test.bat` | `modules/twinDocs/test/serve.test.mjs` | what `serve` sends: `404.html` for a miss, and a reload script that a page's own Content-Security-Policy allows |
| `test.bat` | `modules/twinDocs/test/strftime.test.mjs` | `builder/strftime.mjs`'s `formatDate`, which no build calls |
| `test.bat` | `test/compact-image.test.mjs` | what an embedded image keeps (`scripts/lib/compact-image.mjs`), and, with `IMAGESTRIP_EXE` set, that `scripts/imagestrip/` does the same |
| `test.bat` | `test/svgshot.test.mjs` | the SVG screenshot converter, its bundles and font cuts, and the shared screenshot modules (`shot-change`, `shot-settle`, `shot-queue`, `shot-stage`, `shot-policy`, `shot-manifest`, `shot-revision`), and that those usable outside Node import nothing that needs it |
| `test.bat` | `test/shot-review.test.mjs` | the screenshot review tool (`scripts/shot_review.mjs`): its session, pages, runs, writes under docs and commit. Needs git |
| `test.bat` | `test/example-batches.test.mjs` | `check_examples.mjs`'s probes: batching, crash isolation, the canaries, the fence classifier and `check_run`, with no IDE |
| `test.bat` | `test/ide-folders.test.mjs` | `shutdownIde` and `shutdownIdeAsync` remove the IDE's temp folder and profile once it is gone, and no other folder |
| `test.bat` | `test/broker.test.mjs` | `tbbroker` and its client (`scripts/lib/tb-broker.mjs`); skipped unless `TBBROKER_EXE` names a built broker |
| `test.bat` | `test/addin-project.test.mjs` | `plugins/twinbasic/addin-project.mjs` packs exactly the files git tracks in `add-in/`, the same bytes from a CRLF and an LF checkout. Needs git |
| `test.bat` | `test/indexer.test.mjs` | the package indexer (`indexer/lib/`) changes a snapshot only when the API changes |
| `test.bat` | `test/ide-js.test.mjs` | `scripts/ide_js.mjs` and `scripts/ide-js/lib.mjs` on a few lines of minified JavaScript, and that the tool writes only under `%TEMP%` |
| `test.bat` | `modules/twinDocs/test/discover.test.mjs` | the source tree's inventory (`builder/discover.mjs`, `discover-read.mjs`) is the same in any number of pieces, with a picture pair that has a `bundle_extra` file |
| `test.bat` | `modules/twinDocs/test/build-speed.test.mjs` | `modules/twinDocs/scripts/build_speed.mjs` reads from a Gantt chart the times `builder/gantt.mjs` drew, and totals a CPU profile by function |
| `test.bat` | `test/wisdom-merge.test.mjs` | `wisdom/extract/merger.mjs` keeps every draft of a run: those that share a page, section and threads are joined in one section, and a later run replaces it |
| `test.bat` | `test/listen.test.mjs` | `listen` (`scripts/lib/tb-cdp.mjs`) asks for each event once and gives it up with its last listener; no file compares a protocol event's name outside it, since on a connection that delivers only what was asked for, as the IDE automation protocol's is to, such a listener hears nothing |
| `test.bat` | `test/webp.test.mjs` | `scripts/lib/webp.mjs` reads the lossless WebP files libwebp wrote (`test/fixtures/webp`) and reads back what it writes, a still picture and an animation's frames |
| `test.bat` | `modules/twinDocs/test/run-gates.test.mjs` | the gate runner reads the wrappers' gates and starts them in its order, refuses a name in its lists that no wrapper runs, runs no more at once than asked, hands each gate's output over whole when it ends, and reports a failure and the timeout |
| `test.bat` | `test/tb-automation.test.mjs` | the protocol client's compile answer has the CDP code's row and count forms, which the sweep sorts by; its arguments' template is filled; the pipe client matches answers by id, keeps events for whoever waits, and ends a wait when the pipe closes |
| `test.bat` | `modules/twinDocs/test/typeset.test.mjs` | the book's typesetter (`book/typeset/`, which the build runs on its lanes): the font reader shapes text on the committed static fonts as it should, values are PDF syntax, the PDF writer's file is found whole by its own cross-reference table, is the same bytes from the same input, and holds what pdf-lib reads back, the reader of `book.html` gives each construct of the book and refuses, with its place, what it has no rule for, and the layout sets lines no wider than asked, places rows on pages by their spaces and their keeps, gives each block its rows, and sets a small book whole with its links and bookmarks |
| `test.bat` | `check_impexp_parity` | the Node and Python editions of `impexp` (and, with `IMPEXP_EXE`, the twinBASIC one) behave alike |
| `test.bat` | `check_publish_policy`, `check_gate_lists`, `check_page_baseline`, `check_book_coverage`, `check_axe_patch_equiv` | the gates on the gates |
| `test.bat` | `check_engine_boundary` | `WIP.EngineBoundary.md` puts every tracked file in exactly one class ([WIP.Engine.md](WIP.Engine.md), phase 2) |

What each gate checks in full is in its entry on its `Tools-<Group>.md` page. Which
wrapper a new gate goes in, and how CI runs them: [What belongs in test.bat rather than
check.bat](#what-belongs-in-testbat-rather-than-checkbat).

The nav integrity check ([builder/nav.mjs](modules/twinDocs/builder/nav.mjs)) runs during COMPUTE and aborts the build on two failure modes, both otherwise silent: **ambiguity** (several pages have the title `parent:` names, and `grand_parent:` does not disambiguate: the page would appear under every match) and **orphan** (no page has that title: the page would vanish from the sidebar).

## The pipeline

**Before adding a fan-out to the task graph, read [why a dep count of zero does not mean the submits have run](modules/twinDocs/builder/PLAN-sab-pull-scheduler.md#a-dep-count-of-zero-does-not-mean-the-submits-have-run).** A worker posts its result and *then* decrements its successors' dependency counts, so a barrier's count can reach zero while results are still queued and the `submit()` calls that merge them into build state have not run.

A dynamic barrier must list every chunk task in its `expected`, even when its own `execute()` ignores the inputs: that list is all the scheduler checks before it lets the barrier proceed. Without it some builds drop pages from `search-data.json` (the index is built by flattening a `new Array(N)`, and `flat()` skips holes without a word). Every skip on the chunk-merge path therefore refuses to continue when a piece is missing ([where the completeness checks are](modules/twinDocs/builder/PLAN-sab-pull-scheduler.md#where-the-completeness-checks-are)): there, "the piece is missing" is a bug, not a case to handle.

**A sort key on this path must be total.** Pages arrive piece by piece ([The source tree is read on the lanes](#the-source-tree-is-read-on-the-lanes)), not in the listing's order, and `pages.sort(byName)` is stable on the *basename* (Jekyll's key): over a hundred folder-style classes are all `index.md`, so a tie would keep the order of arrival and make `search-data.json` differ between two builds of one commit. `byName` breaks ties on `srcRel`. Two builds of a commit are byte-identical except for `BuildInfo.html` and `gantt.svg`, which record timings.

**`modules/twinDocs/scripts/compare_trees.mjs` relies on that.** It builds a commit and the working tree from two git worktrees and compares all three trees byte for byte, replacing those two regions and the PDF title page's build line. Run it after any change to `builder/` that should leave the output alone; a change meant to alter the output shows the intended differences and nothing else. Build the working tree from a checkout, never in place: under `core.autocrlf` a rewritten file holds LF where a fresh checkout writes CRLF, so every file copied verbatim would differ.

### No task starts a thread

**The lanes are the build's only threads** (owner, 2026-11-17: "That's what the lanes
are for, and we lose important diagnostics that way too"). A task whose work can run in
parallel splits it into pieces and adds each to the graph as a lane task, with `fanOut`
(`builder/fan-out.mjs`) from the `submit()` of the main-thread task that plans them. The
search index (`indexAdd:i`, `indexVectors:i`) and the help archive (`archiveDeflate:i`,
`archiveLateDeflate:i`) are the models; `render:i` and `flush:i` are the same idea, wired
by `dispatch.submit`.

So a task never:

- starts a worker thread (`node:worker_threads`), a cluster or a process for its work;
- puts CPU work on Node's thread pool: the functions of `node:zlib` whose name does not
  end in `Sync` run there, as do the asynchronous key-derivation functions of
  `node:crypto`. File reads and writes may use the pool: that is I/O.

**Why.** A thread a task starts is one the scheduler cannot place and the Gantt chart
does not show: it competes with idle lanes, and one bar hides all its work.

**The gate is `check_lint.mjs`**, through `noRestrictedImports` in `biome.jsonc`, the engine's
(`modules/twinDocs/biome.jsonc`) and the root's, which Biome reads in one run:
`builder/` and `plugins/` may not import `worker_threads`, `cluster` or `child_process`, and they
and `lib/` may import from `node:zlib` only the `Sync` functions, `crc32` and
`constants`, by name (a default import would hide which function is called). The files
that may are named there, each with its reason. The rule reads imports, so it cannot see
a function of another module that does the same; a new dependency that starts threads is
a review matter. `fanOut`'s own rules are in its header. **The book's typesetter runs on
the lanes** (the book's `bake`, `piece` and `join` pieces, [WIP.BookTypeset.md](WIP.BookTypeset.md#in-the-build)),
so `biome.jsonc` holds `book/typeset/` to the same rules, and to the one against importing
from `scripts/`.

### The source tree is read on the lanes

`discover` is three steps (`builder/discover.mjs`): `discoverList` on the main thread,
`discoverRead:i` pieces on the lanes (`builder/discover-read.mjs`, files opened
synchronously), and `discover` joining them. `discover()` is the same code in one piece,
for the tools. The split is for CI and `--serve` rebuilds; a one-off build on Windows gains
nothing. What to keep when changing it:

- **A lane boots in two stages** (`builder/cpu-worker.mjs`): the first loads the scheduler
  and what `discoverRead` needs, and the second (`loadRest`: renderer, search index,
  archive) runs before the lane's first task that is not a `discoverRead`. **A module
  `discover-read.mjs` imports is paid for by every lane before the first piece**: keep it
  to the YAML parser and `paths.mjs`. The glob library stays in `discover.mjs`.
- **The other early lane tasks wait for `discoverList`** (`scssPlan`'s pieces, `dot`,
  `packTests`, `warmInit`), or the first lanes up would take them and load the second
  stage while the pieces wait for a lane. The pieces have the highest priority.
- **Two pieces below eight CPUs, four from eight on** (`discoverPieces`; owner,
  2026-11-18): on four CPUs more pieces queue `dot` and `packTests` behind the reads,
  and `dispatch` waits for `dot`.
- **The reads are synchronous**: asynchronous calls from every lane queue on libuv's one
  pool of four threads.

### The pages' text does not go through the main thread's JSON

Packing every page's text into the render chunks' payloads as JSON cost the main thread 50
to 60 ms between `dispatch` and the lanes' first look at a chunk. So each `discoverRead:i`
lane writes its pages' `rawContent` as UTF-8 into one SharedArrayBuffer (`packPageText`,
`discover-read.mjs`); `discover` broadcasts the buffers and keeps where each page's text
is (`state.pageTextAt`); a chunk's payload is `{ pages, texts }`, and `render:i` reads the
text back (`pageText`). What to keep:

- **The main thread still has every page's `rawContent`**: only the chunks' payloads lost it.
- **Nothing may change a page's `rawContent` after `discoverRead`**: the render lanes would
  not see the change. A page with no place in `state.pageTextAt` keeps its text in the
  payload, so a page added later still renders.

### git is started by the main thread and awaited where it is needed

On Windows a `git` process takes 0.15 to 1.0 s to start (2.3 s while the lanes boot), and a lane
that awaits a process does no other work. The build asks `git` two things, `log -1 --format="%h %cs"`
and `ls-files`, each in a main-thread task that starts the process and returns: `buildInfo` keeps the
promise in `state.buildInfoPending` and `bookPayload` awaits it (only the book's title page states
what it returns, so `dispatch` does not wait for it); `addinFiles` keeps `state.addinListing`
(`listAddinFiles`) and `addinProject` awaits it. What to keep:

- **A main-thread task must not await the process itself**: the main thread finishes a
  task before it claims the next, so the await belongs in the task that needs the
  answer, which runs late.
- **Both wait for `dispatch`**, so that the processes start after the main thread's work
  for the first render.
- **A build that writes no PDF starts no `buildInfo` process** (`--serve`, `--no-pdf`,
  `--dry-run`).
- **The chart draws each process as a bar of its own**, `git log` and `git ls-files` in the
  Seeds band, and the timing line has `git:log=` and `git:ls-files=` (owner, 2026-11-18):
  the two tasks are over at once and say nothing of how long `git` took (`chartProcess`,
  `builder/tbdocs.mjs`).
- `compare_trees` replaces the title page's build line, so check the commit there by
  reading `_site-pdf/book.html`, from a build given `--book-html`, after a change to
  `build-info.mjs`.

### What markdownInit is made of

Every render waits for `markdownInit`. Its costly parts, `checkPlaceholders` and
`deriveCounts`, scan page source that needs a block parse, and they run before the engine has
compiled the parser. What to keep:

- **`findCountRefs` cuts into code spans only the lines that hold a placeholder** (a placeholder
  cannot span lines; a line of a fence is skipped): `maskCode` over the whole of the longest
  pages was the cost.
- **`maskCode` finds line ends and backticks with a regular expression and `indexOf`**
  (`lib/markdown.mjs`: `splitLines`, `splitCodeSpans`), not one character at a time.
- **The package tests' folders are listed once**, and kept in `state.site.packageTestRels`.

Open: the cold block parses (of `Reference/Attributes.md` and `Reference/Enumerations.md` in
`deriveCounts`, and of the pages with a placeholder in `checkPlaceholders`) could go to a
lane, but that needs the site's parser there, the lane's second boot stage, which a one-off
build's lanes on Windows are still loading when `markdownInit` runs.

### A hung build times out and says where it hung

Readers get this at [When a build stops instead of
failing](docs/Documentation/Building.md), with a `--stall-timeout` row in
`Tools.md`'s flag table and an entry in `Builder.md`'s failure-mode list. Keep
those in step with any change here.

**A task that a worker claims and never finishes wedges the whole graph in
silence**: its successors' dep counts never drop, and nothing in the SAB protocol can
notice. `Scheduler` fails the build when no task completes for `--stall-timeout`
seconds (default **120**, `0` disables; generous, since worker cold boot is the longest
single task, ~1.6 s, and a loaded CI box may be an order of magnitude slower), after printing
the outstanding tasks in three groups:

- **Claimed by a worker that never returned** --- the cause. For a `render:i` or
  `flush:i` chunk it also prints the chunk's source pages, via an optional `describe()` on
  the task def that nothing else reads: the fault is nearly always one page's content.
- **Runnable, but nothing picked it up** --- including the `F_PIN_TO_PRED` case: a pinned
  `flush:i` can only run on the lane its `render:i` ran on, and when that lane is the wedged
  one the task is runnable and unrunnable at once.
- **Blocked on a predecessor** --- the consequence, with the missing input names.

Two details: `Worker.terminate()` kills a thread spinning inside a regex, so the abort
ends the process. Under `--serve` the pool outlives a rebuild, so a wedged worker would
poison every later build: the stall error carries a `stalled` flag and `serve.mjs`
replaces the whole pool (the SAB records the lane a task *completed* on, not the one that
claimed it, so one lane cannot be singled out).

[builder/PLAN-checks.md](modules/twinDocs/builder/PLAN-checks.md) designs folding `check.bat`'s
gates into the task graph. The link checker runs there already, inside `flush`
([The link check runs inside the build](#what-belongs-in-testbat-rather-than-checkbat)).
The `pick_a11y_sample.mjs --check` census and the axe scan's orchestration are not
yet designed.

## Tooling policy

### Tooling is JavaScript, and the three remaining `.py` files each have a reason

**A tool that rewrites a file must preserve its line endings byte-exactly.** Python's
`Path.read_text` / `write_text` round-trip applies universal-newline translation, rewriting
any LF file it touches to CRLF on Windows; some of the tree's markdown files are LF.

These `.py` files stay, each for a reason:

- **`scripts/impexp.py`** is a published download (`_config.yml`'s `bundle_extra`, beside
  `impexp.mjs`), offered on [Import/Export Tool](docs/Features/Packages/Import-export%20tool.md)
  as the Python edition. Porting it would delete a deliberate offering.
- **`modules/twinDocs/scripts/build_fonts.py`**: the JavaScript build of HarfBuzz produces wrong CFF2 metrics (a
  build-configuration defect in harfbuzzjs); evidence and the blocked port in
  [WIP.Fonts.md](WIP.Fonts.md).
- **`scripts/subset_font.py`** cuts each font an SVG screenshot embeds down to the characters it
  draws (`shoot_docs --svg`, [WIP.Screenshots.md](WIP.Screenshots.md)), with fontTools, as
  `build_fonts.py` does, not harfbuzzjs (owner: "don't mess with harfbuzz"). It loads a font
  without recalculating glyph bounds (the IDE's icon font stores loose glyph boxes, and
  recalculating moved icons a pixel), and keeps the hinting (owner's decision) and the font's
  timestamp, so a picture's SVG is the same bytes from one run to the next.
- **`modules/twinDocs/scripts/build_book_fonts.py`** makes the static fonts under `book/fonts/` from the
  committed webfonts, for the book's typesetter ([WIP.BookTypeset.md](WIP.BookTypeset.md)):
  it pins the weight axis and converts Source Serif 4's CFF2 outlines to TrueType ones, with fontTools
  as `build_fonts.py` does, and for its reason. Like it, it writes committed files and no
  build runs it.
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
SVG screenshots (`scripts/svgshot/snapshot-svg.mjs`, [Pictures as SVG](#pictures-as-svg))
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

`lib/` --- modules that every other tooling folder may import, and that import none of them.
`builder/` may not import `scripts/`, so code that both need lives here;
[lib/README.md](modules/twinDocs/lib/README.md) states the rule, and `biome.jsonc` refuses an import that
breaks either one. **The engine imports none of the site's code**: `biome.jsonc` holds
`builder/`, `book/typeset/` and `lib/` to no import from `scripts/`, `plugins/`, `eval/`,
`wisdom/`, `indexer/`, `test/` or `perf/`, and the engine's `scripts/` and `test/` to none from the site's folders. `plugins/` may not import `scripts/` either, with one
exception by name, `scripts/impexp.mjs`, a
published standalone tool that must stay one dependency-free file, which the twinBASIC plug-in packs the
help add-in's project file with (see [The help add-in's
project file](#the-help-add-ins-project-file)).

`wisdom/` and `indexer/` are Node-only tools outside the build ([WIP.Wisdom.md](WIP.Wisdom.md),
[WIP.Indexer.md](WIP.Indexer.md)); both are under the lint, format and regex-safety gates,
and `indexer/`'s committed snapshots are data, not scripts.

`eval/` --- use-case evaluation of the developer documentation ([eval/README.md](eval/README.md)).
**It asks whether the docs *work*, which is orthogonal to whether they are accurate**: most
findings involve sentences that are individually true. Mine this file for cases: much of it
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

## The gates, and the machinery they guard

### What belongs in test.bat rather than check.bat

**The split is by what a gate interrogates, not by what it happens to open.** `check_axe_patch_equiv.mjs` loads a built page only because its probe needs some document to run inside; what it tests is the axe source patch. A new gate belongs in `test.bat` if it would still mean something with no documentation in the tree.

`check_publish_policy.mjs` and `check_axe_patch_equiv.mjs` are in `test.bat`, whatever a note under `builder/PLAN-*.md` says.

**Both CI workflows run every one of these scripts, unconditionally** --- CI never invokes the `.bat` files. They run through the gate runner, `modules/twinDocs/scripts/run_gates.mjs`, the one step of the composite action `.github/actions/run-gates/action.yml` that both workflows call ([below](#the-gate-runner)); adding a gate is in [WIP.md](WIP.md#the-gates-and-where-their-internals-are). So the split changes what a *local* content edit has to pay for and nothing about what reaches `staging`.

### The gate runner

`modules/twinDocs/scripts/run_gates.mjs` runs the gates several at a time, and prints each gate's output whole when it ends (owner, 2026-12-24: the gates "take quite a long time on CI, because they run serially"). Run one after another on CI they took 264 s on 2026-12-24, of which `check_a11y` was 98 s; that one gate is the floor of any parallel run. `test.bat` runs it too (owner, 2026-12-25), and so does `check.bat`.

- **`twindocs.site.mjs` is the list** (owner, 2026-12-25: a JS module; 2026-12-29: the site's), in two sets, the engine's own gates taken in from `modules/twinDocs/scripts/lib/gates.mjs`, `test` and `check`, each gate the command line after `node` with the reason for it above it, as the wrappers' `@rem` lines were. `test.bat` runs `run_gates.mjs --set test`, `check.bat` `--set check`, and CI both sets, the default; `setGates` in `modules/twinDocs/scripts/lib/gate-roster.mjs` reads them. `check_gate_lists.mjs` checks that each wrapper runs its own set and no gate beside it. `check_ci_workflows.mjs` reads a step that runs the tool as the gates of the sets its `--set` names (`runnerSets`), and the runner's `--only` and `--except` (`runnerFilter`, `filterGates`), **the only options that choose gates**: one more would need the workflow check to read it too. A step with `--only` still runs `check_tree_fresh.mjs` first, a repeat that the check does not count.
- **CI runs the axe scan in a step of its own** (owner, 2026-12-25: run with the other gates, "the CPU is oversubscribed and this may rob some performance"): `run_gates.mjs --except check_a11y.mjs`, then `--only check_a11y.mjs` with `if: !cancelled()`, in `.github/actions/run-gates/action.yml`. `check_a11y` is the last gate of the check set, `ENGINE_GATES.scan`, so that the two steps together keep the wrappers' order, which the workflow check requires. **A trial, not a finding**: compare the scan's time in a CI run against its time in the single step, and put it back with `git revert` if it does not help.
- **`check_tree_fresh.mjs` runs first, and if it fails nothing else starts** (`PRECONDITIONS`). It runs on CI too, where it passes, since the tree is built in the same job; so no wrapper gate is left out of CI any more.
- **The longest gates start first** (`FIRST`: `check_a11y`, `check_cli`; then the site's `gates.longest`: `ide-folders.test`): a long gate started last makes the run as long as it. The summary names the longest gates of each run, so the list can be kept in step; a name that is no gate is refused (exit 2), so a stale one cannot stay unnoticed.
- **Every gate runs to its end, whatever fails**, so one run reports every failure. A gate still running at `--timeout` (900 s) is ended with every process it started (a process group on Linux, `taskkill /T` on Windows) and fails.
- **On CI it runs on every logical CPU** (owner, 2026-12-25), each gate that passed a folded group of the log and one that failed an error annotation.
- **On a dev machine it runs under Drover when the Lanes clone is usable** (owner, 2026-12-25: "use Drover if available on a dev (non-CI) machine"), as `jobs/gates.job.json`. The process started by hand stands in for the run and relays it; the process Drover starts speaks Droverish, each gate a unit with `check_tree_fresh.mjs` in its `after`, through the clone's `node/drover.mjs` with `slots`, and a last unit (`"after": "all"`) prints the summary. Each unit logs its whole output in one piece when its gate ends, so a gate's lines reach the terminal together. Warden decides how many gates run beside every other job, starts the longest chain first from its history, and keeps each gate's times. Without the clone, or with `--no-drover`, the runner runs the gates on lanes of its own, as on CI. **Measured, 2026-12-25, with the machine's twelve lanes shared with another project's job: 42 gates in 164 s of wall time, 412 s one after another.** On the same machine, run on 16 lanes of its own beside that load, the same gates took 146 s of wall time and 607 s of gate time: gates that take under a second alone took 40 s to 60 s, since several of them fan out over every CPU themselves.
- **A gate runs beside any other**, so it writes only under a `mkdtemp` folder of its own and listens on port 0; every gate did when the runner was written. One that cannot is a gate the runner would need to run alone, which it has no way to say yet.

### A gate on CI prints what failed, and one summary line

A CI log is read when a step fails, and then for the failure alone. A line for each probe that passed, each page that scanned clean or each timing of the build buries it: a pull request's run on 2026-12-24 printed 10,676 lines, nearly all of them passes. **With `CI` set, a gate prints its failures and its summary line, and nothing that says what passed** (owner, 2026-12-24). Locally the same command prints all of it, so the command lines `check_ci_workflows.mjs` compares stay the wrappers'. `inCi()` in `lib/ci.mjs` decides it, and a tool that prints less on CI asks it rather than reading `process.env.CI` itself:

- `modules/twinDocs/scripts/lib/gate-probes.mjs`'s `report()`, which the probe gates share, prints the probes that failed and the summary, which still counts every probe.
- `check_a11y.mjs` prints its violations and its summary line, which counts the incomplete checks; the pages that passed, the incomplete checks themselves and what each state exposed are left out.
- The build leaves out its timings (`scheduler.summary()` and `gantt-inject`), which are the Build Info page's Gantt chart, and the findings of a tree that cannot fail it, the book's `OUT OF BOOK` list: that tree's count line stays (`formatReport`'s `quiet`).
- `node --test` writes TAP when its output is not a terminal. Each workflow's build job sets `NODE_OPTIONS: --test-reporter=dot` in its `env:`, so the tests write a dot for each test and, at the end, each failure with its error; the `node --test` lines stay test.bat's. `check_ci_workflows.mjs` requires it of both (`workflows.allowed.requiredJobEnv` in `twindocs.site.mjs`). **It cannot be set by a step through `$GITHUB_ENV`**: GitHub refuses `NODE_OPTIONS` there, logs an error, and passes the step, which is how the first attempt went out on a green run.

A gate that already prints only a few lines is left as it is. A new gate that prints a line for each thing that passed does it through `createProbes`, or asks `inCi()`.

**The link and integrity check runs inside the build.** `build.bat` passes `--check-audit-index`, which implies `--check`. The check walks the HTML on the worker lanes that produced it, from memory at `flush()`, so the two trees are never written out only to be read back. It also audits the tree index the build derives from its own records against what landed on disk ([below](#the-link-checks-two-front-ends-and-the-gate-that-catches-divergence)). It catches the failures listed in the roster, and (via a forbidden-prefix rule on the offline tree) any extracted link that still points at the live docs site after the offlinify rewrite. A clean `build.bat && check.bat` is the bar for "ready to commit".

A failing check never aborts the build: a broken link still produces a site you want on disk to inspect. It sets the exit code to 1 instead, whether the check found link failures, integrity failures or both. It keeps 2 for a build that could not do its job: a refused command line, a stall or a crash. `check_links.mjs` uses the same scheme.

The remote-asset rule fails the run on any `<img src>` resolving off-box (`http://`, `https://`, or protocol-relative `//host`). In the build it is unconditional --- `checkRemoteAssets: true` on both trees in `builder/check.mjs`'s `TREES` --- and *not* reachable by a flag: `tbdocs` rejects `--check-remote-assets` as an unknown argument. That name belongs to the standalone `modules/twinDocs/scripts/check_links.mjs`, where it is opt-in. The PDF pass over `book.html` is informational; enforcement comes from the `_site/` pass, of which every page in the book is a member. The check is scoped to `<img>` only; `<iframe>` is untouched.

### The link check's two front ends, and the gate that catches divergence

[modules/twinDocs/scripts/check_links.mjs](modules/twinDocs/scripts/check_links.mjs) is the tool for a tree the build did not produce --- a release zip, a bisect, someone else's artifact. Both front ends run the check in [builder/check.mjs](modules/twinDocs/builder/check.mjs), over the pure core in [builder/link-check.mjs](modules/twinDocs/builder/link-check.mjs); [builder/check-tree.mjs](modules/twinDocs/builder/check-tree.mjs) is the build's alone.

The two read the tree differently --- the build from memory, through an index of what it wrote and in chunks across its workers --- and **a checker that silently checks less reports a clean pass.** [modules/twinDocs/scripts/check_links_diff.mjs](modules/twinDocs/scripts/check_links_diff.mjs) is the gate against that, and plays the same role on this side that `check_a11y_fingerprint.mjs` plays on the axe side. Run it whenever `link-check.mjs`, `check.mjs` or `check_links.mjs` changes:

```sh
node modules/twinDocs/scripts/check_links_diff.mjs --a script --b fused
```

It diffs the two front ends' findings category by category across the real invocations (`_site/` with sitemap + search + canonical, `_site-offline/` with the forbidden-prefix rule, `book.html` with the same rule, a `--baseurl` tree). It is deliberately *not* in `check.bat`; CI runs only its fixture cases (`fixture` in the shared gates action, `fixture-built` and `fixture-built-offline` against a `fused` side in `checks.yml` alone). Two further modes matter:

- `--self-test` diffs the script against a deliberately corrupted side and fails unless the difference is reported. Everything else the harness prints reduces to "the two sides agreed", which is also what a harness comparing nothing says.
- `tbdocs --src docs --check-audit-index` diffs the tree index the build derives from its own records against what landed on disk. The findings comparison structurally cannot see a *spurious* index entry, which masks a real break (a *missing* one turns a working link into a loud reported break).

The harness carries synthetic cases for the same reason: the real site is clean, so every real case compares empty against empty. `fixture` is a hand-written tree; `fixture-built` and `fixture-built-offline` are trees the build produces from `modules/twinDocs/test/fixtures/check-src`, the only way the fused side is held to a fault. Each provokes faults of known kinds and asserts the count, so a fixture that stops provoking one fails loudly.

### The publish allowlist

**`discover()` files every non-page it finds under `docs/` as a static file, and
`write.mjs` copies it verbatim, so the source tree's shape *is* the site's shape.**
`_config.yml`'s `exclude:` alone is a denylist, which can only refuse what someone named in
advance: a scratch `.md` with no frontmatter, a `.bak`, a `.twin`, a `secrets.json`, a
`deploy.pem` or a `build.log` planted in `docs/` would each be published on a green build
(the deploy workflow uploads `docs/_site/` wholesale, and the manual-dispatch path zips
`docs/_site-offline/` onto a release; neither looks at what it carries).

[builder/publish-policy.mjs](modules/twinDocs/builder/publish-policy.mjs) inverts the rule --- name what may
ship, refuse the rest --- and is enforced at two points, both **unconditional**, because a
build run with `--no-check` is exactly when nothing else is watching:

- **Source**, in the `discover` task, over the static-file inventory. Names the file on disk.
- **Tree**, in the `dispatch` task, over each tree's derived inventory (`deriveTreeRels`):
  what the source sweep cannot see, the redirect stubs, vendored theme assets and generated
  auxiliaries (`sitemap.xml`, `search-data.json`).

Unlike the link check, **a finding here aborts the build**: a tree with a private key in it
is one `upload-pages-artifact` away from being published.

- **`SOURCE_EXTENSIONS` and `BUILD_EXTENSIONS` are separate sets, and must stay
  separate.** The build emits `.xml` and `.json`; a contributor has no business dropping
  either into `docs/`. Folding the two together would pass every other assertion in the
  self-test, so the self-test asserts the disjointness directly.
- **`.md` is deliberately absent from both.** A markdown file that reaches the check is one
  `discover` found no frontmatter block in (a UTF-8 BOM and malformed YAML are handled
  upstream), so it would be served as raw markdown: no block at all, or something before the
  opening `---`, a blank line included. Keep the message naming that and not the BOM.
- **`bundle_extra` is exempt by *path*, not by extension**, with both ends spelled out in
  `_config.yml`; the same extension anywhere else still fails, or one entry would bless a
  whole type.
- **The files a plug-in's tasks write (`onlineFiles`, `builder/plugins.mjs`), `addin_project`'s
  among them, are exempt by path too, and on the tree surface only**: `publishPolicyFor` puts
  them in a set of its own, `generated`, which only `unpublishableTreePaths`
  reads. A `.twinproj` found in `docs/`, even at that path, is refused at source, since the
  build writes the file and a copy in the source tree could only be a stale one.

**A clean build says only that nothing in `docs/` is currently refused, which is also what an
allowlist widened until it refuses nothing says.**
[modules/twinDocs/scripts/check_publish_policy.mjs](modules/twinDocs/scripts/check_publish_policy.mjs) asserts the other side
against named probes (a `.bak`, a `.pem`, a `.docx`, a frontmatter-less `.md`, a `Thumbs.db`
refused) plus the reverse (a `.png`, a `.PNG`, a `.woff2`, `CNAME` must still publish, or a
policy that refuses everything would also report a clean sweep), and the three `addin_project`
cases. **Adding a new asset type is a one-line edit to `publish-policy.mjs`**, paid once by the
person who knows they are adding it.

### Never rewrite markdown source without knowing what is code

**[lib/markdown.mjs](modules/twinDocs/lib/markdown.mjs) is the one answer to what is code in a
markdown source** (`blockRegions`, `maskCode`, `splitCodeSpans`, `splitOnMarker`,
`mapLines`). A tool that decides for itself what is code disagrees with the renderer
somewhere (a backtick fence whose info string holds a backtick, a fence a definition list
makes), so every tool that rewrites or scans page source asks this module, with the site's
parser when the site's syntax matters. A new one joins them (`git grep lib/markdown.mjs`
lists the importers); it does not write a private fence regex.
[lib/frontmatter.mjs](modules/twinDocs/lib/frontmatter.mjs) plays the same part for where a page's
frontmatter ends.

`render.mjs` applies several kramdown-parity rewrites to **raw markdown**, before
markdown-it has parsed anything. A rewrite at that layer cannot tell prose from
code, and this site's subject matter *is* code, so an unguarded rewrite corrupts
code samples. What each does unguarded:

| rewrite | damage without a guard |
|---|---|
| `rewriteAdmonitions` body strip | eats the indentation of code inside an admonition, leaving `If`/`ElseIf`/`Else` bodies flush left --- wrong control flow, in a language reference. The same greedy strip also merges paragraphs inside admonition *prose* |
| `encodeSpacesInMediaUrls` | turns `Items[1](a, b)` into `Items[1](a,%20b)` |
| `rewriteTripleAsteriskEmphasis` | turns `' *** banner ***` into `' **_ banner _**` |
| `rewriteListItemSetextHeadings` | **deletes** a YAML sample's closing `---` and promotes the line above it to a heading |
| a Liquid-tag strip | removes `{% raw %}` inside fences, so no page could show the tag; no rewrite does this, and a probe in `check_code_regions.mjs` keeps it so |

**The same class exists on rendered HTML.** `book.mjs`'s chapter transforms rewrite `id="`,
`href="#` and `src="/` across a whole body. An inline code span is emitted through
`escapeMarkup`, which escapes only `&`, `<` and `>`, so quotes survive and all three
patterns match inside a sample (`<style id="jtd-nav-activation">` would read
`<style id="ch-...-jtd-nav-activation">` in the PDF). Highlighted *blocks* escape this only
by accident, because the highlighter splits attributes across `<span>` boundaries. **Do not
rely on that accident.**

A new rewrite must use one of these mechanisms:

- **Source rewrites** go inside `applyPreRenderRewrites` in
  [builder/render.mjs](modules/twinDocs/builder/render.mjs), between `maskCode` and its `restore`
  (`rewriteTripleAsteriskEmphasis`, `encodeSpacesInMediaUrls`,
  `rewriteListItemSetextHeadings`, `absorbTrailingHtmlComments`). `maskCode` masks every fence
  the site's parser finds --- inside a blockquote, admonition or list item, or one the
  definition-list plugin makes after `: ` --- plus every inline code span outside a fence.
  `applyPreRenderRewrites` takes the site's markdown-it instance and throws without one,
  because a bare parser would mask differently from the build.
- **Rendered-HTML rewrites** use `replaceOutsideCode` from
  [builder/code-guard.mjs](modules/twinDocs/builder/code-guard.mjs), or compose their pattern from its
  `CODE_OR_PRE`, a leading alternative that consumes `<code>` and `<pre>` atomically, as
  `offline-rewrite.mjs`'s `HTML_COMBINED_RE`, `book.mjs`'s `IMG_SRC_RE_BOOK` and
  `counts.mjs`'s `SURVIVING_PLACEHOLDER_RE` do. The three that rewrite every page,
  `normaliseVoidTags` and `padEmptyCells` (`applyPostRenderRewrites`) and `template.mjs`'s
  `injectAnchorHeadings`, go through `replaceOutsideCode` too: a `<pre>` or `<code>` written
  as raw HTML reaches them as written, and whitespace inside one is content.
- **Token rules**: an `md.core` rule that rewrites only `text` tokens, as
  `kramdown-dashes`, `kramdown-ellipsis` and `kramdown-possessive` do, never sees code,
  because markdown-it gives code spans, fences and indented blocks token types of their own.

**One gap is deliberate:** the chain calls `maskCode` without `indented: true`, so it does not
mask **indented** (4-space) code blocks, and never masks HTML blocks. `check_code_regions.mjs`
*does* compare indented blocks, so a rewrite that damages one is reported --- and must be
fixed at the rewrite, not by widening the mask. Code inside a raw HTML block is invisible to
the gate (one `html_block` token).

`rewriteAdmonitions` deliberately runs **outside** the mask: it finds an admonition's lines by
their `>` markers and strips them, and a masked fence inside an admonition takes its markers
with it into the stash. It asks `blockRegions`, with the same parser, which lines are code. It
also has the twinBASIC plug-in read the label (`calloutLabel` in `plugins/twinbasic/render.mjs`,
over `plugins/twinbasic/callout-labels.mjs`) and throws on one that does not parse, so a typo in a label
cannot vanish. A package version in a label is checked against the section's `indexed_from`,
which the plug-in's `pageData` stamps on each page on the main thread before the render chunks go
out. The code-region gate's parser has no plug-in, so a label there is drawn as written.

### Whitespace inside inline code is content

A documented value can be a padded string ([Partition](docs/Reference/Default/VBA/Interaction/Partition.md)
returns fixed-width, space-padded range strings, and `Debug.Print` with commas emits print-zone
padding that *is* the behaviour a page shows). A pipeline that collapses whitespace inside
inline `<code>` states a wrong return value. Matching Jekyll's compressor is not a reason to do it.

**The padding has to be in the page's source, and be the measured value**: check it by running
the page's own sample through `tbrun` (a positive number carries a leading space where its
sign would be, and a trailing space; a print zone is thirteen spaces wide).

**An inline code span cannot carry a leading or trailing space naively.** CommonMark strips one
space from each end of a code span whose content is not all spaces, so `` ` 1 … 3 ` `` renders as
`1 … 3`. Double the outer spaces to defeat it, and verify in the built HTML rather than by eye.

**Two behaviours, and neither works alone:**

- `compress.mjs` treats inline `<code>` as a preserved region as well as `<pre>`
  (`CODE_BLOCK_RE`).
- the docs theme's `docs.scss` gives inline code `white-space: pre-wrap` (not `pre`, so a
  long snippet still wraps), because a browser collapses runs inside inline code by default.

**Making `<code>` a split boundary has one trap.** The collapse function trims each segment's
ends, which beside an inline `<code>` welds the code to the word next to it (`a <code>x</code> b`
would come out as `ax b`). Trimming is conditional on which element bounds the segment, so
`<pre>` boundaries still trim.

### Source dashes in alt text

markdown-it's own `replacements` rule does not descend into an image token's children, but
`kramdownDashesPlugin` ([builder/render.mjs](modules/twinDocs/builder/render.mjs), registered after it) walks
with `walkTokens`, which recurses, so image alt gets the dash conversion too.

> **Verify through `builder/`, never a bare markdown-it.** A plain `markdown-it` with
> `typographer: true` leaves `--` in alt text untouched, so a test against the npm
> dependency tells you nothing about this site.

### HTML comments never reach the output

`stripHtmlCommentsPlugin` (a core rule in `builder/render.mjs`, owner's request) drops every
`<!-- ... -->` the markdown holds from all three trees: the SHOT markers, the
`<!-- test: ... -->` region markers and notes. It edits `html_block` and `html_inline` tokens
only, so a comment shown in a fence or a code span is untouched. It is registered after
`tightLooseListPlugin` and must stay there, because that rule sees a comment block as a block
of its own when it decides a list item's tightness. **Nothing downstream reads a comment from
rendered HTML** (`check_package_tests.mjs` and `package-test-cases.mjs` read the markdown
source); the comments the build needs are written by the templates and stay (the
`Begin/End Jekyll SEO tag` pair, which `offline-rewrite.mjs` finds the block by, and the two
icon licences in `template.mjs`). A rule that needs a marker in a page's output uses an element
or an attribute, never a comment.

The pages' markdown copies (`builder/markdown-copy.mjs`) keep the rule: `withoutComments` takes
every comment out of the source with code masked, so a comment a sample shows stays and a
maintainer's note does not reach `<page>.md`.

### Markdown copies and llms.txt

Each page's source is published beside its HTML in the online tree as `<page>.md` (`index.md` for
a URL ending in `/`), named by `<link rel="alternate" type="text/markdown">` directly after the
page's `<meta charset>`, and `/llms.txt` lists them by the nav tree's top level. Both are for
agents. The copies are on the site rather than on `raw.githubusercontent.com` (owner) because the
sources' links are written against the page's URL, not the file's: `[Option](../../Core/Option)` on
`Reference/Default/VBA/Strings/InStr.md` 404s from the raw file.

**A copy's link to a page goes to that page's copy** (owner), root-absolute with the baseurl and
the link's fragment, so an agent following links stays in markdown. Which page is the HTML's
answer, never the copy's own: `resolveTarget` (render.mjs) for a `tb:` shortcut and a path from
the source file's folder, and for a link the HTML keeps as written, the URL API against the
page's permalink, then `pageAtSitePath` (a page's URL, its `redirect_from:` alias, or `/`).
A link to a file is the HTML's URL; a pure fragment stays. A destination with white space in it
is not looked for, since no page has one; `encodeSpacesInMediaUrls` would be the model if one
appears.

The copies cost about 13 MB in the online tree and nothing in the offline tree or the help
archive: an offline page's `<link>` goes to the website's copy, by the general rule for a file
only the website holds (`computeWebsiteUrl`), which the offline check excuses
(`isWebsiteOnlyLink`); the recheck of the page the Gantt chart is injected into builds the same
exemption (`websiteOnlyExemption` in `tbdocs.mjs`).

`llms.txt`'s note for a page is the first sentence of its introduction (`pageSummary`,
`seo.mjs`), which is also the page's `<meta name="description">`. A page whose introduction has
no summary sentence gets a link with no note; the fix is the sentence the authoring rules ask
for under the H1, not a rule here. `llms.txt` also names `tB/symbols.json` and `nav.html`.

The copies and `llms.txt` are made by `builder/markdown-copy.mjs` and `builder/llms-txt.mjs`. A
copy is the page's source with what reads differently on the page changed, outside code: the
front matter, the HTML comments, the fences marked `hidden` or `probe` (one rule for the render
and the copy, `isHiddenFence`), the `{{tbdocs:...}}` placeholders and the links. **A new syntax
that the render turns into something else** (a placeholder, a link scheme like `tb:`) **is
handled in the copy too, through the same function** (`resolveTarget`,
`expandDownloadPlaceholders`, `substituteCounts`), or the copy publishes it as written.
`check_code_regions.mjs` holds the copy to the source's code. `llms_txt.optional` in
`docs/_config.yml` names top-level pages by title, so renaming one fails the build until it is
edited.

### The nav: a part on each page, the whole in one file

**A page holds only its part of the nav tree, in both trees** (owner): the top level and its
own branch. Online, the whole tree is `/nav.html`, a page of its own that `writeAux` writes,
which `builder/themes/docs/assets/js/nav-tree.js` grafts in once the page has loaded; offline it is
`assets/js/nav.js`. **Never put the whole tree back into the online pages**: it was 223 KB of
`InStr.html`'s 247 KB, all before `<main>`, and agents' fetch tools ignore
`<link rel="alternate">`, convert the HTML and cut it at a budget, so they saw the nav and not
the page. A page of its own online, rather than a `nav.js` as offline, is the owner's choice:

- **A reader without JavaScript keeps the whole tree**, one link away (the "Contents" link after
  each page's nav opens `nav.html`, every branch shown). It is also a list of every page for an
  agent, which `llms.txt` names.
- **Nothing blocks the page.** `nav-tree.js` is deferred and fetches `nav.html` when the browser
  is idle, or when an entry is expanded first. The part each page holds is exactly what shows
  when it opens, so the graft adds only hidden branches and nothing moves. It appends to the
  page's own nodes rather than swapping the list, which would undo what just-the-docs did at
  load (the current page's mark, `activateNav`, and the scroll, `scrollNav`).
- **A stale `nav.html` is never grafted in the wrong place.** The two trees are walked side by
  side and the walk stops where an entry's title differs; the page also asks for its own build's
  file, `nav.html?v=<hash of the tree>` (`navTreeVersion`).
- **An `<iframe>` was ruled out:** the frame cannot know the page it is in, so it could not mark
  the current page or open its branch.

`withOnlineNav` runs after the offline page is derived from the templated HTML, which still holds
the whole tree, so `withPartialNav` and the offline tree are unchanged; both cut through `trimNav`.
`nav.html` is checked by `linkJoin` with the online tree's redirect stubs; it has no canonical
link and is in neither the sitemap nor the search index. The help add-in's pane hides the nav,
and `nav-tree.js` fetches nothing there.

### The freshness check's sources

`check_tree_fresh.mjs` refuses a tree older than the sources that decide its bytes
(`DEFAULT_SOURCES`, and `freshness` in `twindocs.site.mjs` for this site's own); `check.bat` runs it first and alone. **The book needs no check of its
own**: since 2026-12-27 the build sets it from the `book.html` it has just assembled, in
memory since the same day. Before,
`book.bat` set it from whatever `_site-pdf/` held, and ran the script with `--marker
book.html` first, since an edit followed by `book.bat` alone set the *previous* book and
reported success. No caller passes `--marker` now. `book/` is among the sources, since the
typesetter and its fonts decide the PDFs' bytes.

**Known false positive.** The sources are `docs`, `builder`, `lib`, `book`, `add-in`,
`scripts/impexp.mjs` and the rest the two lists name, and the check does not distinguish code from notes, so editing a `builder/PLAN-*.md`
or `REVIEW-*.md` marks every tree stale, as does a file under `add-in/` that git does not track.
It errs toward refusing, and a rebuild with `--no-book` is ~4 s. `add-in/` and `impexp.mjs` are there because they
decide the bytes of the [help add-in's project file](#the-help-add-ins-project-file).

**Which folders under `docs/` are outputs comes from one list.** A build given `--dest
docs/_site-basepath` also writes `_site-basepath-offline` and `_site-basepath-pdf`, so naming
output folders one at a time misses some and reads them as sources. The script skips the top-level
folders that `isOutputTree` in [lib/markdown-files.mjs](modules/twinDocs/lib/markdown-files.mjs) names (prefixes
`_site`, `_serve`, `_pdf`) and keeps only `.git` and `node_modules` as names of its own.
`prepDest` in `builder/tbdocs.mjs` prepares only the trees whose passes run (`destinationTrees`
in `builder/write.mjs`): a build removes a skipped sibling rather than leaving it empty, and serve
mode prepares `_serve` alone. `check_cli.mjs` probes the rule.

**Files the build writes into a source folder are not sources** (`IGNORED_FILES`,
`IGNORED_PATHS`): `_page-baseline.json` and `symbol-baseline.json` are written after the tree, so
counting them would mark every tree that added a page stale on the next `check.bat`;
`package-api.json` is an input and is counted. Under `add-in/`, `Resources/HELP/` (the help
archive) and `Resources/SYMBOLS/symbols.json` (the copy the build rewrites) are skipped by path:
the project file is packed with the index the build wrote, not that copy.

### The code-region gate

[modules/twinDocs/scripts/check_code_regions.mjs](modules/twinDocs/scripts/check_code_regions.mjs) tokenises every markdown file
under `docs/` (`markdownFiles`), applies the real `applyPreRenderRewrites` chain, re-tokenises,
and compares the `fence` / `code_block` / `code_inline` contents in order. Any difference fails.
It also checks on every page that `blockRegions` finds exactly the fences, code blocks and HTML
blocks of the full parse, and it is the gate on `lib/markdown.mjs` and `lib/frontmatter.mjs`
(module probes) and on the tools that ask them what is code. Its other probes run
`applyPostRenderRewrites` and `injectAnchorHeadings` over a raw `<pre>` and `<code>`, which must
come through as written. Exit 0 clean, 1 a code region changed or a probe failed, 2 the gate
could not run.

```sh
node modules/twinDocs/scripts/check_code_regions.mjs
node modules/twinDocs/scripts/check_code_regions.mjs --verbose
node modules/twinDocs/scripts/check_code_regions.mjs --self-test
```

**It imports the chain rather than reconstructing it**, so removing the mask from one rewrite
changes what the gate runs and is caught. And **its probes ride along in the normal run**, because
the corpus is clean: a sweep that finds nothing is otherwise indistinguishable from a gate that
has stopped detecting. After changing the chain or `maskCode`, move one rewrite outside the mask
and confirm a probe fails.

**The mirror fault needs probes of its own.** A rewrite that mistakes prose for code corrupts
nothing --- the text is stashed and restored unchanged --- it simply never runs, and the sweep
cannot see that. The case to hold in mind is a fence marker in the middle of a line:
[Reference/Attributes.md](docs/Reference/Attributes.md)'s `[Description(...)]` sample builds a
Markdown string out of twinBASIC string literals, two of them triple-backtick markers. A scan that
pairs an opening fence with the next marker *anywhere* closes the `tb` fence on the literal and
mis-pairs every fence after it; the page's admonitions then render as the literal text `[!NOTE]`,
and every other gate stays green.

CommonMark closes a fence only on a line holding nothing but the fence character, repeated at
least as often as in the opener --- a rule about lines, not one regex over a document. That is why
`rewriteAdmonitions` asks `blockRegions`, with the site's parser, which lines are code. The
admonition probes assert that an admonition is still converted between two ordinary fences, beside
a fence whose body holds a fence marker, after a tilde fence, after a fence closed by a longer run,
after a line whose backtick info string keeps it from opening a fence, and before any fence, and
is left alone inside a fence the definition-list plugin makes. **Writing one correctly is not
obvious**: a mis-paired opener swallows text only as far as the next fence marker, so a probe with
no fence *after* the admonition passes against the very fault it was written to catch. The
damage is always to the prose **between** two fences. The docs corpus holds no tilde fence, so the
sweep could never find a fault there.

**Nothing else can see this class.** The link check, integrity check, publish allowlist,
regex-safety gate and axe scan all pass on a tree with corrupted code samples, because the
corruption is inside `<code>` and none of them looks there.

**Walk `docs/` for markdown with `markdownFiles`** ([WIP.md](WIP.md#donts)). A recursive
`readdir` that drops the output trees afterwards has already descended into `_serve`, which a
running preview rewrites on every rebuild, and dies with `ENOENT`.

**A content edit reaches only the corpus sweep**, which reads `DOCS_DIR`: a page that provokes a
rewrite into *altering* a code region fails it. The fixed probes run against their own sources
whatever the tree holds. So after adding an unusual code construct (a fence whose contents include
a fence marker, a 4-space indented block, an admonition wrapping a fence), run `test.bat` and read
the built page as well: for the mirror fault the gate asserts that the mask and the admonition scan
still work, not that your page renders.

### The page-count drift guard

**A floor is not a drift check.** A constant floor catches a loss only while the site is close to
it: a site of 914 pages that loses 37 to a blanket `**/_*/**` exclude (the AppGlobalClassObject
pages live under `_App/`) still clears a floor written for 836. The guard is
`docs/_page-baseline.json` (`page_baseline:` in `_config.yml`), a committed artifact of the same kind as `inter-metrics.json`,
holding the page and static-file counts: **a rise rewrites it and says so, a fall fails the
build.** A tight floor is the wrong alternative: it fires on every legitimate page removal, and a
gate that fires on ordinary work gets switched off. `--update-page-baseline` records a fall, in
the same commit as the deletion.

Its rules, each a comment where it is decided, the first and third in
[builder/baseline.mjs](modules/twinDocs/builder/baseline.mjs) (the comparison the page and symbol guards share), the
second in [modules/twinDocs/scripts/check_tree_fresh.mjs](modules/twinDocs/scripts/check_tree_fresh.mjs):

- **The baseline is keyed to a source tree.** `check_links_diff.mjs` runs `tbdocs` over
  `modules/twinDocs/test/fixtures/check-src`, three pages; an unkeyed baseline would report hundreds of pages
  missing. The file records the tree its numbers are of (`src`), a build of any other tree is
  skipped in silence, and a site that names no file has no guard.
- **The build writes a tracked file, so `check_tree_fresh.mjs` must not count it**
  (`IGNORED_FILES`), or the next `check.bat` would call the tree it had just built stale, on
  exactly the builds that added a page. `dot` and `vendorAssets` write into `docs/` and escape
  this only because they run early.
- **Neither CI nor `--serve` may write, nor a build into another `--dest`.** A CI run that
  rewrote the file would record the drop it was asked to catch, so a missing baseline there is an
  error. `--serve` rebuilds on every save, so a half-deleted page would lower the baseline. A
  build into a `--dest` other than `docs/_site` is a private copy: agents building side by side
  would each rewrite the committed file. Such a build compares and prints `page baseline not
  raised: ...` for a rise; a fall still fails it. `baselineWrites` decides all three, and the
  symbol baseline and the add-in's index copy follow it too. `--update-page-baseline` writes
  whatever the destination.

**Mark a build failed through `failBuild`, never by assigning `process.exitCode`.** `failBuild` is
the one place `runBuild` sets the found-problems exit code (1), so no later step can clear it; a
refused command line or a crash exits 2.

`modules/twinDocs/scripts/check_page_baseline.mjs` is the gate on the gate: probes against a scratch baseline, some
on who may write. **It is needed because the guard is silent on a healthy tree**, so a green build
is exactly what a guard that has stopped working produces. One probe replays the loss of 37 pages;
the two that look redundant (foreign source root, missing baseline under CI) each guard one of the
rules above.

### The book-coverage warnings

**A page no `_book.yml` entry selects is left out of the PDF without a word** unless something says
so. **`left_out:` in `_book.yml` names every page that is out on purpose, with a `reason:`**, and
`bookCoverage()` in `builder/book.mjs` warns about a page that is in neither. Every page has an
entry one way or the other, so a warning is a decision nobody has made; without the list the
warning fires for dozens of pages on every build, which nobody reads.

It reports, all empty on a consistent manifest: a page in no entry, a page in the book and in
`left_out:`, a book entry that selects no page, a `left_out:` entry that matches none, and a
landing or foreword URL no page publishes at. **They are warnings, not failures**: a new page
should not stop a build. They print under the `pdf:` summary, and only when the book is built. A
link from the book to a page left out opens the website instead, and the link check lists it as
`OUT OF BOOK`.

**"In the book" has to mirror `emitPart`, not the selectors.** A chaptered part's `landing_page`
and a `foreword_page` are emitted by URL rather than selected, so a check that walked only
`_chapters` would report the Features landing and the Packages foreword on every build. The
emission sites are listed once, in `bookCoverage()`, and two probes pin them.
`modules/twinDocs/scripts/check_book_coverage.mjs` is the gate on it: probes over pages and a manifest built in
memory, so it reads nothing under `docs/`.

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
  `assets/images/gantt.svg` ([The help archive](#the-help-archive)), or the download would differ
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
path in the trees only ([The publish allowlist](#the-publish-allowlist)). A failure (no git) fails
the build with exit 1 and the index audit names the missing file. **Don't build the DLLs in CI from
it**: that needs a twinBASIC install; the download is the project, and the reader builds it.
`test/addin-project.test.mjs` is the gate.

### The help archive

- **The help archive is made by tasks of the build's graph, its deflating on the lanes.** `builder/offline-archive-step.mjs` writes `add-in/Resources/HELP/site.zip` from `docs/_site-offline` through `lib/offline-archive.mjs`, **before** the Gantt injection: `archivePlan` (once `flushJoin` and `scss` have finished) deals the deflating of the pages and the stylesheet into one group of units for each lane (`archiveDeflate:i`), `archiveMid` (once `writeOffline` has) the rest of the tree (`archiveMidDeflate:i`), `archiveLate` `search-index.js` (`archiveLateDeflate:i`), and `offlineArchive` writes the zip. **A piece of a large file is deflated at level 6, a whole file at level 9** (owner, 2026-11-18): the pieces are `search-index.js`'s, the last file the build writes, so level 6 shortens the build's end for an archive 206 KB larger. Each unit inflates what it deflated and compares it with the bytes it read; a mismatch fails the build (exit 1). **The archive leaves out what `_config.yml`'s `offline_archive.skip` lists**: the Documentation Development section (`BuildInfo.html` and `assets/images/gantt.svg` with it, so the chart never reaches the zip), Videos and their poster frames, Challenges, and **every download, which stays online** (owner): a file readers download goes in a `downloads` folder beside its page, and the step fails the build when the Downloads page offers a file the archive would hold. The add-in's server redirects any file the archive lacks to the website; a new entry needs nothing else. After the Gantt injection `recheckOfflineArchive` checks that the offline tree on disk lists the same files as the archive and differs from it, in size or CRC-32, only in `BuildInfo.html` and `gantt.svg`; a task that wrote into the offline tree late fails the build there. The help add-in embeds the zip as a resource and serves the pages from it with its own server; a build of the add-in without it uses the live site. The file is gitignored (about 86 MB, 14 MB of it `search-index.js`), so a build of the add-in from a clean clone is the online one until `build.bat` has run. The download carries the same zip ([The help add-in's project file](#the-help-add-ins-project-file)). **`--no-offline-archive` turns the step off, and neither CI workflow may pass it** (`check_ci_workflows.mjs` refuses it, in `ALLOWED.forbiddenBuildFlags`), because CI's published download would then hold no archive. It runs only for the guarded source tree (`docs`) built into the default `docs/_site-offline` (not another `--dest`, so `compare_trees` and `check_links_diff` leave it alone), never under `--serve` or `--dry-run`, never without an offline tree, and not keyed on `$CI`. There is no command-line tool for the archive: the `help-offline` lane makes its own with `writeOfflineArchive`. The zip's format is fixed by the add-in's reader, which does no inflating ([WIP.HelpAddin.md](WIP.HelpAddin.md), Stage 4, increment 5).

### Build-time counts as named values

`{{tbdocs:pages}}` in a page renders as the number of pages the build discovered. Design:
[builder/PLAN-counts.md](modules/twinDocs/builder/PLAN-counts.md); code: [builder/counts.mjs](modules/twinDocs/builder/counts.mjs);
documented for contributors at [Page
Features](modules/twinDocs/docs/Documentation/Page-Features.md#counts), the twinBASIC plug-in's names at
[Authoring Pages](docs/Documentation/Authoring.md#counts).

`enumerations` counts the bullets in `Reference/Enumerations.md`'s alphabetical index (a scan of one
page's `rawContent`, legitimate because the page *is* the list); it reads the index alone, so an
entry added only to the by-package section above it is a half-edit nothing reports. `samples`
counts the rows of the table under `## The samples` in `IDE/Starting/Samples.md`, each starting
with the sample's number in bold. `defaultPackages` and `builtInPackages` exist because `packages`
alone cannot express both sentences the site writes ("built-in" is reserved for the ones the IDE
ships but a project references on demand). **A count name is also a way of naming the set**, besides
not going stale.

**A name is a derivation over build state, never a constant.** A registry holding a fixed page
count would only move the stale figure from a page into a module nobody opens. If a number cannot
be derived it does not get a name.

**The substitution is a core rule over the inline token stream**, and that layer is the whole
design. Code is immune without a rule for it, because a fence and an indented block are *block*
tokens with no children and an inline code span is a token type of its own --- the hazard of [Never
rewrite markdown source without knowing what is
code](#never-rewrite-markdown-source-without-knowing-what-is-code), avoided by construction.
Consequences:

- **The walk has to recurse, for image alt**: an `image` token carries its alt as its own children
  (see [Source dashes](WIP.md#source-dashes)).
- **A raw HTML block is unreachable, and source validation cannot see it.** `html_block` is one
  opaque token, and a placeholder inside one has a perfectly good *name*, so the validator passes it
  and the page publishes `{{tbdocs:pages}}` to readers. It takes a second check on the other side
  of the render: `findSurvivingPlaceholder` scans the rendered HTML for a placeholder outside
  `<code>` and `<pre>`.
- **`markdownInit` depends on `deriveRedirects`**, for `redirectStubs` alone: a task-graph edge that
  exists for a count.

**Validation is on main, before any worker renders**, because an unknown name cannot be an error
inside the rule: markdown-it emits an unrecognised inline verbatim, so the rule would publish the
typo. The message names the file, the line and the nearest match.

Nothing checks counts in prose, because a gate does not pay: a list-count rule flags about 50
paragraphs, 2 of them wrong, and a rule checking member counts against the indexer's API snapshots
finds none wrong. A count that restates a list is stale about as often as not; one of a product's
API, written once per package version, almost never.

### The gate-list gate, and a gate that guarded one file

[modules/twinDocs/scripts/check_gate_lists.mjs](modules/twinDocs/scripts/check_gate_lists.mjs) compares `check.bat` and `test.bat`
against the two numbered lists on [Tools and Scripts](docs/Documentation/Tools.md) --- membership,
order, and the step count each section states --- and then sweeps `README.md` and every page under
the folders `gateLists` names in `twindocs.site.mjs` for a gate count asserted anywhere in prose.

**A gate scoped to one page guards one file, not a class.** `Tools.md` owns the lists and the others
cite it, but nothing enforces that: any page can restate a count, wrongly. Hence the sweep. The
shapes it recognises (possessive, verb, line-initial, section total, back-reference) are in its
header.

**The section total is why the sweep is per section.** A section can state the count where its only
mention of the wrapper is the indented command under its heading, so a line-by-line scan reports
nothing. A section's subject is the wrapper in its heading, else the wrapper on the first command
line beneath it --- and **the kramdown attribute block has to be skipped to get there**
(`{: #tests-of-the-toolchain }` sits between the two), or the rule silently skips the one section it
exists for. Sections are split through `lib/markdown.mjs`'s `splitOnMarker`, so a heading-shaped line
inside a fence starts none (a probe holds this).

Judgement calls:

- **Only the *first* bare `N gates` in a wrapper's section counts as its total**; later ones are
  legitimate subset claims. A section that *opens* with a subset claim is reported, and the fix is
  to delete the number rather than correct it, because a subset count restated in prose is what
  drifts.
- **Verbs, not proximity.** Developer pages may quote a past wrong number as history; a proximity
  rule reads that true sentence as a false claim, so the verb list is explicit.

Which gates a wrapper runs is read by `modules/twinDocs/scripts/lib/gate-roster.mjs` (`gatesFromBat`), which
`check_ci_workflows.mjs` uses too. A change to the sweep is checked on real pages, not only on the
probes: put a wrong count back into a page, in each shape, and confirm the gate names every site.

**Its patterns are built with `new RegExp(...)` from shared constants, which is why
[check_regex_safety.mjs](#the-regex-safety-gate) reads constructed regexes**: a literals-only scan
cannot see them. The line-initial rule is two steps (anchored at the head of the line, then a
bounded search of what follows), because one regex with a lazy gap and the count after it can divide
the same text, which is polynomial.

### The regex-safety gate

[modules/twinDocs/scripts/check_regex_safety.mjs](modules/twinDocs/scripts/check_regex_safety.mjs) parses every `.mjs` under
`builder/`, `scripts/`, `lib/`, `book/`, `eval/`, `wisdom/` and `indexer/` with acorn, takes the
regex literals *and* every `new RegExp(...)` whose arguments the source decides, and refuses any
that can backtrack exponentially. Exit 0 no exponential regex, 1 one found or a probe wrong, 2 the
gate could not run.

```sh
node modules/twinDocs/scripts/check_regex_safety.mjs           # the gate
node modules/twinDocs/scripts/check_regex_safety.mjs --census  # full classification, by kind
node modules/twinDocs/scripts/check_regex_safety.mjs --self-test
```

**An exponential regex does not fail a build, it stops one.** A void tag's attribute list written
as `(?:\s+[^>/]+...)*` is exponential: `[^>/]` matches a space and so does `\s`, so one run of
attribute text can be partitioned in exponentially many ways, tried whenever the match fails. An
alt string such as `Line/Column` then hangs a render worker outright: its chunk stays CLAIMED and
the build prints its last line and sits there. Nothing else catches it: the corpus passes for as
long as no page contains the trigger, and the failure is a hang rather than an error. This gate asks
the question of the regex itself. Its probes hold two shapes:

- `[^>]*\/?` spells an optional slash that `[^>]` already covers, so each tag parses two ways and an
  html_block of *n* of them parses 2^n ways.
- Narrowing the name class to `[^\s>/]+` still leaves it exponential, because `[^\s>/]` still matches
  `=`, `"` and `'`, so an attribute can be consumed either by the name class or by the quoted-value
  alternative. The witness is `<BR\tG=` followed by `""\t"=''\t=='/">'\tG=` repeated.

`VOID_TAGS_RE` and `STANDALONE_INLINE_HTML_RE` in [builder/render.mjs](modules/twinDocs/builder/render.mjs) therefore
match to the first `>` and nothing else --- `<(br|hr|...)\b([^>]*)>` --- with the trailing `/`
removed afterwards by `stripSelfClose()`. A change to either regex is checked with
`compare_trees.mjs`, and must leave every void tag in the built site byte-identical.

> **Do not reintroduce a per-attribute sub-pattern in either of them.** Both natural ways of writing
> one are exponential.

**It gates on exponential only.** recheck also reports polynomial blowup, and about one regex in
eight here is polynomial (nearly all the ordinary `<tag[^>]*>` shape, on bounded input). A gate that
failed on those would fail on day one against dozens of findings, and a gate that fails on day one
gets switched off.

**Never quote a `degN` from a census.** The two backends disagree on it (the native agent says
degree 2 where the pure-JavaScript fallback says 3 on the same pattern) while agreeing on
exponential-or-not, which is what the gate rests on. A degree is a ranking aid, not a number to
write into prose.

- **The self-test probes ride along inside the normal run**, not behind a `--self-test` nobody
  remembers: classification probes in both directions (the two exponential shapes, `^(a+)+$`, and
  some that must *not* be flagged) plus the fold probes. A green line saying "no exponential regex"
  is otherwise indistinguishable from a gate that has stopped detecting.
- **Most regexes are settled without `recheck`.** Its cost is all in its own process, from a
  millisecond to seconds for one pattern: 112 s for the tree's 1,280 patterns in one process, and
  74 s to 115 s for the gate on CI, where it was the longest gate and a slow runner left four or
  five patterns undecided at the 10 s timeout. Exponential blowup needs an unbounded loop that can
  consume one text in two ways, so a regex whose every unbounded loop has a fixed body cannot have
  it; [modules/twinDocs/scripts/lib/regex-structure.mjs](modules/twinDocs/scripts/lib/regex-structure.mjs) proves that from the
  pattern in microseconds. On 2026-12-29 it settled 1,252 of 1,287 and left `recheck` 35: 9.8 s in
  one process, 5.8 s in four. It answers only "proved" or "not proved", and what it does not model
  goes to `recheck`. Its probes run in every pass; before it was used, no random regex it proved was
  exponential to `recheck`. `--census` sends everything, since the proof does not tell safe from
  polynomial.
- **Cheaper `recheck` settings do not help**: a smaller `maxAttackStringSize` left patterns
  undecided and took longer, and `checker: "fuzz"` took as long as the default.
- **`recheck` 4.5.0 can fail to answer at all.** A backreference inside the group it names
  (`(a\1$b+|b{2,}){2,}c`) overflows its stack, and its own timeout does not cover that. The gate
  gives up on a regex after 30 s without an answer and reports it as not analysed, exit 2.
- **Parallelism comes from separate processes.** Importing `recheck` spawns one long-lived agent fed
  one request at a time, so awaiting several checks concurrently in one process buys nothing. Each
  shard is a process with an agent of its own, one for every ten regexes.
- **recheck 4.5.0 cannot find its own backend on Windows**, quietly: it strips `/package.json` with
  a forward-slash regex from a path Node returns with backslashes, tries to execute `package.json`
  and falls back to the pure-JS implementation, correct but roughly a hundred times slower. The
  script resolves the binary and sets `RECHECK_BIN` itself, and says so in its summary line if no
  native backend is found.

Limitation: a regex recheck cannot decide comes back `unknown`, and an unknown is an *unchecked*
regex rather than a passing one (`--census` prints them).

#### It reads constructed regexes too

**Building a pattern out of shared fragments is the ordinary way to avoid writing a sub-pattern
several times**, and a literals-only scan cannot see one. [modules/twinDocs/scripts/lib/regex-fold.mjs](modules/twinDocs/scripts/lib/regex-fold.mjs)
folds a construction to the pattern it builds, where the source decides that (string and template
literals, `+`, `String.raw`, a `const` declared once in the file or imported by a relative path,
`X.source` of a `const` regex, `A.join(sep)` over a `const` array of literals, a ternary checked as
both branches); each one resolved is checked exactly as a literal is.

**One rule is a model rather than an exact fold, and it is marked as one.** A call to an escaping
helper (`escapeRegExp(x)` and anything of the same shape, recognised by body rather than by name)
yields a fixed character sequence with no regex operator in it, whatever `x` holds. Those fold to a
one-character placeholder and are tagged `modelled`, in the census and in any finding. The gap: an
escaped splice *inside a quantified alternation* could be ambiguous with a sibling branch in a way
the placeholder is not (`(${esc}|a)+` is exponential when `esc` holds `a`); none of the tree's
modelled calls does (`--census` lists them).

**The unresolved constructions are a list with a reason each, not a count**: *`pattern` is a
function parameter --- check the call sites* says where to look; *`re` is a `let`, so its value is
not fixed* says not to bother (a glob compiler).

Fold probes ride along in the normal run, some that must resolve to an exact pattern and some that
must be refused with a reason. **The negative ones are the ones that matter**: a folder that
resolves less than it claims moves constructions into the unresolved list, where nothing checks them
and the run goes green; one that resolves *more* than it can know is worse.

### Remote-asset vendoring

[builder/vendor-assets.mjs](modules/twinDocs/builder/vendor-assets.mjs) is a seed task (`vendorAssets`, modelled on
`dot`) that scans the discovered markdown for YouTube video markers and GitHub user-attachment URLs,
downloads anything missing into `docs/assets/thumbnails/` or `docs/assets/attachments/`, and hands
the new files to the static-file copy pass. A present file is never re-fetched, and the artifacts
are committed like the generated DOT SVGs.

**CI never downloads.** `process.env.CI` selects offline mode (`--fetch-assets` /
`--no-fetch-assets` override it), and there a referenced-but-uncommitted asset throws rather than
fetching: otherwise an author who forgot to commit the image would get a green build while the
published site went on hotlinking a third party. A fetch *failure* in dev mode is softer: warn, keep
building, and flip the exit code.

The render-side halves are `videoLinkPlugin` (marked link -> poster frame + outbound link) and
`remoteImagePlugin` (user-attachment `<img src>` -> the vendored copy), both in
[builder/render.mjs](modules/twinDocs/builder/render.mjs). Both emit **root-absolute** paths, because the PDF book
flattens every page into one document and a page-relative src resolves against the book root there.

Remote images cost a network round trip per page view, break the `file://` offline mirror, and
**cannot be in the PDF book** (the typesetter reads a picture from the built tree and fetches
nothing). The build refuses a remote `<img src>`
unconditionally ([how](#what-belongs-in-testbat-rather-than-checkbat)); the site has no embeds.

### Pictures in two themes

**The rule:** `X.png` is the dark picture, `X.light.png` beside it the light one, and a page names
only `X.png`. **An animation is paired the same way, `X.webp` with `X.light.webp`** (a stop-frame
animation of `shoot_docs.mjs`; [WIP.Screenshots.md](WIP.Screenshots.md#stop-frame-animations)):
each file's size is its canvas's, read from the WebP's header (`builder/discover-read.mjs`), and it
has no SVG. Every rule below that names `.light.png` holds for `.light.webp` too. `themePairPlugin` ([builder/render.mjs](modules/twinDocs/builder/render.mjs)) writes an image whose
file has a light sibling as two `<img>`, light then dark, with the same alt and attributes (the light
one's width and height scaled, below), classes `pic-light` / `pic-dark` and both `loading="lazy"`; a
link to such a picture becomes two links the same way. The online and offline trees, and so the help
archive, carry both; the book carries the light one alone, a plain `<img>` (`lightOnly` in
[builder/theme-pictures.mjs](modules/twinDocs/builder/theme-pictures.mjs), step 0 of `bookChapterTransform`).
`scripts/shoot_docs.mjs` writes the pairs ([WIP.Screenshots.md](WIP.Screenshots.md)). Why:

- **Not `<picture>` with a media query.** It follows the OS only, never the toggle.
- **Lazy, because a hidden lazy image is never fetched**: only the shown theme's images are
  requested, and toggling requests the other theme's. The book's pictures are not lazy, which would
  mean nothing there. **Anything that waits for a page's images must skip the hidden one**,
  whose `decode()` never settles: `gotoPage` in `modules/twinDocs/scripts/lib/axe-scan.mjs` waits only for images that
  are laid out, made eager (else `check.bat` hangs until the protocol timeout).
- **CSS, no script.** The head script sets `data-theme` before first paint, so there is no flash.
  The docs theme's `docs.scss` hides `.pic-light` under `dark-theme` (both of its selectors, so both dark modes) and
  `.pic-dark` under `light-theme`, its exact complement in `builder/themes/docs/sass/docs/_theme.scss`. No rule
  gives the shown image a `display` of its own.
- **The sibling comes from the static-file list**, the set `relativeLinksPlugin` already resolves
  against, never from the disk: a worker has the list and no business reading the tree.
- **A page that names a `.light.png` fails the build** (markdown image or link, or raw HTML
  `src`/`href`): it would show the light picture in both themes. **A `.light.png` with no `X.png`
  beside it fails `discover`**: it would never be shown. Nothing else needs to know: a `.light.png` is
  an ordinary static file to the publish allowlist, the link check and the index audit, and each one
  adds one to the page baseline's static-file count.
- **Each is shown at its own size, at one scale.** The page's `{:width height}` is the dark picture's;
  the light `<img>` gets it scaled by the two files' pixel sizes, which the `discoverRead:i` lanes
  read from their PNG headers (`picturePairs` names the pairs). The Light theme lays the IDE out a few
  pixels differently, so a light screenshot is up to a few pixels off the dark one's size; forcing the
  dark size on it either pulls neighbouring UI into the frame or crops the subject.

### Pictures as SVG

**The rule:** `X.svg` beside `X.png`, and `X.light.svg` beside `X.light.png`, is the picture drawn as
SVG by `shoot_docs --svg` ([WIP.Screenshots.md](WIP.Screenshots.md#pictures-as-svg)). A page still
names `X.png`. `themePairPlugin` names each theme's SVG in its place when that is among the static
files, an image and a link alike, unless the attribute block holds `png`, which it takes out of the
output. `picture_svg` in `_config.yml` says which outputs show the SVGs: online and book do, offline
(and so the help archive) does not. Why:

- **The page names the PNG.** The PNG stays as the picture the SVG was checked against, and as the
  picture of an output that shows PNGs; and `shoot_docs` does not write an SVG that falls short of its
  PNG, so a page cannot count on one existing.
- **The renderer always writes the SVG, and an output that shows PNGs takes it back after.**
  `pngPictures` ([builder/theme-pictures.mjs](modules/twinDocs/builder/theme-pictures.mjs)) names each picture's SVG
  back as its PNG in the rendered HTML (a `src` or `href` naming an `.svg` with its `.png` beside it
  can only be one the renderer swapped, since a diagram's SVG has no PNG), outside code only.
  `cpu-worker.mjs` does it for the offline page and for the online page when it shows PNGs; `book.mjs`
  before `pdf.mjs` collects the book's images. One rendering, three outputs.
- **An offline tree that shows PNGs holds no picture SVG.** `tbdocs.mjs` adds each one's path to
  `offline_exclude` in memory, so the offline copy, the help archive, the offline link check and the
  index audit agree without knowing about pictures. The list is compiled once (`matchesAny`,
  [builder/fnmatch.mjs](modules/twinDocs/builder/fnmatch.mjs): wildcard-free patterns in a `Set`, the others as regular
  expressions), because `dispatch` tests every path of both trees against it and a regular expression
  for every test was most of its time.
- **A picture's SVG is never inlined.** `figurePlugin` inlines a diagram's SVG in its figure; a
  picture's (`isPictureSvg`: an `.svg` with its `.png` beside it) stays an `<img>`, and `tbdocs.mjs`
  does not put it in the `svgContentsMap` the workers receive.
- **What becomes a figure.** An image that is its paragraph's only content (or the two images of a
  light and dark pair), of any kind. `figurePlugin`'s `figures` core rule decides it on the token
  stream, so an image with text beside it or inside a link stays a plain `<img>`. The bar's groups
  (vector, raster, zoom) are chosen when `figure_open` renders, from the image's `src` as
  `remoteImagePlugin` will write it.
- **`data-tall` is decided at build time, so nothing moves after load.** The wrapper gets it when the
  figure at the 736 px content column is at least as tall as its bar stood on end (220 px with both
  groups, 126 px with the raster group only); the size is the page's `{:width height}` for a picture
  and the root `<svg>`'s width and height (pt) for a diagram, and a picture with no stated size counts
  as short. Measuring in the browser would reflow the page after the first paint, and the sticky bar
  needs to know its side before layout.
- **On `file://` a picture's bar keeps only Zoom.** The browser can neither fetch a `file://` URL to
  put on the clipboard nor honour `download` on a `file://` link, so `figure.js` hides a picture's
  download and copy groups there. A diagram's actions serialise the SVG already in the page and work
  offline.
- **No `<picture>` with a PNG fallback** (owner): every browser the site supports shows an SVG in an
  `<img>`. The fallback a page needs is the per-picture `png`.
- **A page that names `X.light.svg` fails the build**, as one that names `X.light.png` does.

### An animation's still

**The rule:** `X.png` beside `X.webp` (or `X.gif`) is the animation's still, the one picture of
it that the book shows. A page names the animation, and the online and offline trees show it.
`stillPictures` ([builder/theme-pictures.mjs](modules/twinDocs/builder/theme-pictures.mjs)) names each animation
as its still in a chapter's HTML, outside code and in an image's `src` only, where the PNG is
among the static files; `assembleBook` applies it before the book's images are collected, so
the book draws the still and not the animation. Why:

- **Paper shows one frame, and the first is seldom the one.** Chromium prints an animation's
  first frame, and the one animation the site has
  (`Tutorials/WebView2/Images/tbWebView2InAForm.webp`) begins with an empty form. The book's
  typesetter reads no WebP at all ([WIP.BookTypeset.md](WIP.BookTypeset.md)).
- **By name, like a light picture and a picture's SVG**, so a page needs no markup for it and
  both renderers of the book are given the same `book.html`.
- **The still is a static file like any other**: the website publishes it and no page of the
  website shows it. It adds one to the page baseline's static-file count.
- **Nothing requires a still.** An animation without one stays in the book as it is. The
  book's typesetter reports a picture it cannot draw, which is the check once it makes the book.

**The one still** is frame 76 of the animation's 155, counted from 0: the control drawn on the
form and selected, its properties in the PROPERTIES panel. It was written with Pillow
(`Image.open`, `seek(76)`, `convert("RGB")`, `save(..., optimize=True)`), which gives the frame
as a viewer shows it, the frames before it applied. The animation has no transparency.
