// Writes the module pages of the libgit2tB section, docs/Reference/Contributed/libgit2tB/<Module>.md,
// one for each module the package generates from a header of libgit2 (git2_<header>), from what
// this folder holds for each module and from what the repository already has:
//
// - <Module>/frame.md: the page, with placeholders where the generated parts go;
// - <Module>/names.json: one description for each public name, by section;
// - the package's snapshot (indexer/snapshots/contributed/libgit2tB/api.json): the module's public
//   names of each kind, a constant's value, an alias's type;
// - ../reference/names.json: the names libgit2's reference documents, and the group (header) of
//   each, which a name's cell links to;
// - the cases of ../Sources and ../expect.json: the passing cases a test marker lists.
//
// A placeholder is on a line of its own, apart from {{cases:...}}:
//
//   {{table:<section>}}   the table of a section of names.json: declares, delegates, types, enums
//                         (Name, Description), consts (Name, Value, Description) or aliases (Name,
//                         Type, Description), its rows in alphabetical order. A constant's value is
//                         its declaration's, one for each build under #If Win64.
//   {{cases:<Fixture> ... -<Case> ...}}
//                         the cases of each fixture that expect.json does not record as failing,
//                         less those named after a `-`, as `Fixture.Case`, separated by commas
//
// A public name with no description yet (one a new version of the package adds) is left off the
// page with a warning; a description of a name the module does not have is an error, and so is a
// placeholder left in the frame ({{todo: ...}}, which --scaffold writes), a failing case of a
// listed fixture that no literal test marker of the page names (the callout that says why it fails),
// and a description of a function or callback that its declaration contradicts: an italic name that
// is not one of its parameters, or 0 for a parameter whose NULL is vbNullPtr (a Delegate) or
// ByVal vbNullPtr (a structure passed ByRef).
//
// --scaffold writes, for each module of the package that has no folder here, a frame with the
// tables its kinds of name need and an empty names.json, to be written by hand.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const HERE = import.meta.dirname;
const PACKAGE = path.join(HERE, "..");
const ROOT = path.join(PACKAGE, "..", "..", "..");
const DOCS = path.join(ROOT, "docs", "Reference", "Contributed", "libgit2tB");
const SNAPSHOT = path.join(ROOT, "indexer", "snapshots", "contributed", "libgit2tB", "api.json");
const REFERENCE = path.join(PACKAGE, "reference", "names.json");

const USAGE = `usage: node writer.mjs [--check] [<Module> ...]
       node writer.mjs --scaffold

Writes the module pages of the libgit2tB section from <Module>/frame.md, <Module>/names.json and
the package's snapshot: every module of this folder, or those named.

  --check     writes nothing: lists each page that differs from what would be written, and exits 1
              if one does
  --scaffold  writes a frame and an empty names.json for each git2_ module of the package that has
              no folder here
  -h, --help  prints this text

Exit codes: 0 done, 1 a page differs (--check) or a module's sources have an error, 2 the command
line was refused.`;

const read = (file) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const byName = (a, b) => a.toLowerCase().localeCompare(b.toLowerCase());

// The sections of names.json, the heading of each on a page, and the order of the headings.
const SECTIONS = [
  ["declares", "Functions"],
  ["delegates", "Callbacks"],
  ["types", "Types"],
  ["enums", "Enumerations"],
  ["consts", "Constants"],
  ["aliases", "Aliases"],
];

