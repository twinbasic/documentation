# twinBASIC Documentation --- The book's typesetter

The work of making the PDF book without Chromium: a typesetter in Node that reads
`book.html` and writes the PDF itself, in place of headless Chromium, the forked paged.js
and pdf-lib. [WIP.md](WIP.md) points here.

**It is an investigation in progress. `book.bat` and `book/render-book.mjs` are unchanged,
and are how the book is made**; [PDF Generation](docs/Documentation/PDF-Generation.md)
describes them. Neighbours: [WIP.Typography.md](WIP.Typography.md) (the faces) and
[WIP.Fonts.md](WIP.Fonts.md) (the webfont generator, whose output the book's fonts are made
from).

## Rules

Owner's decisions, all of 2026-12-23:

- **The work is staged.** First the whole book with its screenshots as PNGs, which
  `picture_svg.book: false` in `_config.yml` already gives. The SVG pictures come once the
  layout and the output are as wanted. A tagged PDF comes after the SVG pictures.
- **Shaping is light.** Characters to glyphs, standard ligatures, pair kerning, and nothing
  else of OpenType layout. No harfbuzzjs.
- **No detail of the old layout needs to persist.** The layout will change, mostly to remove
  whitespace: the book is far too long. So Chromium's book is no reference for where a line
  or a page breaks. It is a reference for one thing, the width of a run of text
  ([below](#the-light-shaper-against-chromium)).
- **Every font of the book has TrueType outlines**, Source Serif 4 included, whose own are
  converted ([why](#source-serif-4-has-truetype-outlines)).
- **A run that checks a PDF in Acrobat may change Acrobat's own settings**, its list of recent
  files for one. This is the owner's leave for Acrobat, not for any other program, and is an
  exception to the rule that a run leaves the registry as it found it.

How the work is approached:

- **The typesetter knows one closed document, not CSS.** A reader maps `book.html`'s tags and
  classes to a small set of block and inline kinds, and refuses a tag, class, attribute or
  character it does not know, as the publish allowlist refuses a file type. Styles are a table
  in JavaScript, not a parsed stylesheet. Both renderers read the same `book.html` until
  `book.bat` changes over.
- **Every font the book embeds is a static instance under `book/fonts/`**, written by
  `python scripts/build_book_fonts.py` from the committed webfonts and committed like them. A
  PDF cannot hold a variable font. The typesetter uses no font of the machine it runs on: a
  character that no face of the book has is a decision to make, not a fallback to find.
- **A face the layout asks for is in `FAMILIES` of `build_book_fonts.py`**, which
  `perf/census-faces.mjs` fills from what `print.css` sets today. A new weight or style in the
  style table needs its instance made first.

## What is there

- `scripts/build_book_fonts.py` and its output, `book/fonts/`.
- `book/typeset/font.mjs`: one static font read for the typesetter (`Font`: `glyphOf`,
  `covers`, `kern`, `shape`, `describeLayout`). `faces.mjs` finds the font of a family, weight
  and style, and refuses a face the book has no instance of.
- `book/typeset/pdf.mjs`, the [PDF writer](#the-pdf-writer), with `pdf-font.mjs` (a font as
  the PDF holds it) and `pdf-syntax.mjs` (PDF's syntax for values).
- `book/typeset/read.mjs`, the [reader](#the-reader): `book.html` as the document the
  typesetter sets.
- `test/typeset.test.mjs`, the unit tests of all of these, which `test.bat` and CI run
  (owner, 2026-12-23: the typesetter is gated from the start). A new module of
  `book/typeset/` gets its tests there.
- The measuring tools, in `perf/` beside those of the present pipeline. Each says in its
  first lines what it prints and how to run it: `inventory-book.mjs`, `inventory-assets.mjs`,
  `inventory-pdf.mjs`, `census-faces.mjs`, `describe-fonts.mjs`, `measure-widths.mjs`,
  `compare-widths.mjs`, `pdf-specimen.mjs`, `bench-writer.mjs`, `view-pdf-firefox.mjs`,
  `read-book.mjs`.

There is no layout yet: nothing places what the reader gives on pages.

## What the book uses

`node perf/inventory-book.mjs docs/_site-pdf/book.html`, on the book of 2026-12-23 (27 MB,
9.1 million characters of text):

- **Blocks**: headings, paragraphs, lists (at most three deep), definition lists, tables,
  code blocks, callouts, block quotes (never nested), pictures, rules, and the title, part
  and chapter divider pages.
- **Tables** are never nested and have no spanned cells. A cell holds inline content and
  `<br>` only: no list, paragraph, code block or picture. The widest has seven columns, the
  longest over two hundred rows.
- **Inline**: text, `strong`, `em`, `code`, `kbd`, links, `sup`, `sub`, `br`, and the spans of
  syntax colouring, which in the light palette set a colour and nothing else.
- **Inline styles**: `text-align` on table cells, nothing else.
- **Text** is Latin with punctuation, arrows, a little Greek and, in code, box-drawing
  characters. No combining mark, no right-to-left or complex script. `print.css` neither
  justifies nor hyphenates.
- **Nothing in the text refers to a page number**, so the layout is one pass. Every `article`
  starts a page, so a chapter's layout does not depend on another's; only the page numbers
  and the running heads do, and those are added afterwards.

## What Chromium writes

`node perf/inventory-pdf.mjs` on the book of 2026-11-06 (3,715 pages, 61.7 MB):

- **It is tagged**: 496,000 structure elements, 310,000 of them `NonStruct`. The page content
  streams are 34 MB of the file.
- **The book's own faces are drawn as Type 3 fonts.** The file has 244 Type 3 fonts, and no
  embedded font program for Source Serif 4 or for Cascadia Mono's weights. Skia writes an
  instance of a variable font as glyph procedures. This is read from the object counts; no
  Type 3 font was traced to its descriptor.
- **Each SVG picture brings its own font subsets**: 852 embedded TrueType programs, 6.5 MB.

## Fonts

`node perf/census-faces.mjs docs/_site-pdf/book.html` lists the faces `print.css` sets text
in, as Chromium resolves it in the light scheme, with the characters and sizes of each. (The
tool asks for the light scheme. Without that, on this machine, the page took
`tb-highlight.css`'s dark palette, whose string literals are oblique, and the census counted
80,000 characters of Cascadia Mono italic that the book does not have: the PDF of 2026-11-06
has its code in the light palette.) On 2026-12-23: Source
Serif 4 at 400, 500, 600 and 700, and italic at 400, 600 and 700; Inter at 400, 600 and 700,
upright and italic; Cascadia Mono at 400, 600 and 700, and italic at 400. Code takes its
weight from the text around it, which is where Cascadia Mono 600 and 700 come from.

**The instances.** `build_book_fonts.py` pins `wght` with fontTools' instancer and writes each
instance as a `.ttf`. Inter and Cascadia Mono have TrueType outlines already. Source Serif 4
has CFF2 outlines, which a PDF cannot hold, and they are converted to TrueType ones
([below](#source-serif-4-has-truetype-outlines)). The script keeps the webfont's own date in
each file, so the same webfonts give the same bytes on every run. The files are 3.1 MB
together, uncompressed, much of it kerning, which the PDF does not carry.

**Not decided**: whether they are committed as they are or compressed.

### The light shaper against Chromium

`perf/measure-widths.mjs` has Chromium set the book's own words, and samples of its lines of
prose and of code, in each face at 1000px, in the variable webfonts. `perf/compare-widths.mjs`
shapes the same strings with `font.mjs` in the static instances. On 2026-12-23, with 25,000
words and 2,000 lines of prose in each text face:

- **Source Serif 4 and Cascadia Mono: every string is the width Chromium gives it.** At 400,
  the weight the variable fonts are drawn at, the widths are equal. At the other weights they
  differ by the rounding of a static instance, which holds each advance and each kerning value
  as a whole font unit: Chromium interpolates the variable font's kerning and does not round
  it, and now and then rounds an advance to the other side. The mean difference is under a
  thousandth of an em. The static font is the one the PDF embeds, so its widths are the right
  ones.
- **Inter differs in a dozen strings at 400 and about one in three hundred at 600 and 700, and
  each of them has a bracket, a parenthesis, a brace or a colon beside a capital or a digit,
  or a doubled backslash.** That is where Inter's contextual alternates apply (`calt`, which
  the light shaper does not read): it draws the punctuation in a form of capital height, with
  kerning of its own. The book sets headings and running heads in Inter, so a heading such as
  "IPC (DLL)" gets the plain parentheses. Reading `calt` means chained-context lookups.
  `calt` was not read to confirm it; the pattern of the strings is the evidence.
- Kerning and ligatures both matter: without kerning Source Serif's strings are off by 56
  thousandths of an em on average, without ligatures by 3.
- Source Serif 4 also kerns through chained-context lookups, which are not read. No string of
  the book needed them.

`node perf/describe-fonts.mjs` lists, for each instance, the features on by default and the
types of their lookups, and what of the kerning is not applied (nothing: every pair value is
an advance on the first glyph).

Not read, and to be decided when the layout meets them:

- `font-variant-numeric: tabular-nums` on a callout's label (the `tnum` feature).
- The characters no face of the book has. Three of them are in the book on purpose
  ([WIP.Typography.md](WIP.Typography.md#the-pdf-and-two-things-the-book-pipeline-does-differently));
  Chromium draws them in a font of the machine.

## The PDF writer

`pdf.mjs` writes what the book needs and nothing more general: pages of text in embedded
fonts, filled rectangles and lines, pictures, links to a web address or to a place in the
book, the outline with folded entries, and the document's information. The layout gives it
positions in points from the top left of a page; the conversion to PDF's bottom-left origin
is made in `pdf.mjs` and nowhere else.

- **The same input gives the same bytes.** Nothing is taken from the clock or the machine: a
  date is in the file only when the caller gives one, and a subset font's tag follows from its
  glyphs.
- **Every font is a Type 0 font with `Identity-H`**, so a character code in a page is a glyph
  index. Its descendant is a `CIDFontType2` holding a TrueType program cut down to the glyphs
  drawn, and the glyphs those are composed of. Each has a `ToUnicode` map, in which a ligature
  stands for its letters.
- **A link holds its destination itself**, the page and the place on it. The file has no named
  destinations, so a web address cannot name a heading in it; Chromium's file had them.
- **A picture is stored once however many pages draw it**, as colour and, where it has any
  transparency, a soft mask, each row as its difference from the row above. A screenshot
  comes out about the size of its PNG.
- **Kerning is in the page's content**, as the adjustments of a `TJ` array: the difference
  between the advance the layout gave a glyph and the width the font gives it. Letter-spacing
  goes the same way.

**It is drawn the same by three engines.** `node perf/pdf-specimen.mjs <out.pdf>` writes two
pages with a line in every face, kerning and ligatures on and off, both kinds of link, an
outline and a screenshot with transparency. On 2026-12-23 Poppler, MuPDF and PDFium, which is
Chromium's own, drew it alike and as meant, gave back its text with the ligatures as letters,
and found its links and outline.

**Firefox reads it too.** `node perf/view-pdf-firefox.mjs <file.pdf> <out-dir>` opens a PDF in
the installed Firefox's own viewer, pdf.js, headless and with a profile of its own, and writes
each page as a picture and its text. On 2026-12-23, Firefox 162: the pages, the text with its
ligatures as letters, both links and the outline with its folded entry are all found, every
face is drawn at its weight, and the viewer's one warning is about a `file:` address, not the
file.

**Acrobat is the owner's to look in, so far.** Its automation classes are registered, and
creating one fails with `E_NOINTERFACE`, as Acrobat does when it runs as the free Reader. It
can be started on a private desktop through the broker and its window captured, which the
owner allows ([Rules](#rules)); that is not written. The owner looked at the comparison below
in Acrobat on 2026-12-23.

### Source Serif 4 has TrueType outlines

Owner, 2026-12-23. A PDF cannot hold CFF2 outlines, so Source Serif 4's become either CFF or
TrueType. The first instances were CFF, with the curves and hints as they were. The same four
lines of body text at 10.5pt were then set both ways, upright, bold and italic, the TrueType
outlines made from the CFF with fontTools' `cu2qu`, each curve within one font unit of the
original:

- **Acrobat left parts of the CFF letters unfilled** (owner), and showed the TrueType ones well.
- **Firefox, at one device pixel to a CSS pixel, drew the CFF text much heavier**, the regular
  weight near a semibold, and the bold ragged, with marks along the tops of the letters. It
  drew the TrueType outlines at their weight, as it draws Inter. At three device pixels to a
  CSS pixel it drew the two alike. This was headless Firefox on Windows.
- **PDFium drew the two alike**, at every size looked at.

**The cause is overlapping contours.** A variable font is drawn with contours that overlap,
and an instance keeps them. CFF does not allow them. TrueType does, with a flag on each glyph
that has them, which the instancer sets on Inter and Cascadia Mono and `build_book_fonts.py`
sets on the converted glyphs. So converting to CFF is not a way back without first removing
the overlaps, which fontTools does only with `skia-pathops`.

What is given up is the font's hints. Chromium's book has none either: it draws these faces
as Type 3 fonts. [WIP.Fonts.md](WIP.Fonts.md) records a declined proposal to switch the
**web** font to Source Serif's glyf cut; that was to suit a tool's defect, and is a different
question.

**Speed**, on 2026-12-23, one thread, `node perf/bench-writer.mjs`: all the text of the book,
8.9 million characters, cut into lines with no layout, takes 2.4 to 4.4 s to shape (two runs)
and 3.4 s to write as 1,906 pages, a file of 6.8 MB. Shaping has no cache of words yet, and the book has
48,000 distinct ones.

Not written yet:

- **Paths**, which the diagrams and the callouts' icons need.
- **Object streams.** The file is written the plain way, every object in the body, which is
  larger for the many small objects that links are.
- **Page labels**, so that a viewer shows the numbers the pages print, which restart with
  each part.

## The reader

`readBook(html)` in `read.mjs` gives `book.html` as plain data: sections (the title page, a
part's divider, a chapter's divider, a page), each page's blocks, and each block's inline
content. The comment at the top of `read.mjs` lists every kind and its fields, and is the
contract the layout is written against. `node perf/read-book.mjs docs/_site-pdf/book.html`
reads the built book and counts what it holds; on 2026-12-23 that took 5 s for 27.5 MB, most
of it the HTML parser.

- **It refuses what it has no rule for**: a tag, a class, an attribute, an inline style, a
  nesting. It reads on, and then raises one `BookReadError` that lists every fault with the
  page's running head and the heading it follows. So a construct new to the book is a rule
  added to `read.mjs`, with its test, before the book is set again.
- **It also refuses an id that two elements have, and a link into the book that no id
  answers.** An id can be on a heading, a paragraph, a list or its item, a term, a table's
  row, a link, or a `strong`: every one is a place a link may go to.
- **A class that means nothing on paper is named in `HEADING_CLASSES`**: the classes a page
  gives a heading for the website's sake (`no_toc`, and the three of Project Settings).
- **The website's buttons are passed over** without being read: the copy button of a code
  block and the controls of a figure. A comment, and a drawing's `<!DOCTYPE>`, are too.
- **White space is settled in the reader**, as HTML settles it: a run is one space, none at a
  block's start or end or beside a line break, across the elements of a line. Code keeps its
  own.
- **Text beside blocks is a paragraph of its own.** A list item or a definition often holds
  text and then a list or a code block. Each run of text becomes a paragraph marked
  `implicit`, which the layout sets without a paragraph's margins.
- **A link written `#` goes to the top of its own page.** Seven links of the CustomControls
  pages are written so (`[**Corners**](#)`), and the book's build leaves them as they are,
  with no page named in them. What Chromium's book does with them was not looked at.
- **A code block is lines of coloured pieces**, a piece being text and the number of its
  syntax class, or none. The book's build puts each line in an element of its own, for
  paged.js; the reader relies on that, and refuses a line that holds a line break.
- **A drawing is kept as a tree** (`{ name, attrs, children }`), not drawn: the diagrams and a
  callout's icon, for the step that writes paths.

**The first read of the whole book found one fault of the book's build**, fixed in
`builder/book.mjs`: two parts each have a chapter called Attributes, and both dividers had
the id `chd-attributes`. A divider named by its title now carries its part's number
(`chd-pt-1-attributes`). Nothing links to a divider's id, and `compare_trees.mjs` shows the
change in `book.html` alone.

## Pictures

For the later stage. `node perf/inventory-assets.mjs docs/_site-pdf`, on 2026-12-23:

- **The PNGs are taken at twice the size they are shown at**, about 192 dots an inch on the
  page, and are 8-bit RGBA. One picture is WebP.
- **The Graphviz diagrams and the callouts' icons are inline SVG and have no PNG.** Their
  vocabulary is small (`path`, `polygon`, `text`, `g`), and the diagrams' text is Inter. The
  first stage needs them.
- **An SVG screenshot is written by our own converter** (`scripts/svgshot/snapshot-svg.mjs`),
  so its vocabulary is closed too. Most of it is in PDF's imaging model as it stands: clip
  paths, opacity, gradients, masks, the `hard-light` blend, images, and text in the font
  subsets each picture embeds (WOFF2, so the typesetter needs to read that form).
- **Two things are not**: a Gaussian blur, on plain rectangles and paths (shadows), and the
  colour filters round groups that hold an icon. Either is baked, in the translator or in the
  converter. The icons nested in the pictures as SVG use paths, shapes and gradients.

## Next

1. One chapter end to end: the style table, line breaking, the paginator, the page's
   furniture.
2. The other blocks, then the whole book with PNG pictures.
3. A capture of a PDF in Acrobat on a private desktop, which the owner allows, when there is
   a chapter to look at.
