// The book's volumes, as the build sets them (builder/tbdocs.mjs: typesetPlan, the
// bakePictures, typesetPiece and joinVolume pieces on the lanes, bookJoin):
//
//   bakePictures({ source, pictures })  draws these of the book's pictures into a
//                                     scratch document, recording their slowest work
//                                     (baked.mjs); gives the records, packed
//   setPiece({ source, plan, chunk, out, edit, baked })  sets one piece of a volume
//                                     (book.mjs's setChunk) from its sections of
//                                     book.html, and writes what it set to `out` for
//                                     the volume's join
//   joinVolume({ source, pdfRoot, plan, v, pieces })  joins a volume's pieces (book.mjs's
//                                     joinChunks), writes its PDF into pdfRoot, and gives
//                                     what bookJoin needs
//   concludeBook(results)             the links between the volumes checked, the
//                                     problems counted, the summary's lines and the
//                                     report written beside the volumes
//
// A piece reads only its own sections, with book.html's head. What needs the whole book
// is the join's: a link from a piece to an id it does not hold (unresolved), an id two
// elements have, and which volume holds an id a link goes to (builder/book-typeset.mjs's
// bookIds). A book the reader refuses is said so by each piece or join that finds it, and
// bookJoin reports each refusal once.
//
// None of them reads book.html from a file: the build assembles it on a lane and shares it
// with every lane (BookSource), with where each picture's file is in the source tree. The
// PDF tree holds the volumes and the report (builder/pdf.mjs).

import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deserialize, serialize } from "node:v8";
import { bookIds } from "../../builder/book-typeset.mjs";
import { loadHighlightTheme } from "../../builder/highlight-theme.mjs";
import { Baked } from "./baked.mjs";
import { readPng } from "./bitmap.mjs";
import { bookVolumes, joinChunks, setChunk } from "./book.mjs";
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

// What every piece on a lane shares: the book's fonts as read, and the syntax colours of
// the site's `highlight:` themes.
let faces = null;
let theme = null;
let themeOf;
const lane = async (highlight = null) => {
  faces ??= new Faces();
  const key = JSON.stringify([highlight?.themes, highlight?.theme_reader]);
  if (theme === null || key !== themeOf) {
    theme = await loadHighlightTheme(highlight);
    themeOf = key;
  }
  return { faces, theme };
};

// Some sections of book.html as a document the reader takes: its head, the sections, its tail.
const part = (source, plan, start, end) =>
  source.slice(0, plan.headEnd) + source.slice(start, end) + source.slice(plan.tailStart);

/**
 * Sets one piece of a volume (book.mjs's setChunk) from its sections of book.html, and
 * writes what it set to `out` (v8's serialize), for joinVolume.
 *
 * @param {object} o
 * @param {import("./book-source.mjs").BookSource} o.source the book
 * @param {{ headEnd: number, tailStart: number }} o.plan where book.html's head ends and its
 *   tail begins (builder/book-typeset.mjs's bookChunks)
 * @param {{ from: number, start: number, end: number, partOpen: boolean, headings: object[],
 *   codes: { base: number, limit: number } }} o.chunk
 *   the piece, as bookChunks plans it
 * @param {string} o.out the file to write what it set to
 * @param {((html: string) => string) | null} [o.edit] a change to its sections before they
 *   are read: the piece with the Build Info page gets its chart this way
 * @param {Baked | null} [o.baked] the pictures' work done ahead (bakePictures)
 * @param {{ themes?: string } | null} [o.highlight] _config.yml's `highlight:`, whose
 *   themes colour the code
 * @returns {Promise<{ refused?: string, ms: number }>}
 */
export async function setPiece({ source, plan, chunk, out, edit = null, baked = null, highlight = null }) {
  const started = performance.now();
  const { faces, theme } = await lane(highlight);
  let html = part(source, plan, chunk.start, chunk.end);
  if (edit) html = edit(html);
  let book;
  try {
    book = readBook(html, { fragment: true });
  } catch (e) {
    if (!(e instanceof BookReadError)) throw e;
    writeFileSync(out, serialize({ refused: e.message }));
    return { refused: e.message, ms: performance.now() - started };
  }
  html = null;
  const picture = (src) => source.file(src);
  const set = setChunk(book, {
    lightPalette: theme.lightPalette,
    pixels: (src) => readPng(picture(src)),
    svg: (src) => picture(src).toString("utf8"),
    faces,
    baked,
    partOpen: chunk.partOpen,
    headings: chunk.headings,
    firstSection: chunk.from + 1,
    codes: chunk.codes,
  });
  // A piece that begins at a title page says the volume's title and file.
  const [volume] = book.sections[0]?.type === "title-page" ? bookVolumes(book) : [];
  writeFileSync(
    out,
    serialize({ ...set, unresolved: book.unresolved, volume, bookTitle: book.title, lang: book.lang }),
  );
  return { ms: performance.now() - started };
}

