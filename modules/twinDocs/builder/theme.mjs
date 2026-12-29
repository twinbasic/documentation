// The site's theme (WIP.Engine.md, phase 5): what makes a page's HTML document
// of its rendered content. _config.yml's `theme:` names it:
//
//     theme: docs                  the engine's own docs theme (themes/docs/)
//     theme: theme/theme.mjs       the site's own, a module path relative to the
//                                  project root, as plugins: takes them
//
// A site that names none gets the bare theme (themes/bare/): each page's content
// in a plain document.
//
// A theme's module default-exports an object:
//
//     export default {
//       name: "docs",
//       search: true,
//       controls: true,
//       page: new URL("./page.mjs", import.meta.url).href,
//       prepare({ site }) { return { sidebar: "..." }; },
//       files: { online: { "nav.html": ({ site }) => "..." },
//                offline: { "assets/js/nav.js": ({ site, relativeLinks }) => "..." } },
//       offlineAssets: { "assets/js/site.js": (text) => ({ text, warnings: [] }) },
//       styles: ({ srcRoot }) => ({ rel: "assets/css/site.css", sources: [...], loadPaths: [...] }),
//       assets: [fileURLToPath(new URL("./assets", import.meta.url))],
//       llmsNote({ config, url }) { return `${url("/nav.html")} lists every page.`; },
//     };
//
//   search      true for a theme whose pages have a search box. The search entries
//               and their index are written for such a theme, unless _config.yml's
//               `search_enabled: false` turns them off; with any other theme a site
//               gets them only by `search_enabled: true`.
//   controls    true for a theme whose scripts and icons run the buttons the
//               renderer writes: a code block's Copy, and the bar of a figure
//               (render.mjs). Without it neither is written.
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
//   prepare     ({ site, staticFiles }) => object: what `html` needs that is the
//               same for every page, made once on the main thread, after the nav
//               tree. `staticFiles` is the files the site has beside its pages.
//               It goes to the lanes as JSON.
//   styles      ({ srcRoot }) => { rel, sources, loadPaths }: the stylesheet
//               compiled from SCSS (scss.mjs). `rel` is its path in the site,
//               `sources` the .scss files it is joined from, in order, each
//               compiled on its own, and `loadPaths` the folders their partials are
//               in; the site's own `_sass/` comes before them, so a site replaces a
//               partial by having one of its name. Sass looks in the folder of the
//               file that names a partial first, though, so keep a source out of the
//               folder of its partials. Absolute paths.
//   assets      the folders, absolute, whose files the site has under /assets/. A
//               file the site itself has at the same path is used instead.
//   files       the files a tree has besides its pages and assets, by path, each
//               a function that gives its text, called on the main thread after
//               the pages are written. `relativeLinks(html)` gives HTML the
//               links a page at the offline tree's root has. The link check reads
//               an online file that is HTML.
//   offlineAssets
//               the assets that differ in the offline tree, each a function from
//               the online file's text to { text, warnings }, or null for one
//               the offline tree does not have.
//   llmsNote    as a plug-in's (plugins.mjs), after the plug-ins' own.

import { readdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { posix } from "./paths.mjs";
import { PROJECT_ROOT } from "./project-root.mjs";

/** The themes that ship with the engine, by the name `theme:` gives them. */
const OWN_THEMES = {
  bare: new URL("./themes/bare/theme.mjs", import.meta.url).href,
  docs: new URL("./themes/docs/theme.mjs", import.meta.url).href,
};

/**
 * @typedef {object} Theme
 * @property {string} name
 * @property {string} page
 * @property {boolean} [search]
 * @property {boolean} [controls]
 * @property {(o: { site: any, staticFiles: any[] }) => object} [prepare]
 * @property {(o: { srcRoot: string }) => { rel: string, sources: string[], loadPaths?: string[] }} [styles]
 * @property {string[]} [assets]
 * @property {{ online?: Record<string, (o: { site: any }) => string>,
 *   offline?: Record<string, (o: { site: any, relativeLinks: (html: string) => string }) => string> }} [files]
 * @property {Record<string, ((text: string) => { text: string, warnings: string[] }) | null>} [offlineAssets]
 * @property {(o: { config: any, url: (sitePath: string) => string }) => string} [llmsNote]
 */

/**
 * The theme `config.theme` names, or the bare one.
 * @returns {Promise<Theme>}
 */
export async function loadTheme(config, root = PROJECT_ROOT) {
  const named = config?.theme ?? "bare";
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

/** The theme's stylesheet, as scss.mjs compiles it, or null: the site's own partials come first. */
export function themeStyles(theme, srcRoot) {
  const styles = theme.styles?.({ srcRoot });
  if (!styles) return null;
  return { ...styles, loadPaths: [path.join(srcRoot, "_sass"), ...(styles.loadPaths ?? [])] };
}

/**
 * The files of the theme's asset folders, but those the site has a file of its
 * own for among `staticFiles`: { rel, srcPath, destRel }.
 */
export function themeAssets(theme, staticFiles) {
  const own = new Set(staticFiles.map((f) => posix(f.destRel)));
  const out = [];
  for (const root of theme.assets ?? []) {
    for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || entry.name === "README.md") continue;
      const srcPath = path.join(entry.parentPath, entry.name);
      const rel = `assets/${posix(path.relative(root, srcPath))}`;
      if (!own.has(rel)) out.push({ rel, srcPath, destRel: rel });
    }
  }
  return out;
}

/** The paths of the theme's assets that the offline tree does not have. */
export const onlineOnlyAssets = (theme) =>
  Object.entries(theme.offlineAssets ?? {}).flatMap(([rel, change]) => (change ? [] : [rel]));

/**
 * The folders a theme's stylesheet and assets are read from, which the dev server
 * watches beside the source tree (serve.mjs).
 */
export function themeFolders(theme, srcRoot) {
  const styles = theme.styles?.({ srcRoot });
  return [
    ...new Set([
      ...(styles?.sources.map((f) => path.dirname(f)) ?? []),
      ...(styles?.loadPaths ?? []),
      ...(theme.assets ?? []),
    ]),
  ];
}

/** The functions of a theme's page module, on the lane that calls it. */
export async function loadThemePage(url) {
  const page = (await import(url)).default;
  if (typeof page?.html !== "function") throw new Error(`theme: ${url} default-exports no html function`);
  return page;
}
