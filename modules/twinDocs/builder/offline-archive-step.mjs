// The offline archive: the offline tree as a zip, which lib/offline-archive.mjs
// writes and reads back; its format and checks are there. A site turns it on
// with offline_archive: in _config.yml:
//
//     offline_archive:
//       name: help archive                       # the summary's label; default "offline archive"
//       dest: ../add-in/Resources/HELP/site.zip  # relative to the source tree
//       skip:                                    # what the archive leaves out
//         - Documentation/**
//
// A site that offers the archive to its readers gives `site_path: files/offline.zip`
// in place of `dest`: the archive is then a file of the online tree, at that path in
// it, for a page to link to (archiveRelOf). The offline tree does not hold it, so a
// link to it there goes to the website.
//
// The twinBASIC documentation's is the IDE help add-in's: the add-in embeds it,
// the file is gitignored, so a local build is what produces it, and the
// add-in's project file, the download, carries the same bytes (the twinBASIC
// plug-in's addinProject waits for offlineArchive and takes its `zip`).
//
// The archive is the offline tree less `skip`: fnmatch patterns with PATHNAME
// semantics, as offline_exclude takes (`*` stays within one folder, `**`
// crosses them), against each file's path in the tree. A plug-in may refuse an
// archive (builder/plugins.mjs, refuseArchive): the twinBASIC plug-in refuses
// one that would hold a file its Downloads page offers.
//
// The build makes the archive in five tasks (tbdocs.mjs), so that its deflating
// runs on the lanes, each file as soon as the task that writes it is done:
//
//   - archivePlan, once the render lanes have written the pages (flushJoin) and
//     scss the stylesheet (planOfflineArchive): it decides whether this build
//     writes the archive, asks the plug-ins whether they refuse it, lists those
//     files and deals the deflating into one group of units per lane, which
//     its submit fans out as archiveDeflate:i;
//   - archiveMid, once writeOffline has written the rest (planMidFiles): every
//     file of the tree archivePlan did not list, less LATE_FILES, fanned out as
//     archiveMidDeflate:i;
//   - archiveLate, once searchIndex has written search-index.js (planLateFiles):
//     the same for LATE_FILES, fanned out as archiveLateDeflate:i;
//   - the deflating groups, on the lanes (deflateGroup);
//   - offlineArchive, once every group is done (finishOfflineArchive): it joins the
//     units into entries, writes the zip and reads it back.
//
// It all runs before the Gantt injection, which rewrites BuildInfo.html in both
// trees after the task graph is done and writes assets/images/gantt.svg. The
// docs' skip list leaves both out; were they in, the archive would hold
// BuildInfo.html without the chart, and gantt.svg as the placeholder the
// offline tree copied from the sources. Two builds of one tree write the same
// archive, and the same project file with it, which the chart (it holds the
// build's timings) would prevent.
//
// `recheckOfflineArchive` runs at the end of runBuild, after the Gantt injection,
// and checks that the offline tree on disk still lists the archive's files and
// that only the two files the injection writes differ in content. A tree that
// drifted from its archive, because some task wrote into it after the archive
// task ran, fails the build.
//
// An archive with a `dest` is one file, whichever tree is built, so only a build into the
// source tree's default offline tree, <src>/_site-offline, writes it; one with a
// `site_path` goes into the tree that is built, so every build does. A build of a tree whose config has no offline_archive (the
// test fixtures), or into another --dest (compare_trees, check_links_diff),
// writes none, as does `--serve`, `--dry-run` and a build without an offline
// tree. `--no-offline-archive` skips it too; CI does not pass it, because the
// download published from CI's build holds the archive. The step does not look
// at $CI.

import { statSync } from "node:fs";
import path from "node:path";
import {
  checkOfflineArchive,
  checkZipLimits,
  collectEntries,
  deflateUnit,
  groupUnits,
  listFiles,
  planUnits,
  writeArchive,
} from "../lib/offline-archive.mjs";
import { offlineExcluded } from "./offline-rewrite.mjs";
import { PROJECT_ROOT } from "./project-root.mjs";
import { OFFLINE_SEARCH_INDEX_REL } from "./search-index.mjs";

