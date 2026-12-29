# Measuring tools

A lab folder: the tools that measured the PDF book's typesetter and the
accessibility scan, and the analyzers of the profiles they write. Nothing
here is a gate, nothing in a build or a wrapper loads a file from here, and
the folder is neither linted nor formatted. Each tool says in its first
lines what it prints and how to run it.

Results go under `perf/results/`, which git ignores.

## The book's typesetter

The book is made by the build, with the typesetter under `book/typeset/` (see
[PDF Generation](../../../docs/Documentation/PDF-Generation.md));
[WIP.BookTypeset.md](../../../WIP.BookTypeset.md) has what these tools found and
says when to run each. Run `build.bat` first: most read `docs/_site-pdf/`.

| File | Role |
| --- | --- |
| `inventory-book.mjs` | What the assembled book uses: its tags, classes, attributes, inline styles, what its tables, lists and code blocks hold, and the characters of its text. |
| `inventory-assets.mjs` | What the book's pictures and fonts use: the SVG vocabulary of its pictures, the kinds of its PNGs, the tables of its font files. |
| `inventory-pictures.mjs` | What the SVG screenshots ask of something that draws them: fonts, text, shapes, clips, gradients, filters, nested pictures. |
| `inventory-pdf.mjs` | What a PDF file holds, by kind of object. |
| `read-book.mjs` | Reads the built book with the typesetter's reader and counts what it holds. |
| `describe-fonts.mjs` | For each static instance under `book/fonts/`: the features on by default, the types of their lookups, and what of the kerning is not applied. |
| `bench-writer.mjs` | Shapes and writes all the text of the book with no layout, for the time each takes. |
| `pdf-specimen.mjs` | Writes two pages with a line in every face, both kinds of link, an outline and a picture, for looking at in a viewer. |
| `view-pdf-firefox.mjs` | Opens a PDF in the installed Firefox's own viewer, headless, and writes each page as a picture and its text; `--at <name>` opens it at a named destination. |
| `pictures-pdf.mjs` | Draws every SVG picture of the book on a page of its own. |
| `compare-pictures.py` | Renders each page of that file and compares it with the picture's PNG (MuPDF; `--poppler`, `--pdfium`). **Run both after a change to the modules that draw pictures, and after pictures are retaken.** |
| `check-woff2.py` | Compares what `book/typeset/woff2.mjs` unpacks with what fontTools unpacks. |
| `make-woff2-fixture.py` | Writes the WOFF2 fixtures of `test/typeset.test.mjs`. |

## The accessibility scan

| File | Role |
| --- | --- |
| `ab-axe.mjs` | Rule ablation and configuration A/B: pinned, paired, per-audit on-CPU time. |
| `ab-axe-pages.mjs` | Untraced, interleaved per page; the one that decides anything under about 20 %. |
| `probe-axe-dom.mjs`, `instrument-axe-dom.js` | Exact counts of the DOM operations an audit performs, per rule. |
| `probe-axe-scaling.mjs` | The scaling curve, the `--rules` / `--scheme` split, and `--cpu-profile`. |
| `axe-parallel.mjs` | The scan with N workers, browser contexts or separate browsers, and `--compare` for the speedup and a check that every run finds what one worker finds. Run it through `jobs/axe-parallel-timing.job.json`. |

These profile `scripts/check_a11y.mjs`, with `pin-cpu.mjs`, paired
differencing and on-CPU time from the embedded V8 profile. The
investigation they serve is
[builder/PLAN-axe-perf.md](../builder/PLAN-axe-perf.md).

Three probes, answering three different questions.

**How many milliseconds, and to which rule?** Rule ablation (run from
`perf/`; needs `build.bat` to have produced `docs/_site-offline/`):

```
node ab-axe.mjs --runs 7 --iters 10 --rules color-contrast
```

Per-rule timing table instead of an ablation -- axe's own
`performanceTimer` measures, aggregated across runs with SD:

```
node ab-axe.mjs --rules none --per-rule --top 20
```

**Doing what?** Exact counts of the DOM operations one audit performs,
per rule. Counts are deterministic, so one run per variant suffices:

```
node probe-axe-dom.mjs --all-rules --top 15
```

