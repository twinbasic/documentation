# skia_docs

Matches the comments of Skia's public headers with the members of tbSkiaPackage, so that the
section's pages can be adapted from Skia's own documentation. It writes worklists for the person
writing the pages; it writes nothing under `docs/`.

```sh
node test/package-tests/tbSkiaPackage/skia-docs/skia_docs.mjs                 # every type
node test/package-tests/tbSkiaPackage/skia-docs/skia_docs.mjs SkCanvas SkPaint
node test/package-tests/tbSkiaPackage/skia-docs/skia_docs.mjs --commit <sha> --out <dir>
```

It needs Node.js, `gh` signed in (it reads google/skia with `gh api`, read-only), and the package's
`api.json`: the committed snapshot `indexer/snapshots/contributed/tbSkiaPackage/api.json`, else the
indexer's store. Like the package's other tools it is run when the section is updated, and is in no
gate (`test/package-tests/README.md`, *Tools of one package*).

## What it writes

Under `%TEMP%\skia-docs\<commit>\` (or `--out`):

- `src/<path>` --- each header, as read at the commit; read again only when it is not there.
- `worklists/<Type>.md` --- the type's own Skia comment, then each public member of the package's
  type with its twinBASIC signature and every Skia comment of the same name, each linked to its
  line on GitHub at the commit; last, the members with no comment of the same name.
- `worklists/copyrights.txt` --- the copyright lines of every header read, for the section's
  licence page.
- `worklists/summary.json` --- how many members of each type were matched.

## How it matches

`HEADERS` in the script names the headers of each type. A comment belongs to the declaration
right after it, and a `//!<` comment to the enum value or field on its line. A member matches a
declaration of the same name, compared without case, without Skia's `k` before a constant, its
`_SkTypeName` suffix and its underscores (`kRGBA_8888_SkColorType` is `RGBA8888`), and also:
without a `Make`, `Try` or `Get` in front of the member's name (`MakeBlend` is `Blend`), without
the `Verb` or `Op` that keeps an enum value from being a keyword (`MoveVerb` is `kMove`), and
without a `get`, `set` or `is` in front of Skia's name (the field `Color` is `getColor`).

A match is a suggestion. The package often differs from Skia: it makes an object in place where
Skia returns one, it reports a failure as run-time error 5 or an HRESULT, and its encoders and
decoders are its own. The page says what the package does, from its `.twin` source, and uses
Skia's text only where it is true of the package.

## The pin

`SKIA_COMMIT` is the commit of google/skia the pages were adapted from. The package does not say
which Skia it was made from. Moving the pin is a decision about the section: read the new
worklists against the pages, and change the commit named on the section's licence page with it.

## Licence

Skia's headers, and with them the text adapted from them, are under Skia's BSD-3-Clause licence,
which the section's licence page reproduces. A page adapted from them says `attribution: skia` in
its front matter, and its footer names Skia and links to that page.
