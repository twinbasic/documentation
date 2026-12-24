// The kinds of picture file the screenshot tools keep under docs/, and what each is by its
// name: the one place that reads a picture's extension.
//
//   X.png, X.light.png     a picture in the dark theme and in the light one, with X.svg and
//                          X.light.svg beside them where it was also drawn as SVG
//   X.webp, X.light.webp   a stop-frame animation in each theme, with no SVG
//
// A page names the dark one, and the build pairs the two by name
// (builder/theme-pictures.mjs).
//
// To the tools an animation is a picture like any other: its pixels are the strip of its
// frames (shot-animation.mjs), so that the rule that judges a capture against a picture,
// the maps of where two differ and the review tool's pages take it as they take a PNG.
// What a strip does not hold, how long each frame is shown, is told apart beside it
// (shot-kinds-node.mjs's picturesNear).
//
// The module uses nothing of Node, so that a page can load it as it is. What reads a
// picture's bytes is shot-kinds-node.mjs.

const PICTURE = /\.(png|webp)$/i;
const ANIMATION = /\.webp$/i;
const LIGHT = /\.light\.(png|webp)$/i;

/** Whether `out` names a picture file of a kind the tools keep: a PNG or an animation. */
export const isPicture = (out) => PICTURE.test(out);

/** Whether `out` names an animation. */
export const isAnimation = (out) => ANIMATION.test(out);

/** Whether `out` is a light picture. */
export const isLight = (out) => LIGHT.test(out);

/** Whether `out` is a dark picture, the one pages name. */
export const isDark = (out) => PICTURE.test(out) && !LIGHT.test(out);

/** "light" or "dark": the theme `out` is a picture of. */
export const themeOf = (out) => (LIGHT.test(out) ? "light" : "dark");

/** The light picture beside the dark picture `out`; a light one is itself. */
export const lightOf = (out) => (LIGHT.test(out) ? out : out.replace(PICTURE, ".light.$1"));

/** The dark picture a light picture `out` stands beside; a dark one is itself. */
export const darkOf = (out) => out.replace(LIGHT, ".$1");

/** The path of the picture `out`, a dark one, in `theme`. */
export const themedOut = (out, theme) => (theme === "dark" ? out : lightOf(out));

/**
 * The SVG beside the picture `out`. An animation has none, and the name given for one,
 * X.webp.svg, is a file no tool writes: what asks whether a picture has an SVG, reads it,
 * holds it or removes it then finds none, as for a program window's picture, and no caller
 * needs a case of its own. It is not X.svg, which is the SVG of a PNG named X beside the
 * animation (the book's still).
 */
export const svgOf = (out) => (/\.png$/i.test(out) ? out.replace(/\.png$/i, ".svg") : `${out}.svg`);

/** The PNG the SVG `svg` stands beside. */
export const pngOf = (svg) => svg.replace(/\.svg$/i, ".png");

/**
 * A picture's name without what says its kind and its theme: X for X.png, X.light.png,
 * X.webp and X.light.webp.
 */
export const stemOf = (out) => out.replace(/(\.light)?\.(png|webp)$/i, "");

/**
 * A picture's name in a flat folder: its path under docs/ with the folders joined by `__`
 * and no `.png` (IDE__Menu__Images__Menu_File.light), as shoot_docs.mjs --diffs and
 * replay.mjs --diffs name their files, and a stage its maps and verdicts (shot-stage.mjs).
 * An animation keeps its extension, so that X.webp and a PNG named X are not one name.
 */
export const slugOf = (out) => out.replace(/[\\/]/g, "__").replace(/\.png$/i, "");

/**
 * How many frames of an animation stand in a row of its strip: as many rows as columns, or
 * a column more.
 */
export const stripColumns = (count) => Math.ceil(Math.sqrt(count));
