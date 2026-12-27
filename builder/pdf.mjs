// Phase 8 WRITE PDF: produce the sparse `<destRoot>-pdf/` tree that the
// book's typesetter (book/typeset/) reads: book.html and the pictures it
// names. The typesetter holds the book's design and its fonts itself
// (book/typeset/style.mjs, book/fonts/), so the tree has no stylesheet and
// no font. The build then sets the volumes from it on its lanes, and writes
// them into the same tree (tbdocs.mjs: typesetPlan; book/typeset/volumes.mjs).
//
// One entry point: writePdf(pages, staticFiles, site, destRoot,
// { tolerateMissingImages }). Its pure-compute half, deriveBookOutputs,
// assembles book.html and lists the images it uses without touching
// disk.
//
// Internal sections:
//
//   §A  Top-level orchestration (writePdf entry point)
//   §C  Static-file lookup
//   §D  Copy pass (book.html + images)
//   §E  Missing-image reporting (port of pdfify.rb's strict mode)

import { promises as fs, statSync } from "node:fs";

import path from "node:path";

import { assembleBook, bookCoverage, formatBookCoverage } from "./book.mjs";
import { bookChunks, bookPictures } from "./book-typeset.mjs";
import { WRITE_LIMIT, mkdirRec, runLimited, safeWrite, writeFileMkdirp } from "./write.mjs";

const PDF_SUFFIX = "-pdf";
const LIMIT = WRITE_LIMIT;

// ---------------------------------------------------------------------------
// §A  Top-level orchestration
// ---------------------------------------------------------------------------

export async function writePdf(
  pages,
  staticFiles,
  site,
  destRoot,
  { tolerateMissingImages = false, check = false } = {},
) {
  if (!destRoot) {
    throw new Error("writePdf requires a destRoot");
  }
  const pdfRoot = destRoot + PDF_SUFFIX;

  resolveBookPage(pages); // existence check; throws if missing or duplicated

  const { bookHtml, imagePaths } = deriveBookOutputs(pages, site, staticFiles);

  const staticByDestRel = new Map(staticFiles.map((s) => [s.destRel.replaceAll("\\", "/"), s]));
  const counters = { bookBytes: 0, html: 0, images: 0, missing: 0 };
  const missingPaths = [];

  await Promise.all([
    writePdfBook(bookHtml, pdfRoot, counters),
    copyPdfImages(imagePaths, staticByDestRel, pdfRoot, counters, missingPaths),
  ]);

  reportMissingImages(missingPaths, tolerateMissingImages, counters);

  // A page with no _book.yml entry, or an entry with no page: lines for
  // tbdocs to print under the pdf summary. Warnings, never a failure --
  // the book this build wrote is complete for the manifest it was given.
  counters.coverage = formatBookCoverage(bookCoverage(site.bookData, pages));
  // The volumes to set, for typesetPlan, read from the book as it was written, and the
  // pictures whose work its bake pieces do ahead, with their files' sizes to share them by.
  const pictures = bookPictures(bookHtml).map((src) => {
    try {
      return { src, bytes: statSync(path.join(pdfRoot, decodeURIComponent(src))).size };
    } catch {
      return { src, bytes: 0 };
    }
  });
  // ... and each volume's pieces (bookChunks), cut by the weight of their text and pictures.
  counters.plan = {
    pictures,
    ...bookChunks(bookHtml, { pictureBytes: new Map(pictures.map((p) => [p.src, p.bytes])) }),
  };

  // --check: hand the assembled book and the tree's exact contents to
  // the link check rather than making it read 6.5 MB back off disk.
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

// Locate the one `layout: book-combined` page. Throws on
// zero or multiple matches. Held for assertion only -- the actual
// assembly walks `site.bookData` directly.
function resolveBookPage(pages) {
  const matches = pages.filter((p) => p.frontmatter?.layout === "book-combined");
  if (matches.length === 0) {
    throw new Error(
      "Phase 8: no page with `layout: book-combined` found. " +
        "Expected docs/book.html with this frontmatter; check the source tree.",
    );
  }
  if (matches.length > 1) {
    const list = matches.map((p) => p.srcRel).join(", ");
    throw new Error(
      `Phase 8: multiple pages with \`layout: book-combined\` found: ${list}. ` + "Only one is supported.",
    );
  }
  return matches[0];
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
