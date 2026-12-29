# twinDocs --- Working Notes

twinDocs is a static site generator with an offline copy and a PDF book, and the tools that check,
compare and measure what it builds. This file is the contract of the engine's own repository: what a
session needs before touching anything. The files below hold the rules that one kind of work needs, and
the reasons. None of them is loaded automatically.

While the engine is `modules/twinDocs` in the twinBASIC documentation's repository, that repository's
`WIP.md` is the contract, and it holds these rules too. Change a rule in both.

| About to | Read first |
|---|---|
| change `builder/`, `lib/`, `scripts/` or any gate | [WIP.Build.md](WIP.Build.md) --- the pipeline and why each gate exists |
| make the build faster, or measure it | [WIP.BuildSpeed.md](WIP.BuildSpeed.md) |
| touch fonts, diagrams, or the PDF's type | [WIP.Typography.md](WIP.Typography.md), then [WIP.Fonts.md](WIP.Fonts.md) for the generator |
| change the PDF book's look, or its typesetter (`book/typeset/`, `book/fonts/`) | [WIP.BookTypeset.md](WIP.BookTypeset.md) |
| change the accessibility scan | [WIP.A11y.md](WIP.A11y.md) |
| run axe outside Chromium | [WIP.AxeCompat.md](WIP.AxeCompat.md) |
| change the site search | [WIP.Search.md](WIP.Search.md) |
| change what a text browser shows, or how a picture in two themes is written | [WIP.TextBrowsers.md](WIP.TextBrowsers.md) |
| go on with making the engine a repository of its own | [WIP.Engine.md](WIP.Engine.md) |

The public pages are in [docs/Documentation/](docs/Documentation/). The sites that use the engine publish
them too, and the rules for such a page are in [WIP.Engine.md](WIP.Engine.md#phases).

## The gates, and where their internals are

A gate is a script, or a `node --test` file, in one of the two sets of `twindocs.site.mjs`. `test.bat`,
`check.bat` and CI run the sets through `scripts/run_gates.mjs`, and nothing else runs a gate.

- **A new gate of the engine's goes in `scripts/lib/gates.mjs`**, with the reason for it above it, a line
  in the list for its set in `docs/Tools.md`, a line in that of each site that uses the engine, and a row
  in the [gate roster](WIP.Build.md#the-gate-roster).
- **A gate runs beside the others**, so it writes only under a `mkdtemp` folder of its own.
- `scripts/check_gate_lists.mjs` fails when a page states a gate count that is not the set's: do not write
  one in prose.
- Run the test set after a change to the engine's code, and compare a site's output with
  `scripts/compare_trees.mjs`: a refactor comes out identical.

## Lanes

The engine's tools can run under **PicoLanes**
(<https://github.com/Sunderland-Ober-Consulting/PicoLanes>): **Warden**, a server that shares a
machine's processors among every project's jobs, and **Drover**, the runner that runs a job under it.

- **Every tool works without it.** Its Drover mode is a flag, and CI has no Drover.
- **The clone is the submodule `modules/PicoLanes` of the repository that holds the site**, pinned at a
  release tag. Moving the pin is the owner's word, and so is `MIN_RELEASE` in `scripts/lib/lanes.mjs`,
  which does not move with the clone. Nothing in the clone is edited from here.
- **On a development machine, anything that runs longer than a second or two runs as a Drover job**: a
  tool's own `--drover`, or `node scripts/drover_one.mjs -- <command>`. `--wide` is for a command that runs
  several processes at once.
- **Every command has a job of its own**, named by its tool and its command line, so that Warden's history
  has its times. Give a probe script a name that says what it does.
- **A run whose result is a time is a job of priority `timing`** (`drover_one.mjs --timing`).
- **A command is ended after 30 minutes**; `drover_one.mjs --limit <minutes>` gives another limit. A job
  file names a wall limit of its own.
- **No session starts, stops or configures a Warden.** A run that finds none starts one, and that is
  Drover's.

## Don'ts

- **Don't walk a source tree for its markdown with a private `readdir`.** Call `markdownFiles` from
  `lib/markdown-files.mjs`, or `pageSources` from `scripts/lib/source-roots.mjs`. A walk that enters an
  output tree crashes when a running preview rewrites it.
- **Don't hand-edit a diagram's `.svg`, and don't change its `font-family` anywhere but the `.dot`.** The
  next build overwrites the `.svg`, and Graphviz sizes each box to the text it measured.
- **Don't add a `@font-face` to `builder/themes/docs/sass/docs/_fonts.scss` without its stack in
  `modules-dark.scss`**, and don't move the block out of the `emit-font-faces` mixin: the dark compilation
  emits everything again under two selectors, where a face is invalid and a missing stack applies in light
  mode alone.
- **Don't add a rewrite over markdown source or rendered HTML without a code guard**
  ([why](WIP.Build.md#never-rewrite-markdown-source-without-knowing-what-is-code)).
- **Don't widen `SOURCE_EXTENSIONS` in `builder/publish-policy.mjs` to make a build pass**
  ([why](WIP.Build.md#the-publish-allowlist)).
- **Don't start a thread or a process in a task of the build**
  ([why](WIP.Build.md#no-task-starts-a-thread)).
- **Don't import a site's code.** What the engine needs to know of a site is in its `_config.yml` and its
  `twindocs.site.mjs`.
- **Don't push, and don't write to GitHub.** Both are the owner's.
- **Don't add `Co-Authored-By:` or a similar trailer to a commit message.**
