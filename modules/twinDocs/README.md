# twinDocs

The engine that builds the twinBASIC documentation: a static site generator with an
online tree, an offline copy and a PDF book, and the tools that check, compare and
measure what it builds. It is developed here, in the documentation's repository, and
is to become a repository of its own ([WIP.Engine.md](WIP.Engine.md)). The maintainers' notes start at
[WIP.md](WIP.md).

| Folder | What it holds |
|---|---|
| [builder/](builder/README.md) | `tbdocs`, the generator: its tasks, renderer, themes and plug-in interface |
| `book/` | the PDF book's typesetter and its fonts |
| [lib/](lib/README.md) | modules the other folders share, and the site's own tools |
| `scripts/` | the gates, and the tools that build, compare and measure |
| `test/` | the unit tests, run with `node --test`, and their fixtures |
| `jobs/` | the job files of the gates and of a timing run, read where the engine is a repository of its own |
| [perf/](perf/README.md) | the lab notebook: rigs that measured one thing once |

[package.json](package.json) lists what it depends on, and the site's own names this folder
as a workspace, so `npm ci` at the repository root installs both.

**Nothing here imports the site's code** ([biome.jsonc](biome.jsonc) refuses it). What the engine needs to know of the site it
reads from two files of the site's:

- `_config.yml` in the source tree, for the build: its theme, its plug-ins, its settings;
- `twindocs.site.mjs` at the repository root, for the gates and tools: the gates it runs,
  the pages the accessibility scan samples, the sources a build depends on
  ([scripts/lib/site.mjs](scripts/lib/site.mjs) says what each part is).

Every command is run from the repository root, by its path from there:

    node modules/twinDocs/builder/tbdocs.mjs --src docs
    node modules/twinDocs/scripts/check_lint.mjs

A tool's usage text names it so too. The comments and the notes here name files from this folder.
