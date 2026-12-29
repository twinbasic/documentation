// The offline tree's copy of just-the-docs.js: navLink() and initSearch() do not
// work under file://, so each is replaced by a version that does
// (builder/theme.mjs, offlineAssets). The search index's script, search-index.js,
// is written by the searchIndex task (builder/search-index.mjs).

import * as acorn from "acorn";
import * as acornWalk from "acorn-walk";

// The "Patched by _plugins/offlinify.rb" comment strings are kept
// verbatim from the Ruby Offlinify constants so the patched JS is
// byte-identical to Jekyll's _site-offline/assets/js/just-the-docs.js.
// Changing them changes the offline output, which is expected to match
// Jekyll's offlinify byte for byte.
const JTD_NAVLINK_REPLACEMENT = `function navLink() {
  // Patched by _plugins/offlinify.rb for file:// compatibility.
  // Compare resolved a.href against window.location.href so the
  // active link resolves correctly under both http(s):// and file://.
  var here = window.location.href.split('#')[0].split('?')[0];
  var links = document.getElementById('site-nav').querySelectorAll('a.nav-list-link');
  for (var i = 0; i < links.length; i++) {
    if (links[i].href === here) return links[i];
  }
  return null;
}`;

const JTD_INITSEARCH_FN_REPLACEMENT = `function initSearch() {
  // Patched by _plugins/offlinify.rb for file:// compatibility, and for the
  // lazy load of the pre-built index (WIP.Search.md, "The pre-built index"):
  // initSearch() only defines how to load the index -- loadIndex() below --
  // and hands that to searchLoaded(), which wires up the search box right
  // away but doesn't call loadIndex() until the first keystroke. The online
  // copy fetches search-index.json, which browsers block under file://; here
  // it is a script that sets window.SEARCH_INDEX (search-index.js, the
  // entries and their index in one), added to the page then, so a page never
  // searched from loads nothing for it.
  function loadIndex(onSuccess, onError) {
    if (window.SEARCH_INDEX) {
      setTimeout(build, 0);
      return;
    }
    var script = document.createElement('script');
    script.src = (window.OFFLINE_SITE_ROOT || '') + 'assets/js/search-index.js';
    script.onload = function() { setTimeout(build, 0); };
    script.onerror = function() {
      // Removed, so that the next keystroke's retry adds it again.
      document.head.removeChild(script);
      console.log('Offlinify: search-index.js did not load');
      onError();
    };
    document.head.appendChild(script);

    function build() {
      try {
        var data = window.SEARCH_INDEX;
        var docs = data && data.docs;
        if (!docs || !data.index) {
          console.log('Offlinify: search-index.js set no index');
          onError();
          return;
        }
        // Rebuild each doc.url from doc.relUrl (no baseurl prefix) so
        // search-result clicks land on the right file regardless of
        // whatever baseurl the site was built with. Upstream sets
        // \`link.href = doc.url\`, so this is the value users navigate
        // to. Reading from doc.relUrl each time (not doc.url) keeps this
        // idempotent, since a failed load can retry and run it again.
        var siteRoot = window.OFFLINE_SITE_ROOT || '';
        for (var i in docs) {
          var rel = docs[i].relUrl;
          if (typeof rel === 'string' && rel.charAt(0) === '/') {
            var hash = '';
            var hashIdx = rel.indexOf('#');
            if (hashIdx !== -1) {
              hash = rel.slice(hashIdx);
              rel = rel.slice(0, hashIdx);
            }
            rel = rel.slice(1); // strip leading /
            if (rel.endsWith('/')) {
              rel = rel + 'index.html';
            } else {
              var lastSlash = rel.lastIndexOf('/');
              var lastSeg = lastSlash === -1 ? rel : rel.slice(lastSlash + 1);
              if (lastSeg.indexOf('.') === -1) rel = rel + '.html';
            }
            docs[i].url = siteRoot + rel + hash;
          }
        }
        // The online copy's lunr patches and lunr.Index.load
        // (indexFromData()).
        onSuccess(indexFromData(data), docs);
      } catch (e) {
        console.log('Error loading search index: ' + e);
        onError();
      }
    }
  }

  searchLoaded(loadIndex);
}`;

// Pure-compute: apply the navLink + initSearch patches to a
// just-the-docs.js source string. Returns `{ text, patches, warnings }`.
// `warnings` is an array of warning lines for any patch that couldn't
// be located -- the caller decides whether to log them.
//
// Phase 11 (B11): parses just-the-docs.js with acorn, walks for
// FunctionDeclaration nodes named `navLink` / `initSearch`, and
// replaces them by string-slicing at the node ranges -- so the
// non-patched regions stay byte-identical to the upstream source.
// Survives cosmetic upstream edits (variable renames, whitespace
// changes inside the function body) that would have broken anchored
// regex matches.
//
// `just-the-docs.js` is a vendored asset; it
// only changes when the operator deliberately re-extracts after a
// gem bump. A parse error here means that re-extraction landed
// something acorn can't read -- fix it at the time, no defensive
// fallback shimmed in.
export function deriveOfflineJtdJs(src) {
  const ast = acorn.parse(src, {
    ecmaVersion: "latest",
    sourceType: "script",
    ranges: true,
  });

  const edits = [];
  acornWalk.simple(ast, {
    FunctionDeclaration(node) {
      if (!node.id) return;
      if (node.id.name === "navLink") {
        edits.push({ start: node.start, end: node.end, replacement: JTD_NAVLINK_REPLACEMENT, label: "navLink()" });
      } else if (node.id.name === "initSearch") {
        edits.push({
          start: node.start,
          end: node.end,
          replacement: JTD_INITSEARCH_FN_REPLACEMENT,
          label: "initSearch()",
        });
      }
    },
  });

  // Apply edits right-to-left so earlier offsets stay valid.
  edits.sort((a, b) => b.start - a.start);
  let out = src;
  for (const e of edits) {
    out = out.slice(0, e.start) + e.replacement + out.slice(e.end);
  }
  // Patch list in source order for nicer log output.
  const patches = edits
    .slice()
    .sort((a, b) => a.start - b.start)
    .map((e) => e.label);

  const warnings = [];
  const found = new Set(patches);
  if (!found.has("navLink()")) {
    warnings.push(
      "AST walk found no navLink() declaration in just-the-docs.js -- " +
        "nav-active detection will be broken under file://.",
    );
  }
  if (!found.has("initSearch()")) {
    warnings.push(
      "AST walk found no initSearch() declaration in just-the-docs.js -- " + "offline search will not work.",
    );
  }
  return { text: out, patches, warnings };
}
