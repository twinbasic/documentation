// Unit tests for builder/discover.mjs and builder/discover-read.mjs: the
// source tree's inventory, which the build reads in pieces on its lanes, and
// for builder/fnmatch.mjs, the patterns the output trees' inventories leave
// files out by, and for builder/nav.mjs, the nav the pages' frontmatter gives;
// and for builder/site-text.mjs and builder/data.mjs, the texts a site's
// config gives as strings or as anchored links to its markdown files.
//
// The build compares its output with the last commit's, so a fault that the
// site's own tree and its piece count do not reach passes it: an inventory
// that depends on how many pieces it was read in, a picture pair with a file
// from outside the tree. These read a small tree of their own in any number
// of pieces.
//
// Runs with a bare `node --test test/discover.test.mjs`: no build, no lanes.

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, test } from "node:test";
import {
  assemble,
  assertOneSourceEach,
  cutPieces,
  discover,
  listSourceFolders,
  listSources,
  sourceFoldersOf,
} from "../builder/discover.mjs";
import { packPageText, pageText, readPiece } from "../builder/discover-read.mjs";
import { regenerateDot } from "../builder/dot.mjs";
import { deriveTreeRels } from "../builder/check-tree.mjs";
import { outputsOf } from "../builder/outputs.mjs";
import { fnmatchPathname, matchesAny } from "../builder/fnmatch.mjs";
import { computeNav } from "../builder/nav.mjs";
import { sectionText, siteText } from "../builder/site-text.mjs";
import { loadData } from "../builder/data.mjs";
import { pageRoots, pageSources, sourceFolders } from "../scripts/lib/source-roots.mjs";

// A PNG's first 24 bytes, which is all the build reads of one.
function pngHeader(width, height) {
  const b = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write("IHDR", 12, "latin1");
  b.writeUInt32BE(width, 16);
  b.writeUInt32BE(height, 20);
  return b;
}