/**
 * Joins a volume's pieces (book.mjs's joinChunks), in their order, and writes its PDF into
 * the PDF tree. The pieces' files are removed.
 *
 * @param {object} o
 * @param {import("./book-source.mjs").BookSource} o.source the book
 * @param {string} o.pdfRoot the PDF tree, which the volume is written into
 * @param {string | null} [o.siteFolder] a folder of the online tree it is written into as well
 * @param {{ headEnd: number, tailStart: number, creator?: string | null, volumes: object[] }} o.plan
 *   bookChunks's plan, with the PDF's creator (the site's book config)
 * @param {number} o.v the volume, counted from 0
 * @param {string[]} o.pieces the files its pieces wrote (setPiece), in their order
 * @returns {Promise<object>} `{ volume, refused }` where the reader refused the book;
 *   otherwise `{ volume, file, pages, bytes, ms, problems, sections, remote, named }`,
 *   `named` an array
 */
export async function joinVolume({ source, pdfRoot, siteFolder = null, plan, v, pieces }) {
  const started = performance.now();
  faces ??= new Faces();
  const chunks = pieces.map((file) => deserialize(readFileSync(file)));
  for (const file of pieces) rmSync(file, { force: true });
  const refused = [...new Set(chunks.filter((c) => c.refused).map((c) => c.refused))];
  if (refused.length) return { volume: v + 1, refused: refused.join("\n") };
  const ids = bookIds(source.slice(0), DEFAULT_FILE);
  // What the reader refuses in the whole book and a piece cannot see: a link to an id no
  // element has, and an id that two have.
  const refusals = [];
  for (const chunk of chunks)
    for (const { to, problem } of chunk.unresolved) if (!ids.volumeOf.has(to)) refusals.push(problem);
  for (const id of ids.twice)
    if (ids.volumeOf.get(id) === v) refusals.push(`the id "${id}" is on more than one element`);
  if (refusals.length) return { volume: v + 1, refused: new BookReadError(refusals).message };

  const [first] = chunks;
  const volume = first.volume ?? { file: null, title: first.bookTitle };
  const file = volume.file ?? DEFAULT_FILE;
  // The page numbers go on from the last part before the volume until a part of its own begins.
  const before = plan.volumes[v].startPart;
  const startPart = before
    ? (readBook(part(source, plan, before.start, before.end), { fragment: true }).sections[0]?.running ?? "")
    : "";
  const result = joinChunks(chunks, {
    title: volume.title,
    lang: volume.lang ?? first.lang,
    creator: plan.creator ?? null,
    faces,
    elsewhere: (id) => {
      const other = ids.volumeOf.get(id);
      return other !== undefined && other !== v ? ids.files[other] : null;
    },
    startPart,
  });
  writeFileSync(join(pdfRoot, file), result.bytes);
  if (siteFolder !== null) {
    mkdirSync(siteFolder, { recursive: true });
    writeFileSync(join(siteFolder, file), result.bytes);
  }
  if (new Set(ids.files.map((f) => f.toLowerCase())).size < ids.files.length)
    result.problems.push("two volumes of the book name the same file");
  const label = plan.volumes.length > 1 ? `${file}: ` : "";
  return {
    volume: v + 1,
    file,
    pages: result.pageCount,
    bytes: result.bytes.length,
    ms: performance.now() - started,
    problems: result.problems.map((p) => label + p),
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
 * @param {import("./book-source.mjs").BookSource} o.source the book
 * @param {Iterable<string>} o.pictures the pictures' addresses, as book.html gives them;
 *   the build's bakes give a generator that takes each from the others' (takePictures)
 * @returns {Buffer} the records, packed (Baked.pack)
 */
export function bakePictures({ source, pictures }) {
  const baked = new Baked({ record: true });
  const faces = new Faces();
  const doc = new PdfDocument({}, {}, { baked });
  const drawer = new PictureDrawer(doc, faces);
  const file = (src) => source.file(src);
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
 * @param {object[]} results joinVolume's, one for each volume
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
