// The docs theme: the look of just-the-docs, with a nav tree, breadcrumbs, a
// search box and a light and a dark palette. builder/theme.mjs says what each
// key is.

import { buildInit } from "../../template.mjs";

export default {
  name: "docs",
  page: new URL("./page.mjs", import.meta.url).href,
  // The chrome every page has: the sidebar with the whole nav tree, the
  // header, the icons.
  prepare: ({ site }) => buildInit(site),
};
