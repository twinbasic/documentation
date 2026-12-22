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
