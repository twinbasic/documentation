---
title: PDF Generation
parent: Documentation Development
nav_order: 8
permalink: /Documentation/Development/PDF-Generation
---

# PDF Generation
{: .no_toc }

Internals of the two-stage PDF pipeline: `tbdocs` Phase 8 assembles a sparse `_site-pdf/` source tree, then the book's typesetter, `book/typeset.mjs`, lays the book out and writes it under `_pdf/` as PDFs, one per volume. The typesetter is Node code in this repository. It starts no browser and uses no layout or PDF library. Read this when changing the book's look, adding a construct the book's pages may hold, or modifying the typesetter.

* TOC goes here
{:toc}

## Data flow

![A flow chart running top to bottom through two boxed stages. The first, tbdocs writePdf, holds two steps side by side: assembleBook combining the chapter HTML, and copyPdfImages copying the referenced pictures. Together they produce the _site-pdf tree: book.html and its pictures. That tree feeds the second stage, book/typeset.mjs, whose three steps run in sequence: Read turns book.html into sections, blocks and inline content; Lay out turns blocks into rows and rows into pages, with the static font instances under book/fonts; Write turns pages into drawing operators and writes each volume's file with its fonts, links and bookmarks. The result is the finished PDFs under _pdf, one per volume.](/assets/images/dot/pdf-typeset-pipeline.svg)

`tbdocs` builds `_site-pdf/` as part of its normal run. The tree holds `book.html`, which is every page of the book in one document, and the pictures it names. It holds no stylesheet and no font: the book's design is a table in the typesetter, and its fonts are committed under `book/fonts/`.

The typesetter runs only when `book.bat` or a workflow calls it. It reads the tree and nothing else of the build, so a change to the book's look needs no rebuild of the site.

## Running the typesetter

```
node book/typeset.mjs <book.html> -o <folder>
                      [--volume <n>]
                      [--sections <n>|<from>-<to>]
                      [--report <file.json>]
                      [--drover]
node book/typeset.mjs <book.html> --list
```

| Flag | Description |
|---|---|
| `<book.html>` | Path to the assembled book, usually `docs/_site-pdf/book.html`. Each picture is read from the address the book gives it, relative to this file. |
| `-o` / `--output` | The folder the volumes are written into, each under the file name its title page gives (`book.pdf` where it gives none). The typesetter creates the folder when it is missing. |
| `--volume` | Sets only this volume, counted from 1. Its links to the other volumes are made all the same. |
| `--sections` | Sets only the sections given, a number or a range such as `120-140`, counted from 1 as `--list` shows them, in the volumes they are in. Links to places outside the range in the same volume are left out. |
| `--list` | Prints every section of the book with its number and kind, a title page with its volume's file, and sets nothing. |
| `--report` | Writes a JSON file with the page count, each volume's file and page count, every problem the layout reported, and the volume and pages each section is on. |
| `--jobs` | How many volumes are set at once, each in a process of its own. The default is one for each processor, and never more than there are volumes to set; `--jobs 1` sets them one after another in one process. Under `--drover`, at most this many units run at once. |
| `--drover` | Reads and checks the book, then runs it under Drover as `jobs/typeset.job.json`: each volume is a unit, `volume-<n>`, and a unit `check` after them checks the links between the volumes, writes the report and prints the summary. Warden decides how many volumes are set at once. It exits with the run's exit code, and needs the Lanes submodule checked out in `modules/PicoLanes`; without one it exits 2. See [Lanes, Warden and Drover](Tools-Compiler#drover-one). |

`book.bat` runs the standard invocation:

```batch
node book\typeset.mjs docs\_site-pdf\book.html -o docs\_pdf
```

On a machine with the Lanes clone, `book.bat` adds `--drover`, which [`drover_one.mjs --available`](Tools-Compiler#drover-one) prints there. Without the clone it runs the command as it is. The workflows run it without `--drover`, and set the volumes in processes of their own, one for each of the runner's processors.

Every way of setting the book writes the same bytes: the volumes set one after another, in processes of their own, or as units under Drover. Setting them at once saves the time of all but the longest volume, which is the first: its pages hold most of the screenshots.

Paths are relative to the repository root.

Run `build.bat` first to populate `_site-pdf/`. `book.bat` refuses a source tree that is absent or older than its sources --- see [When the book fails](#book-troubleshooting).

As it writes each volume, the typesetter prints one line: the file's path, its number of pages and sections, its size, and the time spent setting it. A last line gives the time spent reading the book and in all.

`--sections` is the fast way to look at a change. `--list` gives a page's section number, and a run over a few sections takes seconds:

```
node book/typeset.mjs docs/_site-pdf/book.html --list
node book/typeset.mjs docs/_site-pdf/book.html --sections 412-415 -o docs/_pdf/part
```

## Volumes
{: #volumes }

The book is set as volumes, each a PDF of its own. [Book Configuration](Book-Configuration) says how `_book.yml` divides the book into them. `book.html` still holds the whole book: each volume begins at a title page, whose `data-file` attribute names the volume's file, and goes on with the list of the volumes, which the build makes from the manifest, then the volume's front matter and parts.

The typesetter sets each volume as a book of its own, with its own page numbers, bookmarks and named destinations. Every id of `book.html` names a destination in the file of the volume it is in. A link to a place in another volume is a *go-to-remote* action: it names the other file, relative to this one, and the destination by its id. A PDF reader opens that file at the place where the files are kept together in one folder. Firefox's viewer follows such a link only where the files come from a web server: for files opened from disk it shows the link and does nothing.

Where every volume is set whole, the typesetter checks that each link to another volume finds its destination in that volume's file, and reports one that does not as a problem.

## When the book fails
{: #book-troubleshooting }

A run fails in one of three places: `book.bat`'s check of the source tree, the reader, or the layout. The message says which.

### The source tree is absent or stale

`_site-pdf/` is `build.bat`'s output. `book.bat` first runs [`check_tree_fresh.mjs`](Tools-Site-Checks#check-tree-fresh) over `docs/_site-pdf`, which refuses two states before the typesetter starts.

**The tree is absent.** Exit code 2:

    check_tree_fresh: docs/_site-pdf/book.html does not exist.
      Run build.bat first -- there is no built tree to check.

Causes: the build never ran; `build.bat --no-pdf`; `also_build_pdf: false` in `_config.yml`; only `serve.bat` ran (it skips the PDF pass); or Phase 8 aborted. Phase 8 aborts on two things:

- **``Phase 8: no page with `layout: book-combined` found``** --- or `multiple pages with ... found`, naming them. Exactly one page must have that layout, and `docs/book.html` is it.
- **`pdf: missing image <path> (referenced from book.html, not present under source tree)`** --- one line per path, then a count. The usual cause is a raw `<img>` tag with a page-relative `src`: the book joins every page into one document, so `Images/x.png` resolves against the book root, not the page's folder. The markdown form is rewritten to a section-qualified path; the raw tag is not. See [Images](Authoring#images) in the authoring guide. `--tolerate-missing-images` downgrades the failure to a warning.

**The tree is older than the sources that produced it.** Exit code 1, naming the file that is newer:

    check_tree_fresh: docs/_site-pdf is 424s older than docs/Documentation/Extending.md.
      Run build.bat first. Scanning a stale tree reports a pass for the
      previous build, which is the one thing these gates must never do.

Without the check, `book.bat` would set the previous book and report success. The check compares against everything under `docs/` and `builder/`, including files the build never reads, so editing a `builder/PLAN-*.md` also marks the tree stale. Rebuild.

### The reader refuses the book
{: #reader-refusals }

The reader accepts one closed vocabulary: the tags, classes, attributes and nestings that the build writes into `book.html`. It refuses anything else. It reads the whole book, then prints every fault, and writes no PDF. Exit code 1:

    book.html holds what the typesetter has no rule for:
      an element there is no rule for: <video> (in "Getting Started", after the heading "Installing")
      class "wide" is not known here: <table class="wide"> "Property Type Default" (in "Controls", after the heading "Layout")

Each line names the fault, the element with the start of its text, the running head of the page it is on, and the heading it follows. The reader also refuses an id that two elements have, and a link into the book that no id answers.

A refusal means a page uses a construct the book has not met before: raw HTML in a page, a new class from the build, a new kind of block. There are two fixes:

- Change the page to use a construct the book already has.
- Teach the typesetter the construct: see [Adding a construct](#adding-a-construct).

The refusal is deliberate. A layout that guessed at an unknown element would print something, and nobody would learn that the page is wrong in the book.

### The layout reports problems
{: #layout-problems }

The layout checks its own work: every row is placed once and inside the page's text area, no line or box reaches outside its column, every link into the book has a place, and every picture can be read and drawn as it means. A fault is reported, not thrown. The typesetter writes the PDF all the same, prints the problems on stderr, and exits with 1:

    3 problems:
      no face of the book has the character U+23F0 (Debugging)  (2 times)
      the picture IDE/Images/New.light.svg: text in SegoeUIEmoji, whose glyphs have colours, drawn in one (Menus)

Each problem ends with the running head of the page it is on. The first forty kinds of problem are printed, each with the number of times it occurred. `--report <file.json>` writes all of them.

The problems that come from a page, and what to do about each:

- **A character no face has.** The book embeds its three families and no other font, and uses no font of the machine. Replace the character on the page with one the faces have, or with words. See [Characters no face has](#characters-no-face-has).
- **A picture holds text a PDF cannot hold as the picture means** --- text in a font with colour glyphs, such as an emoji, or in a variable font. See [Pictures](#pictures).
- **A picture's SVG holds something the drawer has no rule for.** The SVG screenshots are written by the repository's own converter, so this follows a change to the converter. See [Pictures](#pictures).
- **A picture cannot be read.** The file is not a PNG or an SVG the typesetter reads, or it is damaged.

### Exit codes

`book/typeset.mjs`:

| Code | Meaning |
|---|---|
| `0` | The PDF was written and the layout reported no problem. |
| `1` | The reader refused the book, and nothing was written; or the layout reported problems, and the PDF was written all the same. |
| `2` | The run could not start or end: a refused command line, an input that cannot be read, or a crash. |

`node book/typeset.mjs --help` ends with the same codes.

`book.bat` passes on the exit code of whichever step stopped it:

| Code | Sources |
|---|---|
| `0` | The PDF was written. |
| `1` | A stale `_site-pdf/`; a book the reader refused; or a book whose layout reported problems. |
| `2` | `_site-pdf/` is absent, or the typesetter could not run. |

The message tells the cases of one code apart: a refused tree prints one message beginning `check_tree_fresh:` and nothing after it.

**`build.bat && book.bat` skips the book whenever the link and integrity check reports anything.** That check sets a non-zero exit code while still writing a complete tree, so `&&` suppresses the book over an unrelated broken link. Run the two as separate statements.

## In the workflows

Both workflows run the typesetter after the build, with `book.bat`'s command:

    node book/typeset.mjs docs/_site-pdf/book.html -o docs/_pdf

- **`checks.yml`**, on a pull request, sets the book for its exit code and keeps no file. A page the reader refuses, or one whose layout reports a problem, fails the pull request.
- **`tbdocs-gh-pages.yml`**, on a push to `staging`, sets the book and uploads its volumes as the workflow artifact `twinbasic-docs-book-pdf`. A manual run attaches the files to the release it publishes.

Neither needs a browser for this step. The typesetter needs only `npm ci` and the repository's files, and runs the same on Linux as on Windows.

## The reader

`book/typeset/read.mjs` turns `book.html` into plain data: the book's sections, each page's blocks, and each block's inline content. The comment at the top of the file lists every kind with its fields. That list is the contract the layout is written against.

| Level | Kinds |
|---|---|
| Section | the title page, a part's divider, a chapter's divider, a page |
| Block | heading, paragraph, list, definition list, table, code block, quotation, callout, add-in box, figure, footnotes, rule |
| Inline | text, `strong`, `em`, `kbd`, `sup`, `sub`, link, code, image, line break |

What the reader settles, so that the layout does not have to:

- **White space**, as HTML settles it: a run is one space, with none at a block's start or end or beside a line break. Code keeps its own.
- **Text beside blocks.** A list item or a definition often holds text and then a list or a code block. Each run of text becomes a paragraph marked `implicit`, which the layout sets without a paragraph's margins.
- **Code blocks** are lines of coloured pieces. A piece is its text and the number of its syntax class.
- **Drawings** --- a callout's icon and the Graphviz diagrams, which are inline SVG --- are kept as trees for the layout to draw.
- **The website's controls** are passed over: the copy button of a code block and the controls of a figure.
- **A page's own table of contents**, the list the build writes where a page says `{:toc}`, is marked. The layout leaves it out, because the PDF's bookmarks list the same headings beside every page.

## The design

`book/typeset/style.mjs` is the book's design as one table, `STYLE`: the page and its margins, the face, size, weight and leading of each kind of text, the space around each kind of block, and the colours. No other module holds a size, a space or a colour. To change the book's look, change this file.

Every length is in points, or a multiple of the text's size where a comment says so. The syntax colours are the light palette of the site's highlighter theme, taken as data from `builder/highlight-theme.mjs`.

The table also names the design's exceptions: `missing`, the characters no face has that a page shows on purpose, and `acceptedPictures`, the pictures whose text is accepted as the PDF draws it.

## The layout

A section's blocks become a column of **rows**, the rows are cut into pages, and each page's rows are drawn. The comment at the top of each module is its contract.

| Module | Role |
|---|---|
| `lines.mjs` | Inline content as lines: shapes text, finds where a line may end, places links and inline code. |
| `blocks.mjs` | A section's blocks as rows, with the frames behind them. |
| `svg.mjs` | The drawings: a callout's icon and the diagrams. |
| `paginate.mjs` | Rows as pages. |
| `paint.mjs` | A page's rows as what the PDF writer draws. |
| `book.mjs` | The whole book: running heads, page numbers, links, bookmarks, named destinations. |

**A row is what a page break never falls inside**: a line of a paragraph, a whole heading, a table's row, a picture. A row asks for space before and after it. Between two rows the larger of the two spaces is left, and none at a page's top. A row can be kept with the next: always, for rows that must share a page (a heading and what follows it, the first two and last two lines of a paragraph, a paragraph's end and the figure after it, a term and its definition), or where both fit on one page (a callout).

**A divider starts a page; a section does not.** The title page and each divider of a part or a chapter have pages of their own. The pages that follow one divider are set as one column, so a section begins where the previous one ends, below a space. Where less room is left on the page than the design asks for at a section's start, the section begins the next page.

**A frame is a background or a left rule behind rows**: a code block, a callout, a quotation, an add-in box. Its padding is rows of its own. On each page a frame covers what lies between its first and last row there, and its corners are rounded only where the frame itself begins and ends.

**A heading's look follows its depth in the book, not its tag.** The build shifts heading levels by the kind of page, so the reader's level is turned back into a depth before the design is applied.

**Lines.** Text is shaped a run at a time. A line may end at a space, after a hyphen or an en dash between letters, after an em dash, and after a slash before a letter. A word wider than the column is cut where the line is full. The book is set ragged right, with no hyphenation.

**Code.** Inline code is one box that a line does not end inside while the box fits on a line. A line of a code block that is too long for the block continues on further lines, each beginning with a hooked arrow. The arrow is drawn as a shape and is not text, so code copied out of the PDF has nothing added to it.

**Tables.** The widths of a table's columns are found as CSS finds them: from the narrowest each can be, its widest word, and the widest it needs to be, its longest line. The head of a table is repeated on each page the table continues on.

**The book is set in one pass.** Nothing in the text names a page number, so each run of sections is laid out once. A link into the book is joined to its place after the last page is known.

## Fonts

The book uses the site's three families: Source Serif 4 for body text, Inter for headings, running heads and diagram labels, and Cascadia Mono for code.

A PDF cannot hold a variable font, and the site's webfonts are variable. So the book has its own static instances, one `.ttf` per weight and style, committed under `book/fonts/`. `scripts/build_book_fonts.py` writes them from the committed webfonts in `docs/assets/fonts/`:

    python scripts/build_book_fonts.py

The script needs Python with fontTools. It is run only when the webfonts change or the design asks for a new weight or style; a build and the typesetter read the committed files. The same webfonts give the same bytes on every run.

- **Every instance has TrueType outlines.** Source Serif 4's own outlines are CFF2, which a PDF cannot hold, and the script converts them. Each converted glyph is flagged as having overlapping contours, which an instance of a variable font keeps.
- **A face the design asks for must be in `FAMILIES`** in the script. `book/typeset/faces.mjs` refuses a family, weight and style with no instance.
- **Shaping is light.** `book/typeset/font.mjs` maps characters to glyphs and applies standard ligatures and pair kerning. It applies no other OpenType layout feature. That is enough for the book's text, which is Latin with punctuation, arrows, a little Greek and box-drawing characters.

### Characters no face has

A character that none of the three families has is reported as a problem. The typesetter does not look for it in a font of the machine: the book would then depend on where it was made.

The fix is on the page: replace the character with one the faces have, or with words. `missing` in `style.mjs` lists the characters a page shows on purpose as examples of such characters. Each of those is drawn as the mark for a missing glyph, a small box with a cross in it, and is not reported.

## Pictures

A picture is drawn from its SVG where the book names one, and from its PNG otherwise. The build decides which: `picture_svg.book` in `_config.yml` (see [A picture in both themes](Authoring#a-picture-in-both-themes)). An animation appears as its still image.

**A PNG** is stored once however many pages show it, as its colour and, where it has any transparency, a mask.

**An SVG screenshot** is drawn with the PDF's own drawing operators, and its text stays text: a reader can select it and search for it. `book/typeset/picture.mjs` draws it, with these helpers:

| Module | Role |
|---|---|
| `picture-bake.mjs` | Works out what a PDF has no operator for: a filter that changes colours, and a blurred shape. |
| `bitmap.mjs` | Reads the bitmaps a picture embeds: PNG of any kind, and GIF. |
| `woff2.mjs` | Unpacks the WOFF2 font subsets a picture embeds. |
| `joined-font.mjs` | Makes one font of the PDF from the subsets of one face that the pictures embed. |

- **The drawer reads a closed list, like the reader.** The SVGs are the ones the screenshot tools' converter, `scripts/svgshot/snapshot-svg.mjs`, writes (see [`shoot_docs.mjs`](Tools-IDE#shoot-docs)), so what they hold is known. An element, attribute, style, transform, colour or filter the drawer has no rule for is reported once for the picture and left out.
- **What a picture does not show is not in the PDF.** A screenshot's SVG holds the whole window it was taken from and shows a part. The drawer leaves out every shape and text outside the picture's view and its clips, so a search of the book does not find text that no page shows.
- **A nested picture is stored once.** An icon the IDE shows in many screenshots is one object of the PDF.
- **The pictures' fonts are joined.** Each picture embeds a subset of every font its text uses. The typesetter joins the subsets of one face into one font, so a face used in hundreds of pictures is in the PDF once.

**Text a PDF cannot hold as the picture means** is reported for each picture that has it:

- Text in a font whose glyphs have colours, such as an emoji. A PDF font holds outlines of one colour, so the glyph is drawn as its outline in the colour of the surrounding text.
- Text in a variable font that keeps its variation tables. The PDF draws the font's default instance.

`acceptedPictures` in `style.mjs` names the pictures accepted as they are drawn, each by the address the book gives it, with `colours` or `variable`. A picture not named there is reported. To accept one, add it to the table; to avoid the problem, retake the picture without the emoji.

**A diagram** is drawn by `svg.mjs` from the inline SVG that Graphviz wrote. Its labels are set by the typesetter in Inter, which is the face Graphviz sized the boxes for (see [Diagrams](Authoring#diagrams)). A node that is a link in the diagram is a link in the PDF.

## The PDF writer

`book/typeset/pdf.mjs` writes the file. It writes what the book needs and nothing more general: pages of text in embedded fonts, rectangles, lines, paths, pictures, links, the bookmarks, named destinations, the logical structure and the document's information. `pdf-font.mjs` holds a font as the PDF stores it, and `pdf-syntax.mjs` writes PDF's syntax for values.

- **The same input gives the same bytes.** The writer takes nothing from the clock or the machine.
- **Fonts.** Each font is embedded as a TrueType program reduced to the glyphs the book draws, with a map from glyphs back to characters. Text can be selected, searched and copied, and a ligature gives back its letters.
- **Links.** A link to a web address and a link to a place in the book are both annotations. A link into the book holds its destination itself: the page and the position on it.
- **Bookmarks.** The outline lists the book's headings as a tree. An entry is collapsed where the book's manifest asks for it (see [Book Configuration](Book-Configuration)).
- **Named destinations.** Every id of `book.html` is a named destination in the file of its volume, so an address that ends `#nameddest=<id>` opens that file at the place, and a link from another volume goes there ([Volumes](#volumes)). An id is `ch-`, the page's address with its slashes as hyphens, and then the heading's own id: `ch-tB-Packages-VB-CommandButton-downpicture` is the heading `downpicture` of the page at `/tB/Packages/VB/CommandButton`. The ids inside a diagram are not named.
- **Tags.** The book is a tagged PDF: beside its pages it holds the book's logical structure, which a screen reader reads it by. `book/typeset/structure.mjs` describes the structure; the layout makes its elements as it sets the blocks, and the painter marks what each page draws as the content of an element or as an artifact.
  - A part is `Part`, and a chapter and each page are `Sect`. A heading is `H1` to `H6`, one level under the heading before it that `book.html` puts at a higher level, so that no level is skipped.
  - A paragraph is `P`. A list is `L`, each item an `LI` of a `Lbl` (its marker) and an `LBody`; a definition list is a list whose terms are the labels. A table is `Table` with `THead` and `TBody`, its rows `TR` and its cells `TH` or `TD`. A code block is `Code`, with each line of the code a `P`. A quotation is `BlockQuote`, and a callout and an add-in's box are each a `Div`.
  - A picture and a diagram are each a `Figure`, described by the picture's `alt` text or the diagram's label. A picture in a line of text is a `Figure` where it has `alt` text, and an artifact where it has none.
  - A link's text and its rectangle are both kids of one `Link`, and the rectangle says in words what the link says.
  - The running head and the page number are artifacts that the page repeats. The backgrounds and borders of code, callouts and tables, a callout's icon, the mark on a line of code that goes on, and a table's head placed again on a later page are artifacts too.
  - Each line keeps the space it ends at, past its width, so that the text read back has its words apart.
- **Metadata.** The document's information is in the file twice: in its information dictionary, and as an XMP packet that the catalog names. The packet also identifies the book as PDF/UA-1, the accessibility standard for PDF.
- **Size.** Only streams are objects of the file's body. Every other object is packed into object streams, and a cross-reference stream replaces the cross-reference table.

The layout gives the writer positions in points from the top left of a page. The writer converts them to PDF's bottom-left origin, and no other module does.

## Changing the typesetter

### Changing the look

Edit `STYLE` in `book/typeset/style.mjs`, then run the typesetter. No rebuild of the site is needed, because `book.html` does not change. Use `--sections` to set only the pages that show the change.

### Adding a construct
{: #adding-a-construct }

When the reader refuses something a page needs:

1. Add a rule for it to `read.mjs`: the tag, its classes and attributes, and the block or inline kind it becomes. Describe the kind in the comment at the top of the file.
2. Where the kind is new, set it in `blocks.mjs` or `lines.mjs`, and give its sizes, spaces and colours to `style.mjs`. Give each line it places the element of the structure it is content of (`node`), or none where the line is an artifact.
3. Add tests to `test/typeset.test.mjs`, which [`test.bat`](Tools#testbat) runs: the reader's result for the new markup, and the rows the layout makes of it.

### Adding a face

1. Add the family, weight and style to `FAMILIES` in `scripts/build_book_fonts.py`.
2. Run the script and commit the new file under `book/fonts/`.
3. Name the face in `style.mjs`.

### Checking a change

`node --test test/typeset.test.mjs` runs the typesetter's unit tests: the font reader and shaper, the PDF writer, the reader, each layout module, and a small book set whole. See [`typeset.test.mjs`](Tools-Toolchain-Tests#typeset-test).

Then set the whole book and read the last lines of the output. A change that should not alter the book leaves the PDFs' bytes the same as before, because the writer is deterministic.

`python perf/inventory-tags.py <file.pdf>` checks a tagged PDF's structure against its pages, and lists its elements by type. It needs PyMuPDF. It exits with 1 where an element is not under the parent it names, where a page's marked content and the structure disagree, where a page draws anything outside marked content, where a figure has no description, or where a heading skips a level.

## See Also

- [Book Configuration](Book-Configuration) -- the `_book.yml` manifest that controls what goes into `book.html`.
- [Pipeline Stages](Pipeline-Stages) -- the `pdf.mjs` and `book.mjs` interface contracts for Phase 8.
- [tbdocs Builder](Builder) -- design rationale for Phase 8 in the tbdocs pipeline.
- [Tools and Scripts](Tools#bookbat) -- `book.bat`, the wrapper that runs the typesetter.
