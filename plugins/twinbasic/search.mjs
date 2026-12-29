// What the search joins onto its entries of the symbol index (builder/plugins.mjs,
// searchSymbols): each symbol's name, container and URL, and whether a reader who
// types the name most likely wants this one (`primary`), which the client ranks first
// (WIP.Search.md, "Reader intent").
//
// Primary is the first of the reader-intent tiers: a type -- a page of its own -- or a
// language element, meaning a statement, keyword, operator, attribute or directive
// outside any package, or a procedure or property of a *module*, such as the Strings
// module's Left. Class members and enum constants are the lower tiers.
// eval/search_quality.mjs's `intentTier` states the same rule independently, as the
// ground truth this is measured against.

const TYPE_KINDS = new Set(["class", "module", "interface", "enum", "control", "object", "type", "package"]);
const LANGUAGE_KINDS = new Set(["statement", "keyword", "operator", "attribute", "directive"]);
const MODULE_MEMBER_KINDS = new Set(["function", "property", "sub", "method"]);

function isPrimary(s, moduleNames) {
  if (TYPE_KINDS.has(s.kind)) return true;
  if (LANGUAGE_KINDS.has(s.kind)) return s.package == null;
  return MODULE_MEMBER_KINDS.has(s.kind) && Boolean(s.container) && moduleNames.has(s.container.toLowerCase());
}

/**
 * The symbol index's symbols (plugins/twinbasic/symbols.mjs, deriveSymbolIndex) as searchEntries
 * takes them, in their order. New objects: symbols.json is written from the index's own.
 */
export function searchNames(symbols) {
  const moduleNames = new Set();
  for (const s of symbols) if (s.kind === "module") moduleNames.add(s.name.toLowerCase());
  return symbols.map((s) => ({
    name: s.name,
    container: s.container,
    url: s.url,
    primary: isPrimary(s, moduleNames),
  }));
}
