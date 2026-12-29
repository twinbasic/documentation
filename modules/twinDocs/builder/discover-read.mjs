// The part of discover that opens files: a page's frontmatter split off and
// parsed into the page object every later phase consumes, a static file's
// size, and a picture pair's dimensions. Apart from discover.mjs so that a lane
// can run it after loading no more than this, the YAML parser and paths.mjs
// (the first stage of a lane's boot, cpu-worker.mjs): discover.mjs itself
// loads the glob library, which only the main thread needs.
//
// Everything here is synchronous. A lane has nothing else to do while it
// reads, and several lanes reading at once is what makes it parallel; the
// asynchronous calls would all queue on libuv's one pool of four threads.

import { closeSync, openSync, readFileSync, readSync, statSync } from "node:fs";
import path from "node:path";

import { parseFrontmatter, unquotedHashValues } from "../lib/frontmatter.mjs";
import { permalinkToDestPath } from "./paths.mjs";

export const PAGE_EXT = /\.(md|html)$/i;
const IMAGE_SCOPE = /(^|\/)Images\//;

export const toPosix = (p) => p.replace(/\\/g, "/");

/**
 * One piece of the source tree (discover.mjs, cutPieces), read one file after
 * the other. Every path is relative to `srcRoot`.
 *
 * @param {string} srcRoot
 * @param {object} piece
 * @param {string[]} piece.pageRels  .md and .html files
 * @param {{ src: string, dest: string, folder: object }[]} [piece.pageFiles]  the same from
 *   outside the tree (discover.mjs, listSourceFolders): `dest` is the page's `srcRel`
 * @param {string[]} piece.statSrcs  static files to size
 * @param {[string, string][]} piece.pairs  a light picture's file and its dark picture's
 * @returns {{ pages: object[], plain: { src: string, srcRel: string, size: number }[],
 *   warnings: string[], sizes: number[], pairSizes: (number[] | null)[] }}
 *   the pages among `pageRels` and `pageFiles`; the files among them with no
 *   frontmatter (`plain`, which are static files), each with its size; the warnings to
 *   print; the size of each of `statSrcs`; and for each of `pairs`
 *   [lightW, lightH, darkW, darkH], or null when either is no PNG
 */
export function readPiece(srcRoot, { pageRels, pageFiles = [], statSrcs, pairs }) {
  const pages = [];
  const plain = [];
  const warnings = [];
  for (const { src, dest, folder } of [...pageRels.map((rel) => ({ src: rel, dest: rel })), ...pageFiles]) {
    const file = path.join(srcRoot, src);
    // A message about the frontmatter names the file by where it is.
    const parsed = readFrontmatter(readFileSync(file, "utf8"), src, warnings);
    if (parsed) pages.push({ ...buildPage(file, dest, parsed), ...(folder && { folder }) });
    // .md/.html without frontmatter falls through to static treatment.
    else plain.push({ src, srcRel: toPosix(dest), size: statSync(file).size });
  }
  const sizes = statSrcs.map((src) => statSync(path.resolve(srcRoot, src)).size);
  const pairSizes = pairs.map(([light, dark]) => {
    const l = pngSize(path.resolve(srcRoot, light));
    const d = pngSize(path.resolve(srcRoot, dark));
    return l && d ? [...l, ...d] : null;
  });
  return { pages, plain, warnings, sizes, pairSizes };
}

/**
 * The pages' text (`rawContent`) as UTF-8 in one SharedArrayBuffer, for the
 * lanes that render them (tbdocs.mjs: discover broadcasts it, and a render
 * chunk's payload names where each page's text is instead of holding it). The
 * lane that read the pages packs them, so the main thread never turns the
 * site's text into JSON for the chunks.
 *
 * @param {{ rawContent: string }[]} pages
 * @returns {{ sab: SharedArrayBuffer, spans: number[] }} `spans` holds each
 *   page's offset and length in bytes, two numbers a page, in the pages' order
 */
