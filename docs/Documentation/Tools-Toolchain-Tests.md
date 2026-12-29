---
title: Toolchain Tests
parent: Tools and Scripts
grand_parent: Documentation Development
nav_order: 3
permalink: /Documentation/Development/Tools-Toolchain-Tests
---

# Toolchain Tests
{: .no_toc }

Tests the toolchain itself rather than the documentation: the gates `test.bat` runs, which would still mean something with no page in the tree, and [`run_gates.mjs`](#run-gates), which runs them and those of `check.bat`. The command-line conventions every tool shares are under [Command-line conventions](Tools#command-line-conventions).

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

## twinbasic-plugin.test.mjs
{: #twinbasic-plugin-test }

    node --test test/twinbasic-plugin.test.mjs

Unit tests for what the twinBASIC plug-in, `plugins/twinbasic/`, gives the renderer and the search:

- the labels of a callout, such as `> [!WARNING] BETA 1005`: which are read, in what order they are drawn, which are refused and why, and that a package version is the one its section documents;
- the `> [!ADDIN]` box: its markup, and that it needs a title;
- which names the search ranks first: types and language elements, not a class's members or an enumeration's constants.

How the build draws a label or a box for any plug-in is tested in [`render.test.mjs`](#render-test).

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

## png.test.mjs
{: #png-test }

    node --test test/png.test.mjs

Unit tests for the pictures a bug reproducer carries (see [`bug_repro.mjs`](Tools-Defects#bug-repro)).

`scripts/lib/png.mjs` reads and writes PNG files, compares two pictures and draws the side-by-side image. The tests build PNG files by hand for each filter type, for RGB and for palette images, and check that a wrong checksum and every unsupported kind of file is refused, that `comparePngs` counts each differing pixel once, and that the comparison image has the size, labels and red pixels it should.

`scripts/lib/repro-images.mjs` holds the files and judgements behind `images` and `expect.imagesDiffer`: the check of a reproducer's `PngDump` modules, the `Probe.vbp` line, and the rule that decides whether a run reproduces. The last group runs `bug_repro.mjs` over fixture reproducers in a temp folder (`BUG_REPRO_BUGS` names it), through `new --with-images` and the refusals of `verify`, which end before any IDE is looked for.

No twinBASIC, no VB6, no browser, no built tree, a few seconds.

Exit codes: **0** every test passed, **1** a test failed.

## compact-image.test.mjs
{: #compact-image-test }

    node --test test/compact-image.test.mjs

Unit tests for what an embedded image keeps: `compactImage`, `stripFile` and the functions behind them in `scripts/lib/compact-image.mjs`, and [`imagestrip`](Tools-IDE#imagestrip), which does to a CSS or SVG file in twinBASIC what `stripFile` does. The IDE's icons contain an editor's metadata --- EXIF, IPTC and XMP profiles, "Created with GIMP", CorelDRAW's and Illustrator's comments --- that is dropped. One icon has a licence's attribution that must stay with it.

The tests build PNG, JPEG, GIF and SVG images with both kinds of metadata and check what comes out:

- the metadata is gone;
- the pixels, an animated PNG's frames and any colour space but sRGB are kept;
- a JPEG or a GIF is labelled by its bytes;
- a title, author, source, copyright or licence is kept whole, in a text chunk, a comment, or an EXIF, IPTC or XMP profile of its own.

For `stripFile` they also check that:

- an image inside an SVG inside a CSS file is stripped and keeps its encoding;
- base64 is read as a browser reads it;
- a `data:` URI is read only where it follows a quote or `url(`;
- a style sheet in a `data:` URI is stripped as a CSS file is, and an SVG's style elements and attributes are read as CSS;
- an SVG file loses its own metadata and that of the images inside it.

The `imagestrip` tests run only on Windows, and only when `IMAGESTRIP_EXE` names its built exe; `test.bat` and CI skip them. They write every image the other tests build into one CSS file, together with what a stylesheet can hold around them: CRLF line ends, UTF-8 outside the images, wrong and upper-case labels, a PNG cut short, a BMP, a font, SVGs in base64 and as text, base64 with white space and an escape inside it, and URIs that cannot be read.

They run the program on that file and on SVG files on a private desktop, and check that its output, messages and reports equal what `stripFile` gives, byte for byte. They also check that a second run changes nothing, that the output may be the input, that the program strips the stylesheets of the newest twinBASIC install as `stripFile` does, and its exit codes and messages for empty files, a wrong command line and a file it cannot read or write. About ten seconds.

Exit codes: **0** every test passed, **1** a test failed.

## svgshot.test.mjs
{: #svgshot-test }

    node --test test/svgshot.test.mjs

Unit tests for the SVG screenshot converter. They cover:

- `oneLine` in `scripts/svgshot/snapshot-svg.mjs`, which writes a picture's SVG on one line (see [A picture as SVG](Authoring#a-picture-as-svg)). A line break inside a tag becomes a space, and one in text becomes a character reference, so the picture looks the same. Git may check an SVG out with Windows line endings, and on one line only its last line ending changes.
- Underlines: `underlineBand` gives the distance below the baseline and the thickness from the font size, by figures checked against Edge, and `decoratingBoxes` finds the boxes whose underline applies to a text.
- `naturalSize`, which reads a background image's size from its bytes rather than from the type its URL names, since the IDE labels a JPEG as `image/png`.
- A page inside an `<iframe>`, such as the help add-in's pane: drawn inside the frame's content box, moved by the frame's scroll position, scaled when the frame is zoomed, over the frame's own background.
- Web fonts: the `@font-face` rule that CSS font matching picks for the text, read from a WOFF2 file and cut at each weight a variable font is drawn at. When a font is split into files by `unicode-range`, each character is drawn from the file whose range holds it.
- How the `<svg>` icons inside a page are found and kept apart.
- `scripts/svgshot/colour-filter.mjs`, which turns a CSS filter such as `brightness()` or `invert()` into the colours it produces, so the picture needs no SVG filter (a PDF viewer would show one as a bitmap). The tests check the colours step by step, and that an embedded image keeps a real filter.
- The [Chrome extension](Tools-IDE#svgshot-extension), without a Chrome: that every module it loads imports no Node module and stays inside its folder, the files its manifest names, how `scripts/svgshot/chrome/take.mjs` lays a page out at 1x on a display of any scale, its connection through `chrome.debugger`, its capture file, and the six pictures it names.
- The private words: masking them in any case and longest first, what counts as shown, and what [`chromeshot.mjs`](Tools-IDE#chromeshot) refuses before it writes anything.
- `scripts/svgshot/trim.mjs`, which trims a capture of the whole window to its picture: finding an element by the part of CSS the table uses, the area, what it refuses, and the PNG and the bundle cut to it.
- `scripts/svgshot/redraw.mjs`, which [`replay.mjs`](Tools-IDE#replay) draws with: a picture drawn again from its bundle, or listed as needing a retake, and failed when its SVG holds the Windows user name. What differs from a git revision is tested the same way, with no git and no browser: the change list read from git's output (the PNGs only, untracked ones added), the calls made to git, the noise rule of `scripts/lib/shot-change.mjs`, a picture's allowance applied to it as `--cleanup` applies it, and the colours of the difference map, for pictures of one size and of two.
- `scripts/lib/shot-revision.mjs`, which [`shoot_docs.mjs`](Tools-IDE#shoot-docs) compares a new capture with: what becomes of a capture with the picture at a git revision or without one, within the noise of it, of the file on disk or of neither; the SVG that goes with a picture put back as the revision has it; which modified pictures `--cleanup` puts back; git's batch output, a name with spaces and a missing one included; and, in a scratch git repository, a revision's files read in one process and a text file put back as a checkout writes it, with the index left alone.
- `scripts/lib/shot-policy.mjs`, which decides what becomes of a capture and of its SVG, and `scripts/lib/shot-manifest.mjs`, which reads and writes `test/shots/manifest.json`: a light picture compared with the dark one first; a picture's own noise rule and SVG bar passed to the comparison; a review's decision used for the bytes it was made on and for no others, in a run and in `--cleanup`; the manifest written in a fixed order and read back the same, from an LF or a CRLF checkout; every malformed entry refused with its key named; a build recorded and the file saved only when it changes; and the repository's own manifest read.
- The strength map, a byte per pixel saying how far one picture is from another, which `scripts/lib/shot-change.mjs` makes of two captures and `scripts/svgshot/diff.mjs` of an SVG against its PNG: the share of its pixels at a level, with rectangles left out, and its regions of change. The tests draw small maps by hand: a line up to 4 pixels thick leaves no core after the erosion and a block keeps its middle, the strokes of a word are joined into one block, every changed pixel is kept along the picture's edge, and regions that touch at a corner are one. `scripts/lib/shot-queue.mjs` then says which pictures the review tool shows first: a capture taken with nothing surviving or only a word or two, a capture kept as within noise with something 2 grey levels off or more surviving, an SVG accepted with a part surviving or refused with nothing; and the regions of a capture measured against the picture it was compared with, when that is of its size.
- `settleCapture` in `scripts/lib/shot-settle.mjs`, which settles on one capture of a page, over captures made in the test and a clock that does not wait.
- The screenshot modules usable outside Node, which a web page can load as they are: that they, and every module they import, import nothing but modules beside them and use nothing only Node has.
- `scripts/lib/shot-stage.mjs`, the folder `--stage` writes into instead of `docs`: each picture's files named, both parts of its verdict kept, a strength map written and read back, and a folder refused under `docs`, where git would take it, or when it holds anything. And the line `stop` that ends a run with `--events`, read across chunks and acted on once (`modules/twinDocs/scripts/lib/record-lines.mjs`).
- What a picture held before a verdict was applied, kept and put back with its SVG, its bundle and its build (`holdPicture` and `unholdPicture` in `scripts/lib/shot-apply.mjs`), and a bundle copied from one folder to another naming another PNG (`copyBundle`).
- `git status` read (`parseStatus`), and, in a scratch git repository, a commit of the paths named and nothing else (`commitPaths` in `scripts/lib/shot-revision.mjs`): a file git does not track added first, one removed committed as a deletion, another change and a staged file left as they were, and the process not held up while git runs.

The screenshot review tool's own modules are tested in [`shot-review.test.mjs`](#shot-review-test). What the SVG keeps of an image it embeds is `compactImage`'s, from `scripts/lib/compact-image.mjs`, which [`compact-image.test.mjs`](#compact-image-test) tests. No browser and no built tree; about three seconds.

Exit codes: **0** every test passed, **1** a test failed.

## shot-review.test.mjs
{: #shot-review-test }

    node --test test/shot-review.test.mjs

Unit tests for the [screenshot review tool](Tools-IDE#shot-review), `scripts/shot_review.mjs`, with no IDE and no browser. The decisions and writes it shares with [`shoot_docs.mjs`](Tools-IDE#shoot-docs) and [`replay.mjs`](Tools-IDE#replay) are tested in [`svgshot.test.mjs`](#svgshot-test). They cover:

- The tool's writes under `docs` (`scripts/lib/shot-verdicts.mjs`): a run's verdicts applied as they arrive, judged again after a review keeps the old picture, takes the new one or refuses its SVG, and a replay's SVG dropped once the PNG it was drawn against is no longer the file's.
- The session, the model of what its pages show, and the server (`scripts/lib/shot-session.mjs`, `shot-review.mjs`, `shot-pages.mjs` and `shot-server.mjs`). A session is made with its baseline, numbers its runs, and marks a run that was still going when the tool closed as interrupted. Its lock refuses a second tool while the first runs, and is taken over from one that ended. When several runs reported a picture, it shows the newest verdict on each part, and a newer run that takes the PNG again drops the older SVG. The tests also cover the overview's groups and their order, a picture whose job failed before reaching it, the filters, a picture's allowances shown as chips, a loupe's crop, and a strength map drawn as the difference map of the two pictures it came from. The server is tested with a stand-in run that reports as `shoot_docs.mjs --stage --events` does: the server follows it, serves its pages and files, refuses a request addressed to any host but the loopback address, stops the run through its stdin, and reads the run back when the session is opened again. A second stand-in run checks that the server applies its verdict as it arrives, refuses a POST from another origin or not of JSON, takes a review's decision and its allowances (refusing one out of range), lists a picture no run reported as changed outside the runs, and moves the session to HEAD, after which a verdict judged against the old baseline needs a look until it is judged again. A third, with a stand-in clean-up, checks the runs page: a run started from a request (`runOf` in `scripts/lib/shot-runs.mjs`, which makes the pictures selected on the overview a pattern that matches each of them alone), one run at a time, a clean-up's dry-run list with its button that puts the pictures back, a review's actions refused while a clean-up runs, a retake's progress by job, and Stop before Kill. A fourth, in a scratch git repository, checks the commit: what a commit takes (`commitPlan` in `shot-review.mjs`: the session's own files that git reports changed, the working tree's other changes left out) and its default message (`commitMessage`), a commit refused while a run runs, for another list of files than the page showed, or with an empty message, then a commit of those files and nothing else, held open by a `pre-commit` hook while the tests check that the server goes on answering, that its commit page, overview and runs page say the commit is under way, and that a review's action, a run and a second commit are refused, after which the session is archived (`archive` and `listArchived` in `shot-session.mjs`), the server serves the next one, and the archived session, opened again, refuses every change.

- The review folder every checkout shares and the ledger (`scripts/lib/shot-session.mjs`, `scripts/lib/shot-ledger.mjs`): a worktree's session in the main checkout's folder, the shared archive, and, in a scratch repository with copies of the hook and [`shot_ledger.mjs`](Tools-IDE#shot-ledger), a fast-forward, a commit and a removal on `staging` refused while their screenshots are not on record, and let through once they are, after a rebase too.

No browser and no built tree; git for the scratch repositories. About eight seconds, most of them the server's stand-in runs and the scratch repositories, three of them the hook's.

Exit codes: **0** every test passed, **1** a test failed.

## example-batches.test.mjs
{: #example-batches-test }

    node --test test/example-batches.test.mjs

Runs the probes of [`check_examples.mjs`](Tools-Samples#check-examples) under Node's own test runner. `check_examples.mjs` runs them before every run too, but it needs a twinBASIC install, so it runs only by hand and never in CI.

The probes live in `scripts/lib/example-batches.mjs`. They cover how samples are packed into projects, how a batch whose build crashed the compiler is cut down to the samples that crash it, a batch that meets its time limit, the canary every batch carries, the fence classifier, how a `check_run` sample is refused, read for what it says it prints, called and judged, and how a lane's IDE opens project after project: the switch, each case in which it starts a new IDE instead, and what it resets after a compiler crash, and the sweep at the start of a run, which removes an ended run's folder but not one kept with `--keep`. They need no IDE: crash isolation runs through a fake lane whose builds crash on the samples a probe chooses, and the lane's IDE through a page that is a plain object.

The same file runs the probes of [`vb6run.mjs`](Tools-Defects#vb6run), from `scripts/lib/vb6.mjs`: the `Debug.Print` rewrite on strings, comments, statement separators, single-line `If` and a bare `Debug.Print`, the generated modules, the reading of VB6's build log and the Windows-1252 encoding. It also holds the probes for a bug reproducer's VB6 project (see [`bug_repro.mjs`](Tools-Defects#bug-repro)): which files go into its zip, what refuses a project (the `PngDump.bas` picture module among the sources that must pass), and the project file the build copy gets. They need no VB6.

The file also tests the wait for a compile (`waitForCompile`) on a page that is a plain object: when it ends early, and what it records when a limit ends it. And it tests the TWINSERV package cache that `check_examples.mjs` takes a template's embedded packages from (`scripts/lib/twinserv-cache.mjs`, in `%LOCALAPPDATA%\tb-twinserv`): a tree is used only when it holds exactly the files its manifest lists, at the sizes it lists, and is unpacked again when a file is gone, of another size or not listed, or when the manifest is gone; the package is downloaded again when its `.twinpack` is gone or does not unpack. A stand-in for TWINSERV serves the indexer's sample package. No browser, no built tree, a few seconds.

Exit codes: **0** every test passed, **1** a test failed.

## ide-folders.test.mjs
{: #ide-folders-test }

    node --test test/ide-folders.test.mjs

Unit tests for what an IDE leaves under the system temp directory. `launchIde` gives each IDE a temp folder and a WebView2 profile named for its slot (the private desktop and number each run gets from [`tbbroker`](Tools-Compiler#tbbroker)), and `shutdownIde` and `shutdownIdeAsync` remove both once the IDE's process has gone. The tests give them a handle for a process that cannot exist, and check that its two folders are removed and a third is not, and that a folder already gone, a handle with no folders and no handle are no error.

Starts no IDE. No browser, no built tree, well under a second.

Exit codes: **0** every test passed, **1** a test failed.

## broker.test.mjs
{: #broker-test }

    set TBBROKER_EXE=%LOCALAPPDATA%\tbbroker\tbbroker.exe
    node --test test/broker.test.mjs

Tests [`tbbroker`](Tools-Compiler#tbbroker), which hands out private desktops, slots and ports, and its Node client, `scripts/lib/tb-broker.mjs`. It needs a built broker and Windows, so it reports itself skipped unless `TBBROKER_EXE` names the exe; no gate builds it, and CI never sets the variable. Each run starts brokers on pipes and desktop names of its own, never your broker, and stops them.

It checks that one broker serves a pipe and a second start finds it, the exit codes of `start`, `status` and `stop`, and that the client starts a broker when none answers; that a slot's desktop is made once and handed out again; that a lease ends when its connection closes, or, with a process held for it, when that process ends; that a lease is refused to a connection that did not take it and for a process that is not there; that with every slot taken a lease fails, or waits its turn; that a port skips the leased ones and one something listens on; that a request the broker cannot read is answered; that a desktop left with a window on it (Notepad, on that desktop) is not handed out until the window goes; and that a broker started while a desktop of its pool is still in use waits for it to empty.

Starts no IDE. No browser, no built tree, about 7 s.

Exit codes: **0** every test passed, or the file was skipped, **1** a test failed.

## addin-project.test.mjs
{: #addin-project-test }

    node --test test/addin-project.test.mjs

Unit tests for `plugins/twinbasic/addin-project.mjs`, which packs the help add-in's folder, `add-in/`, into the project file the build publishes beside [Help Add-In](../../tB/IDE/AddIns/Help) (see [The help add-in's project file](Tools-Build#the-help-add-ins-project-file)). The build's index audit says only that the file is in each tree; nothing else reads what it holds.

The first test packs the real `add-in/` and compares the project, file by file, with the files git tracks there. A file lost or gained, a changed file or a `Resources/HELP/` file in the project fails it.

The others pack fixture folders, each a git repository of its own:

- a file git does not track, and a `Resources/HELP/site.zip` on the disk (tracked or not), are left out;
- the archive the build hands over is packed as `Resources/HELP/site.zip`, byte for byte;
- the index the build passes replaces the folder's copy;
- a CRLF checkout packs to the same bytes as an LF one, and two packs are identical;
- the file is written into exactly the trees it is given.

A second group writes small archives with `lib/offline-archive.mjs` and checks them against their tree, as the build does at its end. A tree as it was archived has no differences, only the files named may differ in content, and any other changed, added or removed file is named. A file larger than the archive's piece size is deflated in pieces: its entry inflates in one pass to the file, with the file's CRC-32, and the archive's bytes are the same however the pieces are grouped and ordered.

Needs git; no browser, no built tree, no twinBASIC, about 1 s.

Exit codes: **0** every test passed, **1** a test failed.

## indexer.test.mjs
{: #indexer-test }

    node --test test/indexer.test.mjs

Unit tests for the [package indexer](Tools-Build#twin-index) in `indexer/lib/`, which turns the packages' sources into the `api.json` files the documentation is maintained from. The indexer promises that a snapshot changes only when the API does, and each test is a case where that promise fails without a sound if a rule stops working. The VB6 preprocessing is tested for the name a file gets (its `VB_Name`, else its file's name, as for a file that is commented out whole), the header it drops, and the extension that decides whether it is a Module or a Class. The reading of a package's files is tested on `indexer/sample.twinpack` and on a project packed for the test: the files come back in code-unit order and not in the order of any locale, and whatever sits under a `Packages` folder, a copy of another package, is left out. The model is tested on hand-made sources and on the sample: types sorted by their path, with the type they are declared in as `in`; members sorted by name, uppercase first; the values of an enumeration and the fields of a `Type` in the order they are written; a type-declaration character stripped from an unbracketed name and kept in a bracketed one; the public flag of a type; the VB6 files and the designer files in a package; and the same bytes from the same files in any order. The differ is tested on small `api.json` objects: what is added, removed and modified, and in what (signature, attributes or detail); a property's accessors as one symbol; a nested type told apart from a type of the same name elsewhere; a `Declare`; Private and Protected members; and the coverage audit of the public symbols against a map of page titles. It needs no network, no git, no twinBASIC install and no built tree, and runs in well under a second.

Exit codes: **0** every test passed, **1** a test failed.

## ide-js.test.mjs
{: #ide-js-test }

    node --test test/ide-js.test.mjs

Unit tests for [`ide_js.mjs`](Tools-Defects#ide-js) and its library, `scripts/ide-js/lib.mjs`, which read, name and patch the twinBASIC IDE's minified `ide/main.js`. The "builds" are a few lines of minified JavaScript written in the test: one program under two sets of local names, and three changes a later build can make to one of its functions. No copy of an IDE's `main.js` is in the repository. The round trip is tested on a text with comments, a template literal and a regular expression: the tokens, the comments and the whitespace between them are every byte of it. The keys are tested for what they promise: a local's key says where it is declared, so it is the same under other names, and the same code under other names has the same shape. The name map is tested on each verdict: a name is *exact* in an unchanged function, *carried* when the function changed but the variable is used as often, *review* when it is used more or less often, and *lost* when its key finds a binding of another kind, none, or no function at all. The names the map refuses are tested too: one that is not an identifier, a reserved word, one given to two variables, and one that would hide another name the function uses. A fix is tested as it is written from the view, in our names and with the printer's quotes and semicolons: it becomes the smallest token edit of the minified text, every other byte kept, and a function the fix leaves as it was gives no edit. A fix of a function the build does not have, and a new variable named like one of the build's minified names, are refused. The line diff of a fix shape is tested for its context and its hunk headers. The command line is tested by running the tool on a small install in the temp folder: `check`'s exit codes, `patch` writing a `main.js` under the temp folder and a copy of the install there, and refusing the repository and a folder outside the temp folder. No twinBASIC install, no built tree, about 1 s.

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

## wisdom-merge.test.mjs
{: #wisdom-merge-test }

    node --test test/wisdom-merge.test.mjs

Unit tests for `wisdom/extract/merger.mjs`, which grafts the drafts of an extract run into `staging.md` ([Wisdom](Wisdom#merge)). A draft that the merge drops is lost without a message, because its thread counts as read and no later run reads it again. The tests write a `staging.md` of their own under the temp folder:

- drafts of one run for the same page, section and threads are joined in one section, with the widest dates, the highest confidence and every reviewer note;
- drafts that differ in page, section or thread stay apart;
- a later run replaces the section with the same key, leaves a `[LOCKED]` one, and marks a draft whose section was removed with `[REFINED?]`.

Exit codes: **0** every test passed, **1** a test failed.

## listen.test.mjs
{: #listen-test }

    node --test test/listen.test.mjs

Unit tests for `listen` in `scripts/lib/tb-cdp.mjs`, through which every tool hears the protocol events of an IDE's page. A connection that carries only the events it asked for, as the coming IDE automation protocol's does, gives a listener added without asking nothing, and no error says so. `listen` asks for an event when its first listener is added and gives it up when its last one is removed. The tests check that on a stand-in connection, and that `listen` works on a connection that cannot ask, as a DevTools port's cannot.

The file also reads the tooling's JavaScript and fails on a protocol event's name compared anywhere, since such a comparison is a listener written around `listen`. Two tests whose stand-in pages check the commands they were sent, not events, are allowed by name.

No IDE, no browser, no built tree, well under a second.

Exit codes: **0** every test passed, **1** a test failed.

## webp.test.mjs
{: #webp-test }

    node --test test/webp.test.mjs

Unit tests for `scripts/lib/webp.mjs`, which reads and writes lossless WebP: a still picture's pixels, and the frames of an animation with the time each is shown. The screenshot tools' animations are written with it.

The module is checked against libwebp, the reference library, from both sides:

- **What libwebp wrote, the module reads.** `test/fixtures/webp/` holds pictures written by libwebp, each beside the PNG it was made from: pictures of few colours, gradients, text on flat grounds, noise, a picture narrower than a reference's nearest places are apart, and an animation with its frames. One more animation is put together by hand in the test, with frames drawn half transparent over the ones before and cleared after their time; its frames as libwebp shows them are fixtures too.
- **What the module writes, it reads back**, with the same bytes from the same picture every time: flat colour, rows of marks like text, a cut-out with a soft edge, noise, pictures of one row and of one column, and each fixture's picture. An animation's frames come back with their times, a repeated picture's time added to the one before, and each frame after the first holds only the rectangle that changed.
- **What is not a lossless WebP is refused and named**: lossy data, a file cut short, bytes that are no WebP.

No gate has libwebp, so its reading of what the module writes is checked by hand. Run the tests with `WEBP_OUT` set to a folder, and they keep every file they write there with its picture; `test/fixtures/webp/libwebp.py`, which needs Python with Pillow, then reads each with libwebp:

    WEBP_OUT=<dir> node --test test/webp.test.mjs
    python test/fixtures/webp/libwebp.py check <dir>

The same script wrote the fixtures (`make`), and its first lines say how.

No browser, no built tree, under a second.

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

## tb-automation.test.mjs
{: #tb-automation-test }

    node --test test/tb-automation.test.mjs

Unit tests for `scripts/lib/tb-automation.mjs`, the client of the IDE automation protocol, through which [`sweep_attributes.mjs --protocol`](Tools-Samples#sweep-attributes) compiles:

- **The answer's forms.** A problem the protocol gives becomes the row the problems panel shows: its code before its message, each run of whitespace one space. The counts are in the order the CDP code reads them: errors, warnings, hints, infos. The sweep sorts rows into its probes by these forms, so a row in another form would be read as a stray.
- **The IDE's arguments.** A template's `{pipe}`, `{profile}` and `{project}` are filled in, and a template without `{project}` gets the project first. The project the IDE reports open is matched by name, in any case, with or without an extension.
- **The pipe client.** Against a stand-in server on a pipe of the test's own: answers are matched to their requests by id, an event that came before an answer waits for whoever asks for it and is given out once, a line split over two reads is read whole, a wait ends when the pipe closes, and a pipe that never appears fails after its timeout. These are skipped off Windows, where a named pipe does not exist, so on CI only the first two parts run.

Starts no IDE and no other program. No browser, no built tree, under a second.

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

## check_package_tests.mjs
{: #check-package-tests }

    node scripts/check_package_tests.mjs

Verifies that every NOTE and WARNING of a contributed package's section names the test cases behind it, and that each [package test project](Tools-Samples#package-tests) is in order. It reads only the sources --- the section's pages, the project's files and the sample template that names the package's version --- so it needs no install, no browser and no built tree, and takes well under a second.

A callout names its cases in an HTML comment on the line above it:

    <!-- test: FileSystemTools.GetRelativePath_LongBase, compile NoWin64 -->
    > [!WARNING]

The same comment anywhere else opens a region, which `<!-- /test -->` closes: it ties the paragraphs, lists, tables and samples between them, which describe how the package works, to the cases that check them. Regions do not nest, and a callout inside one is marked by it.

Each item is a `Fixture.Sub` for a `[TestCase]`, `compile <Name>` for a compile case, `probe <id>` for a scenario of the package's `probe/` harness, or `none -- <reason>` for a callout no program can check; an item any page's marker may hold, such as a reproducer under `bugs/`, is [`check_callout_evidence.mjs`](#check-callout-evidence)'s to check. For a package with a test project, the gate fails when a callout has neither a marker nor a region around it, when a region is not closed or opens inside another, when an item names nothing that exists, when a case is named by no marker (a compile case of the package's `compile/` project included), when `compile/` holds a `[TestCase]`, when a `[TestCase]` does not start with `Expect.Begin` and end with `Expect.Done`, when `expect.json` is for another version than the section's `indexed_from` or names a case that does not exist, and when the generated `RunAll.twin` is out of date. A section with no test project yet is listed in the script's `PENDING` set; the gate fails on a name there with a project, and on a section neither there nor with one, so the list only shrinks.

Probes run first, on pages, sources and an `expect.json` built in memory: how a marker, a region and their items are read, the RunAll module, how `expect.json` is read and written, and how a case's result is judged.

Exit codes: **0** every probe passed and every test project is in order, **1** a probe failed, or a section or test project is not in order, **2** the gate could not run: a refused command line, or a crash.

## check_callout_evidence.mjs
{: #check-callout-evidence }

    node scripts/check_callout_evidence.mjs

Verifies that every callout labelled `BETA <n>`, which states what that twinBASIC build does, names what checks it, so that [`recheck_callouts.mjs`](Tools-Defects#recheck-callouts) can check it again on a new build. It reads only the sources --- the pages, the reproducers under `bugs/`, the lane lists, the error data and the LLVM probe's results --- so it needs no install, no browser and no built tree, and takes a few seconds.

A callout names its evidence in the same HTML comment a contributed package's callout names its cases in, on the line above it, or by a region around it ([`check_package_tests.mjs`](#check-package-tests) has the grammar):

    <!-- test: bug lset-variant-destination-types, sample lset-boolean -->
    > [!WARNING] BETA 1034

Besides a contributed package's own cases, an item is `bug <slug>` for a reproducer under `bugs/` or `bugs/filed/`, `lane <suite>:<lane>` for a lane of `test/ide/lanes.mjs` (`ide`) or `test/addin/lanes.mjs` (`addin`), `sample <id>` for the one `tb` fence under `docs/` with that `id=`, built by [`examples.bat`](Tools#examplesbat), `errors <name>` for the run-time error data `errors/<name>.yml`, `llvm <mode>` for a mode of the LLVM claims probe, `test/llvm/run.mjs`, `static <mode>` for a mode of the static linking claims probe, `test/static-linking/run.mjs`, or `none -- <reason>` for a callout no program can check. The callouts of a generated Common Errors section need no marker: the data file the section's opening comment names is theirs.

The gate fails when a callout labelled `BETA <n>` outside a generated section has neither a marker nor a region around it, when an item names nothing that exists, when a `sample` names a fence that is hidden context or an id two fences share, when a page outside a contributed package's section names a package's test case, when a region outside those sections is not closed or opens inside another, when a page still has the old `<!-- bug: <slug> -->` comment, and when a fence marked [`probe`](Tools-Samples#probes), which the reader never sees, is named by no marker.

Probes run first, on pages, an index of what exists and tool reports built in memory: how a marker, a region, an errors section and their items are read, that a marker in a fence or in indented code is text, what an item that names nothing is, and, for `recheck_callouts.mjs`, how each tool's report is read, how a callout's verdict is taken from its items, and how its label is moved.

Exit codes: **0** every probe passed and every labelled callout and marker is in order, **1** a probe failed, or a callout or marker is not in order, **2** the gate could not run: a refused command line, or a crash.

## check_errors.mjs
{: #check-errors }

    node scripts/check_errors.mjs

Verifies that every reference page's Common Errors section is what [`errors.mjs write`](Tools-Defects#errors) makes of the run-time error data under `errors/`, and that the data is in order: every file reads, with no key it does not know; every error number it names has its message in `errors/messages.yml`; a row that differs from VB6 names its reproducer under `bugs/`, or says `pending`; every page it names exists, has a title and a permalink, and is named by one file only; no page under `docs/` has a section that no data file names; and the index of the numbers on the central page, [Run-time Errors](../../Reference/Run-time-Errors), is what `write` makes of the data and `errors/messages.yml`. It reads only the sources, so it needs no twinBASIC, no VB6 and no built tree. Measuring the data is `errors.mjs run`, and measuring the messages `errors.mjs messages`; neither is a gate.

Probes run first, on data and pages built in memory: how the data and the messages are read and refused, the section with its numbers linked to the central page, its rows for one number merged into one, and its VB6 note, where a new section goes and that a marker inside a fence is not one, that writing twice changes nothing and removing a section gives the page back, the links between permalinks, the central page's index and its markers, how the probe modules and their output are read, and how the measured messages are compared with the list.

Exit codes: **0** every probe passed and every section matches its data, **1** a probe failed, or the data or a section is not in order, **2** the gate could not run: a refused command line, or a crash.

## check_symbol_index.mjs
{: #check-symbol-index }

    node scripts/check_symbol_index.mjs

Verifies the [symbol index](Building#the-symbol-index) still places each kind of symbol, and that its drift guard still refuses a URL the index has stopped publishing. Every probe is a fixture of its own --- a few lines of twinBASIC, a page or three, a scratch baseline file --- so it needs no built tree and no twinBASIC install, and never touches `plugins/twinbasic/symbol-baseline.json`. Under a second.

A build that indexes the reference cleanly says nothing about the rules that did not fire on it, so each rule is asserted against the case that made it necessary:

- **The `.twin` scanner:** a `Type` whose `Sub`s have bodies, an `Interface` line inside a `CoClass`, `[Hidden]` on a module whose members are global, a `$` name escaped in brackets, an `Alias`, a field named for a keyword, a procedure whose body shares its line, an enumeration value named for a modifier, an enumeration value written as `[Name]` on a line of its own (a value, as the compiler reads it, and not the attribute of the next line), and what the record of a declaration says: its signature, the arguments of its attributes, its description, its return type and its accessor. Also the forms the scanner once lost without a word: `Inherits A, B` and `Implements A, B`, a CoClass's `Interface stdole.IUnknown`, `[Hidden(False)]`, a field in a `Type` named for a modifier, a variable with an initialiser and no `As`, a bracket group at the start of a `Type` member's line, a result type before an `Overrides` clause, a `Declare` with no modifier, and the branches of an `#If`, which are alternatives: two headers that share a body, an `End Sub` in each branch, alternative `Class` headers, and the attributes before and inside the `#If`, and the condition each branch gives the members declared in it (`Win64`, then `Not (Win64)`). Also declarations joined by colons (`Private x As Long: Private y As Long`, `Class C: End Class`, `Enum E: A: B: End Enum`, an `End Sub` after a label), identifiers with characters past ASCII (`Größe`, and `Publicé`, which is a name and not the modifier `Public`), and a type-declaration character on a name (`Function Size%()` returns an Integer and is called `Size`). The words `Abstract` and `Virtual` are checked too, as words the compiler does not accept as modifiers.
- **The derivation:** a member on a page of its own and under a heading, an inherited member found on its declaring type's page, a page filed under one module and declared in another, a `$` form, a `## Properties` heading on a type that has a `Properties` property, and the ellipsis the typographer puts in a Core page's heading.
- **The guard:** a lost anchor fails and is named, and CI never writes the list.

Exit codes: **0** every probe passed, **1** a probe failed, **2** the gate could not run: a refused command line, or a crash.

## check_twin_parsers.mjs
{: #check-twin-parsers }

    node scripts/check_twin_parsers.mjs

Verifies that the scanners that read twinBASIC source and the attribute reference still read the shapes each of them once misread. A misreading is silent: a line read as the wrong kind is counted, generated or skipped as that kind. Every probe is a fixed input: no built tree, no twinBASIC install. Under a second.

The modifier words that may precede a declaration keyword are one list, in `scripts/lib/twin-declarations.mjs`, and a word missing from it makes the keyword after it invisible. So each word is run through all three scanners that use the list: the attribute census's `declarationKind`, `scripts/lib/twin-api.mjs`'s `parseTwin` and `scripts/lib/tb-fences.mjs`'s `classify`.

The census's declaration kinds are asserted too, including an inline block comment before the keyword and a `Const` kept apart from a variable. So is what the census scanner, `scripts/lib/census-scan.mjs`, records for a bracket group alone on its line: an attribute in a Module or a **Type**, and nothing in an **Enum**, where the group is a member. So are the targets `parseTargets` in `scripts/lib/attributes-doc.mjs` reads from an `Applicable to:` line, including the phrases that must be matched before the line is split on commas and "and".

Exit codes: **0** every probe passed, **1** a probe failed, **2** the gate could not run: a refused command line, or a crash.

## check_attribute_sweep.mjs
{: #check-attribute-sweep }

    node scripts/check_attribute_sweep.mjs

Verifies the logic of [`sweep_attributes.mjs`](Tools-Samples#sweep-attributes), the tool that asks the compiler where every attribute is legal. None of that tool's failures announces itself: a wrong site skeleton reads as "every attribute is refused here", a control the classifier ignores reads as a recognised attribute, and a refusal taken for an acceptance is published as a finding about the compiler. The parts that decide what an answer *means* live in `scripts/lib/attribute-sweep.mjs` and `scripts/lib/attribute-sites.mjs`, and every probe is a fixed input: no IDE, no built tree, no twinBASIC install. Under a second.

The probes cover:

- **The site skeletons.** What each renders; that the attribute lands on the line `attributeLine` names; that every name a skeleton declares belongs to its probe alone; that a `$&` in an attribute is written literally; and that every site is in a family of `Applicable to:` targets or is listed in the gate as being in none, so a new site is a decision and not an accident.
- **How a probe's diagnostics are read.** Which refusal wins, what counts as accepted, the errors a skeleton draws by itself, and what the control's fold does and does not fold.
- **Which probe each of the compiler's rows belongs to.**
- **The argument shapes and the batches.** Every probe appears once, and none holds two of an attribute the compiler allows once per project.
- **One cell per site.** A form nobody built and the `(False)` form must not decide the answer.
- **How an `Applicable to:` line is read and laid against the cells**, including every such line the page has, each pinned to the targets it reads to.
- **The runner that isolates failures.** It runs against a scripted fake in place of the IDE, which lets each failure be checked, along with the cap on it: a crash that names the probe, one that names an innocent one, one that needs two probes together, a hang, a disturbed canary, a stray error row and a build that could not run.
- **The preflight's verdict on a site and the comparison `--verify` makes.**

A fault injected into the code the probes guard, one at a time, fails at least one probe.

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

## check_impexp_parity.mjs
{: #check-impexp-parity }

    node scripts/check_impexp_parity.mjs

Verifies that the editions of the [impexp tool](Tools-Compiler#impexp) behave the same, as that section promises: `scripts/impexp.mjs`, `scripts/impexp.py` and, when it is named, the built exe of the twinBASIC edition, `scripts/impexp/`. Every `--self-test` suite must pass, with the same test names in the same order. Then one sequence of commands runs through each edition, each in a scratch folder of its own holding copies of `indexer/sample.twinpack` and `test/example-projects/console`: export and import, the printing commands, and each refusal, failure and warning the exit codes name.

After every command, every edition must give the exit code the command is there for, print the same on each stream, and leave the same files, compared as bytes. On Windows, Python writes CRLF to the console, so a CRLF in the printed output is read as LF in every edition; on Linux, as in CI, the output is compared as written. About four seconds for the two scripts, most of it Python starting once per command.

**The twinBASIC edition is compared only when `IMPEXP_EXE` names its built exe**, on Windows, because no gate can build it, as none can build [`imagestrip`](Tools-IDE#imagestrip). The exe runs in the scratch folder of each command, on a private desktop of its own through `launchOnDesktop`, so it cannot open anything on the desktop in use; a message box it opens counts as a difference. CI never sets the variable. With it, a run takes about 30 seconds.

    set IMPEXP_EXE=<path of impexp_win32.exe>
    node scripts/check_impexp_parity.mjs

Without Python 3.6 or later on the `PATH` (it tries `python3`, then `python`, then `py -3` on Windows), the gate prints `SKIPPED` and exits 0, so `test.bat` passes on a machine without Python. The Python found is run by its own full path (`sys.executable`), not through the name on the `PATH`: on Windows that name is often an app execution alias in `WindowsApps`, and Windows now and then refuses to start a process through one. An alias is used only when no other Python is found. When `CI` is `true`, as GitHub sets it, the same case fails instead: CI must compare the two scripts. With `IMPEXP_EXE` set and no Python outside CI, the gate compares `impexp.mjs` with the exe and reports that `impexp.py` was not compared.

Exit codes: **0** the editions agree, or the check was skipped because no Python was found; **1** the editions differ, or a built-in test failed; **2** the check could not run: a refused command line, no Python when `CI=true`, an `IMPEXP_EXE` that is not a file or is set off Windows, or a crash.

## check_axe_patch_equiv.mjs
{: #check-axe-patch-equiv }

    node modules/twinDocs/scripts/check_axe_patch_equiv.mjs [--patch NAME]

Value-equivalence check for the vendored axe source patches. Builds the same colours under the stock and patched bundles and compares every derived value `color-contrast` consumes.

It is the companion to the [fingerprint gate](Tools-Site-Checks#check-a11y-fingerprint), and both are needed. The fingerprint gate compares `incomplete` as a rule-id *set*, so a colour error that shifted contrast ratios without flipping any pass/fail classification would pass it.

Run this gate before adopting a new `SOURCE_PATCHES` entry and after **every** axe-core upgrade. The patches are pinned to the bundle's current text, so an upgrade needs this gate *and* the fingerprint gate, never one of the two. See [Upgrading axe-core](Tools-Site-Checks#upgrading-axe-core) for the sequence.

Exit codes: **0** the patched bundle gives the same colour values as stock axe, **1** at least one colour value differs, **2** the check could not run: a refused command line, or a crash.

## check_engine_boundary.mjs
{: #check-engine-boundary }

    node scripts/check_engine_boundary.mjs

Verifies that `WIP.EngineBoundary.md`, the table that puts each file of the repository in the build engine, a twinBASIC plug-in or tool, the IDE harness or the site, still covers every file git tracks. It fails on a tracked file that no row covers, on a row that matches no file, on two equally specific rows that give one file different classes, and on a class the table does not define. A new file gets its row in the commit that adds it. No browser, no built tree.

A row names files, folders (ending in `/`) or patterns (with `*`), and when several rows match a file the most specific wins. The gate's probes plant tables of their own to show that it still reads them that way, and that each kind of finding is still reported.

Exit codes: **0** the probes pass and the table covers every tracked file, **1** a probe failed or the table has a finding, **2** the gate could not run: a refused command line, git failed, or a crash.
