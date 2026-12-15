// Hosts an ActiveX sample's control in 64-bit Access, by automation, and reads back what it did.
//
//   node scripts/vba_host_test.mjs check [--sample 9]
//   node scripts/vba_host_test.mjs export-forms <database> [--out <folder>]
//   node scripts/vba_host_test.mjs run [--sample 9] [--dir <folder>] [--security 1|2|3] [--timeout S]
//
// A form made by CreateControl has no control object (error 2683), so `run` loads a form that
// Access saved with the control placed by hand (test/vba-host/Sample9Form.txt). The database
// goes in a Trusted Location the owner has added to Access: by default
// `.claude/vba-host` of the main checkout (git ignores it), made when it is missing: Access
// trusts a path, so a folder made again there is trusted as the old one was. A Trusted
// Location does not include its subfolders, so the database sits directly in it. `run` makes a
// fresh database there each time, imports the sample's VBA module (test/vba-host/Sample<n>.bas),
// runs its `RunTest` on a leased private desktop through scripts/lib/vba.mjs, and prints the
// lines the module wrote. The control is registered by the owner's own build: this tool
// registers nothing and builds nothing. See docs/Documentation/Tools-Samples.md.

import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findAccess64, VbaSession } from "./lib/vba.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Each sample: its control's ProgID and CLSID, and the module that hosts it.
const SAMPLES = {
  9: { progId: "NewProject.myMonacoControl", module: "test/vba-host/Sample9.bas", name: "Sample9Host" },
};

/** The main checkout's folder: the parent of git's common directory, so a worktree shares it. */
export function mainCheckout(cwd = ROOT) {
  const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], {
    cwd,
    encoding: "utf8",
  }).trim();
  return path.dirname(common);
}

/** The folder the owner has made a Trusted Location in Access, under `checkout`; made when it is missing. */
export function trustedFolder(checkout = mainCheckout()) {
  const dir = path.join(checkout, ".claude", "vba-host");
  mkdirSync(dir, { recursive: true });
  return dir;
}

