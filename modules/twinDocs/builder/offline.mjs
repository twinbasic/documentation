// Phase 7 WRITE OFFLINE: mirror the rendered _site/ tree into
// _site-offline/, rewriting every URL so the tree opens cleanly under
// file:// with no HTTP server. docs/_plugins/offlinify.rb is the
// canonical Jekyll reference.
//
// One entry point: writeOffline(staticFiles, site, destRoot,
// { theme, auxStats, sitePaths, onlineSitePaths }). The render workers derive each
// page's offline HTML and write it during their flush, so writeOffline writes
// the rest: the files the theme has for this tree alone, the redirect
// stubs, the static files and the theme assets. sitePaths is the set
// the caller built with buildSitePathsSync (offline-rewrite.mjs), which
// holds the pure-compute rewrite helpers; onlineSitePaths is the online
// tree's, which a link to a file only the website holds is resolved against.
//
// Internal sections:
//
//   §A  Top-level orchestration
//   §G  The theme's own files
//   §H  Static-file pass + theme-asset pass

import { promises as fs } from "node:fs";
import { existsSync } from "node:fs";
import path from "node:path";

import { WRITE_LIMIT, mkdirRec, runLimited, safeWrite, writeFileMkdirp } from "./write.mjs";

import {
  offlineExcluded,
  deriveOfflineCss,
  deriveOfflineRedirect,
  fileDirSegsFromRel,
  posixDirname,
  rewriteHtml,
  warnMisses,
  websiteOf,
} from "./offline-rewrite.mjs";
import { normalizeBaseurl } from "./url.mjs";
import { posix } from "./paths.mjs";

const OFFLINE_SUFFIX = "-offline";
const LIMIT = WRITE_LIMIT;

// Minimal lap timer, used only when --profile-offline is set. A
// private copy rather than an import from tbdocs.mjs, which would be
// a cyclic import (tbdocs.mjs imports this file).
function makeTimer() {
  const laps = [];
  let last = Date.now();
  return {
    lap(label) {
      const now = Date.now();
      laps.push({ label, ms: now - last });
      last = now;
    },
    summary() {
      return laps.map((l) => `${l.label}=${l.ms}ms`).join(" ");
    },
  };
}

// ---------------------------------------------------------------------------
// §A  Top-level orchestration
// ---------------------------------------------------------------------------

