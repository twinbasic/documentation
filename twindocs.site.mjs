// What the engine's gates and tools need to know of this site: the module
// modules/twinDocs/scripts/lib/site.mjs loads from the project root and hands to them, and whose
// opening comment says what each part is. What the build needs to know is in
// docs/_config.yml.

import { ENGINE_GATES } from "./modules/twinDocs/scripts/lib/gates.mjs";

// ---------------------------------------------------------------- the gates
//
// The gates test.bat and check.bat run, the one list of them: modules/twinDocs/scripts/run_gates.mjs
// runs them (test.bat runs its set with `--set test`, check.bat with `--set check`,
// CI both); check_gate_lists.mjs compares the sets with Tools.md's two numbered
// lists, and check_ci_workflows.mjs reads a workflow step that runs the runner as
// the gates of the sets it names.
//
// The engine's own come first, from modules/twinDocs/scripts/lib/gates.mjs, whose opening comment
// says what a gate may assume of the others. A new gate of this site goes into the
// set it belongs to here, with the reason for it above it, a line in Tools.md's
// list for that set and a row in WIP.SiteBuild.md's gate roster.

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
    // Unit tests for what the twinBASIC plug-in gives the renderer and the search:
    // the callout labels, the `> [!ADDIN]` box and which names the search ranks
    // first, on inputs the corpus does not hold. No tree, no browser, well under
    // a second.
    "--test test/twinbasic-plugin.test.mjs",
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

// ---------------------------------------------------------------- the accessibility scan
//
// What modules/twinDocs/scripts/lib/axe-scan.mjs audits, and what modules/twinDocs/scripts/pick_a11y_sample.mjs
// holds the sample to.

