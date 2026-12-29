// book.html as the build shares it with the lanes that set the book's volumes
// (volumes.mjs; builder/pdf.mjs assembles it): its text, packed once, and the file of each
// picture it names. Its own module, so that the build's lanes load it without the typesetter.

import { readFileSync } from "node:fs";

/**
 * book.html as the lanes share it: its text as UTF-16 in a SharedArrayBuffer, so that a
 * piece decodes its own sections and nothing else.
 *
 * @param {string} html
 * @returns {SharedArrayBuffer}
 */
export function packBookText(html) {
  const bytes = Buffer.from(html, "utf16le");
  const sab = new SharedArrayBuffer(bytes.length);
  new Uint8Array(sab).set(bytes);
  return sab;
}

/** The book as the lanes share it: its text (packBookText) and its pictures' files. */
export class BookSource {
  #bytes;
  #files;

  /**
   * @param {{ text: SharedArrayBuffer, files: [string, string][] }} shared the text, and
   *   each picture's address in book.html with the path of its file
   */
  constructor({ text, files }) {
    this.#bytes = new Uint8Array(text);
    this.#files = new Map(files);
  }

  get length() {
    return this.#bytes.length / 2;
  }

  /** The text from `start` to `end`, counted in UTF-16 code units, as String.slice counts. */
  slice(start, end = this.length) {
    return Buffer.from(this.#bytes.slice(2 * start, 2 * end)).toString("utf16le");
  }

  /** The bytes of a picture, by its address in book.html. */
  file(src) {
    const file = this.#files.get(src);
    if (!file) throw new Error("the build has no file for it");
    return readFileSync(file);
  }
}