/** A test of a file of the offline tree (relative, forward slashes): true when `patterns` leave it out. */
export const archiveSkips = (patterns) => (name) => offlineExcluded(name, patterns);

/**
 * The site's offline_archive:, resolved, or null when the site has none.
 *
 * @param {any} config      the site's _config.yml
 * @param {string} srcRoot  the source tree, absolute
 * @param {string} [destRoot]  the online tree, which an archive with a site_path is in
 * @returns {{ name: string, out: string, label: string, inTree: boolean, skip: (name: string) => boolean } | null}
 *   `out` the archive's path, `label` the same relative to the project root, with forward
 *   slashes, `inTree` whether it is a file of the online tree
 */
export function offlineArchiveOf(config, srcRoot, destRoot) {
  const a = config?.offline_archive;
  if (!a) return null;
  const rel = archiveRelOf(config);
  if (rel === null && (typeof a.dest !== "string" || !a.dest)) {
    throw new Error("_config.yml: offline_archive: needs a dest or a site_path");
  }
  const patterns = a.skip ?? [];
  if (!Array.isArray(patterns)) throw new Error("_config.yml: offline_archive: skip: must be a list of patterns");
  const out = rel === null ? path.resolve(srcRoot, a.dest) : path.resolve(destRoot, rel);
  return {
    name: a.name ?? "offline archive",
    out,
    label: path.relative(PROJECT_ROOT, out).replaceAll(path.sep, "/"),
    inTree: rel !== null,
    skip: archiveSkips(patterns),
  };
}

/**
 * The archive's path in the online tree, with forward slashes, for a site whose
 * offline_archive: gives it a `site_path`; null for any other.
 */
export function archiveRelOf(config) {
  const a = config?.offline_archive;
  if (a?.site_path === undefined) return null;
  const rel = a.site_path;
  if (typeof rel !== "string" || !/^[^/\\][^\\]*\.zip$/i.test(rel) || rel.split("/").some((s) => /^\.*$/.test(s))) {
    throw new Error(
      `_config.yml: offline_archive: site_path: ${JSON.stringify(rel)} is not a .zip file's path in the site`,
    );
  }
  if (a.dest !== undefined) throw new Error("_config.yml: offline_archive: has both a dest and a site_path");
  return rel;
}

const mb = (n) => (n / 1048576).toFixed(1);

// Windows paths compare without case.
const sameDir = (a, b) => path.relative(a, b) === "";

// The files of the offline tree that searchIndex writes, which neither
// archivePlan nor archiveMid waits for, so that the rest of the tree is
// deflated while the index is built. archiveLate deflates these once their
// task is done.
export const LATE_FILES = [OFFLINE_SEARCH_INDEX_REL];
const isLate = (name) => LATE_FILES.includes(name);

const NOT_WRITTEN = { text: "", failed: false, zip: null, out: null };

/**
 * The archive this build writes (offlineArchiveOf's answer), or null when it writes none.
 *
 * @param {object} o
 * @param {ReturnType<typeof offlineArchiveOf>} o.archive  the site's archive, null for none
 * @param {string} o.srcRoot      the source tree built, absolute
 * @param {string} o.offlineRoot  the offline tree this build wrote, or null when it built none
 * @param {boolean} o.serve       the build is a `--serve` session
 * @param {boolean} o.dryRun      the build wrote no trees
 * @param {boolean} o.disabled    `--no-offline-archive` was given
 */
export function offlineArchiveOut({ archive, srcRoot, offlineRoot, serve, dryRun, disabled }) {
  if (!archive || serve || dryRun || disabled || !offlineRoot) return null;
  if (!archive.inTree && !sameDir(path.resolve(offlineRoot), path.join(srcRoot, "_site-offline"))) return null;
  return archive;
}

