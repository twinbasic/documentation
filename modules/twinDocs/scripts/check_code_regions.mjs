#!/usr/bin/env node
// Gate: no rewrite of page source or rendered HTML may alter a code region.
//
//     node scripts/check_code_regions.mjs              # the gate
//     node scripts/check_code_regions.mjs --verbose    # per-finding detail
//     node scripts/check_code_regions.mjs --self-test  # prove it still detects
//
// Exit: 0 clean, 1 a code region changed or a probe failed, 2 the gate itself
// could not run (a refused command line, or a crash).
//
// WHY THIS EXISTS
//
// builder/render.mjs applies several kramdown-parity rewrites to raw markdown
// source, before markdown-it has parsed anything. A rewrite at that layer has
// no idea what is code, and this site's subject matter IS code. The failures
// of that shape are:
//
//   * a Liquid `{% raw %}` strip removes the tag inside fenced blocks, so no
//     page can show the tag it exists to handle.
//   * an admonition body strip eats the indentation of code inside an
//     admonition, leaving If/ElseIf/Else bodies flush left.
//   * a media-URL space encoder turns `Items[1](a, b)` into `Items[1](a,%20b)`.
//   * a list-item setext rewrite DELETES the closing `---` of a YAML sample
//     and promotes the line above it to a heading.
//
// Nothing else catches them. The link check, integrity check, publish
// allowlist, regex-safety gate and axe scan all pass on a tree with corrupted
// code samples in it, because the corruption is inside <code> and no gate
// inspects that.
//
// HOW IT WORKS
//
// For every markdown file: tokenise the source, apply the real rewrite chain,
// tokenise the result, and compare the literal regions -- `fence`, `code_block`
// and `code_inline` token contents, in order. Any difference is a finding. No
// browser, no built tree.
//
// KNOWN GAP 1, stated rather than hidden: an indented (4-space) code block is
// compared as a `code_block` token, so corruption of one IS caught here -- but
// the chain's mask in render.mjs does not protect indented blocks, and never
// has. So a future rewrite that damages an indented block will be reported by
// this gate and will need fixing at the rewrite.
//
// KNOWN GAP 2: code inside a RAW HTML BLOCK is invisible here. markdown-it
// emits such a block as a single `html_block` token, which is none of the three
// types compared below, so a `<code>` written inside raw HTML is not a code
// region as far as this gate is concerned. That matters because
// `blockHtmlRecursionPlugin` does rewrite html_block content: for
// `markdown=span` it runs a smart-quote pass over the element's body with no
// code awareness, so `<summary markdown=span>a `x "q"` b</summary>` comes out
// with the quotes inside the backticks curled.
//
// Measured rather than assumed: the corpus has 32 `markdown=span` usages, all
// on <summary> elements in FAQs.md and IDE/Menu/Window.md, and not one body
// contains a backtick -- and markdown-it does not build a code span inside that
// context anyway, so there is no code region there to damage today. If a page
// ever does put code inside raw HTML, this gate will not speak up.
//
// THE REWRITES OVER RENDERED HTML
//
// builder/render.mjs's applyPostRenderRewrites and builder/themes/docs/template.mjs's
// injectAnchorHeadings rewrite a page's whole rendered HTML. Code the renderer
// produced cannot match them, since its `<` is escaped, but a `<pre>` or
// `<code>` written as raw HTML reaches them as written. Each goes through
// replaceOutsideCode, and a probe per rewrite holds it to that.
//
// THE MODULES
//
// It is also the gate on lib/markdown.mjs and lib/frontmatter.mjs, which the
// tools ask what in a page is code and where its frontmatter ends. Their
// probes ride along too, and the sweep checks on every page that
// blockRegions, which parses blocks only, finds exactly the fences, code
// blocks and HTML blocks of the full parse the comparison already makes. One
// probe holds builder/counts.mjs's count validator, which asks the same module
// what is code, another builder/discover.mjs's warning about a frontmatter
// value that ends in `#`, and a set holds scripts/convert_em_dash_separators.mjs,
// which rewrites page source outside the build and asks it too.

import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";

import MarkdownIt from "markdown-it";
import deflist from "markdown-it-deflist";
import { checkPlaceholders, formatSize, packedDownloads, validateCountNames } from "../builder/counts.mjs";
import { discover } from "../builder/discover.mjs";
import { readSiteConfig } from "../builder/plugins.mjs";
import {
  applyPostRenderRewrites,
  applyPreRenderRewrites,
  createMarkdownIt,
  markdownSettings,
} from "../builder/render.mjs";
import { isHiddenFence, markdownCopy } from "../builder/markdown-copy.mjs";
import { injectAnchorHeadings } from "../builder/themes/docs/template.mjs";
import { parseCli, printHelpAndExit, withUsageError } from "../lib/cli.mjs";
import { parseFrontmatter, unquotedHashValues } from "../lib/frontmatter.mjs";
import { blockRegions, mapLines, maskCode, splitCodeSpans, splitOnMarker } from "../lib/markdown.mjs";
import { markdownFiles } from "../lib/markdown-files.mjs";
import { DOCS_DIR, engineRel } from "../lib/repo-paths.mjs";
import { convertText } from "./convert_em_dash_separators.mjs";

// A bare CommonMark parser: this gate asks what the *source* says is code, so
// it must not inherit the site's plugin stack (which rewrites content itself).
const md = new MarkdownIt({ html: true });

// The site's own markup: the words that leave a fence out of a page. The probes
// have words of their own, so that they are the same for every site.
const settings = markdownSettings(await readSiteConfig(DOCS_DIR));
const PROBE_SETTINGS = markdownSettings({ markdown: { hidden_fences: ["hidden", "probe"] } });

