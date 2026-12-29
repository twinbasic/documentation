// The drift guard builder/page-baseline.mjs and plugins/twinbasic/symbol-baseline.mjs
// share. A committed JSON file records what the last build of the
// documentation published, and each build compares what it publishes with it:
//
//   something lost     the build fails and names it
//   something gained   the file is rewritten, and the changed file turns up in
//                      `git status` to be committed with what gained it
//
// A loss fails the build even when it is meant; accepting one is a flagged
// run, `--update-<name>-baseline`, which puts the file in the same commit as
// the change. Each guard's module says why its figures are guarded, and gives
// checkBaseline what to compare.
//
// Three restrictions on the write, all deliberate, decided by baselineWrites:
//
//   - **CI never writes.** A CI run that rewrote a baseline would bless the
//     loss it was asked to catch. It compares, and an absent file is a failure
//     there rather than a bootstrap: the guard's own artifact going missing is
//     a regression of the guard.
//   - **`--serve` never writes.** Its watcher rebuilds on every save under
//     `docs/`, so a page half-deleted in an editor would ratchet a baseline
//     down and a half-added one would ratchet it up. The comparison still
//     runs, so the console still says what happened.
//   - **Only a build into the default tree writes**, the source tree's own
//     `_site`, as a build with no `--dest` writes it. A build into another `--dest` is someone's private copy:
//     compare_trees builds two, and agents working side by side each build
//     into a folder of their own. Each of those rewriting the committed file
//     left every other checkout with a change to undo after every build. It
//     still compares, and says what a build into the default tree would
//     record. The offline archive (offline-archive-step.mjs) has the same rule.
//
// **A baseline describes one source tree, and its file says which** (`src`).
// A build of another tree that finds the file, a copy of the site or a fixture
// that names the same one, is skipped in silence rather than measured against
// figures that were never about it.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PROJECT_ROOT } from "./project-root.mjs";

// A file as the messages name it: from the project root, with forward slashes.
const named = (file) =>
  path.relative(PROJECT_ROOT, file instanceof URL ? fileURLToPath(file) : path.resolve(file)).replaceAll(path.sep, "/");

/**
 * May this build rewrite the committed files it compares with (the page
 * baseline, and what the plug-ins' guards keep)?
 *
 * @param {object} o
 * @param {string} o.srcRoot   the source tree this build reads, absolute
 * @param {string} o.destRoot  the online tree this build writes, absolute
 * @param {boolean} [o.ci]     the build runs under CI ($CI set)
 * @param {boolean} [o.serve]  the build is a `--serve` rebuild
 * @param {boolean} [o.dryRun] the build writes nothing
 * @returns {{write: boolean, heldBack: string}} `heldBack` says why a change
 *   is not written when the destination is the reason, "" otherwise: CI and
 *   `--serve` compare without a word about it
 */
export function baselineWrites({ srcRoot, destRoot, ci = false, serve = false, dryRun = false }) {
  if (ci || serve || dryRun) return { write: false, heldBack: "" };
  // Windows paths compare without case, which path.relative allows for.
  if (path.relative(path.resolve(destRoot), path.join(srcRoot, "_site")) === "") return { write: true, heldBack: "" };
  return { write: false, heldBack: `built into ${named(destRoot)}` };
}

async function readBaseline(file) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw err;
  }
}

// Two-space indent, one value to a line and a trailing newline, so a diff of
// the file reads as the figures or URLs that changed rather than as a
// rewritten blob.
async function writeBaseline(file, record) {
  await writeFile(file, `${JSON.stringify(record, null, 2)}\n`, "utf8");
}

// The commands that accept a loss, as a failure gives them. Relative, because
// that is how someone runs them. `--check-audit-index` is part of the command:
// it implies `--check`, and build.bat passes it on every build, so the bare
// `--src docs` form would hand the reader a build with no link or integrity
// check, on the change most likely to have broken links. Both forms are given
// because the wrapper is Windows-only and the docs are not.
function acceptCommands(name, src) {
  return (
    `         build.bat --update-${name}-baseline\n` +
    `         node ${named(new URL("./tbdocs.mjs", import.meta.url))} --src ${src} --check-audit-index --update-${name}-baseline\n`
  );
}

/**
 * Compare this build's record with the committed baseline.
 *
 * @param {object} guard  what is compared, and the words for it
 * @param {string} guard.name  "page" or "symbol": what the messages call the
 *        baseline, and --update-<name>-baseline accepts a loss
 * @param {string} guard.missing  the rest of the sentence that says the file
 *        is missing: what goes unchecked without it
 * @param {(record: object) => string} guard.created  the figures a new file holds
 * @param {(baseline: object|null, record: object) => string} guard.updated
 *        what a forced write changed; `baseline` is null when there was none
 * @param {(baseline: object, record: object) => string} guard.lost  the
 *        failure's text, up to the commands, or "" when nothing is lost
 * @param {(baseline: object, record: object) => string} guard.gained  what was
 *        gained, or "" when nothing was
 * @param {object} o
 * @param {object} o.record  what this build publishes, as the file holds it;
 *        its `src` is this build's source tree, from the project root with
 *        forward slashes, and a file that records another is skipped
 * @param {boolean} o.write  may the file be rewritten? (baselineWrites: false
 *        under CI, --serve and --dry-run, and for another --dest)
 * @param {string} [o.heldBack]  why it may not, said beside a gain that is not
 *        written; "" says nothing
 * @param {boolean} [o.force]  write it whatever changed (--update-<name>-baseline)
 * @param {URL|string} o.file  the file to read and write
 * @returns {Promise<{failed: boolean, text: string}>}
 */
export async function checkBaseline(guard, { record, write, heldBack = "", force = false, file }) {
  const baseline = await readBaseline(file);
  if (baseline && baseline.src !== record.src) return { failed: false, text: "" };

  if (force) {
    await writeBaseline(file, record);
    return { failed: false, text: `${guard.name} baseline updated: ${guard.updated(baseline, record)}\n` };
  }

  if (!baseline) {
    if (!write) {
      return {
        failed: true,
        text:
          `ERROR: ${named(file)} is missing, ${guard.missing}` +
          "       Restore it from git, or regenerate it with:\n" +
          acceptCommands(guard.name, record.src),
      };
    }
    await writeBaseline(file, record);
    return { failed: false, text: `${guard.name} baseline created: ${guard.created(record)}\n` };
  }

  const lost = guard.lost(baseline, record);
  if (lost) return { failed: true, text: lost + acceptCommands(guard.name, record.src) };

  const gained = guard.gained(baseline, record);
  if (gained && write) {
    await writeBaseline(file, record);
    return {
      failed: false,
      text: `${guard.name} baseline raised: ${gained} (commit ${named(file)})\n`,
    };
  }
  if (gained && heldBack) {
    return {
      failed: false,
      text: `${guard.name} baseline not raised: ${gained} (${heldBack}; a build into ${record.src}/_site records it)\n`,
    };
  }
  return { failed: false, text: "" };
}
