// Phase 2 book chapter resolution + Phase 8 book.html assembly.
//
// Phase 2 surface (§A below): resolveBookChapters, sortByNavOrder.
// Walks every entry / part / chaptered-part-chapter of _book.yml, which
// the build reads through data.mjs into site.data.book, resolving the selector schema (page / pages /
// nav_page / nav_pages + no_descent) to a concrete Array<Page> stored
// as `_chapters` on the entry. Pre-resolves landing_page / foreword_page
// URL lookups in the same pass so Phase 8 has no pages-walk left to do.
//
// Ports:
//   _plugins/book-resolve-chapters.rb (resolver)
//   _plugins/book-sort.rb            (sortByNavOrder)
//
// Coverage (§G): bookCoverage + formatBookCoverage. Checks that every page
// has a manifest entry -- in the book, or in `left_out:` with a reason --
// and that every entry still matches a page. Warnings only.
//
// Phase 8 surface (§B-§F): assembleBook + bookChapterTransform +
// chapterAnchorFromUrl + rewriteBookHrefs. Builds the full book.html
// string for the sparse PDF tree. Ports:
//   docs/book.html                       (Liquid walker)
//   docs/_layouts/book-combined.html     (head + title page wrapper)
//   docs/_includes/book-chapter-body.html (per-chapter article wrapper)
//   docs/_plugins/book-chapter-transform.rb (per-chapter body transform)
//   docs/_plugins/book-href-rewrite.rb   (cross-ref rewrite + landing strip)

import { compressHtml } from "./compress.mjs";
import { normalizeBaseurl } from "./url.mjs";
import { escapeMarkup, escapeMarkupAndQuotes, escapeRegExp } from "./escape.mjs";
import { CODE_OR_PRE, replaceOutsideCode } from "./code-guard.mjs";
import { lightOnly, pictureSvgOutputs, pngPictures, stillPictures } from "./theme-pictures.mjs";

// ---------------------------------------------------------------------------
// §A  Phase 2: chapter resolver + sort_by_nav_order
// ---------------------------------------------------------------------------

export function resolveBookChapters(bookData, pages) {
  if (!bookData) return;
  flattenVolumes(bookData);

  const byUrl = new Map();
  for (const p of pages) byUrl.set(p.permalink, p);

  for (const fm of bookData.front_matter || []) {
    fm._chapters = sortByNavOrder(collectMatches(fm, pages));
  }

  for (const part of bookData.parts || []) {
    if (part.chapters) {
      // Chaptered part: foreword/landing belong to the divider; per-
      // chapter resolution happens below. Foreword/landing on the
      // chaptered part itself are still URL lookups (rare today; only
      // foreword_page on Packages was wired in earlier iterations).
      if (part.foreword_page) part._foreword = byUrl.get(part.foreword_page);
      if (part.landing_page) part._landing = byUrl.get(part.landing_page);

      for (const chapter of part.chapters) {
        chapter._chapters = buildChapterList(chapter, pages, byUrl);
        if (chapter.landing_page) chapter._landing = byUrl.get(chapter.landing_page);
      }
    } else {
      // Flat part: landing emitted first, rest swept and sorted.
      part._chapters = buildChapterList(part, pages, byUrl);
      if (part.foreword_page) part._foreword = byUrl.get(part.foreword_page);
      if (part.landing_page) part._landing = byUrl.get(part.landing_page);
    }
  }
}

// The book in volumes: `volumes:` in _book.yml, each with its own title, the file it is
// set as, its front matter and its parts. Everything that walks the book's entries reads
// `front_matter` and `parts` as one list each, so the volumes' entries are moved into
// those lists, in order, and each is given the number of its volume, counted from 0. A
// volume keeps only its title, subtitle and file: the book's data crosses to a worker as
// JSON (book-payload.mjs), which would copy an entry that two lists hold. A manifest with
// no `volumes:` is one volume.
export function flattenVolumes(bookData) {
  if (bookData?.books && !bookData._flattened) booksAsVolumes(bookData);
  if (!bookData?.volumes || bookData._flattened) return;
  if (bookData.front_matter || bookData.parts) {
    throw new Error("_book.yml: front_matter and parts go under volumes:, not beside it");
  }
  bookData.front_matter = [];
  bookData.parts = [];
  bookData.volumes.forEach((volume, i) => {
    if (!volume.title || !volume.file) throw new Error(`_book.yml: volume ${i + 1} needs a title and a file`);
    for (const fm of volume.front_matter ?? []) bookData.front_matter.push(Object.assign(fm, { _volume: i }));
    for (const part of volume.parts ?? []) bookData.parts.push(Object.assign(part, { _volume: i }));
    delete volume.front_matter;
    delete volume.parts;
  });
  bookData._flattened = true;
}

// Several books in place of one, for a site in several languages: `books:` in _book.yml.
// Each is set as a volume is, a PDF of its own, but stands alone: its title page has its
// own title and names no volume, there is no list of the volumes, and a link to a page of
// another book goes to the website. Its `chapters:` are its pages, each by its URL, in
// order, with no part or divider. The keys of a book:
//
//   lang, title, file, chapters   the language, as a BCP 47 tag, for the PDF and the date
//   subtitle, copyright           lines of the title page; copyright replaces the site's
//                                 footer_content
//   build_line                    the title page's line on the build, in the book's
//                                 language: {date}, {commit} and {commit_date} stand for
//                                 the build's; "Built {date}." without it
const BOOK_KEYS = ["lang", "title", "file", "chapters", "subtitle", "copyright", "build_line"];

function booksAsVolumes(bookData) {
  if (bookData.volumes || bookData.front_matter || bookData.parts) {
    throw new Error("_book.yml: volumes, front_matter and parts do not go beside books:");
  }
  bookData.volumes = bookData.books.map((book, i) => {
    const { lang, title, file, chapters, ...rest } = book;
    if (!lang || !title || !file || !Array.isArray(chapters) || !chapters.length) {
      throw new Error(`_book.yml: book ${i + 1} needs a lang, a title, a file and chapters`);
    }
    const unknown = Object.keys(book).filter((key) => !BOOK_KEYS.includes(key));
    if (unknown.length)
      throw new Error(`_book.yml: book ${i + 1} has ${unknown.join(", ")}, which is no key of a book`);
    const parts = chapters.map((url) => {
      if (typeof url !== "string" || !url.startsWith("/")) {
        throw new Error(`_book.yml: book ${i + 1}: the chapter ${JSON.stringify(url)} is not a page's URL`);
      }
      return { bare: true, title: url === "/" ? "home" : url, page: url, no_descent: true };
    });
    return { ...rest, lang, title, file, parts };
  });
}

// The files the book is set as, by their names, in the manifest's order: the volumes', or
// the books'. None for a manifest that names no file.
export const bookFiles = (bookData) =>
  (bookData?.books ?? bookData?.volumes ?? []).map((b) => b.file).filter((f) => typeof f === "string");

// The folder of the online tree that each of them is also put in, for a page to offer
// (`site_folder:` in _book.yml), with forward slashes, or null.
export function bookSiteFolder(bookData) {
  const folder = bookData?.site_folder;
  if (folder === undefined || folder === null) return null;
  if (typeof folder !== "string" || !/^[^/\\]+(?:\/[^/\\]+)*$/.test(folder) || /(?:^|\/)\.+(?:\/|$)/.test(folder)) {
    throw new Error(`_book.yml: site_folder: ${JSON.stringify(folder)} is not a folder's path in the site`);
  }
  return folder;
}

// The volumes as assembleBook writes them: each with its title, subtitle and file, its
// front matter and its parts. A manifest with no `volumes:` is one volume with neither a
// title nor a file.
function bookVolumes(bookData) {
  const frontMatter = bookData.front_matter ?? [];
  const parts = bookData.parts ?? [];
  if (!bookData.volumes) return [{ title: null, subtitle: null, file: null, frontMatter, parts }];
  return bookData.volumes.map((v, i) => ({
    ...(bookData.books ? { book: v } : {}),
    title: String(v.title),
    subtitle: v.subtitle == null ? null : String(v.subtitle),
    file: String(v.file),
    frontMatter: frontMatter.filter((fm) => fm._volume === i),
    parts: parts.filter((p) => p._volume === i),
  }));
}

// Landing first (if any), then prefix-swept rest minus landing, sorted
// by nav order. Mirrors book.html's `chapters = landing | concat: rest`
// assembly.
function buildChapterList(entry, pages, byUrl) {
  const list = [];
  const landingUrl = entry.landing_page;
  const landing = landingUrl ? byUrl.get(landingUrl) : undefined;
  if (landing) list.push(landing);

  let rest = collectMatches(entry, pages);
  if (landingUrl) rest = rest.filter((p) => p.permalink !== landingUrl);
  list.push(...sortByNavOrder(rest));
  return list;
}

