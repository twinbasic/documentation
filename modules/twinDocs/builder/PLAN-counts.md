# Build-time counts as named values in prose

A number the build already knows has a global name; the markdown writes the name
and the render substitutes the value. `{{tbdocs:pages}}` in a page becomes the
number of pages in the HTML. The registry and the plugin are
[builder/counts.mjs](counts.mjs), whose header says the same things as this
file and is the source of truth; the author's side is
[Page-Features.md](../docs/Documentation/Page-Features.md#counts).

The point is not to fix wrong numbers. It is to remove a class of decay: a figure
that is correct when written, derived by hand, and attached to nothing that would
notice when it stops being correct. A wrong count breaks no link, fails no gate,
and reads exactly like a right one.

## What a name is

**A derivation over build state, never a constant.** A registry holding
`{ pages: 908 }` has not removed the stale figure; it has moved it from a page a
contributor reads into a module nobody opens, which is worse. `deriveCounts(state,
extra)` computes each name the way the pages themselves are computed.
**If a number cannot be derived, it does not get a name**: an assertion that needs
a human to check it belongs in prose, where a reader can see it is a claim.

The names live in `deriveCounts` (`pages`, `staticFiles`, `redirectStubs`) and
in the twinBASIC plug-in's [counts.mjs](../../../plugins/twinbasic/counts.mjs), which
counts what the reference section holds; read them rather than a copy here.
`redirectStubs` comes from `deriveRedirects`, not `discover`, so `markdownInit`'s
`expected` has a third entry for that one name. A name with no uses is fine and
is not reported.

## Syntax

`{{tbdocs:<name>}}`. The required `tbdocs:` namespace is what keeps it clear of
prose about templating: a Liquid example writes `{{ page.title }}`, Handlebars
`{{#each}}`, Vue `{{ msg }}`, and none carries the prefix. It also greps exactly.
The other shapes were rejected because the corpus already uses them: `${name}`
(JS template literals), `%name%` (batch variables), `<<name>>` (the shift-operator
pages), `{:name:}` (confusable with kramdown's `{: #id }`).

**There is no escaping, and none is needed.** The substitution is a markdown-it
rule over the inline `text` tokens. Code spans, fences and indented blocks are
different token types (a fence has no children at all), so a page that shows the
syntax puts it in backticks and every code sample is immune without a rule being
written for it. Image alt text lives in a nested child token, so the walk
recurses (as `kramdownDashesPlugin` does; markdown-it's own `replacements` does
not, which is why `--` survives literally in alt text).

**Why an inline rule and not a pass over rendered HTML:** the book and the search
index read `page.renderedContent`, which is upstream of the template. A
substitution in the template or in `flush` reaches neither, and the PDF would
carry the placeholder literally. (This is the same constraint WIP.md records for
`renderSectionLinks`, from the other direction: that block is emitted from the
template *because* it must not reach the book.)

**Why not a pre-render string pass over the source:** a global regex has no idea
what is code. The old `stripLiquidRawTags` was one, and made it impossible for
the site to show a literal `{% raw %}` anywhere, a code fence included, with
nothing reporting it. It was deleted when its last use went. The corpus is about
programming languages; an inline rule cannot reach into a fence.

## Where it hooks

`createMarkdownIt(ctx)` in [render.mjs](render.mjs) registers `countPlugin`
beside the other build-data plugins; `deriveCounts` runs on main at `markdownInit`
(after `discover`), and the counts ride the shared payload to the render workers
in `unpackShared` (`cpu-worker.mjs`), as `vendoredImages` does.

## Failure modes: never silent, never literal

A placeholder that renders as itself is the failure the feature exists to
prevent, and one that renders as empty is worse. Both abort the build, with two
checks, because they fail differently:

- **`checkPlaceholders` / `validateCountNames`**, on main at `markdownInit`,
  scans every page's `rawContent` with code masked, and rejects an unknown name,
  naming the file, the line and the nearest name. The rule itself cannot do this:
  an inline rule that does not recognise a name returns `false` and markdown-it
  emits the text verbatim, so a typo would publish `{{tbdocs:nope}}`.
- **`findSurvivingPlaceholder`** scans the rendered HTML for a placeholder
  outside `<code>` and `<pre>`. A placeholder inside a raw HTML block has a good
  name and passes the first check, but markdown-it keeps an `html_block` as one
  opaque token, so it is never substituted. One string scan per page.

## The Downloads page's placeholders

Two placeholders are text, not counts, and sit where the inline rule cannot
reach (a raw HTML block, a line of a markdown table): `{{tbdocs:size:<site
path>}}` (the size of a published file, as `43 KB`) and
`{{tbdocs:packageTestRows}}` (a table row for each contributed package's test
project, a text of the twinBASIC plug-in's: `packs.texts` in `plugins.mjs`). `expandDownloadPlaceholders` expands them in the page source, between
`maskCode` and its `restore`, so code stays untouched; `checkPlaceholders` and
`findSurvivingPlaceholder` guard them as they guard a count. See the header of
`counts.mjs`.

## What this cannot do

**A count known only after `dispatch` is out of reach**: the search index's entry
count, per-tree written file counts, the link check's totals. Those would need a
second substitution over final HTML, which forfeits the book and the search
index.

**The book's page count is the notable casualty**: the build sets the book
from `book.html`, after every page is rendered. The shape of a fix is
`builder/inter-metrics.json`: the book's tasks write a small committed stats
file, the next build reads it, and it becomes an ordinary derived name. That would
also give the page-count drift guard a previous-build figure to compare with
instead of a floor. Worth doing; not done, so there is no `{{tbdocs:bookPages}}`.

## Open

- **Formatting.** A name yields `908`; `Tools.md` writes `1,638` and another page
  wrote `1651`, so the site is inconsistent. Options: one canonical format, or a
  suffix form (`{{tbdocs:pages:plain}}`). A suffix is more syntax for a small
  gain; resist unless a real call site needs it.
- **Spelled-out numbers.** WIP.md and the published prose prefer words for small
  counts ("thirteen packages"). A substitution always yields digits, so
  converting them changes the register. Probably: leave spelled-out numbers
  alone, and convert only figures already written as digits.
- **Scope beyond counts.** Nothing in the mechanism is specific to integers
  (`{{tbdocs:defaultBranch}}` would work). Resist: a value that is not a count
  has no obvious derivation and reopens the constants trap. The Downloads
  placeholders above are the one exception.
- **The a11y sample size.** `check_a11y.mjs`'s pages are named in prose in several
  places, but the list lives in `scripts/lib/axe-scan.mjs`, outside the build. It
  needs the same committed-artifact treatment as the book's page count.
- **Conversion.** A hand-written figure that the registry could derive is a
  candidate. A disagreement found while converting is a finding: the number was
  already wrong, and that should be recorded, not quietly corrected.

## See also

- [PLAN-checks.md](PLAN-checks.md) --- the link checker's move into the task
  graph, and the precedent for adding work to `flush` rather than re-reading the
  tree.
- [PLAN-sab-pull-scheduler.md](PLAN-sab-pull-scheduler.md) --- why a barrier must
  list every chunk task in `expected`, which constrains any future fan-out here.
