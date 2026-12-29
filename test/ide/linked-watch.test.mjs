// When the IDE notices that another program changed a linked file: a table of cases, each printed as
// a diagnostic line "RESULT <case> | <file>: noticed after N ms | NOT noticed in N s". It asserts
// only that each step of the set-up happened.
//
// Each case that says "fresh" has an IDE of its own, on a project that held no linked file when it
// was opened. Every file is in the lane's work folder.
//
// Run it with ide-test.bat, which gives it a lane; on its own it is skipped.

import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { sleep } from "../../scripts/lib/tb-ide.mjs";
import { pressKey, waitFor } from "../../scripts/lib/tb-operate.mjs";
import { switchProject } from "../../scripts/lib/tb-session.mjs";
import { scenario } from "../addin/scenario.mjs";
import { press } from "./building-kit.mjs";
import { J, P, projectKit } from "./projects-kit.mjs";
import { startingKit } from "./starting-kit.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.join(HERE, "probes", "projects");
const LIMIT = 15 * 1000;

const MODULE = (name) =>
  `Module ${name}\r\n    Public Function ${name}Twice(ByVal n As Long) As Long\r\n        Return n * 2\r\n    End Function\r\nEnd Module\r\n`;

scenario("Linked files: when an outside change is noticed", (lane) => {
  let c = null;
  let n = 0;
  let marker = 0;
  const k = projectKit(() => c);
  // Each case is a lane of its own (lanes.mjs), named for it, so that they run side by side.
  const oneCase = (key, title, fn) => lane?.name === `linked-watch-${key}` && test(title, fn);

  async function openFresh(arch = "win32") {
    const folder = path.join(lane.work, `case${++n}`);
    c = await lane.open(PROJECT, { folder });
    if (arch !== "win32") await lane.setBuildTarget(arch);
    assert.equal(await k.guard(), true);
    await ready();
    return folder;
  }
  async function ready() {
    await k.treeReady();
    await k.expand(P("Sources"));
    await k.expand(P("Sources/Helpers"));
  }
  /** Import Files (Link)... of a new module `name` in `dir`, into Sources/Helpers. */
  async function importLink(name, dir) {
    mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${name}.twin`);
    writeFileSync(file, MODULE(name));
    await mouseAway();
    await k.clickNode(P("Sources/Helpers/Util.twin"));
    await k.setAnswer("OpenFiles", file);
    const m = await k.mark();
    await k.run("tbFileSystem_LinkFile");
    await k.waitForLine(m, k.SAVED, { timeout: 20 * 1000 });
    await sleep(1500);
    const p = P(`Sources/Helpers/${name}.twin`);
    assert.equal(await linked(p), true, `${p} is not linked: ${J(await k.boxes())}`);
    return { p, file };
  }
  /** File storage > Linked File of a file of the project, at the place the dialog offers. */
  async function storeLinked(p, folder) {
    await mouseAway();
    await k.clickNode(p);
    await c.evaluate("showLinkDialog(), true");
    await sleep(800);
    const m = await k.mark();
    await k.answer("Store as Linked File");
    await k.waitForLine(m, k.SAVED, { timeout: 20 * 1000 });
    await sleep(1500);
    assert.equal(await linked(p), true, `${p} is not linked: ${J(await k.boxes())}`);
    const file = path.join(folder, ...p.slice(1).split("/"));
    assert.ok(existsSync(file), `no ${file}`);
    return { p, file };
  }
  const linked = (p) =>
    c.evaluate(`(() => { const n = fs.tree.resolvePath("twinbasic:" + ${J(p)}); return !!(n && n.isLinked); })()`);
  const tabText = (p) =>
    c.evaluate(
      `(() => { const n = fs.tree.resolvePath("twinbasic:" + ${J(p)}); const m = n?.openEditorNode?.monacoModelInstance; return m ? m.getValue() : null; })()`,
    );
  // The mouse off the tree and any tooltip gone, so that nothing covers the row clicked next.
  async function mouseAway() {
    await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 500 });
    await sleep(400);
    await c.evaluate(
      `document.querySelectorAll(".visibleTooltip").forEach((e) => { e.style.display = "none"; }), true`,
    );
  }
  async function openTab(p) {
    await mouseAway();
    await k.doubleClickNode(p);
    await sleep(800);
    assert.notEqual(await tabText(p), null, `${p} has no tab`);
  }
  /** Change the file on disk, and say when the compiler's copy and the tab take it. */
  async function change(t, label, { p, file }, { replace = false } = {}) {
    const mark = `' OUTSIDE ${++marker}`;
    const text = `${readFileSync(file, "utf8").replace(/\s*$/, "")}\r\n${mark}\r\n`;
    if (replace) {
      writeFileSync(`${file}.new`, text);
      renameSync(`${file}.new`, file);
    } else writeFileSync(file, text);
    const t0 = Date.now();
    const seen = await waitFor(c, async () => (await k.ideText(p))?.includes(mark), { timeout: LIMIT, interval: 200 });
    const ms = Date.now() - t0;
    await sleep(500);
    const tab = await tabText(p);
    const inTab = tab === null ? "no tab" : tab.includes(mark) ? "in the tab" : "NOT in the tab";
    t.diagnostic(
      `RESULT ${label} | ${path.basename(file)}${replace ? " (replaced)" : ""}: ${seen ? `noticed after ${ms} ms` : `NOT noticed in ${LIMIT / 1000} s`}, ${inTab}`,
    );
    return !!seen;
  }
  async function restart() {
    const m = await k.mark();
    await k.run("tbCompiler_Restart");
    await k.waitForLine(m, /restarting from FILE/, { timeout: 30 * 1000 });
    await sleep(3000);
    await ready();
  }

  afterEach(async () => {
    if (!lane.run) return;
    c?.dialogs.splice(0);
    await lane.closeProject();
    c = null;
  });

  oneCase("import", "fresh, Import Files (Link): tab open", async (t) => {
    const folder = await openFresh();
    const a = await importLink("Alpha", path.join(folder, "ext"));
    await openTab(a.p);
    await change(t, "fresh, import, tab open", a);
    await change(t, "fresh, import, tab open, 2nd change", a);
    await change(t, "fresh, import, tab open, replaced", a, { replace: true });
    const b = await importLink("Beta", path.join(folder, "ext"));
    await openTab(b.p);
    await change(t, "fresh, 2nd import in the same folder", b);
    await change(t, "fresh, 1st import after the 2nd", a);
  });

  oneCase("import-no-tab", "fresh, Import Files (Link): no tab, and a file beside the project file", async (t) => {
    const folder = await openFresh();
    const a = await importLink("Alpha", path.join(folder, "ext"));
    await change(t, "fresh, import, no tab", a);
    const b = await importLink("Beta", folder);
    await change(t, "fresh, import from the project's folder, no tab", b);
  });

  oneCase("store", "fresh, Store as Linked File: tab open before the link, then after", async (t) => {
    const folder = await openFresh();
    await openTab(P("Sources/Helpers/Util.twin"));
    const u = await storeLinked(P("Sources/Helpers/Util.twin"), folder);
    await change(t, "fresh, store, tab open before", u);
    const s = await storeLinked(P("Sources/Startup.twin"), folder);
    await openTab(s.p);
    await change(t, "fresh, store another, tab open after", s);
  });

  oneCase(
    "restarted",
    "the project was read with a linked file in it: the same folder, a new folder, a folder below",
    async (t) => {
      const folder = await openFresh();
      const a = await importLink("Alpha", path.join(folder, "ext"));
      await restart();
      await openTab(a.p);
      await change(t, "restarted, the file read as linked", a);
      const b = await importLink("Beta", path.join(folder, "ext"));
      await openTab(b.p);
      await change(t, "restarted, import from the watched folder", b);
      const g = await importLink("Gamma", path.join(folder, "other"));
      await openTab(g.p);
      await change(t, "restarted, import from an unwatched folder", g);
      const d = await importLink("Delta", path.join(folder, "ext", "sub"));
      await openTab(d.p);
      await change(t, "restarted, import from a folder below the watched one", d);
      const u = await storeLinked(P("Sources/Helpers/Util.twin"), folder);
      await openTab(u.p);
      await change(t, "restarted, store in an unwatched folder", u);
    },
  );

  oneCase("reopened", "the project opened again after the link: File > Open Project in the same IDE", async (t) => {
    const folder = await openFresh();
    const a = await importLink("Alpha", path.join(folder, "ext"));
    await switchProject(c, lane.project);
    await sleep(4000);
    await ready();
    await openTab(a.p);
    await change(t, "opened again, the file read as linked", a);
  });

  oneCase("win64", "win64, fresh, both commands", async (t) => {
    const folder = await openFresh("win64");
    const a = await importLink("Alpha", path.join(folder, "ext"));
    await openTab(a.p);
    await change(t, "win64, fresh, import", a);
    const u = await storeLinked(P("Sources/Helpers/Util.twin"), folder);
    await openTab(u.p);
    await change(t, "win64, fresh, store", u);
  });

  // What a person may do between the link and the change, each on a file just linked.
  const between = {
    "edit and Ctrl+S in the IDE": async (a) => {
      await openTab(a.p);
      await k.key("End", { ctrl: true });
      await k.key("Enter");
      await k.type("' IN THE IDE");
      const m = await k.mark();
      await k.key("s", { ctrl: true });
      await k.waitForLine(m, k.SAVED, { timeout: 8000 });
      await sleep(1000);
      assert.match(readFileSync(a.file, "utf8"), /IN THE IDE/);
    },
    "a build": async () => {
      const m = await k.mark();
      await press(c, "build");
      await sleep(3000);
      assert.ok((await k.printed(m)).length, "the build printed nothing");
    },
    "a wait of 45 s": () => sleep(45 * 1000),
    "a switch to win64": async () => {
      await lane.setBuildTarget("win64");
      await ready();
    },
  };
  Object.entries(between).forEach(([what, act], i) => {
    oneCase(`between-${i}`, `linked, then ${what}, then changed on disk`, async (t) => {
      const folder = await openFresh();
      const a = await importLink("Alpha", path.join(folder, "ext"));
      await act(a);
      await change(t, `after ${what}`, a);
    });
  });

  oneCase("new-project", "a new project from the Standard EXE template, saved, then linked", async (t) => {
    lane.includeProjects();
    const s = startingKit(lane);
    await s.startIde();
    c = s.c;
    await s.fresh({ blockOpen: false });
    await s.newProject("Brandnew");
    const folder = path.join(lane.work, "brandnew");
    mkdirSync(folder, { recursive: true });
    const saved = path.join(folder, "Brandnew.twinproj");
    await s.setAnswer("SaveProjectAs", saved);
    await pressKey(c, "s", { ctrl: true });
    assert.ok(await waitFor(c, () => existsSync(saved), { timeout: 10 * 1000, interval: 100 }), "not saved");
    await sleep(1500);
    const ext = path.join(folder, "ext");
    mkdirSync(ext);
    const file = path.join(ext, "Alpha.twin");
    writeFileSync(file, MODULE("Alpha"));
    await s.setAnswer("OpenFiles", file);
    await c.evaluate(
      `(() => { fs.tree.resolvePath("twinbasic:/Brandnew/Sources").onClick({ ctrlKey: false, shiftKey: false, dontToggle: true }); return true; })()`,
    );
    await s.cmd("tbFileSystem_LinkFile");
    await sleep(3000);
    const p = "/Brandnew/Sources/Alpha.twin";
    assert.equal(await linked(p), true, `not linked: ${J(await s.box())} ${J(await s.sources())}`);
    const a = { p, file };
    await openTab(p);
    await change(t, "by hand 1: new project, saved, import, tab open", a);
    await k.key("End", { ctrl: true });
    await k.key("Enter");
    await k.type("' IN THE IDE");
    await sleep(500);
    await k.key("s", { ctrl: true });
    await sleep(3000);
    const disk = readFileSync(file, "utf8");
    t.diagnostic(
      `RESULT by hand 2: Ctrl+S | boxes ${J(await s.box())}; the outside line is ${/OUTSIDE/.test(disk) ? "KEPT" : "LOST"}, the IDE's is ${/IN THE IDE/.test(disk) ? "written" : "NOT written"}`,
    );
    await s.cmd("tbCompiler_Restart");
    await sleep(3000);
    await s.waitReady();
    await change(t, "by hand 3: after Restart the compiler", a);
  });
});
