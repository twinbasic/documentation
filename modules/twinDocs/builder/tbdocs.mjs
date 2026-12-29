// tbdocs orchestrator. Phases 1-4 pipeline + Phase 5-7 SAB scheduler.
//
// Usage: node builder/tbdocs.mjs [--src <path>] [--dest <path>]
//        [--baseurl <prefix>] [--url <origin>] [--dry-run]
//        [--no-offline] [--no-pdf] [--no-book] [--no-offline-archive] [--tolerate-missing-images]
//        [--fetch-assets | --no-fetch-assets] [--profile-offline]
//        [--check | --no-check] [--check-audit-index]
//        [--check-findings <path>] [--serve] [--serve-book] [--port <N>]
//        [--update-page-baseline] [--stall-timeout <seconds>] [-h | --help]
//        and the options of the site's plug-ins
//
// builder/command-line.mjs reads these, in the order given; a flag that
// takes a value also takes it as --flag=value. -h and --help print
// usageOf's text there and exit 0 before anything is built.
//
// --check runs the link + integrity check over the HTML the build
// already holds in worker memory, instead of writing ~270 MB out and
// reading it back through scripts/check_links.mjs. Findings are
// identical -- scripts/check_links_diff.mjs is the gate that says so.
// A failing check sets the exit code but never aborts the build: a
// broken link still produces a site worth having on disk.
// --check-audit-index additionally diffs the derived tree index against
// what actually landed on disk; see builder/check.mjs.
//
// A build of a site whose _config.yml has offline_archive: writes an archive of
// the offline tree (the documentation's is the IDE help add-in's,
// add-in/Resources/HELP/site.zip), once the offline tree is complete and before
// the Gantt chart is injected (the offlineArchive task,
// builder/offline-archive-step.mjs). --no-offline-archive skips it.
//
// The site's plug-ins, which _config.yml's plugins: names, add tasks to the
// graph, lines to the summary and guards to its end (builder/plugins.mjs). The
// twinBASIC plug-in writes the symbol index, tB/symbols.json, and its
// addinProject task packs the IDE help add-in's project file into the online
// tree, with that archive in it when this build wrote one.
//
// A build that writes the PDF tree also sets the PDF book's volumes from it, on
// the lanes, each a PDF in the same tree (the typesetPlan task, its pieces, and
// bookJoin; book/typeset/volumes.mjs). --no-book, or also_build_book: false in
// _config.yml, leaves them out; --serve (unless given --serve-book), --no-pdf and --dry-run set none.
//
// Default --src is "docs" relative to the current working directory.
// Default --dest is "<src>/_site". --dry-run skips all filesystem writes.
// --baseurl overrides _config.yml's baseurl (used by CI to inject the
// Pages base path).
// --url overrides _config.yml's url (used by CI to inject the Pages
// origin -- e.g. https://kubao.github.io -- so canonical URLs match
// the actual deployment instead of the configured production host).
//
// Exit codes, as in every tool: 0 clean (with --serve, stopped with Ctrl+C);
// 1 the build or its check found a problem (a link or integrity failure, a
// failed build step, a page-count or symbol-baseline drop, a book the
// typesetter refused or reported a problem in); 2 it could not do
// its job (a command-line error, a --dest the build refuses included, the
// stall watchdog, with --serve a failed first build or a port in use, or a
// crash).

