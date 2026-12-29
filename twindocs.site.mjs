// What the engine's gates and tools need to know of this site: the module
// scripts/lib/site.mjs loads from the project root and hands to them, and whose
// opening comment says what each part is. What the build needs to know is in
// docs/_config.yml.

import { ENGINE_GATES } from "./scripts/lib/gates.mjs";

// ---------------------------------------------------------------- the gates
//
// The gates test.bat and check.bat run, the one list of them: scripts/run_gates.mjs
// runs them (test.bat runs its set with `--set test`, check.bat with `--set check`,
// CI both); check_gate_lists.mjs compares the sets with Tools.md's two numbered
// lists, and check_ci_workflows.mjs reads a workflow step that runs the runner as
// the gates of the sets it names.
//
// The engine's own come first, from scripts/lib/gates.mjs, whose opening comment
// says what a gate may assume of the others. A new gate of this site goes into the
// set it belongs to here, with the reason for it above it, a line in Tools.md's
// list for that set and a row in WIP.Build.md's gate roster.

const gates = {
  // The tests the toolchain has to pass, and the reason they are apart from
  // the check set: a content edit cannot change what most of them say, so
  // writing a reference page should not pay for them. A gate belongs here if it
  // would still be worth running against an empty docs/.
  test: [
    ...ENGINE_GATES.test,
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
    // The client of the IDE automation protocol (scripts/lib/tb-automation.mjs):
    // the rows and counts its compileProject gives, which must read as the CDP
    // code's, its arguments' template, and the pipe client against a stand-in
    // server on a pipe of its own. No IDE, no tree, under a second.
    "--test test/tb-automation.test.mjs",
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
    // impexp.mjs and impexp.py are one published tool in two languages, and
    // Tools-Compiler.md promises they print the same and write the same bytes. Both
    // built-in test suites must pass with the same names, and one sequence
    // of commands runs through each edition, comparing exit codes, output
    // and written files. Without Python it says SKIPPED and passes here;
    // in CI (CI=true) it fails instead. No tree, no browser, ~4 s, most of
    // it Python starting 30 times.
    "scripts/check_impexp_parity.mjs",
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
    ...ENGINE_GATES.check,
    // A screenshot's declared size must be its pixels over its scale, or the
    // picture is blurred or stretched and the build, which checks only the link,
    // stays green. The screenshot tools set the sizes; this catches a hand edit.
    "scripts/check_shot_sizes.mjs",
    ...ENGINE_GATES.scan,
  ],
  // The site's gates that take longest, which run_gates.mjs starts early, after
  // the engine's own longest.
  longest: ["test/ide-folders.test.mjs"],
};

export default { gates };
