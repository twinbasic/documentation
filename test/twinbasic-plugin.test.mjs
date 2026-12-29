// Unit tests for what the twinBASIC plug-in gives the renderer and the search
// (plugins/twinbasic/): the callout labels, `> [!WARNING] BETA 1005`
// (callout-labels.mjs, read by its render module), the `> [!ADDIN]` box, and which
// names the search ranks first (search.mjs). And that the plug-ins docs/_config.yml
// names load, with their lane handlers. How the build draws a label or a box
// for any plug-in is modules/twinDocs/test/render.test.mjs's.
//
// The build compares whole pages, so a rule that goes wrong only on a label no page
// holds passes it. These give it such labels.
//
// Runs with a bare `node --test test/twinbasic-plugin.test.mjs`: no tree, no build.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { laneHandlers, loadPlugins, readSiteConfig } from "../modules/twinDocs/builder/plugins.mjs";
import { applyPreRenderRewrites, createMarkdownIt } from "../modules/twinDocs/builder/render.mjs";
import { joinSymbolsToEntries } from "../modules/twinDocs/builder/search.mjs";
import { DOCS_DIR, REPO_ROOT } from "../modules/twinDocs/lib/repo-paths.mjs";
import { calloutLabelsOf, packageVersionsOf, parseCalloutLabel } from "../plugins/twinbasic/callout-labels.mjs";
import twinbasicRender from "../plugins/twinbasic/render.mjs";
import { searchNames } from "../plugins/twinbasic/search.mjs";

const parserWith = (options) =>
  createMarkdownIt({
    highlighter: null,
    linkTables: { byPath: new Map() },
    baseurl: "",
    staticFiles: new Set(),
    ...options,
  });

test("the plug-ins docs/_config.yml names load", async () => {
  const config = await readSiteConfig(DOCS_DIR);
  const plugins = await loadPlugins(config, REPO_ROOT);
  assert.equal(plugins.length, config.plugins.length);
  await laneHandlers(plugins);
});

