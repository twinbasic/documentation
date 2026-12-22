// Writes the pages of the tbCairo section that come from Cairo's own API reference:
// docs/Reference/Contributed/tbCairo/<Page>.md for each page of pages.json.
//
// Cairo's reference is the gtk-doc comments in the source files of Cairo 1.18.4, which are under the
// Mozilla Public License 1.1 (or the LGPL 2.1). The pages are a Modification of them under MPL 1.1:
// each carries the licence notice, MPL-1.1.txt beside this file is the licence, and CHANGES.md
// says what was changed and when. What it reads:
//
// - the Cairo 1.18.4 source tree (--source, or the release tarball that ../dlls/build.mjs downloads,
//   which this unpacks under the build root): the doc comments of src/, the section map
//   doc/public/cairo-sections.txt, and the C prototypes of src/*.h (which parameters are text);
// - the package's snapshot, indexer/snapshots/contributed/tbCairo/api.json: each name's declaration
//   in the package, the values of its enums and the fields of its Types;
// - samples/<name>.<n>.tb: the tB sample that stands in for the n-th C sample of a name's comment
//   (a section's is named for the section, cairo-paths.1.tb). A C sample with no tB one is left out
//   with a warning;
// - replacements.json: exact text, after conversion, and what to write instead (C put in tB terms).
//
// The conversion: gtk-doc's markup becomes markdown; @param, %CONSTANT, #type and function() become
// the name, linked to where the section documents it; %NULL becomes 0, %TRUE 1 and %FALSE 0; each
// function gets a Syntax line and its parameters from the package's Declare. Every text that still
// reads as C after the replacements is listed, for the replacements to cover.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { buildRoot } from "../dlls/find.mjs";

const HERE = import.meta.dirname;
const ROOT = path.join(HERE, "..", "..", "..", "..");
const DOCS = path.join(ROOT, "docs", "Reference", "Contributed", "tbCairo");
const SNAPSHOT = path.join(ROOT, "indexer", "snapshots", "contributed", "tbCairo", "api.json");
const CAIRO = "cairo-1.18.4";

const USAGE = `usage: node writer.mjs [--check] [--source <dir>]

Writes the pages of the tbCairo section that come from Cairo's API reference, from Cairo 1.18.4's
doc comments, the package's snapshot and this folder's samples and replacements.

  --check         writes nothing: lists each page that differs from what would be written, and
                  exits 1 if one does
  --source <dir>  the unpacked cairo-1.18.4 tree (default: the tarball ../dlls/build.mjs downloads,
                  unpacked beside it)
  --todo <file>   writes each C sample that has no tB sample yet to <file>, under the name its
                  tB sample is to have
  -h, --help      prints this text

Exit codes: 0 done, 1 a page differs (--check), 2 the command line was refused or an input is
missing.`;

function refuse(message) {
  console.error(`writer.mjs: ${message}\n${USAGE.split("\n")[0]}`);
  process.exit(2);
}

let args;
try {
  args = parseArgs({
    options: {
      check: { type: "boolean" },
      source: { type: "string" },
      todo: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
    strict: true,
    allowPositionals: false,
  }).values;
} catch (e) {
  refuse(e.message);
}
if (args.help) {
  console.log(USAGE);
  process.exit(0);
}

const warnings = [];
const warn = (w) => warnings.push(w);
const read = (f) => readFileSync(f, "utf8").replace(/\r\n/g, "\n");

/** The Cairo tree: --source, or the release tarball unpacked under the build root. */
function cairoTree() {
  if (args.source) {
    if (!existsSync(path.join(args.source, "src", "cairo.h"))) refuse(`--source has no src/cairo.h: ${args.source}`);
    return args.source;
  }
  const root = buildRoot();
  const tree = path.join(root, "source", CAIRO);
  if (existsSync(path.join(tree, "doc", "public", "cairo-sections.txt"))) return tree;
  const tarball = path.join(root, "downloads", `${CAIRO}.tar.xz`);
  if (!existsSync(tarball)) refuse(`no ${tarball}: run ../dlls/build.mjs, or give --source`);
  // The tarball is unpacked with the CMake that vcpkg downloaded under the same root, which reads
  // .xz itself. Windows' tar.exe hands .xz to an external xz.exe and can wait on it for ever, and
  // Git's tar reads "C:" as a remote host.
  const tools = path.join(root, "downloads", "tools");
  const cmake = existsSync(tools)
    ? readdirSync(tools)
        .filter((d) => d.startsWith("cmake-"))
        .flatMap((d) => readdirSync(path.join(tools, d)).map((s) => path.join(tools, d, s, "bin", "cmake.exe")))
        .find((f) => existsSync(f))
    : undefined;
  if (!cmake) refuse(`no CMake under ${tools}: run ../dlls/build.mjs, or unpack ${CAIRO} and give --source`);
  mkdirSync(path.join(root, "source"), { recursive: true });
  execFileSync(cmake, ["-E", "tar", "xf", tarball, `${CAIRO}/src`, `${CAIRO}/doc/public`], {
    cwd: path.join(root, "source"),
    stdio: ["ignore", "ignore", "inherit"],
  });
  return tree;
}

// ---------------------------------------------------------------------------------------------
// Cairo's doc comments

/** Every `/** name: ... *\/` comment of the tree's src, by name: params, body, returns. */
function readComments(tree) {
  const docs = new Map();
  const files = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(?:c|h|cpp)$/.test(e.name)) files.push(p);
    }
  };
  walk(path.join(tree, "src"));
  for (const file of files.sort()) {
    const text = read(file);
    for (const m of text.matchAll(/\/\*\*\n([\s\S]*?)\*\*?\//g)) {
      // A comment line starts " * ", or " *" and a tab (cairo-png.c's lists of statuses).
      const lines = m[1].split("\n").map((l) => l.replace(/^\s*\*(?:[ \t]|$)/, "").replace(/\s+$/, ""));
      while (lines.length && lines[0] === "") lines.shift();
      if (!lines.length) continue;
      // A symbol's comment starts "name:", a section's "SECTION:name".
      const head = lines[0].match(/^(SECTION:)([\w-]+)$/) ?? lines[0].match(/^()([A-Za-z_]\w*):/);
      if (!head) continue;
      const name = head[2];
      const params = [];
      let i = 1;
      for (; i < lines.length && lines[i] !== ""; i++) {
        const p = lines[i].match(/^@(\w+):\s*(.*)$/);
        if (p) params.push({ name: p[1], text: p[2] });
        else if (params.length) params[params.length - 1].text += ` ${lines[i].trim()}`;
      }
      const body = [];
      let returns = null;
      let inReturns = false;
      for (; i < lines.length; i++) {
        const l = lines[i];
        const r = l.match(/^(?:Returns|Return value):\s*(.*)$/);
        if (r) {
          returns = r[1];
          inReturns = true;
          continue;
        }
        if (/^(?:Since|Deprecated|Stability):/.test(l)) {
          inReturns = false;
          continue;
        }
        if (inReturns) {
          if (l === "") inReturns = false;
          else {
            returns += `\n${l.trim()}`;
            continue;
          }
        }
        body.push(l);
      }
      const entry = { name, section: head[1] === "SECTION:", params, body: body.join("\n").trim(), returns, file };
      if (entry.section) {
        entry.title = params.find((p) => p.name === "Title")?.text;
        entry.short = params.find((p) => p.name === "Short_Description")?.text;
        entry.seeAlso = params.find((p) => p.name === "See_Also")?.text;
        entry.params = [];
      }
      const key = entry.section ? `SECTION:${name}` : name;
      if (!docs.has(key)) docs.set(key, entry);
    }
  }
  return docs;
}