const a11y = {
  // The pages the gate audits.  Not a hand-picked list any more: it is derived,
  // and modules/twinDocs/scripts/pick_a11y_sample.mjs --check fails the build when the site grows
  // a construct no page here covers.
  //
  // The first six are the original sample.  They were chosen once, by hand, and
  // by the time anyone measured, the site had moved underneath them: all six sat
  // between 2,175 and 2,694 elements against a site maximum of 5,231, and not one
  // had a table, an image, a disclosure widget or a video card.  Rules for those
  // constructs ran against nothing and reported a pass.  A full-site sweep
  // (modules/twinDocs/scripts/sweep_a11y.mjs, 3,476 audits) found six violation classes on 54
  // pages, every one of them in a construct the sample could not see.
  //
  // The rest close that gap, each earning its place:
  //
  //   Pipeline-Stages    the site's largest page (5,231 elements) and its
  //                      table-heaviest (35 tables, 109 <th>, 1,168 <code>).
  //                      Audit cost is super-linear in element count -- k = 2.73,
  //                      see builder/PLAN-axe-perf.md -- so this one page is 30 %
  //                      of the scan's audit time and is the only guard against
  //                      anything that degrades with page size.
  //   Features/index     callouts, footnotes, <sup>.  The footnote back-link is
  //                      what link-in-text-block caught.
  //   Menu/Window        images, <details>/<summary>, <kbd>.
  //   Videos/tB          the vendored video cards.
  //   Procedures-and-Functions   a bare index page: 1,157 list items, no prose.
  //
  // The site's 290 redirect stubs are deliberately absent, and cannot be added:
  // each carries `<script>location=...</script>`, which navigates before the
  // audit runs, so what axe walks is the redirect *target*.  A stub in this list
  // would silently be a duplicate audit of another page (measured: the stub for
  // /CustomControls.html and /Tutorials/CustomControls/index.html both report
  // 2,221 elements).  A page nobody sees for longer than 0 ms is not a page to
  // audit.
  //
  // Cost, measured across the full matrix: 18.7 s of audit against 6.3 s for the
  // original six -- 2.96x for thirteen pages instead of six, because cost tracks
  // element count super-linearly rather than page count.  Pipeline-Stages alone
  // is 26 % of it.
  samplePages: [
    "/index.html",
    "/tB/Core/Dim.html",
    "/tB/Modules/Interaction/index.html",
    "/Documentation/Development/BuildInfo.html",
    "/tB/Core/Select-Case.html",
    "/404.html",
    "/Documentation/Development/Pipeline-Stages.html",
    "/Features/index.html",
    "/tB/IDE/Reference/Menu/Window.html",
    "/Videos/tB.html",
    "/Reference/Procedures-and-Functions.html",
    // The only page in the site carrying both an IMPORTANT and a TIP
    // admonition, so it closes both gaps for one page load.  --propose names
    // two cheaper pages instead (Unicode-Support + Anchoring-Docking, 1,591 ms
    // against 1,736); the 145 ms is 0.9 % of the scan and buys a smaller
    // matrix.  Measured: 485/454/398/399 ms over the four theme x viewport
    // combinations.
    "/Features/Language/Generics.html",
    // The site's only page that stacks disclosures -- 30 against
    // Menu/Window's 4 -- and the only one where the target-size defect
    // class on <summary> is reachable. `.main-content summary`'s
    // min-height was guarded by nothing: reverted, this page reports
    // target-size x16 at the mobile viewport and no other page in the
    // site reports anything at all. Measured 272/236/229/215 ms over the
    // four combinations.
    "/FAQ.html",
    // The only diagram whose boxes link: its figure is a group of 78 links
    // rather than an image (builder/inline-diagram.mjs). Inlined as
    // role="img", as every other diagram is, it reports nested-interactive.
    "/Documentation/Development/Tools.html",
    // A callout with a label, `> [!NOTE] 1.0.29.0`: the cheapest page with one.
    // The tag keeps its title's colour only while it out-ranks the stylesheets'
    // bare `span { color }`, which differs between the themes. A label goes when
    // its defect is fixed, so --check names another page when this one loses it.
    "/tB/Packages/Contributed/TBMANLIB/ToolsCN.html",
    // The site's only download cards and its only theme `.btn` links: the
    // buttons' colour against the card in each theme, and target-size between
    // a card's buttons, which wrap onto two rows at the mobile viewport.
    "/Downloads.html",
  ],

  // Extra audits layered onto the page x theme x viewport matrix: each entry is
  // run at every theme and viewport, like an ordinary page, but with a state
  // applied first.
  //
  // Menu/Window is the host because it is already the sample's disclosure-widget
  // page, and because item count buys nothing here.  The obvious candidate was
  // Pipeline-Stages -- 72 items against this page's 14 -- but the defect class
  // is per-link geometry, which is identical for every item: the spacing between
  // two consecutive items does not change with how many follow them, and the
  // long labels that make Pipeline-Stages look like the stress case only *wrap*
  // at the mobile viewport, which makes a target taller and easier to pass.  It
  // is also the most expensive page in the sample.  Measured: both hosts catch
  // a reverted fix at both viewports (14 nodes here, 70 there), at 0.41 s per
  // audit against 1.28 s.
  //
  // One page is enough for the same reason -- the disclosure is structurally
  // identical on all 707 pages carrying it -- and if this page ever stops
  // carrying one, the state applier throws rather than quietly auditing nothing.
  //
  // Cost: 4 audits on top of 44, +7 % of the sample's audit time (2.64 s
  // against 39.8 s).  That is a within-run ratio deliberately -- absolute wall
  // times on this box moved between 18 s and 40 s for the same 44 audits across
  // runs, so a before/after difference of two runs measures the box, not the
  // change.  Same caveat as perf/ab-axe.mjs and its ~20 % resolution floor.
  //
  // content-details-open is hosted on FAQ.html, which the sample now
  // carries anyway, and it audits a DIFFERENT thing from the closed pass --
  // not a stronger version of it.  Measured with `.main-content summary`'s
  // min-height reverted: FAQ reports target-size x16 CLOSED at the mobile
  // viewport and zero OPEN, because opening the disclosures pushes the
  // summaries apart until the spacing allowance rescues them.  So the
  // closed audit is what guards that fix, and this state is what audits the
  // content behind the summaries -- 118 colour-contrast nodes at mobile
  // that nothing looked at before.  Neither substitutes for the other.
  stateAudits: [
    {
      filePath: "/tB/IDE/Reference/Menu/Window.html",
      state: "section-links-open",
    },
    {
      filePath: "/FAQ.html",
      state: "content-details-open",
    },
  ],

  // The one page audited with the whole nav. It sits four levels deep, so the
  // inserted tree's own branch is open there: expanders with aria-expanded="true"
  // and nested lists, which a page at the top level would not show. It is also
  // cheap and already the sample's disclosure-widget page.
  fullNavPage: "/tB/IDE/Reference/Menu/Window.html",

  // Construct families of this site's own markup, beside the engine's
  // (FAMILIES in modules/twinDocs/scripts/pick_a11y_sample.mjs, which says what each field is).
  families: {
    downloadCard: {
      re: /class="[^"]*download-card/g,
      min: 1,
      why: "color-contrast on the theme's .btn, target-size between a card's buttons",
    },
    // `> [!ADDIN]` (render.mjs's titledBox): text, links and key caps on the box's
    // grey tint, and a summary whose title is a span of its own.
    addinBox: { re: /class="ide-addin"/g, min: 1, why: "color-contrast on the add-in box's tint, summary naming" },
  },

  // Pages that stay in the sample whatever the cover says, each for a reason the
  // construct census cannot see.
  anchors: {
    "/index.html": "the home layout -- no sidebar-driven content, its own hero",
    "/404.html": "the error layout, and the site's cheapest real page",
  },
};

// ---------------------------------------------------------------- the freshness check
//
// What modules/twinDocs/scripts/check_tree_fresh.mjs compares a built tree with, beside docs/ and
// the engine.

