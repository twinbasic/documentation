// check_examples.mjs's batches: how samples are packed into projects, the
// canaries each batch carries, how a batch whose build crashed is cut down to
// the samples that crash it, and the probes that test all of it.
//
// None of it needs an IDE. A batch is built through a lane, and the probes
// hand `runBatch` a fake one, so test/example-batches.test.mjs runs them
// without a twinBASIC install; check_examples.mjs runs them too, before every
// run. The lane that stages and builds for real stays in check_examples.mjs,
// with everything else that reads the command line.

import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { REPO_ROOT } from "../../modules/twinDocs/lib/repo-paths.mjs";
import { EXCLUSION_MODES, EXCLUSION_STAGES, exclusionProblems } from "./harness-settings.mjs";
import { LLVM_REFUSAL } from "./tb-ide.mjs";
import { keepRunFolder, sweepRunFolders } from "./tb-registry.mjs";
import { IdeSession } from "./tb-session.mjs";
import {
  BODY_SLOTS,
  CONCAT_KEY,
  HIDDEN_MARKER,
  MARKER,
  PROBE_MARKER,
  RUN_MARKER,
  SLOTS,
  classify,
  concatFences,
  parseInfo,
  partOf,
  resourcePath,
  wrapFence,
} from "./tb-fences.mjs";
import {
  RUN_DONE,
  UNLOAD_SUB,
  dispatcherText,
  expectedOutput,
  isRunFence,
  judgeOutput,
  parseRun,
  partitionRun,
  probeRefusal,
  runRefusal,
  splitArches,
} from "./example-run.mjs";

/** check_examples.mjs's defaults for `--jobs` and `--batch`, which the probes batch with. */
export const DEFAULT_JOBS = 4;
export const DEFAULT_BATCH = 120;

// ------------------------------------------------------------------ templates

/**
 * Which template a template is a delta of.
 *
 * A template is not a whole exported tree, which would repeat a stage set that
 * is mostly the same list in every copy.
 * A template named here holds only the files that DIFFER from its base:
 * `vb-private` is a Settings with one reference rewritten, `cef` and
 * `webview2` are one stage file each, and `form` is a real Form1 and the
 * console's stage set less its stand-in for that form.
 *
 * The relation lives in the tool rather than in the tree on purpose. The
 * alternative was a marker file in the template directory, and a template
 * directory is an exported twinBASIC project, which impexp packs whole -- every
 * file in it but a .git folder goes into the batch's project -- so a stray file
 * there is a thing to test rather than a thing to declare.
 */
export const TEMPLATE_BASE = {
  "vb-private": "console",
  "cc-private": "packages",
  "wnc-private": "packages",
  "wnc-form": "packages",
  "activex-control": "console",
  "cef-private": "cef",
  implicit: "console",
  form: "console",
  "form-svg": "form",
  cef: "packages",
  webview2: "packages",
};

// One template for each contributed package the reference documents,
// `contributed-<Package>`: one Settings over `console`, referencing that package
// alone, as a reader's project does, so that two packages' names cannot meet
// (VBA_JSON's Dictionary class would hide the Scripting.Dictionary WinReg's
// samples name). The directories say which there are.
const TEMPLATES_DIR = path.join(REPO_ROOT, "test", "example-projects");
for (const name of existsSync(TEMPLATES_DIR) ? readdirSync(TEMPLATES_DIR) : []) {
  if (name.startsWith("contributed-")) TEMPLATE_BASE[name] = "console";
}

// The one target a template's batches are built for, when its package builds
// for that target alone: a compile-only sample cannot ask for win64 with
// `arch=` (splitArches copies run samples only), and tbSkiaPackage stops a
// win32 build with `#Error`. A template not named here builds for win32, and
// its run samples for what their `arch=` names.
export const TEMPLATE_ARCH = {
  "contributed-tbSkiaPackage": "win64",
};

/** A template and everything it inherits from, base first. */
export function templateChain(name) {
  const chain = [];
  for (let n = name, guard = 0; n; n = TEMPLATE_BASE[n]) {
    if (guard++ > 8) throw new Error(`template inheritance cycle at ${name}`);
    chain.unshift(n);
  }
  return chain;
}

/**
 * The packages a template's Settings references inside the project rather than
 * from the install: a reference whose path is `/Packages/<folder>`, which the
 * IDE resolves to the package embedded in that folder. The `contributed-<Package>`
 * templates reference the documented TWINSERV packages this way. Their code is
 * not this repository's to commit -- some ship no licence, and WinReg embeds
 * WinDevLib, 14 MB -- so check_examples downloads each at the version its
 * reference names and embeds it in every batch staged from the template.
 *
 * `key` names the package's download in a cache: its id without braces and its
 * version. The key writes Revision before Build, unlike every version this repository shows: the
 * cache is shared with other checkouts and the tblaunch repository, which name its folders so, and
 * in the other order one name would mean two versions.
 */
export function embeddedPackages(settings) {
  const out = [];
  for (const r of settings["project.references"] ?? []) {
    const m = /^\/Packages\/([^/\\]+)$/.exec(typeof r.path32 === "string" ? r.path32 : "");
    if (!m) continue;
    const version = {
      versionMajor: Number(r.versionMajor),
      versionMinor: Number(r.versionMinor),
      versionRevision: Number(r.versionRevision),
      versionBuild: Number(r.versionBuild),
    };
    const v = `${version.versionMajor}.${version.versionMinor}.${version.versionRevision}.${version.versionBuild}`;
    out.push({ id: r.id, folder: m[1], version, key: `${String(r.id).replace(/[{}]/g, "")}_${v}` });
  }
  return out;
}

/**
 * A template's own rows split by whose they are. A row inside a package the
 * template embeds -- `{ERROR} /Packages/<folder>/...`, a nested package's
 * included -- is that package's defect: third-party code the reference documents
 * and cannot fix, whose page says it does not compile. It is reported, under the
 * package's name, and does not fail the run. Every other row, an unreadable one
 * included, is still the template's.
 *
 * @param {string[]} rows  the template faults of a run
 * @param {Set<string>} folders  the folders the run's templates embed packages in
 */
export function splitPackageFaults(rows, folders) {
  const byPackage = new Map();
  const own = [];
  for (const row of rows) {
    const folder = /^\{\w+\} \/Packages\/([^/]+)\//.exec(row)?.[1];
    if (folder && folders.has(folder)) byPackage.set(folder, [...(byPackage.get(folder) ?? []), row]);
    else own.push(row);
  }
  return { byPackage, own };
}

/** The Settings a template stages with: the last one along its chain. */
export function templateSettingsPath(templatesDir, name) {
  const withSettings = templateChain(name).filter((n) => existsSync(path.join(templatesDir, n, "Settings")));
  return withSettings.length ? path.join(templatesDir, withSettings.at(-1), "Settings") : null;
}

/** Does this template resolve to a project with a Settings anywhere in its chain? */
export function templateResolves(templatesDir, name) {
  if (!existsSync(path.join(templatesDir, name))) return false;
  return templateChain(name).some((n) => existsSync(path.join(templatesDir, n, "Settings")));
}

/**
 * Join every `concat_group` into one fence before anything else looks at them.
 *
 * Done here rather than in the batcher because the members are unclassifiable
 * apart -- each half of a split `Class` is an unclosed block -- so the join has
 * to happen before `classify`, not after. Members keep their identity through
 * `concatParts`, which is what turns a diagnostic back into a page line.
 */
export function joinConcatGroups(fences) {
  const groups = new Map();
  const out = [];
  for (const fence of fences) {
    const name = fence.keys.get(CONCAT_KEY);
    if (!name) {
      out.push(fence);
      continue;
    }
    // A group is its page's own, the way hidden context is. Keyed by name
    // alone, two pages that picked the same name would be stitched into one
    // unit -- a class opened on one page and closed on another -- and nothing
    // would say so, because the join happens before anything is classified.
    const key = `${fence.rel}\u0000${name}`;
    if (!groups.has(key)) {
      groups.set(key, []);
      out.push({ concatPlaceholder: key });
    }
    groups.get(key).push(fence);
  }
  return out.flatMap((f) => {
    if (!f.concatPlaceholder) return [f];
    const parts = groups.get(f.concatPlaceholder).sort((a, b) => a.rel.localeCompare(b.rel) || a.line - b.line);
    return [concatFences(parts)];
  });
}

// ------------------------------------------------------------------- batching
//
// A batch is a project. Two samples may not land in one when they would declare
// the same name at project scope -- `Class MyClass` appears on four pages -- so
// the packer keeps the names each open batch has already taken and puts a
// colliding sample in the next batch that has room for it.

// The unit a sample is placed with. Samples sharing a `projname` are placed as
// ONE unit, because they are one program: the Assert tutorial defines PadLeft
// in one fence and tests it in the next three, and any of those alone is not a
// sample anybody wrote.
//
// Nothing groups by accident. An ungrouped sample is its own unit, so a
// sample can never quietly come to depend on a neighbour that a later edit
// moves to another project -- which is exactly how the survey and the gate
// came to disagree about the same tutorial, one run finding PadLeft in the
// batch and the other not.
function unitKey(fence) {
  return fence.keys.get("projname") ? `@${fence.keys.get("projname")}` : `#${fence.id}`;
}