const top = mkdtempSync(path.join(os.tmpdir(), "tbdocs-discover-"));
after(() => rmSync(top, { recursive: true, force: true }));
const srcRoot = path.join(top, "docs");
const put = (rel, content) => {
  const file = path.join(top, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
};
const page = (title, extra = "") => `---\ntitle: ${title}\n${extra}---\n\nThe ${title} page.\n`;

for (const folder of ["A", "B", "C", "D", "E"]) {
  put(`docs/${folder}/index.md`, page(folder, `permalink: /x/${folder}/\n`));
  put(`docs/${folder}/Other.md`, page(`${folder} other`));
  put(`docs/${folder}/Images/shot.png`, pngHeader(800, 600));
  put(`docs/${folder}/Images/shot.light.png`, pngHeader(804, 600));
  put(`docs/${folder}/notes.txt`, `notes of ${folder}\n`);
}
put("docs/index.md", page("Home", "permalink: /\n"));
put("docs/Hash.md", page("Input #"));
put("docs/raw.md", "No frontmatter here.\n");
put("docs/A/Images/broken.png", pngHeader(10, 10));
put("docs/A/Images/broken.light.png", "not a PNG, though longer than a header");
put("docs/_out/skipped.md", page("Skipped"));
// Outside the tree, as _config.yml's bundle_extra names them: a file of its own,
// and the dark picture of a light picture that is inside the tree.
put("extra/tool.mjs", "export {};\n");
put("extra/dark.png", pngHeader(640, 480));
put("docs/A/Images/outside.light.png", pngHeader(644, 480));
const EXTRA = [
  { src: "../extra/tool.mjs", dest: "downloads/tool.mjs" },
  { src: "../extra/dark.png", dest: "A/Images/outside.png" },
];
const IGNORE = ["_*", "_*/**"];

async function inventory(count, extra = EXTRA) {
  const plan = cutPieces(await listSources(srcRoot, IGNORE), count, extra);
  const results = plan.pieces.map((piece) => readPiece(srcRoot, piece));
  return { plan, results, ...assemble(srcRoot, plan, results) };
}

describe("the source tree's inventory", () => {
  test("is the same in any number of pieces", async () => {
    const one = await inventory(1);
    assert.equal(one.plan.pieces.length, 1);
    for (const count of [2, 3, 4, 7, 50]) {
      const many = await inventory(count);
      assert.equal(many.plan.pieces.length, count);
      assert.deepEqual(many.pages, one.pages, `${count} pieces: the pages`);
      assert.deepEqual(many.staticFiles, one.staticFiles, `${count} pieces: the static files`);
      assert.deepEqual(
        Object.entries(many.pictureSizes),
        Object.entries(one.pictureSizes),
        `${count} pieces: the pairs`,
      );
    }
  });

  test("a count below one is one piece", async () => {
    assert.equal((await inventory(0)).plan.pieces.length, 1);
  });

  test("the pages are sorted by file name, then by path", async () => {
    const { pages } = await inventory(3);
    assert.deepEqual(
      pages.map((p) => p.srcRel),
      [
        "Hash.md",
        ...["A", "B", "C", "D", "E"].map((f) => `${f}/Other.md`),
        ...["A", "B", "C", "D", "E"].map((f) => `${f}/index.md`),
        "index.md",
      ],
    );
    const a = pages.find((p) => p.srcRel === "A/index.md");
    assert.equal(a.permalink, "/x/A/");
    assert.equal(a.destPath, "x/A/index.html");
    assert.equal(a.rawContent, "\nThe A page.\n");
    assert.equal(a.contentLine, 5);
    assert.equal(a.srcPath, path.join(srcRoot, "A/index.md"));
    assert.equal(pages.find((p) => p.srcRel === "A/Other.md").permalink, "/A/Other.html");
  });

  test("a file with no frontmatter is a static file, and an excluded one is nowhere", async () => {
    const { pages, staticFiles } = await inventory(2);
    const raw = staticFiles.find((s) => s.srcRel === "raw.md");
    assert.deepEqual(raw, { srcPath: path.join(srcRoot, "raw.md"), srcRel: "raw.md", destRel: "raw.md", size: 21 });
    assert.ok(![...pages, ...staticFiles].some((f) => f.srcRel.startsWith("_out")));
  });

  test("the static files are sorted by path, with the files from outside the tree after them", async () => {
    const { staticFiles } = await inventory(4);
    const rels = staticFiles.map((s) => s.srcRel);
    const inside = rels.slice(0, -EXTRA.length);
    assert.deepEqual(inside, [...inside].sort());
    assert.deepEqual(rels.slice(-EXTRA.length), ["downloads/tool.mjs", "A/Images/outside.png"]);
    const tool = staticFiles.at(-2);
    assert.equal(tool.srcPath, path.join(top, "extra", "tool.mjs"));
    assert.equal(tool.size, 11);
  });

  test("the files of a source folder are static files under its dest, but the excluded ones", async () => {
    for (const rel of ["css/site.css", "_draft/x.css", "page.html", ".hidden"]) put(`assets/${rel}`, "x");
    const folders = (...source_folders) => sourceFoldersOf({ source_folders });
    const list = (dest) => listSourceFolders(srcRoot, folders({ src: "../assets", dest }), IGNORE);
    assert.deepEqual(await list("/assets/"), {
      files: [
        { src: "../assets/css/site.css", dest: "assets/css/site.css" },
        { src: "../assets/page.html", dest: "assets/page.html" },
      ],
      pageFiles: [],
    });
    const { pages, staticFiles } = await inventory(2, (await list("")).files);
    const css = staticFiles.find((s) => s.destRel === "css/site.css");
    assert.equal(css.srcPath, path.join(top, "assets", "css", "site.css"));
    assert.equal(css.size, 1);
    assert.ok(!pages.some((p) => p.srcRel === "page.html"));
    assert.deepEqual(sourceFoldersOf({}), []);
    assert.throws(() => sourceFoldersOf({ source_folders: "../assets" }), /must be a list/);
    assert.throws(() => folders({ src: "../assets" }), /is not \{ src, dest \}/);
    assert.throws(() => folders({ src: "../assets", dest: "a/../.." }), /outside the site/);
    assert.throws(() => folders({ src: "../assets", dest: "", pages: "yes" }), /pages: "yes" is not true or false/);
    await assert.rejects(listSourceFolders(srcRoot, folders({ src: "../absent", dest: "" })), /there is no folder/);
  });

  test("a source folder with pages: true gives pages at their paths under its dest", async () => {
    put("engine/Guide/index.md", page("Guide", "permalink: /Guide/\n"));
    put("engine/Guide/Deep/Topic.md", page("Topic #"));
    put("engine/Guide/raw.md", "No frontmatter here.\n");
    put("engine/Guide/Images/a.png", pngHeader(8, 6));
    const folders = sourceFoldersOf({
      source_folders: [{ src: "../engine/Guide/", dest: "Guide", pages: true, gh_edit_source: "docs/Guide" }],
    });
    const { files, pageFiles } = await listSourceFolders(srcRoot, folders, IGNORE);
    assert.deepEqual(files, [{ src: "../engine/Guide/Images/a.png", dest: "Guide/Images/a.png" }]);

    const inventoryOf = async (count) => {
      const plan = cutPieces(await listSources(srcRoot, IGNORE), count, files, pageFiles);
      const results = plan.pieces.map((piece) => readPiece(srcRoot, piece));
      return { results, ...assemble(srcRoot, plan, results) };
    };
    const { pages, staticFiles, results } = await inventoryOf(3);
    assert.deepEqual((await inventoryOf(1)).pages, pages);

    const topic = pages.find((p) => p.srcRel === "Guide/Deep/Topic.md");
    assert.equal(topic.srcPath, path.join(top, "engine", "Guide", "Deep", "Topic.md"));
    assert.equal(topic.permalink, "/Guide/Deep/Topic.html");
    assert.deepEqual(topic.folder, { rel: "Deep/Topic.md", edit: { gh_edit_source: "docs/Guide" } });
    assert.equal(pages.find((p) => p.srcRel === "Guide/index.md").destPath, "Guide/index.html");
    // Among the site's own pages, in their order; and those say nothing of a folder.
    const names = pages.map((p) => path.posix.basename(p.srcRel));
    assert.deepEqual(names, [...names].sort());
    assert.ok(!("folder" in pages.find((p) => p.srcRel === "index.md")));

    const raw = staticFiles.find((s) => s.srcRel === "Guide/raw.md");
    assert.equal(raw.srcPath, path.join(top, "engine", "Guide", "raw.md"));
    // A message about the frontmatter names the file by where it is, not by its place in the site.
    const warnings = results.flatMap((r) => r.warnings);
    assert.ok(warnings.some((w) => w.startsWith("discover: ../engine/Guide/Deep/Topic.md:2:")));
  });

  test("the gates find the pages of a source folder with pages, and name them by where they are", async () => {
    put(
      "gates/docs/_config.yml",
      "source_folders:\n  - { src: ../engine, dest: E, pages: true }\n  - { src: ../assets, dest: '' }\n",
    );
    for (const rel of ["docs/a.md", "docs/_site/no.md", "engine/deep/b.md", "assets/c.md"]) put(`gates/${rel}`, "x");
    const root = path.join(top, "gates");
    const docs = path.join(root, "docs");
    assert.deepEqual(
      (await pageSources(docs, root)).map((p) => p.name),
      ["docs/a.md", "engine/deep/b.md"],
    );
    assert.deepEqual(await pageRoots(docs), [docs, path.join(root, "engine")]);
    // The freshness check asks of every folder's files.
    assert.deepEqual(await sourceFolders({ docs }), [path.join(root, "engine"), path.join(root, "assets")]);
  });

  test("a diagram of a source folder has its SVG at its path under the folder's dest", async () => {
    // The SVGs are there and newer than their sources, so nothing is rendered.
    const old = new Date(Date.now() - 60_000);
    for (const dir of ["dots/docs/Images", "dots/engine/Images"]) {
      put(`${dir}/d.dot`, "digraph {}");
      utimesSync(path.join(top, dir, "d.dot"), old, old);
      put(`${dir}/d.svg`, "<svg/>");
    }
    const { svgFiles, regenerated } = await regenerateDot(path.join(top, "dots", "docs"), [
      { src: "../engine", dest: "Guide" },
    ]);
    assert.equal(regenerated, 0);
    assert.deepEqual(
      svgFiles.map((f) => [f.destRel, f.srcPath]),
      [
        ["Images/d.svg", path.join(top, "dots", "docs", "Images", "d.svg")],
        ["Guide/Images/d.svg", path.join(top, "dots", "engine", "Images", "d.svg")],
      ],
    );
  });

  test("two pages with one path in the site, or one output file, are refused, both named", () => {
    const a = { srcPath: "docs/Guide/A.md", srcRel: "Guide/A.md", destPath: path.join("Guide", "A.html") };
    const b = { ...a, srcPath: "engine/A.md" };
    assertOneSourceEach([a, { ...b, srcRel: "Guide/B.md" }], "srcRel");
    assert.throws(() => assertOneSourceEach([a, b], "srcRel"), /Guide\/A\.md: docs\/Guide\/A\.md and engine\/A\.md/);
    assert.throws(() => assertOneSourceEach([a, b], "destPath"), /published as Guide\/A\.html: /);
  });

  test("two files with one path in the site are refused, both named", async () => {
    const { staticFiles } = await inventory(1);
    assertOneSourceEach(staticFiles);
    const again = await inventory(1, [{ src: "../extra/tool.mjs", dest: "A/notes.txt" }]);
    assert.throws(
      () => assertOneSourceEach(again.staticFiles),
      /published as A\/notes\.txt: .*notes\.txt and .*tool\.mjs/,
    );
  });

  test("a pair's sizes are read, one with its dark picture outside the tree too", async () => {
    const { pictureSizes } = await inventory(3);
    assert.deepEqual(pictureSizes["B/Images/shot.light.png"], [804, 600, 800, 600]);
    assert.deepEqual(pictureSizes["A/Images/outside.light.png"], [644, 480, 640, 480]);
    // No entry for a pair with a file that is no PNG, or for a light picture with no dark one.
    assert.ok(!("A/Images/broken.light.png" in pictureSizes));
    assert.equal((await inventory(3, [])).pictureSizes["A/Images/outside.light.png"], undefined);
    // In the static files' order.
    const lights = Object.keys(pictureSizes);
    assert.deepEqual(lights, [...lights].sort());
  });

  test("an unquoted value that ends in # is a warning from its piece", async () => {
    const { results } = await inventory(2);
    const warnings = results.flatMap((r) => r.warnings);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /^discover: Hash\.md:2: an unquoted value ends in #/);
  });

  test("frontmatter that does not parse names its file", async () => {
    put("bad/docs/Bad.md", "---\ntitle: [unclosed\n---\n");
    const bad = path.join(top, "bad", "docs");
    const plan = cutPieces(await listSources(bad), 2);
    assert.throws(() => plan.pieces.map((p) => readPiece(bad, p)), /Failed to parse frontmatter in Bad\.md/);
  });

  test("discover() is the same inventory in one call, without the files from outside", async () => {
    const warn = console.warn;
    const warned = [];
    console.warn = (line) => warned.push(line);
    let found;
    try {
      found = await discover(srcRoot, IGNORE);
    } finally {
      console.warn = warn;
    }
    const pieces = await inventory(3, []);
    assert.deepEqual(found.pages, pieces.pages);
    assert.deepEqual(found.staticFiles, pieces.staticFiles);
    assert.equal(warned.length, 1);
  });
});

// The nav tree, each page's levels in it and each page's list of children all
// come from one sorted list of children for each page (builder/nav.mjs). The
// site has few pages with nav_exclude and few parents that reverse their
// children, and the build's comparison sees only the site.
describe("the nav the pages' frontmatter gives", () => {
  const page = (title, frontmatter = {}) => {
    const permalink = frontmatter.permalink ?? `/${title}`;
    return { srcRel: `${permalink.slice(1)}.md`, permalink, frontmatter: { title, ...frontmatter, permalink } };
  };
  const build = (pages) => {
    const { navTree } = computeNav(pages, {});
    return { navTree, by: Object.fromEntries(pages.map((p) => [p.frontmatter.title, p])) };
  };
  const shape = (nodes) => nodes.map((n) => (n.children.length ? [n.title, shape(n.children)] : n.title));

  test("children are ordered by nav_order, then by title, and a page's levels are its positions", () => {
    const { navTree, by } = build([
      page("Zeta", { nav_order: 1 }),
      page("Alpha", { nav_order: 2 }),
      page("b", { parent: "Alpha" }),
      page("a", { parent: "Alpha" }),
      page("c", { parent: "Alpha", nav_order: 1 }),
      page("leaf", { parent: "a", grand_parent: "Alpha" }),
    ]);
    assert.deepEqual(shape(navTree), ["Zeta", ["Alpha", ["c", ["a", ["leaf"]], "b"]]]);
    assert.deepEqual(by.Zeta.navLevels, [1, 1]);
    assert.deepEqual(by.c.navLevels, [1, 2, 1]);
    assert.deepEqual(by.leaf.navLevels, [1, 2, 2, 1]);
    assert.deepEqual(by.leaf.breadcrumbs, [
      { title: "Alpha", url: "/Alpha" },
      { title: "a", url: "/a" },
    ]);
    assert.deepEqual(
      by.Alpha.children.map((c) => c.title),
      ["c", "a", "b"],
    );
    assert.deepEqual(by.Zeta.children, []);
  });

  test("a nav_exclude page is listed among the children, and is not in the tree or counted in the levels", () => {
    const { navTree, by } = build([
      page("Top"),
      page("a", { parent: "Top" }),
      page("b", { parent: "Top", nav_exclude: true }),
      page("c", { parent: "Top" }),
    ]);
    assert.deepEqual(shape(navTree), [["Top", ["a", "c"]]]);
    assert.deepEqual(
      by.Top.children.map((c) => c.title),
      ["a", "b", "c"],
    );
    assert.deepEqual(by.c.navLevels, [1, 1, 2]);
    assert.equal(by.b.navLevels, undefined);
  });

  test("child_nav_order reverses both lists", () => {
    const { navTree, by } = build([
      page("Top", { child_nav_order: "desc" }),
      page("a", { parent: "Top" }),
      page("b", { parent: "Top", nav_exclude: true }),
      page("c", { parent: "Top" }),
    ]);
    assert.deepEqual(shape(navTree), [["Top", ["c", "a"]]]);
    assert.deepEqual(
      by.Top.children.map((c) => c.title),
      ["c", "b", "a"],
    );
    assert.deepEqual(by.a.navLevels, [1, 1, 2]);
  });

  test("a child whose grand_parent names another page's parent is not that page's child", () => {
    const { navTree, by } = build([
      page("One"),
      page("Two"),
      page("Shared", { parent: "One", permalink: "/One/Shared" }),
      page("Shared", { parent: "Two", permalink: "/Two/Shared" }),
      page("x", { parent: "Shared", grand_parent: "Two" }),
    ]);
    assert.deepEqual(shape(navTree), [
      ["One", ["Shared"]],
      ["Two", [["Shared", ["x"]]]],
    ]);
    assert.deepEqual(by.x.navLevels, [1, 2, 1, 1]);
  });
});

// A render chunk's payload names where each page's text is in the buffer the
// lane that read the page packed (packPageText). The site's own pages are
// nearly all ASCII, where a length in characters and one in bytes agree.
describe("the pages' text, packed for the render lanes", () => {
  test("each page's text is read back as it was, whatever its characters", () => {
    const pages = [
      "plain\r\ntext\n",
      "",
      "za\u{17C}\u{F3}\u{142}\u{107} \u{2014} \u{1F600} \u{65E5}\u{672C}",
      "after",
    ].map((rawContent) => ({ rawContent }));
    const { sab, spans } = packPageText(pages);
    assert.equal(spans.length, 2 * pages.length);
    assert.equal(sab.byteLength, Buffer.byteLength(pages.map((p) => p.rawContent).join(""), "utf8"));
    for (const [i, page] of pages.entries()) {
      assert.equal(pageText(sab, spans[2 * i], spans[2 * i + 1]), page.rawContent);
    }
  });

  test("no pages pack into an empty buffer", () => {
    const { sab, spans } = packPageText([]);
    assert.equal(sab.byteLength, 0);
    assert.deepEqual(spans, []);
  });
});

// The output trees' inventories leave out what offline_exclude names
// (builder/fnmatch.mjs). The site's own list has few wildcards, and the build's
// comparison sees only that list.
describe("the patterns a tree's inventory leaves files out by", () => {
  test("* stays within a folder, ** crosses folders, ? is one character", () => {
    assert.equal(fnmatchPathname("a/*.svg", "a/b.svg"), true);
    assert.equal(fnmatchPathname("a/*.svg", "a/c/b.svg"), false);
    assert.equal(fnmatchPathname("a/**", "a/c/b.svg"), true);
    assert.equal(fnmatchPathname("a/?.svg", "a/b.svg"), true);
    assert.equal(fnmatchPathname("a/?.svg", "a//.svg"), false);
    assert.equal(fnmatchPathname("a.b", "axb"), false);
  });

  test("a list matches as its patterns do one by one", () => {
    const patterns = ["Images/x.svg", "book/**", "*.tmp", "a+b(1).png"];
    const rels = [
      "Images/x.svg",
      "Images/x.svg2",
      "book/a/b.html",
      "book",
      "x.tmp",
      "d/x.tmp",
      "a+b(1).png",
      "aab1.png",
    ];
    for (const rel of rels) {
      const one = patterns.some((pat) => fnmatchPathname(pat, rel));
      assert.equal(matchesAny(rel, patterns), one, rel);
    }
    assert.equal(matchesAny("x", []), false);
    assert.equal(matchesAny("x", undefined), false);
  });

  test("a pattern added to a list that was already used is honoured", () => {
    const patterns = ["a.svg"];
    assert.equal(matchesAny("b.svg", patterns), false);
    patterns.push("b.svg");
    assert.equal(matchesAny("b.svg", patterns), true);
  });

  test("the offline tree's inventory leaves out what the list names", () => {
    const common = {
      pages: [{ destPath: "a\\index.html" }, { destPath: "book\\b.html" }],
      staticFiles: [{ destRel: "Images\\x.svg" }, { destRel: "Images\\x.png" }],
      stubs: [],
      themeAssetRels: [],
      excludePatterns: ["Images/x.svg", "book/**"],
    };
    const offline = deriveTreeRels("offline", common);
    assert.equal(offline.includes("a/index.html"), true);
    assert.equal(offline.includes("Images/x.png"), true);
    assert.equal(offline.includes("Images/x.svg"), false);
    assert.equal(offline.includes("book/b.html"), false);
    // An output the site turns off (outputs.mjs) leaves its files out of both trees.
    const off = { outputs: outputsOf({ markdown_copies: false, search_enabled: false }) };
    const gone = (which) => {
      const kept = new Set(deriveTreeRels(which, { ...common, ...off }));
      return deriveTreeRels(which, common).filter((rel) => !kept.has(rel));
    };
    assert.deepEqual(gone("online"), ["llms.txt", "assets/js/search-data.json", "assets/js/search-index.json"]);
    assert.deepEqual(gone("offline"), ["assets/js/search-index.js"]);

    const online = deriveTreeRels("online", common);
    assert.equal(online.includes("Images/x.svg"), true);
    assert.equal(online.includes("book/b.html"), true);
  });
});

describe("a config text", () => {
  // A tree of its own, apart from the one the inventory tests read.
  const textRoot = path.join(top, "texts");
  const texts = [
    "# Texts",
    "",
    "## Title",
    "",
    "The Book",
    "",
    "## Introduction {#intro}",
    "",
    "Two lines",
    "of it.",
    "",
    "### A subheading stays in",
    "",
    "```md",
    "## Not a heading",
    "```",
    "",
    "## Next",
    "",
    "Not this.",
  ].join("\n");
  mkdirSync(textRoot, { recursive: true });
  writeFileSync(path.join(textRoot, "texts.md"), `\u{FEFF}${texts}\n`);

  test("a string is itself, and a value that is no string is returned as it is", () => {
    assert.equal(siteText("Reference Manual & Tutorials", textRoot, "k"), "Reference Manual & Tutorials");
    assert.equal(siteText("see a.md, not a link", textRoot, "k"), "see a.md, not a link");
    assert.equal(siteText(null, textRoot, "k"), null);
  });

  test("an anchored link takes the section under the heading of that id", () => {
    assert.equal(siteText("texts.md#title", textRoot, "k"), "The Book");
    assert.equal(
      siteText("texts.md#intro", textRoot, "k"),
      "Two lines\nof it.\n\n### A subheading stays in\n\n```md\n## Not a heading\n```",
    );
    assert.equal(sectionText(texts, "next"), "Not this.");
  });

  test("a link to no file or no heading fails, naming the key", () => {
    assert.throws(
      () => siteText("none.md#title", textRoot, "_book.yml title"),
      /^Error: _book.yml title: none\.md#title/,
    );
    assert.throws(() => siteText("texts.md#absent", textRoot, "k"), /has no heading with the id absent/);
  });

  test("_book.yml's texts are resolved when it is read, and its other keys are not", async () => {
    writeFileSync(
      path.join(textRoot, "_book.yml"),
      "title: texts.md#title\nsubtitle: Plain\nleft_out:\n  - page: texts.md#title\n",
    );
    const { book } = await loadData(textRoot);
    assert.equal(book.title, "The Book");
    assert.equal(book.subtitle, "Plain");
    assert.equal(book.left_out[0].page, "texts.md#title");
  });
});
