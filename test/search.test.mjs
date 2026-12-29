// Unit tests for builder/search.mjs -- the search-data.json generator.
// See WIP.Search.md's "Design" §1 and §5: raising `search.heading_level`
// to 3 finds API members (`### PaintPicture`) as their own entries, and
// `search.fold_headings` folds boilerplate sub-sections ("See Also",
// "Example", ...) back into the member they belong to instead of letting
// them dilute the index with short, generic-titled entries.
//
// The build's own check covers only URL coverage (`checkSearch`, which strips
// `#` and so never sees section granularity); this file checks what a search
// entry *contains*.
//
// Runs with a bare `node --test test/search.test.mjs`, unlike test/addin's
// scenarios: it exercises pure functions over synthetic pages, needs no
// lane, no IDE, no build.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {
  checkIndexTerms,
  consolidateSearchEntries,
  deriveSearchEntries,
  entryKeys,
  joinSymbolsToEntries,
  labelKey,
  packSearchEntries,
  parseIndexTerms,
  readSearchEntries,
  renderEntryString,
  searchDataBytes,
  searchDocs,
  settleLabels,
  writeSearchData,
} from "../builder/search.mjs";
import { createMarkdownIt } from "../builder/render.mjs";
import { searchNames } from "../plugins/twinbasic/search.mjs";
import { parseFrontmatter } from "../lib/frontmatter.mjs";
import {
  decodeTokenEntities,
  entryFor,
  FIELDS,
  exactName as buildExactName,
  indexField,
  indexedContent,
  indexTermKey as buildIndexTermKey,
  LUNR_PATH,
  phraseKey as buildPhraseKey,
  qualifiedField,
  searchIndexFile,
  stemTwins,
} from "../builder/search-index.mjs";
import { buildIndex, loadLunr, search } from "../eval/site_search.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const read = (rel) => fs.readFileSync(path.join(REPO_ROOT, rel), "utf8");

// The page's script, and one of its top-level functions by name.
const CLIENT = read("builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js");
function clientFn(name) {
  const m = CLIENT.match(new RegExp(`function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\r?\\n\\}`));
  assert.ok(m, `just-the-docs.js has no ${name}()`);
  return m[0];
}

// The page's search functions, each as the page has it, on the copy of lunr
// given; the functions read `lunr` as the page's global.
const PAGE_FNS = [
  "decodeTokenEntities",
  "separateTokenSetKeys",
  "accumulateSetUnions",
  "installSearchPatches",
  "indexFromData",
  "exactName",
  "phraseKey",
  "indexTermKey",
];
function pageWith(lunr) {
  const table = CLIENT.match(/var NAMED_ENTITIES = \{[^}]*\};/);
  assert.ok(table, "just-the-docs.js has no NAMED_ENTITIES");
  const src = `${table[0]}\n${PAGE_FNS.map(clientFn).join("\n")}\nreturn { ${PAGE_FNS.join(", ")} };`;
  return { lunr, ...new Function("lunr", src)(lunr) };
}

// A copy of the vendored lunr of its own, unpatched, as a page gets it: the
// page's patches go on it without touching the build's copy.
function freshLunr() {
  const module = { exports: {} };
  new Function("module", "exports", "define", fs.readFileSync(LUNR_PATH, "utf8"))(module, module.exports, undefined);
  return module.exports;
}

// The build's copy of lunr, patched (builder/search-index.mjs).
const builderLunr = () => loadLunr(LUNR_PATH);

// A minimal tbdocs page, holding exactly the fields deriveSearchEntries
// and extractSections read: frontmatter.title (+ optional
// search_exclude), renderedContent (post-render HTML, as
// headingLevelNormalizePlugin would have left it), and permalink.
// destPath is only read inside an error message for a page with no
// renderedContent, which these tests never trigger.
function page({ title, content, permalink = "/Widget/", searchExclude, frontmatter = {}, marks }) {
  return {
    frontmatter: {
      title,
      ...(searchExclude === undefined ? {} : { search_exclude: searchExclude }),
      ...frontmatter,
    },
    renderedContent: content,
    permalink,
    destPath: permalink,
    ...(marks ? { searchIndexMarks: marks } : {}),
  };
}

// A minimal tbdocs site: only site.config.search.* and site.config.baseurl
// are read by deriveSearchEntries / extractSections.
function site(searchConfig, baseurl = "") {
  return { config: { search: searchConfig, baseurl } };
}

describe("deriveSearchEntries: heading_level split", () => {
  const content =
    `<h1 id="widget">Widget</h1><p>Intro paragraph.</p>` +
    `<h2 id="methods">Methods</h2><p>Methods body.</p>` +
    `<h3 id="paintpicture">PaintPicture</h3><p>Paint body.</p>`;

  test("heading_level 2 leaves h3 headings embedded in their h2 parent (unchanged behaviour)", () => {
    const entries = deriveSearchEntries([page({ title: "Widget", content })], site({ heading_level: 2 }));

    // Title heading matches the page title with nothing before it, so
    // titleFound suppresses the prefix entry: just the title section and
    // the one h2 section. The h3 heading text is still there, but only as
    // text inside the h2 section's content -- it never becomes its own
    // entry.
    assert.deepEqual(
      entries.map((e) => e.title),
      ["Widget", "Methods"],
    );
    const methods = entries.find((e) => e.title === "Methods");
    assert.match(methods.content, /PaintPicture/);
    assert.match(methods.content, /Paint body/);
  });

  test("heading_level 3 splits the h3 into its own entry", () => {
    const entries = deriveSearchEntries([page({ title: "Widget", content })], site({ heading_level: 3 }));

    assert.deepEqual(
      entries.map((e) => e.title),
      ["Widget", "Methods", "PaintPicture"],
    );
    const methods = entries.find((e) => e.title === "Methods");
    const member = entries.find((e) => e.title === "PaintPicture");
    // The split moved the member's body out of "Methods" and into its own
    // entry -- exactly the granularity fix WIP.Search.md measures.
    assert.doesNotMatch(methods.content, /Paint body/);
    assert.match(member.content, /Paint body/);
    assert.equal(member.relUrl, "/Widget/#paintpicture");
  });
});

describe("deriveSearchEntries: fold_headings", () => {
  test("a generic section folds into the section before it", () => {
    const content =
      `<h1 id="widget">Widget</h1>` +
      `<h2 id="methods">Methods</h2>` +
      `<h3 id="paintpicture">PaintPicture</h3><p>Paint body.</p>` +
      `<h3 id="see-also">See Also</h3><p>See also body.</p>`;
    const entries = deriveSearchEntries(
      [page({ title: "Widget", content })],
      site({ heading_level: 3, fold_headings: ["See Also", "Example"] }),
    );

    // No standalone "See Also" entry: it was appended to PaintPicture's
    // section, which keeps PaintPicture's own title and url.
    assert.deepEqual(
      entries.map((e) => e.title),
      ["Widget", "Methods", "PaintPicture"],
    );
    const member = entries.find((e) => e.title === "PaintPicture");
    assert.equal(member.relUrl, "/Widget/#paintpicture");
    assert.match(member.content, /Paint body/);
    assert.match(member.content, /See also body/);
  });

  test("a generic section with nothing before it on the page keeps its own entry", () => {
    // "See Also" is the page's very first heading (parts[0], the prefix
    // content, is empty) -- there is nothing to fold it into, so it stays
    // a section of its own, and the page-title prefix entry still fires
    // because the title heading was never seen.
    const content = `<h2 id="see-also">See Also</h2><p>orphan generic body.</p>`;
    const entries = deriveSearchEntries(
      [page({ title: "Widget", content })],
      site({ heading_level: 2, fold_headings: ["See Also"] }),
    );

    assert.deepEqual(
      entries.map((e) => e.title),
      ["See Also", "Widget"],
    );
    const seeAlso = entries.find((e) => e.title === "See Also");
    assert.match(seeAlso.content, /orphan generic body/);
    // The trailing prefix entry (titleFound stayed false) points at the
    // bare page permalink, with the (empty) prefix content.
    const prefix = entries.find((e) => e.title === "Widget");
    assert.equal(prefix.relUrl, "/Widget/");
  });

  test("matching is case-insensitive and ignores surrounding whitespace", () => {
    const content =
      `<h1 id="widget">Widget</h1>` +
      `<h2 id="paintpicture">PaintPicture</h2><p>Paint body.</p>` +
      `<h2 id="see-also">  sEe AlSo  </h2><p>See also body.</p>`;
    const entries = deriveSearchEntries(
      [page({ title: "Widget", content })],
      site({ heading_level: 2, fold_headings: [" See Also "] }),
    );

    assert.deepEqual(
      entries.map((e) => e.title),
      ["Widget", "PaintPicture"],
    );
    const member = entries.find((e) => e.title === "PaintPicture");
    assert.match(member.content, /See also body/);
  });

  test("an absent fold_headings list folds nothing", () => {
    const content =
      `<h1 id="widget">Widget</h1>` +
      `<h2 id="paintpicture">PaintPicture</h2><p>Paint body.</p>` +
      `<h2 id="see-also">See Also</h2><p>See also body.</p>`;
    const entries = deriveSearchEntries([page({ title: "Widget", content })], site({ heading_level: 2 }));

    assert.deepEqual(
      entries.map((e) => e.title),
      ["Widget", "PaintPicture", "See Also"],
    );
  });

  test("an empty fold_headings list folds nothing", () => {
    const content =
      `<h1 id="widget">Widget</h1>` +
      `<h2 id="paintpicture">PaintPicture</h2><p>Paint body.</p>` +
      `<h2 id="see-also">See Also</h2><p>See also body.</p>`;
    const entries = deriveSearchEntries(
      [page({ title: "Widget", content })],
      site({ heading_level: 2, fold_headings: [] }),
    );

    assert.deepEqual(
      entries.map((e) => e.title),
      ["Widget", "PaintPicture", "See Also"],
    );
  });
});

describe("deriveSearchEntries: titleFound / prefix entry", () => {
  test("a title heading with no preceding prose suppresses the prefix entry", () => {
    const content = `<h1 id="widget">Widget</h1><p>body.</p>`;
    const entries = deriveSearchEntries([page({ title: "Widget", content })], site({ heading_level: 2 }));

    assert.deepEqual(
      entries.map((e) => e.title),
      ["Widget"],
    );
    assert.equal(entries[0].relUrl, "/Widget/");
  });

  test("prose before the first heading, or a first heading that isn't the title, adds a prefix entry", () => {
    const content = `<p>Some intro prose.</p><h1 id="widget">Widget</h1><p>body.</p>`;
    const entries = deriveSearchEntries([page({ title: "Widget", content })], site({ heading_level: 2 }));

    // Two "Widget"-titled entries: the heading section itself (titleFound
    // stays false because prose precedes it, so it gets its own #id url,
    // same as any other heading), then the prefix entry -- prose before
    // the first heading -- appended after every section, pointing at the
    // bare permalink.
    assert.deepEqual(
      entries.map((e) => e.title),
      ["Widget", "Widget"],
    );
    assert.match(entries[1].content, /Some intro prose/);
    assert.equal(entries[0].relUrl, "/Widget/#widget");
    assert.equal(entries[1].relUrl, "/Widget/");
  });

  test("a later heading that reads like the title is a section, not the title", () => {
    // The Shape page: its h1 is "Shape class", and `### Shape` documents
    // the Shape property. Taken for the title, the property lost its
    // #shape entry, so `Shape.Shape` found nothing.
    const content =
      `<h1 id="widget-class">Widget class</h1><p>Intro.</p>` +
      `<h2 id="properties">Properties</h2>` +
      `<h3 id="widget">Widget</h3><p>The Widget property.</p>`;
    const entries = deriveSearchEntries([page({ title: "Widget", content })], site({ heading_level: 3 }));

    assert.deepEqual(
      entries.map((e) => `${e.title} ${e.relUrl}`),
      [
        "Widget class /Widget/#widget-class",
        "Properties /Widget/#properties",
        "Widget /Widget/#widget",
        "Widget /Widget/",
      ],
    );
    assert.match(entries[2].content, /The Widget property/);
  });
});

