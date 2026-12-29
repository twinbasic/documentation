---
title: Pipeline Stages
parent: tbdocs Builder
grand_parent: Documentation Development
nav_order: 1
permalink: /Documentation/Development/Pipeline-Stages
---

# Pipeline Stages
{: .no_toc }

Interface reference for `tbdocs`. The first half covers every task in the scheduler's DAG, grouped by the Gantt sections (Seeds / Spine / Render / Write / Check); the search index's tasks, which the chart draws as Index, are under Write. The second half covers every module and its exports.

Paths that start with `builder/`, `lib/`, `book/`, `perf/`, `scripts/` or `test/` are in the build engine's folder, [twinDocs](https://github.com/twinbasic/documentation/tree/main/modules/twinDocs), which a site's repository holds as `modules/twinDocs/`. `docs/` stands for the site's source folder. `plugins/twinbasic/`, `indexer/` and `add-in/` are folders of the twinBASIC documentation's repository, whose plug-in this page describes as well.

For design rationale and a tour, see [tbdocs Builder](Builder). To add a task or markdown-it plugin, see [Extending the Builder](Extending).

* TOC goes here
{:toc}

## Data model

Every task shares three pieces of mutable state: the `pages[]` array, the `staticFiles[]` array, and the `site` object. All three live on one `SharedState` instance owned by the scheduler.

### Page objects (`pages[]`)

The inventory creates one page object per `.md` or `.html` source file with parseable YAML frontmatter: a `discoverRead:i` lane makes it, and `discover` puts it in `pages[]`. The fields below that name `discover` are set there. Later tasks add fields; none removes or renames a field set earlier. Render workers receive structured-clone copies of their chunk, mutate the copies, and return a delta that the render task's `submit()` merges into the master page via `state.pageByDest`.