// The pages an entry's `except:` leaves out: URLs, each matched exactly, that a
// later entry selects instead (the Build Info chapter, which is cut from the
// Documentation Development chapter so that its page is a piece of its own).
const excepted = (entry) => {
  const urls = new Set(entry.except ?? []);
  return (p) => !urls.has(p.permalink);
};

// Same selector schema as the Ruby resolver. page/pages match against
// permalink; nav_page/nav_pages match against navPath. no_descent
// switches `includes` -> exact equality everywhere; `except` leaves pages out.
function collectMatches(entry, pages) {
  return collectSelected(entry, pages).filter(excepted(entry));
}

function collectSelected(entry, pages) {
  const out = [];
  const noDescent = !!entry.no_descent;

  const urlSpecs = [];
  if (entry.page) urlSpecs.push(entry.page);
  if (entry.pages) urlSpecs.push(...entry.pages);
  for (const prefix of urlSpecs) {
    if (noDescent) {
      for (const p of pages) if (p.permalink === prefix) out.push(p);
    } else {
      for (const p of pages) if (p.permalink.includes(prefix)) out.push(p);
    }
  }

  const navSpecs = [];
  if (entry.nav_page) navSpecs.push(entry.nav_page);
  if (entry.nav_pages) navSpecs.push(...entry.nav_pages);
  for (const np of navSpecs) {
    if (noDescent) {
      for (const p of pages) if (p.navPath === np) out.push(p);
    } else {
      for (const p of pages) if ((p.navPath || "").includes(np)) out.push(p);
    }
  }

  return out;
}

// §6.4. Group pages by their owning index page so an index and its
// leaves stay together; sort each group internally (index first by URL,
// then nav_order leaves with title tie-break, then nav_order-less
// leaves alphabetically). Group order is determined by each group's
// lead item's [nav_order, title]. See _plugins/book-sort.rb for the
// rationale (the book.html state machine depends on index pages
// appearing in the stream immediately before their sub-pages).
export function sortByNavOrder(input) {
  const pages = [...new Set(input)];

  const indexUrls = pages.filter((p) => p.permalink.endsWith("/")).map((p) => p.permalink);

  const groups = new Map();
  for (const p of pages) {
    const url = p.permalink;
    let key;
    if (url.endsWith("/")) {
      key = url;
    } else {
      const owners = indexUrls.filter((iu) => url.startsWith(iu));
      key = owners.length > 0 ? owners.reduce((a, b) => (a.length >= b.length ? a : b)) : url;
    }
    let bucket = groups.get(key);
    if (!bucket) {
      bucket = [];
      groups.set(key, bucket);
    }
    bucket.push(p);
  }

  const sortedGroups = new Map();
  for (const [k, members] of groups) {
    sortedGroups.set(k, sortWithinGroup(members));
  }

  const orderedKeys = [...sortedGroups.keys()].sort((kA, kB) => {
    const a = sortedGroups.get(kA)[0];
    const b = sortedGroups.get(kB)[0];
    const aOrder = a.frontmatter.nav_order ?? Infinity;
    const bOrder = b.frontmatter.nav_order ?? Infinity;
    if (aOrder !== bOrder) return aOrder - bOrder;
    const at = String(a.frontmatter.title || "").toLowerCase();
    const bt = String(b.frontmatter.title || "").toLowerCase();
    return at < bt ? -1 : at > bt ? 1 : 0;
  });

  return orderedKeys.flatMap((k) => sortedGroups.get(k));
}

function sortWithinGroup(members) {
  const indexes = members.filter((p) => p.permalink.endsWith("/"));
  indexes.sort((a, b) => (a.permalink < b.permalink ? -1 : a.permalink > b.permalink ? 1 : 0));

  const leaves = members.filter((p) => !p.permalink.endsWith("/"));
  const withOrder = leaves.filter((p) => p.frontmatter.nav_order != null);
  const withoutOrder = leaves.filter((p) => p.frontmatter.nav_order == null);

  withOrder.sort((a, b) => {
    const d = a.frontmatter.nav_order - b.frontmatter.nav_order;
    if (d !== 0) return d;
    const at = String(a.frontmatter.title || "").toLowerCase();
    const bt = String(b.frontmatter.title || "").toLowerCase();
    return at < bt ? -1 : at > bt ? 1 : 0;
  });
  withoutOrder.sort((a, b) => {
    const at = String(a.frontmatter.title || "").toLowerCase();
    const bt = String(b.frontmatter.title || "").toLowerCase();
    return at < bt ? -1 : at > bt ? 1 : 0;
  });

  return [...indexes, ...withOrder, ...withoutOrder];
}

// ---------------------------------------------------------------------------
// §B  Chapter anchor + URL helpers
// ---------------------------------------------------------------------------

// URL -> `ch-...` slug. Mirrors book-href-rewrite.rb's
// `chapter_anchor` -- replace every `/` with `-`, strip a leading or
// trailing `-`, and prepend `ch-`. The root URL `/` collapses to an
// empty seed; fall back to a slug of `fallbackTitle` so it reads
// `ch-introduction` rather than just `ch-`.
export function chapterAnchorFromUrl(url, fallbackTitle = null) {
  let seed = String(url).replaceAll("/", "-").replace(/^-/, "").replace(/-$/, "");
  if (seed === "" && fallbackTitle) {
    seed = String(fallbackTitle).toLowerCase().replaceAll(" ", "-");
  }
  return "ch-" + seed;
}

// Shared id-seed for a chapter divider article and its title heading.
// Called from both renderChapterDivider and emitPart (landing_is_target).
//
// A chapter with a landing page is named by that page's URL, which no other
// chapter has. One without is named by its title, and two parts can each
// have a chapter of one title (Attributes, in Features and in the Reference),
// so its id also carries its part's number: an id belongs to one element.
// This is where the id differs from the one docs/book.html's template wrote.
function chapterDividerId(chEntry, partNum) {
  let idSeed;
  if (chEntry.landing_page) {
    idSeed = String(chEntry.landing_page).replaceAll("/", "-").replace(/^-/, "").replace(/-$/, "");
  } else {
    idSeed = `pt-${partNum}-${String(chEntry.title ?? "")
      .toLowerCase()
      .replaceAll(" ", "-")}`;
  }
  return `chd-${idSeed}`;
}

// Parent URL for relative-href resolution. Folder-style
// URLs (`/tB/Core/`) are their own parent; single-file URLs
// (`/tB/Core/Const`) drop the trailing segment.
function parentUrlOf(url) {
  if (url.endsWith("/")) return url;
  return url.replace(/[^\/]+$/, "");
}

// ---------------------------------------------------------------------------
// §C  Per-chapter body transform (port of book-chapter-transform.rb)
// ---------------------------------------------------------------------------

// Chapter transforms rewrite attributes across a whole rendered body, so
// each goes through replaceOutsideCode (code-guard.mjs says why). The pages
// documenting this builder are the ones whose code samples hold `id="`,
// `href="#` and `src="/`.

// Mirrors book-chapter-transform.rb WHITESPACE_PATTERNS. Longest
// first; reordering would change the post-transform body and break
// byte-parity. The 12 patterns wrap inter-span whitespace in
// `<span class="w">...</span>`, which the typesetter's reader
// (book/typeset/read.mjs) reads as the white space it holds.
const WHITESPACE_PATTERNS = (() => {
  const SP = " ";
  const NL = "\n";
  const S4 = "    ";
  const S8 = "        ";
  const S12 = "            ";
  const S16 = "                ";
  // biome-ignore format: a table, one entry per line
  return [
    [`</span>${SP}${NL}${SP}${NL}<span`,
     `</span><span class="w">${SP}${NL}${SP}${NL}</span><span`],
    [`</span>${NL}${SP}${NL}<span`,
     `</span><span class="w">${NL}${SP}${NL}</span><span`],
    [`</span>${SP}${NL}${S12}<span`,
     `</span><span class="w">${SP}${NL}${S12}</span><span`],
    [`</span>${SP}${NL}${S8}<span`,
     `</span><span class="w">${SP}${NL}${S8}</span><span`],
    [`</span>${SP}${NL}${S4}<span`,
     `</span><span class="w">${SP}${NL}${S4}</span><span`],
    [`</span>${SP}${NL}<span`,
     `</span><span class="w">${SP}${NL}</span><span`],
    [`</span>${NL}${S16}<span`,
     `</span><span class="w">${NL}${S16}</span><span`],
    [`</span>${NL}${S12}<span`,
     `</span><span class="w">${NL}${S12}</span><span`],
    [`</span>${NL}${S8}<span`,
     `</span><span class="w">${NL}${S8}</span><span`],
    [`</span>${NL}${S4}<span`,
     `</span><span class="w">${NL}${S4}</span><span`],
    [`</span>${NL}<span`,
     `</span><span class="w">${NL}</span><span`],
    [`</span> <span`,
     `</span><span class="w"> </span><span`],
  ];
})();

