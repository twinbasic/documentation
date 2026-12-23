# libgit2tB writer

Writes the module pages of the libgit2tB section, `docs/Reference/Contributed/libgit2tB/git2_*.md`,
one for each module the package generates from a header of libgit2. A page is never edited itself:
its text is edited here, and the page written again. The section's other pages (the landing page,
Calling, the two modules of the package's own, the DLL Builder and the samples) are by hand.

```sh
node test/package-tests/libgit2tB/writer/writer.mjs                  # every module
node test/package-tests/libgit2tB/writer/writer.mjs git2_repository  # one
node test/package-tests/libgit2tB/writer/writer.mjs --check          # writes nothing; exit 1 if a page differs
node test/package-tests/libgit2tB/writer/writer.mjs --scaffold       # a folder for each module that has none
```

It needs Node.js and this repository only: the package's snapshot
(`indexer/snapshots/contributed/libgit2tB/api.json`), `../reference/names.json`, `../Sources` and
`../expect.json`. Like the package's other tools it is run when the section is updated, and is in
no gate (`test/package-tests/README.md`, *Tools of one package*). It is tbKMode's writer
(`../../tbKMode/writer/`) with the sections and the links of this package.

## What a module's folder holds

- `frame.md` --- the page, with placeholders where the tables go. Everything else on the page (its
  opening, the callouts, See Also) is written here as it appears.
- `names.json` --- a description of each public name, by section: `declares`, `delegates`, `types`,
  `enums`, `consts`, `aliases`. A description is one line of markdown, the text of the table cell,
  in our own words: libgit2's comments, which the package's sources carry, are GPL v2 and are not
  copied (WIP.libgit2tB.md).

## The placeholders

| Placeholder | Is replaced by |
|---|---|
| `{{table:<section>}}` | the table of that section of `names.json`, under its heading (Functions, Callbacks, Types, Enumerations, Constants, Aliases), its rows in alphabetical order; a name's cell links to its page in libgit2's reference when `../reference/names.json` has it; a constant's value and an alias's type come from the package's declarations |
| `{{cases:<Fixture> ... -<Case> ...}}` | in a test marker: the cases of each fixture that `expect.json` does not record as failing, less those after a `-`, as `Fixture.Case` |
| `{{todo: ...}}` | nothing: `--scaffold` writes it where a sentence is still to be written, and the writer refuses a page that has one |

## What it checks

- **A name with no description** --- one a new version of the package adds --- is left off the page,
  with a warning. Write its description in `names.json` and run the writer again.
- **A description of a name the module does not have** --- one a new version removes or renames ---
  is an error, and the page is not written.
- **A description of a function or a callback that its declaration contradicts** is an error: an
  italic name that is not one of its parameters (`*out*` where the parameter is `diff`), or 0 for a
  parameter whose C `NULL` is not 0 in twinBASIC: a **Delegate**, whose `NULL` is `vbNullPtr`, and
  a structure passed **ByRef**, whose `NULL` is `ByVal vbNullPtr` (`*callback*, which can be 0`,
  `a *hide_cb* of 0`, `0 as *opts*`).
- **A failing case** of a fixture a `{{cases:...}}` names must be named by a literal test marker of
  the frame: the marker of the callout that says why it fails.
- **A kind of name the module has and its frame has no table for** is a warning.
- `--check` reports each page that differs from what the writer would write. Run it after editing
  a page by mistake: the edit belongs here.