/** The header a module is generated from: git2_sys_alloc is git2/sys/alloc.h. */
const header = (module) => module.replace(/^git2_sys_/, "git2/sys/").replace(/^git2_/, "git2/");
/** The group of libgit2's reference that documents the header: sys/alloc for git2/sys/alloc.h. */
const group = (module) => header(module).replace(/^git2\//, "");

/** The public names of a module by section, with the members the tables need. */
function packageNames(api, module) {
  const mods = api.types.filter((t) => t.kind === "module" && t.file === `${module}.twin`);
  const inModule = new Set(mods.map((t) => t.name));
  const members = mods.flatMap((t) => t.members ?? []).filter((m) => m.vis === "public");
  const unique = (list) => [...new Set(list.map((x) => x.name))];
  const typesOf = (kind) =>
    unique(api.types.filter((t) => inModule.has(t.in) && t.kind === kind && t.vis === "public"));
  return {
    names: {
      declares: unique(members.filter((m) => m.declare)),
      delegates: unique(members.filter((m) => m.kind === "delegate")),
      types: typesOf("type"),
      enums: typesOf("enum"),
      consts: unique(members.filter((m) => m.kind === "const")),
      aliases: unique((api.aliases ?? []).filter((a) => a.vis === "public" && a.file === `${module}.twin`)),
      // The writer has no table for these: a module of the package's own is a page by hand.
      procedures: unique(members.filter((m) => !m.declare && (m.kind === "sub" || m.kind === "function"))),
      variables: unique(members.filter((m) => m.kind === "field")),
    },
    members,
    aliases: api.aliases ?? [],
  };
}

// A constant under #If Win64 has a value for each build.
const BUILDS = { Win64: "64-bit", "Not (Win64)": "32-bit" };
const code = (v) => (v.includes("`") ? `\`\` ${v} \`\`` : `\`${v}\``);
function constValue(members, name) {
  const declared = (sig) => {
    const m = /^Public Const \w+(?: As \w+)? = (.+)$/i.exec(sig);
    if (!m) throw new Error(`${name}: no value in ${sig}`);
    return m[1].trim();
  };
  const m = members.find((x) => x.kind === "const" && x.name === name);
  if (m.signature) return code(declared(m.signature));
  return m.signatures
    .map((s) => {
      if (!BUILDS[s.cond]) throw new Error(`${name}: its value depends on ${s.cond}, which the writer cannot show`);
      return `${code(declared(s.signature))} (${BUILDS[s.cond]})`;
    })
    .join(", ");
}

/** The parameters of a declaration or a delegate, from its signature: name -> `{mode, type}`. */
function parameters(signature) {
  const out = new Map();
  for (const m of signature.matchAll(/\b(ByRef|ByVal)\s+(?:ParamArray\s+)?(\w+)(?:\(\))?\s+As\s+(\w+)/g))
    out.set(m[2], { mode: m[1], type: m[3] });
  return out;
}

/**
 * What a description of a function or a callback says of its parameters that its declaration
 * contradicts: an italic name that is not one of them, or 0 for one whose C NULL is not 0 in
 * twinBASIC. `nullName(mode, type)` gives that NULL (vbNullPtr for a Delegate, ByVal vbNullPtr for
 * a structure passed ByRef), or null for a parameter whose NULL is 0.
 */
function parameterErrors(where, text, params, nullName) {
  const errors = [];
  const named = new Set([...text.matchAll(/(?<![*\w])\*([A-Za-z_]\w*)\*(?![*\w])/g)].map((m) => m[1]));
  for (const p of named)
    if (!params.has(p)) errors.push(`${where}: *${p}* is not one of its parameters (${[...params.keys()].join(", ")})`);
  for (const [p, { mode, type }] of params) {
    const name = nullName(mode, type);
    if (!name) continue;
    const zero = new RegExp(`\\*${p}\\*(?:,? which)? (?:can be|is|of) 0\\b|\\b0 (?:as|for|in place of) \\*${p}\\*`);
    if (zero.test(text)) errors.push(`${where}: *${p}* is ${mode} As ${type}, whose NULL is ${name}, not 0`);
  }
  return errors;
}

/** The page of one module: `{page, warnings}`; throws on an error in its sources. */
function modulePage(module, api, expect, reference) {
  const dir = path.join(HERE, module);
  const frame = read(path.join(dir, "frame.md"));
  const descriptions = JSON.parse(read(path.join(dir, "names.json")));
  const { names, members, aliases } = packageNames(api, module);
  const warnings = [];
  const errors = [];

  const url = (n) =>
    reference.names[n]
      ? `https://libgit2.org/docs/reference/v${reference.version}/${reference.names[n]}/${n}.html`
      : null;
  const cell = (n) => (url(n) ? `[**${n}**](${url(n)}){: #${n} }` : `**${n}**{: #${n} }`);

  for (const s of Object.keys(descriptions))
    if (!SECTIONS.some(([k]) => k === s)) errors.push(`names.json has a section ${s}, which is none of the writer's`);

  // A parameter whose C NULL is not 0: a Delegate, or a structure passed ByRef.
  const delegateNames = new Set(
    api.types
      .flatMap((t) => t.members ?? [])
      .filter((m) => m.kind === "delegate")
      .map((m) => m.name),
  );
  const typeNames = new Set(api.types.filter((t) => t.kind === "type").map((t) => t.name));
  const nullName = (mode, type) =>
    mode === "ByVal" && delegateNames.has(type)
      ? "vbNullPtr"
      : mode === "ByRef" && typeNames.has(type)
        ? "ByVal vbNullPtr"
        : null;
  const declaration = (section, n) =>
    section === "declares" || section === "delegates"
      ? members.find((m) => m.name === n && (section === "declares" ? m.declare : m.kind === "delegate"))
      : null;

  // Each section's descriptions against the module's names of that kind.
  const described = (section) => {
    const d = descriptions[section] ?? {};
    const want = names[section];
    for (const n of Object.keys(d).filter((x) => !want.includes(x)))
      errors.push(`names.json ${section}: ${n} is not a public name of ${module}`);
    for (const [n, text] of Object.entries(d)) {
      if (typeof text !== "string" || !text.trim()) errors.push(`names.json ${section}: ${n} is empty`);
      else if (/\n/.test(text)) errors.push(`names.json ${section}: ${n} has a line break, which ends its row`);
      else {
        const m = declaration(section, n);
        if (m) errors.push(...parameterErrors(`names.json ${section}: ${n}`, text, parameters(m.signature), nullName));
      }
    }
    const missing = want.filter((n) => !(n in d));
    if (missing.length) warnings.push(`${section}: no description yet for ${missing.join(" ")}`);
    return Object.keys(d)
      .filter((n) => want.includes(n))
      .sort(byName);
  };

  const tables = {
    consts: (list, d) => [
      "| Name | Value | Description |",
      "|------|-------|-------------|",
      ...list.map((n) => `| ${cell(n)} | ${constValue(members, n).replace(/\|/g, "\\|")} | ${d[n]} |`),
    ],
    aliases: (list, d) => [
      "| Name | Type | Description |",
      "|------|------|-------------|",
      ...list.map((n) => {
        const target = [...new Set(aliases.filter((a) => a.name === n).map((a) => a.target))].join("** or **");
        return `| ${cell(n)} | **${target}** | ${d[n]} |`;
      }),
    ],
  };
  const table = (section) => {
    const list = described(section);
    const d = descriptions[section];
    const rows = tables[section]
      ? tables[section](list, d)
      : ["| Name | Description |", "|------|-------------|", ...list.map((n) => `| ${cell(n)} | ${d[n]} |`)];
    return rows.join("\n");
  };

  // The passing cases of fixtures; the failing ones must each be named by a literal marker.
  const listed = new Set();
  const cases = (spec) => {
    const words = spec.trim().split(/\s+/);
    const skip = words.filter((w) => w.startsWith("-")).map((w) => w.slice(1));
    const out = [];
    for (const f of words.filter((w) => !w.startsWith("-"))) {
      listed.add(f);
      const file = path.join(PACKAGE, "Sources", `${f}.twin`);
      if (!existsSync(file)) throw new Error(`${module}: {{cases:${spec}}} names ${f}, which is no fixture`);
      for (const m of read(file).matchAll(/Public Sub (\w+)\(\)/g)) {
        const c = `${f}.${m[1]}`;
        if (!(c in expect) && !skip.includes(m[1])) out.push(c);
      }
    }
    return out.join(", ");
  };

  let page = frame;
  for (const m of frame.matchAll(/^\{\{table:(\w+)\}\}$/gm)) {
    const [line, section] = m;
    if (!SECTIONS.some(([k]) => k === section)) throw new Error(`${module}: frame.md has an unknown table ${line}`);
    const block = table(section);
    page = page.replace(line, () => block);
  }
  page = page.replace(/\{\{cases:([^}]*)\}\}/g, (_, spec) => cases(spec));
  const left = page.match(/\{\{(?!tbdocs:)[^}]*\}\}/g);
  if (left) errors.push(`placeholders left: ${left.join(" ")}`);

  // Every public kind of name the module has is on its page.
  for (const [section] of SECTIONS)
    if (names[section].length && !new RegExp(`^\\{\\{table:${section}\\}\\}$`, "m").test(frame))
      warnings.push(`${section}: ${names[section].length} public names, and the frame has no {{table:${section}}}`);
  for (const kind of ["procedures", "variables"])
    if (names[kind].length) errors.push(`${kind}: ${names[kind].join(" ")}: the writer has no table for them`);

  // A failing case of a listed fixture is named by a literal marker of the frame.
  const marked = new Set(
    [...frame.matchAll(/<!-- test: ([^>]*?) -->/g)].flatMap((m) =>
      m[1].includes("{{") ? [] : m[1].split(",").map((s) => s.trim()),
    ),
  );
  for (const c of Object.keys(expect))
    if (listed.has(c.split(".")[0]) && !marked.has(c))
      errors.push(`${c} fails (expect.json), and no test marker names it`);

  if (errors.length) throw new Error(`${module}:\n  ${errors.join("\n  ")}`);
  return { page, warnings };
}

