@rem Tests the toolchain has to pass, and the reason they are separate
@rem from check.bat: a content edit cannot change what most of them say,
@rem so writing a reference page should not pay for them.
@rem
@rem "Most", not "none": saying none routes an author straight past the one
@rem gate that would catch their defect.
@rem check_code_regions.mjs sweeps every markdown file under docs/, and
@rem check_gate_lists.mjs reads README.md and every page under
@rem docs/Documentation/. Run this file too after adding an unusual code
@rem construct -- a fence holding a fence marker, a 4-space indented
@rem block, an admonition wrapping a fence -- and after editing a
@rem developer page that says how many gates a wrapper runs.
@rem
@rem Otherwise run it when the change touches builder/, scripts/, lib/,
@rem book/, eval/, wisdom/, indexer/, a wrapper or a workflow. Both CI workflows run it
@rem unconditionally, so a tooling regression cannot reach staging by
@rem someone skipping it.
@rem
@rem The split is by what a gate INTERROGATES, not by what it happens to
@rem open: check_axe_patch_equiv.mjs loads a built page, but only because
@rem the probe needs some document to run in -- what it is testing is the
@rem axe source patch. A new gate belongs here if it would still be worth
@rem running against an empty docs/.
@pushd "%~dp0"
@rem The publish allowlist is enforced inside the build, so a clean
@rem build.bat already says nothing unpublishable is in docs/. It does
@rem NOT say the allowlist still refuses anything -- one widened to refuse
@rem nothing reports the same clean pass. This asserts the
@rem refusals against named probes: a stray .bak, a .pem, a scratch .md
@rem with no frontmatter. No tree, no browser, ~40 ms, so it goes first.
node scripts/check_publish_policy.mjs
@if errorlevel 1 goto :fail
@rem Tools.md's two numbered gate lists against the two wrappers that
@rem actually run them, and then every gate count stated in prose on any
@rem developer page. A stale count breaks no link and fails no other
@rem gate; check_gate_lists.mjs's header says why. Pure text, no tree, no browser, ~50 ms.
node scripts/check_gate_lists.mjs
@if errorlevel 1 goto :fail
@rem The same question asked of the two CI workflows, which nothing else
@rem reads: do they run every gate this file and check.bat run, with the
@rem same arguments and in the same order, and build as build.bat does?
@rem A step dropped from one would leave CI green over a check it had
@rem stopped making. The differences that are meant are listed, each with
@rem where it is recorded. Its probes ride along. No tree, no browser,
@rem ~100 ms.
node scripts/check_ci_workflows.mjs
@if errorlevel 1 goto :fail
@rem Biome over the tooling, with the rules that find defects and none
@rem about style (biome.jsonc). Moving and deleting code leaves unused
@rem imports and undeclared names behind, and nothing else reads the
@rem tooling for them. Warnings fail too: Biome reports an unused import
@rem as a warning and exits 0 on one. Lint before every commit. No tree,
@rem no browser, ~0.25 s.
node scripts/check_lint.mjs
@if errorlevel 1 goto :fail
@rem Unit tests for builder/search.mjs: the search-data.json generator's
@rem heading split, generic-section folding (search.fold_headings), the
@rem titleFound/prefix-entry logic and output determinism, against small
@rem synthetic pages -- see WIP.Search.md's "Design" §1 and §5 -- and guards
@rem that the page loads and queries the index as the build writes it. No
@rem tree, no browser, about a second.
node --test test/search.test.mjs
@if errorlevel 1 goto :fail
@rem The search index the build writes on several threads
@rem (builder/search-index.mjs) is, byte for byte, the index lunr makes on
@rem one, for any number of threads -- see WIP.Search.md, "The pre-built
@rem index". No tree, no browser, about a second.
node --test test/search-index.test.mjs
@if errorlevel 1 goto :fail
@rem Unit tests for builder/render.mjs's markdown-it plugins, on inputs
@rem the corpus does not hold, so a plugin that is wrong only there still
@rem fails. No tree, no browser, well under a second.
node --test test/render.test.mjs
@if errorlevel 1 goto :fail
@rem Unit tests for builder/strftime.mjs, the footer's date formatter,
@rem which no build calls today because no page sets a date for it.
@rem No tree, no browser, well under a second.
node --test test/strftime.test.mjs
@if errorlevel 1 goto :fail
@rem Unit tests for the pictures of a bug reproducer: scripts/lib/png.mjs
@rem (PNG decoding, comparing and the side-by-side image), the files and
@rem judgements behind repro.json's images and expect.imagesDiffer, and
@rem bug_repro.mjs's own refusals, over fixtures. Starts no IDE and no VB6.
@rem No tree, no browser, about 4 s.
node --test test/png.test.mjs
@if errorlevel 1 goto :fail
@rem What an embedded image keeps (scripts/lib/compact-image.mjs): an
@rem editor's metadata goes, and a notice of whose the picture is and on
@rem what terms stays, over images built in the test. The half that runs
@rem scripts/imagestrip/ is skipped unless IMAGESTRIP_EXE names its exe.
@rem No tree, no browser, well under a second.
node --test test/compact-image.test.mjs
@if errorlevel 1 goto :fail
@rem An SVG screenshot is written on one line (scripts/svgshot/snapshot-svg.mjs's
@rem oneLine), so that a CRLF checkout changes only its last line ending. What
@rem it keeps of an image it embeds is compact-image.test.mjs's, above.
@rem No tree, no browser, well under a second.
node --test test/svgshot.test.mjs
@if errorlevel 1 goto :fail
@rem The screenshot review tool (scripts/shot_review.mjs, WIP.ShotReview.md):
@rem its session, what its pages show, its writes under a scratch docs folder,
@rem and its server, followed through a stand-in run in place of shoot_docs.mjs
@rem and its commit in a scratch repository. Starts no IDE and no browser;
@rem needs git. No tree, about 3 s.
node --test test/shot-review.test.mjs
@if errorlevel 1 goto :fail
@rem check_examples.mjs's probes: batching, crash isolation through a fake
@rem lane, the canaries and the fence classifier. check_examples.mjs needs a
@rem twinBASIC install, so it runs only by hand; its probes need none.
@rem No tree, no browser, well under a second.
node --test test/example-batches.test.mjs
@if errorlevel 1 goto :fail
@rem Unit tests for what ending an IDE removes of its temp folder and
@rem profile (shutdownIde in scripts/lib/tb-ide.mjs), and no other folder;
@rem and that the async staging packs the bytes the sync staging packs.
@rem Starts no IDE. No tree, no browser, well under a second.
node --test test/ide-folders.test.mjs
@if errorlevel 1 goto :fail
@rem tbbroker (scripts/broker/, WIP.Broker.md) and its client, scripts/lib/tb-broker.mjs:
@rem leases, held processes, waiting, ports, desktops left with windows on them, a
@rem restarted broker. Skipped unless TBBROKER_EXE names a built broker. Each run
@rem starts brokers on pipes and desktop names of its own. Starts no IDE; about 7 s.
node --test test/broker.test.mjs
@if errorlevel 1 goto :fail
@rem Unit tests for builder/addin-project.mjs, which packs add-in/ into the
@rem help add-in's project file the build publishes: the project holds
@rem exactly the files git tracks there, never Resources/HELP/, and the same
@rem bytes from a CRLF checkout as from an LF one. A build checks only that
@rem the file is in each tree. Needs git; no tree, no install, about 1 s.
node --test test/addin-project.test.mjs
@if errorlevel 1 goto :fail
@rem Unit tests for the package indexer, indexer/lib/: the VB6 preprocessing,
@rem the files of a package, the api.json built from them (sorted by code
@rem unit, nested types by their path, values and fields in declaration
@rem order, the same bytes from the same files) and the differ that compares
@rem two of them. Reads indexer/sample.twinpack; no network, no git, no
@rem install. No tree, no browser, well under a second.
node --test test/indexer.test.mjs
@if errorlevel 1 goto :fail
@rem Unit tests for scripts/ide_js.mjs, which reads, names and patches the
@rem twinBASIC IDE's minified main.js: the byte-exact round trip, the keys
@rem a local is named by and how a name carries to another build, and a fix
@rem patched in as the smallest token edit. The "builds" are a few lines
@rem written in the test; no copy of an IDE's main.js is in the repository.
@rem No tree, no install, about 1 s.
node --test test/ide-js.test.mjs
@if errorlevel 1 goto :fail
@rem Unit tests for builder/discover.mjs and discover-read.mjs: the source
@rem tree's inventory, which the build reads in pieces on its lanes. The
@rem build compares its output on the site's own tree and piece count, so
@rem these read a small tree of their own in any number of pieces, with
@rem a picture pair that has a file from outside the tree. No build, no
@rem lanes, well under a second.
node --test test/discover.test.mjs
@if errorlevel 1 goto :fail
@rem Unit tests for the modules of scripts/build_speed.mjs that read the
@rem build's Gantt chart and a CPU profile. The tool takes a build's times
@rem from its chart, so a change to how the chart is drawn would make it
@rem report other numbers without failing: these draw a chart with the
@rem build's writer and read the same times back. No build, no lanes, well
@rem under a second.
node --test test/build-speed.test.mjs
@if errorlevel 1 goto :fail
@rem Unit tests for wisdom/extract/merger.mjs, which grafts the drafts of
@rem an extract run into staging.md. A draft it drops is lost without a
@rem word, since its thread counts as read: two drafts of one run for the
@rem same page, section and thread must both be kept. Writes only under
@rem the temp folder, well under a second.
node --test test/wisdom-merge.test.mjs
@if errorlevel 1 goto :fail
@rem listen (scripts/lib/tb-cdp.mjs), through which every listener for an
@rem IDE's protocol events goes: the pipe launcher delivers only the events
@rem asked for, and a listener around it hears nothing there. Its unit tests,
@rem and a scan that refuses an event's name compared outside it. Well under
@rem a second.
node --test test/listen.test.mjs
@if errorlevel 1 goto :fail
@rem Lossless WebP read and written (scripts/lib/webp.mjs), for the
@rem screenshot tools' animations: the files libwebp wrote, in
@rem test/fixtures/webp, are read, and what the module writes it reads back,
@rem a still picture and an animation's frames. No tree, no browser, under
@rem a second.
node --test test/webp.test.mjs
@if errorlevel 1 goto :fail
@rem Unit tests for the book's typesetter, book/typeset/, which is to write
@rem the PDF without a browser and which no build calls yet: the font reader
@rem and its shaper on the committed static fonts, PDF's syntax for values,
@rem the PDF writer, whose file is checked by its own cross-reference table
@rem and read back with pdf-lib, and the reader of book.html, which refuses
@rem what it has no rule for. No tree, no browser, well under a second.
node --test test/typeset.test.mjs
@if errorlevel 1 goto :fail
@rem A regex that backtracks exponentially is a hang waiting for the
@rem right input, and nothing that reads the site can see it: the corpus
@rem passes until some page happens to contain the trigger, and then the
@rem build stops rather than failing. Reads literals and every new
@rem RegExp(...) whose arguments the source decides, since assembling a
@rem pattern from constants would otherwise be a way out. Its own probes ride along
@rem in the same run, so a green line cannot be a dead gate. No tree, no
@rem browser, ~10 s.
node scripts/check_regex_safety.mjs
@if errorlevel 1 goto :fail
@rem The pre-render rewrites in render.mjs run over RAW markdown, so none
@rem of them knows what is code -- and this site's subject matter is code.
@rem Such a rewrite can strip Liquid tags inside fences, lose an
@rem admonition body's code indentation, percent-encode media-URL spaces
@rem inside a fence or delete a YAML sample's closing ---. No other gate
@rem catches it, because the damage is inside <code>.
@rem
@rem Tokenise, rewrite, re-tokenise, compare the literal regions. Its own
@rem probes ride along, so a clean corpus cannot masquerade as a working
@rem gate. No tree, no browser, ~2 s.
node scripts/check_code_regions.mjs
@if errorlevel 1 goto :fail
@rem The page-count drift guard reports nothing on a healthy tree, so
@rem every ordinary build sounds exactly like one whose guard has stopped
@rem working. These probes make the other assertion, against a scratch
@rem baseline file rather than the committed one. The first replays a
@rem whole package lost to an exclude rule, which a guard that only knows
@rem a floor cannot see. No tree, no browser, ~60 ms.
node scripts/check_page_baseline.mjs
@if errorlevel 1 goto :fail
@rem The book-coverage warnings say nothing when every page has an entry
@rem in docs\_book.yml -- in a part, or in left_out with a reason -- which
@rem is also all a check that had stopped working would say. Without the
@rem warnings, whole sections drop out of the PDF without a word.
@rem These probes give each of the five findings a fault to report, on a
@rem manifest and pages built in memory, so they mean the same against an
@rem empty docs\. No tree, no browser, well under a second.
node scripts/check_book_coverage.mjs
@if errorlevel 1 goto :fail
@rem Every NOTE and WARNING of a contributed package's section names the
@rem test cases behind it in a marker, and each package test project under
@rem test\package-tests is in order: its cases named, well formed, in
@rem expect.json for the documented version and in its generated RunAll
@rem module. Its probes run on inputs built in memory first. Sources only:
@rem no tree, no install, well under a second.
node scripts/check_package_tests.mjs
@if errorlevel 1 goto :fail
@rem Every callout labelled BETA <n> names what checks it in a marker, which
@rem scripts\recheck_callouts.mjs runs on a new build, and every marker under
@rem docs\ names a reproducer, lane, sample, error data file or LLVM probe
@rem mode that exists. Its probes run on inputs built in memory first.
@rem Sources only: no tree, no install, a few seconds.
node scripts/check_callout_evidence.mjs
@if errorlevel 1 goto :fail
@rem Every page's Common Errors section is what scripts\errors.mjs write makes of the
@rem run-time error data under errors\, and the data is in order. Its probes
@rem run on inputs built in memory first. Sources only: no twinBASIC, no VB6.
node scripts/check_errors.mjs
@if errorlevel 1 goto :fail
@rem The symbol index (tB/symbols.json) is read by the IDE help add-in,
@rem and a build that indexes the reference cleanly says nothing about the
@rem rules that did not fire on it. These probes assert each one against
@rem the case that made it necessary: the .twin scanner's traps, the rules
@rem that place a symbol on a page or heading, and the drift guard's
@rem refusal of a URL the index has stopped publishing -- a reworded
@rem heading moves its anchor, and an installed add-in keeps the old one.
@rem Fixtures only: no tree, no install, ~100 ms.
node scripts/check_symbol_index.mjs
@if errorlevel 1 goto :fail
@rem The scanners of twinBASIC source and of Attributes.md misread in
@rem silence: a line read as the wrong kind is counted, generated or skipped
@rem as that kind. These probes run the shared modifier list through all
@rem three scanners, and assert the census's declaration kinds and the probe
@rem generator's targets against the shapes each can get wrong. Fixed
@rem inputs only: no tree, no install.
node scripts/check_twin_parsers.mjs
@if errorlevel 1 goto :fail
@rem The attribute sweep asks the compiler where every attribute is legal, and
@rem none of its failures announces itself: a wrong site skeleton reads as
@rem "every attribute is refused here", an ignored control as a recognised
@rem attribute, a refusal taken for an acceptance as a finding about the
@rem compiler. The IDE is what cannot run here, so the parts that decide what an
@rem answer means are probed on fixed inputs: no IDE, no tree, no install.
node scripts/check_attribute_sweep.mjs
@if errorlevel 1 goto :fail
@rem Nothing else tests how a tool reads its command line, which is how a
@rem value flag given no value can be read as NaN or as the next flag.
@rem lib/cli.mjs's probes, then each tool's recorded command-line errors:
@rem the tool runs with an IDE and a browser that do not exist, so a case
@rem that gets past its command line fails rather than starting either.
@rem No tree, no browser, no install, ~1 s.
node scripts/check_cli.mjs
@if errorlevel 1 goto :fail
@rem The book's pdf-lib shims replace pdf-lib's parser, object classes and
@rem writer for speed, and nothing else compares what they write with what
@rem pdf-lib writes. One document, written here without pdf-lib, is loaded,
@rem changed and saved by stock pdf-lib and by pdf-lib with the shims, each
@rem in a child process, and the two files are compared object by object
@rem with streams inflated. A shim none of whose functions runs fails it too,
@rem since the document then no longer tests it, or the book does not need
@rem it. No tree, no browser, ~0.5 s.
node scripts/check_pdf_shims_equiv.mjs
@if errorlevel 1 goto :fail
@rem impexp.mjs and impexp.py are one published tool in two languages, and
@rem Tools-Compiler.md promises they print the same and write the same bytes. Both
@rem built-in test suites must pass with the same names, and one sequence
@rem of commands runs through each edition, comparing exit codes, output
@rem and written files. Without Python it says SKIPPED and passes here;
@rem in CI (CI=true) it fails instead. No tree, no browser, ~4 s, most of
@rem it Python starting 30 times.
node scripts/check_impexp_parity.mjs
@if errorlevel 1 goto :fail
@rem check_a11y.mjs injects a PATCHED axe bundle (plain-color-fields,
@rem -26 % on a realistic page set). The patch asserts its substitution
@rem targets, so an axe-core bump fails loudly; this catches the other
@rem case, where the text still matches but the colour maths has changed.
@rem The fingerprint gate cannot see that -- it compares `incomplete` as
@rem a rule-id set.
@rem
@rem Needs a browser and any one built page (it loads /404.html from
@rem docs\_site-offline\ and never touches its DOM), so run build.bat
@rem first. Staleness does not matter here, which is why this does not
@rem sit behind check_tree_fresh.mjs.
node scripts/check_axe_patch_equiv.mjs
@if errorlevel 1 goto :fail
@popd
@exit /b 0
:fail
@rem Capture before popd, which would otherwise reset ERRORLEVEL to 0
@rem and report a clean run.
@set "TEST_ERR=%ERRORLEVEL%"
@popd
@exit /b %TEST_ERR%
