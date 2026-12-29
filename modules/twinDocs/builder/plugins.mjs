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
//       async check({ root, config, srcRoot, opts }) { ...; return failed; },
//       lane: new URL("./lane.mjs", import.meta.url).href,
//       render: new URL("./render.mjs", import.meta.url).href,
//       markdown: new URL("./markdown.mjs", import.meta.url).href,
//       pageUrls({ pages, config }) { return new Map(pages.map((p) => [p, `/${p.frontmatter.slug}/`])); },
//       pageData({ pages }) { return new Map(pages.map((p) => [p, { some: "value" }])); },
//       broadcast(config) { return { someKey: config.some_setting ?? null }; },
//       packs: { task: "packSome", rels({ config, srcRoot }) {...},
//                texts: { someRows({ packed, config, srcRoot, link, size }) { return "| a | b |"; } } },
//       async refuseArchive({ root, skip }) { return "why, ending in a newline" or null; },
//       onlineFiles({ config, srcRoot }) { return [{ rel: "some/file.json", unsized: "why" }]; },
//       counts({ pages, staticFiles }) { return { someName: pages.length }; },
//       llmsNote({ config, url }) { return `For names, read ${url("/some/file.json")}.`; },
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
//                         (search.mjs, joinSymbolsToEntries): each
//                         { name, container, url, primary }, `container` the
//                         name it is a member of, or none, and `primary` true
//                         when a reader who types the name most likely wants
//                         this one, which the search then ranks first.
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
// `check` is the site's own check of what was built, run with --check alone, after
// the engine's: `root` is the online tree, whole and as it stays, on disk. It prints
// what it found, and returns true when the build is to fail.
//
// Work on the lanes:
//
//   lane        the URL of a module whose default export maps a lane handler's
//               name to `async (taskIdx, lane) => output`; a task of the
//               plug-in, or a fanOut of its, names one in `handler`. `lane` is
//               `{ ctx, lane, taskData, fanOutPayload }` as the lane has them
//               (cpu-worker.mjs). The ids follow the engine's (laneHandlers),
//               the lanes are sent the list with each build's init, and a lane
//               imports the module the first time it runs one of its handlers.
//               Keep its imports lazy: a lane loads it on its own.
//   render      the URL of a module that takes part in the render of each page.
//               Its default export's `page(p) => object | undefined` is called
//               on the lane that rendered page `p`, with its renderedContent
//               and before it leaves the lane; what it returns is, on the main
//               thread, `pluginData[<the plug-in's name>]` of the page, from
//               the page's render on, so for every task that waits for
//               renderJoin. Work that reads each page's HTML belongs here, not
//               on the main thread. Its `calloutLabel(text, page) =>
//               { tags, error }` reads the rest of a callout's `> [!NOTE]` line,
//               "" when it has none: `tags` are the texts drawn beside the
//               callout's title, and an `error` stops the build and names the
//               callout; `page` is undefined for a caller that renders no page
//               (a tool or a test). One plug-in at most has it (render.mjs,
//               rewriteAdmonitions). Its `boxes`, `{ name: "css-class" }`,
//               are boxes with a title, written `> [!NAME] title` as a callout
//               is (render.mjs, titledBox); the site's stylesheet draws the
//               class, and the book sets every box alike. Every lane imports
//               the module before its first page.
//   markdown    the URL of a module whose default export is `(md, { config }) => void`:
//               it puts the site's own markdown-it rules on a parser that has
//               every rule of the engine's (render.mjs, useMarkdownModules). A
//               rule finds its page in `env.page`. Each lane calls it for the
//               parser it renders with, and markdownInit for the main thread's,
//               which decides what is code and renders the book's own texts.
//               Its `copy(text, page) => text`, a named export, changes what the
//               page's markdown copy says (markdown-copy.mjs), for a rule whose
//               source other readers of markdown do not know. `text` is the source
//               with each piece of code in it as a placeholder, a code span between
//               two NULs, to be kept as it is; the links are resolved after it.
//   pageData    ({ pages }) => Map<page, object>: what a page's render needs
//               that its own source does not hold, called on the main thread
//               before the pages go to the lanes; each object is the page's
//               `pluginData[<the plug-in's name>]` there, and what `page`
//               returns is added to it.
//   broadcast   (config) => { key: value }: each value is sent to every lane
//               from the config task's submit, before any lane task can start,
//               and a handler reads it with `lane.taskData(key)` and
//               unpackShared (sab-broadcast.mjs).
//
// And the files a plug-in packs in memory for the online tree, whose sizes a
// page may state ({{tbdocs:size:...}}, counts.mjs):
//
//   packs       { task, rels, texts }: `task` is the plug-in's task that packs
//               them, whose output is `{ packed: [{ rel, bytes, ... }] }`, or
//               `{ failed: true, error }`; downloadSizes waits for it.
//               `rels({ config, srcRoot })` names their paths in the online
//               tree before it runs, for markdownInit's placeholders and
//               dispatch's index. Each of `texts` is the text
//               `{{tbdocs:<name>}}` stands for in a page's source, made of the
//               `packed` files once for each page that holds it, on the main
//               thread: `link(sitePath)` is the path relative to that page,
//               `size(bytes)` as {{tbdocs:size:...}} states one
//               (counts.mjs, packedDownloads). One plug-in at most packs.
//
// And the offline archive (offline_archive:, offline-archive-step.mjs):
//
//   refuseArchive  async ({ root, skip }) => why | null, asked by archivePlan
//               before it plans the archive: `root` the offline tree, `skip`
//               the test of the files the archive leaves out. A reason fails
//               the build, and the archive is not written.
//
// And the pages' URLs, for a site whose frontmatter does not give them:
//
//   pageUrls    ({ pages, config }) => Map<page, url | null>, called once by discover
//               with every page, before anything else reads one. The url is the
//               page's `permalink`, in place of its frontmatter's or of the one its
//               file's path gives, and null leaves the page out of the site, as a
//               draft. A page the map does not hold keeps what it has. One plug-in
//               at most gives a page its URL.
//
// And the site's own named counts:
//
//   counts      ({ pages, staticFiles }) => { name: number }: each is
//               `{{tbdocs:<name>}}` in prose (counts.mjs), a derivation over
//               what discover read, called by markdownInit before any page
//               renders. A name the engine or another plug-in has is refused.
//
// And the files a plug-in's tasks write into the online tree alone:
//
//   onlineFiles ({ config, srcRoot }) => [{ rel, unsized }]: each file's path in
//               the online tree, known before any task of the plug-in runs. The
//               paths join the tree's index (check-tree.mjs), which the link
//               check reads, and the publish allowlist exempts them by path
//               (publish-policy.mjs). A task that writes one is beforeCheck.
//               `unsized` is why a page cannot state the file's size
//               ({{tbdocs:size:...}}): the file is written after the pages render.
//               Naming sitemap.xml, robots.txt or llms.txt puts the plug-in's file
//               in place of the engine's, which is then not written; the link
//               check does not read a plug-in's sitemap.xml.
//   llmsNote    ({ config, url }) => string: sentences for the paragraph of
//               llms.txt above its lists (llms-txt.mjs), on one line; `url`
//               makes a site path absolute.
//
// And the plug-in's own options on the build's command line (command-line.mjs):
//
//   options     { "option-name": { type, value, help } }: `type` is "boolean" or
//               "string", `value` is what --help calls a string's value, and
//               `help` describes the option there. One that was given is in the
//               `opts` of report, guard and the tasks' ctx under its name in
//               camel case, `true` or its text; one that was not is absent.
//
// The graph is read before the scheduler starts, so the list is read from
// _config.yml then, by readSiteConfig; the config task takes the same object
// rather than reading the file again.

