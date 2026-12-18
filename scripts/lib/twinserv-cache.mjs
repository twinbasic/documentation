// The cache of TWINSERV packages that sample templates and test projects embed
// (embeddedPackages in example-batches.mjs): check_examples, package_tests,
// shoot_docs and the xCalendar probe take a package's source tree from it, and
// the tblaunch repository's run check reads it without filling it.
//
// It is %LOCALAPPDATA%\tb-twinserv, the second exception, after tbbroker, to the
// rule that nothing writes outside the repository and the temp folder (owner,
// 2026-12-18; WIP.md's Don'ts): every checkout and tblaunch share it, and TEMP is
// emptied by Windows' temporary-file cleanup. Storage Sense emptied 18 of its
// trees in %TEMP% on 2026-12-17 and left their folders.
//
// For each package version `<key>` (`<GUID>_<a.b.c.d>`, embeddedPackages' key):
//   <key>.twinpack     the package as TWINSERV serves it, downloaded once
//   <key>\             the package's source tree, unpacked from it
//   <key>.files.json   the tree's manifest, written once the tree is unpacked:
//                      {"format":1,"files":{"<path>":<size>,...}}, each path
//                      relative to the tree with forward slashes, each size in
//                      bytes. The manifest is beside the tree, not in it, since
//                      the tree is copied whole into a project's Packages\.
// A tree is complete when its manifest is there and the tree's files are exactly
// the ones it lists, each of the size it lists. One that is not is unpacked again
// from the .twinpack, which is downloaded again when it is gone or does not unpack.

import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { downloadPackage } from "../../indexer/lib/twinserv-client.mjs";
import { unpackProject } from "./tb-project.mjs";

export const MANIFEST_FORMAT = 1;

/** The cache folder: %LOCALAPPDATA%\tb-twinserv. */
export function twinservCacheDir(env = process.env) {
  if (!env.LOCALAPPDATA) throw new Error("LOCALAPPDATA is not set, so the TWINSERV package cache has no folder");
  return path.join(env.LOCALAPPDATA, "tb-twinserv");
}

/** The files of a package version in the cache: its tree, its .twinpack and its manifest. */
export function cachePaths(key, cache = twinservCacheDir()) {
  const tree = path.join(cache, key);
  return { tree, twinpack: `${tree}.twinpack`, manifest: `${tree}.files.json` };
}

/** Every file under `tree`, path (forward slashes, relative to the tree) to size. */
export function treeFiles(tree) {
  const files = {};
  for (const e of readdirSync(tree, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;
    const full = path.join(e.parentPath, e.name);
    files[path.relative(tree, full).split(path.sep).join("/")] = statSync(full).size;
  }
  return files;
}

/**
 * Whether the tree is complete: its manifest is there, and the tree holds exactly
 * the files the manifest lists, each of the size it lists. A stat a file and one
 * directory walk; no file is read.
 */
export function treeComplete(tree, manifest) {
  let listed;
  try {
    const m = JSON.parse(readFileSync(manifest, "utf8"));
    if (m?.format !== MANIFEST_FORMAT || typeof m.files !== "object" || m.files === null) return false;
    listed = m.files;
  } catch {
    return false;
  }
  let found;
  try {
    found = treeFiles(tree);
  } catch {
    return false;
  }
  const names = Object.keys(listed);
  if (names.length !== Object.keys(found).length) return false;
  return names.every((n) => found[n] === listed[n]);
}

// Written beside the target and renamed over it, so that a reader never sees half a file.
function writeAtomic(file, data) {
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, data);
  renameSync(tmp, file);
}

/**
 * The package's source tree in the cache, made complete first: unpacked from its
 * .twinpack when the tree fails treeComplete, and the .twinpack downloaded from
 * TWINSERV when it is not there or does not unpack.
 *
 * The tree is unpacked into a folder of its own and moved into place, and its
 * manifest written last, so a run that stops half way leaves a tree that fails the
 * check rather than one that passes it.
 *
 * @param {{id: string, key: string, folder: string, version: object}} p  an entry of embeddedPackages
 * @param {object} [o]
 * @param {string} [o.cache]   the cache folder (twinservCacheDir())
 * @param {(line: string) => void} [o.log]  told of each download and unpacking
 * @param {(id: string, version: object) => Promise<Buffer>} [o.download]  TWINSERV's download
 * @returns {Promise<string>} the tree's path
 * @throws {Error} when the package cannot be downloaded or unpacked
 */
export async function ensurePackage(
  p,
  { cache = twinservCacheDir(), log = () => {}, download = downloadPackage } = {},
) {
  const { tree, twinpack, manifest } = cachePaths(p.key, cache);
  if (treeComplete(tree, manifest)) return tree;
  mkdirSync(cache, { recursive: true });
  const downloadIt = async () => {
    log(`downloading ${p.folder} (${p.key}) from TWINSERV`);
    let bytes;
    try {
      bytes = await download(p.id, p.version);
    } catch (e) {
      throw new Error(`cannot download ${p.folder} (${p.key}) from TWINSERV: ${e.message}`);
    }
    writeAtomic(twinpack, bytes);
  };
  if (!existsSync(twinpack)) await downloadIt();

  const staging = `${tree}.${process.pid}.unpacking`;
  const unpack = () => {
    rmSync(staging, { recursive: true, force: true });
    unpackProject(twinpack, staging);
  };
  log(`unpacking ${p.folder} (${p.key}) into ${cache}`);
  try {
    unpack();
  } catch {
    // A .twinpack cut short or damaged: TWINSERV's copy, once.
    await downloadIt();
    try {
      unpack();
    } catch (e) {
      rmSync(staging, { recursive: true, force: true });
      throw new Error(`cannot unpack ${p.folder} (${p.key}): ${e.message}`);
    }
  }
  const files = treeFiles(staging);
  rmSync(manifest, { force: true });
  rmSync(tree, { recursive: true, force: true });
  renameSync(staging, tree);
  writeAtomic(manifest, `${JSON.stringify({ format: MANIFEST_FORMAT, files }, null, "\t")}\n`);
  return tree;
}

/** ensurePackage for each package, in order: their trees' paths. */
export async function ensurePackages(list, o) {
  const trees = [];
  for (const p of list) trees.push(await ensurePackage(p, o));
  return trees;
}