const freshness = {
  // plugins/ holds the plug-ins docs/_config.yml names, which add tasks to the
  // build (builder/plugins.mjs). add-in/ is packed into the help add-in's project
  // file, which the build publishes, and scripts/impexp.mjs is both the module
  // that packs it and a download the build copies. test/package-tests/ and the
  // sample templates in test/example-projects/ make the package test projects the
  // build publishes, and a package's published tool is zipped with a copy of the
  // twinBASIC scanner, scripts/lib/twin-api.mjs and twin-declarations.mjs.
  sources: [
    "plugins",
    "add-in",
    "scripts/impexp.mjs",
    "scripts/lib/twin-api.mjs",
    "scripts/lib/twin-declarations.mjs",
    "test/package-tests",
    "test/example-projects",
  ],
  // The symbol index's URLs (plugins/twinbasic/symbol-baseline.mjs), rewritten by
  // any build that adds a heading. package-api.json is not here: the build reads
  // it, and it decides the bytes of tB/symbols.json. And the page count, which
  // page_baseline: in docs/_config.yml names, rewritten by a build that adds a page.
  ignoredFiles: ["symbol-baseline.json", "_page-baseline.json"],
  // The build writes the add-in's archive of the offline tree into Resources/HELP/
  // at its very end, and rewrites the add-in's copy of the symbol index whenever it
  // differs. Neither is an input: the add-in's project file is packed with the
  // index the build wrote, never with that copy.
  ignoredPaths: ["add-in/Resources/HELP", "add-in/Resources/SYMBOLS/symbols.json"],
};

// ---------------------------------------------------------------- the CI workflows
//
// What modules/twinDocs/scripts/check_ci_workflows.mjs reads, and the differences from the wrappers
// that are meant, each with its reason.

const workflows = {
  job: "build",
  files: ["checks.yml", "tbdocs-gh-pages.yml"],
  allowed: {
    // A wrapper gate CI leaves out. None: CI runs the gates through
    // run_gates.mjs, which runs every one, check_tree_fresh.mjs included, which
    // passes there since CI builds the tree in the same job.
    localOnly: {},
    ciOnly: [
      {
        script: "check_links_diff.mjs",
        args: "--case fixture --a script --b index",
        workflows: ["checks.yml", "tbdocs-gh-pages.yml"],
        why: "the standalone link checker against its fixture; no wrapper runs it (the step's comment in each workflow)",
      },
      {
        script: "check_links_diff.mjs",
        args: "--case fixture-built --case fixture-built-offline --a script --b fused",
        workflows: ["checks.yml"],
        why: "costs two builds, so it runs before a merge and not on every deploy (PLAN-REVIEW-c9f2dfe0-1b6922b.md, decision 1)",
      },
    ],
    buildFlags: {
      "tbdocs-gh-pages.yml": {
        "--url": "the Pages origin the deploy publishes to",
        "--baseurl": "the Pages base path the deploy publishes under",
      },
    },
    requiredBuildFlags: {
      "--no-fetch-assets": "CI must never download an asset (vendor-assets.mjs)",
    },
    forbiddenBuildFlags: {
      "--no-offline-archive":
        "the help add-in's project file, which the site publishes as a download, carries the archive of the offline " +
        "tree, and without it the add-in built from the download shows the pages from the website only " +
        "(offline-archive-step.mjs, addin-project.mjs)",
      "--no-pdf":
        "the build sets the PDF book from the PDF tree: the deploy publishes its volumes, and a pull request meets the " +
        "typesetter's refusals in the build (WIP.BookTypeset.md, Rules)",
      "--no-book":
        "the build sets the PDF book: the deploy publishes its volumes, and a pull request meets the typesetter's " +
        "refusals in the build (WIP.BookTypeset.md, Rules)",
    },
    requiredJobEnv: {
      NODE_OPTIONS: {
        value: "--test-reporter=dot",
        why:
          "node --test writes TAP, some twenty lines for each test that passed, when its output is not a terminal; " +
          "GitHub refuses NODE_OPTIONS through $GITHUB_ENV, so the job sets it (WIP.Build.md, A gate on CI prints what failed)",
      },
    },
  },
};

// ---------------------------------------------------------------- the gate lists
//
// What modules/twinDocs/scripts/check_gate_lists.mjs compares with the sets above: the page that
// owns the two numbered lists, and where a gate count stated in prose is checked.

const gateLists = {
  page: "docs/Documentation/Tools.md",
  folders: ["docs/Documentation", "modules/twinDocs/docs/Documentation"],
  also: ["README.md"],
};

// ---------------------------------------------------------------- the command-line cases
//
// The module, from the project root, with the recorded command-line cases of this
// site's own tools, which modules/twinDocs/scripts/check_cli.mjs runs with the engine's.

const cliCases = "scripts/lib/site-cli-cases.mjs";

// ---------------------------------------------------------------- the tooling
//
// This site's own scripts, whose regexes check_regex_safety.mjs reads beside the
// engine's.

const tooling = ["*.mjs", "scripts/**/*.mjs", "plugins/**/*.mjs", "eval/*.mjs", "wisdom/**/*.mjs", "indexer/**/*.mjs"];

export default { gates, a11y, freshness, workflows, gateLists, cliCases, tooling };
