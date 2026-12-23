// The book's fonts by family, weight and style: the static instances under book/fonts/,
// read when first asked for.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Font } from "./font.mjs";

const FONT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "fonts");

// family -> the stem of its files
const FAMILIES = {
  "Source Serif 4": "source-serif-4",
  Inter: "inter",
  "Cascadia Mono": "cascadia-mono",
};

export class Faces {
  #fonts = new Map();

  constructor(dir = FONT_DIR) {
    this.dir = dir;
  }

  #file(family, weight, italic) {
    const stem = FAMILIES[family];
    if (!stem) throw new Error(`the book has no font family "${family}"`);
    return join(this.dir, `${stem}-${weight}${italic ? "-italic" : ""}.ttf`);
  }

  /** Whether the book has an instance of a family at a weight, upright or italic. */
  has(family, weight = 400, italic = false) {
    return this.#fonts.has(`${family}|${weight}|${italic}`) || existsSync(this.#file(family, weight, italic));
  }

  /**
   * The font of a family at a weight, upright or italic. A face the book has no
   * instance of is an error, not a nearby weight: the layout sets text only in what
   * it can embed.
   *
   * @returns {Font}
   */
  get(family, weight = 400, italic = false) {
    const key = `${family}|${weight}|${italic}`;
    let font = this.#fonts.get(key);
    if (!font) {
      const file = this.#file(family, weight, italic);
      if (!existsSync(file)) {
        throw new Error(
          `the book has no instance of ${family} at weight ${weight}${italic ? " italic" : ""}: ` +
            "add it to FAMILIES in scripts/build_book_fonts.py and run the script",
        );
      }
      font = new Font(readFileSync(file));
      this.#fonts.set(key, font);
    }
    return font;
  }
}
