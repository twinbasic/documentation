// Build-time counts as named values in prose: `{{tbdocs:pages}}` renders as
// the number of pages this build discovered.
//
// Designed in PLAN-counts.md. The point is not to fix wrong numbers; it is to
// remove a class of decay. A figure derived by hand is correct when written
// and attached to nothing that would notice when it stops being correct. A
// wrong count breaks no link, fails no gate, and reads exactly like a right
// one.
//
// **A name is a derivation over build state, never a constant.** Getting that
// wrong wastes the exercise: a registry holding `{ pages: 908 }` has not
// removed the stale figure, it has moved it from a page a contributor reads
// into a module nobody opens, which is worse. If a number cannot be derived it
// does not get a name -- an assertion that needs a human to check it belongs in
// prose, where a reader can see that it is a claim.
//
// ---------------------------------------------------------------- the layer
//
// Substitution is a core rule over the inline token stream, rewriting `text`
// tokens. That is not an implementation detail; it is what makes the feature
// safe on a corpus whose subject matter is code:
//
//   prose                 text          substituted
//   `inline code`         code_inline   untouched, separate token type
//   ```fence``` / indent  fence,        untouched, block tokens with no
//                         code_block    children -- an inline walk never
//                                       reaches them at all
//   raw HTML block        html_block    untouched, and see findSurvivingPlaceholder
//   <span>text</span>     html_inline   the text between the tags IS a text
//                                       token, so substituted
//   image alt             image         only via the recursive descent below
//
// So no rewrite has to be taught what code is, which is the hazard
// WIP.Build.md's "Never rewrite markdown source without knowing what is code"
// describes.
//
// Two things about `text` tokens are easy to get wrong. They are inline text
// *runs* after inline parsing, not raw markdown -- by the time this rule runs
// the typographer has already turned `--` into an en-dash and curled the
// quotes, so a placeholder syntax containing either would not survive.
// `{{tbdocs:<name>}}` contains neither. And **image alt lives in a nested
// child**, which is why the walk recurses: markdown-it's own `replacements`
// rule does not descend into an image token's children, so a flat walk would
// leave a placeholder literal in the alt attribute. (`kramdownDashesPlugin`
// in render.mjs recurses for the same reason, which is why dashes in alt text
// DO convert.)
//
// ------------------------------------------------------------- the failures
//
// **Never silent, never literal.** A page publishing `{{tbdocs:pgaes}}` to
// readers is the failure this feature exists to prevent, arriving by a new
// route; a placeholder rendering as empty is worse. Both abort the build, and
// it takes two checks rather than one because they fail differently:
//
//   - `validateCountNames` scans the source, with code masked as the
//     pre-render rewrites mask it, and rejects an unknown name. This is the
//     typo case, and it names the file, the line and the nearest match.
//   - `findSurvivingPlaceholder` scans the rendered HTML for a placeholder that
//     survived, outside `<code>` and `<pre>`. Source validation cannot see
//     this case: a placeholder inside a raw HTML block has a perfectly good
//     name, passes the first check, and still renders literally.
//
// A name with no uses is fine and is not reported. Names are cheap; the
// registry is allowed to offer more than the prose currently asks for.
//
// ------------------------------------------------------ the download pages
//
// Two kinds of placeholder are not numbers from `deriveCounts` but text a page
// of downloads needs, and both sit where the inline rule cannot reach: in a raw
// HTML block, and as a line of a markdown table.
//
//   {{tbdocs:size:<site path>}}   the size of a file the online tree
//                                 publishes, as `43 KB` or `1.2 MB`
//   {{tbdocs:<text name>}}        what the plug-in that packs files makes of
//                                 them (packs.texts, plugins.mjs): the twinBASIC
//                                 plug-in's packageTestRows, a table's rows
//
// So `expandDownloadPlaceholders` expands them in the page's source, between
// `maskCode` and its `restore` (render.mjs, applyPreRenderRewrites), where code
// is already hidden. A static file's size is known before any page renders. The
// files a plug-in packs are packed on a lane while the pages render, so their
// sizes, and the texts, arrive later: `checkPlaceholders` names the pages that state
// one, the render chunks that hold such a page wait for the downloadSizes task,
// and `packedDownloads` gives them both. `checkPlaceholders` is
// `validateCountNames` for these placeholders: it rejects, naming the file and
// the line, a path the build does not publish or whose size cannot be known
// before the page renders. A file a plug-in's task writes is one of those, and
// the plug-in says why (onlineFiles, plugins.mjs).

