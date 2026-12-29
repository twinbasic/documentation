// Phase 3 syntax highlighter. Wraps Shiki + the site's own TextMate
// grammars to produce themed <pre> blocks; the per-token colour palette
// comes from builder/highlight-theme.mjs (the site's theme files, as the
// reader it names reads them). The renderer's class output and the
// matching CSS share a single source of truth -- editing a theme
// file changes both halves of the pipeline.
//
// The site names its grammars and themes in _config.yml, paths relative
// to the project root; a site that names none gets Shiki's bundled
// grammars (SHIKI_LANGS) and no colours:
//
//   highlight:
//     themes: plugins/twinbasic/themes
//     theme_reader: plugins/twinbasic/ide-theme.mjs
//     grammars:
//       - file: plugins/twinbasic/twinbasic.tmLanguage.json
//         aliases: [tb, twinbasic, vb, vba]   # fence labels that select it
//
// Wrapper shape (matches what the chrome's CSS selectors target):
//
//   <div class="language-<lang> highlighter-rouge">
//     <div class="highlight">
//       <pre class="highlight"><code>...spans...
// </code></pre>
//     </div>
//   </div>

import { promises as fs } from "node:fs";
import path from "node:path";
import { loadHighlightTheme } from "./highlight-theme.mjs";
import { escapeMarkup } from "./escape.mjs";
import { PROJECT_ROOT } from "./project-root.mjs";

// Fence labels that explicitly disclaim highlighting -- never warn for these.
// Empty info string lands as wrapperLang `plaintext` (see renderCodeBlock).
const SILENT_LANGS = new Set(["plaintext", "text", "txt", ""]);

// Shiki grammars to load alongside the tB grammar. Restricted to labels
// actually used in docs/ -- the highlighter warns at build time for any
// unknown label, so adding a new fence language is a deliberate step:
// extend this list, run the build, verify no warning. Aliases are
// recognized automatically (shiki registers both canonical and alias
// names, so loading `js` accepts `javascript` too, `yaml` accepts `yml`,
// `batch` accepts `bat`, `shellscript` accepts `bash` and `sh`). Counts from the last survey are noted.
// Counts are as of the last edit and drift as pages are written; they say why a
// language earns a place here, not how many blocks exist today. An unregistered
// fence is not an error -- it renders as plain text and the build prints
// `unknown fence language "<name>"` naming this list. Watch the build output:
// nothing else reports it, and the page looks deliberate either way.
const SHIKI_LANGS = [
  "js", // 64 blocks (CEF/WebView2 interop tutorials)
  "yaml", // 15 blocks (config snippets, CI workflow excerpts)
  "json", //  7 blocks
  "c", //  3 blocks (Win32 API examples, comment style demos)
  "html", //  3 blocks (transitively loads css + javascript)
  "markdown", //  2 blocks (authoring guide, showing page source)
  "scss", //  1 block (Builder.md's project styling section)
  "xml", //  1 block
  "sql", //  1 block
  "batch", //  1 block (Windows .bat examples)
  "shellscript", //  8 blocks as `bash` and `sh` (git commands, tool command lines); also accepts `shell`, `zsh`
];

// Phase 11 (B5) server-side copy-button: emitted inside the wrapper
// before the <div class="highlight"> child so it absolutely-positions
// over the top-right corner per the chrome's existing CSS rules. The
// matching click handler in the docs theme's just-the-docs.js binds
// to these pre-rendered buttons on DOM-ready -- the runtime DOM
// injection path (the upstream `processCodeBlocks` step) is gone.
// A site whose theme has no `controls` (theme.mjs) gets no button.
const COPY_BUTTON_HTML =
  `<button type="button" class="copy-code" aria-label="Copy code to clipboard">` +
  `<svg viewBox="0 0 24 24" class="copy-icon"><use xlink:href="#svg-copy"></use></svg>` +
  `</button>`;

// One highlighter per configuration: a lane builds one site, a test several.
const cache = new Map();