// The literal regions of a source, in document order, as type-tagged strings.
// With `shown`, a fence marked with one of the site's hidden_fences words is left out, as the
// page and its markdown copy leave it out (isHiddenFence).
function codeRegions(src, { shown = false, hiddenFences = settings.hiddenFences } = {}) {
  const out = [];
  const walk = (tokens) => {
    for (const t of tokens) {
      if (shown && t.type === "fence" && isHiddenFence(t.info, hiddenFences)) continue;
      if (t.type === "fence" || t.type === "code_block" || t.type === "code_inline") {
        out.push(`${t.type}:${t.content}`);
      }
      if (t.children) walk(t.children);
    }
  };
  walk(md.parse(src, {}));
  return out;
}

// The block regions of a full parse, in the form regionsOf gives blockRegions'.
const REGION_TYPES = new Set(["fence", "code_block", "html_block"]);
function parsedRegions(src) {
  return md
    .parse(src, {})
    .filter((t) => REGION_TYPES.has(t.type))
    .map((t) => `${t.type} ${t.map[0]}-${t.map[1]}`);
}

// The real chain, imported from render.mjs rather than reconstructed here.
// That is what makes this gate mean something: unmasking any one of the
// rewrites changes what this function does, and the comparison below sees it.
// It masks with the site's parser, as renderPage does; only its block rules
// run, so the options that matter to rendering are left empty.
const siteMd = createMarkdownIt({ highlighter: null, linkTables: null, baseurl: "", staticFiles: new Set() });
const applyRewrites = (src) => applyPreRenderRewrites(src, siteMd);

function compare(src) {
  return compareRegions(codeRegions(src), codeRegions(applyRewrites(src)));
}

function compareRegions(before, after) {
  const findings = [];
  const n = Math.max(before.length, after.length);
  for (let i = 0; i < n; i++) {
    if (before[i] !== after[i]) findings.push({ i, before: before[i], after: after[i] });
  }
  return findings;
}

// Probes ride along inside the normal run rather than behind a flag nobody
// remembers: a green line saying "no rewrite touches code" is otherwise
// indistinguishable from a gate that has stopped detecting. Each is a
// corruption a real rewrite can cause.
// biome-ignore format: a table, one entry per line
const PROBES = [
  ["admonition strips code indent",
    "> [!NOTE]\n> text\n>\n> ```tb\n> If x Then\n>     y\n> End If\n> ```\n"],
  ["admonition swallows blank line",
    "> [!NOTE]\n> text\n>\n> ```tb\n> a\n>\n> b\n> ```\n"],
  ["media-url spaces inside a fence",
    "```tb\nv = Matrix[0](a, b)\n```\n"],
  ["triple asterisk inside a fence",
    "```tb\n' *** banner ***\n```\n"],
  ["list setext deletes a yaml ---",
    "```yaml\nredirect_from:\n- /tB/Core/Dim\n---\n```\n"],
  ["liquid raw tag inside a fence",
    "```liquid\n{% raw %}\nHello {{ name }}\n{% endraw %}\n```\n"],
  ["code span with a doubled backtick run",
    "prose ``a *** b`` prose\n"],
];

// The mirror of the probes above, and the region comparison structurally
// cannot make it: a rewrite that misreads what is code can also fail to fire
// on real prose, and the regions still come back identical because the text
// was merely stashed and restored. Example: a [Description(...)] sample whose
// argument is a Markdown string containing "```basic" and "```" as twinBASIC
// string literals, which the fence stasher closes the surrounding ```tb fence
// on. Every pairing after it is off by one, so for the rest of the page prose
// and code are the wrong way round and admonitions render as the literal text
// "[!NOTE]".
//
// Each probe is a source that MUST produce an admonition.
//
// The first one needs a fence on BOTH sides of the admonition, and that is not
// decoration. A mis-paired opener swallows text only as far as the next ```,
// so with nothing after it the run simply ends and the admonition survives --
// the first draft of this probe had no trailing fence and passed happily
// against the very stasher it was written to catch. The page it is modelled on
// has 22 fences; the damage is always to the prose BETWEEN two of them.
// biome-ignore format: a table, one entry per line
const ADMONITION_PROBES = [
  ["admonition between a fence whose body contains a fence marker, and the next fence",
    'prose\n\n```tb\nx = "```basic" & vbCrLf & _\n    "```"\n```\n\n' +
    "> [!NOTE]\n> body\n\n```tb\nDim y As Long\n```\n"],
  ["admonition between two ordinary fences",
    "```tb\nDim x As Long\n```\n\n> [!NOTE]\n> body\n\n```tb\nDim y As Long\n```\n"],
  ["admonition after a fence closed by a longer run",
    "prose\n\n````tb\n```\n````\n\n> [!WARNING]\n> body\n\n```tb\nDim y\n```\n"],
  ["admonition before any fence",
    "> [!IMPORTANT]\n> body\n\n```tb\nDim x\n```\n"],
  // A tilde fence holding an ODD number of standalone ``` lines. stashCodeFences
  // recognised backtick fences only, so the tilde opener was invisible, the ```
  // inside it was read as an opener, and the pairing ran past the sample and
  // swallowed the admonition -- the Attributes.md failure, reached by a
  // construct CommonMark allows. docs/ has no tilde fence today, so the corpus
  // sweep would never have found it.
  ["admonition after a tilde fence holding a lone fence marker",
    "prose\n\n~~~markdown\nsample\n```\n~~~\n\n> [!NOTE]\n> body\n\n```tb\nDim y\n```\n"],
  // A3-1. A backtick in a backtick fence's info string opens no fence, so the
  // admonition after it is prose. An opener test that took the line for one,
  // as the chain's old mask did, closes it on the last line here and hides the
  // admonition inside.
  ["admonition after a line that a backtick in its info string keeps from opening a fence",
    "```abc`def\n> [!NOTE]\n> body\n\n```tb\nDim y\n```\n"],
];

