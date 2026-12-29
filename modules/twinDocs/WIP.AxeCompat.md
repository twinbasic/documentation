# twinDocs --- Running axe without Chromium

Could the accessibility scan run axe-core in Node, against a DOM library patched where it
falls short, instead of in Chromium? Investigated on 2026-12-25 against axe-core 4.13.0,
jsdom 31.3.0 and happy-dom 21.0.4, and **parked**: the owner turned to making the Chromium
scan faster ([Where the next work starts](#where-the-next-work-starts)). The scan itself is
[WIP.A11y.md](WIP.A11y.md); its cost model is [builder/PLAN-axe-perf.md](builder/PLAN-axe-perf.md).

Paths are from the engine's folder, but for those of the twinBASIC documentation, the site these notes
mean by "this site": a path in the text that starts with `docs/`, `eval/`, `plugins/`, `indexer/` or
`add-in/` is that site's.

**The short answer.** The cascade is nearly solved; layout is the whole problem. jsdom, with
two patches, gives Chromium's result for every rule of the scan that needs no geometry, on
every audit of the sample. The four rules that need geometry --- `color-contrast`,
`target-size`, `scrollable-region-focusable` and `link-in-text-block` --- are the ones that
have caught this site's real defects, and without a layout engine they either see nothing or,
worse, pass. A Node scan is only worth having with a layout engine behind it, and that engine
would be a second implementation of the site's rendering, which Chromium would still have to
check.

## The tools

`perf/axe-compat/` (a lab folder: not linted, not a gate). Each file says in its first lines
how to run it. jsdom and happy-dom are not dependencies of the repository; `hosts.mjs` says
how to install them under `%TEMP%`. In Git Bash set `MSYS_NO_PATHCONV=1` on the command, or
an argument such as `/tB/Core/Dim.html` is rewritten into a Windows path.

| File | Role |
| --- | --- |
| `hosts.mjs` | Opens a page of the offline tree in jsdom or happy-dom with the scan's blocked requests, the jsdom patches (`patchJsdomWindow`) and `freezeStyles`. |
| `collect-chromium.mjs` | The production scan in Chromium, through `axe-scan.mjs`, reduced to node counts per rule per audit. |
| `collect-dom.mjs` | The same matrix in a Node host, reduced the same way. |
| `compare.mjs` | Rule by rule, a Node host's counts against Chromium's: `same`, `close` (within 10 %), `differs`. `--rule <id>` and `--detail` list the audits. |
| `style-diff.mjs` | The properties axe reads, for every element of one page, in both hosts, by property. |
| `probe-regression.mjs` | Injects a CSS regression into a page in both hosts and runs the named rules on the page as built and as regressed. |

## What axe asks of its host

From the bundle (`node_modules/axe-core/axe.js`), not from its documentation:

- **A DOM**, and `getComputedStyle` for about fifty properties: `display`, `position`,
  `visibility`, `opacity`, `overflow-x/y`, `z-index`, the colours and backgrounds, the font
  properties, `transform`, `clip`, `clip-path`, the mask properties, `pointer-events`,
  `content` for pseudo-elements, and the rest of what `isStackingContext` reads.
- **Geometry**: `getBoundingClientRect` and `getClientRects` per element (an inline element's
  line fragments), `Range.getClientRects` per text node, `scrollWidth`/`clientWidth` and their
  heights, the viewport and the scroll offsets, and `innerText` (`link-in-text-block`'s
  `matches`).
- **Not hit testing.** axe builds its own grid of element boxes (`_createGrid`) and works out
  the stacking order itself from computed styles (`createStackingOrder`); `elementsFromPoint`
  is a fallback. So a host supplies boxes, not answers about what is on top.
- **One paint dependency**: `isIconLigature` draws text on a canvas to detect icon fonts. The
  site has no icon font (its icons are inline SVG), so a host may answer "not a ligature".

The scan admits 71 rules (`axe.getRules` for the five WCAG tags, plus `heading-order`).

## Measured

Baseline: the production matrix in Chromium (72 audits, 122 s on 2026-12-25, of which
104.5 s in `axe.run`; see [the slow baseline](#where-the-next-work-starts)).

**jsdom, unpatched, the full matrix** (377.7 s, 323.5 s in `axe.run`, about 3x Chromium):

- 32 rules that had nodes gave identical counts on all 72 audits: the ARIA rules, `listitem`
  (4,098), `heading-order` (1,032), `image-alt`, the table rules, `nested-interactive`,
  `summary-name`, `button-name` and others. 27 rules have no nodes on this site in either host.
- `link-name` counted one node more per audit: the active nav link, whose `href`
  `just-the-docs.js` never removed because it threw first (patch 1 below).
- `color-contrast` 31,100 passes and 1,316 incomplete in Chromium; 0 and 72 in jsdom.
  `link-in-text-block` 2,592 passes against 0. `scrollable-region-focusable` 252 against 0.
- `target-size` **passed** 4,136 nodes, more than Chromium's 4,098, on boxes of zero size.

**jsdom with the two patches** (Dim and Pipeline-Stages, 8 audits): every rule but
`color-contrast`, `link-in-text-block` and `scrollable-region-focusable` gives Chromium's
counts, `target-size` included --- because both pass everything on the page as built.

**`target-size` cannot catch a defect without layout.** With `.main-content summary`'s
`min-height` reverted on FAQ at mobile (light), Chromium reports 14 violations and 25 passes;
jsdom passes all 39, as on the page as built. That is the hazard WIP.A11y.md warns of ---
axe seeing less and still reporting a pass --- in its clearest form.

**happy-dom** gave the same per-rule picture as jsdom on Dim (4 audits) at about 47 s an
audit against jsdom's 5, and was not run further.

### The cascade

`style-diff.mjs` on Dim (dark, mobile; 5,079 records), with the patches: 33 of the 44
properties compared are identical on every element. Pipeline-Stages (light, desktop; 11,889
records) was compared before patch 2 was written, and showed the same kinds of difference
plus the nav gradients that patch fixes. The rest are understood:

| Property | Cause | Matters to axe |
| --- | --- | --- |
| `width`, `height`, `margin-top` | Chromium reports the used value, in px | needs layout, not the cascade |
| `overflow-x/y` | the rule that makes `visible` compute to `auto` when the other axis is not `visible` | yes: a small patch, not written |
| `padding-*` on `<button>` | jsdom's UA stylesheet has no button padding (Chromium's is `1px 6px`) | yes, for `target-size`: one UA rule, not written |
| `font-family` | quoting in the serialisation | no |
| `transform` | Chromium reports `none` for an element with no box, and a `matrix()` otherwise | no: axe only compares with `none`, on rendered elements |

### The jsdom patches

In `hosts.mjs`, applied in `beforeParse`. Both were found by `style-diff.mjs`, and both are
about the site's own scripts, not axe: **a Node host has to supply the browser APIs the
page's scripts call, not only the ones axe calls.**

1. **`Element.prototype.scrollIntoView`**, a no-op. `just-the-docs.js`'s `scrollNav` calls it
   on the active nav link and then removes the link's `href`; jsdom throws at the call.
2. **`HTMLLinkElement.prototype.disabled`**, forwarded to the sheet. `just-the-docs.js`'s
   `disableHeadStyleSheets` switches off `just-the-docs-head-nav.css`, the no-JS fallback that
   puts a gradient on every nav link. jsdom implements `disabled` on `<style>` but not on
   `<link>` (its own TODO in `HTMLLinkElement-impl.js`), so 1,998 links kept a
   `background-image`, which would push `color-contrast` into incomplete. jsdom's cascade
   does skip a disabled sheet (`resolve.js`); only the property was missing. The patch
   remembers the value until the sheet has loaded, since jsdom loads `<link>` sheets
   asynchronously.

**A false lead, for whoever picks this up.** Before patch 2, re-inserting every `<style>`
element "fixed" the gradients and looked like a stale style cache in jsdom. It was not: the
re-inserted `jtd-nav-activation` `<style>` came back enabled, after the script had disabled
it, and its `background-image: none` happened to cover the fallback. Seven nav elements
still differed, which is what gave it away.

Also patched in the probes: **jsdom's screen size**, a constant 1024x768 in
`living/window/environment.js` that the window, media queries and viewport units all read
through the module's `getScreenSize`, so replacing that function sets the viewport.

### Speed

jsdom spends its time in itself: on a profile of Dim (4 audits), 40 % in its CSS code (the
cascade, selector matching, serialisation) and 25 % in its DOM collections; axe's own frames
are small. jsdom recomputes the cascade on every `getComputedStyle` call, and axe does not
change the DOM while it runs, so `freezeStyles` computes each element's style once: Dim and
Pipeline-Stages went from 38.0 s to 32.4 s of `axe.run`, against Chromium's 33.2 s. **The
numbers are noisy** (Dim alone with the freeze took 18.5 s on a loaded machine, more than
without it) **and flatter jsdom**: there `color-contrast`, about 60 % of a Chromium audit,
does almost nothing.

## Layout, the open question

What a host would have to supply is narrow and well defined --- boxes, line fragments, text
ranges and scroll sizes --- but computing it for this site means block and inline layout with
real line breaking, flex (209 rules in the combined stylesheet), a few grids, tables
(Pipeline-Stages has 35), floats, absolute and fixed positioning, transforms, and 669 media
queries. Good news: no custom properties, no `:is`/`:where`/`:has`, no `@layer` or
`@container`.

What exists, from the npm registry on 2026-12-25 (none installed or tried):

- **`taffy-layout`** (4.1.1): WebAssembly bindings for Taffy, the Rust engine behind Blitz.
  Its README claims block layout with floats, flexbox and grid, and a measure callback for
  text. No inline formatting context and no tables: those would be ours.
- **`yoga-layout`**: flexbox only.
- **Text**: `book/typeset/font.mjs`, the book's shaper, already gives Chromium's widths
  exactly for Source Serif 4 and Cascadia Mono and nearly for Inter, whose contextual
  alternates (`calt`) it does not read ([WIP.BookTypeset.md](WIP.BookTypeset.md#the-light-shaper-against-chromium)).
  The site's faces are pinned, so text widths are not the obstacle.

How exact the geometry must be depends on the rule:

- `scrollable-region-focusable`: a code block's line width against its container's width.
  Monospace, so tractable.
- `color-contrast`: which boxes lie under each text run. Approximate geometry gives the right
  stack for most text; the edge cases (text overflowing its container, the copy button over a
  code block, fixed and sticky elements) are where defects hide.
- `target-size`: to the pixel. An inline target's height is its font's content area, and
  WIP.A11y.md records a 15--19 px band at the mobile h3 size depending on the face.

**Whatever engine, Chromium stays as the check on it.** A home-grown layout's errors become
false passes in exactly the rules that matter, so it would need a periodic comparison with
Chromium over the whole site (the `compare.mjs` method, at `sweep_a11y.mjs` scale) --- moving
Chromium from every run to a calibration run, not removing it.

### A cheaper use of what works

Without layout, the patched jsdom host already reproduces every rule of the scan that needs
no geometry. Those rules could run over **every page** rather than the sample, where the
sample's coverage is the weak point WIP.A11y.md describes; Chromium would keep the geometry
rules. Not pursued: at about 4 s an audit, jsdom over the whole site is slower than
`sweep_a11y.mjs`.

## Where the next work starts

The owner's direction (2026-12-25): make axe faster in Chromium, with parallel work (worker
threads or similar) worth considering. What this investigation turned up for that:

Done the same day, and recorded in [WIP.A11y.md](WIP.A11y.md) (its "What is easy to break"):

- **The slow baseline was the nav, not the machine.** 72 audits took 122 s at batch priority and
  114 s at `timing`, every page 3--5x slower than the times in `axe-scan.mjs`'s comments: the
  offline `nav.js` puts the whole nav tree, about 4,700 elements, into every page. The whole nav
  is now audited once, on one page (owner), and `nav.js` blocked on the rest.
- **`check_a11y.mjs` audits 4 pages at once**, each in a browser context of its own, and its unit
  holds 4 lanes under Drover; on CI one per logical processor (owner). Tabs of one context hang
  (WIP.A11y.md says why). `perf/axe-parallel.mjs` and `jobs/axe-parallel-timing.job.json`
  measure contexts and separate browsers at 1, 2 and 4 workers, as a `timing` job, and check
  that every run finds what one worker finds. At `timing` priority, one run each: serial 114.0 s
  with the whole nav on every page, 69.9 s with it once; 4 contexts 24.1 s (2.90x), 4 browsers
  21.4 s (3.26x). Contexts it is (owner), without an A/B.

CI runs the scan in a step of its own, after the other gates, one audit per logical processor:
a trial, to be judged by the scan's time on CI ([WIP.Build.md](WIP.Build.md#the-gate-runner)).
Still open: splitting the matrix into Drover units of its own instead of one unit of 4 lanes.
