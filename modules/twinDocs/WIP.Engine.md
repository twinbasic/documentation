# twinDocs: the engine on its own

The plan for making the documentation's build engine, **twinDocs**, usable by a site other than
the twinBASIC documentation. The engine stands on its own and the twinBASIC layer becomes
plug-ins, while the twinBASIC documentation's three output trees stay byte for byte what they
are at every step. The plan was settled with the owner on 2026-12-28.

**Where things stand** (2026-12-30): phases 1 to 3 are done, and so are phase 4's first nineteen
steps, a trial build of the page and the steps it added to phase 4, so phase 4 is done. **Phase 5, the docs theme, is done too, and so is
phase 6**: the engine is in `modules/twinDocs`, with its own `package.json` and lint config. **Phase 7 is
done too**: the page is built, served and checked with the engine, and has markdown copies, an offline
tree and a PDF in each of its languages. **Phase 8, the engine's own repository, has begun**: the
engine passes its own gates alone, over a site of its own that holds its public pages, and its steps 1 to 11 are done. **The next
one is step 12**, the cut: "Next, in this order" at the end of [Phases](#phases) plans it. Three add-in lanes fail on BETA 1064
(the twinBASIC documentation's `WIP.BugHunt.md`); the engine did not cause it,
and nobody has looked into it yet.

- **The worktree** is `.claude/worktrees/engine-plugin-files` (branch `engine-plugin-files`), built,
  with its `node_modules` junction. The owner has the finished steps fast-forwarded to `staging` as they are done (2026-12-29); pushing is the owner's. The branch and `staging` are level.
  Its `modules/PicoLanes` is empty, and the tools take the main checkout's.
- **How a step is checked and finished**: a build (`drover_one.mjs -- node
  modules/twinDocs/builder/tbdocs.mjs --src docs --check-audit-index`, with `--no-book` unless the book
  changed), `compare_trees.mjs` when the step is to change no output, the trial site below when it
  touches the engine's pages, then `run_gates.mjs --set test` and `--set check`, which can run at the
  same time. `git add` new files first: `check_engine_boundary.mjs` reads what git tracks. Then the
  commit, and `git -C <main checkout> merge --ff-only engine-plugin-files`.
- **The help add-in's lanes passed after phase 5** (2026-12-29): `help`, `help-offline`,
  `keys-help` and `symbols`. Run them again after a step that touches what the add-in reads. From Git
  Bash, start them with `node scripts/addin_test.mjs --drover --only '^(help|...)$'`: `cmd` cuts the
  wrapper's command line at the `|`.

Paths in this file's text are from the root of the twinBASIC documentation's repository, which holds the
engine as `modules/twinDocs`; the target of a link is from the engine's folder.

## Scope

The twinBASIC documentation's `WIP.EngineBoundary.md` puts every tracked file in a class, and
`scripts/check_engine_boundary.mjs` keeps it true:

| Class | What it is | In this arc |
|---|---|---|
| A | the engine: its core, its own plug-ins and its development tools | made to stand on its own as twinDocs |
| B plug-in | twinBASIC code and data the build loads | moved behind the plug-in interface |
| B tool | twinBASIC tools the build does not load | stay with the twinBASIC documentation |
| C | the IDE and compiler harness, VB6, Office, the screenshots | unchanged; goes to tbLauncher and PicoLanes later, on their schedule |
| Site | the twinBASIC documentation itself | stays |

The design is sized for two sites: the twinBASIC documentation, and a small site of the
owner's, *the page* in these notes. What is particular to the page is in its own repository, never
here (owner, 2026-12-29). The engine is not built for an imagined general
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
12. **The whole codebase uses `checkJs` and Biome.** The engine's tests run with `node --test`;
    the page keeps Vitest for its own code.
13. **Markdown copies, `llms.txt`, the offline tree and the PDF book are each turned on or off
    by the site**, and none needs the docs theme.
14. **The page's CSP, leak-scan and contrast checks become plug-ins**, which the page uses from
    its port and the docs can turn on later.
15. **History at extraction:** the engine's history is extracted for the Node.js project only;
    the Jekyll history stays in the documentation repository alone.
16. **The boundary is a gate.** `check_engine_boundary.mjs` runs in `test.bat`, so a file added
    without its row fails the run.

## Same bytes at every step

Every commit of this arc leaves the twinBASIC documentation's online, offline and PDF trees
byte-identical, and `modules/twinDocs/scripts/compare_trees.mjs` proves it.

- **A refactor commit** must compare identical, with the normalisers `compare_trees.mjs` already
  has (the build's timings, the PDF title page's commit and date).
- **A commit that is meant to change output** does nothing else, and its message states the
  difference.
- **A dependency change** is compared across the change with `--before-tree`: run
  `compare_trees.mjs --keep` before it, copy `.compare-trees/before/.compare-out` outside
  `.compare-trees/`, and after it run `compare_trees.mjs --before-tree <copy>/site`
  ([Tools-Build](docs/Documentation/Tools-Build.md#compare-trees)).
- **The page gets the same treatment once it is ported.** Its `dist/`, compared with its own
  generator's at the same content commit, is the gate for each step of its port.
- **Small steps.** One coupling point is removed per commit, so a difference points at the one
  change that caused it.

## The two sites

The engine's core is what both sites need. The rest is a plug-in, a theme, or the site's own
code.

| Need | Where it goes |
|---|---|
| Markdown with frontmatter, rendered; the sitemap; the link check; serve with live reload; the scheduler | core |
| Templates, navigation tree, breadcrumbs | the site's theme; the docs theme is one |
| Search, offline tree, markdown copies, `llms.txt`, PDF book, code highlighting | each turned on or off by the site |
| Several languages, a site's own directives, checks and server files | the site's plug-in |
| Accessibility scan | engine gate, configured by the site |
| Deploy | outside the engine |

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
| twinBASIC language | the tB grammar and the IDE's colour themes, `check_examples` compiling `tb` fences | any site with tB code: a package's docs, a blog post |
| twinBASIC product | the symbol index, package counts, the add-in project and help archive, package-test bundles, callout labels, errors data, callout evidence | the twinBASIC documentation |

The tB grammar and themes are only data for the highlighting plug-in, so a site with tB samples
takes them without the rest of the twinBASIC layer.

## Where the engine is tied to this repository

The rows of the twinBASIC documentation's `WIP.EngineBoundary.md` marked **A, mixed** are the ties:
an engine file with a twinBASIC or site part. Each phase takes these:

| Phase | The ties it removes |
|---|---|
| 3, done | the project root (`lib/repo-paths.mjs` in `baseline.mjs`, `tbdocs.mjs`, `write.mjs`); the twinBASIC text and hosts in `book.mjs`, `book/typeset/book.mjs`, `check.mjs`, `template.mjs`'s VBA-Docs footer; the grammar and themes in `highlight.mjs`, `highlight-theme.mjs`, `book/typeset/volumes.mjs`; the stop-word choice in `search-index.mjs` |
| 4 | done |
| 5 | done but `nav.mjs`'s permalink rule, which phase 4's `pageUrls` made harmless to a site whose URLs a plug-in gives |
| 6 | the gates: `test/README.md`, `docs/Documentation/Tools.md`, `WIP.Build.md` |

**Any site text in the config is a string or an anchored link to a markdown file:**
`texts.md#title` takes what is under the `title` heading, up to the next heading of the same or
a higher level.

## Phases

All but the last run in the documentation repository and keep its trees identical. The page's
port starts as soon as there is an interface to try, so that its needs shape the interface
early, not after it has set.

1. **markdown-it to its latest release. Done.** markdown-it 15.2.2 with markdown-it-deflist
   4.0.1, then markdown-it-footnote 4.2.0 and markdown-it-attrs 5.0.1, each its own commit.
   Only markdown-it itself changed output: three pages whose image alt text holds a Windows path,
   whose backslashes markdown-it 14 dropped. `compare_trees.mjs --before-tree` was added for it.
2. **Draw the boundary. Done.** The twinBASIC documentation's `WIP.EngineBoundary.md`, with B split
   into the plug-ins the build loads and the tools it does not, and "content" as the Site class;
   `check_engine_boundary.mjs` keeps it true.
3. **Paths and literals to config. Done.** Each step is one commit, and each compared identical;
   a last commit updated the five Documentation pages that describe what moved. What each step
   decided, beyond the plan below:
   - **The project root** is `builder/project-root.mjs`, `process.cwd()` when the build starts.
   - **The forbidden host** is `checkTreeFor(which, url)` in `check.mjs`: the effective `url:`,
     after `--url`, so on CI the Pages origin, the address the offline rewrite and the book link
     to. A site with no `url:` forbids nothing.
   - **The rule for an anchored link** is `builder/site-text.mjs`: the heading's id is the one
     its page renders (`kramdownSlug`) or its `{#id}`, and the file is relative to the source
     tree. `data.mjs` resolves `_book.yml`'s `title`, `subtitle`, `volumes_intro` and `creator`
     when it reads the file. The book's title defaults to `_config.yml`'s `title:`, which is the
     docs' own, so `_book.yml` does not repeat it.
   - **`highlight:` in `_config.yml`** names `themes:` and `grammars:` (`file`, `aliases`),
     relative to the project root. The config task broadcasts it to the lanes, as it does
     `package_tests:`, for `warmInit`, `renderEnvInit` and the book's pieces; a tool or test
     that renders without the build calls `siteHighlighter(srcRoot, root)`. Shiki's bundled
     languages (`SHIKI_LANGS`) are still the engine's list. The generated CSS's header still
     says "twinBASIC syntax-highlight palette": reading `.theme` files is the tB plug-in's part,
     which phase 4 moves.
   - **The VBA-Docs footer** is the `vba-docs` entry of `attributions:`, of the new `footer:`
     form (items of `label`, `text`, `url`), and `attribution_flags:` maps the frontmatter key
     `vba_attribution` to it, so no page changed.
   - **`search.stop_words: false`** drops the filter; `eval/site_search.mjs` builds with the
     docs' setting, read from `_config.yml`.
   The plan as it stood:
   1. **The project root.** The engine takes it from where it runs (the folder `build.bat`,
      `serve.bat` and `compare_trees.mjs` already start it in), not from `lib/repo-paths.mjs`:
      `baseline.mjs`'s guarded tree, the relative names `tbdocs.mjs` prints and records, and
      `write.mjs`'s. `lib/repo-paths.mjs` stays for the tools. The B plug-ins' own uses
      (`addin-index.mjs`, `help-archive-step.mjs`) move in phase 4.
   2. **The site's host.** `check.mjs`'s forbidden `https://docs.twinbasic.com` is derived from
      `url:`.
   3. **The book's text.** The title, the default subtitle and the introduction to the volumes in
      `book.mjs`, and the PDF's `creator` in `book/typeset/book.mjs`, come from `_book.yml`, or
      from a markdown file it names by the rule above.
   4. **The highlighting.** The grammars and the folder of themes are named in `_config.yml`;
      `highlight.mjs`, `highlight-theme.mjs` and `book/typeset/volumes.mjs` read them, and the
      defaults name nothing of twinBASIC.
   5. **The VBA-Docs footer.** It renders three spans (licence, code licence, attribution), and
      an `attributions:` entry renders one. So `attributions:` first gains an entry that renders
      as the footer does now, and `vba_attribution: true` names it. Only then is the footer's
      code removed.
   6. **The stop words.** `search-index.mjs` drops lunr's stop-word filter because twinBASIC
      keywords are English words; `_config.yml`'s `search:` says so, and the default keeps
      lunr's filter.
4. **A minimal plug-in interface, tried on the page.** A site registers markdown-it plug-ins,
   tasks in the `TASKS` graph, counts and checks. The twinBASIC product pieces (symbols, counts,
   the add-in project, package tests, callout labels, the `impexp` imports) move behind it into a
   tB plug-in folder. A spike builds the page's content with the engine's core and its own
   templates, and lists what the core assumed that the page does not have. Gate: same bytes for
   the docs; the spike's findings change the interface before phase 5.

   **What each step decided** (owner, 2026-12-28: the folder and the config key; the page's
   checkout is `D:\wc\page`, in `LOCAL.md`):
   - **The plug-ins are named by `_config.yml`'s `plugins:`**, a list of module paths relative
     to the project root; the twinBASIC plug-in is `plugins/twinbasic/plugin.mjs`, and
     `plugins/` is the folder of plug-ins outside the engine, so phase 6's seal is "`builder/`
     never imports `plugins/`". `plugins/` joined the lint scope, `check_regex_safety`,
     `check_tree_fresh`'s inputs, `survey_tooling` and `test/listen.test.mjs`.
   - **`builder/plugins.mjs`** reads the config (`readSiteConfig`), imports the plug-ins
     (`loadPlugins`) and adds their tasks to the graph (`composeTasks`). `runBuild` does it
     after starting the pool, before building the graph, and leaves the config in
     `state.siteConfig`, which the `config` task takes instead of reading the file again.
     `bookChart`'s waits are worked out per build from the composed graph (`buildGraph`), no
     longer by changing `TASKS` when the module loads.
   - **A plug-in is a default-exported object** `{ name, tasks, report }`. A task is defined as
     in `TASKS`, names its chart section with `ganttSection` (the scheduler already puts it on
     the timing, so `GANTT_SECTION` does not list it), and `beforeCheck: true` makes
     `checkReport` wait for it. `report({ results, config, srcRoot })` prints its summary lines
     where the add-in project's were, and returns true to fail the build. `chartProcess` is
     exported from `gantt.mjs` for a plug-in's bar of a process.
   - **Step 1, compared identical:** `addinFiles` and `addinProject` are the plug-in's.
   - **Step 2, compared identical:** the symbol index's tasks, `packageApi`, `symbolPlace` and
     `symbolIndex`, are the plug-in's, with its summary lines (`report`) and the symbol
     baseline and the add-in's copy of the index (`guard`). The interface gained:
     `searchSymbols: true`, by which `searchEntries` waits for a task and joins its output's
     `symbols`; `declaredBefore: <engine task>`, since the main thread takes the first ready
     task in declaration order and `packageApi` and `symbolPlace` must still come before
     `searchEntries` (`symbolIndex` keeps its place before `archiveMid`); `opts` in
     `report`'s argument; and `guard({ results, config, srcRoot, opts, baseline })`, run
     after the page-count guard with its `src`, `write` and `heldBack`. The summary's
     `symbols:` lines now come after the help archive's line, not before it.
   - **Left by step 2:** a site without the plug-in still claims `tB/symbols.json` in its
     online index (`check-tree.mjs`'s `ONLINE_AUX`), and its `llms.txt` still names it
     (`llms-txt.mjs`), so `--check-audit-index` on such a site would report the file as
     indexed but not on disk; the plug-in should add the files it writes to the index, as
     the add-in project's needs too. `--update-symbol-baseline` and `--symbol-gaps` are still
     the engine's options (`command-line.mjs`), read by the plug-in from `opts`. The lane
     side, `headingsOf` and `isSymbolPage` from `symbols.mjs` in `cpu-worker.mjs`'s render,
     is inside a handler of the engine's (`render`), which a lane module cannot replace.
   - **Step 3, the package tests, in two commits, each compared identical** (owner,
     2026-12-28: lane handlers before the archive, with the whole package-tests cluster, since
     `packTests` feeds `markdownInit`, `downloadSizes` and `dispatch`). The interface gained:
     - **Lane handlers.** A plug-in's `lane` is the URL of a module whose default export maps a
       handler's name to `async (taskIdx, lane) => output`. `laneHandlers` imports it on the
       main thread for its names and gives them ids from `PLUGIN_HANDLER_BASE` (64) up;
       `setPluginHandlers` puts them where `allocSchedulerSAB`, `verifySchedulerSAB` and
       `fanOut` look handlers up (`handlerIndex`). The list goes to the lanes with each
       build's `init` (`sendInit`'s third argument), not at boot, so `serve`'s reused pool and
       a lane booting before the config is read need nothing new; a lane imports the module
       the first time it runs one of its handlers. The `lane` argument is `{ ctx, lane,
       taskData, fanOutPayload }`.
     - **`broadcast(config)`**, sent from `config`'s `submit`, as `package_tests:` was.
     - **`packs: { task, rels, dest }`**: `markdownInit` takes the files' names from `rels`
       (into `state.site.packedRels`, which `dispatch` puts in the online index and the publish
       policy's generated files), `downloadSizes` waits for `task` (composeTasks) and sizes
       them, and `dest` is the folder `{{tbdocs:packageTestRows}}` links into. One plug-in at
       most packs. The plug-ins are in `state.plugins` for the engine's tasks.
     `packTests` (handler in `plugins/twinbasic/lane.mjs`) and `packageTests` are the
     plug-in's, declared before `writeAux` as they were; the package tests' summary lines are
     in its `report`, in the same place as before. The error when packing fails now names the
     plug-in, not "package tests".
   - **Left by step 3:** `{{tbdocs:packageTestRows}}` and `packedDownloads`' table rows (`pkg`,
     `kind`) are still `counts.mjs`'s, for the counts step. A unit test of `plugins.mjs` waits
     for the commit that documents the interface (Extending.md, Pipeline-Stages.md, Tools.md's
     list), since a new gate needs its line on those pages, which changes output.
   - **The help archive** (owner, 2026-12-28): zipping the offline tree on the lanes becomes a
     plug-in of the engine's, at the "any site" level, which the page's downloadable offline
     tree can use too; the docs' config names its destination and its skip list, and the
     twinBASIC plug-in keeps what is the add-in's: the check that the archive holds no file the
     Downloads page offers, and the add-in project's use of the archive. Its deflate handler
     then stays the engine's.
   - **Step 4, the help archive, compared identical**, the trees by `compare_trees.mjs` and
     `add-in/Resources/HELP/site.zip` by building it from this commit and from `staging`
     into `docs/_site` (`compare_trees.mjs` builds into another `--dest`, which writes no
     archive). The archive's tasks and its `archiveDeflate` handler stay the engine's, and
     `_config.yml`'s **`offline_archive:`** turns it on: `name` (the summary's label,
     default "offline archive"; the docs' is "help archive"), `dest` (relative to the source
     tree) and `skip` (what was `HELP_ARCHIVE_SKIP`). `offlineArchiveOf(config, srcRoot)`
     reads it. A site without the key writes none, which replaces the rule "only a `docs`
     build"; the rule "only into the default offline tree" is now `<src>/_site-offline`, and
     `help-archive-step.mjs` no longer imports `lib/repo-paths.mjs` or `baseline.mjs`. The
     interface gained **`refuseArchive({ root, skip }) => why | null`**, asked by
     `archivePlan`; the twinBASIC plug-in's is `refuseDownloads`
     (`plugins/twinbasic/downloads.mjs`, with `downloadsKept`). `help-archive-step.mjs` and
     `lib/help-archive.mjs` are class A, "the offline archive" among the engine's own
     plug-ins.
   - **Left by step 4:** the files keep their names (`help-archive-step.mjs`, the `helpArchive`
     task and its functions, `--no-help-archive`), since renaming them changes the
     Documentation pages that name them; a rename to "offline archive" is a step of its own.
     The Documentation pages that describe the archive (Builder.md, Pipeline-Stages.md,
     Tools-Build.md) still name `HELP_ARCHIVE_SKIP` and "a `docs` build", for the commit that
     documents the interface.
   - **Step 5, the files a plug-in writes online, compared identical** (and the index audit of
     both trees clean). The interface gained **`onlineFiles({ config, srcRoot })`**, a list of
     `{ rel, unsized }`: the paths join the online tree's index and the publish policy's
     generated files, and `unsized` is the reason a page cannot state the file's size. And
     **`llmsNote({ config, url })`**, sentences for `llms.txt`'s paragraph. So
     `tB/symbols.json` and the add-in project are the plug-in's alone, and a site without it
     claims neither, which settles what step 2 left. `check_publish_policy.mjs` takes the
     paths from the plug-ins, as `dispatch` does.
   - **Step 6, the counts, compared identical.** The interface gained **`counts({ pages,
     staticFiles })`**; the engine's own names are `pages`, `staticFiles` and
     `redirectStubs`, and what the reference section holds is `plugins/twinbasic/counts.mjs`.
   - **Step 7, the test projects' table, compared identical.** **`packs.texts`** replaced
     `packs.dest`: each is the text `{{tbdocs:<name>}}` stands for, made of the packed files on
     the main thread (`downloadSizes`), once for each page that holds it, so a lane only looks
     it up. `packageTestRows` is `testProjectRows` in `plugins/twinbasic/downloads.mjs`. In a
     site with no such plug-in the name is unknown and refused, where it gave an empty table.
   - **Step 8, the symbol index's headings, compared identical.** The interface gained
     **`render`**, the URL of a module whose `page(p)` runs on the lane that rendered the page;
     what it returns is the page's `pluginData.<plug-in>` on the main thread. `renderEnvInit`
     imports the modules, from the list in `dispatch`'s payload. The callout labels and the
     `addin` box use the same module (steps 9 and 10).
   - **Step 9, the callout labels, compared identical.** The `render` module gained
     **`calloutLabel(text, page)`**, which gives the tags to draw or an error that stops the
     build, and the interface **`pageData({ pages })`**, what a page's render needs of the other
     pages, stamped as `pluginData` before the chunks go out: the twinBASIC plug-in's is the
     version of the page's package section. With no plug-in to read it, a label is drawn as
     written, in one tag; so the tools that make a parser without the plug-ins
     (`check_code_regions.mjs`) no longer refuse a label, and the build does.
   - **Step 10, the `addin` box, compared identical**, the book's volumes too, by building
     them before and after: `compare_trees.mjs` does not compare volumes, and only the Build
     Info page's chart differed. The `render` module gained **`boxes`**, `{ name: "css-class" }`:
     a box with a title, written `> [!NAME] title`. The typesetter needs no plug-in: it knows a
     box by its shape, a `<div>` of one class that begins with a `<span>` of that class with
     `-title` added, and sets every box alike (`box` in `style.mjs`). `ADMONITION_RE` matches any
     name in capitals and leaves an unknown one as written, rather than being built from the
     names: `check_regex_safety.mjs` could not resolve a built one. The box's stylesheet
     (`.ide-addin` in `admonitions.scss`) is phase 5's, and `pick_a11y_sample.mjs`'s trait phase 6's.
   - **Left by steps 5 to 10:** the Documentation pages still describe `deriveCounts`,
     `deriveDownloads`, `packedDownloads` and `publishPolicyFor` as they were (Builder.md,
     Extending.md, Pipeline-Stages.md, Tools-Toolchain-Tests.md); they go with the commit that
     documents the interface. The B modules are still in `builder/` and `lib/`: moving them
     changes the pages that link to them.
   - **Steps 11 to 16, each compared identical** (owner, 2026-12-29, who chose for each of the
     four in question that the engine or the docs theme keeps the feature and the config turns it
     on, or that the plug-in declares it):
     - **11, page shortcuts:** `markdown.shortcut_scheme` names the scheme of a link by a page's
       `shortcut:` (`tb` here); without it the site has no such links. `markdownSettings(config)`
       in `render.mjs` reads the `markdown:` block for the build, the lanes and the gates.
     - **12, hidden fences:** `markdown.hidden_fences` lists the words (`hidden`, `probe`). A tool
       that renders the docs' pages as the build does passes `markdownSettings` to
       `createMarkdownIt`. A fence with a space before its language is now hidden too.
     - **13, a plug-in's options:** `options` in the interface; `--update-symbol-baseline` and
       `--symbol-gaps` are the twinBASIC plug-in's. The engine's options are parsed alone first,
       and the plug-ins are loaded before the parse only for `--help` or an option the engine
       lacks (`needsPlugins`), so an ordinary build's lanes boot no later. With no `_config.yml`
       under `--src`, there are the engine's options alone.
     - **14, the search's ranking:** a `searchSymbols` task's `symbols` say `primary` themselves;
       which are is `plugins/twinbasic/search.mjs`'s (`searchNames`).
     - **15, the embedded view:** `embedded_view: true` gives the docs theme's pages `?pane=1` and
       `?theme=` (`earlyScript` in `template.mjs`). The address is as it was, so the add-in is too.
     - **16, the IDE's themes:** `highlight.theme_reader` names the module that reads the files of
       `highlight.themes`, `plugins/twinbasic/ide-theme.mjs` here; `highlight-theme.mjs` says what
       it returns, and keeps the classes, the contrast and the stylesheet.
   - **Step 17, the offline archive's names** (owner, 2026-12-29: no alias for the old option):
     `builder/offline-archive-step.mjs`, `lib/offline-archive.mjs`, the `offlineArchive` task and
     `--no-offline-archive`, where each said "help archive". It was meant to change output: the
     Documentation pages that name them, the scheduler diagram, the Build Info chart, and a comment
     in the add-in's source, so its project file too. The docs still call their own archive the help
     archive (`offline_archive.name`), and the pages' anchors are as they were.
     `build-speed/parts.mjs` alone knows the old names, to time an older checkout.
     Step 4 had left `test/addin/help.test.mjs` importing a name it removed, so the help lanes
     did not load; no gate runs them. **A step that removes an export greps `test/addin/` and
     `test/ide/` for it.**
   - **Step 18, the move** (2026-12-29): the B modules of `builder/` and `lib/`, the grammar and the
     themes are in `plugins/twinbasic/`; `lib/package-tests.mjs` is `package-test-projects.mjs`
     there, since `builder/package-tests.mjs` kept its name. The import rules of `biome.jsonc` (no
     `scripts/` but `impexp.mjs`, no thread, no process) cover `plugins/` too. Output changed where
     a page names a path, in the stylesheet's heading and in `tbKMode-verifier.zip`'s own comment.
   - **Step 19, the interface documented:** Extending.md, "Writing a plug-in", whose example was
     built on a fixture as printed; Builder.md's and Pipeline-Stages.md's tables, brought up to
     steps 2 to 18; and `modules/twinDocs/test/plugins.test.mjs`, a gate.
   - **Left:** `nav-tree.js`'s comment and `theme-toggle.js`'s still name the help add-in; they go
     with phase 5, which moves those files.
   - **The spike is done**. Steps 20 to 24
     are what it added, each compared identical:
     - **20, `publish_types:`** in `_config.yml` adds file types to the publish allowlist (owner,
       2026-12-29). The docs name none, and `check_publish_policy.mjs` fails if they do.
     - **21, `pageUrls`**, a hook of the plug-in: it gives pages their URLs, or leaves one out.
     - **22, the parser:** `markdown`, the URL of a module that puts a site's own markdown-it rules on
       it. It is a hook of its own, not part of the `render` module, because the main thread's parser
       takes it too. `markdown.dialect: commonmark` turns off all that only makes a page kramdown's,
       and `markdown.heading_ids: false` the ids headings get.
     - **23, the outputs:** `markdown_copies`, `llms_txt` and `search_enabled`, each `false` to leave
       the output out (`builder/outputs.mjs`). A site with no `_book.yml` has no PDF tree.
     - **24, a plug-in's file in place of the engine's:** `sitemap.xml`, `robots.txt` or `llms.txt`,
       by naming it in `onlineFiles`.
     - **Checked on the page:** the unpatched engine, with these and a plug-in of the page's, gave
       every file of the page's `dist/`, its HTML made by the plug-in's `page` hook from the page's own
       templates, since the template hook is phase 5's. A draft was left out. What was left over was
       the docs theme's: `just-the-docs.js`, `vendor/`, `nav.html`, the stylesheets that fail to
       compile, and the two stylesheets that are in the index and are not written.
   - **How a step is checked**, in this phase and the next ones. For a run of steps that each compare identical, build the before side
     once: `compare_trees.mjs --keep`, its `.compare-trees/before/.compare-out` copied out, then
     `--before-tree <copy>/site` for each step. Before the commit, three runs at the same time:
     `node modules/twinDocs/scripts/drover_one.mjs -- node modules/twinDocs/scripts/compare_trees.mjs` (it compares with `HEAD`; not
     `--wide`, whose `--jobs` it does not take); a build,
     `node modules/twinDocs/scripts/drover_one.mjs -- node modules/twinDocs/builder/tbdocs.mjs --src docs --check-audit-index`; and
     `node modules/twinDocs/scripts/run_gates.mjs --set test --except check_axe_patch_equiv.mjs`, the one test gate
     that reads the built tree. After the build, `check.bat` and that gate (`--only`). Change no
     file of the worktree while they run. From Git Bash the wrappers are `cmd //c '.\check.bat'`.
     - And the link checker's own check, which CI runs on a pull request and no gate does:
       `node modules/twinDocs/scripts/drover_one.mjs -- node modules/twinDocs/scripts/check_links_diff.mjs --case fixture-built
       --case fixture-built-offline --a script --b fused`, a few seconds. Phases 3 and 4 went to
       CI without it, and failed there: the build forbids a site its own `url:`, which the fixture
       did not link to, and it claimed a highlight stylesheet the fixture does not have.
     - A branch's commit can be checked in a second worktree, detached, with a `node_modules`
       junction of its own, while the next step is written in the first. Remove the junction before
       the worktree.
     - **A write to a source file after the build makes the tree stale**, even one that puts the same
       bytes back: `check.bat` and the `help-offline` lane then refuse it. Build again before them.
     - A new file is staged first: `check_engine_boundary.mjs` reads what git tracks.
     - **A step that means to change output** needs no comparison first: a full build, then
       `run_gates.mjs --set all`, one after the other in one background command, some three to four
       minutes. Give the gates no time limit of their own: cut off at 170 s, they reported two failures
       that were none. `--no-book` is enough for a first look at the links.
     - A step that touches `book/typeset/` also compares the PDF volumes of a build before and
       after, which `compare_trees.mjs` leaves out, by each page's decoded content, not by the
       bytes: only the commit on each title page and the last page of volume 4, the build's
       chart, may differ.
     - A step that moves a check also plants a fault and sees the build refuse it.

5. **The docs theme out of the content tree.** `template.mjs`, the nav, the SCSS, the site
   scripts and the fonts become the docs theme, which a site can override or replace. Gate: same
   bytes.

   **What each step decided** (owner, 2026-12-29: the theme's folder is `builder/themes/docs/`,
   inside the engine, and a site whose `_config.yml` names no `theme:` gets a bare page):
   - **A theme is a module of its own kind**, not a plug-in: `theme:` is `docs`, or a module path
     relative to the project root. `builder/theme.mjs` loads it, and its opening comment is the
     reference for every hook.
   - **Step 1, compared identical:** `page`, a module the render lanes import (`html`, `online`,
     `offline`), and `prepare`, which the `buildInit` task calls after `nav`. `templatePhase`,
     `buildInitConfig` and `buildInitFn` are gone; `templatePage` and `buildInit` are left.
   - **Step 2, compared identical:** `files` (`nav.html` online, `nav.js` offline), `offlineAssets`
     (an asset changed for the offline tree, or `null` for one it does not have) and `llmsNote`.
     The offline page's strips and its site-root script moved to the theme's `page.mjs`, and the
     patches of `just-the-docs.js` to its `offline-js.mjs`.
   - **Step 3, compared identical:** `styles` and `assets`. The tasks `scssLight` and `scssDark`
     are now `scssPlan` (main thread) and its fan-out `scssSource:i`, which `scss` joins.
     `highlight.stylesheet` names the highlighting's stylesheet, and a site with no
     `highlight.themes` has none (`highlightCssRel` in `outputs.mjs`). A file of the site's at the
     path of a theme's asset is used instead of it.
   - **Step 4, compared identical:** `themes/bare/`, for a site that names no theme; `search`, by
     which a theme with no search box gets no index unless the site says `search_enabled: true`; and
     `controls`, without which the renderer writes no Copy button and no figure bar. Tried on two
     throwaway sites, one with no theme and one with a theme of its own.
   - **Step 5, the move**, meant to change output: the template, the stylesheets, the scripts, the
     webfonts and the patched just-the-docs are in `builder/themes/docs/`. The compiled stylesheet
     was byte-identical; what differed was the pages, their markdown copies and the search data
     where they name a path, comments in two published scripts, and the static-file count, so
     `page-baseline.json` went down with `--update-page-baseline`. `serve` watches the theme's
     folders too (`themeFolders`); that was not tried in a running `serve.bat`.
   - **Step 6, the site's own style**, meant to change output: `docs/_sass/custom/custom.scss` holds
     what only these pages need (`.ide-addin`, the Toolbox icons, the download cards, the command
     index), and takes the place of just-the-docs' empty `custom/custom.scss`. The stylesheet has
     the same rules in another order. The theme's own rules, which had that name, are in
     `builder/themes/docs/sass/docs/docs.scss`.
   - **Sass looks in the folder of the file that names a partial before any load path**, so a site can
     replace a partial of the theme only where the theme's sources are in another folder.
   - **`nav.mjs` stays in the core:** `llms.txt` and the book read the nav tree.
   - **The last commit's checks** (before a rebase that changed no code): every gate, the link checker's
     own check and the index audit passed, and `compare_trees.mjs` listed only the differences above;
     its offline and PDF lists were not read line by line.

   - **Step 7, the documentation and the gate** (2026-12-29): Extending.md, "Writing a theme", whose
     example was built on a throwaway site as printed; Builder.md, Pipeline-Stages.md and the
     scheduler diagram, brought up to steps 1 to 6; and `modules/twinDocs/test/theme.test.mjs`, a gate. Output
     differed on the edited pages, their diagram and the search data alone. A change to a `.scss` file
     of the theme's, or to the site's `custom.scss`, was seen to rebuild the page under `--serve`.
   - **Step 8, `serve`'s watch** (2026-12-29): an edit saved while a rebuild wrote was lost, since the
     rebuild's own writes under `docs/_serve` overflowed the one recursive watch on `docs/` and Windows
     then gives events with no name. `builder/source-watch.mjs` watches each source folder and no
     output tree; its opening comment says why, and `modules/twinDocs/test/source-watch.test.mjs` is its gate.

   **Left for later:** `search-index.mjs` loads lunr from the docs theme's folder, and a site with
   the docs theme and no search still gets `lunr.min.js`; `check_links.mjs` knows the docs theme's
   `nav.html` by name; and the renderer writes just-the-docs' classes for tables and code whatever
   the theme.
6. **Gates split, the engine's folder sealed. Done.** The engine's gates take the site's config; the
   site lists its own gates; the meta gates are given the list page and the workflows they read.
   The engine gets its own folder and `package.json`, a Biome rule that forbids it to import the
   site or a plug-in, and a small fixture site for its tests. Gate: same bytes, and the same gate
   results.

   **What the owner decided** (2026-12-29):
   - **The engine's folder is `modules/twinDocs`**, beside `modules/PicoLanes`: phase 8 puts the
     submodule at the same path, so the paths change once.
   - **The test runner is `node --test`.** The page keeps Vitest for its own code.
   - **A site states what the gates need of it in `twindocs.site.mjs`**, a JS module at the project
     root: its own gates, the accessibility sample, the sources a build depends on, its tools'
     command-line cases. `_config.yml` stays about the build.

   **What each step decided:**
   - **Step 1, the seal**, which changes no output: `biome.jsonc` forbids `builder/`, `book/typeset/`
     and `lib/` to import `scripts/`, `plugins/`, `eval/`, `wisdom/`, `indexer/`, `test/` or `perf/`.
     The exception for `scripts/impexp.mjs` is `plugins/`'s alone. An import of each kind was
     planted in each folder and refused.
   - **Step 2, the gate list**: `twindocs.site.mjs` holds the site's gates and takes in the engine's
     (`ENGINE_GATES` in `modules/twinDocs/scripts/lib/gates.mjs`), so a site chooses which of them it runs;
     `modules/twinDocs/scripts/lib/site.mjs` loads it. `ENGINE_GATES.scan` is the axe scan alone, since the
     workflow check needs it last. The engine's gates now come before the site's, so Tools.md's
     list of the test set is in another order. Output differs on the pages that name the list.
   - **Step 3, the accessibility sample**: `a11y` in `twindocs.site.mjs` holds the sample, the state
     audits, the page with the whole nav, and the families of the site's own markup (the download
     cards, the add-in box). The page states stay the engine's, since they open the docs theme's
     own markup. The lists the tools read are the ones they read before.
   - **Step 4, five gates and a tool**: `freshness`, `workflows` and `gateLists` in `twindocs.site.mjs`
     hold what `check_tree_fresh.mjs`, `check_ci_workflows.mjs` and `check_gate_lists.mjs` said of
     this site. `check_links_diff.mjs` forbids the website `_config.yml` names (`url:`).
     `check_publish_policy.mjs` asks of every file a plug-in writes, and of a made-up one, what it
     asked of the add-in project alone; that the build writes that project is
     `test/addin-project.test.mjs`'s and the index audit's. `build_speed.mjs part archive` times the
     archive `offline_archive:` names, so not one of a checkout from before that key.
   - **Step 5, the command-line cases**: `cli-cases.mjs` holds the engine's tools' cases,
     `site-cli-cases.mjs`, which `cliCases` names, the site's, and `cli-case-kit.mjs` what both are
     made with. The cases are the same set as before, each compared.
   - **Step 6, the engine's tests**: `modules/twinDocs/test/render.test.mjs` and `modules/twinDocs/test/search.test.mjs` import no
     plug-in and nothing of `eval/`. The twinBASIC plug-in's labels, box and search names have a file
     of their own, `test/twinbasic-plugin.test.mjs`, a new gate, and the engine tests a label and a
     box with a plug-in made up in the test. The replica of the page's query left
     `eval/site_search.mjs` for `modules/twinDocs/scripts/lib/search-query.mjs`: it mirrors the docs theme's script,
     and most of the search test runs on it.

   **Checked after step 6** (2026-12-29): every gate of both sets, the link checker's own check and the
   index audit passed, and `compare_trees.mjs --before` the start of phase 6 listed only the edited
   Documentation pages, their markdown copies, the search data and `book.html`, which holds one of them.

   - **Step 7, the move to `modules/twinDocs`** (2026-12-29), meant to change output: `builder/`, `lib/`,
     `book/`, `perf/` and the engine's `scripts/` and `test/`. `lib/repo-paths.mjs` tells the two roots
     apart: `REPO_ROOT` is the nearest folder above that holds `twindocs.site.mjs`, `ENGINE_ROOT` the
     engine's own. The engine's gates and command-line cases are written from its folder and run from
     the root. `compare_trees.mjs` and `build_speed.mjs` find the engine in an older checkout too
     (`scripts/lib/engine-in.mjs`). `png.mjs` and `webp.mjs` stayed in the site's `scripts/lib/`: the
     screenshots and tbLauncher use them, and the one engine test that did reads committed pictures.
     Notes and pages name `builder/`, `lib/`, `book/` and `perf/` from the engine's folder, and
     everything else, and every command and link, in full.

   - **Step 8, the page count** (2026-12-29): `page_baseline:` in `_config.yml` names the file,
     `docs/_page-baseline.json` here, and a site without the key has no guard. `GUARDED_SRC` is
     gone: a baseline's own `src` says which tree it is of, and a build of another is skipped.
     Output differed on the Documentation pages that name the file.
   - **Step 9, commands and tests** (2026-12-29): a tool's usage text gives the command as it is typed at
     the repository root (`engineRel`), and `check_cli.mjs` marks one that does not. The tests of
     `plugins.mjs`, `theme.mjs` and the renderer read no config of this site's: where they need a site
     it is `test/fixtures/check-src`, the link checker's, which is the engine's fixture site. That
     the plug-ins of `docs/_config.yml` load is `test/twinbasic-plugin.test.mjs`'s.
     `check_code_regions.mjs` still reads this site's config and pages, since that is what it is a gate
     on, but its probes have settings of their own. `perf/pdf-specimen.mjs` draws its own picture.

   - **Step 10, the engine's manifest and lint config** (2026-12-29): `modules/twinDocs/package.json`
     lists what the engine depends on, and the root's names the folder under `workspaces`, so one
     `npm ci` and one lock file serve both. The root lists what the site's own tools import, with
     the range `*` for a package the engine lists too: its version is chosen in one place. No
     version changed. `modules/twinDocs/biome.jsonc` is complete in itself, and nested
     (`"root": false`) in the site's while the engine is a folder here. It also forbids the
     engine's `scripts/` and `test/` to import the site's code. A forbidden import of each kind
     was planted and refused.

   **Left for phase 8:** the engine's `twindocs.site.mjs`, a statement of its own by which its gates run
   over its fixture site; it cannot be there before, since `repo-paths.mjs` takes the nearest one for
   the repository's. Its `biome.jsonc` then loses `"root": false`, and the sites leave the folder out
   of theirs.

   **Where it started** (read 2026-12-29):
   - The ties to remove are the table's row 6 above, and each file's reason is its **A, mixed** row in
     the twinBASIC documentation's `WIP.EngineBoundary.md`.
   - `builder/` and `book/` import each other, and `builder/` imports `lib/`, so the engine's folder
     holds all three, or the parts of `lib/` that are the engine's.
   - One mixed gate at a time, and the move to the engine's folder last.
7. **Port the page. Done.** The page uses the engine from this checkout through a path in a file git
   ignores, as tbLauncher does with `docs.path`. Its templates become its theme, and
   what else is its own becomes its plug-in, or moves to the engine where the docs could use it.
   Gate: its output is identical to its own generator's. Only then does it turn on the outputs it
   did not have.

   **What the owner decided** (2026-12-29): the port and the new outputs are planned apart; the page's
   own generator is deleted, not kept as an oracle; and the engine gains a hook for a site's own
   checks, while decision 14's three (CSP, leak scan, contrast) stay in the page's plug-in until the
   docs want them.

   **What each step decided**, each compared identical for the docs:
   - **Step 1, no time limit on a line of code.** Shiki gives a line up after 500 ms of the clock, and
     the next line starts from the state it had by then. Two builds of one commit differed in one
     `ByVal` of Graphics-Methods, so `compare_trees.mjs` failed with nothing changed.
     `tokenizeTimeLimit: 0` in `highlight.mjs`.
   - **Step 2, `source_folders:`**, for a site that keeps its assets beside its pages. Their files are held to the
     publish allowlist, as `bundle_extra`'s are not, and two files with one path in the site are refused.
   - **Step 3, `check`**, a plug-in's own check of the finished online tree, run with `--check`. It runs
     after the Gantt chart's injection, so it reads the bytes that stay.
   - **Step 4, `serve`** watches those folders, answers a miss with `404.html`, and adds its reload script's
     hash to a page's own content security policy, which refused the script. The page also reloads when
     a restarted server is back: a site restarts the engine when its own code
     changes, since a lane keeps a module it has imported.
   - **Step 5, the documentation and the gate** `modules/twinDocs/test/serve.test.mjs`, meant to change output.
   **The second half** (planned with the owner, 2026-12-29): what the engine lacks for a second site to
   have markdown copies, `llms.txt`, an offline tree and PDFs. Only the engine's steps are here: what the
   page does with them is planned in the page's own repository, and nothing particular to it is written
   in this one (owner). Each step compares identical for the docs, and for the page until the page turns
   the output on.

   - **Step 6, a plug-in's rule in a markdown copy.** Without it, a site's own markup went into the copy as
     its source. A plug-in's `markdown` module may export `copy`, which changes the text outside code,
     before the links are resolved. `llms.txt` needed nothing: a plug-in could already give the file.
   - **Step 7, a site's own CSS in the offline tree.** `url(/...)` is rewritten in every stylesheet the
     site has, not the theme's alone, and the link check reads them in both trees. The `canonical` and
     `hreflang` links, which the check refuses there, are left to the theme's `offline`, as the docs
     theme already takes its own out, so the check stays strict. A `url("...")` with a space in it is
     not rewritten, as before; the link check reports it.
   - **Step 8, the archive of any site**: `offline_archive:` takes a `site_path` in place of a `dest`, and
     the archive is then a file of the online tree, in a build into any folder. The add-in's, which has a
     `dest`, is still written by a build into `docs/_site` alone.
   - **Step 9, several books in one site**: `books:` in `_book.yml`
     ([Book Configuration](docs/Documentation/Book-Configuration.md#several-books)). Each is set as a
     volume is, so the typesetter learned only a volume's language, `mailto:` links and the commonmark
     dialect's inline code. A page with a site's own markup is set from the text `copy` gives, since the
     typesetter's reader takes a closed vocabulary. `site_folder` puts the files into the online tree too;
     `--check-audit-index` leaves them out, since a book may still be setting when it runs. A book has no
     parts: no site needs them.
   - **Step 10, a picture's stand-in in the book.** The typesetter gets no WebP decoder (owner):
     `stand_ins:` names a folder with a PNG for each picture it cannot read.
   - **A page break the author asks for** (owner): `<!-- page-break -->`. A page that has one is rendered a
     second time for the book (`bookPageSource`), since its HTML drops comments. **`compare_trees.mjs` does
     not set the volumes**: a change to `book/typeset/` is checked by setting the docs' book with the engine
     from before it and with the new one, and comparing the pages' pixels. Only the Build Info chart may
     differ.
   - **Text for the website or the book alone** (owner): `<!-- web -->` to `<!-- /web -->`, and
     `<!-- pdf: text -->`. Comments, not a class that a stylesheet hides: hidden text would still be in the
     HTML, so in the search index, the markdown copies and text browsers, and the typesetter reads no CSS.
     `webText` takes them out before the parse, since a comment that begins a line makes raw HTML of it.

   Phase 8 needs none of these.
8. **Extract.** The engine moves to its own repository, MIT with this repository's notice, and
   both sites take it as a submodule pinned at a tag, as they do PicoLanes. Its documentation and
   WIP files go with it.

   **What the owner decided** (2026-12-29):
   - **The repository** is <https://github.com/Sunderland-Ober-Consulting/twinDocs>, public and empty,
     whose clone `LOCAL.md` names. Pushing is the owner's.
   - **The engine's public pages move to it, and docs.twinbasic.com still publishes them** at the same
     URLs, from the submodule. So each has to read correctly in both sites.
   - **A session may tag a release and move this repository's pin** when `compare_trees.mjs` shows
     identical output and every gate passes. A pin that changes the output is the owner's word.

   **What each step decided:**
   - **A trial first**: the engine's folder alone, copied to a scratch repository with a site of its own,
     builds, and passes its gates but three, which wanted what a repository has: `check_gate_lists.mjs`
     and `check_ci_workflows.mjs` the wrappers, a list page and a workflow, and `check_lint.mjs` a root
     config. With `"root": false` and none above it, Biome drops the engine's config and lints
     everything with its defaults.
   - **Step 1, a site of its own**, compared identical: `twindocs.site.mjs`, `docs/`, the three
     wrappers and `.github/workflows/checks.yml` in the engine's folder, none of them read while it is
     a folder here. `REPO_ROOT` was the nearest folder with a `twindocs.site.mjs`, which would now be
     the engine's own; it is the repository that holds the engine as `modules/<name>`, or else the
     engine's folder (`siteRootOf`). Checked by the trial again, with `"root": false` taken out.
   - **Step 2, the favicon**: the docs theme linked `/favicon.png` in a site that has none, a broken
     link in the engine's own. A theme's `prepare` is given the site's files, and it links the one
     that is there. Output differs on the two pages that describe `prepare`.
   - **Step 3, pages from another folder**, compared identical: `pages: true` on an entry of
     `source_folders:`. A page's `srcRel` is its path in the site, so links, the nav and the counts need
     nothing new. Its edit link comes from the entry's own `gh_edit_*` keys, and there is none without a
     `gh_edit_source`, since the site's would lead to a file that is not there. The folder's diagrams are
     rendered too. Two pages with one path or one output file are now refused in any site; the last one
     won before. Tried by moving the nine **A** pages of `docs/Documentation/` to
     `modules/twinDocs/docs/Documentation/`: only their edit links differed.
   - **Step 4, the gates that find pages themselves**: `check_code_regions.mjs`,
     `convert_em_dash_separators.mjs` and `check_dot_fit.mjs` read the source folders with pages too, and
     `check_tree_fresh.mjs` every source folder, through `scripts/lib/source-roots.mjs`. Each found a
     fault planted in such a folder, but `check_code_regions.mjs`, which was only seen to read the page
     there. The dash converter rewrites in place, so once the engine is a
     submodule, what it changes there is a change to the engine's repository.
   - **The rules for a page that both sites publish** (owner, 2026-12-29):
     - It gives paths and commands from the engine's folder, and says so once. The tools run from there
       in both sites, but for `tbdocs.mjs`, which starts in the site's root. A prefix the build fills in
       was not taken: the paths are in code, where the build substitutes nothing.
     - It never links to a page that only this site has. What it needs of `Authoring.md` and
       `Building.md` that is the engine's moves into the engine's pages, and this site's link to it.
     - A section moved out of `Authoring.md` or `Building.md` leaves its heading with one line that links
       to the new place, for links from outside. A section moved out of a Tools page leaves nothing.
   - **Step 5, this site's own tools on a page of their own**: `Tools-Documentation.md` holds what
     `Tools-Build.md`, `Tools-Site-Checks.md` and `Tools-Toolchain-Tests.md` said of them, and those three
     are the engine's alone but for what their sections still mention. Output differs on the pages that
     link there. The map of the tools published a stray `cp2` box, which went with the new layout.

   - **Step 6, what `Authoring.md` and `Building.md` said of the engine**, meant to change output. The owner
     chose two new pages over one, or none (2026-12-29): `Page-Features.md`, for the author of a page, and
     `Running-Builds.md`, for the person who runs a build. The parity fixtures went to
     `Tools-Site-Checks.md`. A stub keeps, after its link, what is this site's alone: its examples, its
     count names, its screenshots. "A figure's buttons" and "Videos" moved too, being the engine's.
     - The help add-in's project file, and what the help archive leaves out, went from `Tools-Build.md` to
       `Tools-Documentation.md`. The engine's pages still name the add-in and the symbol index in places,
       without a link: their tasks are described in `Pipeline-Stages.md` and `Builder.md`.
     - `Building.md` keeps its "Graphviz/DOT diagrams" section, which no page of the engine links to, though
       most of it is the engine's.
     - `gantt.svg` on `BuildInfo.md` is a committed placeholder that the build draws over, so the engine's
       site needs that file and nothing else.
     - In the trial below no link of the engine's pages breaks. The one reported is the home page's, to
       `/Tools`, which the trial itself moves.

   - **Between steps 6 and 7, one command under Drover** (owner, 2026-12-29; [WIP.md](WIP.md#lanes)): each
     is a job of its own, whose file `drover_one.mjs` writes, so the engine's jobs in `jobs/` are
     `gates.job.json` and `axe-parallel-timing.job.json` alone. The project's name in Warden's history is
     the one `jobs/gates.job.json` of the repository says (`projectName` in `lib/drover-one.mjs`), so the
     engine's repository needs that file for `drover_one.mjs` to run at all.
   - **Step 7, the paths**, meant to change output: the engine's pages give paths and commands from the
     engine's folder, and say so in the paragraph above their contents list. `modules/twinDocs/` is left in
     that paragraph, in one sentence on `Tools-Build.md`, and in GitHub URLs, which wait for the engine's
     repository to be pushed.
     - **`tbdocs.mjs` is written `node <engine>/builder/tbdocs.mjs`**, `<engine>` standing for the path
       from the site's root, since it starts there. `tbdocs` on `Tools-Build.md` explains it, and
       `Running-Builds.md` says that the build's own message prints the real path.
     - A path of this site's in a folder whose name the engine has too (`scripts/impexp.mjs`,
       `test/README.md`) is called the twinBASIC documentation's.
     - **Two tools did not run from the engine's folder.** `check_publish_policy.mjs` checked the engine's
       own `docs/` there and passed, and `check_links_diff.mjs` built one tree and read another. Both now
       take the repository's root from `lib/repo-paths.mjs`. A new tool has to run from there too.
     - The search for a task's name on `Extending.md` is `git grep` from the root of the repository, which
       is right wherever the pages are.

   - **Step 8, the public pages** are in `modules/twinDocs/docs/Documentation/`, meant to change output: the
     edit links of the pages that moved, and the sentences that named `docs/Documentation/`. This site takes
     them through two entries of `source_folders:`, one for the pages and one for the engine's
     `docs/assets/`: its two shared diagrams and the placeholder of the chart.
     - **`toolchain-overview.dot` stays here**: only this site's index page shows it, and its boxes link to
       `Authoring` and `Building`.
     - **A page the engine's site alone has is outside that folder**, in `docs/` itself (`Development.md`,
       `Tools.md`), since two pages with one path in a site are refused.
     - `gateLists` in `twindocs.site.mjs` takes a list, `folders`. `eval/nav_hops.mjs` finds the pages
       through `pageSources`. The tools that read only twinBASIC samples, callouts, errors or screenshots
       still read `docs/` alone: the engine's pages have none.
     - The engine's site passes its gates with its accessibility sample widened to the pages
       `pick_a11y_sample.mjs --propose` names.
     - The GitHub links of the pages, and `gh_edit_source`, lead to this repository until the engine's is
       pushed.

   - **Step 9, the notes** are in `modules/twinDocs/`, beside its `README.md`, and change output on the two
     public pages that name them.
     - **`WIP.Build.md` is cut in two.** What only this site has (its gates' rows, the tools that are not
       JavaScript, the symbol index, the Downloads page, the help add-in's project file, its counts) is
       `WIP.SiteBuild.md`, a name of its own so that a comment that cites `WIP.Build.md` means one file.
       "The help archive" went with the engine, whose `offline-archive-step.mjs` it explains.
     - **The engine has a `WIP.md` of its own**, since its comments cite sections of one ("Lanes", "The
       gates, and where their internals are"). While it is a folder here, a rule both files hold is changed
       in both.
     - **A moved note has no link to a file of this site**: it names the file as the twinBASIC
       documentation's.
     - `WIP.EngineBoundary.md` stays, since it classes this repository's files, and goes at the cut. The
       `REVIEW-USECASES-*.md` reports are about this documentation, so they moved to `eval/reviews/`.
     - `eval/build_corpus.mjs` withholds the notes in the engine's folder too: they are the answer key.

   - **Step 10, the jobs**, compared with nothing, since no build reads them: `modules/twinDocs/jobs/` has the
     engine's own `gates.job.json` and `axe-parallel-timing.job.json`, of the project `twinDocs` in Warden's
     history, and `modules/twinDocs/.gitmodules` names PicoLanes. Neither is read while the engine is a folder
     here: the tools take the job files of the repository's root, and git the root's `.gitmodules`.
     - **This repository keeps its two**, whose runs are of its own site and its own project.
     - A site that has the engine as a submodule needs PicoLanes in its own `modules/`, and the engine's stays
       empty there: `lanesRoot` in `scripts/lib/lanes.mjs` looks in the site's repository alone.

   - **Step 11, the history**: `scripts/extract_engine_history.py` of the twinBASIC documentation makes it, in a
     bare clone of its own, and ends by comparing its root with `modules/twinDocs`: they have to be one git
     tree. Its opening comment says what it takes. It needs git-filter-repo, which is not installed here: the
     wheel from PyPI (2.47.0), unpacked in a temporary folder. It takes about half a minute, so it is run
     again rather than kept in step.
     - **The history starts with the PDF book's work in Node** (2026-05-18), six days before the builder's
       first commit. Jekyll built the site then, but `perf/` is the engine's notebook and its README is that
       work's record.
     - **What was twinBASIC's in `builder/` and `lib/`** before phase 4 is left out, and so are the use-case
       reports, so a commit of that time does not build. None would: it has no site.
     - **The theme's `docs.scss` was `docs/_sass/custom/custom.scss`**, a name the site has used again since.
       A merge made after the theme's move has to delete it too: its changes are from its first parent, which
       still had the engine's file.
     - **The engine has its `LICENSE`**, a copy of this repository's, and one old commit message loses a
       `Co-Authored-By` line there (owner, 2026-12-30). It keeps it here.
     - A file split off from one of the site's (`biome.jsonc`, `package.json`, `twindocs.site.mjs`, the
       wrappers, the job files) starts where it was split.

   **Next, in this order:**
   - **To try the engine as a repository of its own**: copy what `git ls-files` lists in
     `modules/twinDocs` to a scratch folder, take `"root": false` out of its `biome.jsonc`, give it a
     `node_modules` junction, clone PicoLanes into its `modules/PicoLanes` at this repository's pin, `git init`
     and commit. Then, there: `node builder/tbdocs.mjs --src docs
     --no-fetch-assets --check-audit-index`, and `node scripts/run_gates.mjs` with `--set test` and with
     `--set check`. Take the junction away on its own before the folder.
   - **Step 12, the cut**, once the owner has pushed the engine's repository. If a commit has touched
     `modules/twinDocs` since the history was made, it is made again first. Then: the engine's repository gets the submodule `modules/PicoLanes`, at the tag this repository
     pins (its `.gitmodules` is there, and says nothing until then), `"root": false` goes, a lock file comes, and `modules/twinDocs` here becomes the
     submodule, with CI checking it out. The GitHub links of the engine's pages and `gh_edit_source` go
     to its repository.

## Open

- **"Workers" in the scheduler** (decision 7). The builder's code, comments, chart and notes say
  "lanes" for the scheduler's threads (`fan-out.mjs`'s lane tasks, `gantt.mjs`, `WIP.Build.md`,
  `WIP.md`'s "the lanes are its only threads"). The rename is a step of its own; before it, check
  whether any built page or chart says "lane", which would make it a commit that changes output.
- **"PicoLanes" in the prose** (decision 6). `WIP.md`'s section is still headed "Lanes", and code
  comments cite it as "WIP.md, Lanes"; the heading's anchor is linked from other notes.
- **`scheduler-dag.dot` is behind the graph**: it draws `buildInfo` as a lane task before `dispatch`,
  where it is a main-thread task after it, and it has none of the book's tasks. Older than this work.
- **`docs/book.html`'s body** is a stale comment from the Jekyll build; the book's assembler
  needs only its frontmatter.