// Sources the whole chain must return byte for byte. The first holds the chain
// to the site's parser: the definition-list plugin makes a fence after `: `
// that a bare parser reads as a paragraph, and masked with a bare parser, the
// fence's body is rewritten (`a,%20b`). The region comparison cannot see that,
// because it parses bare too and finds no fence there to compare. The second
// holds the admonition rewrite, which runs outside the mask, to the same
// parser: the line scan it had never saw a fence open after `: `, and turned
// the sample inside into a live admonition.
const UNCHANGED_PROBES = [
  ["a fence the definition-list plugin makes", "Term\n: ```tb\n  v = Items[1](a, b)\n  ```\n"],
  [
    "an admonition written inside a fence the definition-list plugin makes",
    "Term\n: ```md\n  > [!NOTE]\n  > body\n  ```\n",
  ],
];

// The rewrites over rendered HTML: a page, and what the rewrite must make of
// it. Each page holds a raw `<pre>` or `<code>` that must come through as
// written, and outside it a match that must still be rewritten. A rewrite
// that throws fails its probe.
// biome-ignore format: a table, one entry per line
const POST_RENDER_PROBES = [
  ["an empty table cell inside a raw <pre>", applyPostRenderRewrites,
    "<pre><table><tr><td></td></tr></table></pre><table><tr><td></td></tr></table>",
    "<pre><table><tr><td></td></tr></table></pre><table><tr><td>\u{a0}</td></tr></table>"],
  ["a void tag inside a raw <pre> and <code>", applyPostRenderRewrites,
    "<pre>a<br>b</pre><p><code>c<br>d</code> e<br>f</p>",
    "<pre>a<br>b</pre><p><code>c<br>d</code> e<br />f</p>"],
  ["a void tag inside a raw <PRE>", applyPostRenderRewrites,
    "<PRE>a<BR>b</PRE><p>c<BR>d</p>",
    "<PRE>a<BR>b</PRE><p>c<br />d</p>"],
  ["a heading inside a raw <pre>", (html) => injectAnchorHeadings(html),
    "<pre><h2>a</h2></pre><h2>b</h2>",
    "<pre><h2>a</h2></pre><h2> b </h2>"],
];

// A page's markdown copy (builder/markdown-copy.mjs) rewrites its source outside code: it
// strips HTML comments, expands placeholders and resolves links. The sweep below holds every
// page's copy to the source's code regions, with a resolver that rewrites every link it is
// asked about, so a link the scan wrongly finds inside code shows as an altered region. These
// probes hold both directions on shapes no page has: the copy, with that resolver, of a source
// whose code is left alone and whose prose beside it is rewritten.
const copyResolver = (value) => `/resolved/${value}`;
const copyMdOf = (markup) =>
  createMarkdownIt({
    highlighter: null,
    linkTables: null,
    baseurl: "",
    staticFiles: new Set(),
    counts: { pages: 7 },
    ...markup,
  });
const copyMd = copyMdOf(settings);
const probeCopyMd = copyMdOf(PROBE_SETTINGS);
const copyOf = (src, frontmatter, md) => markdownCopy({ rawContent: src, frontmatter }, md, { href: copyResolver });
// biome-ignore format: a table, one entry per line
const COPY_PROBES = [
  ["a comment and a link inside a fence, and beside it",
    "# T\n\n```tb\n<!-- kept -->\n[a](b)\n```\n\n<!-- gone -->\n\n[c](d)\n",
    "# T\n\n```tb\n<!-- kept -->\n[a](b)\n```\n\n[c](/resolved/d)\n"],
  ["a comment and a link inside an indented code block, and beside it",
    "# T\n\nx\n\n    <!-- kept --> [a](b)\n\ny <!-- gone --> [c](d)\n",
    "# T\n\nx\n\n    <!-- kept --> [a](b)\n\ny [c](/resolved/d)\n"],
  ["a comment, a link and a definition inside code spans",
    "# T\n\n`<!-- kept -->` and `[a](b)` and [c](d)\n\n`[e]: f`\n\n[g]: h\n",
    "# T\n\n`<!-- kept -->` and `[a](b)` and [c](/resolved/d)\n\n`[e]: f`\n\n[g]: /resolved/h\n"],
  ["a footnote's text is no link destination; a definition's is",
    "# T\n\nx[^1]\n\n[^1]: Dim is a note\n\n[g]: h\n",
    "# T\n\nx[^1]\n\n[^1]: Dim is a note\n\n[g]: /resolved/h\n"],
  ["a link whose destination holds a code span is left as written",
    "# T\n\n[a](`b`) and [c](d)\n",
    "# T\n\n[a](`b`) and [c](/resolved/d)\n"],
  ["a comment in a fence inside an alert, and a comment line beside it",
    "# T\n\n<!-- test: x -->\n> [!NOTE]\n> ```tb\n> <!-- kept -->\n> ```\n",
    "# T\n\n> [!NOTE]\n> ```tb\n> <!-- kept -->\n> ```\n"],
  ["a placeholder in a code span stays, one beside it is expanded; the page gets its title",
    "Some `{{tbdocs:pages}}` text, {{tbdocs:pages}} pages.\n",
    "# T\n\nSome `{{tbdocs:pages}}` text, 7 pages.\n"],
  ["a hidden fence and a probe go, with a blank line each; the sample beside them stays",
    "# T\n\n```tb hidden concat_group=g\nDim a\n```\n\n```tb check_build concat_group=g\na = 1\n```\n\n```tb probe id=p\nx\n```\n\nEnd\n",
    "# T\n\n```tb check_build concat_group=g\na = 1\n```\n\nEnd\n"],
  ["a hidden fence inside an alert goes; a fence whose key holds the word stays",
    "# T\n\n> [!NOTE]\n> x\n>\n> ```tb hidden\n> Dim a\n> ```\n>\n> y\n\n```tb id=hidden\nz\n```\n",
    "# T\n\n> [!NOTE]\n> x\n>\n> y\n\n```tb id=hidden\nz\n```\n"],
];

