// The gates test.bat and check.bat run, the one list of them: each gate is
// what follows `node` on its command line, with the reason for it above it.
// scripts/run_gates.mjs runs them (test.bat runs its set with `--set test`,
// check.bat with `--set check`, CI both); check_gate_lists.mjs compares the
// sets with Tools.md's two numbered lists, and check_ci_workflows.mjs reads a
// workflow step that runs the runner as the gates of the sets it names.
//
// A gate runs beside the others, in an order run_gates.mjs decides, so it
// assumes nothing of another gate but what run_gates.mjs's PRECONDITIONS
// promise: check_tree_fresh.mjs has passed before any other gate of the check
// set starts. It writes only under a temporary folder of its own and listens
// on a port the system picks. A new gate goes into the set it belongs to, a
// line in Tools.md's list for that set and a row in WIP.Build.md's gate roster
// (WIP.md, "The gates, and where their internals are").

export const GATES = {
  // The tests the toolchain has to pass, and the reason they are apart from
  // the check set: a content edit cannot change what most of them say, so
  // writing a reference page should not pay for them. A gate belongs here if it
  // would still be worth running against an empty docs/.
  test: [
    // The publish allowlist is enforced inside the build, so a clean
    // build.bat already says nothing unpublishable is in docs/. It does
    // NOT say the allowlist still refuses anything -- one widened to refuse
    // nothing reports the same clean pass. This asserts the
    // refusals against named probes: a stray .bak, a .pem, a scratch .md
    // with no frontmatter. No tree, no browser, ~40 ms.
    "scripts/check_publish_policy.mjs",
    // Tools.md's two numbered gate lists against the two sets here, and that
    // each wrapper runs its set, and then every gate count stated in prose on any
    // developer page. A stale count breaks no link and fails no other
    // gate; check_gate_lists.mjs's header says why. Pure text, no tree, no browser, ~50 ms.
    "scripts/check_gate_lists.mjs",
    // The same question asked of the two CI workflows, which nothing else
    // reads: do they run every gate of both sets here, with the same
    // arguments, and build as build.bat does?
    // A step dropped from one would leave CI green over a check it had
    // stopped making. The differences that are meant are listed, each with
    // where it is recorded. Its probes ride along. No tree, no browser,
    // ~100 ms.
    "scripts/check_ci_workflows.mjs",
    // Biome over the tooling, with the rules that find defects and none
    // about style (biome.jsonc). Moving and deleting code leaves unused
    // imports and undeclared names behind, and nothing else reads the
    // tooling for them. Warnings fail too: Biome reports an unused import
    // as a warning and exits 0 on one. Lint before every commit. No tree,
    // no browser, ~0.25 s.
    "scripts/check_lint.mjs",
    // Unit tests for builder/search.mjs: the search-data.json generator's
    // heading split, generic-section folding (search.fold_headings), the
    // titleFound/prefix-entry logic and output determinism, against small
    // synthetic pages -- see WIP.Search.md's "Design" §1 and §5 -- and guards
    // that the page loads and queries the index as the build writes it. No
    // tree, no browser, about a second.
    "--test test/search.test.mjs",
    // The search index the build writes on several threads
    // (builder/search-index.mjs) is, byte for byte, the index lunr makes on
    // one, for any number of threads -- see WIP.Search.md, "The pre-built
    // index". No tree, no browser, about a second.
    "--test test/search-index.test.mjs",
    // Unit tests for builder/render.mjs's markdown-it plugins, on inputs
    // the corpus does not hold, so a plugin that is wrong only there still
    // fails. No tree, no browser, well under a second.
    "--test test/render.test.mjs",
    // Unit tests for builder/plugins.mjs, the interface to the site's
    // plug-ins. The build loads one that is in order, so it never reaches a
    // refusal. No tree, no browser, well under a second.
    "--test test/plugins.test.mjs",
    // Unit tests for builder/theme.mjs, the interface to the site's theme, and
    // for the bare theme. The site uses the docs theme, so its build reaches
    // neither the refusals nor the bare page. No tree, no browser, about a second.
    "--test test/theme.test.mjs",
    // Unit tests for builder/source-watch.mjs, by which serve hears of an edit, on a
    // small tree in a temporary folder. No gate runs the dev server. No tree, no
    // browser, about 2 s.
    "--test test/source-watch.test.mjs",
    // Unit tests for builder/strftime.mjs, the footer's date formatter,
    // which no build calls today because no page sets a date for it.
    // No tree, no browser, well under a second.
    "--test test/strftime.test.mjs",
    // Unit tests for the pictures of a bug reproducer: scripts/lib/png.mjs
    // (PNG decoding, comparing and the side-by-side image), the files and
    // judgements behind repro.json's images and expect.imagesDiffer, and
    // bug_repro.mjs's own refusals, over fixtures. Starts no IDE and no VB6.
    // No tree, no browser, about 4 s.
    "--test test/png.test.mjs",
    // What an embedded image keeps (scripts/lib/compact-image.mjs): an
    // editor's metadata goes, and a notice of whose the picture is and on
    // what terms stays, over images built in the test. The half that runs
    // scripts/imagestrip/ is skipped unless IMAGESTRIP_EXE names its exe.
    // No tree, no browser, well under a second.
    "--test test/compact-image.test.mjs",
    // An SVG screenshot is written on one line (scripts/svgshot/snapshot-svg.mjs's
    // oneLine), so that a CRLF checkout changes only its last line ending. What
    // it keeps of an image it embeds is compact-image.test.mjs's, above.
    // No tree, no browser, well under a second.
    "--test test/svgshot.test.mjs",
    // The screenshot review tool (scripts/shot_review.mjs, WIP.ShotReview.md):
    // its session, what its pages show, its writes under a scratch docs folder,
    // and its server, followed through a stand-in run in place of shoot_docs.mjs
    // and its commit in a scratch repository. Starts no IDE and no browser;
    // needs git. No tree, about 3 s.
    "--test test/shot-review.test.mjs",
    // check_examples.mjs's probes: batching, crash isolation through a fake
    // lane, the canaries and the fence classifier. check_examples.mjs needs a
    // twinBASIC install, so it runs only by hand; its probes need none.
    // No tree, no browser, well under a second.
    "--test test/example-batches.test.mjs",
    // Unit tests for what ending an IDE removes of its temp folder and
    // profile (shutdownIde in scripts/lib/tb-ide.mjs), and no other folder;
    // and that the async staging packs the bytes the sync staging packs.
    // Starts no IDE. No tree, no browser, well under a second.
    "--test test/ide-folders.test.mjs",
    // tbbroker (scripts/broker/, WIP.Broker.md) and its client, scripts/lib/tb-broker.mjs:
    // leases, held processes, waiting, ports, desktops left with windows on them, a
    // restarted broker. Skipped unless TBBROKER_EXE names a built broker. Each run
    // starts brokers on pipes and desktop names of its own. Starts no IDE; about 7 s.
    "--test test/broker.test.mjs",
    // Unit tests for plugins/twinbasic/addin-project.mjs, which packs add-in/ into the
    // help add-in's project file the build publishes: the project holds
    // exactly the files git tracks there, never Resources/HELP/, and the same
    // bytes from a CRLF checkout as from an LF one. A build checks only that
    // the file is in each tree. Needs git; no tree, no install, about 1 s.
    "--test test/addin-project.test.mjs",
    // Unit tests for the package indexer, indexer/lib/: the VB6 preprocessing,
    // the files of a package, the api.json built from them (sorted by code
    // unit, nested types by their path, values and fields in declaration
    // order, the same bytes from the same files) and the differ that compares
    // two of them. Reads indexer/sample.twinpack; no network, no git, no
    // install. No tree, no browser, well under a second.
    "--test test/indexer.test.mjs",
    // Unit tests for scripts/ide_js.mjs, which reads, names and patches the
    // twinBASIC IDE's minified main.js: the byte-exact round trip, the keys
    // a local is named by and how a name carries to another build, and a fix
    // patched in as the smallest token edit. The "builds" are a few lines
    // written in the test; no copy of an IDE's main.js is in the repository.
    // No tree, no install, about 1 s.
    "--test test/ide-js.test.mjs",
    // Unit tests for builder/discover.mjs and discover-read.mjs: the source
    // tree's inventory, which the build reads in pieces on its lanes. The
    // build compares its output on the site's own tree and piece count, so
    // these read a small tree of their own in any number of pieces, with
    // a picture pair that has a file from outside the tree. No build, no
    // lanes, well under a second.
    "--test test/discover.test.mjs",
    // Unit tests for the modules of scripts/build_speed.mjs that read the
    // build's Gantt chart and a CPU profile. The tool takes a build's times
    // from its chart, so a change to how the chart is drawn would make it
    // report other numbers without failing: these draw a chart with the
    // build's writer and read the same times back. No build, no lanes, well
    // under a second.
    "--test test/build-speed.test.mjs",
    // Unit tests for wisdom/extract/merger.mjs, which grafts the drafts of
    // an extract run into staging.md. A draft it drops is lost without a
    // word, since its thread counts as read: two drafts of one run for the
    // same page, section and thread must both be kept. Writes only under
    // the temp folder, well under a second.
    "--test test/wisdom-merge.test.mjs",
    // listen (scripts/lib/tb-cdp.mjs), through which every listener for an
    // IDE's protocol events goes: the pipe launcher delivers only the events
    // asked for, and a listener around it hears nothing there. Its unit tests,
    // and a scan that refuses an event's name compared outside it. Well under
    // a second.
    "--test test/listen.test.mjs",
    // Lossless WebP read and written (scripts/lib/webp.mjs), for the
    // screenshot tools' animations: the files libwebp wrote, in
    // test/fixtures/webp, are read, and what the module writes it reads back,
    // a still picture and an animation's frames. No tree, no browser, under
    // a second.
    "--test test/webp.test.mjs",
    // Unit tests for the book's typesetter, book/typeset/, which the build
    // runs on its lanes to write the PDF book: the font reader
    // and its shaper on the committed static fonts, PDF's syntax for values,
    // the PDF writer, whose file is checked by its own cross-reference table
    // and read back with pdf-lib, and the reader of book.html, which refuses
    // what it has no rule for. No tree, no browser, well under a second.
    "--test test/typeset.test.mjs",
    // The gate runner's parts (scripts/run_gates.mjs, which runs every gate
    // of this list): the gates read from it, the order they start in, and
    // running them several at a time,
    // each gate's output whole when it ends, a failure and the timeout
    // reported. Its gates are small scripts written in the test. No tree, no
    // browser, a few seconds.
    "--test test/run-gates.test.mjs",
    // The client of the IDE automation protocol (scripts/lib/tb-automation.mjs):
    // the rows and counts its compileProject gives, which must read as the CDP
    // code's, its arguments' template, and the pipe client against a stand-in
    // server on a pipe of its own. No IDE, no tree, under a second.
    "--test test/tb-automation.test.mjs",
    // A regex that backtracks exponentially is a hang waiting for the
    // right input, and nothing that reads the site can see it: the corpus
    // passes until some page happens to contain the trigger, and then the
    // build stops rather than failing. Reads literals and every new
    // RegExp(...) whose arguments the source decides, since assembling a
    // pattern from constants would otherwise be a way out. Its own probes ride along
    // in the same run, so a green line cannot be a dead gate. No tree, no
    // browser, ~10 s.
    "scripts/check_regex_safety.mjs",
    // The pre-render rewrites in render.mjs run over RAW markdown, so none
    // of them knows what is code -- and this site's subject matter is code.
    // Such a rewrite can strip Liquid tags inside fences, lose an
    // admonition body's code indentation, percent-encode media-URL spaces
    // inside a fence or delete a YAML sample's closing ---. No other gate
    // catches it, because the damage is inside <code>.
    //
    // Tokenise, rewrite, re-tokenise, compare the literal regions. Its own
    // probes ride along, so a clean corpus cannot masquerade as a working
    // gate. No tree, no browser, ~2 s.
    "scripts/check_code_regions.mjs",
    // The page-count drift guard reports nothing on a healthy tree, so
    // every ordinary build sounds exactly like one whose guard has stopped
    // working. These probes make the other assertion, against a scratch
    // baseline file rather than the committed one. The first replays a
    // whole package lost to an exclude rule, which a guard that only knows
    // a floor cannot see. No tree, no browser, ~60 ms.
    "scripts/check_page_baseline.mjs",
    // The book-coverage warnings say nothing when every page has an entry
    // in docs\_book.yml -- in a part, or in left_out with a reason -- which
    // is also all a check that had stopped working would say. Without the
    // warnings, whole sections drop out of the PDF without a word.
    // These probes give each of the five findings a fault to report, on a
    // manifest and pages built in memory, so they mean the same against an
    // empty docs\. No tree, no browser, well under a second.
    "scripts/check_book_coverage.mjs",
    // Every NOTE and WARNING of a contributed package's section names the
    // test cases behind it in a marker, and each package test project under
    // test\package-tests is in order: its cases named, well formed, in
    // expect.json for the documented version and in its generated RunAll
    // module. Its probes run on inputs built in memory first. Sources only:
    // no tree, no install, well under a second.
    "scripts/check_package_tests.mjs",
    // Every callout labelled BETA <n> names what checks it in a marker, which
    // scripts\recheck_callouts.mjs runs on a new build, and every marker under
    // docs\ names a reproducer, lane, sample, error data file or LLVM probe
    // mode that exists. Its probes run on inputs built in memory first.
    // Sources only: no tree, no install, a few seconds.
    "scripts/check_callout_evidence.mjs",
    // Every page's Common Errors section is what scripts\errors.mjs write makes of the
    // run-time error data under errors\, and the data is in order. Its probes
    // run on inputs built in memory first. Sources only: no twinBASIC, no VB6.
    "scripts/check_errors.mjs",
    // The symbol index (tB/symbols.json) is read by the IDE help add-in,
    // and a build that indexes the reference cleanly says nothing about the
    // rules that did not fire on it. These probes assert each one against
    // the case that made it necessary: the .twin scanner's traps, the rules
    // that place a symbol on a page or heading, and the drift guard's
    // refusal of a URL the index has stopped publishing -- a reworded
    // heading moves its anchor, and an installed add-in keeps the old one.
    // Fixtures only: no tree, no install, ~100 ms.
    "scripts/check_symbol_index.mjs",
    // The scanners of twinBASIC source and of Attributes.md misread in
    // silence: a line read as the wrong kind is counted, generated or skipped
    // as that kind. These probes run the shared modifier list through all
    // three scanners, and assert the census's declaration kinds and the probe
    // generator's targets against the shapes each can get wrong. Fixed
    // inputs only: no tree, no install.
    "scripts/check_twin_parsers.mjs",
    // The attribute sweep asks the compiler where every attribute is legal, and
    // none of its failures announces itself: a wrong site skeleton reads as
    // "every attribute is refused here", an ignored control as a recognised
    // attribute, a refusal taken for an acceptance as a finding about the
    // compiler. The IDE is what cannot run here, so the parts that decide what an
    // answer means are probed on fixed inputs: no IDE, no tree, no install.
    "scripts/check_attribute_sweep.mjs",
    // Nothing else tests how a tool reads its command line, which is how a
    // value flag given no value can be read as NaN or as the next flag.
    // lib/cli.mjs's probes, then each tool's recorded command-line errors:
    // the tool runs with an IDE and a browser that do not exist, so a case
    // that gets past its command line fails rather than starting either.
    // No tree, no browser, no install, ~1 s.
    "scripts/check_cli.mjs",
    // impexp.mjs and impexp.py are one published tool in two languages, and
    // Tools-Compiler.md promises they print the same and write the same bytes. Both
    // built-in test suites must pass with the same names, and one sequence
    // of commands runs through each edition, comparing exit codes, output
    // and written files. Without Python it says SKIPPED and passes here;
    // in CI (CI=true) it fails instead. No tree, no browser, ~4 s, most of
    // it Python starting 30 times.
    "scripts/check_impexp_parity.mjs",
    // check_a11y.mjs injects a PATCHED axe bundle (plain-color-fields,
    // -26 % on a realistic page set). The patch asserts its substitution
    // targets, so an axe-core bump fails loudly; this catches the other
    // case, where the text still matches but the colour maths has changed.
    // The fingerprint gate cannot see that -- it compares `incomplete` as
    // a rule-id set.
    //
    // Needs a browser and any one built page (it loads /404.html from
    // docs\_site-offline\ and never touches its DOM), so run build.bat
    // first. Staleness does not matter here, which is why this does not
    // sit behind check_tree_fresh.mjs.
    "scripts/check_axe_patch_equiv.mjs",
    // WIP.EngineBoundary.md puts every tracked file in one class (engine,
    // twinBASIC plug-in or tool, harness, site), and the phases of
    // WIP.Engine.md move files by it. A file added without a row, a row whose
    // file is gone, or two rows that disagree would leave it quietly wrong.
    // Reads git ls-files and the table; its probes plant tables of their own.
    "scripts/check_engine_boundary.mjs",
  ],
  // The gates that read the built site: every one interrogates docs/ or the
  // tree built from it, so this is the set a content-only change needs.
  check: [
    // Every other gate of this set reads docs/_site-offline/ as it stands.
    // Edit a page, run them without rebuilding, and they audit the previous
    // build and pass. This refuses instead, naming build.bat; run_gates.mjs
    // runs it first and starts no other gate of the set if it fails.
    "scripts/check_tree_fresh.mjs",
    // Graphviz sizes its boxes from a width table; the browser paints the
    // text with a real font. Nothing in the build compares the two, so a
    // mismatch ships as a label hanging out of its box on a green build.
    // axe does not evaluate SVG <text> geometry either -- 27 labels were
    // overflowing on pages that had passed the full sweep.
    "scripts/check_dot_fit.mjs",
    // The accessibility scan reads a sample of the pages, so its page list
    // decides what it can report at all. This fails when the site grows a
    // markup construct no sample page carries -- the drift that let an
    // earlier six-page sample pass while 54 pages had violations in
    // constructs it never saw. No browser, ~1 s.
    "scripts/pick_a11y_sample.mjs --check",
    // A screenshot's declared size must be its pixels over its scale, or the
    // picture is blurred or stretched and the build, which checks only the link,
    // stays green. The screenshot tools set the sizes; this catches a hand edit.
    "scripts/check_shot_sizes.mjs",
    // axe-core in a browser, over the sample pages (lib/axe-scan.mjs), in both
    // themes and at a desktop and a phone width. It scans _site-offline/,
    // whose relative asset paths resolve from file://; _site/'s root-absolute
    // ones would render unstyled, and every colour-contrast result would mean
    // nothing. The longest gate, so run_gates.mjs starts it first. It is the
    // last of the set, so that CI runs it apart from the others, as a step
    // of its own after `--except check_a11y.mjs`, in the wrappers' order.
    "scripts/check_a11y.mjs",
  ],
};
