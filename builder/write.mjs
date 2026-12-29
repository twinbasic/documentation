// Phase 5 WRITE ONLINE: materialise the in-memory page set, the vendored
// just-the-docs JS, and the static-file inventory onto disk under the
// configured destination root.//
// One entry point: writePhase(pages, staticFiles, { destRoot, dryRun }).
// Three write surfaces in parallel after a clean-then-write prepare:
//
//   * writePages       -- page.destPath ← page.html (book.html skipped).
//   * copyStaticFiles  -- each staticFile.srcPath → <destRoot>/<destRel>, and
//                          each of the theme's assets likewise (theme.mjs,
//                          themeAssets).
//
// No URL rewriting, no auxiliaries (sitemap / robots / search index),
// no redirect stubs, no offline / PDF tree -- those are Phases 6-8.

import { promises as fs } from "node:fs";
import path from "node:path";
import { isOutputTree, OUTPUT_TREES } from "../lib/markdown-files.mjs";
import { PROJECT_ROOT } from "./project-root.mjs";

const LIMIT = 64;

export const WRITE_LIMIT = LIMIT;

// Per-build mkdir cache (cleared at writePhase entry). Avoids ~76% of
// mkdir syscalls on the current ~1,080-file inventory.
const mkdirCache = new Set();
const mkdirInflight = new Map();

export async function writePhase(
  pages,
  staticFiles,
  { destRoot, dryRun = false, themeAssets = [], generatedAssets = [], baseurl = "", skipPages = false } = {},
) {
  if (!destRoot) {
    throw new Error("writePhase requires a destRoot");
  }

  mkdirCache.clear();
  mkdirInflight.clear();

  if (dryRun) {
    const pagesToWrite = pages.filter((p) => p.html !== undefined).length;
    const skipped = pages.length - pagesToWrite;
    console.log(
      `[dry-run] would write ${pagesToWrite} pages (${skipped} skipped), ` +
        `${themeAssets.length} theme assets, ${generatedAssets.length} generated assets, ` +
        `${staticFiles.length} static files to ${destRoot}`,
    );
    return {
      pages: { written: pagesToWrite, skipped },
      theme: { copied: 0 },
      staticFiles: { copied: 0 },
    };
  }

  // Pages, theme assets, and static files run in parallel.
  // Generated assets run after them as a defensive sequence: should a
  // generated asset ever land at the same rel as a theme's file, the
  // generated content wins. No such collision exists today.
  const [pagesStats, themeStats, staticStats] = await Promise.all([
    skipPages ? { written: 0, skipped: 0 } : writePages(pages, destRoot, LIMIT),
    copyStaticFiles(themeAssets, destRoot, LIMIT, baseurl),
    copyStaticFiles(staticFiles, destRoot, LIMIT, baseurl),
  ]);
  await writeGeneratedAssets(generatedAssets, destRoot, LIMIT, baseurl);

  return {
    pages: pagesStats,
    theme: themeStats,
    staticFiles: staticStats,
  };
}

// ---------- Generated assets (Phase 11 B2) ------------------------------

// Build-time-generated files (the highlight stylesheet, highlight-theme.mjs)
// written under <destRoot>/.
// Generated CSS goes through the same baseurl rewrite the theme-asset copy
// applies, so `url("/favicon.png")` (from the SCSS `$logo` setting) resolves
// correctly on sub-path deployments.
async function writeGeneratedAssets(assets, destRoot, limit, baseurl) {
  const cssTransform = baseurl ? cssBaseurlTransformer(baseurl) : null;
  await runLimited(assets, limit, async ({ rel, content }) => {
    const out = cssTransform && rel.endsWith(".css") ? cssTransform(content) : content;
    const dest = path.join(destRoot, rel);
    await mkdirRec(path.dirname(dest));
    await safeWrite(dest, () => fs.writeFile(dest, out, "utf8"));
  });
}

// ---------- §5.1 prepareDestinations ------------------------------------

// The trees a run prepares beside its online tree `destRoot`. `roots` are the
// trees it writes: <dest>-offline and <dest>-pdf only when their passes run.
// `gone` are the siblings whose pass it skips. A build removes them, so no
// tree from an earlier build survives beside this one and none is left empty.
// Serve mode skips both passes and owns its one tree, so it removes nothing.
export function destinationTrees(destRoot, { skipOffline, skipPdf, serve = false }) {
  const roots = [destRoot];
  const gone = [];
  (skipOffline ? gone : roots).push(`${destRoot}-offline`);
  (skipPdf ? gone : roots).push(`${destRoot}-pdf`);
  return { roots, gone: serve ? [] : gone };
}

// Empties each of `roots`, creating it if need be, and removes each of `gone`.
export async function prepareDestinations(roots, dryRun, gone = []) {
  if (dryRun) {
    for (const root of roots) console.log(`[dry-run] would clean ${root}`);
    for (const root of gone) console.log(`[dry-run] would remove ${root}`);
    return;
  }
  const all = [...roots, ...gone];
  for (const root of all) {
    if (!isUnderProject(root)) {
      throw new Error(`refusing to clean ${root}: not under the project tree`);
    }
  }
  await Promise.all(
    all.map(async (root) => {
      await fs.rm(root, { recursive: true, force: true });
      if (roots.includes(root)) await fs.mkdir(root, { recursive: true });
    }),
  );
}

// Pre-create all page output directories so writePages can skip mkdir
// entirely.  Runs as a separate task concurrently with render workers.
export async function preparePageDirs(pages, staticFiles, destRoot, offlineRoot) {
  assertNoDestinationCollisions(pages, staticFiles);
  const dirs = new Set();
  for (const page of pages) {
    if (page.destPath) {
      dirs.add(path.dirname(path.join(destRoot, page.destPath)));
      if (offlineRoot) dirs.add(path.dirname(path.join(offlineRoot, page.destPath)));
    }
  }
  await Promise.all([...dirs].map((d) => fs.mkdir(d, { recursive: true })));
}

