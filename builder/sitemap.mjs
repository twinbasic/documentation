// Phase 6 AUXILIARIES -- sitemap.xml + robots.txt. Port of jekyll-sitemap
// (the template + the gem code that synthesises the file pair in
// Jekyll's GENERATE phase). Output mirrors jekyll-sitemap's minified
// XML: no inter-element indentation, one `\n` after each tag delimiter.
// Entries are sorted alphabetically by absolute URL so a re-run produces
// byte-identical output (§7.D3).
//
// Writes two files into destRoot/, less one that a plug-in writes instead
// (`given`: onlineFiles, plugins.mjs).

import path from "node:path";

import { absoluteUrl } from "./url.mjs";
import { escapeMarkupAndQuotes } from "./escape.mjs";
import { writeFileMkdirp } from "./write.mjs";

export async function writeSitemap(pages, site, destRoot, precomputedUrls, given = new Set()) {
  const config = site.config;

  const sitemapUrls = [...(precomputedUrls ?? deriveSitemapUrls(pages, site))].sort();

  const xml = renderSitemapXml(sitemapUrls);

  // §7.D10: a source-tree robots.txt page would shadow the generated
  // one. No page on this site sets permalink: /robots.txt; the check is
  // defensive.
  const sourceHasRobots = pages.some((p) => p.permalink === "/robots.txt");

  const writes = [];
  const ownSitemap = !given.has("sitemap.xml");
  if (ownSitemap) writes.push(writeFileMkdirp(path.join(destRoot, "sitemap.xml"), xml));
  const ownRobots = !sourceHasRobots && !given.has("robots.txt");
  if (ownRobots) {
    writes.push(writeFileMkdirp(path.join(destRoot, "robots.txt"), renderRobotsTxt(config)));
  }

  await Promise.all(writes);

  // `xml` rides back so the fused link check (builder/check.mjs) can run
  // --check-sitemap against the string that was written rather than
  // reading the file back -- same bytes, one fewer round trip.
  // A plug-in's sitemap is not checked: null says that none was written here.
  return { entries: ownSitemap ? sitemapUrls.length : 0, robots: ownRobots, xml: ownSitemap ? xml : null };
}

// Derive the set of sitemap URLs from the in-memory page set, applying
// jekyll-sitemap's two filters and producing strings in the same form
// the XML emits (post-absoluteUrl, post-escape, so that on-disk
// `<loc>` content can be compared character-for-character against this
// set). Exported separately from writeSitemap so triage tools that
// haven't run Phase 6 can still cross-check the URL set in-memory
// against Jekyll's `_site/sitemap.xml`.
export function deriveSitemapUrls(pages, site) {
  const config = site.config;
  return new Set(pages.filter(sitemapIncludes).map((p) => sitemapUrlFor(p, config)));
}

// jekyll-sitemap's two filters, as a predicate rather than an inline
// chain, because the integrity check needs the same answer.  A checker
// that asks "is every page in the sitemap" without knowing which pages
// the generator was told to skip reports a failure on the first page to
// use `sitemap: false` -- which Pipeline-Stages.md documents as a
// supported key.
export function sitemapIncludes(page) {
  return page.frontmatter?.sitemap !== false && page.permalink !== "/404.html";
}

// jekyll-sitemap template line: `{{ site.url }}{{ doc.url | replace:
// '/index.html', '/' | absolute_url | xml_escape }}`. The /index.html
// strip handles the case where a permalink ends in /index.html so the
// directory-form URL shows in the sitemap. On this site no permalink
// uses that shape; the strip is defensive.
function sitemapUrlFor(page, config) {
  let url = String(page.permalink);
  if (url.endsWith("/index.html")) {
    url = url.slice(0, -"index.html".length);
  }
  // Liquid's xml_escape (= CGI.escapeHTML) escapes the same five
  // characters. Defensive: no permalink on this site contains any of
  // them, so the escape changes no current URL.
  return escapeMarkupAndQuotes(absoluteUrl(url, config));
}

function renderSitemapXml(urls) {
  const entries = urls.map((u) => `<url>\n<loc>${u}</loc>\n</url>`).join("\n");
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd" xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${entries}\n` +
    `</urlset>\n`
  );
}

function renderRobotsTxt(config) {
  return `Sitemap: ${absoluteUrl("/sitemap.xml", config)}\n`;
}