describe("callout labels", () => {
  const labelled = createMarkdownIt({
    highlighter: null,
    linkTables: { byPath: new Map() },
    baseurl: "",
    staticFiles: new Set(),
    calloutLabel: twinbasicRender.calloutLabel,
  });
  // A page of a section that documents `packageVersion` ("" for one in no such section).
  const pageOf = (packageVersion) => ({ page: { pluginData: { twinbasic: { packageVersion } } } });
  const title = (src, options, md = labelled) => {
    const out = applyPreRenderRewrites(src, md, options);
    return /<p class="markdown-alert-title">.*?<\/svg> (.*?)<\/p>/.exec(out)?.[1];
  };
  const tag = (t) => `<span class="markdown-alert-label">${t}</span>`;

  test("no label is the title alone", () => {
    assert.equal(title("> [!NOTE]\n> body\n"), "Note");
    assert.equal(title("> [!NOTE]   \n> body\n"), "Note");
  });

  test("each item is a tag, the package version first", () => {
    assert.equal(title("> [!WARNING] BETA 1005\n> body\n"), `Warning ${tag("BETA 1005")}`);
    assert.equal(title("> [!NOTE] since BETA 984\n> body\n"), `Note ${tag("since BETA 984")}`);
    assert.equal(
      title("> [!WARNING] BETA 1005, 1.6.151.1\n> body\n", pageOf("1.6.151.1")),
      `Warning ${tag("1.6.151.1")} ${tag("BETA 1005")}`,
    );
  });

  test("an indented callout keeps its label", () => {
    assert.equal(title("- item\n\n  > [!NOTE] BETA 1005\n  > body\n"), `Note ${tag("BETA 1005")}`);
  });

  test("a label in a code sample is left as written", () => {
    const src = "```md\n> [!NOTE] whatever\n> body\n```\n";
    assert.equal(applyPreRenderRewrites(src, labelled), src);
  });

  for (const [name, label, why] of [
    ["lower-case beta", "beta 1005", /not a callout label/],
    ["free text", "fixed soon", /not a callout label/],
    ["a three-part version", "1.0.4", /not a callout label/],
    ["two builds", "BETA 1005, since BETA 984", /twice/],
    ["two versions", "1.0.0.1, 1.0.0.2", /twice/],
    ["an empty item", "BETA 1005,", /not a callout label/],
    ["timeless with a build", "timeless, BETA 1005", /stands alone/],
    ["timeless with a version", "1.0.0.4, timeless", /stands alone/],
    ["timeless in capitals", "Timeless", /not a callout label/],
  ]) {
    test(`refused: ${name}`, () => assert.throws(() => title(`> [!NOTE] ${label}\n> body\n`), why));
  }

  test("a package version must be the section's", () => {
    const src = "> [!WARNING] 1.0.0.4\n> body\n";
    assert.equal(title(src, pageOf("1.0.0.4")), `Warning ${tag("1.0.0.4")}`);
    assert.throws(() => title(src, pageOf("1.0.0.5")), /section documents 1\.0\.0\.5/);
    assert.throws(() => title(src, pageOf("")), /no section/);
    // In a package section a callout has a label, and a build alone is one.
    assert.throws(() => title("> [!NOTE]\n> body\n", pageOf("1.0.0.4")), /has a label: 1\.0\.0\.4/);
    assert.equal(title("> [!NOTE] BETA 1005\n> body\n", pageOf("1.0.0.4")), `Note ${tag("BETA 1005")}`);
    assert.equal(title("> [!NOTE]\n> body\n", pageOf("")), "Note");
    assert.throws(() => title(src, { page: {} }), /no section/);
    // timeless is a label, drawn as nothing, in a package section or out of one.
    for (const options of [pageOf("1.0.0.4"), pageOf(""), {}])
      assert.equal(
        applyPreRenderRewrites("> [!WARNING] timeless\n> body\n", labelled, options),
        applyPreRenderRewrites("> [!WARNING]\n> body\n", labelled),
      );
    // With no page, it is not checked.
    assert.equal(title(src), `Warning ${tag("1.0.0.4")}`);
  });

  test("parseCalloutLabel reads each kind", () => {
    assert.deepEqual(
      parseCalloutLabel(" BETA  1005 , 2.3.1.1 ").items.map((i) => [i.kind, i.value]),
      [
        ["version", "2.3.1.1"],
        ["beta", "1005"],
      ],
    );
    assert.equal(parseCalloutLabel("since BETA 984").items[0].kind, "since");
  });

  test("calloutLabelsOf finds labelled callouts outside code samples, by line", () => {
    const src = [
      "---",
      "title: X",
      "---",
      "> [!NOTE]",
      "> no label",
      "",
      "> [!WARNING] BETA 1005",
      "> body",
      "",
      "```md",
      "> [!NOTE] BETA 1",
      "```",
      "",
      "  > [!NOTE] 1.2.3.4, BETA 1005",
      "  > body",
      "",
      "> [!TIP] whatever",
    ].join("\r\n");
    assert.deepEqual(
      calloutLabelsOf(src).map((c) => [c.line, c.type, c.label, c.items.map((i) => i.kind).join("+"), !!c.error]),
      [
        [7, "WARNING", "BETA 1005", "beta", false],
        [14, "NOTE", "1.2.3.4, BETA 1005", "version+beta", false],
        [17, "TIP", "whatever", "", true],
      ],
    );
  });

  test("packageVersionsOf takes the nearest section with a four-part indexed_from", () => {
    const pages = [
      { srcRel: "Reference/Contributed/Pkg/index.md", frontmatter: { indexed_from: "1.2.3.4" } },
      { srcRel: "Reference/Contributed/Pkg/Cls/index.md", frontmatter: {} },
      { srcRel: "Reference/Contributed/Pkg/Cls/Member.md", frontmatter: {} },
      { srcRel: "Reference/Default/VBA/index.md", frontmatter: { indexed_from: "beta-x-0997" } },
      { srcRel: "Reference/Default/VBA/Strings/Left.md", frontmatter: {} },
      { srcRel: "Reference/Contributed.md", frontmatter: {} },
    ];
    const versions = packageVersionsOf(pages);
    assert.deepEqual(
      pages.map((p) => versions.get(p)),
      ["1.2.3.4", "1.2.3.4", "1.2.3.4", undefined, undefined, undefined],
    );
  });
});

