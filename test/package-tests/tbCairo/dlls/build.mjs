// Builds the Cairo DLLs that tbCairo's test cases run against: Cairo 1.18.4 and the libraries it
// needs, for x86 and x64, with vcpkg, from the manifest beside this file. The manifest pins the
// vcpkg baseline that the package's author, Ben Clothier, uses in bclothier/tbBlob's cairo\ folder,
// so the DLLs are the ones the package was generated and tested against. ports\cairo\ overlays
// that baseline's cairo port, whose download no longer matches its hash (its portfile says why).
//
// Everything vcpkg writes goes under one root, %TEMP%\tbdocs-cairo unless --root or TBCAIRO_ROOT
// names another: its downloads, its binary cache, its copy of the vcpkg registry, the build trees
// and the installed packages. Nothing goes into the user's profile. find.mjs reads the result.
//
// vcpkg is the one VCPKG_EXE names, else the one on PATH, else the one of the newest Visual Studio
// that has it (vswhere). A first build downloads the sources and the tools and takes half an hour
// or more; a second takes the packages from the binary cache.
import { copyFileSync, existsSync, mkdirSync, openSync, closeSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { parseArgs } from "node:util";
import { buildRoot, installRoot, triplet } from "./find.mjs";

const HERE = import.meta.dirname;

const USAGE = `usage: node build.mjs [--arch win32|win64] [--root <dir>]

Builds Cairo 1.18.4 and the DLLs it needs with vcpkg, for both architectures or the one named.

  --arch <a>   win32 or win64; both when left out
  --root <dir> where vcpkg writes everything (default: TBCAIRO_ROOT, else %TEMP%\\tbdocs-cairo)
  -h, --help   prints this text

Each architecture's DLLs end in <root>\\installed-x86\\x86-windows\\bin or
<root>\\installed-x64\\x64-windows\\bin, and vcpkg's output in <root>\\install-<arch>.log.

Exit codes: 0 built, 1 vcpkg failed for an architecture, 2 the command line was refused or no
vcpkg was found.`;

function refuse(message) {
  console.error(`build.mjs: ${message}\n${USAGE.split("\n")[0]}`);
  process.exit(2);
}

let args;
try {
  args = parseArgs({
    options: { arch: { type: "string" }, root: { type: "string" }, help: { type: "boolean", short: "h" } },
    strict: true,
    allowPositionals: false,
  }).values;
} catch (e) {
  refuse(e.message);
}
if (args.help) {
  console.log(USAGE);
  process.exit(0);
}
if (args.arch !== undefined && !["win32", "win64"].includes(args.arch))
  refuse(`--arch is win32 or win64, not ${args.arch}`);
if (args.root === "") refuse("--root needs a folder");

const root = path.resolve(args.root ?? buildRoot());
const arches = args.arch ? [args.arch] : ["win64", "win32"];

/** The vcpkg to run, or undefined. */
function findVcpkg() {
  if (process.env.VCPKG_EXE) return existsSync(process.env.VCPKG_EXE) ? process.env.VCPKG_EXE : undefined;
  const where = spawnSync("where", ["vcpkg"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const onPath = where.status === 0 ? where.stdout.split(/\r?\n/).find(Boolean) : undefined;
  if (onPath) return onPath;
  const vswhere = path.join(
    process.env["ProgramFiles(x86)"] ?? "",
    "Microsoft Visual Studio",
    "Installer",
    "vswhere.exe",
  );
  if (!existsSync(vswhere)) return undefined;
  const found = spawnSync(vswhere, ["-latest", "-products", "*", "-find", "VC\\vcpkg\\vcpkg.exe"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  return found.status === 0 ? found.stdout.split(/\r?\n/).find(Boolean) : undefined;
}

const vcpkg = findVcpkg();
if (!vcpkg) refuse("no vcpkg: install Visual Studio's C++ workload, which has it, or name one in VCPKG_EXE");

for (const dir of ["downloads", "archives", "registries"]) mkdirSync(path.join(root, dir), { recursive: true });
copyFileSync(path.join(HERE, "vcpkg.json"), path.join(root, "vcpkg.json"));

const env = {
  ...process.env,
  VCPKG_DOWNLOADS: path.join(root, "downloads"),
  VCPKG_DEFAULT_BINARY_CACHE: path.join(root, "archives"),
  X_VCPKG_REGISTRIES_CACHE: path.join(root, "registries"),
  VCPKG_DISABLE_METRICS: "1",
  VCPKG_ROOT: undefined,
};

let failed = 0;
for (const arch of arches) {
  const log = path.join(root, `install-${arch}.log`);
  const fd = openSync(log, "w");
  console.log(`${arch}: vcpkg install --triplet ${triplet(arch)}, its output in ${log}`);
  const r = spawnSync(
    vcpkg,
    [
      "install",
      "--triplet",
      triplet(arch),
      `--x-install-root=${installRoot(root, arch)}`,
      `--x-buildtrees-root=${path.join(root, "buildtrees")}`,
      `--x-packages-root=${path.join(root, "packages")}`,
      `--overlay-ports=${path.join(HERE, "ports")}`,
    ],
    { cwd: root, env, stdio: ["ignore", fd, fd], windowsHide: true },
  );
  closeSync(fd);
  const bin = path.join(installRoot(root, arch), triplet(arch), "bin");
  if (r.status === 0 && existsSync(path.join(bin, "cairo-2.dll"))) {
    console.log(`${arch}: ${bin}`);
  } else {
    failed++;
    const tail = readFileSync(log, "utf8").split(/\r?\n/).filter(Boolean).slice(-15).join("\n");
    console.error(`${arch}: vcpkg failed (exit ${r.status ?? r.error?.message}); the end of ${log}:\n${tail}`);
  }
}
process.exit(failed ? 1 : 0);
