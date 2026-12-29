# tbCairo's writer

`writer.mjs` writes the pages of the tbCairo section that document Cairo's own functions, types and
constants, `docs/Reference/Contributed/tbCairo/<Page>.md` for each page of `pages.json`, from Cairo's
API reference put in twinBASIC's terms. The other pages of the section (the landing page, the
helpers' pages, the script interpreter's, the FreeType and platform types) are written by hand.

**Edit the writer's inputs, never a page it writes**, then run it again:

```
node test/package-tests/tbCairo/writer/writer.mjs             writes the pages that differ
node test/package-tests/tbCairo/writer/writer.mjs --check     writes nothing; exit 1 if a page differs
node test/package-tests/tbCairo/writer/writer.mjs --todo <f>  also lists the C samples with no tB one
```

## The licence

Cairo's API reference is the gtk-doc comments in the source files of Cairo 1.18.4, which are under
the Mozilla Public License 1.1 or the LGPL 2.1. The pages are a Modification of them under MPL 1.1
(owner, 2026-12-22), which asks four things, and the writer and this folder meet them:

- each page is under MPL 1.1 and carries its notice (section 3.5): the HTML comment at the top of
  each page, and a sentence under its title;
- a copy of the licence goes with the pages (section 3.1): `MPL-1.1.txt`, Cairo's own copy;
- a record of the changes and their dates (section 3.3): `CHANGES.md`, which gets an entry for each
  change that changes what a page says;
- a notice of where the pages come from, naming the Initial Developer, wherever the pages are shown
  (sections 3.3 and 3.6): the sentence under each page's title, and the footer that
  `attribution: cairo` adds (`builder/themes/docs/template.mjs`).

## What it reads

- **Cairo's sources**, from `cairo-1.18.4.tar.xz`, which `../dlls/build.mjs` downloads, unpacked under
  its root with the CMake that vcpkg downloaded there; or `--source <dir>`, an unpacked tree. It reads
  the doc comments of `src/`, the section map `doc/public/cairo-sections.txt` (which names go on
  which page, in which order) and the C prototypes of `src/*.h` (which parameters are text, and
  which functions return the address of a structure).
- **The package's snapshot**, `indexer/snapshots/contributed/tbCairo/api.json`: each name's
  declaration, the values of its enums, the fields of its Types.
- `samples/<name>.<n>.tb`: the twinBASIC sample that stands in for the `n`-th C sample of a name's
  comment (a section's is named for the section: `cairo-tag.1.tb`). It becomes a `tb check_build`
  fence, compiled by `examples.bat`. `samples/<name>.<n>.md` is inserted as it is, for a C sample
  that is no code: a formula, an attribute string, a table.
- `replacements.json`: exact text of a converted page, and what the page says instead: the C
  expressions of Cairo's text put in twinBASIC's terms.
- `extra/<Page>.md`: text written for the package, added at the end of a page.

## What it says

It prints a warning for a C sample with no tB sample (the sample is left out), for text that still
reads as C (`->`, `NULL`, `M_PI`, a C type, a tag of gtk-doc's markup), for a replacement that matches
nothing, for a name Cairo does not document, and for a public name of the package that no page
documents. A run with no warning is the goal; a new version of the package or of Cairo is moved to
by updating `CAIRO` in the writer, the snapshot, the samples and the replacements until it is.
