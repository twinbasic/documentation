// Unit tests for builder/render.mjs's markdown-it plugins, one plugin's
// behaviour at a time, through the site's own createMarkdownIt; and for the
// offline tree's URL rewrite when a link names a file only the website holds
// (builder/offline-rewrite.mjs); and for a picture in two themes, X.png with
// X.light.png beside it (themePairPlugin, and the book's lightOnly from
// builder/theme-pictures.mjs); and for a diagram's SVG as it is inlined, its
// boxes linking or not (builder/inline-diagram.mjs), on what Graphviz itself
// writes; and for a callout's label, `> [!WARNING] BETA 1005`
// (plugins/twinbasic/callout-labels.mjs, read by the twinBASIC plug-in's render module);
// and for a page shortcut, `tb:Errors#error-5`
// (relativeLinksPlugin, buildLinkTables); and for the links in a page's markdown
// copy, which go to the copies of the pages the HTML's links reach
// (builder/markdown-copy.mjs, copyHref); and for the source and licence a page
// adapted from another source names in its footer (builder/themes/docs/template.mjs,
// attributionOf).
//
// The build compares whole pages, so a plugin that goes wrong only on input
// the corpus does not hold passes it: kramdownEllipsisPlugin shortened every
// dot run after a `..` or a code span in the same paragraph, and no page had
// one. These pin such inputs.
//
// Runs with a bare `node --test test/render.test.mjs`: no tree, no build.

import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, test } from "node:test";
import { runInNewContext } from "node:vm";
import { Graphviz } from "@hpcc-js/wasm-graphviz";
import { stripXmlPrologue } from "../builder/dot.mjs";
import { inlineDiagram } from "../builder/inline-diagram.mjs";
import { markdownCopy } from "../builder/markdown-copy.mjs";
import { readPiece } from "../builder/discover-read.mjs";
import { isWebsiteOnlyLink, rewriteHtml, websiteOf } from "../builder/offline-rewrite.mjs";
import { permalinkToDestPath } from "../builder/paths.mjs";
import { attributionOf, attributionsOf, earlyScript } from "../builder/themes/docs/template.mjs";
import { calloutLabelsOf, packageVersionsOf, parseCalloutLabel } from "../plugins/twinbasic/callout-labels.mjs";
import twinbasicRender from "../plugins/twinbasic/render.mjs";
import {
  applyPreRenderRewrites,
  buildLinkTables,
  createMarkdownIt,
  markdownSettings,
  renderPhase,
  serializeLinkTables,
  useMarkdownModules,
} from "../builder/render.mjs";
import { siteHighlighter } from "../builder/highlight.mjs";
import { loadHighlightTheme } from "../builder/highlight-theme.mjs";
import { DOCS_DIR, REPO_ROOT } from "../lib/repo-paths.mjs";
import {
  lightOnly,
  picturePairs,
  pictureSvgOutputs,
  pngPictures,
  stillPictures,
  unpairedLightPictures,
} from "../builder/theme-pictures.mjs";
import { encodePng } from "../scripts/lib/png.mjs";
import { encodeAnimation } from "../scripts/lib/webp.mjs";

const md = createMarkdownIt({
  highlighter: null,
  linkTables: { byPath: new Map() },
  baseurl: "",
  staticFiles: new Set(),
});
const inline = (src) => md.renderInline(src, { page: {} });

// A picture's figure (figurePlugin) as the paragraph it took the place of: the pairing
// tests are about the images in it, and the figure has tests of its own. A diagram's
// figure, whose container carries the diagram's source, is left as it is.
const bare = (html) =>
  html.replace(
    /^<div class="fig-wrap"[^>]*><div class="fig-controls">[\s\S]*?<\/div><div class="fig-container">([\s\S]*)<\/div><\/div>$/,
    "<p>$1</p>",
  );

describe("kramdownEllipsisPlugin", () => {
  const cases = [
    ["three dots", "wait...", "wait…"],
    ["four dots keep the fourth", "wait....", "wait…."],
    ["six dots keep three", "a......", "a…..."],
    ["two dots before a long run", ".. and ....", "… and …."],
    ["several runs in one paragraph", "x.. y... z....", "x… y… z…."],
    [
      "a code span with dots before a long run",
      "`x..` y....",
      '<code class="language-plaintext highlighter-rouge">x..</code> y….',
    ],
    ["guillemets before a long run", "..<<....", "…«…."],
    ["dashes before a long run", "a -- b --- c....", "a – b — c…."],
    ["quotes around a long run", '"word...." x', "“word….” x"],
    ["after ? markdown-it's `?..` stands", "?.... x....", "?.. x…."],
  ];
  for (const [name, src, want] of cases) {
    test(name, () => assert.equal(inline(src), want));
  }

  test("an autolink's dots are left as written", () => {
    assert.equal(inline("<https://x.org/a....b> c...."), '<a href="https://x.org/a....b">https://x.org/a....b</a> c….');
  });

  test("a private-use U+E000 in the text stays as written", () => {
    assert.ok(inline("\u{E000} a....").includes("\u{E000}"));
  });
});

// termAnchorPlugin: the ids the search's term entries hang on. Only a page
// under one of the config's term_entries prefixes gets them.
describe("termAnchorPlugin", () => {
  const withTerms = createMarkdownIt({
    highlighter: null,
    linkTables: null,
    baseurl: "",
    staticFiles: new Set(),
    termPrefixes: ["/tB/IDE"],
  });
  const without = createMarkdownIt({ highlighter: null, linkTables: null, baseurl: "", staticFiles: new Set() });
  const html = (src, permalink = "/tB/IDE/X", m = withTerms) => m.render(src, { page: { permalink } });
  const ids = (out) => [...out.matchAll(/ id="(term:[^"]*)"/g)].map((m) => m[1]);

  const yes = [
    ["a definition term of two bold labels", "**Copy Name** and **Copy Path**\n: Text.\n", "term:copy-name-copy-path"],
    ["a definition term with keys", "**Undo** (<kbd>Ctrl</kbd>+<kbd>Z</kbd>)\n: Text.\n", "term:undo"],
    ["a list item that leads with bold", "- **PROCESS** boxes --- text\n", "term:process"],
    ["a table row", "| H | H |\n|---|---|\n| **Show Grid Lines** | x |\n", "term:show-grid-lines"],
    ["a one-word row in capitals", "| H | H |\n|---|---|\n| **OPERATIONAL** | x |\n", "term:operational"],
  ];
  for (const [name, src, id] of yes) {
    test(`${name} gets ${id}`, () => assert.deepEqual(ids(html(src)), [id]));
  }

  const no = [
    ["a list item with bold in the middle", "- text **bold** text\n"],
    ["a run-in sentence in bold", "- **The code.** More.\n"],
    ["a one-word row in mixed case", "| H | H |\n|---|---|\n| **ImageList** | x |\n"],
    ["a bold header row", "| **Name** | **Does** |\n|---|---|\n| plain | x |\n"],
  ];
  for (const [name, src] of no) {
    test(`${name} gets none`, () => assert.deepEqual(ids(html(src)), []));
  }

  test("two terms alike get distinct ids", () => {
    assert.deepEqual(ids(html("**Cut**\n: One.\n\n**Cut**\n: Two.\n")), ["term:cut", "term:cut-1"]);
  });

  test("a term never takes a heading's id", () => {
    const out = html("## Rename\n\n**Rename**\n: Text.\n");
    assert.match(out, /<h2 id="rename"/);
    assert.deepEqual(ids(out), ["term:rename"]);
  });

  test("a page outside the prefixes, or a site without any, gets none", () => {
    const src = "**Copy**\n: Text.\n";
    assert.deepEqual(ids(html(src, "/tB/Core/X")), []);
    assert.deepEqual(ids(html(src, "/tB/IDE/X", without)), []);
  });
});