import path from "node:path";
import { blockRegions, splitCodeSpans } from "../lib/markdown.mjs";
import { CODE_OR_PRE } from "./code-guard.mjs";

// The optional `:<argument>` is a site path for `size`; a count name takes none.
export const PLACEHOLDER_RE = /\{\{tbdocs:([A-Za-z][A-Za-z0-9]*)(?::([^\s{}]+))?\}\}/g;

const SIZE_NAME = "size";

// ---------------------------------------------------------------- registry
//
// Every entry is a derivation, the engine's here and a plug-in's in its own
// module (deriveCounts). The comment on each says what it counts and why
// that is the right definition -- which is the part a reader needs in order to
// decide whether the name means what their sentence needs it to mean.

/**
 * Derive every named count from build state: the engine's own, then each
 * plug-in's (`counts`, plugins.mjs), whose names are the site's own business.
 *
 * @param {object} state    scheduler state: needs `pages` and `staticFiles`
 * @param {object} extra    values from tasks other than discover
 * @param {number} extra.redirectStubs  deriveRedirects' stub count
 * @param {import("./plugins.mjs").Plugin[]} [extra.plugins]  the build's plug-ins
 * @returns {Record<string, number>}
 */
export function deriveCounts(state, extra) {
  const pages = state.pages ?? [];
  const staticFiles = state.staticFiles ?? [];
  const counts = {
    // Everything discover filed as a page: markdown with frontmatter, plus the
    // two HTML pages that carry it.
    pages: pages.length,
    // Everything else under docs/, copied verbatim into each tree.
    staticFiles: staticFiles.length,
    // Whole-page stubs emitted for every `redirect_from:` entry. Passed in
    // because it comes from deriveRedirects rather than from discover.
    redirectStubs: extra.redirectStubs,
  };
  for (const plugin of extra.plugins ?? []) {
    for (const [name, value] of Object.entries(plugin.counts?.({ pages, staticFiles }) ?? {})) {
      if (Object.hasOwn(counts, name) || name === SIZE_NAME || Object.hasOwn(plugin.packs?.texts ?? {}, name)) {
        throw new Error(`plug-in ${plugin.name}: {{tbdocs:${name}}} already has a meaning`);
      }
      counts[name] = value;
    }
  }
  return counts;
}

// ------------------------------------------------------------------ plugin

/**
 * markdown-it plugin: substitute `{{tbdocs:<name>}}` in prose.
 *
 * Registered after `replacements` so it sees the same text the reader will.
 * `ctx.counts` absent is not an error -- it means a caller that does not need
 * substitution (check_examples.mjs's markup probe builds one without counts),
 * and the rule then does nothing.
 */
export function countPlugin(md, ctx) {
  md.core.ruler.push("tbdocs-counts", (state) => {
    const counts = ctx.counts;
    if (!counts) return;

    // Recursive because image alt text is a nested child: an `image` token
    // carries its alt as its own children, and a flat walk would leave a
    // placeholder there literal in the alt attribute.
    const walk = (tokens) => {
      for (const t of tokens) {
        if (t.children) walk(t.children);
        if (t.type === "image") {
          // The default renderer builds the alt from the children, but
          // `content` carries it too and other code reads that.
          t.content = substituteCounts(t.content, counts);
          continue;
        }
        if (t.type !== "text" || !t.content.includes("{{tbdocs:")) continue;
        t.content = substituteCounts(t.content, counts);
      }
    };

    for (const blk of state.tokens) {
      if (blk.type === "inline" && blk.children) walk(blk.children);
    }
  });
}

/**
 * Each count placeholder in `text` replaced by its value; any other placeholder is left as
 * written. Exported for the page's markdown copy (markdown-copy.mjs), which calls it on source
 * masked of code.
 */
export function substituteCounts(text, counts) {
  return text.replace(PLACEHOLDER_RE, (whole, name, arg) =>
    arg === undefined && Object.hasOwn(counts, name) ? String(counts[name]) : whole,
  );
}

// -------------------------------------------------------------- validation