/** A new module's frame: the tables its kinds of name need, and what to write by hand. */
function scaffoldFrame(module, names, reference) {
  const known = new Set(Object.values(reference.names));
  const g = group(module);
  const where = known.has(g)
    ? `libgit2's reference documents each name in C, under [${header(module)}.h](https://libgit2.org/docs/reference/v${reference.version}/${g}/index.html), and a name below links to its page there.`
    : `libgit2's reference has no page for \`${header(module)}.h\`.`;
  const lines = [
    "---",
    `title: ${module}`,
    "parent: libgit2tB Package",
    `permalink: /tB/Packages/Contributed/libgit2tB/${module}`,
    "has_toc: false",
    "---",
    "",
    `# ${module} module`,
    "{: .no_toc }",
    "",
    "{{todo: one sentence, what the module is for}}",
    "",
    `The declarations of libgit2's header \`${header(module)}.h\`. ${where}`,
    "",
    "* TOC",
    "{:toc}",
    "",
  ];
  for (const [section, heading] of SECTIONS) {
    if (!names[section].length) continue;
    lines.push(`## ${heading}`, "", `{{table:${section}}}`, "");
  }
  lines.push(
    "## See Also",
    "",
    "- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors",
    "- [libgit2tB Package](.) -- the other modules",
    "",
  );
  return lines.join("\n");
}

