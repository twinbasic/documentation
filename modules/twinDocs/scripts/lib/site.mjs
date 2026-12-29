// What the site tells the engine's gates and tools about itself: the default
// export of `twindocs.site.mjs` at the project root, read once, here. A gate
// that needs a fact about the site takes it from SITE, so that the gate itself
// names no page, folder or tool of any one site (WIP.Engine.md, phase 6).
//
//   gates    `test` and `check`, the two sets run_gates.mjs runs, each gate what
//            follows `node` on its command line. The engine's own are in
//            gates.mjs, for the site to take in. `longest` names the site's
//            gates to start early: a script's file name, or a test file's path.
//   a11y     what the accessibility scan audits (axe-scan.mjs): `samplePages`,
//            each a page's path in the built tree; `stateAudits`, `{ filePath,
//            state }`, the state a name in PAGE_STATES; `fullNavPage`. And what
//            pick_a11y_sample.mjs holds the sample to beside its own list:
//            `families`, constructs of the site's own markup, and `anchors`,
//            pages that always stay, each with its reason.
//   freshness  what check_tree_fresh.mjs compares a built tree with beside the
//            engine and the source tree: `sources`, files and folders from the
//            project root; `ignoredFiles`, names, and `ignoredPaths`, paths,
//            which the build writes among them.
//   workflows  the CI workflows check_ci_workflows.mjs reads: the `job` that
//            builds, the `files` under .github/workflows/, and `allowed`, the
//            differences from the wrappers that are meant.
//   gateLists  what check_gate_lists.mjs reads: the `page` that owns the numbered
//            lists, and the `folders` of developer pages and the files `also` read
//            for a gate count in their prose.
//   cliCases  the module, from the project root, with the recorded command-line
//            cases of the site's own tools (cli-case-kit.mjs says what it holds).
//   tooling  the site's own scripts, as globs from the project root, which
//            check_regex_safety.mjs reads beside the engine's.

import path from "node:path";
import { pathToFileURL } from "node:url";
import { REPO_ROOT, SITE_FILE } from "../../lib/repo-paths.mjs";

export { SITE_FILE };

/** The site's own statement; see the opening comment for its parts. */
export const { default: SITE } = await import(pathToFileURL(path.join(REPO_ROOT, SITE_FILE)).href);
