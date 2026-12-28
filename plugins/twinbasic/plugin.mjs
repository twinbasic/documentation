// The twinBASIC plug-in of twinDocs (WIP.Engine.md, phase 4): what the build does
// for the twinBASIC documentation alone, behind the plug-in interface of
// builder/plugins.mjs. docs/_config.yml's plugins: names this module.
//
// Its parts move here from the engine one at a time; for now it holds the
// symbol index (builder/symbols.mjs), the IDE help add-in's project file
// (builder/addin-project.mjs), the contributed packages' test projects
// (builder/package-tests.mjs), whose packing runs on a lane (lane.mjs), and
// the offline archive's refusal of a file the Downloads page offers
// (downloads.mjs).

import fs from "node:fs/promises";
import path from "node:path";
import pc from "picocolors";
import { syncAddinIndex } from "../../builder/addin-index.mjs";
import { addinProjectOf, formatAddinProject, listAddinFiles, writeAddinProject } from "../../builder/addin-project.mjs";
import { chartProcess } from "../../builder/gantt.mjs";
import {
  formatPackageTests,
  packageTestRels,
  packageTestsOf,
  writePackageTests,
} from "../../builder/package-tests.mjs";
import { PROJECT_ROOT } from "../../builder/project-root.mjs";
import { checkSymbolBaseline } from "../../builder/symbol-baseline.mjs";
import {
  deriveSymbolIndex,
  reportableGaps,
  SYMBOL_INDEX_REL,
  serializeSymbolIndex,
  symbolPages,
} from "../../builder/symbols.mjs";
import { writeFileMkdirp } from "../../builder/write.mjs";
import { packageVersionsOf } from "../../lib/callout-labels.mjs";
import { referenceCounts } from "./counts.mjs";
import { refuseDownloads, testProjectRows } from "./downloads.mjs";
import { searchNames } from "./search.mjs";

const PACKAGE_API_PATH = new URL("../../builder/package-api.json", import.meta.url);

// Why no page may state the size of the help add-in's project.
const ADDIN_UNSIZED =
  "the help add-in's project embeds the offline tree, which holds this page, so its size depends " +
  "on the size stated and cannot be known before render";

