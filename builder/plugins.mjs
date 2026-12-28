// The site's plug-ins (WIP.Engine.md, phase 4): the modules that _config.yml's
// `plugins:` names, each a path relative to the project root. A plug-in adds
// tasks to the build's graph and its part of the build's summary; the engine
// never imports one by name.
//
//     plugins:
//       - plugins/twinbasic/plugin.mjs
//
// A plug-in's module default-exports an object:
//
//     export default {
//       name: "twinbasic",
//       tasks: { someTask: { expected: [...], runOnMain: true, ganttSection: "Write",
//                            beforeCheck: true, execute(inputs, ctx, state) {...}, submit() {} } },
//       report({ results, config, srcRoot, opts }) { ...; return failed; },
//       async guard({ results, config, srcRoot, opts, baseline }) { ...; return failed; },
//     };
//
// A task is defined as the engine's own are in tbdocs.mjs's TASKS
// (Extending.md, "Adding a pipeline task"), and names its chart section with
// `ganttSection`. Three more keys place it in the engine's graph:
//
//   beforeCheck: true     checkReport waits for it: a task that writes a file
//                         the check's index audit reads must be done before
//                         the audit runs.
//   searchSymbols: true   searchEntries waits for it, and joins the `symbols`
//                         of its output onto the search entries
//                         (search.mjs, joinSymbolsToEntries).
//   declaredBefore: id    it is declared just before the engine's task `id`,
//                         not after every engine task. The main thread takes
//                         the first ready task in declaration order, so a
//                         main-thread task on the way to the search index
//                         names searchEntries here, or the lanes wait for it.
//
// `report` prints its lines of the summary after the build, and returns true
// when the build is to fail. `guard` runs after the engine's page-count guard
// at the end of the build, with `baseline` the guard's own settings (`src`,
// the source tree relative to the project root; `write`, whether a baseline may
// be written; `heldBack`, why not), and returns true when the build is to fail.
//
// The graph is read before the scheduler starts, so the list is read from
// _config.yml then, by readSiteConfig; the config task takes the same object
// rather than reading the file again.

import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import yaml from "js-yaml";
import { PROJECT_ROOT } from "./project-root.mjs";

/**
 * @typedef {object} PluginTask
 * @property {string[]} expected
 * @property {string} [ganttSection]
 * @property {boolean} [beforeCheck]
 * @property {boolean} [searchSymbols]
 * @property {string} [declaredBefore]
 */

/**
 * @typedef {object} Plugin
 * @property {string} name
 * @property {Record<string, PluginTask>} [tasks]
 * @property {(o: { results: Map<string, any>, config: any, srcRoot: string, opts: any }) => boolean | void} [report]
 * @property {(o: { results: Map<string, any>, config: any, srcRoot: string, opts: any,
 *   baseline: { src: string, write: boolean, heldBack: string } }) => Promise<boolean | void>} [guard]
 */

/** The source tree's _config.yml, parsed. */
export async function readSiteConfig(srcRoot) {
  return yaml.load(await fs.readFile(path.join(srcRoot, "_config.yml"), "utf8"));
}

/**
 * The plug-ins `config.plugins` names, in its order.
 * @returns {Promise<Plugin[]>}
 */
export async function loadPlugins(config, root = PROJECT_ROOT) {
  const list = config?.plugins ?? [];
  if (!Array.isArray(list)) throw new Error("_config.yml: plugins: must be a list of module paths");
  const plugins = [];
  const names = new Set();
  for (const rel of list) {
    if (typeof rel !== "string" || !rel) throw new Error(`_config.yml: plugins: ${JSON.stringify(rel)} is not a path`);
    const mod = await import(pathToFileURL(path.resolve(root, rel)).href);
    const plugin = mod.default;
    if (!plugin || typeof plugin !== "object" || typeof plugin.name !== "string" || !plugin.name) {
      throw new Error(`plug-in ${rel}: its module must default-export an object with a name`);
    }
    if (names.has(plugin.name)) throw new Error(`plug-in ${rel}: a plug-in named ${plugin.name} is already loaded`);
    names.add(plugin.name);
    plugins.push(plugin);
  }
  return plugins;
}

/**
 * The engine's tasks with the plug-ins' added: a task of the same name as
 * another is refused; each is declared after the engine's tasks, or just before
 * the one its declaredBefore names; checkReport waits for every task marked
 * beforeCheck, and searchEntries for every task marked searchSymbols. The
 * engine's own object is not changed.
 */
export function composeTasks(tasks, plugins) {
  const added = new Map();
  const before = new Map();
  const waitsFor = { checkReport: [], searchEntries: [] };
  for (const plugin of plugins) {
    for (const [id, def] of Object.entries(plugin.tasks ?? {})) {
      if (Object.hasOwn(tasks, id) || added.has(id)) {
        throw new Error(`plug-in ${plugin.name}: a task named ${id} already exists`);
      }
      if (!def.ganttSection) throw new Error(`plug-in ${plugin.name}: task ${id} names no ganttSection`);
      const { beforeCheck, searchSymbols, declaredBefore, ...task } = def;
      if (declaredBefore !== undefined) {
        if (!Object.hasOwn(tasks, declaredBefore)) {
          throw new Error(
            `plug-in ${plugin.name}: task ${id} is declaredBefore ${declaredBefore}, which is no task of the engine`,
          );
        }
        before.set(declaredBefore, [...(before.get(declaredBefore) ?? []), id]);
      }
      added.set(id, task);
      if (beforeCheck) waitsFor.checkReport.push(id);
      if (searchSymbols) waitsFor.searchEntries.push(id);
    }
  }
  const all = {};
  for (const [id, task] of Object.entries(tasks)) {
    for (const early of before.get(id) ?? []) all[early] = added.get(early);
    all[id] = task;
  }
  for (const [id, task] of added) if (!Object.hasOwn(all, id)) all[id] = task;
  for (const [target, ids] of Object.entries(waitsFor)) {
    if (!ids.length) continue;
    if (!all[target]) throw new Error(`plug-ins: a task waits to come before ${target}, and there is no ${target}`);
    all[target] = { ...all[target], expected: [...all[target].expected, ...ids] };
  }
  return all;
}
