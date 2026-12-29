# Checks in the build

The link and integrity check runs inside the build, over the HTML the workers
already hold in memory, instead of writing the trees out, exiting, and reading
them all back (about 270 MB). `tbdocs --src docs --check` does it; `build.bat`
passes `--check-audit-index`, which implies `--check`, and `build.bat --no-check`
gets a plain build (flags are read in order, so the later one wins). `check.bat`
no longer runs the link checker.

This is built. What is **open** is at the end: three follow-ons that move the rest
of `check.bat` into the build, designed and measured but not implemented.

## What is built

**Modules.**
- [link-check.mjs](link-check.mjs) --- the pure core, shared by the build and by
  `scripts/check_links.mjs`: `extractFromHtml`, `resolve`, `resolveOccurrences`
  (with `deferFragments` and caches), `settleFragments`, the oracles, the
  cross-file checks `checkSitemap`, `checkSearch`, `checkCanonical` (they take
  content, so the build passes the string it just wrote), and the two reporters
  `formatLinkReport` and `formatIntegrityReport`.
- [check.mjs](check.mjs) --- the build side: `checkChunk` (per chunk of pages),
  `joinChunks`, the report and `auditIndex`.
- [check-tree.mjs](check-tree.mjs) --- derives each tree's index, and imports
  nothing but `node:path`. It is separate so that htmlparser2's ~23 ms import
  stays off the main thread's critical path inside `dispatch` (a 1 % regression
  on builds that asked for no check). Workers import htmlparser2 dynamically,
  guarded on `ctx.opts.check`, so a plain build pays nothing.
- The core lives in `builder/` and the dependency runs `scripts/` to `builder/`,
  never the reverse: `axe-scan.mjs` owns puppeteer, which must never enter the
  build graph, and a `cpu-worker.mjs` import into `scripts/` would put the
  checks' dependencies on every lane's cold boot.

**Task graph.** Extraction is folded into each lane's `flush()`, where the final
HTML of both trees is in worker memory; then, on main, `linkJoin`, and
`checkReport`; `checkBook` is a worker task pinned to `writePdf`'s lane. Nothing
is handed a string between tasks, which is the payload problem the design avoids.
- `treeIndex` is computed inside `dispatch`, not as a task of its own: workers can
  be given only what `dispatch`'s shared payload carries.
- `linkJoin` depends on `writeOffline`, not only `writeAux`: the offline tree's
  redirect stubs exist only as strings inside `writeOfflineRedirects`. Without
  them the fused pass checked 792,438 occurrences against the script's 793,018.
  Both trees' stubs are checked as one extra chunk each, on main.
- The sitemap, search and canonical checks need `sitemap.xml` and
  `search-data.json`, so they run after `writeAux`.

**Resolution happens on the worker.** Over `_site/` there are 795,625 `href`/`src`
occurrences, but 8,507 unique `href` strings and 17,541 occurrences carrying a
fragment, of which 16,084 are same-page. A worker resolves its chunk's links
against the tree index, settles same-page fragments against the page's own ids,
and returns only broken links, cross-page fragment references (about 1,457),
per-destination id sets (about 0.5 MB) and integrity findings: under a megabyte
on a clean site. `linkJoin` settles the cross-page fragments.

**The existence oracle.** `checkPath` asks an oracle whether a path is a file or a
directory, with fallback extensions and index files: `FsOracle()` (stat, memoised;
the script's behaviour) or `IndexOracle(treeIndex)` (a Set built by
`buildTreeIndex`). The build's output trees are removed and recreated before
anything is written (`prepareDestinations()`, `write.mjs`), so an index built from
what the build emitted is complete, not an approximation of the filesystem.
`state.sitePaths` is *not* the right input: it is shaped for the offline rewrite
(it drops `offlineExcluded` files and the book page, carries no sitemap or search
files, and has no directories). An index per tree holds: `_site/` --- every page,
stub, static file and theme asset, plus `sitemap.xml`, `robots.txt`,
`search-data.js`, `search-data.json`; `_site-offline/` --- the same minus the
offline exclusions; `_site-pdf/` --- `book.html` plus its images and CSS.

**Coordinate-space traps in an oracle keyed by string.** `statSync` forgives two
things a Set does not, so `indexKey()` canonicalises both: `path.normalize` keeps
a trailing separator, so a directory-shaped link (`/Features/`) resolved to a key
ending `\` (95,839 phantom breaks); and `resolve()` returns the source path
untouched for a bare `#` link, so its separators were the caller's argv's
(11,815 more, all from `book.html`). `runCheck()` keeps `--root-dir` in the
shape the caller gave, for the same reason (the comment in `check_links.mjs`).

