// Phase 8 WRITE PDF: the book's source, from which the build sets the PDF
// book's volumes on its lanes (tbdocs.mjs: bookAssemble, typesetPlan;
// book/typeset/volumes.mjs), and writes them into the sparse
// `<destRoot>-pdf/` tree.
//
// Two entry points:
//
//   assembleBookSource(pages, staticFiles, site, options)  book.html,
//     assembled in memory and packed for the lanes to share, the file of each
//     picture it names in the source tree, and the plan of the volumes'
//     pieces. Nothing is written: the typesetter reads the book from memory
//     and the pictures from the sources, and holds the book's design and fonts
//     itself (book/typeset/style.mjs, book/fonts/).
//   writeBookTree(bookHtml, imagePaths, staticFiles, destRoot, options)
//     book.html and the pictures it names, written into the PDF tree, for
//     looking at the book's source and checking its links. The writePdf task
//     calls it, and only with --book-html: without it the PDF tree holds the
//     volumes and the book's report alone.
//
// Internal sections:
//
//   §A  Top-level orchestration (the two entry points)
//   §C  Static-file lookup
//   §D  Copy pass (book.html + images)
//   §E  Missing-image reporting (port of pdfify.rb's strict mode)

import { existsSync, promises as fs, readFileSync, statSync } from "node:fs";

import path from "node:path";

import { packBookText } from "../book/typeset/book-source.mjs";
import { assembleBook, bookCoverage, formatBookCoverage } from "./book.mjs";
import { bookChunks, bookPictures } from "./book-typeset.mjs";
import { replaceOutsideCode } from "./code-guard.mjs";
import { WRITE_LIMIT, mkdirRec, runLimited, safeWrite, writeFileMkdirp } from "./write.mjs";

const PDF_SUFFIX = "-pdf";
const LIMIT = WRITE_LIMIT;

// ---------------------------------------------------------------------------
// §A  Top-level orchestration
// ---------------------------------------------------------------------------

/**
 * The book's source, for the lanes that set its volumes.
 *
 * @returns {{ text: SharedArrayBuffer, files: [string, string][], imagePaths: string[],
 *   plan: object, counters: object }} book.html packed (volumes.mjs's packBookText); each
 *   picture's address in it with its file in the source tree; the images it names, relative
 *   to it; the plan (the pictures with their sizes, which the bakes share out, and
 *   bookChunks's pieces, which typesetPlan fans out); and what the summary says
 */
export function assembleBookSource(pages, staticFiles, site, { tolerateMissingImages = false, srcRoot = "" } = {}) {
  checkBookPage(pages);

  const { bookHtml: assembled, imagePaths } = deriveBookOutputs(pages, site, staticFiles);
  const { bookHtml, standIns } = withStandIns(assembled, site.bookData?.stand_ins, srcRoot);
  const staticByDestRel = new Map(staticFiles.map((s) => [s.destRel.replaceAll("\\", "/"), s]));
  const missingPaths = imagePaths.filter((rel) => !staticByDestRel.has(rel.replaceAll("\\", "/")));
  const counters = {
    bookBytes: Buffer.byteLength(bookHtml, "utf8"),
    images: imagePaths.length - missingPaths.length,
    missing: 0,
  };
  reportMissingImages(missingPaths, tolerateMissingImages, counters);

  // A page with no _book.yml entry, or an entry with no page: lines for
  // tbdocs to print under the pdf summary. Warnings, never a failure --
  // the book this build assembled is complete for the manifest it was given.
  counters.coverage = formatBookCoverage(bookCoverage(site.bookData, pages));

  // Each picture's file in the source tree: its address in the book is relative to book.html,
  // which is at the root of the PDF tree, where the static files' paths are relative to.
  const files = [];
  const pictures = bookPictures(bookHtml).map((src) => {
    const file = standIns.get(src) ?? staticByDestRel.get(decodeURIComponent(src).replaceAll("\\", "/"))?.srcPath;
    if (!file) return { src, bytes: 0 };
    files.push([src, file]);
    let bytes = 0;
    try {
      bytes = statSync(file).size;
    } catch {}
    return { src, bytes };
  });
  // ... and each volume's pieces (bookChunks), cut by the weight of their text and pictures.
  const plan = { pictures, ...bookChunks(bookHtml, { pictureBytes: new Map(pictures.map((p) => [p.src, p.bytes])) }) };
  return { text: packBookText(bookHtml), files, imagePaths, plan, counters };
}

/**
 * book.html and the pictures it names, written into the PDF tree (--book-html).
 *
 * @returns {Promise<object>} the counters: `bookBytes`, `html`, `images`, `missing`; with
 *   `check`, `checkBook`: the book and the tree's files, for the link check
 */
export async function writeBookTree(bookHtml, imagePaths, staticFiles, destRoot, { check = false } = {}) {
  if (!destRoot) {
    throw new Error("writeBookTree requires a destRoot");
  }
  const pdfRoot = destRoot + PDF_SUFFIX;
  const staticByDestRel = new Map(staticFiles.map((s) => [s.destRel.replaceAll("\\", "/"), s]));
  const counters = { bookBytes: 0, html: 0, images: 0, missing: 0 };
  const missingPaths = [];

  await Promise.all([
    writePdfBook(bookHtml, pdfRoot, counters),
    copyPdfImages(imagePaths, staticByDestRel, pdfRoot, counters, missingPaths),
  ]);
  counters.missing = missingPaths.length;

  // --check: hand the assembled book and the tree's exact contents to
  // the link check rather than making it read the book back off disk.
  // `missingPaths` are the images that were NOT copied, so they must
  // not appear in the index -- a reference to one is a broken link and
  // the check should say so.
  if (check) {
    const missing = new Set(missingPaths);
    counters.checkBook = {
      html: bookHtml,
      rels: ["book.html", ...imagePaths.filter((r) => !missing.has(r))],
    };
  }
  return counters;
}