export function packPageText(pages) {
  const spans = [];
  let total = 0;
  for (const page of pages) {
    const length = Buffer.byteLength(page.rawContent, "utf8");
    spans.push(total, length);
    total += length;
  }
  const sab = new SharedArrayBuffer(total);
  const bytes = Buffer.from(sab);
  for (const [i, page] of pages.entries()) bytes.write(page.rawContent, spans[2 * i], spans[2 * i + 1], "utf8");
  return { sab, spans };
}

/** One page's text, from what packPageText packed. */
export function pageText(sab, offset, length) {
  return Buffer.from(sab, offset, length).toString("utf8");
}

// A picture file's width and height in pixels, from its header: a PNG's, or a WebP's canvas
// (an animation's frame; theme-pictures.mjs), when the file has the extended header an
// animation always has or is a still lossless one. Null for any other file.
function pngSize(file) {
  const fd = openSync(file, "r");
  try {
    const b = Buffer.alloc(30);
    const bytesRead = readSync(fd, b, 0, 30, 0);
    if (bytesRead >= 30 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") {
      const kind = b.toString("latin1", 12, 16);
      // VP8X: the canvas's width and height less one, three bytes each
      if (kind === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
      // VP8L: a signature byte, then 14 bits of each less one
      if (kind === "VP8L" && b[20] === 0x2f) {
        const bits = b.readUInt32LE(21);
        return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
      }
      return null;
    }
    if (bytesRead < 24 || b.toString("latin1", 12, 16) !== "IHDR") return null;
    return [b.readUInt32BE(16), b.readUInt32BE(20)];
  } finally {
    closeSync(fd);
  }
}

// Every .md and .html passes through here, and `parseFrontmatter` drops a
// leading BOM, so a page an editor saved with one is still a page rather than
// a static asset served as raw markdown.
//
// `contentLine` is the file's 1-based line on which `content` starts, so a
// message about a line of the content can name the line of the file. The
// content is the text after the frontmatter block, so the lines before it are
// the lines of the block.
//
// A value left unquoted that ends in `#` is warned about, not refused: YAML
// drops a `#` after a space as a comment, so `title: Input #` titles the page
// `Input`, while `lang: C#` is read as written. Quoting the value keeps the `#`
// and silences the warning either way. The warning goes into `warnings`, for
// the main thread to print.
function readFrontmatter(raw, srcRel, warnings) {
  let parsed;
  try {
    parsed = parseFrontmatter(raw);
  } catch (err) {
    throw new Error(`Failed to parse frontmatter in ${srcRel}: ${err.message}`);
  }
  if (!parsed) return null;
  for (const { line, text } of unquotedHashValues(raw)) {
    warnings.push(
      `discover: ${srcRel}:${line}: an unquoted value ends in #, and YAML drops a # after a space as a comment; quote the value to keep it: ${text.trim()}`,
    );
  }
  const { data, content } = parsed;
  const block = raw.slice(0, raw.length - content.length);
  return { data, content, contentLine: (block.match(/\r\n?|\n/g) ?? []).length + 1 };
}

function buildPage(srcPath, srcRel, { data, content, contentLine }) {
  const srcRelPosix = toPosix(srcRel);
  const ext = path.extname(srcRel).toLowerCase();
  const permalink = computePermalink(data.permalink, srcRelPosix);
  const destPath = permalinkToDestPath(permalink);
  return {
    srcPath,
    srcRel: srcRelPosix,
    ext,
    frontmatter: data,
    rawContent: content,
    contentLine,
    permalink,
    destPath,
    layoutDefault: data.layout === undefined || data.layout === null,
    imageScope: IMAGE_SCOPE.test(srcRelPosix),
  };
}

function computePermalink(fmPermalink, srcRelPosix) {
  if (typeof fmPermalink === "string" && fmPermalink.length > 0) {
    return fmPermalink;
  }
  return "/" + srcRelPosix.replace(PAGE_EXT, "") + ".html";
}
