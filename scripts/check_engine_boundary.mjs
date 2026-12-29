#!/usr/bin/env node
// Gate: WIP.EngineBoundary.md puts every tracked file in exactly one class.
//
// The table is phase 2 of WIP.Engine.md: each tracked file is A (the engine,
// twinDocs), a B plug-in, a B tool, C (the harness) or Site, and the later
// phases move and cut files by it. A file added without a row, a row whose
// file has gone, and two rows that claim one file for different classes would
// each leave the table quietly wrong, so this gate refuses all three.
//
// How the table is read. A row is a table line whose first cell holds one or
// more paths in backticks; its second cell is the class. A path ending in `/`
// covers its folder, a `*` stands for any characters within a name, and any
// other path names one file. A path with no `/` takes the folder of the path
// before it in the same cell, so `scripts/lib/a.mjs`, `b.mjs` names two files
// under scripts/lib/; the first path of a cell with no `/` is at the top level.
// When several rows match a file, the most specific wins: a file's own path,
// then a pattern, then the deepest folder. Two rows equally specific that give
// different classes are a finding.
//
// The files are what `git ls-files` lists. No browser, no built tree. The
// probes below plant tables and file lists of their own, so the gate shows it
// can still report each kind of finding.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { exitOnCrash, parseCli, printHelpAndExit, withUsageError } from "../modules/twinDocs/lib/cli.mjs";
import { REPO_ROOT } from "../modules/twinDocs/lib/repo-paths.mjs";
import { createProbes } from "../modules/twinDocs/scripts/lib/gate-probes.mjs";

const TABLE = "WIP.EngineBoundary.md";
const CLASSES = new Set(["A", "A, mixed", "B plug-in", "B tool", "C", "Site", "external"]);

const USAGE = `usage: node scripts/check_engine_boundary.mjs [-h, --help]

Checks that ${TABLE} puts every file git tracks in exactly one class: no
file without a row, no row that matches no file, no two equally specific rows
that give one file different classes, and no class outside the known ones.

  -h, --help  print this text and exit

Exit codes:
  0  the probes pass and the table covers every tracked file
  1  a probe failed, or the table has a finding
  2  the gate could not run: a refused command line, git failed, or a crash`;

