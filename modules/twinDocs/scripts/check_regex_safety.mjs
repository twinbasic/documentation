#!/usr/bin/env node
// Refuse a regex literal that can backtrack exponentially.
//
// Why this gate exists
// -------------------
// `VOID_TAGS_RE` in builder/render.mjs matched a void tag's attributes
// with `(?:\s+[^>/]+...)*`. `[^>/]` matches a space and so does `\s`, so
// one run of attribute text could be partitioned in exponentially many
// ways, and every partition got tried whenever the match failed -- which
// it did on any `/` the quoted-value alternative did not cover. Two alt
// strings in `docs/` contained one (`Line/Column`, `/Packages/WinDevLib`),
// and each hung a render worker outright. The build reached its last log
// line and sat there forever; three such processes accumulated in one
// session before anyone worked out what was happening.
//
// Nothing caught it. The regex is ordinary-looking, the corpus passed for
// as long as no page happened to contain the trigger, and the failure was
// a hang rather than an error. This gate asks the question of the regex
// itself, so it does not depend on the corpus containing a trigger. Run
// against the tree as it stood, it finds that one and a second nobody
// knew about: `STANDALONE_INLINE_HTML_RE`, where `[^>]*\/?` spelled an
// optional slash that `[^>]` already covered, giving two parses per tag
// and 2^n over an html_block of them.
//
// What it gates on, and what it does not
// --------------------------------------
// **Exponential only.** recheck also reports polynomial blowup, and about
// one regex in eight here is polynomial -- almost all of them the
// ordinary `<tag[^>]*>` shape, degree 2, applied to bounded inputs. A gate
// that failed on those would fail on day one against fifty findings, and a
// gate that fails on day one gets switched off. Exponential is the class
// that turns a content edit into an unbounded hang, and it has been stable
// at exactly the real faults across every checker and every run. The
// summary line prints the current counts, so they are not written here.
//
// Honest limitation: a regex recheck cannot decide comes back `unknown`,
// and an unknown is NOT a pass -- it is an unchecked regex. `--census`
// prints them and the count is worth watching.
//
// **The `degN` in `--census` is a backend-dependent number, and the
// exponential/not verdict is not.** Measured on one pattern, three runs
// each: the native agent says polynomial degree 2 where the pure-JS
// fallback says degree 3. Both backends classify all eight probes
// identically, which is the assertion this gate rests on; the degree is
// for ranking a census, not for quoting.
//
// Most regexes never reach recheck. One whose every unbounded loop has a body
// with a single path through it cannot be exponential, which
// scripts/lib/regex-structure.mjs proves in microseconds where recheck takes up
// to seconds; recheck gets the rest, and the probes. `--census` sends it every
// regex, since the proof does not tell safe from polynomial.
//
// Scope: regex literals, plus every `new RegExp(...)` whose arguments can
// be folded to constants from the source alone -- see
// `scripts/lib/regex-fold.mjs` for which shapes fold and why each rule is
// exact. A construction that cannot be folded is listed by `--census` with
// the reason, which is a better blind spot than a count.
//
// The scope is not literals only: the shared-fragment style
// -- `const NUM = ...; new RegExp(`${W}${NUM}`)` -- is how anyone avoids
// repeating a sub-pattern six times, and a gate that read literals alone
// would miss every regex written that way, polynomial ones included.
//
//   node scripts/check_regex_safety.mjs             # the gate
//   node scripts/check_regex_safety.mjs --census    # full classification
//   node scripts/check_regex_safety.mjs --self-test # prove it still detects
//
// Exits 0 clean, 1 on an exponential regex or a self-test probe that came back
// wrong, 2 when the gate could not do its job -- a refused command line, a file
// it could not parse, a regex recheck could not analyse, or a throw. Each of
// those leaves something unchecked, so it must not read as either a clean tree
// or a finding, and 2 wins over 1.

import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import os from "node:os";
import path from "node:path";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";

import { parse } from "acorn";
import * as walk from "acorn-walk";
import fg from "fast-glob";

import { foldConstructedRegexes, moduleExports } from "./lib/regex-fold.mjs";
import { provedNotExponential } from "./lib/regex-structure.mjs";
import { SITE } from "./lib/site.mjs";
import { exitOnCrash, parseCli, printHelpAndExit, withUsageError } from "../lib/cli.mjs";
import { REPO_ROOT, engineRel } from "../lib/repo-paths.mjs";

