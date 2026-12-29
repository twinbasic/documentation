// Phase 2 data loader: reads `_book.yml` from srcRoot and returns
// `{ book: <parsed YAML> }`, or `{}` when the file is absent.
//
// The book's texts (BOOK_TEXTS) may each be a string or an anchored link to a
// markdown file (site-text.mjs); they are resolved here, so the rest of the
// build sees strings.

import { promises as fs } from "node:fs";
import { existsSync } from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { siteText } from "./site-text.mjs";

// The book's title (default: _config.yml's title), the title page's subtitle,
// the introduction to the list of volumes, and the PDF's creator.
export const BOOK_TEXTS = ["title", "subtitle", "volumes_intro", "creator"];

export async function loadData(srcRoot) {
  const f = path.join(srcRoot, "_book.yml");
  if (!existsSync(f)) return {};
  const book = yaml.load(await fs.readFile(f, "utf8"));
  if (book && typeof book === "object") {
    for (const key of BOOK_TEXTS) {
      if (key in book) book[key] = siteText(book[key], srcRoot, `_book.yml ${key}`);
    }
  }
  return { book };
}
