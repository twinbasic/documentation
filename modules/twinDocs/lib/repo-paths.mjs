// The repository root, the engine's own folder, and the paths several tools build
// from them. Every tool takes them from here rather than from the working
// directory, so it runs the same from any folder, and a change to the
// repository's layout is made once.
//
// Where the engine sits in a folder of a site's repository (modules/twinDocs),
// the two roots differ: a path of the site's (docs/, plugins/, jobs/) starts at
// REPO_ROOT, and one of the engine's (builder/, book/, its scripts) at
// ENGINE_ROOT. In the engine's own repository they are the same folder.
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

/**
 * The root for an engine in `engineRoot`: the repository that holds it as
 * `modules/<name>`, when that has a site module; the engine's own folder
 * otherwise, since its own repository is a site too, with a site module of its
 * own. No other folder above is asked: a worktree of the engine's repository
 * may lie inside its main checkout, whose site module is not the worktree's.
 */
export function siteRootOf(engineRoot) {
  const holder = path.resolve(engineRoot, "..", "..");
  const inModules = path.basename(path.dirname(engineRoot)) === "modules";
  return inModules && existsSync(path.join(holder, SITE_FILE)) ? holder : engineRoot;
}

/** The repository root: the site's folder, holding `docs/` and the site module. */
export const REPO_ROOT = siteRootOf(ENGINE_ROOT);

/** A path of the engine's from the repository root, with forward slashes: `engineRel("builder")`. */
export const engineRel = (rel) => path.relative(REPO_ROOT, path.join(ENGINE_ROOT, rel)).replaceAll(path.sep, "/");

/** The documentation source tree, `docs/`, which also holds the build's output trees. */
export const DOCS_DIR = path.join(REPO_ROOT, "docs");