// ── Backend selection ────────────────────────────────────────────────────────
//
// recheck 4.5.0 cannot find its own backend on Windows. Both
// `recheck-jar` and `recheck-<platform>-<arch>` are located by taking
// `require.resolve("<pkg>/package.json")` and stripping the tail with
// `/\/package\.json$/` -- a forward-slash pattern against a path Node
// returns with backslashes. The strip silently does nothing, so it tries
// to run `package.json` itself: "Invalid or corrupt jarfile ...
// package.json", then `spawn EFTYPE`, then a quiet fall back to the pure
// JS implementation.
//
// That fallback is correct but about a hundred times slower -- the whole
// sweep took ~27 s on JS and takes well under a second native, because
// the JS path spends ~150 ms per regex where the native agent spends ~2.
// Nothing reports the downgrade, so the only symptom is a gate that feels
// too slow to keep in check.bat. Resolve the binary properly and name it.
function locateNativeBackend() {
  const plat = { darwin: "macos", linux: "linux", win32: "windows" }[process.platform];
  const arch = { x64: "x64", arm64: "arm64" }[process.arch];
  if (!plat || !arch) return null;
  const require_ = createRequire(import.meta.url);
  try {
    const pkgJson = require_.resolve(`recheck-${plat}-${arch}/package.json`);
    const bin = path.join(path.dirname(pkgJson), plat === "windows" ? "recheck.exe" : "recheck");
    // The optional dependency can be present-but-empty if npm skipped
    // the platform package. Pointing RECHECK_BIN at a file that is not
    // there turns a slow-but-correct fallback into a hard failure.
    return existsSync(bin) ? bin : null;
  } catch (err) {
    if (err?.code === "MODULE_NOT_FOUND") return null;
    throw err;
  }
}

const nativeBin = locateNativeBackend();
if (nativeBin && !process.env.RECHECK_BIN) {
  process.env.RECHECK_BIN = nativeBin;
  process.env.RECHECK_BACKEND ||= "native";
}

// The engine's own scripts, and the site's (`tooling` in twindocs.site.mjs).
const SOURCE_GLOBS = [
  ...["builder", "scripts", "lib", "book"].map((d) => `${engineRel(d)}/**/*.mjs`),
  ...(SITE.tooling ?? []),
];
// Vendored third-party code is not ours to fix.
const IGNORE = ["**/node_modules/**", "**/vendor/**"];

// Probes for --self-test. A pass here means "nothing exponential was
// found", which is also what a gate that has stopped working reports, so
// assert against known answers in both directions. The first three are
// real exponential regexes. The second is worth keeping for its own sake:
// it is a fix for the first that looks obviously correct and is still
// exponential -- the name class does not match a space but still matches
// `=`, `"` and `'`, so an attribute can be consumed either by the name or
// by the quoted-value alternative.
// biome-ignore format: a table, one entry per line
const PROBES = [
  { name: "shipped VOID_TAGS_RE (original)",        expect: "exponential",
    pattern: String.raw`<(br|hr|img)((?:\s+[^>/]+(?:="[^"]*"|='[^']*')?)*)\s*\/?>`, flags: "gi" },
  { name: "shipped VOID_TAGS_RE (incomplete fix)",  expect: "exponential",
    pattern: String.raw`<(br|hr|img)((?:\s+[^\s>/]+(?:="[^"]*"|='[^']*')?)*)\s*\/?>`, flags: "gi" },
  { name: "shipped STANDALONE_INLINE_HTML_RE",      expect: "exponential",
    pattern: String.raw`^(?:<(br|hr|img)\b[^>]*\/?>\s*)+$`, flags: "i" },
  { name: "textbook (a+)+",                         expect: "exponential",
    pattern: String.raw`^(a+)+$`, flags: "" },
  { name: "plain literal",                          expect: "not-exponential",
    pattern: String.raw`^hello world$`, flags: "" },
  { name: "ordinary tag scan",                      expect: "not-exponential",
    pattern: String.raw`<(t[dh])([^>]*)><\/\1>`, flags: "g" },
  { name: "VOID_TAGS_RE as it stands now",          expect: "not-exponential",
    pattern: String.raw`<(br|hr|img)\b([^>]*)>`, flags: "gi" },
  { name: "STANDALONE_INLINE_HTML_RE as it stands now", expect: "not-exponential",
    pattern: String.raw`^(?:<(br|hr|img)\b[^>]*>\s*)+$`, flags: "i" },
];

