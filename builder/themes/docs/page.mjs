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

const SEO_BLOCK_RE = /<!-- Begin Jekyll SEO tag.*?<!-- End Jekyll SEO tag -->/s;

// A font preload is fetched in CORS mode -- that is why template.mjs marks it
// `crossorigin`, so the online preload is actually reused by the later
// @font-face fetch instead of the file being downloaded twice.  Under
// `file://` there is no origin to match, so Chrome fails the preload with
// ERR_FAILED and logs it.  The @font-face fetch itself still succeeds and the
// faces still load, so the preload buys the offline reader nothing and costs
// two red lines in the console.  Drop it from this tree.
const FONT_PRELOAD_RE = /[ \t]*<link rel="preload"[^>]*as="font"[^>]*>\r?\n?/g;

const TITLE_RE = /<title>.*?<\/title>/s;

// stripFontPreloads -- see FONT_PRELOAD_RE.
function stripFontPreloads(html) {
  if (!html.includes('as="font"')) return html;
  return html.replace(FONT_PRELOAD_RE, "");
}

// stripSeo -- drop the jekyll-seo-tag block, keep its <title>.
function stripSeo(html) {
  if (!html.includes("<!-- Begin Jekyll SEO tag")) return html;
  return html.replace(SEO_BLOCK_RE, (block) => {
    const titleMatch = block.match(TITLE_RE);
    return titleMatch ? titleMatch[0] : "";
  });
}

const JTD_SCRIPT_TAG_RE = /<script\s+src="([^"]*)just-the-docs\.js"/;

// injectSiteRoot -- a <script> tag before the just-the-docs.js tag
// carries the per-page relative site-root. The search data and index are
// not loaded here: the offline initSearch() adds their scripts to the page
// on the first keystroke, from that root (offline-js.mjs).
function injectSiteRoot(html, root) {
  return html.replace(JTD_SCRIPT_TAG_RE, (match) => {
    return `<script>window.OFFLINE_SITE_ROOT="${root}";</script>\n` + match;
  });
}

export default {
  html: templatePage,

  // A page in either tree holds only its part of the nav tree, which each
  // tree's own way fills in (template.mjs: withPartialNav, withOnlineNav).
  online(html, page, site) {
    const { full, version } = navOf(site);
    return withOnlineNav(html, page, site, full, version);
  },

  offline(html, page, site, { root }) {
    const partial = withPartialNav(html, page, site, navOf(site).full);
    return injectSiteRoot(stripFontPreloads(stripSeo(partial)), root);
  },
};
