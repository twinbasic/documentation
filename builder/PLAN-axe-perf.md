# axe-core performance evaluation

What `axe.run` spends its time on during the accessibility scan, what of that is avoidable in
a headless batch run, and the one change that was taken. The investigation is finished; this
file keeps its conclusions, the reasons behind the scan's design and the measurement lessons.
Line references are to `node_modules/axe-core/axe.js` (unminified), at the pinned version.

> **On the numbers.** Every "24 audits" figure here is the matrix as it was measured: six
> sample pages x two themes x two viewports. The sample has been widened since (see
> [Phase 4](#phase-4-widen)). Ratios and conclusions are per-audit and unaffected; read no
> absolute figure as current. All timings are from a 16-core Windows box, mostly single runs:
> they rank things; they do not give absolutes for another machine.

## Outcome

**Decision: `plain-color-fields` adopted (-26 %). Take nothing else.**

What pays is a vendored source patch: replacing `Color2`'s WeakMap-emulated `#private` fields
with plain properties is **26 % across a realistic page set and 30 % on large pages**, gated
audit by audit and verified value by value. It is wired into `check_a11y.mjs` (`AXE_PATCHES`),
guarded by `check_axe_patch_equiv.mjs` in `check.bat` and both CI workflows, and reversible in
one command with `--stock-axe`. At six small pages it was worth ~0.7 s of a ~10 s scan and would
not have justified the maintenance; it is worth it because the scan was widened to pages where
one very large page dominates and `color-contrast` dominates that page.

What the investigation produced besides:

- **The cost model.** Audit cost fits **k = 2.73 in element count** on real pages
  (R² = 0.95), and the exponent lives almost entirely in `color-contrast`. The other 63 rules
  are linear with a flat per-element cost.
- **The mechanism.** `Color2` (`axe.js:18186`): six `#private` fields emulated by Babel with six
  `WeakMap`s and a `WeakSet`, fourteen weak-collection operations per construction, multiplied
  by a background stack that deepens with the page.
- **A correctness gate**, `scripts/check_a11y_fingerprint.mjs`, and a live demonstration
  (`no-html`) that it is necessary and **not sufficient**.
- **A sampling correction.** The first sample held only small pages and none of the site's
  tables, images, disclosure widgets or video cards; widening it found six violation classes on
  54 pages. The sample is now derived and its coverage gated by
  `scripts/pick_a11y_sample.mjs --check`.

## Version: line numbers are pinned, and why

Roughly fifty citations in this file are line numbers into `axe.js`, so `package.json` pins
`"axe-core": "4.13.0"` exactly, with no caret, as it does `puppeteer` and `pdf-lib`, the other
packages reasoned about at source level. If `node -p "require('axe-core/package.json').version"`
says otherwise, treat every line number as approximate and re-locate by symbol name.

An upgrade re-invalidates the citations **and** can legitimately change the findings (axe ships
new and revised WCAG rules between minors). Run both gates across the bump and read the
fingerprint diff as news, not as a regression to suppress:

```sh
node scripts/check_a11y_fingerprint.mjs --patches plain-color-fields
node scripts/check_axe_patch_equiv.mjs
```

## The apparatus

| Tool | Role |
|---|---|
| `scripts/lib/axe-scan.mjs` | The single definition of "the scan": page list, viewports, themes, blocked requests, run options, the scheme registry, the fingerprint function. Shared so that production, the gate and the rig cannot drift: if they did, the gate would stop gating what production runs. |
| `scripts/check_a11y_fingerprint.mjs` | The correctness gate. Two schemes, one build, one process, diffed audit by audit. Exit 0 identical, 1 differ, 2 harness error. |
| `perf/ab-axe.mjs` | The measurement rig: rule ablation and config-lever A/B, pinned, paired, per-audit CPU sample time. |
| `perf/ab-axe-pages.mjs` | Untraced, interleaved per page; the one that decides anything under ~20 %. |
| `perf/trace-cpu-stats.mjs` | Trace parsing shared with `ab-css.mjs`. |
| `perf/probe-axe-dom.mjs`, `perf/instrument-axe-dom.js` | Exact DOM operation counts per rule. |
| `perf/probe-axe-scaling.mjs` | The scaling curve, the `--rules`/`--scheme` split, and `--cpu-profile`. |
| `SOURCE_PATCHES` in `axe-scan.mjs` | Named substitutions against the injected bundle, so a patch candidate can be gated and measured before anyone maintains a fork. |

The scheme registry gives one name one meaning for the gate and the rig: `production`,
`no-html`, `no-selectors`, `no-autoplay-audio`, `no-preload`, `violations-only`, `config-only`
(the first three of those plus preload), and the `no-contrast` ablation, flagged `gates: false`
because it is expected to change the findings.

```sh
node scripts/check_a11y_fingerprint.mjs --list          # scheme registry
node scripts/check_a11y_fingerprint.mjs --candidate no-html
cd perf && node ab-axe.mjs --runs 5                      # default two-rule ablation
cd perf && node ab-axe.mjs --rules none --per-rule       # per-rule timing table
```

The scan reads the built offline tree (`build.bat`) and needs Chromium (`npx puppeteer
browsers install chrome`).

## Correctness gate

axe is the correctness oracle, so a change can silently make it see *less* while still
reporting a pass. This nearly happened once: blocking `just-the-docs.js` looked like a 130 ms
win and quietly dropped `color-contrast` nodes on `Select-Case` from 54 to 2.

The gate, across every audit: `violations` have an identical sorted `ruleId:nodeCount`;
`incomplete` has an identical sorted `ruleId` **set**. Node counts are excluded from
`incomplete` because `resultTypes` truncates each excluded group's `nodes` to `[nodes[0]]`
(`19149-19158`), so a count fingerprint would read `:1` everywhere and stop discriminating.
Both schemes run against **one build**: comparing across a rebuild gives false diffs, since the
BuildInfo page embeds the build's own Gantt chart.

**Known blind spots.**

- The gate compares a candidate against a baseline produced by that same scheme's element set,
  so it **cannot** detect a change that stops auditing elements entirely. Anything touching
  which DOM is walked (viewport, visibility, request blocking) must be argued from source.
- It compares *which* findings axe produces, never their shape. The `no-html` scheme passes the
  gate on every audit and would still crash the reporter, because `noHtml: true` makes
  `node.html` null and `check_a11y.mjs` calls `.slice()` on it. Treat the gate as necessary,
  not sufficient.
- It compares `incomplete` as a rule-id set, so a colour error that shifted ratios without
  flipping a classification passes it. That is why `check_axe_patch_equiv.mjs` also checks the
  patch value by value.

## What Phase 0 had to add — the noise was not where this section assumed

Measurement lessons, from building the rig.

- **Wall clock is too noisy; pin the CPU and compare paired.** `perf/pin-cpu.mjs` brings single-run
  variance from 15-25 % to ~3 %. Measure on-CPU time from the embedded V8 profile, paired
  against an interleaved baseline, as `perf/ab-css.mjs` does. (Its shape transferred; the script
  itself no longer runs, and the retarget is `ab-axe.mjs`.)
- **The noise on this workload was not where those rules assumed** (17 % variance while pinned;
  fixing both causes took it to 2 %). First, V8 compiles function bodies lazily, so the first
  `axe.run` in a context compiles most of a 1.3 MB library inside the measured window:
  `ab-axe.mjs` does one discarded in-page run first (`--in-page-warmup`). Second, the parent
  `JSON.parse`d multi-MB traces between measurements, which was the larger cause: traces are
  parsed once, after every run has been captured.
- **A fresh browser per run is worse than reusing one**, until the lazy compile is fixed: it puts
  a full compile into every sample (461-780 ms on identical configurations).
- **Measure a steady-state loop**: `--iters` (default 5) runs N `axe.run` calls in one traced
  window and divides. A citable number wants `--runs 7 --iters 10`; the headline is the median
  paired difference, with mean and SD beside it.
- **When a variant's SD dwarfs the baseline's, distrust the variant, not the effect.**
  `ab-axe.mjs` read `plain-color-fields` as a wash (-39 ms median, SD 166 against a baseline SD
  of 9) and `config-only` as 9 ms ± 14: the tracer's overhead plus GC timing swamps a ~10 %
  effect. Interleaved, untraced, median-of-4 runs gave +10.6 % and -10.7 %, against an A/A
  control of -0.4 %. Use `ab-axe.mjs` for large effects and per-rule attribution,
  `ab-axe-pages.mjs` for anything under ~20 %.
- **The rig's limit is large pages.** A 2 s audit needs a fresh browser and a 253 KB page load
  per run, so a pair costs ~8 s and thermal drift dominates (baseline SD 28 % on a 2.6 s mean).
  The techniques that got a 0.35 s audit to 2 % variance do not scale; a citable large-page
  number needs a different approach, not more pairs.
- **Profile `axe.js`, not `axe.min.js`**, or every frame is a mangled letter. Injection is 22 ms
  for the minified bundle against 28 ms for the unminified one, so the patch's need for
  `axe.js` costs ~0.14 s over the whole matrix.
- **Blink event names** are the C++ symbols (`LocalFrameView::performLayout`,
  `Document::recalcStyle`, `Document::rebuildLayoutTree`, `Document::UpdateStyleAndLayout`),
  not the DevTools display names. Event counts come only from
  `analyze-trace.mjs --children <parent>`.
- **`only-R` is exact**: `ruleShouldRun` (`20569-20583`) tests `runOnly.type === 'rule'` before
  the explicit `rules[id].enabled` branch. The pair `cost(R)` = baseline - `drop-R` and `shared`
  = `only-R` - `cost(R)` separates a rule's own cost from the shared setup (grid, tree) billed
  to whichever rule touches it first.
- `perf/probe-parallel.mjs` shards a PDF render across browsers; it is not the page-concurrency
  probe, and does not reproduce the concurrency numbers below.

## What `axe.run` does

1. Config and rule setup (`_normalizeRunOptions`, `20833`): cheap.
2. Tree construction (`_getFlattenedTree`, `19034-19045`): a `VirtualNode` per element and per
   text node (`19101-19108`).
3. Selector-frequency pre-pass (`_getSelectorData`, called eagerly in `runRules`, `30016`).
4. Grid construction (`_createGrid`, `15434-15489`), lazy and memoized behind
   `cache.get('gridCreated')`, so billed to whichever rule touches it first.
5. Rule matching and check evaluation.
6. Result serialisation: eager (`new DqElement(node)` at `29237`, which reads `outerHTML`) and
   lazy (`processAggregate` to the `selector`/`ancestry`/`xpath` getters).
7. `audit.after` passes and the reporter (`createReport`, `30314`, ~8 % of an audit).

**Nothing amortises between runs**: `teardown()` (`30001-30010`) clears every memoized function,
the cache and `axe._tree`, so each of the 4 variants of a page re-pays the tree, the pre-pass
and the grid in full.

## Findings

### Phase 1: cost by rule, and the scaling curve

- At a typical ~2,400-element page an audit is ~350 ms; `color-contrast` is ~210-250 ms of it
  and is the only rule with a marginal cost. Running one trivial rule alone costs 28 ms, so the
  unconditional setup is at most 28 ms. **Per-rule disabling is not a lever.**
- Layout is one flush, not thousands: `Δrecalc` and `Δlayout` were 0 on every variant.
- The scaling curve of the whole audit is quadratic on replicated pages (k = 1.96, R² = 0.99:
  an 8x page costs 60x), and on real pages k = 2.73. Nine real pages, 2,175 to 5,231 elements:
  143 ms to 1,607 ms; `PictureBox` costs 4x `Select-Case` for 1.7x the elements. The cost
  tracks content: every syntax-highlighted token is a `<span>` with a colour to resolve.
- The super-linear term is entirely inside `color-contrast` (its `getComputedStyle` count fits
  k = 1.998; the other 63 rules fit 1.28).

### The five suspected defects, with verdicts

- **D1 `_createGrid` style reads: confirmed, linear.** ~18 `getPropertyValue` reads per element
  on a cached declaration (not ~14 style resolutions), ~100-120 ms of a ~385 ms audit. Not a
  cost-model problem.
- **D2 the memoization layer is O(n) (`memoizee` with no `primitive` option, `indexOf` scans at
  `5972`, `6004`, `6011`; 23 memoized functions): refuted.** Every memoized frame combined is
  **0.45 %** of self-time at 9,475 elements, and the half of the rule set without
  `color-contrast` uses the same layer and scales linearly. The O(n²) shape is real in source
  and would matter at some larger size; it is not what matters now. **Do not spend a vendored
  patch on it.**
- **D3 `html` serialised eagerly for every result node: real, modest, lumpy.** 503 `outerHTML`
  reads per audit totalling 826 KB. The only lever is `axe.configure({ noHtml: true })`, which
  passes the gate and crashes the reporter (above).
- **D4 `generateSelector` runs a query per ancestor level: closed.** The whole audit issues 351
  `querySelectorAll` calls, sub-linear in page size (k = 0.83).
- **D5 preload fetches an asset nothing consumes: correct diagnosis, negligible cost.** Two rules
  carry `preload: true`; `matchTags` (`20558-20560`) does no WCAG-version rollup, so
  `css-orientation-lock` (`experimental`) does not run but `no-autoplay-audio` does, which fires
  `_preload`. Its CSSOM has one consumer, the rule that is not running. The rule costs ~28 ms
  and does zero DOM operations. **Contingent:** if axe's default `tagExclude` ever stops
  excluding `experimental`, `preload: false` would start degrading a real rule.

### Phase 2: the mechanism

Bottom-up self-time at 9,475 elements: `_classPrivateFieldInitSpec` 23.6 % (3.9 % at 2,380),
`matches` 6.7 %, `_classPrivateMethodInitSpec` 4.8 %, `_checkPrivateRedeclaration` 3.2 %,
`_classPrivateFieldSet` 2.5 %. `find-callers.mjs` attributes the first almost entirely to
`Color2` (3.19 s of a 12.5 s run). axe-core ships only a Babel-downleveled bundle (`files:`
lists `axe.js` and `axe.min.js`), so `Color2`'s fields and brand check (`18184-18196`) cost
`WeakSet.has/add` plus 6 x `WeakMap.has/set` per construction, before any colour maths; the
`.red`/`.green`/`.blue` setters add more. The cost is the product of two levers: how many
Colors are constructed (the background-stack walk, which makes it super-linear) and what each
costs (the emulation). Native `#private` fields are nearly free.

### Dead hypotheses (do not revisit)

- **Cooperative yielding (H1).** axe 4.13 has none: `queue()` is synchronous (`11711-11801`),
  `performance.now()` appears once (inside the perf timer), no `requestAnimationFrame` or
  `requestIdleCallback`. The one `setTimeout(0)` per rule fires after that rule's work.
- **Shadow-DOM flattening, frame handling** (the site has no iframes), **forced synchronous
  reflow**: `color-contrast` does not hit-test (`getRectStack` queries axe's own grid), and
  `VirtualNode` caches `computedStyle`, `boundingClientRect` and `clientRects`. Contrast does
  bypass the caches in two places (raw `getComputedStyle` at `27203`; `findPseudoElement`'s
  ancestor walk, `27312-27318`).
- **Concurrency.** One browser with N pages plateaus at ~3.5x (9.3 s serial, 2.7 s at 16 pages),
  so making axe cheaper is the only lever with real headroom.

### Phase 3: the patch, and what was declined

**`plain-color-fields`** (`SOURCE_PATCHES`): `Color2`'s six `#private` fields become plain own
properties, removing every `WeakMap` access and the `WeakSet` brand. Ten real pages, stock and
patched interleaved, 4 reps: total 7,880 ms to 5,818 ms (-26.2 %); pages under 3k elements
-10 %, pages of 3k or more -29.7 %, rising monotonically with element count (25.3, 29.2, 30.1,
33.0 %), as the mechanism predicts.

- *Safety.* All 26 call sites (`18190-18356`) were enumerated and the patch asserts an exact
  occurrence count at each, so an axe bump that moves the code fails loudly and cannot revert
  silently to the slow path (verified against a moved target, a changed count, an unknown patch
  name, and `patches` with `minified: true`). The backing bindings are parameters of the
  bundle's top-level IIFE and appear nowhere outside `Color2`; `_classPrivateFieldSet`'s return
  value is unused at every call site; all six fields are assigned before either return path, so
  every instance keeps one hidden class.
- *Correctness.* The gate passes; value-by-value checks over 11 colour-string forms, both
  accessor pairs, the copy constructor, luminance and `toHexString` agree. 20 of 21 cases are
  byte-identical; the one difference is that `Object.keys(color)` now lists the six backing
  fields, which no consumer reaches (`Color2` has an explicit `toJSON`, and `color-contrast`
  puts only `toHexString()` strings into results).
- *The cheap variant* (drop only the redeclaration guard and brand assert) measured 8 ms ± 18:
  not worth it.
- *The cost.* The site's correctness oracle depends on a text substitution against a pinned
  `axe-core`. Contained by the exact-count assertions, by `check_axe_patch_equiv.mjs` (in
  `check.bat` and both CI workflows, before the a11y check), and by `--stock-axe`.

**Declined, and why.**

- **`config-only`** (`noHtml: true` + `selectors: false` + `no-autoplay-audio` off) measures
  -10.7 % (11 pages of 11 positive), but `noHtml` and `selectors: false` delete the two fields
  that say which element failed (`node.html`, `node.target`). Every defect in Phase 4 was
  identified from exactly those; a scan that reports "six violation classes, somewhere" costs
  far more than the ~2 s it saves. Declined on diagnostic grounds, not cost.
- **`resultTypes`** and the other config levers: every one measures within noise of zero at
  every size tested.
- **Theme collapse (H4)**: see below.

### Landing options

1. *Config only* (`noHtml`, `selectors: false`, `no-autoplay-audio` off, possibly
   `resultTypes`): no maintenance, gate-clearable; declined as above.
2. *Scheduling*: theme-axis collapse only (H4). Ours.
3. *Vendored patch*: aimed first at D2 (withdrawn), then at `Color2`: taken.

### H4: variant collapse, corrected

The first proposal (run the full rule set once per page; contrast per theme, target-size per
viewport; 2-3x) is struck for the **viewport** half: the `md` breakpoint is 800 px, the viewports
(1280/375) straddle it, and `.site-nav` and `.main-header` are `display: none` on mobile while
`#menu-button` is desktop-hidden (`layout.scss:102-116, 40-47, 167-171`). With `excludeHidden`
true by default (`29118`, `29145-29151`) the two viewports walk near-disjoint DOM subtrees. That
is a per-element partition, not a per-rule property, and the gate cannot see the loss.

The salvaged version collapses only the **theme** axis (full rule set in light,
`{color-contrast, link-in-text-block}` in dark; ~17 % of the scan on the six-page sample,
~2.7 s of ~21 s on the widened one). **Declined**: the dark compilation re-emits every JTD base
rule under `html[data-theme=dark]`, raising its specificity, so a non-colour defect can differ
between themes (the footnote underline applied in light and not in dark with no colour change).
Giving up 97 % of dark-mode rule coverage to save ~13 % of wall clock, straight after narrow
coverage had hidden six violation classes, is the wrong direction. It stays available if wall
clock ever becomes the binding constraint (it would also need per-theme rule sets in
`runMatrix` and a gate mode that compares findings unioned over the theme axis).

Harness hazards if it is ever revived: `data-theme-choice` stays `"system"` because the harness
sets `data-theme` directly and never clicks the toggle; and `theme-toggle.js` is `defer`, runs
`apply("system")` (`removeAttribute("data-theme")`) before `DOMContentLoaded`, and the harness
waits on `domcontentloaded`, so the harness currently wins. Change either side and every "dark"
audit silently becomes a light one.

### Phase 4: widen

The sample was blind, not merely small. Across the original six pages there were 0 tables, 0
images, 0 `<details>`, 0 video cards, 0 `<kbd>`, 0 footnotes, 1 blockquote, 1 callout and 2
`<dl>`: `image-alt`, `th-has-data-cells`, `td-headers-attr`, `scope-attr-valid`,
`definition-list`, `dlitem` and `scrollable-region-focusable` had nothing to run on, and
`0 violation(s)` was being read as a statement about the site.

`scripts/sweep_a11y.mjs` (every content page, both themes, both viewports, streaming to JSONL)
found **six violation classes on 54 pages, every one in a construct the sample could not see**,
since fixed: `scrollable-region-focusable` (JTD's `.table-wrapper` had no `tabindex`),
`link-in-text-block` (the footnote back-link's class defeated JTD's `a:not([class])`
underline), `target-size` (FAQ `<summary>` elements and a heading-as-link at the mobile h3
size), `heading-order` (the legacy h1-to-h3 normaliser only repairs pages with no h2),
`role-img-alt` (a diagram with empty alt became `role="img" aria-label=""`), `color-contrast`
(a Mermaid export made in a dark theme).

- **The sample is now derived.** `pick_a11y_sample.mjs` names the construct families, each with
  the rule that has nothing to run on without it, and `--check` fails when the site uses one no
  sample page carries (~1 s, no browser, in `check.bat` and both CI workflows). `--propose`
  does the greedy set cover, seeded from the current list; `--fresh` covers from scratch, to
  ask whether the existing pages still earn their place. The sample added
  `Pipeline-Stages.html` (the site's largest), `Features/index.html`, `Menu/Window.html`,
  `Videos/tB.html` and `Procedures-and-Functions.html` to the original six.
- **Redirect stubs cannot be sampled.** Each stub carries `<script>location=...</script>`, so
  the browser has navigated to the target before the audit runs and the stub audit is the target
  audit, duplicated. Both tools exclude stubs by name.
- **Cost of widening**: six pages 6.2 s of audit, eleven pages 15.3 s (2.45x), with
  `Pipeline-Stages.html` alone 30 % of the total. Cost tracks element count super-linearly, not
  page count, so any representative-set design must weight by element count.
- **Any single-class rule in `custom/custom.scss` that overrides a bare element selector is
  beaten in dark mode.** The dark stylesheet is a second Sass compilation that re-emits every
  JTD base rule under its own scope (`html[data-theme=dark] a` is (0,1,2) against a bare
  `.reversefootnote`'s (0,1,0)). Prefix such a rule with `.main-content`. Scanning both themes
  is not a formality: a light-only scan would have passed the half-fixed footnote underline.

## Rule-set facts that bind

- The scan's tag list is `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`: `matchTags`
  does no version rollup, and there is no `wcag22a` tag in 4.13. A shorter list silently skips
  rules (`autocomplete-valid`, `avoid-inline-spacing`, `label-content-name-mismatch`).
- `heading-order` is re-admitted with `rules: { 'heading-order': { enabled: true } }`, which
  works because `ruleShouldRun` tests an explicit `rules[id].enabled` before the `runOnly` tag
  filter, so one best-practice rule can be re-admitted without the rest.
- `--check-ids` strictly dominates axe for duplicate ids (`duplicate-id` is deprecated in 4.13
  and excluded by the tag set).

## Open questions

- **The site-wide static check does not cover what the sample does not reach.**
  `check_links.mjs` implements three a11y checks (`img-missing-alt`, `empty-href`,
  `empty-anchor`), two weaker than axe's (`empty-anchor` treats any element child as content, so
  `<a href=x><img alt=""></a>` passes statically and fails axe's `link-name`). The
  author-supplied surface (`link-name`, `svg-img-alt`, `th-has-data-cells`, `td-headers-attr`,
  the `definition-list`/`dlitem` rules) is audited on the sample only, not the ~1,000 pages. The
  pressure is to widen the scan, which is what makes per-audit cost binding.
- **Re-measure on large pages first** if the representative-set work adds any: the rig is at its
  limit there (above), and the case for making `color-contrast` cheaper comes before the case
  for widening further.
- **`heading-order` guards only the sampled pages**: five known h1-to-h3 survivors (FAQ,
  Do-Loop, Painting, Windowless, Fusion) are not in the sample. Whether that still holds is
  unchecked.