// ── Fold probes ──────────────────────────────────────────────────────────────
//
// The probes above assert that recheck still classifies. These assert that
// the folder still reaches it, which is a separate question with the same
// failure mode: a folder that quietly resolves nothing leaves the summary
// line reading `0 constructed` and every construction in the unresolved
// list, which is exactly what this gate looked like before it could fold at
// all. Both directions, because a folder that resolves *everything* --
// including a pattern it cannot actually know -- is the worse failure.
//
// These run in-process in a few milliseconds; nothing here calls recheck.
// biome-ignore format: a table, one entry per line
const FOLD_PROBES = [
  { name: "a template over module consts",
    src: 'const A = "^(a"; const B = "+)+$"; const R = new RegExp(`${A}${B}`, "g");',
    expect: [{ pattern: "^(a+)+$", flags: "g" }] },
  { name: "string concatenation",
    src: 'const A = "^x"; const R = new RegExp(A + "y$", "i");',
    expect: [{ pattern: "^xy$", flags: "i" }] },
  { name: "Array.join over a const array",
    src: 'const W = ["a","b"]; const R = new RegExp(`\\\\b(${W.join("|")})\\\\b`);',
    expect: [{ pattern: String.raw`\b(a|b)\b`, flags: "" }] },
  { name: "the .source of a const regex",
    src: 'const P = /<pre[^>]*>/g; const R = new RegExp(`(${P.source})`, "g");',
    expect: [{ pattern: "(<pre[^>]*>)", flags: "g" }] },
  { name: "String.raw concatenated with a const",
    src: 'const D = "-"; const R = new RegExp(String.raw`^\\w+` + D);',
    expect: [{ pattern: String.raw`^\w+-`, flags: "" }] },
  { name: "a ternary, checked as both branches",
    src: 'const C = 1 ? "`" : "~"; const R = new RegExp(`^${C}{3,}$`);',
    expect: [{ pattern: "^`{3,}$", flags: "" }, { pattern: "^~{3,}$", flags: "" }] },
  { name: "an escaping call, modelled as literal text",
    src: 'function esc(s){return s.replace(/[.*+?^${}()|[\\]\\\\]/g,"\\\\$&");}\n' +
         'const R = new RegExp(`^${esc(x)}[ ]*$`, "gm");',
    expect: [{ pattern: "^x[ ]*$", flags: "gm", modelled: true }] },
  // `lib` is the module `./lib.mjs`, which `src` may import.
  { name: "an escaper imported from the module that declares it",
    lib: 'export function esc(s){return s.replace(/[.*+?^${}()|[\\]\\\\]/g,"\\\\$&");}',
    src: 'import { esc as e } from "./lib.mjs";\nconst R = new RegExp(`^${e(x)}$`, "g");',
    expect: [{ pattern: "^x$", flags: "g", modelled: true }] },
  { name: "an escaper exported under another name",
    lib: 'function f(s){return s.replace(/[.*+?^${}()|[\\]\\\\]/g,"\\\\$&");}\nexport { f as esc };',
    src: 'import { esc } from "./lib.mjs";\nconst R = new RegExp(`${esc(x)}+`);',
    expect: [{ pattern: "x+", flags: "", modelled: true }] },
  { name: "the .source of a regex const imported from another module",
    lib: 'export const P = /<pre[^>]*>/;',
    src: 'import { P } from "./lib.mjs";\nconst R = new RegExp(P.source + "|x", "g");',
    expect: [{ pattern: "<pre[^>]*>|x", flags: "g" }] },
  { name: "RegExp called without new",
    src: 'const A = "ab"; const R = RegExp(A, "g");',
    expect: [{ pattern: "ab", flags: "g" }] },
];

