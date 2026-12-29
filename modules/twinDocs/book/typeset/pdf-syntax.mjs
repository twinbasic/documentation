// PDF's syntax for values. A value is written by `ser`: a number is a number; an array
// and a plain object are an array and a dictionary; a string is PDF syntax already (a
// reference, a name, a text string made by `str`) and is written as it is.

/** A number as PDF writes one: no exponent, no more decimals than `digits`. */
export function num(n, digits = 3) {
  if (!Number.isFinite(n)) throw new Error(`a PDF cannot hold the number ${n}`);
  if (Number.isInteger(n)) return String(n);
  const s = n.toFixed(digits).replace(/\.?0+$/, "");
  return s === "-0" ? "0" : s;
}

const NAME_PLAIN = /^[!-~]$/;
const NAME_SPECIAL = "#()<>[]{}/%";

/** A name object: `/Type`. A character a name cannot hold as it is becomes `#xx`. */
export function name(s) {
  let out = "/";
  for (const byte of Buffer.from(s, "utf8")) {
    const ch = String.fromCharCode(byte);
    out +=
      NAME_PLAIN.test(ch) && !NAME_SPECIAL.includes(ch) ? ch : `#${byte.toString(16).padStart(2, "0").toUpperCase()}`;
  }
  return out;
}

/** A text string: literal where it is printable ASCII, UTF-16 in hexadecimal otherwise. */
export function str(s) {
  if (/^[ -~]*$/.test(s)) return `(${s.replace(/[\\()]/g, "\\$&")})`;
  let hex = "FEFF";
  for (let i = 0; i < s.length; i++) hex += s.charCodeAt(i).toString(16).padStart(4, "0").toUpperCase();
  return `<${hex}>`;
}

/**
 * An indirect reference to object `n`, as a mark that the writer turns into `n 0 R` when
 * it writes the file (`resolveRefs`). Until then the mark can be renumbered, which is how a
 * volume set in pieces joins their objects (pdf.mjs's PdfDocument.importChunk): the mark's two control characters
 * are in no other syntax here, since `str` writes anything that is not printable ASCII in
 * hexadecimal.
 */
export function ref(n) {
  return `\x01${n}\x02`;
}

// biome-ignore lint/suspicious/noControlCharactersInRegex: the mark is made of control characters on purpose (ref)
const REF_MARK = /\x01(\d+)\x02/g;

/** The object numbers a serialised value refers to, in the order it names them. */
export function refsIn(body) {
  return [...body.matchAll(REF_MARK)].map((m) => Number(m[1]));
}

/** A serialised value with each reference renumbered by `to`, still as marks. */
export function renumberRefs(body, to) {
  return body.replace(REF_MARK, (_, n) => `\x01${to(Number(n))}\x02`);
}

/** A serialised value with its references written as PDF writes them: `n 0 R`. */
export function resolveRefs(body) {
  return body.replace(REF_MARK, "$1 0 R");
}

export function ser(value) {
  if (typeof value === "number") return num(value);
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "true" : "false";
  if (Array.isArray(value)) return `[${value.map(ser).join(" ")}]`;
  if (value && typeof value === "object") {
    const parts = [];
    for (const [key, v] of Object.entries(value))
      if (v !== undefined && v !== null) parts.push(`${name(key)} ${ser(v)}`);
    return `<< ${parts.join(" ")} >>`;
  }
  throw new Error(`a PDF cannot hold the value ${value}`);
}
