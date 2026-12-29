#!/usr/bin/env node
// Query the site's own search box from the command line.
//
// This is a faithful replica, not an approximation: it loads the real
// search-index.json the build emitted (the search entries and their index,
// as the page loads them) and the real vendored lunr, and it queries with
// modules/twinDocs/scripts/lib/search-query.mjs, which reproduces just-the-docs.js's query
// construction exactly (trailing wildcard, the edit-distance fallback). The index is the build's own: built by
// builder/search-index.mjs, the one definition of its fields, boosts and
// patches, which this file imports; a site with no search-index.json (a
// snapshot from before it existed) has its index built here from
// search-data.json, by the same code.
//
// It exists because navigation and search fail on DIFFERENT pages, so judging
// discoverability by either one alone is misleading. A page can be search
// rank #1 and six navigation hops away, and another two navigation hops away
// and missed by every search.
//
//     node eval/site_search.mjs "how do I add a build task"
//     node eval/site_search.mjs --composition
//
// Requires build.bat (or `node modules/twinDocs/builder/tbdocs.mjs --src docs`) to have run.
//
// `resolvePaths`, `loadLunr`, `buildIndex`, `load` and `search` are exported
// so eval/search_quality.mjs can measure ranking quality against this exact
// index setup and query logic, instead of forking its own copy that could
// drift from what the CLI below actually runs.

import { pathToFileURL } from "node:url";
import fs from "node:fs";
import path from "node:path";
import {
  CliError,
  exitOnCrash,
  numberOption,
  parseCli,
  printHelpAndExit,
  withUsageError,
} from "../modules/twinDocs/lib/cli.mjs";
import yaml from "js-yaml";
import { REPO_ROOT } from "../modules/twinDocs/lib/repo-paths.mjs";
import {
  buildIndex as buildSiteIndex,
  loadSearchLunr,
  stopWordsOf,
} from "../modules/twinDocs/builder/search-index.mjs";
import { KIND_WORDS, search } from "../modules/twinDocs/scripts/lib/search-query.mjs";

export { KIND_WORDS, search };

// The index as this documentation's build makes it, with its _config.yml's
// search: settings: `stop_words: false` keeps `Do`, `For` and `With`.
const SITE_CONFIG = yaml.load(fs.readFileSync(path.join(REPO_ROOT, "docs", "_config.yml"), "utf8"));
const INDEX_OPTIONS = { stopWords: stopWordsOf(SITE_CONFIG) };
export function buildIndex(lunr, docs, options = INDEX_OPTIONS) {
  return buildSiteIndex(lunr, docs, options);
}

function parseArgs(argv) {
  const { values, positionals, n } = withUsageError(() => {
    const cli = parseCli(argv, {
      options: {
        site: { type: "string" },
        n: { type: "string" },
        composition: { type: "boolean" },
        help: { type: "boolean", short: "h" },
      },
      positionals: { min: 0 },
      stopAt: ["help"],
    });
    if (cli.stopped === "help") return cli;
    const n = "n" in cli.values ? numberOption(cli.values.n, { option: "--n", integer: true, min: 1 }) : 8;
    if (cli.values.composition && cli.positionals.length) {
      throw new CliError("conflict", "--composition takes no search terms", { option: "--composition" });
    }
    return { ...cli, n };
  });
  return {
    site: "site" in values ? path.resolve(values.site) : path.join(REPO_ROOT, "docs/_site"),
    n,
    composition: values.composition,
    help: values.help,
    terms: positionals,
  };
}

export function resolvePaths(site) {
  return {
    dataPath: path.join(site, "assets/js/search-data.json"),
    indexPath: path.join(site, "assets/js/search-index.json"),
    lunrPath: path.join(site, "assets/js/vendor/lunr.min.js"),
  };
}