// biome-ignore format: a table, one entry per line
const FOLD_NEGATIVES = [
  { name: "a function parameter is not resolved",
    src: 'function f(p) { return new RegExp(`^${p}$`); }', reason: /function parameter/ },
  { name: "a let is not resolved",
    src: 'let re = ""; for (const c of "ab") re += c; const R = new RegExp(re + "$");',
    reason: /`let` or `var`/ },
  { name: "a name declared twice is not resolved",
    src: 'function a(){ const s = "x"; return s; }\nfunction b(){ const s = "y"; return new RegExp(s); }',
    reason: /more than once/ },
  { name: "a loop binding is not resolved",
    src: 'for (const pat of list) { new RegExp(pat, "i"); }', reason: /bound by a loop/ },
  { name: "unknown flags are not guessed",
    src: 'const A = "ab"; function f(fl) { return new RegExp(A, fl); }', reason: /^flags: / },
  { name: "an unknown call is not resolved",
    src: 'const R = new RegExp(buildPattern(), "g");', reason: /a call to `buildPattern`/ },
  { name: "an imported function of another shape is not an escaper",
    lib: 'export function esc(s){return s;}',
    src: 'import { esc } from "./lib.mjs";\nconst R = new RegExp(`^${esc(x)}$`);',
    reason: /a call to `esc`/ },
  { name: "an imported const that is not a literal is not resolved",
    lib: 'const A = "a";\nexport const P = A + "b";',
    src: 'import { P } from "./lib.mjs";\nconst R = new RegExp(P);',
    reason: /`P` is not a `const` in this file/ },
];

// ── Structure probes ─────────────────────────────────────────────────────────
//
// What the structural proof settles, recheck never sees, so a proof that holds
// for too much would pass an exponential regex. Both directions here too; and
// no exponential entry of PROBES may be proved.
// biome-ignore format: a table, one entry per line
const STRUCTURE_PROBES = [
  { name: "a tag scan",                               proved: true,  pattern: String.raw`<(t[dh])([^>]*)>` },
  { name: "adjacent loops, polynomial at most",       proved: true,  pattern: String.raw`\s*\s*x+?$` },
  { name: "a loop over a fixed group",                proved: true,  pattern: String.raw`(?:ab[c)\]])+\d{2,}$` },
  { name: "loops in an optional group and lookahead", proved: true,  pattern: String.raw`(?=a*b)(?:x+|y*)?$` },
  { name: "a backreference outside a loop",           proved: true,  pattern: String.raw`(["'])(.*?)\1` },
  { name: "a loop in a loop",                         proved: false, pattern: String.raw`(a+)+$` },
  { name: "a loop in a counted loop",                 proved: false, pattern: String.raw`(?:a*){2,}$` },
  { name: "an alternation in a loop",                 proved: false, pattern: String.raw`(?:a|a)*$` },
  { name: "an optional part in a loop",               proved: false, pattern: String.raw`(?:aa?)*$` },
  { name: "a counted range in a loop",                proved: false, pattern: String.raw`(?:a{1,2})*$` },
  { name: "a loop two groups down",                   proved: false, pattern: String.raw`(?:x((?:a)+))*$` },
  { name: "a backreference in a loop",                proved: false, pattern: String.raw`(a)(?:\1a)*$` },
  { name: "a loop in a lookahead's loop",             proved: false, pattern: String.raw`(?=(a+)+$)` },
  { name: "the v flag",                               proved: false, pattern: "[a]", flags: "v" },
  { name: "\\u{2} without the u flag, a counted u",    proved: false, pattern: String.raw`\u{2}` },
];

function structureSelfTest() {
  const probes = [
    ...STRUCTURE_PROBES,
    ...PROBES.filter((p) => p.expect === "exponential").map((p) => ({ ...p, proved: false })),
  ];
  return probes.map((p) => {
    const got = provedNotExponential(p.pattern, p.flags);
    return [got === p.proved, `structure: ${p.name}`, got === p.proved ? "" : `expected ${p.proved}, got ${got}`];
  });
}

function foldSelfTest() {
  const out = [];
  const parseProbe = (src) =>
    parse(src, {
      ecmaVersion: "latest",
      sourceType: "module",
      locations: true,
      allowReturnOutsideFunction: true,
    });
  const fold = (p) => {
    const lib = p.lib === undefined ? undefined : moduleExports(parseProbe(p.lib));
    return foldConstructedRegexes(parseProbe(p.src), "<probe>", (source) => (source === "./lib.mjs" ? lib : undefined));
  };
  for (const p of FOLD_PROBES) {
    let ok = false,
      detail = "";
    try {
      const { resolved, unresolved } = fold(p);
      const got = resolved.map((r) => ({ pattern: r.pattern, flags: r.flags, modelled: r.modelled }));
      ok =
        unresolved.length === 0 &&
        got.length === p.expect.length &&
        p.expect.every(
          (e, i) => got[i].pattern === e.pattern && got[i].flags === e.flags && got[i].modelled === Boolean(e.modelled),
        );
      detail = ok
        ? ""
        : `got ${JSON.stringify(got)}${unresolved.length ? ` + unresolved ${JSON.stringify(unresolved.map((u) => u.reason))}` : ""}`;
    } catch (err) {
      detail = err.message;
    }
    out.push([ok, `fold: ${p.name}`, detail]);
  }
  for (const p of FOLD_NEGATIVES) {
    let ok = false,
      detail = "";
    try {
      const { resolved, unresolved } = fold(p);
      ok = resolved.length === 0 && unresolved.length === 1 && p.reason.test(unresolved[0].reason);
      detail = ok
        ? ""
        : `resolved ${JSON.stringify(resolved.map((r) => r.pattern))}, unresolved ${JSON.stringify(unresolved.map((u) => u.reason))}`;
    } catch (err) {
      detail = err.message;
    }
    out.push([ok, `fold: ${p.name}`, detail]);
  }
  return out;
}