/**
 * The highlighter a site's pages are rendered with, for a tool or a test that renders
 * as the build does without running it: `highlight:` of `<srcRoot>/_config.yml`.
 *
 * @param {string} srcRoot the site's source tree
 * @param {string} [root] the project root, which the config's paths are relative to
 */
export async function siteHighlighter(srcRoot, root = PROJECT_ROOT) {
  const { default: yaml } = await import("js-yaml");
  const config = yaml.load(await fs.readFile(path.join(srcRoot, "_config.yml"), "utf8")) ?? {};
  return initHighlighter({ highlight: config.highlight ?? null, root });
}

/**
 * The highlighter for a site's `highlight:` settings.
 *
 * @param {object} [o]
 * @param {{ themes?: string, theme_reader?: string, grammars?: { file: string, aliases?: string[] }[] } | null} [o.highlight]
 *   _config.yml's `highlight:`
 * @param {string} [o.root] the folder its paths are relative to
 */
export async function initHighlighter({ highlight = null, root = PROJECT_ROOT } = {}) {
  const key = JSON.stringify([highlight, root]);
  const hit = cache.get(key);
  if (hit) return hit;

  const theme = await loadHighlightTheme(highlight, root);

  // Each fence label a grammar of the site's answers to, to the grammar's name.
  const aliases = new Map();
  let shiki = null;
  try {
    const grammars = [];
    for (const entry of highlight?.grammars ?? []) {
      const grammar = JSON.parse(await fs.readFile(path.resolve(root, entry.file), "utf8"));
      grammars.push(grammar);
      for (const alias of entry.aliases ?? []) aliases.set(String(alias).toLowerCase(), grammar.name);
    }
    const { createHighlighter } = await import("shiki");
    shiki = await createHighlighter({
      themes: [],
      langs: [...grammars, ...SHIKI_LANGS],
    });
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }

  // Dedup unknown-language warnings per init. SILENT_LANGS suppresses
  // explicit plaintext intent (text, txt, plaintext) and empty fences.
  const warned = new Set();
  const warn = (lang) => {
    if (warned.has(lang)) return;
    warned.add(lang);
    console.warn(
      `highlight: unknown fence language "${lang}" -- falling back to plain text. ` +
        `Add it to highlight.mjs's SHIKI_LANGS to enable highlighting.`,
    );
  };

  const highlighter = {
    render: (code, lang, { copyButton = true } = {}) =>
      renderCodeBlock(shiki, theme, aliases, code, lang, warn, copyButton),
    themeCss: theme.css,
  };
  cache.set(key, highlighter);
  return highlighter;
}

function renderCodeBlock(shiki, theme, aliases, code, lang, warn, copyButton) {
  const lower = (lang || "").toLowerCase();
  const aliased = aliases.get(lower);
  // The wrapper class is `language-<as-typed>`; keep `vb` / `vba` /
  // `twinbasic` distinct in the wrapper even though they all route to
  // the tB grammar internally. An empty info string lands as
  // `language-plaintext`.
  const wrapperLang = lang ? lang.trim().toLowerCase() : "plaintext";

  let shikiLang = null;
  if (shiki) {
    if (aliased) {
      shikiLang = aliased;
    } else if (shiki.getLoadedLanguages().includes(lower)) {
      shikiLang = lower;
    }
  }

  // Warn for non-silent fence labels that don't resolve to a loaded
  // grammar. SILENT_LANGS covers explicit plaintext intent.
  if (!shikiLang && !SILENT_LANGS.has(lower) && warn) {
    warn(lower);
  }

  // The trailing \n inside <code> matches the rouge / kramdown shape:
  // GFM strips the user's trailing newline; one is re-added here.
  const codeBody = code.endsWith("\n") ? code : code + "\n";

  let tokenizedHtml;
  if (shikiLang) {
    const lines = shiki.codeToTokensBase(codeBody, {
      lang: shikiLang,
      includeExplanation: true,
      // Shiki's default gives a line up after 500 ms of the clock, and what it had read by
      // then colours the lines after it. A lane the machine held up for so long wrote a
      // keyword as a function's name, in one build of many.
      tokenizeTimeLimit: 0,
    });
    tokenizedHtml = renderThemedSpans(lines, theme);
  } else {
    tokenizedHtml = escapeMarkup(codeBody);
  }

  return `<div class="language-${wrapperLang} highlighter-rouge">${copyButton ? COPY_BUTTON_HTML : ""}<div class="highlight" tabindex="0"><pre class="highlight"><code>${tokenizedHtml}</code></pre></div></div>`;
}

