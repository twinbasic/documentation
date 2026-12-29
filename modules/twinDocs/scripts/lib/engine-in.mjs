// Where a checkout of the repository keeps the engine, for a tool that builds
// another checkout or an older commit: compare_trees.mjs and build_speed.mjs.

import { existsSync } from "node:fs";
import path from "node:path";
import { engineRel } from "../../lib/repo-paths.mjs";

/**
 * The engine's folder in the checkout at `tree`, from its root: where this one has
 * it, or "" in a commit from before the engine had a folder of its own.
 */
export function engineIn(tree) {
  const here = engineRel("");
  return existsSync(path.join(tree, here, "builder", "tbdocs.mjs")) ? here : "";
}
