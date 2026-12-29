// Self-test for the page-count drift guard.
//
// The guard in builder/page-baseline.mjs reports nothing on a healthy tree, so
// every ordinary build says exactly what a guard that had stopped working would
// say. These probes make the other assertion -- that it still refuses the
// things it exists to refuse -- against a scratch baseline file, so nothing
// here touches the file a site names (page_baseline: in its _config.yml).
//
// The first probe is the defect that motivated the whole thing: `_config.yml`'s
// `exclude:` once swallowed AppGlobalClassObject's 37-page `_App/` folder, and
// the guard of the day (`pages.length < 836`, against a real 908) reported a
// clean build throughout.
//
// The last two are the ones a reader is most likely to think redundant, and
// they are the two that caught real bugs while this was being written:
//
//   - a foreign source root must be ignored. scripts/check_links_diff.mjs
//     builds test/fixtures/check-src, three pages, and an unkeyed baseline met
//     it with "905 pages missing" -- a confident, wrong finding on the one
//     harness whose job is noticing disagreement.
//   - CI must refuse a missing baseline rather than create one. A CI run that
//     wrote the file would bless whatever drop it had been asked to catch.
//
//     node scripts/check_page_baseline.mjs

import { readFile } from "node:fs/promises";
import path from "node:path";
import { baselineWrites } from "../builder/baseline.mjs";
import { checkPageBaseline, pageBaselineOf } from "../builder/page-baseline.mjs";
import { exitOnCrash, parseCli, printHelpAndExit, withUsageError } from "../lib/cli.mjs";
import { REPO_ROOT, engineRel } from "../lib/repo-paths.mjs";
import { baselineFixture, createProbes } from "./lib/gate-probes.mjs";

exitOnCrash();

const USAGE = `usage: node ${engineRel("scripts/check_page_baseline.mjs")} [-h, --help]

Checks that the page-count drift guard of builder/page-baseline.mjs still
refuses what it exists to refuse, against a scratch baseline file.

  -h, --help  print this text and exit

Exit codes:
  0  every probe passed
  1  a probe failed
  2  the gate could not run: a refused command line, or a crash`;

if (
  withUsageError(() =>
    parseCli(process.argv.slice(2), {
      options: { help: { type: "boolean", short: "h" } },
      stopAt: ["help"],
    }),
  ).values.help
)
  printHelpAndExit(USAGE);

const SRC_ROOT = path.join(REPO_ROOT, "docs");
const DEST = path.join(SRC_ROOT, "_site");
const BASE = { src: "docs", pages: 908, staticFiles: 247 };

const { check, report } = createProbes("check_page_baseline");
const withBaseline = baselineFixture("page-baseline.json");

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));

// --- it refuses a fall -------------------------------------------------------

await withBaseline(BASE, async (file) => {
  const r = await checkPageBaseline({ ...BASE, pages: 871, write: true, file });
  check(
    "the _App loss repeated (-37 pages) fails",
    r.failed && r.text.includes("871") && r.text.includes("908"),
    r.text.trim(),
  );
  check("a fall does not lower the baseline by itself", (await readJson(file)).pages === 908);
});

await withBaseline(BASE, async (file) => {
  const r = await checkPageBaseline({ ...BASE, pages: 907, write: true, file });
  check("a one-page fall fails too", r.failed, r.text.trim());
});

await withBaseline(BASE, async (file) => {
  const r = await checkPageBaseline({ ...BASE, staticFiles: 246, write: true, file });
  check("a static-file fall fails", r.failed && r.text.includes("static files"), r.text.trim());
});

// --- it accepts a rise, and a level tree, quietly ----------------------------

await withBaseline(BASE, async (file) => {
  const r = await checkPageBaseline({ ...BASE, write: true, file });
  check("an unchanged tree says nothing", !r.failed && r.text === "", JSON.stringify(r.text));
});

await withBaseline(BASE, async (file) => {
  const r = await checkPageBaseline({ ...BASE, pages: 920, write: true, file });
  check("a rise is accepted and recorded", !r.failed && (await readJson(file)).pages === 920, r.text.trim());
});

await withBaseline(BASE, async (file) => {
  const r = await checkPageBaseline({ ...BASE, pages: 920, write: false, file });
  check(
    "a rise with write:false leaves the file alone",
    !r.failed && (await readJson(file)).pages === 908,
    r.text.trim(),
  );
});

