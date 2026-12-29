// Where the site's sources are, for the gates and tools that find them without a build:
// docs/, and the folders _config.yml's `source_folders:` names (builder/discover.mjs,
// sourceFoldersOf). A gate that walked docs/ alone would pass a page from such a folder
// without having read it.

import path from "node:path";

import { sourceFoldersOf } from "../../builder/discover.mjs";
import { readSiteConfig } from "../../builder/plugins.mjs";
import { markdownFiles } from "../../lib/markdown-files.mjs";
import { DOCS_DIR, REPO_ROOT } from "../../lib/repo-paths.mjs";

/** The folders of `source_folders:`, absolute: all of them, or those whose files are pages. */
export async function sourceFolders({ docs = DOCS_DIR, pagesOnly = false } = {}) {
  return sourceFoldersOf(await readSiteConfig(docs))
    .filter((f) => f.pages || !pagesOnly)
    .map((f) => path.resolve(docs, f.src));
}

/** The folders the site's pages and diagrams are in, absolute: docs/ first. */
export const pageRoots = async (docs = DOCS_DIR) => [docs, ...(await sourceFolders({ docs, pagesOnly: true }))];

/**
 * Every markdown file under those: `file`, its absolute path, and `name`, its path from the
 * repository root with forward slashes, for a message.
 */
export async function pageSources(docs = DOCS_DIR, root = REPO_ROOT) {
  const out = [];
  for (const folder of await pageRoots(docs)) {
    for (const rel of await markdownFiles(folder)) {
      const file = path.join(folder, rel);
      out.push({ file, name: path.relative(root, file).replaceAll(path.sep, "/") });
    }
  }
  return out;
}