/**
 * Find every `{{tbdocs:...}}` in a page's source that is not inside code.
 *
 * Code is what `maskCode` hides with the site's parser `md`, as the pre-render
 * rewrites do, so "what is code" has one definition here and there. Without
 * it this would reject the very examples the documentation of this feature
 * has to contain.
 *
 * `line` is 1-based in `rawContent`.
 *
 * `arg` is the text after the name's colon, or undefined.
 *
 * @returns {{name: string, arg: string|undefined, line: number}[]}
 */
export function findCountRefs(rawContent, md) {
  if (!rawContent.includes("{{tbdocs:")) return [];
  // What maskCode would leave of the page, worked out for the lines that hold a
  // placeholder alone: a line of a fence is code whole, and any other line is
  // code in its code spans. A placeholder cannot span lines, so the lines can be
  // read one by one, and masking the whole of each page that holds a placeholder
  // was half of markdownInit, which every render waits for.
  const src = rawContent.replace(/\r\n?/g, "\n");
  const lines = src.split("\n");
  const fenced = new Uint8Array(lines.length);
  for (const r of blockRegions(src, { md })) if (r.type === "fence") fenced.fill(1, r.start, r.end);
  const out = [];
  for (const [i, text] of lines.entries()) {
    if (fenced[i] || !text.includes("{{tbdocs:")) continue;
    // A code span is replaced by what cannot be part of a placeholder's name.
    const prose = splitCodeSpans(text)
      .map((part) => (part.code ? "`\u{0}`" : part.text))
      .join("");
    for (const m of prose.matchAll(PLACEHOLDER_RE)) out.push({ name: m[1], arg: m[2], line: i + 1 });
  }
  return out;
}

// Closest known name by a cheap edit distance, so the error can say "did you
// mean". Bounded at 3 because beyond that the suggestion is noise.
function nearest(name, names) {
  let best = null,
    bestD = 4;
  for (const n of names) {
    const d = editDistance(name.toLowerCase(), n.toLowerCase());
    if (d < bestD) {
      best = n;
      bestD = d;
    }
  }
  return best;
}

function editDistance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Reject an unknown count name, before any worker renders.
 *
 * Validation is here rather than in the inline rule because an unrecognised
 * name cannot be an error there: markdown-it emits the text verbatim, so the
 * rule would publish `{{tbdocs:pgaes}}` to readers rather than fail.
 *
 * A message names the line of the file, not of `rawContent`: the page's
 * `contentLine`, from `discover`, says where its content starts.
 *
 * It also checks the download placeholders against `downloads` (from
 * `deriveDownloads`; null when the caller has none, which makes them errors) and
 * returns the size of each file a `size` placeholder names, for the render
 * workers. A file in `downloads.packed` has no size yet: its placeholder is
 * accepted, and so is a text of `downloads.texts`, and the page is named in
 * `late`, for the build to render it once `packedDownloads` has them.
 *
 * @returns {{problems: string[], sizes: Record<string, number>, packedArgs: Record<string, string>,
 *   textRefs: {permalink: string, name: string}[], late: string[]}} one message per bad
 *   reference, empty meaning clean; the bytes of each file named; the path of each packed file
 *   named, by the placeholder's argument; each text named, with the URL of the page that holds
 *   it; and the `srcRel` of each page that states a packed file's size or holds a text
 */
export function checkPlaceholders(pages, counts, downloads, md) {
  const texts = new Set(downloads?.texts ?? []);
  const names = [...Object.keys(counts), `${SIZE_NAME}:<site path>`, ...texts].sort();
  const problems = [];
  const sizes = {};
  const packedArgs = {};
  const textRefs = [];
  const late = new Set();
  for (const p of pages) {
    for (const { name, arg, line } of findCountRefs(p.rawContent ?? "", md)) {
      const where = `${p.srcRel}:${line + (p.contentLine ?? 1) - 1}`;
      const refuse = (reason) => problems.push(`${where}\n  {{tbdocs:${name}${arg ? `:${arg}` : ""}}}: ${reason}`);
      if (name === SIZE_NAME) {
        if (!arg) refuse("a size needs the site path of a file: {{tbdocs:size:<site path>}}");
        else if (!downloads) refuse("this build has no downloads to state sizes of");
        else {
          const rel = arg.replace(/^\/+/, "");
          const bytes = downloads.files.get(rel);
          if (bytes !== undefined) sizes[arg] = bytes;
          else if (downloads.packed?.has(rel)) {
            packedArgs[arg] = rel;
            late.add(p.srcRel);
          } else refuse(downloads.refused.get(rel) ?? notPublished(rel, downloads));
        }
      } else if (texts.has(name)) {
        if (arg) refuse("takes no argument");
        else {
          textRefs.push({ permalink: p.permalink, name });
          late.add(p.srcRel);
        }
      } else if (Object.hasOwn(counts, name)) {
        if (arg) refuse("a count name takes no argument");
      } else {
        const guess = nearest(name, names);
        problems.push(
          `${where}\n` +
            `  unknown count name {{tbdocs:${name}}}\n` +
            (guess ? `  did you mean: ${guess}?\n` : "") +
            `  available: ${names.join(", ")}`,
        );
      }
    }
  }
  return { problems, sizes, packedArgs, textRefs, late: [...late] };
}

