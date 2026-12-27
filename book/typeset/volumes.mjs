// The book's volumes, as the build sets them (builder/tbdocs.mjs: typesetPlan, the
// typesetVolume pieces on the lanes, bookJoin). Each piece sets one volume from the
// book.html the build wrote, and bookJoin checks the links between the volumes once
// every piece is done.
//
//   bakePictures({ pdfRoot, pictures })  draws these of the book's pictures into a
//                                     scratch document, recording their slowest work
//                                     (baked.mjs); gives the records, packed
//   setVolume({ pdfRoot, v, baked })  sets volume `v` (counted from 0), taking what
//                                     `baked` holds, and writes its PDF into pdfRoot;
//                                     gives what bookJoin needs
//   concludeBook(results)             the links between the volumes checked, the
//                                     problems counted, the summary's lines and the
//                                     report written beside the volumes
//
// Every piece reads the whole book, since a link to a place in another volume needs to
// know which volume has the place. A piece that finds the book refused by the reader
// says so, and bookJoin reports the refusal once.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadHighlightTheme } from "../../builder/highlight-theme.mjs";
import { Baked } from "./baked.mjs";
import { readPng } from "./bitmap.mjs";
import { bookVolumes, typesetBook } from "./book.mjs";
import { Faces } from "./faces.mjs";
import { PdfDocument } from "./pdf.mjs";
import { PictureDrawer } from "./picture.mjs";
import { BookReadError, readBook } from "./read.mjs";

/** The file of a volume whose title page names none. */
export const DEFAULT_FILE = "book.pdf";
/** The report of every problem and of each volume's and section's pages, beside the volumes. */
export const REPORT_FILE = "book-report.json";
// The most kinds of problem the summary lists; the report has them all.
const MAX_PROBLEMS = 40;

/**
 * Sets one volume of the book in `pdfRoot`/book.html and writes its PDF beside it.
 *
 * @param {object} o
 * @param {string} o.pdfRoot the PDF tree: book.html and the pictures it names
 * @param {number} o.v the volume, counted from 0
 * @param {((html: string) => string) | null} [o.edit] a change to book.html before it is
 *   read: the volume with the Build Info page gets its chart this way
 * @param {Baked | null} [o.baked] the pictures' work done ahead (bakePictures)
 * @returns {Promise<object>} `{ volume, refused }` where the reader refused the book;
 *   otherwise `{ volume, file, pages, bytes, ms, problems, sections, remote, named }`,
 *   `named` an array
 */
export async function setVolume({ pdfRoot, v, edit = null, baked = null }) {
  const started = performance.now();
  let html = readFileSync(join(pdfRoot, "book.html"), "utf8");
  if (edit) html = edit(html);
  let book;
  try {
    book = readBook(html);
  } catch (e) {
    if (!(e instanceof BookReadError)) throw e;
    return { volume: v + 1, refused: e.message };
  }
  html = null;
  const volumes = bookVolumes(book).map((vol) => ({ ...vol, file: vol.file ?? DEFAULT_FILE }));
  const volume = volumes[v];
  if (!volume) throw new Error(`typeset: volume ${v + 1}, and the book has ${volumes.length}`);
  const problems = [];
  const files = new Set(volumes.map((vol) => vol.file.toLowerCase()));
  if (files.size < volumes.length) problems.push("two volumes of the book name the same file");
  // The volume a section is in, counted from 0, by its number counted from 0.
  const volumeOf = (at) => volumes.findIndex((vol) => at + 1 >= vol.from && at + 1 <= vol.to);
  const theme = await loadHighlightTheme();
  // A picture's address in the book is relative to book.html.
  const picture = (src) => readFileSync(join(pdfRoot, decodeURIComponent(src)));
  const result = typesetBook(book, {
    lightPalette: theme.lightPalette,
    pixels: (src) => readPng(picture(src)),
    svg: (src) => picture(src).toString("utf8"),
    sections: volumes.length === 1 ? null : { from: volume.from, to: volume.to },
    partial: false,
    elsewhere: (id) => {
      const at = book.ids.get(id);
      const other = at == null ? -1 : volumeOf(at);
      return other >= 0 && other !== v ? volumes[other].file : null;
    },
    title: volume.title,
    faces: new Faces(),
    baked,
  });
  writeFileSync(join(pdfRoot, volume.file), result.bytes);
  const label = volumes.length > 1 ? `${volume.file}: ` : "";
  return {
    volume: v + 1,
    file: volume.file,
    pages: result.pageCount,
    bytes: result.bytes.length,
    ms: performance.now() - started,
    problems: [...problems, ...result.problems.map((p) => label + p)],
    sections: result.sections.map((s) => ({ ...s, volume: v + 1 })),
    remote: result.remote,
    named: [...result.named],
  };
}