describe("deriveSearchEntries: deterministic output", () => {
  test("the same pages in the same order produce byte-identical entries", () => {
    const pages = [
      page({
        title: "Widget",
        content:
          `<h1 id="widget">Widget</h1>` +
          `<h2 id="methods">Methods</h2>` +
          `<h3 id="paintpicture">PaintPicture</h3><p>Paint body.</p>` +
          `<h3 id="see-also">See Also</h3><p>See also body.</p>`,
        permalink: "/Widget/",
      }),
      page({
        title: "Gadget",
        content: `<h1 id="gadget">Gadget</h1><p>Gadget body.</p>`,
        permalink: "/Gadget/",
      }),
    ];
    const cfg = { heading_level: 3, fold_headings: ["See Also"] };

    const a = deriveSearchEntries(pages, site(cfg));
    const b = deriveSearchEntries(pages, site(cfg));

    // Compare the emitted fields, not sourcePage (a fresh page object
    // each call would fail a deep-equal on identity alone, which isn't
    // what "deterministic" is claiming here).
    const strip = (entries) => entries.map(({ sourcePage, ...rest }) => rest);
    assert.deepEqual(strip(a), strip(b));
    // Entry indices (`i`) are sequential and stable across runs.
    assert.deepEqual(
      a.map((e) => e.i),
      b.map((e) => e.i),
    );
  });
});

describe("deriveSearchEntries: search_exclude and no-title skips", () => {
  test("search_exclude: true drops a page entirely", () => {
    const entries = deriveSearchEntries(
      [page({ title: "Widget", content: `<h1 id="widget">Widget</h1>`, searchExclude: true })],
      site({ heading_level: 2 }),
    );
    assert.deepEqual(entries, []);
  });
});