/** `checkPlaceholders` for a caller with no downloads: the problems alone. */
export function validateCountNames(pages, counts, md) {
  return checkPlaceholders(pages, counts, null, md).problems;
}

// A path no file answers to: say what the build does publish, and name a file of that name
// elsewhere, the usual slip.
function notPublished(rel, downloads) {
  const base = path.posix.basename(rel);
  const known = [...downloads.files.keys(), ...(downloads.packed ?? [])];
  const same = known.filter((k) => path.posix.basename(k) === base);
  return (
    `the build does not publish ${rel}; a size is known for the static files under docs/, the ` +
    "bundle_extra files and the files the build packs" +
    (same.length ? `\n  did you mean: ${same.slice(0, 3).join(", ")}?` : "")
  );
}

// -------------------------------------------------------------- downloads

const REGENERATED_REFUSAL =
  "the build rewrites this file when it copies it or generates it after the pages are rendered, " +
  "so its size cannot be known before render";

/**
 * What the download placeholders know before any page renders, from build state.
 *
 * `files` holds the bytes of every file whose size is settled by then: the static files
 * discover found (the `bundle_extra` files among them). `refused` holds the paths that are
 * published but cannot be sized, with the reason. `packed` holds the paths of the files a
 * plug-in packs while the pages render: each can be sized, by `packedDownloads`, once it is.
 * `texts` holds the names of the texts it makes of them.
 *
 * @param {object} state  scheduler state: needs `staticFiles`
 * @param {object} extra
 * @param {string[]} [extra.packed]  the packed files' paths in the online tree
 * @param {string[]} [extra.texts]  the names of the packing plug-in's texts (packs.texts)
 * @param {{rel: string, unsized: string}[]} [extra.online]  the files the plug-ins' tasks write
 *   into the online tree, each refused with its reason (plugins.mjs, onlineFiles)
 * @returns {{files: Map<string, number>, refused: Map<string, string>, packed: Set<string>,
 *   texts: string[]}}
 */
export function deriveDownloads(state, { packed = [], texts = [], online = [] }) {
  const files = new Map();
  const refused = new Map();
  for (const f of state.staticFiles ?? []) {
    const rel = f.destRel.replaceAll("\\", "/");
    // A stylesheet has its url() paths rewritten for a base path as it is copied; an SVG may be
    // one the dot task regenerates, which runs beside this.
    if (/\.(css|svg)$/i.test(rel)) refused.set(rel, REGENERATED_REFUSAL);
    else files.set(rel, f.size);
  }
  for (const { rel, unsized } of online) refused.set(rel, unsized);
  return { files, refused, packed: new Set(packed), texts };
}

/**
 * The downloads as the late pages need them: `sizes` with each packed file a placeholder
 * names added, and `texts`, each text a page holds, by the page's URL and the text's name.
 *
 * @param {object} o
 * @param {Record<string, number>} o.sizes  the sizes known before render (`checkPlaceholders`)
 * @param {Record<string, string>} o.packedArgs  the packed files the pages name (`checkPlaceholders`)
 * @param {{permalink: string, name: string}[]} o.textRefs  the texts the pages hold (`checkPlaceholders`)
 * @param {string[]} o.textNames  the names of every text
 * @param {(name: string, page: {link: (sitePath: string) => string, size: (bytes: number) => string}) => string} o.makeText
 *   makes one text for one page: `link` gives a path under the site root relative to the page
 * @param {{rel: string, bytes: Uint8Array}[]} o.packed  the packed files
 * @returns {{sizes: Record<string, number>, textNames: string[],
 *   texts: Record<string, Record<string, string>>}}
 */
