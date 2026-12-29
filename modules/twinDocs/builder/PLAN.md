# tbdocs — architecture overview

`tbdocs` is the in-tree Node.js static site generator that builds the
documentation: markdown with YAML frontmatter in, three trees out. It replaced a
Jekyll + just-the-docs build (retired; the Ruby sources are gone from the tree).
The content model is fixed, the output structure is fixed, and the template is one
layout with variations. No framework, no template engine, no bundler.

The detail lives next to the code and in the developer pages:
[README.md](README.md) is the quickstart with the command-line flags;
[Builder.md](../../../docs/Documentation/Builder.md) is the tour of the modules and
[Pipeline-Stages.md](../../../docs/Documentation/Pipeline-Stages.md) the stage-by-stage
reference; [WIP.Build.md](../../../WIP.Build.md) gives the rules and why each gate
exists. The scheduler is [PLAN-sab-pull-scheduler.md](PLAN-sab-pull-scheduler.md).
The per-stage specs of the original port are in git history.
[FUTURE-WORK.md](FUTURE-WORK.md) lists open follow-ups.

## Output

One run writes three trees from `docs/`:

- `_site/` --- the online site (deployed to `docs.twinbasic.com`).
- `_site-offline/` --- a copy that works opened from `file://`, URLs rewritten to
  be page-relative.
- `_site-pdf/` --- the sparse source the build sets the PDF book from, with the
  typesetter in `book/`: `book.html` and the images the book uses; and the book's
  volumes, beside them.

`--serve` runs a long-lived process that builds the online tree only, rebuilds on
change and live-reloads the browser over SSE.

The builder lives at the repository root, not under `docs/`, and reads from
`docs/`.

## The stages

The build is a task graph (see the scheduler plan), but its work falls into
these stages, in the order their data flows:

1. **Discover** (`discover.mjs`, `discover-read.mjs`) --- walk `docs/`, parse each
   `.md` and `.html` file's frontmatter into a page object, and list the static
   files. Excluded: every `_*` directory (the output trees, `_data`, `_includes`,
   `_layouts`, `_sass`, ...), SCSS sources (compiled by `scss.mjs`), diagram
   sources (`.dot`; the `.svg` renders are kept), top-level toolchain files and
   `*.bat`. A page's `permalink` is its frontmatter's, or derived from its path;
   `destPath` follows from the permalink (`/` to `index.html`, a trailing slash to
   `<path>index.html`, an explicit `.html` kept, anything else gets `.html`).
2. **Compute** --- `nav.mjs` (nav tree, breadcrumbs, nav levels, children, and the
   integrity check that aborts the build on an ambiguity), `seo.mjs` (per-page
   titles and canonical URLs), `book.mjs` (resolves `_data/book.yml`'s chapters to
   page lists), `build-info.mjs` (git commit and date; `"unknown"` outside a repo),
   `data.mjs` (the generic `_data/*.yml` loader), `symbols.mjs` and `counts.mjs`.