// The dash normaliser: a source, what the tool must make of it, and how many
// separator, em-dash and en-dash replacements it counts. Its own line scan
// closed no fence, because the closing test ended in `$` and every line still
// carried its ending, so after a page's first fence it converted nothing; the
// first probe is that shape. The scan also never saw a fence indented four
// spaces or more, or behind `> ` or `: `, an indented code block or an HTML
// block, and the typographer converts none of them.
// biome-ignore format: a table, one entry per line
const DASH_PROBES = [
  ["a fence after an earlier fence, with CRLF and lone CR endings",
    "```tb\r\na \u{2014} b\r\n```\r\n\r\nc \u{2014} d\re \u{2013} f\r\n",
    "```tb\r\na \u{2014} b\r\n```\r\n\r\nc --- d\re -- f\r\n", "0/1/1"],
  ["a doubled-backtick code span holding a single backtick",
    "x ``a \u{2014} `b` c`` y \u{2013} z\n", "x ``a \u{2014} `b` c`` y -- z\n", "0/0/1"],
  ["a fence in a nested list item, five spaces in",
    "1. a\n\n   - b\n\n     ```tb\n     x \u{2014} y\n     ```\n",
    "1. a\n\n   - b\n\n     ```tb\n     x \u{2014} y\n     ```\n", "0/0/0"],
  ["a fence inside an admonition",
    "> [!NOTE]\n> ```tb\n> a \u{2014} b\n> ```\n> c \u{2014} d\n",
    "> [!NOTE]\n> ```tb\n> a \u{2014} b\n> ```\n> c --- d\n", "0/1/0"],
  ["an indented code block and an HTML block",
    "text\n\n    a \u{2014} b\n\n<div>\nc \u{2014} d\n</div>\n",
    "text\n\n    a \u{2014} b\n\n<div>\nc \u{2014} d\n</div>\n", "0/0/0"],
  ["a fence the definition-list plugin makes",
    "Term\n: ```tb\n  a \u{2014} b\n  ```\n", "Term\n: ```tb\n  a \u{2014} b\n  ```\n", "0/0/0"],
  ["a See Also separator, then an em-dash in prose",
    "- [X](X) \u{2014} one \u{2014} two\n", "- [X](X) -- one --- two\n", "1/1/0"],
];

// The regions blockRegions reports, in a form assert can compare at a glance.
const regionsOf = (src, options) => blockRegions(src, options).map((r) => `${r.type} ${r.start}-${r.end}`);

// A line's code-span segments, code in braces, segments joined by "|".
const spansOf = (line) =>
  splitCodeSpans(line)
    .map((s) => (s.code ? `{${s.text}}` : s.text))
    .join("|");

// One per shape the scanner has to get right: an empty line, none, runs of one,
// two and four, an unmatched run, runs of another length inside a span, spans
// side by side and at either end of the line, and three lengths on one line.
const CODE_SPAN_CASES = [
  ["", ""],
  ["no backticks here", "no backticks here"],
  ["a `b` c", "a |{`b`}| c"],
  ["``a ` b``", "{``a ` b``}"],
  ["x ````y```` z", "x |{````y````}| z"],
  ["a ` b", "a ` b"],
  ["`a``b`", "{`a``b`}"],
  ["``a`b``", "{``a`b``}"],
  ["`a` `b`", "{`a`}| |{`b`}"],
  ["`a`x`b`", "{`a`}|x|{`b`}"],
  ["`x` at the start", "{`x`}| at the start"],
  ["at the end `x`", "at the end |{`x`}"],
  ["``", "``"],
  ["` `", "{` `}"],
  ["``a`", "``a`"],
  ["`a` ``b`` ```c```", "{`a`}| |{``b``}| |{```c```}"],
];