// ── Extraction ───────────────────────────────────────────────────────────────

async function extractRegexes() {
  const files = (await fg(SOURCE_GLOBS, { cwd: REPO_ROOT, ignore: IGNORE })).sort();
  const found = new Map();
  const unresolved = [];
  const parseFailures = [];

  // Every file is parsed before any is folded, so that an escape helper or a
  // literal const imported from another module is known where it is used.
  const asts = new Map();
  for (const rel of files) {
    const src = await readFile(path.join(REPO_ROOT, rel), "utf8");
    try {
      // allowReturnOutsideFunction: the Workflow scripts,
      // wisdom/extract/workflow.mjs and indexer/draft/workflow.mjs, have a
      // top-level return. A file skipped because it would not parse is
      // a file whose regexes are never checked, which is the exact
      // failure mode this gate exists to prevent -- so collect it and
      // fail, rather than continuing quietly.
      asts.set(
        rel,
        parse(src, {
          ecmaVersion: "latest",
          sourceType: "module",
          locations: true,
          allowReturnOutsideFunction: true,
        }),
      );
    } catch (err) {
      parseFailures.push(`${rel}: ${err.message}`);
    }
  }
  const exported = new Map([...asts].map(([rel, ast]) => [rel, moduleExports(ast)]));

  for (const [rel, ast] of asts) {
    // fast-glob gives forward-slashed paths, so an import resolves with posix joins.
    const exportsOf = (source) =>
      source.startsWith(".") ? exported.get(path.posix.join(path.posix.dirname(rel), source)) : undefined;
    walk.simple(ast, {
      Literal(node) {
        if (!node.regex) return;
        add({
          pattern: node.regex.pattern,
          flags: node.regex.flags,
          file: rel,
          line: node.loc.start.line,
        });
      },
    });

    // Constructions whose arguments fold to constants are checked exactly
    // like a literal; the rest are reported with the reason they could not
    // be, which is a blind spot a reader can act on rather than a count.
    const folded = foldConstructedRegexes(ast, rel, exportsOf);
    for (const r of folded.resolved) add(r);
    unresolved.push(...folded.unresolved);
  }

  const regexes = [...found.values()];
  return {
    regexes,
    files,
    parseFailures,
    unresolved,
    literals: regexes.filter((r) => !r.constructed).length,
    constructed: regexes.filter((r) => r.constructed).length,
  };

  // One check per distinct pattern, first site seen owning the report --
  // the rule literals have always had, since render.mjs alone holds 69 and
  // several repeat.
  function add(entry) {
    const key = `${entry.pattern}\u0000${entry.flags}`;
    if (!found.has(key)) found.set(key, entry);
  }
}

// ── Checking ─────────────────────────────────────────────────────────────────

const CHECK_TIMEOUT_MS = 10_000;
// recheck 4.5.0 overflows its stack on some regexes, a backreference inside the
// group it names among them, and then never answers: its own timeout does not
// cover that, and the gate would wait for ever.
const ANSWER_TIMEOUT_MS = 3 * CHECK_TIMEOUT_MS;

function answered(promise) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`recheck gave no answer in ${ANSWER_TIMEOUT_MS / 1000} s`)),
      ANSWER_TIMEOUT_MS,
    );
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

async function checkList(list) {
  const { check } = await import("recheck");
  const out = [];
  for (const r of list) {
    let verdict, degree, attack;
    try {
      const res = await answered(check(r.pattern, r.flags, { timeout: CHECK_TIMEOUT_MS }));
      if (res.status === "safe") verdict = "safe";
      else if (res.status === "vulnerable") {
        verdict = res.complexity?.type ?? "vulnerable";
        degree = res.complexity?.degree;
        attack = res.attack?.string;
      } else verdict = "unknown";
    } catch (err) {
      verdict = "error";
      attack = err.message;
    }
    out.push({ ...r, verdict, degree, attack });
  }
  return out;
}