/**
 * The archivePlan task: the tree's files less LATE_FILES, or with `written` those
 * of them its inputs wrote, and their deflating dealt into at most `groups` groups, one
 * archiveDeflate:i each. A plan with no `out` writes nothing; its `text` and
 * `failed` say why, when that is a fault.
 *
 * @param {object} o
 * @param {ReturnType<typeof offlineArchiveOf>} o.archive  offlineArchiveOut's answer
 * @param {string} o.offlineRoot  the offline tree
 * @param {number} o.groups       how many groups at most: the lanes
 * @param {((o: { root: string, skip: (name: string) => boolean }) => Promise<string | null>)[]} [o.refusals]
 *   the plug-ins' refuseArchive: each answers why the archive is not to be
 *   written, or null
 * @param {{ name: string, size: number }[] | null} [o.written]  the files to take,
 *   where the tree is not all written yet: those the tasks done by now wrote, as they
 *   report them, relative to the tree with forward slashes
 */
export async function planOfflineArchive({ archive, offlineRoot, groups, refusals = [], written = null }) {
  const started = Date.now();
  if (!archive) return { ...NOT_WRITTEN, groups: [] };
  const { name: label, out, skip } = archive;
  const root = path.resolve(offlineRoot);
  try {
    for (const refuse of refusals) {
      const why = await refuse({ root, skip });
      if (why) return { ...NOT_WRITTEN, groups: [], text: `${label}: not written: ${why}`, failed: true };
    }
    const files =
      written === null
        ? listFiles(root, (name) => skip(name) || isLate(name))
        : written
            .filter(({ name }) => !skip(name) && !isLate(name))
            .map(({ name, size }) => ({ name, file: path.join(root, ...name.split("/")), size }))
            .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    checkZipLimits(files);
    return { ...NOT_WRITTEN, out, archive, root, files, groups: groupUnits(planUnits(files), groups), started };
  } catch (err) {
    return { ...NOT_WRITTEN, groups: [], text: `${label}: not written: ${err.message}\n`, failed: true };
  }
}

/**
 * The archiveMid task: the files of the tree the plan did not list, less
 * LATE_FILES, once the rest of the tree is written, dealt as planOfflineArchive
 * deals its own; none when the plan writes nothing.
 */
export function planMidFiles({ plan, groups }) {
  if (!plan.out) return { files: [], groups: [] };
  const { skip } = plan.archive;
  try {
    const planned = new Set(plan.files.map((f) => f.name));
    const files = listFiles(plan.root, (name) => skip(name) || isLate(name) || planned.has(name));
    checkZipLimits([...plan.files, ...files]);
    return { files, groups: groupUnits(planUnits(files), groups) };
  } catch (err) {
    return { files: [], groups: [], error: err.message };
  }
}

/**
 * The archiveLate task: LATE_FILES, once their tasks have written them, dealt
 * as planOfflineArchive deals the rest; none when the plan writes nothing.
 */
export function planLateFiles({ plan, groups }) {
  if (!plan.out) return { files: [], groups: [] };
  const { skip } = plan.archive;
  try {
    const files = LATE_FILES.filter((name) => !skip(name))
      .map((name) => ({ name, file: path.join(plan.root, ...name.split("/")) }))
      .filter((f) => {
        try {
          f.size = statSync(f.file).size;
          return true;
        } catch (err) {
          if (err.code === "ENOENT") return false;
          throw err;
        }
      });
    return { files, groups: groupUnits(planUnits(files), groups) };
  } catch (err) {
    return { files: [], groups: [], error: err.message };
  }
}

/**
 * One archiveDeflate:i or archiveLateDeflate:i, on a lane: each unit of the
 * group deflated (lib/offline-archive.mjs, deflateUnit). A failure comes back as
 * `{ error }` for finishOfflineArchive to report, so that it fails the build
 * without stopping it: the trees are still written.
 */