/** A sample that declares a [RunAfterBuild] Sub, of which a project may hold one (TB5114). */
export const DECLARES_HOOK = /\[\s*RunAfterBuild\b/i;

/**
 * `alone`, given a unit's fences, says whether the unit is to be built in a
 * project of its own with no template Main (`noMain` on the batch): a run that
 * builds passes one for a unit declaring its own `Sub Main`, because a build,
 * unlike a compile, fails on two. A unit that declares a [RunAfterBuild] Sub
 * always gets a project of its own, with the template's Main: two of them in a
 * batch are TB5114, and where a batch ends is no guard, since a new sample on
 * any page moves it.
 */
export function makeBatches(fences, { batchSize = DEFAULT_BATCH, jobs = DEFAULT_JOBS, alone = null } = {}) {
  // A `hidden` fence is not a unit of its own: it is the PAGE's context, and
  // it joins every project that holds a sample from that page. So a page can
  // carry the declarations its samples assume -- the class its prose describes
  // but never lists, an API Declare -- instead of those living in a template
  // stage set shared with six hundred unrelated pages.
  //
  // Keyed by page AND template, because the same page can send samples to two
  // templates and a hidden block compiled into the wrong one would fail for a
  // reason that has nothing to do with the page.
  //
  // A `resource` fence travels the same way and for the same reason -- it is a
  // file the page's samples read at compile time, not a unit of its own.
  const hiddenByPage = new Map();
  const visible = [];
  for (const f of fences) {
    if (!f.flags.has(HIDDEN_MARKER) && !f.isResource) {
      visible.push(f);
      continue;
    }
    const key = `${f.project}\u0000${f.rel}`;
    if (!hiddenByPage.has(key)) hiddenByPage.set(key, []);
    hiddenByPage.get(key).push(f);
  }
  const hiddenFor = (project, rel) => hiddenByPage.get(`${project}\u0000${rel}`) ?? [];

  const byProject = new Map();
  for (const f of visible) {
    if (!byProject.has(f.project)) byProject.set(f.project, []);
    byProject.get(f.project).push(f);
  }
  // Fill the lanes rather than the batches. Filling each batch to --batch
  // before opening another one put 120, 55, 4 and 3 samples on four lanes, and
  // a lane's cost is ~8 s of IDE startup plus a compile that is nearly free --
  // so the run takes as long as its biggest batch whatever the others do.
  // ...but not below a floor, or a three-sample run starts three IDEs to save
  // nothing: the wall time of one batch is IDE startup either way, and the
  // extra instances only compete for the box.
  const target = Math.min(batchSize, Math.max(16, Math.ceil(fences.length / jobs)));
  const batches = [];
  for (const [project, list] of byProject) {
    // Units, in first-appearance order, so the layout is a function of the
    // selection and nothing else.
    const units = new Map();
    for (const fence of list) {
      const key = unitKey(fence);
      if (!units.has(key)) units.set(key, []);
      units.get(key).push(fence);
    }

    const open = [];
    for (const [key, members] of units) {
      // Only the slots that put declarations at container scope export
      // anything. A `sub` or `method` sample's declarations are inside a
      // Private Sub and cannot collide with anything.
      const nameOf = (f) => (BODY_SLOTS.has(f.slot) ? [] : (f.inferred?.names ?? [])).map((n) => n.toLowerCase());
      const pages = new Set(members.map((f) => f.rel));
      const names = members.flatMap(nameOf);
      // What the unit's pages' hidden context would ADD to a batch. It is kept
      // apart from the unit's own names because it is charged per PAGE, not per
      // unit: a page's hidden block is copied into a batch once, so two samples
      // from one page do not collide over it. Folding the two together made
      // every page with hidden context split into one batch per sample -- each
      // costing a whole IDE start -- because the second sample "clashed" with
      // the context the first had just brought.
      const hiddenNamesFor = (rel) => hiddenFor(project, rel).flatMap(nameOf);

      // A GROUP GETS ITS OWN PROJECT, and nothing else joins it. Togetherness
      // alone would leave a group's result depending on whichever unrelated
      // samples happened to share the batch -- so the guarantee is the one the
      // author can actually reason about: what compiles is what they grouped,
      // plus the template. It costs one project per group, and groups are
      // written by hand, so there are never many.
      // A unit `alone` picks gets one too, built without the template's Main.
      const solo = !!alone?.(members);
      if (key.startsWith("@") || solo || members.some((f) => DECLARES_HOOK.test(f.content))) {
        const own = new Set(names);
        for (const rel of pages) for (const n of hiddenNamesFor(rel)) own.add(n);
        batches.push({
          project,
          fences: [...members],
          names: own,
          pages,
          ...(key.startsWith("@") ? { group: key.slice(1) } : {}),
          ...(solo ? { noMain: true } : {}),
        });
        continue;
      }

      let placed = false;
      for (const batch of open) {
        if (batch.fences.length >= target) continue;
        if (names.some((n) => batch.names.has(n))) continue;
        // Only the pages this batch does not already carry bring new context.
        const newPages = [...pages].filter((rel) => !batch.pages.has(rel));
        const incoming = newPages.flatMap(hiddenNamesFor);
        if (incoming.some((n) => batch.names.has(n))) continue;
        batch.fences.push(...members);
        for (const n of names) batch.names.add(n);
        for (const n of incoming) batch.names.add(n);
        for (const rel of newPages) batch.pages.add(rel);
        placed = true;
        break;
      }
      if (placed) continue;
      const own = new Set(names);
      for (const rel of pages) for (const n of hiddenNamesFor(rel)) own.add(n);
      const batch = { project, fences: [...members], names: own, pages };
      open.push(batch);
      batches.push(batch);
    }
  }
  // Every batch now takes the hidden context of every page it draws from. Done
  // last so the placement above decides layout and this only adds to it.
  for (const batch of batches) {
    for (const rel of batch.pages ?? []) batch.fences.push(...hiddenFor(batch.project, rel));
  }
  return batches;
}

// ----------------------------------------------------------------- exclusions
//
// The exclusions of test/harness.json (test/harness.md is their contract, and
// lib/harness-settings.mjs reads and checks them) list, by mode, package and
// stage, the samples a run of that mode does not take to that stage, because the
// package fails there by itself: under LLVM, GdiPlus and tbRegExp at `build` (the
// compile, for the [RunAfterBuild] run, of `Bitmap.New` and of
// `StaticRegex.AppendStr`, which LLVM refuses after the exe has linked).
//
// The stages: `build` first (under `compile`, the compile reporting errors); then
// `compiler-run`, the compiler's own run of the [RunAfterBuild] Sub, and `exe-run`,
// the exe's run, each after `build` and independent of the other. check_examples
// runs no exe, and accepts and ignores `exe-run`. A `build` exclusion skips both
// runs; a run exclusion still builds, and that build must pass. An LLVM refusal
// is a `build` failure wherever it is printed; `compiler-run` fails only by a
// crash, a compiler restart or a run that never returns. Wrong output is a
// finding, never a failed stage.
//
// Each package and stage has a canary, taken to that stage once per run with no
// halving and no retry, and expected to fail there: for "*", all of the
// package's samples there, batched as the run batches them; for a list, its
// first listed id, alone. A `build` canary is taken as far as its code is
// compiled: through the compiler run's compile, in a batch with a run.

export { EXCLUSION_MODES, EXCLUSION_STAGES, exclusionProblems };

/** The package an exclusion names a sample by: a contributed package's name, else its template's. */
export const exclusionPackage = (fence) =>
  fence.project?.startsWith("contributed-") ? fence.project.slice("contributed-".length) : fence.project;

/** A copy of a fence that is built and not run: its `check_run` marker taken off. */
const unrun = (f) => (isRunFence(f) ? { ...f, flags: new Set([...f.flags].filter((x) => x !== RUN_MARKER)) } : f);

/**
 * Applies one mode's exclusions to a selection.
 *
 * A sample excluded at `build` is left out of the batches; one excluded at
 * `compiler-run` (a `check_run` sample) is batched as one that is built and not
 * run. A `projname` group goes whole when any of its samples does, and `build`
 * wins over `compiler-run`. `exe-run` excludes nothing here.
 *
 * Each package and stage gets a canary, whose fences (with their pages' hidden
 * and resource fences) are batched apart, as the run batches them, and judged at
 * the stage: for "*" every unit the stage excludes, for a list the unit of its
 * first listed id that the stage excludes. A `build` canary keeps its samples'
 * `check_run`, so that it is built as the run builds it.
 *
 * @param {object[]} fences  the selection
 * @param {Record<string, Record<string, "*" | string[]>>} rules  one mode's entries
 * @returns {{ kept: object[], notBuilt: Set<string>, notRun: Set<string>,
 *   canaries: { key: string, pkg: string, stage: string, fences: object[], ids: Set<string>, count: number }[],
 *   unknown: string[] }}  `kept` is what the run batches as usual; `notBuilt` and
 *   `notRun` the ids each stage excludes, canaries included; `count` the samples
 *   a canary's line says were not built or run: all of a "*" canary's, and a list
 *   canary's package's others; `unknown` the listed ids no sample has
 */
export function applyExclusions(fences, rules = {}) {
  const travels = (f) => f.flags.has(HIDDEN_MARKER) || f.isResource;
  const visible = fences.filter((f) => !travels(f));
  const unitOf = (f) => `${f.project}\u0000${unitKey(f)}`;
  const unitFences = new Map();
  for (const f of visible) {
    if (!unitFences.has(unitOf(f))) unitFences.set(unitOf(f), []);
    unitFences.get(unitOf(f)).push(f);
  }
  const hits = (f, stage) => {
    const rule = rules[exclusionPackage(f)]?.[stage];
    return rule === "*" || (Array.isArray(rule) && rule.includes(f.id));
  };

  // The units each stage excludes: build first, and compiler-run only for a unit
  // with something to run that build has not taken already.
  const buildUnits = new Set(visible.filter((f) => hits(f, "build")).map(unitOf));
  const runUnits = new Set(
    visible
      .filter((f) => hits(f, "compiler-run") && !buildUnits.has(unitOf(f)))
      .map(unitOf)
      .filter((u) => unitFences.get(u).some(isRunFence)),
  );
  const notBuilt = new Set(visible.filter((f) => buildUnits.has(unitOf(f))).map((f) => f.id));
  const notRun = new Set(visible.filter((f) => runUnits.has(unitOf(f))).map((f) => f.id));

  const canaries = [];
  const canaryUnits = new Set();
  for (const [stage, units] of [
    ["build", buildUnits],
    ["compiler-run", runUnits],
  ]) {
    const byPackage = new Map();
    for (const u of units) {
      const pkg = exclusionPackage(unitFences.get(u)[0]);
      if (!byPackage.has(pkg)) byPackage.set(pkg, []);
      byPackage.get(pkg).push(u);
    }
    for (const [pkg, list] of byPackage) {
      const rule = rules[pkg][stage];
      const counted = (u) => unitFences.get(u).filter((f) => stage === "build" || isRunFence(f)).length;
      let chosen = list;
      let count = list.reduce((n, u) => n + counted(u), 0);
      if (Array.isArray(rule)) {
        const inUnit = (id) => list.find((u) => unitFences.get(u).some((f) => f.id === id));
        const first = inUnit(rule.find(inUnit));
        chosen = [first];
        count -= counted(first);
      }
      const own = chosen.flatMap((u) => unitFences.get(u));
      const pages = new Set(own.map((f) => `${f.project}\u0000${f.rel}`));
      const context = fences.filter((f) => travels(f) && pages.has(`${f.project}\u0000${f.rel}`));
      const all = [...own, ...context];
      canaries.push({
        key: `${pkg}\u0000${stage}`,
        pkg,
        stage,
        fences: all,
        ids: new Set(own.map((f) => f.id)),
        count,
      });
      for (const u of chosen) canaryUnits.add(u);
    }
  }

  const kept = fences
    .filter((f) => travels(f) || (!notBuilt.has(f.id) && !canaryUnits.has(unitOf(f))))
    .map((f) => (notRun.has(f.id) ? unrun(f) : f));
  const known = new Set(visible.map((f) => f.id));
  const unknown = Object.values(rules)
    .flatMap((stages) => Object.values(stages))
    .filter(Array.isArray)
    .flat()
    .filter((id) => !known.has(id));
  return { kept, notBuilt, notRun, canaries, unknown };
}

/**
 * The stage a failed build's failure line belongs to (test/harness.md). An LLVM
 * refusal (LLVM_REFUSAL) is `build` wherever it is printed, before `[BUILD]
 * Executing '...'` or after it, linked exe or not: BETA 1010 writes tbRegExp's
 * `LLVM compilation error in 'StaticRegex.AppendStr'` and GdiPlus's `[LLVM]
 * codegen error occurred when compiling 'Bitmap.New'` after Executing, when the
 * compiler compiles the [RunAfterBuild] Sub's code for its own run. The compiler
 * restarting is `compiler-run` anywhere. Any other line is `compiler-run` when
 * the console holds it after Executing, and `build` before.
 *
 * @param {string} line  the failure line
 * @param {string[]} [log]  the console's lines, in order
 */
export function failureStage(line, log = []) {
  if (LLVM_REFUSAL.test(line ?? "")) return "build";
  if (/Restarting the compiler/.test(line ?? "")) return "compiler-run";
  const started = log.findIndex((l) => /^\[BUILD\] Executing '/.test(l));
  return started >= 0 && log.indexOf(line, started) > started ? "compiler-run" : "build";
}

/**
 * The stage a canary's batch failed at, from its one build: compile errors and
 * a crash are `build`, a failed build is where its line is (failureStage, so an
 * LLVM refusal is `build`), and a run that did not finish (it never began,
 * stopped, or a sample did not return) is `compiler-run`. A compile that met its
 * limit (3) is `limit`: the batch was not judged. Null when it got through.
 *
 * @param {{ code: number, message?: string, log?: string[], run?: { done: boolean } | null }} r
 *   compileProject's code, message and build log, and the parsed run of a run batch
 * @returns {"build" | "compiler-run" | "limit" | null}
 * @throws {Error}  for a code that is the harness's (2)
 */
export function canaryBatchStage({ code, message, log = [], run = null }) {
  if (code === 1 || code === 4) return "build";
  if (code === 5) return failureStage(message, log);
  if (code === 3) return "limit";
  if (code === 0) return run && !run.done ? "compiler-run" : null;
  throw new Error(message || `the build exited ${code}`);
}

/**
 * What a canary's batches say: the summary line of one that failed at its stage
 * as expected, or the finding of one that got through it or failed at `build`
 * before its run.
 *
 * @param {{ pkg: string, stage: string, count: number }} canary
 * @param {("build" | "compiler-run" | null)[]} failedAt  each batch's
 * @returns {{ finding: boolean, text: string }}
 */
export function canaryVerdict({ pkg, stage, count }, failedAt) {
  if (failedAt.includes("limit")) {
    return { finding: true, text: `${pkg}: a canary batch met its limit (test/harness.json), so it was not judged` };
  }
  if (stage !== "build" && failedAt.includes("build")) {
    return { finding: true, text: `${pkg}: canary failed at build, before ${stage}: re-probe its exclusions` };
  }
  if (failedAt.includes(stage)) {
    return {
      finding: false,
      text: `${pkg}: canary failed at ${stage} as expected, ${count} samples not ${stage === "build" ? "built" : "run"}`,
    };
  }
  return { finding: true, text: `${pkg}: canary passed ${stage}: re-probe its exclusions` };
}

// -------------------------------------------------------------------- canaries
//
// waitForCompile reads the IDE's own window: the status bar's counters and the
// Problems panel for the project it has open, once the tB Services indicator
// reads OPERATIONAL and either the page's traffic shows the compile has ended
// and the sample agrees with it, or the sample has been the same for five
// seconds. That is the IDE's live analysis, not a build, and an IDE under load
// can sit OPERATIONAL with an empty panel before it has published anything. A
// batch read then reports every sample clean -- and with no reason to doubt
// it, since a project with no errors looks exactly the same.
//
// So every batch carries a file whose diagnostic is KNOWN, and a batch that
// does not report it is not believed. The same idea as sweep_attributes.mjs's
// canaries, whose first run met the fault: a batch of two probes read with no
// diagnostics at all.
//
// The canary is a #Warning directive, TB0005, on a module that enforces it.
// On BETA 1010 it is reported beside samples with an unterminated
// Sub, an If with no End If, a stray End Sub and garbage, a class that inherits
// itself, and ten undefined names; under Option Explicit off; in a project that
// ignores TB0005 or makes it an error, where [EnforceWarnings(TB0005)] keeps it
// a warning; and beside a module that ignores TB0005 for itself. A warning
// rather than an error, because an error in every batch left no batch clean:
// tbbuild could never exit 0. The first canaries were errors, and one of them,
// an undefined symbol, is only a warning (TB0002) under Option Explicit off,
// which stopped a run on a sample that compiles. A batch that crashes the
// compiler yields no rows at all, canary included, and is never asked: runBatch
// sends a crash to isolateCrash before it reads the canary.
export const CANARIES = [
  {
    file: "tbxCanary.twin",
    code: "TB0005",
    text: '[EnforceWarnings(TB0005)]\nPublic Module tbxCanary\n#Warning "check_examples canary"\nEnd Module\n',
  },
];
export const CANARY_FILES = new Map(CANARIES.map((c) => [c.file.toLowerCase(), c]));

/**
 * What a batch's canaries did not report, or null if each drew its diagnostic.
 * There is one canary today; the list is kept so another can be added.
 *
 * @param {Map<string, string[]>} drawn  lower-cased canary file name -> the messages of its rows
 */
export function canaryProblem(drawn) {
  const missing = CANARIES.filter(
    (c) => !(drawn.get(c.file.toLowerCase()) ?? []).some((m) => m.startsWith(c.code)),
  ).map((c) => {
    const got = drawn.get(c.file.toLowerCase()) ?? [];
    return `${c.file} drew ${got.length ? got.join("; ") : "nothing"}, and should draw ${c.code}`;
  });
  return missing.length ? missing.join("; ") : null;
}

/**
 * The samples of a staged batch that the compiler died parsing, as fence ids.
 *
 * `files` is compileProject's `crashFiles`, the base names of the files the
 * compiler was parsing when it went down. For a sample that is its generated
 * module's: `tbx_df66b6fa33.twin` for a batch of nine holding the crash
 * fixture. A file that is no sample of the batch -- the template's own
 * source -- names nothing, and neither does a crash that named no file.
 */
export function crashedIn(files, map) {
  const ids = new Set();
  for (const file of files) {
    const entry = map.get(file.trim().split(/[\\/]/).pop());
    if (entry) ids.add(entry.fence.id);
  }
  return ids;
}

/**
 * A batch's units, and the page context that travels with them.
 *
 * Isolation cuts a batch by unit, never through one. The unit is what
 * `makeBatches` made it: a `projname` group is one program, and a page's
 * `hidden` context travels with every sample from that page. Cutting the fence
 * array instead would take a group's definitions away from its tests and then
 * report the tests -- an isolation run that manufactures the failure it claims
 * to have found. The hidden fences sit at the END of `batch.fences`, so a plain
 * slice loses them for one part outright.
 */
function unitsOf(batch) {
  // Hidden fences and resource files are page context: they follow the samples
  // rather than being split between them.
  const travels = (f) => f.flags.has(HIDDEN_MARKER) || f.isResource;
  const units = new Map();
  for (const f of batch.fences) {
    if (travels(f)) continue;
    const key = unitKey(f);
    if (!units.has(key)) units.set(key, []);
    units.get(key).push(f);
  }
  return { list: [...units.values()], hidden: batch.fences.filter(travels) };
}

/** A batch of some of another's units, with the page context those units need. */
function batchOf(batch, units, hidden) {
  const fences = units.flat();
  const pages = new Set(fences.map((f) => f.rel));
  return { ...batch, fences: [...fences, ...hidden.filter((h) => pages.has(h.rel))], pages };
}

/**
 * Halve a batch WITHOUT cutting through anything that has to stay together.
 *
 * Returns null when there is one unit left, which is the leaf: the smallest
 * thing that can be blamed.
 */
function splitBatch(batch) {
  const { list, hidden } = unitsOf(batch);
  if (list.length < 2) return null;
  const half = Math.ceil(list.length / 2);
  return [list.slice(0, half), list.slice(half)].map((part) => batchOf(batch, part, hidden));
}

/**
 * Take the units holding these samples out of a batch: [those units, the rest].
 *
 * Null when that divides nothing -- no sample of the batch named, or every unit
 * named -- which is what keeps a recursion on either part smaller than the
 * batch it came from. Hidden context is not a unit, so naming it takes nothing
 * out; the samples it travels with are left for halving to find.
 */
function takeOut(batch, ids) {
  const { list, hidden } = unitsOf(batch);
  const named = list.filter((u) => u.some((f) => ids.has(f.id)));
  if (!named.length || named.length === list.length) return null;
  return [
    batchOf(batch, named, hidden),
    batchOf(
      batch,
      list.filter((u) => !named.includes(u)),
      hidden,
    ),
  ];
}

/** The visible samples of a leaf batch, and how to describe it in a finding. */
function leafOf(batch) {
  const visible = batch.fences.filter((f) => !f.flags.has(HIDDEN_MARKER) && !f.isResource);
  const rest =
    visible.length > 1
      ? ` -- one of the ${visible.length} samples in group \`${batch.group ?? "?"}\`, ` +
        "which is compiled as one program and cannot be split further"
      : "";
  return { rep: visible[0] ?? batch.fences[0], ids: visible.map((f) => f.id), rest };
}

// The stage index is in every diagnostic's path, so two builds of one template
// produce rows that differ by a number. Compared without this, a template's own
// fault is never recognised as its own and every batch bisects to the bottom.
const sameRow = (row) => row.replace(/[/\\]DocSamples\d+[/\\]/, "/");

/**
 * Does this template emit that diagnostic with NO samples in it?
 *
 * One build per template, memoised and shared across lanes, asked before any
 * splitting. Without it the two cases are indistinguishable at the leaf: a
 * sample that provoked a diagnostic inside a package source, and a template that
 * emits it unprompted. Guessing the first would bisect every batch to a single
 * sample -- hundreds of IDE starts -- and then blame an arbitrary one.
 */
const templateOwnRows = new Map();

/**
 * The template built with no samples met its limit twice, so what it draws on
 * its own is not known. runBatch reports the batch that asked as not judged.
 */
class TemplateTimeout extends Error {
  constructor(project, detail) {
    super(
      `the \`${project}\` template, built with no samples to tell its own rows from a batch's, met its limit twice`,
    );
    this.detail = `${this.message}: ${detail}`;
  }
}

function ownRowsOf(project, lane) {
  if (!templateOwnRows.has(project)) {
    templateOwnRows.set(
      project,
      (async () => {
        // A read with no rows and no canary is read once more, and never believed:
        // it would leave every row of the template counted as a sample's, for the
        // rest of the run. A read with rows of its own was not silent, and needs
        // no canary, as in runBatch. A build that met its limit read nothing at
        // all, and is built once more too; met twice, it is forgotten, so that
        // a later batch asks again, and never taken for a clean template.
        const silent = (r) => !r.crashed && r.canaryProblem && !(r.unattributed ?? []).length;
        let result = await lane.build({ project, fences: [] });
        if (result.timedOut || silent(result)) result = await lane.build({ project, fences: [] });
        if (result.timedOut) {
          templateOwnRows.delete(project);
          throw new TemplateTimeout(project, result.detail);
        }
        if (silent(result)) {
          throw new Error(
            `the canary did not report in the \`${project}\` template built with no samples, ` +
              `twice (${result.canaryProblem}): the IDE is reporting before its diagnostics are ready`,
          );
        }
        const rows = result.crashed
          ? [
              result.buildFailed
                ? `the ${project} template fails the build with no samples in it`
                : `the ${project} template crashes the compiler with no samples in it`,
            ]
          : [...(result.unattributed ?? []), ...(result.unreadable ?? [])];
        if (rows.length) {
          lane.note(
            `  note: template \`${project}\` does not build clean on its own; ` +
              `${rows.length} row(s) are its own, not any sample's`,
          );
        }
        return new Set(rows.map(sameRow));
      })(),
    );
  }
  return templateOwnRows.get(project);
}

/**
 * Whether a build's read shows the IDE was not silent: an ERROR against one of
 * the batch's samples, or one outside every sample that the template does not
 * draw by itself. The template's own rows do not count, since a template that
 * always draws one would otherwise turn the canary off for every batch of it.
 */
async function heard(result, project, lane) {
  for (const rows of result.perFence.values()) {
    if (rows.some((d) => d.severity === "ERROR")) return true;
  }
  if (!(result.unattributed ?? []).length) return false;
  const own = await ownRowsOf(project, lane);
  return result.unattributed.some((r) => !own.has(sameRow(r)));
}

// A function, not a shared object: spreading one would hand every caller the
// same arrays, and a recursion that pushes into them is a bug waiting.
const blank = () => ({
  perFence: new Map(),
  templateFaults: [],
  crashed: [],
  blamed: [],
  blamedRows: new Map(),
});

/** Several parts' results, as one batch's. */
function merge(subs) {
  const merged = blank();
  for (const sub of subs) {
    for (const [k, v] of sub.perFence ?? []) merged.perFence.set(k, v);
    for (const [k, v] of sub.blamedRows ?? []) merged.blamedRows.set(k, v);
    merged.templateFaults.push(...(sub.templateFaults ?? []));
    merged.crashed.push(...(sub.crashed ?? []));
    merged.blamed.push(...(sub.blamed ?? []));
  }
  return merged;
}

/** Build both halves of a batch; null when it is one unit, which cannot be halved. */
async function split(batch, lane, why) {
  const parts = splitBatch(batch);
  if (!parts) return null;
  lane.note(`  ${why} in ${batch.fences.length} sample(s) [${batch.project}]: splitting to find it`);
  const subs = [];
  for (const part of parts) subs.push(await runBatch(part, lane));
  return merge(subs);
}

/**
 * Find what took the compiler down in a batch, and build everything else.
 *
 * Start where tbbuild says the compiler died: the sample it was parsing is
 * built on its own and the rest without it, two builds where halving pays two
 * for every level. With no sample of the batch named, halve. Either way a
 * crash can need several samples at once, and then no part crashes by itself
 * -- the named sample and the rest both build, or both halves do. Counting
 * every sample of the batch as compiling would be wrong there; `together` finds
 * the samples the crash needs instead.
 *
 * The result is marked `fromCrash`, because a part that crashed may come back
 * with nothing in `crashed` -- its crash needed several samples too -- and
 * whether a part crashed is what decides the next step.
 */
async function isolateCrash(batch, named, lane, failed = false, detail = "") {
  const where = `${failed ? "a failed build" : "a compiler crash"} in ${batch.fences.length} sample(s) [${batch.project}]`;
  let parts = takeOut(batch, named);
  if (parts) lane.note(`  ${where}: building the sample it died parsing on its own`);
  else if ((parts = splitBatch(batch))) lane.note(`  ${where}: splitting to find it`);
  else {
    const { rep, ids, rest } = leafOf(batch);
    if (failed) {
      lane.finding(
        rep,
        "fails the build" + rest,
        `${buildName(lane)} fails on this sample${detail ? ` (${detail})` : ""}; record it in BUGS-TO-REPORT.md if it is the compiler's fault`,
      );
    } else {
      lane.finding(
        rep,
        "crashes the twinBASIC compiler" + rest,
        "the compiler dies parsing this sample; record it in BUGS-TO-REPORT.md",
      );
    }
    // Named back to the caller, because a crashed sample produced no
    // diagnostics and would otherwise be counted as one that compiled -- the
    // same false-clean shape tbbuild's own crash check exists to close.
    return { ...blank(), crashed: ids, fromCrash: true };
  }
  const subs = [];
  for (const part of parts) subs.push(await runBatch(part, lane));
  if (subs.some((s) => s.fromCrash)) return { ...merge(subs), fromCrash: true };
  lane.note(
    `  neither part ${failed ? "fails the build" : "crashes"} on its own: looking for the samples it needs together`,
  );
  return { ...merge([...subs, await together(batch, ...parts, lane, failed)]), fromCrash: true };
}

/**
 * Build a batch, and build it once more if the build failed after a clean
 * compile.
 *
 * A build can fail once and pass when repeated: one met its limit (test/harness.json's
 * `build`) reporting nothing, once in a full --llvm run. A failure is believed only if the same
 * batch fails twice running, and so is each part the halving that follows builds.
 */
async function buildTwiceOnFailure(batch, lane) {
  const first = await lane.build(batch);
  if (!first.crashed || !first.buildFailed) return first;
  lane.note(
    `  a failed build in ${batch.fences.length} sample(s) [${batch.project}] (${first.detail}): building it again`,
  );
  return lane.build(batch);
}

/**
 * What the lane's build is called in a finding: LLVM is the point of an --llvm
 * run, and the plain build is its control.
 */
const buildName = (lane) => (lane.llvm ? "the LLVM build" : "the build");

/**
 * The samples a crash needs when it needs several: `a` and `b` each built
 * clean, and together they crash.
 *
 * `partners` finds the smallest part of a pool that still crashes with what is
 * held fixed. Whichever half of the pool crashes with it holds what the crash
 * needs; when neither does, each half holds some of it, and each is searched
 * with the other held. That assumes a crash follows from what a build holds --
 * more samples never prevent one -- and the last build checks it: a set that
 * does not crash as found is reported whole instead.
 *
 * Every member built clean in `a` or `b`, so each has its own result. They are
 * blamed rather than passed, because together they take the compiler down.
 */
async function together(batch, a, b, lane, failed = false) {
  const { hidden } = unitsOf(batch);
  const crashes = async (units) => !!(await lane.build(batchOf(batch, units, hidden))).crashed;
  const partners = async (fixed, pool) => {
    if (pool.length === 1) return pool;
    const half = Math.ceil(pool.length / 2);
    const [x, y] = [pool.slice(0, half), pool.slice(half)];
    if (await crashes([...fixed, ...x])) return partners(fixed, x);
    if (await crashes([...fixed, ...y])) return partners(fixed, y);
    const inX = await partners([...fixed, ...y], x);
    return [...inX, ...(await partners([...fixed, ...inX], y))];
  };
  const inA = unitsOf(a).list,
    inB = unitsOf(b).list;
  const needB = await partners(inA, inB);
  const needA = await partners(needB, inA);
  const found = await crashes([...needA, ...needB]);
  const members = (found ? [...needA, ...needB] : [...inA, ...inB])
    .flat()
    .filter((f) => !f.flags.has(HIDDEN_MARKER) && !f.isResource);
  const [rep, ...others] = members;
  const theOthers = `the others: ${others.map((f) => `${f.rel}:${f.line}`).join(", ")}`;
  if (failed) {
    lane.finding(
      rep,
      `fails the build when built with ${others.length} other ` +
        `sample(s), though none of the ${members.length} does on its own`,
      theOthers +
        (found ? "" : "; no smaller set that fails was found") +
        `; ${buildName(lane)} fails on them together -- record it in BUGS-TO-REPORT.md if it is the compiler's fault`,
    );
  } else {
    lane.finding(
      rep,
      `crashes the twinBASIC compiler when built with ${others.length} other ` +
        `sample(s), though none of the ${members.length} does on its own`,
      theOthers + (found ? "" : "; no smaller set that crashes was found") + " -- record it in BUGS-TO-REPORT.md",
    );
  }
  return { ...blank(), blamed: members.map((f) => f.id) };
}

/**
 * A batch whose compile met its limit, or that the IDE never reported open: the
 * IDE said nothing about any sample in it, and splitting would not help, since
 * what is slow is the template's load (WinReg's batches take as long with no
 * samples in them). One finding, against its first sample, says so, and the
 * samples come back as crashed ones do, so that none is counted as compiling.
 * The run goes on (test/harness.md, the limits).
 */
function notJudged(batch, lane, detail) {
  const { rep, ids } = leafOf(batch);
  lane.finding(
    rep,
    `was not judged: its batch of ${ids.length} sample(s) [${batch.project}] did not finish compiling within its limit`,
    detail,
  );
  return { ...blank(), crashed: ids };
}

/**
 * Build a batch, isolating a crash or an unattributable diagnostic.
 *
 * A crash goes to `isolateCrash`; an unattributable diagnostic is attributed by
 * halving until one unit is left. A crash is a compiler bug as well as a
 * finding, and BUGS-TO-REPORT.md is where one goes. An unattributable
 * diagnostic is the subtler of the two: the sample that caused it may have no
 * diagnostic of its own at all -- a generic instantiated with a type the
 * project does not have reports inside the PACKAGE's source, against the
 * generic's own type parameter -- so without this the sample is counted as
 * compiling while the run fails with a row naming no page.
 */
export async function runBatch(batch, lane) {
  try {
    return await judgeBatch(batch, lane);
  } catch (e) {
    if (e instanceof TemplateTimeout) return notJudged(batch, lane, e.detail);
    throw e;
  }
}

async function judgeBatch(batch, lane) {
  let result = await buildTwiceOnFailure(batch, lane);
  if (result.timedOut) return notJudged(batch, lane, result.detail);
  if (result.crashed) return isolateCrash(batch, result.named, lane, !!result.buildFailed, result.detail);

  // The canary is needed only by a read that holds no error: that is the read
  // an IDE that published nothing returns, and it looks exactly like a clean
  // batch. A read with errors in it shows the IDE was not silent, and the canary
  // adds nothing there -- it never proved that EVERY file was reported, only that
  // something was (see CANARIES).
  if (result.canaryProblem && !(await heard(result, batch.project, lane))) {
    // The same build once more first: an IDE that read its diagnostics early
    // has said nothing about the batch, and a second read is the cheap answer.
    lane.note(
      `  the canary did not report in ${batch.fences.length} sample(s) [${batch.project}] ` +
        `(${result.canaryProblem}), and nothing else did: building it again`,
    );
    result = await buildTwiceOnFailure(batch, lane);
    if (result.timedOut) return notJudged(batch, lane, result.detail);
    if (result.crashed) return isolateCrash(batch, result.named, lane, !!result.buildFailed, result.detail);
    if (result.canaryProblem && !(await heard(result, batch.project, lane))) {
      // Twice silent: either the IDE keeps reading early under this load, or a
      // sample in the batch hides the diagnostics of the rest. Halving finds
      // which, down to parts that report the canary or errors of their own.
      const deeper = await split(batch, lane, "a canary that did not report");
      if (deeper) return deeper;
      // One unit, built twice, and silent both times. Its clean may be a false
      // one, and nothing here can tell, so the run stops rather than pass it --
      // or blame it for errors nobody saw.
      const { rep } = leafOf(batch);
      throw new Error(
        `the canary did not report beside ${rep.rel}:${rep.line} even when it was built ` +
          `twice on its own (${result.canaryProblem}), and nothing else did either: either the IDE ` +
          "reported before its diagnostics were ready, or that sample hides the diagnostics of every other file",
      );
    }
  }
  // Beside errors a missing canary is not acted on. It has never been seen --
  // the canary was reported beside every kind of broken sample measured -- and
  // would be the first sign of a read that holds some files and not others, so
  // it is said.
  if (result.canaryProblem) {
    lane.note(
      `  note: the canary did not report in ${batch.fences.length} sample(s) [${batch.project}] ` +
        `(${result.canaryProblem}), though errors did; the errors are taken as found`,
    );
  }

  const unreadable = result.unreadable ?? [];
  const rows = [...new Set((result.unattributed ?? []).map(sameRow))];
  if (!rows.length) {
    return { perFence: result.perFence, templateFaults: unreadable, crashed: [], blamed: [] };
  }

  const own = await ownRowsOf(batch.project, lane);
  const mine = rows.filter((r) => !own.has(r));
  if (!mine.length) {
    // Every row is the template's own. Reported as a template fault, which is
    // what it is, and no sample is blamed for it.
    return { perFence: result.perFence, templateFaults: [...rows, ...unreadable], crashed: [], blamed: [] };
  }

  const deeper = await split(batch, lane, "a diagnostic outside every sample");
  if (deeper) return { ...deeper, templateFaults: [...deeper.templateFaults, ...unreadable] };

  // Blamed, not passed: the whole point is that such a sample can produce no
  // diagnostic of its own, so counting it as compiling is the false clean. The
  // rows go back to `main` rather than straight into a finding, so a sample with
  // errors of its own as well reads as one finding instead of two.
  const { rep, ids, rest } = leafOf(batch);
  return {
    perFence: result.perFence,
    templateFaults: unreadable,
    crashed: [],
    blamed: ids,
    blamedRows: new Map([[rep.id, { rows: mine, rest }]]),
  };
}

/**
 * The bucket a page counts towards in a census or a survey report.
 *
 * A package is the unit the work is actually organised by, and it sits one level
 * deeper than `Reference/` -- `Reference/Default/VB`, `Reference/Built-In/CEF`.
 * Bucketing by the first two segments instead would put all thirteen packages in
 * one row called `Reference/Built-In` and hide exactly what the report is for.
 * A page directly under a section is its own bucket, because `Attributes.md`
 * carrying twelve is a fact about that page rather than about `Reference/`.
 */
export function sectionOf(rel) {
  const parts = rel.split(/[\\/]/);
  if (parts[0] === "Reference" && ["Default", "Built-In", "Contributed"].includes(parts[1])) {
    return parts.slice(0, 3).join("/");
  }
  if (parts[0] === "Reference") return parts.slice(0, 2).join("/");
  return parts.slice(0, 2).join("/");
}

/**
 * A diagnostic's KIND: its code, with the identifiers taken out.
 *
 * `TB5079 Unrecognized symbol 'WebView'` and `... 'Host'` are one kind and 162
 * of them are one answer; left un-generalised they are 130 rows of one. The
 * identifier is not lost -- it is what the unresolved-name tally counts.
 */
export function diagKind(message) {
  const flat = String(message ?? "")
    .replace(/'[^']*'/g, "'...'")
    .trim();
  return flat.length > 72 ? flat.slice(0, 69) + "..." : flat;
}

/** The name a diagnostic says it could not resolve, or null. */
export function unresolvedName(message) {
  const m = /Unrecognized (?:datatype symbol|symbol|member|token)\s+'([^']+)'/.exec(String(message ?? ""));
  return m ? m[1] : null;
}