**Is a vendored patch worth it?** `scripts/lib/axe-scan.mjs` carries a
`SOURCE_PATCHES` registry: named text substitutions applied to the
injected axe bundle, so a patch can be measured and correctness-gated
before anyone commits to maintaining a fork. `plain-color-fields` is the
one that paid -- 26 % across a realistic page set -- by replacing
`Color2`'s WeakMap-emulated `#private` fields with plain properties. Each substitution asserts
its target was found, so an axe-core upgrade that moves the code fails
loudly rather than silently measuring nothing. The patch rides on a
*variant*, so it still gets paired differencing:

```
node ab-axe-pages.mjs --patch plain-color-fields
node scripts/check_a11y_fingerprint.mjs --patches plain-color-fields
node scripts/check_axe_patch_equiv.mjs --patch plain-color-fields
```

The third is not optional for a patch to the colour maths. The
fingerprint gate compares `incomplete` as a rule-id *set*, so a colour
error that shifted contrast ratios without flipping a pass/fail
classification would pass it; `check_axe_patch_equiv.mjs` compares the
numbers themselves. Re-run both after every axe-core upgrade.

**How does it scale?** Replicates a real page's `#main-content` to hit
each element count, audits each size, and fits the exponent. Reports
operation counts alongside time, which is what separates "more DOM work"
from "axe's own bookkeeping":

```
node probe-axe-scaling.mjs --targets 2400,4800,9600,19200
```

The generated pages are written next to the source page and removed in a
`finally` block. Do not pass `--keep` and then run `check.bat` --
`check_links.mjs` crawls that tree.

Any change to what the scan runs goes through the correctness gate
first, from the repo root:

```
node scripts/check_a11y_fingerprint.mjs --candidate no-html
```

Three things about this workload are easy to get wrong -- the full
account is in
[PLAN-axe-perf.md's methodology addendum](../builder/PLAN-axe-perf.md#what-phase-0-had-to-add--the-noise-was-not-where-this-section-assumed):

- **Keep V8's lazy compilation out of the measured window.** The first
  `axe.run` in a JS context compiles most of a 1.3 MB library.
  `--in-page-warmup` (default 1) pays it before tracing starts. Skipping
  this was 17 % variance; fixing it and the next item got to 2 %.
- **A fresh browser per run makes things worse**, not better, because it
  puts that lazy-compile into every sample. `--reuse-browser` is
  available; the default is fresh-per-run,
  which is fine once the in-page warmup is doing its job.
- **Parse traces after the run loop, not inside it.** A synchronous
  `JSON.parse` of a multi-MB trace on a four-core affinity mask, between
  two measurements, was the single largest noise source.

`--runs 3 --iters 5` (the defaults) are for iteration. Cite `--runs 7
--iters 10`, and cite the **median** paired difference -- the tool prints
it as the headline with mean and SD beside it.

## axe outside Chromium

`axe-compat/` runs the scan in jsdom or happy-dom and compares it, rule by
rule and property by property, with Chromium.
[WIP.AxeCompat.md](../../../WIP.AxeCompat.md) has what it found and lists the
files; `axe-compat/hosts.mjs` says how to install the two hosts, which are
not dependencies of the repository.

## Reading a profile

These read a file another tool wrote: a V8 `.cpuprofile` or
`.heapprofile` (`node --cpu-prof`, `--heap-prof`, or the DevTools
protocol), a heap snapshot, or a Chrome trace. They serve any Node or
browser workload.

| File | Role |
| --- | --- |
| `analyze-profile.mjs` | Bottom-up CPU profile: the top functions by self time. |
| `find-callers.mjs`, `find-callees.mjs` | A function's time by its direct callers, and where it spends it among its callees. |
| `grep-profile.mjs` | Every node of a CPU profile whose function name matches a pattern. |
| `analyze-heap-profile.mjs` | Bottom-up heap sampling profile: the top allocation sites. |
| `find-heap-callers.mjs`, `find-heap-callees.mjs`, `heap-subtree.mjs` | An allocator's bytes by its callers, and what a frame allocates under itself. |
| `diff-heap-profile.mjs` | Two heap profiles compared by function. |
| `analyze-heap-snapshot.mjs` | One heap snapshot, or two compared, by type and name. |
| `analyze-trace.mjs`, `analyze-hybrid.mjs` | Bottom-up Chrome trace, without and with an embedded V8 CPU profile. |
| `analyze-mem-trace.mjs`, `diff-blink-classes.mjs` | The memory dumps of a memory-infra trace, by allocator and by Blink class. |
| `trace-cpu-stats.mjs` | Trace parsing shared by the accessibility rigs. |
| `pin-cpu.mjs` | Starts the current Node process again on a fixed set of processors at high priority, on Windows, for steadier timings. |
