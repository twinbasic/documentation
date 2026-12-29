// Proves, from a regex's structure alone, that it cannot backtrack
// exponentially. check_regex_safety.mjs asks this first and sends recheck only
// the regexes it leaves open, because recheck spends up to seconds on a single
// pattern and most patterns here are of a shape that needs no analysis.
//
// Why the proof holds
// -------------------
// A backtracking matcher takes exponential time only when some unbounded loop
// can consume one text in two ways: each further repeat of that text then
// doubles the ways to divide the input. Where the body of every `*`, `+` and
// `{n,}` is a fixed sequence of characters and classes, one trip round a loop
// has exactly one path. A match is then decided by how many times each loop
// ran, which is at most n+1 choices for each of the pattern's k loops, so
// (n+1)^k in all: polynomial. Optional parts and alternations outside a loop
// multiply that by a constant, and a backreference outside a loop adds no choice.
//
// It answers in one direction only. `true` is a proof; `false` means "not
// proved" and says nothing against the regex. So whatever this file does not
// model is a `false`: a backreference in a loop, the `v` flag, an unknown group or
// escape, a counted repeat of anything that is not fixed, and a pattern the
// engine refuses. It does not tell a safe regex from a polynomial one, which
// the gate does not need and --census asks recheck for.

/** Thrown for a construct the reader does not model; never leaves this file. */
class NotModelled extends Error {}

const QUANTIFIER = /[*+?]|\{(\d+)(,?)(\d*)\}/y;
const LONG_ESCAPE = /x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|c[A-Za-z]/y;
const UNICODE_ESCAPE = /u\{[0-9a-fA-F]+\}|[pP]\{[^}]*\}/y;
const BACKREFERENCE = /[1-9]\d*|k<[A-Za-z_$][\w$]*>/y;
const GROUP_OPEN = /\((?:\?(?::|<?[=!]|<[A-Za-z_$][\w$]*>))?/y;

/**
 * True when the structure of `/pattern/flags` proves that it cannot backtrack
 * exponentially; false when it does not.
 */
export function provedNotExponential(pattern, flags = "") {
  if (flags.includes("v")) return false;
  try {
    new RegExp(pattern, flags);
  } catch {
    return false;
  }
  const unicode = flags.includes("u");
  let at = 0;

  const take = (re) => {
    re.lastIndex = at;
    const m = re.exec(pattern);
    if (m) at = re.lastIndex;
    return m;
  };

  // Each reader returns whether what it read is fixed: it has exactly one path
  // through it, and consumes at least one character.
  function disjunction() {
    let fixed = sequence();
    while (pattern[at] === "|") {
      at++;
      sequence();
      fixed = false;
    }
    return fixed;
  }

  function sequence() {
    let fixed = true;
    let consumes = false;
    while (at < pattern.length && pattern[at] !== "|" && pattern[at] !== ")") {
      const c = pattern[at];
      if (c === "^" || c === "$") {
        at++;
        continue;
      }
      if (c === "\\" && (pattern[at + 1] === "b" || pattern[at + 1] === "B")) {
        at += 2;
        continue;
      }
      if (quantified(atom())) consumes = true;
      else fixed = false;
    }
    return fixed && consumes;
  }

  function atom() {
    const c = pattern[at];
    if (c === "(") return group();
    if (c === "[") {
      characterClass();
      return true;
    }
    if (c === "\\") {
      at++;
      // What it matches can be empty, or vary, so it is never fixed.
      if (take(BACKREFERENCE)) return false;
      if (pattern[at] === "k") throw new NotModelled();
      if (/[xucpP]/.test(pattern[at])) {
        if (!(unicode && take(UNICODE_ESCAPE)) && !take(LONG_ESCAPE)) throw new NotModelled();
      } else at++;
      return true;
    }
    if (c === "{") throw new NotModelled();
    at++;
    return true;
  }

  function group() {
    const open = take(GROUP_OPEN)[0];
    // `(?` left over is a group this file does not know, such as `(?i:`.
    if (open === "(" && pattern[at] === "?") throw new NotModelled();
    const fixed = disjunction();
    at++;
    return fixed && !/[=!]$/.test(open);
  }

  function characterClass() {
    at++;
    while (pattern[at] !== "]") at += pattern[at] === "\\" ? 2 : 1;
    at++;
  }

  function quantified(fixed) {
    const m = take(QUANTIFIER);
    if (!m) return fixed;
    if (pattern[at] === "?") at++;
    if (m[0] === "?") return false;
    if (!fixed) throw new NotModelled();
    // `{n}` repeats a fixed atom a fixed number of times.
    return m[1] !== undefined && m[2] === "" && Number(m[1]) > 0;
  }

  try {
    disjunction();
    return at === pattern.length;
  } catch (err) {
    if (err instanceof NotModelled) return false;
    throw err;
  }
}
