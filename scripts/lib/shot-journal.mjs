// What a run of shoot_docs.mjs has changed on the machine and must put back, written down before
// each change, so that a run that was killed can be put back by the next (WIP.Screenshots.md,
// The journal).
//
// A run puts back what it changed as it ends: the add-ins' SaveSetting keys, the folders it
// made. A run that is killed does not, and under Drover a kill is an ordinary way for a run to end
// (a unit's wall limit, a lost Warden: WIP.md, Lanes). So each change is first written to a
// journal, one file a run, named for its process: an entry says how to put the change back, and
// goes once the run has put it back itself. A journal whose process has ended is a dead run's,
// and the next run to start puts back what its entries say, before it changes anything of its
// own; `shoot_docs.mjs --recover` does that alone.
//
// The journals are in the user's own temp folder (homeTemp, tb-registry.mjs), as the registry's
// record is, and not in the run's TEMP, which under Drover is the job's own and emptied with it.
//
// The rule for the add-ins' settings (owner, 2026-12-13: "Restore only when empty"): a dead run's
// snapshot is written back only when the key holds what the run left in it, which is nothing, or
// what the run last recorded there (`left`, after each job that loaded the add-in). Anything else
// was written since, by the user's own IDE perhaps, and stays, with a line that says so.
//
// Only a run with no other run of the tool alive puts back a dead run's journal: a live run has
// emptied the same keys, and putting the user's settings back under it would change its pictures.

import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { TOOL_ROOT } from "./shot-root.mjs";
import { alive, homeTemp, restoreKeys, snapshotKeys, tempRoots } from "./tb-registry.mjs";

/** The folder the journals are in. */
export const journalDir = () => path.join(homeTemp(), "tbshoot-docs-journal");

const fileOf = (dir, pid) => path.join(dir, `${pid}.json`);

// Written whole and renamed into place, so that a run killed while it writes leaves the journal
// before or after, never half of it.
function save(file, journal) {
  const temp = `${file}.${process.pid}.tmp`;
  writeFileSync(temp, JSON.stringify(journal));
  renameSync(temp, file);
}

/**
 * Starts this run's journal, in `dir`. Returns `{file, note(entry), update(id, fields), done(id),
 * close()}`: `note` writes an entry and returns its id, `update` changes an entry's fields,
 * `done` drops an entry the run has put back itself, and `close` removes the journal when it
 * holds no entry, else leaves it for the next run.
 */
export function openJournal({ dir = journalDir(), pid = process.pid, started = Date.now() } = {}) {
  mkdirSync(dir, { recursive: true });
  const file = fileOf(dir, pid);
  const journal = { pid, started, next: 1, entries: [] };
  save(file, journal);
  return {
    file,
    note(entry) {
      const id = journal.next++;
      journal.entries.push({ id, ...entry });
      save(file, journal);
      return id;
    },
    update(id, fields) {
      const entry = journal.entries.find((e) => e.id === id);
      if (!entry) return;
      Object.assign(entry, fields);
      save(file, journal);
    },
    done(id) {
      const before = journal.entries.length;
      journal.entries = journal.entries.filter((e) => e.id !== id);
      if (journal.entries.length !== before) save(file, journal);
    },
    close() {
      if (!journal.entries.length) rmSync(file, { force: true });
    },
    get entries() {
      return journal.entries;
    },
  };
}

