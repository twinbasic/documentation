# twinDocs — Font subsetting notes

Companion to [WIP.Typography.md](WIP.Typography.md), which covers *using* the faces. This file
covers *producing* the committed `.woff2` files under `builder/themes/docs/assets/fonts/`: the generator, why
the Unicode coverage and the axis pinning are what they are, and why the generator is still
Python.

Paths are from the engine's folder, but for those of the twinBASIC documentation, the site these notes
mean by "this site": a path in the text that starts with `docs/`, `eval/`, `plugins/`, `indexer/` or
`add-in/` is that site's.

## Regenerating the fonts

[scripts/build_fonts.py](scripts/build_fonts.py) downloads the pinned upstream releases
(SHA-256 verified), pins the optical-size axis, subsets, and writes `builder/themes/docs/assets/fonts/`. It is
dev tooling: `build.bat` needs neither Python nor a network connection.

```sh
python -m pip install "fonttools[woff]"
python scripts/build_fonts.py
```

**Regenerating Inter means regenerating the diagram metrics too**: `builder/inter-metrics.json`
is measured from these exact `.woff2` files, so a new subset leaves it stale.

```sh
node scripts/build_dot_metrics.mjs      # or --check, which fails if stale
```

Stale widths move the boxes, and `scripts/check_dot_fit.mjs` (in `check.bat` and the PR checks
workflow, not the deploy workflow) fails as soon as a label outgrows one. See [Teaching Graphviz
what Inter measures](WIP.Typography.md#teaching-graphviz-what-inter-measures).

- **`opsz` is pinned and `wght` is not.** Keeping the optical-size axis costs ~70 KB per face,
  more than trimming the character set would save. Keeping `wght` variable is what lets the
  vendored `layout.scss` and `navigation.scss` go on asking for `font-weight: 350` and get a
  real 350. (The vendored theme asks, not the docs theme's `docs.scss`; `_fonts.scss`'s own comment
  gets this wrong.)
- **The subset is whole Unicode blocks, not the exact character census**, so that pages not yet
  written have headroom: an uncovered codepoint falls back to a system font, the inconsistency
  this exercise removes. Emoji are excluded (a colour emoji font is megabytes and every platform
  ships one); the stacks end with `"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"` to
  make that fallback deterministic.

Content rules that follow from the coverage audit; do not revert them:

- Use U+2713 CHECK MARK, not U+2714 HEAVY CHECK MARK. No text face in the stack carries U+2714,
  so it renders from the platform emoji font.
- Do not put U+22EE VERTICAL ELLIPSIS inside a box-drawing ASCII diagram (use `:`). Cascadia has
  no U+22EE, and a fallback glyph of a different advance width shears the box borders.

## `build_fonts.py` is blocked on a harfbuzzjs build defect, not on Python

The JS stack (`harfbuzzjs`'s `hb-subset` WASM, a WOFF2 codec, a small ZIP reader) is exactly
equivalent to fontTools for the four TrueType faces (Inter, Cascadia Mono) but **instances the
two CFF2 faces (Source Serif) wrongly**: `harfbuzz-subset.wasm` in harfbuzzjs 1.5.0--1.6.2
(HarfBuzz 14.3.0--14.5.0) applies a pinned axis location to the **charstrings but not to
`hmtx`**, leaves `head`'s bounding box at its sentinel (`xMin > xMax`, invalid) and
`hhea.advanceWidthMax` at 0, and both subset APIs report success. Pinned at `opsz` 11, glyphs
overhang their advances and letters collide.

**Root cause.** `plan->hmtx_map` is filled for CFF2 by `update_instance_metrics_map_from_cff2()`
(`hb-subset-plan-var.cc`), which is wrapped in `#if !defined(HB_NO_VAR) && !defined(HB_NO_OT_FONT_CFF)`.
harfbuzzjs builds with `-DHB_TINY`, which implies `HB_NO_DRAW`, and `hb-config.hh` derives
`HB_NO_OT_FONT_CFF` from it at line 141, **after** the per-build override is included at line
112, so `config-override-subset.h`'s `#undef HB_NO_OT_FONT_CFF` is a no-op. The shaping build's
`config-override.h` carries `#undef HB_NO_DRAW` and escapes. With the map empty, `hmtx::subset()`
copies the source advances verbatim. So the upstream code is right and the WASM does not contain
it; the official `hb-subset.exe` 14.5.0 is correct on the same bytes.

**The fix is one line in harfbuzzjs**: `#undef HB_NO_DRAW` in `config-override-subset.h` (or
`-DHB_CONFIG_OVERRIDE_LAST_H`, which harfbuzzjs 1.2.0 builds with). **Not yet reported upstream**
(a sweep of both trackers found nothing; #6068 and #4029 are different bugs); the report is
drafted at `.claude/harfbuzzjs-issue.md`, for the owner to file. Once filed, put the issue number
here so a later reader can check whether a fixed release exists before starting the port.

**Status.** Decided: wait for the harfbuzzjs fix rather than take the Pyodide route or leave the
script Python for good. `build_fonts.py` keeps its Python until a fixed harfbuzzjs ships; it runs
about once a year and needs a network connection regardless. Nothing shipped is affected. When
the port happens:

- It is `harfbuzzjs` + **`woff2-encoder`** + a ~70-line ZIP reader. Not `wawoff2` (unmaintained
  since 2022, fails when decompress and compress interleave); `ttf2woff2` cannot encode CFF2.
- **It must carry its own post-condition**: shape the source at the pinned location and the
  output at its default through `harfbuzz.wasm`, refuse to write if any advance differs, and
  assert `head.xMin <= head.xMax`. A subset build that regressed this way would otherwise pass
  every other gate.
- There is no HarfBuzz-free JS route: fontkit, opentype.js, fonteditor-core and the other
  pure-JS tools fail partial instancing or layout retention. fontTools under Pyodide
  (`@web-alchemy/fonttools`, ~15 MB, stale) meets them but is CPython in WASM, "no Python" as a
  technicality only.
- **Declined; do not re-propose**: stop pinning `opsz` on Source Serif and have the book's stylesheet ask
  for `font-variation-settings: "opsz" 11` (the book had a stylesheet then), or switch Source Serif to its glyf `.ttf` cut. Either
  changes what the generator produces to suit a tool defect; the pin stays.
