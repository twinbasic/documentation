// The engine's own gates: each is what follows `node` on its command line, with
// the reason for it above it. A site takes the ones it wants into its own lists,
// `gates` in twindocs.site.mjs at the project root, which are the lists that are
// run (scripts/lib/site.mjs): a gate that is only here runs nowhere.
//
// A gate runs beside the others, in an order run_gates.mjs decides, so it
// assumes nothing of another gate but what run_gates.mjs's PRECONDITIONS
// promise: check_tree_fresh.mjs has passed before any other gate of the check
// set starts. It writes only under a temporary folder of its own and listens
// on a port the system picks. A new gate of the engine goes into the list it
// belongs to here, a line in Tools.md's list for that set and a row in
// WIP.Build.md's gate roster (WIP.md, "The gates, and where their internals are").

import { engineRel } from "../../lib/repo-paths.mjs";

// Each gate is written from the engine's folder, and run from the site's root.
const fromRoot = (command) => command.replace(/(?:scripts|test)\/\S+\.mjs/, (file) => engineRel(file));
const lists = {
  // The tests the engine has to pass: each would still be worth running
  // against an empty source tree.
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
    // Unit tests for what the dev server sends: builder/static-files.mjs's answer to a miss,
    // and builder/live-reload.mjs's script, which a page's own Content-Security-Policy
    // would refuse without its hash. No gate runs the dev server. No tree, no browser,
    // well under a second.
    "--test test/serve.test.mjs",
    // Unit tests for builder/strftime.mjs, the footer's date formatter,
    // which no build calls today because no page sets a date for it.
    // No tree, no browser, well under a second.
    "--test test/strftime.test.mjs",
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
    // A regex that backtracks exponentially is a hang waiting for the
    // right input, and nothing that reads the site can see it: the corpus
    // passes until some page happens to contain the trigger, and then the
    // build stops rather than failing. Reads literals and every new
    // RegExp(...) whose arguments the source decides, since assembling a
    // pattern from constants would otherwise be a way out. Its own probes ride along
    // in the same run, so a green line cannot be a dead gate. No tree, no
    // browser, ~5 s.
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
    // Nothing else tests how a tool reads its command line, which is how a
    // value flag given no value can be read as NaN or as the next flag.
    // lib/cli.mjs's probes, then each tool's recorded command-line errors:
    // the tool runs with an IDE and a browser that do not exist, so a case
    // that gets past its command line fails rather than starting either.
    // No tree, no browser, no install, ~1 s.
    "scripts/check_cli.mjs",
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
  ],
  // The gates that read the built site.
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
  ],
  // The accessibility scan, apart from the other gates of the check set because
  // CI runs it in a step of its own after them all, so a site lists it last.
  scan: [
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

export const ENGINE_GATES = Object.fromEntries(Object.entries(lists).map(([name, list]) => [name, list.map(fromRoot)]));
