// The repository root, the engine's own folder, and the paths several tools build
// from them. Every tool takes them from here rather than from the working
// directory, so it runs the same from any folder, and a change to the
// repository's layout is made once.
//
// The engine sits in a folder of the site's repository (modules/twinDocs), so
// the two roots differ: a path of the site's (docs/, plugins/, jobs/) starts at
// REPO_ROOT, and one of the engine's (builder/, book/, its scripts) at
// ENGINE_ROOT.
//
// A path a tool is given on its command line still resolves against the
// working directory, which is what someone typing a relative path expects.

import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The site module's name, at the repository root (scripts/lib/site.mjs says what it holds). */
export const SITE_FILE = "twindocs.site.mjs";

/** The engine's folder: the one holding `builder/`, `book/`, `scripts/` and this `lib/`. */
export const ENGINE_ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));

// The nearest folder, from the engine's own upwards, that holds the site module;
// the engine's own when none does.
function siteRoot() {
  for (let dir = ENGINE_ROOT; ; dir = path.dirname(dir)) {
    if (existsSync(path.join(dir, SITE_FILE))) return dir;
    if (path.dirname(dir) === dir) return ENGINE_ROOT;
  }
}

/** The repository root: the site's folder, holding `docs/` and the site module. */
export const REPO_ROOT = siteRoot();

/** A path of the engine's from the repository root, with forward slashes: `engineRel("builder")`. */
export const engineRel = (rel) => path.relative(REPO_ROOT, path.join(ENGINE_ROOT, rel)).replaceAll(path.sep, "/");

/** The documentation source tree, `docs/`, which also holds the build's output trees. */
export const DOCS_DIR = path.join(REPO_ROOT, "docs");
