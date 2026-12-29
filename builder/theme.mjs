// The site's theme (WIP.Engine.md, phase 5): what makes a page's HTML document
// of its rendered content. _config.yml's `theme:` names it:
//
//     theme: docs                  the engine's own docs theme (themes/docs/)
//     theme: theme/theme.mjs       the site's own, a module path relative to the
//                                  project root, as plugins: takes them
//
// A theme's module default-exports an object:
//
//     export default {
//       name: "docs",
//       page: new URL("./page.mjs", import.meta.url).href,
//       prepare({ site }) { return { sidebar: "..." }; },
//       files: { online: { "nav.html": ({ site }) => "..." },
//                offline: { "assets/js/nav.js": ({ site, relativeLinks }) => "..." } },
//       offlineAssets: { "assets/js/site.js": (text) => ({ text, warnings: [] }) },
//       llmsNote({ config, url }) { return `${url("/nav.html")} lists every page.`; },
//     };
//
//   page        the URL of a module the render lanes import. Its default export's
//               functions make each page's HTML, `page` being the page with its
//               renderedContent, `site` the site with its config and navTree, and
//               `data` what `prepare` returned:
//                 html(page, site, data)     the page's whole document
//                 online(html, page, site)   that document as the online tree has
//                                            it; without it, as it is
//                 offline(html, page, site, { root })
//                                            as the offline tree has it, before the
//                                            engine makes its URLs relative; `root`
//                                            is the way from the page to the tree's
//                                            root, "" or "../" and so on
//               A picture is still named as the renderer wrote it in all three.
//   prepare     ({ site }) => object: what `html` needs that is the same for
//               every page, made once on the main thread, after the nav tree. It
//               goes to the lanes as JSON.
//   files       the files a tree has besides its pages and assets, by path, each
//               a function that gives its text, called on the main thread after
//               the pages are written. `relativeLinks(html)` gives HTML the
//               links a page at the offline tree's root has. The link check reads
//               an online file that is HTML.
//   offlineAssets
//               the assets that differ in the offline tree, each a function from
//               the online file's text to { text, warnings }.
//   llmsNote    as a plug-in's (plugins.mjs), after the plug-ins' own.

import path from "node:path";
import { pathToFileURL } from "node:url";
import { PROJECT_ROOT } from "./project-root.mjs";

/** The themes that ship with the engine, by the name `theme:` gives them. */
const OWN_THEMES = {
  docs: new URL("./themes/docs/theme.mjs", import.meta.url).href,
};

/**
 * @typedef {object} Theme
 * @property {string} name
 * @property {string} page
 * @property {(o: { site: any }) => object} [prepare]
 * @property {{ online?: Record<string, (o: { site: any }) => string>,
 *   offline?: Record<string, (o: { site: any, relativeLinks: (html: string) => string }) => string> }} [files]
 * @property {Record<string, (text: string) => { text: string, warnings: string[] }>} [offlineAssets]
 * @property {(o: { config: any, url: (sitePath: string) => string }) => string} [llmsNote]
 */

/**
 * The theme `config.theme` names.
 * @returns {Promise<Theme>}
 */
export async function loadTheme(config, root = PROJECT_ROOT) {
  const named = config?.theme ?? "docs";
  if (typeof named !== "string" || !named) {
    throw new Error(`_config.yml: theme: ${JSON.stringify(named)} is not a theme's name or a module path`);
  }
  if (!Object.hasOwn(OWN_THEMES, named) && !/[\\/.]/.test(named)) {
    throw new Error(
      `_config.yml: theme: ${named} is no theme of the engine's (${Object.keys(OWN_THEMES).join(", ")}), nor a module path`,
    );
  }
  const url = Object.hasOwn(OWN_THEMES, named) ? OWN_THEMES[named] : pathToFileURL(path.resolve(root, named)).href;
  const theme = (await import(url)).default;
  if (!theme || typeof theme !== "object" || typeof theme.name !== "string" || !theme.name) {
    throw new Error(`theme ${named}: its module must default-export an object with a name`);
  }
  if (typeof theme.page !== "string") throw new Error(`theme ${named}: it names no page module`);
  return theme;
}

/** The functions of a theme's page module, on the lane that calls it. */
export async function loadThemePage(url) {
  const page = (await import(url)).default;
  if (typeof page?.html !== "function") throw new Error(`theme: ${url} default-exports no html function`);
  return page;
}
