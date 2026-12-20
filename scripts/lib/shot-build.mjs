// The build number a picture shows. The IDE shows the build it is in several places: the title
// bar's "twinBASIC (twinBASIC IDE BETA 1063)", the New Project dialog's badge, Help > About,
// each from the page's tbVersionInfo, and the compiler's version, "0.15.1063", in the CALL
// STACK and the DEBUG CONSOLE. A picture that shows it would change at every new BETA with
// nothing else changed, so every picture shows SHOWN_BUILD in its place (owner, 2026-12-18):
// the page's text is rewritten as the tool's folder is (shot-shown.mjs, shownTextJs), from
// before a project loads, in the page only. tbVersionInfo itself is left alone, since the IDE
// also sends it with a crash report and in a problem report it copies.
//
// Only the build the IDE runs is rewritten, and only after "BETA" or as a version's third
// number, so that a page's text that names another build (a callout's label, a release in the
// help add-in) stays as it is. A frame of another process, and one frozen into the page
// (shot-freeze.mjs), is not rewritten.

/** The build every picture shows. Four digits, as the builds have, so that a width stays. */
export const SHOWN_BUILD = 1234;

/**
 * What finds `build` where the IDE shows it: after "BETA" and a space or an underscore, in any
 * case, or as the third number of a version ("0.15.1063", "v0.15.1063"), and not as the start of
 * a longer number. Only the number is matched, so it is replaced by SHOWN_BUILD alone. Global, as
 * rootPattern is.
 *
 * @param {number} build
 * @returns {RegExp}
 */
export const buildPattern = (build) => new RegExp(`(?<=BETA[ _]|(?<![\\d.])\\d+\\.\\d+\\.)${build}(?!\\d)`, "gi");