/** Cairo's section map: each FILE's public symbols, in order. */
function readSections(tree) {
  const text = read(path.join(tree, "doc", "public", "cairo-sections.txt"));
  const sections = new Map();
  for (const m of text.matchAll(/<SECTION>([\s\S]*?)<\/SECTION>/g)) {
    const file = m[1].match(/<FILE>([^<]+)<\/FILE>/)?.[1];
    if (!file) continue;
    const symbols = [];
    for (const raw of m[1].split("\n")) {
      const l = raw.trim();
      if (l.startsWith("<SUBSECTION")) {
        if (/Private/.test(l)) break;
        continue;
      }
      if (!l || l.startsWith("<")) continue;
      symbols.push(l);
    }
    sections.set(file, symbols);
  }
  return sections;
}

/**
 * What the C prototypes say that the package's declarations do not: which parameters are text
 * (`char *`, never `unsigned char *`, which is bytes), which are a pointer to a pointer (Cairo writes
 * an address into the variable), whether the function returns text, and the structure whose
 * address it returns.
 */
function readPrototypes(tree) {
  const protos = new Map();
  const dir = path.join(tree, "src");
  const isText = (c) => /(?<!unsigned\s+)\bchar\s*\*(?!\s*\*)/.test(c);
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".h")) continue;
    const text = read(path.join(dir, f)).replace(/\/\*[\s\S]*?\*\//g, "");
    for (const m of text.matchAll(/cairo_public\s+([^;(]*?)\s*\b(cairo_\w+)\s*\(([^;]*?)\)\s*;/g)) {
      const params = m[3].split(",");
      const pointerTo = m[1].match(/\b(cairo_\w+_t)\s*\*/)?.[1] ?? null;
      protos.set(m[2], {
        text: params.map(isText),
        pointerToPointer: params.map((p) => /\*\s*\*/.test(p)),
        returnsText: isText(m[1]),
        pointerTo,
      });
    }
  }
  return protos;
}

// ---------------------------------------------------------------------------------------------
// The package

/** The snapshot's declarations by name, with their module and kind. */
function readPackage() {
  const api = JSON.parse(read(SNAPSHOT));
  const decls = new Map();
  const put = (name, d) => {
    if (!decls.has(name)) decls.set(name, d);
  };
  const moduleOf = (file) => api.types.find((t) => t.kind === "module" && t.file === file)?.name;
  for (const t of api.types) {
    if (t.vis === "private") continue;
    if (t.kind === "module") {
      for (const m of t.members ?? []) {
        if (m.vis === "private") continue;
        put(m.name, { ...m, module: t.name });
      }
    } else put(t.name, { ...t, module: t.in ?? moduleOf(t.file) });
  }
  for (const a of api.aliases) put(a.name, { ...a, kind: "alias", module: moduleOf(a.file) });
  return decls;
}

/** What a C name of Cairo's reference is in the package: a declaration, an alias's target, or none. */
function resolve(decls, name) {
  const d = decls.get(name);
  if (!d) return null;
  if (d.kind !== "alias") return { decl: d };
  const target = decls.get(d.target);
  return { decl: d, target: target ?? null };
}

// ---------------------------------------------------------------------------------------------
// Conversion

// A .tb sample becomes a `tb check_build` fence; a .md one, for a C sample that is no code (a
// formula, an attribute string, a table), is inserted as it is.
const samples = new Map();
for (const f of existsSync(path.join(HERE, "samples")) ? readdirSync(path.join(HERE, "samples")) : []) {
  const m = f.match(/^(.+)\.(\d+)\.(tb|md)$/);
  if (!m) continue;
  const text = read(path.join(HERE, "samples", f)).replace(/\s+$/, "");
  samples.set(`${m[1]}.${m[2]}`, m[3] === "tb" ? `\`\`\`tb check_build\n${text}\n\`\`\`` : text);
}
const usedSamples = new Set();
const replacements = existsSync(path.join(HERE, "replacements.json"))
  ? JSON.parse(read(path.join(HERE, "replacements.json"))).replacements
  : [];
const usedReplacements = new Set();
const usedExtras = new Set();
/** The C samples that have no tB sample yet, as --todo writes them. */
const todo = [];

/** Where each documented name is: page and anchor. Filled before any page is written. */
const where = new Map();
/** The page that holds each gtk-doc heading id ({#ccitt}), for Cairo's [text][id] links. */
const idPage = new Map();

/** A name linked to where it is documented; a name the pages do not document is C's, in code font. */
function link(name, page) {
  const w = where.get(name);
  if (!w) return `\`${name}\``;
  return w.page === page ? `[**${name}**](#${w.anchor})` : `[**${name}**](${w.page}#${w.anchor})`;
}