// The site's lunr with the site's patches installed (builder/search-index.mjs's
// loadSearchLunr): the tokenizer the index was built with, which a query must
// tokenize with too, and the two query patches the page installs.
export function loadLunr(lunrPath) {
  return loadSearchLunr(lunrPath);
}

// The site's index as the page loads it: the build's search-index.json, or,
// for a site from before the build wrote one, built here by the same code.
export function load(site) {
  const { dataPath, indexPath, lunrPath } = resolvePaths(site);
  for (const p of [dataPath, lunrPath]) {
    if (!fs.existsSync(p)) {
      console.error(
        `missing ${path.relative(REPO_ROOT, p)}\n` +
          "Run build.bat (or `node modules/twinDocs/builder/tbdocs.mjs --src docs`) first.",
      );
      process.exit(2);
    }
  }
  const lunr = loadLunr(lunrPath);
  // search-index.json holds the entries and their index, `{docs, index}`.
  if (fs.existsSync(indexPath)) {
    const { docs, index } = JSON.parse(fs.readFileSync(indexPath, "utf8"));
    return { lunr, docs, index: lunr.Index.load(index) };
  }
  const docs = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  return { lunr, docs, index: buildIndex(lunr, docs) };
}

// The composition report shows why the worst discoverability scores are
// structural rather than per-page: the developer documentation competes for its
// own search against the language reference, which shares its entire
// vocabulary -- font, add, download, colour, build and image are all twinBASIC
// API names.
function composition(docs) {
  const slice = (u) =>
    u.startsWith("/Documentation")
      ? "Documentation (developer docs)"
      : u.startsWith("/tB")
        ? "twinBASIC reference"
        : u.startsWith("/Features")
          ? "Features"
          : u.startsWith("/Tutorials")
            ? "Tutorials"
            : "other";
  const counts = new Map();
  const ids = Object.keys(docs);
  for (const id of ids) {
    const k = slice(String(docs[id].relUrl ?? ""));
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  console.log(`search index: ${ids.length} entries\n`);
  for (const [k, n] of [...counts].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${String(n).padStart(5)}  ${((100 * n) / ids.length).toFixed(1).padStart(5)}%  ${k}`);
  }
  console.log(
    "\nOnly published pages are indexed. builder/*.md, perf/*.md, test/README.md" +
      "\nand the repository-root notes are unreachable by site search entirely.",
  );
}

// Only run the CLI when this file is executed directly -- eval/search_quality.mjs
// imports load()/buildIndex()/search() from here and must not trigger it.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  exitOnCrash();
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || (!opts.composition && !opts.terms.length)) {
    printHelpAndExit(
      'Usage: node eval/site_search.mjs "<query>" [--n <count>] [--site <path>] [-h, --help]\n' +
        "       node eval/site_search.mjs --composition\n\n" +
        "Queries the built site's real lunr index with the real query logic.\n" +
        "A term that starts with a dash goes after --. See eval/README.md.\n\n" +
        "Exit codes:\n" +
        "  0  the query ran, even with no results\n" +
        "  2  a refused command line, a site with no search index (run build.bat first),\n" +
        "     or a crash",
      opts.help ? {} : { stream: "stderr", exitCode: 2 },
    );
  }

  const ctx = load(opts.site);
  if (opts.composition) {
    composition(ctx.docs);
  } else {
    const input = opts.terms.join(" ");
    const hits = search(ctx, input);
    console.log(
      `query: ${JSON.stringify(input)} -- ${hits.length} result(s), showing ${Math.min(opts.n, hits.length)}\n`,
    );
    hits.slice(0, opts.n).forEach((h, i) => {
      const d = ctx.docs[h.ref];
      const snippet = String(d.content ?? "")
        .replace(/\s+/g, " ")
        .slice(0, 130);
      console.log(`${String(i + 1).padStart(2)}. ${d.title}`);
      console.log(`    ${d.relUrl}`);
      if (snippet) console.log(`    ${snippet}...`);
      console.log();
    });
  }
}