import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import yaml from "js-yaml";
import { checkPluginOptions } from "./command-line.mjs";
import { permalinkToDestPath } from "./paths.mjs";
import { PROJECT_ROOT } from "./project-root.mjs";
import { HANDLERS, PLUGIN_HANDLER_BASE } from "./sab-scheduler.mjs";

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
 * @property {(o: { root: string, config: any, srcRoot: string, opts: any }) => Promise<boolean | void> | boolean | void} [check]
 * @property {string} [lane]
 * @property {string} [render]
 * @property {string} [markdown]
 * @property {(o: { pages: any[], config: any }) => Map<any, string | null>} [pageUrls]
 * @property {(o: { pages: any[] }) => Map<any, object>} [pageData]
 * @property {(config: any) => Record<string, unknown>} [broadcast]
 * @property {{ task: string, rels: (o: { config: any, srcRoot: string }) => string[],
 *   texts?: Record<string, (o: { packed: any[], config: any, srcRoot: string,
 *     link: (sitePath: string) => string, size: (bytes: number) => string }) => string> }} [packs]
 * @property {(o: { root: string, skip: (name: string) => boolean }) => Promise<string | null>} [refuseArchive]
 * @property {(o: { config: any, srcRoot: string }) => { rel: string, unsized: string }[]} [onlineFiles]
 * @property {(o: { pages: any[], staticFiles: any[] }) => Record<string, number>} [counts]
 * @property {(o: { config: any, url: (sitePath: string) => string }) => string} [llmsNote]
 * @property {Record<string, { type: "boolean" | "string", value?: string, help: string }>} [options]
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
  checkPluginOptions(plugins);
  if (plugins.filter((p) => p.packs).length > 1) throw new Error("plug-ins: more than one plug-in packs files");
  return plugins;
}