describe("[!ADDIN] boxes", () => {
  const plain = parserWith({});
  const boxed = createMarkdownIt({
    highlighter: null,
    linkTables: { byPath: new Map() },
    baseurl: "",
    staticFiles: new Set(),
    boxes: twinbasicRender.boxes,
  });
  const render = (src, md = boxed) => md.render(applyPreRenderRewrites(src, md), { page: { srcRel: "IDE/Page.md" } });

  test("a box is a plug-in's: without one it is a quotation, and a callout beside it is still a callout", () => {
    const src = "> [!ADDIN] Title\n> body\n\n> [!NOTE]\n> note\n";
    assert.match(render(src, plain), /<blockquote>\n<p>\[!ADDIN\] Title/);
    for (const parser of [plain, boxed]) assert.match(render(src, parser), /markdown-alert-note/);
  });

  test("a box is an open <details> in a grey div, its title in a span of its own, its body markdown", () => {
    const html = render(
      "Before.\n\n> [!ADDIN] With the Help Add-In\n> Press <kbd>F1</kbd>: see [F1](#f1).\n>\n> A second *paragraph*.\n\nAfter.\n",
    );
    assert.match(
      html,
      /<div class="ide-addin">\n<details open(="")?>\n<summary><span class="ide-addin-title">With the Help Add-In<\/span><\/summary>/,
    );
    assert.match(
      html,
      /<p>Press <kbd>F1<\/kbd>: see <a href="#f1">F1<\/a>\.<\/p>\n<p>A second <em>paragraph<\/em>\.<\/p>\n<\/details>\n<\/div>/,
    );
    assert.match(html, /<\/div>\n<p>After\.<\/p>/);
    assert.doesNotMatch(html, /markdown-alert|\[!ADDIN\]|markdown="1"/);
  });

  test("a box is no callout: a label-like title is its text, and it needs one", () => {
    assert.match(render("> [!ADDIN] BETA 1005\n> body\n"), /<span class="ide-addin-title">BETA 1005<\/span>/);
    assert.throws(() => render("> [!ADDIN]\n> body\n"), /needs a title/);
    assert.deepEqual(calloutLabelsOf("> [!ADDIN] With the Help Add-In\n> body\n"), []);
  });

  test("a box in a code sample is left as written", () => {
    const src = "```md\n> [!ADDIN] With the Help Add-In\n> body\n```\n";
    assert.equal(applyPreRenderRewrites(src, boxed), src);
  });
});

describe("search names", () => {
  test("searchNames makes types and language elements primary, not class members or enum constants", () => {
    const entries = [
      { i: 0, title: "Left", relUrl: "/Strings/Left" },
      { i: 1, title: "Left", relUrl: "/CheckBox/#left" },
      { i: 2, title: "BorderStyle", relUrl: "/Enums/BorderStyle" },
      { i: 3, title: "With", relUrl: "/Core/With" },
      { i: 4, title: "Implements", relUrl: "/Pkg/Implements" },
    ];
    const symbols = [
      { name: "Strings", kind: "module", package: "VBA", container: null, url: "/Strings/" },
      { name: "Left", kind: "function", package: "VBA", container: "Strings", url: "/Strings/Left" },
      { name: "CheckBox", kind: "control", package: "VB", container: null, url: "/CheckBox/" },
      { name: "Left", kind: "property", package: "VB", container: "CheckBox", url: "/CheckBox/#left" },
      { name: "BorderStyle", kind: "enum", package: "VB", container: null, url: "/Enums/BorderStyle" },
      { name: "tbNone", kind: "enumvalue", package: "VB", container: "BorderStyle", url: "/Enums/BorderStyle" },
      { name: "With", kind: "statement", package: null, container: null, url: "/Core/With" },
      // A statement that belongs to a package is not a language element.
      { name: "Implements", kind: "statement", package: "Pkg", container: null, url: "/Pkg/Implements" },
    ];

    const asGiven = structuredClone(symbols);
    const names = searchNames(symbols);
    assert.deepEqual(symbols, asGiven, "symbols.json is written from these objects");
    const [left, checkBoxLeft, borderStyle, withEntry, pkgStatement] = joinSymbolsToEntries(entries, names);
    assert.equal(left.primary, "Left");
    assert.equal(checkBoxLeft.primary, undefined);
    assert.equal(borderStyle.names, "BorderStyle tbNone");
    assert.equal(borderStyle.primary, "BorderStyle");
    assert.equal(withEntry.primary, "With");
    assert.equal(pkgStatement.primary, undefined);
  });
});