// --------------------------------------------------------------------- probes
//
// The probes ride along inside the normal run rather than behind a flag nobody
// remembers. A green line saying "every marked sample compiles" is otherwise
// indistinguishable from a gate that has stopped selecting any.

const CLASSIFIER_PROBES = [
  ["a whole Class", "Class Foo\n    Public Sub Bar()\n    End Sub\nEnd Class\n", "file"],
  ["a whole procedure", "Private Sub Foo()\n    Debug.Print 1\nEnd Sub\n", "module"],
  ["a Declare", 'Public Declare PtrSafe Function Beep Lib "kernel32" (ByVal a As Long) As Long\n', "module"],
  ["loose statements", "Dim x As Long\nx = 1\nDebug.Print x\n", "sub"],
  ["declarations only", "Dim MyString As String\n", "sub"],
  // An Interface body holds PROTOTYPES: a Sub line in one has no End Sub, and a
  // classifier that pushes it as a block reads the whole fence as unbalanced.
  // Seven fences in this corpus are that shape.
  ["an Interface of prototypes", "Interface IFoo\n    Sub Bar()\n    Function Baz() As Long\nEnd Interface\n", "file"],
  // Four UDTs in the shipped packages declare a field called `Type As Long`.
  ["a Type whose field is called Type", "Public Type Rec\n    Type As Long\nEnd Type\n", "module"],
  ["a single-line procedure", "Sub Foo(): End Sub\n", "module"],
  ["an elision", "Dim x As Long\n...\nDebug.Print x\n", null],
  // Microsoft's spaced form, which the VBA-derived pages inherited.
  ["a spaced elision", "ReDim X(10)\n. . .\nReDim Preserve X(15)\n", null],
  // ...but a With-block member line is dots and code, not dots alone.
  ["a With member line", 'With Label1\n    .Caption = "hi"\nEnd With\n', "sub"],
  ["an unclosed If", "If x Then\n    Debug.Print 1\n", null],
  ["an End with no opener", "    Debug.Print 1\nEnd Sub\n", null],
  ["a continuation line", "Dim a As Long, _\n    b As Long\n", "sub"],
  ["an apostrophe inside a string", "Debug.Print \"it's here ' not a comment\"\n", "sub"],
  // A block comment can span lines, and what follows it closes the line.
  ["a block comment over two lines", "/* Greets\n   the user */ Public Sub Greet()\nEnd Sub\n", "module"],
  ["a byte-order mark", "\u{FEFF}Class Foo\nEnd Class\n", "file"],
  ["only comments and blank lines", "\n' nothing here\n\n", null],
  // The Class row. `Me` is the whole signal, so the three ways it can be a
  // false positive are probes: this corpus prints the word, and a member may
  // be called Me. Getting one of these wrong wraps an ordinary Module sample
  // in a Class, which fails with a diagnostic about the wrapper -- a report
  // pointing at code that is correct.
  ["a procedure using Me", 'Private Sub Form_Load()\n    Me.Caption = "x"\nEnd Sub\n', "class"],
  ["loose statements using Me", 'Me.Print "hello"\n', "method"],
  ["Me inside a string literal", 'Debug.Print "Use Me instead"\n', "sub"],
  ["Me as somebody's member", "Debug.Print foo.Me\n", "sub"],
  ["Me inside a comment", "Dim x As Long    ' Me is fine here\n", "sub"],
  ["Meridian is not Me", "Dim Meridian As Long\nMeridian = 1\n", "sub"],
  // WithEvents is the other Class signal. A standard module may not declare
  // one, so a fence that does is code-behind even with no `Me` in it -- which
  // is the whole WinNamedPipesLib reference, where the field IS the subject.
  ["a WithEvents field", "Private WithEvents srv As Foo\nPrivate Sub srv_Ping()\nEnd Sub\n", "class"],
  // Neither of these is legal in a standard module either.
  ["a top-level Implements", "Implements IFoo\nPrivate Sub IFoo_Bar()\nEnd Sub\n", "class"],
  ["a top-level Inherits", "Inherits Form\nPrivate Sub Form_Load()\nEnd Sub\n", "class"],
  // An access modifier is a container-scope declaration, never a statement.
  // Reference/Core/Public.md's own samples were wrapped in a Sub, where
  // `Public` is a syntax error -- on the page documenting the keyword.
  ["a Public field", "Public NumberOfEmployees As Integer\n", "module"],
  ["a Private field", "Private X As New Collection\n", "module"],
  ["a Private Const", "Private Const Answer As Long = 42\n", "module"],
  // ...but Static IS legal in a procedure, so it stays a statement.
  ["a Static local", "Static Accumulate As Long\nAccumulate = 1\n", "sub"],
  // A Deftype is module-level only, and asked directly the compiler accepts it
  // there -- so the wrong container was the whole of `Unrecognized symbol
  // 'DefInt'` on the page that documents it.
  ["a Deftype", "DefInt A-Z\nDim TaxRate As Double\n", "module"],
  ["Default is a modifier, not a Deftype", "Default Property Get Item() As Long\nEnd Property\n", "module"],
  // ...but only at container scope. Inside a Class the fence brings its own.
  ["WithEvents inside a whole Class", "Class C\n    Private WithEvents srv As Foo\nEnd Class\n", "file"],
];