// The offline tree's URL rewrite (builder/offline-rewrite.mjs): a link to a
// file the offline tree holds becomes page-relative; one to a file only the
// website holds becomes the website's absolute URL; one to neither is a miss.
describe("stripHtmlCommentsPlugin", async () => {
  const withFences = createMarkdownIt({
    highlighter: await siteHighlighter(DOCS_DIR, REPO_ROOT),
    linkTables: { byPath: new Map() },
    baseurl: "",
    staticFiles: new Set(),
  });
  // The page as the build renders it: the pre-render rewrites first, which join a
  // comment line to the paragraph above it.
  const render = (src) => withFences.render(applyPreRenderRewrites(src, withFences), { page: { srcRel: "A.md" } });

  const cases = [
    ["a comment block between paragraphs", "before\n\n<!-- SHOT: x -->\n\nafter\n", "<p>before</p>\n<p>after</p>\n"],
    ["a multi-line comment block", "before\n\n<!--\nnote\nmore\n-->\n\nafter\n", "<p>before</p>\n<p>after</p>\n"],
    ["a comment line under a paragraph", "text\n<!-- note -->\n\nnext\n", "<p>text</p>\n<p>next</p>\n"],
    ["a comment inside a paragraph", "a <!-- c --> b\n", "<p>a b</p>\n"],
    ["a comment at the end of a paragraph", "a <!-- c -->\n", "<p>a</p>\n"],
    ["a comment in a heading", "## Head <!-- c -->\n", '<h2 id="head-">Head</h2>\n'],
    [
      "a comment inside a raw HTML block",
      "<div>\n<!-- c -->\n<p>x</p> <!-- d -->\n</div>\n",
      "<div>\n<p>x</p>\n</div>\n",
    ],
    ["a comment in a list item", "- one\n  <!-- c -->\n- two\n", "<ul>\n<li>one</li>\n<li>two</li>\n</ul>\n"],
    [
      "a comment before a callout",
      "<!-- test: A.B -->\n> [!NOTE] BETA 1010\n> body\n",
      (html) => !html.includes("<!--") && html.includes("<p>body</p>"),
    ],
    [
      "a comment inside a callout",
      "> [!NOTE] BETA 1010\n> <!-- c -->\n> body\n",
      (html) => !html.includes("<!--") && html.includes("<p>body</p>"),
    ],
    [
      "a raw script element keeps its text",
      "<script>\n<!-- x\n// -->\n</script>\n",
      "<script>\n<!-- x\n// -->\n</script>\n",
    ],
    ["an unterminated comment is not one", "<!-- open\n\nafter\n", "<!-- open\n\nafter\n"],
  ];
  for (const [name, src, want] of cases) {
    test(name, () => {
      const html = render(src);
      if (typeof want === "function") assert.ok(want(html), html);
      else assert.equal(html, want);
    });
  }

  test("a fence and a code span show a comment as text", () => {
    const html = render("```html\n<!-- keep -->\n```\n\n`<!-- keep -->` and <!-- go -->done\n");
    assert.equal(html.match(/&lt;!-- keep --&gt;/g).length, 2);
    assert.ok(!html.includes("go"), html);
  });
});

describe("rewriteHtml with a website behind the offline tree", () => {
  const offline = new Set(["/a/Page.html", "/a/b/Other.html", "/a/b/inner.txt"]);
  const online = new Set([...offline, "/a/downloads/File.zip", "/a/Space Name.zip"]);
  const website = websiteOf({ url: "https://site.example/" }, online);
  const rewrite = (html, baseurl = "", site = website) =>
    rewriteHtml(
      html,
      "a",
      ["a"],
      offline,
      { rawResolution: new Map(), seg: new Map(), result: new Map() },
      baseurl,
      site,
    );

  test("a link the offline tree holds is page-relative, as without a website", () => {
    const r = rewrite('<a href="/a/b/Other">x</a><a href="b/inner.txt">y</a>');
    assert.equal(r.rewritten, '<a href="b/Other.html">x</a><a href="b/inner.txt">y</a>');
    assert.equal(r.misses, 0);
  });

  test("a link only the online tree holds is the website's URL, and is no miss", () => {
    const r = rewrite('<a href="downloads/File.zip" download>x</a><a href="/a/downloads/File.zip?v=1#top">y</a>');
    assert.equal(
      r.rewritten,
      '<a href="https://site.example/a/downloads/File.zip" download>x</a>' +
        '<a href="https://site.example/a/downloads/File.zip?v=1#top">y</a>',
    );
    assert.equal(r.misses, 0);
  });

  test("the website's URL carries the base path, and encodes what a path must", () => {
    const r = rewrite('<a href="/base/a/downloads/File.zip">x</a><a href="Space Name.zip">y</a>', "/base");
    assert.equal(
      r.rewritten,
      '<a href="https://site.example/base/a/downloads/File.zip">x</a>' +
        '<a href="https://site.example/base/a/Space%20Name.zip">y</a>',
    );
    assert.equal(r.misses, 0);
  });

  test("a link in neither tree is a miss and is left as written", () => {
    const r = rewrite('<a href="/a/none/File.zip">x</a><a href="missing.zip">y</a>');
    assert.equal(r.rewritten, '<a href="/a/none/File.zip">x</a><a href="missing.zip">y</a>');
    assert.equal(r.misses, 2);
    assert.deepEqual(r.missed, ["/a/none/File.zip", "missing.zip"]);
  });

  test("with no website to point at, a link only the online tree holds is a miss", () => {
    const r = rewrite('<a href="downloads/File.zip">x</a>', "", websiteOf({}, online));
    assert.equal(r.misses, 1);
    assert.equal(r.rewritten, '<a href="downloads/File.zip">x</a>');
  });

  test("a link inside a code sample is left alone", () => {
    const html = '<code>href="downloads/File.zip"</code>';
    assert.equal(rewrite(html).rewritten, html);
  });

  test("only a website link to a file the offline tree lacks is expected there", () => {
    const state = { sitePaths: offline, website, baseurl: "" };
    assert.equal(isWebsiteOnlyLink("https://site.example/a/downloads/File.zip", state), true);
    assert.equal(isWebsiteOnlyLink("https://site.example/a/Page", state), false, "the offline tree holds the page");
    assert.equal(isWebsiteOnlyLink("https://site.example/a/none/File.zip", state), false, "neither tree holds it");
    assert.equal(isWebsiteOnlyLink("https://other.example/a/downloads/File.zip", state), false);
  });
});

