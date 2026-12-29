// The theme of a site whose _config.yml names none: each page is its content in
// a plain HTML document, with no stylesheet, script or navigation.
// builder/theme.mjs says what each key is.

export default {
  name: "bare",
  page: new URL("./page.mjs", import.meta.url).href,
};