const INFO_PROBES = [
  ["bare language", "tb", (p) => !p.flags.size && !p.bad.length],
  ["the marker", `tb ${MARKER}`, (p) => p.flags.has(MARKER) && !p.bad.length],
  [`${RUN_MARKER} implies ${MARKER}`, `tb ${RUN_MARKER}`, (p) => p.flags.has(MARKER) && p.flags.has(RUN_MARKER)],
  ["a key", `tb ${MARKER} slot=module`, (p) => p.keys.get("slot") === "module"],
  ["a group name", `tb ${MARKER} projname=padleft`, (p) => p.keys.get("projname") === "padleft"],
  ["a typo is refused", "tb check_bild", (p) => p.bad.length === 1 && !p.flags.has(MARKER)],
  ["an inert reason", `tb inert=skeleton`, (p) => p.keys.get("inert") === "skeleton" && !p.bad.length],
  ["an unknown inert reason is refused", `tb inert=because`, (p) => p.bad.length === 1 && !p.keys.has("inert")],
  ["a bare inert is refused", "tb inert", (p) => p.bad.length === 1],
  ["an unknown key is refused", `tb ${MARKER} mode=x`, (p) => p.bad.length === 1],
  ["a bad slot is refused", `tb ${MARKER} slot=banana`, (p) => p.bad.length === 1],
  ["a base class", `tb ${MARKER} inherits=Form`, (p) => p.keys.get("inherits") === "Form"],
  [
    `${HIDDEN_MARKER} implies ${MARKER}`,
    `tb ${HIDDEN_MARKER}`,
    (p) => p.flags.has(MARKER) && p.flags.has(HIDDEN_MARKER),
  ],
  ["another language is untouched", "js", (p) => p.lang === "js"],
  [
    `${PROBE_MARKER} implies ${MARKER}, and is not run unless it says so`,
    `tb ${PROBE_MARKER} id=p`,
    (p) => p.flags.has(MARKER) && p.flags.has(PROBE_MARKER) && !p.flags.has(RUN_MARKER) && !p.bad.length,
  ],
  [
    "two architectures",
    `tb ${RUN_MARKER} arch=win32,win64`,
    (p) => p.keys.get("arch") === "win32,win64" && !p.bad.length,
  ],
  ["an unknown architecture is refused", `tb ${RUN_MARKER} arch=win65`, (p) => p.bad.length === 1],
  ["an architecture named twice is refused", `tb ${RUN_MARKER} arch=win64,win64`, (p) => p.bad.length === 1],
];

/**
 * The sweep at the start of a run (tb-registry.mjs, sweepRunFolders), on a
 * folder of its own: an ended run's folder goes, a kept one, a live run's and
 * one not named for a process stay. Returns the failures.
 */
