// A package's source tree taken from a local checkout instead of the TWINSERV package cache, for
// package_tests.mjs --package-from: the package's author runs the documentation's cases against
// a build that is not published yet.
//
// The source is either an exported package tree (a folder holding the package's Settings and
// Sources/, as the IDE writes it beside a .twinproj: D:\...\GdiPlus\GdiPlus) or a .twinproj or
// .twinpack file, which is unpacked first. The tree is copied as the TWINSERV cache holds one,
// with one difference handled: the IDE also exports the default packages it loads (VBA, VBRUN)
// into the tree's Packages/ folder, which a published .twinpack does not carry, so a folder under
// Packages/ is copied only when the package's own Settings references it as embedded.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { unpackProject } from "./tb-project.mjs";

const PROJECT_FILE = /\.(twinproj|twinpack)$/i;

/** The version a package's Settings declares, as the IDE shows it: Major.Minor.Build.Revision. */
export function settingsVersion(settings) {
  return ["Major", "Minor", "Build", "Revision"].map((k) => Number(settings[`project.version${k}`] ?? 0)).join(".");
}

/** The folders under Packages/ that a package's Settings references as embedded. */
export function embeddedFolders(settings) {
  const out = new Set();
  for (const r of settings["project.references"] ?? []) {
    const m = /^\/Packages\/([^/\\]+)$/.exec(typeof r.path32 === "string" ? r.path32 : "");
    if (m) out.add(m[1]);
  }
  return out;
}

const sameId = (a, b) => String(a).replace(/[{}]/g, "").toUpperCase() === String(b).replace(/[{}]/g, "").toUpperCase();

/**
 * The local package's tree, staged as `<work>/tree`: copied from a folder, or unpacked from a
 * .twinproj or .twinpack. It must be the package the test project references: its Settings'
 * project.id is the reference's id.
 *
 * @param {string} source  a package tree, or a .twinproj or .twinpack file
 * @param {object} o
 * @param {string} o.id    the project id of the package the test project references
 * @param {string} o.name  the package's name, for the messages
 * @param {string} o.work  a folder of this run's own; it is emptied first, and removed when the
 *                         source is refused
 * @param {(project: string, folder: string) => void} [o.unpack]  unpackProject, or a stand-in
 * @returns {{tree: string, version: string}}
 * @throws {Error} a message for the command line when the source is not that package
 */
export function stageLocalPackage(source, o) {
  try {
    return stage(source, o);
  } catch (e) {
    rmSync(o.work, { recursive: true, force: true });
    throw e;
  }
}

function stage(source, { id, name, work, unpack = unpackProject }) {
  const src = path.resolve(source);
  if (!existsSync(src)) throw new Error(`--package-from: ${src} does not exist`);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });

  let from = src;
  if (statSync(src).isFile()) {
    if (!PROJECT_FILE.test(src))
      throw new Error(`--package-from: ${src} is neither a folder nor a .twinproj or .twinpack`);
    from = path.join(work, "unpacked");
    try {
      unpack(src, from);
    } catch (e) {
      throw new Error(`--package-from: cannot unpack ${src}: ${e.message}`);
    }
  }

  const settingsFile = path.join(from, "Settings");
  if (!existsSync(settingsFile)) {
    throw new Error(
      `--package-from: ${from} holds no Settings file: give the package's exported folder, or its .twinproj`,
    );
  }
  let settings;
  try {
    settings = JSON.parse(readFileSync(settingsFile, "utf8"));
  } catch (e) {
    throw new Error(`--package-from: ${settingsFile} is not JSON: ${e.message}`);
  }
  if (!sameId(settings["project.id"], id)) {
    throw new Error(
      `--package-from: ${from} is the project ${settings["project.id"] ?? "with no id"}` +
        ` (${settings["project.name"] ?? "no name"}), not ${name}, ${id}`,
    );
  }
  if (!existsSync(path.join(from, "Sources"))) throw new Error(`--package-from: ${from} has no Sources folder`);

  const tree = path.join(work, "tree");
  const keep = embeddedFolders(settings);
  mkdirSync(tree, { recursive: true });
  for (const e of readdirSync(from, { withFileTypes: true })) {
    const at = path.join(from, e.name);
    if (e.isDirectory() && e.name === "Packages") {
      mkdirSync(path.join(tree, "Packages"), { recursive: true });
      for (const p of readdirSync(at, { withFileTypes: true })) {
        if (p.isDirectory() && keep.has(p.name)) {
          cpSync(path.join(at, p.name), path.join(tree, "Packages", p.name), { recursive: true });
        }
      }
      continue;
    }
    // Build/ is the IDE's output beside a project, never part of a package.
    if (e.isDirectory() && e.name === "Build") continue;
    cpSync(at, path.join(tree, e.name), { recursive: true });
  }
  return { tree, version: settingsVersion(settings) };
}
