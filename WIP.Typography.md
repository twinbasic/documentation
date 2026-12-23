# twinBASIC Documentation --- Typography and Diagrams

Why the type system is built the way it is, and why every diagram is Graphviz
DOT measured with Inter's own widths. [WIP.md](WIP.md#typography) names the faces and
points here. Neighbours: [WIP.Fonts.md](WIP.Fonts.md) (how the subset `.woff2` files are
produced) and [WIP.A11y.md](WIP.A11y.md) (the scan that a change in type metrics can move).

## The three faces

All SIL OFL 1.1, committed as subset `.woff2` under [docs/assets/fonts/](docs/assets/fonts/)
beside their licence files.

| Face | Where |
|------|-------|
| **Inter** | all web text; PDF headings, running heads and captions; DOT diagram labels |
| **Cascadia Mono** | all code, inline and block, web and PDF |
| **Source Serif 4** | PDF body text only |

Inter is the brand face: twinbasic.com names it first in its own stack. Cascadia Mono is the
**ligature-free** cut of Microsoft's terminal font --- in a *language* reference the literal
characters are the subject matter, so a face that draws `->` as one mark works against the
text, and any replacement must be ligature-free too. No web stylesheet references Source
Serif, so no reader downloads it.

## Rules

### Regenerating the fonts

