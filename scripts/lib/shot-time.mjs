// The times a picture shows. The IDE writes the time of day into the page where a picture can show
// it: the DEBUG CONSOLE puts one before every line, and the import log's first line says when the
// import started. A picture that shows a real one would change at every retake with nothing else
// changed, so every picture shows a time of the tool's own in its place (owner, 2026-12-18), by the
// page rewrite that shows the tool's folder and the build (shot-shown.mjs, shownTextJs), from before
// a project loads, in the page only.
//
// A shot that wants other times in the console sets them itself, and names them to
// consoleTimePattern so that the rewrite leaves them (the native exception's three lines, which
// come in order a few milliseconds apart).
//
// A running program's window is drawn by Windows, which no page rewrite reaches. The samples that
// show the time (an event log, a clock, a report's header) take it from VBA's Now, so the copy of
// a sample that the tool exports and builds has each Now replaced by SAMPLE_NOW, a date literal,
// before it is built (owner, 2026-12-18: pinSampleClock). The install is never changed, and the
// samples' pages show the install's code.

import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The time every line of the DEBUG CONSOLE shows. */
export const SHOWN_CONSOLE_TIME = "16:41:58.204";

/**
 * What finds a console line's time: a text that is a time and nothing else, as the console writes
 * it before each line (`16:41:58.204`), unless it is one of `keep`. Global, as rootPattern is.
 *
 * @param {string[]} [keep]  times a shot set itself
 * @returns {RegExp}
 */
export const consoleTimePattern = (keep = []) =>
  new RegExp(`^${keep.length ? `(?!(?:${keep.map(escaped).join("|")})$)` : ""}\\d\\d:\\d\\d:\\d\\d\\.\\d{3}$`, "g");

/** The time the import log's first line shows. */
export const SHOWN_IMPORT_TIME = "02-11-26 09:30:00";

/**
 * What finds the import log's start time: the date and time after "Started:" on its line. Global.
 *
 * @returns {RegExp}
 */
export const importTimePattern = () => /(?<=Started:[^\n]*?)\d\d-\d\d-\d\d \d\d:\d\d:\d\d/g;

/** What a sample's Now is replaced by: the console's time, on the day History's edits are made. */
export const SAMPLE_NOW = "#1/9/2026 4:41:58 PM#";

// Now, with or without its empty parentheses, as a word that is not a member of something else
// (`x.Now`), in a piece of code that holds no string or comment.
const NOW = /(?<![\w.])Now\b(\s*\(\s*\))?/g;

/**
 * `code`, twinBASIC source, with each Now outside its strings and comments replaced by
 * SAMPLE_NOW; and how many there were.
 *
 * @param {string} code
 * @returns {{text: string, count: number}}
 */
export function pinNowInCode(code) {
  let count = 0;
  const pin = (piece) =>
    piece.replace(NOW, () => {
      count++;
      return SAMPLE_NOW;
    });
  const text = code
    .split(/(\r?\n)/)
    .map((line) => {
      if (/^\r?\n$/.test(line)) return line;
      // the line in pieces: code, then a string ("..." with "" inside), and so on, up to a comment
      let out = "";
      let code = "";
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === "'") return out + pin(code) + line.slice(i);
        if (ch === '"') {
          let j = i + 1;
          while (j < line.length && !(line[j] === '"' && line[j + 1] !== '"')) j += line[j] === '"' ? 2 : 1;
          out += pin(code) + line.slice(i, j + 1);
          code = "";
          i = j;
          continue;
        }
        code += ch;
      }
      return out + pin(code);
    })
    .join("");
  return { text, count };
}

/**
 * `json`, a designer file (.tbreport, .tbform), with each Now() of an expression a control
 * computes (a value that starts with "=", such as a report's DataField `="Printed: " & Now()`)
 * replaced by SAMPLE_NOW; and how many there were.
 *
 * @param {string} json
 * @returns {{text: string, count: number}}
 */
export function pinNowInDesigner(json) {
  let count = 0;
  const text = json.replace(/"=((?:[^"\\]|\\.)*)"/g, (whole, expr) => {
    // the expression as code: its JSON escapes taken out, pinned, and put back
    const pinned = pinNowInCode(JSON.parse(`"${expr}"`));
    if (!pinned.count) return whole;
    count += pinned.count;
    return JSON.stringify(`=${pinned.text}`);
  });
  return { text, count };
}

/**
 * Replaces each Now in the sources of `tree`, an exported project, by SAMPLE_NOW, in place, and
 * returns how many it replaced.
 *
 * @param {string} tree
 * @returns {number}
 */
export function pinSampleClock(tree) {
  let count = 0;
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const file = path.join(dir, name);
      if (statSync(file).isDirectory()) {
        walk(file);
        continue;
      }
      const pin = /\.twin$/i.test(name) ? pinNowInCode : /\.tb(report|form)$/i.test(name) ? pinNowInDesigner : null;
      if (!pin) continue;
      const before = readFileSync(file, "utf8");
      const after = pin(before);
      if (!after.count) continue;
      writeFileSync(file, after.text);
      count += after.count;
    }
  };
  walk(path.join(tree, "Sources"));
  return count;
}
