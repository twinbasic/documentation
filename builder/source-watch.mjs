// Watches a source tree for the dev server (serve.mjs), without watching the output
// trees that are in it.
//
// A rebuild writes thousands of files under docs/_serve. With one recursive watch on
// docs/ they went through the same buffer as the author's edits, and on Windows it
// overflows: the system then drops what it held and says only that something changed,
// an event with no name. An edit saved during a rebuild was lost that way. So the root
// is watched alone, not recursively, and each folder in it that holds sources has a
// recursive watch of its own.
//
// The root's watch still hears that an output tree's own entry changed, so it too can
// lose names. To report that as a change would have each rebuild start the next, so
// the root's entries are then compared with what they were.

import { readdirSync, statSync } from "node:fs";
import { watch } from "node:fs/promises";
import path from "node:path";

const isFolder = (file) => statSync(file, { throwIfNoEntry: false })?.isDirectory() ?? false;

/**
 * Calls `onChange(name)` for each change under `folder`, `name` relative to it, or null
 * when the system lost the names. Ends when `signal` aborts, or when the folder is gone.
 */
export async function watchFolder(folder, { signal, onChange, recursive = true }) {
  try {
    for await (const { filename } of watch(folder, { recursive, signal })) onChange(filename ?? null);
  } catch (err) {
    // The system ends the watch of a folder that is deleted with an error.
    if (err.name !== "AbortError" && isFolder(folder)) throw err;
  }
}

/**
 * The same for the source tree at `root`, but for its folders that `ignored(name)` says
 * are none of the sources. A folder made in the root later is watched from then on. A null
 * name is only ever of a folder with sources in it.
 */
export async function watchSources(root, { signal, onChange, ignored }) {
  const watched = new Map();
  const failed = Promise.withResolvers();

  const add = (name) => {
    const own = new AbortController();
    watched.set(name, own);
    watchFolder(path.join(root, name), {
      signal: AbortSignal.any([signal, own.signal]),
      onChange: (rel) => onChange(rel === null ? null : path.join(name, rel)),
    })
      .catch(failed.reject)
      .finally(() => {
        if (watched.get(name) === own) watched.delete(name);
      });
  };

  // Each file in the root, and when it was written.
  const files = new Map();
  const written = (name) => statSync(path.join(root, name), { throwIfNoEntry: false })?.mtimeMs;

  const inRoot = (name) => {
    if (name === null) {
      const names = new Set([...readdirSync(root), ...files.keys(), ...watched.keys()]);
      for (const each of names) {
        const changed = watched.has(each) ? !isFolder(path.join(root, each)) : written(each) !== files.get(each);
        if (changed) inRoot(each);
      }
      return;
    }
    if (ignored(name)) return;
    if (isFolder(path.join(root, name))) {
      // Its own watch reports what changes in it.
      if (watched.has(name)) return;
      files.delete(name);
      add(name);
    } else {
      watched.get(name)?.abort();
      watched.delete(name);
      const at = written(name);
      if (at === undefined) files.delete(name);
      else files.set(name, at);
    }
    onChange(name);
  };

  const rootWatch = watchFolder(root, { signal, onChange: inRoot, recursive: false });
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (ignored(entry.name)) continue;
    if (!entry.isDirectory()) files.set(entry.name, written(entry.name));
    else if (!watched.has(entry.name)) add(entry.name);
  }
  await Promise.race([rootWatch, failed.promise]);
}