// Shiki's `codeToTokensBase` with `includeExplanation` returns
// ThemedToken[][] where every top-level token also exposes a per-
// segment scope chain inside its `explanation` array. The renderer
// walks each segment, asks the theme for the matching palette class,
// and emits coalesced run-spans:
//
//   (a) Adjacent same-class runs merge into one <span> so a multi-line
//       block comment renders as a single coloured block.
//   (b) Line-continuation runs absorb the leading whitespace of the
//       next line, mirroring the tB lexer's `_[ \t]*\n[ \t]*` token
//       shape -- one span covers both halves of the continuation.
//   (c) Comment runs defer their trailing newline so a continuing
//       comment on the next line merges into the same span; every
//       other run flushes before the newline.
function renderThemedSpans(lines, theme) {
  const lcClass = theme.classForScope(["punctuation.line-continuation"]);
  const cmClass = theme.classForScope(["comment.line"]);

  const parts = [];
  let runCls = undefined; // undefined = no run; null = unclassed run; string = class
  let runText = "";
  let pendingNewlines = "";

  const flush = () => {
    if (runText === "") {
      runCls = undefined;
      return;
    }
    parts.push(runCls ? `<span class="${runCls}">${runText}</span>` : runText);
    runText = "";
    runCls = undefined;
  };
  const append = (cls, text) => {
    if (text === "") return;
    if (runCls === undefined) {
      if (pendingNewlines !== "") {
        parts.push(pendingNewlines);
        pendingNewlines = "";
      }
      runCls = cls;
      runText = text;
    } else if (cls === runCls) {
      // Same class -- absorb any pending newline INTO the span so
      // multi-line same-class runs share a single coloured block.
      if (pendingNewlines !== "") {
        runText += pendingNewlines;
        pendingNewlines = "";
      }
      runText += text;
    } else if (runCls === lcClass && cls === null && /^[ \t]+$/.test(text)) {
      // Fold the next line's leading whitespace into the open
      // line-continuation span.
      runText += text;
    } else {
      flush();
      if (pendingNewlines !== "") {
        parts.push(pendingNewlines);
        pendingNewlines = "";
      }
      runCls = cls;
      runText = text;
    }
  };

  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    for (const tok of line) {
      if (tok.explanation && tok.explanation.length > 0) {
        for (const ex of tok.explanation) {
          const scopes = (ex.scopes || []).map((s) => s.scopeName);
          const cls = theme.classForScope(scopes);
          append(cls, escapeMarkup(ex.content));
        }
      } else {
        append(null, escapeMarkup(tok.content));
      }
    }
    // End of line:
    //   - lc runs: fold the newline into the span; the next line's
    //     leading whitespace is absorbed by the lcClass/cls=null
    //     branch in append().
    //   - comment runs: defer the newline so a continuing comment on
    //     the next line can merge into the same span.
    //   - everything else: flush and park the newline for the gap
    //     between spans.
    if (runCls === lcClass) {
      append(lcClass, "\n");
    } else if (runCls === cmClass) {
      pendingNewlines += "\n";
    } else {
      flush();
      pendingNewlines += "\n";
    }
  }
  flush();
  if (pendingNewlines !== "") {
    // Drop the single trailing newline; renderCodeBlock already added
    // one to codeBody.
    parts.push(pendingNewlines.slice(0, -1));
  }
  return parts.join("");
}