**The resolution cache** is keyed by `(srcDir, href)`, hoisted onto `env`
(per worker per tree). Created per chunk it loses the reuse that makes the stage
cheap (the nav and footer links on every page): 6.1 s of resolve per tree against
0.57 s. A bare `#` link resolves to the *source page*, so two pages in one
directory shared an entry and the second page's own anchors were checked against
the first page's ids; those hrefs bypass the cache.

**Not reported by the build path:** `counts.unique` (the script's "N unique",
deduped across the whole tree; the build resolves in about 160 chunks and a global
figure would mean shipping every key back). `brokenUnique` is exact. The harness
skips a count either side reports as null.

## Rules

1. **`scripts/check_links.mjs` keeps working standalone**, with the same behaviour,
   for trees the build did not produce (a release zip, a bisect, someone else's
   artifact). The fused path is an additional front end over shared code.
   `check_links_diff.mjs` spawns it as the `script` side; neither CI workflow calls
   it directly any more.
2. **Findings must be identical, and shown to be.** A fused checker that silently
   checks *less* reports a clean pass, the same hazard `check_a11y_fingerprint.mjs`
   guards on the axe side.
3. **Exit codes survive**: 1 for broken links, 2 for integrity-only failures in the
   script; `build.bat` exits 1 (links only) or 3 (links and integrity).
4. **A failing check does not destroy build output.** `Scheduler._abort()` rejects
   the whole graph, which suits a build-correctness failure (`nav.mjs` on an
   ambiguity). A broken link still produces a site worth keeping on disk to
   inspect. Check tasks collect and report; `runBuild()` sets the exit code after
   the output trees are complete.
5. **The three passes keep their option sets.** Online `_site/`:
   `--check-sitemap --check-search --check-canonical`. Offline `_site-offline/`:
   `--forbid 'https://docs.twinbasic.com'`, with no sitemap or search. Book
   `_site-pdf/book.html`: `--no-fail`, fragments only. The deploy workflow also
   passes `--base-path`, the one pass where `isOutsideBasePath` and
   `stripBasePath` do anything. Fusion must not quietly unify them.
6. **The two workflows' gates differ on purpose.** `checks.yml` (pull request) runs
   more post-build steps than `tbdocs-gh-pages.yml` (push to `staging`, which then
   blocks the Pages deploy); the deploy one omits the fused-checker comparison and
   the DOT fit check. CI never builds without checking.
7. **Both `.bat` files capture `ERRORLEVEL` before `popd`**, which resets it to 0;
   before, `build.bat` could not fail at all and `check.bat`'s last stage could not
   fail the run.

## The regression test: `scripts/check_links_diff.mjs`

Runs two *sides* (`script`, `index`, `fused`, `mutant`) over the same tree and
diffs their findings (broken links as sorted `(source, href, reason)`, forbidden
hits, each integrity category as a sorted per-file set), printing the symmetric
difference and exiting non-zero on any. Findings come from `runCheck(argv,
{ structured: true })`. Run it by hand when `link-check.mjs`, `check.mjs` or
`check_links.mjs` changes; it is not in `check.bat` because its script side costs
~3 s, which is the whole saving. Cases: `online`, `offline`, `book`, `basepath`,
`online-abs` (a relative and an absolute `--root-dir` must agree), and `fixture`.
- **`fixture`** writes a synthetic tree with one fault of every kind (broken
  target, missing fragment, forbidden prefix, duplicate id, remote `<img>`, missing
  alt, empty anchor, empty href, sitemap-missing, search-missing, canonical
  mismatch) and asserts the expected count per category: the real site is clean,
  so the real cases compare empty against empty. See `FIXTURE_EXPECTED`;
  the twinBASIC documentation's `test/README.md` says why a template change can turn it red.
- **`--self-test`** diffs `script` against a deliberately corrupted side and fails
  unless all three detectors fire: an extra entry, a check that stopped running
  (`null` against `[]`), and files never looked at (a count difference).
- **The `fused` side builds the tree the `script` side then reads**; the build
  happens before either side runs, or the script's view of the previous build
  produces phantom `search-missing` findings.
- `online-abs` and `fixture` have no fused equivalent: the fused pass checks what
  the build produced.
- **`--check-audit-index`** (what `build.bat` passes) reports missing and spurious
  index entries. A missing entry turns a working link into a reported break, which
  is loud. A spurious entry masks a real break, and nothing on a clean site would
  notice, so the comparison of findings structurally cannot see it.

## The cost, measured

On the dev box (8 physical cores, 16 logical), against `7801a75`:

