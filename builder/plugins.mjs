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
//       report({ results, config, srcRoot }) { ...; return failed; },
//     };
//
// A task is defined as the engine's own are in tbdocs.mjs's TASKS
// (Extending.md, "Adding a pipeline task"), and names its chart section with
// `ganttSection`. `beforeCheck: true` makes checkReport wait for it: a task
// that writes a file the check's index audit reads must be done before the
// audit runs. `report` prints its lines of the summary after the build, and
// returns true when the build is to fail.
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
 */

/**
 * @typedef {object} Plugin
 * @property {string} name
 * @property {Record<string, PluginTask>} [tasks]
 * @property {(o: { results: Map<string, any>, config: any, srcRoot: string }) => boolean | void} [report]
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
 * another is refused, and checkReport waits for every task marked beforeCheck.
 * The engine's own object is not changed.
 */
export function composeTasks(tasks, plugins) {
  const all = { ...tasks };
  const beforeCheck = [];
  for (const plugin of plugins) {
    for (const [id, def] of Object.entries(plugin.tasks ?? {})) {
      if (Object.hasOwn(all, id)) throw new Error(`plug-in ${plugin.name}: a task named ${id} already exists`);
      if (!def.ganttSection) throw new Error(`plug-in ${plugin.name}: task ${id} names no ganttSection`);
      const { beforeCheck: waits, ...task } = def;
      all[id] = task;
      if (waits) beforeCheck.push(id);
    }
  }
  if (beforeCheck.length) {
    if (!all.checkReport) throw new Error("plug-ins: a task is marked beforeCheck, and there is no checkReport");
    all.checkReport = { ...all.checkReport, expected: [...all.checkReport.expected, ...beforeCheck] };
  }
  return all;
}