export function isUnderProject(destRoot) {
  const rel = path.relative(PROJECT_ROOT, destRoot);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

// Inside the source tree, what both discover (`_config.yml` excludes `_*`)
// and serve's watcher skip is a folder directly under it that isOutputTree
// names, and everything in it. Anything else there is taken for source:
// after a build to --dest docs/preview, the next build over docs/ fails the
// publish allowlist on the last one's output, and a serve to a folder that
// discover skips but the watcher does not rebuilds on its own writes.
// Cleaning a destination that is or contains the source tree deletes the
// source. runBuild calls this before discover, which is the first to fail.
// The refusal is marked as a command-line error, which tbdocs exits 2 on.
export function assertDestinationClearOfSource(srcRoot, destRoot) {
  const refuse = (message) => Object.assign(new Error(message), { commandLine: true });
  const rel = path.relative(srcRoot, destRoot);
  if (path.isAbsolute(rel)) return;
  const segs = rel.split(path.sep);
  if (segs.every((s) => s === ".." || s === "")) {
    throw refuse(
      `refusing --dest ${destRoot}: it is or contains the source tree ${srcRoot}, which cleaning it would delete`,
    );
  }
  if (segs[0] === ".." || isOutputTree(segs[0])) return;
  throw refuse(
    `refusing --dest ${destRoot}: it is inside the source tree, so a build would read its output back as source, ` +
      `or serve would rebuild on its own writes. Use a folder directly under ${srcRoot} whose name starts with ` +
      `${OUTPUT_TREES.join(", ")}, or one inside such a folder, or one outside ${srcRoot}.`,
  );
}

// ---------- §5.2 writePages ---------------------------------------------

async function writePages(pages, destRoot, limit) {
  let written = 0;
  let skipped = 0;
  await runLimited(pages, limit, async (page) => {
    if (page.html === undefined) {
      skipped++;
      return;
    }
    const dest = path.join(destRoot, page.destPath);
    await safeWrite(dest, () => fs.writeFile(dest, page.html, "utf8"));
    written++;
  });
  return { written, skipped };
}

// Build-time CSS rewriter for non-empty baseurl deployments. Root-
// absolute `url("/path")` references (e.g. the .site-logo background-
// image's `url("/favicon.png")` in just-the-docs-combined.css) resolve
// to the wrong location when GitHub Pages serves the site under a
// sub-path. Prepending the baseurl makes them resolve correctly without
// requiring a re-extraction of the vendored CSS.
//
// Protocol-relative URLs (`url("//cdn.../foo")`) are left alone via
// the negative lookahead.
function cssBaseurlTransformer(baseurl) {
  return (css) =>
    css.replace(/url\((["']?)\/(?!\/)([^)"']*)\1\)/g, (_whole, q, rest) => `url(${q}${baseurl}/${rest}${q})`);
}

// ---------- §5.4 copyStaticFiles ----------------------------------------

async function copyStaticFiles(staticFiles, destRoot, limit, baseurl) {
  const cssTransform = baseurl ? cssBaseurlTransformer(baseurl) : null;
  let copied = 0;
  await runLimited(staticFiles, limit, async (file) => {
    const dest = path.join(destRoot, file.destRel);
    await mkdirRec(path.dirname(dest));
    if (cssTransform && file.destRel.endsWith(".css")) {
      const raw = await fs.readFile(file.srcPath, "utf8");
      await safeWrite(dest, () => fs.writeFile(dest, cssTransform(raw), "utf8"));
    } else {
      await safeWrite(dest, () => fs.copyFile(file.srcPath, dest));
    }
    copied++;
  });
  return { copied };
}

// ---------- §6.4 assertNoDestinationCollisions --------------------------

export function assertNoDestinationCollisions(pages, staticFiles) {
  const pageDests = new Set(pages.filter((p) => p.html !== undefined).map((p) => p.destPath));
  const collisions = staticFiles.filter((s) => pageDests.has(s.destRel));
  if (collisions.length > 0) {
    const detail = collisions.map((c) => `  ${c.destRel} (from ${c.srcPath})`).join("\n");
    throw new Error(`destination collision: ${collisions.length} static files would overwrite pages:\n${detail}`);
  }
}

// ---------- §6.1 mkdirRec with cache + inflight collapse ----------------

export async function mkdirRec(dir) {
  if (mkdirCache.has(dir)) return;
  const pending = mkdirInflight.get(dir);
  if (pending) return pending;
  const p = fs.mkdir(dir, { recursive: true }).then(() => {
    mkdirCache.add(dir);
    mkdirInflight.delete(dir);
  });
  mkdirInflight.set(dir, p);
  return p;
}

// ---------- §6.2 runLimited ---------------------------------------------

export async function runLimited(items, limit, fn) {
  if (items.length === 0) return;
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      await fn(items[i]);
    }
  });
  await Promise.all(workers);
}

// Phase 6 substeps (redirects, sitemap, search) share this one-shot
// "ensure parent dir then write the file" helper. Centralised so the
// mkdir cache is shared across the orchestrator's later writes too.
export async function writeFileMkdirp(filePath, content) {
  await mkdirRec(path.dirname(filePath));
  await safeWrite(filePath, () => fs.writeFile(filePath, content));
}

// ---------- §5.6 safeWrite ----------------------------------------------

export async function safeWrite(dest, fn) {
  try {
    return await fn();
  } catch (err) {
    throw new Error(`failed at ${dest}: ${err.message}`, { cause: err });
  }
}