// The site's colours, as the reader _config.yml names gives them.
describe("loadHighlightTheme", () => {
  const readerIn = (t, source) => {
    const root = mkdtempSync(path.join(tmpdir(), "tb-highlight-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    writeFileSync(path.join(root, "reader.mjs"), source);
    return root;
  };

  test("a site that names no themes has no colours", async () => {
    for (const highlight of [null, undefined, {}, { grammars: [] }]) {
      const theme = await loadHighlightTheme(highlight);
      assert.deepEqual([theme.css, theme.classForScope(["comment.line"]), theme.lightPalette], ["", null, {}]);
    }
  });

  test("themes without a reader, a reader without themes, and a module that is no reader are refused", async (t) => {
    const root = readerIn(t, "export default 1;");
    await assert.rejects(loadHighlightTheme({ themes: "x" }, root), /given together/);
    await assert.rejects(loadHighlightTheme({ theme_reader: "reader.mjs" }, root), /given together/);
    await assert.rejects(
      loadHighlightTheme({ themes: "x", theme_reader: "reader.mjs" }, root),
      /default-exports no function/,
    );
  });

  test("a reader's kinds become classes, one for each that look alike, a scope's own before its parent's", async (t) => {
    const root = readerIn(
      t,
      `export default async (dir) => ({
        name: "Demo", files: [dir.endsWith("colours") ? "one.txt" : "?"],
        scopes: [["keyword.control", "Flow"], ["keyword", "Word"], ["comment", "Note"], ["string", "Text"]],
        light: new Map([["Flow", { color: "#000000" }], ["Word", { color: "#111111", "font-weight": "bold" }], ["Note", { color: "#000000" }]]),
        dark: new Map([["Flow", { color: "#ffffff" }], ["Word", { color: "#ffffff" }], ["Note", { color: "#ffffff" }]]),
      });`,
    );
    const theme = await loadHighlightTheme({ themes: "colours", theme_reader: "reader.mjs" }, root);
    const of = (...scopes) => theme.classForScope(scopes);
    assert.equal(of("source.x", "keyword.control.if"), of("comment.line"));
    assert.notEqual(of("keyword.control"), of("keyword.other"));
    assert.equal(of("source.x", "keywords"), null);
    assert.match(theme.css, /^\/\* Demo syntax-highlight palette\. Generated from\n {3}colours\/one\.txt by\n/);
    assert.match(theme.css, /\/\* Flow, Note \*\//);
    assert.deepEqual(theme.lightPalette, {
      [of("comment")]: { color: "#000000" },
      [of("keyword")]: { color: "#111111", "font-weight": "bold" },
    });
  });
});

// The script in each page's head, run against a page's globals: the theme and, with
// embedded_view, the view another program shows a page in.
describe("earlyScript (embedded_view)", () => {
  // Opens a page as a tab would: `tab` keeps the storages and the frame's name.
  const open = (embedded, search, tab = {}) => {
    tab.session ??= new Map();
    tab.local ??= new Map();
    const storage = (map) => ({
      getItem: (k) => {
        if (tab.blocked) throw new Error("blocked");
        return map.get(k) ?? null;
      },
      setItem: (k, v) => {
        if (tab.blocked) throw new Error("blocked");
        map.set(k, v);
      },
    });
    const root = {};
    const window = { name: tab.name ?? "" };
    runInNewContext(earlyScript(embedded), {
      window,
      location: { search },
      sessionStorage: storage(tab.session),
      localStorage: storage(tab.local),
      document: { documentElement: { setAttribute: (k, v) => (root[k] = v) } },
    });
    tab.name = window.name;
    return root;
  };
  const stored = (theme) => ({ local: new Map([["theme", theme]]) });

  test("the stored theme applies, with the view and without it", () => {
    for (const embedded of [true, false]) {
      assert.deepEqual(open(embedded, "", stored("dark")), { "data-theme": "dark" });
      assert.deepEqual(open(embedded, "", stored("red")), {});
      assert.deepEqual(open(embedded, "", { blocked: true }), {});
    }
  });

  test("with it, the parameters apply, and are kept for the next page, where storage is blocked too", () => {
    for (const blocked of [false, true]) {
      const tab = { ...stored("light"), blocked };
      const want = { "data-theme": "dark", "data-pane": "" };
      assert.deepEqual(open(true, "?theme=dark&pane=1", tab), want);
      assert.deepEqual(open(true, "", tab), want);
      assert.equal(tab.local.get("theme"), "light");
    }
  });

  test("without it, neither parameter is read or kept", () => {
    const tab = {};
    assert.deepEqual(open(false, "?theme=dark&pane=1", tab), {});
    assert.deepEqual([tab.session.size, tab.name], [0, ""]);
  });
});

// A page shortcut: `tb:Errors#error-5` links to the page whose front matter says
// `shortcut: Errors`, its fragment kept; an unknown or doubled name fails the build.
describe("page shortcuts (tb:<Name>)", () => {
  const page = (srcRel, permalink, frontmatter = {}) => ({
    srcRel,
    permalink,
    frontmatter,
    ext: ".md",
    destPath: permalinkToDestPath(permalink),
  });
  const tables = buildLinkTables([
    page("Reference/Run-time-Errors.md", "/Reference/Run-time-Errors", { shortcut: "Errors" }),
    page("Reference/Other.md", "/Reference/Other"),
  ]);
  const instance = (scheme) =>
    createMarkdownIt({
      highlighter: null,
      linkTables: tables,
      baseurl: "/b",
      staticFiles: new Set(),
      ...markdownSettings({ markdown: { shortcut_scheme: scheme } }),
    });
  const site = instance("tb");
  const render = (src, on = site) =>
    on.render(src, { page: { srcRel: "Reference/Default/VBA/Strings/Mid.md" } }).trim();

  test("a shortcut resolves to the page's permalink, with or without a fragment", () => {
    assert.equal(
      render("[5](tb:Errors#error-5) and [all](tb:Errors)"),
      '<p><a href="/b/Reference/Run-time-Errors#error-5">5</a> and <a href="/b/Reference/Run-time-Errors">all</a></p>',
    );
  });

  test("the scheme is the site's, in any case; without one the link stays as written", () => {
    assert.match(render("[5](Doc:Errors)", instance("doc")), /href="\/b\/Reference\/Run-time-Errors"/);
    assert.match(render("[5](tb:Errors)", instance("doc")), /href="tb:Errors"/);
    assert.match(render("[5](tb:Nobody)", instance(undefined)), /href="tb:Nobody"/);
    assert.throws(() => markdownSettings({ markdown: { shortcut_scheme: "a b" } }), /shortcut_scheme: "a b" is not/);
  });

  test("a shortcut in a code span is left as written, unknown or not", () => {
    assert.match(render("`[5](tb:Nobody)`"), /<code[^>]*>\[5\]\(tb:Nobody\)<\/code>/);
  });

  test("an unknown shortcut, and a shortcut as an image, fail the render, naming the page", () => {
    assert.throws(() => render("[x](tb:Nobody#a)"), /Mid\.md: no page has the shortcut in tb:Nobody#a/);
    assert.throws(() => render("![x](tb:Errors)"), /Mid\.md: tb:Errors is a page shortcut, not an image/);
  });

  test("a shortcut that two pages claim, or that is not a name, fails the link tables", () => {
    assert.throws(
      () => buildLinkTables([page("A.md", "/A", { shortcut: "X" }), page("B.md", "/B", { shortcut: "X" })]),
      /B\.md: shortcut X is already A\.md's/,
    );
    assert.throws(() => buildLinkTables([page("A.md", "/A", { shortcut: "a b" })]), /A\.md: shortcut: must be a name/);
  });

  test("the shortcuts cross to the workers with the other tables, each with its page's copy", () => {
    assert.deepEqual(serializeLinkTables(tables).byShortcut, [
      ["Errors", "/Reference/Run-time-Errors", "/Reference/Run-time-Errors.md"],
    ]);
  });
});

// A fence marked with one of the site's hidden_fences words is in neither the page nor its
// markdown copy; the word stands alone, after the language.
describe("hidden fences (markdown.hidden_fences)", () => {
  const instance = (words) =>
    createMarkdownIt({
      highlighter: { render: (code) => `<pre>${code}</pre>` },
      linkTables: null,
      baseurl: "",
      staticFiles: new Set(),
      ...markdownSettings({ markdown: { hidden_fences: words } }),
    });
  const site = instance(["hidden", "probe"]);
  const shown = (info, md) => {
    const rawContent = `# T\n\na\n\n\`\`\`${info}\nX\n\`\`\`\n\nb\n`;
    const inPage = md.render(rawContent, { page: {} }).includes("X");
    const inCopy = markdownCopy({ rawContent, frontmatter: {}, permalink: "/T", srcRel: "T.md" }, md).includes("X");
    assert.equal(inCopy, inPage, "the page and its copy differ");
    return inPage;
  };

  // biome-ignore format: a table, one entry per line
  const CASES = [
    ["tb hidden", false], ["tb probe check_run", false], ["tb slot=file hidden", false], [" tb hidden", false],
    ["tb", true], ["", true], ["hidden", true], ["hidden-x a", true], ["tb id=hidden", true], ["tb Hidden", true],
  ];
  for (const [info, want] of CASES) {
    test(`"${info}" is ${want ? "shown" : "left out"}`, () => assert.equal(shown(info, site), want));
  }

  test("a site without the key shows every fence, and one with its own words hides those", () => {
    assert.equal(shown("tb hidden", instance(undefined)), true);
    assert.equal(shown("tb hidden", instance(["draft"])), true);
    assert.equal(shown("tb draft", instance(["draft"])), false);
  });

  test("a list that is not of single words is refused", () => {
    for (const bad of ["hidden", ["a b"], [1]]) {
      assert.throws(() => markdownSettings({ markdown: { hidden_fences: bad } }), /is not a list of single words/);
    }
  });
});

// markdown.dialect and markdown.heading_ids: what a site turns off whose pages were not
// written for kramdown. Rendered as a page is, with the rewrites around the parse.
describe("the markdown dialect", () => {
  const instance = (markdown) =>
    createMarkdownIt({
      highlighter: { render: (code) => `<pre>${code}</pre>` },
      linkTables: null,
      baseurl: "",
      staticFiles: new Set(),
      ...markdownSettings({ markdown }),
    });
  const render = async (rawContent, md) => {
    const page = { srcRel: "P.md", ext: ".md", permalink: "/P", frontmatter: {}, rawContent };
    await renderPhase([page], { markdown: md, config: {} });
    return page.renderedContent;
  };
  const plain = instance({ dialect: "commonmark", heading_ids: false });

  // Each source, and what it is in CommonMark; in the kramdown dialect each is something else.
  // biome-ignore format: a table, one entry per line
  const CASES = [
    ["quotes and dashes", "it's \"a\" -- b --- c....", "<p>it's &quot;a&quot; -- b --- c....</p>\n"],
    ["inline code", "`a`", "<p><code>a</code></p>\n"],
    ["three stars", "***a***", "<p><em><strong>a</strong></em></p>\n"],
    ["a line break", "a  \nb", "<p>a<br>\nb</p>\n"],
    ["a raw void tag", "a <br> b", "<p>a <br> b</p>\n"],
    ["a rule after a list", "- a\n---\n", "<ul>\n<li>a</li>\n</ul>\n<hr>\n"],
    ["a list's own first number", "3. a", '<ol start="3">\n<li>a</li>\n</ol>\n'],
    ["a table", "|a|\n|-|\n|b|", "<table>\n<thead>\n<tr>\n<th>a</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td>b</td>\n</tr>\n</tbody>\n</table>\n"],
    ["a heading", "## A b", "<h2>A b</h2>\n"],
    ["a block of HTML", "<img src=\"/a.png\">\n", "<img src=\"/a.png\">\n"],
  ];
  for (const [name, src, want] of CASES) {
    test(`${name} is CommonMark's`, async () => {
      assert.equal(await render(src, plain), want);
      assert.notEqual(await render(src, instance(undefined)), want, "the kramdown dialect gives the same");
    });
  }

  test("the site's own markup is read in both", async () => {
    assert.match(await render("> [!NOTE]\n> a", plain), /class="markdown-alert markdown-alert-note"/);
    assert.equal(await render("## A\n{: #x }", plain), '<h2 id="x">A</h2>\n');
    assert.equal(await render("a<!-- b -->", plain), "<p>a</p>\n");
  });

  test("heading_ids is a setting of its own", async () => {
    assert.equal(await render("## A b", instance({ dialect: "commonmark" })), '<h2 id="a-b">A b</h2>\n');
    assert.equal(await render("## A b", instance({ heading_ids: false })), "<h2>A b</h2>\n");
  });

  test("another dialect, and heading_ids that is not true or false, are refused", () => {
    assert.throws(() => markdownSettings({ markdown: { dialect: "gfm" } }), /"gfm" is not kramdown or commonmark/);
    assert.throws(() => markdownSettings({ markdown: { heading_ids: "no" } }), /"no" is not true or false/);
  });

  test("a plug-in's module puts its rules on the parser, and finds the page in env", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "tb-markdown-"));
    try {
      const module = (name, source) => {
        writeFileSync(path.join(dir, name), source);
        return { name: "p", url: pathToFileURL(path.join(dir, name)).href };
      };
      const own = module(
        "own.mjs",
        `export default (md, { config }) => {
          md.renderer.rules.hr = (t, i, o, env) => config.mark + env.page.srcRel + "\\n";
        };`,
      );
      const md = await useMarkdownModules(instance({ dialect: "commonmark" }), [own], { mark: "at " });
      assert.equal(await render("a\n\n---\n", md), "<p>a</p>\nat P.md\n");
      await assert.rejects(
        useMarkdownModules(md, [module("bad.mjs", "export default 1;")], {}),
        /plug-in p: its markdown/,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// A page's markdown copy links to the copies of the pages its HTML links to: the build's answer
// for a shortcut or a path from the source file's folder, the browser's, against the page's
// URL, for a link the HTML keeps as written. On the main thread a link table holds the pages; a
// worker's holds stubs that carry their copy's URL, as serializeLinkTables ships them.
describe("a page's markdown copy: its links", () => {
  const page = (srcRel, permalink, frontmatter = {}) => ({
    srcRel,
    permalink,
    frontmatter,
    ext: ".md",
    destPath: permalinkToDestPath(permalink),
  });
  const pages = [
    page("Reference/Run-time-Errors.md", "/Reference/Run-time-Errors", { shortcut: "Errors" }),
    page("Reference/Core/Dim.md", "/tB/Core/Dim", { redirect_from: ["/tB/Core/Dimension"] }),
    page("Reference/VB/index.md", "/tB/Packages/VB/"),
    page("index.md", "/"),
  ];
  const from = page("Reference/Core/ReDim.md", "/tB/Core/ReDim", { title: "ReDim" });
  const instance = (linkTables) =>
    createMarkdownIt({
      highlighter: null,
      linkTables,
      baseurl: "/b",
      staticFiles: new Set(["Reference/Core/Images/x.png"]),
      shortcutScheme: "tb",
    });
  const onMain = instance(buildLinkTables(pages));
  const s = serializeLinkTables(buildLinkTables(pages));
  const stubs = (entries) => new Map(entries.map(([k, permalink, markdownUrl]) => [k, { permalink, markdownUrl }]));
  const onWorker = instance({
    byPath: stubs(s.byPath),
    byUrl: stubs(s.byUrl),
    byRedirect: stubs(s.byRedirect),
    byShortcut: stubs(s.byShortcut),
  });
  // biome-ignore format: a table, one link per line
  const LINKS = [
    ["a shortcut", "[5](tb:Errors#5)", "[5](/b/Reference/Run-time-Errors.md#5)"],
    ["a path from the source file's folder", "[Dim](Dim.md#syntax)", "[Dim](/b/tB/Core/Dim.md#syntax)"],
    ["a path from the page's URL", "[Dim](Dim)", "[Dim](/b/tB/Core/Dim.md)"],
    ["a page's redirect_from: alias", "[old](Dimension#a)", "[old](/b/tB/Core/Dim.md#a)"],
    ["a folder-style page", "[VB](../Packages/VB/)", "[VB](/b/tB/Packages/VB/index.md)"],
    ["the home page", "[home](../../)", "[home](/b/index.md)"],
    ["a reference definition", "[d]: ../Core/Dim", "[d]: /b/tB/Core/Dim.md"],
    ["an image beside the source", "![x](Images/x.png)", "![x](/b/Reference/Core/Images/x.png)"],
    ["a fragment of the page itself", "[s](#syntax)", "[s](#syntax)"],
    ["another site", "[w](https://example.com/Dim)", "[w](https://example.com/Dim)"],
    ["no page", "[n](Nothing)", "[n](Nothing)"],
    ["a footnote's text", "x[^1]\n\n[^1]: Dim is a note", "x[^1]\n\n[^1]: Dim is a note"],
  ];
  for (const [where, md] of [
    ["the main thread", onMain],
    ["a worker", onWorker],
  ]) {
    for (const [name, src, want] of LINKS) {
      test(`${name}, on ${where}`, () => {
        assert.equal(markdownCopy({ ...from, rawContent: `# ReDim\n\n${src}\n` }, md), `# ReDim\n\n${want}\n`);
      });
    }
  }
});

// A picture in two themes: the page names X.png, and the build writes the light picture and
// the dark one when X.light.png is among the static files, the book the light one alone.
describe("themePairPlugin and lightOnly", () => {
  const paired = createMarkdownIt({
    highlighter: null,
    linkTables: { byPath: new Map(), byUrl: new Map(), byRedirect: new Map() },
    baseurl: "",
    staticFiles: new Set([
      "IDE/Images/A.png",
      "IDE/Images/A.light.png",
      "IDE/Images/B.png",
      "IDE/Images/S p.png",
      "IDE/Images/S p.light.png",
    ]),
  });
  const render = (src) => bare(paired.render(src, { page: { srcRel: "IDE/Page.md" } }).trim());
  const pair = (src, alt, attrs) =>
    `<img src="/IDE/Images/${src}.light.png" alt="${alt}"${attrs} class="pic-light" loading="lazy" />` +
    `<img src="/IDE/Images/${src}.png" alt="${alt}"${attrs} class="pic-dark" loading="lazy" />`;

  test("a picture with a light sibling is two lazy images, light first, with one alt and size", () => {
    assert.equal(
      render('![The *File* menu](Images/A.png){:width="10" height="5"}'),
      `<p>${pair("A", "The File menu", ' width="10" height="5"')}</p>`,
    );
  });

  test("a picture with no light sibling is one image, as written", () => {
    assert.equal(
      render('![x](Images/B.png){:width="10" height="5"}'),
      '<p><img src="/IDE/Images/B.png" alt="x" width="10" height="5" /></p>',
    );
  });

  test("a picture in a heading, and one whose name is URL-encoded, are paired the same way", () => {
    assert.equal(render("## Folder ![i](Images/A.png)"), `<h2 id="folder-">Folder ${pair("A", "i", "")}</h2>`);
    assert.equal(
      render("![s](Images/S%20p.png)"),
      `<p><img src="/IDE/Images/S%20p.light.png" alt="s" class="pic-light" loading="lazy" />` +
        '<img src="/IDE/Images/S%20p.png" alt="s" class="pic-dark" loading="lazy" /></p>',
    );
  });

  test("the attributes the page gives are copied to both, a class of its own kept beside the theme's", () => {
    assert.equal(
      render('![x](Images/A.png){: .wide width="10" title="t"}'),
      '<p><img src="/IDE/Images/A.light.png" alt="x" class="wide pic-light" width="10" title="t" loading="lazy" />' +
        '<img src="/IDE/Images/A.png" alt="x" class="wide pic-dark" width="10" title="t" loading="lazy" /></p>',
    );
  });

  test("a light picture of another size is shown at the page's scale of its own size", () => {
    const sized = createMarkdownIt({
      highlighter: null,
      linkTables: { byPath: new Map(), byUrl: new Map(), byRedirect: new Map() },
      baseurl: "",
      staticFiles: new Set(["IDE/Images/A.png", "IDE/Images/A.light.png"]),
      pictureSizes: { "IDE/Images/A.light.png": [2432, 62, 2456, 70] },
    });
    assert.equal(
      bare(sized.render('![t](Images/A.png){:width="1228" height="35"}', { page: { srcRel: "IDE/Page.md" } }).trim()),
      '<p><img src="/IDE/Images/A.light.png" alt="t" width="1216" height="31" class="pic-light" loading="lazy" />' +
        '<img src="/IDE/Images/A.png" alt="t" width="1228" height="35" class="pic-dark" loading="lazy" /></p>',
    );
  });

  test("a link to a paired picture is two links, each opening its theme's picture", () => {
    assert.equal(
      render("[Full size](Images/A.png)"),
      '<p><a href="/IDE/Images/A.light.png" class="pic-light">Full size</a>' +
        '<a href="/IDE/Images/A.png" class="pic-dark">Full size</a></p>',
    );
  });

  test("the book keeps the light picture alone, as a plain image, and the light link", () => {
    assert.equal(
      lightOnly(render('![x](Images/A.png){:width="10" height="5"} and [Full size](Images/A.png)')),
      '<p><img src="/IDE/Images/A.light.png" alt="x" width="10" height="5" /> and ' +
        '<a href="/IDE/Images/A.light.png">Full size</a></p>',
    );
    assert.equal(
      lightOnly(render("![x](Images/A.png){: .wide}")),
      '<p><img src="/IDE/Images/A.light.png" alt="x" class="wide" /></p>',
    );
    const unpaired = render("![x](Images/B.png)");
    assert.equal(lightOnly(unpaired), unpaired);
  });

  test("the book leaves code that shows the markup as written", () => {
    const html = '<p><code>&lt;img class="pic-dark" src="A.png" /&gt;</code></p><pre><a class="pic-dark">x</a></pre>';
    assert.equal(lightOnly(html), html);
  });

  test("a page that names a light picture itself is refused, in markdown or raw HTML", () => {
    for (const src of [
      "![x](Images/A.light.png)",
      "[x](Images/A.light.png)",
      "[x](/IDE/Images/A.light.png#top)",
      '<img src="Images/A.light.png">',
      'Text <a href="Images/A.light.png">x</a>.',
    ]) {
      assert.throws(() => render(src), /IDE\/Page\.md: .* names a light picture directly/, src);
    }
  });

  test("a light picture named in code is not a link, and is not refused", () => {
    assert.match(render("`![x](Images/A.light.png)`"), /<code[^>]*>!\[x\]\(Images\/A\.light\.png\)<\/code>/);
  });

  test("the two pictures' sizes are read from their headers, a real PNG's", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "theme-pictures-"));
    try {
      const png = (w, h) => encodePng({ width: w, height: h, rgba: new Uint8Array(w * h * 4) });
      writeFileSync(path.join(dir, "A.png"), png(6, 4));
      writeFileSync(path.join(dir, "A.light.png"), png(5, 3));
      writeFileSync(path.join(dir, "B.light.png"), png(1, 1));
      const files = ["A.png", "A.light.png", "B.light.png"].map((f) => ({ srcRel: `x/${f}`, src: f }));
      // The pairs, each with where its two files are; a light picture alone is no pair.
      const pairs = picturePairs(files);
      assert.deepEqual(pairs, [["x/A.light.png", "A.light.png", "A.png"]]);
      // And their sizes, as a lane reads them (discover-read.mjs).
      const { pairSizes } = readPiece(dir, { pageRels: [], statSrcs: [], pairs: pairs.map(([, l, d]) => [l, d]) });
      assert.deepEqual(pairSizes, [[5, 3, 6, 4]]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("a light picture with no dark picture beside it is found", () => {
    assert.deepEqual(unpairedLightPictures(["a/X.png", "a/X.light.png", "b/Y.light.png", "a/Z.light.png"]), [
      "a/Z.light.png",
      "b/Y.light.png",
    ]);
    // an animation's light file needs the animation, not a PNG of its name
    assert.deepEqual(unpairedLightPictures(["a/V.webp", "a/V.light.webp", "a/W.png", "a/W.light.webp"]), [
      "a/W.light.webp",
    ]);
  });

  test("an animation is paired as a PNG is, each file of its own kind, and has no SVG", () => {
    const animated = createMarkdownIt({
      highlighter: null,
      linkTables: { byPath: new Map(), byUrl: new Map(), byRedirect: new Map() },
      baseurl: "",
      // V.svg is no SVG of the animation: only a PNG has one
      staticFiles: new Set(["IDE/Images/V.webp", "IDE/Images/V.light.webp", "IDE/Images/V.svg"]),
      pictureSizes: { "IDE/Images/V.light.webp": [200, 96, 200, 100] },
    });
    const render = (src) => bare(animated.render(src, { page: { srcRel: "IDE/Page.md" } }).trim());
    const html = render('![An animation](Images/V.webp){:width="100" height="50"}');
    const imgs = html.match(/<img\b[^>]*>/g);
    assert.equal(imgs.length, 2);
    assert.match(imgs[0], /src="\/IDE\/Images\/V\.light\.webp"/);
    assert.match(imgs[0], /class="pic-light"/);
    assert.match(imgs[0], /width="100" height="48"/, "the light one's height follows its file's");
    assert.match(imgs[1], /src="\/IDE\/Images\/V\.webp"/);
    assert.match(imgs[1], /class="pic-dark"/);
    assert.match(imgs[1], /width="100" height="50"/);
    assert.throws(() => render("![x](Images/V.light.webp)"), /names a light picture directly/);
  });

  test("an animation's size is read from its header, the canvas's", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "theme-pictures-"));
    try {
      const frame = (w, h, v) => ({ rgba: new Uint8Array(w * h * 4).fill(v), duration: 100 });
      const animation = (w, h) =>
        Buffer.from(encodeAnimation({ width: w, height: h, every: true, frames: [frame(w, h, 255), frame(w, h, 9)] }));
      writeFileSync(path.join(dir, "V.webp"), animation(6, 4));
      writeFileSync(path.join(dir, "V.light.webp"), animation(300, 70));
      const files = ["V.webp", "V.light.webp"].map((f) => ({ srcRel: `x/${f}`, src: f }));
      const pairs = picturePairs(files);
      assert.deepEqual(pairs, [["x/V.light.webp", "V.light.webp", "V.webp"]]);
      const { pairSizes } = readPiece(dir, { pageRels: [], statSrcs: [], pairs: pairs.map(([, l, d]) => [l, d]) });
      assert.deepEqual(pairSizes, [[300, 70, 6, 4]]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// A picture also drawn as SVG (shoot_docs.mjs --svg): each theme shows its SVG where there is
// one, unless the attribute block says png; a picture's SVG is an image, never inlined the
// way a diagram's SVG is.
describe("themePairPlugin with pictures drawn as SVG", () => {
  const md = createMarkdownIt({
    highlighter: null,
    linkTables: { byPath: new Map(), byUrl: new Map(), byRedirect: new Map() },
    baseurl: "",
    staticFiles: new Set([
      "IDE/Images/A.png",
      "IDE/Images/A.light.png",
      "IDE/Images/A.svg",
      "IDE/Images/A.light.svg",
      "IDE/Images/B.png",
      "IDE/Images/B.svg",
      "IDE/Images/C.png",
      "IDE/Images/C.light.png",
      "IDE/Images/C.svg",
      "IDE/Images/D.svg",
    ]),
    pictureSizes: { "IDE/Images/A.light.png": [12, 6, 20, 10] },
    svgContents: new Map([
      ["IDE/Images/B.svg", "<svg/>"],
      ["IDE/Images/D.svg", "<svg/>"],
    ]),
  });
  const render = (src) => bare(md.render(src, { page: { srcRel: "IDE/Page.md" } }).trim());

  test("each theme's SVG takes its PNG's place, the light one still sized by the PNGs", () => {
    assert.equal(
      render('![x](Images/A.png){:width="10" height="5"}'),
      '<p><img src="/IDE/Images/A.light.svg" alt="x" width="6" height="3" class="pic-light" loading="lazy" />' +
        '<img src="/IDE/Images/A.svg" alt="x" width="10" height="5" class="pic-dark" loading="lazy" /></p>',
    );
  });

  test("a theme with no SVG keeps its PNG", () => {
    assert.equal(
      render("![x](Images/C.png)"),
      '<p><img src="/IDE/Images/C.light.png" alt="x" class="pic-light" loading="lazy" />' +
        '<img src="/IDE/Images/C.svg" alt="x" class="pic-dark" loading="lazy" /></p>',
    );
  });

  test("a picture with no light sibling gets its SVG, as an image rather than inlined", () => {
    assert.equal(
      render('![x](Images/B.png){:width="10"}'),
      '<p><img src="/IDE/Images/B.svg" alt="x" width="10" /></p>',
    );
  });

  test("png in the attribute block keeps the PNGs, and is not written out", () => {
    assert.equal(
      render('![x](Images/A.png){:width="10" height="5" png}'),
      '<p><img src="/IDE/Images/A.light.png" alt="x" width="6" height="3" class="pic-light" loading="lazy" />' +
        '<img src="/IDE/Images/A.png" alt="x" width="10" height="5" class="pic-dark" loading="lazy" /></p>',
    );
    assert.equal(render("![x](Images/B.png){: png}"), '<p><img src="/IDE/Images/B.png" alt="x" /></p>');
  });

  test("a link to the picture opens each theme's SVG", () => {
    assert.equal(
      render("[Full size](Images/A.png)"),
      '<p><a href="/IDE/Images/A.light.svg" class="pic-light">Full size</a>' +
        '<a href="/IDE/Images/A.svg" class="pic-dark">Full size</a></p>',
    );
  });

  test("an SVG with no PNG beside it is a diagram, and is still inlined", () => {
    assert.match(render("![d](Images/D.svg)"), /fig-wrap" data-kind="diagram"/);
  });

  test("a page that names a light SVG itself is refused", () => {
    assert.throws(() => render("![x](Images/A.light.svg)"), /names a light picture directly/);
  });

  test("an output that shows PNGs gets each picture's SVG named back as its PNG, and nothing else", () => {
    const files = new Set(["IDE/Images/A.png", "IDE/Images/A.light.png", "IDE/Images/A.svg", "IDE/Images/D.svg"]);
    const html =
      '<p><img src="/b/IDE/Images/A.light.svg" class="pic-light" /><img src="/b/IDE/Images/A.svg" class="pic-dark" />' +
      '<a href="/b/IDE/Images/A.svg#top">Full size</a><img src="/b/IDE/Images/D.svg" /></p>' +
      '<pre><code>src="/b/IDE/Images/A.svg"</code></pre>';
    assert.equal(
      pngPictures(html, files, "/b"),
      '<p><img src="/b/IDE/Images/A.light.png" class="pic-light" /><img src="/b/IDE/Images/A.png" class="pic-dark" />' +
        '<a href="/b/IDE/Images/A.png#top">Full size</a><img src="/b/IDE/Images/D.svg" /></p>' +
        '<pre><code>src="/b/IDE/Images/A.svg"</code></pre>',
    );
  });

  test("the book gets each animation named as the PNG beside it, and nothing else", () => {
    const files = new Set(["T/Images/Draw.webp", "T/Images/Draw.png", "T/Images/Old.gif", "T/Images/Old.png"]);
    files.add("T/Images/Alone.webp").add("T/Images/My Form.webp").add("T/Images/My Form.png");
    const html =
      '<p><img src="/b/T/Images/Draw.webp" alt="x" width="10" /><img src="/b/T/Images/Old.gif#f" />' +
      '<img src="/b/T/Images/Alone.webp" /><img src="/b/T/Images/My%20Form.webp" />' +
      '<a href="/b/T/Images/Draw.webp">The animation</a><img src="/other/T/Images/Draw.webp" /></p>' +
      '<pre><code>src="/b/T/Images/Draw.webp"</code></pre>';
    assert.equal(
      stillPictures(html, files, "/b"),
      '<p><img src="/b/T/Images/Draw.png" alt="x" width="10" /><img src="/b/T/Images/Old.png#f" />' +
        '<img src="/b/T/Images/Alone.webp" /><img src="/b/T/Images/My%20Form.png" />' +
        '<a href="/b/T/Images/Draw.webp">The animation</a><img src="/other/T/Images/Draw.webp" /></p>' +
        '<pre><code>src="/b/T/Images/Draw.webp"</code></pre>',
    );
    const none = '<p><img src="/IDE/Images/A.png" /></p>';
    assert.equal(stillPictures(none, files, ""), none);
    // An animation in two themes: each its own still, and a light one with none of its own
    // the dark one's; one with no still at all stays as it is.
    const themed = new Set(["T/Two.webp", "T/Two.light.webp", "T/Two.png", "T/Two.light.png"]);
    themed.add("T/One.webp").add("T/One.light.webp").add("T/One.png");
    themed.add("T/None.webp").add("T/None.light.webp");
    const pair = (name, ext) =>
      `<img src="/T/${name}.light.${ext}" class="pic-light" /><img src="/T/${name}.${ext}" class="pic-dark" />`;
    assert.equal(
      stillPictures(pair("Two", "webp") + pair("One", "webp") + pair("None", "webp"), themed, ""),
      pair("Two", "png") +
        '<img src="/T/One.png" class="pic-light" /><img src="/T/One.png" class="pic-dark" />' +
        pair("None", "webp"),
    );
  });

  test("picture_svg says which outputs show the SVGs, each on unless set false", () => {
    assert.deepEqual(pictureSvgOutputs({}), { online: true, offline: true, book: true });
    assert.deepEqual(pictureSvgOutputs({ picture_svg: { offline: false } }), {
      online: true,
      offline: false,
      book: true,
    });
  });
});

describe("callout labels", () => {
  const plain = md;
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

  test("with no plug-in to read it, a label is one tag, as written", () => {
    assert.equal(
      title("> [!NOTE] any <text>, even two\n> body\n", {}, plain),
      `Note ${tag("any &lt;text&gt;, even two")}`,
    );
    assert.equal(title("> [!NOTE]  \n> body\n", {}, plain), "Note");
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
  const plain = md;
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

describe("figurePlugin", () => {
  const md = createMarkdownIt({
    highlighter: null,
    linkTables: { byPath: new Map(), byUrl: new Map(), byRedirect: new Map() },
    baseurl: "",
    staticFiles: new Set([
      "IDE/Images/A.png",
      "IDE/Images/A.light.png",
      "IDE/Images/A.svg",
      "IDE/Images/A.light.svg",
      "IDE/Images/B.png",
      "IDE/Images/J.jpg",
      "IDE/Images/D.svg",
      "IDE/Images/S.svg",
      "IDE/Images/L.svg",
    ]),
    svgContents: new Map([
      ["IDE/Images/D.svg", '<svg width="600pt" height="300pt" viewBox="0 0 600 300"></svg>'],
      ["IDE/Images/S.svg", '<svg width="600pt" height="60pt" viewBox="0 0 600 60"></svg>'],
      [
        "IDE/Images/L.svg",
        '<!-- Generated by graphviz -->\n<svg width="600pt" height="60pt" viewBox="0 0 600 60"><title>g</title>' +
          '<a xlink:href="Other#x" xlink:title="x"><text>x</text></a></svg>',
      ],
    ]),
  });
  const render = (src) => md.render(src, { page: { srcRel: "IDE/Page.md" } }).trim();
  const actions = (html) => [...html.matchAll(/data-action="([a-z-]+)"/g)].map((m) => m[1]);
  const labels = (html) => [...html.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1]);

  test("a picture drawn as SVG offers both formats and Zoom, around both of its images", () => {
    const html = render('![x](Images/A.png){:width="400" height="300"}');
    assert.match(html, /^<div class="fig-wrap" data-kind="picture" data-tall>/);
    assert.deepEqual(actions(html), ["download-svg", "copy-svg", "download-png", "copy-png", "zoom"]);
    assert.match(
      html,
      /<div class="fig-container"><img src="\/IDE\/Images\/A\.light\.svg"[^>]*\/><img src="\/IDE\/Images\/A\.svg"[^>]*\/><\/div><\/div>$/,
    );
  });

  test("a raster image offers its own format, copied as PNG", () => {
    assert.deepEqual(actions(render("![x](Images/B.png)")), ["download-png", "copy-png", "zoom"]);
    assert.deepEqual(labels(render("![x](Images/J.jpg)")), ["Download JPEG", "Copy as PNG", "Zoom"]);
  });

  test("an image with text beside it, or inside a link, stays in its paragraph with no bar", () => {
    assert.doesNotMatch(render("See ![x](Images/B.png) here."), /fig-wrap/);
    assert.doesNotMatch(render("[![x](Images/B.png)](https://example.com/)"), /fig-wrap/);
  });

  test("a figure is tall when the page shows it at least as tall as its bar on end", () => {
    // The bar of a picture drawn as SVG is 220px on end; of a raster, 126px.
    assert.match(render('![x](Images/A.png){:width="400" height="220"}'), /data-tall/);
    assert.doesNotMatch(render('![x](Images/A.png){:width="400" height="219"}'), /data-tall/);
    assert.match(render('![x](Images/B.png){:width="400" height="126"}'), /data-tall/);
    // Shown in the 736px column, a 1472px-wide picture is half as tall as it says.
    assert.doesNotMatch(render('![x](Images/B.png){:width="1472" height="250"}'), /data-tall/);
    // A size the page does not state is taken as short.
    assert.doesNotMatch(render("![x](Images/B.png)"), /data-tall/);
  });

  test("a picture marked secondary is shown at 3/4 of its size in the column, Zoom told by how much", () => {
    // 1016px wide: the column shows it at 736, so it is drawn at 552, its pair alike.
    const html = render('![x](Images/A.png){:width="1016" height="723" secondary}');
    assert.match(html, /^<div class="fig-wrap" data-kind="picture" data-tall data-scale="0.75">/);
    const sizes = [...html.matchAll(/<img [^>]*width="(\d+)" height="(\d+)"/g)].map((m) => `${m[1]}x${m[2]}`);
    assert.deepEqual(sizes, ["552x393", "552x393"]);
    assert.doesNotMatch(html, /secondary/);
    // Narrower than the column: 3/4 of its own size.
    assert.match(render('![x](Images/B.png){:width="400" height="200" secondary}'), /width="300" height="150"/);
    // Not a figure: the word goes, the size stays.
    const inText = render('See ![x](Images/B.png){:width="400" height="200" secondary} here.');
    assert.match(inText, /width="400" height="200"/);
    assert.doesNotMatch(inText, /secondary|data-scale/);
    assert.doesNotMatch(render('![x](Images/B.png){:width="400" height="200"}'), /data-scale/);
  });

  test("a diagram is inlined, tall or short by its own size in pt", () => {
    const tall = render("![d](Images/D.svg)");
    assert.match(tall, /^<div class="fig-wrap" data-kind="diagram" data-tall>/);
    assert.match(tall, /<div class="fig-container" data-svg-src="IDE\/Images\/D\.svg" role="img" aria-label="d"><svg /);
    assert.doesNotMatch(tall, /<img/);
    assert.doesNotMatch(render("![s](Images/S.svg)"), /data-tall/);
  });

  test("a diagram that links is a group, not an image, its links in href and its titles gone", () => {
    const html = render("![l](Images/L.svg)");
    assert.match(
      html,
      /<div class="fig-container" data-svg-src="IDE\/Images\/L\.svg" role="group" aria-label="l"><!-- Generated by graphviz -->\n<svg /,
    );
    assert.match(html, /<a href="Other#x"/);
    assert.doesNotMatch(html, /xlink:href|<title>/);
  });
});

describe("inlineDiagram", async () => {
  const gv = await Graphviz.load();
  // What the build inlines: Graphviz's SVG as dot.mjs writes it.
  const dot = (src) => stripXmlPrologue(gv.dot(src), "test");
  const linkDiagram = (svg) => {
    const out = inlineDiagram(svg);
    assert.equal(out.linked, true);
    return out.svg;
  };
  const shapes = (svg) => [...svg.matchAll(/\s(?:d|points)="[^"]*"/g)].map((m) => m[0]).sort();
  const labels = (svg) => [...svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  const balanced = (svg) => (svg.match(/<g[\s>]/g) ?? []).length === (svg.match(/<\/g>/g) ?? []).length;

  test("each cluster comes just before its first node, nodes in the order declared", () => {
    const svg = dot(`digraph {
      outputorder=nodesfirst
      subgraph cluster_a { label="A" URL="A" a1 [URL="A#1"] a2 [URL="A#2"] }
      subgraph cluster_b { label="B" URL="B" b1 [URL="B#1"] }
      c1 [URL="C#1"]
    }`);
    // Graphviz emits every cluster first.
    assert.deepEqual(labels(svg), ["A", "B", "a1", "a2", "b1", "c1"]);
    const out = linkDiagram(svg);
    assert.deepEqual(labels(out), ["A", "a1", "a2", "B", "b1", "c1"]);
    assert.deepEqual(shapes(out), shapes(svg));
    assert.ok(balanced(out));
    assert.doesNotMatch(out, /xlink:href|<title>/);
    assert.equal((out.match(/<a href="/g) ?? []).length, 6);
  });

  test("an outer cluster comes before an inner one, and one with no node stays first", () => {
    const svg = dot(`digraph {
      outputorder=nodesfirst
      subgraph cluster_e { label="E" e [style=invis label=""] }
      subgraph cluster_o { label="O" subgraph cluster_i { label="I" i1 [URL="I#1"] } o1 [URL="O#1"] }
    }`);
    const out = linkDiagram(svg);
    // i1 is the first node of both O and I.
    assert.deepEqual(labels(out), ["E", "O", "I", "i1", "o1"]);
    assert.deepEqual(shapes(out), shapes(svg));
    assert.ok(balanced(out));
  });

  test("a diagram that does not link loses only Graphviz's titles; an SVG of other origin keeps its own", () => {
    const svg = dot(`digraph { subgraph cluster_a { label="A" a1 } a1 -> b1 }`);
    const out = inlineDiagram(svg);
    assert.equal(out.linked, false);
    assert.match(svg, /<title>cluster_a<\/title>/);
    assert.equal(out.svg, svg.replace(/<title>[^<]*<\/title>\r?\n?/g, ""));
    assert.doesNotMatch(out.svg, /<title>/);
    const own = '<svg viewBox="0 0 9 1"><title>Build task timeline</title></svg>';
    assert.deepEqual(inlineDiagram(own), { svg: own, linked: false });
  });
});

// A page adapted from a source other than VBA-Docs names it in `attribution:`, a key of
// _config.yml's attributions: (builder/themes/docs/template.mjs, attributionOf).
describe("a page's attribution", () => {
  const config = {
    baseurl: "",
    attributions: {
      skia: {
        source: "Skia",
        source_url: "https://github.com/google/skia",
        license: "BSD-3-Clause",
        license_url: "/tB/Packages/Contributed/tbSkiaPackage/Skia-License",
      },
      cairo: {
        source: "the cairo API reference",
        source_url: "https://www.cairographics.org/manual/",
        notice: "Original Code by the University of Southern California",
        license: "MPL 1.1",
        license_url: "https://www.mozilla.org/en-US/MPL/1.1/",
      },
    },
  };
  const page = (fm) => ({ frontmatter: fm, url: "/tB/Packages/Contributed/tbSkiaPackage/SkPaint", srcRel: "x.md" });

  test("a page without the key has none", () => {
    assert.equal(attributionOf(page({}), config), null);
  });

  test("a licence on the site is linked as a page of the site, a source elsewhere as written", () => {
    const a = attributionOf(page({ attribution: "skia" }), config);
    assert.equal(a.source, "Skia");
    assert.equal(a.sourceUrl, "https://github.com/google/skia");
    assert.equal(a.license, "BSD-3-Clause");
    assert.ok(!a.licenseUrl.startsWith("http"), `a page of the site: ${a.licenseUrl}`);
    assert.match(a.licenseUrl, /tbSkiaPackage\/Skia-License/);
  });

  test("without a notice, the source has none", () => {
    assert.equal(attributionOf(page({ attribution: "skia" }), config).notice, null);
  });

  test("a notice of the entry is kept as written", () => {
    const a = attributionOf(page({ attribution: "cairo" }), config);
    assert.equal(a.notice, "Original Code by the University of Southern California");
    assert.equal(a.licenseUrl, "https://www.mozilla.org/en-US/MPL/1.1/");
  });

  test("a name the table lacks, or an entry without a field, stops the build", () => {
    assert.throws(() => attributionOf(page({ attribution: "nosuch" }), config), /nosuch/);
    const partial = { attributions: { skia: { source: "Skia" } } };
    assert.throws(() => attributionOf(page({ attribution: "skia" }), partial), /license_url/);
    const emptyNotice = { attributions: { cairo: { ...config.attributions.cairo, notice: "" } } };
    assert.throws(() => attributionOf(page({ attribution: "cairo" }), emptyNotice), /notice/);
  });

  // An entry of footer items, named by a frontmatter flag (attribution_flags:), as
  // VBA-Docs' is by `vba_attribution: true`.
  const flagged = {
    ...config,
    attribution_flags: { vba_attribution: "vba-docs" },
    attributions: {
      ...config.attributions,
      "vba-docs": {
        footer: [
          { label: "License", text: "CC-BY-4.0", url: "https://example.org/LICENSE" },
          { label: "Licence page", text: "here", url: "/tB/Licence" },
        ],
      },
    },
  };

  test("a flag names its entry, before the page's own attribution", () => {
    const all = attributionsOf(page({ vba_attribution: true, attribution: "skia" }), flagged);
    assert.equal(all.length, 2);
    assert.deepEqual(all[0].footer[0], { label: "License", text: "CC-BY-4.0", url: "https://example.org/LICENSE" });
    assert.ok(!all[0].footer[1].url.startsWith("http"), `a page of the site: ${all[0].footer[1].url}`);
    assert.match(all[0].footer[1].url, /tB\/Licence$/);
    assert.equal(all[1].source, "Skia");
    assert.deepEqual(attributionsOf(page({ vba_attribution: false }), flagged), []);
  });

  test("a footer that is no list of label, text and url stops the build", () => {
    const bad = { ...flagged, attributions: { "vba-docs": { footer: [{ label: "License", text: "MIT" }] } } };
    assert.throws(() => attributionsOf(page({ vba_attribution: true }), bad), /vba_attribution: true names "vba-docs"/);
    const none = { ...flagged, attributions: {} };
    assert.throws(() => attributionsOf(page({ vba_attribution: true }), none), /vba-docs/);
  });
});