How the `.woff2` files are produced is in [WIP.Fonts.md](WIP.Fonts.md). Two things from it
touch this file: **regenerating Inter means regenerating `builder/inter-metrics.json` too**
(see [Teaching Graphviz what Inter measures](#teaching-graphviz-what-inter-measures)), and the
generator is Python for a reason documented there that should be read before anyone tries to
port it.

`python scripts/build_fonts.py` (needs a network connection) and `node scripts/build_dot_metrics.mjs`
(needs only a browser) produce committed artifacts, not build output; a build needs neither.

### Diagrams, and the rest of the type system

Every diagram is Graphviz DOT --- sources under `docs/assets/images/dot/` for
shared diagrams, `Images/` beside a page for one that belongs to it. The `.svg`
is a build artifact.

- **Edit the `.dot`, never the `.svg`**, and never set a diagram's `font-family` anywhere else: a Don't in [WIP.md](WIP.md#donts), with its reason. Graphviz's WASM build has no font machinery at all --- it falls back to Times for any face it does not know.
- `node scripts/check_dot_fit.mjs` is the gate on exactly that, and runs inside `check.bat`. Run it after touching any diagram.
- **A diagram whose boxes link** (a `URL` on a node or cluster, relative to the page's rendered URL, which the browser resolves it against: a markdown link on the same page is first looked up against the source file's folder, so the two can be written differently, as on `Documentation/index.md`) declares its nodes in reading order and sets `outputorder=nodesfirst`: that order is the Tab order. Each linked box has a `tooltip`, a sentence or two on what it links to; without one the hover text is the raw label. `builder/inline-diagram.mjs` makes it a group of links when it is inlined; `Tools-Groups.dot` is the example.
- **Scale a diagram whole, or not at all.** Stretching an SVG up inflates its labels; shrinking the text alone unmoors the labels from their boxes.
- **A `@font-face` added to [docs/_sass/custom/_fonts.scss](docs/_sass/custom/_fonts.scss) needs its stack added to [docs/_sass/modules-dark.scss](docs/_sass/modules-dark.scss) as well**, and must stay inside the `emit-font-faces` mixin: a Don't in [WIP.md](WIP.md#donts), with its reason.
- **Run the full a11y sweep after any change that moves type metrics.** An inline element's measured height is its font's content area, so `target-size` results move with the face. The sample can stay clean while the full sweep regresses ([why](#why-this-is-not-only-a-cosmetic-change)).

## Why this is not only a cosmetic change

An inline element's measured height is its font's content area, so WCAG 2.5.8
`target-size` results move with whatever `system-ui` resolves to on the machine
running the scan (19px on Segoe UI, 15px on CI's Liberation Sans at the same declared
size). Pinning the face settles the number at 17px everywhere.

It does **not** make the generous paddings unnecessary, and they must not be
trimmed back. `font-display: swap` means even a normal load spends its first
frames on the fallback, and a reader whose font request fails, or who turns
webfonts off, stays there. The rule that no font can unsettle is one that
meets the floor on *declared size*, which is what `.footer-actions > *` does;
prefer that shape where the layout allows it.

**A footnote back-link shows the hazard.** It is a bare inline `<a>` holding a
single U+21A9 with no padding, so its target is whatever box the font gives that
glyph, and none of those meets 24 x 24. It can pass on axe's *spacing* exception,
and a wider glyph fails it (Inter's arrow is wider than Segoe UI's). The link is
sized outright (`display: inline-block; min-width/min-height: 24px`).

**Treat a target that passes only on the spacing exception as unfixed**: the result
depends on the font, the surrounding layout and the viewport at once.

## Where the wiring lives

- [docs/_sass/custom/_fonts.scss](docs/_sass/custom/_fonts.scss) --- the
  `@font-face` rules (as a **mixin**) and the `$tb-body-font-family` / `$tb-mono-font-family` stacks.
- [docs/assets/css/just-the-docs-combined.scss](docs/assets/css/just-the-docs-combined.scss)
  --- includes `fonts.emit-font-faces` and passes the stacks into JTD's
  `$body-font-family` / `$mono-font-family` through the `meta.load-css` `$with` map.
- [docs/_sass/modules-dark.scss](docs/_sass/modules-dark.scss) --- passes the
  same two stacks again. **This is not redundant.** The dark compilation
  re-emits every JTD base rule under `html[data-theme="dark"]`, which raises
  `body { font-family: ... }` in specificity; leave the dark side on
  the defaults and the site renders Inter in light mode and system fonts in
  dark, invisible unless you check both themes.
- [builder/template.mjs](builder/template.mjs) --- `fontPreloads()` emits the
  two `<link rel="preload">` tags. `crossorigin` is mandatory even same-origin:
  font fetches are always CORS-mode, and a preload whose mode does not match
  the `@font-face` fetch is not reused, so the file downloads twice.
- [docs/assets/css/print.css](docs/assets/css/print.css) --- the book's own
  `@font-face` block and three stacks; [builder/pdf.mjs](builder/pdf.mjs) copies every
  face it names into `_site-pdf/`, reading the list from print.css.

Two rules:

1. **`@font-face` is emitted exactly once, from the light compilation.** That is
   why `_fonts.scss` exposes a mixin: the dark entry point emits its whole payload
   twice, once per dark selector, and an `@font-face` nested inside a selector is invalid.
2. **`url()` in both stylesheets is relative (`../fonts/...`), never root-absolute.**
   The compiled CSS lands at `assets/css/` in all four trees, so a relative URL
   resolves identically online, in the `file://` offline mirror, in the `--baseurl`
   tree and in the PDF source.

## Diagrams

Inline SVG inherits the page's font environment, so the self-hosted faces apply
to diagram labels too --- `figure.js` and `figurePlugin` put the SVG in the DOM rather than
behind an `<img src>`, which would isolate it from the document's `@font-face`
rules. The DOT sources and `builder/gantt.mjs` name the Inter stack directly.

**Every diagram is Graphviz DOT, and it measures with a font it has never seen.**
A committed export is only correct for the metrics the layout was computed with.
The WASM build carries no font machinery, only the built-in width tables for the core
PostScript families, and falls back to Times for anything else: `fontname="Inter"` gives
byte-identical geometry to `fontname="NoSuchFontXYZ"`. Times is far narrower than Inter,
so every box comes out about 11% too small and labels are painted outside their boxes.
axe does not evaluate SVG `<text>` geometry, so no accessibility scan reports this.
[builder/dot-metrics.mjs](builder/dot-metrics.mjs) fixes the cause
([below](#teaching-graphviz-what-inter-measures)); the gate `node scripts/check_dot_fit.mjs`
renders every committed diagram with the real webface and fails if a label sits outside
the box Graphviz drew for it.

## Teaching Graphviz what Inter measures

`applyInterMetrics()` overwrites the Times family's four width arrays in Graphviz's
`textspan_lut.c` table with Inter's advances after `Graphviz.load()`. Three facts make that work:

- **The table is reachable**: `_module.HEAPU8` exposes the module's linear memory.
- **It is read on every layout, not cached.**
- **Inter already routes there.** The name lookup is permissive and falls back to Times, so
  patching Times is what makes `fontname="Inter"` correct.

Widths are in the family's **own em units** (2048 for this table), not AFM thousandths, so a
search of the WASM for the AFM values finds nothing. `builder/inter-metrics.json` is in the
same scale, generated by `scripts/build_dot_metrics.mjs` from the committed webfonts, measured
in a browser rather than read out of the font binary: the browser's shaped advance is the
number to match. The residual is kerning, which a per-character table cannot express; it errs
*wide*, which is the safe direction.

**Why not recompile Graphviz instead.** An `Inter` entry in `all_font_metrics` upstream is
tidier, but it needs an emscripten toolchain plus @hpcc-js's packaging, and `npm install` would
stop being enough to build the docs. A binary patch of the shipped `.wasm` is no better:
`Graphviz.load()` takes no arguments, so it means monkeypatching `WebAssembly.instantiate` or
vendoring the generated loader. If the source route is ever taken, `inter-metrics.json` is
already the table it needs.

**The patch has to be idempotent.** `Graphviz.load()` memoises its module, so serve.bat hands
the same instance back on every rebuild; a second unconditional patch finds no signature and
fails, reading exactly like an upstream bump. `applyInterMetrics()` keeps a `WeakSet` of
patched instances and re-verifies instead of re-writing.

**What will break it**: an `@hpcc-js/wasm-graphviz` bump that moves the table. That is
deliberate: `locateTimesFamily()` requires exactly one signature match and spot-checks all
four arrays, and `assertMeasuresInter()` lays out a real string to prove the patch took. On
failure `regenerateDot` emits nothing and flips the exit code --- a stale but correct SVG
beats a freshly wrong one.

### Diagram scale on the web: never stretch a diagram up

The rule is `.fig-container > svg { width: auto; max-width: 100% }`. A `width: 100%` rule
would stretch every diagram to the column, and label size would become an accident of how wide
Graphviz drew it. Natural size is the correct target: Graphviz writes labels at `fontsize=12`
with one user unit a point, so at 1:1 a label is 12pt = 16px at 96dpi, the site's body size.
`max-width` still shrinks anything too wide for the column, geometry and labels together; the
Zoom control covers reading those. A diagram narrower than the column is **centred**
(`display: block` plus `margin-inline: auto` in `custom/custom.scss` and `print.css`), since
an inline `<svg>` would pool the shortfall on the right.

### Diagram scale in print: `zoom: 0.875`, never a text-only shrink

**Do not shrink diagram text alone in `print.css`** (`.fig-container text { font-size: 75% }`
or the like). Graphviz sizes each box to the text it measured and positions the label with
`text-anchor="start"` at an x computed for that size, so shrinking only the text leaves it
undersized *and* left of centre in a box that did not move.

`max-width: 100%` already scales any diagram wider than the 170mm text column down, labels
included. Only `toolchain-overview`, which fits at natural size, sits above body size, because
the book sets body text at 10.5pt and Graphviz authors labels at 12pt. `print.css` sets
`zoom: 0.875`, which is 10.5/12 exactly.

**`zoom`, not `max-width` and not `transform`.** A `max-width` percentage shrinks the diagrams
that were already correct. `transform` does not change the layout box, so paged.js would break
pages around space the diagram no longer occupies. `zoom` scales geometry and labels together
and changes the layout box.

## Diagram labels that sit on the page background

Graphviz emits `<text>` with no `fill`, so it inherits SVG's initial black. For a node label
that is right: those sit on the diagrams' light amber fill in both themes. A **cluster label
and an edge label sit on the page background**, and black on the dark theme's background is
1.40:1; axe's colour-contrast rule does not evaluate SVG text, so no scan reports it.
`custom/custom.scss` gives `g.cluster > text` and `g.edge > text` `fill: currentColor`.

The selector is scoped to **direct** children, because node text must keep the dark ink its own
light fill needs. Do not widen it to all `text`: node labels would go light on a light fill in
dark mode. A cluster or edge that links has its label at `g > a > text`, which the rule also names.

## Diagram exports carry their own font

The four export buttons of each inlined diagram all route through `serializeWithFonts` in
[docs/assets/js/figure.js](docs/assets/js/figure.js), which embeds the faces the diagram paints
with as `data:` URIs in an inline `@font-face`, because **an exported diagram is cut off from
the page's `@font-face` rules**: an SVG handed to `new Image()` renders in "secure static
mode", which fetches nothing external, and a downloaded `.svg` has no access to this site's
stylesheet. On a machine with no local Inter the export would use a fallback face.
`asTheReaderSeesIt` likewise writes each label's computed fill into the copy and puts the
page's background behind it, since `currentColor` does not reach the export.

- **Only the faces the diagram actually uses are embedded**, decided from the live element's
  computed styles. Every diagram needs Inter roman; the two Monaco ones also carry italic.
- **Font paths resolve against the script's own URL** (`document.currentScript.src`), not a
  root-absolute path, so they work in the offline mirror and under `--baseurl`. In the offline
  mirror `fetch()` cannot read a `file://` URL, so the embed degrades to the viewer's fonts;
  that is the one context where an export still uses them.

### PNG export, and the constraint that decided the diagram format

**Never adopt a diagram tool that emits HTML-in-SVG.** Chromium taints a canvas that has had an
SVG containing `<foreignObject>` drawn into it, and a tainted canvas refuses `toBlob()` with a
`SecurityError` thrown inside an `img.onload` handler where nothing surfaces it, so *Download
PNG* and *Copy PNG* just appear to do nothing. Graphviz emits plain `<text>`. Mermaid emits
`foreignObject` for node labels, and `flowchart: { htmlLabels: false }` does not help (Mermaid
11); it is not wired up, so a `mermaid` fence renders as a code block.

The failure path stays, because a hand-authored SVG could reintroduce `foreignObject`: it is
caught, logged, and announced through a `role="status"` live region naming *Download SVG* as
the alternative. `copy-png` reports a rejected `navigator.clipboard.write()` through the same
live region, as `copy-svg` does.

## The PDF, and two things the book pipeline does differently

**The forked paged.js asserts that fonts have settled** before the page-breaking pass, and
rejects `loading` and `error` only. A CSS-connected `FontFace` is only fetched when the layout
demands one, so a declared face a given render never exercises (Cascadia Mono Italic, when no
code sample is italicised) sits at `unloaded` forever; rejecting every state but `loaded`
would trip on it. See `loadFonts()` in [book/lib/paged.browser.js](book/lib/paged.browser.js).

**The book's fallback chains are self-hosted all the way down.** `Source Serif 4, Inter,
Georgia, ...` rather than dropping straight to a system serif, and `"Cascadia Mono",
monospace` with no named local face: the book is rendered once, on one machine, so a named
local fallback bakes *that machine's* fonts into the artifact. Source Serif covers fewer
codepoints than Inter, so Inter second in the chain stops a Times New Roman subset being
pulled in for the footnote back-arrows and U+2194. Both stylesheets name the mono face for
`kbd` and `samp` too, so keys are not set in whatever the machine calls `monospace`.

Check which fonts the PDF *actually embedded*, not only the CSS. Two glyphs in the book still
fall back, on purpose: the U+2714 and U+22EE that
[Authoring](docs/Documentation/Authoring.md) prints as examples of characters the subsets do
not carry. They are why a font census reports a Segoe UI Symbol and a Cambria Math subset.
**No other page holds a character that no face has** (owner, 2026-12-23): a clock emoji and a
braille grip that stood for things the IDE draws were replaced by words, since the book's
typesetter uses no font of the machine ([WIP.BookTypeset.md](WIP.BookTypeset.md)) and reports
any such character but those two. To list the embedded fonts:

```sh
node -e "const z=require('zlib'),f=require('fs'),b=f.readFileSync('docs/_pdf/twinBASIC Book.pdf'),s=b.toString('latin1'),h={},a=t=>{for(const m of t.matchAll(/\/(BaseFont|FontFamily)\s*(?:\/|\()([\w+\-,. ]+)/g))h[m[2]]=(h[m[2]]||0)+1};a(s);for(const m of s.matchAll(/stream\r?\n/g)){const i=m.index+m[0].length,e=s.indexOf('endstream',i);try{a(z.inflateSync(b.subarray(i,e)).toString('latin1'))}catch{}}console.log(h)"
```

## The offline tree drops the preloads

A font preload is a CORS-mode fetch; under `file://` Chrome fails it with `ERR_FAILED` while
the `@font-face` fetch beside it succeeds. So `stripFontPreloads` in
[builder/offline-rewrite.mjs](builder/offline-rewrite.mjs) removes it from that tree only.
