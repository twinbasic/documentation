// Unit tests for builder/theme.mjs, the interface to the site's theme (Extending.md,
// "Writing a theme"): what `theme:` may be and what is refused, a file of the site's in
// place of a theme's asset, where a partial of the stylesheet is looked for, and what the
// offline tree and the dev server take from a theme; and for the bare theme
// (builder/themes/bare/), which draws the pages of a site that names none, and the buttons
// the renderer leaves out for a theme that cannot run them (render.mjs, controls). A
// site with the docs theme reaches none of the refusals and no bare page in its build.
// The other themes are the tests' own, in a temporary folder. No build, no browser.
//
//     node --test test/theme.test.mjs

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, test } from "node:test";
import { pathToFileURL } from "node:url";
import { readSiteConfig } from "../builder/plugins.mjs";
import { createMarkdownIt } from "../builder/render.mjs";
import { compileScss } from "../builder/scss.mjs";
import {
  loadTheme,
  loadThemePage,
  onlineOnlyAssets,
  themeAssets,
  themeFolders,
  themeStyles,
} from "../builder/theme.mjs";
import { ENGINE_ROOT } from "../lib/repo-paths.mjs";

// The small site of the link checker's check, which has the docs theme.
const FIXTURE_SITE = path.join(ENGINE_ROOT, "test", "fixtures", "check-src");

