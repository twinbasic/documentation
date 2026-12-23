// Linked files: a file of the project stored as a file on disk rather than inside the .twinproj,
// as docs/IDE/Projects/Linked-Files.md describes them. The right-click menu's File storage
// submenu (Embedded In Project, Linked File), Change Link Path..., Reveal in Explorer, the Add
// menu's Import Files (Link)..., and what the IDE does when the file on disk changes or goes.
//
// The lane opens test/ide/probes/projects (projects-kit.mjs says what the page's guard does: it
// answers the native file and folder pickers). Every file it links is in the lane's work folder:
// the default place for a linked file is beside the lane's copy of the project. The tests share
// the project in order, and each link saves the lane's copy. The tests that change a file on disk
// come last, on a file of their own, after a compiler restart: the compiler watches only the
// linked files of the project it read from its file.
//
// File storage is shown only for a file that some editor is offered for, as Open with is, so the
// lane puts the Hex Editor, which ships with the IDE, into its copy of the install.
//
// Each test states what BETA 1064 does. If one fails after an IDE update, the IDE has changed:
// update Linked-Files.md, then this file.
//
// Nothing here reaches SaveSetting, so lanes.mjs names no settings.
//
// Run it with ide-test.bat, which gives it a lane; on its own it is skipped.

import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { readProject } from "../../scripts/impexp.mjs";
import { sleep } from "../../scripts/lib/tb-ide.mjs";
import { waitFor } from "../../scripts/lib/tb-operate.mjs";
import { scenario } from "../addin/scenario.mjs";
import { J, P, projectKit } from "./projects-kit.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.join(HERE, "probes", "projects");
const UTIL = P("Sources/Helpers/Util.twin");
// The flag a linked file's entry carries in the .twinproj; its content is then the path.
const LINKED = 0x08;

// The Store as Linked File / Change Link dialog, as the page shows it.
const LINK_DIALOG_JS = `(() => {
  const d = [...document.querySelectorAll(".linkedFileDialog")].find((e) => e.getBoundingClientRect().width);
  if (!d) return null;
  const m = d.closest(".modalDialogContainer") || d.parentElement;
  return {
    title: d.querySelector(".dialogTitle")?.innerText.trim() ?? null,
    intro: d.querySelector(".dialogIntro")?.innerText.replace(/\\s+/g, " ").trim() ?? null,
    labels: [...d.querySelectorAll(".dialogLabel")].map((e) => e.innerText.trim()),
    notes: [...d.querySelectorAll(".dialogNote")].map((e) => e.innerText.trim()),
    input: d.querySelector("input")?.value ?? null,
    preview: d.querySelector(".pathPreview")?.innerText ?? null,
    buttons: [...m.querySelectorAll(".msgBoxButton, button")].map((b) => b.textContent.trim()).filter(Boolean),
  };
})()`;

// A row's markers: the link and error indicators, as the tree draws them.
const MARKS_JS = (p) => `(() => {
  const n = fs.tree.resolvePath("twinbasic:" + ${J(p)});
  if (!n) return null;
  return {
    isLinked: !!n.isLinked, isError: !!n.isError,
    linkIcon: !!n.innerDiv?.querySelector(".linkedFileIndicator"),
    errorIcon: !!n.innerDiv?.querySelector(".errorFileIndicator"),
  };
})()`;

// The tooltip the tree shows on the row.
const TIP_JS = (p) =>
  `(() => { const n = fs.tree.resolvePath("twinbasic:" + ${J(p)}); return n ? onFileSystemShowTooltip(undefined, n) : null; })()`;

// The text of the row's open tab, and whether the "File unavailable" bar shows.
const TAB_TEXT_JS = (p) => `(() => {
  const n = fs.tree.resolvePath("twinbasic:" + ${J(p)});
  const m = n?.openEditorNode?.monacoModelInstance;
  return { text: m ? m.getValue() : null, bar: getComputedStyle(codePanelFileErrorOverlay).display };
})()`;

