# twinDocs: the engine on its own

The plan for making the documentation's build engine, **twinDocs**, usable by a site other than
the twinBASIC documentation. The engine stands on its own and the twinBASIC layer becomes
plug-ins, while the twinBASIC documentation's three output trees stay byte for byte what they
are at every step. The plan was settled with the owner on 2026-12-28.

## Scope

The documentation repository's tooling is three layers:

| Layer | What is in it | In this arc |
|---|---|---|
| A. Engine | `builder/`, `book/typeset/`, `book/fonts/`, `lib/`, the vendored just-the-docs theme, `docs/_sass/`, `docs/assets/js/`, the webfonts, `serve`, the generic gates | made to stand on its own |
| B. twinBASIC layer | the tB grammar, the symbol index and `package-api.json`, package counts, the add-in project and help archive, package-tests bundling, the indexer, errors data, callout evidence, `check_examples` | pluggable, at several levels |
| C. IDE and compiler harness | `tbbuild`, `tbrun`, `shoot_docs`, the broker, `ide_js`, the add-in tests, `scripts/lib/tb-*.mjs` | unchanged; goes to tbLauncher and PicoLanes later, on their schedule |

The design is sized for two sites: the twinBASIC documentation, and a simple page (the
owner's `page` checkout, the sunderlandober.no site). It is not built for an imagined general
public.

## The owner's decisions

1. **Layer A stands on its own, with layer B behind an extension interface.** Layer C is out of
   scope.
2. **Two sites decide the design.** The twinBASIC documentation is the large one; the page is a
   vanilla site with no docs-like structure. Their difference in scope decides the first cut
   between engine and plug-in. Nothing is built for a third site until there is one.
3. **The twinBASIC layer is pluggable at different levels.** Syntax highlighting, for one, is
   useful on many kinds of engineering site.
4. **Development stays in the documentation repository for a while.** The twinBASIC
   documentation is the primary customer and must not break.
5. **Same bytes at every step**, as in the port from Jekyll to tbdocs.
6. **PicoLanes by name.** Prose says PicoLanes (Warden, Drover), never "Lanes" alone. Every
   consumer may use PicoLanes.
7. **The scheduler says "workers".** "Lanes" means only the lanes of PicoLanes.
8. **The scheduler and the integrated book stay as they are.** The book is part of the build,
   not a separate tool.
9. **The Python font generators stay as they are.** Porting them, and the font libraries and
   tests they use, to Node.js is later work.
10. **Layer C stays until tbLauncher is ready for it**, after its port to tbIDEAutomation.
11. **Frontmatter is read with js-yaml**, through `lib/frontmatter.mjs`; the page moves to it
    from gray-matter.
12. **The whole codebase uses `checkJs` and Biome.** The test runner (`node --test` here,
    Vitest in the page) is still open.
13. **Markdown copies, `llms.txt`, the offline tree and the PDF book are each turned on or off
    by the site**, and none needs the docs theme.
14. **The page's CSP, leak-scan and contrast checks become plug-ins**, which the page uses from
    its port and the docs can turn on later.
15. **History at extraction:** the engine's history is extracted for the Node.js project only;
    the Jekyll history stays in the documentation repository alone.

## Same bytes at every step

Every commit of this arc leaves the twinBASIC documentation's online, offline and PDF trees
byte-identical, and `scripts/compare_trees.mjs` proves it.

- **A refactor commit** must compare identical, with the normalisers `compare_trees.mjs` already
  has (the build's timings, the PDF title page's commit and date).
- **A commit that is meant to change output** does nothing else, and its message states the
  difference.
- **The page gets the same treatment once it is ported.** Its `dist/`, compared with its own
  generator's at the same content commit, is the gate for each step of its port.
- **Small steps.** One coupling point is removed per commit, so a difference points at the one
  change that caused it.

## The two sites

The engine's core is what both sites need. The rest is a plug-in, a theme, or the site's own
code. The page is built by its own generator (`src/`, `templates/`) and deployed by `rsync` to
Apache; its `dist/` is the second byte-for-byte oracle.

| Need | twinBASIC docs | The page | Where it goes |
|---|---|---|---|
| Markdown with frontmatter, rendered | yes (markdown-it 15, since phase 1; js-yaml) | yes (markdown-it 15, gray-matter) | core |
| Templates | `template.mjs`, just-the-docs look | its own `(page, site) => string` functions | the site's theme; the docs theme is a plug-in |
| Navigation tree, breadcrumbs | yes | no | docs theme |
| Search | lunr index | none | plug-in |
| Offline tree, markdown copies, `llms.txt` | yes | later | plug-ins |
| PDF book | yes | later, one per language | plug-in |
| Several languages, paired pages, `hreflang` | not today; later, outside this plan | NO at `/`, EN and PL under a prefix | plug-in, new |
| Block directives | kramdown-style `{: }` attributes, callouts | `:::` directives (figure, compare, downloads) | the site registers markdown-it plug-ins |
| Code highlighting | Shiki, tB grammar | none today | plug-in, with grammars by the site |
| Images | vendored remote assets, DOT diagrams, two-theme pictures | two-theme WebP zoom tiles from a manifest | one picture plug-in |
| Sitemap, redirects | yes | sitemap, `.htaccess`, `robots.txt` | core sitemap; the rest plug-ins |
| Link and integrity check | in the build, on worker memory | `src/check.js` on `dist/` | core link check |
| Accessibility scan | axe over a sample | axe, contrast, structure | engine gate, configured by the site |
| CSP, leak scan, language parity | no | yes | the page's own checks, as plug-ins |
| Serve with live reload | yes | yes | core |
| Deploy | GitHub Pages | `rsync` over SSH | outside the engine |
| Scheduler, PicoLanes | yes | not needed at its size | core |

Some of these need more than a cell:

- **Images.** One two-theme mechanism serves static and generated images; DOT diagrams and the
  page's zoom tiles plug into it.
- **Link check.** Links within the site are checked by default, outgoing links as the site
  configures, and the site adds its own checks.
- **CSP, leak scan, language parity.** The engine's check hook runs them.
- **Scheduler.** A small site uses it without effort.

## Where the engine is tied to this repository

`_config.yml` already sets many features (`attributions`, `bundle_extra`, `addin_project`,
`package_tests`, `llms_txt`, `search`, `picture_svg`), so the work starts from a configurable
base. Each tie below becomes one or a few same-bytes commits.

| Where | The tie | Becomes |
|---|---|---|
| `lib/repo-paths.mjs` | `REPO_ROOT` is the folder above `lib/`, `DOCS_DIR` is `docs/`; builder modules use them | a project root and source folder passed in |
| `builder/addin-project.mjs`, `package-tests.mjs` | import `scripts/impexp.mjs` | tB plug-in |
| `builder/pdf.mjs`, `book-typeset.mjs` | import `book/typeset/` | the typesetter joins the engine as a plug-in |
| `builder/symbols.mjs` | the package folder to project table, the `/tB/` prefix | tB plug-in, its table as data |
| `builder/counts.mjs` | `PACKAGE_ROOTS` | counts registered by plug-ins |
| `builder/template.mjs` | the VBA-Docs CC-BY footer | one more `attributions:` entry |
| `builder/book.mjs` | the book's title and introduction text | `_book.yml` |
| `builder/check.mjs` | forbids `https://docs.twinbasic.com` literally | derived from `url:` |
| `builder/highlight.mjs` | loads only `twinbasic.tmLanguage.json` | grammars listed by the site |
| `builder/tbdocs.mjs` | the static `TASKS` graph; extending means editing it (`Extending.md`) | plug-ins add tasks to the graph |
| `docs/_sass/`, `docs/assets/js/`, `docs/assets/fonts/` | the theme lives in the content tree | the docs theme, with site overrides |
| `scripts/lib/gates.mjs`, `check_gate_lists.mjs`, `check_ci_workflows.mjs` | one gate list, read against this repository's `Tools.md` and workflows | engine gates plus the site's; the meta gates are given their files |
| `docs/Documentation/`, the engine's `WIP.*.md`, `builder/PLAN*.md` | the engine's own documentation is mixed with the site's | moves with the engine when it is extracted |

**Any site text in the config is a string or an anchored link to a markdown file:**
`texts.md#title` takes what is under the `title` heading, up to the next heading of the same or
a higher level.

## Plug-ins, by level

A plug-in sits at the most general level its code allows, so that a site takes only what it
needs.

| Level | Plug-in | Who would use it |
|---|---|---|
| Any site | code highlighting (Shiki, grammars and themes chosen by the site) | any engineering site, the page included |
| Any site | DOT diagrams with font-fitted boxes | any site with diagrams |
| Any site | two-theme pictures, vendored remote assets | any site with light and dark themes |
| Any site | several languages: paired pages, `hreflang`, language prefixes | the page; later the twinBASIC docs |
| Any site | offline tree, PDF book, markdown copies, `llms.txt`, each turned on or off by the site | the twinBASIC docs; the page, after its port |
| Docs sites | the docs theme: nav tree, breadcrumbs, callouts, page template | the twinBASIC docs, later any docs site |
| Docs sites | search | docs sites |
| twinBASIC language | the tB grammar, `check_examples` compiling `tb` fences | any site with tB code: a package's docs, a blog post |
| twinBASIC product | the symbol index, package counts, the add-in project and help archive, package-test bundles, errors data, callout evidence | the twinBASIC documentation |

The tB grammar is only data for the highlighting plug-in, so a site with tB samples takes the
grammar without the rest of the twinBASIC layer.

## Phases

All but the last run in the documentation repository and keep its trees identical. The page's
port starts as soon as there is an interface to try, so that its needs shape the interface
early, not after it has set.

1. **markdown-it to its latest release, before anything else.** The docs move from markdown-it
   14 to the latest release, which the page then needs no version move for. This commit is meant
   to change output: any difference in the three trees is stated in its message, and its trees
   are the baseline for every later step. The `npm install` waits for the owner's confirmation,
   and Builder.md's Dependencies changes in the same commit (`builder/PLAN-TOOLING-REVIEW.md`).
2. **Draw the boundary.** Every tooling file is listed as A, B, C or content, in a committed
   table. No code changes. Done: [WIP.EngineBoundary.md](WIP.EngineBoundary.md), where B is
   split into the plug-ins the build loads and the tools it does not, and "content" is the
   Site class.
3. **Paths and literals to config.** The project root and source folder are passed in, not
   derived from `lib/`. The twinBASIC literals in `template.mjs`, `book.mjs`, `check.mjs` and
   `highlight.mjs` move to `_config.yml` and `_book.yml`. Gate: same bytes.
4. **A minimal plug-in interface, tried on the page.** A site registers markdown-it plug-ins,
   tasks in the `TASKS` graph, counts and checks. The twinBASIC product pieces (symbols, counts,
   the add-in project, package tests, the `impexp` imports) move behind it into a tB plug-in
   folder. A spike builds the page's content with the engine's core and its own templates, and
   lists what the core assumed that the page does not have. Gate: same bytes for the docs; the
   spike's findings change the interface before phase 5.
5. **The docs theme out of the content tree.** `template.mjs`, the nav, the SCSS, the site
   scripts and the fonts become the docs theme, which a site can override or replace. Gate: same
   bytes.
6. **Gates split, the engine's folder sealed.** The engine's gates take the site's config; the
   site lists its own gates; the meta gates are given the list page and the workflows they read.
   The engine gets its own folder and `package.json`, a Biome rule that forbids it to import the
   site or a plug-in, and a small fixture site for its tests. Gate: same bytes, and the same gate
   results.
7. **Port the page.** The page uses the engine from this checkout through a path in a file git
   ignores, as tbLauncher does with `docs.path`. Its templates become its theme; its directives,
   languages, zoom tiles, `.htaccess`, CSP and parity checks become its plug-ins, or move to the
   engine where the docs could use them. Gate: the page's `dist/` is identical to its own
   generator's. Only then does the page turn on markdown copies, `llms.txt`, the downloadable
   offline tree and the PDFs (one per language: NO, EN and PL), each in a commit that is meant
   to change output.
8. **Extract.** The engine moves to its own repository, MIT with this repository's notice, and
   both sites take it as a submodule pinned at a tag, as they do PicoLanes. Its documentation and
   WIP files go with it.

## Open

- **The test runner.** `node --test` here, Vitest in the page; the engine settles on one.
