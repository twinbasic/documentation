# Test fixtures

There is no `npm test` --- `package.json` declares no `scripts` at all. What is under `test/`
is input for three tools:

- `fixtures/` for [`modules/twinDocs/scripts/check_links_diff.mjs`](../modules/twinDocs/scripts/check_links_diff.mjs), the
  harness that proves the repository's two link-checker implementations agree. The rest of
  this file is about it.
- `example-projects/` for [`scripts/check_examples.mjs`](../scripts/check_examples.mjs):
  the templates it builds the documentation's code samples into
  ([WIP.ExamplesBuild.md](../WIP.ExamplesBuild.md)).
- `addin/` for [`scripts/addin_test.mjs`](../scripts/addin_test.mjs), which `addin-test.bat`
  runs: the IDE add-in scenarios ([test/addin](#testaddin), at the end).
- `ide/` for [`scripts/ide_test.mjs`](../scripts/ide_test.mjs), which `ide-test.bat` runs:
  the scenarios that operate the IDE itself. It is the add-in runner over its own
  `lanes.mjs`, and its scenario files use `scenario` from `addin/scenario.mjs`.
- `package-tests/` holds the contributed packages' test projects, one folder per package,
  each backing the NOTEs and WARNINGs of the package's section with test cases; its own
  README says how they are written and run. A package whose claims only a built program can
  show has a `probe/` harness in its folder, run by hand and outside every gate, with a
  README of its own: `TBMANLIB_Dialog/probe/` operates the package's dialogs, and
  `xCalendar/probe/` the package's calendar control on a form.

If a fixture case has just gone red, start at [The invariant, and how it
breaks](#the-invariant-and-how-it-breaks) --- the commit that broke it need not have touched
the fixture or the checker.

## Why this exists

The link and integrity check has two front ends over one implementation
([`builder/check.mjs`](../modules/twinDocs/builder/check.mjs), over the core in
[`builder/link-check.mjs`](../modules/twinDocs/builder/link-check.mjs)):

- the **build's own** fused check, reached with `tbdocs --check`, which walks each tree's
  HTML on the worker lane that produced it; and
- the **standalone** [`modules/twinDocs/scripts/check_links.mjs`](../modules/twinDocs/scripts/check_links.mjs), for a tree
  the build did not produce --- a release zip, a bisect, someone else's artifact.

The two read the tree differently --- the build from memory, through an index of what it
wrote and in chunks across its workers --- and **a checker that silently checks less
reports a clean pass.** `check_links_diff.mjs` runs both
over the same bytes and diffs their findings category by category.

On a healthy site that comparison is nearly worthless: the real tree is clean, so both
sides return empty in eight of the nine categories and the harness reports agreement
between two things that found nothing. The fixtures exist to give it something to disagree
about.

## The two fixture cases

| Case | What it is | Which sides it can compare |
|---|---|---|
| `fixture` | A directory of raw HTML, synthesised at runtime inside `check_links_diff.mjs` (no files on disk). | `script` vs `index` --- the standalone checker under two different existence oracles. |
| `fixture-built` / `fixture-built-offline` | `check-src/`, a real **tbdocs source tree** that the harness builds with `tbdocs` before checking. | `script` vs `fused` --- the only way the build's own checker can be held to the comparison at all, since it has nothing to say about a tree it did not write. |

`check-src/` is therefore a minimal but genuine site: `_config.yml`, three content pages,
and a favicon, which the page template references unconditionally. Each content page deliberately provokes faults:

| File | Provokes |
|---|---|
| `index.md` | a link to a page that does not exist (`/Nope`), an existing page with a nonexistent fragment (`Kitchen#no-such-section`), and a link to the fixture's own website (`https://probe.invalid/...`, its `url:`) --- which is legitimate on the online tree and **forbidden** on the offline one, so it exercises `--forbid` on exactly one side. One valid link is there as a control. |
| `Kitchen.md` | every integrity category in one page: two elements sharing an `id`; a remote `<img>` with no `alt` (one a11y finding *and* one remote-asset finding); an `<a href="#">` with no accessible name; an empty `href`; a `<div>` inside a `<p>`; and a second `<link rel="canonical">` later in the document than the template's own --- which breaks twice, once as a wrong canonical and once as a link to a page that does not exist. |
| `Weird.md` | `permalink: /Weird-index.html` --- a permalink ending in the literal text `index.html` with no preceding slash. It holds the sitemap and search cross-checks to their claim that both sides normalise such a URL identically, so this page must **not** be reported missing from either index. |

`Kitchen.md`'s `<div>`-inside-`<p>` case is worth reading before changing it: htmlparser2
auto-closes the `<p>` the moment the `<div>` opens, so the finding is
`html-closed-early: <p>` rather than the mis-nesting shape you might expect. The note
beside `FIXTURE_EXPECTED` explains why the other shape is unreachable through this parser.

`favicon.png` is a stub, not a real picture. The checker only tests that a target
**exists**, so a four-byte file is enough. It is there solely so that markup the template
emits on every page does not register as a fault the fixture never meant to provoke. The
stylesheets, scripts and fonts the pages name come with the docs theme
(`builder/themes/docs/`), which the fixture's `_config.yml` names.

## Running it

The build output lands in `test/fixtures/_out`, `_out-offline`, `_out-pdf` and `_out.json`,
all gitignored. The two invocations are the ones CI runs:

```sh
node modules/twinDocs/scripts/check_links_diff.mjs --case fixture --a script --b index
node modules/twinDocs/scripts/check_links_diff.mjs --case fixture-built --case fixture-built-offline --a script --b fused
```

Both are steps in `.github/workflows/checks.yml` (the pull-request workflow). Neither runs
in `tbdocs-gh-pages.yml`, which keeps only the cheaper `fixture` case, and neither is in
`check.bat` --- the standalone side costs a few seconds, which is the entire saving of
having folded the check into the build. Run them locally after touching
`builder/link-check.mjs`, `builder/check.mjs` or `modules/twinDocs/scripts/check_links.mjs`.

`--self-test` is a third mode: it diffs the `script` side against a deliberately
corrupted copy of itself and fails unless the difference is reported.
Everything else the harness prints reduces to "the two sides agreed", which is also what a
harness comparing nothing says.

## The invariant, and how it breaks

> [!IMPORTANT]
> **The expected finding count per category is hard-coded, and the fixture must keep
> provoking exactly those counts.** `FIXTURE_EXPECTED`, `FIXTURE_BUILT_ONLINE` and
> `FIXTURE_BUILT_OFFLINE` in `modules/twinDocs/scripts/check_links_diff.mjs` are asserted after every run,
> so a fixture that stops provoking a category fails loudly instead of quietly going back
> to comparing empty against empty.
>
> Editing anything under `check-src/` therefore means updating those constants in the same
> commit.

**The subtler failure is that you do not have to touch `check-src/` to break it.** The
fixture is built by the real `tbdocs`, so anything the page template emits on every page
lands in the fixture's pages too. A stylesheet that every page named and only a site with
highlighting colours had took its `broken` count from 3 to 6, and this gate went red --- in
a commit that touched neither the fixture nor the checker.

When a template change introduces a new unconditional reference, the fix is almost always
**for the theme or the build to supply the file**, or a stub in the fixture for one that is
the site's, as the favicon is, not to raise the expected count: six accidental broken links
dilute a category the fixture is supposed to hold at an exact, meaningful number.

## test/addin

The scenarios that test twinBASIC IDE add-ins by operating an IDE, run with
`addin-test.bat`. Each `*.test.mjs` is a `node:test` file and one lane of the run: it gets
its own private desktop (a slot from `tbbroker`), work folder and private copy of the twinBASIC install from
[`scripts/lib/tb-lane.mjs`](../scripts/lib/tb-lane.mjs), builds the add-ins it tests into
that copy, and opens `host/`, the project a scenario works in. `host/` holds two modules
with the word `needle` in them, placed for Sample 15's search to find; change them and
that scenario's expected results change too. `lanes.mjs` lists the lanes, and names the
`SaveSetting` application whose settings each lane's add-ins change, so that the runner
can put them back.

Never run a scenario with a bare `node --test`: it skips itself, since only the runner
gives it a lane, and only the runner puts the registry back afterwards.
[WIP.Harness.md, The add-in test runner](../WIP.Harness.md#the-add-in-test-runner) has
the design and what was measured.
