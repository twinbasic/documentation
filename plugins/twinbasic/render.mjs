// The twinBASIC plug-in's part of a page's render, on the lane that renders it
// (builder/plugins.mjs, render): the headings of each page of the symbol index,
// which symbolPlace reads on the main thread (plugins/twinbasic/symbols.mjs, symbolPages)
// and every lane waits for after the last render chunk; and the callouts' labels,
// which name a twinBASIC build or a package version (plugins/twinbasic/callout-labels.mjs); and
// the `[!ADDIN]` box.

import { checkCalloutLabel, parseCalloutLabel } from "./callout-labels.mjs";
import { headingsOf, isSymbolPage } from "./symbols.mjs";

export default {
  // What an add-in adds to the IDE, on a page that documents the IDE itself:
  // `> [!ADDIN] With the Help Add-In`, drawn by docs/_sass/custom/custom.scss.
  boxes: { addin: "ide-addin" },

  // One tag for each item of the label; `timeless` is for the tooling only and
  // draws nothing. A label that does not parse is refused, and so is a package
  // version other than the one the page's section documents, which plugin.mjs's
  // pageData stamped, and a callout with no label in such a section. With no page
  // the version goes unchecked.
  calloutLabel(text, page) {
    const { items, error } = parseCalloutLabel(text);
    const problem = error ?? (page && checkCalloutLabel(items, page.pluginData?.twinbasic?.packageVersion ?? ""));
    if (problem) return { tags: [], error: problem };
    return { tags: items.filter((i) => i.kind !== "timeless").map((i) => i.text) };
  },

  page(p) {
    if (!isSymbolPage(p) || typeof p.renderedContent !== "string") return undefined;
    return { headings: headingsOf(p.renderedContent) };
  },
};