let parsed;
try {
  parsed = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: {
      check: { type: "boolean" },
      scaffold: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
} catch (e) {
  console.error(`writer: ${e.message}\n${USAGE}`);
  process.exit(2);
}
if (parsed.values.help) {
  console.log(USAGE);
  process.exit(0);
}
const api = JSON.parse(read(SNAPSHOT));
const reference = JSON.parse(read(REFERENCE));

if (parsed.values.scaffold) {
  if (parsed.positionals.length || parsed.values.check) {
    console.error(`writer: --scaffold takes nothing else\n${USAGE}`);
    process.exit(2);
  }
  const modules = api.types
    .filter((t) => t.kind === "module" && t.name.startsWith("git2_"))
    .map((t) => t.name)
    .sort(byName);
  for (const module of modules) {
    const dir = path.join(HERE, module);
    if (existsSync(dir)) continue;
    mkdirSync(dir);
    const { names } = packageNames(api, module);
    writeFileSync(path.join(dir, "frame.md"), scaffoldFrame(module, names, reference));
    const empty = Object.fromEntries(SECTIONS.filter(([s]) => names[s].length).map(([s]) => [s, {}]));
    writeFileSync(path.join(dir, "names.json"), `${JSON.stringify(empty, null, 2)}\n`);
    console.log(`scaffolded ${module}`);
  }
  process.exit(0);
}

const all = readdirSync(HERE, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(path.join(HERE, d.name, "frame.md")))
  .map((d) => d.name);
const unknown = parsed.positionals.filter((m) => !all.includes(m));
if (unknown.length) {
  console.error(`writer: no module ${unknown.join(", ")} here\n${USAGE}`);
  process.exit(2);
}
const expectFile = path.join(PACKAGE, "expect.json");
const expect = existsSync(expectFile) ? (JSON.parse(read(expectFile)).cases ?? {}) : {};
let failed = false;
for (const module of parsed.positionals.length ? parsed.positionals : all) {
  let result;
  try {
    result = modulePage(module, api, expect, reference);
  } catch (e) {
    console.error(e.message);
    failed = true;
    continue;
  }
  for (const w of result.warnings) console.warn(`${module}: ${w}`);
  const out = path.join(DOCS, `${module}.md`);
  const now = existsSync(out) ? read(out) : null;
  if (parsed.values.check) {
    if (now !== result.page) {
      console.log(`${module}: docs/Reference/Contributed/libgit2tB/${module}.md differs`);
      failed = true;
    }
  } else if (now !== result.page) {
    writeFileSync(out, result.page);
    console.log(`wrote docs/Reference/Contributed/libgit2tB/${module}.md`);
  }
}
process.exitCode = failed ? 1 : 0;