// A key snapshot (snapshotKeys's `snap`) in one order, so that two of the same content compare
// equal: values and subkeys sorted by name, and a subkey that holds nothing left out, as a
// SaveSetting section with no setting holds none. Null for a key that holds nothing.
function canonical(snap) {
  if (!snap) return null;
  const values = [].concat(snap.values ?? []).toSorted((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const keys = []
    .concat(snap.keys ?? [])
    .map((k) => ({ name: k.name, snap: canonical(k.snap) }))
    .filter((k) => k.snap)
    .toSorted((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return values.length || keys.length ? { values, keys } : null;
}

/** Whether two key snapshots hold the same, an empty key the same as none. */
export const sameSnap = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

// The tool's folder as every checkout names it, `.claude\tbshots` (shot-root.mjs): a killed run of
// another worktree names its own, which may be gone by now.
const TOOL_TAIL = path.join(path.basename(path.dirname(TOOL_ROOT)), path.basename(TOOL_ROOT)).toLowerCase();

/**
 * Whether `p` is a folder a dead run's entry may remove: a checkout's tool folder or a folder in
 * it, or a folder inside a temp folder (not the temp folder itself). Nothing else, so that an
 * entry written wrong, or by hand, cannot take a folder of the user's.
 */
export function removable(p, temps = tempRoots()) {
  const r = path.resolve(p);
  const lower = r.toLowerCase();
  const at = lower.indexOf(path.sep + TOOL_TAIL);
  if (at >= 0) {
    const after = lower.slice(at + 1 + TOOL_TAIL.length);
    if (after === "" || after.startsWith(path.sep)) return true;
  }
  return temps.some((t) => {
    const rel = path.relative(path.resolve(t), r);
    return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
  });
}

/** What putting back an entry uses, the real registry and file system by default; a test passes its own. */
export const REAL = {
  snapshotKeys,
  restoreKeys,
  exists: existsSync,
  remove: (p) => rmSync(p, { recursive: true, force: true }),
  removable: (p) => removable(p),
};

/**
 * Puts back what one entry of a dead run's journal says, and returns a line that says what was
 * done; throws when it could not be put back.
 *
 *   settings  {snapshot, left}: each key of `snapshot` (snapshotKeys's) written back when it holds
 *             nothing, or what the run left (`left`, a snapshot of the same keys); else left as is
 *   remove    {path}: the folder removed, when it is one a run may remove
 */
export function putBack(entry, ops = REAL) {
  if (entry.kind === "settings") {
    const said = [];
    for (const key of entry.snapshot) {
      const [now] = ops.snapshotKeys([key.path]);
      const left = (entry.left ?? []).find((k) => k.path === key.path);
      if (sameSnap(now.snap, key.snap)) said.push(`${key.path}: as it was`);
      else if (!canonical(now.snap) || (left && sameSnap(now.snap, left.snap))) {
        ops.restoreKeys([key]);
        said.push(`${key.path}: put back`);
      } else said.push(`${key.path}: left as it is, since it holds what the run did not leave in it`);
    }
    return `the add-ins' settings: ${said.join("; ")}`;
  }
  if (entry.kind === "remove") {
    if (!ops.removable(entry.path)) throw new Error(`refusing to remove ${entry.path}: not a folder of the tool's`);
    if (!ops.exists(entry.path)) return `${entry.path}: not there`;
    ops.remove(entry.path);
    return `${entry.path}: removed`;
  }
  throw new Error(`an entry of an unknown kind: ${JSON.stringify(entry.kind)}`);
}

/**
 * Puts back what the journals of dead runs in `dir` say, each journal's entries last first, and
 * removes each journal whose entries all went back; an entry that could not is kept, for the
 * next run. Does nothing while another run of the tool is alive: it says which.
 *
 * @returns {{waiting: number[], recovered: {pid: number, lines: string[]}[], failed: string[]}}
 */
export function recoverDead({ dir = journalDir(), self = process.pid, isAlive = alive, ops = REAL } = {}) {
  const result = { waiting: [], recovered: [], failed: [] };
  if (!existsSync(dir)) return result;
  const journals = [];
  for (const name of readdirSync(dir)) {
    const m = /^(\d+)\.json$/.exec(name);
    if (!m || Number(m[1]) === self) continue;
    const file = path.join(dir, name);
    let journal;
    try {
      journal = JSON.parse(readFileSync(file, "utf8"));
    } catch (e) {
      result.failed.push(`${file} could not be read: ${e.message}`);
      continue;
    }
    if (isAlive(journal.pid)) result.waiting.push(journal.pid);
    else journals.push({ file, journal });
  }
  if (result.waiting.length) return result;
  for (const { file, journal } of journals.toSorted((a, b) => a.journal.started - b.journal.started)) {
    const lines = [];
    const kept = [];
    for (const entry of [...journal.entries].reverse()) {
      try {
        lines.push(putBack(entry, ops));
      } catch (e) {
        kept.unshift(entry);
        result.failed.push(`run ${journal.pid}: ${e.message}`);
      }
    }
    if (kept.length) save(file, { ...journal, entries: kept });
    else rmSync(file, { force: true });
    result.recovered.push({ pid: journal.pid, lines });
  }
  return result;
}