export async function writeOffline(
  staticFiles,
  site,
  destRoot,
  { theme, stylesheet = null, auxStats, profileOffline = false, sitePaths, onlineSitePaths = null, check = false } = {},
) {
  if (!destRoot) {
    throw new Error("writeOffline requires a destRoot");
  }

  const state = buildOfflineState(site, destRoot, sitePaths, onlineSitePaths);
  // Project-owned theme assets (head-nav.css, theme-toggle.js)
  // live under docs/assets/ and ride the static-file copy path -- but the
  // online pass also copies them into <destRoot>/assets/, so they show up
  // AGAIN when copyOfflineThemeAssets walks that tree. Both branches run
  // concurrently under the Promise.all below, so without this set the two
  // writers race on the same destination and Windows fails the second open
  // with EBUSY. Claiming them for the statics branch keeps a single writer
  // per path.
  const staticDestRels = new Set((staticFiles ?? []).map((f) => posix(f.destRel)));
  const deps = {
    ...state,
    staticDestRels,
    // Those written already: by writeOfflineThemeAssets, and the stylesheet by scss.
    writtenAssets: new Set([...Object.keys(theme.offlineAssets ?? {}), ...(stylesheet ? [stylesheet] : [])]),
    checkStubs: check ? [] : null,
    // --check: the site's own stylesheets as this tree has them.
    checkStyles: check ? [] : null,
    offlineRoot: destRoot + OFFLINE_SUFFIX,
    counters: {
      html: 0,
      css: 0,
      redirects: 0,
      statics: 0,
      assets: 0,
      excluded: 0,
      unresolved: 0,
    },
  };

  const subT = profileOffline ? makeTimer() : null;

  await writeOfflineThemeAssets(theme, deps);
  subT?.lap("offlineAssets");
  await writeOfflineThemeFiles(theme, site, deps);
  subT?.lap("themeFiles");

  // Per-branch timing. The three Promise.all branches
  // overlap, so each branch's reported duration is the await time
  // inside its own .then() callback; they sum to more than the
  // wall-clock total. The "(concurrent)" suffix is informational only
  // -- the sequential laps above are the source of truth for total.
  //
  // Construct the branch promise array under the same subT lap that
  // covers Promise.all: each branch call runs its synchronous prefix
  // immediately, before any await happens. Folding that work into the
  // same lap as the parallel await keeps the timing report honest.
  // Offline page HTML is already on disk from per-worker flush.
  // Only redirect stubs, static files, and theme assets are written here.
  if (subT) {
    const t0Pages = Date.now();
    let dRedirects = 0,
      dStatics = 0,
      dThemes = 0;
    const branches = [
      writeOfflineRedirects(auxStats?.redirects?.stubs ?? [], deps).then(() => {
        dRedirects = Date.now() - t0Pages;
      }),
      copyOfflineStatics(staticFiles, deps).then(() => {
        dStatics = Date.now() - t0Pages;
      }),
      copyOfflineThemeAssets(deps).then(() => {
        dThemes = Date.now() - t0Pages;
      }),
    ];
    await Promise.all(branches);
    subT.lap("parallel");
    console.log(`  offline.redirects (concurrent): ${dRedirects} ms`);
    console.log(`  offline.statics (concurrent): ${dStatics} ms`);
    console.log(`  offline.themeAssets (concurrent): ${dThemes} ms`);
  } else {
    await Promise.all([
      writeOfflineRedirects(auxStats?.redirects?.stubs ?? [], deps),
      copyOfflineStatics(staticFiles, deps),
      copyOfflineThemeAssets(deps),
    ]);
  }

  return { ...deps.counters, subT, checkStubs: deps.checkStubs, checkStyles: deps.checkStyles };
}

// The state the URL rewrite reads: the site-paths Set, the online tree's
// (`website`, for the files only the website holds), the resolution caches,
// and the base URL and exclusions from the site config.
function buildOfflineState(site, destRoot, sitePaths, onlineSitePaths) {
  const excludePatterns = Array.isArray(site.config?.offline_exclude) ? site.config.offline_exclude.map(String) : [];
  return {
    destRoot,
    sitePaths,
    website: websiteOf(site.config, onlineSitePaths),
    caches: {
      rawResolution: new Map(),
      seg: new Map(),
      result: new Map(),
    },
    baseurl: normalizeBaseurl(site.config?.baseurl),
    siteUrl: String(site.config?.url ?? "").replace(/\/+$/, ""),
    excludePatterns,
  };
}

// §5.3  writeOfflineRedirects -- rewrite the four <site.url><path>
// occurrences in each stub.
async function writeOfflineRedirects(stubs, deps) {
  const { offlineRoot } = deps;
  await runLimited(stubs, LIMIT, async (s) => {
    const html = deriveOfflineRedirect(s, deps);
    // --check: the rewritten stub only exists here. The link check
    // needs it -- 290 stubs carry 580 link occurrences, and skipping
    // them would make the fused pass check strictly less than the
    // standalone script does.
    if (deps.checkStubs) deps.checkStubs.push({ destPath: s.destPath, html });
    await writeFileMkdirp(path.join(offlineRoot, s.destPath), html);
    deps.counters.redirects += 1;
  });
}

// §5.4  copyOfflineStatics -- mirror staticFiles[] minus offline_exclude. A
// stylesheet of the site's own has its url(/...) made relative, as the theme's has.
async function copyOfflineStatics(staticFiles, deps) {
  const { offlineRoot, excludePatterns, counters } = deps;
  await runLimited(staticFiles, LIMIT, async (file) => {
    const destRel = posix(file.destRel);
    if (offlineExcluded(destRel, excludePatterns)) {
      counters.excluded += 1;
      return;
    }
    const dest = path.join(offlineRoot, file.destRel);
    if (destRel.endsWith(".css")) {
      const { css, misses } = deriveOfflineCss(await fs.readFile(file.srcPath, "utf8"), destRel, deps);
      await writeFileMkdirp(dest, css);
      if (deps.checkStyles) deps.checkStyles.push({ destPath: destRel, css });
      counters.css += 1;
      counters.unresolved += misses;
      return;
    }
    await mkdirRec(path.dirname(dest));
    await safeWrite(dest, () => fs.copyFile(file.srcPath, dest));
    counters.statics += 1;
  });
}