const entityMap = { "&lt;": "<", "&gt;": ">", "&amp;": "&", "&quot;": '"', "&nbsp;": " " };
const decodeEntities = (s) => s.replace(/&(?:lt|gt|amp|quot|nbsp);/g, (e) => entityMap[e]);

/**
 * gtk-doc text to markdown in tB terms. `owner` names the comment, for its samples; `page` is the
 * page written, for links; `intro` is set for a section's own text, whose headings become the
 * page's `##` headings.
 */
function convert(text, owner, page, intro = false) {
  const held = [];
  const hold = (s) => {
    held.push(s);
    return `\u{E000}${held.length - 1}\u{E001}`;
  };
  let n = 0;
  const sample = (c) => {
    n++;
    const key = `${owner}.${n}`;
    const tb = samples.get(key);
    if (!tb) {
      warn(`${page}: ${owner} has a C sample (${n}) with no samples/${key}.tb: left out`);
      todo.push(
        `==== samples/${key}.tb (${page})\n${decodeEntities(c.replace(/<\/?[a-z]+[^>]*>|\|\[|\]\|/g, "")).trim()}\n`,
      );
      return "\n\n";
    }
    usedSamples.add(key);
    return `\n\n${hold(tb)}\n\n`;
  };
  let t = text;
  t = t.replace(/<!--[\s\S]*?-->/g, "");
  // gtk-doc's escapes, held as the characters they stand for before any sigil is read: a DSC
  // comment of PostScript (\%\%IncludeFeature, \%!PS-Adobe-3.0) in code font, \@ and \# as such.
  t = t.replace(/((?:\\%)+)(!?[\w-]*(?:\.\d+)*)/g, (_, pct, rest) => hold(`\`${pct.length > 2 ? "%%" : "%"}${rest}\``));
  t = t.replace(/\\([@#])/g, (_, ch) => hold(ch));
  // A body line "@NAME: text" (the hints of cairo_antialias_t) is an item of a list.
  t = t.replace(/^@(\w+):(?=\s)/gm, "- @$1:");
  t = t.replace(/\|\[[\s\S]*?\]\|/g, sample);
  t = t.replace(/<informalexample>\s*<programlisting[^>]*>[\s\S]*?<\/programlisting>\s*<\/informalexample>/g, sample);
  t = t.replace(/<programlisting[^>]*>[\s\S]*?<\/programlisting>/g, sample);
  // A <screen> is text laid out by hand: a plain fence keeps its lines.
  t = t.replace(
    /<screen>([\s\S]*?)<\/screen>/g,
    (_, s) => `\n\n${hold(`\`\`\`\n${decodeEntities(s).replace(/^\n+|\s+$/g, "")}\n\`\`\``)}\n\n`,
  );
  t = t.replace(/<(example|refsect2)>\s*<title>([\s\S]*?)<\/title>/g, (_, tag, title) =>
    intro && tag === "refsect2" ? `\n\n${hold(`## ${title}`)}\n\n` : `\n\n**${title}**\n\n`,
  );
  t = t.replace(/<\/(?:example|refsect2)>/g, "\n\n");
  t = t.replace(/<ulink\s+url="([^"]+)">([\s\S]*?)<\/ulink>/g, (_, u, s) =>
    hold(`[${s.replace(/\s+/g, " ").trim()}](${u})`),
  );
  t = t.replace(/<link linkend="[^"]*">([\s\S]*?)<\/link>/g, "$1");
  t = t.replace(/<xref linkend="[^"]*"\s*\/>/g, "");
  // gtk-doc's link to a heading of the reference, [text][id]: a link to the page that holds the
  // heading, or the text alone.
  t = t.replace(/\[([^\]\n]+)\]\[([\w.-]+)\]/g, (_, s, id) => {
    const p = idPage.get(id);
    if (!p) return s;
    return hold(p === page ? `[${s}](#${id})` : `[${s}](${p}#${id})`);
  });
  // A markdown link of gtk-doc's, kept whole: its URL's # is no type.
  t = t.replace(/\[[^\]\n]+\]\(https?:[^)\s]+\)/g, (m) => hold(m));
  // gtk-doc's headings, "# Title #" with an id or none: in a section's own text a heading of the
  // page, with the id as its anchor; elsewhere a paragraph in bold.
  t = t.replace(/^#+ +(.+?) +#+(?: +\{#([\w-]+)\})? *$/gm, (_, title, id) =>
    intro ? `\n\n${hold(`## ${title}${id ? `\n{: #${id} }` : ""}`)}\n\n` : `\n\n**${title}**\n\n`,
  );
  // A literal is code, unless it holds a placeholder in emphasis (cairo_<emphasis>type</emphasis>_device).
  t = t.replace(/<literal>([\s\S]*?)<\/literal>/g, (_, s) =>
    /<emphasis>/.test(s)
      ? hold(
          decodeEntities(s)
            .replace(/_/g, "\\_")
            .replace(/<emphasis>([\s\S]*?)<\/emphasis>/g, "*$1*"),
        )
      : hold(
          `\`${decodeEntities(s.replace(/<\/?\w+>/g, ""))
            .replace(/\s+/g, " ")
            .trim()}\``,
        ),
  );
  // A name in markdown's backticks (Cairo writes some so) that the pages document is linked.
  t = t.replace(/`(\w+)`/g, (all, s) => (where.has(s) ? hold(link(s, page)) : all));
  t = t.replace(/<(?:constant|filename|command|type|structname|varname|parameter)>([\s\S]*?)<\/\w+>/g, (_, s) =>
    hold(`\`${decodeEntities(s).trim()}\``),
  );
  t = t.replace(/<function>([\s\S]*?)<\/function>/g, "$1");
  t = t.replace(/<(?:emphasis|firstterm)>([\s\S]*?)<\/(?:emphasis|firstterm)>/g, "*$1*");
  t = t.replace(/<quote>([\s\S]*?)<\/quote>/g, '"$1"');
  // gtk-doc's sigils.
  const sigils = (s) =>
    decodeEntities(s)
      .replace(/%NULL-terminated/g, "null-terminated")
      .replace(/non-%NULL/g, "nonzero")
      .replace(/%NULL pointer/g, "null pointer")
      .replace(/%NULL/g, "`0`")
      .replace(/%TRUE/g, "`1`")
      .replace(/%FALSE/g, "`0`")
      .replace(/%(\w+)/g, (_, c) => hold(link(c, page)))
      .replace(/#(\w+)(?:\(\))?/g, (_, c) => hold(link(c, page)))
      // @name is a parameter, but @CAIRO_ANTIALIAS_FAST, a member the pages document, a link.
      .replace(/@(\w+)/g, (_, c) => (where.has(c) ? hold(link(c, page)) : `*${c}*`))
      .replace(/\b(\w+)\s?\(\)/g, (all, f) => (where.has(f) || f.startsWith("cairo_") ? hold(link(f, page)) : all));
  t = t.replace(/<(itemizedlist|orderedlist)>([\s\S]*?)<\/\1>/g, (_, kind, inner) => {
    const items = [...inner.matchAll(/<listitem>([\s\S]*?)<\/listitem>/g)].map((m) =>
      sigils(
        m[1]
          .replace(/<\/?para>/g, " ")
          .replace(/\s+/g, " ")
          .trim(),
      ),
    );
    return `\n\n${hold(items.map((it, i) => `${kind === "orderedlist" ? `${i + 1}.` : "-"} ${it}`).join("\n"))}\n\n`;
  });
  t = t.replace(/<\/?(?:para|note|simpara|informalexample)>/g, "\n\n");
  t = sigils(t);
  // Paragraphs: a paragraph's lines joined, the held blocks kept on lines of their own.
  t = t
    .split(/\n\s*\n/)
    .map(joinParagraph)
    .filter(Boolean)
    .join("\n\n");
  for (let k = held.length - 1; k >= 0; k--) t = t.replaceAll(`\u{E000}${k}\u{E001}`, held[k]);
  for (const r of replacements) {
    if (t.includes(r.from)) {
      t = t.replaceAll(r.from, r.to);
      usedReplacements.add(r.from);
    }
  }
  const outsideCode = t.replace(/```[\s\S]*?```/g, "");
  const cIsm =
    /M_PI|\bNULL\b|->|==|!=|\bsizeof\b|(?<![-#])\bstruct\b|\bchar\b|\bvoid\b|\bunsigned (?:char|int|long|short)\b|\bdouble\b(?! buffering)|\bint\b|\bfree\(|\bmalloc\b|\bconst\b|<\/?\w+>|\bTRUE\b|\bFALSE\b|(?<![`%])%\w/g;
  const c = outsideCode.match(cIsm);
  if (c)
    warn(
      `${page}: ${owner} still reads as C (${[...new Set(c)].join(", ")}): ${excerpt(outsideCode, outsideCode.search(cIsm))}`,
    );
  return t;
}

/**
 * A paragraph's lines joined into one, except a markdown list in gtk-doc's text ("* item"), whose
 * items stay on lines of their own after the text before them. An item's " - " is written "--".
 */
function joinParagraph(p) {
  const lines = p
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  // Two or more lines that are each one name alone, after a line that ends with ":" or as the
  // whole paragraph (cairo-png.c's statuses, the formats of cairo_win32_surface_create_with_format),
  // are a list.
  const lone = (l) => /^\u{E000}\d+\u{E001}[.,]?$/u.test(l);
  let k = lines.length;
  while (k > 0 && lone(lines[k - 1])) k--;
  if (lines.length - k >= 2 && (k === 0 || /:$/.test(lines[k - 1])))
    return [
      lines.slice(0, k).join(" "),
      lines
        .slice(k)
        .map((l) => `- ${l.replace(/[.,]$/, "")}`)
        .join("\n"),
    ]
      .filter(Boolean)
      .join("\n\n");
  if (!lines.some((l) => /^[-*+] /.test(l))) return lines.join(" ");
  const before = [];
  const items = [];
  for (const l of lines) {
    if (/^[-*+] /.test(l)) items.push(`- ${l.slice(2).replace(/ - /, " -- ")}`);
    else if (items.length) items[items.length - 1] += ` ${l}`;
    else before.push(l);
  }
  return [before.join(" "), items.join("\n")].filter(Boolean).join("\n\n");
}

function excerpt(text, i) {
  return text
    .slice(Math.max(0, i - 50), i + 50)
    .replace(/\s+/g, " ")
    .trim();
}

const capitalise = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** A description capitalised, unless it starts with one of `names`, which keep their case (xx of cairo_matrix_t). */
const capitaliseText = (s, names = []) => (names.includes(s.match(/^\w+/)?.[0]) ? s : capitalise(s));
/** "A" or "An" for a type's name: an initialism is read by its letters (an HDC, an FT_Face, a FILE read as a word). */
function article(w) {
  if (/^(?:[A-Z]{2}|Fc)/.test(w) && w !== "FILE") return /^[AEFHILMNORSX]/.test(w) ? "An" : "A";
  return /^[AEIOU]/i.test(w) ? "An" : "A";
}

/** One parameter of a Declare or Delegate signature: ByVal x As T. */
function parseParam(p) {
  const s = p.replace(/\/\*.*?\*\//g, "").trim();
  const m = s.match(/^(?:(ByVal|ByRef)\s+)?(\w+)(\(\))?\s+As\s+(\w+)$/);
  if (!m) {
    warn(`a parameter the writer cannot read: ${p}`);
    return { name: s, type: "?", byRef: false };
  }
  return { name: m[2], byRef: m[1] === "ByRef", type: m[4], array: !!m[3] };
}

/** The parameters of a signature's outermost parentheses, and what it returns. */
function splitSignature(sig) {
  const open = sig.indexOf("(");
  let depth = 0;
  let close = -1;
  for (let i = open; i < sig.length; i++) {
    if (sig[i] === "(") depth++;
    else if (sig[i] === ")" && --depth === 0) {
      close = i;
      break;
    }
  }
  const inner = sig.slice(open + 1, close).trim();
  const params = inner ? inner.split(/,(?![^(]*\))/).map(parseParam) : [];
  const ret = sig.slice(close + 1).match(/As\s+(\w+)/)?.[1] ?? null;
  return { params, ret };
}

function typeName(t, page) {
  return where.has(t) ? link(t, page) : `**${t}**`;
}

/** Whether a name is a Type of the package, directly or through an alias. */
let isType = () => false;
/** The package's Types by name, for the members of a union. */
const unionTypes = new Map();

/**
 * The parameters of a function (`proto` from its C prototype) or, with `callback`, of a callback,
 * which a program receives rather than passes.
 */
function paramList(params, docParams, page, { proto, fn = "", callback = false } = {}) {
  const out = [];
  params.forEach((p, i) => {
    const doc = docParams.find((d) => d.name === p.name);
    let text = doc ? convert(doc.text, `${p.name}`, page) : "";
    if (!doc) warn(`${page}: no description of the parameter ${p.name}`);
    text = text.replace(/\.$/, "");
    // Where Cairo allows NULL for what the package passes by reference, a program passes
    // ByVal vbNullPtr: a literal 0 would pass the address of a temporary.
    if (p.byRef && !callback) text = text.replace(/`0`/g, "`ByVal vbNullPtr`");
    const how = p.byRef ? ", passed by reference" : callback ? ", passed by value (**ByVal**)" : "";
    let line = `*required* ${article(p.type)} ${typeName(p.type, page)}${how}${text ? `: ${text}` : ""}.`;
    if (proto?.text[i]) line += " Pass `VarPtr(b(0))` of a byte array that [**Utf8.ToUtf8**](Utf8#ToUtf8) returns.";
    if (p.byRef && !callback) {
      if (/_(?:destroy|free)$/.test(fn) && isType(p.type))
        line += " Pass `ByVal` the address that Cairo returned, never a copy of the structure.";
      else if (p.type === "cairo_user_data_key_t")
        line +=
          " Pass a variable declared at module level, or **Static**: Cairo tells keys apart by their address, which a local variable does not keep.";
      else if (p.type === "LongPtr" && proto?.pointerToPointer[i])
        line += " Pass a **LongPtr** variable: Cairo writes an address into it.";
      else if (p.type !== "LongPtr" && /\barray\b/i.test(text))
        line += ` Pass the first element of an array, such as \`${p.name}(0)\`, or \`ByVal\` the address of an array that Cairo returned.`;
    }
    out.push(`*${p.name}*\n: ${line}`);
  });
  return out.join("\n\n");
}

function syntaxLine(kind, name, params) {
  const list = params.map((p) => `*${p.name}*`).join(", ");
  if (kind === "sub") return `Syntax: **${name}**${list ? ` ${list}` : ""}`;
  return `Syntax: **${name}**(${list ? ` ${list} ` : ""})`;
}

/**
 * The blocks of converted markdown, split at blank lines, a code fence kept whole though it has
 * blank lines inside it.
 */
function blocksOf(md) {
  const blocks = [];
  let inFence = false;
  for (const piece of md.split("\n\n")) {
    if (inFence) blocks[blocks.length - 1] += `\n\n${piece}`;
    else blocks.push(piece);
    const fences = piece.split("\n").filter((l) => /^```/.test(l)).length;
    if (fences % 2) inFence = !inFence;
  }
  return blocks;
}

/**
 * The summary of a converted body, which goes above the Syntax line, and the rest. The summary is
 * the first paragraph that is no block, list or "Note:"; when it ends with ":", the block that
 * follows it (a formula, a sample) goes with it.
 */
function splitBody(md) {
  const parts = blocksOf(md);
  const i = parts.findIndex((p) => !p.startsWith("```") && !/^(?:-|\d+\.|\|) /.test(p) && !/^Note:/.test(p));
  if (i < 0) return { first: "", rest: md };
  const take = /:$/.test(parts[i]) && i + 1 < parts.length ? [i, i + 1] : [i];
  return {
    first: take.map((k) => parts[k]).join("\n\n"),
    rest: parts.filter((_, k) => !take.includes(k)).join("\n\n"),
  };
}

/**
 * Cairo's "Return value" text as a sentence: "Returns" put before it, its first word lowered when
 * that is an article; a text that starts as a sentence of its own ("If matrix has an inverse, ...")
 * stays as it is. A full stop ends it, unless a list follows its colon.
 */
function returnsSentence(r) {
  let s;
  if (/^returns?\b/i.test(r)) s = capitalise(r);
  else if (/^(?:A|An|The) /.test(r)) s = `Returns ${r.charAt(0).toLowerCase()}${r.slice(1)}`;
  else if (/^[A-Z][a-z]+\b/.test(r) && !/^[A-Z][a-z]+_/.test(r)) s = r;
  else s = `Returns ${r}`;
  return s.replace(/([^.:\n])$/, "$1.");
}

// ---------------------------------------------------------------------------------------------
// Pages

function functionSection(name, d, doc, page, protos) {
  const { params } = splitSignature(d.signature);
  const body = convert(doc?.body ?? "", name, page);
  const { first, rest } = splitBody(body);
  const out = [`### ${name}`, `{: #${name} }`, ""];
  if (first) out.push(first, "");
  out.push(syntaxLine(d.kind, name, params), "");
  const proto = protos.get(name);
  if (params.length) out.push(paramList(params, doc?.params ?? [], page, { proto, fn: name }), "");
  const ret = splitSignature(d.signature).ret;
  if (doc?.returns) {
    let r = returnsSentence(convert(doc.returns, `${name}.returns`, page));
    if (proto?.returnsText) r += " Read the text with [**Utf8.FromUtf8**](Utf8#FromUtf8).";
    out.push(r, "");
  }
  if (ret === "LongPtr" && proto?.pointerTo && isType(proto.pointerTo)) {
    const type = typeName(proto.pointerTo, page);
    if (/_allocate$/.test(name))
      out.push(
        `The package declares the result as a **LongPtr**: the address of an array of ${type} that Cairo allocated, with as many elements as were asked for. The program writes the elements into it, for example from an array of its own with [**Utf8.RtlMoveMemory**](Utf8#RtlMoveMemory), and gives the address back to Cairo.`,
        "",
      );
    else {
      const free = [`${proto.pointerTo.replace(/_t$/, "")}_destroy`, `${proto.pointerTo.replace(/_t$/, "")}_free`].find(
        (f) => where.has(f),
      );
      out.push(
        `The package declares the result as a **LongPtr**: the address of a ${type} that Cairo allocated. The program copies the structure into a variable of the Type to read it, with [**Utf8.RtlMoveMemory**](Utf8#RtlMoveMemory), and passes the address itself, \`ByVal\`, to ${free ? link(free, page) : "the function that frees it"}.`,
        "",
      );
    }
  }
  if (rest) out.push(rest, "");
  return out.join("\n");
}

function enumSection(name, res, doc, page) {
  const e = res.target ?? res.decl;
  const out = [`### ${name}`, `{: #${name} }`, ""];
  const body = convert(doc?.body ?? "", name, page);
  if (body) out.push(body, "");
  if (res.target) out.push(`The package declares it as **Enum ${e.name}**, with **${name}** an alias of it.`, "");
  out.push("| Member | Value | Description |", "|:-------|------:|:------------|");
  for (const v of e.values ?? []) {
    const md = doc?.params.find((p) => p.name === v.name);
    // The version a member came with is left out, in each of Cairo's forms: "(Since 1.2)",
    // "(Since: 1.17.2)", ", since 1.0" and the "Since 1.6, " that opens a longer note.
    const unversioned = md?.text
      .replace(/\s*\(Since:? \d+(?:\.\d+)+\)/g, "")
      .replace(/\(Since:? \d+(?:\.\d+)+[,;]\s*(?:but\s+)?/g, "(")
      .replace(/,\s*since \d+(?:\.\d+)+(?=[,.)]|\s*$)/gi, "");
    const text = md ? convert(unversioned, v.name, page) : "";
    if (!md) warn(`${page}: no description of ${v.name}`);
    out.push(`| **${v.name}**{: #${v.name} } | ${v.value} | ${capitalise(text)} |`);
  }
  out.push("");
  return out.join("\n");
}

function typeSection(name, res, doc, page) {
  const t = res.target ?? res.decl;
  const out = [`### ${name}`, `{: #${name} }`, ""];
  const body = convert(doc?.body ?? "", name, page);
  if (body) out.push(body, "");
  if (res.target) out.push(`The package declares it as **Type ${t.name}**, with **${name}** an alias of it.`, "");
  const props = (t.members ?? []).filter((m) => m.kind === "property" && m.vis !== "private");
  if (props.length) {
    const names = [...new Set(props.map((p) => p.name))];
    out.push(
      `C declares it as a union. In the package it is the union's storage, **${t.fields?.[0]?.name}**, with a **Property Get** and a **Property Let** for each member: ${names.map((p) => `**${p}**`).join(" and ")}. A member is read whole into a variable of its Type, changed, and assigned back; an element of an array is first copied into a variable.`,
      "",
    );
    // A table of the members only when Cairo describes them; the Types of the members follow.
    if (names.some((p) => doc?.params.find((x) => x.name === p))) {
      out.push("| Member | Type | Description |", "|:-------|:-----|:------------|");
      for (const p of names) {
        const sig = props.find((m) => m.name === p && /Property Get/.test(m.signature))?.signature ?? "";
        const type = sig.match(/As\s+(\w+)\s*$/)?.[1] ?? "?";
        const md = doc?.params.find((x) => x.name === p);
        out.push(`| **${p}** | **${type}** | ${md ? capitalise(convert(md.text, p, page)) : ""} |`);
      }
      out.push("");
    }
    for (const p of names) {
      const sig = props.find((m) => m.name === p && /Property Get/.test(m.signature))?.signature ?? "";
      const type = sig.match(/As\s+(\w+)\s*$/)?.[1];
      const fields = (unionTypes.get(type)?.fields ?? []).map((f) => {
        const m = f.signature.replace(/\/\*.*?\*\//g, "").match(/^(\w+)\s+As\s+(\w+)/);
        return m ? `**${m[1]}** (${typeName(m[2], page)})` : f.name;
      });
      if (fields.length) out.push(`The Type **${type}** has the fields ${fields.join(" and ")}.`, "");
    }
  } else {
    out.push("| Field | Type | Description |", "|:------|:-----|:------------|");
    for (const f of t.fields ?? []) {
      const m = f.signature.replace(/\/\*.*?\*\//g, "").match(/^(\w+)(\([^)]*\))?\s+As\s+(\w+)/);
      const md = doc?.params.find((x) => x.name === f.name);
      if (!md) warn(`${page}: no description of the field ${name}.${f.name}`);
      const fieldNames = (t.fields ?? []).map((x) => x.name);
      out.push(
        `| **${f.name}**${m?.[2] ? `**${m[2]}**` : ""} | ${m ? typeName(m[3], page) : "?"} | ${md ? capitaliseText(convert(md.text, f.name, page), fieldNames) : ""} |`,
      );
    }
  }
  out.push("");
  return out.join("\n");
}

/** The name of C's structure behind an opaque typedef: _cairo for cairo_t, _cairo_surface for cairo_surface_t. */
function structTag(name) {
  return /^cairo\w*_t$/.test(name) ? `_${name.slice(0, -2)}` : null;
}

function aliasSection(name, res, doc, page, decls) {
  const out = [`### ${name}`, `{: #${name} }`, ""];
  const body = convert(doc?.body ?? "", name, page);
  if (body) out.push(body, "");
  const target = res.decl.target;
  const tag = structTag(name);
  const tagged = tag && decls.get(tag)?.kind === "alias" ? ` So is **${tag}**, the name of C's structure.` : "";
  if (target === "LongPtr")
    out.push(
      `The package declares **${name}** as an alias of **LongPtr**: a pointer to Cairo's object, which only Cairo's functions read.${tagged}`,
      "",
    );
  else out.push(`The package declares **${name}** as an alias of **${target}**.`, "");
  return out.join("\n");
}

function delegateSection(name, d, doc, page) {
  const { params, ret } = splitSignature(d.signature);
  const isSub = /Delegate Sub/.test(d.signature);
  const body = convert(doc?.body ?? "", name, page);
  const { first, rest } = splitBody(body);
  const out = [`### ${name}`, `{: #${name} }`, ""];
  if (first) out.push(first, "");
  // The procedure a program writes, declared as the package's Delegate is: every parameter
  // ByVal or ByRef as the Delegate has it, since a parameter with neither is ByRef in twinBASIC.
  const procName = `My${name
    .replace(/^(?:cairo_|csi_)/, "")
    .replace(/_t$/, "")
    .split("_")
    .map(capitalise)
    .join("")}`;
  const decl = params.map((p) => `${p.byRef ? "ByRef" : "ByVal"} ${p.name} As ${p.type}`).join(", ");
  out.push(
    "```tb",
    `Private ${isSub ? "Sub" : "Function"} ${procName} CDecl(${decl})${isSub ? "" : ` As ${ret}`}`,
    `End ${isSub ? "Sub" : "Function"}`,
    "```",
    "",
  );
  out.push(
    `The package declares it as a **Delegate** with the **CDecl** calling convention. A program passes \`AddressOf\` a procedure of its own, in a module, declared with **CDecl** and these parameters, as above.`,
    "",
  );
  if (params.length) out.push(paramList(params, doc?.params ?? [], page, { callback: true }), "");
  if (doc?.returns) out.push(returnsSentence(convert(doc.returns, `${name}.returns`, page)), "");
  if (rest) out.push(rest, "");
  return out.join("\n");
}

function constRow(name, d, doc, page) {
  const value = d.signature.match(/=\s*(.+?)\s*$/)?.[1] ?? "";
  let text = doc ? convert(doc.body, name, page) : "";
  // C's feature macros are constants of 1 in the package, which #If cannot read: what they say is
  // what the Cairo the package was generated from has.
  if (d.module === "cairo_features")
    text = text
      .replace(/^Defined if /, "Set to 1: in the Cairo that the package was made from, ")
      .replace(/\s*This macro (?:can be used|was added)(?:[^.]|\.(?=\d))*\./g, "");
  if (!doc) warn(`${page}: no description of the constant ${name}`);
  return `| **${name}**{: #${name} } | \`${value.replace(/\|/g, "\\|")}\` | ${text.replace(/\n\n/g, " ").replace(/\|/g, "\\|")} |`;
}

const NOTICE = `<!--
This page is derived from the API reference of the cairo graphics library, version 1.18.4:
the documentation comments of its source files. It is generated by
test/package-tests/tbCairo/writer/writer.mjs: change the writer's inputs, not this page.

The contents of this page are subject to the Mozilla Public License Version 1.1 (the "License");
you may not use this page except in compliance with the License. You may obtain a copy of the
License at https://www.mozilla.org/MPL/1.1/, and in test/package-tests/tbCairo/writer/MPL-1.1.txt.

Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF
ANY KIND, either express or implied. See the License for the specific language governing rights
and limitations under the License.

The Original Code is the cairo graphics library.

The Initial Developer of the Original Code is University of Southern California.

This page is a Modification of the Original Code: it puts the reference in twinBASIC's terms for
the tbCairo package. test/package-tests/tbCairo/writer/CHANGES.md lists the changes and their
dates.
-->`;

function writePage(spec, sections, docs, decls, protos, nav) {
  const page = spec.file;
  const items = { functions: [], values: [], consts: [] };
  const modules = new Set();
  const symbols = [];
  for (const sec of spec.sections) {
    for (const name of sections.get(sec) ?? []) {
      const res = resolve(decls, name);
      if (!res) continue;
      const d = res.decl;
      modules.add(d.module);
      symbols.push(name);
      const doc = docs.get(name);
      if (!doc) warn(`${page}: Cairo has no doc comment for ${name}`);
      if (d.kind === "sub" || d.kind === "function") items.functions.push(functionSection(name, d, doc, page, protos));
      else if (d.kind === "delegate") items.values.push(delegateSection(name, d, doc, page));
      else if (d.kind === "const") items.consts.push(constRow(name, d, doc, page));
      else if (d.kind === "enum" || res.target?.kind === "enum") items.values.push(enumSection(name, res, doc, page));
      else if (d.kind === "type" || res.target?.kind === "type") items.values.push(typeSection(name, res, doc, page));
      else if (d.kind === "alias") items.values.push(aliasSection(name, res, doc, page, decls));
      else warn(`${page}: ${name} is a ${d.kind}, which the writer does not write`);
    }
  }
  const secDoc = docs.get(`SECTION:${spec.sections[0]}`);
  const intro = secDoc ? convert(secDoc.body, spec.sections[0], page, true) : "";
  const mods = [...modules].filter(Boolean).sort();
  const lines = [
    "---",
    `title: ${spec.title}`,
    "parent: tbCairo Package",
    `nav_order: ${nav}`,
    `permalink: /tB/Packages/Contributed/tbCairo/${page}`,
    "cairo_attribution: true",
    "symbols:",
    ...symbols.map((s) => `  - ${s}`),
    "---",
    NOTICE,
    "",
    `# ${spec.title}`,
    "{: .no_toc }",
    "",
  ];
  if (secDoc?.short)
    lines.push(`${capitalise(convert(secDoc.short, spec.sections[0], page)).replace(/\.?$/, ".")}`, "");
  // The table of contents comes before the section's own text, whose headings it lists.
  lines.push(
    `The package declares the names of this page in its ${mods.map((m) => `**${m}**`).join(" and ")} module${mods.length > 1 ? "s" : ""}. The page is derived from the API reference of the cairo graphics library, whose Initial Developer is the University of Southern California, and is under the [Mozilla Public License 1.1](https://www.mozilla.org/en-US/MPL/1.1/).`,
    "",
    "* TOC",
    "{:toc}",
    "",
  );
  if (intro) lines.push(intro, "");
  if (items.functions.length) lines.push("## Functions", "", ...items.functions);
  if (items.values.length) lines.push("## Types and Values", "", ...items.values);
  if (items.consts.length) {
    lines.push("## Constants", "");
    // A String constant goes to Cairo as text, as any text does.
    if (items.consts.some((row) => /\| `"/.test(row)))
      lines.push(
        "A constant of the type **String** goes to a function that takes text as UTF-8: pass `VarPtr(b(0))` of a byte array that [**Utf8.ToUtf8**](Utf8#ToUtf8) returns for it, such as `Utf8.ToUtf8(CAIRO_MIME_TYPE_PNG)`.",
        "",
      );
    lines.push("| Name | Value | Description |", "|:-----|:------|:------------|", ...items.consts, "");
  }
  // What the page needs beyond Cairo's reference, written for the package: extra/<Page>.md.
  const extra = path.join(HERE, "extra", `${page}.md`);
  if (existsSync(extra)) {
    lines.push(read(extra).trim(), "");
    usedExtras.add(page);
  }
  // The section's @See_Also, last: each name it gives, linked.
  const seeAlso = [...(secDoc?.seeAlso ?? "").matchAll(/[#%](\w+)|(\w+)\(\)/g)].map((m) => m[1] ?? m[2]);
  if (seeAlso.length) lines.push("## See Also", "", ...seeAlso.map((s) => `- ${link(s, page)}`), "");
  return `${lines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd()}\n`;
}

// ---------------------------------------------------------------------------------------------

const tree = cairoTree();
const docs = readComments(tree);
const sections = readSections(tree);
const protos = readPrototypes(tree);
const decls = readPackage();
const spec = JSON.parse(read(path.join(HERE, "pages.json"))).pages;
isType = (n) => {
  const r = resolve(decls, n);
  return !!r && (r.target ?? r.decl).kind === "type";
};
for (const d of decls.values()) if (d.kind === "type") unionTypes.set(d.name, d);

// Where each name is documented, before any page is written, so that every link resolves. The
// package's names behind an alias (the Enum _cairo_status of cairo_status_t, the Type of a
// structure, the LongPtr alias of C's structure tag) are documented with it.
const covered = new Set();
for (const p of spec) {
  for (const sec of p.sections) {
    for (const name of sections.get(sec) ?? []) {
      const res = resolve(decls, name);
      if (!res) continue;
      where.set(name, { page: p.file, anchor: name });
      const e = res.target ?? res.decl;
      covered.add(e.name);
      for (const v of e.values ?? []) where.set(v.name, { page: p.file, anchor: v.name });
      for (const m of e.members ?? []) {
        const t = m.signature?.match(/Property Get \w+\(\) As (\w+)/)?.[1];
        if (t) covered.add(t);
      }
      const tag = structTag(name);
      if (tag && decls.get(tag)?.kind === "alias") covered.add(tag);
    }
  }
}

// The names that the pages written by hand document (HDC, tagLOGFONTW, FT_Face, ...), by their
// anchors there, so that a generated page links them too.
for (const f of readdirSync(DOCS)) {
  if (!f.endsWith(".md") || f === "index.md") continue;
  const text = read(path.join(DOCS, f));
  if (/^cairo_attribution: true$/m.test(text)) continue;
  for (const m of text.matchAll(/\{: #(\w+) \}/g))
    if (decls.has(m[1]) && !where.has(m[1])) where.set(m[1], { page: f.replace(/\.md$/, ""), anchor: m[1] });
}

// The page that holds each gtk-doc heading id ({#ccitt}): the page of the section whose own text
// has the heading, which becomes a heading of that page with the id as its anchor.
for (const p of spec)
  for (const sec of p.sections)
    for (const m of (docs.get(`SECTION:${sec}`)?.body ?? "").matchAll(/\{#([\w-]+)\}/g)) idPage.set(m[1], p.file);

let differs = 0;
spec.forEach((p, i) => {
  const text = writePage(p, sections, docs, decls, protos, i + 10);
  const file = path.join(DOCS, `${p.file}.md`);
  const old = existsSync(file) ? read(file) : null;
  if (args.check) {
    if (old !== text) {
      differs++;
      console.log(`differs: ${path.relative(ROOT, file)}`);
    }
  } else if (old !== text) {
    mkdirSync(DOCS, { recursive: true });
    writeFileSync(file, text);
    console.log(`wrote ${path.relative(ROOT, file)}`);
  }
});

// The package's public names that no page documents: those the pages written by hand (the landing
// page, the helpers', the script interpreter's) and the extra text document have an anchor there.
const placed = new Set([...where.keys(), ...covered]);
// A name behind an alias that a hand-written page names in bold (Type _cairo_script_interpreter_hooks)
// counts as well.
for (const f of readdirSync(DOCS)) {
  if (!f.endsWith(".md")) continue;
  const text = read(path.join(DOCS, f));
  for (const m of text.matchAll(/\{: #(\w+) \}|\*\*(?:Type |Enum )?(\w+)\*\*/g)) placed.add(m[1] ?? m[2]);
}
for (const f of existsSync(path.join(HERE, "extra")) ? readdirSync(path.join(HERE, "extra")) : [])
  for (const m of read(path.join(HERE, "extra", f)).matchAll(/\{: #(\w+) \}/g)) placed.add(m[1]);
const left = [...decls.values()].filter((d) => !placed.has(d.name) && d.module && /^cairo/.test(d.module));
if (left.length)
  warn(`not on a generated page (${left.length}): ${left.map((d) => `${d.module}.${d.name}`).join(", ")}`);
for (const k of samples.keys()) if (!usedSamples.has(k)) warn(`samples/${k}.tb is used by no comment`);
for (const r of replacements) if (!usedReplacements.has(r.from)) warn(`replacements.json: "${r.from}" matches nothing`);
for (const f of existsSync(path.join(HERE, "extra")) ? readdirSync(path.join(HERE, "extra")) : [])
  if (!usedExtras.has(f.replace(/\.md$/, ""))) warn(`extra/${f} belongs to no page`);
for (const w of warnings) console.log(`warning: ${w}`);
if (args.todo) writeFileSync(args.todo, todo.join("\n"));
process.exit(args.check && differs ? 1 : 0);
