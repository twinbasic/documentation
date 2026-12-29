# Accessibility — WCAG 2.2 AA

Target: WCAG 2.2 AA conformance for the online site at `docs.twinbasic.com`, with
text contrast taken to AAA (1.4.6). The work is done and gated: the axe scan
(`scripts/check_a11y.mjs`, `scripts/lib/axe-scan.mjs`; see
[WIP.A11y.md](../../../WIP.A11y.md)) reports no violations. This file records what the
site does and why, so that a change does not undo it.

## Rule: no HTML in markdown

An accessibility fix must not push raw HTML or ARIA attributes into `docs/`
markdown, which stays readable and diffable. A fix lives in one of:

- **`builder/template.mjs`** --- the page skeleton, sidebar, search, breadcrumbs, footer.
- **`builder/render.mjs`** --- markdown-it renderer rules and post-processing
  (admonitions, tables, anchor headings, code blocks).
- **SCSS** --- focus indicators, motion, contrast.
- **JS** (`just-the-docs.js`, `theme-toggle.js`, `figure.js`) --- ARIA state,
  live regions, focus management, keyboard handlers.

A fix that needs per-page semantic knowledge the builder cannot infer is written
down as a content-authoring guideline in `WIP.Authoring.md` and applied in a
separate pass. Avoid that.

## What the site does

### Keyboard and semantics (Phase 1)

- The theme toggle, the menu button and the nav expanders are `<button>`s. The
  menu button and the expanders use `aria-expanded` (a disclosure, not
  `aria-pressed`), and the menu button carries `aria-controls="site-nav"`.
- The diagram controls (download and copy as SVG or PNG, zoom) are
  `<button type="button">`s with accessible names, not `<a href="#">`. The zoomed
  overlay has a visible close button, traps focus, and returns focus to the
  trigger.
- `.btn-reset` has a `:focus-visible` ring (2 px, offset 2 px), as the search
  input and the copy-code button do. Opacity alone is not a focus indicator.
- **1.9 Code blocks:** `div.highlight` is focusable with a visible ring, so that a
  keyboard user can scroll a wide block with the arrow keys. A scrollable region
  that cannot take focus is unreachable. (render.mjs cites this.)

### ARIA and announcements (Phase 2)

- Search is a combobox: the input has `role="combobox"`, `aria-haspopup="listbox"`
  and `aria-expanded`; the results are a `role="listbox"` of `role="option"`
  items; `aria-activedescendant` tracks the arrow-key selection. The input has no
  redundant `tabindex`.
- One shared `<div id="a11y-status" class="sr-only" aria-live="polite"
  aria-atomic="true">` announces the search result count, a successful copy, and
  a theme change.
- Table header cells in `<thead>` get `scope="col"` from the `th_open` renderer
  rule.
- The mobile sidebar: opening moves focus to the first link, closing returns it to
  `#menu-button`, Escape closes. A full Tab-wrap trap was left out, as AA does not
  need it.
- A global `prefers-reduced-motion: reduce` override shortens animation and
  transition durations and turns off smooth scrolling.
- Admonitions carry `role="note"` (NOTE, TIP, IMPORTANT) or `role="alert"`
  (WARNING, CAUTION), set in `rewriteAdmonitions()`. The footer inside
  `#main-content` is `role="contentinfo"`.

### Contrast (3.1)

The scan once passed because it loaded `_site/` over `file://`, where root-absolute
asset URLs never resolve: every page was audited unstyled. **It scans
`_site-offline/`, in both themes and at two viewports.** Do not point it at the
online tree over `file://`.

- Text meets **AAA** (7:1 body, 4.5:1 large) in both themes; the light link colour
  is `$purple-200`, which keeps the active-nav gradient above 8:1 even at its
  opaque end. Hierarchy comes from `font-weight: 350` rather than a dimmer colour.
- The dark `$code-background-color` is one value (`#212121`): a lighter one let
  tokens clamped against another background fail on js, json, yaml and html blocks
  and on inline code in links.
- **Syntax tokens are clamped at 4.5:1 at emit time** in
  `builder/highlight-theme.mjs`; 7:1 would flatten the IDE palette.
- The scan's *incomplete* (needs review) contrast results are not defects: axe
  cannot compute contrast against the active-nav gradient, SVG `<text>` in the
  BuildInfo charts, or syntax spans over the tinted code background. They are
  covered by hand and by the emit-time clamp.

### Polish (Phase 3)

