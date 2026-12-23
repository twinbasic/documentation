// Builds libgit2 1.9.1 as libgit2tB.dll, for win32 and win64: the DLL that the libgit2tB package
// declares its functions in (`Lib "libgit2tB"`) and does not ship. The package's test cases load it
// with the package's own libgit2tB_Loader.Load(<out>), which picks <out>\win32 or <out>\win64.
//
// 1. libgit2's source archive of the tag v1.9.1, from GitHub, kept in <out> and checked against
//    its SHA-256: downloaded once, never again while the file is there.
// 2. The archive unpacked into <out>\work\src, less its tests and fuzzers, which the build does not
//    need (the tests hold a symbolic link that a plain user cannot make).
// 3. CMake and MSVC of the newest Visual Studio with the C++ tools, found by vswhere: one build
//    folder for each architecture, <out>\work\build-<arch>. The options give a DLL with no other
//    DLL beside it: the C runtime linked in, HTTPS through Windows' WinHTTP, zlib, the HTTP parser
//    and the regular expressions from libgit2's own copies, and no SSH.
// 4. <out>\<arch>\libgit2tB.dll, checked for its architecture and against the package's snapshot:
//    every function the package declares is listed when the DLL does not export it.
//
// Each step's output goes to a log in <out>\work as it runs. Nothing is written outside <out>.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  closeSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const VERSION = "1.9.1";
const ARCHIVE_URL = `https://github.com/libgit2/libgit2/archive/refs/tags/v${VERSION}.tar.gz`;
const ARCHIVE_SHA256 = "14cab3014b2b7ad75970ff4548e83615f74d719afe00aa479b4a889c1e13fc00";
const ARCHIVE = `libgit2-${VERSION}.tar.gz`;
const TOP = `libgit2-${VERSION}`;
const DLL = "libgit2tB.dll";

const HERE = import.meta.dirname;
const ROOT = path.join(HERE, "..", "..", "..", "..");
const SNAPSHOT = path.join(ROOT, "indexer", "snapshots", "contributed", "libgit2tB", "api.json");
const DEFAULT_OUT = path.join(process.env.TEMP ?? "", "tbdocs-libgit2tB");

const ARCHES = {
  win32: { platform: "Win32", machine: 0x14c },
  win64: { platform: "x64", machine: 0x8664 },
};

// The CMake options of libgit2 1.9.1 (its CMakeLists.txt), for a DLL that needs no other DLL.
const OPTIONS = [
  "-DBUILD_SHARED_LIBS=ON",
  "-DBUILD_TESTS=OFF",
  "-DBUILD_CLI=OFF",
  "-DBUILD_EXAMPLES=OFF",
  "-DBUILD_FUZZERS=OFF",
  "-DUSE_SSH=OFF",
  "-DUSE_HTTPS=WinHTTP",
  "-DUSE_HTTP_PARSER=builtin",
  "-DREGEX_BACKEND=builtin",
  "-DUSE_BUNDLED_ZLIB=ON",
  "-DSTATIC_CRT=ON",
  "-DLIBGIT2_FILENAME=libgit2tB",
];

// Visual Studio's major version, and the generator of CMake that names it.
const GENERATORS = { 16: "Visual Studio 16 2019", 17: "Visual Studio 17 2022", 18: "Visual Studio 18 2026" };

const USAGE = `usage: node build.mjs [--out <dir>] [--arch win32|win64] [--force]

Builds libgit2 ${VERSION} as ${DLL} for win32 and win64, into <dir>\\win32 and <dir>\\win64.

  --out <dir>   where the archive, the build folders and the DLLs go
                (default: %TEMP%\\tbdocs-libgit2tB)
  --arch <a>    one architecture only
  --force       configures and builds again, even when a DLL is there
  -h, --help    prints this text

Needs Node.js, and Visual Studio 2019 or later with the C++ tools (its own CMake is used).
Downloads libgit2's source archive from GitHub once (about 7 MB).

Exit codes: 0 done, 1 a step failed, 2 the command line was refused.`;

class Failure extends Error {}

/** The SHA-256 of a file, in hex. */
const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

/** Runs a program with no input, its output to `log`; throws when it fails. */
function run(exe, args, log, what) {
  const fd = openSync(log, "w");
  try {
    const r = spawnSync(exe, args, { stdio: ["ignore", fd, fd], windowsHide: true });
    if (r.error) throw new Failure(`${what}: ${r.error.message}`);
    if (r.status !== 0) throw new Failure(`${what} exited with code ${r.status}; its output is in ${log}`);
  } finally {
    closeSync(fd);
  }
}