function sweepProbes() {
  const root = mkdtempSync(path.join(tmpdir(), "tbx-sweep-probe-"));
  try {
    for (const name of ["11", "12", "13", "notes"]) {
      mkdirSync(path.join(root, name));
      writeFileSync(path.join(root, name, "x.twin"), "");
    }
    keepRunFolder(path.join(root, "12"));
    const removed = sweepRunFolders(root, { isAlive: (pid) => pid === 13 });
    const left = readdirSync(root).sort();
    return `${removed} / ${left}` === "11 / 12,13,notes"
      ? []
      : [`sweep: removed ${removed}, left ${left} (wanted 11 removed; 12 kept, 13 alive, notes not a run)`];
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/**
 * A lane's IDE session (tb-session.mjs) through a page that is a plain object:
 * the switch, each way the IDE is given up for a new one, and what is reset in
 * the page before a switch. Each case is a list of what the driver was asked
 * to do; returns the failures.
 */
async function sessionProbes() {
  const failures = [];
  const run = async (name, steps, want, setup = {}) => {
    const log = [];
    const page = { p: null, target: "win32", trace: false, dirty: false, alive: true, dead: false, asks: 1, ...setup };
    let pid = 100;
    const driver = {
      launch: async ({ project }) => {
        log.push(`launch ${project}`);
        Object.assign(page, { p: project, alive: true, dead: false });
        return { pid: ++pid, port: 1 };
      },
      attach: async () => (page.noPort ? null : { dialogs: [], close: () => {} }),
      shutdown: async (h) => log.push(`end ${h.pid}`),
      alive: () => page.alive,
      state: async () => {
        if (page.dead) throw new Error("the page did not answer");
        return { p: page.p, closing: false, dirty: page.dirty, target: page.target, trace: page.trace };
      },
      switchTo: async (_c, project) => {
        if (page.dead) throw new Error("the page did not answer");
        const dirty = page.dirty;
        if (page.asks) {
          page.p = project;
          log.push(`switch ${project}`);
        }
        return { asked: page.asks, dirty };
      },
      closeProject: async () => {
        log.push("close");
        page.p = null;
      },
      resetTarget: async () => {
        log.push("win32");
        page.target = "win32";
      },
      traceOff: async () => {
        log.push("trace off");
        page.trace = false;
      },
      discard: async () => {
        log.push("discard");
        page.dirty = false;
      },
      sleep: async () => {},
    };
    const s = new IdeSession({ ide: "tb.exe", fresh: !!setup.fresh, driver });
    try {
      for (const step of steps) await step(s, page);
    } catch (e) {
      log.push(`threw ${e.message}`);
    }
    if (log.join(" | ") !== want.join(" | ")) failures.push(`session: ${name} -> ${log.join(" | ")}`);
  };
  const open = (p) => (s) => s.open(p);
  const after = (code) => (s) => s.after(code);
  const set = (fields) => (_s, page) => Object.assign(page, fields);
  // A switch: the second project opens in the first one's IDE.
  await run("a switch", [open("A"), after(0), open("B"), after(1), open("C")], ["launch A", "switch B", "switch C"]);
  // --fresh: a new IDE for every project.
  await run("--fresh", [open("A"), after(0), open("B")], ["launch A", "end 101", "launch B"], { fresh: true });
  // A harness fault or a compile that never settled gives the IDE up.
  for (const code of [2, 3]) {
    await run(`exit ${code}`, [open("A"), after(code), open("B")], ["launch A", "end 101", "launch B"]);
  }
  // A page that does not answer, an IDE that has ended, a page with no openProject().
  await run("a dead page", [open("A"), after(0), set({ dead: true }), open("B")], ["launch A", "end 101", "launch B"]);
  await run(
    "an ended IDE",
    [open("A"), after(0), set({ alive: false }), open("B")],
    ["launch A", "end 101", "launch B"],
  );
  await run(
    "no openProject()",
    [open("A"), after(0), set({ asks: 0 }), open("B")],
    ["launch A", "end 101", "launch B"],
  );
  // A new IDE that opens no debug port is the caller's exit 2.
  await run(
    "no debug port",
    [set({ noPort: true }), open("A")],
    ["launch A", "end 101", "threw the IDE never exposed a debug port"],
  );
  // A crash: the project is closed at once, Safe Mode and TRACE-MODE are undone,
  // and the next project opens by a switch in the same IDE.
  await run(
    "a crash into Safe Mode",
    [open("A"), set({ target: "nocompile", trace: true }), after(4), open("B")],
    ["launch A", "close", "win32", "trace off", "switch B"],
  );
  // Safe Mode or TRACE-MODE found at a switch, whatever the last project's exit.
  await run(
    "Safe Mode at a switch",
    [open("A"), after(0), set({ target: "nocompile" }), open("B")],
    ["launch A", "close", "win32", "switch B"],
  );
  await run(
    "TRACE-MODE at a switch",
    [open("A"), after(0), set({ trace: true }), open("B")],
    ["launch A", "trace off", "switch B"],
  );
  // A changed project's "Save now?" is answered Discard Changes.
  await run(
    "a changed project",
    [open("A"), after(0), set({ dirty: true }), open("B")],
    ["launch A", "switch B", "discard"],
  );
  return failures;
}
const SESSION_PROBES = 13;

export async function runProbes(say) {
  const failures = [];
  for (const [name, src, want] of CLASSIFIER_PROBES) {
    const got = classify(src).slot;
    if (got !== want) failures.push(`classifier: ${name} -> ${got}, want ${want}`);
  }
  for (const [name, info, ok] of INFO_PROBES) {
    if (!ok(parseInfo(info))) failures.push(`info string: ${name}`);
  }

  // The line arithmetic, which is what turns a diagnostic into a place in a
  // page. Off by one here and every report points at the wrong line, plausibly.
  //
  // Each slot wraps the sample in a different number of lines, and each
  // compensates with a different offset -- so the answer must come out the SAME
  // for all three. A fence opening at page line 10 has `Dim b` on page line 12
  // whatever is generated around it.
  const fence = { rel: "X.md", line: 10, id: "X.md#1", content: "Dim a\nDim b\nDim c\n" };
  for (const slot of SLOTS) {
    // With and without a base: `Inherits` is a generated line like any other,
    // so it shifts the arithmetic, and a base is exactly the case an author
    // reaches for when a sample is already hard to place.
    for (const base of [null, "Form"]) {
      const { text, offset } = wrapFence(fence, slot, "tbx_probe", base);
      const genLine = text.split("\n").findIndex((l) => l.trim() === "Dim b") + 1;
      const pageLine = fence.line + genLine - offset;
      if (pageLine !== 12) {
        failures.push(`line map: ${slot}${base ? " inherits " + base : ""} -> ${pageLine}, want 12`);
      }
    }
  }

  // The container a slot generates, and that a base reaches the source only
  // where a Class is generated -- `Module X / Inherits Form` is not a thing.
  for (const [slot, want] of [
    ["module", "Module"],
    ["sub", "Module"],
    ["class", "Class"],
    ["method", "Class"],
  ]) {
    const { text } = wrapFence(fence, slot, "tbx_probe", "Form");
    if (!text.includes(`${want} tbx_probe`)) failures.push(`wrapper: ${slot} is not a ${want}`);
    const inherits = text.includes("Inherits Form");
    if (inherits !== (want === "Class")) {
      failures.push(`wrapper: ${slot} ${inherits ? "emitted" : "dropped"} Inherits`);
    }
  }

  // The batcher, because a grouping that silently stops holding produces a
  // green run whose samples were compiled apart -- the same disagreement
  // between two runs that the `projname` key exists to end. A group stays
  // whole AND stays alone; an ungrouped sample never lands in it.
  const fake = (id, group, names = [], opts = {}) => ({
    id,
    rel: opts.rel ?? "X.md",
    line: 1,
    slot: names.length ? "module" : "sub",
    project: "console",
    keys: new Map(group ? [["projname", group]] : []),
    flags: new Set(opts.hidden ? [HIDDEN_MARKER, MARKER] : [MARKER]),
    inferred: { names },
  });
  const batched = makeBatches(
    [fake("a", "g"), fake("b", null), fake("c", "g"), fake("d", "g")].map((f) => ({ ...f, project: "console" })),
  );
  const groupBatch = batched.find((b) => b.fences.some((f) => f.id === "a"));
  if (!["a", "c", "d"].every((id) => groupBatch?.fences.some((f) => f.id === id))) {
    failures.push("batching: a projname group was split across projects");
  }
  if (groupBatch?.fences.some((f) => f.id === "b")) {
    failures.push("batching: an ungrouped sample joined a group's project ahead of the group");
  }
  // And a collision still separates two units that would clash.
  const clash = makeBatches([fake("p", null, ["MyClass"]), fake("q", null, ["MyClass"])]);
  if (clash.length !== 2) failures.push("batching: two samples declaring one name shared a project");

  // A hidden fence is the PAGE's context: it joins every batch holding a
  // sample from that page, and is never a unit of its own. Both halves are
  // probed, because the failure modes differ -- a hidden block that does not
  // travel leaves its page's samples failing on the very declarations it
  // exists to supply, while one that becomes its own unit is compiled alone,
  // passes, and helps nobody.
  const withHidden = makeBatches([
    fake("h1", null, ["Ctx"], { hidden: true, rel: "P.md" }),
    fake("v1", null, [], { rel: "P.md" }),
    fake("v2", null, [], { rel: "Q.md" }),
  ]);
  const hostsHidden = withHidden.filter((b) => b.fences.some((f) => f.id === "h1"));
  if (hostsHidden.length !== 1 || !hostsHidden[0].fences.some((f) => f.id === "v1")) {
    failures.push("batching: a hidden fence did not travel with its page's sample");
  }
  if (withHidden.some((b) => b.fences.length === 1 && b.fences[0].id === "h1")) {
    failures.push("batching: a hidden fence became a unit of its own");
  }
  // Two samples from ONE page must still share a batch. They both carry that
  // page's hidden context, and charging it twice made every such page split
  // into one project per sample.
  const samePage = makeBatches([
    fake("s1", null, [], { rel: "S.md" }),
    fake("s2", null, [], { rel: "S.md" }),
    fake("hs", null, ["Ctx"], { hidden: true, rel: "S.md" }),
  ]);
  if (samePage.length !== 1) {
    failures.push("batching: one page's hidden context split its own samples apart");
  }
  // Its names have to be counted, or two pages whose hidden blocks declare the
  // same type land in one project and collide.
  const hiddenClash = makeBatches([
    fake("h2", null, ["Ctx"], { hidden: true, rel: "A.md" }),
    fake("a1", null, [], { rel: "A.md" }),
    fake("h3", null, ["Ctx"], { hidden: true, rel: "B.md" }),
    fake("b1", null, [], { rel: "B.md" }),
  ]);
  if (hiddenClash.some((b) => b.fences.some((f) => f.id === "a1") && b.fences.some((f) => f.id === "b1"))) {
    failures.push("batching: two pages whose hidden context collides shared a project");
  }

  // An isolation split must not cut through a unit. Both halves of that are
  // probed because both manufacture a failure: a group cut apart loses the
  // definitions its tests need, and a page's hidden context left in the other
  // half takes away the declarations it exists to supply -- and the hidden
  // fences sit at the END of batch.fences, where a plain slice drops them.
  // A unit `alone` picks is a project of its own, marked to leave out the
  // template's Main; the rest batch as before.
  const solo = makeBatches([fake("s1"), fake("s2"), fake("s3")], { alone: (m) => m.some((f) => f.id === "s2") });
  const soloShape = solo.map((b) => `${b.fences.map((f) => f.id)}${b.noMain ? "!" : ""}`).join(" ");
  if (soloShape !== "s2! s1,s3" && soloShape !== "s1,s3 s2!") {
    failures.push(`batching: a unit alone picks -> ${soloShape}, want s2 alone and marked`);
  }
  const hook = { content: "[RunAfterBuild]\nSub Hook()\nEnd Sub\n" };
  const hooks = makeBatches([{ ...fake("h1"), ...hook }, { ...fake("h2"), ...hook }, fake("p1"), fake("p2")]);
  const hookShape = hooks
    .map((b) => `${b.fences.map((f) => f.id)}${b.noMain ? "!" : ""}`)
    .sort()
    .join(" ");
  if (hookShape !== "h1 h2 p1,p2") {
    failures.push(`batching: two samples with a [RunAfterBuild] -> ${hookShape}, want each alone, with Main`);
  }
  const soleGroup = makeBatches([fake("g1", "g"), fake("g2", "g")])[0];
  if (splitBatch(soleGroup) !== null) failures.push("split: a projname group was cut in half");
  const mixed = makeBatches([
    fake("m1", null, [], { rel: "M.md" }),
    fake("m2", null, [], { rel: "N.md" }),
    fake("mh", null, ["Ctx"], { hidden: true, rel: "M.md" }),
  ])[0];
  const halves = splitBatch(mixed) ?? [];
  if (halves.length !== 2) failures.push("split: a two-unit batch did not split");
  const withM1 = halves.find((b) => b.fences.some((f) => f.id === "m1"));
  const withM2 = halves.find((b) => b.fences.some((f) => f.id === "m2"));
  if (!withM1?.fences.some((f) => f.id === "mh")) {
    failures.push("split: a page's hidden context did not travel with its sample");
  }
  if (withM2?.fences.some((f) => f.id === "mh")) {
    failures.push("split: a page's hidden context followed a page that never asked for it");
  }
  // Taking a crash's named sample out is the same kind of cut and can go wrong
  // the same two ways. It also has to refuse a cut that divides nothing, or the
  // recursion on the named part never gets any smaller.
  const [outM2, restM1] = takeOut(mixed, new Set(["m2"])) ?? [];
  if (outM2?.fences.map((f) => f.id).join() !== "m2") {
    failures.push("take out: the named sample did not come out on its own");
  }
  if (!restM1?.fences.some((f) => f.id === "mh")) {
    failures.push("take out: a page's hidden context did not stay with its sample");
  }
  const grouped = { project: "console", fences: [fake("t1", "t"), fake("t2", "t"), fake("u1", null)] };
  if (
    takeOut(grouped, new Set(["t2"]))?.[0]
      .fences.map((f) => f.id)
      .join() !== "t1,t2"
  ) {
    failures.push("take out: a projname group was cut apart");
  }
  if (takeOut(soleGroup, new Set(["g1"])) !== null) {
    failures.push("take out: a cut that divides nothing was made");
  }
  if (takeOut(mixed, new Set(["mh"])) !== null) {
    failures.push("take out: a page's hidden context was taken out as a unit");
  }
  // What is taken out is read off the files the compiler died parsing, which name
  // a sample by its generated module's file: the `crashFiles` of a build.
  const staged9 = new Map([["tbx_df66b6fa33.twin", { fence: { id: "P.md#5" } }]]);
  if ([...crashedIn(["tbx_df66b6fa33.twin"], staged9)].join() !== "P.md#5") {
    failures.push("crash files: the sample the compiler died parsing was not read off them");
  }
  if (crashedIn(["tbxMain.twin"], staged9).size) {
    failures.push("crash files: the template's own file named a sample");
  }
  if (crashedIn([], staged9).size) {
    failures.push("crash files: a crash naming no file named a sample");
  }
  // Isolation itself, run by runBatch against a fake lane. `crash` gets the ids
  // of a build's samples and says whether the compiler goes down, and which of
  // them the report names. Each shape a crash can take has to end in exactly
  // one finding, on the samples it needs -- never in a batch whose samples all
  // count as compiling, which is what a crash that needs two of them would
  // become once halving has separated them.
  const fakeLane = (crash) => {
    const lane = {
      found: [],
      builds: 0,
      async build(b) {
        lane.builds++;
        const c = crash(new Set(b.fences.map((f) => f.id)));
        return c
          ? {
              crashed: true,
              buildFailed: !!c.failed,
              detail: c.failed ? "[BUILD] FAILED boom" : undefined,
              named: new Set(c.named ?? []),
            }
          : { perFence: new Map(), unreadable: [], unattributed: [] };
      },
      said: [],
      finding: (fence, message, detail) => {
        lane.found.push(fence.id);
        lane.said.push([message, detail]);
      },
      note: () => {},
    };
    return lane;
  };
  const five = { project: "console", fences: ["a", "b", "c", "d", "e"].map((id) => fake(id, null)) };
  const when =
    (...need) =>
    (ids) =>
      need.every((id) => ids.has(id));
  const naming = (id) => (ids) => ({ named: ids.has(id) ? [id] : [] });
  for (const [shape, crashes, names, alone, set] of [
    ["a named sample that crashes alone", when("c"), naming("c"), ["c"], []],
    ["an unnamed sample that crashes alone", when("d"), () => ({}), ["d"], []],
    ["a named sample that crashes only with another", when("b", "d"), naming("d"), [], ["d", "b"]],
    ["two unnamed samples that halving separates", when("a", "e"), () => ({}), [], ["a", "e"]],
    ["an innocent sample named, the culprit elsewhere", when("e"), naming("b"), ["e"], []],
    ["three samples that crash only together", when("a", "c", "e"), naming("c"), [], ["c", "a", "e"]],
  ]) {
    const lane = fakeLane((ids) => crashes(ids) && names(ids));
    const r = await runBatch(five, lane);
    const got = `${[...r.crashed].sort()} / ${[...r.blamed].sort()} / ${lane.found}`;
    const want = `${[...alone].sort()} / ${[...set].sort()} / ${alone[0] ?? set[0]}`;
    if (got !== want) failures.push(`isolation: ${shape} -> ${got}, want ${want}`);
  }
  // ...and the common case stays cheap: the batch, the named sample, the rest.
  const cheap = fakeLane((ids) => when("c")(ids) && naming("c")(ids));
  await runBatch(five, cheap);
  if (cheap.builds !== 3) failures.push(`isolation: a named crash took ${cheap.builds} builds, want 3`);
  // A build that fails after a clean compile names no sample, so it is halved to
  // the one that fails it, and reported in the build's words -- the LLVM build
  // under --llvm, the build without it -- never as a compiler crash.
  const failsBuild = (...need) => fakeLane((ids) => when(...need)(ids) && { failed: true });
  const lone = failsBuild("d");
  lone.llvm = true;
  const loneResult = await runBatch(five, lone);
  const loneSaid = lone.said[0] ?? [];
  if (`${loneResult.crashed} / ${lone.found}` !== "d / d") {
    failures.push(`failed build: a sample that fails alone -> ${loneResult.crashed} / ${lone.found}, want d / d`);
  }
  if (loneSaid[0] !== "fails the build" || !loneSaid[1]?.includes("the LLVM build fails on this sample")) {
    failures.push(`failed build: an --llvm finding was worded ${JSON.stringify(loneSaid)}`);
  }
  if (!loneSaid[1]?.includes("([BUILD] FAILED boom)")) {
    failures.push("failed build: the finding does not quote the build's failing line");
  }
  if (!loneSaid[1]?.includes("BUGS-TO-REPORT.md if it is the compiler's fault")) {
    failures.push("failed build: the finding does not say when to record it");
  }
  const control = failsBuild("d");
  await runBatch(five, control);
  if (!control.said[0]?.[1]?.startsWith("the build fails on this sample")) {
    failures.push(`failed build: a plain build's finding was worded ${JSON.stringify(control.said[0])}`);
  }
  // A failure that does not repeat is no finding: the batch is built again.
  let calls = 0;
  const flaky = fakeLane(() => ++calls === 1 && { failed: true });
  const flakyResult = await runBatch(five, flaky);
  if (flaky.found.length || flakyResult.crashed.length || flaky.builds !== 2) {
    failures.push(
      `failed build: one that passed when built again -> ${flaky.found} / ${flakyResult.crashed} in ${flaky.builds} builds`,
    );
  }
  const pair = failsBuild("b", "d");
  const pairResult = await runBatch(five, pair);
  if (
    `${[...pairResult.blamed].sort()}` !== "b,d" ||
    !pair.said[0]?.[0].startsWith("fails the build when built with 1 other sample(s)")
  ) {
    failures.push(`failed build: two samples that fail only together -> ${JSON.stringify(pair.said[0])}`);
  }
  // A batch that met its limit is one finding and is not split: every sample in it
  // comes back unjudged, none as compiling, and the run goes on.
  const slow = fakeLane(() => false);
  slow.build = async () => {
    slow.builds++;
    return { timedOut: true, detail: "timeout: the compile did not settle within 10 s" };
  };
  const slowResult = await runBatch(five, slow);
  if (
    `${[...slowResult.crashed].sort()} / ${slow.found} / ${slow.builds}` !== "a,b,c,d,e / a / 1" ||
    !slow.said[0]?.[0].startsWith("was not judged: its batch of 5 sample(s) [console]") ||
    !slow.said[0]?.[1].includes("did not settle")
  ) {
    failures.push(`limit: a batch that met its limit -> ${slowResult.crashed} / ${JSON.stringify(slow.said)}`);
  }
  failures.push(...(await sessionProbes()));
  failures.push(...sweepProbes());
  // The canaries: what a batch's rows say about them, and what runBatch does when
  // they are not there. A batch with no rows at all is the one that matters, since
  // it is what an IDE that read its diagnostics early returns.
  const drew = (rows) => canaryProblem(new Map([["tbxcanary.twin", rows]]));
  if (drew(['TB0005 #Warning directive: "check_examples canary"']) !== null) {
    failures.push("canaries: a batch that drew the canary was not believed");
  }
  if (drew(["TB0005 x", "TB5000 y"]) !== null) {
    failures.push("canaries: an extra error beside the expected one was refused");
  }
  if (!drew([])?.includes("tbxCanary.twin drew nothing")) {
    failures.push("canaries: a missing canary was not named");
  }
  if (!drew(["TB5000 other"])?.includes("TB5000 other")) {
    failures.push("canaries: a canary that drew the wrong diagnostic was believed");
  }
  if (canaryProblem(new Map()) === null) failures.push("canaries: a batch with no rows at all was believed");
  // `errs` gives the samples that have errors of their own in a build, and
  // `stray` the rows it draws outside every sample.
  const canaryLane = (bad, errs = () => [], stray = () => []) => {
    const lane = {
      builds: 0,
      notes: [],
      async build(b) {
        lane.builds++;
        const ids = new Set(b.fences.map((f) => f.id));
        const problem = bad(ids, lane.builds);
        const perFence = new Map(
          errs(ids).map((id) => [id, [{ severity: "ERROR", pageLine: 1, message: "TB5079 x", rel: "X.md" }]]),
        );
        return { perFence, unreadable: [], unattributed: stray(ids), canaryProblem: problem };
      },
      finding: () => {},
      note: (m) => lane.notes.push(m),
    };
    return lane;
  };
  // Each probe starts with no template rows remembered: ownRowsOf keeps what
  // the first build of a template said, a refusal included.
  const outcome = async (lane, batch) => {
    templateOwnRows.clear();
    try {
      await runBatch(batch, lane);
      return null;
    } catch (e) {
      return e.message;
    }
  };
  let cl = canaryLane((_ids, n) => (n === 1 ? "no error" : null));
  let threw = await outcome(cl, five);
  if (threw !== null || cl.builds !== 2) {
    failures.push(`canaries: an early read was not answered by one more build (${cl.builds} builds, ${threw})`);
  }
  cl = canaryLane((ids) => (ids.has("c") ? "masked" : null));
  threw = await outcome(cl, five);
  if (!threw || !threw.includes("did not report beside X.md:1")) {
    failures.push(`canaries: a sample that hides them was not found and named (${threw})`);
  }
  // The same sample with errors of its own: the read was not silent, so the
  // batch is taken as read in one build, and the missing canary is only said.
  cl = canaryLane(
    (ids) => (ids.has("c") ? "masked" : null),
    (ids) => [...ids].filter((id) => id === "c"),
  );
  threw = await outcome(cl, five);
  if (threw !== null || cl.builds !== 1 || !cl.notes.some((m) => m.includes("though errors did"))) {
    failures.push(`canaries: a batch with errors was not taken as read (${cl.builds} builds, ${threw})`);
  }
  // A group where only some members fail, and the canary is missing: the same.
  cl = canaryLane(
    (ids) => (ids.has("t2") ? "masked" : null),
    (ids) => [...ids].filter((id) => id === "t1"),
  );
  threw = await outcome(cl, grouped);
  if (threw !== null || cl.builds !== 1) {
    failures.push(`canaries: a group with some members failing was not taken as read (${cl.builds} builds, ${threw})`);
  }
  // ...but a row the template draws on its own is no error of the sample's: an
  // early read that holds only that row is still a false clean.
  const ownRow = "{ERROR} /DocSamples1/Sources/Template.twin [1,1]: TB5079 t";
  cl = canaryLane(
    (ids) => (ids.has("c") ? "masked" : null),
    () => [],
    () => [ownRow],
  );
  threw = await outcome(cl, five);
  if (!threw?.includes("did not report beside X.md:1")) {
    failures.push(`canaries: a hiding sample with only the template's own row was passed (${threw})`);
  }
  // The template built with no samples is read again when its canary is missing,
  // and refused when it is missing twice.
  templateOwnRows.clear();
  cl = canaryLane((_ids, n) => (n === 1 ? "no error" : null));
  await ownRowsOf("console", cl);
  if (cl.builds !== 2) failures.push(`canaries: an empty template read early was not read again (${cl.builds} builds)`);
  templateOwnRows.clear();
  threw = await ownRowsOf(
    "console",
    canaryLane(() => "no error"),
  ).then(
    () => null,
    (e) => e.message,
  );
  if (!threw?.includes("template built with no samples")) {
    failures.push(`canaries: an empty template that never reports was believed (${threw})`);
  }
  // ...but one with rows of its own was not silent, and is believed in one read.
  templateOwnRows.clear();
  cl = canaryLane(
    () => "no error",
    () => [],
    () => [ownRow],
  );
  const ownSet = await ownRowsOf("console", cl).catch(() => null);
  if (!ownSet?.has(sameRow(ownRow)) || cl.builds !== 1) {
    failures.push(`canaries: an empty template with rows of its own was not believed (${cl.builds} builds)`);
  }
  // A template built with no samples that meets its limit is built once more.
  // Met twice, its rows are not known: the batch that asked is not judged, and
  // the template is forgotten for the next batch to ask again, never taken as
  // one that draws nothing (which would blame the samples for its rows).
  const pkgRow = "{ERROR} /Packages/P/Sources/P.twin [1,1]: TB5001 p";
  const slowTemplate = (times) => {
    const lane = canaryLane(
      () => null,
      () => [],
      () => [pkgRow],
    );
    const build = lane.build;
    lane.slow = 0;
    lane.found = [];
    lane.finding = (_rep, ...lines) => lane.found.push(lines.join(" | "));
    lane.build = async (b) => {
      if (b.fences.length || lane.slow >= times) return build(b);
      lane.slow++;
      lane.builds++;
      return { timedOut: true, detail: "timeout: the compile did not settle within 10 s" };
    };
    return lane;
  };
  templateOwnRows.clear();
  cl = slowTemplate(1);
  let templateResult = await runBatch(five, cl);
  if (
    cl.builds !== 3 ||
    templateResult.crashed.length ||
    templateResult.blamed.length ||
    !templateResult.templateFaults.length
  ) {
    failures.push(
      `canaries: a template that met its limit once was not built again and believed ` +
        `(${cl.builds} builds, crashed ${templateResult.crashed}, blamed ${templateResult.blamed})`,
    );
  }
  templateOwnRows.clear();
  cl = slowTemplate(2);
  templateResult = await runBatch(five, cl);
  if (
    `${[...templateResult.crashed].sort()} / ${templateResult.blamed.length} / ${cl.builds}` !== "a,b,c,d,e / 0 / 3" ||
    !cl.found[0]?.includes("met its limit twice") ||
    templateOwnRows.has("console")
  ) {
    failures.push(
      `canaries: a template that met its limit twice was taken as clean or remembered ` +
        `(${templateResult.crashed} / ${templateResult.blamed} / ${cl.builds} builds / ${JSON.stringify(cl.found)})`,
    );
  }
  templateOwnRows.clear();
  cl = canaryLane((ids) => (ids.has("a") && ids.has("e") ? "masked" : null));
  threw = await outcome(cl, five);
  if (threw !== null || cl.builds <= 2) {
    failures.push(
      `canaries: two samples that hide them only together were not separated by halving (${cl.builds} builds, ${threw})`,
    );
  }
  cl = canaryLane(() => "no error");
  threw = await outcome(cl, five);
  if (!threw?.includes("did not report")) failures.push("canaries: a batch that never reports did not stop the run");
  // Two builds of one template differ only by the stage index in every path, and
  // a template's own fault is recognised by comparing those rows.
  const row = (n) => `{ERROR} /DocSamples${n}/Packages/P/Sources/S.twin [10,20]: TB5079 x`;
  if (sameRow(row(7)) !== sameRow(row(12))) {
    failures.push("split: one template's rows from two builds do not compare equal");
  }

  // A joined unit has to classify as the construct its halves make, and a
  // diagnostic in either half has to come back to THAT half's page line. Getting
  // the second right is the whole difficulty: an off-by-one here points every
  // finding in the second fence at the wrong line, plausibly.
  const half1 = { rel: "P.md", line: 10, id: "P.md#1", content: "Class Thing\n    Public A As Long\n" };
  const half2 = { rel: "P.md", line: 30, id: "P.md#2", content: "    Public B As Long\nEnd Class\n" };
  const joined = concatFences([half1, half2]);
  if (classify(joined.content).slot !== "file") {
    failures.push("concat: two halves of a Class did not join into a whole one");
  }
  for (const [bodyLine, wantRel, wantPage] of [
    [1, "P.md", 11], // `Class Thing`      -- first line of the first fence
    [2, "P.md", 12], // `Public A As Long`
    [3, "P.md", 31], // `Public B As Long` -- first line of the SECOND fence
    [4, "P.md", 32], // `End Class`
  ]) {
    const got = partOf(joined.concatParts, bodyLine);
    if (!got || got.fence.rel !== wantRel || got.pageLine !== wantPage) {
      failures.push(`concat: body line ${bodyLine} -> ${got?.pageLine}, want ${wantPage}`);
    }
  }
  if (partOf(joined.concatParts, 99)) failures.push("concat: a line past the end found a part");
  // A hidden header and footer around a visible method: the unit is the
  // method's sample, not page context that only travels with other samples.
  const hide = (f) => ({ ...f, flags: new Set([HIDDEN_MARKER, MARKER]) });
  const method = {
    rel: "P.md",
    line: 20,
    id: "P.md#2",
    flags: new Set([MARKER]),
    content: "    Sub Paint()\n    End Sub\n",
  };
  const around = concatFences([
    hide(half1),
    method,
    hide({ rel: "P.md", line: 40, id: "P.md#3", content: "End Class\n" }),
  ]);
  if (around.id !== "P.md#2" || around.flags.has(HIDDEN_MARKER)) {
    failures.push("concat: a hidden header made the visible part's sample into page context");
  }
  // Two pages that chose the same group name are two units.
  const member = (rel) => ({
    rel,
    line: 1,
    id: `${rel}#1`,
    flags: new Set([MARKER]),
    keys: new Map([[CONCAT_KEY, "same-name"]]),
    content: "Sub S()\nEnd Sub\n",
  });
  if (joinConcatGroups([member("A.md"), member("B.md")]).length !== 2) {
    failures.push("concat: two pages' groups of one name were joined into one unit");
  }
  if (!parseInfo(`tb ${CONCAT_KEY}=widget`).flags.has(MARKER)) {
    failures.push(`concat: ${CONCAT_KEY} does not imply ${MARKER}`);
  }

  // A resource path is written into a staged project, so a path that climbs out
  // of it would write somewhere on the machine. Every refusal here is a path
  // that must never reach `writeFileSync`.
  for (const [raw, want] of [
    ["/Resources/MESSAGETABLE/Strings.json", "Resources/MESSAGETABLE/Strings.json"],
    ["Resources\\Sub\\file.json", "Resources/Sub/file.json"],
    ["./Resources/./file.json", "Resources/file.json"],
    ["../outside.json", null],
    ["Resources/../../outside.json", null],
    ["C:/Windows/system32/evil.json", null],
    ["//server/share/file.json", null],
    ["   ", null],
  ]) {
    const got = resourcePath(raw);
    if (got !== want)
      failures.push(`resource path: ${JSON.stringify(raw)} -> ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
  // ...and a resource fence is collected whatever language it carries, while an
  // ordinary fence in that language is not.
  if (!parseInfo("json resource=/Resources/x.json").keys.has("resource")) {
    failures.push("resource: the key is not read off a non-tb fence");
  }
  if (parseInfo("json resource=/Resources/x.json").bad.length) {
    failures.push("resource: the key is refused as unknown markup");
  }

  // The report's own arithmetic. A survey is only read through this grouping, so
  // a section that buckets wrong or a kind that fails to generalise moves the
  // numbers a decision is made on.
  for (const [rel, want] of [
    ["Reference/Default/VB/Form/index.md", "Reference/Default/VB"],
    ["Reference/Built-In/CEF/CefBrowser.md", "Reference/Built-In/CEF"],
    ["Reference/Core/Dim.md", "Reference/Core"],
    ["Reference/Attributes.md", "Reference/Attributes.md"],
    ["Tutorials/CustomControls/Painting.md", "Tutorials/CustomControls"],
  ]) {
    const got = sectionOf(rel);
    if (got !== want) failures.push(`section: ${rel} -> ${got}, want ${want}`);
  }
  if (diagKind("TB5079 Unrecognized symbol 'WebView'") !== "TB5079 Unrecognized symbol '...'") {
    failures.push("report: a diagnostic kind keeps the identifier, so every row is one of one");
  }
  if (unresolvedName("TB5079 Unrecognized datatype symbol 'ControlsSection'") !== "ControlsSection") {
    failures.push("report: the unresolved name was not read out of the diagnostic");
  }
  if (unresolvedName("TB5214 Only allowed inside a With block") !== null) {
    failures.push("report: a diagnostic naming nothing produced a name anyway");
  }

  // `check_run`: which fences may be run, what a fence says it prints, the
  // dispatcher that calls each run sample, and the reading of what the run wrote.
  let runProbeCount = 0;
  const expect = (ok, what) => {
    runProbeCount++;
    if (!ok) failures.push(what);
  };
  const rfence = (content, o = {}) => ({
    rel: "R.md",
    line: 10,
    id: o.id ?? "R.md#1",
    content,
    slot: o.slot ?? "sub",
    project: "console",
    keys: new Map(o.keys ?? []),
    flags: new Set(o.flags ?? [MARKER, RUN_MARKER]),
    inferred: { names: [] },
  });
  // Refused: a fence that cannot be run, whatever it prints. The two that must
  // NOT be refused name MsgBox in a comment and in a string, which are not calls.
  for (const [name, f, refused] of [
    ["a class", rfence("Debug.Print 1\n", { slot: "class" }), true],
    ["a module", rfence("Public Sub S()\nEnd Sub\n", { slot: "module" }), true],
    ["a MsgBox", rfence('MsgBox "hi"\n'), true],
    ["a MsgBox with a result", rfence('Dim r As Long\nr = msgbox("hi", 4)\n'), true],
    ["an InputBox", rfence('Dim s As String\ns = InputBox("name")\n'), true],
    ["an End", rfence("Debug.Print 1\nEnd\n"), true],
    ["an End with a comment", rfence("Debug.Print 1\n    End   ' stop\n"), true],
    ["an End after Then", rfence("If x Then End\n"), true],
    ["an expect-error", rfence("Debug.Print 1\n", { keys: [["expect-error", ""]] }), true],
    ["a hidden fence", rfence("Dim x As Long\n", { flags: [MARKER, RUN_MARKER, HIDDEN_MARKER] }), true],
    ["a MsgBox in a comment", rfence("' MsgBox is not called\nDebug.Print 1   ' not MsgBox\n"), false],
    ["a MsgBox in a string", rfence('Debug.Print "MsgBox"\nDebug.Print "End"\n'), false],
    [
      "End If and End Select",
      rfence("If True Then\n    Debug.Print 1\nEnd If\nSelect Case 1\nCase 1\nEnd Select\n"),
      false,
    ],
    ["a plain statement sample", rfence('Debug.Print InStr(1, "abc", "b")   \' 2\n'), false],
    ["a fence that is not run", rfence('MsgBox "hi"\n', { flags: [MARKER] }), false],
    ["an arch= on a run sample", rfence("Debug.Print 1\n", { keys: [["arch", "win32,win64"]] }), false],
    ["an arch= on a sample that is not run", rfence("Dim x\n", { flags: [MARKER], keys: [["arch", "win64"]] }), true],
    [
      "an arch= on a group's member",
      rfence("Debug.Print 1\n", {
        keys: [
          ["arch", "win64"],
          ["projname", "g"],
        ],
      }),
      true,
    ],
  ]) {
    expect(
      !!runRefusal(f) === refused,
      `run refusal: ${name} -> ${runRefusal(f)?.message ?? "accepted"}, want ${refused ? "refused" : "accepted"}`,
    );
  }
  expect(
    runRefusal(rfence("Debug.Print 1\n", { slot: "class" }))?.message ===
      "check_run runs statement samples (slot=sub) only",
    "run refusal: a non-sub slot does not say what check_run runs",
  );
  // A probe: a sample of its own with an id, never hidden context too.
  for (const [name, f, refused] of [
    ["a probe with an id", rfence("Dim x\n", { flags: [MARKER, PROBE_MARKER], keys: [["id", "p"]] }), false],
    ["a probe with no id", rfence("Dim x\n", { flags: [MARKER, PROBE_MARKER] }), true],
    ["a hidden probe", rfence("Dim x\n", { flags: [MARKER, PROBE_MARKER, HIDDEN_MARKER], keys: [["id", "p"]] }), true],
    ["a sample that is no probe", rfence("Dim x\n", { flags: [MARKER] }), false],
  ]) {
    expect(
      !!probeRefusal(f) === refused,
      `probe refusal: ${name} -> ${probeRefusal(f)?.message ?? "accepted"}, want ${refused ? "refused" : "accepted"}`,
    );
  }
  // The run list by architecture: a win64 copy of each sample that asks, with
  // its page's hidden context; one that asks for win64 alone leaves win32.
  {
    const both = rfence("Debug.Print 1\n", { id: "A.md#1", keys: [["arch", "win32,win64"]] });
    const only64 = { ...rfence("Debug.Print 2\n", { id: "A.md#2", keys: [["arch", "win64"]] }) };
    const plain = { ...rfence("Debug.Print 3\n", { id: "B.md#1" }), rel: "B.md" };
    const ctxA = { ...rfence("Dim c\n", { id: "A.md#3", flags: [MARKER, HIDDEN_MARKER] }), rel: "R.md" };
    const ctxB = { ...rfence("Dim d\n", { id: "B.md#2", flags: [MARKER, HIDDEN_MARKER] }), rel: "B.md" };
    const { win32, win64 } = splitArches([both, only64, plain, ctxA, ctxB]);
    const ids = (list) => list.map((f) => f.id).join(",");
    expect(
      ids(win32) === "A.md#1,B.md#1,A.md#3,B.md#2" &&
        ids(win64) === "A.md#1@win64,A.md#2@win64,A.md#3@win64" &&
        win64.every((f) => f.arch === "win64" && f.baseId === f.id.replace("@win64", "")),
      `architectures: win32 ${ids(win32)}, win64 ${ids(win64)}`,
    );
  }

  // What a fence says it prints, each line with its place on the page: the
  // fence opens at page line 10, so its first line is page line 11.
  const said = (content) => expectedOutput(rfence(content));
  const shape = (e) => `${e.stated}:${e.lines.map((l) => `${l.line}=${l.text}`).join("|")}`;
  for (const [name, content, want] of [
    ["a trailing comment", 'Debug.Print InStr(1, "abc", "b")   \' 2\n', "true:11=2"],
    ["two of three lines", "Debug.Print 1 ' one\nDebug.Print 2\nDebug.Print 3 '  three \n", "true:11=one|13=three"],
    ["a quote inside a string", "Debug.Print \"it's\"   ' 5\n", "true:11=5"],
    ["a quote inside a string, no comment", 'Debug.Print "it\'s"\nDebug.Print """\'"""\n', "false:"],
    ["an escaped quote then a comment", 'Debug.Print "say ""hi\'""" \' ok\n', "true:11=ok"],
    ["a comment that is not on a Debug.Print", "x = 1   ' not output\n' also not\nDebug.Print x\n", "false:"],
    ["an Output block", "Debug.Print 1\nDebug.Print 2\n' Output:\n' 1\n'  2\n", "true:14=1|15= 2"],
    ["an Output block, any case and indent", "    ' output:\n    '1\n    '\n", "true:12=1|13="],
    ["an Output block ends at a line that is not a comment", "' Output:\n' a\n\n' not this\n", "true:12=a"],
    ["an Output block beats trailing comments", "Debug.Print 1 ' no\n' Output:\n' yes\n", "true:13=yes"],
    ["an empty Output block", "Debug.Print 1\n' Output:\n", "true:"],
    ["no expectations", "Dim x As Long\nx = 1\nDebug.Print x\n", "false:"],
    ["a comment that says Output but is not a header", "' Output: 5\nDebug.Print 5\n", "false:"],
    ["a note after the value", "Debug.Print Err.Number   ' 0 -- nothing left in Err\n", "true:11=0"],
    ["a note after ---, and only the first dash ends the value", "Debug.Print 4 ' 4 --- a -- b\n", "true:11=4"],
    ["a dash with no space after it is part of the value", 'Debug.Print "a --b" \' a --b\n', "true:11=a --b"],
    ["a comment that is only a note states nothing", "Debug.Print 1 ' -- the count\n", "false:"],
    ["an Output block keeps a dash", "Debug.Print \"a -- b\"\n' Output:\n' a -- b\n", "true:13=a -- b"],
  ]) {
    const got = shape(said(content));
    expect(got === want, `expected output: ${name} -> ${got}, want ${want}`);
  }
  // ...and compared with what was printed, trimmed at both ends.
  const sayOf = (content, output) => judgeOutput(said(content), output).map((p) => `${p.line}:${p.message}`);
  for (const [name, content, output, want] of [
    ["a match, sign space ignored", "Debug.Print 2 ' 2\n", [" 2"], ""],
    [
      "a mismatch at the page line",
      "Debug.Print 1 ' 1\nDebug.Print 2 ' 3\n",
      [" 1", " 2"],
      '12:prints "2", the page says "3"',
    ],
    ["too few lines", "Debug.Print 1 ' 1\nDebug.Print 2 ' 2\n", [" 1"], "null:prints 1 line(s), the page states 2"],
    ["too many lines", "Debug.Print 1 ' 1\n", [" 1", " 2"], "null:prints 2 line(s), the page states 1"],
    ["nothing stated, anything printed", "Debug.Print 1\n", [" 1", " 2"], ""],
    ["an Output block that is not met", "Debug.Print 7\n' Output:\n' 8\n", [" 7"], '13:prints "7", the page says "8"'],
    ["a note is not compared", "Debug.Print 0 ' 0 -- nothing left\n", [" 0"], ""],
  ]) {
    const got = sayOf(content, output).join(";");
    expect(got === want, `judged output: ${name} -> ${got}, want ${want}`);
  }

  // The dispatcher: one block per run sample, numbered in order, calling the
  // generated module's body between the markers.
  const dispatch = dispatcherText(["tbx_aaa", "tbx_bbb"]);
  const dLines = dispatch.split("\n").map((l) => l.trim());
  expect(
    dLines[0] === "Module tbxRun" && dLines[1] === "[RunAfterBuild]" && dLines[3] === "Debug.Cls",
    "dispatcher: the header is not a RunAfterBuild Sub that starts with Debug.Cls",
  );
  expect(
    ["begin 0", "begin 1", "end 0", "end 1"].every((m) => dLines.includes(`Debug.Print "[tbx-run] ${m}"`)) &&
      dLines.includes("tbx_aaa.tbxBody") &&
      dLines.includes("tbx_bbb.tbxBody") &&
      dLines.indexOf("tbx_aaa.tbxBody") < dLines.indexOf("tbx_bbb.tbxBody"),
    "dispatcher: two samples are not called in order between their markers",
  );
  expect(
    [0, 1].every(
      (i) =>
        dLines.indexOf(`On Error GoTo tbxError${i}`) < dLines.indexOf(`tbx_${i ? "bbb" : "aaa"}.tbxBody`) &&
        dLines.indexOf(`On Error GoTo tbxError${i}`) >= 0 &&
        dLines.includes(`tbxError${i}:`) &&
        dLines.includes(`Resume tbxNext${i}`) &&
        dLines.includes(`tbxNext${i}:`),
    ) &&
      dLines[dLines.indexOf(`Debug.Print "${RUN_DONE}"`) + 1] === "End Sub" &&
      // The only `On Error Resume Next` is the unload Sub's own, after the Sub that runs the samples.
      dLines.indexOf("On Error Resume Next") > dLines.indexOf(`Debug.Print "${RUN_DONE}"`),
    "dispatcher: each call does not have a handler of its own (On Error GoTo, label, Resume), or the done line is missing",
  );
  // Each sample's forms are unloaded before its end marker, so a form it left loaded neither keeps
  // the run waiting (`[DEBUGGER] Waiting for remaining forms to close...`) nor reaches the next sample.
  expect(
    [0, 1].every((i) => {
      const call = dLines.indexOf(`tbx_${i ? "bbb" : "aaa"}.tbxBody`);
      const unload = dLines.indexOf(UNLOAD_SUB, call);
      return unload > call && unload < dLines.indexOf(`Debug.Print "[tbx-run] end ${i}"`);
    }) &&
      dLines.includes(`Private Sub ${UNLOAD_SUB}()`) &&
      dLines.includes("Unload Forms(i)"),
    "dispatcher: a form a sample left loaded is not unloaded before the sample's end marker",
  );
  // The markers are what parseRun reads, so the dispatcher's own text is run
  // through it: what it prints for a sample that returns is a match.
  const marker = (s) => `[tbx-run] ${s}`;
  const run3 = (lines) => parseRun(lines, 3);
  const full = run3([
    marker("begin 0"),
    " 2",
    marker("end 0"),
    marker("begin 1"),
    "a",
    "b",
    marker("error 5 Invalid procedure call or argument"),
    marker("end 1"),
    marker("begin 2"),
    marker("end 2"),
    marker("done"),
  ]);
  expect(
    full.done && full.began === 3 && full.items[0].output.join() === " 2" && full.items[0].error === null,
    "run output: a sample that returned was not read",
  );
  expect(
    full.items[1].output.join() === "a,b" &&
      full.items[1].error?.number === 5 &&
      full.items[1].error.description === "Invalid procedure call or argument" &&
      full.items[1].ended,
    "run output: an error line was not attributed to the sample it follows",
  );
  expect(full.items[2].began && full.items[2].ended && !full.items[2].output.length, "run output: a silent sample");
  const hung = run3([marker("begin 0"), "x", marker("end 0"), marker("begin 1"), "y"]);
  expect(
    !hung.done &&
      hung.items[1].began &&
      !hung.items[1].ended &&
      !hung.items[2].began &&
      hung.items[1].output.join() === "y",
    "run output: a sample that began and did not return was not found, or the one after it was said to have begun",
  );
  const none = run3(["[BUILD] Starting...", "[LINKER] SUCCESS"]);
  expect(!none.done && none.began === 0, "run output: a console with no marker said the run began");
  expect(
    run3([marker("begin 0"), marker("end 0"), "[DEBUGGER] Waiting for remaining forms to close..."]).items[0].output
      .length === 0,
    "run output: a line after a sample's end was attributed to it",
  );

  // A run fence's body is Public, to be called from the dispatcher, and that
  // changes no line: the line map is as for a Private one.
  const runFence = { ...fence, flags: new Set([MARKER, RUN_MARKER]) };
  for (const base of [null, "Form"]) {
    const { text, offset } = wrapFence(runFence, "sub", "tbx_probe", base);
    const genLine = text.split("\n").findIndex((l) => l.trim() === "Dim b") + 1;
    expect(
      text.includes("    Public Sub tbxBody()") && fence.line + genLine - offset === 12,
      `line map: a run fence's body is not Public with the same offset (${fence.line + genLine - offset})`,
    );
  }
  expect(
    wrapFence({ ...fence, flags: new Set([MARKER]) }, "sub", "tbx_probe").text.includes("    Private Sub tbxBody()"),
    "wrapper: a sample that is not run lost its Private body",
  );

  // Batching: a run fence is built apart from every other sample, with its
  // page's hidden context; a projname group holding one goes whole to the run
  // batches, its class beside it, and only the run fence is called.
  const sample = (id, o = {}) => ({
    ...rfence("Debug.Print 1\n", {
      id,
      flags: o.run ? [MARKER, RUN_MARKER] : [MARKER],
      keys: o.group ? [["projname", o.group]] : [],
      slot: o.slot,
    }),
    rel: o.rel ?? "R.md",
    ...(o.hidden ? { flags: new Set([HIDDEN_MARKER, MARKER]), slot: "module" } : {}),
  });
  const plainOne = sample("plain"),
    runner = sample("runner", { run: true }),
    ctx = sample("ctx", { hidden: true }),
    cls = sample("cls", { group: "g", slot: "class" }),
    grunner = sample("grunner", { group: "g", run: true }),
    otherPage = sample("other", { rel: "O.md" });
  const part = partitionRun([plainOne, runner, ctx, cls, grunner, otherPage]);
  const ids = (list) => list.map((f) => f.id).join();
  expect(ids(part.rest) === "plain,ctx,other", `run batching: the rest is ${ids(part.rest)}, want plain,ctx,other`);
  expect(
    ids(part.run) === "runner,ctx,cls,grunner",
    `run batching: the run list is ${ids(part.run)}, want runner,ctx,cls,grunner`,
  );
  const runBatches = makeBatches(part.run);
  const groupRun = runBatches.find((b) => b.fences.some((f) => f.id === "cls"));
  expect(
    runBatches.length === 2 &&
      groupRun?.group === "g" &&
      groupRun.fences.some((f) => f.id === "grunner") &&
      !groupRun.fences.some((f) => f.id === "runner"),
    "run batching: a group of a class and a run sample was not one run batch of its own",
  );
  expect(
    ids(groupRun?.fences.filter(isRunFence) ?? []) === "grunner",
    "run batching: the dispatcher would call the group's class",
  );
  expect(
    !runBatches.some((b) => b.fences.some((f) => f.id === "plain" || f.id === "other")),
    "run batching: a sample that is not run was built into a run batch",
  );
  expect(
    runBatches.find((b) => b.fences.some((f) => f.id === "runner"))?.fences.some((f) => f.id === "ctx"),
    "run batching: a page's hidden context did not travel with its run sample",
  );
  expect(
    partitionRun([plainOne, otherPage]).run.length === 0,
    "run batching: a selection with no run sample made run batches",
  );

  // `project=form`: a run fence is built in a project made from the `form` template, apart from the
  // fences of every other template, and a projname group whose fences say it keeps that template.
  const inForm = (f) => ({ ...f, project: "form" });
  const formRunner = inForm(sample("formrunner", { run: true, rel: "F.md" })),
    formCtx = inForm(sample("formctx", { hidden: true, rel: "F.md" })),
    formFile = inForm(sample("formfile", { group: "gf", slot: "module", rel: "F.md" })),
    formGroupRunner = inForm(sample("formgrunner", { group: "gf", run: true, rel: "F.md" }));
  const formSel = [runner, formRunner, formCtx, formFile, formGroupRunner];
  const formPart = partitionRun(formSel);
  const formBatches = makeBatches(formPart.run);
  const batchOf = (id) => formBatches.find((b) => b.fences.some((f) => f.id === id));
  expect(
    ids(formPart.run) === "runner,formrunner,formctx,formfile,formgrunner",
    `form batching: the run list is ${ids(formPart.run)}`,
  );
  expect(
    batchOf("formrunner")?.project === "form" &&
      batchOf("runner")?.project === "console" &&
      batchOf("formrunner") !== batchOf("runner") &&
      !batchOf("formrunner").fences.some((f) => f.id === "runner"),
    "form batching: a project=form run fence shared a project with a console one, or lost its template",
  );
  expect(
    batchOf("formgrunner")?.project === "form" &&
      batchOf("formgrunner").group === "gf" &&
      batchOf("formgrunner").fences.some((f) => f.id === "formfile") &&
      ids(batchOf("formgrunner").fences.filter(isRunFence)) === "formgrunner",
    "form batching: a projname group of a module and a run fence in the form template was not one form project of its own",
  );
  expect(
    batchOf("formrunner").fences.some((f) => f.id === "formctx"),
    "form batching: a page's hidden context did not travel into its form project",
  );

  // The templates, read from the tree: a name in TEMPLATE_BASE has a directory and a base that
  // resolves, `form` is a delta over `console`, and its stage set is console's less the Form1 stand-in.
  const templates = path.join(REPO_ROOT, "test", "example-projects");
  expect(
    Object.entries(TEMPLATE_BASE).every(
      ([name, base]) => existsSync(path.join(templates, name)) && templateResolves(templates, base),
    ),
    "templates: a template named in TEMPLATE_BASE has no directory, or a base that does not resolve",
  );
  expect(
    templateChain("form").join() === "console,form" &&
      templateChain("cef-private").join() === "packages,cef,cef-private" &&
      templateChain("console").join() === "console",
    `templates: chains are ${templateChain("form")} / ${templateChain("cef-private")} / ${templateChain("console")}`,
  );
  expect(
    templateResolves(templates, "form") && !templateResolves(templates, "no-such-template"),
    "templates: `form` does not resolve, or a name with no directory does",
  );
  let cycleThrown = false;
  TEMPLATE_BASE["probe-a"] = "probe-b";
  TEMPLATE_BASE["probe-b"] = "probe-a";
  try {
    templateChain("probe-a");
  } catch {
    cycleThrown = true;
  } finally {
    delete TEMPLATE_BASE["probe-a"];
    delete TEMPLATE_BASE["probe-b"];
  }
  expect(cycleThrown, "templates: a cycle in TEMPLATE_BASE did not throw");
  // An embedded package is a reference at /Packages/<folder>, keyed by id and version, Revision
  // before Build; a type library or an installed package is not one. `contributed-WinReg` embeds WinReg and
  // the WinDevLib its samples name, is a delta over `console`, and `console` embeds nothing.
  const made = embeddedPackages({
    "project.references": [
      {
        id: "{AB-12}",
        path32: "/Packages/Pkg",
        versionMajor: "2",
        versionMinor: "3",
        versionRevision: "0",
        versionBuild: "1",
      },
      { id: "{00020430-0000-0000-C000-000000000046}", path32: "C:\\Windows\\SysWOW64\\stdole2.tlb" },
      { id: "{C192FB39-64CA-4D9B-B477-A5502F48EFCC}", isCompilerPackage: true, path32: "" },
    ],
  });
  expect(
    made.length === 1 &&
      made[0].folder === "Pkg" &&
      made[0].key === "AB-12_2.3.0.1" &&
      made[0].version.versionBuild === 1,
    `templates: embeddedPackages read ${JSON.stringify(made)}`,
  );
  const settingsOf = (name) => JSON.parse(readFileSync(templateSettingsPath(templates, name), "utf8"));
  // A row inside an embedded package is that package's; one in a package the run does not embed,
  // in the project's own sources or in no readable shape stays the template's.
  const split = splitPackageFaults(
    [
      "{ERROR} /Packages/Pkg/Sources/A.twin [1,2]: TB5001 x",
      "{ERROR} /Packages/Pkg/Packages/Dep/Sources/B.twin [3,4]: TB5001 y",
      "{ERROR} /Packages/Other/Sources/C.twin [5,6]: TB5001 z",
      "{ERROR} /Sources/tbxStage.twin [7,8]: TB5079 w",
      "something unreadable",
    ],
    new Set(["Pkg"]),
  );
  expect(
    [...split.byPackage.keys()].join() === "Pkg" && split.byPackage.get("Pkg").length === 2 && split.own.length === 3,
    `templates: splitPackageFaults gave ${JSON.stringify({ packages: [...split.byPackage], own: split.own })}`,
  );
  const winReg = embeddedPackages(settingsOf("contributed-WinReg")).map((p) => p.folder);
  expect(
    winReg.join() === "WinReg,WinDevLib" &&
      templateChain("contributed-WinReg").join() === "console,contributed-WinReg" &&
      embeddedPackages(settingsOf("console")).length === 0,
    `templates: contributed-WinReg embeds ${winReg}, or is not over console, or console embeds a package`,
  );
  const readTemplate = (name, file) => readFileSync(path.join(templates, name, "Sources", file), "utf8");
  // The declarations of a stage set: its lines that are neither blank nor a comment.
  const declarationsOf = (text) => text.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("'"));
  const consoleStage = declarationsOf(readTemplate("console", "tbxStage.twin"));
  const formStage = declarationsOf(readTemplate("form", "tbxStage.twin"));
  const standIn = "    Public Form1 As Form";
  expect(
    consoleStage.filter((l) => l === standIn).length === 1 &&
      !formStage.includes(standIn) &&
      consoleStage.filter((l) => l !== standIn).join("\n") === formStage.join("\n"),
    "templates: the form template's stage set is not the console's less `Public Form1 As Form`",
  );
  const packagesStage = declarationsOf(readTemplate("packages", "tbxStage.twin"));
  const wncFormStage = declarationsOf(readTemplate("wnc-form", "tbxStage.twin"));
  expect(
    packagesStage.filter((l) => l !== standIn).join("\n") === wncFormStage.join("\n"),
    "templates: the wnc-form template's stage set is not the packages template's less `Public Form1 As Form`",
  );
  const formClass = readTemplate("form", "Form1.twin");
  const formDesigner = JSON.parse(readTemplate("form", "Form1.tbform"));
  const classId = /\[FormDesignerId\("([0-9A-F-]+)"\)\]/i.exec(formClass)?.[1];
  expect(
    classId &&
      formDesigner.length === 1 &&
      formDesigner[0].FormDesignerId === `{${classId}}` &&
      formDesigner[0].Name === "Form1" &&
      /^\s*Class Form1\s*$/m.test(formClass) &&
      /\[PredeclaredId\]/.test(formClass),
    "templates: Form1.twin and Form1.tbform do not name one designer id, or Form1 is not a predeclared class",
  );
  // The stand-in form is an empty form as the IDE writes one, which has no `_children` key at all.
  expect(
    !("_children" in formDesigner[0]),
    "templates: Form1.tbform has a `_children` key, which an empty form as the IDE writes it has not",
  );

  // The markup must be invisible to the site. Verified against the REAL
  // pipeline -- createMarkdownIt plus the highlighter -- because a bare
  // markdown-it is a different renderer, which is the mistake WIP.md's
  // "Source dashes" section records paying for.
  const { createMarkdownIt, applyPreRenderRewrites, markdownSettings } = await import(
    "../../modules/twinDocs/builder/render.mjs"
  );
  const { readSiteConfig } = await import("../../modules/twinDocs/builder/plugins.mjs");
  const { siteHighlighter } = await import("../../modules/twinDocs/builder/highlight.mjs");
  const { maskCode } = await import("../../modules/twinDocs/lib/markdown.mjs");
  const highlighter = await siteHighlighter(path.join(REPO_ROOT, "docs"), REPO_ROOT);
  const md = createMarkdownIt({
    highlighter,
    linkTables: null,
    baseurl: "",
    staticFiles: new Set(),
    ...markdownSettings(await readSiteConfig(path.join(REPO_ROOT, "docs"))),
  });
  const plain = "```tb\nDim x As Long\n```\n";
  const marked = "```tb " + MARKER + " slot=sub id=probe\nDim x As Long\n```\n";
  if (md.render(plain) !== md.render(marked)) failures.push("markup: the marker reaches the HTML");
  // A hidden fence must reach NO reader. Checked against the real renderer,
  // because everything downstream -- the search index, the offline mirror, the
  // PDF book -- reads the string this produces, so nothing else has to know.
  const hidden = "```tb " + HIDDEN_MARKER + "\nDim secret As Long\n```\n";
  if (md.render(hidden).trim() !== "") failures.push("markup: a hidden fence reaches the HTML");
  const probe = "```tb " + PROBE_MARKER + "\nDebug.Print 1\n```\n";
  if (md.render(probe).trim() !== "") failures.push("markup: a probe reaches the HTML");
  // ...and the word has to stand alone: an id that merely contains it, or a
  // fence in another language, must still publish.
  const notHidden = "```tb " + MARKER + " id=hidden-thing\nDim x As Long\n```\n";
  if (md.render(notHidden).trim() === "") failures.push("markup: `hidden` matched inside a value");
  const masked = maskCode(marked, { md });
  if (masked.masked.includes("Dim x As Long")) failures.push("markup: the pre-render mask stops hiding the body");
  if (masked.restore(masked.masked) !== marked) failures.push("markup: the mask does not round-trip");
  if (applyPreRenderRewrites(marked, md) !== marked) failures.push("markup: a pre-render rewrite alters it");

  // The exclusion list: what a mode's entries take out of a selection, by
  // stage, and each package and stage's canary, and how a canary's batches are
  // judged. No IDE: the outcomes are compileProject's codes and a parsed run.
  const xf = (id, project, opts = {}) => {
    const f = { ...fake(id, opts.group ?? null, [], { rel: opts.rel ?? `${id}.md`, hidden: opts.hidden }), project };
    if (opts.run) f.flags = new Set([MARKER, RUN_MARKER]);
    return f;
  };
  const xsel = [
    xf("g1", "contributed-Gdi", { rel: "G.md", run: true }),
    xf("gh", "contributed-Gdi", { rel: "G.md", hidden: true }),
    xf("g2", "contributed-Gdi", { rel: "G.md", run: true }),
    xf("g3", "contributed-Gdi", { rel: "H.md" }),
    xf("g4", "contributed-Gdi", { rel: "H.md", run: true }),
    xf("r1", "contributed-Re"),
    xf("r2", "contributed-Re", { group: "pair", run: true }),
    xf("r3", "contributed-Re", { group: "pair" }),
    xf("b1", "contributed-Bx", { run: true }),
    xf("b2", "contributed-Bx", { run: true }),
    xf("c1", "console"),
  ];
  const xa = applyExclusions(xsel, {
    Gdi: { "compiler-run": "*", "exe-run": "*" },
    Re: { build: ["r3", "r1", "nope"] },
    Bx: { "compiler-run": ["b2", "b1"] },
  });
  const xids = (list) => [...list].map((f) => f.id ?? f).join(",");
  const canaryOf = (pkg) => xa.canaries.find((c) => c.pkg === pkg);
  // 1: what is batched as usual, and that a sample excluded at compiler-run is built and not run.
  const keptB1 = xa.kept.find((f) => f.id === "b1");
  if (xids(xa.kept) !== "gh,g3,b1,c1" || !keptB1 || isRunFence(keptB1)) {
    failures.push(`exclusions: kept ${xids(xa.kept)}, want gh,g3,b1,c1 with b1 built and not run`);
  }
  // 2: which ids each stage excludes; exe-run excludes nothing.
  if (xids(xa.notBuilt) !== "r1,r2,r3" || xids(xa.notRun) !== "g1,g2,g4,b1,b2") {
    failures.push(`exclusions: not built ${xids(xa.notBuilt)}, not run ${xids(xa.notRun)}`);
  }
  // 3: a "*" canary is every unit the stage excludes, run, with its pages' hidden fences.
  const gdi = canaryOf("Gdi");
  if (!gdi || gdi.stage !== "compiler-run" || xids(gdi.ids) !== "g1,g2,g4" || gdi.count !== 3) {
    failures.push('exclusions: a "*" canary is not all the package\'s samples at that stage');
  } else if (!gdi.fences.some((f) => f.id === "gh") || !gdi.fences.filter((f) => gdi.ids.has(f.id)).every(isRunFence)) {
    failures.push("exclusions: a compiler-run canary lost its page's hidden fence or its run");
  }
  // 4: a list canary is its first listed id (with its projname group), not the first in run order;
  //    a build canary keeps its samples' run, which is what makes their code reachable.
  const re = canaryOf("Re");
  const bx = canaryOf("Bx");
  const r2 = re?.fences.find((f) => f.id === "r2");
  if (!re || re.stage !== "build" || xids(re.ids) !== "r2,r3" || re.count !== 1 || !r2 || !isRunFence(r2)) {
    failures.push("exclusions: a build canary is not its first listed id's group, with its run");
  }
  if (!bx || xids(bx.ids) !== "b2" || bx.count !== 1) {
    failures.push("exclusions: a list canary is not its first listed id");
  }
  // 5: build wins over compiler-run, and a run exclusion takes nothing from the build.
  const xw = applyExclusions(xsel, { Gdi: { build: ["g1"], "compiler-run": "*" } });
  if (
    !xw.notBuilt.has("g1") ||
    xw.notRun.has("g1") ||
    xids(xw.canaries.find((c) => c.stage === "compiler-run")?.ids ?? []) !== "g2,g4"
  ) {
    failures.push("exclusions: a build exclusion does not take the sample from the compiler run");
  }
  // 6: exe-run alone, or no entries, takes nothing; an unknown id is reported.
  const xe = applyExclusions(xsel, { Gdi: { "exe-run": "*" } });
  if (xe.kept.length !== xsel.length || xe.canaries.length || applyExclusions(xsel, {}).kept.length !== xsel.length) {
    failures.push("exclusions: exe-run or no entries took a sample");
  }
  if (xa.unknown.join(",") !== "nope") failures.push("exclusions: a listed id no sample has is not reported");
  // 7: a sample's package.
  if (exclusionPackage(xsel[0]) !== "Gdi" || exclusionPackage(xsel[10]) !== "console") {
    failures.push("exclusions: a sample's package is not its contributed package or its template");
  }
  // 8: the shape, a stage other than build under compile included.
  if (
    exclusionProblems({
      llvm: { Gdi: { "compiler-run": "*", "exe-run": "*" }, Re: { build: ["a#1"] } },
      compile: { X: { build: "*" } },
    }).length ||
    exclusionProblems({ fast: {} }).length !== 1 ||
    exclusionProblems({ llvm: { Gdi: "*" } }).length !== 1 ||
    exclusionProblems({ llvm: { Gdi: { run: "*" } } }).length !== 1 ||
    exclusionProblems({ compile: { X: { "compiler-run": "*" } } }).length !== 1 ||
    exclusionProblems({ llvm: { Gdi: { build: "all" } } }).length !== 1 ||
    exclusionProblems([]).length !== 1
  ) {
    failures.push("exclusions: the shape check accepts a bad list or refuses a good one");
  }
  // 9: the stage of a failure line: an LLVM refusal is build wherever it is, with or
  //    without [LLVM]; a restart is compiler-run; any other line by where it is.
  const codegen = "[LLVM] codegen error occurred when compiling 'Bitmap.New': Call parameter type does not match";
  const codegenBare = "codegen error occurred when compiling 'Img.New': Call parameter type does not match";
  const refused = "LLVM compilation error in 'StaticRegex.AppendStr': a feature used in your code is not yet supported";
  const refusedTagged = `[LLVM] ${refused}`;
  const linked = ["[BUILD] Starting...", "[LINKER] SUCCESS created output file 'x.exe'"];
  const executing = "[BUILD] Executing 'P.tbxRun.tbxRunAll'...";
  const ranLog = [...linked, executing, refused];
  const ranCodegen = [...linked, executing, codegen];
  const otherAfter = "[BUILD] failed";
  if (
    failureStage(codegen) !== "build" ||
    failureStage(codegen, ranCodegen) !== "build" ||
    failureStage(codegenBare, ["[BUILD] Starting...", codegenBare, linked[1]]) !== "build" ||
    failureStage(refused) !== "build" ||
    failureStage(refusedTagged, [...linked, executing, refusedTagged]) !== "build" ||
    failureStage(refused, ["[BUILD] Starting...", refused]) !== "build" ||
    failureStage(refused, ranLog) !== "build" ||
    failureStage(otherAfter, [...linked, executing, otherAfter]) !== "compiler-run" ||
    failureStage(otherAfter, ["[BUILD] Starting...", otherAfter]) !== "build" ||
    failureStage("[LLVM] The LLVM cache process has terminated abruptly.  Restarting the compiler...") !==
      "compiler-run"
  ) {
    failures.push("exclusions: a failure line is put at the wrong stage");
  }
  // 10: the stage a canary's batch failed at, from its one build.
  let harness = false;
  try {
    canaryBatchStage({ code: 2, message: "the IDE never exposed a debug port" });
  } catch {
    harness = true;
  }
  if (
    canaryBatchStage({ code: 3, message: "never settled" }) !== "limit" ||
    canaryBatchStage({ code: 1 }) !== "build" ||
    canaryBatchStage({ code: 4 }) !== "build" ||
    canaryBatchStage({ code: 5, message: codegen }) !== "build" ||
    canaryBatchStage({ code: 5, message: codegen, log: ranCodegen }) !== "build" ||
    canaryBatchStage({ code: 5, message: refused }) !== "build" ||
    canaryBatchStage({ code: 5, message: refused, log: ranLog }) !== "build" ||
    canaryBatchStage({ code: 0, run: { done: false } }) !== "compiler-run" ||
    canaryBatchStage({ code: 0, run: { done: true } }) !== null ||
    canaryBatchStage({ code: 0 }) !== null ||
    !harness
  ) {
    failures.push("exclusions: a canary batch's outcome is read at the wrong stage");
  }
  // 11: the canary lines: at the stage, as expected; through it; at build before a run.
  const verdicts = [
    [
      { pkg: "Gdi", stage: "compiler-run", count: 3 },
      ["compiler-run", null],
      false,
      "Gdi: canary failed at compiler-run as expected, 3 samples not run",
    ],
    [
      { pkg: "Gdi", stage: "compiler-run", count: 3 },
      [null, null],
      true,
      "Gdi: canary passed compiler-run: re-probe its exclusions",
    ],
    [
      { pkg: "Gdi", stage: "compiler-run", count: 3 },
      ["compiler-run", "build"],
      true,
      "Gdi: canary failed at build, before compiler-run: re-probe its exclusions",
    ],
    [
      { pkg: "Re", stage: "build", count: 41 },
      ["build", null],
      false,
      "Re: canary failed at build as expected, 41 samples not built",
    ],
    [{ pkg: "Re", stage: "build", count: 41 }, [null], true, "Re: canary passed build: re-probe its exclusions"],
    [
      { pkg: "Re", stage: "build", count: 41 },
      ["build", "limit"],
      true,
      "Re: a canary batch met its limit (test/harness.json), so it was not judged",
    ],
  ];
  for (const [canary, failedAt, finding, text] of verdicts) {
    const v = canaryVerdict(canary, failedAt);
    if (v.finding !== finding || v.text !== text)
      failures.push(`exclusions: canary verdict "${v.text}", want "${text}"`);
  }

  if (failures.length) {
    for (const f of failures) say(`FAIL  probe: ${f}`);
    return false;
  }
  // 10 line-map (5 slots x 2 bases) + 4 wrapper container + 8 batching
  // (1 of a unit built alone) + 5 splitting + 5 taking out + 3 crash report + 7 isolation + 9 concat
  // + 10 resource + 8 report + 6 markup + 15 canaries (5 of what a batch's rows say,
  // 7 of what runBatch does about a batch whose canary did not report, 3 of the
  // template built with no samples) + 7 of a failed build (wording, when to
  // record it, one that passes when built again, a pair that fails only together)
  // + 1 of a batch that met its limit + 18 of the exclusion list + the IDE
  // session's (SESSION_PROBES) + the check_run probes, which count themselves.
  say(
    `ok    ${CLASSIFIER_PROBES.length + INFO_PROBES.length + 116 + SESSION_PROBES + runProbeCount} probes: ` +
      "classifier, markup, line mapping, batching, splitting, crash isolation, failed builds, limits, the IDE session, canaries, concat, " +
      "resources, exclusions, the report and check_run",
  );
  return true;
}