import { existsSync, promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import pc from "picocolors";

import { inCi } from "../lib/ci.mjs";
import { exitOnCrash, printHelpAndExit, withUsageError } from "../lib/cli.mjs";
import { PROJECT_ROOT } from "./project-root.mjs";

import { needsPlugins, parseCommandLine, sourceRootOf, usageOf } from "./command-line.mjs";
import { WorkerPool } from "./worker-pool.mjs";
import { Scheduler } from "./scheduler.mjs";
import { chartProcess, GANTT_SECTION, groupGanttTimings, renderGantt } from "./gantt.mjs";
import {
  checkByPlugins,
  composeTasks,
  givePageUrls,
  laneHandlers,
  loadPlugins,
  markdownModulesOf,
  onlineFilesOf,
  packerOf,
  readSiteConfig,
} from "./plugins.mjs";
import { loadTheme, onlineOnlyAssets, themeAssets, themeStyles } from "./theme.mjs";
import { machineLines } from "./machine.mjs";

import {
  assemble,
  assertOneSourceEach,
  cutPieces,
  listSourceFolders,
  listSources,
  sourceFoldersOf,
} from "./discover.mjs";
import { checkPlaceholders, deriveCounts, deriveDownloads, packedDownloads } from "./counts.mjs";
import { computeNav } from "./nav.mjs";
import { vendorAssets } from "./vendor-assets.mjs";
import { computeSiteSeo } from "./seo.mjs";
import { bookFiles, bookSiteFolder, prerenderPartText, resolveBookChapters } from "./book.mjs";
import { packBookPayload } from "./book-payload.mjs";
import { loadData } from "./data.mjs";
import {
  createMarkdownIt,
  buildLinkTables,
  diagramIsTall,
  markdownSettings,
  serializeLinkTables,
  useMarkdownModules,
} from "./render.mjs";
import { isPictureSvg, pictureSvgOutputs, unpairedLightPictures } from "./theme-pictures.mjs";
import { loadHighlightTheme } from "./highlight-theme.mjs";
import {
  writePhase,
  destinationTrees,
  prepareDestinations,
  preparePageDirs,
  writeFileMkdirp,
  assertDestinationClearOfSource,
} from "./write.mjs";
import { writeRedirects, deriveRedirectStubs } from "./redirects.mjs";
import { writeSitemap, deriveSitemapUrls } from "./sitemap.mjs";
import { LLMS_TXT_REL, writeLlmsTxt } from "./llms-txt.mjs";
import { markdownCopyRel } from "./markdown-copy.mjs";
import { highlightCssRel, outputsOf } from "./outputs.mjs";
import { consolidateSearchEntries, writeSearchData } from "./search.mjs";
import { writeOffline } from "./offline.mjs";
import { buildSitePathsSync, deriveOfflineCss, isWebsiteOnlyLink, websiteOf } from "./offline-rewrite.mjs";
import { normalizeBaseurl } from "./url.mjs";
// Only the index derivation is a static import: it runs inside dispatch,
// on the render fan-out's critical path, and check-tree.mjs pulls
// nothing heavier than node:path. The rest of the check -- and with it
// htmlparser2 -- is imported dynamically by the tasks that need it, so a
// build without --check pays nothing.
import { deriveTreeRels } from "./check-tree.mjs";
import { captureBuildInfo } from "./build-info.mjs";
import {
  finishOfflineArchive,
  offlineArchiveOut,
  archiveRelOf,
  offlineArchiveOf,
  planOfflineArchive,
  planLateFiles,
  planMidFiles,
  recheckOfflineArchive,
} from "./offline-archive-step.mjs";
import { GANTT_SVG_REL, joinPacks, newBakeShare, withPaperChart } from "./book-typeset.mjs";
import { fanOut } from "./fan-out.mjs";
import {
  assembleIndexJson,
  indexSliceCount,
  invertedIndexJson,
  loadSearchLunr,
  mergeSlices,
  packTotals,
  planIndexSegments,
  stemTwins,
  stopWordsOf,
  writeSearchIndex,
} from "./search-index.mjs";
import { baselineWrites } from "./baseline.mjs";
import { checkPageBaseline, pageBaselineOf } from "./page-baseline.mjs";
import {
  publishPolicyFor,
  unpublishableSourceFiles,
  unpublishableTreePaths,
  formatPublishRefusal,
} from "./publish-policy.mjs";
import { packShared } from "./sab-broadcast.mjs";
import {
  allocSchedulerSAB,
  verifySchedulerSAB,
  SLICES_PER_WORKER,
  HANDLERS,
  DONE,
  F_PIN_TO_PRED,
  writeTaskMeta,
  allocDynamicSlots,
  wireDynamicEdges,
  appendDynamicSuccessors,
  setDepCount,
  activateDynamicTasks,
  packPayloads,
  setPluginHandlers,
} from "./sab-scheduler.mjs";

const CPU_WORKER_URL = new URL("./cpu-worker.mjs", import.meta.url);

// The exit codes in the header. EXIT_FOUND is every problem the build reports
// and still writes a site for; EXIT_ERROR is a refused command line or a crash,
// where the build did not finish its job, so a mistyped flag never reads as a
// broken link.
export const EXIT_FOUND = 1;
export const EXIT_ERROR = 2;

// Marks the build failed. runBuild sets the exit code only through this, so
// no later step can clear it.
function failBuild() {
  process.exitCode = EXIT_FOUND;
}

// ── Task graph ────────────────────────────────────────────────────────────────
//
// The build is the scheduler tasks in TASKS below, plus the render:i and
// flush:i tasks that dispatch.submit adds; their `expected` arrays are the
// graph. docs/Documentation/Pipeline-Stages.md describes each task, and
// docs/assets/images/dot/scheduler-dag.dot draws the graph.
// runBuild() constructs the pool + scheduler, awaits start(), logs the
// summary, and returns.

const workerCount = os.availableParallelism();

// On CI (lib/ci.mjs) the build leaves out of its output the timings and the
// findings of a tree that cannot fail it, the book's: its count line stays.
const QUIET = inCi();
// How many pieces the source tree is read in, each on a lane (discoverList).
// Two on a machine with fewer than eight logical CPUs: on a four-CPU CI
// runner the other two lanes compile the stylesheets meanwhile, and more
// pieces would put those, dot and packTests behind the reads. On Linux two
// pieces took discover from about 1.0 s to under 0.3 s. Four from eight CPUs
// on (owner), where four lanes reading still leave lanes for the rest.
const discoverPieces = (cpus) => Math.max(1, Math.min(cpus >= 8 ? 4 : 2, cpus));

// Register a dynamic fan-in barrier: BOTH halves of its invariant, in
// one call, because writing one without the other is a data-loss bug
// that reproduces about one build in three and reports nothing.
//
// Half one is the SAB dep count, which is what orders the work. Half two
// is the `expected` list, which is what orders the STATE. A barrier
// becomes READY when the *workers* decrement its dep count, and they do
// that right after posting their result -- so the main thread can see a
// count of zero while a result message is still in its queue and the
// matching submit() has not run. The only thing holding the barrier back
// in that window is _claimMainTask's check that every name in `expected`
// is already in the results map.
//
// Without it a join silently loses data: render:i's submit() is what
// fills scheduler.state.searchChunks[i], the array starts life as
// `new Array(N)` (holes, not undefined), and Array.prototype.flat() skips
// holes without a word. One chunk arriving late leaves its pages quietly
// missing from search-data.json.
//
// The Map entry is replaced with a shallow clone bearing a fresh
// `expected` array, so the shared TASKS def stays untouched across
// rebuilds -- mutating it in place would leave the next build's
// allocSchedulerSAB looking at leftover "render:N" / "flush:N" names.
function registerBarrier(scheduler, views, join, joinIdx, prefix, n) {
  const def = scheduler.tasks.get(join);
  if (!def) throw new Error(`registerBarrier: no task def for '${join}'`);
  const expected = [];
  for (let i = 0; i < n; i++) expected.push(`${prefix}:${i}`);
  scheduler.tasks.set(join, { ...def, expected });
  setDepCount(views, joinIdx, n);
}

// The offline archive's groups of units (offline-archive-step.mjs) as lane tasks
// `${prefix}:i`, which offlineArchive joins.
function fanOutArchive(scheduler, from, prefix, root, groups, priority = 1) {
  fanOut(scheduler, {
    from,
    prefix,
    handler: "archiveDeflate",
    payloads: groups.map((units) => ({ root, units })),
    joins: ["offlineArchive"],
    ganttSection: "Write",
    priority,
    describe: (p) => p.units.map((u) => (u.piece ? `${u.name}, piece ${u.piece[0] + 1} of ${u.piece[1]}` : u.name)),
  });
}

// A path as a message names it: relative to the project root, with forward slashes.
const projectRel = (file) => path.relative(PROJECT_ROOT, file).replaceAll(path.sep, "/");

// Does this run skip the offline or the PDF pass? --no-offline and --no-pdf
// (serve mode passes both), else _config.yml's also_build_offline and
// also_build_pdf. Every task that writes or prepares a tree asks here, so that
// none of them decides it differently: prepDest once made both trees for a run
// that skipped them.
const skipsOffline = (ctx, state) => ctx.opts.skipOffline ?? state.site.config.also_build_offline === false;
const skipsPdf = (ctx, state) => ctx.opts.skipPdf ?? state.site.config.also_build_pdf === false;
// Does this run leave the book's volumes unset? Only a build that writes the PDF tree sets
// them, and not with --dry-run, --no-book or _config.yml's also_build_book: false.
const skipsBook = (ctx, state) =>
  !!ctx.opts.dryRun || skipsPdf(ctx, state) || (ctx.opts.skipBook ?? state.site.config.also_build_book === false);

const TASKS = {
  // ── Seeds ─────────────────────────────────────────────────────────────────

  // Merges _config.yml + CLI overrides. Seed on main because the output
  // object flows directly into discover (identity matters, no worker
  // boundary crossing needed). runBuild read the file, for the plug-ins it
  // names (builder/plugins.mjs), and left it in state.siteConfig.
  config: {
    expected: [],
    runOnMain: true,
    execute(_, ctx, state) {
      const config = state.siteConfig;
      if (ctx.opts.baseurl != null) config.baseurl = ctx.opts.baseurl;
      if (ctx.opts.url != null) config.url = ctx.opts.url;
      // Every consumer joins these with a path that starts with "/", so a
      // trailing slash or a missing leading one would double or lose a separator.
      config.baseurl = normalizeBaseurl(config.baseurl);
      config.url = String(config.url ?? "").replace(/\/+$/, "");
      // A site has the search only where its theme has a search box, or where it asks for it.
      config.search_enabled ??= !!state.theme.search;
      // Read here so that a value that is none of theirs fails before any work.
      outputsOf(config);
      sourceFoldersOf(config);
      // A site with no _book.yml has no book, so no PDF tree unless it asks for one.
      config.also_build_pdf ??= existsSync(path.join(ctx.srcRoot, "_book.yml"));
      return { config };
    },
    // What each plug-in sends its lane handlers (builder/plugins.mjs,
    // broadcast): sent before this task is marked done, so it is queued on
    // every lane before one can claim a task that reads it. The twinBASIC
    // plug-in's is what its packTests packs.
    // And the highlighting settings, which every lane's warmInit and the book's
    // pieces read (highlight.mjs, book/typeset/volumes.mjs), and the source folders
    // with pages, whose diagrams the dot task renders too.
    submit({ config }, state, scheduler) {
      for (const plugin of state.plugins) {
        for (const [key, value] of Object.entries(plugin.broadcast?.(config) ?? {})) {
          scheduler.pool.broadcastTaskData(key, packShared(value));
        }
      }
      scheduler.pool.broadcastTaskData("highlight", packShared(config.highlight ?? null));
      const pageFolders = sourceFoldersOf(config).filter((f) => f.pages);
      scheduler.pool.broadcastTaskData("pageFolders", packShared(pageFolders));
    },
  },

  // Starts the git process whose answer the book's title page states, and does
  // not wait for it: bookPayload does, long after it has answered. On Windows
  // a git takes a few tenths of a second to start, and up to two seconds while
  // the lanes boot; as a lane task it held a lane for that long, for no work of
  // the lane's. After dispatch, so that the process starts once the main
  // thread's way to the first render is behind it. A build that writes no PDF
  // (--serve, --no-pdf, --dry-run) starts none.
  buildInfo: {
    expected: ["dispatch"],
    runOnMain: true,
    execute(_, ctx, state) {
      const started = Date.now();
      state.buildInfoPending = ctx.opts.dryRun || skipsPdf(ctx, state) ? null : captureBuildInfo();
      return state.buildInfoPending ? { started } : null;
    },
    // The chart's "git log" bar.
    submit(out, state, scheduler) {
      if (out) chartProcess(scheduler, "git:log", state.buildInfoPending, out.started);
    },
  },

  // The theme's stylesheet (builder/theme.mjs, styles): each of its sources is
  // compiled in a lane task of its own, scssSource:i. The docs theme's two, light
  // and dark, take some 700 ms one after the other.
  // After discoverList, as every early lane task is, so that the first lanes read
  // the source tree.
  scssPlan: {
    expected: ["discoverList"],
    runOnMain: true,
    execute(_, ctx, state) {
      return themeStyles(state.theme, ctx.srcRoot);
    },
    submit(styles, _state, scheduler) {
      fanOut(scheduler, {
        from: "scssPlan",
        prefix: "scssSource",
        handler: "scssSource",
        payloads: styles?.sources.map((source) => ({ source, loadPaths: styles.loadPaths })) ?? [],
        joins: ["scss"],
        ganttSection: "Seeds",
        describe: (p) => [p.source],
      });
    },
  },

  // Joins the compiled sources and writes the stylesheet to _site/ and
  // _site-offline/. Depends on prepDest so the output dirs exist (prepDest
  // cleans them first). A theme with no styles has none.
  scss: {
    expected: ["scssPlan", "prepDest"],
    runOnMain: true,
    async execute({ scssPlan: styles, ...inputs }, ctx, state) {
      if (!styles) return { scssResult: { compiled: false } };
      const parts = styles.sources.map((_, i) => inputs[`scssSource:${i}`]);
      if (parts.some((p) => p.failed)) {
        return { scssResult: { compiled: false, failed: true } };
      }
      const combined = parts.map((p) => p.css).join("\n");
      if (ctx.opts.dryRun) {
        return { scssResult: { compiled: true, css: combined } };
      }

      const { rel } = styles;
      const baseurl = String(state.site.config.baseurl || "");
      const online = baseurl
        ? combined.replace(/url\((["']?)\/(?!\/)([^)"']*)\1\)/g, (_, q, rest) => `url(${q}${baseurl}/${rest}${q})`)
        : combined;
      const dest = path.join(ctx.destRoot, rel);
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, online, "utf8");

      const skipOffline = skipsOffline(ctx, state);
      let offlineMisses = 0;
      // The offline stylesheet, as the offline archive takes it (archivePlan).
      let offlineFile = null;
      if (!skipOffline) {
        const offlineState = {
          sitePaths: state.sitePaths,
          caches: { rawResolution: new Map(), seg: new Map(), result: new Map() },
          baseurl: normalizeBaseurl(baseurl),
        };
        const { css: offlineCss, misses } = deriveOfflineCss(online, rel, offlineState);
        offlineMisses = misses;
        const offDest = path.join(ctx.destRoot + "-offline", rel);
        await fs.mkdir(path.dirname(offDest), { recursive: true });
        await fs.writeFile(offDest, offlineCss, "utf8");
        offlineFile = { name: rel, size: Buffer.byteLength(offlineCss, "utf8") };
      }
      return { scssResult: { compiled: true, css: combined }, offlineMisses, offlineFile };
    },
    submit() {},
  },

  // Stale DOT/Graphviz SVG regeneration. WASM-based; no headless browser,
  // no in-tree patches. Runs on a worker as a seed so the Graphviz.load()
  // WASM init (~50 ms) hides behind the main spine.
  dot: {
    expected: ["discoverList"],
    handler: "dot",
    submit(out, state) {
      const known = new Set(state.staticFiles.map((f) => f.srcRel));
      for (const f of out.dotStats.svgFiles ?? []) {
        if (!known.has(f.srcRel)) state.staticFiles.push(f);
      }
    },
  },

  // Clean and recreate the trees the run writes: the online tree, and
  // <dest>-offline and <dest>-pdf when their passes run. A build with
  // --no-offline --no-pdf leaves the online tree alone; destinationTrees says
  // what happens to a skipped sibling. Deferred to after dispatch so the wipe
  // doesn't contend with discover's source-file reads. Joined by write and
  // searchData.
  prepDest: {
    expected: ["dispatch"],
    runOnMain: true,
    async execute(_, ctx, state) {
      const { roots, gone } = destinationTrees(ctx.destRoot, {
        skipOffline: skipsOffline(ctx, state),
        skipPdf: skipsPdf(ctx, state),
        serve: !!ctx.opts.serve,
      });
      await prepareDestinations(roots, ctx.opts.dryRun, gone);
      return {};
    },
    submit() {},
  },

  // Pre-create all page output directories while render workers are busy.
  // Lets writePages skip mkdir entirely — pure writeFile.
  prepPageDirs: {
    expected: ["prepDest"],
    runOnMain: true,
    async execute(_, ctx, state) {
      if (ctx.opts.dryRun) return {};
      const skipOffline = skipsOffline(ctx, state);
      const offlineRoot = skipOffline ? null : ctx.destRoot + "-offline";
      await preparePageDirs(state.pages, state.staticFiles, ctx.destRoot, offlineRoot);
      return {};
    },
    submit() {},
  },

  // Theme CSS load. Reads the site's highlighting themes and generates the
  // highlight stylesheet; does NOT init Shiki WASM (unneeded on main
  // since no code blocks are rendered here). Workers init their own full
  // highlighter instances independently. Runs after config so it sits in
  // the discover I/O window; chains to loadData for the same reason.
  highlighterInit: {
    expected: ["config"],
    runOnMain: true,
    async execute({ config: { config } }) {
      const theme = await loadHighlightTheme(config.highlight);
      return { highlightCss: theme.css };
    },
    submit(out, state) {
      state.site.highlightCss = out.highlightCss;
    },
  },

  // On-demand per-worker Shiki initializer. Workers execute it the first
  // time they claim a render chunk (per-worker dep in the SAB).  Once a
  // worker has run it, the highlighter persists in module scope across
  // init messages, so survives_reset lets rebuilds skip it.
  warmInit: {
    expected: ["discoverList"],
    on_demand: true,
    unique_per_worker: true,
    run_when_idle: true,
    survives_reset: true,
    handler: "warmInit",
    submit() {},
  },

  // On-demand per-worker render environment init: unpacks the shared
  // payload, reconstructs link-table Maps, instantiates markdown-it.
  // Depends on dispatch (sharedSAB must exist) and warmInit (Shiki
  // must be loaded). Moves the hidden first-chunk init cost off the
  // render hot path.
  renderEnvInit: {
    expected: ["dispatch"],
    perWorkerDeps: ["warmInit"],
    on_demand: true,
    unique_per_worker: true,
    handler: "renderEnvInit",
    submit() {},
  },

  // Barrier: all render:i deltas merged into state.pages (renderedContent
  // available). Dep count is set to N by dispatch.submit(); each render:i
  // completion decrements via the SAB successor edge. Tasks that only
  // need renderedContent (not page HTML on disk) depend on this.
  //
  // The SAB dep count alone does NOT make this a barrier over the
  // *submits* -- see dispatch.submit, which populates `expected`.
  renderJoin: {
    expected: [], // populated by dispatch.submit
    on_demand: true,
    runOnMain: true,
    execute(_inputs, _ctx, state) {
      // This barrier's entire meaning is "every page now has
      // renderedContent". Its consumers -- the search index, the PDF
      // book -- skip a page that has none rather than fail, so one that
      // slipped through would vanish from their output without a word.
      // That is precisely how the missing-expected-list bug stayed
      // hidden. Assert the claim once, here, where it is made.
      const missing = state.pages.filter((p) => typeof p.renderedContent !== "string");
      if (missing.length) {
        throw new Error(
          `${missing.length} of ${state.pages.length} pages have no renderedContent ` +
            `(${missing
              .slice(0, 5)
              .map((p) => p.destPath)
              .join(", ")}` +
            `${missing.length > 5 ? ", ..." : ""}). A render chunk's submit() did not run ` +
            `before the barrier -- see the expected-list wiring in dispatch.submit().`,
        );
      }
      return {};
    },
    submit() {},
  },

  // Barrier: all per-chunk flush:i tasks have written their pages to disk.
  // Dep count is set to N by dispatch.submit(); each flush:i completion
  // decrements via the SAB successor edge. Aggregates the per-chunk write
  // stats from all flush:i results.
  flushJoin: {
    expected: [], // populated by dispatch.submit
    on_demand: true,
    runOnMain: true,
    execute(inputs) {
      let written = 0,
        offlineWritten = 0,
        offlineMisses = 0,
        markdownWritten = 0;
      const offlineFiles = [];
      for (const [name, r] of Object.entries(inputs)) {
        // Asserted, not defaulted. A flush result that never arrived
        // would otherwise contribute zero and the totals would simply
        // read low -- a number nobody can tell apart from a smaller
        // site.
        if (!r || typeof r.written !== "number") {
          throw new Error(`flushJoin: ${name} produced no write stats; the page count ` + `would silently read low`);
        }
        written += r.written;
        offlineWritten += r.offlineWritten ?? 0;
        offlineMisses += r.offlineMisses ?? 0;
        markdownWritten += r.markdownWritten ?? 0;
        if (r.offlineFiles) offlineFiles.push(...r.offlineFiles);
      }
      return { written, offlineWritten, offlineMisses, markdownWritten, offlineFiles };
    },
    submit() {},
  },

  // ── Main-thread spine ─────────────────────────────────────────────────────

  // The source tree's inventory, in three steps (discover.mjs), of which the
  // lanes do the middle one, where every file is opened. discoverList lists
  // the tree and cuts the listing into pieces; each discoverRead:i reads its
  // piece's pages and parses their frontmatter, sizes its static files and
  // reads its picture pairs' headers (discover-read.mjs); discover puts the
  // results together and checks them.
  //
  // The pieces are the first thing a lane takes: a lane runs one after the
  // first stage of its boot alone (cpu-worker.mjs), and the lane tasks that
  // would otherwise be READY before the pieces exist wait for this task, so
  // that the first lanes up are free for the pieces. The listing takes a few
  // hundredths of a second, less than a lane takes to start.
  discoverList: {
    expected: ["config"],
    runOnMain: true,
    async execute({ config: { config } }, ctx) {
      const ignore = config.exclude ?? [];
      const listing = await listSources(ctx.srcRoot, ignore);
      const { files, pageFiles } = await listSourceFolders(ctx.srcRoot, sourceFoldersOf(config), ignore);
      const extra = [...(config.bundle_extra ?? []), ...files];
      return cutPieces(listing, discoverPieces(ctx.workerCount), extra, pageFiles);
    },
    submit(out, _state, scheduler) {
      fanOut(scheduler, {
        from: "discoverList",
        prefix: "discoverRead",
        handler: "discoverRead",
        payloads: out.pieces,
        joins: ["discover"],
        ganttSection: "Spine",
        priority: 3,
        describe: (p) => [
          `${p.pageRels.length + p.pageFiles.length} pages from ${p.pageRels[0]}, ${p.statSrcs.length} static files`,
        ],
      });
    },
  },

  discover: {
    expected: ["config", "discoverList"],
    runOnMain: true,
    execute(inputs, ctx, state) {
      const { config } = inputs.config;
      const plan = inputs.discoverList;
      const results = plan.pieces.map((_, i) => {
        const result = inputs[`discoverRead:${i}`];
        // Asserted: a piece missing here would quietly drop its pages from the site.
        if (!result) throw new Error(`discover: piece ${i} of the source tree never arrived`);
        for (const w of result.warnings) console.warn(w);
        return result;
      });
      const { pages: found, staticFiles, pictureSizes } = assemble(ctx.srcRoot, plan, results);
      // One page to a path in the site, by which its text is found below, and one to a URL.
      assertOneSourceEach(found, "srcRel");
      const pages = givePageUrls(state.plugins, found, config);
      assertOneSourceEach(pages, "destPath");
      assertOneSourceEach(staticFiles);
      // Everything discover() could not parse frontmatter from is about to
      // be copied verbatim into a public tree. `exclude:` is a denylist and
      // only refuses what someone named in advance, so the allowlist runs
      // here -- before any write, while the source path is still in hand.
      const policy = publishPolicyFor(config);
      const strays = unpublishableSourceFiles(staticFiles, policy);
      if (strays.length) {
        throw new Error(
          formatPublishRefusal(strays, { surface: "source", label: ctx.srcRoot, src: projectRel(ctx.srcRoot) }),
        );
      }
      // A light picture is shown only in place of its dark one (theme-pictures.mjs), so one
      // with no dark picture beside it would never be shown.
      const unpaired = unpairedLightPictures(staticFiles.map((s) => s.srcRel));
      if (unpaired.length) {
        throw new Error(
          `${unpaired.length} light picture(s) with no dark picture beside them; ` +
            `X.light.png needs X.png in the same folder:\n${unpaired.map((r) => `  ${r}`).join("\n")}`,
        );
      }
      // Where each page's text is in the buffers the pieces' lanes packed
      // (packPageText), for the render chunks' payloads (dispatch.submit).
      const pageText = { sabs: results.map((r) => r.text.sab), at: new Map() };
      for (const [piece, r] of results.entries()) {
        for (const [i, page] of r.pages.entries()) {
          pageText.at.set(page.srcRel, [piece, r.text.spans[2 * i], r.text.spans[2 * i + 1]]);
        }
      }
      return { pages, staticFiles, config, pictureSizes, pageText };
    },
    submit(out, state, scheduler) {
      // The render lanes read the pages' text from these; a chunk is claimed
      // long after, and its handler waits for the message as for any task data.
      for (const [i, sab] of out.pageText.sabs.entries()) scheduler.pool.broadcastTaskData(`pageText:${i}`, sab);
      state.pageTextAt = out.pageText.at;
      state.pages = out.pages;
      state.staticFiles = out.staticFiles;
      state.site.config = out.config;
      state.site.pictureSizes = out.pictureSizes;
      for (const p of out.pages) state.pageByDest.set(p.destPath, p);
    },
  },

  // Download third-party images (YouTube poster frames, GitHub
  // user-attachment screenshots) into the committed source tree so the
  // rendered site contacts nobody. Same shape as `dot`: idempotent,
  // writes into <srcRoot>/assets/, and hands newly created files to the
  // static-file copy pass. CI never fetches -- see vendor-assets.mjs.
  vendorAssets: {
    expected: ["discover"],
    runOnMain: true,
    async execute(_, ctx, state) {
      // CI must never download: an author who wrote the markdown but
      // forgot to commit the image would otherwise get a green build
      // while the site went on hotlinking a third party. Explicit flags
      // win; otherwise presence of $CI decides.
      const allowFetch = ctx.opts.fetchAssets ?? !process.env.CI;
      return await vendorAssets(ctx.srcRoot, state.pages, {
        baseurl: String(state.site.config.baseurl || ""),
        allowFetch,
      });
    },
    submit(out, state) {
      state.site.vendoredVideos = out.videos;
      state.site.vendoredImages = out.images;
      const known = new Set(state.staticFiles.map((f) => f.srcRel));
      for (const f of out.files) {
        if (!known.has(f.srcRel)) state.staticFiles.push(f);
      }
      if (out.failed > 0) failBuild();
    },
  },

  nav: {
    expected: ["discover"],
    runOnMain: true,
    execute(_, _ctx, state) {
      const { navTree } = computeNav(state.pages, state.site.config);
      state.site.navTree = navTree;
      return {};
    },
    submit() {},
  },

  // What the theme's pages have in common (builder/theme.mjs, prepare), made
  // once: the docs theme's sidebar, header and icons.
  buildInit: {
    expected: ["nav"],
    runOnMain: true,
    execute(_, _ctx, state) {
      return { themeData: state.theme.prepare?.({ site: state.site, staticFiles: state.staticFiles }) ?? {} };
    },
    submit() {},
  },

  // Link-table build + markdown-it assembly + site-level SEO constants
  // (seoSiteTitle / seoLogoUrl). Only needs discover (pages + config +
  // staticFiles). Per-page SEO fields are computed on render workers in
  // computeChunkSeo, between renderPhase and the theme's page.
  markdownInit: {
    // deriveRedirects is here for the counts registry alone: {{tbdocs:redirectStubs}}
    // is derived from the stub set, and nothing else on this task needs it.
    // A plug-in's packing task (packs, builder/plugins.mjs) is not here: the files it
    // packs are named now and sized later, by downloadSizes, for the few pages that
    // state one.
    expected: ["discover", "vendorAssets", "deriveRedirects"],
    runOnMain: true,
    async execute({ deriveRedirects: { stubs } }, ctx, state) {
      const linkTables = buildLinkTables(state.pages);
      const baseurl = String(state.site.config.baseurl || "");
      const staticFileSet = new Set(state.staticFiles.map((s) => s.srcRel));

      // Derived here, on main, because a count has to exist before any page
      // renders -- and validated here for the same reason. An unknown name
      // cannot be an error inside the substitution rule: markdown-it emits an
      // unrecognised inline verbatim, so the rule would publish the typo to
      // readers rather than fail. See counts.mjs. The validation masks code
      // with the site's parser, so it follows the parser's creation.
      state.site.counts = deriveCounts(state, { redirectStubs: stubs.length, plugins: state.plugins });
      state.site.markdown = createMarkdownIt({
        highlighter: null,
        linkTables,
        baseurl,
        staticFiles: staticFileSet,
        pictureSizes: state.site.pictureSizes,
        vendoredVideos: state.site.vendoredVideos,
        vendoredImages: state.site.vendoredImages,
        counts: state.site.counts,
        ...markdownSettings(state.site.config),
        controls: !!state.theme.controls,
        termPrefixes: state.site.config.search?.term_entries ?? [],
      });
      await useMarkdownModules(state.site.markdown, markdownModulesOf(state.plugins), state.site.config);
      // The downloads' sizes, for the placeholders the pre-render rewrites expand
      // ({{tbdocs:size:...}}, and the packing plug-in's texts). The files a plug-in's tasks write
      // into the online tree (onlineFiles) are named only to refuse them, each with the
      // plug-in's reason; dispatch puts them in the tree's index.
      // The files a plug-in packs (packs: the twinBASIC plug-in's package test projects) are
      // named, by the plug-in, and not yet sized: a lane may still be packing them. The pages
      // that state one of their sizes are the late pages, whose render chunks wait for
      // downloadSizes (dispatch). The names are kept for dispatch, which puts the same files
      // in the online tree. The twinBASIC plug-in lists its folders for them: a few dozen
      // synchronous file calls, on the way to the first render.
      const packer = packerOf(state.plugins);
      state.site.packedRels = packer?.packs.rels({ config: state.site.config, srcRoot: ctx.srcRoot }) ?? [];
      state.site.onlineFiles = onlineFilesOf(state.plugins, { config: state.site.config, srcRoot: ctx.srcRoot });
      const textNames = Object.keys(packer?.packs.texts ?? {});
      const downloads = deriveDownloads(state, {
        packed: state.site.packedRels,
        texts: textNames,
        online: state.site.onlineFiles,
      });
      const {
        problems: badNames,
        sizes,
        packedArgs,
        textRefs,
        late,
      } = checkPlaceholders(state.pages, state.site.counts, downloads, state.site.markdown);
      if (badNames.length) {
        throw new Error(`bad {{tbdocs:...}} placeholder in ${badNames.length} place(s):\n\n` + badNames.join("\n\n"));
      }
      // Only what the pages ask for goes to the workers.
      state.site.downloads = { sizes, textNames, texts: null };
      state.site.markdown.downloads = state.site.downloads;
      state.site.packedArgs = packedArgs;
      state.site.textRefs = textRefs;
      state.site.latePages = late;

      state.site.linkTablesSerialized = serializeLinkTables(linkTables);
      const { seoSiteTitle, seoLogoUrl } = computeSiteSeo(state.site.config, state.site.markdown);
      state.site.seoSiteTitle = seoSiteTitle;
      state.site.seoLogoUrl = seoLogoUrl;
      return {};
    },
    submit() {},
  },

  // The sizes of the files a plug-in packed (packs, builder/plugins.mjs), for the late
  // pages: those that state one ({{tbdocs:size:...}}) or hold a text the plug-in makes of
  // them (packs.texts), which markdownInit named. The render chunks that hold one
  // wait for this task (dispatch), and read what it broadcasts; every other chunk renders
  // without it. So the pack is on no page's path but theirs, and a lane does it at any time
  // before they render. composeTasks adds the packing task to `expected`; with no plug-in
  // that packs, nothing is packed.
  downloadSizes: {
    expected: ["markdownInit"],
    runOnMain: true,
    execute(inputs, ctx, state) {
      const packer = packerOf(state.plugins);
      const pack = packer ? inputs[packer.packs.task] : null;
      if (pack?.failed) throw new Error(`plug-in ${packer.name}: its files were not packed: ${pack.error}`);
      state.site.downloads = packedDownloads({
        sizes: state.site.downloads.sizes,
        packedArgs: state.site.packedArgs,
        textRefs: state.site.textRefs,
        textNames: state.site.downloads.textNames,
        makeText: (name, page) =>
          packer.packs.texts[name]({
            packed: pack?.packed ?? [],
            config: state.site.config,
            srcRoot: ctx.srcRoot,
            ...page,
          }),
        packed: pack?.packed ?? [],
      });
      state.site.markdown.downloads = state.site.downloads;
      return packShared(state.site.downloads);
    },
    // Before the task is marked done, so the data is queued on every lane
    // before one can claim a chunk that waits for it.
    submit(sab, _state, scheduler) {
      scheduler.pool.broadcastTaskData("downloads", sab);
    },
  },

  loadData: {
    expected: ["highlighterInit"],
    runOnMain: true,
    async execute(_, ctx, state) {
      const data = await loadData(ctx.srcRoot);
      state.site.data = data;
      state.site.bookData = data.book ?? null;
      return {};
    },
    submit() {},
  },

  // Mutates bookData._chapters with refs into state.pages. Identity-critical:
  // the same page objects must be read by bookAssemble later (after renderPhase
  // fills in renderedContent on those same objects). Deferred to after
  // deriveSitemap so it runs while the main thread is idle waiting for workers.
  resolveBookChapters: {
    expected: ["deriveSitemap"],
    runOnMain: true,
    execute(_, _ctx, state) {
      resolveBookChapters(state.site.bookData, state.pages);
      return {};
    },
    submit() {},
  },

  // Can run in parallel with nav/markdownInit -- only needs pages + config,
  // both available after discover. The layout-based filter (not p.html)
  // lets this run before the pages are templated.
  deriveRedirects: {
    expected: ["discover"],
    runOnMain: true,
    execute(_, _ctx, state) {
      return { stubs: deriveRedirectStubs(state.pages, state.site) };
    },
    submit(out, state) {
      // linkJoin needs the stub set: redirect stubs are excluded from
      // the sitemap / search / canonical checks, and the build knows
      // exactly which pages it generated as stubs -- the standalone
      // script has to sniff for a meta refresh instead.
      state.checkStubs = out.stubs;
    },
  },

  // Deferred to after dispatch so it runs while the main thread is idle
  // waiting for render workers, rather than contending during the spine.
  deriveSitemap: {
    expected: ["dispatch"],
    runOnMain: true,
    execute(_, _ctx, state) {
      return { urls: deriveSitemapUrls(state.pages, state.site) };
    },
    submit() {},
  },

  // ── Render fan-out ─────────────────────────────────────────────────────────

  // Slices state.pages into chunks and dynamically registers render:0..N
  // worker tasks plus a renderJoin barrier.
  dispatch: {
    // buildInfo is not here: the book's title page alone states the commit, so
    // bookPayload waits for it. Its git process takes up to 0.6 s in a
    // one-off build on Windows, and every render waited for it. The buildInfo
    // task waits for this one, only to start the process after it.
    expected: ["nav", "buildInit", "dot", "deriveRedirects", "markdownInit", "loadData"],
    runOnMain: true,
    async execute(
      { buildInit: { themeData }, dot: _dotSignal, markdownInit: _markdownInitSignal, deriveRedirects: { stubs } },
      ctx,
      state,
    ) {
      void _dotSignal; // dependency signal only -- static files already appended in dot.submit
      void _markdownInitSignal; // dependency signal only -- markdown + linkTablesSerialized + seoSiteTitle/seoLogoUrl already on state.site
      // What a plug-in's part of a page's render needs of the other pages, which a
      // worker's chunk may not hold: stamp it here (pageData, builder/plugins.mjs).
      for (const plugin of state.plugins) {
        for (const [page, data] of plugin.pageData?.({ pages: state.pages }) ?? []) {
          page.pluginData = { ...page.pluginData, [plugin.name]: data };
        }
      }
      const chunks = chunkPages(state.pages, ctx.workerCount);
      // An offline tree that shows the pictures' PNGs (picture_svg.offline false) holds no
      // picture SVG either: each is added to offline_exclude, on the config every consumer of
      // that list reads -- the trees' inventories, the offline copy, the workers' payload --
      // so they all leave the same files out.
      const staticSrcRels = new Set(state.staticFiles.map((f) => f.srcRel));
      if (!pictureSvgOutputs(state.site.config).offline) {
        const pictureSvgs = state.staticFiles.filter((f) => isPictureSvg(f.srcRel, staticSrcRels));
        state.site.config.offline_exclude = [
          ...(Array.isArray(state.site.config.offline_exclude) ? state.site.config.offline_exclude : []),
          ...pictureSvgs.map((f) => f.destRel.replaceAll("\\", "/")),
        ];
      }
      // Nor does it hold the theme's assets that only an online page reads.
      state.site.config.offline_exclude = [
        ...(Array.isArray(state.site.config.offline_exclude) ? state.site.config.offline_exclude : []),
        ...onlineOnlyAssets(state.theme),
      ];
      const excludePatterns = Array.isArray(state.site.config?.offline_exclude)
        ? state.site.config.offline_exclude.map(String)
        : [];
      // The files the plug-ins' tasks write late (onlineFiles) or pack (packs)
      // are in the online tree from here on, and only there: its index and the
      // publish allowlist's sweep need the paths now. The offline tree holds no
      // copy, so a link to one there goes to the website (computeWebsiteUrl).
      // markdownInit named them.
      const pluginFiles = [...state.site.onlineFiles.map((f) => f.rel), ...state.site.packedRels];
      // So is the offline archive, on a site that offers it (offline-archive-step.mjs, site_path).
      const archiveRel = archiveRelOf(state.site.config);
      // And the book's files, where the site offers them (book.mjs, bookSiteFolder).
      const bookFolder = skipsBook(ctx, state) ? null : bookSiteFolder(state.site.bookData);
      state.bookRels = bookFolder === null ? [] : bookFiles(state.site.bookData).map((f) => `${bookFolder}/${f}`);
      const lateFiles = [...pluginFiles, ...(archiveRel === null ? [] : [archiveRel]), ...state.bookRels];
      // And each page's markdown copy, which the render lanes write beside the page
      // (markdown-copy.mjs). The publish allowlist refuses a .md file anywhere else.
      const outputs = outputsOf(state.site.config);
      const markdownCopies = outputs.markdownCopies
        ? state.pages.map(markdownCopyRel).filter((rel) => rel !== null)
        : [];
      // The theme's assets, its stylesheet, and the highlighting's.
      state.themeAssets = themeAssets(state.theme, state.staticFiles);
      const themeAssetRels = [
        ...state.themeAssets.map((a) => a.rel),
        ...[highlightCssRel(state.site.config), themeStyles(state.theme, ctx.srcRoot)?.rel].filter(Boolean),
      ];
      // What the theme adds to each tree (builder/theme.mjs, files).
      const themeFiles = {
        online: Object.keys(state.theme.files?.online ?? {}),
        offline: Object.keys(state.theme.files?.offline ?? {}),
      };
      // sitePaths is what the offline tree holds.
      const sitePaths = buildSitePathsSync(state.pages, state.staticFiles, excludePatterns, stubs, [
        ...themeAssetRels,
        ...themeFiles.offline,
      ]);
      state.sitePaths = sitePaths;
      const skipOffline = skipsOffline(ctx, state);

      // Everything deriveTreeRels needs is settled at this point: pages
      // from discover, stubs from deriveRedirects, staticFiles after dot
      // and vendorAssets have appended theirs, and the theme assets right
      // above. Two consumers below share it.
      const common = {
        pages: state.pages,
        staticFiles: state.staticFiles,
        stubs,
        themeAssetRels,
        themeFiles,
        excludePatterns,
        onlineOnlyRels: [...lateFiles, ...markdownCopies],
        outputs,
      };
      const treeNames = skipOffline ? ["online"] : ["online", "offline"];
      const treeRels = new Map(treeNames.map((w) => [w, deriveTreeRels(w, common)]));
      // What the offline tree's links to a file only the website holds are
      // resolved against.
      const onlineSitePaths = new Set(treeRels.get("online").map((rel) => `/${rel}`));
      state.onlineSitePaths = onlineSitePaths;

      // Second enforcement point for the publish allowlist, over the
      // inventory each tree will actually receive. The source sweep in
      // `discover` cannot see any of this: redirect stubs, vendored theme
      // assets and the generated auxiliaries (sitemap.xml,
      // search-data.json) are all minted by the build, not found in docs/.
      // Runs unconditionally, not under --check: a build with checks off
      // is exactly when nothing else is watching.
      const policy = publishPolicyFor(state.site.config, { generated: [...lateFiles, ...markdownCopies] });
      for (const [which, rels] of treeRels) {
        const strays = unpublishableTreePaths(rels, policy);
        if (strays.length) {
          throw new Error(
            formatPublishRefusal(strays, {
              surface: "tree",
              label: `the ${which} tree`,
              src: projectRel(ctx.srcRoot),
            }),
          );
        }
      }

      // --check: what each output tree will receive, derived from the
      // build's own records. This is the treeIndex step, computed here
      // rather than as its own task because the workers can only be
      // handed data that goes into dispatch's shared payload -- it is
      // packed and broadcast in submit() below.
      const checkTrees = ctx.opts.check && !ctx.opts.dryRun ? {} : null;
      if (checkTrees) {
        // Only the online tree carries a base path. The offline tree's
        // links are all relative after the rewrite, which is why the
        // deploy workflow passes --base-path to the online pass alone.
        checkTrees.online = {
          rels: treeRels.get("online"),
          baseurl: String(state.site.config.baseurl || ""),
        };
        if (!skipOffline) {
          checkTrees.offline = { rels: treeRels.get("offline"), baseurl: "" };
        }
        state.checkTrees = checkTrees;
      }
      // The SVGs the renderer may inline: not the pictures' (isPictureSvg), which are images
      // like their PNGs and would otherwise travel to every worker, a few hundred KB each.
      const svgContentsMap = Object.create(null);
      for (const f of state.staticFiles) {
        if (f.srcRel.endsWith(".svg") && !isPictureSvg(f.srcRel, staticSrcRels)) {
          try {
            svgContentsMap[f.srcRel] = await fs.readFile(f.srcPath, "utf8");
          } catch {}
        }
      }
      const shared = {
        siteData: {
          config: state.site.config,
          seoSiteTitle: state.site.seoSiteTitle,
          seoLogoUrl: state.site.seoLogoUrl,
          // Each page's part of the nav tree is cut from it, in both trees.
          navTree: state.site.navTree,
        },
        // The theme's page module (builder/theme.mjs), and what its prepare made.
        themePage: state.theme.page,
        controls: !!state.theme.controls,
        themeData,
        linkTablesData: state.site.linkTablesSerialized,
        staticFilesArr: state.staticFiles.map((f) => f.srcRel),
        baseurl: String(state.site.config.baseurl || ""),
        sitePathsArr: [...sitePaths],
        onlineSitePathsArr: skipOffline ? [] : [...onlineSitePaths],
        offlineExcludePatterns: excludePatterns,
        skipOffline,
        svgContentsMap,
        checkTrees,
        // Plain objects, not Maps -- packShared serialises to JSON.
        vendoredVideosObj: Object.fromEntries(state.site.vendoredVideos ?? []),
        vendoredImagesObj: Object.fromEntries(state.site.vendoredImages ?? []),
        pictureSizes: state.site.pictureSizes ?? {},
        counts: state.site.counts,
        // As they are now: the static files' sizes, or everything if downloadSizes has run.
        downloads: state.site.downloads,
        latePages: state.site.latePages,
        // The plug-ins' render modules (builder/plugins.mjs, render), which renderEnvInit imports.
        renderModules: state.plugins.filter((p) => p.render).map((p) => ({ name: p.name, url: p.render })),
        // And their markdown-it rules (markdown), which it puts on its parser, as markdownInit did.
        markdownModules: markdownModulesOf(state.plugins),
      };
      const sharedSAB = packShared(shared);
      // The chunks that hold a late page (markdownInit), which wait for downloadSizes.
      const latePages = new Set(state.site.latePages);
      const lateChunks = chunks.flatMap((chunk, i) => (chunk.some((p) => latePages.has(p.srcRel)) ? [i] : []));
      return { chunks, sharedSAB, lateChunks };
    },
    submit(out, state, scheduler) {
      const N = out.chunks.length;
      const views = scheduler._views;
      const idMap = scheduler._idMapping;
      const renderJoinIdx = idMap.nameToIdx.get("renderJoin");
      const flushJoinIdx = idMap.nameToIdx.get("flushJoin");
      const renderEnvInitIdx = idMap.nameToIdx.get("renderEnvInit");
      const prepPageDirsIdx = idMap.nameToIdx.get("prepPageDirs");

      // Phase 17: pre-allocate searchChunks so each render:i.submit() can
      // assign by chunk index regardless of completion order.  After
      // renderJoin fires, scheduler.state.searchChunks[0..N-1] holds every
      // worker's per-chunk entries in pages-order.
      scheduler.state.searchChunks = new Array(N);
      // By chunk likewise: the entries' settle keys (search.mjs, entryKeys),
      // and the same entries as each lane packed them for search-data.json
      // and the index's lanes (packSearchEntries).
      scheduler.state.searchKeys = new Array(N);
      scheduler.state.searchPacked = new Array(N);
      scheduler.state.checkChunks = [];
      // linkJoin compares against this: a chunk that never arrived would
      // otherwise mean the link check quietly examined fewer pages and
      // still reported a clean pass.
      scheduler.state.checkChunkCount = N;

      // 1. Allocate 2N slots from the generic pool.
      const renderBase = allocDynamicSlots(views, idMap, N);
      const flushBase = allocDynamicSlots(views, idMap, N);

      // 2. Write metadata into the SAB.
      for (let i = 0; i < N; i++) {
        writeTaskMeta(views, renderBase + i, {
          handlerIdx: HANDLERS.render,
          perWorkerDeps: [renderEnvInitIdx],
        });
        writeTaskMeta(views, flushBase + i, {
          handlerIdx: HANDLERS.flush,
          priority: 1,
        });
      }

      // 3. Wire edges: render:i → [renderJoin, flush:i],
      //                flush:i  → [flushJoin].
      const edges = [];
      for (let i = 0; i < N; i++) {
        edges.push({ from: renderBase + i, to: [renderJoinIdx, flushBase + i] });
        edges.push({ from: flushBase + i, to: [flushJoinIdx] });
      }
      wireDynamicEdges(views, edges);

      // Append prepPageDirs → flush:0..N-1 (so flush:i waits until the
      // output dirs exist; prepPageDirs already has writeAssets as a
      // static successor, so use the append helper).
      const prepPageDirsToFlush = [];
      for (let i = 0; i < N; i++) prepPageDirsToFlush.push(flushBase + i);
      appendDynamicSuccessors(views, [{ from: prepPageDirsIdx, to: prepPageDirsToFlush }]);

      // 4. Set dep counts and pinning. The two barriers go through
      //    registerBarrier so the dep count cannot be written without
      //    the matching `expected` list -- see its comment.
      for (let i = 0; i < N; i++) {
        setDepCount(views, flushBase + i, 2); // gated on render:i + prepPageDirs
        Atomics.store(views.pinnedTo, flushBase + i, renderBase + i);
        views.flags[flushBase + i] |= F_PIN_TO_PRED;
      }

      // A chunk that holds a late page waits for downloadSizes, unless that has
      // run. It is a main-thread task and so is this submit, so it cannot finish
      // between the look at its status and the edge.
      const sizesIdx = idMap.nameToIdx.get("downloadSizes");
      const waiting = Atomics.load(views.status, sizesIdx) === DONE ? [] : out.lateChunks;
      if (waiting.length) {
        for (const i of waiting) setDepCount(views, renderBase + i, 1);
        appendDynamicSuccessors(views, [{ from: sizesIdx, to: waiting.map((i) => renderBase + i) }]);
      }
      const waits = new Set(waiting);

      // 5. Register names + task defs on the main-thread scheduler so
      //    _onWorkerDone can look up consolidate/ganttSection/submit and
      //    _assembleInputs can resolve flushJoin's expected list.
      for (let i = 0; i < N; i++) {
        const rName = `render:${i}`;
        idMap.nameToIdx.set(rName, renderBase + i);
        idMap.idxToName[renderBase + i] = rName;
        scheduler.tasks.set(rName, {
          expected: waits.has(i) ? ["downloadSizes"] : [],
          consolidate: true,
          ganttSection: "Render",
          // Only consulted by the stall watchdog. "render:33 never
          // returned" is not actionable on its own; the six source
          // paths in that chunk are, because the fault is nearly always
          // one page's content.
          describe: () => out.chunks[i].map((p) => p.srcRel ?? p.srcPath),
          submit(renderOut, state) {
            for (const r of renderOut.pages) {
              const p = state.pageByDest.get(r.destPath);
              // Dropping the result would lose this page's
              // renderedContent, and every consumer of that skips a page
              // that has none rather than complaining. pageByDest is
              // built from the same page list the chunks were sliced
              // from, so a miss is a bug, not a condition to tolerate.
              if (!p) {
                throw new Error(`render:${i} returned a page the build does not know: ${r.destPath}`);
              }
              p.renderedContent = r.renderedContent;
              if (r.bookContent !== undefined) p.bookContent = r.bookContent;
              if (r.offlineMisses !== undefined) p.offlineMisses = r.offlineMisses;
              // What the plug-ins' render modules read of the page, with what pageData stamped.
              if (r.pluginData !== undefined) p.pluginData = r.pluginData;
            }
            state.searchChunks[i] = renderOut.searchEntries;
            state.searchKeys[i] = renderOut.searchKeys;
            state.searchPacked[i] = renderOut.searchPacked;
          },
        });

        const fName = `flush:${i}`;
        idMap.nameToIdx.set(fName, flushBase + i);
        idMap.idxToName[flushBase + i] = fName;
        scheduler.tasks.set(fName, {
          expected: [`render:${i}`],
          consolidate: true,
          ganttSection: "Write",
          describe: () => out.chunks[i].map((p) => p.srcRel ?? p.srcPath),
          submit(flushOut, state) {
            // --check: the per-chunk reduction rides back on flush's
            // result. Sized by findings, not by the 793k occurrences --
            // those never cross the thread boundary.
            if (flushOut?.check) state.checkChunks.push(flushOut.check);
          },
        });
      }

      registerBarrier(scheduler, views, "renderJoin", renderJoinIdx, "render", N);
      registerBarrier(scheduler, views, "flushJoin", flushJoinIdx, "flush", N);

      // 6. Pack payload, broadcast, account, activate.
      //    A chunk's payload is its pages without their text, and where each
      //    one's text is in the buffers discover broadcast: the text is most of
      //    a page, and as JSON of every page it was a third of this task. A
      //    page with no place there keeps its text in the payload.
      const payloads = out.chunks.map((chunk) => {
        const texts = chunk.map((p) => state.pageTextAt.get(p.srcRel) ?? null);
        return { pages: chunk.map((p, i) => (texts[i] ? { ...p, rawContent: undefined } : p)), texts };
      });
      const payloadSAB = packPayloads(views, renderBase, payloads);
      scheduler.addDynamicTasks(2 * N + 2); // N render + N flush + renderJoin + flushJoin
      scheduler.pool.broadcastDynamicData(payloadSAB, out.sharedSAB);
      activateDynamicTasks(views, renderBase, 2 * N); // render:i activate (depCount 0);
      // flush:i stay NOT_READY (depCount 1)
    },
  },

  // ── Write and post-write tasks ─────────────────────────────────────────────

  // Materialise theme JS, static files, and highlight CSS to _site/.
  // Page HTML is written by per-worker flush; combined SCSS is written
  // by the scss task.
  writeAssets: {
    // vendorAssets is listed for the same reason `dot` is: it appends
    // the files it downloaded to the static-file list, and writeAssets
    // copies that list. The chain prepPageDirs <- prepDest <- dispatch
    // <- markdownInit happens to order them today; naming the dependency
    // is what keeps that true.
    expected: ["dot", "vendorAssets", "prepPageDirs", "highlighterInit"],
    runOnMain: true,
    async execute({ dot: _dotSignal, highlighterInit: _highlightSignal }, ctx, state) {
      void _dotSignal; // dependency signal only; append already happened in dot.submit
      void _highlightSignal; // dependency signal only; highlightCss already written to state.site
      const generatedAssets = [];
      const highlightRel = highlightCssRel(state.site.config);
      if (highlightRel) generatedAssets.push({ rel: highlightRel, content: state.site.highlightCss });
      return writePhase(state.pages, state.staticFiles, {
        destRoot: ctx.destRoot,
        dryRun: ctx.opts.dryRun,
        themeAssets: state.themeAssets,
        generatedAssets,
        baseurl: String(state.site.config.baseurl || ""),
        skipPages: true,
      });
    },
    submit() {},
  },

  // ── After the last render chunk: the archive's pages and the book ─────────
  //
  // The main thread takes the first READY task in declaration order, so the
  // tasks it should run first once the pages are written are declared here,
  // before the index's: archivePlan, which gives the lanes the pages to
  // deflate, and the book's main-thread tasks up to its pieces (bookPayload,
  // which also fans out the bakes, and typesetPlan), since the book is the
  // build's longest work. The index has time to spare.

  // The IDE help add-in's archive of the offline tree -- see
  // builder/offline-archive-step.mjs, whose header lays out the tasks. The
  // archive deflates each file once the task that writes it is done, in three
  // parts: archivePlan the pages, which the render lanes' flushes wrote
  // (flushJoin), and the offline stylesheet (scss), as soon as the last chunk
  // is flushed; archiveMid the rest that writeOffline writes (statics, theme
  // assets, redirect stubs, nav.js); and archiveLate search-index.js, once
  // searchIndex has written it (LATE_FILES).
  // Nothing else writes there before the Gantt injection, which runBuild does
  // after the graph; recheckOfflineArchive checks that at the end. The Gantt chart
  // is injected after these tasks; the docs' archive leaves out both files it writes
  // (offline_archive's skip), and would otherwise hold BuildInfo.html without it.
  //
  // Declared before the index's tasks, so that the main thread plans it as
  // soon as the pages are written, and its deflating is above the index's
  // slices (priority 3): the lanes deflate the pages before they build the
  // index, rather than when the book wants them.
  archivePlan: {
    expected: ["flushJoin", "scss"],
    runOnMain: true,
    async execute({ flushJoin, scss }, ctx, state) {
      const offlineRoot = skipsOffline(ctx, state) ? null : `${ctx.destRoot}-offline`;
      const archive = offlineArchiveOut({
        archive: offlineArchiveOf(state.site.config, ctx.srcRoot, ctx.destRoot),
        srcRoot: ctx.srcRoot,
        offlineRoot,
        serve: !!ctx.opts.serve,
        dryRun: !!ctx.opts.dryRun,
        disabled: !!ctx.opts.skipOfflineArchive,
      });
      // The files its inputs wrote, as they report them: each page's, which the flushes
      // wrote, and the stylesheet. The tree is not walked, so that a file another task is
      // still writing is not taken.
      const written = [...(flushJoin.offlineFiles ?? []), ...(scss.offlineFile ? [scss.offlineFile] : [])];
      // A plug-in may refuse the archive (builder/plugins.mjs, refuseArchive).
      const refusals = (state.plugins ?? []).filter((p) => p.refuseArchive).map((p) => p.refuseArchive);
      return planOfflineArchive({ archive, offlineRoot, groups: ctx.workerCount, refusals, written });
    },
    submit(plan, _state, scheduler) {
      fanOutArchive(scheduler, "archivePlan", "archiveDeflate", plan.root, plan.groups, 3);
    },
  },

  // Pack what bookAssemble needs for its worker (book-payload.mjs) and broadcast
  // it. Depends on flushJoin (pages have renderedContent),
  // resolveBookChapters (bookData._chapters refs into state.pages), and
  // dot (SVG descriptors in staticFiles). The parts' subtitles and intros
  // are rendered here, because markdown-it stays on the main thread.
  bookPayload: {
    // renderJoin is listed although execute() ignores it. The payload holds
    // page.renderedContent, which render:i.submit fills -- and a dep
    // count reaching zero is not a promise that those submits have run.
    // It holds transitively today via flush:i being lane-pinned to
    // render:i, which is not something to rely on in a list whose whole
    // job is to say what must have merged. renderJoin is DONE by this
    // point, so it costs nothing. buildInfo is the commit the title page
    // states (state.site.buildInfo), which nothing before this reads.
    expected: ["flushJoin", "renderJoin", "dot", "resolveBookChapters", "buildInfo"],
    runOnMain: true,
    async execute(_, ctx, state) {
      const skip = !!ctx.opts.dryRun || skipsPdf(ctx, state);
      if (!skip) {
        state.site.buildInfo = await state.buildInfoPending;
        prerenderPartText(state.site.bookData, state.site.markdown);
      }
      return packBookPayload({
        pages: state.pages,
        staticFiles: state.staticFiles,
        site: state.site,
        check: !!state.checkTrees,
        skip,
      });
    },
    // Before the task is marked done, so the data is queued on every lane
    // before one can claim bookAssemble.
    //
    // It also fans out the bake pieces, a piece for each lane, which wait for
    // bookAssemble alone: a lane task's end counts down its successors in
    // shared memory, so a bake starts as the assembly ends, even while the
    // main thread is in a long task of its own (indexTerms, searchIndex).
    // The assembly's lane writes what the bakes need into bakeShare
    // (book-typeset.mjs's writeBakeShare), and each bake takes the next
    // picture from it until none is left, so that the bakes end together
    // however the pictures' work is spread (takePictures).
    submit(sab, state, scheduler) {
      scheduler.pool.broadcastTaskData("book", sab);
      // Sent even when there are no bakes: the assembly's lane writes it all the same.
      scheduler.pool.broadcastTaskData("bakeShare", newBakeShare());
      const ctx = scheduler._ctx;
      if (skipsBook(ctx, state)) return;
      const bakes = ctx.workerCount;
      fanOut(scheduler, {
        from: "bookPayload",
        prefix: "bake",
        handler: "bakePictures",
        payloads: Array.from({ length: bakes }, (_, i) => ({ i, bakes })),
        after: ["bookAssemble"],
        joins: ["bookBake"],
        ganttSection: "Book",
        priority: 3,
        describe: (p) => [`bake ${p.i + 1} of ${p.bakes}, taking the book's pictures one at a time`],
      });
    },
  },

  // Fans out a piece for each piece of a volume, and a join for each volume,
  // which waits for its pieces. The pieces' files go in a folder of this
  // build's, which bookJoin removes. The bakes were fanned out by bookPayload.
  typesetPlan: {
    expected: ["bookAssemble"],
    runOnMain: true,
    async execute({ bookAssemble: source }, ctx, state) {
      if (!source?.plan || skipsBook(ctx, state)) return null;
      return { ...source.plan, dir: await fs.mkdtemp(path.join(os.tmpdir(), "tbdocs-book-")) };
    },
    submit(plan, state, scheduler) {
      if (!plan) return;
      // Where the pieces read book.html, and what the joins need of the plan: each
      // volume's first part, and the PDF's creator (_book.yml's creator:).
      const where = { headEnd: plan.headEnd, tailStart: plan.tailStart };
      const joinPlan = {
        ...where,
        creator: state.site.bookData?.creator ?? null,
        siteFolder: bookSiteFolder(state.site.bookData),
        volumes: plan.volumes.map((v) => ({ startPart: v.startPart })),
      };
      const pieces = plan.volumes.flatMap((volume, v) =>
        volume.chunks.map((chunk, c) => ({
          v,
          plan: where,
          chunk,
          chart: chunk.chart,
          out: path.join(plan.dir, `v${v}-c${c}.bin`),
        })),
      );
      const common = {
        from: "typesetPlan",
        handler: "typesetPiece",
        ganttSection: "Book",
        // Above the index's 2: a lane that is free takes a piece of the book
        // before anything else, since the book is the build's longest work.
        priority: 3,
        describe: (p) => [`volume ${p.v + 1}, sections ${p.chunk.from + 1} to ${p.chunk.to + 1}`],
      };
      // The heaviest first: a lane takes the READY task of highest priority, and of
      // those the one fanned out first, so the long pieces start at once and the
      // short ones fill in after them, rather than a long one starting last and its
      // volume's join waiting for it. Which lane sets a piece never changes its bytes.
      const plain = pieces.filter((p) => !p.chart).sort((a, b) => b.chunk.weight - a.chunk.weight);
      const charted = pieces.filter((p) => p.chart);
      const names = new Map([
        ...fanOut(scheduler, { ...common, prefix: "piece", payloads: plain, after: ["bookBake"] }).map((name, i) => [
          plain[i],
          name,
        ]),
        ...fanOut(scheduler, {
          ...common,
          prefix: "pieceChart",
          payloads: charted,
          after: ["bookBake", "bookChart"],
          // Above the other pieces: it is ready last, behind bookChart, and at the
          // same priority every lane that came free took a plain piece before it.
          priority: 4,
        }).map((name, i) => [charted[i], name]),
      ]);
      plan.volumes.forEach((_, v) => {
        const own = pieces.filter((p) => p.v === v);
        fanOut(scheduler, {
          from: "typesetPlan",
          prefix: `join${v + 1}`,
          handler: "joinVolume",
          payloads: [{ v, plan: joinPlan, pieces: own.map((p) => p.out) }],
          after: own.map((p) => names.get(p)),
          joins: ["bookJoin"],
          ganttSection: "Book",
          // A join is the end of its volume: taken before any piece.
          priority: 4,
          describe: () => [`volume ${v + 1}, ${own.length} pieces`],
        });
      });
    },
  },

  // ── From the last render chunk to the search index's slices ────────────────
  //
  // Once the last chunk is rendered and the offline archive's pages are dealt
  // out (above), the lanes wait for the main thread to run searchEntries and
  // indexSlices, which then gives them the search index to build, and before
  // them any plug-in task that gives searchEntries symbols (the twinBASIC
  // plug-in's symbolPlace). So those do only what needs every page: what one
  // page or one entry decides was done by the lane that rendered it
  // (cpu-worker.mjs, render: the headings, the settle keys, the entries packed
  // for the index's lanes), and what only writes a file comes after them
  // (searchData). They are declared here, before every task but the book's and
  // the archive's first that can be ready at that moment, because the main
  // thread takes the first READY task in declaration order; a plug-in's task on
  // the way names searchEntries in its declaredBefore (builder/plugins.mjs).

  // The search entries, final (search.mjs, consolidateSearchEntries). Depends
  // on renderJoin (every render:i.submit has stored its entries in
  // state.searchChunks[i]). Every other input is a plug-in's task marked
  // searchSymbols (builder/plugins.mjs), whose output's `symbols` (each
  // `{ name, container, url, ... }`) are joined onto the matching entries by
  // URL, adding the `names` / `qualified` fields (WIP.Search.md's "Design"
  // §2). Heavy lifting (extractSections, stripHtml, sanitiseContent, the settle
  // keys) ran on the workers; this task only settles, renumbers and joins.
  // searchData writes them to search-data.json; indexSlices plans their index.
  searchEntries: {
    expected: ["renderJoin"],
    runOnMain: true,
    execute({ renderJoin: _, ...sources }, ctx, state) {
      if (ctx.opts.dryRun || !outputsOf(state.site.config).search) return { entries: [], places: [] };
      const symbols = Object.values(sources).flatMap((out) => out.symbols ?? []);
      return consolidateSearchEntries(state.searchChunks, symbols, state.searchKeys);
    },
    submit() {},
  },

  // The search index: the search entries and their lunr index, in
  // search-index.json, which the page loads instead of building the index
  // (builder/search-index.mjs; WIP.Search.md, "The pre-built index"), and the
  // offline tree's search-index.js, which wraps it as a script. Six tasks, so
  // that the work runs on the lanes:
  //
  //   indexSlices      main  cuts the entries into slices, two for each lane
  //   indexAdd:i       lane  adds slice i to a builder that stays on the lane
  //   indexMerge       main  merges the slices' postings; broadcasts the totals
  //   indexTerms       main  writes the inverted index's JSON, meanwhile
  //   indexVectors:i   lane  slice i's field vectors, on indexAdd:i's lane
  //   searchIndex      main  joins the JSON and writes both files
  //
  // The entries themselves never leave the lanes for this: each render lane
  // packed its chunk's into a SharedArrayBuffer (state.searchPacked), all of
  // which every lane is sent here, and a slice's payload says only where its
  // entries are and what searchEntries decided about them since
  // (planIndexSegments).
  //
  // The offline file is written here rather than by writeOffline so that the
  // rest of the offline tree need not wait for the index; archiveLate
  // deflates it for the offline archive.
  //
  // After archivePlan, which is not an input: so that the lanes deflate the
  // pages for the offline archive first, when the last chunk is flushed, rather
  // than when the book's bakes want the lanes. The index has time to spare.
  indexSlices: {
    expected: ["searchEntries", "archivePlan"],
    runOnMain: true,
    execute({ searchEntries: { entries, places } }, ctx, state) {
      if (ctx.opts.dryRun || !outputsOf(state.site.config).search)
        return { entries: 0, slices: 0, payloads: [], twins: [] };
      const payloads = planIndexSegments(entries, places, indexSliceCount(entries.length, ctx.workerCount));
      const twins = [...stemTwins(loadSearchLunr(), entries)];
      return { entries: entries.length, slices: payloads.length, payloads, twins };
    },
    submit(out, state, scheduler) {
      const { payloads, twins } = out;
      // In the lanes' payload now; the results map need not keep them.
      delete out.payloads;
      delete out.twins;
      // Before the task is marked done, so that it is queued on every lane
      // before one can claim an indexAdd:i.
      if (payloads.length) {
        scheduler.pool.broadcastTaskData("indexEntries", {
          chunks: state.searchPacked,
          twins,
          stopWords: stopWordsOf(state.site.config),
        });
      }
      fanOut(scheduler, {
        from: "indexSlices",
        prefix: "indexAdd",
        handler: "indexAdd",
        payloads,
        joins: ["indexMerge"],
        ganttSection: "Index",
        priority: 2,
        describe: (p) => [`slice ${p.slice}: entries from ${p.first}`],
      });
      fanOut(scheduler, {
        from: "indexSlices",
        prefix: "indexVectors",
        handler: "indexVectors",
        payloads: payloads.map((p) => ({ slice: p.slice })),
        after: ["indexMerge"],
        pinTo: "indexAdd",
        joins: ["searchIndex"],
        ganttSection: "Index",
        // Above the book's pieces (3) and joins (4): a piece is seconds long, a slice's
        // vectors about a tenth of one, and one left waiting behind a piece on its lane
        // held up searchIndex and, through checkReport and bookChart, the last volume.
        priority: 5,
        describe: (p) => [`slice ${p.slice}`],
      });
    },
  },

  // Merges what each indexAdd:i added (search-index.mjs, mergeSlices) and
  // broadcasts the totals the vectors need, before the task is marked done,
  // so they are queued on every lane before one can claim an indexVectors:i.
  // indexAdd:i are added to `expected` by indexSlices.submit.
  indexMerge: {
    expected: ["indexSlices"],
    runOnMain: true,
    execute(inputs) {
      const added = [];
      for (let s = 0; s < inputs.indexSlices.slices; s++) {
        const a = inputs[`indexAdd:${s}`];
        // Asserted: a slice missing here would quietly drop its entries' words.
        if (!a) throw new Error(`search index: slice ${s} never reached the merge`);
        added.push(a);
      }
      const { merged, totals } = mergeSlices(added);
      return { merged, totals: packTotals(totals) };
    },
    submit(out, _state, scheduler) {
      scheduler.pool.broadcastTaskData("indexTotals", out.totals);
    },
  },

  // The inverted index's JSON (search-index.mjs, invertedIndexJson), on the
  // main thread while the lanes make the vectors.
  indexTerms: {
    expected: ["indexMerge"],
    runOnMain: true,
    execute({ indexMerge }) {
      return { json: invertedIndexJson(indexMerge.merged) };
    },
    submit() {},
  },

  // Joins the index's JSON and writes search-index.json and the offline
  // tree's search-index.js, with the entries as searchData wrote them.
  // indexVectors:i are added to `expected` by indexSlices.submit.
  searchIndex: {
    expected: ["indexSlices", "indexMerge", "indexTerms", "searchData"],
    runOnMain: true,
    async execute(inputs, ctx, state) {
      const { indexSlices: plan, indexTerms, searchData } = inputs;
      if (ctx.opts.dryRun || !outputsOf(state.site.config).search) return { entries: 0, slices: 0, bytes: 0 };
      const vectors = [];
      for (let s = 0; s < plan.slices; s++) {
        const v = inputs[`indexVectors:${s}`];
        if (typeof v !== "string") throw new Error(`search index: slice ${s}'s vectors never arrived`);
        vectors.push(v);
      }
      const json = assembleIndexJson(loadSearchLunr(), vectors, indexTerms.json);
      const written = await writeSearchIndex(ctx.destRoot, json, searchData.docs, {
        offline: !skipsOffline(ctx, state),
      });
      return { ...written, slices: plan.slices };
    },
    submit() {},
  },

  // Write search-data.json, from the entries searchEntries settled, each
  // one's text copied from the buffer its render lane packed it into
  // (search.mjs, searchDataBytes); prepDest for the tree. The result passes
  // through writeAux, so that its `json`, the file's bytes, reaches the link
  // check; `docs`, the entries as the file holds them, are searchIndex's.
  // After the index's tasks in this list: the lanes are adding their slices
  // while this writes.
  searchData: {
    expected: ["searchEntries", "prepDest"],
    runOnMain: true,
    async execute({ searchEntries }, ctx, state) {
      if (ctx.opts.dryRun || !outputsOf(state.site.config).search) return { entries: 0, json: null, docs: {} };
      return writeSearchData(searchEntries, state.searchPacked, ctx.destRoot);
    },
    submit() {},
  },

  // The rest of the offline tree, deflated for the archive once writeOffline
  // has written it: every file archivePlan did not take, but LATE_FILES.
  // Priority 1: it fills the time the lanes would wait, and the book's pieces
  // go before it.
  archiveMid: {
    expected: ["archivePlan", "writeOffline"],
    runOnMain: true,
    execute({ archivePlan: plan }, ctx) {
      return planMidFiles({ plan, groups: ctx.workerCount });
    },
    submit(mid, _state, scheduler) {
      const { root } = scheduler.results.get("archivePlan");
      fanOutArchive(scheduler, "archiveMid", "archiveMidDeflate", root, mid.groups, 1);
    },
  },

  // search-index.js, deflated for the archive once searchIndex has written it.
  archiveLate: {
    expected: ["archivePlan", "searchIndex"],
    runOnMain: true,
    execute({ archivePlan: plan }, ctx) {
      return planLateFiles({ plan, groups: ctx.workerCount });
    },
    // Above archiveMid's groups: the index's file is the last the archive waits for. Above
    // the book's pieces (3) and joins (4) too: offlineArchive, checkReport and so bookChart wait
    // for these groups, and behind the pieces they waited seconds on four lanes.
    submit(late, _state, scheduler) {
      const { root } = scheduler.results.get("archivePlan");
      fanOutArchive(scheduler, "archiveLate", "archiveLateDeflate", root, late.groups, 5);
    },
  },

  // Writes the archive from what every group deflated, and reads it back.
  // archiveDeflate:i, archiveMidDeflate:i and archiveLateDeflate:i are added
  // to `expected` by the three plans' submits.
  offlineArchive: {
    expected: ["archivePlan", "archiveMid", "archiveLate"],
    runOnMain: true,
    execute(inputs) {
      const groups = Object.entries(inputs)
        .filter(([name]) => /^archive(?:Mid|Late)?Deflate:/.test(name))
        .map(([, g]) => g);
      return finishOfflineArchive({
        plan: inputs.archivePlan,
        mid: inputs.archiveMid,
        late: inputs.archiveLate,
        groups,
      });
    },
    submit() {},
  },

  // Write redirect stubs + sitemap/robots + llms.txt + the theme's online files. Waits for
  // writeAssets (theme on disk), searchData, deriveRedirects, and
  // deriveSitemap; and for renderJoin, since llms.txt takes each page's note
  // from its renderedContent. Passes searchStats through, for the summary line
  // and the link check, and the text of the theme's HTML files, which linkJoin checks.
  writeAux: {
    expected: ["writeAssets", "searchData", "flushJoin", "renderJoin", "deriveRedirects", "deriveSitemap"],
    runOnMain: true,
    async execute({ searchData: searchStats, deriveRedirects: { stubs }, deriveSitemap: { urls } }, ctx, state) {
      if (ctx.opts.dryRun) {
        return { redirectStats: null, sitemapStats: null, llmsStats: null, themePages: [], searchStats };
      }
      const themeFiles = Object.entries(state.theme.files?.online ?? {}).map(([rel, make]) => ({
        rel,
        text: make({ site: state.site }),
      }));
      // A plug-in that names one of these files in its onlineFiles writes it in the engine's place.
      const given = new Set(state.site.onlineFiles.map((f) => f.rel));
      const [redirectStats, sitemapStats, llmsStats] = await Promise.all([
        writeRedirects(state.pages, state.site, ctx.destRoot, stubs),
        writeSitemap(state.pages, state.site, ctx.destRoot, urls, given),
        outputsOf(state.site.config).llmsTxt && !given.has(LLMS_TXT_REL)
          ? writeLlmsTxt(state.pages, state.site, ctx.destRoot, [...state.plugins, state.theme])
          : null,
        ...themeFiles.map(({ rel, text }) => writeFileMkdirp(path.join(ctx.destRoot, rel), text)),
      ]);
      const themePages = themeFiles
        .filter((f) => f.rel.endsWith(".html"))
        .map((f) => ({ destPath: f.rel, html: f.text }));
      return { redirectStats, sitemapStats, llmsStats, themePages, searchStats };
    },
    submit() {},
  },

  // Produce _site-offline/. Depends on writeAux (redirects + sitemap on
  // disk) and writeAssets (theme assets on disk for the CSS-rewrite +
  // JTD-patch passes). Offline page HTML is already on disk from flush, and
  // search-index.js is written by searchIndex.
  writeOffline: {
    expected: ["writeAux", "writeAssets"],
    runOnMain: true,
    async execute({ writeAux: { redirectStats, sitemapStats } }, ctx, state) {
      const skipOffline = skipsOffline(ctx, state);
      if (ctx.opts.dryRun || skipOffline) return null;
      const auxStats = { redirects: redirectStats, sitemap: sitemapStats };
      return writeOffline(state.staticFiles, state.site, ctx.destRoot, {
        theme: state.theme,
        // Written by the scss task, in this tree's own form.
        stylesheet: themeStyles(state.theme, ctx.srcRoot)?.rel ?? null,
        auxStats,
        sitePaths: state.sitePaths,
        onlineSitePaths: state.onlineSitePaths,
        profileOffline: ctx.opts.profileOffline,
        check: !!state.checkTrees,
      });
    },
    submit() {
      /* terminal */
    },
  },

  // The book's source on a lane (cpu-worker.mjs; pdf.mjs's assembleBookSource):
  // book.html assembled in memory, the file of each picture it names, and the
  // plan of the volumes' pieces. Nothing is written. Its submit sends the
  // source to every lane before the task is marked done, so that it is there
  // before a lane claims a task that reads it. Priority 3, as the book's own
  // pieces have: the book is the build's longest work, and this is its start.
  bookAssemble: {
    expected: ["bookPayload"],
    handler: "assembleBook",
    priority: 3,
    submit(out, _state, scheduler) {
      if (!out) return;
      scheduler.pool.broadcastTaskData("bookSource", {
        text: out.text,
        files: out.files,
        imagePaths: out.imagePaths,
      });
    },
  },

  // With --book-html, book.html and its pictures written into _site-pdf/ on a
  // lane (pdf.mjs's writeBookTree), to look at the book's source or check its
  // links (checkBook). Off by default: the volumes are set from the source in
  // memory, and the PDF tree holds them and the book's report alone. Without
  // the option it does nothing, and checkBook with it.
  //
  // Of priority 5, above the book's bakes and pieces, as checkBook is: checkReport
  // waits for them, bookChart for checkReport, and the chart's piece for bookChart.
  // Without the option each is over at once, but needs a lane to claim it, and
  // when the bakes end together every lane goes on to a piece of several seconds.
  writePdf: {
    expected: ["bookAssemble"],
    handler: "writePdf",
    priority: 5,
    submit() {},
  },

  // ── Checks ────────────────────────────────────────────────────────
  //
  // Gated on --check. Without it these three are no-ops that return
  // immediately, so a plain build keeps its shape.
  //
  // None of them may abort the graph: Scheduler._abort() rejects the
  // whole build on a task failure, and nav.mjs is right to do that
  // because a nav ambiguity means the *output* is wrong. A broken link
  // does not -- it produces a site you want on disk to inspect. So
  // these collect and report, and runBuild sets the exit code after
  // the trees are complete.

  // Merge the per-chunk reductions, settle the cross-page fragments no
  // chunk could decide alone, and run the three cross-file checks.
  //
  // Depends on writeAux rather than merely on flushJoin because the
  // sitemap and search-index checks need sitemap.xml and
  // search-data.json -- and takes them as the strings the build wrote,
  // not as bytes read back, so what is checked is what the tree got.
  // Depends on writeOffline as well because the offline tree's redirect
  // stubs only exist as strings inside it -- deriveOfflineRedirect
  // rewrites each stub's URLs, and those 290 files carry 580 link
  // occurrences the standalone script checks.
  linkJoin: {
    expected: ["flushJoin", "writeAux", "writeOffline"],
    runOnMain: true,
    async execute({ writeAux, writeOffline: offlineResult }, ctx, state) {
      if (!state.checkTrees) return null;
      const {
        checkChunk,
        checkTreeFor,
        joinChunks,
        treeIndexFor,
        normalizeBasePath: normBase,
        TREES,
      } = await import("./check.mjs");
      const { sitemapIncludes } = await import("./sitemap.mjs");
      const { searchIncludes } = await import("./search.mjs");

      const stubs = state.checkStubs ?? [];
      const stubRels = new Set(stubs.map((s) => s.destPath.replaceAll("\\", "/")));
      const contentPages = state.pages.filter((p) => p.frontmatter?.layout !== "book-combined");
      const relOf = (p) => p.destPath.replaceAll("\\", "/");
      const pageRels = contentPages.map(relOf);
      const relFiles = [...pageRels, ...stubRels];

      // The cross-file checks enforce "every page the generator was asked
      // to emit", so they need the generators' own opt-out predicates --
      // otherwise the first page carrying `sitemap: false` (documented in
      // Pipeline-Stages.md) or `search_exclude: true` fails the build with
      // no hint why.
      const sitemapOptOut = new Set(contentPages.filter((p) => !sitemapIncludes(p)).map(relOf));
      const searchOptOut = new Set(contentPages.filter((p) => !searchIncludes(p)).map(relOf));

      // Redirect stubs never went through flush -- writeRedirects and
      // writeOfflineRedirects emit them -- so they are one extra chunk
      // per tree, checked here on main. 290 tiny files.
      // The theme's HTML files ride along with the online tree's stubs: like them they are
      // written on main, and nothing else would check its links.
      // So do the stylesheets the site has of its own (the theme's is the theme's to get right).
      const styles = [];
      for (const f of state.staticFiles) {
        if (!f.destRel.endsWith(".css")) continue;
        styles.push({ destPath: f.destRel, css: await fs.readFile(f.srcPath, "utf8") });
      }
      const stubHtml = {
        online: [...stubs, ...(writeAux?.themePages ?? []), ...styles],
        offline: [...(offlineResult?.checkStubs ?? []), ...(offlineResult?.checkStyles ?? [])],
      };

      // A check that silently examined less than the whole site is the
      // failure this design exists to prevent, so a short chunk list is
      // reported rather than tolerated. It cannot abort the build --
      // check tasks collect and report -- so it rides back as an error
      // on every tree, which formatReport turns into a failing exit code.
      const short =
        state.checkChunks.length !== state.checkChunkCount
          ? `only ${state.checkChunks.length} of ${state.checkChunkCount} page chunks ` +
            `reached the link check; findings are incomplete`
          : null;

      const results = {};
      for (const [which, { rels, baseurl }] of Object.entries(state.checkTrees)) {
        const root = ctx.destRoot + TREES[which].suffix;
        const tree = checkTreeFor(which, state.site.config.url);
        const basePath = normBase(baseurl);
        const chunks = state.checkChunks.map((c, i) => {
          // No optional chaining here on purpose: every lane builds the
          // same tree-key set, so a chunk with no entry for this tree
          // means a lane produced something else entirely. Name the
          // chunk rather than letting joinChunks report it generically.
          if (!c) throw new Error(`link check: chunk ${i} produced no result`);
          if (!c[which]) {
            throw new Error(`link check: chunk ${i} produced no '${which}' result`);
          }
          return c[which];
        });
        if (short) chunks.push({ error: short });

        if (stubHtml[which]?.length) {
          const env = { root, tree, basePath, index: treeIndexFor(root, rels) };
          try {
            chunks.push(checkChunk(stubHtml[which], env));
          } catch (err) {
            chunks.push({ error: `${which} redirect-stub check failed: ${err.message}` });
          }
        }

        results[which] = joinChunks(chunks, {
          root,
          tree,
          basePath,
          relFiles,
          stubRels,
          aux:
            which === "online"
              ? {
                  sitemapXml: writeAux?.sitemapStats?.xml ?? null,
                  searchJson: writeAux?.searchStats?.json ?? null,
                  searchOff: !outputsOf(state.site.config).search,
                  sitemapOptOut,
                  searchOptOut,
                }
              : {},
        });
      }
      return results;
    },
    submit() {},
  },

  // Checks the book on the lane that wrote it (cpu-worker.mjs), so the
  // book never crosses back to the main thread. Without --check or --book-html
  // writePdf keeps no book and this returns null.
  checkBook: {
    expected: ["writePdf"],
    handler: "checkBook",
    pin_to_predecessor: "writePdf",
    priority: 5,
    submit() {},
  },

  // ── The book ──────────────────────────────────────────────────────
  //
  // The volumes of the PDF book, set on the lanes from the book's source,
  // which bookAssemble put in shared memory (book/typeset/volumes.mjs), each a
  // PDF in the PDF tree:
  //
  //   - bake:i draw the book's pictures ahead, a share each, to record their
  //     slowest work (book/typeset/baked.mjs); bookBake joins the records and
  //     sends them to every lane.
  //   - piece:i set the volumes' pieces (book.mjs's setChunk), each a run of
  //     sections from a title page or a divider to the next, cut by weight
  //     (builder/book-typeset.mjs's bookChunks), taking the baked work; each
  //     writes what it set to a file.
  //   - join<v>:0 join a volume's pieces (book.mjs's joinChunks) and write its
  //     PDF; bookJoin checks the links between the volumes.
  //
  // The pieces follow from the book alone, not from the lanes, so the volumes
  // are the same bytes on any machine. The piece with the Build Info page
  // shows the build's chart, which is the build's own timings: it is set last,
  // once bookChart has drawn the chart of every task but the book's own. Like
  // the checks, the book never aborts the graph: a problem is reported and
  // fails the build, and every volume is still written.

  // Joins what the bake pieces recorded into one shared buffer and sends it
  // to every lane, for the pieces. The bake pieces are added to `expected` by
  // bookPayload's submit, which a join must list.
  bookBake: {
    expected: ["bookPayload", "typesetPlan"],
    runOnMain: true,
    execute(inputs) {
      if (!inputs.typesetPlan) return null;
      const packs = Object.entries(inputs)
        .filter(([name]) => name.startsWith("bake:"))
        .sort(([a], [b]) => Number(a.slice(5)) - Number(b.slice(5)))
        .map(([, pack]) => pack);
      return { sab: joinPacks(packs) };
    },
    // Before the task is marked done, so the records are queued on every lane
    // before one can claim a piece.
    submit(out, _state, scheduler) {
      if (out) scheduler.pool.broadcastTaskData("bookBake", out.sab);
    },
  },

  // Draws the chart for paper from the timings of every task that has
  // ended, and broadcasts it for the piece that shows it. Its `expected` is
  // every task nothing else waits for, the book's own left out, filled in
  // below TASKS. runBuild puts the same chart into book.html, so that the
  // tree says what the PDF shows.
  bookChart: {
    expected: ["typesetPlan"],
    runOnMain: true,
    execute({ typesetPlan: plan }) {
      return plan?.volumes.some((v) => v.chunks.some((c) => c.chart)) ? {} : null;
    },
    submit(asked, state, scheduler) {
      if (!asked) return;
      const grouped = groupGanttTimings(chartTimings(scheduler), { check: !!scheduler._ctx.opts.check });
      state.bookChart = grouped ? renderGantt(grouped, { paper: true, machine: machine() }) : "";
      scheduler.pool.broadcastTaskData("bookChart", packShared(state.bookChart));
    },
  },

  // Checks the links between the volumes, writes the report beside them,
  // and gives the summary's lines; removes the pieces' folder. The joins are
  // added to `expected` by typesetPlan's submit.
  bookJoin: {
    expected: ["typesetPlan"],
    runOnMain: true,
    async execute(inputs, ctx) {
      if (!inputs.typesetPlan) return null;
      await fs.rm(inputs.typesetPlan.dir, { recursive: true, force: true });
      const results = Object.entries(inputs)
        .filter(([name]) => /^join\d+:/.test(name))
        .map(([, r]) => r);
      const { concludeBook } = await import("../book/typeset/volumes.mjs");
      return concludeBook(results, { pdfRoot: `${ctx.destRoot}-pdf` });
    },
    submit() {},
  },

  // Formats every tree's result and decides the exit code. Terminal:
  // nothing depends on it, so a slow report never delays an output.
  checkReport: {
    // `scss` is listed because --check-audit-index reads the tree off
    // disk, and the combined stylesheet is in the index from the moment
    // dispatch builds it. Without this edge the audit can run first and
    // report the file as "indexed but not on disk" -- which it was, for
    // another few milliseconds. On the real site scss happens to finish
    // long before the check; on a three-page fixture it does not, and
    // the audit failed the build over nothing.
    // searchIndex for the same reason: search-index.json is in the online
    // tree's index, and the audit must not look for it before it is written.
    // offlineArchive as well, for a site whose archive is a file of the online tree.
    // A plug-in's task marked beforeCheck is added here by composeTasks
    // (builder/plugins.mjs): the twinBASIC plug-in's symbolIndex, since
    // tB/symbols.json is in the online tree's index, its packageTests, since
    // the package test projects are, and its addinProject, whose file is in
    // both trees' indexes.
    expected: ["linkJoin", "checkBook", "scss", "searchIndex", "offlineArchive"],
    runOnMain: true,
    async execute({ linkJoin: trees, checkBook: book }, ctx, state) {
      if (!state.checkTrees) return null;
      const { formatReport, findingsFor, auditIndex, TREES } = await import("./check.mjs");

      const parts = [];
      const byTree = { ...(trees ?? {}) };
      if (book) byTree.pdf = book;
      let linksFailed = false,
        integrityFailed = false;
      for (const r of Object.values(byTree)) {
        const f = formatReport(r, { quiet: QUIET });
        parts.push(f.text);
        linksFailed ||= f.linksFailed;
        integrityFailed ||= f.integrityFailed;
      }

      // --check-findings: the machine-readable view, for
      // scripts/check_links_diff.mjs to diff against the standalone
      // script's. Written before the exit code is decided so a failing
      // check still produces the file that says what it found.
      if (ctx.opts.checkFindings) {
        const out = {};
        for (const [which, r] of Object.entries(byTree)) out[which] = findingsFor(r);
        await fs.writeFile(ctx.opts.checkFindings, JSON.stringify(out, null, 1), "utf8");
      }

      // Opt-in: the one failure mode the findings comparison cannot see,
      // because a spurious index entry only matters once something links
      // to the path it wrongly claims exists.
      if (ctx.opts.auditIndex) {
        for (const [which, { rels }] of Object.entries(state.checkTrees)) {
          const root = ctx.destRoot + TREES[which].suffix;
          // The book's files are not written yet: bookChart waits for this task, and a piece
          // of the book for bookChart.
          const written = rels.filter((rel) => !state.bookRels.includes(rel));
          const { missing, spurious } = await auditIndex(root, written);
          parts.push(
            `  ${TREES[which].label.padEnd(14)} index audit: ` +
              `${missing.length} on disk but not indexed, ` +
              `${spurious.length} indexed but not on disk\n`,
          );
          for (const r of missing.slice(0, 20)) parts.push(`      on disk only: ${r}\n`);
          for (const r of spurious.slice(0, 20)) parts.push(`      indexed only: ${r}\n`);
          if (missing.length || spurious.length) integrityFailed = true;
        }
      }

      return { text: parts.join(""), linksFailed, integrityFailed };
    },
    submit() {
      /* terminal */
    },
  },
};

// The build's graph: TASKS with the plug-ins' tasks (builder/plugins.mjs), and bookChart
// waiting for every task nothing else waits for, except the book's own, so that the chart it
// draws holds the whole build but the book. Worked out from the graph, so that a task added
// later, a plug-in's among them, is waited for without a list to keep. The pieces of fan-outs
// are waited for through their joins, which are tasks of the graph. An on-demand task is left
// out: it runs on each lane that asks for it, and is never done as a task of the graph.
function buildGraph(plugins) {
  const tasks = composeTasks(TASKS, plugins);
  const book = new Set(["typesetPlan", "bookBake", "bookChart", "bookJoin"]);
  const awaited = new Set(Object.values(tasks).flatMap((t) => t.expected));
  const chartWaits = Object.entries(tasks)
    .filter(([name, def]) => !awaited.has(name) && !book.has(name) && !def.on_demand)
    .map(([name]) => name);
  tasks.bookChart = { ...tasks.bookChart, expected: [...tasks.bookChart.expected, ...chartWaits] };
  return tasks;
}

function chunkPages(pages, workers) {
  const n = Math.min(workers * SLICES_PER_WORKER, pages.length);
  if (n === 0) return [];
  const size = Math.ceil(pages.length / n);
  const chunks = [];
  for (let i = 0; i < pages.length; i += size) chunks.push(pages.slice(i, i + size));
  return chunks;
}

// ── Gantt chart ───────────────────────────────────────────────────────────────

// The machine the build ran on, for the chart's corner (machine.mjs): read once a process.
let _machine = null;
const machine = () => (_machine ??= machineLines());

// The timings the chart is drawn from: the scheduler's, and the lanes' boot. Boot timings
// come from the workers' very first message after spawn. On rebuilds the workers are alive
// from the previous build and never emit them again, so they are left out then, to keep
// the chart honest. `rebuild` is runBuild's.
function chartTimings(scheduler) {
  const timings = new Map(scheduler.timings);
  if (scheduler.rebuild) return timings;
  for (const bt of scheduler.pool.bootTimings) {
    timings.set(`${bt.type}:w${bt.lane}`, {
      start: bt.start,
      end: bt.end,
      workerStart: bt.start,
      workerEnd: bt.end,
      lane: bt.lane,
      ganttSection: "Boot",
    });
  }
  return timings;
}

// The Gantt is rendered from the scheduler's own timings, so it cannot
// exist until every task -- including the check -- has finished. That
// makes it the one page whose shipped bytes the check never saw. It
// carries no links and no ids today, which is exactly the kind of fact
// that stops being true without anyone noticing, so the patched HTML
// comes back for recheckInjected to run through the same check path.
//
// The book's source in the PDF tree, where --book-html wrote it, gets the chart too, in the
// form written for paper (gantt.mjs, renderGantt's `paper`), in place of the placeholder its
// Build Info page has in book.html. The book's own
// check, which is informational, saw the placeholder; the chart holds no link and no id.
async function injectGanttChart(pages, destRoot, svgContent, paperSvg = "") {
  const injected = [];
  if (!svgContent) return injected;
  if (paperSvg) await injectBookGantt(path.join(`${destRoot}-pdf`, "book.html"), paperSvg);
  const page = pages.find((p) => p.permalink === "/Documentation/Development/BuildInfo");
  if (!page) return injected;

  for (const root of [destRoot, `${destRoot}-offline`]) {
    const htmlPath = path.join(root, page.destPath);
    let html;
    try {
      html = await fs.readFile(htmlPath, "utf8");
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
      continue;
    }
    const marker = `data-svg-src="${GANTT_SVG_REL}"`;
    const idx = html.indexOf(marker);
    if (idx < 0) continue;
    const svgStart = html.indexOf("<svg", idx);
    const svgEnd = html.indexOf("</svg>", svgStart);
    if (svgStart < 0 || svgEnd < 0) continue;
    // The figure around it was written for the placeholder, a pixel tall, so it says the
    // figure is short; the chart decides that now (render.mjs, diagramIsTall).
    let head = html.slice(0, svgStart);
    const wrapStart = head.lastIndexOf('<div class="fig-wrap"', idx);
    const wrapEnd = wrapStart < 0 ? -1 : head.indexOf(">", wrapStart);
    if (wrapEnd >= 0 && wrapEnd < idx) {
      const tag = head.slice(wrapStart, wrapEnd).replace(/ data-tall\b/, "");
      head = head.slice(0, wrapStart) + tag + (diagramIsTall(svgContent) ? " data-tall" : "") + head.slice(wrapEnd);
    }
    const patched = head + svgContent + html.slice(svgEnd + 6);
    await fs.writeFile(htmlPath, patched, "utf8");
    await fs.writeFile(path.join(root, ...GANTT_SVG_REL.split("/")), svgContent, "utf8");
    injected.push({
      which: root === destRoot ? "online" : "offline",
      destPath: page.destPath.replaceAll("\\", "/"),
      html: patched,
    });
  }
  return injected;
}

// The chart in book.html, where the book is built: the drawing after the marker, which is
// the placeholder's, is replaced. A book with no Build Info page, or none built, is left alone.
async function injectBookGantt(bookPath, svgContent) {
  let html;
  try {
    html = await fs.readFile(bookPath, "utf8");
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
    return;
  }
  const patched = withPaperChart(html, svgContent);
  if (patched !== html) await fs.writeFile(bookPath, patched, "utf8");
}

// Run the injected pages back through checkChunk and report anything the
// pre-injection pass did not already report for the same page. Only the
// delta: the page was checked once already, and printing its existing
// findings a second time would read as a regression.
async function recheckInjected(injected, linkResults, state, destRoot) {
  if (!injected.length || !linkResults) return { text: "", failed: false };
  const { checkChunk, checkTreeFor, treeIndexFor, normalizeBasePath: normBase, TREES } = await import("./check.mjs");

  const out = [];
  let failed = false;
  for (const { which, destPath, html } of injected) {
    const prior = linkResults[which];
    const treeCfg = state.checkTrees?.[which];
    if (!prior || !treeCfg) continue;
    const root = destRoot + TREES[which].suffix;
    const env = {
      root,
      tree: checkTreeFor(which, state.site.config.url),
      basePath: normBase(treeCfg.baseurl),
      index: treeIndexFor(root, treeCfg.rels),
      // As the render lanes check the offline tree (cpu-worker.mjs, renderEnvInit): a link
      // there to a file only the website holds, such as the page's markdown copy, is allowed.
      ...(which === "offline" ? { forbidExempt: websiteOnlyExemption(state) } : {}),
    };

    let now;
    try {
      now = checkChunk([{ destPath, html }], env);
    } catch (err) {
      out.push(
        `  ERROR  ${TREES[which].label}: rechecking the injected ` +
          `${destPath} failed: ${err.message}
`,
      );
      failed = true;
      continue;
    }

    const was = JSON.stringify(prior.integrityByFile.get(destPath) ?? null);
    const is = JSON.stringify(now.integrity.find(([p]) => p === destPath)?.[1] ?? null);
    if (was !== is) {
      out.push(
        `  ${TREES[which].label}/${destPath}: the injected Gantt SVG ` +
          `changed this page's integrity findings: ${is}
`,
      );
      failed = true;
    }

    // Fragment references into other pages come back as `pending` from a
    // one-page chunk and are not decidable here; the SVG carries no
    // links at all, so anything in `broken` or `forbidden` is new.
    const priorBroken = new Set();
    for (let i = 0; i < prior.broken.length; i += 3) {
      if (prior.broken[i] === destPath) priorBroken.add(prior.broken[i + 1]);
    }
    for (let i = 0; i < now.broken.length; i += 3) {
      if (priorBroken.has(now.broken[i + 1])) continue;
      out.push(
        `  ${TREES[which].label}/${destPath}: the injected Gantt SVG ` +
          `added a broken reference: ${now.broken[i + 1]} -- ${now.broken[i + 2]}
`,
      );
      failed = true;
    }
    for (let i = 0; i < now.forbidden.length; i += 3) {
      out.push(
        `  ${TREES[which].label}/${destPath}: the injected Gantt SVG ` +
          `added a forbidden URL: ${now.forbidden[i + 1]}
`,
      );
      failed = true;
    }
  }
  return { text: out.join(""), failed };
}

// The offline check's exemption for a link to a file only the website holds, from what dispatch
// derived: the render lanes build the same one from its broadcast.
function websiteOnlyExemption(state) {
  const base = {
    sitePaths: state.sitePaths,
    website: websiteOf(state.site.config, state.onlineSitePaths),
    baseurl: normalizeBaseurl(String(state.site.config.baseurl ?? "")),
  };
  return (url) => isWebsiteOnlyLink(url, base);
}

// ── Build entry point ─────────────────────────────────────────────────────────

// Factory exposed so serve.mjs can create a pool once at startup and pass it
// to every runBuild() call without importing WorkerPool/CPU_WORKER_URL itself.
export function createWorkerPool() {
  return new WorkerPool(workerCount, CPU_WORKER_URL);
}

export async function runBuild(opts) {
  const buildStart = Date.now();
  const { src, dest } = opts;
  const srcRoot = path.resolve(process.cwd(), src);
  const destRoot = path.resolve(dest ?? path.join(srcRoot, "_site"));
  assertDestinationClearOfSource(srcRoot, destRoot);

  // When serve.mjs reuses a pool across rebuilds, opts.pool is passed in;
  // runBuild() then skips pool create/destroy.  rebuild === true means this
  // is at least the second build on this pool, so warmInit's perWorkerDone
  // gets pre-filled (workers keep the highlighter in module scope) and
  // boot timings are not re-injected.
  //
  // The pool is stripped from the opts that lands on ctx -- ctx travels to
  // workers via postMessage's structured clone, which cannot serialize the
  // Worker handles inside the pool.
  const { pool: externalPool = null, ...ctxOpts } = opts;
  const rebuild = externalPool != null && externalPool._buildCount > 0;

  const ctx = { srcRoot, destRoot, opts: ctxOpts, workerCount };

  // The lanes boot while the main thread reads the config and the plug-ins.
  const pool = externalPool ?? new WorkerPool(workerCount, CPU_WORKER_URL);

  // The graph holds the plug-ins' tasks, so the config that names them is read
  // before it is built; the config task takes the same object.
  let siteConfig, plugins, theme, lanes;
  try {
    siteConfig = await readSiteConfig(srcRoot);
    plugins = await loadPlugins(siteConfig);
    theme = await loadTheme(siteConfig);
    lanes = await laneHandlers(plugins);
  } catch (err) {
    if (!externalPool) await pool.destroy();
    throw err;
  }
  // The plug-ins' lane handlers get their ids before the graph is written into
  // the SAB, which looks each task's handler up (sab-scheduler.mjs).
  setPluginHandlers(lanes.ids);
  const tasks = buildGraph(plugins);

  const { sab, views, idMapping } = allocSchedulerSAB(tasks, workerCount, { rebuild });
  verifySchedulerSAB(tasks, views, idMapping);

  const scheduler = new Scheduler({
    pool,
    tasks,
    views,
    idMapping,
    ganttSections: GANTT_SECTION,
    stallMs: opts.stallTimeoutMs ?? 120000,
  });

  // For chartTimings, which bookChart calls during the build and this function after it.
  scheduler.rebuild = rebuild;
  scheduler.state.siteConfig = siteConfig;
  // For the engine's tasks that read a plug-in's hooks: config's broadcast,
  // markdownInit, dispatch and downloadSizes the packed files (packs).
  scheduler.state.plugins = plugins;
  // And the theme's (builder/theme.mjs).
  scheduler.state.theme = theme;

  pool.onWorkerDone = (msg) => scheduler._onWorkerDone(msg);
  pool.onWorkerError = (msg) => scheduler._onWorkerError(msg);
  pool.onPerWorkerTiming = (msg) => scheduler._onPerWorkerTiming(msg);
  pool.onMainTaskReady = () => scheduler._onMainTaskReady();

  pool.sendInit(sab, ctx, lanes.modules);

  let results;
  try {
    results = await scheduler.start(ctx);
  } finally {
    if (!externalPool) await pool.destroy();
  }

  const { pages, staticFiles } = scheduler.state;
  const site = scheduler.state.site;

  const { dotStats } = results.get("dot");
  const { scssResult } = results.get("scss");

  if (dotStats.regenerated > 0 || dotStats.failed > 0) {
    const parts = [`regenerated ${dotStats.regenerated}`];
    if (dotStats.failed > 0) parts.push(`failed ${dotStats.failed}`);
    console.log(`dot: ${parts.join(", ")} of ${dotStats.processed} SVG(s)`);
  }
  if (dotStats.failed > 0) failBuild();
  if (scssResult.failed) failBuild();

  const flushStats = results.get("flushJoin");
  const assetStats = results.get("writeAssets");
  const auxResult = results.get("writeAux");
  const offlineResult = results.get("writeOffline");
  // The book's source (bookAssemble), and book.html written into the PDF tree (writePdf,
  // with --book-html alone).
  const pdfResult = results.get("bookAssemble")?.counters;
  const bookTree = results.get("writePdf");

  console.log(
    `Done in ${pc.bold(pc.green(`${Date.now() - buildStart}ms`))}: ${pages.length} pages, ${staticFiles.length} static files`,
  );
  console.log(`  ${pc.bold("wrote:")} -> ${pc.cyan(destRoot)}`);
  console.log(
    `         ${flushStats.written} pages, ${flushStats.markdownWritten} markdown copies, ` +
      `${assetStats.theme.copied} theme assets, ${assetStats.staticFiles.copied} static files`,
  );
  if (auxResult?.redirectStats) {
    console.log(
      `  ${pc.bold("aux:")}   ${auxResult.redirectStats.written} redirect stubs, ` +
        `${auxResult.sitemapStats.entries} sitemap entries, ` +
        `${auxResult.searchStats.entries} search-index entries` +
        (auxResult.llmsStats ? `, llms.txt with ${auxResult.llmsStats.links} links` : ""),
    );
  }
  const searchIndexStats = results.get("searchIndex");
  if (searchIndexStats?.bytes) {
    console.log(
      `  ${pc.bold("search:")} index of ${searchIndexStats.entries} entries built in ` +
        `${searchIndexStats.slices} slice(s), ${(searchIndexStats.bytes / 1048576).toFixed(1)} MB`,
    );
  }
  const archive = results.get("offlineArchive");
  if (archive?.text) process.stdout.write(archive.text);
  if (archive?.failed) failBuild();
  for (const plugin of plugins) {
    if (plugin.report?.({ results, config: site.config, srcRoot, opts })) failBuild();
  }
  if (offlineResult) {
    console.log(`  ${pc.bold("offline:")} -> ${pc.cyan(`${destRoot}-offline`)}`);
    console.log(
      `           ${flushStats.offlineWritten} HTML, ${offlineResult.css} CSS, ` +
        `${offlineResult.redirects} redirect stubs, ` +
        `${offlineResult.statics + offlineResult.assets} assets, ` +
        `${offlineResult.excluded} excluded ` +
        `(${flushStats.offlineMisses} unresolved)`,
    );
    if (opts.profileOffline && offlineResult.subT) {
      console.log(`  ${pc.bold("offline:")} ${offlineResult.subT.summary()}`);
    }
  }
  if (pdfResult) {
    const mb = (pdfResult.bookBytes / (1024 * 1024)).toFixed(1);
    const missingClause = pdfResult.missing > 0 ? ` (${pdfResult.missing} missing)` : "";
    console.log(`  ${pc.bold("pdf:")}     -> ${pc.cyan(`${destRoot}-pdf`)}`);
    const written = bookTree ? ", written with its pictures (--book-html)" : "";
    console.log(`           book.html (${mb} MB), ${pdfResult.images} images${missingClause}${written}`);
    // Pages _book.yml says nothing about, and entries that no longer
    // match a page -- see book.mjs §G. Printed only when the book is
    // built, so a --serve session is not told about it on every save.
    const [head, ...rest] = pdfResult.coverage ?? [];
    if (head) {
      console.log(`  ${pc.bold(pc.yellow("book:"))}    ${head}`);
      for (const line of rest) console.log(`           ${line}`);
    }
  }
  // The volumes of the book (bookJoin): where they are, and every problem,
  // each of which fails the build. The volumes are written all the same.
  const bookResult = results.get("bookJoin");
  if (bookResult) {
    const [head, ...rest] = bookResult.lines;
    const label = bookResult.failed ? pc.bold(pc.red("volumes:")) : pc.bold("volumes:");
    console.log(`  ${label} ${head} -> ${pc.cyan(`${destRoot}-pdf`)}`);
    for (const line of rest) console.log(`           ${line}`);
    if (bookResult.failed) failBuild();
  }
  // The Gantt injection rewrites BuildInfo.html in both trees, so it has
  // to happen before the check report is printed -- otherwise the check
  // has reported on bytes that no longer exist. It cannot happen before
  // the check RUNS (it is built from that run's timings), so the patched
  // pages go back through the same check path instead.
  //
  // The boot timings join the scheduler's here, for the summary line too.
  for (const [id, t] of chartTimings(scheduler)) scheduler.timings.set(id, t);

  const grouped = groupGanttTimings(scheduler.timings, { check: !!opts.check });

  // book.html gets the chart its volume shows where the book was set
  // (bookChart), which ends before the book's own tasks; otherwise the whole
  // build's.
  const injectStart = Date.now();
  const injected = await injectGanttChart(
    scheduler.state.pages,
    destRoot,
    grouped ? renderGantt(grouped, { machine: machine() }) : "",
    scheduler.state.bookChart ?? (grouped ? renderGantt(grouped, { paper: true, machine: machine() }) : ""),
  );
  const injectMs = Date.now() - injectStart;
  const recheck = await recheckInjected(injected, results.get("linkJoin"), scheduler.state, destRoot);

  const checkResult = results.get("checkReport");
  if (checkResult) {
    console.log(`  ${pc.bold("check:")}`);
    process.stdout.write(checkResult.text);
    process.stdout.write(recheck.text);
    if (checkResult.linksFailed || checkResult.integrityFailed || recheck.failed) failBuild();
  } else if (recheck.failed) {
    process.stdout.write(recheck.text);
    failBuild();
  }

  // The plug-ins' own checks of the online tree (builder/plugins.mjs, check). Nothing
  // writes to it after the injection above. --dry-run wrote no tree to check.
  if (
    opts.check &&
    !opts.dryRun &&
    (await checkByPlugins(plugins, { root: destRoot, config: site.config, srcRoot, opts }))
  )
    failBuild();

  // The timings are the Build Info page's Gantt chart, so a CI log leaves
  // them out.
  if (!QUIET) {
    console.log(scheduler.summary());
    console.log(pc.dim(`gantt-inject=${injectMs}ms`));
  }

  // Drift guard: a drop in the page count means the exclusion logic
  // regressed or content was deleted. It compares against a committed
  // baseline rather than a literal floor -- see page-baseline.mjs for why a
  // floor could not do the job.
  // Relative to the project root and forward-slashed, so it matches the `src`
  // a baseline records however --src was spelled.
  const guardedSrc = projectRel(path.resolve(opts.src ?? "docs"));
  // A build into another --dest compares and writes nothing -- see baseline.mjs.
  const { write: mayWrite, heldBack } = baselineWrites({
    srcRoot,
    destRoot,
    ci: !!process.env.CI,
    serve: !!opts.serve,
    dryRun: !!opts.dryRun,
  });
  const drift = await checkPageBaseline({
    src: guardedSrc,
    pages: pages.length,
    staticFiles: staticFiles.length,
    write: mayWrite,
    heldBack,
    force: !!opts.updatePageBaseline,
    file: pageBaselineOf(site.config, srcRoot),
  });
  if (drift.text) process.stdout.write(drift.text);
  if (drift.failed) failBuild();

  // The plug-ins' guards, with the same settings: the twinBASIC plug-in's over
  // the URLs tB/symbols.json has published (builder/plugins.mjs, guard).
  const baseline = { src: guardedSrc, write: mayWrite, heldBack };
  for (const plugin of plugins) {
    if (await plugin.guard?.({ results, config: site.config, srcRoot, opts, baseline })) failBuild();
  }

  // The help add-in's archive was written before the Gantt injection above, so
  // the offline tree on disk has to differ from it in the two files the
  // injection writes and in nothing else -- see offline-archive-step.mjs. The
  // archive leaves both out today, so mayDiffer names files it does not hold.
  const injectedOffline = injected.filter((i) => i.which === "offline").map((i) => i.destPath);
  const stale = await recheckOfflineArchive({
    archive,
    offlineRoot: `${destRoot}-offline`,
    mayDiffer: injectedOffline.length ? [...injectedOffline, GANTT_SVG_REL] : [],
  });
  if (stale.text) process.stdout.write(stale.text);
  if (stale.failed) failBuild();

  return { pages, staticFiles, site, destRoot };
}

// The plug-ins whose options a command line may have: those of the site --src
// names, or none where there is no site.
async function commandLinePlugins(argv) {
  const srcRoot = path.resolve(process.cwd(), sourceRootOf(argv));
  let config;
  try {
    config = await readSiteConfig(srcRoot);
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
  return loadPlugins(config);
}

// A command-line error is reported by its message alone and exits
// EXIT_ERROR. write.mjs marks its --dest refusal, which runBuild makes
// before any task runs, with `commandLine` for the same exit.
async function main() {
  const argv = process.argv.slice(2);
  const plugins = needsPlugins(argv) ? await commandLinePlugins(argv) : [];
  const opts = withUsageError(() => parseCommandLine(argv, plugins), { exitCode: EXIT_ERROR });
  if (opts.help) printHelpAndExit(usageOf(plugins));
  if (opts.serve) {
    const { runServe } = await import("./serve.mjs");
    await runServe(opts);
    return;
  }
  await runBuild(opts);
}

const isEntry = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isEntry) {
  // main().catch covers what main() awaits; this covers a throw from an event
  // handler, such as the server's or the watcher's under --serve.
  exitOnCrash();
  main().catch((err) => {
    if (err?.commandLine) {
      console.error(err.message);
      process.exit(EXIT_ERROR);
    }
    // A stall report is the diagnostic; the Error wrapping it carries a
    // stack pointing at the watchdog's own setInterval, which tells the
    // reader nothing and buries the part that does.
    if (err?.stalled && err.cause?.message) console.error(err.cause.message);
    else console.error(err);
    process.exit(EXIT_ERROR);
  });
}