/** The archive in `out`, downloaded when it is not there, and checked. */
async function archive(out) {
  const file = path.join(out, ARCHIVE);
  if (!existsSync(file)) {
    console.log(`downloading ${ARCHIVE_URL}`);
    const response = await fetch(ARCHIVE_URL);
    if (!response.ok) throw new Failure(`${ARCHIVE_URL}: HTTP ${response.status}`);
    writeFileSync(`${file}.part`, Buffer.from(await response.arrayBuffer()));
    const got = sha256(`${file}.part`);
    if (got !== ARCHIVE_SHA256) {
      rmSync(`${file}.part`);
      throw new Failure(`${ARCHIVE_URL}: SHA-256 ${got}, expected ${ARCHIVE_SHA256}`);
    }
    copyFileSync(`${file}.part`, file);
    rmSync(`${file}.part`);
  } else if (sha256(file) !== ARCHIVE_SHA256) {
    throw new Failure(`${file} is not libgit2 ${VERSION}'s archive (its SHA-256 differs): delete it`);
  }
  return file;
}

/** The source tree, unpacked from the archive when it is not there. */
function source(out, file) {
  const work = path.join(out, "work");
  const src = path.join(work, "src", TOP);
  if (existsSync(path.join(src, "CMakeLists.txt"))) return src;
  rmSync(path.join(work, "src"), { recursive: true, force: true });
  mkdirSync(path.join(work, "src"), { recursive: true });
  // Windows' own tar: Git's would read C:\... as a remote host.
  const tar = path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe");
  const args = ["-xzf", file, "-C", path.join(work, "src"), "--exclude", `${TOP}/tests`, "--exclude", `${TOP}/fuzzers`];
  run(tar, args, path.join(work, "unpack.log"), "tar");
  if (!existsSync(path.join(src, "CMakeLists.txt"))) throw new Failure(`${file} holds no ${TOP}/CMakeLists.txt`);
  return src;
}

/** The newest Visual Studio with the C++ tools: its CMake and the generator that names it. */
function visualStudio() {
  const vswhere = path.join(
    process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)",
    "Microsoft Visual Studio",
    "Installer",
    "vswhere.exe",
  );
  if (!existsSync(vswhere)) throw new Failure("no Visual Studio is installed (vswhere.exe is missing)");
  const r = spawnSync(
    vswhere,
    [
      "-latest",
      "-products",
      "*",
      "-requires",
      "Microsoft.VisualStudio.Component.VC.Tools.x86.x64",
      "-format",
      "json",
      "-utf8",
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], windowsHide: true },
  );
  const found = r.status === 0 ? JSON.parse(r.stdout)[0] : undefined;
  if (!found) throw new Failure("no Visual Studio has the C++ tools (Desktop development with C++)");
  const major = Number(found.installationVersion.split(".")[0]);
  const generator = GENERATORS[major];
  if (!generator) throw new Failure(`Visual Studio ${found.installationVersion}: no CMake generator is known for it`);
  const cmake = path.join(
    found.installationPath,
    "Common7",
    "IDE",
    "CommonExtensions",
    "Microsoft",
    "CMake",
    "CMake",
    "bin",
    "cmake.exe",
  );
  if (!existsSync(cmake)) throw new Failure(`Visual Studio ${found.installationVersion} has no CMake (${cmake})`);
  return { cmake, generator, version: found.installationVersion };
}

/** The first file named `name` under `dir`. */
function findFile(dir, name) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isFile() && e.name.toLowerCase() === name.toLowerCase()) return p;
    if (e.isDirectory()) {
      const f = findFile(p, name);
      if (f) return f;
    }
  }
  return null;
}

/** A PE file's machine and the names it exports. */
function peExports(file) {
  const b = readFileSync(file);
  const pe = b.readUInt32LE(0x3c);
  if (b.toString("latin1", pe, pe + 4) !== "PE\0\0") throw new Failure(`${file} is no PE file`);
  const machine = b.readUInt16LE(pe + 4);
  const sections = b.readUInt16LE(pe + 6);
  const optional = pe + 24;
  const optionalSize = b.readUInt16LE(pe + 20);
  const magic = b.readUInt16LE(optional);
  const directories = optional + (magic === 0x20b ? 112 : 96);
  const exportRva = b.readUInt32LE(directories);
  const table = optional + optionalSize;
  const offset = (rva) => {
    for (let i = 0; i < sections; i++) {
      const s = table + i * 40;
      const va = b.readUInt32LE(s + 12);
      const size = Math.max(b.readUInt32LE(s + 8), b.readUInt32LE(s + 16));
      if (rva >= va && rva < va + size) return rva - va + b.readUInt32LE(s + 20);
    }
    throw new Failure(`${file}: RVA ${rva} is in no section`);
  };
  const names = new Set();
  if (exportRva) {
    const dir = offset(exportRva);
    const count = b.readUInt32LE(dir + 24);
    const list = offset(b.readUInt32LE(dir + 32));
    for (let i = 0; i < count; i++) {
      const at = offset(b.readUInt32LE(list + i * 4));
      names.add(b.toString("latin1", at, b.indexOf(0, at)));
    }
  }
  return { machine, names };
}