// Importing recheck spawns ONE long-lived agent and feeds it requests
// one at a time, so awaiting several checks concurrently in a single
// process buys nothing -- measured at 42.5 s for concurrency 1 against
// 37.5 s for 16. Parallelism has to come from separate processes, each
// with its own agent.
function runShard(payload) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), "--shard"], {
      cwd: REPO_ROOT,
      stdio: ["pipe", "pipe", "inherit"],
    });
    let buf = "";
    child.stdout.on("data", (d) => {
      buf += d;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) return reject(new Error(`shard exited ${code}`));
      try {
        resolve(JSON.parse(buf));
      } catch (e) {
        reject(new Error(`shard produced unparseable output: ${e.message}`));
      }
    });
    child.stdin.end(JSON.stringify(payload));
  });
}

// One process for this many regexes. The gate sends recheck a few dozen, and a
// process for every CPU gained a second over four (4.8 s against 5.8 s) while
// taking the CPUs from the gates beside it; a census sends all of them.
const REGEXES_PER_SHARD = 10;

async function checkAll(regexes) {
  const shards = Math.max(1, Math.min(os.cpus().length, 16, Math.ceil(regexes.length / REGEXES_PER_SHARD)));
  if (shards === 1) return checkList(regexes);
  // Round-robin rather than contiguous blocks: the expensive literals
  // cluster by file (render.mjs alone holds 69 of them), so contiguous
  // slices would leave one shard doing nearly all the work.
  const buckets = Array.from({ length: shards }, () => []);
  regexes.forEach((r, i) => {
    buckets[i % shards].push(r);
  });
  const settled = await Promise.all(buckets.map(runShard));
  const merged = settled.flat();
  // A shard that returns fewer results than it was given would silently
  // shrink the gate's coverage, which is the failure this whole script
  // exists to prevent.
  if (merged.length !== regexes.length) {
    throw new Error(`sharding lost results: sent ${regexes.length}, got back ${merged.length}`);
  }
  return merged;
}

// ── Reporting ────────────────────────────────────────────────────────────────

/**
 * How the pattern was obtained, when that is not "it is written there".
 * A `new RegExp` site does not show the pattern at that line, so a finding
 * that printed only `file:line` and a pattern would look like a typo.
 */
function tagOf(r) {
  if (!r.constructed) return "";
  const bits = ["constructed"];
  if (r.variants > 1) bits.push(`branch ${r.variant} of ${r.variants}`);
  if (r.modelled) bits.push('escaped splice modelled as "x"');
  return `  [${bits.join("; ")}]`;
}

function printFinding(r) {
  console.error(`  ${r.file}:${r.line}${tagOf(r)}`);
  console.error(`    /${r.pattern}/${r.flags}`);
  if (r.verdict === "error") {
    if (r.attack) console.error(`    error: ${r.attack}`);
  } else if (r.attack) {
    // Printed whole, never shortened. The documented way to watch the
    // fault, and later to prove the rewrite, is re.test(witness) -- and
    // a witness cut to 70 characters has fewer repetitions of its pump,
    // so it can return at once from a regex that is still exponential.
    // Real witnesses run to hundreds of characters.
    console.error(`    witness (${r.attack.length} chars): ${JSON.stringify(r.attack)}`);
  }
}

