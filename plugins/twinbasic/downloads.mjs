// The twinBASIC plug-in's refusal of an offline archive that would hold a file
// readers download (builder/plugins.mjs, refuseArchive). The help add-in's
// archive leaves those files on the website: each is in a `downloads` folder
// beside the page that documents it, which the docs' offline_archive skip list
// leaves out, and the Downloads page offers every one of them.

import { readFile } from "node:fs/promises";
import path from "node:path";

// The page that offers every file the documentation publishes for readers.
const DOWNLOADS_PAGE = "Downloads.html";

/**
 * The files of the offline tree that the Downloads page offers (a same-site
 * link with the `download` attribute) and `skip` keeps in the archive.
 *
 * @param {string} offlineRoot  the offline tree
 * @param {(name: string) => boolean} skip
 * @returns {Promise<string[]>} relative, forward slashes; empty when the tree has no Downloads page
 */
export async function downloadsKept(offlineRoot, skip) {
  let html;
  try {
    html = await readFile(path.join(offlineRoot, DOWNLOADS_PAGE), "utf8");
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
  const base = new URL(`file:///tree/${DOWNLOADS_PAGE}`);
  const kept = new Set();
  for (const [tag] of html.matchAll(/<a\s[^>]*>/g)) {
    if (!/\sdownload(?:[\s>=]|$)/.test(tag)) continue;
    const href = /\shref="([^"]*)"/.exec(tag)?.[1];
    if (!href) continue;
    const url = new URL(href.replaceAll("&amp;", "&"), base);
    if (url.protocol !== "file:" || !url.pathname.startsWith("/tree/")) continue;
    const name = decodeURIComponent(url.pathname.slice("/tree/".length));
    if (!skip(name)) kept.add(name);
  }
  return [...kept].sort();
}

/**
 * Why the archive is not to be written, or null: the files of the Downloads
 * page it would hold.
 *
 * @param {{ root: string, skip: (name: string) => boolean }} o
 */
export async function refuseDownloads({ root, skip }) {
  const kept = await downloadsKept(root, skip);
  if (kept.length === 0) return null;
  return (
    `it would hold ${kept.length} file(s) the Downloads page offers, ` +
    `which stay on the website; put each in a downloads folder, or add it to offline_archive's skip in _config.yml:\n` +
    kept.map((k) => `  ${k}\n`).join("")
  );
}
