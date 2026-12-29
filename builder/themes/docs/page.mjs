// The docs theme on a render lane (builder/theme.mjs, page).

import { navTreeVersion, renderFullNav, templatePage, withOnlineNav, withPartialNav } from "../../template.mjs";

// The whole nav tree, which each page's part is cut from, and its version: made
// once a lane for each build, whose `site` is an object of its own.
const navs = new WeakMap();
function navOf(site) {
  let nav = navs.get(site);
  if (!nav) {
    const full = renderFullNav(site);
    nav = { full, version: navTreeVersion(full) };
    navs.set(site, nav);
  }
  return nav;
}

export default {
  html: templatePage,

  // A page in either tree holds only its part of the nav tree, which each
  // tree's own way fills in (template.mjs: withPartialNav, withOnlineNav).
  online(html, page, site) {
    const { full, version } = navOf(site);
    return withOnlineNav(html, page, site, full, version);
  },

  offline(html, page, site) {
    return withPartialNav(html, page, site, navOf(site).full);
  },
};
