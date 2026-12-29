// The search page's query, for a tool that has no page: `search` asks a lunr index
// what the docs theme's search box asks it. It is a replica, not an approximation,
// of the query in builder/themes/docs/vendor/just-the-docs/assets/js/just-the-docs.js
// (WIP.Search.md): a change to either is made in both, and test/search.test.mjs
// compares the two. eval/site_search.mjs is the command line over it.

import { exactName, indexTermKey, phraseKey } from "../../builder/search-index.mjs";

// Every field but `exact`, `primary` and `index`, which only their own
// clauses may search: otherwise the trailing wildcard `node*` matches
// `nodes_`.
// A plain word, one that isn't a qualified name, completes with the
// trailing wildcard in all of them but `qualified` (see search()).
const TEXT_FIELDS = ["title", "content", "names", "qualified", "page", "relUrl"];
const PLAIN_FIELDS = ["title", "content", "names", "page", "relUrl"];

// Matches just-the-docs.js: the kinds tB/symbols.json gives its symbols,
// less `enumvalue`, which nobody types. A query naming one thing plus its
// kind -- `With statement`, `AddressOf operator` -- is treated as naming
// that thing. Exported for eval/search_quality.mjs's name-and-kind set.
export const KIND_WORDS = [
  "operator",
  "statement",
  "attribute",
  "keyword",
  "directive",
  "class",
  "method",
  "property",
  "module",
  "function",
  "constant",
  "enum",
  "object",
  "member",
  "sub",
  "package",
  "interface",
  "control",
  "event",
  "type",
  "field",
];

// Matches just-the-docs.js's smart dot split exactly (see that file and
// WIP.Search.md's "Design" §3): a token is kept whole, and where a `.`
// sits between identifier characters on both sides it is also split into
// parts, dropping parts of one character, so `Debug.Print` still matches
// its own entry first while `1.0`, `e.g.` and `i.e.` add nothing. Marked
// with a NUL and split there, not found with a lookbehind, exactly as the
// client does it (the client must run on Safari before 16.4).
const DOT_SPLIT = /([A-Za-z_]\w*)\.(?=[A-Za-z_])/g;

// Matches just-the-docs.js's boostWholeTitles(): a query of two or more
// words that reads the same as a result's whole title, or its page title and
// title together, scores WHOLE_TITLE_BOOST times as much (`Return Syntax`,
// `DTPicker Properties`). Compared as indexTermKey() writes both. `keys`
// holds each entry's two keys once computed, by ref.
const WHOLE_TITLE_BOOST = 3;

function boostWholeTitles(lunr, results, docs, baseTokens, keys) {
  if (baseTokens.length < 2) return results;
  const key = phraseKey(lunr, baseTokens);
  let boosted = false;
  for (const result of results) {
    let k = keys.get(result.ref);
    if (!k) {
      const doc = docs[result.ref];
      k = [indexTermKey(lunr, doc.title || ""), indexTermKey(lunr, `${doc.doc || ""} ${doc.title || ""}`)];
      keys.set(result.ref, k);
    }
    if (k[0] === key || k[1] === key) {
      result.score *= WHOLE_TITLE_BOOST;
      boosted = true;
    }
  }
  return boosted ? results.sort((a, b) => b.score - a.score) : results;
}

// Matches just-the-docs.js: an entry of a label (builder/search.mjs's
// termSections), which never counts as naming a language element.
function isTermEntry(doc) {
  return doc.relUrl.indexOf("#term:") !== -1;
}

