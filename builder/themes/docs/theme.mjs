// The docs theme: the look of just-the-docs, with a nav tree, breadcrumbs, a
// search box and a light and a dark palette. builder/theme.mjs says what each
// key is.

import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildInit,
  NAV_SCRIPT_REL,
  NAV_TREE_REL,
  navScript,
  renderFullNav,
  renderNavTreePage,
} from "../../template.mjs";
import { deriveOfflineJtdJs } from "./offline-js.mjs";

const VENDOR = fileURLToPath(new URL("../../vendor/just-the-docs", import.meta.url));

export default {
  name: "docs",
  search: true,
  controls: true,
  page: new URL("./page.mjs", import.meta.url).href,
  // The chrome every page has: the sidebar with the whole nav tree, the
  // header, the icons.
  prepare: ({ site }) => buildInit(site),
  // The light palette with everything the two share, then the dark one.
  styles: ({ srcRoot }) => ({
    rel: "assets/css/just-the-docs-combined.css",
    sources: ["just-the-docs-combined.scss", "just-the-docs-dark.scss"].map((f) =>
      path.join(srcRoot, "assets", "css", f),
    ),
    loadPaths: [path.join(VENDOR, "_sass")],
  }),
  assets: [path.join(VENDOR, "assets")],
  // The whole nav tree, which each tree has in a file of its own
  // (template.mjs, "The nav").
  files: {
    online: { [NAV_TREE_REL]: ({ site }) => renderNavTreePage(site, renderFullNav(site)) },
    offline: { [NAV_SCRIPT_REL]: ({ site, relativeLinks }) => navScript(relativeLinks(renderFullNav(site))) },
  },
  offlineAssets: { "assets/js/just-the-docs.js": deriveOfflineJtdJs },
  llmsNote: ({ url }) => `${url(`/${NAV_TREE_REL}`)} lists every page, in the order of the site's navigation.`,
};