// Whether the open submenu's item shows a tick.
const SUB_TICKS_JS = `[...document.querySelectorAll("#contextMenuSUB > *")].filter((e) => e.getBoundingClientRect().width && e.innerText.trim())
  .map((e) => [e.innerText.trim(), !!e.querySelector(".tickIcon")])`;

// Reveal in Explorer has the compiler run explorer.exe through root.Shell, which the kit's guard
// does not reach (it wraps hostAppObject only). The stub goes on the class, so that the connection
// a compiler restart makes has it too, and records the command line instead of running it.
const SHELL_STUB_JS = `(() => {
  window.__rootShell = window.__rootShell || [];
  const stub = function (cmdline) { window.__rootShell.push(String(cmdline)); };
  stub.__stub = true;
  _RootConnection.prototype.Shell = stub;
  if (root) root.Shell = stub;
  return root.Shell.__stub === true && _RootConnection.prototype.Shell.__stub === true;
})()`;
const SHELL_STUBBED_JS = `!!(root && root.Shell && root.Shell.__stub && _RootConnection.prototype.Shell.__stub)`;

const MODULE = (name, line) =>
  `Module ${name}\r\n    ' ${line}\r\n    Public Function ${name}Twice(ByVal n As Long) As Long\r\n        Return n * 2\r\n    End Function\r\nEnd Module\r\n`;