const root = mkdtempSync(path.join(tmpdir(), "tb-theme-"));
after(() => rmSync(root, { recursive: true, force: true }));
/** Writes a file under `root`, with its folders, and returns its path. */
const write = (rel, text) => {
  const file = path.join(root, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  return file;
};

describe("loadTheme", () => {
  const load = (theme) => loadTheme({ theme }, root);

  test("a site that names none has the bare one, and the engine's own are found by name", async () => {
    assert.equal((await loadTheme({}, root)).name, "bare");
    assert.equal((await loadTheme(null, root)).name, "bare");
    assert.equal((await load("bare")).name, "bare");
    assert.equal((await load("docs")).name, "docs");
  });

  test("a module path is relative to the project root", async () => {
    write("mine/theme.mjs", 'export default { name: "mine", page: "file:///page.mjs" };');
    assert.equal((await load("mine/theme.mjs")).name, "mine");
    assert.equal((await load("./mine/theme.mjs")).name, "mine");
  });

  test("a value that is no name, an unknown name and a module that is no theme are refused", async () => {
    write("no-default.mjs", 'export const name = "x";');
    write("no-name.mjs", 'export default { page: "x" };');
    write("no-page.mjs", 'export default { name: "x" };');
    await assert.rejects(load(7), /theme: 7 is not a theme's name or a module path/);
    await assert.rejects(load(""), /is not a theme's name or a module path/);
    await assert.rejects(load(["docs"]), /is not a theme's name or a module path/);
    await assert.rejects(load("dcos"), /theme: dcos is no theme of the engine's \(bare, docs\), nor a module path/);
    await assert.rejects(load("toString"), /toString is no theme of the engine's/);
    await assert.rejects(load("absent.mjs"), { code: "ERR_MODULE_NOT_FOUND" });
    await assert.rejects(load("no-default.mjs"), /must default-export an object with a name/);
    await assert.rejects(load("no-name.mjs"), /must default-export an object with a name/);
    await assert.rejects(load("no-page.mjs"), /it names no page module/);
  });

  test("a page module with no html function is refused", async () => {
    const url = pathToFileURL(write("no-html.mjs", "export default { online() {} };")).href;
    await assert.rejects(loadThemePage(url), /default-exports no html function/);
  });

  test("the docs theme loads from a site's config, with its page module", async () => {
    const theme = await loadTheme(await readSiteConfig(FIXTURE_SITE), ENGINE_ROOT);
    assert.equal(theme.name, "docs");
    const page = await loadThemePage(theme.page);
    assert.deepEqual(Object.keys(page).sort(), ["html", "offline", "online"]);
  });
});

describe("a theme's assets", () => {
  const theme = {
    name: "t",
    assets: [path.join(root, "a"), path.join(root, "b")],
    offlineAssets: { "assets/js/changed.js": (text) => ({ text, warnings: [] }), "assets/js/online.js": null },
  };
  write("a/js/changed.js", "");
  write("a/js/online.js", "");
  write("a/README.md", "");
  write("b/css/site.css", "");

  test("every folder's files are under /assets/, but a README", () => {
    const files = themeAssets(theme, []);
    assert.deepEqual(files.map((f) => f.rel).sort(), [
      "assets/css/site.css",
      "assets/js/changed.js",
      "assets/js/online.js",
    ]);
    const css = files.find((f) => f.rel === "assets/css/site.css");
    assert.equal(css.srcPath, path.join(root, "b", "css", "site.css"));
    assert.equal(css.destRel, css.rel);
  });

  test("a file of the site's at the same path is used instead", () => {
    const own = [{ destRel: path.join("assets", "css", "site.css") }, { destRel: "css/changed.js" }];
    assert.deepEqual(
      themeAssets(theme, own)
        .map((f) => f.rel)
        .sort(),
      ["assets/js/changed.js", "assets/js/online.js"],
    );
  });

  test("a theme may have none", () => {
    assert.deepEqual(themeAssets({ name: "t" }, []), []);
    assert.deepEqual(onlineOnlyAssets({ name: "t" }), []);
  });

  test("those the offline tree does not have are the null ones", () => {
    assert.deepEqual(onlineOnlyAssets(theme), ["assets/js/online.js"]);
  });
});

describe("a theme's stylesheet", () => {
  const srcRoot = path.join(root, "site");
  const source = write("t/css/site.scss", '@use "colours";\n@use "extra";\n');
  write("t/sass/_colours.scss", ".colours { from: theme; }\n");
  write("t/sass/_extra.scss", ".extra { from: theme; }\n");
  write("site/_sass/_extra.scss", ".extra { from: site; }\n");
  const theme = {
    name: "t",
    styles: () => ({ rel: "assets/css/site.css", sources: [source], loadPaths: [path.join(root, "t", "sass")] }),
    assets: [path.join(root, "t", "assets")],
  };

  test("the site's _sass comes before the theme's folders", () => {
    assert.deepEqual(themeStyles(theme, srcRoot), {
      rel: "assets/css/site.css",
      sources: [source],
      loadPaths: [path.join(srcRoot, "_sass"), path.join(root, "t", "sass")],
    });
    assert.equal(themeStyles({ name: "t" }, srcRoot), null);
  });

  test("a partial of the site's replaces the theme's of the same name, and no other", async () => {
    const { loadPaths } = themeStyles(theme, srcRoot);
    const { css } = await compileScss({ source, loadPaths });
    assert.match(css, /\.colours \{\s*from: theme;/);
    assert.match(css, /\.extra \{\s*from: site;/);
    assert.doesNotMatch(css, /\.extra \{\s*from: theme;/);
  });

  test("the dev server watches where the sources, the partials and the assets are", () => {
    assert.deepEqual(
      themeFolders(theme, srcRoot),
      ["css", "sass", "assets"].map((name) => path.join(root, "t", name)),
    );
    assert.deepEqual(themeFolders({ name: "t" }, srcRoot), []);
  });
});

describe("the bare theme", async () => {
  const bare = await loadTheme({}, root);
  const { html, online, offline } = await loadThemePage(bare.page);
  const page = {
    renderedContent: "<h1>A</h1>",
    seoFullTitle: "A &amp; B",
    seoDescription: 'Says "x" & y',
    seoCanonical: "https://example.com/a?b&c",
  };

  test("a page is its content in a plain document, in the site's language", () => {
    const text = html(page, { config: { lang: "nb" } });
    assert.match(text, /^<!DOCTYPE html>\n<html lang="nb">/);
    // The title is escaped already, the description is not.
    assert.match(text, /<title>A &amp; B<\/title>/);
    assert.match(text, /<meta name="description" content="Says &quot;x&quot; &amp; y">/);
    assert.match(text, /<main>\n<h1>A<\/h1>\n<\/main>/);
    assert.doesNotMatch(text, /<(script|link|style|nav)\b/);
    assert.match(html(page, { config: {} }), /<html lang="en">/);
    assert.doesNotMatch(html({ ...page, seoDescription: "" }, { config: {} }), /name="description"/);
  });

  test("only the online tree states the canonical address", () => {
    const text = html(page, { config: {} });
    assert.doesNotMatch(text, /canonical/);
    assert.match(
      online(text, page, { config: {} }),
      /<link rel="canonical" href="https:\/\/example\.com\/a\?b&amp;c">\n<\/head>/,
    );
    assert.equal(offline, undefined);
  });

  test("it has no search box and runs no buttons, and the docs theme does both", async () => {
    assert.deepEqual([!!bare.search, !!bare.controls], [false, false]);
    const docs = await loadTheme({ theme: "docs" }, root);
    assert.deepEqual([docs.search, docs.controls], [true, true]);
  });
});

describe("controls", () => {
  const render = (controls) =>
    createMarkdownIt({
      highlighter: {
        render: (code, _lang, { copyButton }) =>
          `<pre>${copyButton ? "<button>Copy</button>" : ""}<code>${code}</code></pre>`,
      },
      linkTables: { byPath: new Map(), byPermalink: new Map(), byShortcut: new Map() },
      baseurl: "",
      staticFiles: new Set(["a.png"]),
      controls,
    }).render("```\nx\n```\n\n![A picture](/a.png)\n", { page: { srcRel: "p.md", permalink: "/p" } });

  test("without them no Copy button and no figure bar are written, and the content stays", () => {
    const [on, off] = [render(true), render(false)];
    assert.match(on, /<button>Copy/);
    assert.match(on, /fig-controls/);
    assert.doesNotMatch(off, /<button|fig-controls/);
    assert.match(off, /<img[^>]*src="\/a\.png"/);
    assert.match(off, /<code>x/);
  });
});