// §5.5  copyOfflineThemeAssets -- mirror _site/assets/, rewrite CSS,
// skip those already written (writtenAssets).
async function copyOfflineThemeAssets(deps) {
  const { destRoot, offlineRoot, counters, staticDestRels } = deps;
  const themeRoot = path.join(destRoot, "assets");
  if (!existsSync(themeRoot)) return;

  const themeEntries = await collectThemeFiles(themeRoot);

  await runLimited(themeEntries, LIMIT, async (e) => {
    const relAsset = "assets/" + e.relUnderAssets;
    if (deps.writtenAssets.has(relAsset)) return;
    // Already written by copyOfflineStatics -- see staticDestRels above.
    if (staticDestRels?.has(relAsset)) return;
    if (offlineExcluded(relAsset, deps.excludePatterns)) return;
    const dest = path.join(offlineRoot, "assets", e.relUnderAssets);
    if (e.isCss) {
      const cssIn = await fs.readFile(e.srcAbs, "utf8");
      const relRel = path.posix.join("assets", e.relUnderAssets);
      const { css, misses } = deriveOfflineCss(cssIn, relRel, deps);
      await writeFileMkdirp(dest, css);
      counters.css += 1;
      counters.unresolved += misses;
    } else {
      await mkdirRec(path.dirname(dest));
      await safeWrite(dest, () => fs.copyFile(e.srcAbs, dest));
      counters.assets += 1;
    }
  });
}

// ---------------------------------------------------------------------------
// §G  The theme's own files (builder/theme.mjs: files, offlineAssets)
// ---------------------------------------------------------------------------

// Those of its assets that differ in this tree, each made of the online one.
async function writeOfflineThemeAssets(theme, deps) {
  for (const [rel, change] of Object.entries(theme.offlineAssets ?? {})) {
    if (!change) continue;
    let src;
    try {
      src = await fs.readFile(path.join(deps.destRoot, rel), "utf8");
    } catch (err) {
      if (err.code !== "ENOENT") throw err;
      console.warn(`offline: ${rel} not found; the theme's change to it is skipped`);
      continue;
    }
    const { text, warnings } = change(src);
    for (const w of warnings) console.warn(`offline: ${w}`);
    await writeFileMkdirp(path.join(deps.offlineRoot, rel), text);
  }
}

// And those only this tree has. `relativeLinks` gives HTML its links as a page
// at the tree's root has them.
async function writeOfflineThemeFiles(theme, site, deps) {
  for (const [rel, make] of Object.entries(theme.files?.offline ?? {})) {
    const relativeLinks = (html) => {
      const { rewritten, misses, missed } = rewriteHtml(
        html,
        posixDirname("index.html"),
        fileDirSegsFromRel("index.html"),
        deps.sitePaths,
        deps.caches,
        deps.baseurl,
        deps.website,
      );
      if (misses) warnMisses(rel, misses, missed);
      deps.counters.unresolved += misses;
      return rewritten;
    };
    await writeFileMkdirp(path.join(deps.offlineRoot, rel), make({ site, relativeLinks }));
  }
}

// ---------------------------------------------------------------------------
// §H  Theme-asset walker
// ---------------------------------------------------------------------------

// §6.14  collectThemeFiles -- recursively walk _site/assets/.
async function collectThemeFiles(themeRoot) {
  const out = [];
  async function walk(relPath) {
    const dirents = await fs.readdir(path.join(themeRoot, relPath), { withFileTypes: true });
    for (const d of dirents) {
      const childRel = relPath === "" ? d.name : path.posix.join(relPath, d.name);
      if (d.isDirectory()) {
        await walk(childRel);
      } else if (d.isFile()) {
        out.push({
          relUnderAssets: childRel,
          srcAbs: path.join(themeRoot, childRel),
          isCss: childRel.endsWith(".css"),
        });
      }
    }
  }
  await walk("");
  return out;
}