// The rows of the table: one entry per path, with its class and the line it is on.
export function parseTable(text) {
  const rows = [];
  for (const [i, line] of text.split(/\r?\n/).entries()) {
    if (!line.startsWith("| `")) continue;
    const cells = line.split(" | ");
    const first = cells[0].slice(2);
    const cls = (cells[1] ?? "").replace(/\s*\|\s*$/, "").trim();
    let dir = "";
    for (const m of first.matchAll(/`([^`]+)`/g)) {
      let p = m[1];
      if (p.includes("/")) {
        const bare = p.endsWith("/") ? p.slice(0, -1) : p;
        dir = bare.slice(0, bare.lastIndexOf("/") + 1);
      } else {
        p = dir + p;
      }
      rows.push({ path: p, cls, line: i + 1 });
    }
  }
  return rows;
}

// How specifically `p` matches the file `f`: 0 for no match; a file's own path
// beats any pattern, which beats any folder; among folders the deeper wins.
export function specificity(p, f) {
  if (p.endsWith("/")) return f.startsWith(p) ? 1 + p.length : 0;
  if (p.includes("*")) {
    const re = new RegExp(`^${p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*")}$`);
    return re.test(f) ? 1_000_000 + p.length : 0;
  }
  return f === p ? 2_000_000 : 0;
}

// Every finding of the table against the files, and the files of each class.
export function judge(rows, files) {
  const unknown = rows.filter((r) => !CLASSES.has(r.cls));
  const unmatched = [];
  const conflicts = [];
  const byClass = new Map();
  const used = new Set();
  for (const f of files) {
    let best = 0;
    let hits = [];
    for (const r of rows) {
      const s = specificity(r.path, f);
      if (!s || s < best) continue;
      if (s > best) {
        best = s;
        hits = [];
      }
      hits.push(r);
    }
    if (!hits.length) {
      unmatched.push(f);
      continue;
    }
    for (const h of hits) used.add(h);
    if (new Set(hits.map((h) => h.cls)).size > 1) conflicts.push({ file: f, rows: hits });
    byClass.set(hits[0].cls, (byClass.get(hits[0].cls) ?? 0) + 1);
  }
  const dead = rows.filter((r) => !files.some((f) => specificity(r.path, f)));
  return { unknown, unmatched, dead, conflicts, byClass, used };
}

function trackedFiles() {
  const out = execFileSync("git", ["ls-files", "-z"], { cwd: REPO_ROOT, encoding: "utf8", maxBuffer: 64 << 20 });
  return out.split("\0").filter(Boolean);
}

function runProbes() {
  const probes = createProbes("check_engine_boundary probes");
  const table = (lines) => parseTable(lines.join("\n"));
  const classOf = (rows, files, f) => {
    const j = judge(rows, files);
    return j.conflicts.some((c) => c.file === f) ? "conflict" : null;
  };

  const inherit = table([
    "| `scripts/lib/a.mjs`, `b.mjs`, `scripts/c/`, `d.mjs` | A |",
    "| `README.md`, `LICENSE` | Site |",
  ]);
  const paths = inherit.map((r) => r.path).join(" ");
  probes.check(
    "a bare name takes the folder of the path before it, and a cell's first bare name is top level",
    paths === "scripts/lib/a.mjs scripts/lib/b.mjs scripts/c/ scripts/d.mjs README.md LICENSE",
    paths,
  );

  const files = ["builder/a.mjs", "builder/b.mjs", "builder/x-1.mjs", "README.md"];
  const ranked = table([
    "| `builder/` | A |",
    "| `builder/x-*.mjs` | C |",
    "| `builder/b.mjs` | B plug-in |",
    "| `README.md` | Site |",
  ]);
  const won = (f) => {
    let best = 0;
    let cls = null;
    for (const r of ranked) {
      const s = specificity(r.path, f);
      if (s > best) [best, cls] = [s, r.cls];
    }
    return cls;
  };
  probes.check(
    "a file's own path beats a pattern and a folder",
    won("builder/b.mjs") === "B plug-in",
    won("builder/b.mjs"),
  );
  probes.check("a pattern beats a folder", won("builder/x-1.mjs") === "C", won("builder/x-1.mjs"));
  probes.check("a folder covers what nothing more specific names", won("builder/a.mjs") === "A", won("builder/a.mjs"));
  const clean = judge(ranked, files);
  probes.check(
    "a table that covers its files has no finding",
    !clean.unknown.length && !clean.unmatched.length && !clean.dead.length && !clean.conflicts.length,
    JSON.stringify(clean, (_key, v) => (v instanceof Set || v instanceof Map ? [...v] : v)),
  );

  const missing = judge(ranked, [...files, "lib/new.mjs"]);
  probes.check(
    "a file no row covers is reported",
    missing.unmatched.join() === "lib/new.mjs",
    missing.unmatched.join(),
  );

  const gone = judge([...ranked, ...table(["| `scripts/gone.mjs` | A |"])], files);
  probes.check("a row that matches no file is reported", gone.dead.map((r) => r.path).join() === "scripts/gone.mjs");

  const twice = [...ranked, ...table(["| `builder/b.mjs` | C |"])];
  probes.check(
    "two equally specific rows of different classes are reported",
    classOf(twice, files, "builder/b.mjs") === "conflict",
  );
  const agree = [...ranked, ...table(["| `builder/b.mjs` | B plug-in |"])];
  probes.check("two equally specific rows of one class are not", classOf(agree, files, "builder/b.mjs") === null);

  const odd = judge(table(["| `README.md` | Content |"]), ["README.md"]);
  probes.check("a class outside the known ones is reported", odd.unknown.map((r) => r.cls).join() === "Content");

  const twoColumn = table(["| `WIP.md` | Site |"]);
  probes.check("a row of two columns is read", twoColumn[0]?.cls === "Site", twoColumn[0]?.cls);

  return probes.report();
}

function checkTable() {
  const rows = parseTable(readFileSync(path.join(REPO_ROOT, TABLE), "utf8"));
  const files = trackedFiles();
  const j = judge(rows, files);
  const lines = [];
  for (const r of j.unknown)
    lines.push(
      `${TABLE}:${r.line}: \`${r.path}\` has the class "${r.cls}", which is none of: ${[...CLASSES].join(", ")}`,
    );
  for (const f of j.unmatched) lines.push(`${f}: no row of ${TABLE} covers it; add it to the row of its class`);
  for (const r of j.dead)
    lines.push(`${TABLE}:${r.line}: \`${r.path}\` matches no tracked file; remove it, or correct the path`);
  for (const c of j.conflicts) {
    lines.push(`${c.file}: rows give it different classes: ${c.rows.map((r) => `line ${r.line} ${r.cls}`).join(", ")}`);
  }
  const counts = [...j.byClass]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([c, n]) => `${c} ${n}`)
    .join(", ");
  if (lines.length) {
    for (const l of lines) console.log(`  FAIL ${l}`);
    console.log(`check_engine_boundary: ${lines.length} findings in ${TABLE} (WIP.Engine.md, phase 2)`);
    return 1;
  }
  console.log(`check_engine_boundary: ${files.length} tracked files, each in one class of ${TABLE} (${counts})`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  exitOnCrash();
  const { values } = withUsageError(() =>
    parseCli(process.argv.slice(2), { options: { help: { type: "boolean", short: "h" } }, stopAt: ["help"] }),
  );
  if (values.help) printHelpAndExit(USAGE);
  const a = runProbes();
  const b = checkTable();
  process.exit(a || b);
}
