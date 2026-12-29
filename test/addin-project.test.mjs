// Unit tests for plugins/twinbasic/addin-project.mjs, which packs the help add-in's
// folder, add-in/, into the project file the build publishes beside the Help
// Add-In page; and for lib/offline-archive.mjs's check of an archive against the
// offline tree it was made from, which the build runs at its end; and for the
// Downloads page's table of the test projects (plugins/twinbasic/downloads.mjs).
//
// A build says only that the file it wrote is in each tree (its index audit
// fails when the file is missing); nothing in it says what the file holds. So
// these pack the real add-in/ and compare the project, file by file, with the
// files git tracks there; and they pack fixture folders, each a git repository
// of its own, for what the real folder cannot show on every machine: a file git
// does not track, the archive the build hands over (packed byte for byte) and
// the site.zip that sits in Resources/HELP/ (never packed, tracked or not), and
// a CRLF checkout beside an LF one.
//
// That docs/_config.yml declares the download, at a path the publish allowlist
// exempts, is modules/twinDocs/scripts/check_publish_policy.mjs's to assert; nothing here reads
// docs/.
//
// Runs with a bare `node --test test/addin-project.test.mjs`: needs git, but no
// built tree, no twinBASIC install and no Python.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, test } from "node:test";
import { crc32, inflateRawSync } from "node:zlib";
import {
  addinProjectOf,
  formatAddinProject,
  listAddinFiles,
  packAddinProject,
  writeAddinProject,
} from "../plugins/twinbasic/addin-project.mjs";
import { archiveSkips } from "../modules/twinDocs/builder/offline-archive-step.mjs";
import {
  checkOfflineArchive,
  collectEntries,
  crc32Combine,
  deflateUnit,
  groupUnits,
  listFiles,
  PIECE_BYTES,
  planUnits,
  writeArchive,
  writeOfflineArchive,
} from "../modules/twinDocs/lib/offline-archive.mjs";
import { REPO_ROOT } from "../modules/twinDocs/lib/repo-paths.mjs";
import { formatSize, linkFrom } from "../modules/twinDocs/builder/counts.mjs";
import { downloadsKept, refuseDownloads, testProjectRows } from "../plugins/twinbasic/downloads.mjs";
import { importProject, packFiles, readProject } from "../scripts/impexp.mjs";

const ADDIN = path.join(REPO_ROOT, "add-in");
// A skip list of the kind docs/_config.yml's offline_archive gives, for these trees.
const offlineArchiveSkips = archiveSkips([
  "Documentation/**",
  "assets/images/gantt.svg",
  "Videos/**",
  "**/downloads/**",
]);
const tmp = mkdtempSync(path.join(tmpdir(), "addin-project-test-"));
after(() => rmSync(tmp, { recursive: true, force: true }));

const git = (dir, ...args) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: "pipe" });

// Every file a project file holds, by its path under the root, with its bytes.
function filesIn(bytes) {
  const file = path.join(tmp, `read-${Math.random().toString(36).slice(2)}.twinproj`);
  writeFileSync(file, bytes);
  const out = new Map();
  (function walk(dir, rel) {
    for (const e of dir.children) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.kind === "file") out.set(r, e.content);
      else walk(e, r);
    }
  })(readProject(file), "");
  return out;
}

// The bytes the project should hold for a file of the working folder: line
// endings as git stores them outside Resources/, and CRLF in the code files,
// as the IDE stores them.
function expected(rel, bytes) {
  if (rel.toLowerCase().startsWith("resources/")) return bytes;
  let text = bytes.toString("latin1").replaceAll("\r\n", "\n");
  if (/\.(twin|bas|cls)$/i.test(rel)) text = text.replaceAll("\n", "\r\n");
  return Buffer.from(text, "latin1");
}

// A fixture add-in: a git repository holding `tracked`, with `untracked`
// beside them. Each value is the file's text.
function fixture(name, tracked, untracked = {}) {
  const dir = path.join(tmp, name);
  for (const [rel, text] of Object.entries({ ...tracked, ...untracked })) {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), text, "latin1");
  }
  git(dir, "init", "-q");
  git(dir, "-c", "core.autocrlf=false", "add", "-f", "--", ...Object.keys(tracked));
  return dir;
}

