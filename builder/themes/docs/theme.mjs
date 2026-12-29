// The docs theme: the look of just-the-docs, with a nav tree, breadcrumbs, a
// search box and a light and a dark palette. builder/theme.mjs says what each
// key is.

import {
  buildInit,
  NAV_SCRIPT_REL,
  NAV_TREE_REL,
  navScript,
  renderFullNav,
  renderNavTreePage,
} from "../../template.mjs";
import { deriveOfflineJtdJs } from "./offline-js.mjs";

export default {
  name: "docs",
  page: new URL("./page.mjs", import.meta.url).href,
  // The chrome every page has: the sidebar with the whole nav tree, the
  // header, the icons.
  prepare: ({ site }) => buildInit(site),
  // The whole nav tree, which each tree has in a file of its own
  // (template.mjs, "The nav").
  files: {
    online: { [NAV_TREE_REL]: ({ site }) => renderNavTreePage(site, renderFullNav(site)) },
    offline: { [NAV_SCRIPT_REL]: ({ site, relativeLinks }) => navScript(relativeLinks(renderFullNav(site))) },
  },
  offlineAssets: { "assets/js/just-the-docs.js": deriveOfflineJtdJs },
  llmsNote: ({ url }) => `${url(`/${NAV_TREE_REL}`)} lists every page, in the order of the site's navigation.`,
};
