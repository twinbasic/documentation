// Writes names.json beside this file: each name that libgit2's reference documents for the version
// the package declares, with the group (the header) whose page holds it. The writer links a name's
// cell to https://libgit2.org/docs/reference/v<version>/<group>/<name>.html.
//
// The list is the reference site's own search index, one file for the version, so no page of the
// reference is read. Run it when the section moves to a package made from another libgit2.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const HERE = import.meta.dirname;
const OUT = path.join(HERE, "names.json");

const USAGE = `usage: node reference.mjs [--version <v>]

Writes names.json from libgit2's search index of reference version <v> (default 1.9.1, the
libgit2 the package declares).

Exit codes: 0 done, 1 the index could not be read, 2 the command line was refused.`;

async function main() {
  let parsed;
  try {
    parsed = parseArgs({
      args: process.argv.slice(2),
      options: { version: { type: "string" }, help: { type: "boolean", short: "h" } },
    });
  } catch (e) {
    console.error(`reference: ${e.message}\n${USAGE}`);
    return 2;
  }
  if (parsed.values.help) {
    console.log(USAGE);
    return 0;
  }
  const version = parsed.values.version ?? "1.9.1";
  const url = `https://libgit2.org/docs/search-index/v${version}.json`;
  const response = await fetch(url);
  if (!response.ok) {
    console.error(`reference: ${url}: HTTP ${response.status}`);
    return 1;
  }
  // A MiniSearch index: storedFields holds each document's name, group and kind.
  const index = await response.json();
  const groups = {};
  for (const d of Object.values(index.storedFields ?? {})) {
    if (!d.name || !d.group) continue;
    if (groups[d.name] && groups[d.name] !== d.group) {
      console.error(`reference: ${d.name} is in two groups, ${groups[d.name]} and ${d.group}`);
      return 1;
    }
    groups[d.name] = d.group;
  }
  const names = Object.fromEntries(Object.entries(groups).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  writeFileSync(OUT, `${JSON.stringify({ version, names }, null, 1)}\n`);
  console.log(`wrote ${path.relative(process.cwd(), OUT)}: ${Object.keys(names).length} names of ${version}`);
  return 0;
}

process.exitCode = await main();