// --- --update-page-baseline is the only way down -----------------------------

await withBaseline(BASE, async (file) => {
  await checkPageBaseline({ ...BASE, pages: 871, write: false, force: true, file });
  check("--update-page-baseline lowers it on request", (await readJson(file)).pages === 871);
});

// --- the two that caught real bugs -------------------------------------------

await withBaseline(BASE, async (file) => {
  const r = await checkPageBaseline({
    src: "test/fixtures/check-src",
    pages: 3,
    staticFiles: 5,
    write: true,
    file,
  });
  check(
    "a foreign source root is ignored, not measured",
    !r.failed && r.text === "" && (await readJson(file)).pages === 908,
    r.text.trim(),
  );
});

await withBaseline(BASE, async (file) => {
  const r = await checkPageBaseline({ src: "copy", pages: 3, staticFiles: 5, write: true, force: true, file });
  check(
    "--update-page-baseline from a foreign source root leaves the file alone",
    !r.failed && (await readJson(file)).pages === 908,
    r.text.trim(),
  );
});

// --- the file the site names --------------------------------------------------

{
  const named = pageBaselineOf({ page_baseline: "_counts.json" }, SRC_ROOT);
  check("page_baseline: is relative to the source tree", named === path.join(SRC_ROOT, "_counts.json"), named);
  check("a site without page_baseline: has no file", pageBaselineOf({}, SRC_ROOT) === null);
  const quiet = await checkPageBaseline({ ...BASE, write: true, file: null });
  check("a site without page_baseline: is not guarded", !quiet.failed && quiet.text === "", quiet.text.trim());
  const forced = await checkPageBaseline({ ...BASE, write: true, force: true, file: null });
  check(
    "--update-page-baseline fails in a site without page_baseline:",
    forced.failed && forced.text.includes("page_baseline:"),
    forced.text.trim(),
  );
}

await withBaseline(null, async (file) => {
  const r = await checkPageBaseline({ ...BASE, write: false, file });
  check(
    "a missing baseline fails where the build may not write (CI)",
    r.failed && r.text.includes("missing"),
    r.text.trim(),
  );
});

await withBaseline(null, async (file) => {
  const r = await checkPageBaseline({ ...BASE, write: true, file });
  check(
    "a missing baseline is created where it may write",
    !r.failed && (await readJson(file)).pages === 908,
    r.text.trim(),
  );
});

// --- only a build into docs/_site writes -------------------------------------
//
// Agents building side by side into folders of their own each rewrote the
// committed baseline, and each had to undo the others' rise after every build.

{
  const w = baselineWrites({ srcRoot: SRC_ROOT, destRoot: DEST });
  check("a build into docs/_site may write", w.write && w.heldBack === "", JSON.stringify(w));
  const other = baselineWrites({ srcRoot: SRC_ROOT, destRoot: path.join(REPO_ROOT, ".claude", "agent-site") });
  check(
    "a build into another --dest may not, and says where it went",
    !other.write && other.heldBack.includes(".claude/agent-site"),
    JSON.stringify(other),
  );
  const ci = baselineWrites({ srcRoot: SRC_ROOT, destRoot: DEST, ci: true });
  check(
    "CI may not write into docs/_site either, and says nothing",
    !ci.write && ci.heldBack === "",
    JSON.stringify(ci),
  );
  const serve = baselineWrites({ srcRoot: SRC_ROOT, destRoot: DEST, serve: true });
  check("--serve may not write", !serve.write && serve.heldBack === "", JSON.stringify(serve));
}

await withBaseline(BASE, async (file) => {
  const { write, heldBack } = baselineWrites({
    srcRoot: SRC_ROOT,
    destRoot: path.join(REPO_ROOT, ".claude", "agent-site"),
  });
  const r = await checkPageBaseline({ ...BASE, pages: 920, write, heldBack, file });
  check(
    "a rise built into another --dest leaves the file alone and says so",
    !r.failed && (await readJson(file)).pages === 908 && r.text.includes("not raised") && r.text.includes("920"),
    r.text.trim(),
  );
  const fall = await checkPageBaseline({ ...BASE, pages: 871, write, heldBack, file });
  check("a fall built into another --dest still fails", fall.failed, fall.text.trim());
});

// --- report ------------------------------------------------------------------

process.exit(report());
