// What a tool needs to host a sample in an Office program (scripts/vba_host_test.mjs, and the
// `sample9-access`, `sample5-excel` and `sample4-access` setups of scripts/shoot_docs.mjs): the
// sample built for win64 and registered for the current user, the registry kept as it was found
// (HKCU\Software\Classes, the keys that name an add-in, a key of the user's settings), and the
// registration removed again.
//
// The sample's own source writes the control's WebView2 profile and Monaco files under
// %LOCALAPPDATA%; the build used here has that one line moved under the temp folder (`dataPath`
// of myMonacoControl.twin), which is the only change.

import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { launchOnDesktop } from "./tb-ide.mjs";
import { stageProject } from "./tb-project.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TBBUILD = path.join(HERE, "..", "tbbuild.mjs");
const REGSVR32 = path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "regsvr32.exe");

/** The key blocks of a sample's registration: the ProgID's, the control's CLSIDs, interfaces, type library. */
export const OURS = /NewProject|EAEAEAEA/i;

/**
 * The blocks of a .reg export of HKCU\Software\Classes whose key names match `ours` (Sample 9's
 * by default: its ProgID's NewProject and its CLSIDs' EAEAEAEA), per view, as one text.
 */
export function sampleRegistry(ours = OURS) {
  const dir = mkdtempSync(path.join(tmpdir(), "sample-reg-"));
  try {
    const out = {};
    for (const view of ["64", "32"]) {
      const file = path.join(dir, `classes-${view}.reg`);
      const r = spawnSync("reg", ["export", "HKCU\\Software\\Classes", file, "/y", `/reg:${view}`], {
        windowsHide: true,
        stdio: "ignore",
      });
      if (r.status !== 0) throw new Error(`reg export of HKCU\\Software\\Classes (${view}-bit view) failed`);
      const text = readFileSync(file)
        .toString("utf16le")
        .replace(/^\uFEFF/, "");
      const blocks = text.split(/\r?\n\r?\n/).filter((b) => ours.test(b.split(/\r?\n/)[0]));
      out[view] = blocks.join("\r\n\r\n");
    }
    return out;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The lines that differ between two sampleRegistry() results, as `-` and `+` lines. */
export function registryDiff(before, after) {
  const lines = [];
  for (const view of ["64", "32"]) {
    const a = new Set(before[view].split(/\r?\n/));
    const b = new Set(after[view].split(/\r?\n/));
    for (const l of a) if (!b.has(l)) lines.push(`${view}-bit - ${l}`);
    for (const l of b) if (!a.has(l)) lines.push(`${view}-bit + ${l}`);
  }
  return lines;
}

/** Writes back what `before` held and `after` lost (a block the unregistration removed that was there before). */
export function restoreRegistry(before) {
  const dir = mkdtempSync(path.join(tmpdir(), "sample-reg-"));
  try {
    for (const view of ["64", "32"]) {
      if (!before[view]) continue;
      const file = path.join(dir, `before-${view}.reg`);
      writeFileSync(
        file,
        Buffer.concat([
          Buffer.from([0xff, 0xfe]),
          Buffer.from(`Windows Registry Editor Version 5.00\r\n\r\n${before[view]}\r\n`, "utf16le"),
        ]),
      );
      spawnSync("reg", ["import", file, `/reg:${view}`], { windowsHide: true, stdio: "ignore" });
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// The names of the values a block of a .reg export sets, as the export writes them (`@` for the
// default value, else the quoted name); a line that carries on a value's data starts otherwise.
const valueNames = (block) =>
  block
    .split(/\r?\n/)
    .slice(1)
    .map((l) => /^(@|"(?:[^"\\]|\\.)*")=/.exec(l)?.[1])
    .filter(Boolean);

/**
 * Writes back the blocks of `before` (a sampleRegistry() result) that `after` lacks or holds
 * otherwise, and only those: a key the unregistration removed that was there before the build,
 * or one a program changed. A value the key has gained is deleted (`"name"=-`, `@=-`), since an
 * import adds values and never removes one: the VBA editor's References dialog wrote a default
 * value into a type library's version key that had none (Sample 3 in Excel, 2026-12-08).
 * Returns their headers.
 */
export function restoreLostBlocks(before, after) {
  const restored = [];
  const blocks = {};
  for (const view of ["64", "32"]) {
    const afterBlocks = after[view].split(/\r?\n\r?\n/);
    const now = new Set(afterBlocks);
    const byHead = new Map(afterBlocks.map((b) => [b.split(/\r?\n/)[0], b]));
    blocks[view] = before[view]
      .split(/\r?\n\r?\n/)
      .filter((b) => b && !now.has(b))
      .map((b) => {
        const changed = byHead.get(b.split(/\r?\n/)[0]);
        if (!changed) return b;
        const kept = new Set(valueNames(b));
        const gained = valueNames(changed).filter((n) => !kept.has(n));
        return gained.length ? `${b}\r\n${gained.map((n) => `${n}=-`).join("\r\n")}` : b;
      });
    restored.push(...blocks[view].map((b) => `${view}-bit ${b.split(/\r?\n/)[0]}`));
  }
  restoreRegistry({ 64: blocks["64"].join("\r\n\r\n"), 32: blocks["32"].join("\r\n\r\n") });
  return restored;
}

/** The text of a .reg export of `key` in the 64-bit view, or "" when there is no such key. */
export function keySnapshot(key) {
  const dir = mkdtempSync(path.join(tmpdir(), "key-reg-"));
  try {
    const file = path.join(dir, "key.reg");
    const r = spawnSync("reg", ["export", key, file, "/y", "/reg:64"], { windowsHide: true, stdio: "ignore" });
    return r.status === 0 ? readFileSync(file).toString("utf16le").replace(/^﻿/, "") : "";
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Puts `key` back as `before` (a keySnapshot) has it, values and subkeys alike, when it differs:
 * the key is deleted and the export imported again, or only deleted when there was none. Returns
 * whether it differed. Used for settings a program writes as it runs and that are the user's, such
 * as the VBA editor's window layout.
 */
export function restoreKey(key, before) {
  if (keySnapshot(key) === before) return false;
  spawnSync("reg", ["delete", key, "/f", "/reg:64"], { windowsHide: true, stdio: "ignore" });
  if (before) {
    const dir = mkdtempSync(path.join(tmpdir(), "key-reg-"));
    try {
      const file = path.join(dir, "before.reg");
      writeFileSync(file, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(before, "utf16le")]));
      const r = spawnSync("reg", ["import", file, "/reg:64"], { windowsHide: true, stdio: "ignore" });
      if (r.status !== 0) throw new Error(`reg import of the saved ${key} failed`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  if (keySnapshot(key) !== before) throw new Error(`${key} is not as it was after it was put back`);
  return true;
}

/**
 * What an Office program keeps about an add-in besides its registration: every key under `roots`
 * whose name matches `pattern`, and every value whose name does, as `key` and `key|value` strings.
 * Excel writes two values about a COM add-in it has loaded, in
 * Office\16.0\Common\CustomUIValidationCache and Office\16.0\Excel\AddInLoadTimes (measured on
 * BETA 1052's Sample 5, 2026-12-08), and neither goes when the add-in is unregistered.
 */
export function officeTraces(pattern, roots = ["HKCU\\Software\\Microsoft\\Office", "HKCU\\Software\\Microsoft\\VBA"]) {
  const dir = mkdtempSync(path.join(tmpdir(), "office-reg-"));
  try {
    const traces = new Set();
    roots.forEach((root, i) => {
      const file = path.join(dir, `root-${i}.reg`);
      const r = spawnSync("reg", ["export", root, file, "/y", "/reg:64"], { windowsHide: true, stdio: "ignore" });
      if (r.status !== 0) return;
      let key = null;
      for (const line of readFileSync(file).toString("utf16le").split(/\r?\n/)) {
        const k = /^\[(.*)\]$/.exec(line);
        if (k) {
          key = k[1];
          if (pattern.test(key)) traces.add(key);
          continue;
        }
        const v = /^"((?:[^"\\]|\\.)*)"=/.exec(line);
        if (key && v && pattern.test(v[1])) traces.add(`${key}|${v[1].replace(/\\(.)/g, "$1")}`);
      }
    });
    return traces;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Deletes what `officeTraces` finds now and did not find in `before` (values first, then keys,
 * deepest first), and returns what it deleted. The keys and values are passed to reg as
 * arguments, never through a shell.
 */
export function removeNewTraces(pattern, before, roots) {
  const now = [...officeTraces(pattern, roots)].filter((t) => !before.has(t));
  const values = now.filter((t) => t.includes("|"));
  const keys = now.filter((t) => !t.includes("|")).sort((a, b) => b.length - a.length);
  for (const t of values) {
    const [key, name] = t.split("|");
    spawnSync("reg", ["delete", key, "/v", name, "/f", "/reg:64"], { windowsHide: true, stdio: "ignore" });
  }
  for (const key of keys) spawnSync("reg", ["delete", key, "/f", "/reg:64"], { windowsHide: true, stdio: "ignore" });
  return now;
}

const CLASSES = "HKEY_CURRENT_USER\\Software\\Classes\\";
// The kinds of key under Classes whose second part names one registration.
const BY_ID = new Set(["clsid", "typelib", "interface", "appid", "record"]);
const GUID = /\{[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\}/gi;

/**
 * The key a registration's key belongs to, under HKCU\Software\Classes: `CLSID\{...}`,
 * `TypeLib\{...}`, `Interface\{...}`, `AppID\{...}`, `Record\{...}` (and the same under
 * WOW6432Node), else its first part, a ProgID. `key` is a key's full name, as a .reg export's
 * header has it without its brackets. Null for a key outside Classes, or Classes itself.
 */
export function registrationRoot(key) {
  if (!key.toLowerCase().startsWith(CLASSES.toLowerCase())) return null;
  const parts = key.slice(CLASSES.length).split("\\").filter(Boolean);
  const wow = parts[0]?.toLowerCase() === "wow6432node" ? 1 : 0;
  const [kind, id] = parts.slice(wow);
  if (!kind) return null;
  const take = BY_ID.has(kind.toLowerCase()) && id ? 2 : 1;
  return CLASSES + parts.slice(0, wow + take).join("\\");
}

// A .reg export's text as its blocks, by header (the key's name, without brackets).
const blocksOf = (text) =>
  new Map(
    text
      .split(/\r?\n\r?\n/)
      .filter((b) => /^\[/.test(b))
      .map((b) => [b.split(/\r?\n/)[0].slice(1, -1), b]),
  );

const under = (key, root) =>
  key.toLowerCase() === root.toLowerCase() || key.toLowerCase().startsWith(`${root.toLowerCase()}\\`);

/**
 * What a registration made since `before` that names one of `folders` is, against `now` (both
 * sampleRegistry() results, of the same pattern): for each view, the keys to delete and the blocks
 * of `before` to write back. A key added since `before` whose values name a path inside one of
 * `folders` is the registration's; so is the key it belongs to (registrationRoot), and any key
 * added or changed since `before` whose values name the GUID of one of those, and the key that
 * one belongs to, until no more are found. A key it belongs to that was added since is deleted
 * whole; one that was there before keeps what it had: the keys added under it are deleted, and
 * its blocks that changed or went are written back. Nothing else is touched, so a key another
 * program added or changed since is left as it is.
 *
 * @returns {{64: {remove: string[], restore: string}, 32: {remove: string[], restore: string}}}
 */
export function registrationPlan(before, now, folders) {
  // a folder as a .reg export writes a path inside it in a string: backslashes doubled, and a
  // separator after it, so that C:\Temp is not found in C:\Temp2
  const named = folders.map((f) => `${String(f).replace(/[\\/]+$/, "")}\\`.toLowerCase().replace(/\\/g, "\\\\"));
  const plan = {};
  for (const view of ["64", "32"]) {
    const was = blocksOf(before[view] ?? "");
    const is = blocksOf(now[view] ?? "");
    const wasKeys = new Set([...was.keys()].map((k) => k.toLowerCase()));
    // the keys added or changed since, which alone may be the registration's
    const moved = [...is].filter(([k, b]) => !wasKeys.has(k.toLowerCase()) || was.get(k) !== b);
    const roots = new Set();
    const ids = new Set();
    const take = (key) => {
      const root = registrationRoot(key);
      if (!root || roots.has(root)) return false;
      roots.add(root);
      for (const g of root.match(GUID) ?? []) ids.add(g.toLowerCase());
      return true;
    };
    for (const [k, b] of moved) {
      const text = b.toLowerCase();
      if (!wasKeys.has(k.toLowerCase()) && named.some((n) => text.includes(n))) take(k);
    }
    for (let grew = true; grew; ) {
      grew = false;
      for (const [k, b] of moved) {
        const text = b.toLowerCase();
        if ([...ids].some((g) => text.includes(g)) && take(k)) grew = true;
      }
    }
    const remove = [];
    const restore = [];
    for (const root of roots) {
      if (!wasKeys.has(root.toLowerCase())) {
        remove.push(`HKCU\\Software\\Classes\\${root.slice(CLASSES.length)}`);
        continue;
      }
      // there before: the topmost keys added under it go, and its blocks that differ come back
      const added = [...is.keys()].filter((k) => under(k, root) && !wasKeys.has(k.toLowerCase()));
      for (const k of added) {
        const parent = k.slice(0, k.lastIndexOf("\\"));
        if (!added.includes(parent)) remove.push(`HKCU\\Software\\Classes\\${k.slice(CLASSES.length)}`);
      }
      for (const [k, b] of was) {
        if (!under(k, root) || is.get(k) === b) continue;
        // an import adds values and never removes one: a value the key has gained is deleted
        const kept = new Set(valueNames(b));
        const gained = is.has(k) ? valueNames(is.get(k)).filter((n) => !kept.has(n)) : [];
        restore.push(gained.length ? `${b}\r\n${gained.map((n) => `${n}=-`).join("\r\n")}` : b);
      }
    }
    plan[view] = { remove, restore: restore.join("\r\n\r\n") };
  }
  return plan;
}

/**
 * Removes from HKCU\Software\Classes, in both views, what a registration made since `before`
 * (a sampleRegistry(pattern) result) that names a path inside one of `folders`, as
 * registrationPlan says, for a run that was killed before it could unregister: its built file
 * may be gone, so regsvr32 /u is no answer. Returns the keys deleted and written back.
 */
export function removeAddedRegistration(before, { pattern, folders }) {
  const plan = registrationPlan(before, sampleRegistry(pattern), folders);
  const done = [];
  for (const view of ["64", "32"]) {
    for (const key of plan[view].remove) {
      spawnSync("reg", ["delete", key, "/f", `/reg:${view}`], { windowsHide: true, stdio: "ignore" });
      done.push(`${view}-bit deleted ${key}`);
    }
  }
  const restore = { 64: plan["64"].restore, 32: plan["32"].restore };
  if (restore["64"] || restore["32"]) {
    restoreRegistry(restore);
    for (const view of ["64", "32"])
      for (const b of restore[view] ? restore[view].split(/\r?\n\r?\n/) : [])
        done.push(`${view}-bit written back ${b.split(/\r?\n/)[0]}`);
  }
  return done;
}

/**
 * Builds an exported tree with `tbbuild --build` in a slot of its own, without blocking the
 * caller's event loop, and resolves to the built file: the stand-in shfolder.dll of
 * test/shots/shfolder, which the lane's add-in build refuses since it is no add-in.
 */
export async function buildTree({ src, work, ide, arch = "win32" }) {
  const project = path.join(work, `${path.basename(src)}.twinproj`);
  stageProject({ src, stage: path.join(work, `${path.basename(src)}-src`), project });
  const child = spawn(process.execPath, [TBBUILD, project, "--ide", ide, "--arch", arch, "--build", "--json"], {
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (d) => {
    stdout += d;
  });
  child.stderr.on("data", (d) => {
    stderr += d;
  });
  const status = await new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", resolve);
  });
  let built = null;
  try {
    built = JSON.parse(stdout).built;
  } catch {
    // reported below
  }
  if (status !== 0 || !built) {
    throw new Error(`tbbuild --build of ${src} exited ${status}: ${(stderr || stdout).slice(-800)}`);
  }
  return built;
}

/**
 * Builds the sample's exported tree for win64 with the profile folder moved to `dataDir`, which
 * registers it for the current user. Returns the built file.
 */
export function buildSampleWin64({ tree, work, ide, dataDir }) {
  const project = path.join(work, "sample.twinproj");
  stageProject({
    src: tree,
    stage: path.join(work, "stage"),
    project,
    prepare(stage) {
      const file = path.join(stage, "Sources", "myMonacoControl.twin");
      const text = readFileSync(file, "utf8");
      const line = /^(\s*)dataPath = GetSpecialFolder\([^\r\n]*$/m;
      if (!line.test(text)) throw new Error("myMonacoControl.twin has no dataPath line to move");
      writeFileSync(file, text.replace(line, `$1dataPath = "${dataDir}"`));
    },
  });
  mkdirSync(dataDir, { recursive: true });
  const r = spawnSync(process.execPath, [TBBUILD, project, "--ide", ide, "--arch", "win64", "--build", "--json"], {
    encoding: "utf8",
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
  });
  let built = null;
  try {
    built = JSON.parse(r.stdout).built;
  } catch {
    // reported below
  }
  if (r.status !== 0 || !built) {
    throw new Error(`tbbuild --arch win64 --build exited ${r.status}: ${(r.stderr || r.stdout).slice(-800)}`);
  }
  return built;
}

/** regsvr32 /u of the built file, on `desktop`; resolves to its exit code. */
export async function unregisterBuilt(built, desktop) {
  const run = await launchOnDesktop({
    exe: REGSVR32,
    args: ["/u", "/s", built],
    desktop,
    dialogs: "close",
  });
  return run.exited;
}