// Note: the Ruby version consumes a trailing `\n?` to clean up the
// (typically blank) line following each tag. kramdown's markdownify
// emits a true blank line between `</summary>` and the next `<p>`
// (two `\n`s); consuming one `\n` leaves one for compressHtml to
// convert to a space. markdown-it (tbdocs's Phase 3) emits a single
// `\n` between them; consuming it would leave NO whitespace at all,
// and the post-assembly compress would join `</summary><p>` without
// the space Jekyll's compress emits. Drop the `\n?` from all three
// regexes so the separating newline is preserved either way. The
// resulting post-compress bytes are identical for kramdown's input
// (the duplicate `\n` collapses to one space) and now match for
// markdown-it's input too.
const DETAILS_OPEN_RE = /<details[^>]*>/gi;
const DETAILS_CLOSE_RE = /<\/details>/gi;
const SUMMARY_CLOSE_RE = /<\/summary>/gi;
// Open-tag variants: first capture summaries with an id= (preserve the id
// as a lightweight anchor so intra-article href="#..." links still resolve
// after the details/summary are unwrapped); then strip the rest.
const SUMMARY_OPEN_WITH_ID = /<summary\b[^>]*\bid="([^"]+)"[^>]*>/gi;
const SUMMARY_OPEN_RE = /<summary[^>]*>/gi;
const HEADING_SHIFT_RE = /<(\/?)h([1-6])\b/g;

