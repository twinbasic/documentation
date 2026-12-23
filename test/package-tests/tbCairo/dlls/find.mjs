// Where tbCairo's test cases find the Cairo DLLs of one architecture (win32 or win64): the
// folder that holds cairo-2.dll, cairo-script-interpreter-2.dll and the DLLs they need.
//
// TBCAIRO_DLLS, when it is set, names a folder laid out as the package's Cairo_Loader.Load expects
// one: <folder>\win32\ and <folder>\win64\. Otherwise the folders are those build.mjs writes, under
// the root it builds in (DEFAULT_ROOT, or TBCAIRO_ROOT).
import { existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export const DEFAULT_ROOT = path.join(tmpdir(), "tbdocs-cairo");

/** The vcpkg triplet of an architecture. */
export const triplet = (arch) => (arch === "win64" ? "x64-windows" : "x86-windows");

/** The folder build.mjs installs an architecture's packages into. */
export const installRoot = (root, arch) => path.join(root, arch === "win64" ? "installed-x64" : "installed-x86");

/** The root build.mjs builds in. */
export const buildRoot = (env = process.env) => env.TBCAIRO_ROOT || DEFAULT_ROOT;

/**
 * The folder of an architecture's Cairo DLLs, or an Error saying how to make it.
 * @param {"win32"|"win64"} arch
 */
export function cairoBin(arch, env = process.env) {
  const named = env.TBCAIRO_DLLS;
  const dir = named ? path.join(named, arch) : path.join(installRoot(buildRoot(env), arch), triplet(arch), "bin");
  if (!existsSync(path.join(dir, "cairo-2.dll"))) {
    const how = named
      ? `TBCAIRO_DLLS names ${named}, which has no ${arch}\\cairo-2.dll`
      : `no ${dir}\\cairo-2.dll: build it with node test/package-tests/tbCairo/dlls/build.mjs, or name a folder that has win32\\ and win64\\ in TBCAIRO_DLLS`;
    throw new Error(`the Cairo DLLs for ${arch} are not there: ${how}`);
  }
  return dir;
}

/** Every DLL of the folder, by full path: what a program built with tbCairo needs beside it. */
export function cairoDlls(arch, env = process.env) {
  const dir = cairoBin(arch, env);
  return readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith(".dll"))
    .sort()
    .map((f) => path.join(dir, f));
}