// Each probe throws an assert.AssertionError when the module answers wrongly.
const MODULE_PROBES = [
  // A3-1. CommonMark refuses a backtick in a backtick fence's info string, so
  // this opens no fence and the admonition is prose. maskCodeRegions masked it
  // as a fence while stashCodeFences did not, so one rewrite saw code where
  // the next saw prose.
  [
    "a backtick in a backtick fence's info string opens no fence",
    () => {
      const src = "```abc`def\n> [!NOTE]\n> body\n";
      assert.deepEqual(regionsOf(src), []);
      assert.equal(maskCode(src).masked, src);
      assert.deepEqual(regionsOf("~~~abc`def\nx\n~~~\n"), ["fence 0-3"]);
    },
  ],
  [
    "a fence inside a blockquote is masked whole, markers and all",
    () => {
      const src = "> text\n> ```tb\n> *** x ***\n> ```\n";
      assert.deepEqual(regionsOf(src), ["fence 1-4"]);
      const { masked, restore } = maskCode(src);
      assert.equal(masked, "> text\n`\u0000CM0\u0000`\n");
      assert.equal(restore(masked), src);
    },
  ],
  [
    "a fence inside a list item, and inside a blockquote inside one",
    () => {
      assert.deepEqual(regionsOf("- item\n\n  ```tb\n  x\n  ```\n"), ["fence 2-5"]);
      assert.deepEqual(regionsOf("- item\n\n  > ```tb\n  > x\n  > ```\n"), ["fence 2-5"]);
    },
  ],
  [
    "an indented code block is masked only when asked",
    () => {
      const src = "text\n\n    *** x ***\n";
      assert.deepEqual(regionsOf(src), ["code_block 2-3"]);
      assert.equal(maskCode(src).masked, src);
      assert.equal(maskCode(src, { indented: true }).masked, "text\n\n`\u0000CM0\u0000`\n");
    },
  ],
  [
    "the parser a caller passes decides what is a block",
    () => {
      // Only a parser with the site's definition-list plugin sees a fence after
      // `: `. A bare one reads the closing marker as an opener instead.
      const src = "Term\n: ```tb\n  x\n  ```\n";
      assert.deepEqual(regionsOf(src), ["fence 3-4"]);
      assert.deepEqual(regionsOf(src, { md: new MarkdownIt({ html: true }).use(deflist) }), ["fence 1-4"]);
    },
  ],
  [
    "code spans: sixteen shapes",
    () => {
      for (const [line, want] of CODE_SPAN_CASES) assert.equal(spansOf(line), want, JSON.stringify(line));
    },
  ],
  [
    "CRLF and lone CR line endings come back as they went in",
    () => {
      const src = "a\r\n\r\n```tb\r\n*** x ***\r\n```\r\nb `c` d\r\n";
      assert.deepEqual(regionsOf(src), ["fence 2-5"]);
      const { masked, restore } = maskCode(src);
      assert.equal(masked, "a\r\n\r\n`\u0000CM0\u0000`\r\nb `\u0000CM1\u0000` d\r\n");
      assert.equal(restore(masked), src);
      assert.equal(
        mapLines("a\r\nb\nc\rd", (s) => s.toUpperCase()),
        "A\r\nB\nC\rD",
      );
      assert.deepEqual(regionsOf("x\r```tb\ry\r```\rz"), ["fence 1-4"]);
    },
  ],
  [
    "a fenced --- does not start a section",
    () => {
      const src = "top\n---\n```yaml\nk: v\n---\n```\ntail\n";
      assert.deepEqual(
        splitOnMarker(src, (line) => line === "---"),
        [
          { marker: null, start: 0, lines: ["top"] },
          { marker: "---", start: 1, lines: ["```yaml", "k: v", "---", "```", "tail"] },
        ],
      );
    },
  ],
  [
    "frontmatter that markdown-it would read as a heading",
    () => {
      const src = "---\ntitle: X\npermalink: /y\n---\n\n# Heading\n";
      assert.deepEqual(parseFrontmatter(src), { data: { title: "X", permalink: "/y" }, content: "\n# Heading\n" });
    },
  ],
  [
    "frontmatter behind a BOM, and content with CRLF endings",
    () => {
      assert.deepEqual(parseFrontmatter("\u{FEFF}---\ntitle: X\n---\nbody\n"), {
        data: { title: "X" },
        content: "body\n",
      });
      assert.deepEqual(parseFrontmatter("---\r\ntitle: X\r\n---\r\nbody\r\n"), {
        data: { title: "X" },
        content: "body\r\n",
      });
      assert.deepEqual(parseFrontmatter("---\n# only a comment\n---\n"), { data: {}, content: "" });
    },
  ],
  [
    "what is not frontmatter, and what is broken frontmatter",
    () => {
      assert.equal(parseFrontmatter("----\nx: 1\n----\n"), null);
      assert.equal(parseFrontmatter("text\n---\nx: 1\n---\n"), null);
      assert.throws(() => parseFrontmatter("---\nx: 1\n"), /never closed/);
      assert.throws(() => parseFrontmatter("---\n- a list\n---\n"), /not a mapping/);
      assert.throws(() => parseFrontmatter("---\nok: 1\nbad: [\n---\n"), /\(4:1\)/);
    },
  ],
  [
    "an unquoted value that ends in # is reported, a quoted one is not",
    () => {
      assert.equal(parseFrontmatter("---\ntitle: Input #\n---\n").data.title, "Input");
      const src = [
        "\u{FEFF}---",
        "title: Input #",
        "parent: Statements",
        'quoted: "Write #"',
        "lang: C#  ",
        "comment: x # a note",
        "# title: y #",
        "list:",
        "  - Line Input #",
        "  - 'kept #'",
        "  - key: v #",
        '  - key: "v #"',
        "text: |",
        "  a line #",
        "",
        "  - key: v #",
        "after: z #",
        'tail: "quoted" #',
        "---",
        "body: b #",
      ].join("\r\n");
      assert.deepEqual(
        unquotedHashValues(src).map((f) => f.line),
        [2, 5, 9, 11, 17],
      );
      assert.equal(unquotedHashValues(src)[0].text, "title: Input #");
      assert.deepEqual(unquotedHashValues("body: b #\n"), []);
      assert.throws(() => unquotedHashValues("---\nx: 1 #\n"), /never closed/);
    },
  ],
];

// The count validator asks the same module what is code, with the site's
// parser, and must name the line of the file. One page through the real
// discover and validateCountNames: CRLF frontmatter, count names in a fence, a
// code span and a definition-list fence, none of them references, then an
// unknown name in prose on line 16. Counted in the masked content after the
// frontmatter, where each fence is one line, it was reported at line 9.
// biome-ignore format: a table, one entry per line
const COUNT_PAGE = [
  "---", "title: T", "---", "",
  "```tb", "{{tbdocs:a}}", "```", "",
  "x `{{tbdocs:b}}` y", "",
  "T", ": ```", "  {{tbdocs:c}}", "  ```", "",
  "prose {{tbdocs:d}}", "",
].join("\r\n");