export function deflateGroup({ root, units }) {
  try {
    return { results: units.map((unit) => deflateUnit(root, unit)) };
  } catch (err) {
    return { error: err.message };
  }
}

/**
 * The offlineArchive task: every group's units joined into the archive's
 * entries, written to the plan's `out`, read back and checked.
 *
 * @param {object} o
 * @param {object} o.plan    archivePlan's result
 * @param {object} [o.mid]   archiveMid's result
 * @param {object} o.late    archiveLate's result
 * @param {object[]} o.groups  every deflating group's result
 * @returns {Promise<{text: string, failed: boolean, zip: Buffer | null, out: string | null,
 *   archive?: object}>} what to print, "" when the step did not run; the archive's bytes and
 *   path, null when this build wrote none; and the site's archive, for the recheck
 */
export async function finishOfflineArchive({ plan, mid = { files: [] }, late, groups }) {
  if (!plan.out) return { text: plan.text, failed: plan.failed, zip: null, out: null };
  const { name: label } = plan.archive;
  try {
    if (mid.error) throw new Error(mid.error);
    if (late.error) throw new Error(late.error);
    const failed = groups.find((g) => g.error);
    if (failed) throw new Error(failed.error);
    const files = [...plan.files, ...mid.files, ...late.files].sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
    );
    const entries = collectEntries(
      files,
      groups.flatMap((g) => g.results),
    );
    const s = await writeArchive({ out: plan.out, files, entries });
    const secs = ((Date.now() - plan.started) / 1000).toFixed(1);
    return {
      text: `${label}: ${plan.archive.label}, ${s.entries} entries, ${mb(s.zipBytes)} MB (${secs} s)\n`,
      failed: false,
      zip: s.zip,
      out: plan.out,
      archive: plan.archive,
    };
  } catch (err) {
    if (err.verifyFailed) {
      const shown = err.problems.slice(0, 50).map((p) => `  ${p}\n`);
      const more = err.problems.length > 50 ? `  ... and ${err.problems.length - 50} more\n` : "";
      return {
        ...NOT_WRITTEN,
        text: `${label}: ${plan.archive.label} does not match the offline tree: ${err.problems.length} problem(s)\n${shown.join("")}${more}`,
        failed: true,
      };
    }
    return { ...NOT_WRITTEN, text: `${label}: not written: ${err.message}\n`, failed: true };
  }
}

/**
 * Check, after the Gantt injection, that the offline tree still matches the
 * archive this build wrote: the same files, the same bytes in each but the
 * `mayDiffer` ones.
 *
 * @param {object} o
 * @param {{zip: Buffer | null, out: string | null, archive?: any}} o.archive  the task's result
 * @param {string} o.offlineRoot  the offline tree
 * @param {string[]} o.mayDiffer  the files the Gantt injection wrote, relative to the tree
 * @returns {Promise<{text: string, failed: boolean}>} "" when the archive was not written or matches
 */
export async function recheckOfflineArchive({ archive, offlineRoot, mayDiffer }) {
  if (!archive?.zip || !archive.out) return { text: "", failed: false };
  const { name: label, skip } = archive.archive;
  let problems;
  try {
    problems = await checkOfflineArchive({
      src: path.resolve(offlineRoot),
      zip: archive.out,
      mayDiffer,
      skip,
    });
  } catch (err) {
    return { text: `${label}: the offline tree could not be checked against it: ${err.message}\n`, failed: true };
  }
  if (problems.length === 0) return { text: "", failed: false };
  const shown = problems.slice(0, 50).map((p) => `  ${p}\n`);
  const more = problems.length > 50 ? `  ... and ${problems.length - 50} more\n` : "";
  return {
    text:
      `${label}: the offline tree on disk differs from the archive, beyond ${mayDiffer.join(" and ")}: ` +
      `${problems.length} problem(s)\n${shown.join("")}${more}`,
    failed: true,
  };
}
