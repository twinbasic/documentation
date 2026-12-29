// The project root: the folder the build runs in. build.bat, serve.bat, CI
// and compare_trees.mjs all start tbdocs there, and a relative --src or --dest
// already resolves against it. The engine takes the root from here rather than
// from where its own files are, so a site that keeps the engine somewhere else
// (a submodule, a path in a file git ignores) builds the same.
//
// The tools of this repository keep lib/repo-paths.mjs, which finds the
// repository from the tool's own file.

import path from "node:path";

/** The folder the build runs in, absolute. */
export const PROJECT_ROOT = path.resolve(process.cwd());
