// Reads the twinBASIC IDE's own colour themes for the site's highlighting:
// _config.yml's `highlight.theme_reader` names this module, and `highlight.themes`
// the folder of Light.theme and Dark.theme, copied unchanged from an install.
// builder/highlight-theme.mjs says what a reader returns.

import { promises as fs } from "node:fs";
import path from "node:path";

const FILES = ["Light.theme", "Dark.theme"];

const PROPERTY_LINE = /^([A-Za-z][A-Za-z0-9_]*)\s*:\s*(.+?)\s*;?\s*$/;
const SYMBOL_PROP = /^(Symbol[A-Za-z]+?)(Color|FontStyle|FontWeight|TextDecoration)$/;
const COMMENT_RE = /\/\*[\s\S]*?\*\//g;

const CSS_PROP = {
  Color: "color",
  FontStyle: "font-style",
  FontWeight: "font-weight",
  TextDecoration: "text-decoration",
};

// TextMate scope prefix -> the kind of code the IDE's themes colour, as their
// property names begin. More-specific scopes precede their parents: the first
// prefix that matches a scope decides.
//
// Scopes the IDE theme does not name (plain punctuation, generic
// identifiers, illegal tokens, HTML tag names) are absent here; tokens
// matching only those emit no <span> wrap and inherit the default text
// colour from the surrounding .highlight rule.
// biome-ignore format: a table, one entry per line
const SCOPES = [
  ["punctuation.line-continuation",  "SymbolContinuationCharacter"],
  ["constant.language.boolean",      "SymbolLiteralBoolean"],
  ["constant.language.empty",        "SymbolLiteralEmpty"],
  ["constant.language.nothing",      "SymbolLiteralNothing"],
  ["constant.language.null",         "SymbolLiteralNull"],
  ["constant.numeric",               "SymbolLiteralNumeric"],
  ["constant.other.date",            "SymbolLiteralDate"],
  ["comment.block.preprocessor",     "SymbolConditionalCompilationDirective"],
  ["comment.line",                   "SymbolComment"],
  ["comment.block",                  "SymbolComment"],
  ["meta.preprocessor",              "SymbolConditionalCompilationDirective"],
  ["keyword.declaration",            "SymbolKeyword"],
  ["keyword.operator.word",          "SymbolNamedOperator"],
  ["keyword.operator",               "SymbolOperator"],
  ["keyword.control",                "SymbolKeyword"],
  ["keyword",                        "SymbolKeyword"],
  ["storage.type.function.arrow",    "SymbolOperator"],
  ["storage.type.function",          "SymbolKeyword"],
  ["storage.modifier",               "SymbolKeyword"],
  ["storage.type",                   "SymbolBuiltInDataType"],
  ["entity.name.function",           "SymbolFunction"],
  ["entity.name.type",               "SymbolClass"],
  ["entity.name.namespace",          "SymbolModule"],
  ["entity.other.attribute-name",    "SymbolAttribute"],
  ["variable",                       "SymbolVariable"],
  ["support.function",               "SymbolClass"],
  ["string.escape",                  "SymbolLiteralString"],
  ["string.quoted.double",           "SymbolLiteralString"],
];

function parseTheme(text) {
  const stripped = text.replace(COMMENT_RE, "");
  const result = new Map();
  for (const rawLine of stripped.split(/\r?\n/)) {
    const m = PROPERTY_LINE.exec(rawLine.trim());
    if (!m) continue;
    const name = m[1];
    const value = m[2].trim().replace(/;\s*$/, "").trim();
    if (!value) continue; // empty `Name: ;` = inherit-from-parent, skip
    result.set(name, value);
  }
  return result;
}

// Each kind of code with the CSS properties the theme gives it.
function symbolProps(theme) {
  const grouped = new Map();
  for (const [name, value] of theme) {
    const m = SYMBOL_PROP.exec(name);
    if (!m) continue;
    const [, kind, prop] = m;
    if (!grouped.has(kind)) grouped.set(kind, {});
    grouped.get(kind)[CSS_PROP[prop]] = value;
  }
  return grouped;
}

export default async function readIdeThemes(dir) {
  const [light, dark] = await Promise.all(
    FILES.map(async (file) => symbolProps(parseTheme(await fs.readFile(path.join(dir, file), "utf8")))),
  );
  return { name: "twinBASIC", files: FILES, scopes: SCOPES, light, dark };
}
