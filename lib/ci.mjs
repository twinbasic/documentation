// Whether this run is on CI, where a gate prints what failed and one summary
// line, and not the lines that say what passed.
//
// A CI log is read only when a step fails, and then only for the failure: a
// line per probe that passed, per page that scanned clean, or per timing of
// the build buries it. Locally the same tools print everything, as before.
// GitHub sets CI=true on every runner; a value of "0" or "false" is not CI.

/** True when the CI environment variable is set to anything but "", "0" or "false". */
export function inCi(env = process.env) {
  const v = (env.CI ?? "").trim().toLowerCase();
  return v !== "" && v !== "0" && v !== "false";
}