// Matches just-the-docs.js's namesTheThing(): a result matched the name in
// `exact` or `primary`, or every word of it in `title` of an entry whose page
// is titled with it too (the thing's own page). A section merely headed with
// the name, as a contributed package's member page is, does not name the thing
// a reader means: `AddItem method` is ComboBox's, and an `AddItem` section that
// says "method" must not cancel the fallback that finds it.
function namesTheThing(lunr, result, name) {
  const metadata = result.matchData.metadata;
  if (Object.values(metadata).some((m) => m.exact || m.primary)) return true;
  const keys = lunr
    .tokenizer(name)
    .map((t) => lunr.stemmer(lunr.trimmer(t)).toString())
    .filter(Boolean);
  return keys.length > 0 && keys.every((k) => metadata[k] && metadata[k].title && metadata[k].page);
}

// The whole-title keys, per docs object, as the client keeps them for its
// one docs object.
const titleKeys = new WeakMap();

// Matches just-the-docs.js: the words a question leads with. Only these, at the
// start, and only when something follows.
const QUESTION_LEAD = /^\s*how\s+(?:(?:do|can|should|would)\s+(?:i|you|we)|to)\s+(?=\S)/i;

export function search({ lunr, index, docs }, typed) {
  const input = typed.replace(QUESTION_LEAD, "");
  // Patched, matching just-the-docs.js: trim each token as the index's own
  // pipeline did (lunr.trimmer), so `Date$` finds `date`, and drop tokens
  // left empty. That includes tokens made only of asterisks, which would
  // otherwise reach lunr.Query.wildcard.TRAILING and throw inside lunr's
  // query engine instead of matching nothing.
  const baseTokens = lunr
    .tokenizer(input)
    .map((t) => lunr.trimmer(t))
    .filter((t) => t.str !== "");
  const queryTokens = [];
  const qualifiedTokens = [];
  for (const token of baseTokens) {
    queryTokens.push(token);
    const marked = token.str.replace(DOT_SPLIT, "$1\u0000");
    if (marked !== token.str) {
      qualifiedTokens.push(token);
      for (const part of marked.split("\u0000")) {
        if (part.length > 1) queryTokens.push(token.clone(() => part));
      }
    }
  }
  // Qualified names, matching just-the-docs.js: `qualified` holds each
  // `Container.Name` whole, so only a qualified name may complete there
  // with the trailing wildcard. A plain word would complete to every member
  // of each container its name begins (`vbfile*` to `vbfileattribute.*`).
  // Two adjacent words, joined with a dot, name a member as a qualified
  // name does (`FileListBox Name`). Both also match a whole name, for the
  // names `qualified` holds whole (see qualifiedField()).
  const plainTokens = queryTokens.filter((t) => !qualifiedTokens.includes(t));
  const pairTokens = [];
  for (let i = 0; i + 1 < baseTokens.length; i++) {
    const [a, b] = [baseTokens[i], baseTokens[i + 1]];
    if (!qualifiedTokens.includes(a) && !qualifiedTokens.includes(b))
      pairTokens.push(a.clone(() => `${a.str}.${b.str}`));
  }
  // Exact name, matching just-the-docs.js: a query naming one thing also
  // matches that whole name, in `exact` and, if it is a type or language
  // element, in `primary`. One thing is one word, not counting words that
  // name a kind: in a phrase such as "error handling", `error` on its own
  // isn't what the reader named, but in "With statement", `With` is. Only
  // in the singular: "Delegate Types" and "New Functions" name a topic, not
  // the one thing `Delegate` or `New`.
  const words = input.split(/\s+/).filter(Boolean);
  const named = words.filter((w) => !KIND_WORDS.includes(w.toLowerCase()));
  const name = named.length === 1 ? named[0] : words.length === 1 ? words[0] : null;
  const wholeQualified = [];
  words.forEach((word, w) => {
    if (word.includes(".")) wholeQualified.push(exactName(word));
    if (w + 1 < words.length) wholeQualified.push(exactName(`${word}.${words[w + 1]}`));
  });
  // Index terms, matching just-the-docs.js: every run of up to four
  // consecutive words, written as indexTermKey() writes a term, so a query
  // matches a term by naming all of it, alone or among other words. A
  // secondary term (one more `_`) weighs a fifth of a main one.
  const indexKeys = [];
  for (let a = 0; a < baseTokens.length; a++) {
    for (let b = a + 1; b <= baseTokens.length && b - a <= 4; b++) {
      indexKeys.push(phraseKey(lunr, baseTokens.slice(a, b)));
    }
  }
  const anyWords = (q) => {
    q.term(queryTokens, { fields: TEXT_FIELDS, boost: 10 });
    q.term(plainTokens, { fields: PLAIN_FIELDS, wildcard: lunr.Query.wildcard.TRAILING });
    q.term(qualifiedTokens, { fields: TEXT_FIELDS, wildcard: lunr.Query.wildcard.TRAILING });
    q.term(pairTokens, { fields: ["qualified"], boost: 10 });
    q.term(wholeQualified, { fields: ["qualified"], boost: 10 });
    if (name) q.term(exactName(name), { fields: ["exact", "primary"] });
    for (const key of indexKeys) {
      q.term(key, { fields: ["index"], boost: 5, usePipeline: false });
      q.term(key + "_", { fields: ["index"], boost: 1, usePipeline: false });
    }
  };
  // All words first, matching just-the-docs.js: with two or more words, look
  // for entries that contain every one of them, and only if there are none,
  // for entries that contain any. Each word is required as its stem with a
  // trailing wildcard, since the index holds stems (an unstemmed `operator*`
  // would miss `oper`); a whole word and a partly typed one both match. A
  // word found only in `qualified` still counts (an entry may name its
  // container nowhere else), but scores there only if it is a qualified
  // name, as in anyWords: so the REQUIRED clause, which scores too, has
  // boost 0, and a second clause scores the word.
  const allWords = (optionalKinds) =>
    index.query((q) => {
      anyWords(q);
      for (const token of baseTokens) {
        const stem = lunr.stemmer(token.clone()).toString();
        const wildcard = lunr.Query.wildcard.TRAILING;
        if (!optionalKinds || !KIND_WORDS.includes(token.str)) {
          q.term(stem, {
            fields: TEXT_FIELDS,
            wildcard,
            usePipeline: false,
            presence: lunr.Query.presence.REQUIRED,
            boost: 0,
          });
        }
        q.term(stem, {
          fields: qualifiedTokens.includes(token) ? TEXT_FIELDS : PLAIN_FIELDS,
          wildcard,
          usePipeline: false,
        });
      }
    });
  // Kind words, matching just-the-docs.js: a query naming one thing and its
  // kind (`MaxHeight property`, `Continue statement`) requires the kind word
  // only while some entry found has that name in its title or as its exact
  // name. A member's section rarely says "property" or "event", so requiring
  // the word dropped the very entry the reader named; then the pass runs
  // again with the kind words optional, and they still score.
  let results = [];
  if (baseTokens.length >= 2) {
    results = allWords(false);
    if (name && words.length > 1 && !results.some((r) => !isTermEntry(docs[r.ref]) && namesTheThing(lunr, r, name))) {
      const again = allWords(true);
      if (again.length) results = again;
    }
  }
  // A name with no word characters (`<>`, `*`) leaves no tokens, but its
  // exact-name clause can still match.
  if (results.length === 0 && (queryTokens.length || name)) results = index.query(anyWords);
  if (results.length === 0 && input.length > 2 && queryTokens.length) {
    const tokens = queryTokens.filter((t) => t.str.length < 20);
    if (tokens.length) {
      // Capped at 2, as the patched just-the-docs.js is. Uncapped, a query of
      // three unindexed API names ran this replica out of memory.
      results = index.query((q) =>
        q.term(tokens, { editDistance: Math.min(2, Math.round(Math.sqrt(input.length / 2 - 1))) }),
      );
    }
  }
  if (!titleKeys.has(docs)) titleKeys.set(docs, new Map());
  return boostWholeTitles(lunr, results, docs, baseTokens, titleKeys.get(docs));
}