- **3.2 Target size (2.5.8):** axe's own viewport emulation measures it, never the
  unstyled `file://` preview. The `target-size` rule is enabled. The diagram
  controls are a wrapping flexbox (`justify-content: flex-end`, `gap`) of buttons
  with `min-height: 24px`, so focus order matches visual order.
- **3.3 Heading skip:** reference pages are written `# Chapter` then `### Section`
  on purpose, so that GitHub's rendering of the raw markdown keeps a modest
  heading size. `headingLevelNormalizePlugin` (a markdown-it core rule, before
  `header-id` and `toc`) raises sub-chapter headings one level **only on a page
  that has `h1` and `h3` and no `h2`**. A page that uses `h2` is its author's own
  structure and is left alone. Ids are text-derived, so anchors and the in-page
  ToC are unaffected. The `h1`-then-`h3` style is deprecated (new content uses
  `##`), so the rule is a self-retiring bridge that avoids rewriting hundreds of
  files at once. Several pages mix `##` and `###` and are left as written (the
  FAQ, Do-Loop, Painting, Windowless and Fusion were the known ones): they are
  candidates for hand cleanup, and the sample scan does not cover them. Several
  `<h1>` on one page is intentional (an `h1` is a chapter) and axe does not flag
  it.
- **3.4 Breadcrumb separator:** `content: "/"` then `content: "/" / ""`, so the
  slash shows but is not announced; the first declaration is the fallback for
  Safari before 17.4.

## The scan's configuration

`axe.run` with the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`
and `heading-order` enabled by name. **All five tags are needed**: axe's tag match
is literal with no version roll-up, so `wcag22aa` alone skips every rule tagged
only for WCAG 2.1 (`autocomplete-valid`, `avoid-inline-spacing`,
`css-orientation-lock`, `label-content-name-mismatch`). `heading-order` is
`best-practice`-tagged and is excluded by the tag filter unless enabled.
A violation exits 1. The sample of pages is `SAMPLE_PAGES`, derived by
`scripts/pick_a11y_sample.mjs` from construct coverage; the pages once
hand-picked sat between 2,175 and 2,694 elements and carried no table, image,
disclosure widget or video card, so several rules had nothing to run on and the
gate reported a clean pass anyway ([WIP.A11y.md](../../../WIP.A11y.md)).

## Phase 5 — the theme toggle

A 3-state cycle, **system → light → dark → system**, defaulting to system, and
working with no JavaScript. One cycling icon button in the header (not a
segmented control).

- **State.** `localStorage['theme']` is `'light'` or `'dark'` for an explicit
  choice, and absent for system (returning to system does `removeItem`).
  `<html data-theme="light" | "dark">` mirrors it, absent for system, so the CSS
  media query keeps governing and follows an OS change with no `matchMedia`
  listener. The inline `<head>` script sets `data-theme` before first paint (no
  flash), in a `try/catch`, and must agree with the client script on the key.
  `docs/assets/js/theme-toggle.js` cycles the modes, sets `data-theme-choice` on
  the button (which picks the icon), and reveals the button; the button ships
  `hidden`, so with JS off there is no dead control.
- **CSS.** Dark styles are emitted under both contexts (`docs/_sass/custom/_theme.scss`'s
  `dark-theme` mixin; `builder/scss.mjs`):
  ```css
  @media (prefers-color-scheme: dark) {
    html:not([data-theme="light"]) { /* dark */ color-scheme: dark; }
  }
  html[data-theme="dark"]  { /* dark */ color-scheme: dark; }
  html[data-theme="light"] { color-scheme: light; }
  ```
  A media query adds no specificity, so the `:not([data-theme="light"])` guard and
  the attribute selector are what let an explicit choice beat the OS default.
  The compiled dark block ships twice because just-the-docs themes by duplicating
  whole rule sets (gzip makes that cheap); the token refactor that removes the
  duplication is open: [FUTURE-WORK.md](FUTURE-WORK.md) B19.
- **Name.** The accessible name carries the current state: `aria-label` is
  "Theme: Follow system", "Theme: Light" or "Theme: Dark", set on the first
  silent sync and on each click, with the change announced through `#a11y-status`.
  `aria-pressed` cannot model three states.
- **Icons.** System, sun and moon, decorative (`aria-hidden`), shown by
  `[data-theme-choice]`. The button inherits the `.btn-reset` focus ring and keeps
  24x24 px and 3:1 icon contrast in both themes.