const regQuery = (key, view) => {
  try {
    const out = execFileSync("reg", ["query", key, "/ve", `/reg:${view}`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return /REG_(?:EXPAND_)?SZ\s+(.*)$/m.exec(out)?.[1].trim() ?? null;
  } catch {
    return null;
  }
};

/**
 * Where the ProgID's control is registered, from the registry alone: per hive and view, the CLSID
 * and the InprocServer32 file with whether it exists. The 64-bit view is the one 64-bit Access reads.
 */
export function registration(progId) {
  const found = [];
  for (const hive of ["HKCU", "HKLM"]) {
    for (const view of ["64", "32"]) {
      const clsid = regQuery(`${hive}\\SOFTWARE\\Classes\\${progId}\\CLSID`, view);
      if (!clsid) continue;
      const server = regQuery(`${hive}\\SOFTWARE\\Classes\\CLSID\\${clsid}\\InprocServer32`, view);
      found.push({ hive, view, clsid, server, exists: !!server && existsSync(server) });
    }
  }
  return found;
}

/** The lines of a results file, and the verdict of those that start with RESULT. */
export function judge(all) {
  // A run that retries starts its lines again at `access`; only the last attempt counts.
  const lines = all.slice(Math.max(0, all.map((l) => l.startsWith("access ")).lastIndexOf(true)));
  const results = lines.filter((l) => l.startsWith("RESULT"));
  const failed = results.filter((l) => /FAIL|error/.test(l));
  return { results, failed, passed: results.length > 0 && failed.length === 0 };
}

function parseArgs(argv) {
  const o = {
    cmd: argv[0],
    sample: 9,
    dir: null,
    security: 2,
    timeout: 240,
    out: null,
    db: null,
    form: null,
    noForm: false,
  };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--sample") o.sample = Number(argv[++i]);
    else if (a === "--dir") o.dir = path.resolve(argv[++i]);
    else if (a === "--security") o.security = Number(argv[++i]);
    else if (a === "--timeout") o.timeout = Number(argv[++i]);
    else if (a === "--no-form") o.noForm = true;
    else if (a === "--form") o.form = path.resolve(argv[++i]);
    else if (a === "--out") o.out = path.resolve(argv[++i]);
    else if (!a.startsWith("--") && !o.db) o.db = path.resolve(a);
    else throw new Error(`unknown argument ${a}`);
  }
  return o;
}

function report(sample) {
  const reg = registration(sample.progId);
  const ok64 = reg.some((r) => r.view === "64" && r.exists);
  for (const r of reg)
    console.log(
      `registered ${r.hive} ${r.view}-bit view: ${r.clsid} -> ${r.server} (${r.exists ? "file exists" : "NO FILE"})`,
    );
  if (reg.length === 0) console.log(`${sample.progId}: not registered`);
  console.log(
    ok64 ? "64-bit registration: present" : "64-bit registration: MISSING, 64-bit Access cannot create the control",
  );
  return ok64;
}

// export-forms <database>: opens a database (a copy, never an original) with Access's
// automation security low, and writes each form's SaveAsText to --out (default: a new folder
// under the temp folder, printed).
async function exportForms(o) {
  // probe-class makes a database of its own in the Trusted Location and tries each way of giving
  // a control its class; export-forms opens one that exists.
  const probe = o.cmd === "probe-class";
  if (probe) {
    const dir = o.dir ?? trustedFolder();
    o.db = path.join(dir, "ClassProbeDb.accdb");
    rmSync(o.db, { force: true });
  } else if (!o.db || !existsSync(o.db)) {
    console.error("export-forms: give the database to open");
    process.exit(2);
  }
  const out = o.out ?? mkdtempSync(path.join(tmpdir(), "vba-forms-"));
  mkdirSync(out, { recursive: true });
  const work = mkdtempSync(path.join(tmpdir(), "vba-host-"));
  const moduleName = probe ? "ClassProbe" : "ExportForms";
  const text = readFileSync(path.join(ROOT, "test", "vba-host", `${moduleName}.bas`), "latin1");
  const session = new VbaSession();
  let res;
  try {
    res = await session.runDatabase(work, {
      mode: probe ? "new" : "open",
      database: o.db,
      modules: { [`${moduleName}.bas`]: text },
      procedure: probe ? "ProbeClass" : "ExportAll",
      save: [moduleName],
      security: probe ? 2 : o.security === 2 ? 1 : o.security,
      visible: probe,
      timeoutMs: o.timeout * 1000,
      dismiss: /WebView2 Runtime Error/,
    });
    console.log(session.log.trim());
  } finally {
    await session.close();
  }
  console.log(`result: ${res.result}`);
  for (const b of res.boxes) console.log(`box: ${b.title}: ${b.text}`);
  for (const l of res.lines) console.log(l);
  for (const f of readdirSync(work)) if (/^form-.*.txt$/.test(f)) copyFileSync(path.join(work, f), path.join(out, f));
  console.log(`forms written to ${out}`);
  rmSync(work, { recursive: true, force: true });
  process.exit(res.result === "ran" ? 0 : 1);
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  if (o.cmd === "export-forms" || o.cmd === "probe-class") return exportForms(o);
  const sample = SAMPLES[o.sample];
  if (!sample || !["check", "run"].includes(o.cmd)) {
    console.error(
      "usage: vba_host_test.mjs check|run|export-forms <db> [--sample 9] [--dir <folder>] [--security 1|2|3] [--timeout S]",
    );
    process.exit(2);
  }
  const dir = o.dir ?? trustedFolder();
  const access = findAccess64();
  console.log(`64-bit Access: ${access ?? "NOT FOUND"}`);
  console.log(`folder: ${dir} (${existsSync(dir) ? "exists" : "MISSING"})`);
  const ok64 = report(sample);
  if (o.cmd === "check") process.exit(access && existsSync(dir) && ok64 ? 0 : 1);
  if (!access || !existsSync(dir)) process.exit(2);

  // A fresh database each run, directly in the folder; the earlier ones go.
  for (const f of readdirSync(dir))
    if (f.startsWith(sample.name) && /\.(accdb|laccdb)$/i.test(f)) rmSync(path.join(dir, f), { force: true });
  const database = path.join(dir, `${sample.name}.accdb`);
  const work = mkdtempSync(path.join(tmpdir(), "vba-host-"));
  const text = readFileSync(path.join(ROOT, sample.module), "latin1");
  // A form saved by Access, if there is one, is loaded as it is instead of made by CreateControl.
  const fixture = o.form ?? path.join(ROOT, "test", "vba-host", `Sample${o.sample}Form.txt`);
  if (!o.noForm && existsSync(fixture)) {
    copyFileSync(fixture, path.join(work, "form-fixture.txt"));
    console.log("form: loaded from the fixture");
  }
  const session = new VbaSession();
  let res;
  try {
    res = await session.runDatabase(work, {
      mode: "new",
      database,
      modules: { "HostTest.bas": text },
      procedure: "RunTest",
      save: ["HostTest"],
      security: o.security,
      timeoutMs: o.timeout * 1000,
      dismiss: /WebView2 Runtime Error/,
    });
    console.log("--- driver log");
    console.log(session.log.trim());
  } finally {
    await session.close();
  }
  for (const b of session.dismissed) console.log(`box answered: ${b.title}: ${b.text}`);
  console.log(`--- driver result: ${res.result}${res.timedOut ? " (timed out)" : ""}`);
  for (const b of res.boxes) console.log(`box: ${b.title}: ${b.text}`);
  console.log("--- out.txt");
  for (const l of res.lines) console.log(l);
  const v = judge(res.lines);
  console.log(v.passed && res.result === "ran" ? "PASS" : "FAIL");
  rmSync(work, { recursive: true, force: true });
  process.exit(v.passed && res.result === "ran" ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e);
    process.exit(2);
  });
}