export default {
  name: "twinbasic",

  options: {
    // The build records new symbol URLs on its own; recording that one has gone
    // is a deliberate act, so it takes a flag. See symbol-baseline.mjs.
    "update-symbol-baseline": {
      type: "boolean",
      help: "record this build's symbol-index URLs as the new baseline",
    },
    "symbol-gaps": {
      type: "string",
      value: "path",
      help: "write the public symbols no page documents to a JSON file",
    },
  },

  // packTests runs here, on a lane.
  lane: new URL("./lane.mjs", import.meta.url).href,

  // The headings of the symbol index's pages and the callouts' labels, read on
  // the lanes.
  render: new URL("./render.mjs", import.meta.url).href,

  // The version of the package section a page is in, which its callouts' labels
  // are checked against: the section's landing page may be in another lane's chunk.
  pageData({ pages }) {
    return new Map([...packageVersionsOf(pages)].map(([page, packageVersion]) => [page, { packageVersion }]));
  },

  // The help add-in's archive (offline_archive:) holds no file the Downloads
  // page offers: those stay on the website -- see downloads.mjs.
  refuseArchive: refuseDownloads,

  // What packTests packs, for the lane that runs it.
  broadcast(config) {
    return { packageTests: config.package_tests ?? null };
  },

  // The package test projects and published tools: named before packTests packs
  // them, for the pages that state their sizes and for the online tree's index.
  // A tree whose config declares no package_tests (the test fixtures) names none.
  packs: {
    task: "packTests",
    rels: ({ config, srcRoot }) => packageTestRels(packageTestsOf(config, srcRoot)),
    texts: {
      // The Downloads page's table of the test projects.
      packageTestRows: ({ packed, config, srcRoot, link, size }) =>
        testProjectRows({ packed, dest: packageTestsOf(config, srcRoot)?.dest ?? "", link, size }),
    },
  },

  // The files the tasks below write into the online tree alone. The IDE help
  // add-in fetches the symbol index from the site, and the offline tree has no
  // reader for it; the add-in's project (none in the test fixtures) carries the
  // offline tree's archive, so a copy in that tree would hold itself.
  onlineFiles({ config }) {
    const addin = addinProjectOf(config);
    return [
      {
        rel: SYMBOL_INDEX_REL,
        unsized:
          "the build writes the symbol index after the pages are rendered, so its size cannot be known before render",
      },
      ...(addin ? [{ rel: addin.dest, unsized: ADDIN_UNSIZED }] : []),
    ];
  },

  // {{tbdocs:packages}}, {{tbdocs:enumerations}} and the rest -- see counts.mjs.
  counts: referenceCounts,

  // How an agent finds the page of a name, for llms.txt.
  llmsNote({ url }) {
    return (
      `To find the page that documents a name, read ${url(`/${SYMBOL_INDEX_REL}`)}: ` +
      "every name the reference documents of the language (its statements, keywords, operators, " +
      "attributes, directives and data types) and of the default and built-in packages (their " +
      "modules, classes, controls, members, events, enumerations and their values), each with the " +
      "URL of the page or the heading that documents it. For the markdown, add `.md` to the URL as " +
      "above, before any `#` fragment. The contributed packages are not in it: the Contributed " +
      "Packages page, linked below, lists their sections."
    );
  },

  tasks: {
    // builder/package-api.json, the package half of the symbol index: a
    // committed snapshot the build never regenerates, because regenerating it
    // needs a twinBASIC install. Read while the lanes render; declared before
    // searchEntries, as symbolPlace is.
    packageApi: {
      expected: ["dispatch"],
      runOnMain: true,
      ganttSection: "Spine",
      declaredBefore: "searchEntries",
      async execute() {
        try {
          return JSON.parse(await fs.readFile(PACKAGE_API_PATH, "utf8"));
        } catch (err) {
          if (err.code !== "ENOENT") throw err;
          throw new Error(
            "builder/package-api.json is missing, and the symbol index needs it. " +
              "Restore it from git, or regenerate it with node indexer/twin-index.mjs derive",
          );
        }
      },
      submit() {},
    },

    // The symbol index, in memory: every name the reference documents, placed
    // on the page or heading that documents it -- see builder/symbols.mjs.
    // renderJoin because an entry's anchor is the id the render gave its
    // heading; each page's headings came back with its render chunk.
    // symbolIndex writes the file; searchEntries joins the symbols onto the
    // search entries (searchSymbols), and every lane waits for that after the
    // last render chunk, so it is declared before searchEntries.
    symbolPlace: {
      expected: ["renderJoin", "packageApi"],
      runOnMain: true,
      ganttSection: "Index",
      searchSymbols: true,
      declaredBefore: "searchEntries",
      execute({ packageApi: api }, _ctx, state) {
        const pages = symbolPages(state.pages);
        const result = deriveSymbolIndex({ pages, api });
        return { pages, api, result, symbols: searchNames(result.symbols) };
      },
      submit() {},
    },

    // Write tB/symbols.json, the symbol index the IDE help add-in reads, from
    // what symbolPlace placed -- see builder/symbols.mjs; prepDest for the
    // tree. The file is in the online tree's index (onlineFiles), so checkReport
    // waits for this task (beforeCheck). Declared where it was among the engine's tasks,
    // after searchData.
    symbolIndex: {
      expected: ["symbolPlace", "prepDest"],
      runOnMain: true,
      ganttSection: "Write",
      beforeCheck: true,
      declaredBefore: "archiveMid",
      async execute({ symbolPlace: { pages, api, result } }, ctx) {
        const gaps = reportableGaps(result, pages, api);
        const json = ctx.opts.dryRun ? "" : serializeSymbolIndex(result, api);
        if (json) await writeFileMkdirp(path.join(ctx.destRoot, SYMBOL_INDEX_REL), json);
        if (ctx.opts.symbolGaps) {
          await fs.writeFile(ctx.opts.symbolGaps, `${JSON.stringify(gaps, null, 1)}\n`, "utf8");
        }
        return {
          entries: result.symbols.length,
          urls: [...new Set(result.symbols.map((s) => s.url))],
          gaps: gaps.length,
          unplaced: result.unplaced,
          // The file's text, for the add-in's copy (addin-index.mjs) and its
          // project file (addinProject).
          json,
        };
      },
      submit() {},
    },

    // Write the contributed packages' test projects, packed from
    // test/package-tests/, into the online tree beside each package's section --
    // see builder/package-tests.mjs. dispatch put their paths in the online
    // tree's index (packs), so checkReport waits for this task (beforeCheck).
    // --dry-run writes nothing, and a tree whose config declares no
    // package_tests (the test fixtures) packs nothing. A failure is reported and
    // fails the build. Declared where it was among the engine's tasks, as is
    // packTests: before writeAux.
    packageTests: {
      expected: ["prepDest", "packTests"],
      runOnMain: true,
      ganttSection: "Write",
      beforeCheck: true,
      declaredBefore: "writeAux",
      async execute({ packTests }, ctx) {
        if (packTests?.failed) return packTests;
        if (!packTests?.packed || ctx.opts.dryRun) return null;
        try {
          return await writePackageTests(packTests, ctx.destRoot);
        } catch (err) {
          return { failed: true, error: err.message };
        }
      },
      submit() {},
    },

    // Pack the contributed packages' test projects and published tools in
    // memory: a page can state a download's size ({{tbdocs:size:...}}), and
    // packageTests writes these bytes. A tree whose config declares no
    // package_tests (the test fixtures) packs nothing; a failure is reported by
    // packageTests, which fails the build.
    //
    // On a lane (lane.mjs), and on no page's path but the late pages':
    // downloadSizes, which waits for it (packs), takes the sizes from here, and
    // only the render chunks that hold a late page wait for that.
    packTests: {
      expected: ["config", "discoverList"],
      handler: "packTests",
      ganttSection: "Spine",
      declaredBefore: "writeAux",
      submit() {},
    },

    // Starts the git process that lists the help add-in's files, and does not
    // wait for it: addinProject does, at the end of the build, where the listing
    // used to take a few tenths of a second on Windows with nothing else left to
    // run. A rejection is addinProject's to report, so it is marked as handled
    // here.
    addinFiles: {
      expected: ["dispatch"],
      runOnMain: true,
      ganttSection: "Seeds",
      execute(_, ctx, state) {
        const addin = addinProjectOf(state.site.config);
        state.addinListing = null;
        if (!addin || ctx.opts.dryRun) return null;
        const started = Date.now();
        state.addinListing = listAddinFiles(path.resolve(ctx.srcRoot, addin.src));
        state.addinListing.catch(() => {});
        return { started };
      },
      // The chart's "git ls-files" bar.
      submit(out, state, scheduler) {
        if (out) chartProcess(scheduler, "git:ls-files", state.addinListing, out.started);
      },
    },

    // Write the help add-in's project file, packed from add-in/, into the online
    // tree at the path _config.yml's addin_project names -- see
    // builder/addin-project.mjs. After symbolIndex because the project carries the
    // index this build wrote, and after offlineArchive because it carries the archive
    // that task wrote (none when it wrote none). dispatch put the path in the
    // online tree's index (onlineFiles), so checkReport waits for this task (beforeCheck). --dry-run
    // writes nothing, and a build of a tree whose config declares no addin_project
    // packs nothing. A failure is reported and fails the build; the trees are
    // still written.
    addinProject: {
      expected: ["symbolIndex", "prepDest", "offlineArchive", "addinFiles"],
      runOnMain: true,
      ganttSection: "Write",
      beforeCheck: true,
      async execute({ symbolIndex, offlineArchive }, ctx, state) {
        const addin = addinProjectOf(state.site.config);
        if (!addin || ctx.opts.dryRun) return null;
        try {
          return await writeAddinProject({
            dir: path.resolve(ctx.srcRoot, addin.src),
            symbols: symbolIndex.json,
            archive: offlineArchive?.zip ?? null,
            roots: [ctx.destRoot],
            rel: addin.dest,
            listing: state.addinListing,
          });
        } catch (err) {
          return { failed: true, rel: addin.dest, error: err.message };
        }
      },
      submit() {},
    },
  },

  // The symbol index's, the add-in project's and the package tests' lines of
  // the summary; true when the add-in project or the package tests failed.
  report({ results, config, srcRoot, opts }) {
    const symbolStats = results.get("symbolIndex");
    if (symbolStats) {
      console.log(
        `  ${pc.bold("symbols:")} ${symbolStats.entries} entries at ${symbolStats.urls.length} URLs in ` +
          `${SYMBOL_INDEX_REL}, ${symbolStats.gaps} public symbol(s) no page documents` +
          (opts.symbolGaps ? ` (listed in ${opts.symbolGaps})` : ""),
      );
      // A page in a package folder the index could not place documents
      // something it cannot find: a title that names nothing the package
      // declares, most often. `symbols:` in its frontmatter says what it is.
      for (const u of symbolStats.unplaced) {
        console.log(
          `  ${pc.yellow("symbols: no entry for")} ${u.url} (${u.title}) -- ` +
            "its title names nothing the package declares; see symbols: in Authoring",
        );
      }
    }
    let failed = false;
    const addin = results.get("addinProject");
    if (addin) {
      const dir = path.resolve(srcRoot, addinProjectOf(config).src);
      const label = `${path.relative(PROJECT_ROOT, dir).replaceAll(path.sep, "/")}/`;
      process.stdout.write(formatAddinProject(addin, label, "  "));
      failed ||= !!addin.failed;
    }
    const tests = results.get("packageTests");
    if (tests) {
      process.stdout.write(formatPackageTests(tests, "  "));
      failed ||= !!tests.failed;
    }
    return failed;
  },

  // The page-count guard's twin over the URLs tB/symbols.json has published,
  // which an installed IDE help add-in holds a copy of -- see
  // symbol-baseline.mjs; then the add-in's committed copy of the index, kept
  // in step -- see addin-index.mjs. True when a URL was lost.
  async guard({ results, opts, baseline: { src, write, heldBack } }) {
    const symbolStats = results.get("symbolIndex");
    if (!symbolStats) return false;
    const lost = await checkSymbolBaseline({
      src,
      urls: symbolStats.urls,
      write,
      heldBack,
      force: !!opts.updateSymbolBaseline,
    });
    if (lost.text) process.stdout.write(lost.text);
    process.stdout.write(await syncAddinIndex({ src, json: symbolStats.json, write, heldBack }));
    return !!lost.failed;
  },
};