async function gate({ census }) {
  const t0 = Date.now();
  const { regexes, files, literals, constructed, unresolved, parseFailures } = await extractRegexes();
  const foldProbes = foldSelfTest();
  const structureProbes = structureSelfTest();
  const open = census ? regexes : regexes.filter((r) => !provedNotExponential(r.pattern, r.flags));
  const proved = regexes.length - open.length;

  // The probes ride along in the same sharded run rather than sitting
  // behind a separate --self-test nobody remembers to invoke. They are
  // what distinguishes "no
  // exponential regex in the tree" from "this gate has stopped
  // detecting exponential regexes".
  const tagged = [
    ...open.map((r) => ({ ...r, probe: null })),
    ...PROBES.map((p) => ({ ...p, file: "<probe>", line: 0, probe: p.expect })),
  ];
  const all = await checkAll(tagged);
  const results = all.filter((r) => !r.probe);
  const probeResults = all.filter((r) => r.probe);

  const by = {};
  for (const r of results) (by[r.verdict] ??= []).push(r);
  const secs = ((Date.now() - t0) / 1000).toFixed(1);

  const exponential = by.exponential ?? [];
  const errors = by.error ?? [];

  console.log(
    `regex safety: ${literals} literals + ${constructed} constructed in ${files.length} files, ${secs}s -- ` +
      `${proved ? `${proved} not exponential by structure; of the other ${open.length}, ` : ""}` +
      `${(by.safe ?? []).length} safe, ${(by.polynomial ?? []).length} polynomial, ` +
      `${(by.unknown ?? []).length} undecided, ${exponential.length} exponential` +
      `${unresolved.length ? `; ${unresolved.length} construction(s) not resolvable` : ""}` +
      `${nativeBin ? "" : "  (no native backend: slow JS fallback)"}`,
  );

  if (census) {
    for (const kind of ["exponential", "polynomial", "unknown", "error"]) {
      const list = by[kind] ?? [];
      if (!list.length) continue;
      console.log(`\n${kind} (${list.length}):`);
      for (const r of [...list].sort((a, b) => (b.degree ?? 0) - (a.degree ?? 0))) {
        const deg = r.degree ? ` deg${r.degree}` : "";
        console.log(`  ${r.file}:${r.line}${deg}${tagOf(r)}  /${r.pattern.slice(0, 90)}/${r.flags}`);
      }
    }
    const modelled = results.filter((r) => r.modelled);
    if (modelled.length) {
      console.log(`\nmodelled (${modelled.length}) -- an escaped splice stood in for as "x":`);
      for (const r of modelled) console.log(`  ${r.file}:${r.line}  /${r.pattern.slice(0, 90)}/${r.flags}`);
    }
    // Not "N constructions, not analysed". A reason per site is the
    // difference between a blind spot someone can close and one they can
    // only count: `pattern` being a function parameter says to go and read
    // the call sites, and a `let` accumulated in a loop says not to bother.
    console.log(`\nnot resolvable (${unresolved.length}):`);
    for (const u of unresolved) console.log(`  ${u.file}:${u.line}  ${u.reason}`);
  }

  // `failed` is a finding (exit 1): an exponential regex in the tree, or a
  // self-test probe that came back wrong. `broken` is the gate unable to
  // read or analyse the tree (exit 2), and wins, because a verdict from a
  // gate that did not check everything is not a verdict.
  let failed = false;
  let broken = false;
  const misclassified = probeResults.filter(
    (r) => r.verdict === "error" || (r.verdict === "exponential") !== (r.probe === "exponential"),
  );
  if (misclassified.length) {
    failed = true;
    console.error(`\nFAIL: ${misclassified.length} of ${probeResults.length} self-test probes misclassified.`);
    for (const r of misclassified) console.error(`  ${r.name}: expected ${r.probe}, got ${r.verdict}`);
    console.error("  The gate is not measuring what it claims; its verdict above means nothing.");
  }
  const badFolds = foldProbes.filter(([ok]) => !ok);
  if (badFolds.length) {
    failed = true;
    console.error(`\nFAIL: ${badFolds.length} of ${foldProbes.length} fold probes failed.`);
    for (const [, name, detail] of badFolds) console.error(`  ${name}${detail ? `: ${detail}` : ""}`);
    console.error(
      "  A folder that resolves less than it claims moves constructions into the\n" +
        "  unresolved list, where nothing checks them and the run still passes.",
    );
  }
  const badStructure = structureProbes.filter(([ok]) => !ok);
  if (badStructure.length) {
    failed = true;
    console.error(`\nFAIL: ${badStructure.length} of ${structureProbes.length} structure probes failed.`);
    for (const [, name, detail] of badStructure) console.error(`  ${name}: ${detail}`);
    console.error("  A regex wrongly proved safe is never sent to recheck.");
  }
  if (parseFailures.length) {
    broken = true;
    console.error(`\nFAIL: ${parseFailures.length} file(s) could not be parsed, so their regexes were never checked:`);
    for (const f of parseFailures) console.error(`  ${f}`);
  }
  if (errors.length) {
    broken = true;
    console.error(`\nFAIL: ${errors.length} regex(es) could not be analysed:`);
    for (const r of errors) printFinding(r);
  }
  if (exponential.length) {
    failed = true;
    console.error(`\nFAIL: ${exponential.length} regex(es) can backtrack exponentially:`);
    for (const r of exponential) printFinding(r);
    // The advice agrees with Extending.md#regex-refused and Tools-Toolchain-Tests.md's
    // entry. It does not say "narrow one of them", which leaves the regex
    // exponential one level down.
    console.error(
      "\n  An exponential regex is a hang waiting for the right input, not a slow one.\n" +
        "  The cause is two parts of the pattern that can match the same character:\n" +
        "  `\\s+[^>/]+` repeated, or `[^>]*\\/?` where `/` is already in the class.\n" +
        "  Narrowing one class usually leaves the same overlap one level down. What\n" +
        "  works is to match only the delimiters, as in `<tag([^>]*)>`, and take the\n" +
        "  inside apart in JavaScript. Keep the witness: re.test(witness) hangs now,\n" +
        "  and must return at once after the rewrite. The full procedure is in\n" +
        `  ${engineRel("docs/Documentation/Extending.md")}, under "When test.bat says a regex can\n` +
        '  backtrack exponentially".',
    );
  }
  if (!failed && !broken) {
    console.log(
      `ok    no regex can backtrack exponentially ` +
        `(${probeResults.length} classification + ${foldProbes.length} fold + ` +
        `${structureProbes.length} structure probes correct)`,
    );
  }
  return broken ? 2 : failed ? 1 : 0;
}

