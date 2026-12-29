// What the recorded command-line cases of scripts/check_cli.mjs are made with: the
// messages of lib/cli.mjs that several tools print, and buildCases, which turns
// tables of cases into the list the gate runs. The engine's tables are in
// cli-cases.mjs, a site's in the module its twindocs.site.mjs names (`cliCases`).
//
// A table is `{ root, prefix, cases, helpTools, refusals, badValues }`:
//
//   root       the folder the table's tools are named from: the engine's own, or
//              the repository root for a site's.
//   prefix     what the usage texts put before a tool's name: the engine's folder
//              from the repository root, since that is where a command is typed; ""
//              for a site's. The cases name every tool from `root`.
//   cases      each `{ tool, args, exit, stdout, stderr, files }`; check_cli.mjs's
//              opening comment says what a case asserts and which invocations
//              belong here. A case that needs a file in its folder lists it in
//              `files`, as `{ name: content }`.
//   helpTools  every tool, with the start of its usage text where that is not
//              `usage: node <tool>`: an older text that opens otherwise, or one
//              that names the tool without its folder. Every tool prints its usage
//              on stdout and exits 0 for --help and for -h, so each is a case, the
//              two forms alike, unless `cases` already holds it.
//   refusals   every tool, `tool: [option, extras]`, the option given as
//              `--option=`, or null for a tool with no value option. Every tool
//              refuses an unknown flag and an empty value at the parse, so each has
//              a case for the first and, where it has a value option, for the
//              second. Both exit 2, print the refusal on stderr and nothing on
//              stdout. `prefix` is the text a tool puts before its message, and
//              `args` replaces `--bogus` where the tool must never get further
//              than the parse. A case `cases` already holds, the same tool with the
//              same arguments, is not added again.
//   badValues  a value a tool reads after the parse, and checks straight after it:
//              a number, a regular expression, a URL, a date, a choice, an option
//              that excludes another. Each is refused before the tool starts
//              anything, so the case leaves its folder empty. badValueTable makes
//              the list. The value that shows each rule is the one given: a word, 0,
//              a fraction, a value past the largest allowed, or `--x=-1`, the form
//              that reaches the check (a separate -1 is refused by the parse as a
//              missing value).
//   ownExitTable  the tools whose usage does not end in the one table of exit codes
//              the others share, if any.

/** `text` as a regular expression that matches it alone. */
export const literal = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

/** A `badValues` list, and the function that adds to it: `bad(tool, args, stderr, exit = 2)`. */
export function badValueTable() {
  const badValues = [];
  const bad = (tool, args, stderr, exit = 2) => badValues.push({ tool, args, exit, stderr });
  return { badValues, bad };
}

// The message, then the opening of the tool's usage; `blank` when the tool puts
// an empty line between them.
export const thenUsage = (message, tool, blank = false) =>
  new RegExp(`^${literal(message)}\\n${blank ? "\\n" : ""}usage: node ${literal(tool)} `);
export const NOT_PORT = (v) => `--port expects a whole number from 1 to 65535, got: ${v}`;
export const NOT_COUNT = (option, v) => `${option} expects a whole number of at least 1, got: ${v}`;
export const NOT_WHOLE = (option, v) => `${option} expects a whole number of at least 0, got: ${v}`;
export const NOT_ABOVE_ZERO = (option, v) => `${option} expects a number greater than 0, got: ${v}`;
export const NOT_URL = (option, v) => `${option} expects an absolute http or https URL, got: ${v}`;
export const REGEX_REASON = (option, v) =>
  new RegExp(`^${literal(`${option} expects a regular expression, got: ${v} (`)}.+\\)\\n$`);

/**
 * The cases of every table given, as `{ CASES, LEAVES_EMPTY, rootOf, prefixOf }`:
 * `rootOf(tool)` is the folder the tool is named from, `prefixOf(tool)` what its usage
 * text puts before that name, and LEAVES_EMPTY holds
 * the ones whose folder must still be empty afterwards, as for a help request. A
 * refusal starts no IDE or browser and writes nothing, and a tool that read the flag
 * as a folder name would create one. Throws where a table's helpTools and refusals
 * do not name the same tools.
 */
export function buildCases(tables) {
  const CASES = tables.flatMap((t) => t.cases);
  const LEAVES_EMPTY = new Set();
  const sameArgs = (c, tool, args) =>
    c.tool === tool && c.args.length === args.length && c.args.every((a, i) => a === args[i]);

  for (const { helpTools, ownExitTable = [] } of tables) {
    for (const [tool, start] of Object.entries(helpTools)) {
      const opening = start ? literal(start) : `${literal(`usage: node ${tool}`)}[ \\n]`;
      for (const flag of ["--help", "-h"]) {
        if (CASES.some((c) => sameArgs(c, tool, [flag]))) continue;
        CASES.push({ tool, args: [flag], exit: 0, stdout: new RegExp(`^${opening}`) });
      }
      if (ownExitTable.includes(tool)) continue;
      CASES.find((c) => sameArgs(c, tool, ["--help"])).exitCodes = true;
    }
  }

  for (const { helpTools, refusals } of tables) {
    for (const tool of Object.keys(helpTools)) {
      if (!(tool in refusals)) throw new Error(`helpTools names ${tool}, which refusals does not`);
    }
    for (const [tool, [option, { exit = 2, prefix = "", args, empty } = {}]] of Object.entries(refusals)) {
      if (!(tool in helpTools)) throw new Error(`refusals names ${tool}, which helpTools does not`);
      const wanted = [
        { args: args ?? ["--bogus"], stderr: new RegExp(`^${literal(`${prefix}unknown option: --bogus\n`)}`) },
      ];
      if (option)
        wanted.push({
          args: empty ?? [`--${option}=`],
          stderr: new RegExp(`^${literal(`${prefix}--${option} needs a non-empty value\n`)}`),
        });
      for (const w of wanted) {
        const held = CASES.find((c) => sameArgs(c, tool, w.args));
        if (held) LEAVES_EMPTY.add(held);
        else {
          const made = { tool, args: w.args, exit, stderr: w.stderr };
          CASES.push(made);
          LEAVES_EMPTY.add(made);
        }
      }
    }
  }

  for (const { badValues } of tables) {
    for (const made of badValues) {
      CASES.push(made);
      LEAVES_EMPTY.add(made);
    }
  }
  const roots = new Map(tables.flatMap((t) => Object.keys(t.helpTools).map((tool) => [tool, t])));
  for (const { tool } of CASES) if (!roots.has(tool)) throw new Error(`a case names ${tool}, which helpTools does not`);
  return {
    CASES,
    LEAVES_EMPTY,
    rootOf: (tool) => roots.get(tool).root,
    prefixOf: (tool) => roots.get(tool).prefix ?? "",
  };
}
