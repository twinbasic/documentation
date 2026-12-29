// A text the site gives in its config: a string, or an anchored link to a
// markdown file in the source tree (WIP.Engine.md, "Where the engine is tied to
// this repository"). `texts.md#title` takes what is under the heading whose id
// is `title`, up to the next heading of the same or a higher level, so a site
// keeps its wording, in one language or several, in pages of its own.
//
// The heading's id is the one the page's own render gives it (render.mjs's
// kramdownSlug), or the id a trailing `{#id}` sets. The text is returned as its
// source has it, trimmed; the caller decides how to escape it.

import { readFileSync } from "node:fs";
import path from "node:path";
import { kramdownSlug } from "./render.mjs";

const LINK = /^([^\s#]+\.md)#([^\s#]+)$/;
const HEADING = /^(#{1,6})[ \t]+(.*?)[ \t#]*$/;
const EXPLICIT_ID = /\s*\{:?\s*#([^\s}]+)[^}]*\}$/;
const FENCE = /^(```|~~~)/;

/**
 * The text `value` stands for.
 *
 * @param {unknown} value  a string, or `<file>.md#<id>`; anything else is returned as it is
 * @param {string} srcRoot the source tree the file's path is relative to
 * @param {string} key     the config key, for the message when the link names nothing
 * @returns {unknown}
 */
export function siteText(value, srcRoot, key) {
  if (typeof value !== "string") return value;
  const link = LINK.exec(value);
  if (!link) return value;
  const [, file, id] = link;
  let source;
  try {
    source = readFileSync(path.join(srcRoot, file), "utf8");
  } catch (err) {
    throw new Error(`${key}: ${value}: cannot read ${file}: ${err.message}`);
  }
  const text = sectionText(source, id);
  if (text === null) throw new Error(`${key}: ${value}: ${file} has no heading with the id ${id}`);
  return text;
}

/** What is under the heading of id `id` in markdown `source`, trimmed, or null. */
export function sectionText(source, id) {
  const lines = source.replace(/^\u{FEFF}/u, "").split(/\r?\n/);
  let start = -1;
  let level = 0;
  let fence = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const f = FENCE.exec(line);
    if (f) fence = fence === null ? f[1] : fence === f[1] ? null : fence;
    if (fence !== null || f) continue;
    const h = HEADING.exec(line);
    if (!h) continue;
    if (start !== -1) {
      if (h[1].length <= level) return lines.slice(start, i).join("\n").trim();
      continue;
    }
    const explicit = EXPLICIT_ID.exec(h[2]);
    const headingId = explicit ? explicit[1] : kramdownSlug(h[2]);
    if (headingId === id) {
      start = i + 1;
      level = h[1].length;
    }
  }
  return start === -1 ? null : lines.slice(start).join("\n").trim();
}
