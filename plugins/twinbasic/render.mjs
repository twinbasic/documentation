// The twinBASIC plug-in's part of a page's render, on the lane that renders it
// (builder/plugins.mjs, render): the headings of each page of the symbol index,
// which symbolPlace reads on the main thread (builder/symbols.mjs, symbolPages)
// and every lane waits for after the last render chunk.

import { headingsOf, isSymbolPage } from "../../builder/symbols.mjs";

export default {
  page(p) {
    if (!isSymbolPage(p) || typeof p.renderedContent !== "string") return undefined;
    return { headings: headingsOf(p.renderedContent) };
  },
};