/**
 * Draws pictures of the book into a scratch document, as a volume draws them, so as to
 * record their slowest work; the document is thrown away. A picture that cannot be read or
 * drawn is left to the volume, which reports it.
 *
 * @param {object} o
 * @param {string} o.pdfRoot the PDF tree
 * @param {string[]} o.pictures the pictures' addresses, as book.html gives them
 * @returns {Buffer} the records, packed (Baked.pack)
 */
export function bakePictures({ pdfRoot, pictures }) {
  const baked = new Baked({ record: true });
  const faces = new Faces();
  const doc = new PdfDocument({}, {}, { baked });
  const drawer = new PictureDrawer(doc, faces);
  const file = (src) => readFileSync(join(pdfRoot, decodeURIComponent(src)));
  for (const src of pictures) {
    try {
      if (/\.svg$/i.test(src)) drawer.draw(file(src).toString("utf8"), () => {});
      else doc.image(src, () => readPng(file(src)));
    } catch {
      // the volume that shows it reports it
    }
  }
  return baked.pack();
}

/**
 * Checks the links between the volumes, writes the report into `pdfRoot` and gives the
 * summary.
 *
 * @param {object[]} results setVolume's, one for each volume
 * @param {{ pdfRoot: string }} o
 * @returns {{ failed: boolean, lines: string[] }} `failed` where the reader refused the
 *   book or there is any problem; `lines` the summary, the problems after it
 */
export function concludeBook(results, { pdfRoot }) {
  const written = [...results].sort((a, b) => a.volume - b.volume);
  const refused = [...new Set(written.filter((w) => w.refused).map((w) => w.refused))];
  if (refused.length)
    return { failed: true, lines: ["the reader refused the book; no volume was written", ...refused] };

  const problems = written.flatMap((w) => w.problems);
  const pageCount = written.reduce((n, w) => n + w.pages, 0);
  // Each link to another file must find its destination there.
  if (written.length > 1) {
    const namedIn = new Map(written.map((w) => [w.file, new Set(w.named)]));
    for (const w of written) {
      for (const { id, file } of w.remote) {
        if (!namedIn.get(file)?.has(id))
          problems.push(`${w.file}: a link goes to "#${id}" in ${file}, which has no such destination`);
      }
    }
  }

  const report = {
    pages: pageCount,
    volumes: written.map(({ volume, file, pages }) => ({ volume, file, pages })),
    problems,
    sections: written.flatMap((w) => w.sections),
  };
  writeFileSync(join(pdfRoot, REPORT_FILE), `${JSON.stringify(report, null, 1)}\n`);

  const mb = written.reduce((n, w) => n + w.bytes, 0) / 1e6;
  const lines = [
    `${pageCount} pages in ${written.length} volume${written.length === 1 ? "" : "s"}, ${mb.toFixed(1)} MB`,
    ...written.map(
      (w) => `  ${w.file}: ${w.pages} pages, ${(w.bytes / 1e6).toFixed(1)} MB, set in ${(w.ms / 1000).toFixed(1)} s`,
    ),
  ];
  if (problems.length) {
    const counts = new Map();
    for (const p of problems) counts.set(p, (counts.get(p) ?? 0) + 1);
    const shown = [...counts].slice(0, MAX_PROBLEMS);
    lines.push(`${problems.length} problems:`);
    for (const [problem, n] of shown) lines.push(`  ${problem}${n > 1 ? `  (${n} times)` : ""}`);
    if (counts.size > shown.length) lines.push(`  ... and ${counts.size - shown.length} more kinds`);
    lines.push(`  ${REPORT_FILE} beside the volumes has them all.`);
  }
  return { failed: problems.length > 0, lines };
}
