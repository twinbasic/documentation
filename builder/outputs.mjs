// Which of the engine's outputs a site has, from its _config.yml. Each is
// there unless its key turns it off:
//
//   markdown_copies: false   each page's markdown beside its HTML
//                            (markdown-copy.mjs), and with them llms.txt, which
//                            is an index of the copies
//   llms_txt: false          llms.txt alone (llms-txt.mjs); any other value is
//                            its settings
//   search_enabled: false    the search box, and the search entries and their
//                            index (search.mjs, search-index.mjs); the build sets
//                            it false for a theme with no search box, unless the
//                            site says otherwise (theme.mjs, search)
//
// The offline tree and the PDF tree have also_build_offline and also_build_pdf
// (tbdocs.mjs, skipsOffline and skipsPdf), which the command line overrides.
//
// Imports nothing: the lanes and the main thread's way to the first render both
// read it.

/**
 * The path of the stylesheet that colours the highlighted code (highlight-theme.mjs), or null
 * on a site with no `highlight.themes`, which has no colours to give. `highlight.stylesheet`
 * names it.
 */
export function highlightCssRel(config) {
  if (!config?.highlight?.themes) return null;
  return config.highlight.stylesheet ?? "assets/css/highlight.css";
}

/**
 * @returns {{ markdownCopies: boolean, llmsTxt: boolean, search: boolean }}
 */
export function outputsOf(config) {
  const on = (key) => {
    const value = config?.[key] ?? true;
    if (typeof value !== "boolean") {
      throw new Error(`_config.yml: ${key}: ${JSON.stringify(value)} is not true or false`);
    }
    return value;
  };
  const markdownCopies = on("markdown_copies");
  return { markdownCopies, llmsTxt: markdownCopies && config?.llms_txt !== false, search: on("search_enabled") };
}
