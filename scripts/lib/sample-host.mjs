// What a tool needs to host an ActiveX sample's control in Access (scripts/vba_host_test.mjs, and
// the `sample9-access` setup of scripts/shoot_docs.mjs): the sample built for win64 and
// registered for the current user, the registry kept as it was found, and the registration
// removed again.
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
const OURS = /NewProject|EAEAEAEA/i;

/** The blocks of a .reg export whose key names are the sample's, per view, as one text. */
export function sampleRegistry() {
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
      const blocks = text.split(/\r?\n\r?\n/).filter((b) => OURS.test(b.split(/\r?\n/)[0]));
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
