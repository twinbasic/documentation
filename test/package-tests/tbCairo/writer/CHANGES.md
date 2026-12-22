# Changes to the cairo API reference

The pages that `writer.mjs` writes under `docs/Reference/Contributed/tbCairo/` are a Modification,
in the sense of the Mozilla Public License 1.1 (section 3.3), of the documentation comments in the
source files of the cairo graphics library, version 1.18.4 (`cairo-1.18.4.tar.xz` from
<https://www.cairographics.org/releases/>). The Original Code is the cairo graphics library; its
Initial Developer is the University of Southern California. The pages are under the Mozilla Public
License 1.1, whose text is `MPL-1.1.txt` beside this file.

This file lists the changes and their dates. Each later change to the writer, its samples, its
replacements or its extra text that changes what a page says gets an entry here.

## 2026-12-22

The first version, for tbCairo 0.18.4.0.

- **Arrangement.** The comments are grouped into pages by Cairo's own section map,
  `doc/public/cairo-sections.txt`, one page for each section that the package declares names of,
  in the section map's order. Symbols in a section's Private part, and symbols the package does
  not declare (the X11, Quartz and other backends Windows does not have, and the C macros
  `CAIRO_VERSION`, `CAIRO_VERSION_STRING`, `CAIRO_VERSION_ENCODE` and `CAIRO_VERSION_STRINGIZE`),
  are left out.
- **Markup.** gtk-doc's markup is written as markdown: paragraphs, lists, emphasis, literals, links
  and the headings inside a section's text (as bold paragraphs). A note is a plain paragraph.
- **Names.** `@parameter` is written in italics; `%CONSTANT`, `#type` and `function()` as the name
  in bold, linked to where the pages document it.
- **twinBASIC's terms.** `%NULL` is written `0`, a null pointer; `%TRUE` is `1` and `%FALSE` is `0`,
  the values of a `cairo_bool_t`. The C expressions and macros in the text are put in twinBASIC's
  terms by the entries of `replacements.json` (`M_PI` as π, `path->status` as the path's
  **status**, `NULL` as `0`, and so on).
- **Declarations.** Each function gets a Syntax line and its parameters' types from the package's
  own declaration, with a sentence for a parameter that takes UTF-8 text, for a result that is the
  address of a structure, and for a pointer to be given back to Cairo. Each enum, structure, alias
  and callback type says how the package declares it.
- **Samples.** Each C sample is replaced by a twinBASIC one written for these pages
  (`samples/<name>.<n>.tb`), or, where Cairo's sample is a formula, a string or a table, by the
  same content in markdown (`samples/<name>.<n>.md`). The C++ sample of
  `cairo_dwrite_font_face_create_for_dwrite_fontface` is described in a paragraph instead.
- **Versions.** Cairo's `Since:` lines and the `(Since 1.x)` of enum members are left out: the
  package declares Cairo 1.18.4 alone.
- **Feature macros.** The text of each `CAIRO_HAS_` macro starts "Set to 1:" in place of "Defined
  if", and its sentence about compiling code conditionally is left out: in the package it is a
  constant, which `#If` does not read.
- **Additions.** Each page names the package's modules that declare its names, says where it is
  derived from and under which licence, and some pages end with text written for the package
  (`extra/<page>.md`).

## 2026-12-22, after a review

- **Markup.** gtk-doc's escapes `\%`, `\@` and `\#` are written as the characters; PostScript's DSC
  comments (`%%IncludeFeature`) in code font. A heading inside a section's own text is a heading of
  the page, `##`, with gtk-doc's id as its anchor, and the table of contents comes before that text;
  gtk-doc's `[text][id]` links point at it. A line of the body that starts `@NAME:`, and lines that
  each hold one constant after a colon, are lists. The tab after a comment's `*` is no longer kept.
  The section's `@See_Also` names are a See Also list at the end of the page.
- **Names.** `@NAME` of a member the pages document is a link, as is a name in backticks; a name
  the pages do not document (a C macro, a backend Windows does not have) is in code font, not bold.
  Names that the pages written by hand document (`HDC`, `tagLOGFONTW`, `FT_Face`) are linked.
- **twinBASIC's terms.** Where Cairo allows `NULL` for a parameter that the package passes by
  reference, the page says `ByVal vbNullPtr`. A parameter that takes an array says to pass its first
  element; one through which Cairo writes an address says to pass a **LongPtr** variable; a user data
  key says it has to keep its address. Bytes (`unsigned char *`) are no longer described as text.
  A function that returns a structure Cairo allocated names the function that frees it; the
  `_allocate` functions say the program fills the array. A callback shows its tB declaration, with
  each parameter **ByVal** or **ByRef** as the package declares it.
- **Sentences.** "Returns" is no longer put before a return text that is a sentence of its own, and
  an article after it is lowered; no full stop follows a colon. The summary above a Syntax line
  skips a "Note:" paragraph, and keeps a formula or sample that its colon introduces. A field's
  description that starts with the field's name keeps its case.
- **Versions.** Every form of a member's version is left out: "(Since 1.2)", "(Since: 1.17.2)",
  ", since 1.0", and "(Since 1.6, " before a longer note.
- **Feature macros.** The text of each `CAIRO_HAS_` macro starts "Set to 1: in the Cairo that the
  package was made from,", and the sentence about compiling code conditionally is left out whole.
- **Corrections.** `replacements.json` corrects Cairo's own slips that would mislead a reader: the
  reference function of `cairo_scaled_font_get_font_face`, the object and the parameter named by the
  `_set_user_data` functions (whose texts for a context, a device, a pattern and a scaled font
  said a surface), the parameters named by `cairo_rel_move_to`,
  `cairo_surface_create_observer` and `cairo_script_surface_create_for_target`, the type named by
  `cairo_path_data_type_t`, and the result of the Win32 surface functions on failure. It writes
  C's calls with arguments as twinBASIC statements, and says what a `cairo_bool_t`, a version
  array, MIME data and the clusters of a user font are in twinBASIC. The *format* of
  `cairo_format_stride_for_width`, which said only that it is a format, says which format it is.
