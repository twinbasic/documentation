# twinBASIC Documentation --- The Accessibility Scan

What the axe scan is, how its sample is chosen, and why tuning it is dangerous. The gate
roster is in [WIP.Build.md](WIP.Build.md#the-gate-roster).

`check.bat` runs [modules/twinDocs/scripts/check_tree_fresh.mjs](modules/twinDocs/scripts/check_tree_fresh.mjs) (refuses a tree
older than its sources), [modules/twinDocs/scripts/check_dot_fit.mjs](modules/twinDocs/scripts/check_dot_fit.mjs),
[modules/twinDocs/scripts/pick_a11y_sample.mjs --check](modules/twinDocs/scripts/pick_a11y_sample.mjs) (see
[Choosing the sample](#choosing-the-sample)) and
[modules/twinDocs/scripts/check_a11y.mjs](modules/twinDocs/scripts/check_a11y.mjs), which runs puppeteer + axe-core over a sample
of pages against WCAG 2.0/2.1/2.2 at Level A + AA (plus `heading-order`) and exits non-zero on
any violation. It requires `build.bat` to have produced an up-to-date tree.

What the scan *is* (page list, viewports, themes, blocked requests, axe run options) lives in
[modules/twinDocs/scripts/lib/axe-scan.mjs](modules/twinDocs/scripts/lib/axe-scan.mjs), shared with the correctness gate and the
measurement rig; `check_a11y.mjs` is only the reporting front end. All five WCAG tags
(`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) must be listed: axe matches tags
literally, with no version rollup.

What is easy to break:

- It scans **`_site-offline/`, not `_site/`**. The online tree's root-absolute asset URLs
  resolve to nothing under `file://`, so every page would load unstyled and every contrast
  result would be a meaningless pass.
- It scans each page **in both themes and at two viewports**. Dark mode is a separate
  stylesheet: it re-emits every JTD base rule under `html[data-theme=dark]`, which raises its
  specificity from (0,0,1) to (0,1,2), so a root-level single-class rule in
  the docs theme's `docs.scss` that overrides a bare element selector **applies in light mode and
  silently does not in dark**. Prefix such rules with `.main-content`.
- It injects a **patched** axe bundle (`SOURCE_PATCHES['plain-color-fields']` in
  `axe-scan.mjs`: `Color2`'s WeakMap-emulated `#private` fields become plain properties, about
  -26 % of the run). Every axe-core upgrade re-runs `check_a11y_fingerprint.mjs --patches
  plain-color-fields` and `check_axe_patch_equiv.mjs` (CI and `test.bat` run the second); if a
  result ever looks wrong, re-run with `--stock-axe` first, which says whether the patch is
  implicated.
- It **blocks the search index** (`search-data.js`, `lunr.min.js`; `BLOCKED_REQUESTS`): it is
  most of a run's load time and never touches the DOM axe walks. Do **not** extend the block
  list to `just-the-docs.js`: it installs the search combobox ARIA, and blocking it makes axe
  see *less* (colour-contrast nodes on `Select-Case` drop 54 → 2), silently masking coverage.
- **The whole nav is audited once** (owner, 2026-12-25): on `FULL_NAV_PAGE`
  (`/tB/IDE/Reference/Menu/Window.html`, four levels deep, so the inserted tree's own branch is
  open), at both themes and viewports. Every other audit blocks `NAV_SCRIPT` (`nav.js`), and so
  sees the nav an online reader gets: the top level and the page's own branch, which the build
  writes into every page of both trees, less the online "Contents" link. `nav.js` does one thing,
  replace that list with the whole tree (about 2,000 links, 4,700 elements), so blocking it was
  argued from source. It made a small page tiny: `/404.html` went from about 4,900 elements to
  196, Dim from about 5,000 to 634. `gotoPage` decides per load (`blockedFor`), so every tool
  that opens pages through `newAuditPage` and `gotoPage` (`sweep_a11y.mjs` too, whose list
  includes the page) audits the whole nav exactly once; `buildMatrix` refuses a sample without
  the page and warns when `--pages` drops it.
- **It audits `A11Y_WORKERS` pages at once** (4, `modules/twinDocs/scripts/lib/a11y-workers.mjs`; the owner's
  limit, 2026-12-25), and under Drover `run_gates.mjs` gives its unit that many lanes. **On CI it
  audits one page per logical processor** (owner, the same day), in a step of its own after the
  other gates, so that its audits have the runner's processors to themselves (a trial:
  [WIP.Build.md](WIP.Build.md#the-gate-runner)). Each worker is a **browser context** of its own
  (`AUDIT_PAGE_MODE`), which Chromium gives a renderer process; all of them share one browser
  process (owner, the same day: no separate browsers, which add a browser, GPU and network
  process each; locally 4 browsers took 21.4 s against 24.1 s for 4 contexts, in one run each).
  **Not tabs of one context:** two of them hung an audit until puppeteer's 180 s protocol
  timeout, most likely because only one tab of a context counts as visible and `gotoPage`'s
  image `decode()` never settles in the other. The audits end in any order; `check_a11y.mjs`
  prints its report afterwards, in the matrix's order. `perf/axe-parallel.mjs --compare` checks that
  a parallel run finds what one worker finds, audit for audit.

**A local pass on the geometry rules is authoritative only because the face is pinned.**
`target-size` measures rendered boxes, and an inline element's height is its font's content
area, so it moves with whatever `system-ui` resolves to (15--19px at the mobile h3 size; see
[WIP.Typography.md](WIP.Typography.md#why-this-is-not-only-a-cosmetic-change)).
[Self-hosting the text face](WIP.md#typography) pins it at 17px, which makes a local pass match
CI's. It does not licence trimming the paddings back: `font-display: swap` puts the first frames
of a load, and a reader whose font request fails, on the fallback, so the 15--19px band is still
the range a fix has to clear. Give a font-dependent measurement margin against the *smallest* of
those numbers, prefer a rule that meets the floor on declared size, and check the whole site for
the rule rather than the sample.

**axe does not evaluate whether a focus ring is actually visible**, only that focusable things
are reachable and labelled, so a ring that is drawn and then clipped away passes every rule.
`.aux-nav` is `overflow-x: auto`, and the overflow spec turns the other axis from `visible` to
`auto`, so it is a scroll container that clips at its padding box on all four sides: an outset
ring on anything in there loses every side on the clip edge. Only a manual keyboard pass sees
it. So the theme toggle gets an inset ring (`outline-offset: -2px` on `#theme-toggle`, in
the docs theme's `docs.scss`; an id selector, to out-rank the dark compilation's
`html[data-theme=dark] .btn-reset:focus-visible`), and **Chrome's UA `outline: auto` does not
rescue a link in there either**: it clips top and bottom like any outset ring, so the "twinBASIC
Home" link has an author ring at `outline-offset: -2px` too
(`.aux-nav a.site-button:focus-visible`), with a dark-mode colour override.

## Loading the offline tree over `file://`

`file://` does work *through puppeteer*: `modules/twinDocs/scripts/check_a11y.mjs`, `modules/twinDocs/scripts/sweep_a11y.mjs` and
the `perf/` rigs all load `_site-offline/` over `file://` and get correct computed styles, which
is the reason the offline tree exists.

## Heading permalinks

The chain icon beside every heading is **deliberately `aria-hidden="true" tabindex="-1"`**,
which looks like a defect and is not. With a name, every heading would appear a second time in a
screen reader's links list, named identically, with nothing marking it as a permalink (thousands
of extra links site-wide); axe would still pass `link-name`, because it asks only whether a name
exists. It stays a real `<a href>` so right-click Copy Link Address, middle-click and the
status-bar preview are untouched. The keyboard and screen-reader equivalent is
`renderSectionLinks` in [builder/themes/docs/template.mjs](modules/twinDocs/builder/themes/docs/template.mjs): one
`<details class="section-links">` per page, listing every heading, at the top of the footer
(`renderFooter`), omitted on a page with fewer than two headings. **A closed `<details>` subtree
is `notRendered`**, so the feature costs one tab stop per page.

- **It is emitted from the template, not from the markdown render.** The PDF book
  (`page.renderedContent`, [book.mjs](modules/twinDocs/builder/book.mjs)) and the search index
  ([search.mjs](modules/twinDocs/builder/search.mjs)) are upstream of the template, so the block reaches neither
  and nothing has to be marked or stripped downstream; the same holds for the anchor icons and
  `renderChildrenNav`. A future page-level addition that *does* need to reach the book goes in
  that field, not behind a marker attribute.
- **`min-height` for target-size belongs to `.main-content summary`** (same specificity, later
  in the docs theme's `docs.scss`); a local `min-height` on `.section-links > summary` silently loses.
  The summary keeps the UA's `display: list-item`: `display: flex` makes Chrome drop the
  disclosure triangle, the only thing marking it as openable.
- axe excludes `aria-hidden` subtrees wholesale, so the icon vanishing from `link-name` and
  `target-size` is axe seeing less, not the markup being better. What makes the design sound is
  that the element is gone from the accessibility tree and the tab order, independently of axe.

### State audits

**A closed `<details>` is invisible to the scan** (`notRendered`), so a defect inside it (say
`target-size` on every link) would pass `check.bat`. `a11y.stateAudits` in
[twindocs.site.mjs](twindocs.site.mjs) layers entries onto the page x theme x
viewport matrix that apply a DOM mutation from `PAGE_STATES` after navigation and before the
audit.

- **Every `PAGE_STATES` function must assert it found what it expected.** A state that
  silently no-ops degrades into a second audit of the default page: slower, still green,
  covering nothing. The `section-links-open` applier throws unless it finds exactly one
  disclosure holding at least two links, and returns the count for `check_a11y.mjs` to print.
- **The gate cannot vouch for this.** A change to *which DOM is walked* is
  `check_a11y_fingerprint.mjs`'s blind spot ([Changing the scan](#changing-the-scan)). Adding
  elements is the safe direction, but it still has to be argued from source and demonstrated
  (revert the fix in-page and the open audit must report what the closed one does not). Run the
  A/A control (`--baseline production --candidate production`) after touching the matrix: a
  nondeterministic state audit would surface there.
- **Item count buys nothing; pick the cheap host.** The defect class is per-link geometry,
  identical for every item, and long labels only *wrap* at mobile, which makes a target taller.
  Menu/Window (14 items) hosts it, not Pipeline-Stages (72).

`sweep_a11y.mjs` still audits every page closed only; the full-site sweep does not cover the
open state.

Syntax-highlight token colours are kept above 4.5:1 by
[builder/highlight-theme.mjs](modules/twinDocs/builder/highlight-theme.mjs), which clamps any colour of the
vendored `.theme` files that fails against the code-block background, keeping hue and
saturation; the vendored themes stay faithful to the IDE.

## Choosing the sample

The scan audits a sample of the site's pages, so its page list decides what it can report at
all, and a list that stops being representative fails *silently*: a sample with no table,
image, `<details>` widget or video card leaves `image-alt`, the table rules and
`scrollable-region-focusable` with nothing to run on, and the gate reports a clean pass. The
full-site sweep ([modules/twinDocs/scripts/sweep_a11y.mjs](modules/twinDocs/scripts/sweep_a11y.mjs): every page, both themes,
both viewports, about 20 min) is the check on the sample.

So the sample is derived, not hand-kept. [modules/twinDocs/scripts/pick_a11y_sample.mjs](modules/twinDocs/scripts/pick_a11y_sample.mjs)
holds **construct families** (`FAMILIES`, with those of this site's own markup from `a11y.families` in
[twindocs.site.mjs](twindocs.site.mjs), which also holds the sample itself): markup shapes some axe rule keys on, each recording
the rule that would otherwise have nothing to run on.

- `--check` (default; `check.bat` and both CI workflows): every family the site uses is covered
  by a sample page, or exit 1 naming the gaps and the cheapest page that would close each.
- `--propose`: greedy set cover seeded from the current `SAMPLE_PAGES`, ranked by measured
  per-page cost from the sweep's JSONL when there is one; `--fresh` covers from scratch.
- `--census`: what each family is, how many pages use it, which uses it most.

Audit cost is super-linear in element count (`k = 2.73` on real pages, almost all in
`color-contrast`), so the cheapest cover is not the smallest one.

**When the docs start using a construct they have not used before** (a new admonition shape, a
figure, a widget), add a family for it in `FAMILIES`, or in `a11y.families` where only this site has it. Leaving it out is not neutral: the rule
for that construct never runs anywhere.

## Changing the scan

axe is the site's correctness oracle, which makes it dangerous to tune: a change can make axe
see *less* and still report a clean pass. Blocking `just-the-docs.js` looks like a 130 ms win
and is one.

So any change to *what the scan runs* goes through
[modules/twinDocs/scripts/check_a11y_fingerprint.mjs](modules/twinDocs/scripts/check_a11y_fingerprint.mjs) first. It runs the full
matrix twice, once under each of two named configurations of the scheme registry in
`axe-scan.mjs`, against one build in one process, and diffs the findings audit by audit
(`--list` names the schemes; `--candidate <scheme>`).

- **Its blind spot**: it compares a candidate against a baseline produced by that same scheme's
  element set, so it cannot detect a change that stops auditing elements *entirely*. Anything
  touching which DOM is walked (viewport, visibility, request blocking) has to be argued from
  source.
- **It compares *which* findings, never their shape.** `no-html` passes it and would still
  crash the reporter (`node.html` null, `.slice()`). The gate is necessary, not sufficient.
- **The source patch is gated twice, and both are needed**: `check_a11y_fingerprint.mjs`
  audit by audit and `check_axe_patch_equiv.mjs` value by value, because the fingerprint
  compares `incomplete` as a rule-id set and would not notice a colour error that shifted ratios
  without flipping a pass/fail. The patch asserts an exact occurrence count at each
  substitution point, so an axe-core bump fails loudly.
- **Every axe-core upgrade needs the fingerprint gate run across it**: axe ships new and revised
  WCAG rules between minors, and the patches are pinned to the bundle's text.
- **`ab-axe.mjs` cannot resolve an effect under ~20 %** (tracer overhead and GC swamp the
  signal). Use [perf/ab-axe-pages.mjs](modules/twinDocs/perf/ab-axe-pages.mjs) for anything modest, and run
  `--scheme production` as an A/A control before believing a small delta. `config-only` is
  declined: `noHtml` and `selectors: false` remove the fields that say which element failed.

Cost attribution lives in `perf/ab-axe.mjs`, `perf/probe-axe-dom.mjs` and
`perf/probe-axe-scaling.mjs`; the investigation is
[builder/PLAN-axe-perf.md](modules/twinDocs/builder/PLAN-axe-perf.md). Whether axe could run in Node instead
of Chromium, and what a faster Chromium scan starts from, is
[WIP.AxeCompat.md](WIP.AxeCompat.md).