| Field | Added by | Type | Description |
|---|---|---|---|
| `srcPath` | `discover` | `string` | Absolute filesystem path of the source file. |
| `srcRel` | `discover` | `string` | POSIX-style path relative to `srcRoot`, e.g. `Reference/Core/Dim.md`. For a page from a folder of `source_folders:`, its path under that folder's `dest`: links and the build's messages use it as if the file were there. |
| `folder` | `discover` | `object\|undefined` | Set only on a page from a folder of `source_folders:`: `rel`, its path in the folder, and `edit`, the folder's own `gh_edit_*` keys, from which the docs theme makes the page's edit link. |
| `ext` | `discover` | `string` | Lowercase file extension: `.md` or `.html`. |
| `frontmatter` | `discover` | `object` | Parsed YAML frontmatter. A leading UTF-8 BOM is stripped first (it would otherwise hide the frontmatter and file the page as a static asset). An unquoted value that ends in `#` gets a `discover:` warning naming its file and line, since YAML reads `#` after a space as a comment. Only named keys are read, so an unrecognised key such as a package page's `indexed_from` is inert. |
| `rawContent` | `discover` | `string` | Body text after the frontmatter block. |
| `contentLine` | `discover` | `number` | The 1-based line of the source file on which `rawContent` starts. `validateCountNames` adds it to a line of `rawContent`, so its messages name the line of the file. |
| `permalink` | `discover` | `string` | URL path from `frontmatter.permalink`. `computePermalink` falls back to `/<srcRel>.html`, but `nav`'s `validatePermalinks` aborts the build first: the file tree does not mirror the URL tree. A plug-in's [`pageUrls`](Extending#3-use-the-other-hooks) gives a page another. |
| `destPath` | `discover` | `string` | Filesystem path within the output root, e.g. `Reference/Core/Dim.html`. |
| `layoutDefault` | `discover` | `boolean` | `true` when frontmatter has no explicit `layout:` key. |
| `imageScope` | `discover` | `boolean` | `true` when `srcRel` contains an `Images/` segment. Phase 3 uses this to validate image paths. |
| `navPath` | `nav` | `string` | Slash-joined nav chain: `grand_parent / parent / title`. Set only on pages with a non-empty title. |
| `navLevels` | `nav` | `object` | Positional indices in the sidebar tree. The docs theme's `templatePage` uses this to generate per-page activation CSS, and `withPartialNav` to choose the part of the nav tree an offline page holds. |
| `breadcrumbs` | `nav` | `Page[]` | Ancestor chain from the root to the current page, nearest-first. |
| `children` | `nav` | `Page[]` | Immediate child pages in nav order. |
| `renderedContent` | `render:i` | `string` | HTML body produced by markdown-it. Set on the worker, merged back into the master page via the render delta. |
| `headings` | `render:i` (`headingsOf`) | `object[]\|undefined` | The page's headings, each `{ level, id, text }`, read from `renderedContent` on the worker. Set only on a page the symbol index reads (`isSymbolPage`); `symbolPlace` reads it. |
| `searchIndexMarks` | `render:i` (`searchIndexMarksPlugin`) | `object[]\|undefined` | The [index entries](Page-Features#index-entries-for-the-site-search) on the page's headings, each `{ id, index, index_also }` with the raw attribute values, removed from the heading before the HTML is written. Set only on a page that has any. Read by `deriveSearchEntries` on the same worker; never merged back to main. |
| `seoTitle` | `render:i` (`computeChunkSeo`) | `string` | HTML-stripped, whitespace-collapsed page title for `<title>` and `og:title`. |
| `seoFullTitle` | `render:i` (`computeChunkSeo`) | `string` | `"<seoTitle> \| <siteTitle>"` for non-home pages; equals `seoTitle` on the home page. |
| `seoCanonical` | `render:i` (`computeChunkSeo`) | `string` | Absolute canonical URL. |
| `seoDescription` | `render:i` (`computeChunkSeo`) | `string` | The page's summary (`pageSummary`), its `<meta name="description">`; `""` writes none. |
| `seoIsHome` | `render:i` (`computeChunkSeo`) | `boolean` | `true` when the page's permalink is a known home-page URL. |
| `html` | `render:i` (the theme's `html`, then its `online`) | `string` | Complete HTML document, ready to write to disk. Absent on `layout: book-combined` pages, which `bookAssemble` owns. |
| `offlineHtml` | `render:i` (`deriveOfflinePage`) | `string\|undefined` | Pre-computed offline HTML for the page, with every absolute URL rewritten to a page-relative path. Set after the theme made `html`, when `!skipOffline`. |
| `hasFigure` | `render:i` (`figurePlugin`, in the `figure_open` renderer) | `boolean\|undefined` | `true` when the page contains at least one figure. The docs theme's `templatePage` uses this to write the figure sprite into the page and to conditionally include the `figure.js` script. |
| `offlineMisses` | `render:i` (`deriveOfflinePage`) | `number\|undefined` | Count of URLs that could not be resolved during the per-page offline rewrite. Aggregated by `flushJoin`. |

### Site object (`site`)

Each task's `execute()` or `submit()` stores its output on `state.site`; downstream tasks read it from there.

| Field | Type | Set by | Description |
|---|---|---|---|
| `config` | `object` | `discover` | Parsed `_config.yml`, with CLI overrides (`--baseurl`, `--url`) already applied. |
| `navTree` | `object` | `nav` | Top-level nav hierarchy. |
| `buildInfo` | `object` | `bookPayload` | `{ commit: string, commitDate: string }` from git, in a build that writes the PDF. Both fall back to `"unknown"` outside a git repository. |
| `data` | `object` | `loadData` | `_book.yml` loaded as `{ book: … }`, or `{}` when absent. |
| `bookData` | `object\|null` | `loadData` | Shortcut for `data.book`. After `resolveBookChapters`, each entry holds `_chapters` (`Page[]`) plus `_landing` / `_foreword` if declared. |
| `markdown` | `MarkdownIt` | `markdownInit` | Main-thread markdown-it instance. Used only for site-level SEO; render workers build their own. |
| `linkTablesSerialized` | `object` | `markdownInit` | `{ byPath, byUrl, byRedirect }` of `[key, permalink]` pair arrays for structured-clone transfer to render workers. |
| `seoSiteTitle` | `string` | `markdownInit` (via `computeSiteSeo`) | Rendered site title from `config.title`. |
| `seoLogoUrl` | `string\|null` | `markdownInit` (via `computeSiteSeo`) | Absolute URL of the site logo. |
| `highlightCss` | `string\|null` | `highlighterInit` | Generated `tb-highlight.css` content. Read by `writeAssets` and `bookAssemble`. |

`SharedState` also holds fields outside `site`:

| Field | Type | Set by | Description |
|---|---|---|---|
| `sitePaths` | `Set<string>` | `dispatch` | All site-relative paths reachable in the online tree (pages + statics + redirects + theme assets). Used by the offline rewrite in every render worker, by `scss` and by `writeOffline`. |
| `searchChunks` | `Array<Array<entry>>` | `dispatch` (allocated), `render:i.submit` (filled) | Per-chunk search entries collected from the render workers. Read by `searchEntries`. |
| `searchKeys` | `Array<Array<object>>` | `dispatch` (allocated), `render:i.submit` (filled) | For each entry of `searchChunks`, the keys `settleLabels` compares it by, and its labels (`entryKeys`). Read by `searchEntries`. |
| `searchPacked` | `Array<SharedArrayBuffer>` | `dispatch` (allocated), `render:i.submit` (filled) | Each chunk's entries as its lane packed their text (`packSearchEntries`). Read by `searchData`, and by every lane's `indexAdd:i`, which `indexSlices` sends them to. |
| `checkTrees` | `object\|null` | `dispatch` | Per-tree `{ rels, baseurl }` for each tree being checked, or `null` when `--check` is off. Broadcast to the workers so each lane can build its own tree index. When non-null, the check runs everywhere downstream. |
| `checkChunks` | `Array<object>` | `dispatch` (created empty), `flush:i.submit` (appended) | Per-chunk findings, keyed by tree, in arrival order. Read by `linkJoin`. |
| `checkChunkCount` | `number` | `dispatch` | How many chunks `linkJoin` must see. A short list is an error: the check examined less than the whole site. |
| `checkStubs` | `Array<{destPath, html}>` | `writeAux` | Redirect stubs, which never go through `flush`. `linkJoin` checks them on the main thread as one extra chunk per tree. |

### Static files (`staticFiles[]`)

Also produced by `discover`. Every file that is not a page --- images, fonts, prebuilt CSS/JS, and any `.md`/`.html` file without frontmatter --- becomes a static file object and is copied into the output verbatim. `discover` then runs the [publish allowlist](#publish-policymjs) over the inventory and throws on any file that is not a publishable type, so a frontmatter-less `.md` is never served as raw markdown. `dot.submit()` appends descriptors for regenerated diagrams, and `vendorAssets.submit()` for downloaded images.

| Field | Type | Description |
|---|---|---|
| `srcPath` | `string` | Absolute source path. |
| `srcRel` | `string` | POSIX path relative to `srcRoot`. |
| `destRel` | `string` | Relative path within the output root. |
| `size` | `number` | File size in bytes at discovery time. |

## Scheduler-level concepts

Every task is an entry in the static `TASKS` object in [`tbdocs.mjs`](https://github.com/twinbasic/documentation/blob/main/modules/twinDocs/builder/tbdocs.mjs). [`scheduler.mjs`](https://github.com/twinbasic/documentation/blob/main/modules/twinDocs/builder/scheduler.mjs) and [`sab-scheduler.mjs`](https://github.com/twinbasic/documentation/blob/main/modules/twinDocs/builder/sab-scheduler.mjs) read these definitions at startup (to lay out the SAB) and at runtime (to dispatch task bodies).

### Task definition fields

| Field | Type | Required | Description |
|---|---|---|---|
| `expected` | `string[]` | yes | Names of predecessor tasks. The scheduler builds successor edges from this list. |
| `execute` | `(inputs, ctx, state, scheduler?) → result` | for main tasks | Body. `inputs` is a `{ [predName]: predOutput }` object; `ctx` holds `srcRoot`, `destRoot`, `opts`, `workerCount`; `state` is the `SharedState`. |
| `handler` | `string` | for worker tasks | Name of the handler function in `cpu-worker.mjs`, which must appear in the `HANDLERS` map in `sab-scheduler.mjs`, or in a [plug-in](Extending#writing-a-plug-in)'s lane module. |
| `submit` | `(out, state, scheduler) → void` | yes | Synchronous output router. Runs on the main thread after `execute` (or after the worker message arrives). Merges the delta into `state` and may register dynamic tasks (e.g. `dispatch.submit`). |
| `runOnMain` | `boolean` | no | Task body runs on the main thread. The main loop claims; workers skip. Default `false` for tasks with `handler:`. |
| `on_demand` | `boolean` | no | Seed task that is **not** auto-started. Becomes claimable only when a successor would otherwise be runnable. |
| `unique_per_worker` | `boolean` | no | The "done" state is per-lane. Worker tasks only. |
| `run_when_idle` | `boolean` | no | Worker may run this task speculatively when no other task is claimable. |
| `survives_reset` | `boolean` | no | The per-lane done flags survive an SAB reset between builds in serve mode. |
| `perWorkerDeps` | `string[]` | no | Names of `unique_per_worker` tasks that must have run on the claiming lane. |
| `pinnedTo` / `F_PIN_TO_PRED` | (dynamic) | no | Must run on the same lane that ran the named predecessor. Set via the `pinnedTo` array, not in the task def directly. |
| `priority` | `number` | no | When several tasks are READY, the **highest** value claims first. Default `0`; `dispatch.submit` gives each `flush:i` `priority: 1`, so a pending flush outranks a fresh render. The book's joins, `join<v>:0`, have `4`, and so does `pieceChart:i`, which is ready last, behind `bookChart`: at `3` every lane that came free took a plain piece before it. `bookAssemble` and its other pieces, `bake:i` and `piece:i`, have `3`: the book is the build's longest work. Among tasks of one priority a lane takes the one fanned out first, so `typesetPlan` fans out the plain pieces heaviest first. The help archive's pages, `archiveDeflate:i`, have `3` too, so the lanes deflate them as soon as the pages are written. The search index's `indexVectors:i` have `5`, above the book: each is about a tenth of a second, pinned to its lane, and one left behind a piece held up `searchIndex`. So do `archiveLateDeflate:i`, which `offlineArchive`, `checkReport` and so `bookChart` wait for, and `writePdf` and `checkBook`, which `checkReport` waits for: without `--book-html` each is over at once, but needs a lane to claim it, and behind the pieces it waited seconds. The index's `indexAdd:i` have `2`, and `archiveMidDeflate:i` has `1`: it fills the time the lanes would wait. |
| `consolidate` | `boolean` | no | Combine timings across lanes into one Gantt swimlane (`render:i` / `flush:i`). |
| `ganttSection` | `string` | no | Section header for the Gantt chart row (`Seeds` / `Spine` / `Render` / `Write` / `Index` / `Check`). |

### Handler IDs

`HANDLERS` in `sab-scheduler.mjs` maps each worker handler's name to an integer. The SAB stores the ID per task, and the worker looks it up to dispatch the call:

```js
export const HANDLERS = {
  warmInit: 0, renderEnvInit: 1, flush: 2,
  scssSource: 3, dot: 5,
  render: 7,
  writePdf: 9, checkBook: 10,
  indexAdd: 12, indexVectors: 13, archiveDeflate: 14,
  discoverRead: 15, typesetPiece: 16, bakePictures: 17,
  joinVolume: 18, assembleBook: 19,
};
```

The reverse table (`handlerById`) is built when the worker module loads. The plug-ins' handlers, `packTests` here, get the IDs from `PLUGIN_HANDLER_BASE` up, and each lane is sent them with the build's init.

### Static vs dynamic tasks

`TASKS` lists the **static** tasks, whose presence and edges are known before the build starts. **Dynamic** tasks are allocated at runtime, once a count is known: `render:i` and `flush:i` by `dispatch.submit()`, from the page count, and the pieces of the search index and of the help archive by the `submit()` of the task that plans them, through [`fanOut`](#fan-outmjs). Both kinds share the SAB: `sab-scheduler.mjs:allocDynamicSlots` reserves slots from the same pool, and `wireDynamicEdges` plus `appendDynamicSuccessors` extend the successor edges.

### No task starts a thread

The lanes are the build's only threads. A task whose work can run in parallel splits it into pieces and adds each piece to the graph as a lane task with [`fanOut`](#fan-outmjs). The scheduler then places the pieces on the lanes that are free, and the Gantt chart on [Build Info](BuildInfo) shows each piece on the lane that ran it.

A task therefore never starts a worker thread or a process for its work, and never puts CPU work on Node's thread pool, which is what the functions of `node:zlib` do unless their name ends in `Sync`. File reads and writes may use the pool. The two exceptions are named in `biome.jsonc`: `worker-pool.mjs` and `cpu-worker.mjs` are the lanes, and `build-info.mjs` and `addin-project.mjs` run `git`. [`check_lint.mjs`](Tools-Toolchain-Tests#check-lint) refuses any other import of `worker_threads`, `cluster` or `child_process` in `builder/` or `plugins/`, and any import from `node:zlib` there or in `lib/` other than a `Sync` function, `crc32` or `constants`.

---

## Section 1 --- Seed tasks

The tasks that start the build. `config` has no predecessor and is claimable as soon as the build starts; `highlighterInit` waits for `config`, and `loadData` for `highlighterInit`. `scssPlan` waits for [`discoverList`](#discoverlist-main), as `dot`, `packTests` and `warmInit` do. `buildInfo` and `addinFiles` wait for [`dispatch`](#dispatch-main), and each only starts a `git` process.

### `config` (main)

```js
config.execute({}, ctx) → { config }
```

Takes `<srcRoot>/_config.yml` as `runBuild` parsed it to load the plug-ins, applies the `ctx.opts.baseurl` and `ctx.opts.url` overrides, and returns the object to `discover`. `submit` broadcasts to the lanes the config's `highlight` entry and what each plug-in's `broadcast` returns, such as the `"packageTests"` task data for [`packTests`](#packtests-worker).

### `buildInfo` (main)

Starts `captureBuildInfo()` from `build-info.mjs`, which runs one `git` command (`log -1 --format="%h %cs"`), and keeps the promise in `state.buildInfoPending` without waiting for it. [`bookPayload`](#bookpayload-main) awaits the promise and puts the result in `state.site.buildInfo`, which the book's title page alone states. Both values fall back to `"unknown"` on failure. The task waits for `dispatch`, so that the process starts after the main thread's work for the first render, and no render waits for `git`. A build that writes no PDF (`--serve`, `--no-pdf`, `--dry-run`) starts no process.

The task is on the main thread because a lane that waits for `git` does no other work meanwhile, and on Windows a `git` process takes a few tenths of a second to start.

### `addinFiles` (main)

Starts `listAddinFiles()` from `addin-project.mjs` on the help add-in's folder, which runs one `git ls-files`, and keeps the promise in `state.addinListing` without waiting for it. [`addinProject`](#addinproject-main) awaits it at the end of the build. Waits for `dispatch`, as `buildInfo` does. Does nothing under `--dry-run` or for a config that declares no download.

Neither task's own time says how long `git` took, so each task's `submit` passes its promise to `chartProcess` in `tbdocs.mjs`, which adds a timing to `scheduler.timings` when the promise settles: `git:log` for `buildInfo` and `git:ls-files` for `addinFiles`. The Gantt chart draws each as a bar in the Seeds band, and the build's timing line states each. The timing ends when the main thread receives the answer, which is later than the process's end when the main thread is in the middle of another task.

### `scssPlan` (main)

```js
scssPlan.expected = ["discoverList"]
scssPlan.execute() → { rel, sources, loadPaths } | null
```

Asks the theme for its stylesheet with `themeStyles(state.theme, srcRoot)` from `theme.mjs`: its path in the site, the SCSS sources it is joined from, and the folders their partials are in, the site's own `_sass/` first. `submit` calls [`fanOut`](#fan-outmjs) with one piece for each source, handler `scssSource` and join `scss`. A theme with no styles returns `null` and gets no piece.

### `scssSource:i` (worker, dynamic)

```js
scssSource:i.expected = ["scssPlan"]
scssSource:i → { css } | { failed: true }
```

Handler calls `compileScss({ source, loadPaths })` from `scss.mjs` with its `fanOutPayload`. The docs theme has two sources, one for each palette, so they compile on two lanes at once. A source with a syntax error prints a warning and returns `failed`. The CSS goes to the `scss` task.

### `highlighterInit` (main)

```js
highlighterInit.expected = ["config"]
```

Calls `loadHighlightTheme(config.highlight)` from `highlight-theme.mjs`: has the module `highlight.theme_reader` names read the site's colour themes, derives the palette, returns the generated `tb-highlight.css`. Does **not** initialise Shiki on main; each worker builds its own via `warmInit`.

### `loadData` (main)

```js
loadData.expected = ["highlighterInit"]
```

Calls `loadData(srcRoot)` from `data.mjs`. Writes `state.site.data` and `state.site.bookData`. It runs behind `highlighterInit` to avoid I/O contention.

---

## Section 2 --- Spine tasks

The source tree's inventory and the main-thread tasks fed by it, with `dot` running on a worker beside them. They build the `site` object, derive auxiliary data and prepare the fan-out. `deriveSitemap` and `resolveBookChapters` wait for `dispatch`, in Section 3.

The inventory is three tasks. The main thread lists the tree, two lanes open every file, and the main thread puts the results together.

### `discoverList` (main)

```js
discoverList.expected = ["config"]
discoverList.execute({ config: { config } }, ctx) →
  { pieces, statics, pairs }
```

Calls `listSources(srcRoot, config.exclude ?? [])` then `listSourceFolders` for the folders that `source_folders:` names, and then `cutPieces(listing, count, extra, pageFiles)`, all from `discover.mjs`. `extra` is the `bundle_extra` files and the static files of those folders, and `pageFiles` the `.md` and `.html` files of the folders with `pages: true`. `count` is `discoverPieces(workerCount)`: four on a machine with eight or more logical CPUs, two below that, one on a machine with one lane. Each piece is `{ pageRels, pageFiles, statSrcs, pairs }`: every `count`-th `.md` or `.html` file, static file and picture pair, so that each piece has its share of every folder. The `extra` files are among the static files, and a light picture is paired with its dark one wherever the two are. `statics` and `pairs` are what `discover` needs to put the results in order.

`submit()` calls `fanOut` with the pieces as payloads, handler `discoverRead`, join `discover` and the highest priority of any lane task.

The lane tasks that would otherwise be claimable before the pieces exist list `discoverList` in their `expected`: `dot`, `packTests` and `warmInit`. `scssPlan` lists it too, so that the `scssSource:i` pieces come after it. The first lanes to start therefore find the pieces and nothing else.

### `discoverRead:i` (worker)

```js
discoverRead:i.expected = ["discoverList"]
discoverRead:i → { pages, plain, warnings, sizes, pairSizes, text }
```

Handler in `cpu-worker.mjs`: calls `readPiece(srcRoot, piece)` from `discover-read.mjs` with its `fanOutPayload`. It reads each page file and parses its frontmatter into a [page object](#page-objects-pages), sizes each static file, and reads each picture pair's width and height from the two PNG headers. A `.md` or `.html` file with no frontmatter goes to `plain`, with its size: it is a static file. The warnings about unquoted frontmatter values that end in `#` go to `warnings`, which the main thread prints. Frontmatter that does not parse throws, naming the file, and fails the build.

The handler then packs the text of its pages with `packPageText`, and returns it as `text`: one `SharedArrayBuffer` of UTF-8, and each page's offset and length in it. The render lanes read a page's text from there, so the render chunks' payloads hold none.

Every call is synchronous. A lane has nothing else to do while it reads, and two lanes reading at once is what makes the inventory parallel.

This is the one handler a lane runs after the first stage of its boot alone; see [`cpu-worker.mjs`](#cpu-workermjs).

### `discover` (main)

```js
discover.expected = ["config", "discoverList", "discoverRead:0", ...]   // the pieces, added by fanOut
discover.execute(inputs, ctx) →
  { pages, staticFiles, config, pictureSizes, pageText }
```

Calls `assemble(srcRoot, plan, results)` from `discover.mjs` with `discoverList`'s plan and each piece's result; a piece that is missing throws. `assemble` sorts the pages by file name and then by path, the static files by path, and puts the `bundle_extra` and `source_folders` files after them. The task **throws** if two static files have the same path in the site, or two pages the same `srcRel` or the same output file. It then runs `unpublishableSourceFiles` from `publish-policy.mjs` over the static files and **throws** if anything is not a publishable type, before any write, and throws for a light picture with no dark one. `pageText` holds each piece's text buffer and, for each page's `srcRel`, the piece, offset and length of its text. `submit()` broadcasts each buffer to the lanes as the task data `"pageText:<piece>"`, keeps the places as `state.pageTextAt` for `dispatch`, writes the other four fields to `SharedState` and populates `state.pageByDest`.

### `vendorAssets` (main)

```js
vendorAssets.expected = ["discover"]
vendorAssets.execute() → { videos, images, files, fetched, failed }
```

Calls `vendorAssets(srcRoot, pages, { baseurl, allowFetch })` from `vendor-assets.mjs`. Scans the discovered markdown for YouTube video markers and GitHub user-attachment URLs, downloads anything not already committed into `docs/assets/thumbnails/` or `docs/assets/attachments/`, and passes the new files to the static-file copy pass. A file already present is never re-fetched. `submit()` puts the two lookup maps on `state.site` (`dispatch` passes them to the render workers), appends new descriptors to `state.staticFiles`, and sets exit code 1 (`EXIT_FOUND`) if any fetch failed.

`markdownInit` and `writeAssets` depend on this task: the render plugins need the maps to rewrite a marker into a local poster frame, and the copy pass needs the files.

> [!IMPORTANT]
> **CI never downloads.** `allowFetch` is `opts.fetchAssets ?? !process.env.CI`, and in offline mode a referenced-but-uncommitted asset **throws**. Otherwise an author who forgot to commit an image would get a green build while the published site still hotlinked a third party. A fetch *failure* on a development box only warns, keeps building and sets the exit code.

### `nav` (main)

```js
nav.expected = ["discover"]
nav.execute() → {}
```

Calls `computeNav(state.pages, state.site.config)` from `nav.mjs` and puts the tree on `state.site.navTree`. The nav-integrity check runs inside `computeNav` and throws on orphan or ambiguous `parent:` declarations. The tree is the builder's, not the theme's: `llms.txt` and the book read it too.

### `dot` (worker)

```js
dot.expected = ["discoverList"]
```

Handler calls `regenerateDot(srcRoot, folders)`, where `folders` is the `source_folders:` entries with `pages: true`, from the task data `"pageFolders"`. It finds `*.dot` files at any depth under `<srcRoot>` and those folders (skipping underscore-prefixed directories, which hold build output), compares mtimes against the `.svg` siblings, calls `Graphviz.load()` once, installs Inter's width table via `applyInterMetrics()`, then runs `gv.dot(src)` per stale source. Returns `dotStats` (`processed`, `regenerated`, `failed`, `setupSkipped?`, `svgFiles[]`); `submit()` appends the new SVG descriptors to `state.staticFiles`. Rendering takes under a millisecond per diagram after a one-time `Graphviz.load()` of about 50 ms.

### `buildInit` (main)

```js
buildInit.expected = ["nav"]
buildInit.execute() → { themeData }
```

Calls the theme's `prepare({ site: state.site, staticFiles: state.staticFiles })`, which makes once what every page's HTML has in common. The docs theme's (`buildInit` in its `template.mjs`) renders the SVG sprites, the header, the search footer, the link to `favicon.png` when the site has one, the analytics snippet and the sidebar with the whole nav tree. `dispatch` puts `themeData` in the shared payload. It is `{}` for a theme with no `prepare`.

### `markdownInit` (main)

```js
markdownInit.expected = ["discover", "vendorAssets", "deriveRedirects"]
```

Builds the link tables (`buildLinkTables(state.pages)`) and derives the `{{tbdocs:<name>}}` counts registry (`deriveCounts(state, { redirectStubs, plugins })` from `counts.mjs`), throwing if a page names a count that does not exist. The redirect-stub count is why `deriveRedirects` is a predecessor.

It also checks the downloads that `{{tbdocs:size:<site path>}}` and `{{tbdocs:packageTestRows}}` state (`deriveDownloads`, then `checkPlaceholders`, which throws on a path the build does not publish or cannot size). A static file's size is known here. The contributed packages' test projects and published tools are not packed yet: [`packTests`](#packtests-worker) packs them on a lane, and this task does not wait for it. It takes their paths from the twinBASIC plug-in (`packs.rels`, a listing of their folders), accepts a placeholder that names one, and records each page that states such a size or lists the test projects as a **late page**, in `state.site.latePages`. Only the sizes the pages ask for travel to the workers, as `state.site.downloads`; [`downloadSizes`](#downloadsizes-main) adds the packed files' sizes for the late pages.

It then instantiates the shared markdown-it (`createMarkdownIt({ highlighter: null, linkTables, baseurl, staticFiles, vendoredVideos, vendoredImages, counts, ...markdownSettings(config), controls })`, where `controls` is the theme's), puts the plug-ins' own rules on it (`useMarkdownModules`), serializes the link tables (`serializeLinkTables(linkTables)`) for the workers, and computes site-level SEO (`computeSiteSeo(state.site.config, state.site.markdown)`). It writes `counts`, `markdown`, `linkTablesSerialized`, `seoSiteTitle` and `seoLogoUrl` to `state.site`. Per-page SEO is **not** computed here; each render worker does it via `computeChunkSeo`.

### `deriveRedirects` (main)

```js
deriveRedirects.expected = ["discover"]
deriveRedirects.execute() → { stubs }
```

A pure derivation via `deriveRedirectStubs(state.pages, state.site)` from `redirects.mjs`. The output feeds `markdownInit` (the stub count), `dispatch` (added to `sitePaths`) and `writeAux`.

### `deriveSitemap` (main, deferred)

```js
deriveSitemap.expected = ["dispatch"]
deriveSitemap.execute() → { urls }
```

`deriveSitemapUrls(state.pages, state.site)` from `sitemap.mjs`. It waits for `dispatch` so that it runs while the main thread would otherwise idle waiting for render workers.

### `resolveBookChapters` (main)

```js
resolveBookChapters.expected = ["deriveSitemap"]
```

Calls `resolveBookChapters(state.site.bookData, state.pages)` from `book.mjs`, which sets `bookData._chapters` to `Page[]` references. These must be the same `Page` objects `bookPayload` sees after the render fan-out fills in `renderedContent`: it packs each reference as the page's index in `state.pages`, and the worker resolves the index back to the same object.

---

## Section 3 --- Render fan-out

`dispatch`, the fan-out point, and the N render tasks it starts, with their barrier, the per-worker init they need, and the two tasks that prepare the destination trees. The chart draws `warmInit` and `renderEnvInit` in the worker rows as start-up bars, not in a section; they are described here. The N flush tasks and their barrier are in Section 4.

### `packTests` (worker)

```js
packTests.expected = ["config", "discoverList"]
packTests → { packed, ms } | { failed, error } | {}
```

Packs each contributed package's test project, and zips each published tool, in memory (`packAllPackageTests` in the twinBASIC plug-in's `package-tests.mjs`), from the `"packageTests"` task data that `config` broadcast. The lane imports `package-tests.mjs` when it runs the task, so the other lanes do not load it. The bytes return to the main thread, where `downloadSizes` reads their sizes and `packageTests` writes them into the online tree. A config without `package_tests` packs nothing, and a failure returns as `{ failed, error }`.

No page waits for this task except the late pages. It therefore runs at any time from the start of the build to the render of those pages, on whichever lane is free.

### `downloadSizes` (main)

```js
downloadSizes.expected = ["markdownInit", "packTests"]
```

Adds the packed files' sizes to `state.site.downloads` (`packedDownloads` in `counts.mjs`): the size of each packed file a page names, and the texts the plug-in makes of them (`packs.texts`), here the rows of the test projects' table. It throws when `packTests` failed. `submit` broadcasts the result to the lanes as the `"downloads"` task data, before the task is marked done. The render chunks that hold a late page wait for this task; see [`dispatch`](#dispatch-main).

### `dispatch` (main)

```js
dispatch.expected = [
  "nav", "buildInit", "dot",
  "deriveRedirects", "markdownInit", "loadData",
]
dispatch.execute() → { chunks, sharedSAB, lateChunks }
```

`execute`:

1. Slices `state.pages` into `workerCount × SLICES_PER_WORKER` chunks (one chunk per worker at most, for small page counts).
2. Computes the `sitePaths` set via `buildSitePathsSync` from `offline-rewrite.mjs`, using the theme's asset list (`themeAssets` in `theme.mjs`, kept as `state.themeAssets` for `writeAssets`) rather than reading `_site/assets/`. The assets the theme leaves out of the offline tree join `offline_exclude` first. The set also holds the paths of the theme's and the highlighting's stylesheets, and of the files the theme adds to the offline tree. The online tree's own set also holds the files the plug-ins say they write (`onlineFiles`), such as the help add-in's project file, which [`addinProject`](#addinproject-main) writes only after the render.
3. Derives each output tree's inventory with `deriveTreeRels` and runs `unpublishableTreePaths` from `publish-policy.mjs` over it, **throwing** on anything that is not a publishable type. This sweep sees what `discover`'s cannot: redirect stubs, the theme's assets and files, and the generated `sitemap.xml` and `search-data.json`. The inventory is shared with `checkTrees` below.
4. Builds the shared payload and packs it into one SAB via `packShared` from `sab-broadcast.mjs`: config, site-level SEO, the nav tree, the URL of the theme's page module (`themePage`) with its `controls` and `themeData`, serialized link tables, static-file relative-path set, baseurl, site-paths array, offline-exclude patterns, skip-offline flag, the inlined `svgContents`, the `vendoredVideos` / `vendoredImages` maps from `vendorAssets`, and `checkTrees` (per-tree `rels` + `baseurl`, or absent when `--check` is off).

`lateChunks` holds the index of each chunk that contains a late page (see [`markdownInit`](#markdowninit-main)). The chunks are cut as for any other page, so a late page stays in the chunk its position gives it.

`submit` allocates 2N dynamic SAB slots and writes their handler IDs. It wires `render:i → [renderJoin, flush:i]` and `flush:i → [flushJoin]`, sets the per-worker dependency `render:i → renderEnvInit`, and pins each `flush:i` to its `render:i`. Unless `downloadSizes` is done already, it also makes each `render:i` of `lateChunks` a successor of `downloadSizes`, with a dependency count of one, so that the chunk becomes claimable when the packed files' sizes are known. Both tasks run on the main thread, so `downloadSizes` cannot finish between the check of its status and the new edge. It packs the per-chunk page data into a payload SAB: for each chunk `{ pages, texts }`, the pages without their `rawContent` and, for each, the piece, offset and length of its text in the buffers `discover` broadcast (`state.pageTextAt`). A page with no place there keeps its `rawContent` in the payload. It registers the `render:i` / `flush:i` task definitions on the scheduler (so `submit()` callbacks resolve), broadcasts the two SABs to every worker via `pool.broadcastDynamicData`, and activates the `render:i` slots.

### `prepDest` (main, deferred)

```js
prepDest.expected = ["dispatch"]
```

Cleans and recreates the trees the run writes: `<destRoot>`, and `<destRoot>-offline` and `<destRoot>-pdf` when their passes run. A build removes a sibling whose pass it skips (`--no-offline`, `--no-pdf`, or `also_build_offline` / `also_build_pdf` set to `false`) and does not recreate it, so no tree from an earlier build survives beside the new one and none is left empty. Serve mode skips both passes and owns `<destRoot>` alone, so it removes nothing beside it. `destinationTrees` in `write.mjs` makes that decision from the same `skipsOffline` and `skipsPdf` every other task asks. It runs after `dispatch` so the wipe does not contend with `discover`'s reads on small machines.

### `prepPageDirs` (main)

```js
prepPageDirs.expected = ["prepDest"]
```

Pre-creates every page output directory (online + offline), so `flush:i` can call `writeFile` without `mkdir`.

### `warmInit` (worker, `on_demand` + `unique_per_worker` + `run_when_idle` + `survives_reset`)

```js
warmInit.expected = ["discoverList"]
```

Per-lane Shiki bootstrap (`initHighlighter()` from `highlight.mjs`). A lane does not start it before the source tree is listed, so that an idle lane takes a `discoverRead:i` first. The flags:

- `unique_per_worker`: every lane that runs a render task needs its own warmup.
- `on_demand`: keeps it off the auto-start list.
- `run_when_idle`: workers may run it speculatively during the main spine.
- `survives_reset`: keeps the per-lane done flag across serve-mode rebuilds, since the worker's module-scope Shiki state survives although the SAB is fresh.

### `renderEnvInit` (worker, `on_demand` + `unique_per_worker`)

```js
renderEnvInit.expected = ["dispatch"]
renderEnvInit.perWorkerDeps = ["warmInit"]
```

Per-lane render environment setup. Handler:

1. Waits for `_sharedSAB` to be set by the `dynamicData` message (`dispatch` broadcasts it before activating any `render:i`).
2. Unpacks the shared payload via `unpackShared(_sharedSAB)`.
3. Awaits `initHighlighter()`.
4. Rebuilds the link-table `Map`s from the serialized pair arrays, and the `svgContents`, `vendoredVideos` and `vendoredImages` `Map`s from their serialized objects.
5. Builds the worker's own markdown-it via `createMarkdownIt({...})`, passing those maps in, and puts the plug-ins' own rules on it (`useMarkdownModules`). They let `figurePlugin`, `videoLinkPlugin` and `remoteImagePlugin` resolve a reference without touching the filesystem.
6. Imports the theme's page module (`loadThemePage` in `theme.mjs`), and builds the offline base state (site-paths set, normalised baseurl) when `!skipOffline`.
7. When `checkTrees` is set, imports `check.mjs` dynamically (`htmlparser2` costs ~23 ms, which a build without `--check` should not pay on every lane) and builds this lane's per-tree check environment (`root`, `tree`, `basePath`, and a `treeIndexFor` index per tree) into `_checkEnv`.
8. Stores the result in the worker's module-scope `_renderEnv`.

### `render:i` (worker, dynamic)

Handler (`render` in `cpu-worker.mjs`):

1. Reads the chunk JSON from `_payloadSAB` using `payloadOffset[taskIdx]` / `payloadLength[taskIdx]`, and gives each page its `rawContent` with `pageText`, from the `"pageText:<piece>"` task data its place names. When the chunk holds a late page, it waits for the `"downloads"` task data from `downloadSizes` and gives it to the lane's markdown-it, which then has the packed files' sizes.
2. `await renderPhase(chunk, env.site)` --- markdown-it body render.
3. `computeChunkSeo(chunk, env.site.seoSiteTitle, env.site.config, env.site.markdown)` --- per-page SEO fields.
4. `env.theme.html(page, env.site, env.themeData)` for each page but a `layout: book-combined` one --- the theme's document around the rendered content.
5. When `env.offlineBase` is set: for each writable page, the theme's `offline(html, page, site, { root })`, then `deriveOfflinePage`. The docs theme's cuts the page's nav down to its part of the tree (`withPartialNav`), removes the SEO block and the font preloads, and adds the way to the tree's root. Then, for each writable page, the theme's `online(html, page, site)`: the docs theme's cuts the online page's nav down to its part, with the "Contents" link and `nav-tree.js` after it (`withOnlineNav`). A theme without one of these two functions leaves that tree's page as `html` made it.
6. Store `{ destPath, html, offlineHtml, offlineMisses, markdown }` on the worker's `_pendingFlush` FIFO for the matching `flush:i`, `markdown` being the page's markdown copy and its path.
7. `deriveSearchEntries(chunk, env.site)` --- per-section search entries, with any [index entries](Page-Features#index-entries-for-the-site-search) the page's frontmatter or headings name. Remove `sourcePage` and the chunk-local `i` before returning (main assigns global indices).
8. For the tasks that follow the last chunk, which every lane waits for, the part of their work that one page or one entry decides:
   - each plug-in's `page(p)`, from its `render` module. The twinBASIC plug-in's returns `headingsOf(p.renderedContent)` for each page the symbol index reads (`isSymbolPage` in `symbols.mjs`), for `symbolPlace`.
   - `entryKeys(e)` for each entry --- the keys `settleLabels` compares it by, and its labels --- for `searchEntries`. The entries themselves hold no `labels`.
   - `packSearchEntries(searchEntries)` --- the chunk's entries in one `SharedArrayBuffer`, each as the head and the tail of its text in `search-data.json`. `searchData` copies them into the file, and the lanes that build the search index read their entries from them.

Returns `{ pages, searchEntries, searchKeys, searchPacked }`. The `submit()` callback (registered by `dispatch.submit`) merges `renderedContent` / `offlineMisses` / `pluginData` into the master `Page` objects via `state.pageByDest`, and writes the other three into `state.searchChunks[i]`, `state.searchKeys[i]` and `state.searchPacked[i]`.

### `renderJoin` (main, `on_demand`)

```js
renderJoin.expected = []                       // in the static TASKS table…
// …replaced by dispatch.submit via registerBarrier():
renderJoin.expected = ["render:0", …, "render:N-1"]   // and depCount set to N
renderJoin.execute() → {}
```

Barrier over every `render:i`. Unblocks `symbolPlace`, `searchEntries` and `bookPayload`.

> [!IMPORTANT]
> **A dependency count of zero does not mean the submits have run**, so the `expected`
> list is required. A worker posts its result and *then* decrements its successors'
> counts in shared memory, so the count can reach zero while results are still queued
> and the `submit()` calls that merge them into `state.pages` have not run.
> `registerBarrier` (`tbdocs.mjs`) therefore rewrites this task's `expected` with every
> chunk name before the fan-out starts: `_assembleInputs` releases a task back to READY
> if any `expected` name has no result yet, and that list is the only thing the
> scheduler checks.
>
> Without it, `renderJoin` silently dropped ~6 pages from `search-data.json` on about
> one build in three. Its `execute()` now asserts that every page has `renderedContent`.
> **A dynamic barrier must list every chunk task in `expected`, even when its own
> `execute()` ignores the inputs.** See
> [PLAN-sab-pull-scheduler.md](https://github.com/twinbasic/documentation/blob/main/modules/twinDocs/builder/PLAN-sab-pull-scheduler.md).

---

## Section 4 --- Write and post-write

The tasks that write the output. `scss` joins the compiled sources of the stylesheet after `prepDest`; each `flush:i` writes its chunk's pages after its `render:i` and `prepPageDirs`; the rest are produced by the main-thread writers, which run one at a time in the order `TASKS` declares them, and by worker tasks: `bookAssemble`, `writePdf` with `--book-html`, and the pieces of the search index and of the help archive, which their main-thread tasks add to the graph. All but `writeAssets` wait behind `renderJoin` or `flushJoin`.

### `scss` (main)

```js
scss.expected = ["scssPlan", "prepDest", "scssSource:0", ...]   // the pieces, added by fanOut
```

Joins the compiled sources in order and writes the stylesheet at the path the theme gives, `assets/css/just-the-docs-combined.css` for the docs theme, to both `_site/` and `_site-offline/` (the offline copy gets the page-relative URL rewrite via `deriveOfflineCss`). It waits for `prepDest` so the destination directories exist. A theme with no styles gets no stylesheet, and when a source failed the build writes none and exits 1.

### `flush:i` (worker, dynamic, `pin_to_predecessor`)

```js
flush:i.expected = ["render:i"]    // depCount: 2 — render:i + prepPageDirs
flush:i.pinnedTo = render:i        // F_PIN_TO_PRED
```

Handler (`flush` in `cpu-worker.mjs`): pops the next batch from `_pendingFlush` and writes each page's `.html` to `<destRoot>/p.destPath` and (when `offlineHtml !== undefined`) `<destRoot>-offline/p.destPath`. Concurrency is bounded at 64. The pinning guarantees the FIFO drain happens on the right lane.

When `--check` is on, the **link and integrity check runs here**, after the writes: `runChunkCheck(items)` checks this chunk's final HTML for every tree it was written to, and the result is returned with the write stats as `{ written, offlineWritten, offlineMisses, check }`. `submit` appends `check` to `state.checkChunks` with an unindexed `push`, so the array holds chunks in arrival order.

This differs from `render:i.submit`'s indexed `state.searchChunks[i]` write, and the two are not interchangeable. Findings are merged per tree, so nothing downstream indexes by lane. The append also gives `checkChunks.length` its meaning: [`linkJoin`](#linkjoin-main) asserts completeness by comparing it with `checkChunkCount`, which a pre-allocated array would defeat.

The check runs here because both trees' final strings are already in worker memory; a standalone pass would write ~270 MB out only to read it back and re-parse it. The check cannot abort the build, so a chunk that throws returns `{ error }` and [`checkReport`](#checkreport-main-terminal) decides what to do with it.

### `flushJoin` (main, `on_demand`)

```js
flushJoin.expected = []    // populated by dispatch.submit with ["flush:0", ..., "flush:N-1"]
flushJoin.execute(inputs) → { written, offlineWritten, offlineMisses }
```

Aggregates per-chunk write stats. Unblocks `writeAux`, `archivePlan`, `bookPayload` and `linkJoin`.

### `writeAssets` (main)

```js
writeAssets.expected = ["dot", "vendorAssets", "prepPageDirs", "highlighterInit"]
```

Calls `writePhase(state.pages, state.staticFiles, { destRoot, dryRun, themeAssets, generatedAssets, baseurl, skipPages: true })` from `write.mjs`. Copies the theme's assets and the project's static files, and writes the generated CSS (`state.site.highlightCss`, at the path `highlight.stylesheet` gives: `tb-highlight.css` here). **Does not** write page HTML; the `flush:i` tasks do. The CSS baseurl rewrite (`url("/path")` → `url("<baseurl>/path")`) applies to copied files and generated assets.

### From the last chunk to the search index: `packageApi`, `symbolPlace`, `searchEntries`
{: #symbolplace-main }

```js
packageApi.expected    = ["dispatch"]                      // main
symbolPlace.expected   = ["renderJoin", "packageApi"]      // main
searchEntries.expected = ["renderJoin", "symbolPlace"]     // main
```

When the last render chunk ends, every lane waits until `indexSlices` gives it a slice of the search index, and `indexSlices` waits for `symbolPlace` and `searchEntries`. The three run one after another on the main thread, so they do only the work that needs every page. The render lanes do the part that one page or one entry decides, as [`render:i`](#renderi-worker-dynamic) lists. A task that only writes a file comes after them: `symbolIndex` and `searchData`. The three are declared before every other task that can be ready at that moment (the first two are the twinBASIC plug-in's, placed by `declaredBefore`), because the main thread takes the first ready task in declaration order.

- **`packageApi`** reads and parses `plugins/twinbasic/package-api.json`, the package half of the symbol index, while the lanes render. The build fails, naming `node indexer/twin-index.mjs derive`, if the file is missing.
- **`symbolPlace`** makes the symbol index in memory: `symbolPages(state.pages)`, then `deriveSymbolIndex({ pages, api })` from `symbols.mjs`. It depends on `renderJoin` because an entry's anchor is the id the render gave its heading; each page's headings came back with its render chunk. Returns `{ pages, api, result, symbols }`, `symbols` being what `searchNames` in the plug-in's `search.mjs` makes of the index for the search.
- **`searchEntries`** makes the final search entries: `consolidateSearchEntries(state.searchChunks, symbols, state.searchKeys)` from `search.mjs`. It flattens the per-chunk entry arrays, checks that no index term is the main entry (`index`) of two entries (`checkIndexTerms`, which throws naming them), drops the term entries a main term answers and gives each remaining label to its entry (`settleLabels`), renumbers the global `i` index, and joins the symbols onto the matching entries by URL (`joinSymbolsToEntries`, adding the `names` / `qualified` / `primary` fields --- see `WIP.Search.md`'s "Design" §2). Returns `{ entries, places }`: `places[n]` is entry n's chunk and its place in that chunk, by which `searchData` and `indexSlices` find the entry's packed text.

### `searchData` (main)

```js
searchData.expected = ["searchEntries", "prepDest"]
```

Writes `assets/js/search-data.json` with `writeSearchData` from `search.mjs`. The file's bytes are assembled, not serialised again (`searchDataBytes`): each entry's head and tail are copied from the buffer its render lane packed (`state.searchPacked`), and the main thread writes only the entry's number and the fields it got since. Returns `{ entries, json, docs }`: `json` is the file's bytes, which the link check reads, and `docs` is the entries as the file holds them (`searchDocs`), which `searchIndex` writes into `search-index.json`. The task runs while the lanes add their slices.

### The search index: `indexSlices` to `searchIndex`
{: #searchindex-worker }

```js
indexSlices.expected    = ["searchEntries"]                                // main
indexAdd:i.expected     = ["indexSlices"]                                  // worker, dynamic
indexMerge.expected     = ["indexSlices", "indexAdd:0", ...]               // main
indexTerms.expected     = ["indexMerge"]                                   // main
indexVectors:i.expected = ["indexSlices", "indexMerge", "indexAdd:i"]      // worker, dynamic, pinned to indexAdd:i
searchIndex.expected    = ["indexSlices", "indexMerge", "indexTerms", "searchData", "indexVectors:0", ...]   // main
```

These tasks build the lunr index of the search entries, and write it. The functions are in `search-index.mjs`. lunr cannot merge two indexes, but most of a build is independent for each entry, so the index is built in slices, each a run of consecutive entries:

1. **`indexSlices`** cuts the entries into slices of about equal text (`planIndexSegments`): two for each lane, and at most one for every 500 entries, so a small tree is one slice. The entries do not travel with the slices. Each render lane packed its chunk's entries into a `SharedArrayBuffer`, and `submit` broadcasts all of them, with the stem twins (`stemTwins`), as the task data `"indexEntries"`. A slice's payload then says where its entries are among the chunks, the number of its first entry, which entries of those runs were dropped, and the fields an entry got after its page was rendered. `submit` adds an `indexAdd:i` and an `indexVectors:i` for each slice with [`fanOut`](#fan-outmjs).
2. **`indexAdd:i`** reads its slice's entries from the chunks' buffers (`sliceDocs`, `readSearchEntries`), adds them to a `lunr.Builder` that stays on its lane (`addSlice`), and returns the slice's terms, postings and field lengths.
3. **`indexMerge`** merges the postings (`mergeSlices`). It numbers each term as one build would, and works out each term's document count and each field's average length over all the entries. It broadcasts those totals to the lanes as the task data `"indexTotals"` (`packTotals`).
4. **`indexTerms`** writes the JSON of the inverted index (`invertedIndexJson`) on the main thread, while the lanes make the vectors.
5. **`indexVectors:i`** makes its slice's field vectors with the totals (`sliceVectors`). It is pinned to the lane that ran `indexAdd:i`, which holds the slice's builder. Of priority 5, it is taken before a piece of the book that is ready on that lane.
6. **`searchIndex`** joins the JSON (`assembleIndexJson`) and writes the files (`writeSearchIndex`), with the entries `searchData` returned as `docs`. Returns `{ entries, slices, bytes }`.

The result is byte for byte what `lunr()` makes on one thread, for any number of slices, which [`test/search-index.test.mjs`](Tools-Toolchain-Tests#search-index-test) checks.

`searchIndex` writes `assets/js/search-index.json`: `{"docs": ..., "index": ...}`, the search entries and their lunr index, as lunr's own JSON, in one file, which the site's search box loads (`lunr.Index.load`) instead of building the index in the browser. One file, so that the page can never hold the entries of one deploy beside the index of another; `search-data.json` stays for the link check and the eval tools. Unless the build writes no offline tree, the task also writes the offline tree's `assets/js/search-index.js`, the same file as a script that sets `window.SEARCH_INDEX`, since a page under `file://` can load a script but not fetch a file. `archiveLate` and `checkReport` wait for it.

The index tasks are drawn in their own colour in the Gantt chart, and their main-thread tasks in the band `Index`, with `symbolPlace` and `searchEntries` before them.

### `symbolIndex` (main)

```js
symbolIndex.expected = ["symbolPlace", "prepDest"]
symbolIndex.execute() → { entries, urls, gaps, unplaced, json }
```

Writes `tB/symbols.json`, the symbol index, from what [`symbolPlace`](#symbolplace-main) placed: `serializeSymbolIndex(...)` from `symbols.mjs`. With `--symbol-gaps <path>` it also writes `reportableGaps(...)` there as JSON.

The result fields:

- `urls`: every distinct URL in the index. The plug-in's `guard` passes it to `checkSymbolBaseline` from `symbol-baseline.mjs` after the check report, beside the page-count guard.
- `unplaced`: the package pages that gave no entry; the summary prints them.
- `json`: the text of `tB/symbols.json`. The `guard` passes it to `syncAddinIndex` from `addin-index.mjs` for the help add-in's copy, and `addinProject` packs it into the add-in's project file.

`checkReport` waits for this task, since `tB/symbols.json` is in the online tree's index and `--check-audit-index` must not look for it early.

### `addinProject` (main)

```js
addinProject.expected = ["symbolIndex", "prepDest", "offlineArchive", "addinFiles"]
addinProject.execute({ symbolIndex, offlineArchive }) → { rel, bytes, files, untracked, roots, ms } | { failed, rel, error } | null
```

Writes the help add-in's project file, a download of the website. Reads `addin_project` from the config with `addinProjectOf`, and returns `null` when the config declares none or under `--dry-run`. Otherwise calls `writeAddinProject` from `addin-project.mjs` with the add-in's folder (`src`, resolved against the source root), `symbolIndex.json` and the trees to write: the online tree, and the offline tree unless the build has none or `offline_exclude` leaves the file out of it. `dispatch` has already put `dest` in both trees' indexes and in `sitePaths`, so links to the file resolve. `checkReport` waits for this task. The list of files is the one [`addinFiles`](#addinfiles-main) asked `git` for (`state.addinListing`), so this task does not wait for `git` to start. A failure (`git` missing, an unreadable file) is returned, not thrown, so the trees are still written; the plug-in's `report` prints the result and fails the build on `failed`. Takes ~100 ms.

### `writeAux` (main)

```js
writeAux.expected = ["writeAssets", "searchData", "flushJoin", "renderJoin", "deriveRedirects", "deriveSitemap"]
```

In parallel:

- `writeRedirects(state.pages, state.site, destRoot, stubs)` from `redirects.mjs` --- one HTML stub per `redirect_from:` entry, each with `<script>location=…</script>`, `<meta http-equiv="refresh">`, `<link rel="canonical">` and a noscript `<a>` fallback.
- `writeSitemap(state.pages, state.site, destRoot, urls, given)` from `sitemap.mjs` --- `sitemap.xml` and `robots.txt` with a `Sitemap:` reference, less one that a plug-in writes (`given`).
- `writeLlmsTxt(state.pages, state.site, destRoot, [...state.plugins, state.theme])` from `llms-txt.mjs` --- `llms.txt`, from the nav tree and each listed page's `renderedContent`, unless the site turns it off or a plug-in writes it.
- the files the theme adds to the online tree (`files.online`). The docs theme's is `nav.html` (`renderNavTreePage`) --- the whole nav tree, which an online page's `nav-tree.js` grafts in and its "Contents" link opens.

Returns `{ redirectStats, sitemapStats, llmsStats, themePages, searchStats }` (the search stats come from the `searchData` input; `themePages` holds the path and text of each HTML file the theme added, which `linkJoin` checks with the online tree's redirect stubs).

### `writeOffline` (main)

```js
writeOffline.expected = ["writeAux", "writeAssets"]
```

Calls `writeOffline(state.staticFiles, state.site, destRoot, { theme, stylesheet, auxStats, sitePaths, onlineSitePaths, profileOffline, check })` from `offline.mjs`. `render:i` / `flush:i` have already rewritten and written the per-page HTML. This task does the rest: CSS `url()` rewriting, the theme's assets, those of them that differ offline (`offlineAssets`), the files the theme adds to the offline tree (`files.offline`), static files and redirect stubs. The docs theme changes `just-the-docs.js` (`deriveOfflineJtdJs`), leaves out `nav-tree.js`, and adds `nav.js`, the whole nav tree with its links relative to the site's root. `sitePaths` comes from `state.sitePaths`.

### The help archive: `archivePlan` to `offlineArchive`
{: #helparchive-worker }

```js
archivePlan.expected          = ["flushJoin", "scss"]                       // main
archiveDeflate:i.expected     = ["archivePlan"]                             // worker, dynamic, priority 3
archiveMid.expected           = ["archivePlan", "writeOffline"]             // main
archiveMidDeflate:i.expected  = ["archiveMid"]                              // worker, dynamic, priority 1
archiveLate.expected          = ["archivePlan", "searchIndex"]              // main
archiveLateDeflate:i.expected = ["archiveLate"]                             // worker, dynamic, priority 5
offlineArchive.expected          = ["archivePlan", "archiveMid", "archiveLate", ...every group]   // main
```

Write `add-in/Resources/HELP/site.zip`, the archive of the offline tree, less what `offline_archive.skip` in `_config.yml` lists, that the IDE help add-in embeds (see [Build and Generation Tools](Tools-Build#the-help-archive)). The functions are in `offline-archive-step.mjs`, over `lib/offline-archive.mjs`.

The deflating is split into **units**: a whole file, or one piece of 1 MB of a larger file. A large file's pieces are joined into one deflate stream. Every piece but the last ends with a sync flush, which ends it on a byte boundary without ending the stream, and each piece is primed with the 32 KB of the file before it. The bytes depend only on the piece size, never on how many lanes ran the units, nor on which part of the archive a file is deflated in.

Each file is deflated as soon as the task that writes it is done, in three parts:

1. **`archivePlan`** runs once the flushes have written the pages (`flushJoin`) and `scss` the offline stylesheet. It takes the files from what those tasks report they wrote, each with its size, rather than walking the tree, so that a file another task is still writing is never taken. `planOfflineArchive` decides whether this build writes the archive, refuses one that would hold a file the Downloads page offers, and deals the units into one group for each lane. Its `submit` adds an `archiveDeflate:i` for each group with [`fanOut`](#fan-outmjs), of priority 3: the lanes deflate the pages as soon as the last chunk is flushed, before they build the search index (`indexSlices` waits for `archivePlan`) and long before the book's bakes want them.
2. **`archiveMid`** runs once `writeOffline` has written the rest of the tree: statics, theme assets, redirect stubs and `nav.js`. `planMidFiles` lists every file of the tree `archivePlan` did not take, less `LATE_FILES`, and deals them as `archiveMidDeflate:i`, of priority 1, which fill the time the lanes would wait.
3. **`archiveLate`** runs once `searchIndex` has written `search-index.js`, the one file in `LATE_FILES`. `planLateFiles` deals its pieces in the same way, as `archiveLateDeflate:i`, of priority 5: above the book's pieces, which would otherwise keep them, and with them `bookChart`, waiting.
4. **The groups** run `deflateGroup` on a lane. Each unit is read, deflated and inflated again, and the result is compared with the bytes read. A failure comes back as `{ error }`, so that it fails the build without stopping it.
5. **`offlineArchive`** joins the units into entries (`finishOfflineArchive`), writes the zip, reads it back and checks it against what it assembled and against the list of files.

`offlineArchive` returns the zip's bytes, which `addinProject` packs into the add-in's project file, and its path, which `runBuild` checks the offline tree against once the Gantt chart is injected (`recheckOfflineArchive`). The tasks write nothing for a source root other than `docs`, a `--dest` other than `docs/_site`, and under `--serve`, `--dry-run` or `--no-offline-archive`: `archivePlan` then returns a plan with no groups.

`archivePlan`, `bookPayload` and `typesetPlan` are declared before the index's main-thread tasks in `TASKS`: the main thread claims its ready tasks in declaration order, so once the pages are written it deals out the archive's pages first, then starts the book, the build's longest work. The index has time to spare.

### `bookPayload` (main)

```js
bookPayload.expected = ["flushJoin", "renderJoin", "dot", "resolveBookChapters", "buildInfo"]
bookPayload.execute() → SharedArrayBuffer
```

Packs what `bookAssemble` needs and broadcasts it to every worker. `execute` first calls `prerenderPartText(bookData, site.markdown)` from `book.mjs`, which renders each part's subtitle and intro into `part._rendered`, because the markdown-it instance cannot cross to a worker. It then calls `packBookPayload` from `book-payload.mjs`. The payload holds a projection of each page (`permalink`, `canonicalPermalink`, `navPath`, `srcRel`, `destPath`, `frontmatter` and `renderedContent`), `bookData` with every page reference replaced by `{ $page: i }`, the static-file inventory, the config, the build information, `highlightCss` and the `--check` flag. The index `i` is the page's place in `state.pages`, so the worker resolves each reference back to the same object and `bookCoverage`'s identity comparisons still hold. Under `--dry-run`, or when the build sets no book, the payload is `{ skip: true }`. Takes ~95 ms.

`submit` calls `pool.broadcastTaskData("book", sab)`. It runs before the task is marked done, so the message is queued on every lane before any lane can claim `bookAssemble`. It also broadcasts `"bakeShare"`, an empty growable `SharedArrayBuffer` (`newBakeShare` in `book-typeset.mjs`) that `bookAssemble` fills in, and, when the build sets the book, fans out the bake pieces, `bake:i`, one for each lane, each after `bookAssemble` (see [The book](#the-book-typesetplan-its-pieces-bookbake-bookchart-bookjoin)). A lane task's end counts down its successors in shared memory, so the bakes start as soon as the assembly ends, even while the main thread is in a long task such as `indexTerms`: a fan-out from a main-thread task after the assembly would wait for it to end.

`renderJoin` is listed although `execute()` ignores it: `expected` says what must have *merged*, and the payload holds `page.renderedContent`.

### `bookAssemble` (worker)

```js
bookAssemble.expected = ["bookPayload"]
bookAssemble.handler  = "assembleBook"
bookAssemble.priority = 3
```

Waits on its lane for the `"book"` broadcast (`taskData("book")` in `cpu-worker.mjs`), unpacks it with `unpackBookPayload`, and returns `null` when the payload says to skip. Otherwise it calls `assembleBookSource(pages, staticFiles, site, { tolerateMissingImages, srcRoot })` from `pdf.mjs`, which writes nothing:

- `assembleBook(site, pages)` from `book.mjs` gives the `book.html` string, which `packBookText` (`book/typeset/book-source.mjs`) packs as UTF-16 into a `SharedArrayBuffer`.
- Each picture `book.html` names is looked up in the `staticFiles` inventory, for its file in the source tree and its size. Missing images throw; `--tolerate-missing-images` downgrades that to a warning.
- `bookCoverage` gives the `formatBookCoverage` lines as `coverage`, which the build prints under a `book:` heading --- warnings about pages `_book.yml` does not mention, never a failure.
- The plan for `typesetPlan`: the book's pictures with their sizes, and each volume's pieces (`bookChunks` in `book-typeset.mjs`).

Before it returns, it writes the pictures with their sizes, and each picture's file, into the `"bakeShare"` buffer (`writeBakeShare`), for the bake pieces. Its `submit` broadcasts `"bookSource"`: the packed text, each picture's file, and the images `book.html` names. It runs before the task is marked done, so every lane has it before it claims a task that reads the book. On a lane, `bookSource()` wraps it in a `BookSource`, from which a piece decodes only its own sections.

### `writePdf` (worker, `--book-html` only)

```js
writePdf.expected = ["bookAssemble"]
writePdf.handler  = "writePdf"
```

Off by default: without `--book-html` it returns `null` at once. With it, it writes the book's source into the PDF tree, to look at or link-check: `writeBookTree` from `pdf.mjs` writes `book.html`, decoded from the `"bookSource"` broadcast, and copies every image it names from the source tree. With `--check`, the book and the list of files it wrote stay on the lane, for `checkBook`. The volumes are the same bytes with or without it.

### The book: `typesetPlan`, its pieces, `bookBake`, `bookChart`, `bookJoin`

```
typesetPlan.expected = ["bookAssemble"]                   // main thread
bookBake.expected    = ["bookPayload", "typesetPlan", ...bake:i]  // main thread
bookChart.expected   = ["typesetPlan", ...every task nothing waits for]
bookJoin.expected    = ["typesetPlan", ...join<v>:0]        // main thread
bake:i               -> handler "bakePictures"            // lanes, after bookAssemble
piece:i, pieceChart:i -> handler "typesetPiece"          // lanes, after bookBake
join<v>:0            -> handler "joinVolume"              // lanes, after volume v's pieces
```

`typesetPlan` returns `null` when the build sets no book (`--no-book`, `also_build_book: false`, no PDF tree, `--dry-run`). Otherwise it takes `bookAssemble`'s plan: the book's pictures with their sizes, and each volume's pieces (`bookChunks` in `builder/book-typeset.mjs`), and makes a folder for the pieces' files.

The bake pieces, `bake:i`, were fanned out by `bookPayload`, one for each lane. Each reads the pictures and their files from `"bakeShare"` (`readBakeShare`), where `bookAssemble` wrote them largest file first (`bakeOrder`), and takes the next picture that no other bake has taken until none is left (`takePictures`, an atomic counter in the same buffer). A picture's work is not in proportion to its file's size, so the pictures are not shared out ahead: the bakes end within about one picture of each other however the work is spread. Each draws its pictures to record their slowest work (`bakePictures` in `book/typeset/volumes.mjs`, `book/typeset/baked.mjs`). `bookBake` joins their records into one shared buffer and broadcasts it as `"bookBake"`.

`typesetPlan`'s `submit` fans out:

- `piece:i`, one for each piece of every volume, after `bookBake`, heaviest first (the weight `bookChunks` cuts by), so that the long pieces start at once and the short ones fill in after them; and `pieceChart:i` for the piece with the Build Info page, after `bookChart` too, of priority 4. That piece is the page alone: `bookChunks` always begins a piece at the divider before the chart, and the Build Info page has a chapter of its own in `_book.yml`, cut from Documentation Development with `except:`. Each runs `setPiece`: it decodes its own sections of `book.html` from the shared source, sets them (`setChunk` in `book/typeset/book.mjs`) and writes what it set to its file with v8's `serialize`.
- `join<v>:0`, one for each volume, after that volume's pieces, of priority 4. Each runs `joinVolume`: it reads its pieces' files and joins them (`joinChunks`), checks their links against the ids of the whole book, and writes the volume's PDF into the PDF tree, and into the online tree's folder that `site_folder:` in `_book.yml` names.

`bookChart` waits for every task that nothing else waits for, the book's own and the on-demand ones left out; the list is worked out from `TASKS` below its definition. Its `submit` draws the Gantt chart for paper from the timings so far and broadcasts it as `"bookChart"`; the chart's piece puts it into its copy of `book.html` before reading it, and `runBuild` writes the same chart into the tree's `book.html` at the end, where `--book-html` wrote one.

`bookJoin` removes the pieces' folder and runs `concludeBook`: it checks each link between volumes against the other volume's named destinations, writes `book-report.json` beside the volumes, and returns the lines the build prints under `volumes:`. A problem, or a book the reader refused, fails the build. None of these tasks aborts the graph.

---

## Section 5 --- Check and report

Three tasks that run only when `--check` is on: `linkJoin` and `checkReport` on the main thread, `checkBook` on the worker that wrote the book's source, with `--book-html` alone. The per-chunk findings came back with each `flush:i`, so these tasks join, audit and report without parsing anything again.

Two invariants hold for all three. **A failing check never aborts the build**: failures are returned as data and become an exit code at the end. And **a check that examined less than the whole site is reported as a failure**: a short chunk list, a missing per-tree result or an errored chunk is never skipped silently.

### `linkJoin` (main)

```js
linkJoin.expected = ["flushJoin", "writeAux", "writeOffline"]
linkJoin.execute() → { [tree]: joinedResult } | null
```

Joins the per-chunk findings into one result per tree. Returns `null` immediately when `state.checkTrees` is unset, which is how a `--no-check` build skips the section.

Four things happen here that a worker cannot do:

- **Redirect stubs are checked.** They never go through `flush` (`writeRedirects` and `writeOfflineRedirects` emit them), so they are checked here as one extra chunk per tree. {{tbdocs:redirectStubs}} tiny files.
- **The generators' opt-out predicates are applied.** The cross-file checks enforce "every page the generator was asked to emit", so they need `sitemapIncludes` and `searchIncludes`. Otherwise a page with `sitemap: false` or `search_exclude: true` would fail the build.
- **Chunk completeness is asserted.** A count mismatch against `state.checkChunkCount` becomes an error on every tree. A chunk with no entry for a tree is named, since every lane builds the same tree keys.
- **`book-combined` pages are excluded** from the page list; `bookAssemble` owns them and `checkBook` covers them where `--book-html` writes the book.

### `checkBook` (worker, `pin_to_predecessor`)

```js
checkBook.expected = ["writePdf"]
checkBook.handler  = "checkBook"
checkBook.pinnedTo = writePdf        // F_PIN_TO_PRED
→ joinedResult | null
```

Runs on the lane that wrote the book's source, so the book never crosses back to the main thread. Returns `null` without `--check` or `--book-html`. Otherwise it checks `_site-pdf/book.html` as a one-document chunk against a tree index built from the sparse PDF tree. **Informational**: the book's cross-page links legitimately do not resolve within that tree, so its findings are printed but do not set the exit code. The `_site` pass enforces every page the book contains.

### `checkReport` (main, terminal)

```js
checkReport.expected = ["linkJoin", "checkBook", "scss", "symbolIndex", "searchIndex", "offlineArchive", "addinProject", "packageTests"]
checkReport.execute({ linkJoin, checkBook }) → void
```

Formats every tree's result, decides the exit code, and optionally writes the machine-readable findings.

- **Exit code** follows `check_links.mjs`: `1` when the check found a link or an integrity failure; the summary lines say which. Set through `failBuild`, which marks the build failed in `process.exitCode` and never throws.
- **`--check-findings <path>`** writes the findings as JSON for [`check_links_diff.mjs`](Tools-Site-Checks#check-links-diff) to diff against the standalone script's. It is written *before* the exit code is decided, so a failing check still produces the file.
- **`--check-audit-index`** also diffs the tree index the build derived from its own records against what landed on disk. It catches a *spurious* index entry, which makes the checker treat a path as existing when it 404s in production; the findings comparison cannot see this. Cost is one `readdir` per tree.

`scss`, `symbolIndex`, `searchIndex`, `addinProject` and `packageTests` are in `expected` because their output files are in the tree index from the moment `dispatch` builds it, and `--check-audit-index` reads the tree off disk. Without the edge, the audit can run first and report a file as "indexed but not on disk" on a small fixture.

---

## Module export tables

The same modules as above, with the exports of each file.

### `check.mjs`

The link and integrity check over rendered pages, which the standalone [`scripts/check_links.mjs`](Tools-Site-Checks#check-links) also runs, over a tree it reads from disk. The build imports it dynamically --- on the workers in `renderEnvInit`, on main in `linkJoin` / `checkReport`, on the book's lane in `checkBook` --- because `htmlparser2` costs ~23 ms to import and a build without `--check` should not pay it on sixteen lanes.

| Symbol | Signature | Description |
|---|---|---|
| `TREES` | `object` | Per-tree configuration: `suffix`, `label`, the `checkOpts` that tree enables, and `forbidsSite` on a tree that forbids links to the site's own `url:`, the offline tree and the book. `online` and `offline` always set `checkRemoteAssets: true`. |
| `checkTreeFor` | `(which, siteUrl) → tree` | One of `TREES` with its `forbid` prefixes: `[siteUrl]` for a tree that `forbidsSite`, `null` otherwise or with no `url:`. Every check passes this, not the bare entry. |
| `FALLBACK_EXTS` | `string[]` | Extensions appended when a target does not exist as-is (`["html"]`, mirroring Pages' extensionless URLs). |
| `INDEX_FILES` | `string[]` | Filenames tried when a URL resolves to a directory. |
| `checkChunk` | `(docs, env) → chunkResult` | Checks one chunk of `{ destPath, html }` against one tree. Runs inside `flush:i`; `check_links.mjs` runs it once over a whole tree. |
| `joinChunks` | `(chunks, opts) → treeResult` | Merges per-chunk results into one per-tree result, settling cross-chunk fragment references. |
| `formatReport` | `(r) → { text, linksFailed, integrityFailed }` | Human-readable report plus the two booleans `checkReport` turns into an exit code. |
| `findingsFor` | `(r) → object` | The machine-readable view, written by `--check-findings` and returned by `check_links.mjs`'s structured mode for `check_links_diff.mjs`. |
| `treeIndexFor` | `(root, rels) → treeIndex` | Builds the existence oracle a tree is checked against, from the build's own records rather than a `readdir`. |
| `auditIndex` | `(root, rels) → Promise<{ missing, spurious }>` | Diffs that derived index against what is on disk. `--check-audit-index` only. |
| `deriveTreeRels` | re-exported from `check-tree.mjs` | --- |
| `normalizeBasePath` | re-exported from `link-check.mjs` | --- |

### `check-tree.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `deriveTreeRels` | `(which, …) → string[]` | Every relative path the build believes it emitted into a given tree: pages, redirect stubs, auxiliaries, static files, theme assets, generated DOT SVGs, minus offline exclusions and the files of an output the site turns off (`outputs.mjs`). The check's oracle uses it instead of the filesystem; `auditIndex` verifies it. |
| `posix` | `(p) → string` | Backslash-to-slash path normalisation. |

### `fnmatch.mjs`

The path patterns of `offline_exclude` and of the help archive's skip list: `*` stays within a folder, `**` crosses folders, `?` is one character that is not `/`. The module imports nothing, so `check-tree.mjs` can use it on the way to the first render.

| Symbol | Signature | Description |
|---|---|---|
| `matchesAny` | `(rel, patterns) → boolean` | Returns `true` when a path matches one of the patterns. The list is compiled the first time it is seen, and again when its length has changed: a pattern with no wildcard goes into a `Set`, the others become regular expressions. `dispatch` tests every path of both trees against a list that holds each picture's SVG when the offline tree shows PNGs. |
| `fnmatchPathname` | `(pattern, path) → boolean` | The match of one pattern against one path. |

### `link-check.mjs`

The pure core shared by the build's check and the standalone [`scripts/check_links.mjs`](Tools-Site-Checks#check-links). It does no filesystem traversal and has no CLI: it takes HTML and an oracle and returns findings. **The two front ends read the tree differently, and a checker that silently checks less reports a clean pass, so run [`check_links_diff.mjs`](Tools-Site-Checks#check-links-diff) whenever this file, `check.mjs` or `check_links.mjs` changes.**

| Symbol | Signature | Description |
|---|---|---|
| `extractFromHtml` | `(html, captureIds, forbidPrefixes, checkOpts) → occurrences` | One SAX pass that yields link occurrences, ids, canonical URLs and every integrity finding. `captureIds` takes ids from *every* element, so anchor icons and the section-links disclosure are checked against post-dedup ids. |
| `resolve` | `(href, sourceDir, sourcePath, rootStr, basePath) → target` | URL-to-filesystem-path resolution, including base-path stripping. |
| `checkPath` | `(target, isDirLink, fallbackExts, indexFiles, oracle) → verdict` | Existence check for one resolved target. |
| `resolveOccurrences` | `(occurrences, oracle, …) → { broken, pendingFragments }` | Deduped resolution of a chunk's occurrences. Each unique `(target, fragment)` is checked once, however many pages link to it. |
| `settleFragments` | `(pendingFragments, idsByTarget) → broken[]` | Settles the fragment references a chunked run could not decide locally, making per-chunk checking equivalent to a whole-tree pass. |
| `buildTreeIndex` | `(rootStr, relFiles) → treeIndex` | Index built from a known file list. |
| `FsOracle` / `IndexOracle` | `() → oracle` | The two existence backends: real `stat` calls, or the derived index. |
| `checkSitemap` | `(xml, relFiles, basePath, optOut) → findings` | Every page the generator was asked to emit is present. `optOut` carries `sitemapIncludes`'s verdict. |
| `checkSearch` | `(searchData, relFiles, basePath, optOut) → findings` | Same, for the search index; `optOut` carries `searchIncludes`'s verdict. |
| `checkCanonical` | `(canonicalByRel, basePath) → findings` | Each page's canonical URL matches its location. |
| `deriveUrlPath`, `normalizeBasePath`, `stripBasePath`, `isOutsideBasePath` | --- | Path helpers. `OUTSIDE_BASEPATH_MARKER` tags a target that resolved outside the configured base path. |
| `formatLinkReport`, `formatIntegrityReport` | `(…) → string` | Report rendering, shared by both front ends. |

### `vendor-assets.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `vendorAssets` | `(srcRoot, pages, { baseurl, allowFetch }) → Promise<{ videos, images, files, fetched, failed }>` | The `vendorAssets` task body. With `allowFetch: false` a referenced-but-uncommitted asset throws rather than fetching. |
| `scanSources` | `(pages) → { videos, images }` | Finds YouTube markers and user-attachment URLs in the discovered markdown. |
| `THUMB_DIR_REL` / `ATTACH_DIR_REL` | `string` | `assets/thumbnails` / `assets/attachments`. |

### `dot-metrics.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `applyInterMetrics` | `(graphviz) → void` | Overwrites the Times family's four width arrays in the Graphviz WASM module's memory with Inter's advances from `builder/inter-metrics.json`, so `fontname="Inter"` is measured with Inter's metrics. Idempotent: it keeps a `WeakSet` of patched instances and re-verifies instead of re-writing, because `Graphviz.load()` memoises its module and serve mode reuses the instance on every rebuild. It finds the table by an exact signature match against the published Times AFM widths and verifies the patch by laying out a real string. On failure `regenerateDot` emits nothing and flips the exit code, since a stale but correct SVG beats a freshly wrong one. |
| `DotMetricsError` | `class` | Thrown when the table cannot be located or the patch cannot be verified --- the expected symptom of an `@hpcc-js/wasm-graphviz` bump that moves it. |

### `discover.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `listSources` | `(srcRoot, ignore) → Promise<{ pageRels, otherRels }>` | The files under the source root that `ignore` does not leave out, sorted: the `.md` and `.html` files, and the others. |
| `cutPieces` | `(listing, count, extra?, pageFiles?) → { pieces, statics, pairs }` | The listing in `count` pieces for `readPiece`, with the static files from outside the tree (`extra`) among the static files and the page files from outside it (`pageFiles`), and what `assemble` needs. |
| `assemble` | `(srcRoot, plan, results) → { pages, staticFiles, pictureSizes }` | The inventory, from `cutPieces`' plan and each piece's result: the two sorted arrays and the picture pairs' sizes. |
| `discover` | `(srcRoot, ignore) → Promise<{ pages, staticFiles }>` | The same steps in one call and one piece, without `bundle_extra` and `source_folders`, for the tools that have no lanes. |
| `sourceFoldersOf` | `(config) → { src, dest, pages, edit }[]` | The folders outside the source tree that `source_folders:` names, for a site that keeps its assets beside its pages or publishes another repository's pages: `src` relative to the source tree, `dest` the folder of the site, empty for its root. With `pages: true` the folder's `.md` and `.html` files with frontmatter are pages; without it they are static files. `edit` is the entry's `gh_edit_*` keys: the folder's pages have an edit link only if it gives `gh_edit_source`. This site names no folder. |
| `listSourceFolders` | `(srcRoot, folders, ignore) → Promise<{ files, pageFiles }>` | Every file of those folders that `ignore` does not leave out, as `cutPieces` takes its `extra` and its `pageFiles`. Unlike a `bundle_extra` file, each static file is held to the publish allowlist. |
| `assertOneSourceEach` | `(files, key?) → void` | Throws when two files have the same path in the site, naming both. `key` is the field that holds the path: `destRel` for static files, the default, and `srcRel` or `destPath` for pages. |

### `discover-read.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `readPiece` | `(srcRoot, { pageRels, pageFiles?, statSrcs, pairs }) → { pages, plain, warnings, sizes, pairSizes }` | Reads one piece, synchronously: the pages, the files with no frontmatter, the warnings to print, each static file's size and each pair's `[lightW, lightH, darkW, darkH]` or `null`. |
| `packPageText` | `(pages) → { sab, spans }` | The pages' `rawContent` as UTF-8 in one `SharedArrayBuffer`; `spans` holds each page's offset and length in bytes, two numbers a page. Runs on the lane that read the pages. |
| `pageText` | `(sab, offset, length) → string` | One page's text, read back. Runs on the lane that renders the page. |
| `PAGE_EXT` | `RegExp` | The extensions of a file that may be a page: `.md` and `.html`. |
| `toPosix` | `(path) → string` | A path with forward slashes. |

### `publish-policy.mjs`

The allowlist of file types that may reach a published tree. Every non-page under `docs/` is copied into the output verbatim, so `_config.yml`'s `exclude:` only refuses what somebody named in advance; this names what may ship. It is enforced at two points --- `discover` over the static-file inventory, `dispatch` over each tree's derived inventory --- and a finding **aborts** the build. `SOURCE_EXTENSIONS` and `BUILD_EXTENSIONS` are disjoint: the build emits `.xml` and `.json`, but a stray `docs/secrets.json` must still fail. `.md` is in neither, so a page whose frontmatter did not parse is refused instead of served as raw markdown.

| Symbol | Signature | Description |
|---|---|---|
| `SOURCE_EXTENSIONS` | `Set<string>` | Extensions a file discovered under `docs/` may carry. |
| `BUILD_EXTENSIONS` | `Set<string>` | Extensions the build itself emits, additionally allowed in a tree inventory. |
| `EXTENSIONLESS_FILENAMES` | `Set<string>` | Exact basenames allowed with no extension (`CNAME`). |
| `publishPolicyFor` | `(config, { generated? }) → { declared, generated, types }` | Reads `bundle_extra` into `declared`, the set of individually declared published paths, which are exempt by path rather than by extension on both surfaces. `generated` holds the paths the plug-ins write or pack, exempt on the tree surface only. `types` holds the extensions of `publish_types:`, which a site adds to `SOURCE_EXTENSIONS`; this site names none, and `check_publish_policy.mjs` refuses one. |
| `unpublishableSourceFiles` | `(staticFiles, policy) → findings[]` | Source sweep. Each finding has `rel`, `from` (the path on disk) and `why`. |
| `unpublishableTreePaths` | `(rels, policy) → findings[]` | Tree sweep over a `deriveTreeRels` inventory. |
| `formatPublishRefusal` | `(findings, { surface, label, src? }) → string` | The abort message: every finding named, plus the fix appropriate to the surface. `src` is the source folder as the message names it, `docs` by default. |

### `nav.mjs`

Runs two build-aborting integrity checks before building the tree: `validatePermalinks` (every page declares its own URL, or a plug-in gives it one) and `validateNavIntegrity` (every `parent:` resolves to exactly one page). Both failures would otherwise be silent: a page at a URL nobody chose, or a page missing from the sidebar.

| Symbol | Signature | Description |
|---|---|---|
| `computeNav` | `(pages, config) → { navTree }` | Builds the sidebar tree, runs the integrity check (throws on orphan / ambiguous `parent:`), populates `navPath` / `navLevels` / `breadcrumbs` / `children` on each page. |
| `isNonEmpty` | `(value) → boolean` | `false` for `null` / `undefined` or the empty string, `true` for anything else. Imported by `seo.mjs`. |

### `seo.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `computeSiteSeo` | `(config, markdown) → { seoSiteTitle, seoLogoUrl }` | Site-level SEO constants. Called by `markdownInit` on main; needs a built markdown-it instance. |
| `computeChunkSeo` | `(pages, seoSiteTitle, config, markdown) → void` | Per-page SEO (`seoTitle` / `seoFullTitle` / `seoCanonical` / `seoIsHome` / `seoDescription`), set in place. Called by each render worker between `renderPhase` and the theme's `html`. |
| `pageSummary` | `(page) → string` | The first sentence of the page's introduction (above its first `<h2>`), as plain text, cut at 240 characters; `""` when there is none. A paragraph inside a callout, one that opens with a bold label ending in a colon (a contributed package's `**Author:**` line) and one that only repeats the title are passed over. A page's `<meta name="description">` and its note in `llms.txt`. |
| `renderTitle` | `(text, markdown) → string` | Runs one title through `markdownify → strip_html → normalize_whitespace → escape_once`. |
| `stripHtml` | `(s) → string` | Drops `<script>` / `<style>` / HTML comments, then strips remaining tag delimiters. Re-exported for `search.mjs`. |

### `url.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `absoluteUrl` | `(url, config) → string` | The URL a path has on the deployed site: `config.url`, the normalised `config.baseurl`, then the path, read from the site root whether or not it starts with `/`. An absolute URL (a scheme, or a network-path reference `//host`) is returned unchanged; with no `config.url`, the root-relative path is. A non-string gives `""`. Used by `seo.mjs` for canonicals and the logo, `redirects.mjs`, `sitemap.mjs`, and `template.mjs` for external nav links. |
| `relativeUrl` | `(url, baseurl) → string` | Puts `baseurl`, as given, in front of a root-relative path and encodes its spaces. Anything else (an absolute URL, a relative path, a bare fragment) is returned unchanged, and a non-string gives `""`. Used by `template.mjs` for links and asset references. |
| `normalizeBaseurl` | `(raw) → string` | A base URL as `""` or `/prefix`: a leading slash added if missing, trailing slashes removed. |
| `encodeSpaces` | `(s) → string` | Each space as `%20`, the only character in this site's paths that needs encoding. `search.mjs`'s entry URLs. |
| `splitFragment` | `(href) → [string, string \| null]` | Splits at the first `#`. `render.mjs`'s link rewrite, and `scripts/crawl_check.mjs`. |

### `escape.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `escapeMarkup` | `(s) → string` | Escapes `&`, `<` and `>` and leaves quotes literal, as Rouge and kramdown's code spans do. Used for code blocks and code spans (`highlight.mjs`, `render.mjs`), table-of-contents entries, and the Gantt chart's labels. |
| `escapeMarkupAndQuotes` | `(s) → string` | Escapes `&`, `<`, `>`, `"` and `'`, so the result is safe in an attribute value under either quote. Used by `template.mjs` (attributes and text), `render.mjs` (diagram and video markup) and `sitemap.mjs` (URLs). |
| `escapeRegExp` | `(s) → string` | Escapes every character a RegExp reads as an operator, so the result matches `s` literally. Used by `render.mjs`, `book.mjs` and `offline-rewrite.mjs`; `scripts/lib/regex-fold.mjs` recognises its shape. |

Both HTML escapers convert a value that is not a string with `String` first.

### `code-guard.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `CODE_OR_PRE` | `RegExp` | Matches a whole `<code>` or `<pre>` element. A pattern that rewrites rendered HTML starts with it as a leading alternative, so the rest of the pattern never matches inside code. Used by `offline-rewrite.mjs`'s `HTML_COMBINED_RE`, `book.mjs`'s image-path collector and `counts.mjs`'s surviving-placeholder check. |
| `replaceOutsideCode` | `(html, pattern, replacer) → string` | `html` with every match of `pattern` outside `<code>` and `<pre>` replaced by `replacer`, called as `String.prototype.replace` calls it. The guard takes `pattern`'s flags, so under `i` it also skips `<PRE>`. Used by `book.mjs`'s chapter transforms and link rewrite, `render.mjs`'s `applyPostRenderRewrites` and `template.mjs`'s `injectAnchorHeadings`. |

### `book.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `resolveBookChapters` | `(bookData, pages) → void` | Resolves `_book.yml` chapter selectors to `Page[]` references; sets `_chapters` / `_landing` / `_foreword` in place. |
| `sortByNavOrder` | `(input) → Page[]` | Group-by-owning-index sort: index pages first, then by `nav_order` ascending with title tie-breaker. |
| `chapterAnchorFromUrl` | `(url, fallbackTitle?) → string` | Page URL → `ch-…` anchor slug. |
| `bookChapterTransform` | `(body, baseurl, headingShiftN, chapterAnchor) → string` | The per-chapter body transforms: a picture in two themes reduced to its light one, baseurl-strip, `<details>` unwrap, table-wrapper strip, whitespace-`<span>` wrap, heading shift, chapter-anchor prefixing, and each line of a code block put in a `<span class="code-line">` of its own, which is how the typesetter's reader finds the lines. |
| `assembleBook` | `(site, pages) → string` | Phase 8 entry. Returns the assembled `book.html` string. |
| `rewriteBookHrefs` | `(html, site, pages) → string` | Rewrites a link to a page in the book to that page's `href="#ch-X"` anchor, and a link to any other site page to its absolute URL under `site.config.url` (a site path is dead in a PDF). |
| `bookCoverage` | `(bookData, pages) → { unlisted, both, emptyEntries, emptyLeftOut, missingUrls }` | Runs after `resolveBookChapters`. Reports pages in no book entry and no `left_out:` entry, pages in both, entries that match no page, and landing or foreword URLs that name no page. Every list is empty on a consistent manifest. |
| `formatBookCoverage` | `(coverage) → string[]` | The `book:` warning lines for a `bookCoverage` result; `[]` when there is nothing to report. |
| `prerenderPartText` | `(bookData, md) → void` | Renders each part's subtitle and intro into `part._rendered`, because markdown-it cannot cross to a worker. `assembleBook` uses `_rendered` when it is present and renders through `site.markdown` otherwise. Called by `bookPayload`. |

### `book-payload.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `packBookPayload` | `({ pages, staticFiles, site, highlightCss, check, skip }) → SharedArrayBuffer` | Packs what `bookAssemble` reads into one buffer: a projection of each page, `bookData` with every page reference replaced by `{ $page: i }` (the page's index in `pages`), the static-file inventory, the config, the build information, `highlightCss` and `check`. With `skip` it packs `{ skip: true }`. |
| `unpackBookPayload` | `(sab) → { pages, staticFiles, site, highlightCss, check } \| null` | The arguments `assembleBookSource` takes, with each `{ $page: i }` resolved to the object `pages[i]`, or `null` when the payload says to write no PDF tree. Runs on the worker. |

### `build-info.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `captureBuildInfo` | `() → Promise<{ commit, commitDate }>` | Runs one `git` command. Returns `"unknown"` for both on failure. |

### `data.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `loadData` | `(srcRoot) → Promise<object>` | Returns `{ book: <parsed YAML> }`, or `{}` when `_book.yml` is absent. |

### `dot.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `regenerateDot` | `(srcRoot, folders?) → Promise<{ processed, regenerated, failed, setupSkipped?, svgFiles }>` | Regenerates stale `.dot` → `.svg`, in the source tree and in `folders`, via the WASM build of Graphviz (`@hpcc-js/wasm-graphviz`). `svgFiles` is the appendable static-file descriptor list. |
| `listDotSources` | `(srcRoot) → Promise<string[]>` | Every `.dot` under `srcRoot` at any depth, sorted, each path joined onto `srcRoot`, skipping entries whose names start with `_` or `.`. `scripts/check_dot_fit.mjs` uses it to find diagrams. |

### `scss.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `compileScss` | `({ source, loadPaths }) → Promise<{ css } \| { failed: true }>` | Compiles one source of the theme's stylesheet, looking for its partials in `loadPaths` in order. A syntax error prints a warning and returns `failed`; a missing `sass` package throws. |

### `render.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `renderPhase` | `(pages, site, staticFiles?) → Promise<void>` | Renders each page's `rawContent` to `renderedContent` via the supplied site's markdown-it. Skips `layout: book-combined`. |
| `applyPreRenderRewrites` | `(rawContent, md) → string` | The pre-render source rewrite chain the render stage applies to each page before parsing: normalises line endings to LF, masks code with `maskCode` from `lib/markdown.mjs` using the site's markdown-it instance `md`, runs the four kramdown-parity rewrites, restores the code, then runs `rewriteAdmonitions` with the same instance. Throws a `TypeError` when `md` is omitted. Exported so `check_code_regions.mjs` and `check_examples.mjs` test the real chain. |
| `applyPostRenderRewrites` | `(html) → string` | The rewrites over a page's rendered HTML after parsing: `normaliseVoidTags` writes each void tag self-closed and in lower case (`<BR>` becomes `<br />`), then `padEmptyCells` puts a no-break space in each empty table cell. Both go through `replaceOutsideCode`. Exported for `scripts/check_code_regions.mjs`. |
| `createMarkdownIt` | `({ highlighter, linkTables, baseurl, staticFiles, svgContents?, vendoredVideos?, vendoredImages?, counts?, shortcutScheme?, hiddenFences?, dialect?, headingIds?, controls?, calloutLabel?, boxes? }) → MarkdownIt` | Builds the configured markdown-it instance: the plugins tabulated below, in their fixed order, plus renderer-rule overrides. `svgContents` is a `Map<srcRel, string>` of pre-read SVG file contents; when present, `figurePlugin` replaces a diagram (a lone `.svg` image) with a figure holding the inline SVG. `vendoredVideos` and `vendoredImages` are the maps `videoLinkPlugin` and `remoteImagePlugin` resolve against, and `counts` is the registry `countPlugin` substitutes from. See [Extending](Extending#adding-a-markdown-it-plugin) for how to add a plugin. |
| `useMarkdownModules` | `(md, modules, config) → Promise<MarkdownIt>` | Puts the plug-ins' own markdown-it rules (`markdown`, [Writing a plug-in](Extending#writing-a-plug-in)) on an instance, after the builder's. |
| `markdownSettings` | `(config) → { shortcutScheme, hiddenFences, dialect, headingIds }` | What `_config.yml`'s `markdown:` says of the site's own markup, for `createMarkdownIt`: the scheme of a [page shortcut](Page-Features#page-shortcuts), the words that leave a fence out of the page, the `dialect` (`kramdown`, the default, or `commonmark`, which turns off everything that only matches kramdown), and whether a heading gets an id from its text (`heading_ids`). A tool that renders this site's pages passes them too. |
| `initHighlighter` | (re-export from `highlight.mjs`) | See [`highlight.mjs`](#highlightmjs). |
| `buildLinkTables` | `(pages) → { byPath, byUrl, byRedirect }` | Map lookups keyed by `srcRel`, `permalink`, and `redirect_from` entries. |
| `serializeLinkTables` | `(lt) → { byPath, byUrl, byRedirect }` | Serializes the Maps to `[key, permalink]` pair arrays for structured-clone transfer to workers. |
| `rewriteAdmonitions` | `(src, md) → string` | GFM admonition rewrite to the `markdown-alert markdown-alert-<type>` class structure with the five SVG octicons. Leaves an admonition alone when its `[!TYPE]` line is inside a region that `blockRegions` from `lib/markdown.mjs` reports with the site's markdown-it instance `md`; a fence inside an admonition is part of its body. Throws a `TypeError` when `md` is omitted. |
#### The plugin chain

`createMarkdownIt` applies its plugins in a fixed order: some from npm, the rest defined in `render.mjs`, and `countPlugin` from `counts.mjs`. Most of the in-tree ones close a behavioural gap between markdown-it and kramdown, which rendered this content under Jekyll. The site's ~870 pages were authored against kramdown's dialect, so matching it is a requirement.

The table lists the plugin chain only. The renderer rules `createMarkdownIt` replaces directly, among them the one that wraps every table, are under [Renderer overrides](#renderer-overrides).

| # | Plugin | Source | What it does |
|---:|---|---|---|
| 1 | `markdown-it-attrs` | npm | kramdown's `{: … }` attribute syntax. Delimiters are overridden to `{:` / `}` so a bare `{` is not an attribute block. |
| 2 | `standaloneIalForwardPlugin` | in-tree | A block IAL occupying a whole paragraph attaches to the **following** block, as kramdown does, not to the paragraph itself. |
| 3 | `tightLooseListPlugin` | in-tree | kramdown decides list tightness **per item**; markdown-it decides it per list. Unwraps the `<p>` markdown-it adds to an item that holds only inline content plus a nested list. |
| 4 | `markdown-it-deflist` | npm | Definition lists --- the `term` + `: definition` shape every parameter list in the reference uses. |
| 5 | `looseDeflistPlugin` | in-tree | The same per-item tightness rule applied to `<dd>`. |
| 6 | `markdown-it-footnote` | npm | Footnotes. `configureFootnotes(md)` then overrides five renderer rules to match kramdown's markup. |
| 7 | `headerIdPlugin` | in-tree | kramdown-compatible heading ids via `kramdownSlug`: lowercase, keep only characters in `\p{L}\p{N}\p{M}\p{Pc}`, hyphens and spaces, then replace each space with `-`; an empty result becomes `section`. A repeated id on the same page gets `-1`, `-2`, … appended. |
| 8 | `searchIndexMarksPlugin` | in-tree | Moves a heading's `{: index="..." }` and `{: index_also="..." }` into `env.searchIndexMarks`, so they never reach the HTML; `search.mjs` attaches them to the search entry holding that heading. Runs `after("header-id")` because it records the heading's id. On any other element the attribute fails the build. |
| 9 | `headingLevelNormalizePlugin` | in-tree | Repairs the legacy "h1 straight to h3" style. On a page with `h1` and `h3` headings but no `h2` (a raw HTML `<h2>` counts), it renumbers each markdown heading to one level deeper than its parent heading: `h1`, `h3`, `h5` become `h1`, `h2`, `h3`. A page that already uses `h2` is untouched. Inserted `before("header-id")`, so ids are slugged from the corrected levels. |
| 10 | `tocPlugin` | in-tree | The `* TOC` + `{:toc}` marker becomes a nested `<ul id="markdown-toc">`. Runs `after("header-id")` because it links to the ids that rule assigned. |
| 11 | `relativeLinksPlugin` | in-tree | Resolves every relative and root-absolute `href` / `src` against the link tables, so a link written as a file path ends up at the target page's canonical permalink. Static assets resolve to root-absolute paths. |
| 12 | `themePairPlugin` | in-tree | A picture in two themes: an image or a link naming `X.png`, with `X.light.png` beside it among the static files, becomes two, the light one first, classed `pic-light` and `pic-dark` for the stylesheet to show one per theme, both `loading="lazy"`. Each names its theme's SVG (`X.svg`, `X.light.svg`) in place of the PNG where there is one, unless the attribute block says `png`. A page that names a light picture itself fails the build. Runs after `relativeLinksPlugin`, since it matches the root-absolute paths that plugin wrote; the book keeps the light picture alone (`lightOnly`, `theme-pictures.mjs`). |
| 13 | `blockHtmlRecursionPlugin` | in-tree | Four rules over raw HTML: strip `markdown="1"`, tag admonition fences, wrap standalone inline HTML, normalise block HTML. |
| 14 | `kramdownDashesPlugin` | in-tree | Three typographer repairs: `--` → en-dash and `---` → em-dash even when whitespace is adjacent (markdown-it requires a word on both sides), plus possessive and quote-near-emphasis fixes. Code spans and fences are separate token types and are untouched. |
| 15 | `kramdownEllipsisPlugin` | in-tree | markdown-it collapses any run of 2+ dots to one ellipsis; kramdown converts exactly three and leaves the rest. Restores the dropped dots. |
| 16 | `flattenAdjacentStrongPlugin` | in-tree | kramdown pairs adjacent `**` markers left to right; CommonMark prefers nesting. Flattens the nested shape back to two siblings. |
| 17 | `figurePlugin` | in-tree | Makes a figure of an image that is its paragraph's only content: a diagram, a picture in two themes (the pair `themePairPlugin` wrote), or any other image. Its core rule `figures` hides the `<p>` around the image (the wrapper is a `<div>`) and wraps the image or images in `figure_open` and `figure_close` tokens. The `figure_open` renderer writes a `<div class="fig-wrap">` holding a `<div class="fig-controls">` bar of icon buttons (download and copy by format, and zoom) and a `<div class="fig-container">`, and sets `page.hasFigure`. A diagram, whose `src` names a site `.svg` with no `.png` beside it and whose content is in `ctx.svgContents`, is written into the container as the SVG itself, labelled with the alt text; with no alt text it logs a warning and gets no `role`. Any other image stays an `<img>` in the container. An image with text beside it, or inside a link, gets no figure. The wrapper carries `data-tall` when the figure is at least as tall as its bar stood on end. |
| 18 | `videoLinkPlugin` | in-tree | A link marked `{: .video }` becomes a locally vendored poster frame linking out to the video page. The thumbnail `src` is **root-absolute**, because the PDF book flattens every page into one document and a page-relative `src` would resolve against the book root. |
| 19 | `remoteImagePlugin` | in-tree | A `github.com/user-attachments/…` image becomes the copy [`vendor-assets.mjs`](#vendor-assetsmjs) downloaded, in both markdown `![…]()` and raw `<img>` syntax. Also root-absolute, for the same reason. |
| 20 | `stripHtmlCommentsPlugin` | in-tree | Removes the author's HTML comments (`<!-- ... -->`) from the output: a comment block is dropped, and a comment inside a paragraph or a raw HTML block is cut out with the blank it leaves. It works on `html_block` and `html_inline` tokens only, so a comment shown in a fence or a code span stays, and it leaves a raw HTML block that holds a `script`, `style` or `textarea` element as written. It runs after `tightLooseListPlugin`, which reads a comment block as a block of its own. The comments the templates write (the SEO block and the two icon licences) are not markdown and stay. |
| 21 | `countPlugin` | `counts.mjs` | Substitutes each `{{tbdocs:<name>}}` in prose, and in image alt text, with the count the build derived under that name. Its core rule is pushed last, so it runs after `replacements` and sees the text the reader will. Code spans and fences are untouched. Does nothing when `ctx.counts` is absent. |

**Registration order is not execution order**, in two ways. Both matter when inserting a plugin.

For **core rules**, only `md.core.ruler.push()` runs at the position its `md.use()` call implies. `.before(name)` and `.after(name)` insert at a named rule regardless of when the plugin was registered. That is how `headingLevelNormalizePlugin` runs ahead of `headerIdPlugin` although registered after it, and how the typographer repairs (14, 15) run `after("replacements")` and `after("smartquotes")`.

For **renderer rules**, order inverts. Both image plugins capture the current `md.renderer.rules.image` as `orig` and install a wrapper that delegates to it, so the chain runs **outermost first**: `remoteImagePlugin` (19, the later of the two) rewrites the `src` and passes on to `figurePlugin` (17), which passes on to markdown-it's own image renderer. A third image plugin registered after these would run before both. `videoLinkPlugin` (18) is not part of that chain; it transforms a marked *link*, from a core rule.

#### Renderer overrides

`createMarkdownIt` also replaces eight of markdown-it's renderer rules, assigning them onto `md.renderer.rules` instead of registering a plugin. They take no part in the registration order above; each replaces the default output for one token type. Most exist to match kramdown. Some also emit accessibility markup that nothing in the source asks for: the `tabindex` that makes a scrollable wrapper reachable from the keyboard, and `scope="col"` on every table header cell.

| Rule | What it emits instead of the default |
|---|---|
| `fence` | The highlight callback's wrapper HTML verbatim. The wrapper opens with a `<div>`, so markdown-it's own fence rule would enclose it in a second `<pre><code>`. A fence nested in a list item, admonition or other block container also gets a newline between the two closing `</div>` tags, as kramdown's indented-block pretty-printing does. |
| `code_block` | The same Rouge wrapper for an indented (4-space) block, which has no language info --- `<div class="language-plaintext highlighter-rouge"><div class="highlight" tabindex="0">`, against markdown-it's bare `<pre><code>`. |
| `code_inline` | An inline `<code>` tagged with the Rouge wrapper class, so one set of CSS rules styles block and inline code. Escapes `&`, `<` and `>` only, matching kramdown's code-span escape. |
| `table_open` / `table_close` | Every table, wrapped in `<div class="table-wrapper" tabindex="0">`. Detailed below. |
| `th_open` | `scope="col"` on every header cell, and a space after the colon in `style="text-align: left"` --- kramdown emits the spaced form, markdown-it the compact one. |
| `td_open` | The same colon spacing, without the `scope`. |
| `ordered_list_open` | An `<ol>` with no `start` attribute, even where the source numbering does not begin at 1. kramdown ignores source numbering entirely; markdown-it preserves it. |

**The table wrapper is automatic.** Every table on the site gets it from a plain markdown table. A plugin that wraps tables would add a second wrapper around the shipped one, whose outer `<div>` has no `tabindex`. Two things depend on the rule:

- just-the-docs wraps every table the same way, through its `_includes/table_wrappers.html` Liquid pass. Mirroring it keeps the vendored CSS rules keyed on `.table-wrapper > table` working.
- `tabindex="0"` is the `scrollable-region-focusable` fix. The wrapper is `overflow-x: auto` (just-the-docs `tables.scss:11`), and a scroll container that cannot take focus cannot be scrolled without a pointer. It is unconditional, as `highlight.mjs` sets the attribute on `div.highlight`, because whether a table overflows depends on the reader's viewport. `custom.scss` gives the focus a visible ring.

`table_open` calls the default `renderToken` and rewrites its output. That keeps markdown-it's per-token block-prefix whitespace handling, which produces the leading newline when a table is the first child of a list item, a `<dd>`, or a blockquote.

### `counts.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `PLACEHOLDER_RE` | `RegExp` | Matches a `{{tbdocs:<name>}}` or `{{tbdocs:<name>:<argument>}}` placeholder and captures the name and the argument. Used by the `substitute` helper that `countPlugin` calls, and by `findCountRefs` to locate placeholders in a page's raw markdown. |
| `deriveCounts` | `(state, { redirectStubs, plugins }) → Record<string, number>` | The named counts: the builder's `pages`, `staticFiles` and `redirectStubs`, then what each plug-in's `counts` returns. The twinBASIC plug-in's are the reference's: reference and documentation pages, packages (total, default, built-in), attribute anchors, enumerations, sample projects. Refuses a name given twice. Called by `markdownInit` to build `state.site.counts`, whose keys are the names a page may use. |
| `countPlugin` | `(md, ctx) → void` | A markdown-it plugin, the last one `createMarkdownIt` applies. Substitutes each `{{tbdocs:<name>}}` placeholder in prose and image alt text with the value `ctx.counts` holds under that name, and leaves an unknown name as written; code spans and fences are untouched. Its core rule is pushed last, so it runs after `replacements`. Does nothing when `ctx.counts` is absent. |
| `findCountRefs` | `(rawContent, md) → { name, arg, line }[]` | Finds every `{{tbdocs:...}}` reference outside code in a page's raw source. Code is what `maskCode` from `lib/markdown.mjs` hides with the site's markdown-it instance `md`, as the pre-render rewrites do: every line of a fence (`blockRegions`), and the code spans of any other line (`splitCodeSpans`). Only the lines that hold a placeholder are cut into spans, since a placeholder cannot span lines. `line` is 1-based in `rawContent`. Called by `checkPlaceholders` for each page. |
| `checkPlaceholders` | `(pages, counts, downloads, md) → { problems, sizes, packedArgs, late }` | `validateCountNames` for all placeholders: also refuses a `size` whose path the build does not publish or cannot size before the page renders (`downloads.refused`, which names the help add-in's project, stylesheets and SVGs), a `size` without a path, an argument on a name that takes none, and either download placeholder when `downloads` is `null`. `sizes` holds the bytes of each file named, which is all the workers are sent. A `size` that names a file in `downloads.packed` is accepted without a size: `packedArgs` maps its argument to the file's path, and `late` names each page that states such a size or lists the test projects. |
| `deriveDownloads` | `(state, { packed, texts, online }) → object` | What is known before render: the sizes of the static files discover found (the `bundle_extra` files among them), the paths that are published but cannot be sized, each with its reason (the plug-ins' `onlineFiles`), and the paths of the files a plug-in packs (`packed`), which have no size yet. |
| `packedDownloads` | `({ sizes, packedArgs, textRefs, textNames, makeText, packed }) → { sizes, textNames, texts }` | The downloads as the late pages need them, once the plug-in's task has packed: `sizes` with each packed file a page names added, and `texts`, what `makeText` makes of the files for each page that holds such a placeholder. Throws when a file a page names was not packed. Called by `downloadSizes`. |
| `expandDownloadPlaceholders` | `(src, downloads, permalink) → string` | Expands `{{tbdocs:size:<site path>}}` as `43 KB` or `1.2 MB`, and a packed text such as `{{tbdocs:packageTestRows}}` as the plug-in made it for the page at `permalink`. `applyPreRenderRewrites` calls it on the source with code masked, using the `downloads` the page's `md` carries. |
| `formatSize` | `(bytes) → string` | Whole KB (1024-based, at least 1) below a mebibyte, MB with one decimal from there. |
| `validateCountNames` | `(pages, counts, md) → string[]` | Checks every page's count references against the known `counts` names via `findCountRefs`. Returns one message per unknown reference, giving the file and line (the reference's line in `rawContent`, moved down by the page's `contentLine`), the nearest known name when one is within an edit distance of three, and every known name. Empty when every reference is known. `markdownInit` throws when the result is non-empty. |
| `findSurvivingPlaceholder` | `(html) → string\|null` | Scans rendered HTML, outside `<code>` and `<pre>`, for a `{{tbdocs:...}}` placeholder that survived rendering; returns the first or `null`. `renderPhase` in `render.mjs` calls it after each page renders and throws on a survivor. |

### `highlight.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `initHighlighter` | `({ highlight?, root? }) → Promise<{ render, themeCss }>` | Initialises Shiki with its bundled grammars and those `highlight.grammars` names, and returns a `render(code, lang)` function plus the theme's CSS. One instance for each configuration. |
| `siteHighlighter` | `(srcRoot, root?) → Promise<object>` | The same for a tool or a test, from the site's `_config.yml`. |

### `highlight-theme.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `loadHighlightTheme` | `(highlight, root?) → Promise<{ classForScope, css, lightPalette }>` | Has the module `highlight.theme_reader` names read the colours in the folder `highlight.themes`, groups the kinds of code by their (light-props, dark-props) pair, assigns one CSS class per unique pair, and returns the scope-to-class lookup, the generated CSS and the light palette for the book. A token colour below 4.5:1 against the code-block background is raised to meet WCAG AA (lightness moved away from the background, hue and saturation preserved), and the emitted rule has a `raised to 4.5:1` comment naming the original colour. |

### `theme.mjs`

The interface to the site's theme. [Writing a theme](Extending#writing-a-theme) describes what a theme exports.

| Symbol | Signature | Description |
|---|---|---|
| `loadTheme` | `(config, root?) → Promise<Theme>` | Imports the theme `theme:` names, one of the builder's own (`docs`, `bare`) or a module path, and checks its name and page module. With no `theme:` it is `bare`. |
| `themeStyles` | `(theme, srcRoot) → { rel, sources, loadPaths }\|null` | The theme's stylesheet as `scssPlan` fans it out, with the site's `_sass/` first in `loadPaths`. |
| `themeAssets` | `(theme, staticFiles) → { rel, srcPath, destRel }[]` | The files of the theme's asset folders, less those the site has a file of its own for. |
| `onlineOnlyAssets` | `(theme) → string[]` | The assets the offline tree does not have. |
| `themeFolders` | `(theme, srcRoot) → string[]` | The folders the stylesheet and the assets are read from, which `serve.mjs` watches. |
| `loadThemePage` | `(url) → Promise<{ html, online?, offline? }>` | The functions of the theme's page module, on the lane that calls it. |

### `themes/docs/template.mjs`

The docs theme's templates. Its `page.mjs`, which the render lanes import, calls them.

| Symbol | Signature | Description |
|---|---|---|
| `templatePage` | `(page, site, init) → string` | A page's whole document: its `renderedContent` in the just-the-docs layout, through `compressHtml`. The theme's `html`. |
| `buildInit` | `(site, staticFiles) → object` | What every page's document has in common: the SVG sprites, header, search footer, favicon link, analytics snippet and sidebar. The theme's `prepare`, which the `buildInit` task calls. |
| `renderFullNav` | `(site) → string` | The whole nav tree's list, compressed as a page is. |
| `withPartialNav` | `(html, page, site, fullNav) → string` | An offline page's HTML before its rewrite: the whole nav tree swapped for the page's part of it, and `nav.js` loaded after the nav. |
| `withOnlineNav` | `(html, page, site, fullNav, version) → string` | An online page's HTML: the whole nav tree swapped for the page's part of it, a "Contents" link to `nav.html` after the part, and `nav-tree.js` loaded after the nav, which grafts the rest of the tree in from `nav.html`. |
| `navTreeVersion` | `(fullNav) → string` | A hash of the whole tree, which an online page puts in the query of the `nav.html` it fetches, so that a browser holding an earlier build's file fetches it again. |
| `renderNavTreePage` | `(site, fullNav) → string` | The online tree's `nav.html`: the whole tree as a page of its own, every branch shown, with no script or stylesheet of the site's. |
| `navScript` | `(navHtml) → string` | The text of the offline tree's `assets/js/nav.js`, which puts the whole tree in place of a page's part of it. |
| `navActivationCss` | `(page) → string` | Per-page `<style id="jtd-nav-activation">` block. |
| `injectAnchorHeadings` | `(html, headingsOut) → string` | Adds `<a class="anchor-heading">` next to every heading with an `id` outside `<code>` and `<pre>`, and pushes each heading onto `headingsOut`. The icon is `aria-hidden="true" tabindex="-1"`; the keyboard and screen-reader equivalent is the per-page `<details class="section-links">` block that `renderFooter` builds from `headingsOut`. |

### `compress.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `compressHtml` | `(html) → string` | Whitespace compression outside `<pre>` blocks. Uses the explicit `[ \t\n\r\f\v]+` class so `&nbsp;`-based indentation survives. |

### `write.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `writePhase` | `(pages, staticFiles, { destRoot, dryRun?, themeAssets?, generatedAssets?, baseurl?, skipPages? }) → Promise<stats>` | Writes the page set, the theme's assets, project static files and generated CSS. `writeAssets` passes `skipPages: true`, since `flush:i` writes the pages. |
| `destinationTrees` | `(destRoot, { skipOffline, skipPdf, serve? }) → { roots, gone }` | The trees `prepDest` prepares. `roots` is `destRoot`, with `destRoot+"-offline"` and `destRoot+"-pdf"` when their passes run; `gone` is the siblings whose passes are skipped, empty in serve mode. Probed by `scripts/check_cli.mjs`. |
| `prepareDestinations` | `(roots, dryRun, gone?) → Promise<void>` | Deletes and recreates each path in `roots`, and deletes each path in `gone`. Refuses any path outside the project before deleting anything. |
| `preparePageDirs` | `(pages, staticFiles, destRoot, offlineRoot) → Promise<void>` | Pre-creates every page output directory on both trees. Called by `prepPageDirs`. |
| `WRITE_LIMIT` | `64` | Concurrency ceiling for `runLimited`. |
| `isUnderProject` | `(destRoot) → boolean` | Guard against destructive `--dest` values. Used by `writeOffline` and `writePdf`. |
| `assertDestinationClearOfSource` | `(srcRoot, destRoot) → void` | Throws when `destRoot` is or contains the source tree, or lies inside it anywhere but in a folder directly under it that `isOutputTree` names. Called by `runBuild` before any task runs. |
| `assertNoDestinationCollisions` | `(pages, staticFiles) → void` | Throws when a static file's `destRel` would overwrite a page's `destPath`. |
| `mkdirRec` | `(dir) → Promise<void>` | Recursive `mkdir` with in-flight deduplication cache. |
| `runLimited` | `(items, limit, fn) → Promise<void>` | Concurrency-limited per-item runner. |
| `writeFileMkdirp` | `(filePath, content) → Promise<void>` | Writes a file, creating parent directories as needed. |
| `safeWrite` | `(dest, fn) → Promise<void>` | Wraps a write callback and re-throws with `dest` in the error message. |

### `paths.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `posix` | `(p) → string` | Backslashes to forward slashes, for a rel/destPath that must match the forward-slash form of a URL or tree-manifest comparison. Imported by `offline.mjs`, `offline-rewrite.mjs` and `publish-policy.mjs`; `check-tree.mjs` keeps its own copy to stay off the render fan-out's import cost. |
| `permalinkToDestPath` | `(permalink) → string` | Permalink → destination file path. `/` → `index.html`; `/foo/` → `foo/index.html`; `.html`/`.htm`/`.xml` extensions are kept as-is; all other paths get `.html` appended. |

### `redirects.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `writeRedirects` | `(pages, site, destRoot, stubs?) → Promise<{ written }>` | Writes the redirect stubs. Accepts the pre-computed stub list from `deriveRedirects`. |
| `deriveRedirectStubs` | `(pages, site) → Array<{ from, to, destPath }>` | Pure derivation. Guards against `redirect_from` URLs that would overwrite real pages or two pages claiming the same destination. |

### `sitemap.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `writeSitemap` | `(pages, site, destRoot, urls?, given?) → Promise<{ entries, robots, xml }>` | Writes `sitemap.xml` + `robots.txt`, less those `given` names, which a plug-in writes. Accepts pre-computed URL list from `deriveSitemap`. |
| `deriveSitemapUrls` | `(pages, site) → string[]` | Sorted absolute URL list. Filters `sitemap: false` and `/404.html`. |
| `sitemapIncludes` | `(page) → boolean` | The opt-out predicate on its own: `frontmatter.sitemap !== false && permalink !== "/404.html"`. Exported so `linkJoin` exempts the same pages the generator skipped. |

### `search.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `consolidateSearchEntries` | `(searchChunks, symbols, keyChunks?) → { entries, places }` | Per-chunk consolidator. Flattens, checks the index terms, settles the labels (`settleLabels`), renumbers global `i` and joins `symbols` onto the matching entries by URL (`joinSymbolsToEntries`). `places[n]` is entry n's `[chunk, place in the chunk]`. Used by the `searchEntries` task. |
| `settleLabels` | `(entries, keys?) → entries` | Drops a term entry that a main index term answers, and makes each label no heading, title, term entry or mark answers a secondary index term of its entry. `keys` are the entries' `entryKeys`; without them it works them out. |
| `entryKeys` / `labelKey` | `(entry, key?) → object` / `(name) → string` | What `settleLabels` compares of one entry, and a name as it compares names. The render workers call `entryKeys`. |
| `packSearchEntries` / `readSearchEntries` | `(entries) → SharedArrayBuffer` / `(sab, from?, to?) → object[]` | A chunk's entries, each as the head and the tail of its text in `search-data.json`, in one buffer; and a run of them read back, each `{ doc, title, content, url, relUrl }`. |
| `searchDataBytes` | `(entries, places, packed) → Buffer` | `search-data.json`'s bytes: each entry's number and late fields, around the head and tail copied from its chunk's buffer. |
| `searchDocs` | `(entries) → object` | The entries as `search-data.json` holds them, parsed, without a parse of the file. |
| `writeSearchData` | `({ entries, places }, packed, destRoot) → Promise<{ entries, json, docs }>` | Writes `assets/js/search-data.json`. Used by the `searchData` task. |
| `joinSymbolsToEntries` | `(entries, symbols) → entries` | Attaches `names` / `qualified` / `primary` (the names whose symbol says `primary`) to each entry whose `relUrl` matches a symbol's `url`, after normalising both (strip a trailing `/index` or `/index.html`, then a trailing slash; the `#fragment`, if any, is compared as-is). Mutates and returns `entries`. |
| `deriveSearchEntries` | `(pages, site) → object[]` | Pure compute. One entry per heading-bounded section of each titled page. Each entry: `{ i, doc, title, content, url, relUrl, sourcePage }`. Called by render workers, which drop `sourcePage` and the chunk-local `i` before posting back. |
| `renderEntryString` | `(entry) → string` | Per-entry JSON shape matching the upstream template output byte for byte. |
| `searchIncludes` | `(page) → boolean` | The opt-out predicate: a page is indexed when it has a `title` and does not set `search_exclude: true`. Exported for `linkJoin`, as `sitemapIncludes` is. |

### `search-index.mjs`

The one definition of the site search's lunr index: its fields and boosts (`FIELDS`), what each field holds, and the patches to lunr that decide what a word becomes. The page (`just-the-docs.js`) keeps its own copies of what a query needs, which `test/search.test.mjs` compares with these.

| Symbol | Signature | Description |
|---|---|---|
| `writeSearchIndex` | `(destRoot, indexJson, docs, { offline }) → Promise<{ entries, bytes }>` | Writes `search-index.json` and, when `offline`, the offline tree's `search-index.js`, from the index's JSON and the entries. Used by the `searchIndex` task. |
| `indexSliceCount` | `(entries, lanes) → number` | The slices the build cuts an index into: two for each lane, at most one for every 500 entries. |
| `planIndexSlices` | `(lunr, docs, count) → { slice, docs, twins }[]` | The entries cut into `count` runs of about equal text, each with the stem twins of every entry: what one `addSlice` takes. `buildIndexJson` uses it. |
| `cutIndexSlices` | `(docs[], count) → [from, to][]` | Where those runs start and end. |
| `planIndexSegments` | `(entries, places, count) → { slice, first, segments, dropped, late }[]` | The build's slices, cut as `planIndexSlices` cuts them. Each says where its entries are among the render chunks' packed entries, and what was decided about them after the render. Used by the `indexSlices` task. |
| `sliceDocs` | `(plan, read) → docs` | One slice's entries by number, as `addSlice` takes them, from its plan and the chunks' packed entries. |
| `stemTwins` | `(lunr, docs) → Set<string>` | The qualified names that the stemmer merges with another name's. |
| `addSlice` | `(lunr, docs, twins) → { state, added }` | One slice added to a `lunr.Builder` of its own. `state` holds the builder for `sliceVectors`; `added` is the slice's terms, postings and field lengths, for `mergeSlices`. |
| `mergeSlices` | `(added[]) → { merged, totals }` | The slices' postings merged, each term numbered as one build numbers it, and the totals the vectors need: each slice's term numbers, each term's idf, the document count and each field's average length. |
| `sliceVectors` | `(lunr, state, totals) → string` | lunr's `createFieldVectors` over one slice's builder, as `toJSON` writes the vectors. |
| `invertedIndexJson` | `(merged) → string` | lunr's `toJSON` of the inverted index, from the merged postings. |
| `assembleIndexJson` | `(lunr, vectors[], invertedIndex) → string` | The index's JSON, from every slice's vectors and the inverted index. |
| `packTotals` / `unpackTotals` | `(totals) → SharedArrayBuffer` / `(sab, slice) → totals` | `mergeSlices`' totals for the lanes, which read them in place. |
| `buildIndexJson` | `(docs, { slices, lunrPath }) → string` | The index of the parsed search data as lunr's JSON, every step on the calling thread. Every slice count gives the same bytes. The tests use it. |
| `buildIndex` | `(lunr, docs) → lunr.Index` | The index built by `lunr()` on the calling thread: what the split build must equal. The twinBASIC documentation's `eval/site_search.mjs` uses it for a site with no `search-index.json`. |
| `loadSearchLunr` | `(lunrPath?) → lunr` | The vendored lunr with the site's patches installed, once per copy. |
| `searchIndexFile` | `(indexJson, docs) → string` | `search-index.json`'s text: `{"docs": ..., "index": ...}`, the entries minified and the index as given. |
| `offlineSearchIndexJs` | `(fileText) → string` | Wraps `search-index.json` as `window.SEARCH_INDEX = JSON.parse('…')` for the offline tree. |

### `baseline.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `baselineWrites` | `({ srcRoot, destRoot, ci?, serve?, dryRun? }) → { write, heldBack }` | Whether this build may rewrite the committed files it compares with: the two baselines and the help add-in's copy of the index. `write` is set only for a build into `<srcRoot>/_site` outside CI, `--serve` and `--dry-run`. `heldBack` names the destination (`built into .claude/my-site`) when it is the reason, and is `""` otherwise. Called by `runBuild`, and probed by `scripts/check_page_baseline.mjs`. |
| `checkBaseline` | `(guard, { record, write, heldBack, force, file }) → Promise<{ failed, text }>` | The drift guard `checkPageBaseline` and `checkSymbolBaseline` share. `guard` names the baseline (`"page"` or `"symbol"`) and says what a loss and a gain are; `record` is what this build publishes, as the file holds it. Does nothing when `file` records another `src`, the source tree its figures are of. With `force` it writes `record` to `file`. Otherwise a missing file fails, or is created when `write` is set; a loss fails; and a gain rewrites `file` when `write` is set, or is reported as not raised when `heldBack` says why. The file is `record` as JSON, indented two spaces, with a closing newline. |

### `page-baseline.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `pageBaselineOf` | `(config, srcRoot) → string \| null` | The absolute path of the file `page_baseline:` in `_config.yml` names, relative to the source tree, or `null` for a site without the key. |
| `checkPageBaseline` | `({ src, pages, staticFiles, write, heldBack, force, file }) → Promise<{ failed, text }>` | The page-count drift guard, which does nothing when `file` is `null` or records another `src`. With `force` and no file it fails. With `force` it writes this build's counts to `file`, up or down. Otherwise a missing baseline fails, or is created when `write` is set; a page or static-file count below the baseline fails; and a count above it rewrites `file` when `write` is set, or is reported as not raised when `heldBack` says why. Called by `runBuild` in `tbdocs.mjs`, and by the probes in `scripts/check_page_baseline.mjs`. |

### `offline.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `writeOffline` | `(staticFiles, site, destRoot, { theme, stylesheet?, auxStats?, profileOffline?, sitePaths, onlineSitePaths?, check? }) → Promise<stats>` | Offline tree writer. Render workers have already written the per-page HTML from `page.offlineHtml`; `sitePaths` is the set `dispatch` built with `buildSitePathsSync`. |

### `themes/docs/offline-js.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `deriveOfflineJtdJs` | `(src) → { text, patches, warnings }` | AST-based patcher: uses `acorn` to replace `navLink` and `initSearch` in `just-the-docs.js` with offline-compatible implementations. A parse failure means the re-extracted file is something acorn cannot read. |

### `offline-rewrite.mjs`

Pure-compute rewrite helpers, split from `offline.mjs` so `cpu-worker.mjs` can import them without `node:fs`.

| Symbol | Signature | Description |
|---|---|---|
| `buildSitePathsSync` | `(pages, staticFiles, excludePatterns, stubs, themeAssetRels) → Set<string>` | Builds the URL resolver's site-paths Set synchronously, from an explicit theme-asset list rather than reading `_site/assets/`. Used by `dispatch`. |
| `deriveOfflinePage` | `(page, state) → { html, misses }` | Rewrites every absolute URL of one page's offline HTML, as the theme's `offline` gave it, to a page-relative path. |
| `deriveOfflineCss` | `(cssIn, themeRel, state) → { css, misses }` | Rewrites `url()` references in a CSS file to page-relative paths. |
| `deriveOfflineRedirect` | `(stub, state) → string` | Rewrites a redirect stub's HTML for offline use. |
| `offlineExcluded` | `(rel, patterns) → boolean` | Returns `true` when a site-relative path matches any `offline_exclude` glob from `_config.yml`. It is `matchesAny` of `fnmatch.mjs`. |
| `posixDirname` | `(rel) → string` | POSIX directory component of a relative path. |
| `fileDirSegsFromRel` | `(rel) → string[]` | Splits a destination path into directory segments. |
| `computeRelative`, `resolveRaw`, `computeRelUrl`, `buildSegs`, `decode`, `getPageCache`, `rewriteHtml`, `rewriteCss` | various | Internal helpers; see [`offline-rewrite.mjs`](https://github.com/twinbasic/documentation/blob/main/modules/twinDocs/builder/offline-rewrite.mjs) for the per-symbol descriptions. |

### `pdf.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `assembleBookSource` | `(pages, staticFiles, site, { tolerateMissingImages?, srcRoot? }) → { text, files, imagePaths, plan, counters }` | The book's source, in memory: `book.html` packed as UTF-16 in a `SharedArrayBuffer`, each picture's file in the source tree, the images `book.html` names, the plan of the volumes' pieces, and the summary's counters. Writes nothing. Runs on a worker, on the arguments `unpackBookPayload` returns. |
| `writeBookTree` | `(bookHtml, imagePaths, staticFiles, destRoot, { check? }) → Promise<stats>` | With `--book-html`: writes `book.html` and copies the images it names into the PDF tree. With `check` the stats also hold the book and the tree's file list, which the worker keeps for `checkBook`. |

### `scheduler.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `SharedState` | class | `pages[]`, `staticFiles[]`, `site`, `pageByDest`, `searchChunks`. Created by the `Scheduler` constructor. |
| `Scheduler` | class | Main-thread side of the pull scheduler. Constructor: `{ pool, tasks, views, idMapping, ganttSections }`. Methods: `start(ctx)` (returns the results promise), `addDynamicTasks(count)`, `summary()`. The orchestrator sets the event hooks (`_onWorkerDone`, `_onWorkerError`, `_onPerWorkerTiming`, `_onMainTaskReady`). |

### `fan-out.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `fanOut` | `(scheduler, { from, prefix, handler, payloads, after?, pinTo?, joins?, ganttSection?, priority?, describe? }) → string[]` | Adds one lane task `<prefix>:<i>` for each payload, from the `submit` of the main-thread task `from`. Every piece waits for `from`, and for each task in `after` that is not done yet. `pinTo` names an earlier fan-out of the same `submit`: piece `i` then runs on the lane that ran its piece `i`. Each static task in `joins` waits for every piece, and receives each one's output under its name; it must list `from` in its `expected`. The payloads are packed into one `SharedArrayBuffer`, broadcast as the task data `fan:<base>:<count>`, which a handler reads with `fanOutPayload(taskIdx)` in `cpu-worker.mjs`. Returns the pieces' names. |

A piece cannot become READY while its edges are being written, because `from` is still CLAIMED until its `submit` returns. For the same reason a task in `after` must be a main-thread task or a piece made in the same `submit`: a lane task could finish between the check of its status and the writing of its edge.

### `worker-pool.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `WorkerPool` | class | Constructor: `(size, workerUrl)`. Methods: `sendInit(sab, ctx)` (broadcasts the init message; increments `_buildCount`), `broadcastDynamicData(payloadSAB, sharedSAB)`, `broadcastTaskData(key, sab)` (posts one main-thread task's output to every lane, for the worker task that follows it; the handler reads it with `taskData(key)`), `destroy()`. Public fields: `bootTimings[]`, `_buildCount` (read by `runBuild` to detect serve-mode rebuilds). The caller sets the callbacks (`onWorkerDone`, `onWorkerError`, `onPerWorkerTiming`, `onMainTaskReady`). |

### `cpu-worker.mjs`

Worker harness; no exports. Runs the pull loop in module scope.

The module's static imports are the first stage of a lane's boot: the scheduler, `sab-broadcast.mjs` and `discover-read.mjs`. Every other module a handler needs is loaded by `loadRest`, the second stage, which the pull loop awaits before a lane's first task that is not a `discoverRead`. Each stage posts a `coldBoot` message with its times, for the Gantt chart.

The handler table is built from the imported `HANDLERS` constant:

| Handler | Source | Description |
|---|---|---|
| `discoverRead` | `discover-read.mjs` | `readPiece` over the piece in its `fanOutPayload`, then `packPageText` over its pages. Runs after the first boot stage alone. |
| `warmInit` | inline | Awaits `initHighlighter()`. |
| `renderEnvInit` | inline | Unpacks shared SAB, awaits highlighter, reconstructs link tables, builds markdown-it, imports the theme's page module, stores `_renderEnv`. |
| `flush` | inline | Drains the next `_pendingFlush` batch to disk. |
| `scssSource` | `scss.mjs` | `compileScss` over the source in its `fanOutPayload`. |
| `dot` | `dot.mjs` | `regenerateDot` over `srcRoot`. |
| `packTests` | the twinBASIC plug-in's `lane.mjs` | `packAllPackageTests` over the `"packageTests"` task data. A plug-in's handlers come from its own lane module, which a lane imports when it first runs one. |
| `render` | inline | Five-stage chunk render: `renderPhase` → `computeChunkSeo` → the theme's `html` → its `offline` and `online` → `deriveSearchEntries`. |
| `indexAdd` | `search-index.mjs` | `addSlice` over its slice's entries, which `sliceDocs` reads from the `"indexEntries"` task data as the plan in its `fanOutPayload` says; keeps the builder in `_indexSlices` for `indexVectors`. |
| `indexVectors` | `search-index.mjs` | `sliceVectors` over the builder `indexAdd` kept on this lane, with the `"indexTotals"` task data. |
| `archiveDeflate` | `offline-archive-step.mjs` | `deflateGroup` over the units in its `fanOutPayload`. Runs `archiveDeflate:i`, `archiveMidDeflate:i` and `archiveLateDeflate:i`. |
| `assembleBook` | `pdf.mjs` | Waits for the `"book"` task data, unpacks it with `unpackBookPayload`, and assembles the book's source in memory (`assembleBookSource`). |
| `writePdf` | `pdf.mjs` | With `--book-html`: writes the book's source from the `"bookSource"` task data into the PDF tree (`writeBookTree`) and keeps the book for `checkBook`; otherwise `null`. |
| `checkBook` | inline | `checkChunk` over the book `writePdf` kept on this lane; `null` without `--check` or `--book-html`. |

### `sab-scheduler.mjs`

| Symbol | Signature | Description |
|---|---|---|
| Constants | `MAX_TASKS`, `MAX_LANES`, `MAX_EDGES`, `SLICES_PER_WORKER`, `NOT_READY` / `READY` / `CLAIMED` / `DONE` / `FAILED`, `F_ON_DEMAND` / `F_UNIQUE_PER_WORKER` / `F_RUN_ON_MAIN` / `F_PIN_TO_PRED` / `F_RUN_WHEN_IDLE` | The SAB layout's static sizes, status enum, and flag bits. |
| `HANDLERS` | object | Handler-name → integer-ID mapping. Workers build the reverse `handlerById` table at module-load. |
| `SAB_BYTE_LENGTH` | `number` | Byte size of the allocated SAB. |
| `createViews` | `(sab) → object` | Returns an object of `Int32Array` views into the SAB, one per array slice. |
| `allocSchedulerSAB` | `(taskDefs, workerCount, opts?) → { sab, views, idMapping }` | Allocates the SAB and writes the static task metadata. `opts.rebuild: true` pre-fills `survives_reset` per-lane done flags. |
| `verifySchedulerSAB` | `(taskDefs, views, idMapping) → void` | Validates the laid-out task graph. Throws on duplicate names, unknown predecessors, or unsatisfiable flag combinations. |
| `writeTaskMeta` | `(views, idx, meta) → void` | Writes `handlerIdx` / `perWorkerDeps` / `priority` / etc. into the SAB for one task slot. |
| `readTaskMeta` | `(views, idx) → object` | Reads the same fields out. |
| `scanAndClaim` | `(views, lane) → number` | Worker-side ready-task scan + CAS-claim. Returns the task index or `-1`. |
| `onTaskDone` | `(views, taskIdx, lane) → { readyCount, wakeMain }` | Marks `DONE`, decrements successor dep counts, returns how many became `READY` and whether any of them is a main task. |
| `advanceFirstReady` | `(views, taskIdx) → void` | Advances a low-water mark so later scans skip the prefix of `DONE` slots. |
| `allocDynamicSlots` | `(views, idMapping, count) → number` | Reserves `count` consecutive slot indices from the dynamic pool. Returns the base index. |
| `wireDynamicEdges` | `(views, edges) → void` | Writes successor edges for dynamic tasks. Each `edges[i]` is `{ from, to: [taskIdx, ...] }`. |
| `appendDynamicSuccessors` | `(views, edges) → void` | Appends successor edges to *existing* tasks. Used for `prepPageDirs → flush:0..N-1`, keeping `prepPageDirs`'s static successors. |
| `setDepCount` | `(views, idx, count) → void` | Writes a task's dep count. |
| `activateDynamicTasks` | `(views, base, count) → void` | Flips `count` task slots starting at `base` from `NOT_READY` to `READY`. |
| `packPayloads` | `(views, base, payloads) → SharedArrayBuffer` | Concatenates per-task JSON payloads into one SAB and writes `payloadOffset` / `payloadLength` per slot. |

### `sab-broadcast.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `packShared` | `(obj) → SharedArrayBuffer` | JSON-serialises `obj`, encodes to UTF-8, copies into a `SharedArrayBuffer`. |
| `unpackShared` | `(sab) → object` | Decodes and parses the content of a `SharedArrayBuffer`. |

### `gantt.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `renderGantt` | `(grouped, { paper?, machine? }) → string` | Inline SVG Gantt chart from a `Map<section, taskTiming[]>`. `machine` is the lines `machineLines` (`machine.mjs`) gives, set right-aligned in the top right corner. A lane row combines all worker tasks of one lane; a section row shows one task per row. Light and dark palettes. With `paper`, the form for the PDF book: paths and text with their colours on each element, the light palette only, no class, style element or rotated text. Throws, naming the task, on a task it has no row or colour for. |

### `serve.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `runServe` | `(opts) → Promise<void>` | Long-lived dev server: an initial build, then HTTP, a recursive watcher over the source tree, the theme's folders and those of `source_folders:`, and SSE reload. The worker pool is created once and reused across rebuilds. Writes to `<srcRoot>/_serve/`. Skips the offline and PDF passes by default. |

### `source-watch.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `watchSources` | `(root, { signal, onChange, ignored }) → Promise<void>` | Calls `onChange(name)` for each change under `root`, less its folders that `ignored(name)` names. The root has a watch of its own and each of its other folders a recursive one, so a rebuild's writes to an output tree cannot overflow the watch and hide an edit. `name` is `null` when the system lost the names of changes in a folder. |
| `watchFolder` | `(folder, { signal, onChange, recursive? }) → Promise<void>` | The same for one folder, which `serve.mjs` uses for the theme's and those of `source_folders:`. |

### `live-reload.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `injectReloadScript` | `(html) → string` | The page with the reload script before its last `</body>`. The script reloads the page after a rebuild, and when a restarted server is back. Where the page has a `<meta>` Content-Security-Policy with a `script-src`, the script's hash is added to it, or the browser would refuse the script. |
| `RELOAD_PATH` | `string` | The path of the event stream the script listens to. |

### `static-files.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `createStaticHandler` | `(destRoot, { transformHtml?, notFoundPage? }) → (req, res) => Promise<void>` | An HTTP handler serving the files under `destRoot` as GitHub Pages does: a folder's URL without its trailing slash redirects to the slash form, and a path with no extension also finds `<path>.html`. Nothing is cached. `transformHtml(html, file)`, when given, rewrites each `.html` file before it is sent: `serve.mjs` adds its reload script with it to every page but `book.html`. `notFoundPage` names the page of the tree that answers a miss, with status 404: `404.html` for `serve.mjs`. Logs a 404 or a 500 to stderr. |

### `command-line.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `OPTIONS` | `{ [flag]: { type, empty? } }` | `tbdocs`'s flags, in the table shape `lib/cli.mjs`'s `parseCli` reads: `"string"` for a flag that takes a value, `"boolean"` for the rest. `--baseurl` alone has `empty: true`, since an empty base URL is the site root. `--no-check`, `--no-offline`, `--no-pdf` and `--no-fetch-assets` are flags of their own, not negations. |
| `DEFAULTS` | frozen `BuildOpts` | The options a build takes with no flags given --- the defaults in the `BuildOpts` table below. `fetchAssets` is left out. |
| `parseCommandLine` | `(argv, plugins?) → BuildOpts` | Reads `argv` (without Node's own two entries) through `parseCli`, then applies the flags in the order given, so a `--no-check` undoes only the check flags before it. Throws a `CliError` whose message `main()` prints before it exits 2: `unknown option: <arg>`, `unexpected argument: <arg>`, `<flag> takes no value`, `<flag> needs a value`, `<flag> needs a non-empty value`, a `--port` or `--stall-timeout` value that is not a number in its range (`--port expects a whole number from 1 to 65535, got: <value>`), or a `--url` that is not an absolute `http` or `https` URL. |

### `plugins.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `readSiteConfig` | `(srcRoot) → Promise<object>` | The source tree's `_config.yml`, parsed. |
| `loadPlugins` | `(config, root?) → Promise<Plugin[]>` | Imports the modules `plugins:` names, in its order, and checks each one's name and options. |
| `composeTasks` | `(tasks, plugins) → object` | `TASKS` with the plug-ins' tasks added, each where its `declaredBefore` puts it, and with `checkReport`, `searchEntries` and `downloadSizes` waiting for the tasks that ask for it. |
| `laneHandlers` | `(plugins) → Promise<{ ids, modules }>` | The IDs of the plug-ins' lane handlers, and the modules a lane imports them from. |
| `onlineFilesOf` | `(plugins, { config, srcRoot }) → { rel, unsized }[]` | The files the plug-ins write into the online tree. |
| `givePageUrls` | `(plugins, pages, config) → pages` | The pages with the URLs the plug-ins give them, without those a plug-in leaves out. |
| `markdownModulesOf` | `(plugins) → { name, url }[]` | The plug-ins' markdown modules, for `useMarkdownModules`. |
| `checkByPlugins` | `(plugins, { root, config, srcRoot, opts }) → Promise<boolean>` | Runs every plug-in's `check` over the online tree, each to its end; `true` when one failed. |
| `packerOf` | `(plugins) → Plugin\|null` | The plug-in that packs files. |

[Writing a plug-in](Extending#writing-a-plug-in) describes what a plug-in exports.

### `outputs.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `outputsOf` | `(config) → { markdownCopies, llmsTxt, search }` | Whether the site has each output: `markdown_copies`, `llms_txt` and `search_enabled` in `_config.yml`, each on unless it is `false`. `llms.txt` lists the markdown copies, so a site without them has none. The search is also off, unless the config turns it on, where the theme has no search box. |
| `highlightCssRel` | `(config) → string\|null` | The path of the highlighting's stylesheet: `highlight.stylesheet`, or `assets/css/highlight.css`. `null` on a site with no `highlight.themes`. |

### The twinBASIC plug-in's modules

These are in `plugins/twinbasic/`.

#### `symbols.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `symbolPages` | `(pages) → object[]` | The pages under `/tB/`, each as `{ src, url, title, parent, symbols, excludeFromDocs, headings }`. `headings` is the page's own when its render worker set it, and is read from `renderedContent` otherwise. |
| `isSymbolPage` | `(page) → boolean` | Whether `symbolPages` reads a page: one under `/tB/`, or a summary page. |
| `headingsOf` | `(html) → { level, id, text }[]` | Every heading of a rendered page, in order, with the id the render gave it. A scan for `<hN`, not a regex over the page. |
| `deriveSymbolIndex` | `({ pages, api }) → { symbols, interfaces, packages, gaps, unplaced }` | Pure compute. The entries, the interface-to-class and package-name maps, the public symbols no page documents, and the package pages that gave no entry. |
| `serializeSymbolIndex` | `(result, api) → string` | The published file: a header, then one entry to a line. |
| `reportableGaps` | `(result, pages, api) → object[]` | `gaps` less what a package's `exclude_from_docs:` names and the types inside a non-public one. What `--symbol-gaps` writes. |
| `PACKAGE_FOLDERS` | `{ folder, projects }[]` | Each package folder under `Reference/`, and the project names it documents. |
| `SYMBOL_INDEX_REL`, `SYMBOL_INDEX_FORMAT` | `string`, `number` | `tB/symbols.json`, and the `format` it declares. |

#### `symbol-baseline.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `checkSymbolBaseline` | `({ src, urls, write, heldBack, force, file }) → Promise<{ failed, text }>` | The symbol index's drift guard: fails on a URL `plugins/twinbasic/symbol-baseline.json` has and `urls` does not, rewrites the file when `urls` adds one and `write` is set (or says it did not, when `heldBack` says why), and does nothing for a source root other than `docs`. |
| `SYMBOL_BASELINE_PATH` | `URL` | `plugins/twinbasic/symbol-baseline.json`. |

#### `addin-index.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `syncAddinIndex` | `({ src, json, write, heldBack, file }) → Promise<string>` | Compares `json`, the `tB/symbols.json` this build wrote, with the help add-in's committed copy, and rewrites the copy when they differ and `write` is set; otherwise it says that they differ, and names the destination when `heldBack` does. Does nothing for a source tree other than `docs`, or when `json` is empty (`--dry-run`). Returns the line to print, `""` when the copy is current; a difference never fails the build. Called by `runBuild` after the symbol index's drift guard. |
| `ADDIN_INDEX_REL` | `string` | `"add-in/Resources/SYMBOLS/symbols.json"`, the default `file`, from the root of the repository. |

#### `addin-project.mjs`

| Symbol | Signature | Description |
|---|---|---|
| `addinProjectOf` | `(config) → { src, dest } \| null` | The download `_config.yml`'s `addin_project` declares, `dest` without a leading slash; `null` unless both ends are given. |
| `listAddinFiles` | `(dir) → Promise<{ tracked, untracked }>` | The files of `dir` that git tracks, and those it neither tracks nor ignores, from one `git ls-files`. |
| `packAddinProject` | `({ dir, symbols, listing }) → Promise<{ bytes, files, untracked }>` | Packs the files `listing` names, or those `listAddinFiles(dir)` returns when it is given none, as the working folder holds them, less `Resources/HELP/`, with CRLF made LF outside `Resources/`, and `symbols` in place of `Resources/SYMBOLS/symbols.json` when given. Packs them in memory with `packFiles` from the twinBASIC documentation's own `scripts/impexp.mjs`, which gives the bytes `importProject` would give for the same files in a folder. `untracked` lists the files git does not track that were left out. Throws when git fails or tracks no `Settings`. |
| `writeAddinProject` | `({ dir, symbols, roots, rel, listing }) → Promise<{ rel, bytes, files, untracked, roots, ms }>` | Packs once and writes the file at `rel` in each of `roots`. |
| `formatAddinProject` | `(result, dirLabel, indent) → string` | The line `runBuild` prints, and a second naming any untracked file left out. |

### `tbdocs.mjs` orchestrator

| Symbol | Signature | Description |
|---|---|---|
| `runBuild` | `(opts) → Promise<{ pages, staticFiles, site, destRoot }>` | Runs the full pipeline: allocates the SAB, creates or reuses the pool, sends `init` to every worker, awaits `scheduler.start(ctx)`, logs the summary, injects the Gantt chart and returns the final state. |
| `EXIT_FOUND`, `EXIT_ERROR` | `number` | `1` and `2`: the exit code for a problem the build reports (a link or integrity failure, or any other failed step), and the one for a command-line error or a crash. `runBuild` marks the build failed through a private `failBuild()`, which sets `process.exitCode` to `EXIT_FOUND`. `serve.mjs` exits with `EXIT_ERROR` when its initial build throws or its port is in use. |
| `createWorkerPool` | `() → WorkerPool` | Factory for `serve.mjs`, which creates one pool at startup and passes it to every `runBuild()` call. |

`BuildOpts` fields:

| Field | Default | Description |
|---|---|---|
| `src` | `"docs"` | Source root, relative to `cwd`. |
| `dest` | `null` | Destination root. Defaults to `<src>/_site`. |
| `baseurl` | `null` | Overrides `config.baseurl`. |
| `url` | `null` | Overrides `config.url`. |
| `dryRun` | `false` | Skip all filesystem writes. |
| `skipOffline` | `null` | Skip the offline pass. `null` reads `also_build_offline` from `_config.yml`. |
| `skipPdf` | `null` | Skip the PDF pass. `null` reads `also_build_pdf` from `_config.yml`. |
| `tolerateMissingImages` | `false` | Downgrade missing-image errors to warnings in `bookAssemble`. |
| `bookHtml` | `false` | `--book-html`: write `book.html` and its images into the PDF tree (`writePdf`), and link-check it with `--check` (`checkBook`). |
| `profileOffline` | `false` | Emit per-substep timings for `writeOffline`. |
| `check` | `false` | Run the link and integrity check over the HTML the build holds in memory. Sets `state.checkTrees`, which turns the check on in the workers and the Section 5 tasks. |
| `auditIndex` | `false` | Implies `check`. Additionally diff the derived tree index against what landed on disk. |
| `checkFindings` | `null` | Implies `check`. Path to write the findings JSON to. |
| `fetchAssets` | `null` | Force remote-asset vendoring on or off. `null` means "download unless `$CI` is set". |
| `updatePageBaseline` | `false` | Record this build's page and static-file counts in the file `page_baseline:` names, whichever way they moved. |
| `updateSymbolBaseline` | absent | The twinBASIC plug-in's `--update-symbol-baseline`. Record this build's symbol-index URLs in `plugins/twinbasic/symbol-baseline.json` whichever left it. |
| `symbolGaps` | absent | The twinBASIC plug-in's `--symbol-gaps`. Path to write the public symbols no page documents to, as JSON. |
| `serve` | `false` | Start the dev server instead of the one-shot build. |
| `port` | `4000` | HTTP port for serve mode. |
| `stallTimeoutMs` | `120000` | How long the build waits with no task completing before it fails, naming what was outstanding. `0` disables the watchdog. |
| `pool` | `null` | Optional external `WorkerPool`. Set by `serve.mjs` to reuse the pool across rebuilds. |

## See Also

- [tbdocs Builder](Builder) -- architecture overview and narrative design rationale.
- [Book Configuration](Book-Configuration) -- `_book.yml` key reference.
- [Extending the Builder](Extending) -- tutorial for adding a new task or markdown-it plugin.