async function selfTest() {
  let bad = 0;
  const structureProbes = structureSelfTest();
  for (const [ok, name, detail] of [...foldSelfTest(), ...structureProbes]) {
    if (!ok) bad++;
    console.log(`  ${ok ? "ok   " : "FAIL "} ${name}${ok || !detail ? "" : `: ${detail}`}`);
  }
  const results = await checkList(PROBES.map((p) => ({ ...p })));
  for (const r of results) {
    // An `error` verdict is never a pass, whichever way the probe was
    // expected to go -- otherwise a backend that cannot run at all
    // reports every not-exponential probe as correct, and the gate
    // looks half-healthy while measuring nothing.
    const ok = r.verdict !== "error" && (r.verdict === "exponential") === (r.expect === "exponential");
    if (!ok) bad++;
    console.log(`  ${ok ? "ok   " : "FAIL "} ${r.name}: expected ${r.expect}, got ${r.verdict}`);
  }
  if (bad) {
    console.error(`\nFAIL: ${bad} probe(s) wrong -- the gate is not measuring what it claims.`);
    return 1;
  }
  console.log(
    `ok    ${results.length} classification + ${FOLD_PROBES.length + FOLD_NEGATIVES.length} ` +
      `fold + ${structureProbes.length} structure probes correct, both directions`,
  );
  return 0;
}

const USAGE = `usage: node ${engineRel("scripts/check_regex_safety.mjs")} [--census] [--self-test] [-h, --help]

Refuses a regex literal in the tree that can backtrack exponentially.

  --census     list the full classification of every regex
  --self-test  prove the gate still detects an exponential regex
  -h, --help   print this text and exit

Exit codes:
  0  no regex can backtrack exponentially (--self-test: every probe was classified
     correctly)
  1  a regex can backtrack exponentially, or a self-test probe came back wrong
     (also --self-test)
  2  the gate could not run, and 2 wins over 1: a refused command line, a file it
     could not parse, a regex it could not analyse, or a crash`;

const { values } = withUsageError(() =>
  parseCli(process.argv.slice(2), {
    options: {
      shard: { type: "boolean" },
      "self-test": { type: "boolean" },
      census: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
    stopAt: ["help"],
  }),
);
if (values.help) printHelpAndExit(USAGE);
// The shard branch has no try/catch of its own, and Node's exit code for an
// unhandled throw is 1.
exitOnCrash();
if (values.shard) {
  // Worker half of checkAll(): a slice in on stdin, its verdicts out on
  // stdout. Not meant to be run by hand.
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  const list = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  // Exits by itself: an unanswered request would keep the process alive.
  process.stdout.write(JSON.stringify(await checkList(list)), () => process.exit(0));
} else {
  try {
    process.exitCode = values.selfTest ? await selfTest() : await gate({ census: values.census });
  } catch (err) {
    // Node's own exit code for an unhandled throw is 1, which here means
    // "an exponential regex was found". A crash is the gate failing.
    console.error(err);
    process.exitCode = 2;
  }
}