/** The entry points the package declares in libgit2tB; null outside the repository. */
function declaredEntries() {
  if (!existsSync(SNAPSHOT)) return null;
  const api = JSON.parse(readFileSync(SNAPSHOT, "utf8"));
  const entries = new Set();
  for (const t of api.types)
    for (const m of t.members ?? []) {
      for (const s of m.signatures ?? [m]) {
        const sig = s.signature ?? m.signature ?? "";
        if (m.declare && /\bLib "libgit2tB"/i.test(sig)) entries.add(m.entry ?? m.name);
      }
    }
  return entries;
}

/** One architecture's DLL: built, copied to <out>\<arch>, and checked. */
function build(out, src, vs, arch, force) {
  const { platform, machine } = ARCHES[arch];
  const work = path.join(out, "work");
  const dir = path.join(work, `build-${arch}`);
  const target = path.join(out, arch, DLL);
  if (force || !existsSync(target)) {
    if (force) rmSync(dir, { recursive: true, force: true });
    console.log(`${arch}: configuring (${vs.generator}, ${platform})`);
    run(
      vs.cmake,
      ["-S", src, "-B", dir, "-G", vs.generator, "-A", platform, ...OPTIONS],
      path.join(work, `${arch}-configure.log`),
      `cmake configure (${arch})`,
    );
    console.log(`${arch}: building`);
    run(
      vs.cmake,
      ["--build", dir, "--config", "Release", "--parallel"],
      path.join(work, `${arch}-build.log`),
      `cmake build (${arch})`,
    );
    const built = findFile(path.join(dir), DLL);
    if (!built) throw new Failure(`${arch}: the build wrote no ${DLL} under ${dir}`);
    mkdirSync(path.dirname(target), { recursive: true });
    copyFileSync(built, target);
    writeFileSync(
      path.join(out, arch, "build.json"),
      `${JSON.stringify(
        {
          libgit2: VERSION,
          archive: ARCHIVE_URL,
          sha256: ARCHIVE_SHA256,
          visualStudio: vs.version,
          generator: vs.generator,
          options: OPTIONS,
        },
        null,
        2,
      )}\n`,
    );
  }
  const pe = peExports(target);
  if (pe.machine !== machine) throw new Failure(`${target} is for machine 0x${pe.machine.toString(16)}, not ${arch}`);
  console.log(`${arch}: ${target}, ${pe.names.size} exports`);
  // In the documentation's repository: the functions the package declares and the DLL lacks.
  const declared = declaredEntries();
  const missing = declared ? [...declared].filter((n) => !pe.names.has(n)).sort() : [];
  if (missing.length) console.log(`${arch}: the package declares ${missing.length} it lacks: ${missing.join(" ")}`);
  return missing;
}

async function main() {
  let parsed;
  try {
    parsed = parseArgs({
      args: process.argv.slice(2),
      options: {
        out: { type: "string" },
        arch: { type: "string" },
        force: { type: "boolean" },
        help: { type: "boolean", short: "h" },
      },
    });
  } catch (e) {
    console.error(`build: ${e.message}\n${USAGE}`);
    return 2;
  }
  const o = parsed.values;
  if (o.help) {
    console.log(USAGE);
    return 0;
  }
  if (o.arch && !ARCHES[o.arch]) {
    console.error(`build: --arch is win32 or win64, not ${o.arch}\n${USAGE}`);
    return 2;
  }
  const out = path.resolve(o.out ?? DEFAULT_OUT);
  if (!o.out && !process.env.TEMP) {
    console.error(`build: TEMP is not set: give --out\n${USAGE}`);
    return 2;
  }
  try {
    mkdirSync(path.join(out, "work"), { recursive: true });
    const file = await archive(out);
    const src = source(out, file);
    const vs = visualStudio();
    for (const arch of o.arch ? [o.arch] : Object.keys(ARCHES)) build(out, src, vs, arch, o.force);
    console.log(`done: libgit2tB_Loader.Load "${out}" loads the DLL of the running architecture`);
    return 0;
  } catch (e) {
    if (!(e instanceof Failure)) throw e;
    console.error(`build: ${e.message}`);
    return 1;
  }
}

process.exitCode = await main();
