// The theme's stylesheet (builder/theme.mjs, styles), compiled from SCSS with the
// sass (Dart Sass) package. It is made of one or more sources, each compiled in a
// lane task of its own (scssPlan's fan-out in tbdocs.mjs) and joined in order into
// one file by the scss task.
//
// Each source is a compilation of its own because Dart Sass keeps one module
// cache per compile() call, and a module can be loaded with only one
// configuration of its variables in it: a theme that loads its modules once with
// its light variables and once with its dark ones needs two.
//
// A partial is looked for in the site's own `_sass/` first, then in the theme's
// load paths, so a site replaces a partial of the theme by having one of its name.
// Sass looks first in the folder of the file that names the partial.
//
// Failure modes:
//   SETUP   -- sass not installed: throw. There is no pre-compiled fallback;
//              `npm install` is the fix. The error message points there.
//   CONTENT -- SCSS syntax error: warn, return { failed: true }. The caller
//              exits EXIT_FOUND (1) so CI surfaces it. The site still
//              renders but without its stylesheet (the previous build's
//              lingers under <destRoot>/, if any).

import path from "node:path";

async function loadSass() {
  try {
    return await import("sass");
  } catch (err) {
    throw new Error("scss: sass not installed. Run `npm install` at the repo root to fetch it.", { cause: err });
  }
}

/**
 * One source of the stylesheet.
 *
 * @param {{ source: string, loadPaths: string[] }} o  absolute paths
 * @returns {Promise<{ css: string } | { failed: true }>}
 */
export async function compileScss({ source, loadPaths }) {
  const sass = await loadSass();
  try {
    return { css: sass.compile(source, { style: "expanded", sourceMap: false, loadPaths }).css };
  } catch (err) {
    console.warn(`scss (${path.basename(source)}): compilation failed:\n  ${err.message}`);
    return { failed: true };
  }
}
