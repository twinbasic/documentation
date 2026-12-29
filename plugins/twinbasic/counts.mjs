// The twinBASIC documentation's own named counts, `{{tbdocs:<name>}}` in prose:
// what its reference section holds. The engine's (pages, staticFiles,
// redirectStubs), the substitution and the rules for a name are in
// builder/counts.mjs: a name is a derivation over build state, never a constant.

import { blockRegions } from "../../modules/twinDocs/lib/markdown.mjs";

const REF_PREFIX = "Reference/";
const DOC_PREFIX = "Documentation/";

// Packages live one level under Reference/Default/ (the three every project
// references) and Reference/Built-In/ (the ten the IDE ships but references on
// demand). Counting directories rather than index
// pages keeps the number right for a package whose landing page is missing.
const PACKAGE_ROOTS = ["Reference/Default/", "Reference/Built-In/"];

// Counted per root as well as in total, because the site's prose needs all
// three numbers. Two pages can call different sets "built-in" (all thirteen,
// or the ten) and both be arithmetically right, and a reader cannot tell that
// from either page. A sentence that says `{{tbdocs:builtInPackages}}` cannot drift into the
// other set's number.
function countPackages(pages, root = null) {
  const roots = root ? [root] : PACKAGE_ROOTS;
  const seen = new Set();
  for (const p of pages) {
    for (const r of roots) {
      if (!p.srcRel.startsWith(r)) continue;
      const rest = p.srcRel.slice(r.length);
      const slash = rest.indexOf("/");
      if (slash > 0) seen.add(r + rest.slice(0, slash));
    }
  }
  return seen.size;
}

// Pinned heading ids in the attribute reference. These are a published URL
// contract -- Permanent-Links.md lists every one, and the build's link check
// resolves them -- so the count is worth stating and worth being derived, since
// it moves whenever an anchor is added.
function countAttributeAnchors(pages) {
  const page = pages.find((p) => p.srcRel === "Reference/Attributes.md");
  if (!page) return 0;
  return proseLines(page.rawContent).filter((l) => l !== null && /^\{: #[a-z0-9]+ \}/.test(l)).length;
}

// A page's lines, each line inside a fence, code block or HTML block replaced
// by null, so that a scan over them reads no code. The bare parser finds the
// regions: the site's is built with these counts, so it does not exist yet.
function proseLines(src) {
  const lines = src.split(/\r\n|\r|\n/);
  for (const r of blockRegions(src)) lines.fill(null, r.start, r.end);
  return lines;
}

// Enumerations documented across every package, counted off the alphabetical
// index in Reference/Enumerations.md -- which that page calls the complete
// list ("This page indexes all of them either way"), because a nested enum is
// documented on its declaring class's page and so has no page of its own to
// count. The by-package section above it holds the same set; this reads
// one of the two rather than both, because the user-facing total is the index.
//
// Same shape and same exposure as countAttributeAnchors: it scans one page's
// raw markdown, so a change to that page's list formatting moves the number.
// A missing page yields 0 rather than throwing, matching the precedent -- the
// real guard is the link check, which cannot miss Reference/index.md losing
// its link to a page that no longer exists.
function countEnumerations(pages) {
  const page = pages.find((p) => p.srcRel === "Reference/Enumerations.md");
  if (!page) return 0;
  const lines = proseLines(page.rawContent);
  const start = lines.findIndex((l) => l !== null && /^## Alphabetical index\s*$/.test(l));
  if (start === -1) return 0;
  // Stop at the next heading of any level -- `### See Also` closes the list,
  // and its four bullets are not enumerations. The A/B/C dividers between
  // groups are bold text, not headings, so they do not terminate the scan.
  let n = 0;
  for (const l of lines.slice(start + 1)) {
    if (l === null) continue;
    if (/^#{1,6} /.test(l)) break;
    if (/^- \[/.test(l)) n++;
  }
  return n;
}

// The sample projects the IDE ships, counted off the table under `## The samples`
// in Tutorials/Samples/index.md, which has a row for each: the page is the list, as
// for countEnumerations, and has the same exposure to a change of its formatting.
// A row starts with the sample's number and name in bold: `| **1a. WebView2 Examples** |`.
function countSamples(pages) {
  const page = pages.find((p) => p.srcRel === "Tutorials/Samples/index.md");
  if (!page) return 0;
  const lines = proseLines(page.rawContent);
  const start = lines.findIndex((l) => l !== null && /^## The samples\s*$/.test(l));
  if (start === -1) return 0;
  let n = 0;
  for (const l of lines.slice(start + 1)) {
    if (l === null) continue;
    if (/^#{1,6} /.test(l)) break;
    if (/^\| \*\*\d+[a-z]?\. /.test(l)) n++;
  }
  return n;
}

/**
 * The counts, for the plug-in's `counts` (builder/plugins.mjs).
 *
 * @param {{pages: object[]}} state  the pages, as discover read them
 * @returns {Record<string, number>}
 */
export function referenceCounts({ pages }) {
  const refPages = pages.filter((p) => p.srcRel.startsWith(REF_PREFIX));
  const folderStyle = refPages.filter((p) => p.srcRel.endsWith("/index.md"));

  return {
    // The reference section, which is most of the site.
    referencePages: refPages.length,
    // docs/Documentation/ -- the developer documentation this plan is about.
    documentationPages: pages.filter((p) => p.srcRel.startsWith(DOC_PREFIX)).length,
    // Classes and controls written as <Name>/index.md plus siblings, rather
    // than as a single file.
    folderStyleIndexes: folderStyle.length,
    // Of those, the ones whose permalink ends in a slash -- one extra URL
    // segment, which is what makes cross-section links from them asymmetric.
    folderStyleSlashPermalinks: folderStyle.filter((p) => typeof p.permalink === "string" && p.permalink.endsWith("/"))
      .length,
    packages: countPackages(pages),
    // The two halves of that split, named separately because the prose uses
    // each on its own and the words for them collide.
    defaultPackages: countPackages(pages, "Reference/Default/"),
    builtInPackages: countPackages(pages, "Reference/Built-In/"),
    attributeAnchors: countAttributeAnchors(pages),
    enumerations: countEnumerations(pages),
    samples: countSamples(pages),
  };
}