/**
 * The plug-ins' lane handlers: `ids`, each handler's name and id, from
 * PLUGIN_HANDLER_BASE up (sab-scheduler.mjs, setPluginHandlers), and
 * `modules`, what a lane is sent with a build's init: each lane module's URL
 * and its handlers' ids. Each module is imported here for its names; a name the
 * engine or another plug-in has is refused.
 *
 * @returns {Promise<{ ids: Record<string, number>, modules: { url: string, ids: Record<string, number> }[] }>}
 */
export async function laneHandlers(plugins) {
  const ids = {};
  const modules = [];
  let next = PLUGIN_HANDLER_BASE;
  for (const plugin of plugins) {
    if (!plugin.lane) continue;
    const handlers = (await import(plugin.lane)).default ?? {};
    const own = {};
    for (const [name, fn] of Object.entries(handlers)) {
      if (typeof fn !== "function") throw new Error(`plug-in ${plugin.name}: lane handler ${name} is not a function`);
      if (Object.hasOwn(HANDLERS, name) || Object.hasOwn(ids, name)) {
        throw new Error(`plug-in ${plugin.name}: a lane handler named ${name} already exists`);
      }
      ids[name] = own[name] = next++;
    }
    modules.push({ url: plugin.lane, ids: own });
  }
  return { ids, modules };
}

/**
 * The files the plug-ins' tasks write into the online tree alone (onlineFiles),
 * in the plug-ins' order. A path two of them name is refused.
 */
export function onlineFilesOf(plugins, { config, srcRoot }) {
  const files = new Map();
  for (const plugin of plugins) {
    for (const { rel, unsized } of plugin.onlineFiles?.({ config, srcRoot }) ?? []) {
      if (files.has(rel)) throw new Error(`plug-in ${plugin.name}: ${rel} is already another online file`);
      if (!unsized) throw new Error(`plug-in ${plugin.name}: online file ${rel} does not say why it is unsized`);
      files.set(rel, { rel, unsized });
    }
  }
  return [...files.values()];
}

/**
 * The pages, each with the URL a plug-in gives it (pageUrls), without those a
 * plug-in leaves out. A page given one is marked `urlGiven`, since its
 * frontmatter then need not hold a permalink (nav.mjs, validatePermalinks).
 */
export function givePageUrls(plugins, pages, config) {
  const by = new Map();
  const known = new Set(pages);
  for (const plugin of plugins) {
    for (const [page, url] of plugin.pageUrls?.({ pages, config }) ?? []) {
      if (!known.has(page)) throw new Error(`plug-in ${plugin.name}: pageUrls names a page the site does not have`);
      if (by.has(page)) {
        throw new Error(`plug-in ${plugin.name}: ${by.get(page).name} already gives ${page.srcRel} its URL`);
      }
      if (url !== null && (typeof url !== "string" || !url.startsWith("/"))) {
        throw new Error(
          `plug-in ${plugin.name}: the URL of ${page.srcRel}, ${JSON.stringify(url)}, does not start with /`,
        );
      }
      by.set(page, { name: plugin.name, url });
    }
  }
  if (!by.size) return pages;
  const kept = [];
  for (const page of pages) {
    const given = by.get(page);
    if (given?.url === null) continue;
    if (given) {
      page.permalink = given.url;
      page.destPath = permalinkToDestPath(given.url);
      page.urlGiven = true;
    }
    kept.push(page);
  }
  return kept;
}

/** The plug-ins' markdown modules (markdown), as render.mjs's useMarkdownModules takes them. */
export const markdownModulesOf = (plugins) =>
  plugins.filter((p) => p.markdown).map((p) => ({ name: p.name, url: p.markdown }));

/** Runs every plug-in's `check`, each to its end; true when one of them failed. */
export async function checkByPlugins(plugins, tree) {
  let failed = false;
  for (const plugin of plugins) if (await plugin.check?.(tree)) failed = true;
  return failed;
}

/** The plug-in that packs files (packs), or null. */
export const packerOf = (plugins) => plugins.find((p) => p.packs) ?? null;

/**
 * The engine's tasks with the plug-ins' added: a task of the same name as
 * another is refused; each is declared after the engine's tasks, or just before
 * the one its declaredBefore names; checkReport waits for every task marked
 * beforeCheck, searchEntries for every task marked searchSymbols, and
 * downloadSizes for the task that packs files (packs). The engine's own object
 * is not changed.
 */
export function composeTasks(tasks, plugins) {
  const added = new Map();
  const before = new Map();
  const waitsFor = { checkReport: [], searchEntries: [], downloadSizes: [] };
  const packer = packerOf(plugins);
  if (packer) {
    if (!Object.hasOwn(packer.tasks ?? {}, packer.packs.task)) {
      throw new Error(`plug-in ${packer.name}: packs names ${packer.packs.task}, which is no task of its`);
    }
    waitsFor.downloadSizes.push(packer.packs.task);
  }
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
