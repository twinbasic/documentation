// The folder shoot_docs.mjs keeps its projects, builds and packages in, and the name the pictures
// show for it. Nothing writes at a drive's root (WIP.md, "Nothing writes outside the cloned
// repository and the temp folder"), so the real folder is in the temp folder, and a path a picture
// shows is a virtual one: the page's text is rewritten at the capture. The folder is named for the
// process, so that two runs never share one; under Drover the temp folder is the job's own, and is
// emptied with the job.
//
// The rewrite is in shot-shown.mjs. Beside it there is a guard (holdsRoot), as for the Windows user
// name: a picture whose page, SVG or window still holds the real folder fails.

import { tmpdir } from "node:os";
import path from "node:path";
import { showAll } from "./shot-shown.mjs";

/** The real folder, this process's own. */
export const TOOL_ROOT = path.join(tmpdir(), "tbshots", String(process.pid));

/** The name a picture shows for it. No such folder exists. */
export const SHOWN_ROOT = "C:\\tbshots";

const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * What finds `root` in text: in any case, with either slash or a doubled one (a path in JSON)
 * between its parts, and not a longer name that starts with it. A part that starts with a dot may
 * have no slash before it: Markdown reads a backslash before a dot as an escape, and the import
 * log is Markdown. Global, so use it with `replace` or `search`, which ignore its lastIndex.
 *
 * @param {string} root
 * @returns {RegExp}
 */
export const rootPattern = (root) => {
  const parts = root.split(/[\\/]+/).filter(Boolean);
  const body = parts.map((p, i) => (i === 0 ? "" : p.startsWith(".") ? "[\\\\/]*" : "[\\\\/]+") + escaped(p));
  return new RegExp(`${body.join("")}(?![\\w-])`, "gi");
};

/**
 * `text` with each place `pattern` finds shown as `shown`: showAll with one rewrite, which is what
 * the page applies.
 *
 * @param {string} text
 * @param {RegExp} pattern  from rootPattern
 * @param {string} shown
 * @returns {string}
 */
export const showRoot = (text, pattern, shown) => showAll(text, [[pattern, shown]]);

/**
 * Whether `text` holds what `pattern` finds, an embedded image's bytes left out.
 *
 * @param {string} text
 * @param {RegExp} pattern  from rootPattern
 * @returns {boolean}
 */
export const holdsRoot = (text, pattern) => text.replace(/;base64,[A-Za-z0-9+/=]+/g, ";base64,").search(pattern) >= 0;
