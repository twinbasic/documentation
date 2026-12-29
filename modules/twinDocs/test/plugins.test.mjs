// Unit tests for builder/plugins.mjs, the plug-in interface (Extending.md, "Writing a
// plug-in"): how the plug-ins _config.yml names are loaded and refused, where their
// tasks go in the build's graph, the ids of their lane handlers, and the files they
// say they write. The plug-ins are the tests' own, in a temporary folder. No build, no
// browser.
//
//     node --test test/plugins.test.mjs

import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, test } from "node:test";
import { pathToFileURL } from "node:url";
import {
  checkByPlugins,
  composeTasks,
  givePageUrls,
  laneHandlers,
  loadPlugins,
  onlineFilesOf,
  packerOf,
} from "../builder/plugins.mjs";
import { computeNav } from "../builder/nav.mjs";
import { HANDLERS, PLUGIN_HANDLER_BASE } from "../builder/sab-scheduler.mjs";

const root = mkdtempSync(path.join(tmpdir(), "tb-plugins-"));
after(() => rmSync(root, { recursive: true, force: true }));
let made = 0;
/** Writes a module of `source` and returns its name, relative to `root`. */
const moduleOf = (source) => {
  const name = `m${made++}.mjs`;
  writeFileSync(path.join(root, name), source);
  return name;
};
const urlOf = (source) => pathToFileURL(path.join(root, moduleOf(source))).href;

describe("loadPlugins", () => {
  const load = (...plugins) => loadPlugins({ plugins }, root);

  test("a site that names none has none", async () => {
    assert.deepEqual(await loadPlugins({}, root), []);
    assert.deepEqual(await loadPlugins(null, root), []);
  });

  test("the plug-ins come in the config's order", async () => {
    const [a, b] = [moduleOf('export default { name: "a" };'), moduleOf('export default { name: "b" };')];
    assert.deepEqual(
      (await load(b, a)).map((p) => p.name),
      ["b", "a"],
    );
  });

  test("a list, path, module, name, packer or option that is not in order is refused", async () => {
    const a = moduleOf('export default { name: "a" };');
    const packer = (name) => moduleOf(`export default { name: "${name}", packs: { task: "t", rels: () => [] } };`);
    await assert.rejects(loadPlugins({ plugins: a }, root), /must be a list of module paths/);
    await assert.rejects(load(7), /7 is not a path/);
    await assert.rejects(load("absent.mjs"), { code: "ERR_MODULE_NOT_FOUND" });
    await assert.rejects(load(moduleOf("export const name = 1;")), /must default-export an object with a name/);
    await assert.rejects(load(a, moduleOf('export default { name: "a" };')), /a plug-in named a is already loaded/);
    await assert.rejects(load(packer("x"), packer("y")), /more than one plug-in packs files/);
    await assert.rejects(
      load(moduleOf('export default { name: "o", options: { check: { type: "boolean", help: "x" } } };')),
      /option --check already has a meaning/,
    );
  });
});

describe("composeTasks", () => {
  const engine = () => ({
    first: { expected: [] },
    searchEntries: { expected: ["first"] },
    downloadSizes: { expected: ["first"] },
    checkReport: { expected: ["searchEntries"] },
  });
  const task = (keys = {}) => ({ expected: ["first"], ganttSection: "Write", ...keys });

  test("a task goes after the engine's, or just before the one it names, in the order written", () => {
    const tasks = {
      late: task(),
      early: task({ declaredBefore: "searchEntries" }),
      early2: task({ declaredBefore: "searchEntries" }),
    };
    assert.deepEqual(Object.keys(composeTasks(engine(), [{ name: "p", tasks }])), [
      "first",
      "early",
      "early2",
      "searchEntries",
      "downloadSizes",
      "checkReport",
      "late",
    ]);
  });

  test("the engine's tasks wait for those marked, and the marks do not reach the graph", () => {
    const own = engine();
    const all = composeTasks(own, [
      { name: "p", tasks: { file: task({ beforeCheck: true }), names: task({ searchSymbols: true }) } },
      { name: "q", tasks: { pack: task() }, packs: { task: "pack" } },
    ]);
    assert.deepEqual(all.checkReport.expected, ["searchEntries", "file"]);
    assert.deepEqual(all.searchEntries.expected, ["first", "names"]);
    assert.deepEqual(all.downloadSizes.expected, ["first", "pack"]);
    assert.deepEqual(all.file, task());
    assert.deepEqual(own, engine(), "the engine's own graph was changed");
  });

  test("a clash, a task in no chart section, an unknown neighbour and an unknown packing task are refused", () => {
    const of = (tasks, more) => () => composeTasks(engine(), [{ name: "p", tasks, ...more }]);
    assert.throws(of({ first: task() }), /plug-in p: a task named first already exists/);
    assert.throws(of({ x: { expected: [] } }), /plug-in p: task x names no ganttSection/);
    assert.throws(of({ x: task({ declaredBefore: "y" }) }), /declaredBefore y, which is no task of the engine/);
    assert.throws(of({ x: task() }, { packs: { task: "z" } }), /packs names z, which is no task of its/);
    assert.throws(
      () =>
        composeTasks(engine(), [
          { name: "p", tasks: { x: task() } },
          { name: "q", tasks: { x: task() } },
        ]),
      /plug-in q: a task named x already exists/,
    );
  });
});