// joinSymbolsToEntries -- the symbol-index join described in
// WIP.Search.md's "Design" §2: entries whose relUrl matches a symbol's
// url gain "names" (bare names) and "qualified" ("Container.Name" forms),
// both space-separated and deduplicated, and "primary", the names whose
// symbol says so. Which do is the twinBASIC plug-in's answer, searchNames:
// types and language elements ("Reader intent"). See builder/tbdocs.mjs's
// searchEntries task for how this runs against the plug-in's symbols.
describe("joinSymbolsToEntries", () => {
  function symbol({ name, container = null, url, primary = false }) {
    return { name, container, url, primary };
  }

  test("a matching symbol attaches names and qualified", () => {
    const entries = [{ i: 0, title: "PaintPicture", relUrl: "/Form/#paintpicture" }];
    const symbols = [symbol({ name: "PaintPicture", container: "Form", url: "/Form/#paintpicture" })];

    const [entry] = joinSymbolsToEntries(entries, symbols);
    assert.equal(entry.names, "PaintPicture");
    assert.equal(entry.qualified, "Form.PaintPicture");
  });

  test("a symbol with no container contributes to names but not qualified", () => {
    const entries = [{ i: 0, title: "Do...Loop", relUrl: "/Core/Do/" }];
    const symbols = [symbol({ name: "Do", container: null, url: "/Core/Do/" })];

    const [entry] = joinSymbolsToEntries(entries, symbols);
    assert.equal(entry.names, "Do");
    assert.equal(entry.qualified, undefined);
  });

  test("URL normalisation: a trailing /index or /index.html, then the trailing slash, joins the same as a bare permalink", () => {
    const variants = ["/Widget/", "/Widget", "/Widget/index", "/Widget/index.html"];
    for (const relUrl of variants) {
      const entries = [{ i: 0, title: "Widget", relUrl }];
      const symbols = [symbol({ name: "Widget", container: null, url: "/Widget/index.html" })];
      const [entry] = joinSymbolsToEntries(entries, symbols);
      assert.equal(entry.names, "Widget", `relUrl ${relUrl} should join`);
    }
  });

  test("a #fragment is compared exactly -- normalising the path around it does not blur two headings on the same page", () => {
    const entries = [
      { i: 0, title: "PaintPicture", relUrl: "/Form/#paintpicture" },
      { i: 1, title: "Refresh", relUrl: "/Form/#refresh" },
    ];
    const symbols = [symbol({ name: "PaintPicture", container: "Form", url: "/Form/index.html#paintpicture" })];

    const [paintPicture, refresh] = joinSymbolsToEntries(entries, symbols);
    assert.equal(paintPicture.names, "PaintPicture");
    assert.equal(refresh.names, undefined);
  });

  test("no matching symbol leaves the entry untouched", () => {
    const entries = [{ i: 0, title: "Unrelated", relUrl: "/Unrelated/" }];
    const symbols = [symbol({ name: "PaintPicture", container: "Form", url: "/Form/#paintpicture" })];

    const [entry] = joinSymbolsToEntries(entries, symbols);
    assert.equal(entry.names, undefined);
    assert.equal(entry.qualified, undefined);
  });

  test("symbols documented on the same URL are deduplicated by name and by qualified form", () => {
    // PaintPicture is a member of six classes, but only Form and
    // PictureBox's URLs are exercised here; both symbols land on the
    // same URL twice (a same-named override, or the join simply running
    // twice over identical input) and must not repeat in the joined
    // string.
    const entries = [{ i: 0, title: "PaintPicture", relUrl: "/Form/#paintpicture" }];
    const symbols = [
      symbol({ name: "PaintPicture", container: "Form", url: "/Form/#paintpicture" }),
      symbol({ name: "PaintPicture", container: "Form", url: "/Form/#paintpicture" }),
    ];

    const [entry] = joinSymbolsToEntries(entries, symbols);
    assert.equal(entry.names, "PaintPicture");
    assert.equal(entry.qualified, "Form.PaintPicture");
  });

  test("multiple symbols on one URL join into one space-separated field each", () => {
    const entries = [{ i: 0, title: "Methods", relUrl: "/Form/#methods" }];
    const symbols = [
      symbol({ name: "PaintPicture", container: "Form", url: "/Form/#methods" }),
      symbol({ name: "Refresh", container: "Form", url: "/Form/#methods" }),
    ];

    const [entry] = joinSymbolsToEntries(entries, symbols);
    assert.equal(entry.names, "PaintPicture Refresh");
    assert.equal(entry.qualified, "Form.PaintPicture Form.Refresh");
  });

  test("primary holds the names whose symbol is primary", () => {
    const entries = [{ i: 0, title: "Methods", relUrl: "/Form/#methods" }];
    const symbols = [
      symbol({ name: "Refresh", container: "Form", url: "/Form/#methods" }),
      symbol({ name: "Show", container: "Form", url: "/Form/#methods", primary: true }),
    ];

    const [entry] = joinSymbolsToEntries(entries, symbols);
    assert.equal(entry.names, "Refresh Show");
    assert.equal(entry.primary, "Show");
  });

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

describe("renderEntryString: byte stability", () => {
  test("an entry with no names/qualified renders identically to before the join existed", () => {
    const entry = {
      i: 0,
      doc: "Widget",
      title: "Widget",
      content: "Widget body. ",
      url: "/Widget/",
      relUrl: "/Widget/",
    };

    assert.equal(
      renderEntryString(entry),
      `"0": {\n` +
        `    "doc": "Widget",\n` +
        `    "title": "Widget",\n` +
        `    "content": "Widget body. ",\n` +
        `    "url": "/Widget/",\n` +
        `    \n` +
        `    "relUrl": "/Widget/"\n` +
        `  }`,
    );
  });

  test("an entry with primary renders it after qualified", () => {
    const entry = {
      i: 0,
      doc: "Left",
      title: "Left",
      content: "Left body. ",
      url: "/Strings/Left",
      relUrl: "/Strings/Left",
      names: "Left",
      primary: "Left",
    };

    assert.equal(
      renderEntryString(entry),
      `"0": {\n` +
        `    "doc": "Left",\n` +
        `    "title": "Left",\n` +
        `    "content": "Left body. ",\n` +
        `    "names": "Left",\n` +
        `    "primary": "Left",\n` +
        `    "url": "/Strings/Left",\n` +
        `    \n` +
        `    "relUrl": "/Strings/Left"\n` +
        `  }`,
    );
  });

  test("an entry with names/qualified inserts both fields right after content", () => {
    const entry = {
      i: 0,
      doc: "Form",
      title: "PaintPicture",
      content: "Paint body. ",
      url: "/Form/%23paintpicture",
      relUrl: "/Form/#paintpicture",
      names: "PaintPicture",
      qualified: "Form.PaintPicture",
    };

    assert.equal(
      renderEntryString(entry),
      `"0": {\n` +
        `    "doc": "Form",\n` +
        `    "title": "PaintPicture",\n` +
        `    "content": "Paint body. ",\n` +
        `    "names": "PaintPicture",\n` +
        `    "qualified": "Form.PaintPicture",\n` +
        `    "url": "/Form/%23paintpicture",\n` +
        `    \n` +
        `    "relUrl": "/Form/#paintpicture"\n` +
        `  }`,
    );
  });
});

// The index has one definition, builder/search-index.mjs, which the build
// runs and the eval replica imports (WIP.Search.md, "The pre-built index").
// The page and the offline copy only load it, so neither may declare a field
// of its own; and every field a query names must be a field of the index.
describe("one index definition: the build, the page, the offline copy and the replica", () => {
  test("only builder/search-index.mjs declares the index's fields", () => {
    for (const rel of [
      "builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js",
      "builder/themes/docs/offline-js.mjs",
      "eval/site_search.mjs",
    ]) {
      assert.doesNotMatch(read(rel), /\.field\(\s*['"]\w+['"]/, `${rel} declares a field of its own`);
    }
    assert.ok(FIELDS.length >= 4, "sanity: expected at least title/content/names/qualified");
  });

  test("every field a query names is a field of the index", () => {
    const fields = new Set(FIELDS.map(([name]) => name));
    for (const rel of ["builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js", "eval/site_search.mjs"]) {
      const src = read(rel);
      const lists = [
        ...src.matchAll(/(?:textFields|plainFields|TEXT_FIELDS|PLAIN_FIELDS)\s*=\s*(\[[^\]]*\])/g),
        ...src.matchAll(/fields:\s*(\[[^\]]*\])/g),
      ];
      assert.ok(lists.length >= 4, `${rel}: found no field lists`);
      for (const [, list] of lists) {
        for (const [, name] of list.matchAll(/['"](\w+)['"]/g)) {
          assert.ok(fields.has(name), `${rel} queries \`${name}\`, which the index has no field for`);
        }
      }
    }
  });

  test("the index keeps English stop words, many of them twinBASIC keywords", () => {
    const docs = {
      0: { doc: "Do...Loop", title: "Do...Loop", content: "Repeats a block.", relUrl: "/Do" },
      1: { doc: "With", title: "With", content: "Runs statements on one object.", relUrl: "/With" },
      2: { doc: "Other", title: "Other", content: "Something else.", relUrl: "/Other" },
    };
    const lunr = builderLunr();
    const ctx = { lunr, index: buildIndex(lunr, docs), docs };
    assert.equal(docs[search(ctx, "Do")[0].ref].relUrl, "/Do");
    assert.equal(docs[search(ctx, "With")[0].ref].relUrl, "/With");
    assert.equal(docs[search(ctx, "loop")[0].ref].relUrl, "/Do", "a dot run did not split its title");
  });
});

// The tokenizer decides what a word becomes, in the index and in a query
// alike, so the build's (installPatches() in builder/search-index.mjs) and
// the page's (installSearchPatches() in just-the-docs.js) must tokenize every
// text the same way: a run of 2+ dots as spaces, `/` as a separator, each
// token's HTML entities decoded after the split, and each token's position
// kept in the text as written. Compared by what they produce, on a copy of
// lunr of the page's own.
describe("tokenizer guard: the build and the page", () => {
  test("installSearchPatches() tokenizes as the build does", () => {
    const page = pageWith(freshLunr());
    page.installSearchPatches();
    assert.ok(page.lunr.tokenizer.dotRunSplit, "the page's tokenizer has no dot-run split");
    const build = builderLunr();
    for (const text of [
      "Do...Loop For Each...Next If...Then...Else",
      "a/b c-d e\tf",
      "Err &amp;H80004005 at&amp;t &lt;&lt;= &#45;&gt; &nbsp;x&nbsp;y &#8617; &bogus;",
      "Form.PaintPicture Debug.Print 1.0 e.g. i.e.",
      "Straße Time$ #If <>",
      "",
    ]) {
      const tokens = (lunr) => lunr.tokenizer(text).map((t) => [t.str, t.metadata.position]);
      assert.deepEqual(tokens(page.lunr), tokens(build), `${JSON.stringify(text)} tokenizes differently`);
    }
  });

  test("installSearchPatches() installs once, and the page installs it before it loads the index", () => {
    const page = pageWith(freshLunr());
    page.installSearchPatches();
    const tokenizer = page.lunr.tokenizer;
    page.installSearchPatches();
    assert.equal(page.lunr.tokenizer, tokenizer, "a second call wrapped the tokenizer again");
    assert.match(
      clientFn("indexFromData"),
      /installSearchPatches\(\);\s*return lunr\.Index\.load\(data\.index\);/,
      "indexFromData() doesn't install the patches before lunr.Index.load",
    );
  });
});

// Sibling to the guards above, for WIP.Search.md's "Reader intent" changes.
// The index side is the build's entryFor(): `exact` and `primary` hold names
// as exactName() writes them, and `page` holds `doc`. The query side lives
// in update() (the offline copy inherits it) and in the eval replica, so
// those two must write names as the build does, share the kind words, trim
// tokens, keep the name fields out of the ordinary clauses, add the
// exact-name clause, and require every word first as a stem with a trailing
// wildcard.
describe("reader-intent guard: the build, the page, the eval replica", () => {
  const onlineSrc = read("builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js");
  const evalSrc = read("eval/site_search.mjs");

  test("the build fills `exact` and `primary` with exactName(), and `page` from `doc`", () => {
    const lunr = builderLunr();
    const docs = {
      0: { doc: "Strings", title: "Left", content: "x", names: "Left Left$", primary: "Left", relUrl: "/L" },
    };
    const entry = entryFor(lunr, docs, "0", new Set());
    assert.equal(entry.exact, `${buildExactName("Left")} ${buildExactName("Left$")}`);
    assert.equal(entry.primary, buildExactName("Left"));
    assert.equal(entry.page, "Strings");
    assert.equal(entryFor(lunr, { 0: { title: "T", content: "" } }, "0", new Set()).exact, "");
  });

  // exactName() and the kind-word list are compared by what they produce,
  // not by their text: the online copy is ES5 and the others are not.
  function extractKindWords(src, label) {
    const m = src.match(/KIND_WORDS = (\[[^\]]*\])/);
    assert.ok(m, `${label} has no KIND_WORDS`);
    return new Function(`return ${m[1]};`)();
  }

  test("the page writes names as the build does, and shares the replica's kind words", () => {
    const online = pageWith(freshLunr()).exactName;
    for (const n of ["Node", "Time$", "#If", "<>", "<<=", "Form.PaintPicture", "vb_Name", "Straße"]) {
      assert.equal(online(n), buildExactName(n), `exactName(${JSON.stringify(n)}) differs`);
    }
    // lunr's trimmer strips non-word characters from both ends of a token,
    // so a written name must start and end with a word character.
    for (const n of ["#If", "<>", "Time$", "*"])
      assert.match(online(n), /^\w.*\w$/, `exactName(${JSON.stringify(n)}) would be trimmed`);
    assert.notEqual(online("#If"), online("If"));
    assert.notEqual(online("Time$"), online("Time"));
    assert.deepEqual(
      extractKindWords(evalSrc, "eval/site_search.mjs"),
      extractKindWords(onlineSrc, "just-the-docs.js"),
    );
  });

  test("the online client and the eval replica build the same query", () => {
    for (const [label, src] of [
      ["just-the-docs.js", onlineSrc],
      ["eval/site_search.mjs", evalSrc],
    ]) {
      assert.match(src, /lunr\.trimmer\(/, `${label} doesn't trim query tokens`);
      assert.match(
        src,
        /\[\s*['"]title['"],\s*['"]content['"],\s*['"]names['"],\s*['"]qualified['"],\s*['"]page['"],\s*['"]relUrl['"]\s*\]/,
        `${label} has no field list without the name fields for the ordinary clauses`,
      );
      assert.match(
        src,
        /exactName\(name\),\s*\{\s*fields:\s*\[\s*['"]exact['"],\s*['"]primary['"]\s*\]\s*\}/,
        `${label} has no exact-name clause`,
      );
      assert.match(src, /lunr\.stemmer\(token\.clone\(\)\)\.toString\(\)/, `${label} doesn't require words as stems`);
      assert.match(src, /presence:\s*lunr\.Query\.presence\.REQUIRED/, `${label} doesn't require every word first`);
      assert.match(src, /usePipeline:\s*false/, `${label}'s required stems would be stemmed again`);
      // A plural kind word names a topic ("Delegate Types"), so it counts
      // as a named word (WIP.Search.md, "Query construction").
      assert.match(
        src,
        /KIND_WORDS\.(includes|indexOf)\(w\.toLowerCase\(\)\)/,
        `${label} doesn't compare kind words as typed`,
      );
    }
  });
});

// Qualified names (WIP.Search.md, "Qualified names and stem twins"): only a
// qualified name reaches `qualified`, typed with a dot or as two adjacent
// words, and there it outweighs a title naming its container.
describe("qualified-name guard: online client, eval replica", () => {
  const read = (rel) => fs.readFileSync(path.join(REPO_ROOT, rel), "utf8");
  const lunr = loadLunr(path.join(REPO_ROOT, "builder/themes/docs/vendor/just-the-docs/assets/js/vendor/lunr.min.js"));

  test("the online client and the eval replica keep plain words off `qualified` the same way", () => {
    for (const [label, src] of [
      ["just-the-docs.js", read("builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js")],
      ["eval/site_search.mjs", read("eval/site_search.mjs")],
    ]) {
      assert.match(
        src,
        /\[\s*['"]title['"],\s*['"]content['"],\s*['"]names['"],\s*['"]page['"],\s*['"]relUrl['"]\s*\]/,
        `${label} has no field list without \`qualified\` for plain words`,
      );
      assert.match(
        src,
        /term\(plainTokens, \{\s*fields: (plainFields|PLAIN_FIELDS),\s*wildcard: lunr\.Query\.wildcard\.TRAILING\s*\}\)/,
        `${label}'s plain words complete in \`qualified\``,
      );
      assert.match(
        src,
        /term\(qualifiedTokens, \{\s*fields: (textFields|TEXT_FIELDS),\s*wildcard: lunr\.Query\.wildcard\.TRAILING\s*\}\)/,
        `${label}'s qualified names don't complete in \`qualified\``,
      );
      assert.match(
        src,
        /term\(pairTokens, \{ fields: \[['"]qualified['"]\], boost: 10 \}\)/,
        `${label} has no clause for two words naming a member`,
      );
      assert.match(
        src,
        /presence: lunr\.Query\.presence\.REQUIRED,\s*boost: 0/,
        `${label}'s required words score in \`qualified\``,
      );
    }
  });

  test("the replica ranks the member a qualified name names first", () => {
    // biome-ignore format: a table, one entry per line
    const docs = {
      0: { doc: "FileListBox", title: "FileListBox", content: "A list of files. Name, Font.", names: "FileListBox", primary: "FileListBox", relUrl: "/FileListBox" },
      1: { doc: "FileListBox", title: "Name", content: "The control's name.", names: "Name", qualified: "FileListBox.Name", relUrl: "/FileListBox#name" },
      2: { doc: "Slider", title: "Slider", content: "A slider. KeyDown.", names: "Slider", primary: "Slider", relUrl: "/Slider" },
      3: { doc: "Slider", title: "KeyDown, KeyPress, KeyUp", content: "Raised when a key is pressed.", names: "KeyDown KeyPress KeyUp", qualified: "Slider.KeyDown Slider.KeyPress Slider.KeyUp", relUrl: "/Slider#keys" },
      4: { doc: "VbFileAttribute", title: "VbFileAttribute", content: "File attributes.", relUrl: "/VbFileAttribute" },
      5: { doc: "StorageTypeConstants", title: "StorageTypeConstants", content: "Storage types. vbFile.", names: "StorageTypeConstants vbFile", qualified: "StorageTypeConstants.vbFile", primary: "StorageTypeConstants", relUrl: "/StorageType" },
      6: { doc: "Input", title: "Input", content: "Reads from a file.", names: "Input", qualified: "_HiddenModule.Input", relUrl: "/Input" },
      7: { doc: "_HiddenModule", title: "_HiddenModule", content: "Holds Input and Width.", names: "_HiddenModule", primary: "_HiddenModule", relUrl: "/HiddenModule" },
      8: { doc: "Form", title: "Events", content: "The events a form raises.", relUrl: "/Form#events" },
      9: { doc: "Form", title: "OLEDragDrop, OLEDragOver, OLEStartDrag", content: "Raised during a drag. These events of the form...", names: "OLEDragDrop OLEDragOver OLEStartDrag", qualified: "Form.OLEDragDrop Form.OLEDragOver Form.OLEStartDrag", relUrl: "/Form#ole" },
    };
    const attributes = [
      "vbNormal",
      "vbReadOnly",
      "vbHidden",
      "vbSystem",
      "vbVolume",
      "vbDirectory",
      "vbArchive",
      "vbAlias",
    ];
    Object.assign(docs[4], {
      names: ["VbFileAttribute", ...attributes].join(" "),
      qualified: attributes.map((a) => `VbFileAttribute.${a}`).join(" "),
      primary: "VbFileAttribute",
    });
    for (let k = 0; k < 30; k++) {
      docs[100 + k] = {
        doc: `Control${k}`,
        title: "KeyDown",
        content: "Raised when a key is pressed.",
        names: "KeyDown",
        qualified: `Control${k}.KeyDown`,
        relUrl: `/Control${k}#keydown`,
      };
      docs[200 + k] = {
        doc: `Control${k}`,
        title: "Name",
        content: "The control's name.",
        names: "Name",
        qualified: `Control${k}.Name`,
        relUrl: `/Control${k}#name`,
      };
      docs[300 + k] = {
        doc: "Form",
        title: `Member${k}`,
        content: "Runs before the form raises its other events.",
        names: `Member${k}`,
        qualified: `Form.Member${k}`,
        relUrl: `/Form#member${k}`,
      };
    }
    const ctx = { lunr, index: buildIndex(lunr, docs), docs };
    const urls = (q) => search(ctx, q).map((r) => docs[r.ref].relUrl);
    // Before, the container's page came first, and a heading naming three
    // events fell behind every other control's KeyDown.
    assert.equal(urls("FileListBox.Name")[0], "/FileListBox#name");
    assert.equal(urls("Slider.KeyDown")[0], "/Slider#keys");
    // Two words name the member too.
    assert.equal(urls("FileListBox Name")[0], "/FileListBox#name");
    // A plain word that begins a container's name doesn't complete to its
    // members.
    assert.equal(urls("vbFile")[0], "/StorageType");
    // Nor does a required word, though it still counts where only
    // `qualified` holds it.
    assert.equal(urls("Form events")[0], "/Form#events");
    assert.ok(urls("_HiddenModule Input").includes("/Input"));
  });

  // Stem twins (WIP.Search.md, "Qualified names and stem twins"): `Printer.Font` and
  // `Printer.Fonts` stem alike, so `qualified` also holds each whole.
  test("the build fills `qualified` via qualifiedField(), and both queries match a whole name there", () => {
    const docs = { 0: { qualified: "Printer.Font" }, 1: { qualified: "Printer.Fonts" } };
    const twins = stemTwins(lunr, docs);
    assert.equal(entryFor(lunr, docs, "1", twins).qualified, qualifiedField(lunr, docs[1], twins));
    for (const [label, src] of [
      ["just-the-docs.js", read("builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js")],
      ["eval/site_search.mjs", read("eval/site_search.mjs")],
    ]) {
      assert.match(
        src,
        /term\(wholeQualified, \{ fields: \[['"]qualified['"]\], boost: 10 \}\)/,
        `${label} has no clause for a whole qualified name`,
      );
    }
  });

  test("the build finds the stem twins and writes each whole as the page's query does", () => {
    const docs = {
      0: { qualified: "Printer.Font Printer.FontCount" },
      1: { qualified: "Printer.Fonts" },
      2: { qualified: "Strings.Left Strings.Left$ Strings.LeftB" },
      3: { qualified: "Form.PaintPicture" },
      4: {},
    };
    const twins = stemTwins(lunr, docs);
    assert.deepEqual([...twins].sort(), ["printer.font", "printer.fonts", "strings.left", "strings.left$"]);
    // A name with no twin is held as before.
    assert.equal(qualifiedField(lunr, docs[3], twins), "Form.PaintPicture");
    assert.equal(qualifiedField(lunr, docs[1], twins), "Printer.Fonts printer_2efonts_");
    // The whole name is the one the page's query writes for `Printer.Fonts`.
    assert.equal(pageWith(freshLunr()).exactName("printer.fonts"), "printer_2efonts_");
  });

  test("the replica tells stem twins apart, typed with a dot or as two words", () => {
    // biome-ignore format: a table, one entry per line
    const docs = {
      0: { doc: "Printer", title: "Printer", content: "The printer. Font, Fonts.", names: "Printer", primary: "Printer", relUrl: "/Printer" },
      1: { doc: "Printer", title: "Font", content: "The font to print with.", names: "Font", qualified: "Printer.Font", relUrl: "/Printer#font" },
      2: { doc: "Printer", title: "Fonts", content: "The fonts the printer has.", names: "Fonts", qualified: "Printer.Fonts", relUrl: "/Printer#fonts" },
    };
    for (let k = 0; k < 30; k++)
      docs[100 + k] = { doc: `Page ${k}`, title: `Page ${k}`, content: "unrelated text", relUrl: `/P${k}` };
    const ctx = { lunr, index: buildIndex(lunr, docs), docs };
    const first = (q) => docs[search(ctx, q)[0].ref].relUrl;
    // Before, both names ranked their entries in the same order, since
    // every clause saw the one stem `printer.font`.
    assert.equal(first("Printer.Font"), "/Printer#font");
    assert.equal(first("Printer.Fonts"), "/Printer#fonts");
    assert.equal(first("Printer Font"), "/Printer#font");
    assert.equal(first("Printer Fonts"), "/Printer#fonts");
  });
});

// Hand-marked index entries (WIP.Search.md, "Hand-marked index entries"): the front matter's `index` / `index_also`, and the same on
// a heading, which render.mjs's searchIndexMarksPlugin lifts off it into
// page.searchIndexMarks, keyed by the heading's id.
describe("index marks: from the page to its entries", () => {
  const content =
    '<h1 id="widget">Widget</h1><p>Intro.</p>' +
    '<h2 id="methods">Methods</h2><p>Methods.</p>' +
    '<h3 id="paint">Paint</h3><p>Paints.</p>' +
    '<h4 id="deep">Deep</h4><p>Deep.</p>' +
    '<h3 id="see-also">See Also</h3><p>Links.</p>';
  const cfg = site({ heading_level: 3, fold_headings: ["See Also"] });
  const byUrl = (entries) => Object.fromEntries(entries.map((e) => [e.relUrl, e]));

  test("front matter marks the page's own entry", () => {
    const entries = deriveSearchEntries(
      [
        page({
          title: "Widget",
          content,
          frontmatter: { index: "late binding", index_also: ["early binding", "binding"] },
        }),
      ],
      cfg,
    );
    const e = byUrl(entries)["/Widget/"];
    assert.deepEqual(e.index, ["late binding"]);
    assert.deepEqual(e.index_also, ["early binding", "binding"]);
    assert.equal(byUrl(entries)["/Widget/#methods"].index, undefined);
  });

  test("a page whose first heading isn't its title marks its prefix entry", () => {
    const entries = deriveSearchEntries(
      [
        page({
          title: "Other",
          content,
          frontmatter: { index: "late binding" },
        }),
      ],
      cfg,
    );
    assert.deepEqual(byUrl(entries)["/Widget/"].index, ["late binding"]);
    assert.equal(byUrl(entries)["/Widget/#widget"].index, undefined);
  });

  test("a heading's mark goes to the entry holding that heading", () => {
    const entries = byUrl(
      deriveSearchEntries(
        [
          page({
            title: "Widget",
            content,
            marks: [
              { id: "paint", index: "painting; drawing" },
              { id: "deep", index_also: "deep term" },
              { id: "see-also", index_also: "folded term" },
            ],
          }),
        ],
        cfg,
      ),
    );
    assert.deepEqual(entries["/Widget/#paint"].index, ["painting", "drawing"]);
    // #deep is an h4, below heading_level, and See Also folds: both are
    // held by the #paint entry.
    assert.deepEqual(entries["/Widget/#paint"].index_also, ["deep term", "folded term"]);
  });

  test("terms are trimmed, kept once regardless of case, and a main term is not also secondary", () => {
    const [e] = deriveSearchEntries(
      [
        page({
          title: "Widget",
          content: "<h1>Widget</h1>",
          frontmatter: {
            index: ["  late   binding ", "Late Binding"],
            index_also: "late binding; LATE binding; other",
          },
        }),
      ],
      cfg,
    );
    assert.deepEqual(e.index, ["late binding"]);
    assert.deepEqual(e.index_also, ["other"]);
  });

  test("a value that isn't a term or a list of terms fails the build", () => {
    assert.throws(
      () => deriveSearchEntries([page({ title: "Widget", content, frontmatter: { index: 64 } })], cfg),
      /front matter `index`: expected a term or a list of terms/,
    );
  });

  test("a mark on a heading no entry holds fails the build", () => {
    assert.throws(
      () => deriveSearchEntries([page({ title: "Widget", content, marks: [{ id: "nowhere", index: "x" }] })], cfg),
      /heading #nowhere carries a search index entry/,
    );
  });

  test("an unmarked page produces no index fields", () => {
    for (const e of deriveSearchEntries([page({ title: "Widget", content })], cfg)) {
      assert.equal("index" in e, false);
      assert.equal("index_also" in e, false);
    }
  });
});

describe("index marks: one main entry per term", () => {
  test("two places claiming the same main term fail, ignoring case and hyphens", () => {
    assert.throws(
      () =>
        checkIndexTerms([
          { relUrl: "/A/", index: ["64-bit compilation"] },
          { relUrl: "/B/#x", index: ["64 Bit Compilation"] },
        ]),
      /"64 bit compilation": \/A\/, \/B\/#x/,
    );
  });

  test("the same term as a secondary entry elsewhere is fine", () => {
    checkIndexTerms([
      { relUrl: "/A/", index: ["late binding"] },
      { relUrl: "/B/", index_also: ["late binding"] },
    ]);
  });

  test("renderEntryString writes the terms as lists after primary", () => {
    const out = renderEntryString({
      i: 0,
      doc: "W",
      title: "W",
      content: "",
      url: "/W/",
      relUrl: "/W/",
      primary: "W",
      index: ["late binding"],
      index_also: ["a", "b"],
    });
    assert.match(out, /"primary": "W",\n {4}"index": \["late binding"\],\n {4}"index_also": \["a","b"\],\n {4}"url"/);
  });
});

// The shorthand for optional and alternative words in a term (`hide [a|the]
// panel`): authoring only. The output is what the expanded terms, written out,
// give; nothing after parseIndexTerms knows brackets.
describe("index terms: bracket groups", () => {
  const forms = (t) => parseIndexTerms(t, "p.md");

  test("a group is optional words, in the order written", () => {
    assert.deepEqual(forms("hide [a] panel"), ["hide panel", "hide a panel"]);
    assert.deepEqual(forms("hide [a|the] panel"), ["hide panel", "hide a panel", "hide the panel"]);
    assert.deepEqual(forms("[the] debugger"), ["debugger", "the debugger"]);
    assert.deepEqual(forms("close panel [now]"), ["close panel", "close panel now"]);
    assert.deepEqual(forms("open [the|a new] panel"), ["open panel", "open the panel", "open a new panel"]);
  });

  test("two groups give every combination, and spaces never double", () => {
    const all = forms("[a|the] [new] panel");
    assert.deepEqual(all, ["panel", "new panel", "a panel", "a new panel", "the panel", "the new panel"]);
    assert.ok(all.every((t) => t === t.trim() && !t.includes("  ")));
  });

  test("forms that coincide are one term, ignoring case", () => {
    assert.deepEqual(forms("[a|A] panel"), ["panel", "a panel"]);
    assert.deepEqual(forms("hide [a|a] panel"), ["hide panel", "hide a panel"]);
  });

  test("a list, `;` and a term with no bracket work as they did", () => {
    assert.deepEqual(forms(["late binding", "hide [a] panel"]), ["late binding", "hide panel", "hide a panel"]);
    assert.deepEqual(forms("x [y]; late  binding"), ["x", "x y", "late binding"]);
    assert.deepEqual(forms("Array(s)"), ["Array(s)"]);
  });

  const refused = [
    ["customi[s|z]e", /group must start at a word/],
    ["[a]b panel", /group must end at a word/],
    ["a [b|c]d", /group must end at a word/],
    ["[a] [b] [c] panel", /more than 2 groups/],
    ["hide [a|] panel", /empty alternative/],
    ["hide [|a] panel", /empty alternative/],
    ["hide [] panel", /empty group/],
    ["hide [a panel", /never closed/],
    ["hide a] panel", /no "\[" before it/],
    ["hide [a [b]] panel", /inside a group/],
    ["hide [a]] panel", /group must end at a word/],
    ["[a|the]", /no word outside the groups/],
  ];
  for (const [term, why] of refused) {
    test(`${term} fails the build, naming the page and the term as written`, () => {
      assert.throws(
        () => forms(term),
        (e) => why.test(e.message) && e.message.startsWith("p.md: ") && e.message.includes(`"${term}"`),
      );
    });
  }

  test("a term that begins with a bracket is read as a list by YAML: it fails, and quoted it works", () => {
    assert.throws(() => parseFrontmatter("---\nindex: [the] debugger\n---\nbody\n"), /bad indentation/);
    assert.throws(() => parseFrontmatter("---\nindex:\n  - [the] debugger\n---\nbody\n"), /bad indentation/);
    assert.deepEqual(parseFrontmatter('---\nindex: "[the] debugger"\n---\n').data.index, "[the] debugger");
    assert.deepEqual(parseFrontmatter("---\nindex:\n  - hide [a] panel\n---\n").data.index, ["hide [a] panel"]);
    // A term that is only a group parses, as a list of the word:
    assert.throws(() => forms([["the"], "debugger"]), /put it in quotes/);
  });

  test("the heading attribute keeps brackets and the pipe through the parser", () => {
    const md = createMarkdownIt({ highlighter: null, linkTables: null, baseurl: "", staticFiles: new Set() });
    const env = { page: { permalink: "/x", srcRel: "x.md" } };
    md.render('## Show\n{: index="hide [a|the] panel; [the] debugger" }\n\ntext\n', env);
    assert.deepEqual(env.searchIndexMarks, [{ id: "show", index: "hide [a|the] panel; [the] debugger" }]);
  });

  test("a term written with brackets and the same terms written out give the same entries", () => {
    const content = '<h1 id="widget">Widget</h1><p>Intro.</p><h2 id="panels">Panels</h2><p>Text.</p>';
    const cfg = site({ heading_level: 3 });
    const make = (fm, marks) => [page({ title: "Widget", content, frontmatter: fm, marks })];
    const short = deriveSearchEntries(
      make({ index: "[the] debugger", index_also: ["hide [a|the] panel", "x"] }, [
        { id: "panels", index: "open [a] panel; close [a|the] panel", index_also: "a [b] c" },
      ]),
      cfg,
    );
    const long = deriveSearchEntries(
      make(
        {
          index: ["debugger", "the debugger"],
          index_also: ["hide panel", "hide a panel", "hide the panel", "x"],
        },
        [
          {
            id: "panels",
            index: "open panel; open a panel; close panel; close a panel; close the panel",
            index_also: "a c; a b c",
          },
        ],
      ),
      cfg,
    );
    const bare = (es) => es.map(({ indexWritten, ...rest }) => ({ ...rest, sourcePage: undefined }));
    assert.deepEqual(bare(short), bare(long));
    assert.equal(short.map(renderEntryString).join(","), long.map(renderEntryString).join(","));
    assert.ok(short.some((e) => e.indexWritten));
    assert.ok(
      long.every((e) => e.indexWritten === undefined),
      "an entry with no bracket carries no bookkeeping",
    );
  });

  test("the one-main-entry rule applies to each expanded form, and names the term as written", () => {
    const cfg = site({ heading_level: 3 });
    const a = deriveSearchEntries(
      [
        page({
          title: "A",
          content: '<h1 id="a">A</h1><p>.</p>',
          permalink: "/A/",
          frontmatter: { index: "hide [a] panel" },
        }),
      ],
      cfg,
    );
    const b = deriveSearchEntries(
      [
        page({
          title: "B",
          content: '<h1 id="b">B</h1><p>.</p>',
          permalink: "/B/",
          frontmatter: { index: "hide a panel" },
        }),
      ],
      cfg,
    );
    assert.throws(() => checkIndexTerms([...a, ...b]), /"hide a panel": \/A\/ \(written "hide \[a\] panel"\), \/B\//);
    // A secondary entry elsewhere is still fine:
    const c = deriveSearchEntries(
      [
        page({
          title: "C",
          content: '<h1 id="c">C</h1><p>.</p>',
          permalink: "/C/",
          frontmatter: { index_also: "hide [a] panel" },
        }),
      ],
      cfg,
    );
    checkIndexTerms([...a, ...c]);
  });
});

describe("index marks: render.mjs lifts them off headings", () => {
  const md = createMarkdownIt({
    highlighter: null,
    linkTables: { byPath: new Map() },
    baseurl: "",
    staticFiles: new Set(),
  });

  test("a heading's index and index_also leave the HTML and land in env, keyed by id", () => {
    const env = { page: { srcRel: "t.md" } };
    const html = md.render(
      '## Object\n{: index="late binding" index_also="object variable; COM object" }\n\ntext\n',
      env,
    );
    assert.equal(html.includes("index"), false, html);
    assert.match(html, /<h2 id="object">Object<\/h2>/);
    assert.deepEqual(env.searchIndexMarks, [
      { id: "object", index: "late binding", index_also: "object variable; COM object" },
    ]);
  });

  test("a pinned id is the one the mark is keyed by", () => {
    const env = { page: { srcRel: "t.md" } };
    md.render('### Foo {: #custom index="x" }\n', env);
    assert.deepEqual(env.searchIndexMarks, [{ id: "custom", index: "x" }]);
  });

  test("the attribute on anything but a heading fails the build", () => {
    assert.throws(
      () => md.render('para\n{: index="x" }\n', { page: { srcRel: "p.md" } }),
      /p\.md: .* on <p>; only a heading/,
    );
    assert.throws(
      () => md.render('a [link](x){: index_also="x" } b\n', { page: { srcRel: "p.md" } }),
      /on <a>; only a heading/,
    );
  });
});

// The index-term patch: the build writes each term with indexTermKey() and
// indexField(), and the page's query must build the same key from the words
// a reader types. Compared by what they produce, like exactName() above.
describe("index-term guard: the build, the page, the eval replica", () => {
  const onlineSrc = read("builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js");
  const evalSrc = read("eval/site_search.mjs");
  const lunr = builderLunr();

  test("the build fills the index field and the content with the terms; both queries name them", () => {
    const doc = { title: "T", content: "Body.", index: ["late binding"], index_also: ["File I/O"] };
    const entry = entryFor(lunr, { 0: doc }, "0", new Set());
    assert.equal(entry.index, indexField(lunr, doc));
    assert.equal(entry.content, indexedContent(doc));
    for (const [label, src] of [
      ["just-the-docs.js", onlineSrc],
      ["eval/site_search.mjs", evalSrc],
    ]) {
      assert.match(
        src,
        /term\(key, \{ fields: \[['"]index['"]\], boost: 5, usePipeline: false \}\)/,
        `${label} has no main index-term clause`,
      );
      assert.match(
        src,
        /term\(key \+ ['"]_['"], \{ fields: \[['"]index['"]\], boost: 1, usePipeline: false \}\)/,
        `${label} has no secondary index-term clause`,
      );
      assert.match(src, /b - a <= 4/, `${label} doesn't match runs of up to four words`);
    }
  });

  test("the page writes a term as the build does, and a query names it the same way", () => {
    const page = pageWith(freshLunr());
    page.installSearchPatches();
    for (const t of [
      "late binding",
      "64-bit compilation",
      "File I/O",
      "Do...Loop",
      "#If directives",
      "conditional compilation",
      "&amp;H80004005 codes",
      "  ",
    ]) {
      assert.equal(page.indexTermKey(t), buildIndexTermKey(lunr, t), `indexTermKey(${JSON.stringify(t)}) differs`);
    }
    assert.equal(indexedContent({ content: "Body." }), "Body.");
    assert.equal(
      indexedContent({ content: "Body.", index: ["late binding"], index_also: ["File I/O"] }),
      "Body. late binding File I/O",
    );
    // A secondary term is its main key with one more `_`, which is how the
    // query tells them apart; a term of no words is left out.
    assert.equal(indexField(lunr, { index_also: ["late binding"] }), buildIndexTermKey(lunr, "late binding") + "_");
    assert.equal(
      indexField(lunr, { index: ["late binding", "  "], index_also: ["File I/O"] }),
      `${buildIndexTermKey(lunr, "late binding")} ${buildIndexTermKey(lunr, "File I/O")}_`,
    );
    assert.equal(buildIndexTermKey(lunr, "  "), "");
    // The page's query key: the typed words, tokenized and trimmed, as
    // phraseKey() joins them.
    const queryKey = (q) =>
      page.phraseKey(
        page.lunr
          .tokenizer(q)
          .map((t) => page.lunr.trimmer(t))
          .filter((t) => t.str !== ""),
      );
    assert.equal(queryKey("Late-Binding"), buildIndexTermKey(lunr, "late binding"));
    assert.equal(queryKey("64 bit compilations"), buildIndexTermKey(lunr, "64-bit compilation"));
    assert.equal(
      queryKey("late binding"),
      buildPhraseKey(
        lunr,
        lunr
          .tokenizer("late binding")
          .map((t) => lunr.trimmer(t))
          .filter((t) => t.str !== ""),
      ),
    );
    // One token, so no field split or stemmer touches it again at index time.
    assert.equal(lunr.tokenizer(buildIndexTermKey(lunr, "64-bit compilation")).length, 1);
  });

  test("the replica ranks a marked entry first, and its secondary entry next", () => {
    // biome-ignore format: a table, one entry per line
    const docs = {
      0: { doc: "Glossary", title: "late binding and early binding", content: "late binding late binding late binding", relUrl: "/Gloss#late" },
      1: { doc: "Data types", title: "Object", content: "Calls resolve at run time.", relUrl: "/Types#object", index: ["late binding"] },
      2: { doc: "CreateObject", title: "CreateObject", content: "Makes an object.", relUrl: "/CreateObject", index_also: ["late binding"] },
      3: { doc: "Filler", title: "Filler", content: "late words and binding words", relUrl: "/Filler" },
    };
    // Unmarked entries, as on the site, where nearly every entry is: without
    // pinIndexFieldLengths(), the index field's average length falls toward
    // zero and a marked entry's match counts for almost nothing.
    for (let k = 4; k < 200; k++)
      docs[k] = { doc: `Page ${k}`, title: `Page ${k}`, content: "unrelated text", relUrl: `/P${k}` };
    const ctx = { lunr, index: buildIndex(lunr, docs), docs };
    const urls = (q) => search(ctx, q).map((r) => docs[r.ref].relUrl);
    assert.deepEqual(urls("late binding").slice(0, 2), ["/Types#object", "/CreateObject"]);
    // Naming only part of a term doesn't match it.
    assert.notEqual(urls("binding")[0], "/Types#object");
  });
});

// lunr 2.3.9 keys token-set nodes for minimisation by TokenSet#toString(),
// which runs each edge's label into its child's id, so two different nodes
// can share a key and be merged: the index's token set then holds invented
// words, and a wildcard query reaching one throws (WIP.Search.md, "lunr
// patches"). The page installs separated keys before Index.load makes the
// token set, and so does the build's copy of lunr, which the replica queries.
describe("token-set key guard: the page and the build's lunr", () => {
  const lunrPath = LUNR_PATH;
  const lunr = loadLunr(lunrPath);
  const lunrsOwn = new Function(
    `return ${read(path.relative(REPO_ROOT, lunrPath)).match(/TokenSet\.prototype\.toString=(function\(\)\{.*?return e\})/)[1]};`,
  )();
  // From id 3, lunr's own keys give node `c` ({1 -> leaf, 5 -> leaf}) and
  // node `e` ({1 -> the node with id 656}) the one key `01656`.
  const words = ["c1", "c5", ...Array.from({ length: 491 }, (_, i) => `d${String(i).padStart(3, "0")}`), "e1x"];
  const tokenSet = (key) => {
    const [saved, nextId] = [lunr.TokenSet.prototype.toString, lunr.TokenSet._nextId];
    lunr.TokenSet.prototype.toString = key;
    lunr.TokenSet._nextId = 3;
    try {
      return new Set(lunr.TokenSet.fromArray(words).toArray());
    } finally {
      lunr.TokenSet.prototype.toString = saved;
      lunr.TokenSet._nextId = Math.max(nextId, lunr.TokenSet._nextId);
    }
  };
  const exact = (set) => set.size === words.length && words.every((w) => set.has(w));

  test("lunr's own keys still invent and lose words for the fixture", () => {
    const set = tokenSet(lunrsOwn);
    assert.ok(
      set.has("e1") && set.has("e5") && !set.has("e1x"),
      "the fixture no longer reproduces lunr's key collision; find a new one or drop the patch",
    );
  });

  test("the online client's and the replica's keys keep the fixture exact", () => {
    const fake = { TokenSet: { prototype: { toString: lunrsOwn } } };
    const src = read("builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js").match(
      /function separateTokenSetKeys\(\) \{[\s\S]*?\n\}/,
    );
    assert.ok(src, "just-the-docs.js has no separateTokenSetKeys()");
    new Function("lunr", `${src[0]}\nseparateTokenSetKeys();`)(fake);
    assert.notEqual(fake.TokenSet.prototype.toString, lunrsOwn);
    assert.ok(exact(tokenSet(fake.TokenSet.prototype.toString)), "the online client's keys still collide");
    assert.notEqual(lunr.TokenSet.prototype.toString, lunrsOwn);
    assert.ok(exact(tokenSet(lunr.TokenSet.prototype.toString)), "the replica's keys still collide");
  });

  test("the page and the build install the separated keys with their patches", () => {
    assert.match(
      clientFn("installSearchPatches"),
      /lunr\.tokenizer = dotRunSplitTokenizer;\s*\}\s*separateTokenSetKeys\(\);/,
    );
    assert.match(read("builder/search-index.mjs"), /\s+separateTokenSetKeys\(lunr\);\s+accumulateSetUnions\(lunr\);/);
  });
});

// Whole titles (WIP.Search.md, "Whole titles"): a query of two or more
// words that reads the same as a result's title, or its page title plus
// title, scores three times as much, after lunr ranks.
describe("whole-title guard: online client, eval replica", () => {
  const lunr = loadLunr(LUNR_PATH);
  const onlineSrc = read("builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js");
  const evalSrc = read("eval/site_search.mjs");
  const fn = (src, name, label) => {
    const m = src.match(new RegExp(`function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\r?\\n\\}`));
    assert.ok(m, `${label} has no ${name}()`);
    return m[0];
  };
  const boost = (src, label) => {
    const m = src.match(/WHOLE_TITLE_BOOST = (\d+(\.\d+)?);/);
    assert.ok(m, `${label} has no WHOLE_TITLE_BOOST`);
    return m[0];
  };
  // The page has its own phraseKey() and indexTermKey(); the replica uses
  // the build's (builder/search-index.mjs).
  const load = (src, label, names) =>
    `var ${boost(src, label)}\n` + names.map((n) => fn(src, n, label)).join("\n") + "\nreturn boostWholeTitles;";

  test("both boost the same results by the same factor", () => {
    const online = new Function(
      "lunr",
      load(onlineSrc, "just-the-docs.js", ["phraseKey", "indexTermKey", "boostWholeTitles"]),
    )(lunr);
    const replica = new Function(
      "phraseKey",
      "indexTermKey",
      load(evalSrc, "eval/site_search.mjs", ["boostWholeTitles"]),
    )(buildPhraseKey, buildIndexTermKey);
    assert.equal(boost(onlineSrc, "just-the-docs.js"), boost(evalSrc, "eval/site_search.mjs"));
    const docs = {
      0: { doc: "DTPicker", title: "DTPicker class" },
      1: { doc: "Return Syntax", title: "Return Syntax" },
      2: { doc: "DTPicker", title: "Properties" },
      3: { doc: "Other", title: "DTPicker-Properties!" },
      4: {},
    };
    const results = () => [0, 1, 2, 3, 4].map((ref) => ({ ref: String(ref), score: [10, 6, 4, 1, 0.5][ref] }));
    const tokens = (q) =>
      lunr
        .tokenizer(q)
        .map((t) => lunr.trimmer(t))
        .filter((t) => t.str !== "");
    const run = (q) => {
      const a = online(results(), docs, tokens(q), {});
      const b = replica(lunr, results(), docs, tokens(q), new Map());
      assert.deepEqual(a, b, `the two rank ${JSON.stringify(q)} differently`);
      return a.map((r) => r.ref);
    };
    // The section, by its page title plus its own; and a title spelled
    // with other punctuation and case.
    assert.deepEqual(run("dtpicker properties"), ["2", "0", "1", "3", "4"]);
    assert.deepEqual(run("Return syntax"), ["1", "0", "2", "3", "4"]);
    // One word is never boosted, nor is part of a title.
    assert.deepEqual(run("DTPicker"), ["0", "1", "2", "3", "4"]);
    assert.deepEqual(run("DTPicker Properties class"), ["0", "1", "2", "3", "4"]);
  });

  test("both apply it to the final results", () => {
    assert.match(onlineSrc, /var titleKeys = \{\};/, "just-the-docs.js keeps no keys");
    assert.match(
      onlineSrc,
      /\}\s*results = boostWholeTitles\(results, docs, baseTokens, titleKeys\);\s*var statusEl/,
      "just-the-docs.js doesn't boost the final results",
    );
    assert.match(
      evalSrc,
      /return boostWholeTitles\(lunr, results, docs, baseTokens, titleKeys\.get\(docs\)\);\s*\}/,
      "the replica doesn't boost the final results",
    );
  });

  test("the replica ranks a page's section first by its whole title", () => {
    const docs = {
      0: {
        doc: "DTPicker",
        title: "DTPicker class",
        content:
          "A date and time picker control. The field shows the date, formatted per Format; its properties set the rest.",
        relUrl: "/DTPicker#dtpicker-class",
      },
      1: { doc: "DTPicker", title: "Properties", content: " ", relUrl: "/DTPicker#properties" },
    };
    // As on the site, a few percent of entries are a Properties section,
    // so lunr alone puts the class's heading first: it holds the rarer word
    // in `title`, the section only in `page`.
    for (let k = 2; k < 20; k++)
      docs[k] = { doc: `Control${k}`, title: "Properties", content: " ", relUrl: `/Control${k}#properties` };
    for (let k = 20; k < 1000; k++)
      docs[k] = { doc: `Page ${k}`, title: `Page ${k}`, content: "unrelated text", relUrl: `/P${k}` };
    const urls = (q) => search({ lunr, index: buildIndex(lunr, docs), docs }, q).map((r) => docs[r.ref].relUrl);
    assert.equal(urls("DTPicker Properties")[0], "/DTPicker#properties");
    assert.equal(urls("DTPicker")[0], "/DTPicker#dtpicker-class");
  });
});

// Entities (WIP.Search.md, "lunr patches"): the search data
// keeps the page's HTML entities, which the results panel needs, so the
// build's and the page's tokenizer wrappers decode them per token, after the
// split.
describe("entity guard: the build, the page", () => {
  const lunr = loadLunr(LUNR_PATH);

  test("both decode each token in the tokenizer wrapper", () => {
    for (const [label, src] of [
      ["just-the-docs.js", clientFn("installSearchPatches")],
      ["builder/search-index.mjs", read("builder/search-index.mjs")],
    ]) {
      assert.match(
        src,
        /return originalTokenizer\(input\)\.map\(decodeTokenEntities\);/,
        `${label}'s tokenizer wrapper doesn't decode entities`,
      );
    }
  });

  test("the page and the build decode alike, keeping each token's position", () => {
    const online = pageWith(freshLunr()).decodeTokenEntities;
    const replica = decodeTokenEntities;
    const text =
      "Err &amp;H80004005 at&amp;t &lt;&lt;= &#45;&gt; &#8617; &#x41; &bogus; &#1114112; a&nbsp;b &quot;&apos; plain";
    // Tokens as lunr's tokenizer makes them: lowercased, positioned in the
    // escaped text.
    const tokens = (decode) =>
      text.split(" ").map((str) => decode(new lunr.Token(str.toLowerCase(), { position: [0, str.length] })));
    const a = tokens(online);
    const b = tokens(replica);
    assert.deepEqual(
      a.map((t) => t.str),
      b.map((t) => t.str),
    );
    assert.deepEqual(
      a.map((t) => t.str),
      ["err", "&h80004005", "at&t", "<<=", "->", "↩", "a", "&bogus;", "&#1114112;", "a\u{A0}b", "\"'", "plain"],
    );
    assert.deepEqual(
      a[1].metadata.position,
      [0, "&amp;H80004005".length],
      "a decoded token lost its position in the escaped text",
    );
  });

  test("the replica finds an entity-escaped hex literal, and highlights it where it is written", () => {
    const docs = {
      0: {
        doc: "Printers",
        title: "Indexing",
        content: "An invalid index raises error 5 (&amp;H80004005).",
        relUrl: "/Printers#indexing",
      },
      1: { doc: "Other", title: "Other", content: "Nothing to see.", relUrl: "/Other" },
    };
    const ctx = { lunr, index: buildIndex(lunr, docs), docs };
    const results = search(ctx, "&H80004005");
    assert.deepEqual(
      results.map((r) => docs[r.ref].relUrl),
      ["/Printers#indexing"],
    );
    const [start, length] = results[0].matchData.metadata.h80004005.content.position[0];
    assert.equal(docs[0].content.slice(start, start + length), "(&amp;H80004005).");
  });
});

// lunr 2.3.9's Index#query gathers a REQUIRED clause's entries as a running
// total of set unions, and each union copied both sets, so a short wildcard
// word made a query quadratic (WIP.Search.md, "lunr
// patches"). The page and the build's copy of lunr, which the replica
// queries, install a union that adds in place.
describe("set-union guard: the page and the build's lunr", () => {
  const lunrPath = LUNR_PATH;
  const lunr = loadLunr(lunrPath);
  const ownSrc = read(path.relative(REPO_ROOT, lunrPath)).match(
    /Set\.prototype\.union=(function\(e\)\{return .*?\)\)\})/,
  );
  const lunrsOwn = new Function("T", `return ${ownSrc[1]};`)(lunr);
  // A Set of its own, so the online client's patch can be installed on it
  // without touching the replica's lunr.
  const onlineUnion = () => {
    const OwnSet = function (elements) {
      lunr.Set.call(this, elements);
    };
    OwnSet.prototype = Object.create(lunr.Set.prototype);
    OwnSet.prototype.union = lunrsOwn;
    OwnSet.complete = lunr.Set.complete;
    OwnSet.empty = lunr.Set.empty;
    const src = read("builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js").match(
      /function accumulateSetUnions\(\) \{[\s\S]*?\r?\n\}/,
    );
    assert.ok(src, "just-the-docs.js has no accumulateSetUnions()");
    const fake = { Set: OwnSet };
    new Function("lunr", `${src[0]}\naccumulateSetUnions();`)(fake);
    assert.notEqual(OwnSet.prototype.union, lunrsOwn);
    return OwnSet;
  };

  test("both give lunr's own sets and lengths, keep their inputs, and add in place", () => {
    const sets = [["d1", "d2"], ["d2", "d3", "d4"], ["d4"], ["d5", "d1", "d6"], []];
    const run = (SetClass, union) => {
      const inputs = sets.map((keys) => new SetClass(keys));
      // Each step's total as it stood then, and the total itself.
      const steps = [];
      const totals = [];
      let total = lunr.Set.empty;
      for (const s of inputs) {
        total = s === inputs[0] ? total.union(s) : union.call(total, s);
        steps.push([Object.keys(total.elements), total.length]);
        totals.push(total);
      }
      return { inputs, steps, totals };
    };
    const own = run(lunr.Set, lunrsOwn);
    const OwnSet = onlineUnion();
    for (const [label, got] of [
      ["just-the-docs.js", run(OwnSet, OwnSet.prototype.union)],
      ["eval/site_search.mjs", run(lunr.Set, lunr.Set.prototype.union)],
    ]) {
      assert.deepEqual(
        got.steps.map(([keys]) => keys),
        own.steps.map(([keys]) => keys),
        `${label}'s unions hold other elements than lunr's`,
      );
      assert.deepEqual(
        got.steps.map(([, length]) => length),
        own.steps.map(([, length]) => length),
        `${label}'s unions have other lengths than lunr's`,
      );
      assert.deepEqual(
        got.inputs.map((s) => [Object.keys(s.elements), s.length]),
        sets.map((keys) => [keys, keys.length]),
        `${label} changed a set it took in`,
      );
      assert.ok(
        got.totals[1] !== got.inputs[0] && got.totals.slice(2).every((s) => s === got.totals[1]),
        `${label} copies the running total instead of adding to it`,
      );
    }
    assert.equal(lunr.Set.complete.union(new lunr.Set(["1"])), lunr.Set.complete);
    assert.equal(lunr.Set.prototype.union.call(new lunr.Set(["1"]), lunr.Set.complete), lunr.Set.complete);
  });

  test("the replica ranks exactly as with lunr's own union", () => {
    const words = ["alpha", "able", "about", "page", "paging", "apart", "pane", "form", "the", "a"];
    const docs = {};
    for (let i = 0; i < 60; i++) {
      docs[i] = {
        doc: `Page ${i}`,
        title: `${words[i % 10]} ${words[(i * 7) % 10]}`,
        content: words.filter((_, w) => (i >> (w % 6)) & 1).join(" "),
        relUrl: `/P${i}`,
      };
    }
    const ctx = { lunr, index: buildIndex(lunr, docs), docs };
    const queries = ["a page", "a p", "the form", "ab pa", "a"];
    const ranked = () => queries.map((q) => search(ctx, q).map((r) => `${r.ref}:${r.score}`));
    const patched = ranked();
    const saved = lunr.Set.prototype.union;
    lunr.Set.prototype.union = lunrsOwn;
    try {
      assert.deepEqual(patched, ranked());
    } finally {
      lunr.Set.prototype.union = saved;
    }
    assert.ok(patched[0].length > 1, "the fixture no longer exercises the all-words pass");
  });

  test("the page and the build install it with their patches", () => {
    assert.match(clientFn("installSearchPatches"), /\s+separateTokenSetKeys\(\);\s*accumulateSetUnions\(\);/);
    assert.match(read("builder/search-index.mjs"), /\s+separateTokenSetKeys\(lunr\);\s+accumulateSetUnions\(lunr\);/);
  });
});

// Kind words (WIP.Search.md, "Kind words"): a query naming one thing
// and its kind requires the kind word only while some entry found has that
// name in its title or as its exact name; otherwise the all-words pass runs
// again with the kind words optional.
describe("kind-word guard: online client, eval replica", () => {
  const read = (rel) => fs.readFileSync(path.join(REPO_ROOT, rel), "utf8");
  const lunr = loadLunr(path.join(REPO_ROOT, "builder/themes/docs/vendor/just-the-docs/assets/js/vendor/lunr.min.js"));
  const onlineSrc = read("builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js");
  const evalSrc = read("eval/site_search.mjs");
  const fn = (src, label) => {
    const m = src.match(/function namesTheThing\([^)]*\) \{[\s\S]*?\r?\n\}/);
    assert.ok(m, `${label} has no namesTheThing()`);
    return m[0];
  };

  test("both tell alike whether a result names the thing", () => {
    const online = new Function("lunr", `${fn(onlineSrc, "just-the-docs.js")}\nreturn namesTheThing;`)(lunr);
    const replica = new Function(`${fn(evalSrc, "eval/site_search.mjs")}\nreturn namesTheThing;`)();
    const cases = [
      ["MaxHeight", { maxheight: { content: {} }, properti: { content: {} } }, false],
      ["MaxHeight", { maxheight: { title: {} } }, false],
      ["MaxHeight", { maxheight: { title: {}, page: {} } }, true],
      ["MaxHeight", { maxheight_: { primary: {} } }, true],
      ["Continue", { continu_: { exact: {} } }, true],
      ["Date$", { date: { title: {}, page: {} } }, true],
      ["Do...Loop", { do: { title: {} }, loop: { content: {} } }, false],
      ["Do...Loop", { do: { title: {} }, loop: { title: {} } }, false],
      ["Do...Loop", { do: { title: {}, page: {} }, loop: { title: {}, page: {} } }, true],
    ];
    for (const [name, metadata, expected] of cases) {
      const result = { ref: "0", score: 1, matchData: { metadata } };
      assert.equal(online(result, name), expected, `just-the-docs.js: ${name} in ${JSON.stringify(metadata)}`);
      assert.equal(
        replica(lunr, result, name),
        expected,
        `eval/site_search.mjs: ${name} in ${JSON.stringify(metadata)}`,
      );
    }
  });

  test("both make kind words optional only when nothing found names the thing", () => {
    assert.match(
      onlineSrc,
      /if \(!optionalKinds \|\| KIND_WORDS\.indexOf\(token\.str\) === -1\) \{\s*query\.term\(stem, \{[^}]*presence: lunr\.Query\.presence\.REQUIRED/,
      "just-the-docs.js doesn't let kind words go unrequired",
    );
    assert.match(
      onlineSrc,
      /results = allWords\(false\);\s*if \(name && words\.length > 1 && !results\.some\(function\(r\) \{ return !isTermEntry\(docs\[r\.ref\]\) && namesTheThing\(r, name\); \}\)\) \{\s*var again = allWords\(true\);\s*if \(again\.length > 0\) results = again;/,
      "just-the-docs.js doesn't fall back as the replica does",
    );
    assert.match(
      evalSrc,
      /if \(!optionalKinds \|\| !KIND_WORDS\.includes\(token\.str\)\) \{\s*q\.term\(stem, \{[^}]*presence: lunr\.Query\.presence\.REQUIRED/,
      "the replica doesn't let kind words go unrequired",
    );
    assert.match(
      evalSrc,
      /results = allWords\(false\);\s*if \(name && words\.length > 1 && !results\.some\(\(r\) => !isTermEntry\(docs\[r\.ref\]\) && namesTheThing\(lunr, r, name\)\)\) \{\s*const again = allWords\(true\);\s*if \(again\.length\) results = again;/,
      "the replica doesn't fall back",
    );
  });

  test("the replica finds a member its section doesn't call a property, and keeps a titled match", () => {
    // biome-ignore format: a table, one entry per line
    const docs = {
      0: { doc: "Form", title: "Form class", content: "A window. Its sizes are set by properties such as MaxHeight.", names: "Form", primary: "Form", relUrl: "/Form#form-class" },
      1: { doc: "Form", title: "MaxHeight", content: "The largest height the user can size the form to.", names: "MaxHeight", relUrl: "/Form#maxheight" },
      2: { doc: "Report", title: "Coordinate units", content: "The MaxHeight property is in twips.", relUrl: "/Report#coordinate-units" },
      3: { doc: "Mid", title: "Mid", content: "The Mid function returns part of a string.", relUrl: "/Strings/Mid#mid" },
      4: { doc: "Mid =", title: "Mid =", content: "Replaces characters in a string.", names: "Mid", primary: "Mid", relUrl: "/Core/Mid-equals" },
    };
    for (let k = 5; k < 200; k++)
      docs[k] = { doc: `Page ${k}`, title: `Page ${k}`, content: "unrelated text", relUrl: `/P${k}` };
    const urls = (q) => search({ lunr, index: buildIndex(lunr, docs), docs }, q).map((r) => docs[r.ref].relUrl);
    // No entry holding both words is titled MaxHeight: the section, which
    // never says "property", comes first once the word is optional.
    assert.equal(urls("MaxHeight property")[0], "/Form#maxheight");
    // The Mid section holds both words and is titled Mid, so the word stays
    // required, and the statement page, which never says "function", stays out.
    assert.deepEqual(urls("Mid function"), ["/Strings/Mid#mid"]);
  });

  test("a section merely headed with the name, saying the kind word, does not cancel the fallback", () => {
    // biome-ignore format: a table, one entry per line
    const docs = {
      0: { doc: "ComboBox", title: "AddItem", content: "Adds an item to the list.", names: "AddItem", relUrl: "/VB/ComboBox#additem" },
      1: { doc: "DiagnosticResult", title: "AddItem", content: "This method adds a message to the result.", relUrl: "/Contrib/DiagnosticResult#additem" },
      2: { doc: "Report", title: "Coordinate units", content: "The AddItem method is not used here.", relUrl: "/Report#units" },
    };
    for (let k = 3; k < 200; k++)
      docs[k] = { doc: `Page ${k}`, title: `Page ${k}`, content: "unrelated text", relUrl: `/P${k}` };
    const urls = (q) => search({ lunr, index: buildIndex(lunr, docs), docs }, q).map((r) => docs[r.ref].relUrl);
    // Only the member of the contributed package says "method" and is headed
    // AddItem, but its page is not AddItem's: the fallback still runs and the
    // entry that names AddItem in `names` comes out first.
    assert.equal(urls("AddItem method")[0], "/VB/ComboBox#additem");
  });
});

describe("kind-word guard: an entry of a label never names the thing", () => {
  const lunr = loadLunr(path.join(REPO_ROOT, "builder/themes/docs/vendor/just-the-docs/assets/js/vendor/lunr.min.js"));
  const onlineSrc = read("builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js");
  const evalSrc = read("eval/site_search.mjs");
  const fn = (src, label) => {
    const m = src.match(/function isTermEntry\([^)]*\) \{[\s\S]*?\r?\n\}/);
    assert.ok(m, `${label} has no isTermEntry()`);
    return m[0];
  };

  test("both tell a label's entry alike", () => {
    const online = new Function(`${fn(onlineSrc, "just-the-docs.js")}\nreturn isTermEntry;`)();
    const replica = new Function(`${fn(evalSrc, "eval/site_search.mjs")}\nreturn isTermEntry;`)();
    for (const [relUrl, expected] of [
      ["/tB/IDE/Menu/Edit#term:continue", true],
      ["/tB/IDE/Menu/Edit#continue", false],
      ["/tB/Core/Continue", false],
      ["/tB/IDE/X#term-entries", false],
    ]) {
      assert.equal(online({ relUrl }), expected, `just-the-docs.js: ${relUrl}`);
      assert.equal(replica({ relUrl }), expected, `eval/site_search.mjs: ${relUrl}`);
    }
  });

  test("a label named like the thing does not cancel the fallback for `Continue statement`", () => {
    // biome-ignore format: a table, one entry per line
    const docs = {
      0: { doc: "Continue", title: "Continue", content: "The Continue statement skips to the next iteration.", names: "Continue", primary: "Continue", relUrl: "/Core/Continue" },
      1: { doc: "Menu", title: "Continue", content: "Resumes a program that is paused. Continue statement.", relUrl: "/IDE/Menu#term:continue" },
    };
    for (let k = 2; k < 100; k++)
      docs[k] = { doc: `Page ${k}`, title: `Page ${k}`, content: "unrelated text", relUrl: `/P${k}` };
    const urls = (q) => search({ lunr, index: buildIndex(lunr, docs), docs }, q).map((r) => docs[r.ref].relUrl);
    assert.equal(urls("Continue statement")[0], "/Core/Continue");
  });
});

describe("question-lead guard: online client, eval replica", () => {
  const onlineSrc = read("builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js");
  const evalSrc = read("eval/site_search.mjs");
  const lead = (src, label) => {
    const m = src.match(/(?:var|const) QUESTION_LEAD = (\/.*\/[a-z]*);/);
    assert.ok(m, `${label} has no QUESTION_LEAD`);
    return new Function(`return ${m[1]};`)();
  };

  test("both spell the expression alike", () => {
    assert.equal(String(lead(onlineSrc, "just-the-docs.js")), String(lead(evalSrc, "eval/site_search.mjs")));
  });

  test("a leading question is dropped, and nothing else", () => {
    const re = lead(onlineSrc, "just-the-docs.js");
    for (const [typed, expected] of [
      ["how do I close a panel", "close a panel"],
      ["How to build", "build"],
      ["how can you x", "x"],
      ["  how should we y", "y"],
      ["how to", "how to"],
      ["how", "how"],
      ["however to x", "however to x"],
      ["show how to x", "show how to x"],
    ]) {
      assert.equal(typed.replace(re, ""), expected, typed);
    }
  });

  test("both drop the lead before they tokenize", () => {
    assert.match(onlineSrc, /function doSearch\(input\) \{\s*input = input\.replace\(QUESTION_LEAD, ''\);/);
    assert.match(
      evalSrc,
      /export function search\(\{ lunr, index, docs \}, typed\) \{\s*const input = typed\.replace\(QUESTION_LEAD, ""\);/,
    );
  });
});

describe("term entries: a label is an entry of its own", () => {
  const menu =
    `<h1 id="menu">Menu</h1><h2 id="m">Menu</h2>` +
    `<dl><dt id="term:undo-redo"><strong>Undo</strong> (<kbd>Ctrl</kbd>+<kbd>Z</kbd>) and <strong>Redo</strong></dt>` +
    `<dd><p>Step back.</p></dd></dl>`;
  const cfg = site({ heading_level: 3, term_entries: ["/tB/IDE"] });
  const ide = (content, extra = {}) => page({ title: "Menu", content, permalink: "/tB/IDE/Menu/", ...extra });

  test("a definition term gets an entry right after its section, and the section keeps its text", () => {
    const entries = deriveSearchEntries([ide(menu)], cfg);
    const at = entries.findIndex((e) => e.relUrl === "/tB/IDE/Menu/#term:undo-redo");
    assert.ok(at > 0, "no term entry");
    const term = entries[at];
    assert.equal(term.title, "Undo and Redo");
    assert.match(term.content, /Ctrl\+Z/);
    assert.match(term.content, /Step back/);
    assert.equal(entries[at - 1].relUrl, "/tB/IDE/Menu/#m");
    assert.match(entries[at - 1].content, /Step back/);
  });

  test("a definition term with no term id (a page outside the prefixes) gets none", () => {
    // The ids are the render's (termAnchorPlugin, which test/render.test.mjs
    // tests for the prefixes): the search entries follow the ids.
    const plain = menu.replace(' id="term:undo-redo"', "");
    const entries = deriveSearchEntries([ide(plain)], cfg);
    assert.ok(!entries.some((e) => e.relUrl.includes("#term:")));
  });

  test("a list item and a table row take their label, a nested list stays inside its item", () => {
    const content =
      `<h1 id="menu">Menu</h1><h2 id="m">Menu</h2>` +
      `<ul><li id="term:process"><p><strong>PROCESS</strong> boxes</p><ul><li>inner text</li></ul></li><li>plain</li></ul>` +
      `<table><tbody><tr id="term:show-grid-lines"><td><strong>Show Grid Lines</strong></td><td>Draws dots.</td></tr></tbody></table>`;
    const entries = deriveSearchEntries([ide(content)], cfg);
    const li = entries.find((e) => e.relUrl.endsWith("#term:process"));
    assert.equal(li.title, "PROCESS");
    assert.match(li.content, /inner text/);
    assert.doesNotMatch(li.content, /plain/);
    const tr = entries.find((e) => e.relUrl.endsWith("#term:show-grid-lines"));
    assert.equal(tr.title, "Show Grid Lines");
    assert.match(tr.content, /Draws dots/);
  });
});

describe("settleLabels: what the bold labels come to", () => {
  const e = (title, relUrl, extra = {}) => ({ title, doc: "Page", relUrl, content: "", ...extra });

  test("a label with no home becomes a secondary term, and no entry keeps `labels`", () => {
    const out = settleLabels([e("Section", "/p#s", { labels: ["Copy Path", "Section"] })]);
    assert.deepEqual(out[0].index_also, ["Copy Path"]);
    assert.ok(!("labels" in out[0]));
  });

  test("a label a heading, a page title, a hand mark or a term entry answers is dropped", () => {
    const out = settleLabels([
      e("Find What", "/p#find-what"),
      e("Other", "/p#o", { doc: "Status Bar" }),
      e("Marked", "/p#m", { index: ["debug console"] }),
      e("Marked also", "/p#ma", { index_also: ["call stack"] }),
      e("Holder", "/p#h", { labels: ["find what", "Status Bar", "Debug Console", "Call Stack", "Menu Item"] }),
      e("Menu Item", "/p#term:menu-item"),
    ]);
    assert.deepEqual(out.find((x) => x.title === "Holder").index_also, undefined);
    const again = settleLabels([
      e("Holder", "/p#h", { labels: ["Menu Item", "New Thing"] }),
      e("Menu Item", "/p#term:menu-item"),
    ]);
    assert.deepEqual(again[0].index_also, ["New Thing"]);
  });

  test("a term entry titled with a main term goes; one titled with a secondary term stays", () => {
    const out = settleLabels([
      e("Section", "/p#s", { index: ["add reference"], index_also: ["dark mode"] }),
      e("Add Reference", "/p#term:add-reference"),
      e("Dark Mode", "/p#term:dark-mode"),
    ]);
    assert.deepEqual(
      out.map((x) => x.title),
      ["Section", "Dark Mode"],
    );
  });

  test("the entries come back numbered without a gap, and unchanged when there is nothing to settle", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tbdocs-settle-"));
    try {
      const chunk = [
        { ...e("A", "/p#a"), i: 0, index: ["add reference"] },
        { ...e("Add Reference", "/p#term:add-reference"), i: 1 },
        { ...e("B", "/p#b"), i: 2, labels: ["New Thing"] },
      ];
      const packed = [packSearchEntries(chunk)];
      const settled = consolidateSearchEntries([chunk], []);
      const { json, entries } = await writeSearchData(settled, packed, dir);
      assert.equal(entries, 2);
      assert.doesNotMatch(String(json), /labels/);
      assert.deepEqual(Object.keys(JSON.parse(String(json))), ["0", "1"]);
      assert.equal(fs.readFileSync(path.join(dir, "assets/js/search-data.json"), "utf8"), String(json));
      const plain = [
        { ...e("A", "/p#a"), i: 0 },
        { ...e("B", "/p#b"), i: 1 },
      ];
      const before = plain.map(renderEntryString).join(",");
      const copy = plain.map((x) => ({ ...x }));
      const after = await writeSearchData(consolidateSearchEntries([copy], []), [packSearchEntries(copy)], dir);
      assert.equal(String(after.json), `{${before}\n}\n`);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  // The labels reach the main thread in the keys (entryKeys' `written`), beside
  // the entries, which hold none.
  test("the worker sends the labels to the main thread", () => {
    const worker = read("builder/cpu-worker.mjs");
    assert.match(worker, /const searchKeys = derived\.map\(\(e\) => entryKeys\(e, key\)\);/);
    assert.match(worker, /searchEntries,\r?\n\s+searchKeys,/);
    assert.deepEqual(entryKeys(e("T", "/p", { labels: ["Copy Path"] })).written, ["Copy Path"]);
  });

  // The render lanes work the keys out (entryKeys) and the main thread only
  // compares them: the outcome must be what settleLabels makes on its own.
  test("with the keys a lane worked out, the outcome is the same", () => {
    const make = () => [
      e("Find &amp; <em>Replace</em>", "/p#find", { index: ["Debug-Console"], index_also: ["call  stack"] }),
      e("Debug Console", "/p#term:debug-console"),
      e("Menu Item", "/p#term:menu-item", { labels: ["Sub Item"] }),
      e("Holder", "/p#h", {
        doc: "Status Bar",
        labels: ["find replace", "Call Stack", "Sub Item", "Status bar", "New"],
      }),
      e("Other", "/p#o", { labels: ["Menu  item", "Straße Neu"], index_also: ["kept"] }),
    ];
    const alone = settleLabels(make());
    // As a lane sends them: the keys apart, and no `labels` on an entry.
    const sent = make().map(({ labels: _labels, ...x }) => x);
    const keyed = settleLabels(
      sent,
      make().map((x) => entryKeys(x)),
    );
    assert.deepEqual(keyed, alone);
    assert.ok(alone.every((x) => !("labels" in x)));
    assert.deepEqual(alone.find((x) => x.title === "Holder").index_also, ["New"]);
    assert.deepEqual(alone.find((x) => x.title === "Other").index_also, ["kept", "Straße Neu"]);
    assert.equal(labelKey("Find &amp; <em>Replace</em>"), "find replace");
    // Through consolidateSearchEntries, chunk by chunk.
    const chunked = consolidateSearchEntries(
      [sent.slice(0, 2), sent.slice(2)],
      [],
      [
        make()
          .slice(0, 2)
          .map((x) => entryKeys(x)),
        make()
          .slice(2)
          .map((x) => entryKeys(x)),
      ],
    );
    assert.deepEqual(
      chunked.entries.map(({ i: _i, ...x }) => x),
      alone,
    );
    assert.throws(() => consolidateSearchEntries([sent], [], [[]]), /5 entries came with the settle keys of 0/);
  });
});

// The entries between the threads (search.mjs, "Between the lanes"): the lane
// that renders a chunk packs its entries' text once, the main thread copies it
// into search-data.json around what it decided since, and the search index's
// lanes read their entries from it. All three must hold what the entries hold.
describe("packed entries: one text for the file and for the index's lanes", () => {
  const entry = (n, extra = {}) => ({
    doc: `Page ${n % 3} \u{2014} "quoted"`,
    title: n % 4 === 0 ? "" : `Title ${n} <em>\u{df}</em>`,
    content: n % 5 === 0 ? "" : `Text ${n} \\ back\u{2028}slash &amp; \u{1F600} `,
    url: `/base/P%20${n}#s`,
    relUrl: `/P ${n}#s${n % 7 === 3 ? "term:x" : ""}`,
    ...extra,
  });
  // Three chunks, one of them empty, with index terms, labels and a term entry
  // that a main term drops.
  const chunks = () => [
    [entry(0, { index: ["Alpha Beta"] }), entry(1), entry(2, { labels: ["New Thing"], index_also: ["gamma"] })],
    [],
    [
      { ...entry(3), title: "alpha beta", relUrl: "/P 3#term:alpha-beta" },
      entry(4, { labels: ["Other One"] }),
      entry(5),
      entry(6),
    ],
  ];
  const symbols = [
    { name: "Left", container: "Strings", url: "/P 1#s", primary: true },
    { name: "Strings", container: null, url: "/P 1#s", primary: true },
    { name: "Caf\u{e9}", container: "T", url: "/P 5#s", primary: false },
  ];

  test("search-data.json is each entry as renderEntryString writes it", () => {
    const sent = chunks();
    const packed = sent.map(packSearchEntries);
    const { entries, places } = consolidateSearchEntries(sent, symbols);
    assert.equal(entries.length, 6, "the term entry a main term answers is dropped");
    assert.deepEqual(places, [
      [0, 0],
      [0, 1],
      [0, 2],
      [2, 1],
      [2, 2],
      [2, 3],
    ]);
    const text = String(searchDataBytes(entries, places, packed));
    assert.equal(text, `{${entries.map(renderEntryString).join(",")}\n}\n`);
    assert.match(text, /"names": "Left Strings"/);
    assert.match(text, /"index_also": \["gamma","New Thing"\]/);
    // And the entries the index's file holds are the file's, in its order.
    assert.equal(JSON.stringify(searchDocs(entries)), JSON.stringify(JSON.parse(text)));
  });

  test("no entry at all is an empty object", () => {
    const { entries, places } = consolidateSearchEntries([[]], []);
    assert.equal(String(searchDataBytes(entries, places, [packSearchEntries([])])), "{\n}\n");
  });

  test("a lane reads back the fields a page's render knows, for any run of a chunk", () => {
    const sent = chunks()[2];
    const sab = packSearchEntries(sent);
    assert.ok(sab instanceof SharedArrayBuffer);
    const fields = ({ doc, title, content, url, relUrl }) => ({ doc, title, content, url, relUrl });
    assert.deepEqual(readSearchEntries(sab), sent.map(fields));
    assert.deepEqual(readSearchEntries(sab, 1, 3), sent.slice(1, 3).map(fields));
    assert.deepEqual(readSearchEntries(sab, 3, 4), sent.slice(3).map(fields));
    assert.deepEqual(readSearchEntries(sab, 2, 2), []);
    assert.deepEqual(readSearchEntries(packSearchEntries([])), []);
    assert.throws(() => readSearchEntries(sab, 2, 5), /not within the chunk's 4/);
  });

  test("a chunk that never arrived is refused, not left out", () => {
    const holes = new Array(2);
    holes[0] = chunks()[0];
    assert.throws(() => consolidateSearchEntries(holes, []), /1 of 2 chunks never arrived/);
  });
});

// Loading the pre-built index (WIP.Search.md, "The pre-built index"): the
// page loads search-index.json, the search entries and their index in one
// file, and the index with lunr.Index.load. An index the page loads must
// answer as the build's own does, and the page must take its entries from
// the same file, so that the two are always of one build. That the build's
// index is lunr()'s, on any number of threads, is
// test/search-index.test.mjs's.
describe("loading guard: the page loads what the build wrote", () => {
  // biome-ignore format: a table, one entry per line
  const docs = {
    0: { doc: "Form", title: "Form class", content: "A window. Forms hold controls.", names: "Form", primary: "Form", relUrl: "/Form" },
    1: { doc: "Form", title: "Show", content: "Shows the form. A modal form waits.", names: "Show", qualified: "Form.Show", relUrl: "/Form#show" },
    2: { doc: "Debug", title: "Print", content: "Prints to the debug window (&amp;H80004005).", names: "Print", qualified: "Debug.Print", relUrl: "/Debug#print" },
    3: { doc: "Do...Loop", title: "Do...Loop", content: "Repeats a block. Straße\u{A0}x", relUrl: "/Do", index: ["loop statement"] },
    4: { doc: "Empty", title: "Empty", content: "", relUrl: "/Empty" },
  };
  const lunr = builderLunr();
  const fileText = () => searchIndexFile(JSON.stringify(buildIndex(lunr, docs)), docs);

  test("the file holds the entries as search-data.json has them, and their index", () => {
    const data = JSON.parse(fileText());
    assert.deepEqual(Object.keys(data), ["docs", "index"]);
    assert.deepEqual(data.docs, docs);
    assert.deepEqual(data.index, JSON.parse(JSON.stringify(buildIndex(lunr, docs))));
  });

  test("an index the page loads answers as the build's does", () => {
    const page = pageWith(freshLunr());
    const loaded = page.indexFromData(JSON.parse(fileText()));
    const built = buildIndex(lunr, docs);
    for (const q of ["form", "f*", "window print", "debug", "h80004005", "loop", "do", "strasse", "straße"]) {
      assert.deepEqual(
        loaded.search(q).map((r) => [r.ref, r.score]),
        built.search(q).map((r) => [r.ref, r.score]),
        `${JSON.stringify(q)} finds other results`,
      );
    }
    assert.ok(page.lunr.tokenizer.dotRunSplit, "indexFromData() did not install the page's patches");
  });

  test("the online copy fetches one file, and the offline copy loads one script, both taking the entries from it", () => {
    const online = clientFn("initSearch");
    assert.match(online, /'\/assets\/js\/search-index\.json'/);
    assert.doesNotMatch(online, /search-data/, "the page fetches the entries from a second file");
    assert.match(online, /onSuccess\(indexFromData\(data\), data\.docs\)/);
    const offline = read("builder/themes/docs/offline-js.mjs").match(
      /const JTD_INITSEARCH_FN_REPLACEMENT = `[\s\S]*?\n\}`;/,
    )?.[0];
    assert.ok(offline, "offline-js.mjs has no JTD_INITSEARCH_FN_REPLACEMENT");
    assert.match(offline, /'assets\/js\/search-index\.js'/);
    assert.doesNotMatch(
      offline,
      /search-data\.js|SEARCH_DATA/,
      "the offline page loads the entries from a second file",
    );
    assert.match(offline, /var docs = data && data\.docs;/);
    assert.match(offline, /onSuccess\(indexFromData\(data\), docs\)/);
    assert.doesNotMatch(read("builder/offline-rewrite.mjs"), /search-data\.js/, "an offline page loads its data again");
  });
});