// Mirrors book-chapter-transform.rb#book_chapter_transform. Five
// logical passes, after step 0 reduces a picture in two themes to its light one,
// and a sixth of tbdocs's own, which puts each line of a code block in a block
// element of its own (codeLines, below):
//   1. strip `src="<baseurl>/` prefix (no-op when baseurl is empty)
//   2. unwrap <details>/<summary> tags (FAQ-style collapsibles flatten
//      for print); summary id= attributes are preserved as inline spans
//   3. wrap inter-span whitespace in <span class="w">...</span>
//      (longest pattern first)
//   4. heading shift by N levels (0..3), capping at h7-stub
//   5. anchor-id prefix on all id= attributes and non-empty href="#..."
export function bookChapterTransform(body, baseurl, headingShiftN, chapterAnchor) {
  if (!body) return body;
  // Step 0: a picture in two themes is its light picture alone on paper, a plain image
  // (theme-pictures.mjs).
  let result = lightOnly(body);

  // Step 1: strip the baseurl-prefixed src. With baseurl="" the strip
  // is `src="/` -> `src="`, which removes the leading slash from
  // root-absolute image paths. Matches book-chapter-transform.rb's
  // `gsub!(%(src="#{baseurl}/), %(src="))` -- the Ruby version doesn't
  // gate on empty baseurl either; the include? check is only an
  // optimisation to skip the gsub! call when there's nothing to do.
  const strip = `src="${baseurl}/`;
  if (result.includes(strip)) {
    result = replaceOutsideCode(result, new RegExp(escapeRegExp(strip), "g"), () => `src="`);
  }

  // Step 2: unwrap <details>/<summary>. Summaries with an id= attribute
  // are replaced by a lightweight span that preserves the id, so that
  // intra-article href="#..." links referencing those ids (e.g. FAQ
  // cross-references) continue to resolve after the unwrap.
  result = result.replace(DETAILS_OPEN_RE, "");
  result = result.replace(DETAILS_CLOSE_RE, "");
  result = result.replace(SUMMARY_OPEN_WITH_ID, (_, id) => `<span id="${id}">`);
  result = result.replace(SUMMARY_OPEN_RE, "<span>");
  result = result.replace(SUMMARY_CLOSE_RE, "</span>");

  // Step 2b: strip the just-the-docs `<div class="table-wrapper">`
  // around every <table>. The book-combined layout doesn't run the
  // table_wrappers include, so Jekyll's book.html carries bare
  // `<table>` tags. tbdocs's Phase 3 renderer always wraps tables
  // (see render.mjs's table_open / table_close rules), so undo
  // the wrap here so the per-chapter body matches Jekyll's pre-wrap
  // shape.
  // Attribute-tolerant: render.mjs adds `tabindex="0"` here for WCAG 2.1.1,
  // and an exact-string match silently stopped stripping the moment it did.
  result = result.replace(/<div class="table-wrapper"[^>]*><table>/g, `<table>`);
  result = result.replaceAll(`</table></div>`, `</table>`);

  // Step 3: whitespace span wrapping (longest first).
  for (const [search, replacement] of WHITESPACE_PATTERNS) {
    result = result.replaceAll(search, replacement);
  }

  // Step 4: heading shift by N (0..3 levels; cap at h7-stub).
  const n = Math.max(0, Math.min(3, Number(headingShiftN) || 0));
  if (n > 0) {
    result = result.replace(HEADING_SHIFT_RE, (_, slash, levelStr) => {
      const newLevel = parseInt(levelStr, 10) + n;
      return newLevel > 6 ? `<${slash}h7-stub` : `<${slash}h${newLevel}`;
    });
  }

  // Step 5: anchor-id prefix on every id attribute and every non-empty
  // href="#...". Prefixing all id= (not just heading ids) ensures IAL
  // anchors on table cells/spans and footnote ids (fn:N / fnref:N) are
  // scoped to their chapter, matching the prefixed hrefs that reference
  // them. Bare href="#" placeholder links are left as-is (they have no
  // meaningful in-book target).
  if (chapterAnchor) {
    const prefix = `${chapterAnchor}-`;
    result = replaceOutsideCode(result, / id="/g, () => ` id="${prefix}`);
    result = replaceOutsideCode(result, /href="#([^"]+)"/g, (_, frag) => `href="#${prefix}${frag}"`);
  }

  // Step 6: each line of a code block in a block element of its own.
  result = result.replace(CODE_BLOCK_RE, (_, open, body, close) => open + codeLines(body) + close);

  return result;
}

// Each line of a code block is in an inline span of its own, which keeps its
// newline. The typesetter's reader (book/typeset/read.mjs) relies on it: a
// code block is its lines, and a line that holds a line break is refused.
const CODE_BLOCK_RE = /(<pre\b[^>]*>\s*<code\b[^>]*>)([\s\S]*?)(<\/code>\s*<\/pre>)/g;
const CODE_TOKEN_RE = /(<\/?[a-zA-Z][^>]*>|\n)/;
const VOID_ELEMENTS = new Set(["br", "wbr", "img", "hr", "input"]);

// The body of a <code> as one `<span class="code-line">` per line, each
// ending in its newline. A tag still open at a line end is closed before the
// newline and opened again on the next line, so every line is well formed
// and the text is unchanged. The newline is in a `<span class="w">` of its
// own, as step 3 puts the whitespace between tokens.
function codeLines(body) {
  const lines = [];
  const open = []; // [tag name, opening tag] of each element open here
  let line = "";
  const endLine = (newline) => {
    const closing = open
      .map(([name]) => `</${name}>`)
      .reverse()
      .join("");
    const end = newline ? `<span class="w">${newline}</span>` : "";
    lines.push(`<span class="code-line">${line}${closing}${end}</span>`);
    line = open.map(([, tag]) => tag).join("");
  };
  const trailing = body.endsWith("\n");
  for (const token of (trailing ? body.slice(0, -1) : body).split(CODE_TOKEN_RE)) {
    if (!token) continue;
    if (token === "\n") {
      endLine("\n");
    } else if (token.startsWith("</")) {
      open.pop();
      line += token;
    } else if (token.startsWith("<")) {
      const name = token.slice(1).match(/^[a-zA-Z]+/)[0];
      if (!token.endsWith("/>") && !VOID_ELEMENTS.has(name.toLowerCase())) open.push([name, token]);
      line += token;
    } else {
      line += token;
    }
  }
  endLine(trailing ? "\n" : "");
  return lines.join("");
}

// ---------------------------------------------------------------------------
// §D  Article wrapper assembly (port of book-chapter-body.html)
// ---------------------------------------------------------------------------

// Per-chapter image-path collector. Three top-level
// alternatives: <code>/<pre> (consumed atomically so src= inside code
// samples doesn't count), then a real page-relative `src="..."`
// attribute. The code/pre branches leave m[1] (the quote char)
// undefined; we skip those.
const IMG_SRC_RE_BOOK = new RegExp(
  String.raw`${CODE_OR_PRE.source}|\bsrc=(["'])((?![#/]|[a-zA-Z][a-zA-Z0-9+.\-]*:)[^"']+)\1`,
  "g",
);

// Mutates `seen`. Called once per emitted chapter body so the post-
// pass scan in pdf.mjs's deriveBookOutputs is not needed.
function collectImagePaths(body, seen) {
  for (const m of body.matchAll(IMG_SRC_RE_BOOK)) {
    if (m[1] === undefined) continue;
    const url = m[2];
    const cleanPath = decodeUrlPath(url.split(/[?#]/, 1)[0]);
    if (!cleanPath || seen.has(cleanPath)) continue;
    seen.add(cleanPath);
  }
}

// A src is a URL, and the renderer percent-encodes it: the file
// `IDE/Images/project settings description text.png` is referenced as
// `project%20settings%20description%20text.png`. Every consumer of the
// collected paths wants the name on disk -- pdf.mjs looks it up among the
// source files and copies it out under that name, and the browser that
// renders book.html decodes the URL before it opens the file. Left
// encoded, the lookup missed and the missing-image check stopped the
// build the first time a page with such an image entered the book.
function decodeUrlPath(p) {
  try {
    return decodeURIComponent(p);
  } catch {
    return p; // a stray `%` that begins no escape is part of the name
  }
}

// Per-chapter article wrap. Sub-page detection + kind/name
// capture (1.6a/1.6c), heading-shift level computation, chapter anchor
// derivation, body transform, then <article>...</article> emit.
//
// `opts` keys:
//   articleClassOverride   string. When set, replaces the default "page".
//                          Sub-page styling never kicks in.
//   chapterAnchorOverride  string. Replaces the URL-derived anchor.
//   skipSubPageDetection   truthy. Don't read/update the state machine.
//   skipBaseHeadingShift   truthy. Skip the +1 1.5a base shift.
//   extraHeadingShift      truthy. Apply an additional +1 shift (1.9
//                          chaptered-part extra).
// The book's view of a chapter's pictures: assembleBook sets it for the one synchronous
// assembly it does (an animation's still, and the PNGs when picture_svg.book is false)
// and puts it back after.
let bookPictures = (html) => html;

function emitChapter(out, chapter, opts, subPageState, baseurl, imagePaths) {
  // An empty body is a legitimate chapter -- a landing page that carries
  // only a title. An *absent* one means the page's render result never
  // reached writePdf, and dropping it would remove a chapter from the
  // book with nothing to show for it. The two look identical to a
  // falsy test, so separate them.
  if (typeof chapter.renderedContent !== "string") {
    throw new Error(
      `book: chapter ${chapter.permalink ?? chapter.destPath ?? "(unknown)"} has no ` +
        `renderedContent; refusing to drop it from the book silently`,
    );
  }
  let body = bookPictures(chapter.renderedContent);
  if (!body.trim()) return;

  // book-chapter-body.html line 59-64: if content starts with `<`, use
  // verbatim; otherwise run through markdownify. tbdocs's Phase 3 has
  // already rendered every chapter; the body is HTML regardless.
  // (HTML pages like 404.html go through renderPage which returns
  // rawContent; markdown pages get rendered to HTML in renderPage.)

  const isSubPage = updateSubPageState(chapter, opts, subPageState);

  let n = 0;
  if (!opts.skipBaseHeadingShift) n++;
  if (isSubPage) n++;
  if (opts.extraHeadingShift) n++;

  const chapterAnchor = opts.chapterAnchorOverride ?? chapterAnchorFromUrl(chapter.permalink);

  body = bookChapterTransform(body, baseurl, n, chapterAnchor);
  if (!body.trim()) return;

  // Collect image paths inline so the post-assembly regex
  // sweep in pdf.mjs's deriveBookOutputs can be dropped. The body has
  // already had its `src="<baseurl>/" prefix stripped by step 1 of
  // bookChapterTransform, so URLs match the page-relative shape
  // IMG_SRC_RE_BOOK expects.
  if (imagePaths) collectImagePaths(body, imagePaths);

  const articleClass = pickArticleClass(opts, isSubPage);
  const headerTitle = pickHeaderTitle(chapter, opts, isSubPage, subPageState);

  // Article structure mirrors book-chapter-body.html lines 171-174:
  //   <article class="..." id="...">
  //   <span class="header-string">...</span>
  //   {body}
  //   </article>
  // Pre-compress; the html-compress pass at the end collapses the
  // surrounding whitespace.
  out.push(
    `<article class="${articleClass}" id="${chapterAnchor}"${opts.markArticleClosed ? " data-pdf-bookmark-closed" : ""}>\n`,
  );
  out.push(`<span class="header-string">${headerTitle}</span>\n`);
  // landing_is_target: chapter title heading injected here so it lands
  // inside the landing-page article (making the PDF bookmark navigate to
  // this page rather than the silent chapter-divider page).
  if (opts.prependHtml) out.push(opts.prependHtml);
  out.push(body);
  // Some chapter bodies end with `\n`; some don't. The Liquid template
  // emits `{{ body }}\n</article>`, so we always need a separator
  // before </article>.
  if (!body.endsWith("\n")) out.push("\n");
  out.push("</article>");
}

// book-chapter-body.html lines 75-99. Skipped when skipSubPageDetection
// is truthy. For folder-style URLs (trailing slash), the state captures
// the new index URL + name + kind. For other URLs, returns true when
// the URL starts with the captured index URL.
function updateSubPageState(chapter, opts, state) {
  if (opts.skipSubPageDetection) return false;
  const url = chapter.permalink;
  if (url.endsWith("/")) {
    state.currentIndexUrl = url;
    state.currentIndexName = String(chapter.frontmatter.title ?? "")
      .replaceAll(" Module", "")
      .replaceAll(" module", "")
      .replaceAll(" Class", "")
      .replaceAll(" class", "")
      .replaceAll(" Package", "");
    // book-chapter-body.html line 85-90 reads chapter.content (the
    // pre-rendered markdown source). tbdocs already has the rendered
    // HTML in chapter.renderedContent; the same "first 200 chars,
    // lowercase, look for 'module'" heuristic gives the same answer
    // on the rendered HTML because the H1 text survives kramdown's
    // emit unchanged.
    const head = String(chapter.renderedContent ?? "")
      .slice(0, 200)
      .toLowerCase();
    state.currentIndexKind = head.includes("module") ? "module" : "class";
    return false;
  }
  if (state.currentIndexUrl === "") return false;
  if (url.startsWith(state.currentIndexUrl)) return true;
  state.currentIndexUrl = "";
  return false;
}

// book-chapter-body.html lines 155-170.
function pickArticleClass(opts, isSubPage) {
  if (opts.articleClassOverride) return opts.articleClassOverride;
  let cls = "page";
  if (isSubPage) cls += " sub-chapter";
  if (opts.extraHeadingShift) cls += " chaptered";
  return cls;
}

function pickHeaderTitle(chapter, opts, isSubPage, state) {
  if (opts.articleClassOverride) return chapter.frontmatter.title ?? "";
  if (isSubPage) return `${state.currentIndexName} - ${chapter.frontmatter.title ?? ""}`;
  return chapter.frontmatter.title ?? "";
}

// ---------------------------------------------------------------------------
// §E  Top-level walker (port of book.html's Liquid)
// ---------------------------------------------------------------------------

// biome-ignore format: a table, one entry per line
const ROMAN = [
  "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X",
  "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX",
];

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// assembleBook. Walks site.bookData and
// emits the title page + every <article>, runs the cross-ref rewrite +
// landing-strip pass, runs html-compress. Pure compute; no I/O. The
// returned `imagePaths` is an array of every page-relative `<img
// src=>` path referenced from the assembled body, decoded to the file's
// own name and deduplicated in emit order (Set insertion order).
export function assembleBook(site, pages, staticFiles = null) {
  const bookData = site.bookData;
  if (!bookData) {
    throw new Error("Phase 8: site.bookData is unset; Phase 2 didn't run.");
  }

  const lang = site.config?.lang ?? "en-US";
  // _book.yml's title, or the site's.
  const siteTitle = escapeMarkup(bookData.title ?? site.config?.title ?? "");
  const baseurl = String(site.config?.baseurl ?? "");

  // The book names each animation as its still, and one that shows the pictures' PNGs
  // (picture_svg.book false) names each picture's SVG back as its PNG, before the
  // chapters' images are collected for the PDF tree.
  if (staticFiles) {
    const rels = new Set(staticFiles.map((s) => s.srcRel));
    const png = !pictureSvgOutputs(site.config).book;
    bookPictures = (html) => {
      const still = stillPictures(html, rels, baseurl);
      return png ? pngPictures(still, rels, baseurl) : still;
    };
  }
  const out = [];
  const imagePaths = new Set();
  try {
    out.push(renderBookHead(lang, siteTitle));
    out.push("\n<body>\n");
    // Each volume begins at its title page, which names the file it is set as
    // (the build sets each as a PDF of its own: book/typeset/volumes.mjs), and goes on with the list of the
    // volumes, its front matter and its parts. The parts are numbered on through the
    // volumes, so each part's id is the book's only one.
    const volumes = bookVolumes(bookData);
    let partIdx = 0;
    volumes.forEach((volume, v) => {
      out.push(renderTitlePage(site, siteTitle, volume, v));
      if (volumes.length > 1 && !bookData.books) out.push(renderVolumesPage(volumes, v, bookData.volumes_intro));
      emitFrontMatter(out, volume.frontMatter, baseurl, imagePaths);
      for (const part of volume.parts) emitPart(out, part, partIdx++, site, baseurl, imagePaths);
    });
  } finally {
    bookPictures = (html) => html;
  }
  out.push("\n</body>\n</html>\n");

  let bookHtml = out.join("");
  bookHtml = rewriteBookHrefs(bookHtml, site, pages);
  bookHtml = compressHtml(bookHtml);
  return { bookHtml, imagePaths: [...imagePaths] };
}

// The book's head: its language and title, which the typesetter reads
// (book/typeset/read.mjs). No stylesheet: the design is the typesetter's own.
function renderBookHead(lang, siteTitle) {
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <title>${siteTitle}</title>
</head>`;
}

// Title page matches book.html lines 41-60. The book title
// + subtitle are hardcoded in source HTML, not parameterised through
// the manifest; mirror verbatim.
//
// The build-date is the build's wall-clock time
// (matching Jekyll's `site.time` semantics), not the commitDate. The
// commitDate still appears in parentheses for reference; the headline
// `Built X` date is when the PDF was actually generated. Closes the
// gap when the book is built days after the last commit.
//
// A volume's title page has an id of its own, names the volume under the book's title,
// and carries the file the volume is set as in `data-file`. A book of one volume with no
// file has the page as it always was. `title` is the book's, escaped; the subtitle of a
// book of one volume is _book.yml's `subtitle:`, and with none the page has no subtitle.
function renderTitlePage(site, title, volume = { title: null, file: null }, v = 0) {
  const commit = site.buildInfo?.commit ?? "unknown";
  const commitDate = site.buildInfo?.commitDate ?? "unknown";
  const buildDate = formatBuildDateNow();
  let buildLine;
  if (commit !== "unknown") {
    buildLine =
      commitDate !== "unknown"
        ? `Built ${buildDate} from commit ${commit} (${commitDate}).`
        : `Built ${buildDate} from commit ${commit}.`;
  } else {
    buildLine = `Built ${buildDate}.`;
  }
  const copyright = String(site.config?.footer_content ?? "");
  // The Liquid template has `{%- assign ... -%}` and `{%- if ... -%}`
  // blocks between `<div class="title-footer">` and `<p class="build-info">`
  // that eat all surrounding whitespace; in the source HTML there is
  // NO whitespace between those two tags. Mirror exactly so the post-
  // compress bytes line up. The newline+indent before
  // `<p class="copyright-line">` is preserved (book.html line 58, no
  // whitespace-eaters around it).
  const id = volume.title ? titlePageId(v) : "title-page";
  const file = volume.file ? ` data-file="${escapeMarkupAndQuotes(volume.file)}"` : "";
  if (volume.book) return renderBookTitlePage(site, volume.book, id, file);
  const subtitle = volume.title ? volumeName(volume, v) : site.bookData?.subtitle;
  const subtitleLine = subtitle == null ? "" : `\n    <p class="book-subtitle">${escapeMarkup(subtitle)}</p>`;
  return `<section class="title-page" id="${id}"${file}>
  <div class="title-block">
    <h1 class="book-title">${title}</h1>${subtitleLine}
  </div>
  <div class="title-footer"><p class="build-info">${buildLine}</p>
    <p class="copyright-line">${copyright}</p>
  </div>
</section>`;
}

// The title page of one of several books (booksAsVolumes): its own title, language and
// words. The build's date is written as the book's language writes one.
function renderBookTitlePage(site, book, id, file) {
  const { commit = "unknown", commitDate = "unknown" } = site.buildInfo ?? {};
  const words = {
    date: new Intl.DateTimeFormat(book.lang, { dateStyle: "long" }).format(new Date()),
    commit,
    commit_date: commitDate,
  };
  const buildLine = String(book.build_line ?? "Built {date}.").replace(
    /\{(date|commit|commit_date)\}/g,
    (_, name) => words[name],
  );
  const subtitle =
    book.subtitle == null ? "" : `\n    <p class="book-subtitle">${escapeMarkup(String(book.subtitle))}</p>`;
  const copyright = book.copyright ?? site.config?.footer_content;
  const copyrightLine =
    copyright == null ? "" : `\n    <p class="copyright-line">${escapeMarkup(String(copyright))}</p>`;
  return `<section class="title-page" id="${id}"${file} data-lang="${escapeMarkupAndQuotes(String(book.lang))}">
  <div class="title-block">
    <h1 class="book-title">${escapeMarkup(String(book.title))}</h1>${subtitle}
  </div>
  <div class="title-footer"><p class="build-info">${escapeMarkup(buildLine)}</p>${copyrightLine}
  </div>
</section>`;
}

// The id of volume v's title page, counted from 0: a link to it from another volume opens
// that volume's file at its first page (book/typeset/book.mjs).
function titlePageId(v) {
  return `title-page-${v + 1}`;
}

function volumeName(volume, v) {
  return `Volume ${v + 1}: ${volume.title}`;
}

// The list of the volumes, the first page of each volume after its title page: each
// volume's name links to its title page, so from any volume a reader can open another,
// and says what it holds. It is made from _book.yml, so it stays in step with the
// manifest. The heading is a page's title after the book's heading shift. The paragraph
// before the list is _book.yml's `volumes_intro:`, or VOLUMES_INTRO.
const VOLUMES_INTRO =
  "The book is printed in volumes, each a PDF file of its own. A link to a page in another " +
  "volume opens that volume's file, so keep the files together in one folder.";

function renderVolumesPage(volumes, v, intro) {
  const anchor = `ch-volumes-${v + 1}`;
  const entries = volumes.map((volume, i) => {
    const holds = [volume.subtitle, `In the file ${volume.file}.`]
      .filter(Boolean)
      .map((s) => (/[.!?]$/.test(s) ? s : `${s}.`));
    const parts = volume.parts.map((p) => escapeMarkup(p.title)).join(", ");
    const here = i === v ? " (this volume)" : "";
    return (
      `<dt><a href="#${titlePageId(i)}">${escapeMarkup(volumeName(volume, i))}</a>${here}</dt>\n` +
      `<dd><p>${escapeMarkup(holds.join(" "))}</p><p>Parts: ${parts}.</p></dd>`
    );
  });
  return (
    `<article class="front-matter" id="${anchor}">\n` +
    `<span class="header-string">The Volumes</span>\n` +
    `<h2 id="${anchor}-title">The Volumes</h2>\n` +
    `<p>${escapeMarkup(intro ?? VOLUMES_INTRO)}</p>\n` +
    `<dl>\n${entries.join("\n")}\n</dl>\n</article>`
  );
}

// Build-date is the build's wall-clock time, the
// same shape Jekyll's `site.time | date: "%-d %B %Y"` produces.
// Formatted in the local timezone (matching `getDate()` / `getMonth()`
// / `getFullYear()` semantics).
function formatBuildDateNow() {
  const d = new Date();
  return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

// Part divider matches book.html lines 102-117. Order of
// optional pieces: title (H1 or silent <p>) -> subtitle -> intro.
function renderPartDivider(part, partNum, site) {
  // landing_is_target: the part title heading moves to the landing page
  // article (see emitPart), so the divider always renders silently.
  const useSilent = part.no_outline_entry || part.landing_is_target;
  const silent = useSilent ? " silent" : "";
  // Jekyll's `{%- for part -%}` eats the leading whitespace before
  // `<article`; emit with no leading newline so `</article><article>`
  // / `</section><article>` join directly.
  let out = `<article class="part-divider${silent}" id="pt-${partNum}">\n`;
  out += `  <span class="part-title-string">${part.title}</span>\n`;
  out += `  <p class="part-number">Part ${ROMAN[partNum - 1] ?? ""}</p>\n`;
  if (useSilent) {
    out += `  <p class="part-title-silent">${part.title}</p>`;
  } else {
    const closedAttr = part.outline_closed ? ` data-pdf-bookmark-closed` : ``;
    out += `  <h1 id="pt-${partNum}-title"${closedAttr}>${part.title}</h1>`;
  }
  const { subtitleHtml, introHtml } = part._rendered ?? renderPartText(part, site.markdown);
  if (subtitleHtml !== undefined) out += `\n  <p class="part-subtitle">${subtitleHtml}</p>`;
  if (introHtml !== undefined) out += `\n  <div class="part-intro">${introHtml}</div>`;
  out += `\n</article>`;
  return out;
}

// A part's subtitle and intro as HTML. book.html line 111-112: subtitle |
// markdownify | remove '<p>' | remove '</p>' | strip; the intro is rendered
// whole. Through the markdown-it instance Phase 3 stashed on site.markdown.
function renderPartText(part, md) {
  const out = {};
  if (!part.subtitle && !part.intro) return out;
  if (!md) {
    throw new Error("Phase 8: site.markdown is unset; Phase 3 didn't run before assembleBook.");
  }
  if (part.subtitle) {
    out.subtitleHtml = md.render(String(part.subtitle)).replaceAll("<p>", "").replaceAll("</p>", "").trim();
  }
  if (part.intro) out.introHtml = md.render(String(part.intro));
  return out;
}

// Renders every part's subtitle and intro into `part._rendered`, for an
// assembly that has no markdown-it instance: the book is assembled on a
// worker, and markdown-it cannot cross the thread boundary.
export function prerenderPartText(bookData, md) {
  for (const part of bookData?.parts ?? []) part._rendered = renderPartText(part, md);
}

// Chapter divider matches book.html lines 218-227.
function renderChapterDivider(chEntry, partNum) {
  const dividerId = chapterDividerId(chEntry, partNum);
  // landing_is_target: the chapter title heading moves to the landing page
  // article (see emitPart), so the divider always renders silently.
  const useSilent = chEntry.no_outline_entry || chEntry.landing_is_target;
  const silent = useSilent ? " silent" : "";
  // No leading newline -- mirrors Jekyll's `{%- for ch_entry -%}` strip.
  let out = `<article class="chapter-divider${silent}" id="${dividerId}">\n`;
  if (useSilent) {
    out += `  <p class="chapter-title-silent">${chEntry.title}</p>`;
  } else {
    const closedAttr = chEntry.outline_closed ? ` data-pdf-bookmark-closed` : ``;
    out += `  <h2 id="${dividerId}-title"${closedAttr}>${chEntry.title}</h2>`;
  }
  if (chEntry.subtitle) {
    // book.html line 224-226: chapter subtitle is NOT markdownified --
    // emitted verbatim.
    out += `\n  <p class="chapter-subtitle">${chEntry.subtitle}</p>`;
  }
  out += `\n</article>`;
  return out;
}

// book.html lines 77-99: front-matter loop. Each fm entry's _chapters
// are emitted with article_class_override='front-matter' and
// skip_sub_page_detection=true. The root URL `/` collapses to an empty
// anchor seed; supply `ch-{fm.title-slug}` as the override.
function emitFrontMatter(out, frontMatter, baseurl, imagePaths) {
  const state = { currentIndexUrl: "", currentIndexKind: "class", currentIndexName: "" };
  for (const fm of frontMatter) {
    for (const chapter of fm._chapters ?? []) {
      const fmAnchor =
        chapter.permalink === "/"
          ? `ch-${String(fm.title ?? "")
              .toLowerCase()
              .replaceAll(" ", "-")}`
          : null;
      // No inter-article whitespace -- Jekyll's `{%- for -%}` and
      // `{%- include -%}` strip everything around the include.
      emitChapter(
        out,
        chapter,
        {
          articleClassOverride: "front-matter",
          chapterAnchorOverride: fmAnchor,
          skipSubPageDetection: true,
        },
        state,
        baseurl,
        imagePaths,
      );
    }
  }
}

// book.html lines 101-282: numbered parts loop. Emits part-divider,
// optional foreword, optional chaptered-part landing, then the chapter
// content. The sub-page state machine resets per chapter (chaptered)
// or runs across the whole part (flat).
function emitPart(out, part, partIdx, site, baseurl, imagePaths) {
  // A chapter of one of several books (booksAsVolumes): the page alone, its headings as
  // they are.
  if (part.bare) {
    for (const chapter of part._chapters ?? []) {
      const chapterAnchorOverride = chapterAnchorFromUrl(chapter.permalink, part.title);
      const opts = { chapterAnchorOverride, skipSubPageDetection: true, skipBaseHeadingShift: true };
      emitChapter(out, chapter, opts, {}, baseurl, imagePaths);
    }
    return;
  }
  const partNum = partIdx + 1;
  out.push(renderPartDivider(part, partNum, site));

  if (part.foreword_page && part._foreword) {
    const state = { currentIndexUrl: "", currentIndexKind: "class", currentIndexName: "" };
    emitChapter(
      out,
      part._foreword,
      {
        articleClassOverride: "part-foreword",
        skipSubPageDetection: true,
        skipBaseHeadingShift: !!part.no_heading_shift,
      },
      state,
      baseurl,
      imagePaths,
    );
  }

  if (part.chapters && part.landing_page && part._landing) {
    const state = { currentIndexUrl: "", currentIndexKind: "class", currentIndexName: "" };
    const landingOpts = {
      skipSubPageDetection: true,
      skipBaseHeadingShift: !!part.no_heading_shift,
    };
    if (part.landing_is_target) {
      const closedAttr = part.outline_closed ? ` data-pdf-bookmark-closed` : ``;
      landingOpts.prependHtml = `<h1 data-divider-heading id="pt-${partNum}-title"${closedAttr}>${part.title}</h1>\n`;
    }
    emitChapter(out, part._landing, landingOpts, state, baseurl, imagePaths);
  }

  if (part.chapters) {
    for (const chEntry of part.chapters) {
      out.push(renderChapterDivider(chEntry, partNum));
      const state = { currentIndexUrl: "", currentIndexKind: "class", currentIndexName: "" };
      // For no_outline_entry chapters the outline entry is the first content
      // heading; stamp the first non-empty article so parseOutline can find it.
      let closedPending = !!(chEntry.no_outline_entry && chEntry.outline_closed);
      for (const chapter of chEntry._chapters ?? []) {
        const flags = chapteredFlags(part, chEntry);
        if (closedPending && chapter.renderedContent?.trim()) {
          flags.markArticleClosed = true;
          closedPending = false;
        }
        if (chEntry.landing_is_target && chEntry.landing_page && chapter.permalink === chEntry.landing_page) {
          const dividerId = chapterDividerId(chEntry, partNum);
          const closedAttr = chEntry.outline_closed ? ` data-pdf-bookmark-closed` : ``;
          flags.prependHtml = `<h2 data-divider-heading id="${dividerId}-title"${closedAttr}>${chEntry.title}</h2>\n`;
        }
        emitChapter(out, chapter, flags, state, baseurl, imagePaths);
      }
    }
  } else {
    const state = { currentIndexUrl: "", currentIndexKind: "class", currentIndexName: "" };
    for (const chapter of part._chapters ?? []) {
      const isPartLanding = part.landing_page && chapter.permalink === part.landing_page;
      const flags = {};
      if (part.no_heading_shift) flags.skipBaseHeadingShift = true;
      if (isPartLanding) {
        flags.skipSubPageDetection = true;
        if (part.landing_is_target) {
          const closedAttr = part.outline_closed ? ` data-pdf-bookmark-closed` : ``;
          flags.prependHtml = `<h1 data-divider-heading id="pt-${partNum}-title"${closedAttr}>${part.title}</h1>\n`;
        }
      }
      emitChapter(out, chapter, flags, state, baseurl, imagePaths);
    }
  }
}

// book.html lines 242-250: per-chaptered-chapter flag combinations.
//   part.no_heading_shift && ch_entry.no_heading_shift: skipBase=true
//   part.no_heading_shift                              : skipBase=true, extra=true
//   ch_entry.no_heading_shift                          : (no flags)
//   default                                            : extra=true
function chapteredFlags(part, chEntry) {
  const partSkip = !!part.no_heading_shift;
  const chSkip = !!chEntry.no_heading_shift;
  const flags = {};
  if (partSkip && chSkip) {
    flags.skipBaseHeadingShift = true;
  } else if (partSkip) {
    flags.skipBaseHeadingShift = true;
    flags.extraHeadingShift = true;
  } else if (chSkip) {
    // no flags
  } else {
    flags.extraHeadingShift = true;
  }
  return flags;
}

// ---------------------------------------------------------------------------
// §F  Cross-reference rewrite + landing-strip (port of book-href-rewrite.rb)
// ---------------------------------------------------------------------------

const EXTERNAL_PREFIXES = ["http://", "https://", "mailto:", "#"];

// Walk each <article id="ch-..."> block, resolve relative
// hrefs, rewrite in-book targets to `#ch-...` anchors, point every other
// site link at the page on the website, strip the redundant landing-page
// heading.
//
// tbdocs derives redirect-from stubs from each page's
// `frontmatter.redirect_from` and passes an extended array to the map
// builders below. Each stub carries `canonicalPermalink` so that
// `buildUrlToAnchor` can resolve redirect-from URLs to the same anchor
// as the canonical page, rather than a dangling `ch-tB-Core-X` anchor
// that no article in the book carries.
export function rewriteBookHrefs(html, site, pages) {
  const bookData = site.bookData;
  if (!bookData) return html;
  const baseurl = normalizeBaseurl(site.config?.baseurl);
  // Same shape offline.mjs gives its own siteUrl, so a CI build given
  // --url points the book at the deploy it belongs to.
  const siteUrl = String(site.config?.url ?? "").replace(/\/+$/, "");
  const pagesWithStubs = augmentWithRedirectStubs(pages);
  const urlToAnchor = buildUrlToAnchor(bookData, pagesWithStubs);
  if (urlToAnchor.size === 0) return html;
  const anchorToParent = buildAnchorToParent(bookData, pagesWithStubs);
  const stripTargets = buildLandingStripTargets(bookData);
  const volumeOf = bookData.books ? buildAnchorToVolume(bookData, pagesWithStubs) : null;

  return html.replace(
    /(<article[^>]*id="(ch-[^"]+)"[^>]*>)([\s\S]*?)(<\/article>)/g,
    (_, open, anchorId, body, close) => {
      if (stripTargets.has(anchorId)) {
        const level = stripTargets.get(anchorId);
        // The negative lookahead skips injected divider headings
        // (data-divider-heading) so the strip only removes the landing
        // page's own source heading, not the one landing_is_target injects.
        const re = new RegExp(`<${level}\\b(?![^>]*data-divider-heading)[^>]*>[\\s\\S]*?</${level}>`);
        body = body.replace(re, "");
      }
      const parentUrl = anchorToParent.get(anchorId);
      if (parentUrl) {
        // Of several books each stands alone: a page of another is not in this one.
        const here = volumeOf
          ? {
              get: (url) =>
                volumeOf.get(urlToAnchor.get(url)) === volumeOf.get(anchorId) ? urlToAnchor.get(url) : null,
            }
          : urlToAnchor;
        body = rewriteBodyHrefs(body, parentUrl, here, baseurl, siteUrl);
      }
      return open + body + close;
    },
  );
}

function rewriteBodyHrefs(body, parentUrl, urlToAnchor, baseurl, siteUrl) {
  return replaceOutsideCode(body, /href="([^"]*)"/g, (whole, href) => {
    if (EXTERNAL_PREFIXES.some((p) => href.startsWith(p))) return whole;
    const abs = resolveHref(href, parentUrl);
    if (!abs || !abs.startsWith("/")) return whole;
    const [pathPart, fragPart] = splitHash(abs);
    const lookupPath = stripBaseurl(pathPart, baseurl);
    const target = urlToAnchor.get(lookupPath);
    if (target) {
      return fragPart ? `href="#${target}-${fragPart}"` : `href="#${target}"`;
    }
    // Not in the book. A site path is dead in a PDF -- the viewer
    // resolves it against the file on the reader's disk -- so the link
    // opens the page on the website instead. The book pass of --check
    // lists each one as OUT OF BOOK (check.mjs, TREES.pdf): that list is
    // what says which pages the book leaves out and still links to.
    const missPath = fragPart ? `${lookupPath}#${fragPart}` : lookupPath;
    return siteUrl ? `href="${siteUrl}${baseurl}${missPath}"` : `href="${missPath}"`;
  });
}

// Mirrors book-href-rewrite.rb#resolve_href. Uses Web URL +
// dummy origin so RFC-3986 path normalisation is handled by the
// stdlib.
function resolveHref(href, parentUrl) {
  if (href.startsWith("/")) return href;
  try {
    const base = "http://x" + parentUrl;
    const merged = new URL(href, base);
    return merged.hash ? `${merged.pathname}${merged.hash}` : merged.pathname;
  } catch {
    return null;
  }
}

function splitHash(abs) {
  const i = abs.indexOf("#");
  if (i === -1) return [abs, null];
  return [abs.slice(0, i), abs.slice(i + 1)];
}

function stripBaseurl(p, baseurl) {
  if (!baseurl) return p;
  if (p === baseurl) return "/";
  if (p.startsWith(baseurl + "/")) return p.slice(baseurl.length);
  return p;
}

// Which `<article>` anchors carry a "strip the first HN
// heading" instruction, and at what heading level. Mirrors
// book-href-rewrite.rb#build_landing_strip_targets.
function buildLandingStripTargets(bookData) {
  const map = new Map();
  for (const part of bookData.parts ?? []) {
    const partSkipBase = !!part.no_heading_shift;
    if (part.landing_page && !(part.no_outline_entry && !part.landing_is_target)) {
      const level = partSkipBase ? 1 : 2;
      const anchor = chapterAnchorFromUrl(part.landing_page, part.title);
      map.set(anchor, `h${level}`);
    }
    for (const ch of part.chapters ?? []) {
      // Strip landing H1 unless no_outline_entry is set WITHOUT landing_is_target
      // (no_outline_entry promotes the landing's own H1 to the outline entry, so
      // it must not be stripped; landing_is_target replaces it with an injected H2
      // and still needs the landing H1 removed).
      if (!ch.landing_page || (ch.no_outline_entry && !ch.landing_is_target)) continue;
      const chSkipExtra = !!ch.no_heading_shift;
      let level = 1;
      if (!partSkipBase) level++;
      if (!chSkipExtra) level++;
      const anchor = chapterAnchorFromUrl(ch.landing_page, ch.title);
      map.set(anchor, `h${level}`);
    }
  }
  return map;
}

// Synthesize redirect-stub Page-likes from each real page's
// `frontmatter.redirect_from`. The result is the original pages
// array concatenated with one virtual page per redirect-from URL,
// each carrying the from-URL as its permalink and inheriting the
// source page's `navPath` (so nav_page / nav_pages selectors still
// match). Mirrors jekyll-redirect-from's `:site, :post_read` Page
// generation.
function augmentWithRedirectStubs(pages) {
  const out = pages.slice();
  for (const p of pages) {
    const from = p.frontmatter?.redirect_from;
    if (from == null) continue;
    const fromList = Array.isArray(from) ? from : [from];
    for (const fromPath of fromList) {
      if (typeof fromPath !== "string" || fromPath === "") continue;
      out.push({
        permalink: fromPath,
        canonicalPermalink: p.permalink,
        navPath: p.navPath,
        frontmatter: { title: p.frontmatter?.title ?? "" },
      });
    }
  }
  return out;
}

// Iterate every book-yml entry that contributes one or
// more pages to the book. Mirrors book-href-rewrite.rb#book_entries.
function bookEntries(bookData) {
  if (!bookData) return [];
  const entries = [];
  for (const fm of bookData.front_matter ?? []) entries.push(fm);
  for (const part of bookData.parts ?? []) {
    if (part.page || part.pages || part.nav_page || part.nav_pages || part.landing_page) {
      entries.push(part);
    }
    if (part.foreword_page) {
      entries.push({ page: part.foreword_page, title: part.title, no_descent: true });
    }
    for (const ch of part.chapters ?? []) entries.push(ch);
  }
  return entries;
}

// Pages selected by one entry. Mirrors
// book-href-rewrite.rb#entry_pages. Uses a Set to dedup.
function entryPages(entry, pages) {
  const out = new Set();
  const noDescent = !!entry.no_descent;

  const urlSpecs = [];
  if (entry.page) urlSpecs.push(entry.page);
  if (entry.pages) urlSpecs.push(...entry.pages);
  for (const prefix of urlSpecs) {
    for (const p of pages) {
      if (noDescent ? p.permalink === prefix : p.permalink.includes(prefix)) {
        out.add(p);
      }
    }
  }

  const navSpecs = [];
  if (entry.nav_page) navSpecs.push(entry.nav_page);
  if (entry.nav_pages) navSpecs.push(...entry.nav_pages);
  for (const np of navSpecs) {
    for (const p of pages) {
      const navPath = p.navPath;
      if (!navPath) continue;
      if (noDescent ? navPath === np : navPath.includes(np)) {
        out.add(p);
      }
    }
  }

  if (entry.landing_page) {
    for (const p of pages) if (p.permalink === entry.landing_page) out.add(p);
  }

  return [...out].filter(excepted(entry));
}

// Permalink -> chapter-anchor map. Folder-style indexes
// get an alt entry without the trailing slash; .html-suffixed
// permalinks get an alt entry without .html; bare permalinks get an
// alt entry with .html appended. Smooths over the live-site's server-
// side trailing-slash redirect since the PDF has no server.
function buildUrlToAnchor(bookData, pages) {
  const map = new Map();
  for (const entry of bookEntries(bookData)) {
    for (const page of entryPages(entry, pages)) {
      const anchor = chapterAnchorFromUrl(page.permalink, entry.title);
      map.set(page.permalink, anchor);
      if (page.permalink.endsWith("/")) {
        map.set(page.permalink.replace(/\/$/, ""), anchor);
      } else if (page.permalink.endsWith(".html")) {
        map.set(page.permalink.replace(/\.html$/, ""), anchor);
      } else {
        map.set(page.permalink + ".html", anchor);
      }
    }
  }
  // Second pass: map redirect-from URLs to the same anchor as their
  // canonical page. The main loop may have already set a stub's permalink
  // to a wrong anchor (when a page:/nav_page: prefix matches the stub's
  // redirect URL, e.g. page: /tB/Modules/ matches /tB/Modules/HiddenModule/VarPtr
  // even though the real article is at /tB/Modules/Information/VarPtr).
  // Always override with the canonical anchor, so drop the map.has() guard.
  for (const page of pages) {
    if (!page.canonicalPermalink) continue;
    const canonicalAnchor = map.get(page.canonicalPermalink);
    if (!canonicalAnchor) continue;
    map.set(page.permalink, canonicalAnchor);
    if (page.permalink.endsWith("/")) {
      map.set(page.permalink.replace(/\/$/, ""), canonicalAnchor);
    } else if (page.permalink.endsWith(".html")) {
      map.set(page.permalink.replace(/\.html$/, ""), canonicalAnchor);
    } else {
      map.set(page.permalink + ".html", canonicalAnchor);
    }
  }
  return map;
}

// Which of several books each chapter is in, by its anchor.
function buildAnchorToVolume(bookData, pages) {
  const map = new Map();
  for (const entry of bookEntries(bookData)) {
    for (const page of entryPages(entry, pages)) {
      map.set(chapterAnchorFromUrl(page.permalink, entry.title), entry._volume);
    }
  }
  return map;
}

function buildAnchorToParent(bookData, pages) {
  const map = new Map();
  for (const entry of bookEntries(bookData)) {
    for (const page of entryPages(entry, pages)) {
      map.set(chapterAnchorFromUrl(page.permalink, entry.title), parentUrlOf(page.permalink));
    }
  }
  return map;
}

// ---------------------------------------------------------------------------
// §G  Coverage: every page has a manifest entry, in the book or out of it
// ---------------------------------------------------------------------------

// A page no entry selects is simply absent from the book, and for a long
// time nothing said so: the IDE, Challenges and Videos sections were all
// missing that way, and so were pages as plainly book material as Data
// Types and Enumerations. `left_out:` in _book.yml names the pages that
// are out on purpose, each with a reason, so every page has an entry one
// way or the other and a warning here means a decision nobody has made.
//
// Runs after resolveBookChapters. Returns five lists, all empty on a
// consistent manifest:
//   unlisted      pages in no book entry and no left_out entry
//   both          pages a book entry selects and left_out also names
//   emptyEntries  book entries that select no page
//   emptyLeftOut  left_out entries that match no page -- the page was
//                 renamed or deleted, and the entry would outlive it
//   missingUrls   landing_page / foreword_page URLs no page publishes at
export function bookCoverage(bookData, pages) {
  const out = { unlisted: [], both: [], emptyEntries: [], emptyLeftOut: [], missingUrls: [] };
  if (!bookData) return out;

  // The emission sites of emitFrontMatter and emitPart, and no others: a
  // flat part's landing is the head of its _chapters, a chaptered part's
  // is emitted on its own.
  const inBook = new Set();
  for (const fm of bookData.front_matter ?? []) {
    for (const p of fm._chapters ?? []) inBook.add(p);
  }
  for (const part of bookData.parts ?? []) {
    if (part._foreword) inBook.add(part._foreword);
    if (part.chapters && part._landing) inBook.add(part._landing);
    for (const p of part._chapters ?? []) inBook.add(p);
    for (const ch of part.chapters ?? []) {
      for (const p of ch._chapters ?? []) inBook.add(p);
    }
  }

  const leftOut = new Set();
  for (const entry of bookData.left_out ?? []) {
    const matched = collectMatches(entry, pages);
    if (matched.length === 0) out.emptyLeftOut.push(describeEntry("left_out", entry));
    for (const p of matched) leftOut.add(p);
  }

  for (const p of pages) {
    // The book itself: layout book-combined, which assembleBook fills.
    if (p.frontmatter?.layout === "book-combined") continue;
    const inside = inBook.has(p);
    const outside = leftOut.has(p);
    if (!inside && !outside) out.unlisted.push(p);
    else if (inside && outside) out.both.push(p);
  }
  // `pages` is in basename order (discover.mjs); by path, a section's
  // pages read together.
  const bySrc = (a, b) => (a.srcRel < b.srcRel ? -1 : a.srcRel > b.srcRel ? 1 : 0);
  out.unlisted.sort(bySrc);
  out.both.sort(bySrc);

  const urls = new Set(pages.map((p) => p.permalink));
  const checkUrl = (where, key, url) => {
    if (url && !urls.has(url)) out.missingUrls.push(`${where} ${key}: ${url}`);
  };
  for (const fm of bookData.front_matter ?? []) {
    if (!fm._chapters?.length) out.emptyEntries.push(describeEntry("front_matter", fm));
  }
  for (const part of bookData.parts ?? []) {
    const where = describeEntry("part", part);
    checkUrl(where, "landing_page", part.landing_page);
    checkUrl(where, "foreword_page", part.foreword_page);
    if (!part.chapters && !part._chapters?.length) out.emptyEntries.push(where);
    for (const ch of part.chapters ?? []) {
      const chWhere = describeEntry("chapter", ch);
      checkUrl(chWhere, "landing_page", ch.landing_page);
      if (!ch._chapters?.length) out.emptyEntries.push(chWhere);
    }
  }
  return out;
}

function describeEntry(kind, entry) {
  const name = entry.title ?? entry.reason;
  return name ? `${kind} "${name}"` : `${kind} ${JSON.stringify(entry)}`;
}

// The warning text for bookCoverage's result, one line per finding, each
// section headed by what to do about it. [] when there is nothing to say.
export function formatBookCoverage(c) {
  const lines = [];
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const section = (items, head, fmt) => {
    if (!items.length) return;
    lines.push(head);
    for (const x of items) lines.push(`  ${fmt(x)}`);
  };
  const page = (p) => `${p.srcRel}  (${p.permalink})`;
  section(
    c.unlisted,
    `${count(c.unlisted.length, "page has", "pages have")} no entry in _book.yml -- ` +
      `add each to a part, or to left_out with a reason:`,
    page,
  );
  section(
    c.both,
    `${count(c.both.length, "page is", "pages are")} in the book and in left_out as well -- ` +
      `remove the left_out entry:`,
    page,
  );
  section(
    c.emptyEntries,
    `${count(c.emptyEntries.length, "book entry selects", "book entries select")} no page:`,
    (x) => x,
  );
  section(
    c.emptyLeftOut,
    `${count(c.emptyLeftOut.length, "left_out entry matches", "left_out entries match")} no page -- ` +
      `remove or correct:`,
    (x) => x,
  );
  section(
    c.missingUrls,
    `${count(c.missingUrls.length, "landing or foreword URL names", "landing or foreword URLs name")} no page:`,
    (x) => x,
  );
  return lines;
}