describe("laneHandlers", () => {
  test("ids follow the engine's, over every plug-in, and each module is sent with its own", async () => {
    const [a, b] = [urlOf("export default { one() {}, two() {} };"), urlOf("export default { three() {} };")];
    const { ids, modules } = await laneHandlers([{ name: "a", lane: a }, { name: "none" }, { name: "b", lane: b }]);
    const base = PLUGIN_HANDLER_BASE;
    assert.deepEqual(ids, { one: base, two: base + 1, three: base + 2 });
    assert.deepEqual(modules, [
      { url: a, ids: { one: base, two: base + 1 } },
      { url: b, ids: { three: base + 2 } },
    ]);
    assert.ok(Math.max(...Object.values(HANDLERS)) < base, "the engine's own ids reach the plug-ins'");
  });

  test("a handler that is no function, or has a name already taken, is refused", async () => {
    const lane = (source) => ({ name: "p", lane: urlOf(source) });
    await assert.rejects(laneHandlers([lane("export default { one: 1 };")]), /lane handler one is not a function/);
    await assert.rejects(laneHandlers([lane("export default { render() {} };")]), /named render already exists/);
    await assert.rejects(
      laneHandlers([lane("export default { one() {} };"), lane("export default { one() {} };")]),
      /named one already exists/,
    );
  });
});

describe("the pages' URLs", () => {
  const page = (srcRel) => ({ srcRel, permalink: `/${srcRel}.html`, destPath: `${srcRel}.html`, frontmatter: {} });
  const urls = (name, of) => ({ name, pageUrls: ({ pages }) => new Map(of(pages)) });

  test("a page has the URL a plug-in gives it, is left out for null, and else keeps its own", () => {
    const [a, b, c] = [page("a"), page("b"), page("c")];
    const plugin = urls("p", (pages) => [
      [pages[0], "/en/a/"],
      [pages[1], null],
    ]);
    assert.deepEqual(givePageUrls([{ name: "none" }, plugin], [a, b, c], {}), [a, c]);
    assert.deepEqual([a.permalink, a.destPath, a.urlGiven], ["/en/a/", "en/a/index.html", true]);
    assert.deepEqual(c, page("c"));
  });

  test("with no such plug-in the pages are the same list", () => {
    const pages = [page("a")];
    assert.equal(givePageUrls([{ name: "none" }], pages, {}), pages);
  });

  test("two URLs for a page, a URL that is no site path and an unknown page are refused", () => {
    const give = (url) => urls("p", ([a]) => [[a, url]]);
    assert.throws(
      () => givePageUrls([give("/x/"), { ...give("/y/"), name: "q" }], [page("a")], {}),
      /q: p already gives a/,
    );
    assert.throws(() => givePageUrls([give("x/")], [page("a")], {}), /the URL of a, "x\/", does not start with/);
    assert.throws(() => givePageUrls([give(undefined)], [page("a")], {}), /does not start with/);
    assert.throws(
      () => givePageUrls([urls("p", () => [[page("z"), "/z/"]])], [page("a")], {}),
      /page the site does not have/,
    );
  });

  test("the nav asks for a permalink only of a page no plug-in gave a URL", () => {
    const a = { ...page("a"), frontmatter: { title: "A" } };
    assert.throws(() => computeNav([a], {}), /Missing permalink/);
    computeNav(givePageUrls([urls("p", ([p]) => [[p, "/a/"]])], [a], {}), {});
  });
});

describe("the files a plug-in says it writes", () => {
  const at = { config: {}, srcRoot: root };
  const writes = (name, ...rels) => ({ name, onlineFiles: () => rels.map((rel) => ({ rel, unsized: "late" })) });

  test("every plug-in's are listed, in order", () => {
    const files = onlineFilesOf([writes("a", "x.json"), { name: "none" }, writes("b", "y/z.json")], at);
    assert.deepEqual(
      files.map((f) => f.rel),
      ["x.json", "y/z.json"],
    );
  });

  test("a path two of them name is refused", () => {
    assert.throws(() => onlineFilesOf([writes("a", "x.json"), writes("b", "x.json")], at), /x\.json/);
  });

  test("the packer is the one that packs, or null", () => {
    const packer = { name: "b", packs: { task: "t" } };
    assert.equal(packerOf([{ name: "a" }, packer]), packer);
    assert.equal(packerOf([{ name: "a" }]), null);
  });
});

describe("the plug-ins' own checks", () => {
  test("each runs to its end over the same tree, and one that fails fails them all", async () => {
    const seen = [];
    const plugin = (name, failed) => ({
      name,
      async check(tree) {
        seen.push([name, tree]);
        return failed;
      },
    });
    const tree = { root: "/site", config: {}, srcRoot: root, opts: {} };
    assert.equal(await checkByPlugins([plugin("a", true), { name: "none" }, plugin("b", undefined)], tree), true);
    assert.deepEqual(seen, [
      ["a", tree],
      ["b", tree],
    ]);
    assert.equal(await checkByPlugins([plugin("a", false)], tree), false);
  });
});
