---
title: Toolchain Tests
parent: Tools and Scripts
grand_parent: Documentation Development
nav_order: 3
permalink: /Documentation/Development/Tools-Toolchain-Tests
---

# Toolchain Tests
{: .no_toc }

Tests the build engine rather than the documentation: the engine's gates among those `test.bat` runs, which would still mean something with no page in the tree, and [`run_gates.mjs`](#run-gates), which runs every gate of `test.bat` and `check.bat`. The command-line conventions every tool shares are under [Command-line conventions](Tools#command-line-conventions).

Paths that start with `builder/`, `lib/`, `book/` or `perf/` are in the build engine's folder, [`modules/twinDocs/`](https://github.com/twinbasic/documentation/tree/main/modules/twinDocs).

* TOC goes here
{:toc}

## check_publish_policy.mjs
{: #check-publish-policy }

    node modules/twinDocs/scripts/check_publish_policy.mjs [--src <path>]

The gate on the publish allowlist. Everything under `docs/` that is not a page is copied into the published site verbatim, so the source tree's shape is the site's shape. [`builder/publish-policy.mjs`](Builder#module-map) lists the types that may be published, and the build enforces it at the source inventory and at each output tree's inventory. A finding there aborts the build instead of setting an exit code: a tree with a private key in it must not be left lying around.

A clean build shows only that nothing in `docs/` is refused, which an allowlist widened until it refuses nothing would show too. So this gate asserts the other half:

- named probes must stay refused: a `.bak`, a `.pem`, a `.docx`, a `.twin`, a `secrets.json`, a `Thumbs.db`, a frontmatter-less `.md`, an extensionless `LICENSE`, a dotfile;
- six must keep publishing: `.png`, `.PNG`, `.woff2`, `.txt`, `.html`, `CNAME`;
- `bundle_extra` exemptions stay scoped to the exact declared path, not the extension everywhere;
- the [help add-in's project file](Tools-Build#the-help-add-ins-project-file) publishes from the output trees at its declared path, and a `.twinproj` nowhere else;
- `SOURCE_EXTENSIONS` and `BUILD_EXTENSIONS` stay disjoint. Folding them together would make a stray `docs/secrets.json` publishable without failing any other assertion;
- `publish_types:` in `_config.yml` adds only the types it names, and `docs/_config.yml` does not set it, since each type it names publishes every such file.

It also checks the refusal *message* for a `.md`, which says the opening `---` must be the first line. That advice is right only because the other likely causes are handled elsewhere: a UTF-8 BOM is stripped before parsing, and malformed YAML aborts with its own error. All three behaviours are asserted against real files.

No browser, no built tree, ~40 ms. Run it after touching `builder/publish-policy.mjs`. Each failed assertion is named.

Exit codes: **0** every assertion held, and the source tree holds no file the allowlist refuses; **1** an assertion failed, or the source tree holds a file the allowlist refuses; **2** the gate could not run: a refused command line, or a crash.

## check_regex_safety.mjs
{: #check-regex-safety }

    node modules/twinDocs/scripts/check_regex_safety.mjs [--census] [--self-test]

Refuses a regex that can backtrack exponentially. Parses every `.mjs` under `builder/`, `scripts/`, `lib/`, `book/`, `eval/`, `wisdom/` and `indexer/` with acorn and classifies each pattern with [recheck](https://makenowjust-labs.github.io/recheck/). No browser, no built tree, a few seconds.

**It reads regex literals and every `new RegExp(...)` whose arguments can be resolved from the source.** Patterns built from shared fragments --- `const NUM = "..."; new RegExp(`${WRAP}${NUM}`)` --- are checked too. `--census` lists a construction it cannot resolve, with the reason --- *a function parameter, check the call sites*, *a `let`, so its value is not fixed* --- so the blind spot is a short list.

**Most patterns are settled by their structure alone.** Exponential backtracking needs an unbounded loop (`*`, `+`, `{n,}`) that can match one text in two ways. A pattern whose every unbounded loop repeats a fixed sequence of characters and classes cannot have it, and `modules/twinDocs/scripts/lib/regex-structure.mjs` proves that without recheck. Recheck analyses the rest. `--census` sends it every pattern, so that each is classified as safe or polynomial, and takes much longer.

**An exponential regex does not fail a build, it stops one.** The corpus passes until a page contains the trigger; then a worker sits inside `String.replace` and never returns, and the build prints its last line. `VOID_TAGS_RE` in `builder/render.mjs` shipped that way, triggered by two ordinary alt strings (`Line/Column`, `/Packages/WinDevLib`). The [stall watchdog](Building#when-a-build-stops) ends such a run after two minutes and names the wedged task and its pages, but does not make the regex safe. This gate checks the regex instead of waiting for content to trigger it.

**When it refuses one**, the report gives the file, the line, the pattern, and a **witness**: an input that makes the pattern blow up. Keep it, and paste it whole into a scratch `re.test(witness)` to watch the fault and, after the rewrite, to confirm the fix. A shortened witness may not trigger it: one 492-character witness ran for more than 30 seconds, while its first 70 characters returned in under a millisecond.

The cause is always the same: **two parts of the pattern can match the same character**. One run of input can then be divided between them in exponentially many ways, and a failing match tries every division. `VOID_TAGS_RE` spelled a void tag's attribute list as `(?:\s+[^>/]+...)*`, and `[^>/]` matches a space as `\s` does. Narrowing the class to `[^\s>/]` did not help: it still matches `"`, `'` and `=`, so an attribute could be taken by the name class or by the quoted-value alternative.

**The fix is to stop describing the structure between the delimiters.** Both regexes are now `<(br|hr|...)\b([^>]*)>`, and the attributes are handled afterwards in ordinary JavaScript, which cannot backtrack. `[^>]*` and the `>` after it share no character, so there is no division to try. **Do not reintroduce a per-attribute sub-pattern in either one.**

The gate fails on **exponential only**. About a fifth of the patterns are polynomial, nearly all the ordinary `<tag[^>]*>` shape on bounded input, and failing them would mean fifty findings. Ignore the `degN` a census prints: the native backend and the pure-JavaScript fallback disagree on it, though both agree on exponential-or-not.

Three sets of probes run in every pass, not only behind `--self-test`. One holds regexes with known answers in both directions, including the three this repository shipped. One covers the folding: constructions that must resolve to an exact pattern, and others that must be refused with a reason. One covers the structural proof: patterns it must settle, and patterns it must leave to recheck.

A probe that comes back wrong is a 1, like a finding. A failure to do the job at all --- a file that would not parse, a regex that could not be analysed, or that recheck gave no answer for in 30 seconds, a crash --- is a 2, and a 2 wins over a 1 in one run. That is the [convention for a gate's exit codes](Extending#conventions).

Exit codes: **0** no regex can backtrack exponentially (with `--self-test`, every probe was classified correctly); **1** a regex can backtrack exponentially, or a probe came back wrong (also `--self-test`); **2** the gate could not run, and 2 wins over 1: a refused command line, a file it could not parse, a regex it could not analyse, or a crash.

## check_code_regions.mjs
{: #check-code-regions }

    node modules/twinDocs/scripts/check_code_regions.mjs [--verbose] [--self-test]

Verifies that no pre-render rewrite in `builder/render.mjs` alters the contents of a code fence, an indented code block or an inline code span. Tokenises every markdown file under `docs/` and in the folders of `source_folders:` with `pages: true`, applies the real rewrite chain, re-tokenises, and compares the code regions in order. No browser, no built tree, a couple of seconds.

The list of files comes from `lib/markdown-files.mjs`, which never enters the build's output trees, so a running `serve.bat` cannot fail the gate by rewriting `docs/_serve` mid-walk.

The rewrites run over **raw markdown**, before markdown-it parses anything, so none can tell prose from code --- and this site's subject matter is code. A rewrite without a code guard can print `If` / `ElseIf` / `Else` bodies flush left, drop the blank line between two examples, percent-encode a link's argument list inside a fence, or delete a YAML sample's closing `---`. **No other gate can see any of it.** The damage sits inside `<code>`, and the link, integrity, publish and accessibility checks all pass over it.

Probes run in every pass, each a defect this repository shipped; a passing run prints how many of each kind it ran. They import the rewrite chain instead of reconstructing it, so removing the code mask from one rewrite changes what the gate runs.

The admonition probes test the mirror fault, which the region comparison cannot see: **a rewrite that misreads what is code can also fail to fire on real prose**, and the regions still come back identical. `Reference/Attributes.md` shipped all six of its admonitions as the literal text `[!NOTE]` this way: a `[Description(...)]` sample held two fence markers in a twinBASIC string literal, the fence stasher closed the surrounding fence on them, and every later pairing was off by one.

Probes hold the rewrites over every page's rendered HTML, `render.mjs`'s `applyPostRenderRewrites` and `template.mjs`'s `injectAnchorHeadings`. A `<pre>` or `<code>` written as raw HTML must come through as written, and a match outside it must still be rewritten.

Each page's [markdown copy](Building#markdown-for-agents) is compared with its source the same way. The gate makes the copy with a link resolver of its own that rewrites every link the copy's scan finds, so a link found inside code shows as an altered region. Probes hold both directions on shapes no page has: a comment, a link and a placeholder inside a fence, a code span or an indented code block stay, and the ones beside them are rewritten.

The gate also covers `lib/markdown.mjs` and `lib/frontmatter.mjs`, the modules that tell the tools what in a page is code and where its frontmatter ends. On every page the sweep checks that `blockRegions`, which parses blocks only, finds exactly the fences, code blocks and HTML blocks of a full parse. More probes check that:

- the rewrite chain leaves alone a fence that only the site's parser finds, and an admonition written inside one;
- the build's check of `{{tbdocs:<name>}}` count names skips names in code and gives an unknown one's line in its file;
- the `{{tbdocs:size:<path>}}` and `{{tbdocs:packageTestRows}}` placeholders are expanded outside code, in a raw HTML block and on a table line, and refused, at their line, for a path the build does not publish or cannot size; a file the build packs while the pages render is accepted without a size, and its page is named as one that renders once the size is known;
- `discover` names the page and line of `title: Input #`, and says nothing about a quoted value;
- [`convert_em_dash_separators.mjs`](Tools-Build#convert-em-dash-separators), which rewrites page source by hand, converts prose and nothing else.

`--verbose` prints the first few altered regions of each failing file, before and after. `--self-test` replaces the normal run: it de-indents the body of one small fence by hand and passes only if the comparison notices. That shows the comparator can still see a change, and nothing more.

[When `test.bat` fails in `check_code_regions`](Extending#code-regions-altered) says what to change.

Exit codes: **0** no code region was altered, and every probe passed (with `--self-test`, the comparison detects the altered region); **1** a code region was altered, a probe failed or the two parses disagree (with `--self-test`, the comparison missed the altered region); **2** the gate could not run: a refused command line, or a crash.

## check_gate_lists.mjs
{: #check-gate-lists }

    node modules/twinDocs/scripts/check_gate_lists.mjs
    node modules/twinDocs/scripts/check_gate_lists.mjs --verbose
    node modules/twinDocs/scripts/check_gate_lists.mjs --self-test

Two checks in one. First, it verifies that the two numbered gate lists --- [`check.bat`](Tools#checkbat) and [`test.bat`](Tools#testbat) --- name the same scripts, in the same order, as the two sets of `twindocs.site.mjs` that the wrappers run, that each section's stated step count matches its own list, and that each wrapper runs its own set through [`run_gates.mjs`](#run-gates) and no gate beside it. Second, it sweeps `README.md` and every page under `docs/Documentation/` for a gate count stated in prose, and fails on any that disagrees with the set. Pure text: no browser, no built tree, well under a second.

- **The gate list is the source of truth**, not the prose. Pages compared only with each other could agree and both be wrong.
- **[Tools and Scripts](Tools) owns the lists**, and the gate reads them from that page alone. Every other page cites its entries rather than restating them.
- **The sweep reads per section, not per line.** A count is often stated in a section whose only mention of the wrapper is the command line under its heading.

When it fires on a count that is merely a subset --- *three cheaper gates run first* --- delete the number instead of correcting it. The command block or the linked list beneath it already states the count, and a number nothing derives goes stale. The script's header names what the sweep deliberately does not see.

Its probes run in every pass. Some are wrong gate lists; the rest cover the sweep, with count sentences as real pages word them, which must be reported, and correct ones, which must not. One puts a heading-shaped line in a code fence inside a wrapper's section, as in [Wisdom](Wisdom)'s `staging.md` example. Such a line starts no section.

Exit codes: **0** the sets match the gate lists, each wrapper runs its set, every stated count agrees, and every probe passed; **1** a list or a stated count disagrees, or a probe failed; **2** the gate could not run: a refused command line, or a crash.

## check_ci_workflows.mjs
{: #check-ci-workflows }

    node modules/twinDocs/scripts/check_ci_workflows.mjs

The same question as [`check_gate_lists.mjs`](#check-gate-lists), asked of the two CI workflows, which nothing else reads. It requires that:

- `checks.yml` and `tbdocs-gh-pages.yml` each run every gate [`test.bat`](Tools#testbat) and [`check.bat`](Tools#checkbat) run, with the same arguments and in each wrapper's own order;
- the two workflows run the same gate steps in the same order;
- each workflow's build passes every argument [`build.bat`](Tools#buildbat) passes, plus `--no-fetch-assets`, and never `--no-offline-archive`, because the help add-in's project file that CI publishes would then hold no [help archive](Tools-Build#the-help-archive);
- each workflow's build job sets `NODE_OPTIONS: --test-reporter=dot`, so that a `node --test` step prints a dot for each test and the failures in full, where it would otherwise print TAP, many lines for each test that passed. GitHub refuses `NODE_OPTIONS` from a step through `$GITHUB_ENV`, so the job's `env:` is where it can be set.

Without this gate, a dropped step, a gate added to a wrapper and never to CI, or a lost `--check-audit-index` would leave CI green over a check it had stopped making.

The gates both workflows share are one composite action, `.github/actions/run-gates/action.yml`. The gate reads a workflow step that uses a local action as that action's own steps, and a step that runs [`run_gates.mjs`](#run-gates) as every gate of both wrappers, which is what that tool runs. A local action it cannot read is a finding.

`workflows.allowed` in `twindocs.site.mjs` lists the intended differences, each with where it is recorded:

- the two `check_links_diff.mjs` fixture steps run only in CI, one of them only in `checks.yml`;
- the deploy build adds `--url` and `--baseurl`.

CI may interleave the two wrappers' gates, as long as each wrapper's own order holds. Anything else is a finding, and so is an allowance that no longer matches anything.

Its probes run in every pass. Each plants one defect in a small synthetic set of wrappers, workflows and actions --- a missing gate, a step no wrapper runs, two gates swapped, changed arguments, a build flag lost or added, a gate missing from the shared action, a workflow that stops calling it --- and requires exactly the findings it should produce. Pure text: no browser, no built tree.

Exit codes: **0** both workflows run every gate the wrappers run, and its own probes pass; **1** a workflow differs from the wrappers (a finding is listed), or one of its probes failed; **2** the gate could not run: a refused command line, or a crash.

## run_gates.mjs
{: #run-gates }

    node modules/twinDocs/scripts/run_gates.mjs [--set test|check|all] [--only <gate>] [--except <gate>] [--jobs <n>] [--timeout <seconds>] [--no-drover] [--list]

Runs the gates, several at a time, and prints each gate's output whole when it ends. The gates are listed in `twindocs.site.mjs` at the repository root, in two sets, each gate with the reason for it; the build engine's own gates come from `modules/twinDocs/scripts/lib/gates.mjs`, which that file takes in: [`test.bat`](Tools#testbat) runs the test set with `--set test`, [`check.bat`](Tools#checkbat) the check set with `--set check`, and both CI workflows run both sets, the default.

- **`check_tree_fresh.mjs` runs first, alone.** If it fails, no other gate starts, since every gate of the check set would read a stale tree and pass.
- **The longest gates start next,** in an order the script names, then those `twindocs.site.mjs` names in `gates.longest`, since a long gate started last makes the whole run as long as it. The closing line names the longest gates of the run, so that the order can be kept in step. A name in either that is no gate is refused.
- **Every gate runs to its end, whatever another does,** so one run reports every gate that fails. A gate still running at `--timeout` (900 s) is ended, with every process it started, and fails.
- **Where it runs.** On CI, as many gates at once as the runner has logical CPUs; a gate that passed is a folded group of the log, one that failed an error annotation. On a machine where Drover is available, under Drover, as `jobs/gates.job.json`: each gate is a unit, and the machine's scheduler decides how many run at once beside other work. Otherwise, or with `--no-drover`, as many at once as `--jobs` says, by default the logical CPUs.
- **`--only <gate>` and `--except <gate>`** narrow the gates of the sets to the ones named, or leave the ones named out; each repeats, and a name is a gate's script file name (`check_a11y.mjs`) or a test file's path. `check_tree_fresh.mjs` still runs first whenever its set is chosen. CI uses them to run [`check_a11y.mjs`](Tools-Site-Checks#check-a11y) in a step of its own, after the other gates, so that its audits have the processors to themselves. [`check_ci_workflows.mjs`](#check-ci-workflows) reads them.
- **`--list`** prints the gates in the order they start, and runs none.

Since every gate runs beside others, a gate writes only under a temporary folder of its own and listens on a port the system picks.

Exit codes: **0** every gate passed; **1** a gate failed, was ended at the timeout, or did not run because `check_tree_fresh.mjs` failed; **2** the gates could not run: a refused command line, a gate list the script cannot read, a fault of the Drover run, or a crash.

## check_lint.mjs
{: #check-lint }

    node modules/twinDocs/scripts/check_lint.mjs
    node modules/twinDocs/scripts/check_lint.mjs --staged

Runs Biome, pinned to an exact version, over the tooling: `builder/`, `scripts/`, `lib/`, `book/`, `plugins/`, `eval/`, `wisdom/`, `indexer/`, `test/` and the site's scripts in `builder/themes/docs/assets/js/`, less the exceptions that `biome.jsonc` lists and explains. There are two such files, which Biome reads in one run: `modules/twinDocs/biome.jsonc` for twinDocs, and the one at the repository root for the rest. It runs `biome check`, which lints and checks formatting in one pass. No browser, no built tree, a fraction of a second.

The lint rules are Biome's correctness and suspicious groups, which find defects; none is about style. Each `biome.jsonc` names the few it turns off and the one it adds, `noUndeclaredVariables`, each with its reason. It declares the page globals --- `axe`, `Paged` --- only for the files whose code runs in that page.

Style belongs to the formatter, configured in the same files. A file it would change is a finding, and `npx biome format --write` fixes it. A literal table laid out by hand keeps its layout under a `// biome-ignore format:` comment with a reason.

**Warnings fail as well as errors.** Biome reports an unused import or variable as a warning and exits 0, so a plain `npx biome lint` passes a file full of them. The gate also refuses to pass when Biome could not lint. Biome exits 1 for a broken `biome.jsonc`, as it does for a finding, and 0 for a scope that matches no script at all. The gate reads the summary Biome writes beside its usual output to tell these apart.

Lint before every commit that touches one of those folders, or let the pre-commit hook do it. `.githooks/pre-commit` runs this gate with `--staged` on the scripts the commit adds or changes, as they are in the working tree, and runs nothing else. Biome skips staged scripts its scope excludes, and a commit that stages no script returns before Biome starts. Enable the hook in a clone with:

    git config core.hooksPath .githooks

A clone without the hook is still checked, because `test.bat` and both CI workflows run this gate over the whole scope. `.git-blame-ignore-revs` lists the commit that first applied the formatter, so that `git blame` looks through it. GitHub reads that file by itself; a clone must be told to:

    git config blame.ignoreRevsFile .git-blame-ignore-revs

`npx biome lint --write` applies the fixes Biome marks safe. The fixes it offers for an unused import or variable are marked unsafe and need `--unsafe` as well, so read the diff after applying them.

Exit codes: **0** Biome found nothing (with `--staged`, also when no script is staged, so nothing was linted); **1** Biome found an error or a warning, or a file the formatter would change; **2** the gate could not lint: a refused command line, git or Biome failing to run, Biome checking no script over the whole scope, or a crash.

## search.test.mjs
{: #search-test }

    node --test modules/twinDocs/test/search.test.mjs

Unit tests for the site search, run by Node's own test runner. The first group builds search entries from small synthetic pages through `builder/search.mjs` and checks what each entry holds: the split at headings, the folding of generic sections such as See Also into the member they belong to, index marks, the join with the symbol index, and identical output from one build to the next. The build's own check sees only which URLs the index covers. A render worker packs its entries' text once, for `search-data.json` and for the workers that build the search index, so the group also checks that the file assembled from the packed text is each entry as `renderEntryString` writes it, that a worker reads back the fields it packed, and that the labels settle the same with the keys a worker worked out.

The rest guard that the search page agrees with the build. The build writes the index (`builder/search-index.mjs`), and the page under `builder/themes/docs/vendor/just-the-docs/` and its offline copy, which `builder/themes/docs/offline-js.mjs` makes, only load and query it. So the tests check:

- the page splits text into words as the build does, and writes a name or an index term as the build does;
- the page's query code and the replica in `modules/twinDocs/scripts/lib/search-query.mjs` still agree;
- the page and its offline copy take the entries and the index from the one file the build writes, and an index the page loads answers as the build's does.

No browser, no built tree, about a second.

Exit codes: **0** every test passed, **1** a test failed.

## search-index.test.mjs
{: #search-index-test }

    node --test modules/twinDocs/test/search-index.test.mjs

Verifies the search index the build writes. The build makes the index in slices on its lanes, merges what they make and writes it as lunr's own JSON (`builder/search-index.mjs`). lunr has no way to merge two indexes, so this test builds a fixture with lunr itself and in one, two, three, seven and more slices than entries, and requires the same bytes each time. It also runs the steps as the build runs them: each slice's entries read from the chunks the render workers packed, some of whose entries were dropped since, and the totals read from the `SharedArrayBuffer` the lanes are sent. The fixture holds what the merge has to get right: words that look like numbers, words only a later slice meets, empty fields, HTML entities and hand-marked index terms. It also checks that the slices hold every entry once and in order, that an index loaded from the file answers as lunr's does, that `search-index.json` holds the search entries and their index and nothing else, and that the offline tree's `search-index.js` holds the same.

No browser, no built tree, about a second.

Exit codes: **0** every test passed, **1** a test failed.

## render.test.mjs
{: #render-test }

    node --test modules/twinDocs/test/render.test.mjs

Unit tests for the markdown-it plugins in `builder/render.mjs`, run by Node's own test runner through the site's own `createMarkdownIt`. The build compares whole pages, so a plugin that is wrong only on input no page holds passes it. These tests give each plugin such input.

They cover the ellipsis plugin, which keeps the dots past the third in a run such as `....`, next to code spans, dashes, guillemets, quotes and autolinks. They also cover the offline tree's URL rewrite in `builder/offline-rewrite.mjs`, for a link to a file only the website holds:

- a link the offline tree holds becomes page-relative;
- a link only the online tree holds becomes the website's absolute URL (with the base path, and encoded) and is not counted as unresolved;
- a link in neither tree stays as written and is counted.

And they cover the links of a page's [markdown copy](Building#markdown-for-agents): a `tb:` shortcut, a path from the source file's folder, a path from the page's URL, a `redirect_from:` alias, a folder-style page, the home page and a reference definition each go to the copy of the page they reach, with their fragment; an image, a fragment of the page itself, another site, a path that is no page and a footnote's text stay as the HTML has them. Each runs twice: with the main thread's link tables, which hold the pages, and with a worker's, which hold the stubs `serializeLinkTables` ships.

No browser, no built tree, well under a second.

Exit codes: **0** every test passed, **1** a test failed.

## plugins.test.mjs
{: #plugins-test }

    node --test modules/twinDocs/test/plugins.test.mjs

Unit tests for `builder/plugins.mjs`, the interface through which a site adds its own work to the build (see [Writing a plug-in](Extending#writing-a-plug-in)). The build loads one plug-in, which is in order, so it never reaches a refusal.

They give it small plug-ins of their own, and check:

- a config that names no plug-in, and one that names several, which load in its order;
- the refusal of a module that is no plug-in, and of a name, task, lane handler, option or written file that already exists;
- where a plug-in's task goes among the builder's, and which of the builder's tasks wait for it;
- the IDs of the lane handlers, which follow the builder's own;
- the URLs a plug-in gives the pages, the page it leaves out, and the URLs that are refused;
- that every plug-in's own check runs, also after one has failed.

One test loads the plug-ins that `docs/_config.yml` names.

No browser, no built tree, well under a second.

Exit codes: **0** every test passed, **1** a test failed.

## theme.test.mjs
{: #theme-test }

    node --test modules/twinDocs/test/theme.test.mjs

Unit tests for `builder/theme.mjs`, the interface to the site's theme (see [Writing a theme](Extending#writing-a-theme)), and for the bare theme, which draws the pages of a site that names none. This site uses the docs theme, so its build reaches neither the refusals nor the bare page.

They check:

- what `theme:` may be, and the refusal of an unknown name and of a module that is no theme;
- that a file of the site's own is used in place of the theme's asset at the same path;
- that the site's `_sass/` comes before the theme's own folders, and that a partial there replaces the theme's;
- the folders `serve.bat` watches, and the assets the offline tree does not have;
- the bare page, and its canonical link, which only the online tree states;
- that no Copy button and no figure bar are written for a theme that cannot run them.

No browser, no built tree, about a second.

Exit codes: **0** every test passed, **1** a test failed.

## source-watch.test.mjs
{: #source-watch-test }

    node --test modules/twinDocs/test/source-watch.test.mjs

Unit tests for `builder/source-watch.mjs`, through which `serve.bat` hears that a source file changed. A rebuild writes thousands of files under `docs/_serve/`, inside the folder being watched, and on Windows so many changes overflow the watcher and hide the author's own. The module therefore never watches an output tree.

On a small tree in a temporary folder, they check that:

- an edit is reported in the root, deep in a folder, and while an output tree is being written;
- no file of the output tree is reported;
- a folder made later is watched, and one that is deleted and made again.

No browser, no built tree, about two seconds.

Exit codes: **0** every test passed, **1** a test failed.

## serve.test.mjs
{: #serve-test }

    node --test modules/twinDocs/test/serve.test.mjs

Unit tests for what the dev server sends: `builder/static-files.mjs`, which answers its requests, and `builder/live-reload.mjs`, whose script reloads the page after a rebuild. No other gate runs the dev server.

They check that:

- the script goes before the page's last `</body>`;
- where a page's Content-Security-Policy lists the scripts it allows, the script's hash is added to the list, and the page's own entries stay;
- a miss is answered with the page named for it and status 404, or with a line of text when there is none;
- a folder's URL redirects to the form with a trailing slash.

No browser, no built tree, well under a second.

Exit codes: **0** every test passed, **1** a test failed.

## strftime.test.mjs
{: #strftime-test }

    node --test modules/twinDocs/test/strftime.test.mjs

Unit tests for `builder/strftime.mjs`, which formats the "Page last modified" line in a page's footer. No page sets `last_modified_date`, so no build calls the formatter and the build's output cannot catch a fault in it. These tests call it directly: the site's own format, the day of the year, an unknown token and a value that is not a date. No browser, no built tree, well under a second.

Exit codes: **0** every test passed, **1** a test failed.

## discover.test.mjs
{: #discover-test }

    node --test modules/twinDocs/test/discover.test.mjs

Unit tests for `builder/discover.mjs` and `builder/discover-read.mjs`, which make the source tree's inventory: the pages, the static files and the sizes of the pictures that come in two themes. The build reads the tree in pieces on its lanes and compares its output with the last commit's, on the site's own tree and its own piece count. A fault that those do not reach passes it. These tests read a small tree of their own, under the temp folder:

- the inventory is the same in any number of pieces, and from `discover()`, which the other tools call;
- the pages are sorted by file name and then by path, the static files by path, with the `bundle_extra` files after them;
- a `.md` file with no frontmatter is a static file, and an excluded file is in neither list;
- a folder of `source_folders:` with `pages: true` gives pages at their paths under its `dest`, and its diagrams' SVGs are there too; the gates that read the pages' sources find its pages;
- two files, or two pages, with one path in the site are refused;
- a picture pair's sizes are read, including a pair whose dark picture is a `bundle_extra` file, and a file that is not a PNG gives no entry;
- an unquoted frontmatter value that ends in `#` is reported by the piece that read it, and frontmatter that does not parse names its file.

No build, no lanes, well under a second.

Exit codes: **0** every test passed, **1** a test failed.

## build-speed.test.mjs
{: #build-speed-test }

    node --test modules/twinDocs/test/build-speed.test.mjs

Unit tests for the modules of [`build_speed.mjs`](Tools-Build#build-speed) that read what another part of the tooling writes. The tool takes a build's times from its Gantt chart, since the build writes no timings file. A change to how `builder/gantt.mjs` draws the chart would not fail the tool: it would report other numbers. The tests draw a chart from timings of their own with the build's writer and read the same times back:

- the first render, the end of the render and the end of the chart, in a build of seconds and in one of minutes;
- a main-thread task by its label, and nothing for a name the chart has not;
- a chart with no render, and a file that is not a chart, which is refused.

They also test the reading of a V8 CPU profile: a function's time includes what it calls, a function that calls itself is counted once, and a name with no sample is reported.

Exit codes: **0** every test passed, **1** a test failed.

## typeset.test.mjs
{: #typeset-test }

    node --test modules/twinDocs/test/typeset.test.mjs

Unit tests for the book's typesetter, the modules under `book/typeset/`. The build runs it on its lanes to write [the PDF book](Tools-Build#the-pdf-book). Setting the whole book exercises only the constructs the book holds that day, so each test sets a small book or a single block written in the test.

- **The font reader.** On the static fonts committed under `book/fonts/`, a run of text becomes the glyphs it should: `office` has the ligature for its three middle letters, `A` and `V` are kerned together, every glyph of the monospaced face advances alike, and a character the font lacks is glyph 0. A family, weight or style the book has no font for is refused, and the message names the script that makes one.
- **PDF's syntax for values.** A number has no exponent and at most three decimals, a name escapes the characters it cannot hold, and a text string is a literal where it is ASCII and UTF-16 otherwise.
- **The PDF writer.** One small document holds text in two fonts, a rectangle, a line, a picture drawn twice, both kinds of link and an outline with a folded entry. The file holds its streams as objects of their own and every other object in an object stream. The tests follow its cross-reference stream to every object of either kind, and check that writing it twice gives the same bytes. A document with more objects than one object stream holds has several, and pdf-lib finds the objects in each. The tests then read the first document with pdf-lib: the page sizes, each link's rectangle and target, the outline's counts, the fonts' kinds, the text a ligature stands for, and the picture, which is in the file once. The embedded TrueType program has the checksum a font file needs, keeps the outline of a glyph the document draws and drops one it does not.
- **The reader of `book.html`.** The typesetter knows one closed vocabulary of sections, blocks and inline content, the one the book's build writes. On small books written in the test, the reader gives each kind of section and block, settles white space as HTML does and keeps it in code, and resolves a page's link to its own top. It refuses a book that holds a tag, a class, an attribute or a nesting it has no rule for, an id on two elements, or a link into the book that goes nowhere, and the tests check that each such fault is reported with the page and the heading it follows.
- **Lines.** Text is set in lines no wider than asked, which end at a space, after a hyphen between letters, or after a slash before a letter. A word wider than a line is cut. Code in a line of text is one tinted box in the weight of the text round it, and is cut only where it is wider than a whole line. A character the text's face lacks is drawn in another face of the book, and one that no face has is reported. A line of code keeps its white space, with a tab going to the next stop, and the lines after its first can be set narrower than the first.
- **Pages.** Rows are placed with the larger of the two spaces between them and none at the top of a page. A heading stays with what follows it, a callout moves to the next page whole where it fits on one, and a table's head is placed again on each page the table goes on to. A row taller than a page is reported.
- **Blocks.** A heading looks as its depth in the page says and is listed in the bookmarks down to the fourth level. A paragraph keeps two lines together at its start and at its end. A list's items stand in from their markers. The list of a page's own headings, which the build writes where the page asks for one, is read as that list and takes no room, since the bookmarks list the same headings; none of its ids is a place in the book. A code block and a callout have a frame whose padding is rows of its own. A line of a code block that is too long for the block continues in further lines: each begins with a mark under the first letter of the line, its text follows the mark, and the line stays on one page with them. The mark is a drawn arrow and not a character, so text copied from the code has nothing added to it. A table's columns share its width.
- **Drawings.** The data of an SVG path is read as moves, lines, curves and closings, with relative commands, the short forms and arcs worked out. A drawing's groups, polygons, paths, text and links are read from its top left corner, and an element or a colour beyond those is reported. A callout's icon is drawn in the callout's colour, and a diagram in the middle of the column with its text in the book's font.
- **A small book.** A book with a title page, front matter, a part, a chapter divider and a chapter of two pages is set whole. The tests read the file with pdf-lib: the pages, the link that goes to another page, the link that opens an address, and the bookmarks with their nesting and the folded part. Setting it twice gives the same bytes. Setting one section alone leaves out the link that goes outside it.

No browser, no built tree, well under a second.

Exit codes: **0** every test passed, **1** a test failed.

## run-gates.test.mjs
{: #run-gates-test }

    node --test modules/twinDocs/test/run-gates.test.mjs

Unit tests for the parts of [`run_gates.mjs`](#run-gates):

- **The list.** The gates of the sets named are read in their order, each with its command line split as the runner passes it to Node, and an entry that is not a gate's command line is refused. A line that runs the runner is read as the sets its `--set` names, as the wrapper and workflow checks read it, and is never itself a gate.
- **The order.** The preconditions come first, the longest gates next, then the list's order. A name the list does not hold is refused; one whose set was not chosen is passed over.
- **Running.** On small scripts written in the test: each gate's standard output and standard error are handed over whole when it ends, in the order the gates end; no more run at once than asked; a gate that exits with another code than 0 fails and the others still run; one still running at the timeout is ended and fails; stopping the run ends what runs and starts nothing more.

No browser, no built tree, a few seconds.

Exit codes: **0** every test passed, **1** a test failed.

## check_page_baseline.mjs
{: #check-page-baseline }

    node modules/twinDocs/scripts/check_page_baseline.mjs

Verifies the [page-count drift guard](Building#the-page-count-drift-guard) still refuses what it exists to refuse, and still writes only where it may. Its probes run against a scratch baseline file in the system temp directory, so `docs/_page-baseline.json` is never touched. No browser, no built tree, well under a second.

The guard says nothing on a healthy tree, so a build whose guard has stopped working sounds the same. The first probe is a whole package lost to a blanket `exclude:` rule, which a fixed floor on the page count would not notice. Two probes look redundant and are not:

- **A foreign source root must be ignored.** [`check_links_diff.mjs`](Tools-Site-Checks#check-links-diff) builds a three-page fixture tree, and a baseline that did not say which tree it is of would report every other page missing.
- **CI must refuse a missing baseline** instead of creating one, because a run that wrote the file would record whatever drop it had been asked to catch.

The last six ask who may write: a build into the source tree's `_site` may, and a build into another `--dest`, CI and `--serve` may not. A rise built into another destination leaves the file alone and says so, and a fall there still fails.

Exit codes: **0** every probe passed, **1** a probe failed, **2** the gate could not run: a refused command line, or a crash.

## check_book_coverage.mjs
{: #check-book-coverage }

    node modules/twinDocs/scripts/check_book_coverage.mjs

Verifies the build still warns about a page [`docs/_book.yml`](Book-Configuration#pages-left-out-of-the-book) does not mention. Its probes run over a manifest and pages built in memory, so nothing here reads `docs/`. No browser, no built tree, well under a second.

The warnings say nothing when every page has an entry --- in a part, or in `left_out:` with a reason --- which is all a broken check would say too. Without these probes, a whole section can drop out of the PDF unreported.

Some probes give each kind of finding a fault to report: a page with no entry, a page in the book and in `left_out:`, an entry of each kind that selects no page, and a landing or foreword URL that names none. The others hold the opposite: a consistent manifest reports nothing, and the three pages the book carries without a selector naming them --- a chaptered part's landing, a foreword, and the book page itself --- are never reported. Dropping any one emission site from `bookCoverage()` fails most of the probes, and the probe named after that site says which.

Exit codes: **0** every probe passed, **1** a probe failed, **2** the gate could not run: a refused command line, or a crash.

## check_cli.mjs
{: #check-cli }

    node modules/twinDocs/scripts/check_cli.mjs

Verifies `lib/cli.mjs`, the module the tools read their command lines through, and each tool's recorded command-line errors. Nothing else tests how a tool reads its command line, and a hand-written parse reads a value flag given no value as `NaN` or as the next flag. No built tree, no browser, no twinBASIC install; a few seconds.

The module's probes cover what `parseCli` returns and refuses, compared with a strict `node:util` `parseArgs` over the same argument lists. They also cover `numberOption`, `choiceOption`, `regexOption`, `urlOption`, `dateOption`, `refuseTogether`, `withUsageError` and `printHelpAndExit`. The first five read a value after the parse, and `refuseTogether` refuses options that exclude each other.

The parse is strict for every tool. `parseCli` refuses an unknown option, a boolean flag given a value, a value flag with no value, a positional beyond the count the tool declares, and an empty value unless the option allows one --- only `tbdocs`'s `--baseurl` does. The probes cover each refusal and the `--` that ends the options. They also cover the options `builder/command-line.mjs` returns for `tbdocs`, where `--no-check` makes the order of the flags matter, and the trees those options make the build prepare (`destinationTrees` in `builder/write.mjs`): with `--no-offline` and `--no-pdf`, the online tree alone, the other two removed. No recorded case can test that, since each of those command lines starts a build.

The recorded cases are invocations that stop while the tool reads its command line, or at its first check of the project, folder, file or install the command line names. Each records its exit code and what it prints on each stream: the tool's own words for the error exactly, a crash's only by the line that names the problem, and the opening of a usage text printed after it.

Each case runs the tool as a child process in an empty folder (or one holding just the file the case writes), with `TB_IDE` and `PUPPETEER_EXECUTABLE_PATH` naming files that do not exist. A case that gets past the command line therefore fails on a different message, instead of starting an IDE or a browser. A case belongs here only if the tool stops before doing any work.

Exit codes: **0** every probe and recorded case passed, **1** a probe or a recorded case failed, **2** the gate could not run: a refused command line, or a crash.

## check_axe_patch_equiv.mjs
{: #check-axe-patch-equiv }

    node modules/twinDocs/scripts/check_axe_patch_equiv.mjs [--patch NAME]

Value-equivalence check for the vendored axe source patches. Builds the same colours under the stock and patched bundles and compares every derived value `color-contrast` consumes.

It is the companion to the [fingerprint gate](Tools-Site-Checks#check-a11y-fingerprint), and both are needed. The fingerprint gate compares `incomplete` as a rule-id *set*, so a colour error that shifted contrast ratios without flipping any pass/fail classification would pass it.

Run this gate before adopting a new `SOURCE_PATCHES` entry and after **every** axe-core upgrade. The patches are pinned to the bundle's current text, so an upgrade needs this gate *and* the fingerprint gate, never one of the two. See [Upgrading axe-core](Tools-Site-Checks#upgrading-axe-core) for the sequence.

Exit codes: **0** the patched bundle gives the same colour values as stock axe, **1** at least one colour value differs, **2** the check could not run: a refused command line, or a crash.
