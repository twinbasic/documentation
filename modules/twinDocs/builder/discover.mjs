// Phase 1 of tbdocs: walk the source tree once and produce a normalized
// inventory that every later phase consumes.
//
// It is three steps, so that the build can give the middle one to its lanes
// (tbdocs.mjs: discoverList, discoverRead:i, discover): listSources and
// cutPieces on the main thread, discover-read.mjs's readPiece for each piece,
// which is every file opened, and assemble on the main thread again.
// `discover` is the same steps in one call and one piece, for the tools that
// want the inventory and have no lanes.

import fg from "fast-glob";
import { existsSync } from "node:fs";
import path from "node:path";

import { PAGE_EXT, readPiece, toPosix } from "./discover-read.mjs";
import { picturePairs } from "./theme-pictures.mjs";

/**
 * The files under `srcRoot` that `ignore` does not leave out, sorted, in two
 * lists: the .md and .html files, each a page if it has frontmatter, and the
 * others, which are static files.
 */
export async function listSources(srcRoot, ignore = []) {
  const allFiles = await fg("**/*", {
    cwd: srcRoot,
    dot: false,
    onlyFiles: true,
    followSymbolicLinks: false,
    ignore,
  });
  allFiles.sort();
  const pageRels = [];
  const otherRels = [];
  for (const srcRel of allFiles) (PAGE_EXT.test(srcRel) ? pageRels : otherRels).push(srcRel);
  return { pageRels, otherRels };
}

/**
 * _config.yml's `source_folders:`, the folders outside the source tree whose files the
 * site has too, for a site that keeps its assets beside its pages and not among them, or
 * that publishes the pages of another repository, a submodule's:
 *
 *     source_folders:
 *       - src: ../assets       # relative to the source tree
 *         dest: assets         # the folder of the site its files are in, "" for the root
 *       - src: ../modules/engine/docs/Guide
 *         dest: Guide
 *         pages: true
 *         gh_edit_repository: https://github.com/someone/engine
 *         gh_edit_source: docs/Guide
 *
 * Without `pages: true` their files are static files, .md and .html ones included. With it,
 * an .md or .html file with frontmatter is a page, as if it were in the source tree at its
 * path under `dest`: its `srcRel` is that path, by which links and the build's messages name
 * it, and only its `srcPath` says where it is. The folder's .dot diagrams are rendered too
 * (dot.mjs). `exclude:` applies to each file's path in its folder, and the publish allowlist
 * to them all (publish-policy.mjs).
 *
 * The site's own gh_edit_* keys lead to its source tree, so a folder's pages have an edit
 * link only when the folder gives `gh_edit_source`, the folder's path in its repository. It
 * may give the other EDIT_KEYS too, where they are not the site's.
 *
 * @returns {{ src: string, dest: string, pages: boolean, edit: object }[]}  `dest` with no
 *   slash at either end; `edit` the entry's own gh_edit_* keys
 */
export function sourceFoldersOf(config) {
  const list = config?.source_folders ?? [];
  if (!Array.isArray(list)) throw new Error("_config.yml: source_folders: must be a list of { src, dest }");
  return list.map((entry) => {
    const { src, dest, pages = false } = entry ?? {};
    if (typeof src !== "string" || !src || typeof dest !== "string") {
      throw new Error(`_config.yml: source_folders: ${JSON.stringify(entry)} is not { src, dest }, two paths`);
    }
    if (typeof pages !== "boolean") {
      throw new Error(`_config.yml: source_folders: ${src}: pages: ${JSON.stringify(pages)} is not true or false`);
    }
    const parts = toPosix(dest).split("/").filter(Boolean);
    if (parts.includes("..")) throw new Error(`_config.yml: source_folders: dest: ${dest} is outside the site`);
    const edit = Object.fromEntries(EDIT_KEYS.filter((key) => key in entry).map((key) => [key, entry[key]]));
    return { src: toPosix(src).replace(/\/+$/, ""), dest: parts.join("/"), pages, edit };
  });
}

// The keys of an edit link that depend on where a page's source is.
const EDIT_KEYS = ["gh_edit_repository", "gh_edit_branch", "gh_edit_source", "gh_edit_view_mode"];

/**
 * The files of `folders` (sourceFoldersOf), as cutPieces takes them: `files` its `extra`, and
 * `pageFiles` the .md and .html files of the folders with `pages`, each with the page's
 * `folder`: `rel`, its path in the folder, and the folder's `edit`.
 */
export async function listSourceFolders(srcRoot, folders, ignore = []) {
  const files = [];
  const pageFiles = [];
  for (const { src, dest, pages, edit } of folders) {
    const cwd = path.resolve(srcRoot, src);
    if (!existsSync(cwd)) throw new Error(`_config.yml: source_folders: there is no folder ${cwd}`);
    const { pageRels, otherRels } = await listSources(cwd, ignore);
    const at = (rel) => ({ src: `${src}/${rel}`, dest: dest ? `${dest}/${rel}` : rel });
    if (pages) for (const rel of pageRels) pageFiles.push({ ...at(rel), folder: { rel, edit } });
    for (const rel of pages ? otherRels : [...pageRels, ...otherRels].sort()) files.push(at(rel));
  }
  return { files, pageFiles };
}

/**
 * Throws when two of `files` have one path in the site: which is published would be chance.
 * `key` is the field that holds the path: a static file's `destRel`, or a page's `srcRel` or
 * `destPath`.
 */