3. **Render** (`render.mjs`, `highlight.mjs`) --- markdown to an HTML fragment in
   `renderedContent`: markdown-it (`html: true`, `typographer: true`, `linkify:
   false`, `breaks: false`) with a pre-render pass for GFM admonitions and plugins
   for attributes, definition lists, footnotes, heading ids, the auto-TOC,
   relative-link rewriting (`[X](Y.md)` to the page's permalink), and
   `markdown="1"` blocks. Code is highlighted by Shiki with the
   `twinbasic.tmLanguage.json` grammar; the palette is generated from the two
   `themes/*.theme` files by `highlight-theme.mjs`, which also writes
   `tb-highlight.css` at build time. The copy-code button is rendered on the
   server.
4. **Template** (`template.mjs`, `compress.mjs`) --- the layout is one JS function
   returning an HTML string (head, sidebar, breadcrumbs, title, content, children
   list, footer, scripts), with the per-page nav-activation `<style>` made from
   `navLevels`, anchor links on headings, and a whitespace collapse outside `<pre>`.
5. **Write** (`write.mjs`, `static-files.mjs`) --- the online tree: pages, vendored
   theme assets, static files, then the generated CSS. CSS gets a baseurl rewrite
   when the deployment baseurl is not empty. Pure I/O.
6. **Auxiliaries** --- `redirects.mjs` (a stub page per `redirect_from`),
   `sitemap.mjs` (with `robots.txt`), `search.mjs` and `search-index.mjs`
   (`search-data.json` and the prebuilt lunr index the client consumes),
   `markdown-copy.mjs` and `llms-txt.mjs`.
7. **Offline** (`offline.mjs`, `offline-rewrite.mjs`) --- rewrite every root-absolute
   `href`/`src` to a page-relative one (probing `path`, `path.html`,
   `path/index.html`), inject `window.OFFLINE_SITE_ROOT` and the
   `search-data.js` script, rewrite CSS `url()`s, patch the vendored
   `just-the-docs.js` (AST-based, with `acorn`, so a cosmetic upstream edit does not
   break it; a parse error at build time means the vendored file needs fixing at
   the next bump), and write `search-data.js`. Skipped: CNAME, `robots.txt`,
   `sitemap.xml`, `book.html` (`offline_exclude` in `_config.yml`).
   The per-page rewrite itself runs in the render workers
   ([PLAN-scheduler-offline.md](PLAN-scheduler-offline.md)).
8. **PDF** (`pdf.mjs`, `book.mjs`, `book-payload.mjs`) --- assemble `book.html` from
   the resolved chapters (title page with build info, unnumbered front matter,
   numbered parts, and per chapter a heading shift, an anchor-id prefix, an href
   rewrite and a details-strip) and write the sparse `_site-pdf/` tree.

Other modules: `tbdocs.mjs` (entry point and orchestrator, `runBuild`),
`command-line.mjs` (the option table), `serve.mjs` (dev server, watcher, SSE),
`scheduler.mjs`, `sab-scheduler.mjs`, `worker-pool.mjs`, `cpu-worker.mjs`,
`sab-broadcast.mjs`, `fan-out.mjs` (the task graph and its lanes),
`gantt.mjs` (the build's timeline, an inline SVG), `dot.mjs`, `dot-metrics.mjs`
and `inline-diagram.mjs` (Graphviz diagrams), `check.mjs`, `check-tree.mjs` and
`link-check.mjs` ([PLAN-checks.md](PLAN-checks.md)), `page-baseline.mjs`,
`symbol-baseline.mjs` and `baseline.mjs` (the drift guards), `vendor-assets.mjs`
(remote images downloaded into `docs/assets/`), `theme-pictures.mjs`,
`addin-index.mjs`, `addin-project.mjs`, `offline-archive-step.mjs` and
`package-tests.mjs` (the help add-in and the downloads), `publish-policy.mjs`,
`code-guard.mjs`, `escape.mjs`, `url.mjs`, `fnmatch.mjs`, `strftime.mjs`.

## Assets

`_site/assets/` is assembled from these sources at build time; nothing is
extracted from a Jekyll build any more:

| Source | What lives there | Delivered by |
|---|---|---|
| `docs/assets/` | The site's own: diagram `.svg` renders, content images | discovered, then copied by the write stage |
| `builder/themes/docs/assets/` | The docs theme's own: its scripts (`theme-toggle.js`, ...), the hand-written stylesheet `just-the-docs-head-nav.css`, the webfonts | listed by `theme.mjs`, copied by the write stage |
| `builder/themes/docs/vendor/just-the-docs/` | Vendored from the just-the-docs gem: `_sass/` (fed to the Sass compilation) and `assets/js/just-the-docs.js` plus `vendor/lunr.min.js` (copied verbatim; `just-the-docs.js` is patched at build time) | `scss.mjs`; the write stage |
| generated in-process | `just-the-docs-combined.css` (`scss.mjs`) and `tb-highlight.css` (`highlight-theme.mjs`); neither is committed | the write stage, after the parallel copy |

Bumping the gem is a re-vendor of `_sass/` and `assets/js/` from the new tag plus
re-applying the `just-the-docs.js` patches; the procedure and every in-tree patch
are in [vendor/just-the-docs/README.md](vendor/just-the-docs/README.md).

## Dependencies

All dependencies are `devDependencies` in the one `package.json` at the repository
root (nothing here is published as a library), and there is no `builder/package.json`.
Read `package.json` for the set. The search UI loads the vendored static
`assets/js/vendor/lunr.min.js`; `search.mjs` and `search-index.mjs` only produce the
data it reads.

## Verification

There is no Jekyll build to compare with, and the per-stage byte-parity harnesses
are gone. What guards the output is the build's own link and integrity check
(`tbdocs --check`, and `--check-audit-index` as `build.bat` passes it;
[PLAN-checks.md](PLAN-checks.md)), `check.bat`, `test.bat`, and `node
scripts/compare_trees.mjs`, which builds `HEAD` and the working tree and compares
the three trees byte for byte: a refactor must come out identical.
