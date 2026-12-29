# Text browsers — the plan

Paths are from the engine's folder, but for those of the twinBASIC documentation, the site these notes
mean by "this site": a path in the text that starts with `docs/`, `eval/`, `plugins/`, `indexer/` or
`add-in/` is that site's.

The site should read well in a browser with no CSS and no JavaScript. The page text is fine;
these problems are in the page furniture:

1. A picture in two themes prints its description twice.
2. Controls that only work with JavaScript are in the HTML (figure buttons, copy buttons, nav
   expanders, theme toggle, search box).
3. An inline Graphviz diagram prints its labels as run-on words.
4. The footer links run together.
5. Nothing checks any of this.

Nothing is built. The owner paused item 1 (2026-11-17), with its recommendation below not yet
approved. Items 2 to 5 are surveyed, not decided: [Items 2 to 5](#items-2-to-5).

## The benchmark (owner)

**w3m 0.5.3, plus whichever text browser exposes a given problem** (owner, 2026-11-17). For
pictures that is w3m and lynx; lynx also exposes item 2 (it prints `(BUTTON)` for each icon-only
button, where w3m prints nothing).

lynx, w3m, links2 and elinks are installed in WSL `Ubuntu-24.04`. Serve the built tree from
inside WSL (`python3 -m http.server <port> --bind 127.0.0.1` in `docs/_site`) and dump with
`w3m -dump -cols 100 -O UTF-8 <url>`, `lynx -dump -width=100 -nolist -display_charset=utf-8
<url>` or `links2 -dump -width 100 -codepage utf-8 <url>`. From Git Bash, set
`MSYS_NO_PATHCONV=1` for the one `wsl` call, and put the commands in a script file run with
`wsl -d Ubuntu-24.04 -e sh <script>`, since `$var` inside `wsl -- bash -lc '…'` is expanded by
the wrong shell.

## Item 1: a picture in two themes

`themePairPlugin` writes a picture in two themes as two `<img>` with the same `alt`
([WIP.Build.md](WIP.Build.md#pictures-in-two-themes)). A text browser ignores the CSS that hides
one, so it prints both descriptions (w3m and links glue them together, lynx separates them).

How the browsers print an `<img>` (defaults, no configuration):

| The `<img>` has | w3m | lynx | links2 | elinks |
|---|---|---|---|---|
| `alt="X"` | X | X | X | `[n]`X |
| `alt=""` | `[basename]` | nothing | nothing | nothing |
| `alt=" "` | a space | a space | nothing | a space |
| no `alt` | `[basename]` | `[file.ext]` | nothing | nothing |
| `srcset` and no `src`, `alt=""` | nothing | nothing | nothing | nothing |
| the `hidden` attribute | ignored | ignored | ignored | ignored |

w3m prints `[basename]` for an empty alt because `ignore_null_img_alt` is on by default; it
skips any `<img>` with no `src`. So the second `<img>` of a pair prints nothing in both w3m and
lynx only as **`alt=""` with no `src`** (the URL in `srcset`) or **`alt=" "`**; the name a screen
reader needs must then come from ARIA. An `<img>` with only `srcset` is valid HTML; an `alt=""`
image may carry no `aria-*` except `aria-hidden="true"`.

Candidates tried (each changes only the dark `<img>`); the gate is the site's a11y check:

| | Markup | Result |
|---|---|---|
| A | dark: `alt="" aria-label="X"` | prints once; axe `presentation-role-conflict` on every dark picture; invalid ARIA |
| B | both `alt=""`, one `.sr-only` X | w3m prints `[basename][basename]`X; no named image |
| W | dark: `alt=" " aria-label="X"` | prints once; **fails the gate's `image-alt`** (whitespace-only alt, even with `aria-label`) |
| L | dark: `alt="" aria-labelledby=<light>` | as A |
| A2 | A with `srcset`, no `src` | as A, and the figure bar loses its SVG group in dark: `figure.js` reads `img.src` to decide which formats to offer (needs `currentSrc`) |
| **R1** | dark: `<span class="pic-dark" role="img" aria-label="X"><img srcset alt=""></span>` | prints once; passes everything; valid; layout identical |
| R2 | both in one `<span role="img" aria-label="X">` | as R1 |

No candidate fetched the other theme's pictures. Not measured: Firefox, Safari, real screen
readers; A, L and A2 work in Chrome only because it lets a global ARIA attribute override the
implicit presentational role of `alt=""`.

### Recommendation: R1 (not yet approved)

An ARIA name on a `role="img"` wrapper is plain ARIA every engine supports; on the `<img>` it
breaks ARIA in HTML. R1 over R2: the light `<img>` stays as today (the book's `lightOnly` still
only deletes the dark element), and R2's one advantage, a name that holds without the CSS, is
not needed, since the hidden image is already out of the accessibility tree under the stylesheet
that hides it.

What building R1 takes:

- **`themePairPlugin`** ([builder/render.mjs](builder/render.mjs)): write the dark image as the
  span above, class moved from the `<img>` to the span, in a renderer rule (not the token stream,
  so the figure rule still sees two image tokens). `aria-label` is `renderInlineAsText` of the
  image's children, escaped.
- **`lightOnly`** ([builder/theme-pictures.mjs](builder/theme-pictures.mjs)): delete the span with
  its image. **`pngPictures`**: rewrite `srcset` as well as `src` and `href`.
- **`HTML_COMBINED_RE`** ([builder/offline-rewrite.mjs](builder/offline-rewrite.mjs)): add `srcset`
  beside `href|src` (one URL, no descriptor; a URL ending in a comma would be misread).
- **`figure.js`**: in `shownImage`, take the laid-out image among `.fig-container img`
  (`getClientRects().length`), since the dark `<img>`'s own `display` is not `none` when only its
  span is hidden; in `sources`, read `img.currentSrc || img.src`.
- **`custom.scss`**: in zoom, the span is the flex item, so `.fig-container[data-zoomed] > img`
  needs a counterpart for `> .pic-dark`. **Never give the span a `display`**: one such rule
  outranks the theme's `display: none` and shows both pictures.
- **Tests and notes:** `test/render.test.mjs` (the `themePairPlugin and lightOnly` blocks), the
  "Pictures in two themes" rule in [WIP.Build.md](WIP.Build.md), row 12 of
  `docs/Documentation/Pipeline-Stages.md`. Gates: `build.bat && check.bat && test.bat` and
  `node scripts/compare_trees.mjs`, which should differ only in the picture markup.

`figure.js` and the figure CSS are also what item 2 changes, so whichever lands second rebases on
the other.

### A link to a picture

`themePairPlugin` pairs a link to a picture the same way (the "Full size" link it was written
for); the built site has none today, but one prints twice in all four browsers. A link with text:
the dark link needs only `aria-label`, its visible text coming from CSS (`content:
attr(aria-label)` on `:empty::before`); neither built nor decided. A link around a paired image
needs nothing more.

### Measuring again

No script is kept. Serve `docs/_site` from Node and rewrite each pair per candidate; a fresh
browser context per theme mode (`localStorage` `theme`; `emulateMediaFeatures`
`prefers-color-scheme`); record the accessibility snapshot, the requests, axe and the figures'
boxes. What misleads: a closed `<details>` hides its pictures from the tree and the network, so
open every one; lazy loads counted too early (Building's pictures are ~19,000 px down), so scroll
each into view and wait until `complete`; screenshot bytes of the same markup differ between
runs, so compare geometry.

## Items 2 to 5

Surveyed by dumping a spread of pages in all four browsers. Already fine: the page text,
tables (lynx runs a row's cells together; nothing to fix), the skip link, the nav (a plain list;
its Contents link goes to `/nav.html`), and the icon sprite's `<title>` text (an SVG `<title>`
prints in none). lynx prints `#alternate` at the top of every page, the `<link rel="alternate">`
to the markdown copy: harmless. ELinks applied none of the CSS that hides things and adds nothing.

### Item 2: controls that need JavaScript

The build writes each into the HTML and each does nothing without its script: the menu button
(`#menu-button`), the nav expanders (`.nav-list-expander`), the search box (`#search-input`), the
theme toggle (`#theme-toggle`, written with `hidden`), the copy buttons (`.copy-code`) and the
figure bar (`.fig-controls`, `builder/themes/docs/assets/js/figure.js`). lynx prints `(BUTTON)` for each; w3m
prints nothing for buttons, but an empty input and an empty list item for the search box and
theme toggle.

- **The fix that clears both browsers:** each script creates the controls it operates, so the
  HTML holds none of them. **`hidden` does not help**: every text browser ignores it.
- The nav expanders and the menu button change the layout, so their script must add them before
  first paint, or the nav moves.
- **Not `<a download>`** for the figure's download buttons: it would work without JavaScript but
  put their text into both browsers' output.

### Item 3: inline diagrams

An inline Graphviz diagram (`builder/inline-diagram.mjs`) prints its labels in source order as one
run of words, and ELinks numbers the linked boxes. No markup keeps them out: SVG `<text>` prints
whatever the `<svg>` carries (`aria-hidden`, `role="img"` and `hidden` change nothing); an SVG's
`<title>` prints in none, its `<desc>` prints; `<object data="x.svg">` prints its fallback in w3m
and lynx, nothing in links2. The choices, which need the owner's decision:

- **Accept the run of words.**
- **Put a text version beside the diagram** (a caption or list); a text browser then prints it,
  followed by the run of words.
- **Stop inlining the diagram** (an `<img>` or `<object>` with a text alternative): loses the
  linked boxes and the `currentColor` theming that inlining is for.

### Item 4: runs and repeats

Things only CSS keeps apart print as one run: the footer's actions (`.footer-actions`,
`renderFooterCustom()` in `builder/themes/docs/template.mjs`) and legal line (`.footer-legal`), a download
card's buttons (`.download-actions` in `docs/Downloads/index.md`), and two images with no
whitespace between them (item 1's glued copies). The fix is a `<ul>` the CSS lays out in a row,
or a separator in the markup that the CSS hides. "twinBASIC Home" also prints twice on every
page: from the sidebar's `nav_external_links` and the header's `aux_links`.

### Item 5: a check

Only w3m and lynx are needed: `w3m -dump` and `lynx -dump` over the pages the accessibility check
samples (`scripts/pick_a11y_sample.mjs`), flagging a picture's description printed twice,
`(BUTTON)` in lynx, in w3m an empty list item, an empty input `[   ]` or a `[basename]` from an
image with an empty alt or none, and a diagram's run of labels (until item 3 is decided, report
only how many).

**Where it can run is open.** Not `check.bat` (the browsers are not on npm). CI could install
them (`apt-get install w3m lynx` on `ubuntu-latest`), but `check_ci_workflows.mjs` requires CI to
run exactly the wrappers' gates, so a CI-only gate needs that rule widened. Otherwise it is a tool
run by hand through WSL, like `sweep_a11y.mjs`.

### A browser with CSS but no JavaScript

Headless Chrome through puppeteer with JavaScript off stands in for Dillo and NetSurf (not
installed): the page looks as it does with JavaScript, the theme follows the OS, and the search
box, nav arrows and figure bar are drawn and do nothing. Item 2's fix clears this case too.