async function countProbe() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "check-code-regions-"));
  try {
    await fs.writeFile(path.join(dir, "x.md"), COUNT_PAGE);
    const { pages } = await discover(dir);
    const problems = validateCountNames(pages, { pages: 1 }, siteMd);
    assert.deepEqual(
      problems.map((p) => p.split("\n").slice(0, 2).join(" ")),
      ["x.md:16   unknown count name {{tbdocs:d}}"],
    );
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

// discover warns about a frontmatter value left unquoted that ends in `#`,
// naming the page and the line, and reads the page as YAML does: the `#` after
// a space is a comment. A quoted value, and a `#` in the content, say nothing.
async function hashProbe() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "check-code-regions-"));
  const warn = console.warn;
  const warned = [];
  console.warn = (message) => warned.push(message);
  try {
    await fs.writeFile(path.join(dir, "x.md"), '---\r\ntitle: Input #\r\nparent: "Write #"\r\n---\r\nbody #\r\n');
    const { pages } = await discover(dir);
    assert.equal(pages[0].frontmatter.title, "Input");
    assert.deepEqual(
      warned.map((message) => message.split(": an unquoted")[0]),
      ["discover: x.md:2"],
    );
  } finally {
    console.warn = warn;
    await fs.rm(dir, { recursive: true, force: true });
  }
}

// The download placeholders ({{tbdocs:size:<path>}}, and a plug-in's text, {{tbdocs:rows}} here) are expanded
// in the page's source between the code mask and its restore: one in a fence, a code span and a
// definition-list fence stays as written, one in a raw HTML block and one on a table line is
// expanded, each page with its own text, whose links are relative to it. The validator refuses a path the build does not publish,
// one it cannot size, the help add-in's project, and an argument where there is none, each at
// its line of the file.
function downloadProbe() {
  // What the build makes of the packed files, for two pages that hold the text.
  const packedFile = { rel: "tB/Packages/Contributed/Fmt/Fmt-tests.twinproj", bytes: new Uint8Array(2048) };
  const made = packedDownloads({
    sizes: { "a/x.bin": 43 * 1024 + 5, "a/y.bin": 1.25 * 1048576 },
    packedArgs: {},
    textRefs: ["/Downloads", "/tB/Packages/Contributed/"].map((permalink) => ({ permalink, name: "rows" })),
    textNames: ["rows"],
    makeText: (name, { link, size }) =>
      `| ${name} | ${link("tB/Packages/Contributed/Fmt/")} | ${link(packedFile.rel)} | ${size(packedFile.bytes.length)} |`,
    packed: [packedFile],
  });
  const md = createMarkdownIt({
    highlighter: null,
    linkTables: null,
    baseurl: "",
    staticFiles: new Set(),
    downloads: made,
  });
  const src = [
    "```tb",
    "{{tbdocs:size:a/x.bin}}",
    "```",
    "",
    "x `{{tbdocs:size:a/x.bin}}` y",
    "",
    "T",
    ": ```",
    "  {{tbdocs:rows}}",
    "  ```",
    "",
    '<p><a href="a/x.bin">x <span>{{tbdocs:size:a/x.bin}}</span></a> {{tbdocs:size:a/y.bin}}</p>',
    "",
    "| P | F | S |",
    "|---|---|---|",
    "{{tbdocs:rows}}",
    "",
  ].join("\n");
  const out = applyPreRenderRewrites(src, md, { permalink: "/Downloads" }).split("\n");
  assert.deepEqual(out.slice(0, 9), src.split("\n").slice(0, 9));
  assert.equal(out[11], '<p><a href="a/x.bin">x <span>43 KB</span></a> 1.3 MB</p>');
  assert.equal(
    out[15],
    "| rows | tB/Packages/Contributed/Fmt/ | tB/Packages/Contributed/Fmt/Fmt-tests.twinproj | 2 KB |",
  );
  assert.equal(
    applyPreRenderRewrites("{{tbdocs:rows}}", md, { permalink: "/tB/Packages/Contributed/" }),
    "| rows | Fmt/ | Fmt/Fmt-tests.twinproj | 2 KB |",
  );

  const downloads = {
    files: new Map([["a/x.bin", 1]]),
    refused: new Map([
      ["tB/add-in.twinproj", "the help add-in's project embeds the offline tree"],
      ["s.css", "rewritten"],
    ]),
    texts: ["rows"],
  };
  const page = (body) => ({ srcRel: "p.md", contentLine: 4, rawContent: body });
  const check = (body) =>
    checkPlaceholders([page(body)], { pages: 1 }, downloads, md).problems.map((p) =>
      p.split("\n").slice(0, 2).join(" "),
    );
  assert.deepEqual(
    check(
      "a\n\n{{tbdocs:size:a/x.bin}} {{tbdocs:size:a/z.bin}}\n{{tbdocs:size}}\n{{tbdocs:pages:x}} {{tbdocs:rows:x}}",
    ),
    [
      "p.md:6   {{tbdocs:size:a/z.bin}}: the build does not publish a/z.bin; a size is known for the static files under docs/, the bundle_extra files and the files the build packs",
      "p.md:7   {{tbdocs:size}}: a size needs the site path of a file: {{tbdocs:size:<site path>}}",
      "p.md:8   {{tbdocs:pages:x}}: a count name takes no argument",
      "p.md:8   {{tbdocs:rows:x}}: takes no argument",
    ],
  );
  assert.match(check("{{tbdocs:size:tB/add-in.twinproj}}")[0], /embeds the offline tree/);
  assert.match(check("{{tbdocs:size:s.css}}")[0], /rewritten/);
  assert.deepEqual(check("`{{tbdocs:size:nope}}`\n\n```\n{{tbdocs:size:nope}}\n```"), []);

  // A file the build packs while the pages render has no size yet: its placeholder is accepted,
  // and so is the text, and each page that holds one is named as late. packedDownloads then
  // has the sizes and the texts.
  const withPacked = { ...downloads, packed: new Set(["t/P/P-tests.twinproj", "t/P/tool.zip"]) };
  const checked = checkPlaceholders(
    [
      { srcRel: "early.md", rawContent: "{{tbdocs:size:a/x.bin}} `{{tbdocs:rows}}`" },
      { srcRel: "size.md", rawContent: "{{tbdocs:size:/t/P/tool.zip}} {{tbdocs:size:a/x.bin}}" },
      { srcRel: "rows.md", permalink: "/rows", rawContent: "{{tbdocs:rows}}" },
    ],
    { pages: 1 },
    withPacked,
    md,
  );
  assert.deepEqual(checked.problems, []);
  assert.deepEqual(checked.late, ["size.md", "rows.md"]);
  assert.deepEqual(checked.sizes, { "a/x.bin": 1 });
  assert.deepEqual(checked.packedArgs, { "/t/P/tool.zip": "t/P/tool.zip" });
  assert.deepEqual(checked.textRefs, [{ permalink: "/rows", name: "rows" }]);
  const packed = [
    { rel: "t/P/P-tests.twinproj", bytes: new Uint8Array(2048) },
    { rel: "t/P/tool.zip", bytes: new Uint8Array(3072) },
  ];
  const texts = { textNames: ["rows"], makeText: (_, { link }) => link("t/P/") };
  assert.deepEqual(packedDownloads({ ...checked, ...texts, packed }), {
    sizes: { "a/x.bin": 1, "/t/P/tool.zip": 3072 },
    textNames: ["rows"],
    texts: { "/rows": { rows: "t/P/" } },
  });
  assert.throws(() => packedDownloads({ ...checked, ...texts, packed: [] }), /was to be packed, and was not/);
  // Before the files are packed a parser has the static sizes alone, and refuses the rest.
  const early = createMarkdownIt({
    highlighter: null,
    linkTables: null,
    baseurl: "",
    staticFiles: new Set(),
    downloads: { sizes: checked.sizes, textNames: ["rows"], texts: null },
  });
  assert.equal(applyPreRenderRewrites("{{tbdocs:size:a/x.bin}}", early, { permalink: "/" }), "1 KB");
  assert.throws(
    () => applyPreRenderRewrites("{{tbdocs:rows}}", early, { permalink: "/" }),
    /before the files it is made of were packed/,
  );
  assert.throws(() => applyPreRenderRewrites("{{tbdocs:size:/t/P/tool.zip}}", early, { permalink: "/" }), /waits/);
  assert.deepEqual([1, 1023, 1024, 44000, 1048000, 1048576, 1.25 * 1048576].map(formatSize), [
    "1 KB",
    "1 KB",
    "1 KB",
    "43 KB",
    "1023 KB",
    "1.0 MB",
    "1.3 MB",
  ]);
}

