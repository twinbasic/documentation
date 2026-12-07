#!/usr/bin/env node
// Changes a .twinproj in place, entry by entry, and leaves every other byte of it as it was.
//
//   node scripts/patch_twinproj.mjs <project> <entry>=<file>... [--drop <entry>]... [--dry-run]
//
// <entry> is a path inside the project with forward slashes, as an export writes it
// (`Sources/MainModule.twin`). `<entry>=<file>` replaces that entry's content with the file's;
// the entry keeps its own line endings, whatever the file has. `--drop <entry>` removes an
// entry, a folder with everything in it. No entry is added: a new one needs flags and
// categories that only the IDE or a pack of a whole tree gives it.
//
// Why not `impexp import`: packing a tree again drops the project's `.meta` (the IDE's editor
// state), writes the entries in another order with their revision numbers reset, and packs
// whatever line endings the working tree has. A pull request that changes one line of a
// shipped sample then changes the whole project file. This tool reads the project with
// impexp's parser, changes the named entries and writes it with impexp's serializer, and it
// first checks that reading and writing the project unchanged gives the same bytes: a project
// that does not round-trip is refused, since the tool could not keep its promise.
//
// Exit codes: 0 written (or, with --dry-run, would be), 1 refused, 2 a usage error.
import { readFileSync, writeFileSync } from "node:fs";
import { parseProject, serializeProject } from "./impexp.mjs";

const USAGE = "usage: node scripts/patch_twinproj.mjs <project> <entry>=<file>... [--drop <entry>]... [--dry-run]";

function fail(code, message) {
  process.stderr.write(`${message}\n`);
  process.exit(code);
}

const args = process.argv.slice(2);
let project;
let dryRun = false;
const replace = [];
const drop = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--dry-run") dryRun = true;
  else if (a === "--drop") {
    if (i + 1 >= args.length) fail(2, `--drop names no entry\n${USAGE}`);
    drop.push(args[++i]);
  } else if (a.startsWith("--")) fail(2, `unknown option ${a}\n${USAGE}`);
  else if (project === undefined) project = a;
  else {
    const eq = a.indexOf("=");
    if (eq <= 0 || eq === a.length - 1) fail(2, `not <entry>=<file>: ${a}\n${USAGE}`);
    replace.push({ entry: a.slice(0, eq), file: a.slice(eq + 1) });
  }
}
if (project === undefined || (!replace.length && !drop.length)) fail(2, USAGE);

let before;
try {
  before = readFileSync(project);
} catch (e) {
  fail(1, `cannot read ${project}: ${e.message}`);
}
let root;
try {
  root = parseProject(before);
} catch (e) {
  fail(1, `${project} is damaged or is not a project file: ${e.message}`);
}
if (Buffer.compare(Buffer.from(serializeProject(parseProject(before))), before) !== 0) {
  fail(1, `${project} does not come back byte for byte when read and written unchanged: refused`);
}

// The entry at a slash path, with its parent, or a refusal naming what is missing.
function find(path) {
  const parts = path.split("/").filter(Boolean);
  let parent = null;
  let node = root;
  for (const part of parts) {
    const next = node.children?.find((c) => c.name === part);
    if (!next) fail(1, `${project} has no entry ${path}`);
    parent = node;
    node = next;
  }
  return { node, parent };
}

for (const { entry, file } of replace) {
  const { node } = find(entry);
  if (node.kind !== "file") fail(1, `${entry} is a folder, not a file`);
  let text;
  try {
    // latin1 keeps every byte as it is: only the line breaks are touched
    text = readFileSync(file).toString("latin1");
  } catch (e) {
    fail(1, `cannot read ${file}: ${e.message}`);
  }
  const eol = node.content.includes(Buffer.from("\r\n")) ? "\r\n" : "\n";
  const content = Buffer.from(text.replace(/\r?\n/g, eol), "latin1");
  console.log(`${entry}: ${node.content.length} -> ${content.length} bytes`);
  node.content = content;
}
for (const entry of drop) {
  const { node, parent } = find(entry);
  parent.children = parent.children.filter((c) => c !== node);
  console.log(`${entry}: removed`);
}

const after = Buffer.from(serializeProject(root));
if (dryRun) console.log(`${project}: would be ${after.length} bytes (was ${before.length}); not written`);
else {
  writeFileSync(project, after);
  console.log(`${project}: ${after.length} bytes (was ${before.length})`);
}