export function assertOneSourceEach(files, key = "destRel") {
  const by = new Map();
  for (const { [key]: dest, srcPath } of files) {
    const rel = toPosix(dest);
    if (by.has(rel)) throw new Error(`two files would be published as ${rel}: ${by.get(rel)} and ${srcPath}`);
    by.set(rel, srcPath);
  }
}

/**
 * A listing cut into `count` pieces for readPiece, and what assemble needs to
 * put their results together. `extra` is the static files from outside the
 * tree ({ src, dest }, `src` relative to the source root: _config.yml's
 * bundle_extra, and the files of its source_folders), which are sized and paired with the others.
 * `pageFiles` is the page files from outside it (listSourceFolders).
 *
 * Piece i holds every count-th page file, static file and picture pair from
 * the i-th on, so that each piece has its share of every folder: the listing
 * is sorted, and a folder's files are alike in size.
 */
export function cutPieces({ pageRels, otherRels }, count, extra = [], pageFiles = []) {
  const statics = [
    ...otherRels.map((rel) => ({ srcRel: toPosix(rel), src: rel, extra: false })),
    ...extra.map((e) => ({ srcRel: e.dest, src: e.src, extra: true })),
  ];
  const pairs = picturePairs(statics);
  const pieces = Array.from({ length: Math.max(1, count) }, () => ({
    pageRels: [],
    pageFiles: [],
    statSrcs: [],
    pairs: [],
  }));
  const share = (list, add) => {
    for (const [i, item] of list.entries()) add(pieces[i % pieces.length], item);
  };
  share(pageRels, (piece, rel) => piece.pageRels.push(rel));
  share(pageFiles, (piece, file) => piece.pageFiles.push(file));
  share(statics, (piece, s) => piece.statSrcs.push(s.src));
  share(pairs, (piece, [, light, dark]) => piece.pairs.push([light, dark]));
  return { pieces, statics, pairs };
}

/**
 * The inventory, from cutPieces' plan and each piece's result (readPiece), in
 * the pieces' order: the pages and the static files, sorted, with the files
 * from outside the tree after the others, and the picture pairs' sizes.
 */
export function assemble(srcRoot, { pieces, statics, pairs }, results) {
  const count = pieces.length;
  // Item j of a shared-out list is item floor(j / count) of piece j % count.
  const from = (j, field) => results[j % count][field][Math.floor(j / count)];
  const pages = [];
  const staticFiles = [];
  const extras = [];
  for (const result of results) {
    for (const page of result.pages) pages.push(page);
    for (const { src, srcRel, size } of result.plain) {
      staticFiles.push({ srcPath: path.join(srcRoot, src), srcRel, destRel: srcRel, size });
    }
  }
  for (const [j, s] of statics.entries()) {
    const srcPath = s.extra ? path.resolve(srcRoot, s.src) : path.join(srcRoot, s.src);
    (s.extra ? extras : staticFiles).push({ srcPath, srcRel: s.srcRel, destRel: s.srcRel, size: from(j, "sizes") });
  }
  sortInventory(pages, staticFiles);
  staticFiles.push(...extras);
  const pictureSizes = Object.create(null);
  for (const [j, [light]] of pairs.entries()) {
    const size = from(j, "pairSizes");
    if (size) pictureSizes[light] = size;
  }
  return { pages, staticFiles, pictureSizes };
}

// Puts the pages and the static files in the order every later phase relies
// on, in place.
//
// Jekyll sorts site.pages by basename (`name` = basename with extension) via
// `lib/jekyll/reader.rb:44`'s `site.pages.sort_by!(&:name)`. Mirror that, but
// with an explicit `srcRel` tie-break rather than by leaning on Array#sort's
// stability.
//
// Stability is not enough here, and the reason is easy to miss: the pages
// arrive piece by piece, NOT in the listing's order, and before the pieces
// they arrived as each file's read resolved. A stable sort then preserves that
// order for every tied basename -- and ~111 folder-style classes are all named
// `index.md`, so the ties are not rare. Two builds of identical sources
// ordered those pages differently, which reordered `search-data.json` (545 of
// 3724 entries moved between two runs of the same commit) and made the file
// non-reproducible.
//
// Static files keep the full-path sort -- Jekyll's reader sorts them with
// `site.static_files.sort_by!(&:relative_path)`, which is what `bySrcRel`
// does.
function sortInventory(pages, staticFiles) {
  pages.sort(byName);
  staticFiles.sort(bySrcRel);
}

export async function discover(srcRoot, ignore = []) {
  const plan = cutPieces(await listSources(srcRoot, ignore), 1);
  const result = readPiece(srcRoot, plan.pieces[0]);
  for (const w of result.warnings) console.warn(w);
  const { pages, staticFiles } = assemble(srcRoot, plan, [result]);
  return { pages, staticFiles };
}

function basename(p) {
  const i = p.lastIndexOf("/");
  return i < 0 ? p : p.slice(i + 1);
}

function byName(a, b) {
  const an = basename(a.srcRel);
  const bn = basename(b.srcRel);
  if (an !== bn) return an < bn ? -1 : 1;
  return bySrcRel(a, b);
}

function bySrcRel(a, b) {
  return a.srcRel < b.srcRel ? -1 : a.srcRel > b.srcRel ? 1 : 0;
}
