# Offline HTML rewrite in the render workers

Companion to [PLAN-sab-pull-scheduler.md](PLAN-sab-pull-scheduler.md). This is
built; it is kept for the decisions behind it.

The per-page offline URL rewrite (`deriveOfflinePage`: strip the SEO metadata,
rewrite every URL from absolute to page-relative, inject the offline search
setup) is pure compute, and was ~700 ms on the main thread. It runs in the
render workers, so it spreads across the CPUs, and `writeOffline` is left with
the I/O.

## How it is built

- **`offline-rewrite.mjs`** holds the pure functions and no `node:fs`, so a
  worker may import it: `deriveOfflinePage`, `deriveOfflinePageCached`,
  `sliceNavBlock`, `deriveOfflineCss`, `deriveOfflineRedirect`,
  `buildSitePathsSync`, `offlineExcluded` and the URL-resolution helpers.
  **`offline.mjs`** keeps the I/O and the `acorn`-dependent patching of
  `just-the-docs.js`, including `enumerateVendoredThemeAssets`, which lives
  there so that the worker-imported module stays free of `node:fs`.
- **The set of site paths is built without reading `_site/`**:
  `buildSitePathsSync(pages, staticFiles, excludePatterns, stubs,
  themeAssetRels)`. The theme assets are known statically (the vendored
  `builder/vendor/just-the-docs/assets/`) plus two generated CSS paths
  (`assets/css/tb-highlight.css`, `assets/css/just-the-docs-combined.css`).
- **The shared payload** that `dispatch` broadcasts carries `sitePathsArr`,
  `offlineExcludePatterns` and `skipOffline`.
- **In a render worker**, after the template step and unless `skipOffline`: it
  builds a `Set` of the site paths and fresh caches, runs the nav-cache pre-pass
  (the first page of each destination directory is rewritten, and its nav block
  substituted into the others), and stores `offlineHtml` and `offlineMisses` on
  each page. The delta returned to the main thread carries them.
- **`writeOffline`** takes `precomputed: true` and `sitePaths`, writes
  `page.offlineHtml` as it is, and skips the `_site/assets/` walk. Without the
  option the old CPU path is kept, for the diff tools.

## Why the per-worker caches cost nothing that matters

Each worker has its own nav-cache and URL-resolution caches. The sidebar nav
block is about 80 KB and identical on every page before the rewrite, which is
why the nav-cache exists (about 200 destination directories). A directory split
across a chunk boundary is rewritten once in each chunk: with 16 workers, at most
15 extra rewrites at ~0.24 ms each. The per-page body URLs are few (5--20 a page)
and a Set lookup each, so the duplicated resolution comes to ~32 ms of CPU across
16 parallel workers: about 2 ms of wall-clock, against ~500 ms saved. The cache
is an optimisation and no correctness depends on it. Returning `offlineHtml`
about doubles the size of each delta, an estimated +40 ms a worker at
structured-clone throughput.

## Rule

The offline tree must stay byte-identical to what the main-thread path
produces: compare `_site-offline/` with `scripts/compare_trees.mjs` after a
change to either module.