const DISCOVER_PROBES = [
  ["the count validator's references and lines", countProbe],
  ["the download placeholders' expansion and validation", downloadProbe],
  ["discover's warning about an unquoted value that ends in #", hashProbe],
];

const USAGE = `usage: node ${engineRel("scripts/check_code_regions.mjs")} [--verbose] [--self-test] [-h, --help]

Checks that no rewrite of page source or rendered HTML alters a code region, and
runs the probes of the modules that decide what is code.

  --verbose    print the detail of every finding
  --self-test  prove the comparison still detects an altered code region
  -h, --help   print this text and exit

Exit codes:
  0  no code region was altered, and every probe passed (--self-test: the comparison
     detects the altered region)
  1  a code region was altered, a probe failed or the two parses disagree (--self-test:
     the comparison missed the altered region)
  2  the gate could not run: a refused command line, or a crash`;

async function main(argv) {
  const { values } = withUsageError(() =>
    parseCli(argv, {
      options: {
        verbose: { type: "boolean" },
        "self-test": { type: "boolean" },
        help: { type: "boolean", short: "h" },
      },
      stopAt: ["help"],
    }),
  );
  if (values.help) printHelpAndExit(USAGE);
  const verbose = values.verbose;

  if (values.selfTest) {
    // Prove the comparator detects corruption by corrupting a region itself.
    const src = "```tb\nIf x Then\n    y\nEnd If\n```\n";
    const before = codeRegions(src);
    const after = codeRegions(src.replace("    y", "y"));
    const detected = before[0] !== after[0];
    console.log(`${detected ? "ok  " : "FAIL"} comparator detects a de-indented fence body`);
    process.exit(detected ? 0 : 1);
  }

  let failed = 0;

  for (const [name, src] of PROBES) {
    const findings = compare(src);
    if (findings.length) {
      failed++;
      console.log(`FAIL  probe: ${name}`);
      for (const f of findings) {
        console.log(`        before ${JSON.stringify(f.before)}`);
        console.log(`        after  ${JSON.stringify(f.after)}`);
      }
    }
  }
  for (const [name, src] of ADMONITION_PROBES) {
    if (applyRewrites(src).includes("markdown-alert")) continue;
    failed++;
    console.log(`FAIL  probe: ${name}`);
    console.log(`        the admonition was not rewritten -- the chain`);
    console.log(`        mistook the prose around it for code`);
  }
  for (const [name, src] of UNCHANGED_PROBES) {
    const after = applyRewrites(src);
    if (after === src) continue;
    failed++;
    console.log(`FAIL  probe: ${name}`);
    console.log(`        before ${JSON.stringify(src)}`);
    console.log(`        after  ${JSON.stringify(after)}`);
  }
  for (const [name, rewrite, src, want] of POST_RENDER_PROBES) {
    let got;
    try {
      got = rewrite(src);
    } catch (err) {
      got = `threw ${err.message}`;
    }
    if (got === want) continue;
    failed++;
    console.log(`FAIL  probe: ${name}`);
    console.log(`        want ${JSON.stringify(want)}`);
    console.log(`        got  ${JSON.stringify(got)}`);
  }
  for (const [name, src, want] of COPY_PROBES) {
    let got;
    try {
      got = copyOf(src, { title: "T" }, probeCopyMd);
    } catch (err) {
      got = `threw ${err.message}`;
    }
    const shown = codeRegions(src, { shown: true, hiddenFences: PROBE_SETTINGS.hiddenFences });
    if (got === want && compareRegions(shown, codeRegions(got)).length === 0) continue;
    failed++;
    console.log(`FAIL  probe: ${name}`);
    console.log(`        want ${JSON.stringify(want)}`);
    console.log(`        got  ${JSON.stringify(got)}`);
  }
  for (const [name, src, want, counts] of DASH_PROBES) {
    const r = convertText(src, siteMd);
    const got = `${r.sep}/${r.em}/${r.en}`;
    if (r.text === want && got === counts) continue;
    failed++;
    console.log(`FAIL  probe: ${name}`);
    console.log(`        want ${JSON.stringify(want)} (${counts})`);
    console.log(`        got  ${JSON.stringify(r.text)} (${got})`);
  }
  // Anything but a failed assertion is the gate breaking, and goes to exit 2.
  for (const [name, probe] of MODULE_PROBES) {
    try {
      probe();
    } catch (err) {
      if (!(err instanceof assert.AssertionError)) throw err;
      failed++;
      console.log(`FAIL  probe: ${name}`);
      for (const line of err.message.split("\n")) console.log(`        ${line}`);
    }
  }
  for (const [name, probe] of DISCOVER_PROBES) {
    try {
      await probe();
    } catch (err) {
      if (!(err instanceof assert.AssertionError)) throw err;
      failed++;
      console.log(`FAIL  probe: ${name}`);
      for (const line of err.message.split("\n")) console.log(`        ${line}`);
    }
  }

  if (!failed) {
    console.log(`ok    ${PROBES.length} probes: no rewrite alters a code region`);
    console.log(`ok    ${ADMONITION_PROBES.length} probes: a rewrite still fires on prose beside code`);
    console.log(`ok    ${UNCHANGED_PROBES.length} probe(s): the chain leaves alone what the site's parser calls code`);
    console.log(
      `ok    ${POST_RENDER_PROBES.length} probes: the rewrites over rendered HTML leave a raw <pre> or <code> alone`,
    );
    console.log(`ok    ${DASH_PROBES.length} probes: the dash normaliser converts prose and nothing else`);
    console.log(`ok    ${COPY_PROBES.length} probes: a page's markdown copy rewrites prose beside code and no code`);
    console.log(`ok    ${MODULE_PROBES.length} probes: lib/markdown.mjs and lib/frontmatter.mjs`);
    console.log("ok    1 probe: the count validator skips code and names the file's line");
    console.log("ok    1 probe: the download placeholders are expanded outside code and validated");
    console.log("ok    1 probe: discover warns about an unquoted value that ends in #");
  }

  const files = await markdownFiles(DOCS_DIR);
  let touched = 0;
  let fences = 0;
  for (const rel of files) {
    const src = await fs.readFile(path.join(DOCS_DIR, rel), "utf8");
    const parsed = parsedRegions(src);
    const found = regionsOf(src);
    fences += parsed.filter((r) => r.startsWith("fence ")).length;
    if (found.join("\n") !== parsed.join("\n")) {
      failed++;
      console.log(`FAIL  ${rel}: blockRegions finds ${found.length} region(s), the full parse ${parsed.length}`);
      if (verbose) {
        let i = 0;
        while (i < found.length && found[i] === parsed[i]) i++;
        console.log(`        first difference: ${found[i] ?? "none"} against ${parsed[i] ?? "none"}`);
      }
    }
    const findings = compare(src);
    // The page's markdown copy, whose links all go through a resolver that rewrites them.
    const page = parseFrontmatter(src);
    const copyFindings = page
      ? compareRegions(codeRegions(page.content, { shown: true }), codeRegions(copyOf(page.content, page.data, copyMd)))
      : [];
    if (!findings.length && !copyFindings.length) continue;
    touched++;
    failed++;
    for (const [what, found] of [
      ["a pre-render rewrite", findings],
      ["its markdown copy", copyFindings],
    ]) {
      if (!found.length) continue;
      console.log(`FAIL  ${rel}: ${found.length} code region(s) altered by ${what}`);
      if (verbose) {
        for (const f of found.slice(0, 3)) {
          console.log(`        before ${JSON.stringify(f.before?.slice(0, 120))}`);
          console.log(`        after  ${JSON.stringify(f.after?.slice(0, 120))}`);
        }
      }
    }
  }

  console.log(
    `check_code_regions: ${files.length} file(s), ${touched} with altered code regions,` +
      ` ${fences} fence(s) in the full parse` +
      (failed ? "" : " -- clean"),
  );
  process.exit(failed ? 1 : 0);
}

// A crash is the harness failing, not a finding: exit 2, as Extending.md's
// gate conventions require, so it cannot read as an altered code region.
main(process.argv.slice(2)).catch((err) => {
  console.error(err);
  process.exit(2);
});