// Deps assembly: pure-compute helper. Returns the assembled
// book.html string + the list of relative image paths it references.
//
// Image-path collection is folded into the assembly
// itself (book.mjs's emitChapter populates a Set as it goes), so there
// is no separate pass over book.html looking for images.
function deriveBookOutputs(pages, site, staticFiles) {
  return assembleBook(site, pages, staticFiles);
}

/**
 * The pictures the typesetter cannot read, each with the file that stands for it.
 * `stand_ins:` in _book.yml names a folder, relative to the source tree, that holds a PNG for
 * each such picture at the picture's own path in the site: `img/a.webp` has `img/a.png` there.
 * A picture that gives no size gets the PNG's, which the reader needs: what its pixels take at
 * the density the PNG states, or at the web's 96 to the inch when it states none.
 *
 * @returns {{ bookHtml: string, standIns: Map<string, string> }} the book, and each
 *   picture's address in it with its PNG
 */
export function withStandIns(bookHtml, folder, srcRoot) {
  const standIns = new Map();
  if (!folder) return { bookHtml, standIns };
  const root = path.resolve(srcRoot, String(folder));
  const html = replaceOutsideCode(bookHtml, /<img\b[^>]*?\ssrc="([^"]*)"[^>]*>/g, (tag, address) => {
    const src = address.replaceAll("&quot;", '"').replaceAll("&amp;", "&");
    const file = path.join(root, decodeURIComponent(src).replace(/\.[^./]+$/, ".png"));
    if (/\.(?:png|svg)$/i.test(src) || !existsSync(file)) return tag;
    standIns.set(src, file);
    if (/\swidth="/.test(tag)) return tag;
    const { width, height } = pngSize(readFileSync(file));
    return tag.replace(/^<img/, `<img width="${width}" height="${height}"`);
  });
  return { bookHtml: html, standIns };
}

// A PNG's size in CSS pixels: its pixels, at the density its pHYs chunk states in pixels to
// the metre.
function pngSize(png) {
  const size = { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
  for (let at = 8; at + 8 < png.length; at += 12 + png.readUInt32BE(at)) {
    const type = png.toString("latin1", at + 4, at + 8);
    if (type === "IDAT") break;
    if (type !== "pHYs" || png[at + 16] !== 1) continue;
    const scale = 96 / (png.readUInt32BE(at + 8) * 0.0254);
    return { width: Math.round(size.width * scale), height: Math.round(size.height * scale) };
  }
  return size;
}

// The one `layout: book-combined` page a site may have: book.html's place in the source
// tree, where the docs' links to the combined page once went. The assembly walks
// `site.bookData` directly and needs none, so a site without one is no fault.
function checkBookPage(pages) {
  const matches = pages.filter((p) => p.frontmatter?.layout === "book-combined");
  if (matches.length > 1) {
    const list = matches.map((p) => p.srcRel).join(", ");
    throw new Error(
      `Phase 8: multiple pages with \`layout: book-combined\` found: ${list}. ` + "Only one is supported.",
    );
  }
}

// ---------------------------------------------------------------------------
// §D  Copy pass
// ---------------------------------------------------------------------------

// Write the assembled book.html.
async function writePdfBook(bookHtml, pdfRoot, counters) {
  const dest = path.join(pdfRoot, "book.html");
  await writeFileMkdirp(dest, bookHtml);
  counters.html = 1;
  counters.bookBytes = Buffer.byteLength(bookHtml, "utf8");
  return counters.bookBytes;
}

// Copy every image referenced from book.html to its
// mirrored location under <pdfRoot>/. Missing source paths land in
// missingPaths for the strict-mode reporter.
async function copyPdfImages(imagePaths, staticByDestRel, pdfRoot, counters, missingPaths) {
  await runLimited(imagePaths, LIMIT, async (rel) => {
    const key = rel.replaceAll("\\", "/");
    const staticFile = staticByDestRel.get(key);
    if (!staticFile) {
      missingPaths.push(rel);
      return;
    }
    const dest = path.join(pdfRoot, rel);
    await mkdirRec(path.dirname(dest));
    await safeWrite(dest, () => fs.copyFile(staticFile.srcPath, dest));
    counters.images++;
  });
}

// ---------------------------------------------------------------------------
// §E  Missing-image reporting (port of pdfify.rb's strict mode)
// ---------------------------------------------------------------------------

// Per-path error log, then throw if !tolerateMissingImages.
// Mirrors pdfify.rb's strict mode -- `jekyll build` aborts on a non-zero
// missing count, `jekyll serve` warns only. `--tolerate-missing-images`
// flips the throw to a warning for iterative work.
function reportMissingImages(missingPaths, tolerateMissingImages, counters) {
  counters.missing = missingPaths.length;
  for (const rel of missingPaths) {
    console.error(`pdf: missing image ${rel} (referenced from book.html, not present under source tree)`);
  }
  if (missingPaths.length === 0) return;
  if (tolerateMissingImages) {
    console.warn(
      `pdf: ${missingPaths.length} image reference(s) missing; PDF render will show broken-image placeholders`,
    );
    return;
  }
  throw new Error(
    `pdf: ${missingPaths.length} image reference(s) in book.html missing under source tree -- see error log above`,
  );
}
