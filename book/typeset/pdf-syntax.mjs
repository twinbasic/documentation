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

/** An indirect reference to object `n`. */
export function ref(n) {
  return `${n} 0 R`;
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
