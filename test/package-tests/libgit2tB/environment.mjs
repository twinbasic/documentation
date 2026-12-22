// The environment of every run of libgit2tB's cases (scripts/package_tests.mjs): LIBGIT2TB_DIR, the
// folder of libgit2tB.dll, the DLL the package declares its functions in and does not ship.
//
// The cases' own default is %TEMP%\tbdocs-libgit2tB, where dll/build.mjs writes the DLL, but each
// IDE the runner starts is given a TEMP of its own, so the runner names the folder: the one in the
// user's own temp folder, which a run under Drover, whose TEMP is the job's, shares. The DLL of the
// architecture is built there first when it is not there yet (a few minutes, once; Visual Studio
// with the C++ tools).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { homeTemp } from "../../../scripts/lib/tb-registry.mjs";

const BUILD = path.join(import.meta.dirname, "dll", "build.mjs");

export default async function environment(arch) {
  const out = path.join(homeTemp(), "tbdocs-libgit2tB");
  if (!existsSync(path.join(out, arch, "libgit2tB.dll"))) {
    console.log(`  building libgit2tB.dll for ${arch} into ${out}`);
    const r = spawnSync(process.execPath, [BUILD, "--out", out, "--arch", arch], {
      stdio: ["ignore", "inherit", "inherit"],
      windowsHide: true,
    });
    if (r.status !== 0) throw new Error(`dll/build.mjs exited with code ${r.status}: libgit2tB.dll was not built`);
  }
  return { LIBGIT2TB_DIR: out };
}