| | wall |
|---|---|
| `tbdocs --src docs` | 2.35 s |
| `tbdocs --src docs --check` | 4.05 s (extraction ~1.3, resolution ~0.4, plumbing ~0.2) |
| `build.bat --no-check` + the three standalone link passes | 8.5 s |
| `build.bat` with the check fused in | 5.3 s |

The check adds **+1.7 s** to the build, not the +0.25 s first projected: that
assumed a 16x speedup of the parse, and the build already saturates the 8
physical cores (about 20 s of thread time in 2.35 s of wall), so about 4.2 s of
parse lands as 1.3 s, a 3.2x effective speedup. The floor is the SAX parse of both
trees; nothing in the plumbing is worth tuning. Net across build plus link check:
**-3.2 s (38 %)**, and the 270 MB re-read is gone. Inside one standalone pass,
extraction is 76 % and it is parse, not I/O (read and decode of 115 MB is 210 ms,
the SAX walk 1.3 s). `htmlparser2` imports in 22--24 ms.

## `--check-html`: unclosed tags

The old implementation kept its own tag stack, but htmlparser2 in its default mode
synthesises every implied end tag, so the stack was balanced by construction and
the flag gated nothing (verified against ten malformed inputs). It now reads the
second argument of `onclosetag(name, isImplied)`. Implied closes that are
legitimate are filtered: void elements, anything inside `<svg>` or `<math>` (a
depth counter, still checking the `<svg>`'s own close), and self-closing tags. The
kinds are `unclosed-tag` (the document never closed it; a flag set just before
`parser.end()`) and `closed-early` (something else closed around it).
`unexpected-close` is not reported: htmlparser2 drops a stray close tag before any
callback, and it is harmless in the rendered DOM. `FIXTURE_EXPECTED.html` is 2.

The census over the built pages found six real defects, all
`<p><div class="svg-inline-wrap">…</div></p>`: `svgInlinePlugin` replaces an image
with a `<div>` and a lone `![alt](x.svg)` is a paragraph. A core rule now hides the
paragraph tokens, as markdown-it does in tight lists, and one function decides
whether an image is inlined, called by both the core rule and the renderer rule
(if they disagreed, a paragraph would be hidden around an `<img>` that stayed an
`<img>`).

---

# Open: the follow-ons

Not implemented. Each is measured on the same machine and tree as the numbers
above, but each still needs a design of its own. The absolute times date from the
measurement (`check.bat` ~25.7 s then: links 3.0, axe-patch equivalence 1.0,
sample check 1.3, axe scan 20.3); the gate has changed since (`check_axe_patch_equiv.mjs`
now runs from `test.bat` and CI, not `check.bat`; the sample is thirteen pages
plus two state audits, 60 audits), but the shape of the curves has not.

## B --- `pick_a11y_sample.mjs --check` (~1.3 s)

**What it does.** Counts the **construct families** (markup shapes some axe rule
keys on; each `{ re, min, why }`) across the built tree and fails if a family the
site uses is covered by no page in `SAMPLE_PAGES`. Pure string work.

**It is two-pass.** Counts are taken *above the site-wide minimum* of the family,
because shared chrome contributes a floor (`listDense` has 871, the nav's `<li>`s
on every page). A page's contribution cannot be decided alone: per-chunk raw
counts, then a join that takes each family's minimum, subtracts, applies `min` and
tests coverage. A design that assumes per-page independence over-reports coverage
silently.

**The census is identical over `_site/` and `_site-offline/`** (measured, diffed):
the offline rewrite changes URLs, not constructs. So `flush()` can tally from
either `p.html` or `p.offlineHtml`.

**Only `--check` folds in.** `--propose` (greedy set cover) and `--census` read
`perf/results/a11y-sweep.jsonl` and the fitted cost curve (k = 2.73); they are
tools for choosing the sample, not gates.

**The real question is the dependency direction.** `--check` needs `SAMPLE_PAGES`,
which lives in `scripts/lib/axe-scan.mjs`, and the builder must not import from
`scripts/`. Options, in order: (1) split across the boundary: the build emits
per-family per-page counts as data, the script does the cheap half (floor
subtraction, cover test), which takes the gate to about the cost of reading one
JSON file; (2) move `FAMILIES` into `builder/` and have the script import it.
**Rejected: moving `SAMPLE_PAGES` out of `axe-scan.mjs`**, because the scan's
definition lives in one place, and splitting the page list from the run options is
the drift the fingerprint gate exists to prevent.

**Open questions.** Redirect stubs are excluded from the census but written by
`writeRedirects` inside `writeAux`, not `flush`, so the exclusion has to be
deliberate (`STUB_TAG_CEILING`, 100, in `axe-scan.mjs`, is the a11y scripts'
heuristic; the build knows exactly which pages are stubs). `ANCHORS` pins
`/index.html` and `/404.html` "for a reason the construct census cannot see";
nothing here may drop them. Under `--serve`, which builds with `skipOffline: true`,
the census is tree-independent but the cover test's `DEFAULT_ROOT_DIR` assumption
needs checking.

## C --- axe scan orchestration (~20 s)

**The lever is a pool of puppeteer pages in one browser**, shared queue,
longest-page-first (the built page's byte size standing in for its element count).
Medians of interleaved repetitions of the 44-audit matrix of the time:

| workers | matrix wall | speedup |
|---|---|---|
| 1 | 19.5 s | 1.0x |
| 2 | 14.2 s | 1.4x |
| 4 | 8.5 s | 2.3x |
| 8 | 6.0 s | **3.2x** |
| 12 | 5.6 s | 3.5x |
| 16 | 5.8 s | 3.4x |

Every configuration gave the identical fingerprint (`fingerprint()` from
`lib/axe-scan.mjs`: violations as sorted `ruleId:nodeCount`, incomplete as a
sorted rule-id set), at every worker count, in both orderings, with one browser or
N. Knee at 8. `axe.run` was 15.0 of the matrix's 18.3 s; the heaviest page was
28 % of it.

**Not the bottleneck, so do not chase it:** Node (1.4--1.9 s of driver CPU in a
6--7 s wall; the renderers are CPU-bound), renderer sharing (49 Chrome processes
at 8 workers / 1 browser), memory (about +0.5 GB from 1 to 8 workers). Most of the
gap between 3.2x and 8x is the machine (SMT, a mobile part whose all-core clock is
below its boost). Separate browsers per worker run about 15 % faster but cost
480 ms each to launch; launched concurrently, a wash. **One browser, N pages.**

**What integration adds** (none of it speeds `axe.run`): the launch becomes a seed
task hidden under the build; `check_axe_patch_equiv.mjs` (1 s, almost all its own
launch) could share the browser; audits get Gantt lanes; and `serve.mjs`, which
already persists the worker pool across rebuilds, could keep the browser too,
making the a11y gate a watch-mode check at about 6 s a save.

**The pool wants the main thread, not lanes**: the concurrency is in Chrome, so
one `runOnMain` task awaits a bounded pool of pages. That also avoids `HANDLERS`
being a fixed integer map in `sab-scheduler.mjs` (a worker handler touches two
files, a main task one).

**Easy to miss.** Output must be buffered and emitted in matrix order (parallel
and longest-first scrambles it). Worker count must be derived, `min(cpus, 8)`; CI's
4 vCPU gets about 2.3x. The fingerprint gate cannot detect a change that stops
auditing elements, so parallelism has to be argued from source (each page carries
its own viewport, interception and navigation), the identical fingerprints
corroborating it. `axe-scan.mjs` keeps owning the definition of "the scan", with
the builder calling in; `check_a11y_fingerprint.mjs` and `perf/ab-axe.mjs` must
keep consuming the same definition as production.

**Open questions.** *Overlap with the build* (sample pages first, audits starting
at ~1.5 s, saving ~0.75 s of ~6 s, against 8 Chrome renderers contending with 16
saturated lanes): the honest prior is that it is not worth engineering. *Browser
lifetime under `--serve`*: `destroy()` and the rebuild queue must account for it.
*A skip cache*: the audit reads about 36 files (the sample pages, 5 non-blocked
assets, 20 distinct images); keying a "last green" marker on their hashes would
skip the scan for most edits and bring the dev loop to ~2.7 s, but it holds only if
the key covers everything that can change the render.

## D --- CI step fusion (sequence last)

It depends on B and C and is a trade rather than a pure win. Stage-level
measurement, the four gates being independent:

| configuration | wall |
|---|---|
| serial stages, serial audits | 25.7 s |
| concurrent stages only | 19.9 s |
| serial stages + 8 audit workers | 12.6 s |
| **concurrent stages + 8 audit workers** | **7.6 s** |
| concurrent stages + 4 audit workers | 9.9 s |

Under concurrency the cheap stages inflate from contention (links 3.0 to 4.8 s)
without showing on the wall. **The cost is not performance**: collapsing build and
checks into one step loses at-a-glance "link check failed" against "a11y failed" in
the Actions UI, so a fused summary has to carry the distinction (the script's exit
code 2 already separates them). Two things CI would otherwise find out late:
`checks.yml`'s "Install Chromium" step exists only for `check_a11y.mjs`, and stops
being separable from the build if the audit becomes a build task; and the two
workflows build differently (`tbdocs-gh-pages.yml` passes `--url` and `--baseurl`,
and its link pass the matching `--base-path`; `checks.yml` passes neither), so a
fused entry point has to follow the tree it was given.