export function packedDownloads({ sizes, packedArgs, textRefs, textNames, makeText, packed }) {
  const bytesOf = new Map(packed.map(({ rel, bytes }) => [rel, bytes.length]));
  const all = { ...sizes };
  for (const [arg, rel] of Object.entries(packedArgs)) {
    if (!bytesOf.has(rel)) throw new Error(`{{tbdocs:size:${arg}}}: ${rel} was to be packed, and was not`);
    all[arg] = bytesOf.get(rel);
  }
  const texts = {};
  for (const { permalink, name } of textRefs) {
    texts[permalink] ??= {};
    texts[permalink][name] ??= makeText(name, { link: (target) => linkFrom(permalink, target), size: formatSize });
  }
  return { sizes: all, textNames, texts };
}

/** `43 KB` below a mebibyte (never less than 1 KB), `1.2 MB` from there. */
export function formatSize(bytes) {
  const kb = Math.max(1, Math.round(bytes / 1024));
  return kb < 1024 ? `${kb} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
}

// `target`, a path under the site root, relative to the folder the page `permalink` is served
// from -- which is how a relative link in the page resolves (WIP.Authoring.md, cross-section
// linking). A trailing slash on `target` is kept.
export function linkFrom(permalink, target) {
  const dir = String(permalink ?? "/").replace(/[^/]*$/, "");
  const from = dir.split("/").filter(Boolean);
  const to = target.split("/").filter(Boolean);
  let common = 0;
  while (common < from.length && common < to.length && from[common] === to[common]) common++;
  const rel = [...from.slice(common).map(() => ".."), ...to.slice(common)].join("/");
  return target.endsWith("/") ? `${rel}/` : rel;
}

/**
 * Expand `{{tbdocs:size:<path>}}` and the packing plug-in's texts in a page's source, which
 * the caller has already masked of code.
 *
 * `downloads` is the object the build hands the render workers: `sizes`, the bytes of each
 * path the pages name, `textNames`, and `texts`, each page's own. Before the files are packed it
 * has the static files' sizes and no `texts`; a page that needs more renders after
 * `packedDownloads` has it. `checkPlaceholders` has rejected what cannot be expanded and named
 * the pages that wait, so a miss here is a bug in the build and throws.
 *
 * @param {string} src
 * @param {{sizes: Record<string, number>, textNames: string[],
 *   texts: Record<string, Record<string, string>>|null}} downloads
 * @param {string} permalink  the page's URL
 */
export function expandDownloadPlaceholders(src, downloads, permalink) {
  if (!src.includes("{{tbdocs:")) return src;
  return src.replace(PLACEHOLDER_RE, (whole, name, arg) => {
    if (name === SIZE_NAME && arg !== undefined) {
      const bytes = downloads.sizes[arg];
      if (bytes === undefined)
        throw new Error(
          `{{tbdocs:size:${arg}}} has no size; checkPlaceholders should have refused it, or named its page as one that waits for the packed files`,
        );
      return formatSize(bytes);
    }
    if (arg === undefined && downloads.textNames?.includes(name)) {
      const text = downloads.texts?.[permalink]?.[name];
      if (text === undefined) {
        throw new Error(`{{tbdocs:${name}}} was expanded on ${permalink} before the files it is made of were packed`);
      }
      return text;
    }
    return whole;
  });
}

// Consumes <code>...</code> and <pre>...</pre> atomically in the leading
// alternation (code-guard.mjs), so a placeholder the documentation is
// deliberately SHOWING does not trip the assertion.
const SURVIVING_PLACEHOLDER_RE = new RegExp(
  String.raw`${CODE_OR_PRE.source}|(\{\{tbdocs:[A-Za-z][A-Za-z0-9]*(?::[^\s{}]+)?\}\})`,
  "g",
);

/**
 * Reject a placeholder that survived rendering, outside code.
 *
 * `validateCountNames` cannot see this case. A placeholder inside a raw HTML
 * block has a perfectly good name, so it passes there -- and markdown-it keeps
 * an `html_block` as one opaque token with no children, so the substitution
 * rule never reaches it and the page publishes the placeholder verbatim.
 *
 * @returns {string|null} the first survivor, or null
 */
export function findSurvivingPlaceholder(html) {
  for (const m of html.matchAll(SURVIVING_PLACEHOLDER_RE)) {
    if (m[1]) return m[1];
  }
  return null;
}