const SETTINGS = '{\n\t"project.name": "Probe"\n}\n';
const TRACKED = {
  Settings: SETTINGS,
  "Sources/Module1.twin": "Module Module1\nEnd Module\n",
  "Sources/Form1.tbform": "{\n}\n",
  "Resources/SYMBOLS/symbols.json": '{"committed":true}\n',
  "Resources/SHELL/shell.js": "a\r\nb\n",
};
const crlf = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.replaceAll(/\r?\n/g, "\r\n")]));

describe("the help add-in's project file", () => {
  test("holds exactly the files git tracks in add-in/, as the working folder has them", async () => {
    const symbols = '{"probe":"the index this build wrote"}\n';
    const { bytes, files } = await packAddinProject({ dir: ADDIN, symbols });
    const want = git(ADDIN, "ls-files", "-z")
      .split("\0")
      .filter((rel) => rel && !rel.toLowerCase().startsWith("resources/help/"));
    const got = filesIn(bytes);
    assert.deepEqual([...got.keys()].sort(), [...want].sort(), "the files in the project");
    assert.deepEqual([...files].sort(), [...want].sort(), "the files the pack reports");
    for (const rel of want) {
      const bytesWanted =
        rel === "Resources/SYMBOLS/symbols.json"
          ? Buffer.from(symbols)
          : expected(rel, readFileSync(path.join(ADDIN, ...rel.split("/"))));
      assert.ok(got.get(rel).equals(bytesWanted), `${rel} differs from add-in/${rel}`);
    }
    assert.ok(![...got.keys()].some((rel) => /^resources\/help\//i.test(rel)), "Resources/HELP/ is in the project");
    assert.ok(want.includes("Settings") && want.some((rel) => rel.endsWith(".twin")), "add-in/ looks empty");
  });

  test("leaves out a file git does not track, and Resources/HELP/ even when git tracks it", async () => {
    const dir = fixture(
      "strays",
      { ...TRACKED, "Resources/HELP/site.zip": "PK tracked by mistake" },
      { "Sources/Scratch.twin": "Module Scratch\nEnd Module\n", "Resources/HELP/other.zip": "PK" },
    );
    const { bytes, untracked } = await packAddinProject({ dir });
    assert.deepEqual([...filesIn(bytes).keys()].sort(), Object.keys(TRACKED).sort());
    assert.deepEqual(untracked, ["Sources/Scratch.twin"]);
  });

  test("packs from a listing made earlier as it does from its own", async () => {
    const dir = fixture("listed", TRACKED, { "Sources/Scratch.twin": "Module Scratch\nEnd Module\n" });
    const listing = listAddinFiles(dir);
    assert.deepEqual(await listing, { tracked: Object.keys(TRACKED).sort(), untracked: ["Sources/Scratch.twin"] });
    const own = await packAddinProject({ dir });
    const given = await packAddinProject({ dir, listing });
    assert.ok(given.bytes.equals(own.bytes), "the two packs differ");
    assert.deepEqual(given.untracked, own.untracked);
  });

  test("packs the index it is given in place of the folder's copy, and the copy without one", async () => {
    const dir = fixture("symbols", TRACKED);
    const given = filesIn((await packAddinProject({ dir, symbols: '{"built":true}\n' })).bytes);
    assert.equal(given.get("Resources/SYMBOLS/symbols.json").toString(), '{"built":true}\n');
    const own = filesIn((await packAddinProject({ dir })).bytes);
    assert.equal(own.get("Resources/SYMBOLS/symbols.json").toString(), '{"committed":true}\n');
  });

  test("is the same bytes from an LF and a CRLF checkout, and from one pack to the next", async () => {
    const lf = await packAddinProject({ dir: fixture("lf", TRACKED) });
    const resources = Object.fromEntries(Object.entries(TRACKED).filter(([k]) => k.startsWith("Resources/")));
    const windows = { ...crlf(TRACKED), ...resources };
    const cr = await packAddinProject({ dir: fixture("crlf", windows) });
    assert.ok(lf.bytes.equals(cr.bytes), "a CRLF checkout packs differently from an LF one");
    assert.ok(lf.bytes.equals((await packAddinProject({ dir: fixture("lf", TRACKED) })).bytes), "two packs differ");
    const got = filesIn(lf.bytes);
    assert.equal(got.get("Sources/Module1.twin").toString(), "Module Module1\r\nEnd Module\r\n");
    assert.equal(got.get("Settings").toString(), SETTINGS);
    assert.equal(got.get("Resources/SHELL/shell.js").toString(), "a\r\nb\n", "a resource was changed");
  });

  test("is the same bytes as impexp's importProject of the files in a folder", async () => {
    const dir = fixture("disk", { ...TRACKED, "Packages/Lib/Settings": "{}\n", "Packages/Lib/Sources/A.twin": "x\n" });
    const files = Object.keys(TRACKED).map((rel) => ({ rel, bytes: readFileSync(path.join(dir, ...rel.split("/"))) }));
    files.push({ rel: "Packages/Lib/Settings", bytes: Buffer.from("{}\n") });
    files.push({ rel: "Packages/Lib/Sources/A.twin", bytes: Buffer.from("x\n") });
    const fromDisk = path.join(tmp, "from-disk.twinproj");
    rmSync(path.join(dir, ".git"), { recursive: true, force: true });
    importProject(fromDisk, dir);
    assert.ok(packFiles(files, path.basename(dir)).bytes.equals(readFileSync(fromDisk)), "the two packs differ");
    // Without a project name in Settings, both name the project after the folder.
    const unnamed = files.map((f) => (f.rel === "Settings" ? { rel: "Settings", bytes: Buffer.from("{}\n") } : f));
    writeFileSync(path.join(dir, "Settings"), "{}\n");
    importProject(fromDisk, dir, { overwrite: true });
    assert.ok(packFiles(unnamed, path.basename(dir)).bytes.equals(readFileSync(fromDisk)), "unnamed packs differ");
    assert.equal(readProject(fromDisk).name, "disk");
  });

  test("packs the archive it is given as Resources/HELP/site.zip, byte for byte", async () => {
    const dir = fixture("archive", { ...TRACKED, "Resources/HELP/site.zip": "stale, tracked by mistake" });
    // Every byte value, and the line endings a text pass would change.
    const archive = Buffer.concat([Buffer.from("PK\r\n\n\r"), Buffer.from(Array.from({ length: 256 }, (_, i) => i))]);
    const r = await packAddinProject({ dir, archive });
    const got = filesIn(r.bytes);
    assert.ok(got.get("Resources/HELP/site.zip").equals(archive), "the archive was changed in the project");
    assert.deepEqual([...got.keys()].sort(), [...Object.keys(TRACKED), "Resources/HELP/site.zip"].sort());
    assert.ok(r.files.includes("Resources/HELP/site.zip"));
    const again = await packAddinProject({ dir, archive });
    assert.ok(r.bytes.equals(again.bytes), "two packs of one archive differ");
  });

  test("packs no archive when it is given none, even when a site.zip sits in the folder", async () => {
    const dir = fixture("noarchive", TRACKED, { "Resources/HELP/site.zip": "PK on disk, untracked" });
    const { bytes, untracked } = await packAddinProject({ dir });
    assert.deepEqual([...filesIn(bytes).keys()].sort(), Object.keys(TRACKED).sort());
    assert.deepEqual(untracked, [], "Resources/HELP/ is reported as left out");
    const tracked = fixture("noarchive-tracked", { ...TRACKED, "Resources/HELP/site.zip": "PK tracked" });
    assert.ok(!filesIn((await packAddinProject({ dir: tracked, archive: null })).bytes).has("Resources/HELP/site.zip"));
  });

  test("is written only into the trees it is given, and says whether it holds the archive", async () => {
    const dir = fixture("online-only", TRACKED);
    const online = path.join(tmp, "only", "_site");
    const offline = path.join(tmp, "only", "_site-offline");
    const rel = "tB/IDE/AddIns/downloads/Probe.twinproj";
    const without = await writeAddinProject({ dir, roots: [online], rel });
    assert.equal(without.archived, false);
    assert.equal(without.roots, 1);
    assert.match(formatAddinProject(without, "add-in/"), /without the offline archive, in 1 tree /);
    const archive = Buffer.from("PK probe archive");
    const withIt = await writeAddinProject({ dir, archive, roots: [online], rel });
    assert.equal(withIt.archived, true);
    assert.match(formatAddinProject(withIt, "add-in/"), /, with the offline archive, in 1 tree /);
    assert.ok(
      filesIn(readFileSync(path.join(online, ...rel.split("/"))))
        .get("Resources/HELP/site.zip")
        .equals(archive),
    );
    assert.equal(existsSync(offline), false, "the offline root was created");
  });

  test("is written into every tree it is given, at the declared path", async () => {
    const dir = fixture("write", TRACKED);
    const roots = [path.join(tmp, "out", "_site"), path.join(tmp, "out", "_site-offline")];
    const rel = "tB/IDE/AddIns/downloads/Probe.twinproj";
    const r = await writeAddinProject({ dir, roots, rel });
    const written = roots.map((root) => readFileSync(path.join(root, ...rel.split("/"))));
    assert.ok(written[0].equals(written[1]), "the trees hold different files");
    assert.equal(r.bytes, written[0].length);
    assert.equal(r.files, Object.keys(TRACKED).length);
  });

  test("is declared only by a config that names both ends", () => {
    const declared = { addin_project: { src: "../add-in", dest: "/tB/IDE/AddIns/downloads/P.twinproj" } };
    assert.deepEqual(addinProjectOf(declared), { src: "../add-in", dest: "tB/IDE/AddIns/downloads/P.twinproj" });
    assert.equal(addinProjectOf({}), null);
    assert.equal(addinProjectOf({ addin_project: { src: "../add-in" } }), null);
  });
});

// The build writes the archive before the Gantt chart goes into the offline
// tree, and checks at its end that the tree still matches it.
describe("the Downloads page's table of the test projects", () => {
  const packed = [
    { pkg: "Fmt", rel: "tB/Packages/Contributed/Fmt/Fmt-tests.twinproj", bytes: new Uint8Array(2048), kind: "tests" },
    { pkg: "Fmt", rel: "tB/Packages/Contributed/Fmt/tool.zip", bytes: new Uint8Array(3072), kind: "tool" },
  ];
  const rows = (permalink) =>
    testProjectRows({
      packed,
      dest: "tB/Packages/Contributed",
      link: (target) => linkFrom(permalink, target),
      size: formatSize,
    });

  test("has a row for each test project and none for a tool, its links relative to the page", () => {
    assert.equal(
      rows("/Downloads"),
      '| [Fmt](tB/Packages/Contributed/Fmt/) | <a href="tB/Packages/Contributed/Fmt/Fmt-tests.twinproj" download>Fmt-tests.twinproj</a> | 2 KB |',
    );
    assert.equal(
      rows("/tB/Packages/Contributed/"),
      '| [Fmt](Fmt/) | <a href="Fmt/Fmt-tests.twinproj" download>Fmt-tests.twinproj</a> | 2 KB |',
    );
  });
});

describe("the help archive checked against the offline tree", () => {
  const tree = (name, files) => {
    const dir = path.join(tmp, name);
    for (const [rel, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      writeFileSync(path.join(dir, rel), text);
    }
    return dir;
  };
  const FILES = {
    "index.html": "<html>home</html>",
    "Documentation/Development/BuildInfo.html": "<svg>placeholder</svg>",
    "assets/images/gantt.svg": "<svg/>",
    "assets/css/site.css": "body{}",
  };
  const CHART = ["Documentation/Development/BuildInfo.html", "assets/images/gantt.svg"];

  async function written(name, files = FILES) {
    const src = tree(name, files);
    const zip = path.join(tmp, `${name}.zip`);
    await writeOfflineArchive({ src, out: zip });
    return { src, zip };
  }

  test("finds nothing in a tree that is as it was archived", async () => {
    const { src, zip } = await written("h-same");
    assert.deepEqual(await checkOfflineArchive({ src, zip }), []);
  });

  test("lets only the named files differ in content", async () => {
    const { src, zip } = await written("h-chart");
    writeFileSync(path.join(src, ...CHART[0].split("/")), "<svg>the chart</svg>");
    writeFileSync(path.join(src, ...CHART[1].split("/")), "<svg>the chart, longer</svg>");
    assert.deepEqual(await checkOfflineArchive({ src, zip, mayDiffer: CHART }), []);
    const problems = (await checkOfflineArchive({ src, zip })).filter((p) => p.includes("content differs"));
    assert.deepEqual(problems.map((p) => p.split(":")[0]).sort(), [...CHART].sort());
  });

  test("names any other file that changed", async () => {
    const { src, zip } = await written("h-edit");
    writeFileSync(path.join(src, "assets", "css", "site.css"), "body{color:red}");
    const problems = await checkOfflineArchive({ src, zip, mayDiffer: CHART });
    assert.ok(problems.length > 0);
    assert.ok(
      problems.every((p) => p.startsWith("assets/css/site.css: ")),
      problems.join("; "),
    );
  });

  test("names a file the tree gained or lost since the archive", async () => {
    const { src, zip } = await written("h-list");
    writeFileSync(path.join(src, "late.html"), "written after the archive");
    rmSync(path.join(src, "index.html"));
    const problems = await checkOfflineArchive({ src, zip, mayDiffer: CHART });
    assert.deepEqual(problems.sort(), [
      "index.html: in the archive, not in the tree",
      "late.html: in the tree, not in the archive",
    ]);
  });

  test("leaves out what the build's list skips, and does not compare it", async () => {
    const src = tree("h-skip", { ...FILES, "Videos/tB.html": "<html>videos</html>" });
    const zip = path.join(tmp, "h-skip.zip");
    const stats = await writeOfflineArchive({ src, out: zip, skip: offlineArchiveSkips });
    assert.equal(stats.entries, 2);
    // The chart goes in after the archive, into files the archive does not hold.
    writeFileSync(path.join(src, ...CHART[0].split("/")), "<svg>the chart</svg>");
    assert.deepEqual(await checkOfflineArchive({ src, zip, skip: offlineArchiveSkips }), []);
    const problems = await checkOfflineArchive({ src, zip });
    assert.deepEqual(problems.sort(), [
      "Documentation/Development/BuildInfo.html: in the tree, not in the archive",
      "Videos/tB.html: in the tree, not in the archive",
      "assets/images/gantt.svg: in the tree, not in the archive",
    ]);
  });

  // An archive's entries, read through its central directory: each name with
  // its method, its CRC-32 and its bytes, a deflated entry inflated in one pass.
  function entriesOf(zipFile) {
    const buf = readFileSync(zipFile);
    const endAt = buf.length - 22;
    const out = new Map();
    let at = buf.readUInt32LE(endAt + 16);
    for (let i = 0; i < buf.readUInt16LE(endAt + 10); i++) {
      const method = buf.readUInt16LE(at + 10);
      const size = buf.readUInt32LE(at + 20);
      const nameLength = buf.readUInt16LE(at + 28);
      const local = buf.readUInt32LE(at + 42);
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const body = buf.subarray(start, start + size);
      out.set(buf.toString("utf8", at + 46, at + 46 + nameLength), {
        method,
        crc: buf.readUInt32LE(at + 16),
        data: method === 8 ? inflateRawSync(body) : body,
      });
      at += 46 + nameLength;
    }
    return out;
  }

  // Text that deflates, and differs all along: a counter in a sentence.
  const longText = (bytes) => {
    let s = "";
    for (let i = 0; s.length < bytes; i++) s += `Line ${i} of a page that the help archive holds, ${i * 7919}.\n`;
    return s.slice(0, bytes);
  };

  test("deflates a large file in pieces that are one stream, with the file's CRC-32", async () => {
    // Three pieces and a part of one; a file of exactly two; one at the limit,
    // which is deflated whole; a stored type over the limit, which is not cut.
    const files = {
      "big.js": longText(3 * PIECE_BYTES + 12345),
      "two.html": longText(2 * PIECE_BYTES),
      "whole.html": longText(PIECE_BYTES),
      "small.css": longText(300),
      "picture.png": Buffer.from(longText(PIECE_BYTES + 99)),
    };
    const { src, zip } = await written("h-pieces", files);
    const entries = entriesOf(zip);
    for (const [name, text] of Object.entries(files)) {
      const e = entries.get(name);
      const source = Buffer.from(text);
      assert.ok(e.data.equals(source), `${name} does not inflate to the file`);
      assert.equal(e.crc, crc32(source), `${name}'s CRC-32`);
      assert.equal(e.method, name.endsWith(".png") ? 0 : 8, `${name}'s method`);
    }
    assert.deepEqual(
      planUnits(listFiles(src)).map((u) => (u.piece ? `${u.name} ${u.piece[0] + 1}/${u.piece[1]}` : u.name)),
      [
        "big.js 1/4",
        "big.js 2/4",
        "big.js 3/4",
        "big.js 4/4",
        "picture.png",
        "small.css",
        "two.html 1/2",
        "two.html 2/2",
        "whole.html",
      ],
    );
    assert.deepEqual(await checkOfflineArchive({ src, zip }), []);
  });

  test("gives the same archive however the units are grouped and ordered", async () => {
    const { src, zip } = await written("h-groups", {
      "a.html": longText(2 * PIECE_BYTES + 5),
      "b.html": longText(700),
      "c/d.html": longText(PIECE_BYTES + 1),
    });
    const files = listFiles(src);
    const units = planUnits(files);
    for (const groups of [1, 2, 5]) {
      const dealt = groupUnits(units, groups);
      assert.equal(dealt.flat().length, units.length);
      const results = dealt.reverse().flatMap((group) => group.map((u) => deflateUnit(src, u)));
      const again = path.join(tmp, `h-groups-${groups}.zip`);
      await writeArchive({ out: again, files, entries: collectEntries(files, results) });
      assert.ok(readFileSync(again).equals(readFileSync(zip)), `${groups} group(s) give other bytes`);
    }
    // A piece that never arrived is named, not left out.
    const short = units.filter((u) => !(u.name === "a.html" && u.piece[0] === 1)).map((u) => deflateUnit(src, u));
    assert.throws(() => collectEntries(files, short), /a\.html: piece 2 of 3 was never deflated/);
  });

  test("combines the CRC-32s of two runs of bytes into that of both", () => {
    const data = Buffer.from(longText(50000));
    for (const cut of [0, 1, 255, 256, 32768, 49999, 50000]) {
      const a = data.subarray(0, cut);
      const b = data.subarray(cut);
      assert.equal(crc32Combine(crc32(a), crc32(b), b.length), crc32(data), `cut at ${cut}`);
    }
  });

  test("names a file the Downloads page offers that the archive would hold", async () => {
    const src = tree("h-downloads", {
      "Downloads.html": [
        '<a class="btn" href="Features/downloads/tool.py" download>',
        '<a href="Features/elsewhere/tool.mjs" download>',
        '<a href="Features/elsewhere/page.html">',
        '<a href="https://docs.twinbasic.com/tB/x/downloads/P.twinproj" download>',
      ].join("\n"),
    });
    assert.deepEqual(await downloadsKept(src, offlineArchiveSkips), ["Features/elsewhere/tool.mjs"]);
    assert.deepEqual(await downloadsKept(path.join(tmp, "h-none"), offlineArchiveSkips), []);
    assert.match(
      await refuseDownloads({ root: src, skip: offlineArchiveSkips }),
      /1 file\(s\) the Downloads page offers/,
    );
    assert.equal(await refuseDownloads({ root: path.join(tmp, "h-none"), skip: offlineArchiveSkips }), null);
  });
});