scenario("Project Explorer: linked files", (lane) => {
  let c;
  const k = projectKit(() => c);

  // The project's entry at an IDE path, as the .twinproj on disk holds it.
  function entry(rel) {
    let n = readProject(lane.project);
    for (const part of rel.split("/")) {
      n = (n.children || []).find((x) => x.name.toLowerCase() === part.toLowerCase());
      if (!n) return null;
    }
    const content = n.content ? Buffer.from(n.content).toString("utf8") : null;
    return { flags: n.flags, content };
  }
  const projectDir = () => path.dirname(lane.project);
  const utilOnDisk = () => path.join(projectDir(), "ProjectsProbe", "Sources", "Helpers", "Util.twin");

  // The mouse off the tree, so that no tooltip covers the row the next click is for.
  // A tooltip already shown stays until the mouse moves over something else that has none, so
  // wait for it to go; one that is still there is hidden, as it only covers the tree.
  async function mouseAway() {
    await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 500 });
    const TIPS = `[...document.querySelectorAll(".visibleTooltip")].filter((e) => e.getBoundingClientRect().width)`;
    const gone = await waitFor(c, () => c.evaluate(`${TIPS}.length === 0`), { timeout: 3000, interval: 150 });
    if (!gone) await c.evaluate(`${TIPS}.forEach((e) => { e.style.display = "none"; }), true`);
    await sleep(200);
  }
  async function rightNode(p) {
    await mouseAway();
    return k.rightNode(p);
  }
  async function addVia(p, item) {
    await mouseAway();
    return k.addVia(p, item);
  }
  /** Right-click a row, point at `parent`, and click `item` in its submenu; the submenu's items. */
  async function subVia(p, parent, item) {
    let sub = [];
    for (let tries = 0; tries < 2 && !sub.length; tries++) {
      if (tries) await k.closeMenus();
      const items = await rightNode(p);
      const it = items.find((i) => i.text === parent);
      assert.ok(it, `no ${parent} in the menu on ${p}: ${items.map((i) => i.text).join(" | ")}`);
      await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: it.left + 8, y: it.y });
      await c.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: it.x, y: it.y });
      sub =
        (await waitFor(
          c,
          async () => {
            const s = await k.menuItems(true);
            return s.length ? s : null;
          },
          { timeout: 4000, interval: 100 },
        )) ?? [];
    }
    assert.ok(sub.length, `the ${parent} submenu did not open`);
    await sleep(200);
    const ticks = await c.evaluate(SUB_TICKS_JS);
    if (item) await k.pick(item, { sub: true });
    return ticks;
  }
  const linkDialog = () => waitFor(c, () => c.evaluate(LINK_DIALOG_JS), { timeout: 5000, interval: 150 });
  const marks = (p) => c.evaluate(MARKS_JS(p));
  const tip = (p) => c.evaluate(TIP_JS(p), { awaitPromise: true });
  const tabText = (p) => c.evaluate(TAB_TEXT_JS(p));
  const menuTexts = async (p) => {
    const items = (await rightNode(p)).map((i) => i.text);
    await k.closeMenus();
    return items;
  };
  /** Wait for `pred` of a row's markers, for up to `timeout`; the markers, or null. */
  const marksWhen = (p, pred, timeout = 15 * 1000) =>
    waitFor(
      c,
      async () => {
        const m = await marks(p);
        return m && pred(m) ? m : null;
      },
      { timeout, interval: 300 },
    );

  before(async () => {
    lane.placeAddin(path.join(path.dirname(lane.ide), "addins", "win32", "tbHexEditorAddin.dll"));
    c = await lane.open(PROJECT);
    assert.equal(await k.guard(), true);
    assert.equal(await c.evaluate(SHELL_STUB_JS), true, "root.Shell could not be replaced");
    await k.expand(P("Sources"));
    await k.expand(P("Sources/Helpers"));
  });

  // ---------------------------------------------------------------- linking a file

  test("an embedded file's menu has File storage, with Embedded In Project ticked, and no link items; a folder's has none", async () => {
    const items = await menuTexts(UTIL);
    assert.ok(items.includes("File storage"), J(items));
    assert.ok(!items.includes("Reveal in Explorer") && !items.includes("Change Link Path..."), J(items));
    assert.ok(
      items.some((i) => i.startsWith("Delete From This Project")),
      J(items),
    );
    assert.deepEqual(await subVia(UTIL, "File storage"), [
      ["Embedded In Project", true],
      ["Linked File", false],
    ]);
    await k.closeMenus();
    assert.ok(!(await menuTexts(P("Sources/Helpers"))).includes("File storage"));
    assert.equal(entry("Sources/Helpers/Util.twin").flags, 0);
  });

  test("Linked File opens Store as Linked File, at the project's folder plus the file's folders", async (t) => {
    await subVia(UTIL, "File storage", "Linked File");
    const d = await linkDialog();
    t.diagnostic(J(d));
    assert.ok(d, "no Store as Linked File dialog");
    assert.equal(d.title, "Store as Linked File");
    assert.equal(d.input, "\\ProjectsProbe\\Sources\\Helpers\\");
    assert.equal(d.preview, utilOnDisk());
    assert.deepEqual(d.labels, ["File location", "Resolved file location"]);
    assert.deepEqual(d.buttons, ["Browse...", "Store as Linked File", "Cancel"]);
    // Typing a name with no backslash at the end names the file; the preview follows.
    await k.type("\\ProjectsProbe\\Sources\\Helpers\\Other.twin");
    await sleep(300);
    assert.equal((await c.evaluate(LINK_DIALOG_JS)).preview, path.join(path.dirname(utilOnDisk()), "Other.twin"));
    await k.key("a", { ctrl: true });
    await k.type("\\ProjectsProbe\\Sources\\Helpers\\");
    await sleep(300);
    assert.equal((await c.evaluate(LINK_DIALOG_JS)).preview, utilOnDisk());
  });

  test("Store as Linked File writes the file, stores its relative path in the .twinproj, and saves", async () => {
    const m = await k.mark();
    await k.answer("Store as Linked File");
    const lines = await k.waitForLine(m, k.SAVED, { timeout: 20 * 1000 });
    assert.ok(
      lines.some((l) => k.SAVED.test(l)),
      J(lines),
    );
    await sleep(1000);
    assert.deepEqual(await k.boxes(), []);
    assert.match(readFileSync(utilOnDisk(), "utf8"), /Public Function UtilTwice/);
    assert.deepEqual(entry("Sources/Helpers/Util.twin"), {
      flags: LINKED,
      content: "\\ProjectsProbe\\Sources\\Helpers\\Util.twin",
    });
    assert.deepEqual(await marks(UTIL), { isLinked: true, isError: false, linkIcon: true, errorIcon: false });
    assert.equal(
      await tip(UTIL),
      `${UTIL}\n\nRelative path: \\ProjectsProbe\\Sources\\Helpers\\Util.twin\nAbsolute path: ${utilOnDisk()}`,
    );
  });

  test("a linked file's menu adds Reveal in Explorer and Change Link Path..., and File storage ticks Linked File", async () => {
    const items = await menuTexts(UTIL);
    const at = (s) => items.indexOf(s);
    assert.ok(at("Open with") < at("Reveal in Explorer") && at("Reveal in Explorer") < at("File storage"), J(items));
    assert.ok(at("File storage") < at("Change Link Path...") && at("Change Link Path...") < at("Add"), J(items));
    assert.deepEqual(await subVia(UTIL, "File storage"), [
      ["Embedded In Project", false],
      ["Linked File", true],
    ]);
    await k.closeMenus();
  });

  test("Reveal in Explorer runs explorer /select on the file's absolute path", async () => {
    await rightNode(UTIL);
    // Checked just before the click: the click must never reach the real root.Shell.
    assert.equal(await c.evaluate(SHELL_STUBBED_JS), true, "root.Shell is not stubbed");
    await k.pick("Reveal in Explorer");
    await sleep(800);
    assert.deepEqual(await c.evaluate("window.__rootShell.splice(0)"), [`explorer /select,"${utilOnDisk()}"`]);
  });

  test("a change on disk to a file linked since the project was read is not noticed, and Ctrl+S writes over it", async (t) => {
    await mouseAway();
    await k.doubleClickNode(UTIL);
    await sleep(1200);
    writeFileSync(utilOnDisk(), `${readFileSync(utilOnDisk(), "utf8").replace(/\s*$/, "")}\r\n' OUTSIDE ONE\r\n`);
    await sleep(10 * 1000);
    assert.doesNotMatch((await tabText(UTIL)).text, /OUTSIDE ONE/);
    assert.doesNotMatch(await k.ideText(UTIL), /OUTSIDE ONE/);
    await k.key("End", { ctrl: true });
    await k.key("Enter");
    await k.type("' IDE ONE");
    await sleep(800);
    const m = await k.mark();
    await k.key("s", { ctrl: true });
    await k.waitForLine(m, k.SAVED, { timeout: 8000 });
    await sleep(800);
    assert.deepEqual(await k.boxes(), [], "the save asked");
    const disk = readFileSync(utilOnDisk(), "utf8");
    t.diagnostic(J(disk));
    assert.match(disk, /' IDE ONE/);
    assert.doesNotMatch(disk, /OUTSIDE ONE/);
  });

  // ---------------------------------------------------------------- changing the link

  test("Change Link Path... to a file that is not there says Link Failed and keeps the link", async (t) => {
    await rightNode(UTIL);
    await k.pick("Change Link Path...");
    const d = await linkDialog();
    t.diagnostic(J(d));
    assert.equal(d.title, "Change Link");
    assert.equal(d.input, "\\ProjectsProbe\\Sources\\Helpers\\");
    assert.deepEqual(d.labels, ["New linked file location", "Resolved file location"]);
    assert.deepEqual(d.buttons, ["Browse...", "Change Link", "Cancel"]);
    const missing = path.join(lane.work, "elsewhere", "Missing.twin");
    mkdirSync(path.dirname(missing), { recursive: true });
    await k.type(missing);
    await sleep(300);
    await k.answer("Change Link");
    const box = await k.waitForBox(/Link Failed/, { timeout: 8000 });
    assert.ok(box, J(await k.boxes()));
    assert.equal(
      box.text,
      `twinBASIC Link Failed - the following files could not be found or were not accessible. ${missing} OK`,
    );
    await k.answer("OK");
    await sleep(1500);
    assert.equal(entry("Sources/Helpers/Util.twin").content, "\\ProjectsProbe\\Sources\\Helpers\\Util.twin");
  });

  test("Change Link Path... to a file that is there links it, by its absolute path, and the IDE shows its text", async () => {
    const there = path.join(lane.work, "elsewhere", "Util2.twin");
    writeFileSync(there, MODULE("Util", "THE OTHER COPY"));
    await rightNode(UTIL);
    await k.pick("Change Link Path...");
    await linkDialog();
    await k.type(there);
    await sleep(300);
    const m = await k.mark();
    await k.answer("Change Link");
    await k.waitForLine(m, k.SAVED, { timeout: 15 * 1000 });
    await sleep(1500);
    assert.deepEqual(await k.boxes(), []);
    assert.deepEqual(entry("Sources/Helpers/Util.twin"), { flags: LINKED, content: there });
    assert.equal(await tip(UTIL), `${UTIL}\n\nAbsolute path: ${there}`);
    assert.match(await k.ideText(UTIL), /THE OTHER COPY/);
    // The file it was linked to before stays where it was.
    assert.ok(existsSync(utilOnDisk()));
  });

  test("Embedded In Project copies the text back into the .twinproj, and leaves the file on disk", async () => {
    const there = path.join(lane.work, "elsewhere", "Util2.twin");
    const m = await k.mark();
    await subVia(UTIL, "File storage", "Embedded In Project");
    await k.waitForLine(m, k.SAVED, { timeout: 15 * 1000 });
    await sleep(1500);
    assert.deepEqual(await k.boxes(), []);
    assert.deepEqual(await marks(UTIL), { isLinked: false, isError: false, linkIcon: false, errorIcon: false });
    assert.equal(await tip(UTIL), UTIL);
    assert.ok(existsSync(there));
    const e = entry("Sources/Helpers/Util.twin");
    assert.equal(e.flags, 0);
    assert.match(e.content, /THE OTHER COPY/);
  });

  // ---------------------------------------------------------------- Import Files (Link)

  test("Import Files (Link)... links the file chosen, in the selected file's folder, by a path relative to the project's folder", async () => {
    const dir = path.join(lane.work, "outside");
    mkdirSync(dir, { recursive: true });
    const a = path.join(dir, "Outside.twin");
    writeFileSync(a, MODULE("Outside", "OUTSIDE FILE"));
    await k.setAnswer("OpenFiles", a);
    await k.hostCalls();
    const m = await k.mark();
    await addVia(UTIL, "Import Files (Link)");
    await k.waitForLine(m, k.SAVED, { timeout: 20 * 1000 });
    await sleep(1500);
    assert.deepEqual(await k.hostCalls(), [["OpenFiles", ["Link File(s)...", "All Files (*.*)|*.*"], a]]);
    assert.deepEqual(await k.boxes(), []);
    const p = P("Sources/Helpers/Outside.twin");
    assert.deepEqual(await marks(p), { isLinked: true, isError: false, linkIcon: true, errorIcon: false });
    assert.deepEqual(entry("Sources/Helpers/Outside.twin"), { flags: LINKED, content: "\\outside\\Outside.twin" });
    assert.equal(await tip(p), `${p}\n\nRelative path: \\outside\\Outside.twin\nAbsolute path: ${a}`);
  });

  test("Import Files (Link)... of a .vbp is refused with an alert", async () => {
    const vbp = path.join(lane.work, "outside", "Old.vbp");
    writeFileSync(vbp, "Type=Exe\r\n");
    await k.setAnswer("OpenFiles", vbp);
    await addVia(UTIL, "Import Files (Link)");
    await sleep(1500);
    assert.deepEqual(
      c.dialogs.splice(0).map((d) => [d.type, d.message]),
      [["alert", "Sorry, you can't link to files within an existing project."]],
    );
  });

  test("Rename of a linked file makes it embedded again, at the next save, and leaves the file on disk as it was", async () => {
    const p = P("Sources/Helpers/Outside.twin");
    const a = path.join(lane.work, "outside", "Outside.twin");
    await mouseAway();
    await k.clickNode(p);
    await k.key("F2");
    assert.ok(await waitFor(c, () => c.evaluate(`!!document.getElementById("renameInput")`)), "no rename box");
    await k.key("a", { ctrl: true });
    await k.type("Outside3.twin");
    await k.key("Enter");
    await sleep(1500);
    assert.deepEqual(await k.boxes(), []);
    const p3 = P("Sources/Helpers/Outside3.twin");
    assert.equal(await k.exists(p3), true);
    assert.deepEqual(await marks(p3), { isLinked: false, isError: false, linkIcon: false, errorIcon: false });
    assert.equal(await tip(p3), p3);
    const m = await k.mark();
    await k.run("tbProject_SaveAllChanges");
    await k.waitForLine(m, k.SAVED, { timeout: 15 * 1000 });
    await sleep(800);
    assert.equal(entry("Sources/Helpers/Outside.twin"), null);
    const e = entry("Sources/Helpers/Outside3.twin");
    assert.equal(e.flags, 0);
    assert.match(e.content, /OUTSIDE FILE/);
    assert.equal(existsSync(a), true);
    assert.equal(existsSync(path.join(path.dirname(a), "Outside3.twin")), false);
  });

  test("Store as Linked File over a file on disk with other text asks; Cancel leaves both as they were", async () => {
    const p = P("Sources/Legacy.bas");
    const onDisk = path.join(projectDir(), "ProjectsProbe", "Sources", "Legacy.bas");
    mkdirSync(path.dirname(onDisk), { recursive: true });
    writeFileSync(onDisk, "' NOT THE PROJECT'S TEXT\r\n");
    await subVia(p, "File storage", "Linked File");
    assert.equal((await linkDialog()).input, "\\ProjectsProbe\\Sources\\");
    await k.answer("Store as Linked File");
    const box = await k.waitForBox(/already exist/, { timeout: 8000 });
    assert.ok(box, J(await k.boxes()));
    assert.equal(
      box.text,
      `twinBASIC The following files already exist in the target location, and their content differs: ${onDisk} Overwrite Them Cancel`,
    );
    await k.answer("Cancel");
    await sleep(1500);
    assert.deepEqual(await k.boxes(), []);
    assert.equal((await marks(p)).isLinked, false);
    assert.equal(readFileSync(onDisk, "utf8"), "' NOT THE PROJECT'S TEXT\r\n");
    assert.equal(entry("Sources/Legacy.bas").flags, 0);
  });

  test("Overwrite Them writes the project's text over the file on disk and links it", async () => {
    const p = P("Sources/Legacy.bas");
    const onDisk = path.join(projectDir(), "ProjectsProbe", "Sources", "Legacy.bas");
    await subVia(p, "File storage", "Linked File");
    await linkDialog();
    await k.answer("Store as Linked File");
    assert.ok(await k.waitForBox(/already exist/, { timeout: 8000 }));
    const m = await k.mark();
    await k.answer("Overwrite Them");
    await k.waitForLine(m, k.SAVED, { timeout: 15 * 1000 });
    await sleep(1500);
    assert.deepEqual(await k.boxes(), []);
    assert.equal((await marks(p)).isLinked, true);
    assert.match(readFileSync(onDisk, "utf8"), /hello from Legacy\.bas/);
    assert.deepEqual(entry("Sources/Legacy.bas"), { flags: LINKED, content: "\\ProjectsProbe\\Sources\\Legacy.bas" });
  });

  test("Delete From This Project of a linked file asks as for any file, and leaves the file on disk", async () => {
    const a = path.join(lane.work, "outside", "Gone.twin");
    writeFileSync(a, MODULE("Gone", "TO BE DELETED"));
    await k.setAnswer("OpenFiles", a);
    let m = await k.mark();
    await addVia(UTIL, "Import Files (Link)");
    await k.waitForLine(m, k.SAVED, { timeout: 20 * 1000 });
    await sleep(1500);
    const p = P("Sources/Helpers/Gone.twin");
    assert.equal((await marks(p)).isLinked, true);
    await rightNode(p);
    await k.pick("Delete From This Project");
    await sleep(800);
    const box = (await k.boxes())[0];
    assert.equal(
      box?.text,
      `twinBASIC Are you sure you want to delete '${p}'? You will not be able to undo this operation. Delete Cancel`,
    );
    await k.answer("Delete");
    await sleep(1500);
    assert.equal(await k.exists(p), false);
    m = await k.mark();
    await k.run("tbProject_SaveAllChanges");
    await k.waitForLine(m, k.SAVED, { timeout: 15 * 1000 });
    await sleep(800);
    assert.equal(entry("Sources/Helpers/Gone.twin"), null);
    assert.match(readFileSync(a, "utf8"), /TO BE DELETED/);
  });

  // ---------------------------------------------------------------- watched files

  const WATCHED = P("Sources/Helpers/Watched.twin");
  const watchedOnDisk = () => path.join(lane.work, "outside", "Watched.twin");

  test("after a compiler restart, a linked file read from the project file is watched", async () => {
    writeFileSync(watchedOnDisk(), MODULE("Watched", "WATCHED FILE"));
    await k.setAnswer("OpenFiles", watchedOnDisk());
    let m = await k.mark();
    await addVia(UTIL, "Import Files (Link)");
    await k.waitForLine(m, k.SAVED, { timeout: 20 * 1000 });
    await sleep(1500);
    m = await k.mark();
    await k.run("tbCompiler_Restart");
    await k.waitForLine(m, /restarting from FILE/, { timeout: 30 * 1000 });
    await sleep(3000);
    await k.treeReady();
    assert.equal(await c.evaluate(SHELL_STUB_JS), true, "root.Shell could not be replaced");
    await k.expand(P("Sources"));
    await k.expand(P("Sources/Helpers"));
    assert.deepEqual(await marks(WATCHED), { isLinked: true, isError: false, linkIcon: true, errorIcon: false });
  });

  test("a change on disk reaches the open tab, which stays unchanged-marked, and Ctrl+S keeps both", async (t) => {
    await mouseAway();
    await k.doubleClickNode(WATCHED);
    await sleep(1200);
    writeFileSync(watchedOnDisk(), `${readFileSync(watchedOnDisk(), "utf8").replace(/\s*$/, "")}\r\n' OUTSIDE TWO\r\n`);
    const changed = await waitFor(
      c,
      async () => {
        const s = await tabText(WATCHED);
        return s.text?.includes("OUTSIDE TWO") ? s : null;
      },
      { timeout: 15 * 1000, interval: 300 },
    );
    assert.ok(changed, "the tab did not take the change");
    assert.equal((await k.tabs()).find((x) => x.name === "Watched.twin")?.dirty, false);
    assert.match(await k.ideText(WATCHED), /OUTSIDE TWO/);
    // Undo in the tab takes the outside change back, as one step.
    await k.key("z", { ctrl: true });
    await sleep(800);
    t.diagnostic(`after Ctrl+Z: ${J(await tabText(WATCHED))}; tabs ${J(await k.tabs())}`);
    await k.key("y", { ctrl: true });
    await sleep(800);
    t.diagnostic(`after Ctrl+Y: ${J(await tabText(WATCHED))}`);
    await k.key("End", { ctrl: true });
    await k.key("Enter");
    await k.type("' IDE TWO");
    await sleep(800);
    const m = await k.mark();
    await k.key("s", { ctrl: true });
    await k.waitForLine(m, k.SAVED, { timeout: 8000 });
    await sleep(800);
    assert.deepEqual(await k.boxes(), []);
    const disk = readFileSync(watchedOnDisk(), "utf8");
    assert.match(disk, /' OUTSIDE TWO[\s\S]*' IDE TWO/);
  });

  test("the file deleted on disk: an error mark, the File unavailable bar, and a save asks", async () => {
    const keep = readFileSync(watchedOnDisk());
    rmSync(watchedOnDisk());
    const gone = await marksWhen(WATCHED, (x) => x.isError);
    assert.deepEqual(gone, { isLinked: true, isError: true, linkIcon: false, errorIcon: true });
    assert.equal((await tabText(WATCHED)).bar, "flex");
    assert.match(await tip(WATCHED), /\n\nERROR: file not found or is not accessible$/);
    await mouseAway();
    await k.doubleClickNode(WATCHED);
    await sleep(800);
    await k.key("End", { ctrl: true });
    await k.key("Enter");
    await k.type("' WHILE GONE");
    await sleep(800);
    await k.key("s", { ctrl: true });
    const box = await k.waitForBox(/no longer available/, { timeout: 8000 });
    assert.ok(box, J(await k.boxes()));
    assert.equal(
      box.text,
      `twinBASIC WARNING: the file on disk is no longer available. What do you want to do? ${WATCHED} ${watchedOnDisk()} Save Anyway (recreate the file) Cancel`,
    );
    await k.answer("Cancel");
    await sleep(500);
    assert.equal(existsSync(watchedOnDisk()), false);
    // Kept for the next test, which puts it back.
    writeFileSync(`${watchedOnDisk()}.keep`, keep);
  });

  test("the file put back on disk", async (t) => {
    const keep = readFileSync(`${watchedOnDisk()}.keep`);
    writeFileSync(watchedOnDisk(), keep);
    const back = await marksWhen(WATCHED, (x) => !x.isError, 30 * 1000);
    t.diagnostic(`marks after put back: ${J(back ?? (await marks(WATCHED)))}; tab ${J(await tabText(WATCHED))}`);
    t.diagnostic(`tabs: ${J(await k.tabs())}; boxes ${J(await k.boxes())}`);
    // Save Anyway, now.
    await k.key("s", { ctrl: true });
    const box = await k.waitForBox(/./, { timeout: 5000 });
    t.diagnostic(`save box: ${J(box)}`);
    if (box) {
      const yes = box.buttons.find((b) => /Anyway/.test(b));
      if (yes) await k.answer(yes);
      else await k.answer(box.buttons[box.buttons.length - 1]);
    }
    await sleep(1500);
    t.diagnostic(`disk after: ${J(existsSync(watchedOnDisk()) ? readFileSync(watchedOnDisk(), "utf8") : null)}`);
    t.diagnostic(`marks: ${J(await marks(WATCHED))}; boxes ${J(await k.boxes())}`);
  });

  // Restart the compiler, which reads the project again from its file.
  async function restart() {
    for (const b of await k.boxes()) {
      const cancel = b.buttons.find((x) => /cancel/i.test(x));
      if (cancel) await k.answer(cancel);
    }
    const m = await k.mark();
    await k.run("tbCompiler_Restart");
    // With a linked file missing, the IDE says "restarting from MEMORY [<project file>]".
    await k.waitForLine(m, /restarting from (FILE|MEMORY)/, { timeout: 30 * 1000 });
    await sleep(3000);
    await k.treeReady();
    assert.equal(await c.evaluate(SHELL_STUB_JS), true, "root.Shell could not be replaced");
    await k.expand(P("Sources"));
    await k.expand(P("Sources/Helpers"));
    return k.printed(m);
  }

  test("after a restart, a linked file that is on disk is not marked missing", async (t) => {
    t.diagnostic(`console: ${J(await restart())}`);
    assert.deepEqual(await marks(WATCHED), { isLinked: true, isError: false, linkIcon: true, errorIcon: false });
    assert.equal((await tabText(WATCHED)).bar, "none");
  });

  test("a project read while a linked file is missing marks it, and its tab shows the text it had", async (t) => {
    rmSync(watchedOnDisk());
    t.diagnostic(`console: ${J(await restart())}`);
    assert.deepEqual(await marks(WATCHED), { isLinked: true, isError: true, linkIcon: false, errorIcon: true });
    assert.match(await tip(WATCHED), /\n\nERROR: file not found or is not accessible$/);
    const tab = await tabText(WATCHED);
    assert.equal(tab.bar, "flex");
    assert.match(tab.text, /WATCHED FILE/);
    // The compiler holds no text for it.
    assert.equal(await k.ideText(WATCHED), "");
    // Put back, for the close.
    writeFileSync(watchedOnDisk(), readFileSync(`${watchedOnDisk()}.keep`));
    await sleep(3000);
  });
});
