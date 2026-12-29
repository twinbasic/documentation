# twinBASIC Documentation --- The book's typesetter

How the PDF book is made: a typesetter in Node that reads `book.html` and writes the PDF
itself. [WIP.md](WIP.md) points here.

**It is how the book is made** (owner, 2026-12-24), **by the build** (owner, 2026-12-27):
`build.bat` and both workflows set the book on the build's lanes, a task for each volume. The renderer before it, headless Chromium with a forked paged.js and
pdf-lib, is gone, with its stylesheet `print.css`, its gate, its public pages and its
measuring tools. [PDF Generation](docs/Documentation/PDF-Generation.md) is the public page:
what a contributor needs to run the typesetter, read its refusals and change it. This file
has the owner's decisions, the reasons, and the measurements. Neighbours:
[WIP.Typography.md](WIP.Typography.md) (the faces) and [WIP.Fonts.md](WIP.Fonts.md) (the
webfont generator, whose output the book's fonts are made from).

## Rules

Owner's decisions, of 2026-12-23 unless a date is given:

- **The typesetter makes the book, and the Chromium renderer is dropped** (2026-12-24: "drop
  the old book renderer, along with its documentation, move `book.bat` to the new renderer,
  and integrate with CI"). So nothing here is compared with Chromium's book any more, and a
  sentence about the book describes one renderer.
- **The book is four volumes** (2026-12-25), each a PDF of its own: *Using twinBASIC*
  (Features, LLVM, the FAQ, the tutorials, the IDE and the built-in packages), *Language and
  Runtime Reference* (the Core Language, the Reference Section and VBA, VBRUN and VB), and the
  contributed packages by subject in two, *Controls and Graphics* and *Data, System and
  Libraries*, the last with the Documentation Development appendix. **A link to a place in
  another volume opens that volume's file at its named destination**, and is not sent to
  the website, though a browser's viewer does not follow it on disk; asked again once that
  was known, the owner kept it. Why the split is where it is, and what was measured:
  [The volumes](#the-volumes).
- **The book is set by the build** (owner, 2026-12-27: "I'd like our book typesetting to be
  integrated into the build"). Asked, the owner chose: **on by default**, whenever the PDF tree
  is written, with `--no-book` and `also_build_book: false` to leave it out, and none under
  `serve.bat`; **one lane task per volume first**, a straight port, and the finer split
  (chapters on the lanes, the pictures' blur by picture, a join that numbers the pages and
  writes) as a step of its own after; **the PDF's chart is the build up to the book**: the
  volume with the Build Info page waits for every other task, and `book.html` gets the same
  chart; and **no standalone typesetter**: `book/typeset.mjs`, its `--drover`, `book.bat` and
  `jobs/typeset.job.json` are gone. How it is built: [In the build](#in-the-build).
- **The book is set from memory, and `_site-pdf/` holds the volumes alone** (owner,
  2026-12-27: "Just the PDFs", and "We should make `writePdf` be an optional off-by-default
  task. It will make debugging/testing easier to turn it on when needed."). `bookAssemble`
  assembles `book.html` on a lane and shares it with every lane; the pictures are read from the
  source tree. `--book-html` writes `book.html` and its pictures into `_site-pdf/` (`writePdf`)
  and link-checks it (`checkBook`); the volumes are the same bytes with it or without. **The
  tools under `perf/` that read `docs/_site-pdf/book.html` or its pictures need a build given
  `--book-html` first.**
- **A problem fails the run, in CI too.** The build exits 1 where the reader refuses the book
  or the layout reports a problem, and both workflows build: `checks.yml` keeping nothing, so
  that a pull request meets the refusal before it is merged, and `tbdocs-gh-pages.yml` for
  the files it publishes. `check_ci_workflows.mjs` refuses `--no-pdf` and `--no-book` there. A page with a new construct, a character
  no face has, or a picture with an emoji in it therefore fails a pull request until the
  page is changed or the typesetter is taught ([PDF Generation, When the book
  fails](docs/Documentation/PDF-Generation.md#book-troubleshooting)). That the workflows
  should fail, and not only warn, was chosen in the session that changed over, and is the
  owner's to change.

- **The work is staged.** First the whole book with its screenshots as PNGs, which
  `picture_svg.book: false` in `_config.yml` already gives. The SVG pictures come once the
  layout and the output are as wanted. A tagged PDF comes after the SVG pictures. **The
  owner asked for the SVG pictures on 2026-12-23**, before two columns, and they are in
  ([Pictures](#pictures)); **and for the tags on 2026-12-24**, which are in too
  ([The tags](#the-tags)).
- **Shaping is light.** Characters to glyphs, standard ligatures, pair kerning, and nothing
  else of OpenType layout. No harfbuzzjs.
- **No detail of the old layout needs to persist.** The layout will change, mostly to remove
  whitespace: the book is far too long. So Chromium's book is no reference for where a line
  or a page breaks. It is a reference for one thing, the width of a run of text
  ([below](#the-light-shaper-against-chromium)).
- **The long-term plan is two columns, and the work is set aside for now**: other work is
  more pressing. The layout stays as [the first tightening](#the-tightening-so-far) left it
  until the owner takes it up again.
- **Every font of the book has TrueType outlines**, Source Serif 4 included, whose own are
  converted ([why](#source-serif-4-has-truetype-outlines)).
- **The book tools' work runs under Drover** (2026-12-24: "run all book work using Drover jobs,
  with a fallback for CI where there's no Drover"). The book itself is set by the build, on its
  own lanes, which is not a Drover job (above). The other book tools' job is
  `jobs/book.job.json`, whose one plain process is `modules/twinDocs/scripts/drover_one.mjs`:
  - `perf/pictures-pdf.mjs --drover`, by hand (`droverOption` with `BOOK_JOB`,
    `modules/twinDocs/scripts/lib/drover-one.mjs`).
  - Any other book tool, the Python ones of `perf/` (`compare-pictures.py`,
    `inventory-tags.py`, `check-woff2.py`) and a scratch script among them:
    `node modules/twinDocs/scripts/drover_one.mjs --book -- <command>`. **This session's own measuring runs
    go that way too**; the runs of 2026-12-24 before the rule did not.
- **A run that checks a PDF in Acrobat may change Acrobat's own settings**, its list of recent
  files for one. This is the owner's leave for Acrobat, not for any other program, and is an
  exception to the rule that a run leaves the registry as it found it.

How the work is approached:

- **The typesetter knows one closed document, not CSS.** A reader maps `book.html`'s tags and
  classes to a small set of block and inline kinds, and refuses a tag, class, attribute or
  character it does not know, as the publish allowlist refuses a file type. Styles are a table
  in JavaScript, not a parsed stylesheet. `book.html` names no stylesheet and its tree has no
  font: `builder/pdf.mjs` writes the book and its pictures, and nothing else.
- **Every font the book embeds is a static instance under `book/fonts/`**, written by
  `python modules/twinDocs/scripts/build_book_fonts.py` from the committed webfonts and committed like them. A
  PDF cannot hold a variable font. The typesetter uses no font of the machine it runs on: a
  character that no face of the book has is a decision to make, not a fallback to find.
- **A face the layout asks for is in `FAMILIES` of `build_book_fonts.py`.** A new weight or
  style in the style table needs its instance made first; `faces.mjs` refuses one without.
- **The public pages are kept in step.** A change to what the reader accepts, what a problem
  says, the command line or the exit codes is a change to
  [PDF Generation](docs/Documentation/PDF-Generation.md), and the last two to
  [Tools-Build](docs/Documentation/Tools-Build.md#typeset) and the cases in
  `modules/twinDocs/scripts/lib/cli-cases.mjs` as well.

## What is there

- `modules/twinDocs/scripts/build_book_fonts.py` and its output, `book/fonts/`.
- `book/typeset/font.mjs`: one static font read for the typesetter (`Font`: `glyphOf`,
  `covers`, `kern`, `shape`, `describeLayout`). `faces.mjs` finds the font of a family, weight
  and style, and refuses a face the book has no instance of.
- `book/typeset/pdf.mjs`, the [PDF writer](#the-pdf-writer), with `pdf-font.mjs` (a font as
  the PDF holds it) and `pdf-syntax.mjs` (PDF's syntax for values).
- `book/typeset/read.mjs`, the [reader](#the-reader): `book.html` as the document the
  typesetter sets.
- The [layout](#the-layout): `style.mjs` (the design as a table), `lines.mjs` (inline content
  as lines), `blocks.mjs` (a section's blocks as rows), `svg.mjs` (the drawings: a callout's
  icon and the diagrams), `paginate.mjs` (rows as pages), `paint.mjs` (a page's rows as what the writer draws) and `book.mjs` (the whole book: running
  heads, page numbers, links, bookmarks).
- `book/typeset/structure.mjs`: the book's logical structure, which makes it a
  [tagged PDF](#the-tags); its elements, and the levels of its headings.
- The [pictures](#pictures): `picture.mjs` (a screenshot's SVG as a form of the PDF),
  `picture-bake.mjs` (its filters), `bitmap.mjs` (the bitmaps it embeds), `woff2.mjs`
  (its fonts) and `joined-font.mjs` (the pictures' subsets of one face as one font).
- `book/typeset/volumes.mjs`, the lanes' work of the book in the build: the pictures baked
  ahead (`bakePictures`), a piece of a volume set (`setPiece`), a volume joined (`joinVolume`),
  and what is done once all are set (`concludeBook`: the links between the volumes, the
  summary, and `book-report.json` beside the volumes); `book/typeset/baked.mjs`, the baked
  work; `builder/book-typeset.mjs`, the build's plan of the pieces (`bookChunks`), the ids of
  the book (`bookIds`) and the chart for paper put into `book.html`. See
  [In the build](#in-the-build).
- `modules/twinDocs/test/typeset.test.mjs`, the unit tests of all of these, which `test.bat` and CI run
  (owner, 2026-12-23: the typesetter is gated from the start). A new module of
  `book/typeset/` gets its tests there.
- The measuring tools, in `perf/`. Each says in its first lines what it prints and how to
  run it: `inventory-book.mjs`, `inventory-assets.mjs`, `inventory-pdf.mjs`,
  `describe-fonts.mjs`, `pdf-specimen.mjs`, `bench-writer.mjs`, `view-pdf-firefox.mjs`,
  `read-book.mjs`, `inventory-pictures.mjs`, `pictures-pdf.mjs`, `compare-pictures.py`,
  `check-woff2.py`, `make-woff2-fixture.py`, `inventory-tags.py`.

**The whole book is set, with its screenshots as PNGs** (2026-12-23): 5,067 pages, 64.5 MB,
after the first tightening ([below](#the-tightening-so-far)). The book of the same day after
the branch was rebased, which has the pages of BETA 1064, is 5,073 pages from 1,848
sections, and 67.9 MB with its [named destinations](#named-destinations). **With its
pictures drawn from their SVGs it is 47.5 MB, and 41.2 MB with the pictures' fonts joined**
([Pictures](#pictures)), which is what the tree `build.bat` makes gives. **With its small
objects in object streams it is 30.1 MB** ([The PDF writer](#the-pdf-writer)). What it does not
draw yet is listed under [Not set yet](#not-set-yet).

**A book with PNG pictures** is what `picture_svg.book: false` gives, and the committed
`_config.yml` says `true`. To make one: set it to `false` in the working tree, run
`node modules/twinDocs/builder/tbdocs.mjs --src docs --no-offline --no-offline-archive`, and restore the file
(`git checkout docs/_config.yml`). The build refuses a `--dest` outside the project, so the
volumes are the usual `docs/_site-pdf`; build again with the committed setting before
`check.bat`.
The build sets that book's volumes too.

## In the build

The build sets the book (owner, 2026-12-27; [Rules](#rules)), in pieces (owner, the same day:
"New bytes, new check"). Its tasks, in `builder/tbdocs.mjs` (Pipeline Stages has the
contracts):

- **`bookAssemble`**, on a lane, assembles `book.html` in memory (`assembleBookSource` in
  `builder/pdf.mjs`) and gives back the plan: the pictures with their files' sizes
  (`bookPictures`), and each volume's pieces (`bookChunks`). Its `submit` broadcasts the book to
  every lane as `"bookSource"`: the text as UTF-16 in a SharedArrayBuffer
  (`book/typeset/book-source.mjs`), so that a piece decodes its own sections and nothing else,
  and each picture's file in the source tree. Nothing reads `book.html` from a file. It and
  `typesetPlan`, like `bookPayload` before it, are declared before the index's main-thread
  tasks: the main thread takes ready tasks in declaration order, and the book is the build's
  longest work.
- **`writePdf`**, with `--book-html` alone, writes `book.html` and copies its pictures into
  `_site-pdf/` (`writeBookTree`), and `checkBook` link-checks it there. Without the option both
  return at once.
- **`typesetPlan`**, on the main thread, makes a folder for the pieces' files and fans out
  `bake:i` (one for each lane), `piece:i` and `pieceChart:i` (one for each piece) and
  `join<v>:0` (one for each volume, after its pieces, of priority 4).
- **`bake:i`** draw a share of the pictures to record their slowest work (below); **`bookBake`**
  joins the records into one SharedArrayBuffer for every lane.
- **`piece:i`** (`setPiece`) decode their sections of `book.html` from the shared source, with
  its head, as a fragment
  (`readBook`'s `fragment`), set them (`setChunk`) and write the result with v8's
  `serialize`, which keeps the structure's elements, the pages and the links one graph.
- **`bookChart`** waits for every task nothing else waits for, the book's own and the
  on-demand ones (`warmInit`, `renderEnvInit`) left out, worked out from `TASKS` below its
  definition. It draws the chart for paper and broadcasts it; **`pieceChart:i`**, the piece
  with the Build Info page, waits for it, and `runBuild` puts the same chart into the
  `book.html` that `--book-html` wrote.
  An on-demand task in that list wedged the first trial build, which the stall watchdog ended.
- **`join<v>:0`** (`joinVolume`) join a volume's pieces (`joinChunks`) and write its PDF.
- **`bookJoin`** removes the pieces' folder and runs `concludeBook`. A problem fails the build
  (`failBuild`), as a broken link does; nothing of the book aborts the graph.

**How a volume is cut.** A piece begins at a title page or a divider, silent or not: a page
section can begin on its predecessor's last page, so only a title page or a divider is a
place where pages begin anew. Pieces are cut where the weight (characters of `book.html` and
bytes of pictures) reaches `CHUNK_WEIGHT`, a constant, so the cut follows from the book and
never from the lanes. A piece needs of the sections before it: whether a part has begun
(`partOpen`; what it sets before a part of its own goes under that part, through a stand-in
element the join replaces), the headings open (`headings`, `HeadingLevels.state`: a title
page's and a part's title are level 1, a chapter divider's level 2, a silent divider none, a
page's headings its `<h1>` to `<h6>` and `<h7-stub>` as 7, worked out from `book.html` in
order), and, at a volume's first piece, the last part divider before the volume, whose name
the page numbers show until a part of its own (`startPart`). On the book of 2026-12-27:
13, 3, 4 and 2 pieces. The reference volumes have few dividers, and a run of pages cannot be
cut without laying out the run first: that is the next step, if wanted.

**How a volume is joined.** References are written as marks (`\\x01n\\x02`,
`pdf-syntax.mjs`'s `ref`) until the file is written, so a piece's objects can be renumbered
(`PdfWriter.adopt`). The shared resources (images, forms, shades, graphics states,
shadings, patterns) are kept once by their bytes after renumbering, children first. A font of
one of the book's faces (`Font.face`, `faces.mjs`) is one font of the volume with every
piece's glyphs: Identity-H codes are glyph indices, so the pieces' content needs no change.
The pictures' joined fonts number their glyphs as each piece meets them, so a piece's codes
for them cannot be the glyphs of one font of the volume. Each piece draws them with codes
from a base of its own instead: `bookChunks` shares the two-byte codes out evenly among a
volume's pieces (`codes`), and a piece that needs more glyphs of a face than its share
reports the picture. The join merges the pieces' fonts of one face (`MergedFont`): each
outline once, known by its bytes once a composed glyph names the merged font's numbers, and
each piece's codes mapped to the glyphs by the font's `CIDToGIDMap`. Pages are numbered when the file is written. The running head and the page number are a
second content stream on each page (`addToPage`), drawn by the join, whose fonts are named
`JF1` and on so as not to meet a piece's `F1`. The join checks what a piece cannot see: a
link to an id the whole book lacks and an id two elements have (`bookIds`, a scan of the
tags of `book.html` that finds every id the reader has).

**Checked, 2026-12-27**, against step 1's volumes set from the same `book.html` (a detached
worktree at 446e8213):

- every page rendered by PDFium at 72 dpi: the same pixels in all four volumes;
- the structure tree: every element's type, depth, marked content, links and Alt the same;
- the text: the same but where a picture's no-break space is now given back as a space
  (below);
- the build's volumes 1 to 3 the same bytes as those set one piece after another: the lanes
  do not change them;
- the volumes 37.3 MB where they were 36.4. The rest is the furniture's content stream on
  each page, some 150 bytes a page, and the pictures drawn in two pieces.

**A no-break space in a picture is a space** (owner, 2026-12-27: the fix offered for the
text the pieces changed). A screenshot of code writes its spaces as no-break spaces, and a
reader who copies it wants spaces. Which one a glyph gave back hung on what else its
document drew with it, so the pieces changed it on four pages; step 1 itself gave 90 no-break
spaces on 43 pages of volume 1. Now each glyph a picture draws gives back its subset's
plainest character for it, a no-break space counted as a space (`joined-font.mjs`'s `Part`),
and volume 1 has none. The pictures render as before, pixel for pixel.

**What else moved** in the first step: `check_tree_fresh.mjs` counts `book/` among the
sources; the typesetter takes PNGs through its own `readPng` (`bitmap.mjs`), so that nothing
the build runs depends on `scripts/`; `biome.jsonc` holds `book/typeset/` to the build's
rules; `compare_trees.mjs` and `check_links_diff.mjs` build with `--no-book`; the PDFs went
from `docs/_pdf/` to the PDF tree, and the deploy uploads them from there.

**The pictures' work done ahead.** A profile of volume 1 set alone (17.0 s, 2026-12-27) put
the time in the pictures: the shadows' blur 4.4 s, decoding PNGs 2.0 s, deflate 1.8 s, the
drawing 1.2 s, the image keys' hashing 0.5 s; reading `book.html` 1.3 s, and the text's
shaping, lines and blocks about 1 s. The bake pieces draw the pictures into scratch
documents whose `Baked` records the pure work: a bitmap's streams by its key
(`PdfDocument.image`), a blur's shade key by the blur's inputs and the shade's deflated
picture by that key (`#blurred`, `PdfDocument.shade`). One group to a lane, by file size:
more, smaller groups are more work (15.6 s of work in 4 groups, 20.5 in 16, 22.5 in 64), since
a group's caches of fonts and nested pictures are its own, and the CI runner has 4 lanes.

**Measured.** On CI (4 lanes, 2026-12-27, the pictures baked and a task a volume): build and
book 34.8 s, where the build was 19.3 s and the separate book 21.4 s before. On the dev box
the pieces' times are only good alone: on 2026-12-27, one after another, the pieces of volume
1 took 0.3 to 2.6 s and its join 1.0 s, where step 1 set it in 19.6 s; in a build on a machine
full of other projects' jobs they took 4 to 13 s. The owner measures on an idle machine.

## The volumes

The book of 2026-12-25 was 4,954 pages, and the owner asked for it in about four pieces.

**Where it is split.** Measured on that day's book (`--report`, and the links of
`book.html` counted by the chapter of each end): of 6,918 links between chapters, a split
*guide | language and VBA, VBRUN, VB | built-in | contributed* cut 2,396; putting the
built-in packages with the language cut 2,213; putting them with the guide cut 1,369. The
tutorials lean on the built-in packages (the Samples tour alone links 251 times into tbIDE),
so the tutorials and their packages' reference share a volume. Two boundaries are not a
choice: Run-time Errors and VBA link to each other 977 times, and Statements and Operators
another 500 or so into VBA; VB, VBRUN and the Enumerations about 520. The contributed
packages were 2,162 pages, six of them 1,644, so they are two volumes, split by subject
(owner) rather than by name, which gives a new package a place a reader can guess. The
Documentation Development appendix, 313 pages, ends volume 4 (owner). The volumes came out
at 1,258, 1,225, 1,341 and 1,138 pages, 36.2 MB in all, set in 47 s, one after another in
one process.

**Setting them at once**, measured on 2026-12-25 under Drover with other projects' jobs running:
42 s one after another (`--jobs 1`), 36 s with two processes (the lanes Warden gave), 36 s
as a unit per volume, of which volume 1 is 28 to 35 s and the others 4 to 13 s. The first
volume's pages hold most of the screenshots, so it is the whole of the wait; a faster book
now means a faster volume 1. All three wrote the same bytes and the same report. The volumes
are processes, not threads in one: `typesetBook` is synchronous and holds the whole book, and
a process each keeps their memory apart and lets Warden count a lane for each.

**Several books.** A site in several languages has `books:` in place of `volumes:`
([Book Configuration](docs/Documentation/Book-Configuration.md#several-books)). Each is set as a
volume is; `booksAsVolumes` (`builder/book.mjs`) makes them volumes, and WIP.Engine.md, phase 7, step 9
says what differs.

**How it is made.** `_book.yml` has `volumes:`, each with its title, subtitle, file, front
matter and parts; `flattenVolumes` (`builder/book.mjs`) moves the entries into the one
`front_matter` and `parts` lists everything else reads, each numbered with its volume, so
coverage, the link rewrite and the landing strip did not change. `book.html` still holds the
whole book, so the build's link check reads one document: each volume begins with a title
page (`id="title-page-<n>"`, `data-file`) and a list of the volumes the build writes from the
manifest. The typesetter splits the book at its title pages (`bookVolumes`), sets each as a
book of its own, and gives `typesetBook` an `elsewhere` that finds an id's volume from the
reader's `ids`. Parts are numbered on through the volumes, so every part's id is the only one.

**The links between volumes are go-to-remote actions**: `/GoToR` with a file specification
that names the other file, relative to this one, and `/D` the id as a string, the name of a
destination in that file. Setting every volume, the typesetter checks that each such name is
among the other file's destinations. The file names have no space, since GitHub turns a space
in a release file's name into a dot.

**Which viewers follow them**, 2026-12-25:

- **Firefox 162, files opened from disk: not at all.** pdf.js reads the action (`unsafeUrl`
  `twinBASIC-Book-2.pdf#title-page-2`), but keeps the address as a link only where it
  resolves to http, https, ftp, mailto or tel (`_isValidProtocol` in the pdf.js that
  Firefox ships), and two files on disk resolve to `file:`. The link is drawn and does
  nothing.
- **Firefox 162, files served over http: yes.** With the folder served locally, three links
  of volume 1 each opened volume 2 at the page the name stands for (pages 1, 281 and 570).
  The probes were `.claude/probes/gotor-firefox.mjs` (`--serve` for http) and
  `gotor-pdfium.py`, under `.claude/` and not committed.
- **PDFium 151** (pypdfium2) reads each as a remote go-to with the right file. Whether
  Chromium's viewer follows one was not tried.
- **Acrobat was not tried.** It is the reader such links are made for; the owner can check
  one by hand.

Asked with that known, the owner kept the links to the other file (2026-12-25), rather than
sending them to the website or also publishing the PDFs on the site, where a browser would
follow them.

## What the book uses

`node modules/twinDocs/perf/inventory-book.mjs docs/_site-pdf/book.html`, on the book of 2026-12-23 (27 MB,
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
  characters. No combining mark, no right-to-left or complex script. The book is neither
  justified nor hyphenated.
- **Nothing in the text refers to a page number**, so the layout is one pass. Only a divider starts a page
  ([The layout](#the-layout)), so what follows one divider is laid out without regard to what
  follows another; only the page numbers depend on what came before.

## Fonts

The faces the design sets text in, on 2026-12-23: Source
Serif 4 at 400, 500, 600 and 700, and italic at 400, 600 and 700; Inter at 400, 600 and 700,
upright and italic; Cascadia Mono at 400, 600 and 700, and italic at 400. Code takes its
weight from the text around it, which is where Cascadia Mono 600 and 700 come from. Code is
in the light palette, whose string literals are upright; the dark palette's are oblique, and
the book has Cascadia Mono italic at 400 alone.

**The instances.** `build_book_fonts.py` pins `wght` with fontTools' instancer and writes each
instance as a `.ttf`. Inter and Cascadia Mono have TrueType outlines already. Source Serif 4
has CFF2 outlines, which a PDF cannot hold, and they are converted to TrueType ones
([below](#source-serif-4-has-truetype-outlines)). The script keeps the webfont's own date in
each file, so the same webfonts give the same bytes on every run. The files are 3.1 MB
together, uncompressed, much of it kerning, which the PDF does not carry.

**They are committed as they are**, uncompressed (owner, 2026-12-23).

### The light shaper against Chromium

Chromium set the book's own words, and samples of its lines of prose and of code, in each
face at 1000px, in the variable webfonts, and `font.mjs` shaped the same strings in the
static instances. (The two tools that did it, `perf/measure-widths.mjs` and
`compare-widths.mjs`, went with the stylesheet they read; git has them.) On 2026-12-23, with 25,000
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

`node modules/twinDocs/perf/describe-fonts.mjs` lists, for each instance, the features on by default and the
types of their lookups, and what of the kerning is not applied (nothing: every pair value is
an advance on the first glyph).

Not read, and to be decided when the layout meets them:

- `font-variant-numeric: tabular-nums` on a callout's label (the `tnum` feature).
- The characters no face of the book has
  ([WIP.Typography.md](WIP.Typography.md#the-pdf-the-book-uses-no-font-of-the-machine)).
  Decided: [The layout](#the-layout) says what the typesetter does with them.

## The PDF writer

`pdf.mjs` writes what the book needs and nothing more general: pages of text in embedded
fonts, rectangles with square or rounded corners, lines, paths, pictures, links to a web address or to a place in the
book, the outline with folded entries, the named destinations, and the document's information. The layout gives it
positions in points from the top left of a page; the conversion to PDF's bottom-left origin
is made in `pdf.mjs` and nowhere else.

- **The same input gives the same bytes.** Nothing is taken from the clock or the machine: a
  date is in the file only when the caller gives one, and a subset font's tag follows from its
  program. (It followed from the numbers of its glyphs until 2026-12-23, which gave two
  different cuts of one face the same name where they happened to number alike.)
- **A font is fixed-pitch where its `post` table says so.** The writer used to compare the
  advances of `i` and `W`, which a subset with neither has alike: 242 of the pictures' 812
  subsets were so marked wrongly.
- **Only streams are objects of the file's body; every other object is in an object
  stream**, 200 to a stream in the order of their numbers, and a cross-reference stream
  stands where the table would. A book's links, named destinations, pages and bookmarks
  are 53,644 small objects: written plainly, with the table, they were 12.3 MB of 41.2,
  and packed they are 1.2 MB, so **the book is 30.1 MB** (2026-12-23). Every object keeps
  its number: MuPDF reads all 62,012 of the plain file from the packed one, the same in
  their values and in their streams' bytes, and Poppler gives the same information, names,
  text and pages. Firefox 162 opens it at a name. PDFium 151 (pypdfium2, 2026-12-24)
  opens it too, and finds its pages, text, bookmarks and names. Acrobat has not been
  given it. The cross-reference stream's rows are stored as differences from the row above. The
  page contents are 18.0 MB, the largest part by far, and nothing tried made them smaller
  by more than a hundredth: deflate's highest level, strings as bytes where they are
  hexadecimal. The kerning is 1.5 MB of them.
- **Every font is a Type 0 font with `Identity-H`**, so a character code in a page is a glyph
  index. Its descendant is a `CIDFontType2` holding a TrueType program cut down to the glyphs
  drawn, and the glyphs those are composed of. Each has a `ToUnicode` map, in which a ligature
  stands for its letters.
- **A link holds its destination itself**, the page and the place on it, and so does a
  bookmark. Neither goes through a name.
- **Every id of the book is a named destination too** (owner, 2026-12-23), so that something
  outside the file can ask for a place in it: an address that ends `#nameddest=<id>` opens the
  book there, where `#page=<n>` goes wrong as soon as the pages change.
  [Named destinations](#named-destinations) has the details.
- **A picture is stored once however many pages draw it**, as colour and, where it has any
  transparency, a soft mask, each row as its difference from the row above. A screenshot
  comes out about the size of its PNG.
- **Kerning is in the page's content**, as the adjustments of a `TJ` array: the difference
  between the advance the layout gave a glyph and the width the font gives it. Letter-spacing
  goes the same way.

**It is drawn the same by three engines.** `node modules/twinDocs/perf/pdf-specimen.mjs <out.pdf>` writes two
pages with a line in every face, kerning and ligatures on and off, both kinds of link, an
outline and a screenshot with transparency. On 2026-12-23 Poppler, MuPDF and PDFium, which is
Chromium's own, drew it alike and as meant, gave back its text with the ligatures as letters,
and found its links and outline.

**Firefox reads it too.** `node modules/twinDocs/perf/view-pdf-firefox.mjs <file.pdf> <out-dir>` opens a PDF in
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

### The tags

2026-12-24, at the owner's word ("Now let's work on tagging the book"). The book is a
tagged PDF: the catalog says it is marked, every page's content is marked, and a structure
tree holds the book's elements. Chromium's book had one (496,000 structure elements in the
book of 2026-11-06); this one has about half as many, since Chromium made an element of
every `span` and `div`.

- **The structure is made where the blocks are set, not read back from the pages.**
  `blocks.mjs` makes each block's element as it makes the block's rows, and puts on each
  item it places the element the item is content of (`node`). `paint.mjs` marks what it
  draws with that element (`Content.mark`), or as an artifact (`Content.artifact`), and
  makes the two kinds of element only a line knows of: a link, and a picture in a line of
  text. The writer writes the tree, and the parent tree back from each piece of content.
  So the reading order is the order the blocks are set in, and the structure cannot
  disagree with the pages.
- **The types are the standard ones of PDF 1.7**, with no role map: `Document`, `Part`,
  `Sect`, `Div`, `BlockQuote`, `H1` to `H6`, `P`, `L`, `LI`, `Lbl`, `LBody`, `Table`,
  `THead`, `TBody`, `TR`, `TH`, `TD`, `Figure`, `Code`, `Link`. `structure.mjs` refuses
  any other. PDF Generation lists which block is which.
- **A heading's level follows the headings before it**, not its tag: one under the nearest
  heading before it that `book.html` puts higher (`HeadingLevels`). The book's build puts a
  chapter's landing page at its divider's level and leaves the page's sections two levels
  down, so 54 headings skipped a level by their tags (an H4 after an H2, and three H3
  after a part's H1). Their look is not changed.
- **An element that comes to hold no content is not written**: a paragraph of no lines,
  and the elements of a page's own list of contents, which the layout leaves out.
- **What is an artifact**: the running head (`Header`) and the page number (`Footer`), each
  marked as a page's pagination; the backgrounds and borders of frames, chips and tables;
  a heading's rule; a callout's icon, its name saying the same; the mark on a line of code
  that goes on; a list's marker is not one (it is the `Lbl`). **A table's head placed again
  on a later page is an artifact**: it is content once, where it was first placed, and its
  links still work where it is placed again.
- **A link** is one `Link` however many lines and pages its text is on (its element is
  kept by the line's link object, which `lines.mjs` makes once for a link). Its rectangles
  are kids of it as object references, with `StructParent` keys after the pages' own, and
  each rectangle says the link's text in `Contents`. A page with links goes through them
  in the order of the structure (`Tabs /S`). A diagram's link says the text drawn inside
  it (`svg.mjs`), which is empty where the box holds no text.
- **A figure** is described by the picture's `alt` text or, for a diagram, the container's
  `aria-label`, and has a `Layout` attribute with its box on the page, which the painter
  works out from what it draws. Every figure of the book has a description; the 32
  pictures with an empty `alt` are all pictures in a line of text, which are artifacts.
- **A code block is `Code` with a `P` for each line of the code**, so that a reader gets it
  line by line; a line that goes on is one `P` still.
- **Text beside blocks** (an implicit paragraph in a list's item) is content of the
  item's body itself, with no `P` of its own.
- **Text that is only white space never begins a piece of content of its own**
  (`paintLine`): it goes on with the element being drawn, or is an artifact where none is.
  PAC counted pieces that held nothing but a space as a WCAG fault; there were 349 by our
  count (a space between a link and the text after it, at a line's end; a line of code that
  is only its indent), and none since. A line of code that is only its indent then holds no
  content, and its paragraph is not written.
- **A line keeps the space it ends at**, past its width (`breakLines`), and a forced line
  break sets a space before it, so that a reader of the text gets the words apart. Before
  this the words at the end of one line and the start of the next were read as one. The
  spaces take no room and are left out of a link's rectangle: the book has the same 4,944
  pages.
- **The XMP metadata and the PDF/UA identifier** (owner, 2026-12-24: "add the XMP metadata
  and PDF/UA identifier"): the catalog names an XMP packet (`xmpPacket` in `pdf.mjs`) that
  says what the information dictionary says, in `dc:title`, `dc:language`, `pdf:Producer`,
  `xmp:CreatorTool` and the rest, and `pdfuaid:part` 1 where the document has a structure.
  It is stored as it is, not deflated, so that a tool that looks for the packet in the
  file's bytes finds it. It has no date, as the dictionary has none, and no document or
  instance id, so the same input still gives the same bytes. No extension schema is
  declared for `pdfuaid`: PDF/UA does not ask for one, and PDF/A, which does, is not
  claimed. Poppler (`pdfinfo -meta`) reads it.
- **Not done**: no role map, the types being standard; no `ActualText` or `E` (expansion) on anything;
  table cells have no `Headers` or `ColSpan`, the book having no spanned cells; no `Note`
  for a footnote, which is set as a numbered list.

Measured on 2026-12-24, on the book of that day (4,944 pages from 1,845 sections):

- **231,737 elements**: 62,300 `P`, 36,891 `Link`, 31,413 `TD`, 15,900 each of `LI`, `Lbl`
  and `LBody`, 13,752 `TR`, 8,949 `H5`, 5,354 `L`, 4,704 `H4`, 4,459 `TH`, 3,615 `Code`,
  1,836 `Sect`, 1,711 each of `Table`, `THead` and `TBody`, 1,678 `H3`, 1,538 `H6`, 1,460
  `Div`, 612 `Figure`, 187 `H2`, 136 `BlockQuote`, 10 `H1`, 9 `Part`, one `Document`.
  219,196 pieces of marked content and 53,562 artifacts.
- **The book was 36.0 MB where it was 30.0 MB**: the structure's objects 4.4 MB more in
  the object streams (6.1 MB against 1.7), and the marks 1.5 MB more of page contents (19.2
  against 17.7). 295,863 objects where there were 57,321. Set in 34 to 41 s, about what it
  was.
- **Then 35.6 MB** (owner, the same day: "larger object streams, and fewer marks in the
  page contents (leave the per-line marks for the code blocks)"):
  - **A page is painted in two passes**: what lies under the text (frames, boxes, borders,
    icons, marks) first, as one artifact, then the text, the pictures and the diagrams.
    Before, each chip's box, table border and icon ended the piece of content before it
    and began another. Artifacts went from 53,574 to 14,363 and pieces of an element's
    content from 219,221 to 208,894, which is about one for each element that holds
    content: a paragraph's text is cut where a link begins and ends, and where a page ends,
    and nowhere else. The page contents are 19.0 MB (0.24 MB less), and every seventh page,
    rendered by MuPDF at 96 dpi, is the same pixels as before.
  - **An object stream holds 1,000 objects**, not 200: 35.73 MB at 200, 35.59 at 1,000 and
    35.48 at 5,000. A viewer inflates a whole stream to read any object in it, about 50 KB
    at 1,000; the last tenth of a megabyte was not thought worth five times that.
  - **Why so little**: the small objects are 4.33 MB as one deflated stream of them all
    (the elements 2.0 MB, the links 1.0, the names 0.3, the pages' parent arrays 0.5, the
    parent tree's leaves 0.2), and 6.0 MB in the object streams. The difference is each
    stream's table of its objects' numbers and places, which deflate cannot shrink: six
    digits an object, and 295,000 objects. Fewer elements is the only further saving,
    and every one is a standard part of a list, a table or a link.
- **`python modules/twinDocs/perf/inventory-tags.py <file.pdf>`** finds no fault in it (48 s): every element
  is reached once and names its parent; every piece of marked content is a kid of the
  element the parent tree gives for it, and the reverse; every link's rectangle likewise,
  and each says where it goes; nothing is drawn outside marked content, no piece is inside
  another, and each holds whole text objects; every figure has a description and a box;
  and no heading skips a level.
- **Poppler** (`pdfinfo -struct-text`, 26.02) reads the tree and gives each element's text:
  the MsgBox page's parameters as a list of labels and bodies, its Common Errors as a table
  with column heads, its example line by line.
- **Not tried**: Acrobat's accessibility check, veraPDF (not installed), a screen reader.
  `#nameddest=` and the bookmarks are unaffected.

### Named destinations

Owner, 2026-12-23. A PDF names a place in a table of its own, the name tree `/Dests` of the
catalog's `/Names`, and a viewer given `file.pdf#nameddest=<name>` looks the name up there.

- **A name is an id of `book.html`, as it is**: `ch-tB-Packages-VB-CommandButton-downpicture`
  is the heading `downpicture` of the page at `/tB/Packages/VB/CommandButton`. The book's
  build makes the ids (`ch-` and the page's address with its slashes as hyphens, then the
  heading's own id), so a page of the website can work out the name of its place in the
  book. No page of the website links into the PDF at a place; the links from one
  [volume](#the-volumes) to another go to these names.
- **The place is the one a link to the id goes to**: the top of the row the id is on, less
  the few points `book.mjs` leaves above it.
- **The ids inside a diagram are not named.** Graphviz gives each group of a drawing an id,
  and the layout places none of them. Nor are the ids inside a page's own list of contents,
  which the book leaves out ([The layout](#the-layout)). Every other id is named.
- **A name is printable ASCII.** `setDestinations` refuses any other, and `book.mjs` reports
  an id it cannot name and names the rest; the links to that id still go to it. What bytes
  a name with other characters should have is not settled among viewers, and the book has
  no such id, so it is a decision for the day one appears. Three ids have a space in them
  (the page `Form Designer`), and an address writes it `%20`.
- **The tree**: the names in the order of their bytes, 64 to a leaf and 64 leaves to a node
  above, each node but the root saying the first and the last name under it.

Measured on 2026-12-23, on the book of that day: **31,820 names**, which is every id on an
element outside a diagram (26,721 since the lists of contents were left out). Poppler
(`pdfinfo -dests`) and MuPDF list them all. Firefox 162,
opened at `#nameddest=` with an ordinary name and with one that has a space, begins its
window at the named place: `node modules/twinDocs/perf/view-pdf-firefox.mjs <file.pdf> <out-dir> --at <name>`
checks that. **PDFium finds the names** (2026-12-24, PDFium 151 through pypdfium2): it
counts all 26,721 of that day's book, and of 539 asked for by name, those with a space
among them, each is on the page MuPDF gives. That is PDFium's library; an address ending
`#nameddest=` was not given to Chromium's viewer. Acrobat was not tried.

**They cost 3.0 MB of a file of 67.9 MB**, the ids being 60 characters long on average and
written as plain objects. Deflated a node at a time they are 0.5 MB, which is about what
object streams will make of them.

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

What is given up is the font's hints. Chromium's book had none either: it drew these faces
as Type 3 fonts. [WIP.Fonts.md](WIP.Fonts.md) records a declined proposal to switch the
**web** font to Source Serif's glyf cut; that was to suit a tool's defect, and is a different
question.

**Speed**, on 2026-12-23, one thread, `node modules/twinDocs/perf/bench-writer.mjs`: all the text of the book,
8.9 million characters, cut into lines with no layout, takes 2.4 to 4.4 s to shape (two runs)
and 3.4 s to write as 1,906 pages, a file of 6.8 MB. Shaping has no cache of words yet, and the book has
48,000 distinct ones.

Not written yet:

- **Page labels**, so that a viewer shows the numbers the pages print, which restart with
  each part.

## The reader

`readBook(html)` in `read.mjs` gives `book.html` as plain data: sections (the title page, a
part's divider, a chapter's divider, a page), each page's blocks, and each block's inline
content. The comment at the top of `read.mjs` lists every kind and its fields, and is the
contract the layout is written against. `node modules/twinDocs/perf/read-book.mjs docs/_site-pdf/book.html`
reads the built book and counts what it holds; on 2026-12-23 that took 5 s for 27.5 MB, most
of it the HTML parser.

**The head** is the book's language, its title and a `meta` for the character set. A `link`
there is refused since 2026-12-24, the build writing none.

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
  with no page named in them.
- **A code block is lines of coloured pieces**, a piece being text and the number of its
  syntax class, or none. The book's build puts each line in an element of its own
  (`codeLines` in `builder/book.mjs`); the reader relies on that, and refuses a line that holds a line break.
- **A drawing is kept as a tree** (`{ name, attrs, children }`), not drawn: the diagrams and a
  callout's icon, for the step that writes paths.

**The first read of the whole book found one fault of the book's build**, fixed in
`builder/book.mjs`: two parts each have a chapter called Attributes, and both dividers had
the id `chd-attributes`. A divider named by its title now carries its part's number
(`chd-pt-1-attributes`). Nothing links to a divider's id, and `compare_trees.mjs` shows the
change in `book.html` alone.

## The layout

A section's blocks become a **column of rows**, the rows are cut into pages, and each page's
rows are drawn. The comment at the top of each module is its contract; this is why it is
built so.

- **The design is `style.mjs` and nothing else.** No other module holds a size, a space or a
  colour. It began as `print.css`'s values, so that the first book could be compared with
  Chromium's; tightening it is the owner's to steer
  ([The tightening so far](#the-tightening-so-far)). The syntax colours come from
  `loadHighlightTheme().lightPalette` (`builder/highlight-theme.mjs`), which gives the light
  palette as data; a class that sets more than a colour is refused.
- **A row is what a page break never falls inside**: a line of a paragraph, a whole heading, a
  table's row, a picture. A row asks for space `before` and `after`; between two rows the
  larger is left, and none at a page's top. `keep` joins a row to the next: 2 for rows that
  must share a page (a heading and what follows, two lines at a paragraph's start and end, a
  term and its definition), 1 for rows that should where they fit on one page (a callout).
- **A paragraph stays with the figure that follows it** (owner, 2026-12-24: "keep the
  paragraph with the figure that follows it"): its last row has `keep` 2, so its last two
  lines, or all of a short one, go to the figure's page. A paragraph most often introduces
  the figure after it, and the Build Info page's one sentence had ended the page before its
  chart. On the book of that day 461 paragraphs are followed by a figure, of 607 figures,
  and the book is 4,953 pages where it was 4,945.
- **A section does not start a page; a divider does** (owner, 2026-12-23). The title page
  and each divider of a part or a chapter have pages of their own. The page sections that
  follow one another with the same role are a **run**: `book.mjs` joins their rows into one
  column and cuts that into pages, so a section begins where the one before it ends, below
  the space `section.before`. Where the page has less than `section.room` left below that
  space, the section begins the next page: the first row of a joined section carries
  `room`, which the paginator reads. A run ends at a divider and where the role changes
  (front matter, a part's foreword, a chapter's pages), since the page number's form
  follows the role.
- **A page's running head is that of the section its first row belongs to**: the section
  that goes on from the page before, or the one that begins at the page's top. A section
  that begins lower on the page is not named in the head.
- **A section's pages, in `--report`, are those it has rows on**, so the first and the last
  may be a neighbour's too, and the counts of the sections add up to more than the book has.
- **A frame is a background or a left rule behind rows** (a code block, a callout, a
  quotation, an add-in box). Its padding is rows of its own, above and below, so a frame's
  piece on a page is simply what lies between its first and last row there, and nothing
  tracks offsets inside a row. Its corners are rounded only where the frame itself begins
  and ends.
- **A heading's look follows its depth, not its tag.** The build shifts heading levels by
  the kind of page, so the depth is the level less 2, or less 3 in a part that has chapters.
  A page's first heading is its title where it is no deeper than a title is (one deeper on a
  sub-page). This keeps what `print.css` did for the bulk of the book, the reference pages,
  whose sections are at the 14pt look. What differs from Chromium's book: a chapter's
  title moved onto its landing page has the title look (it had the section look), the front
  matter's headings follow the same scale as a chapter's, and every divider's title is in
  Inter (a silent divider's was in the serif face).
- **Text is shaped a run at a time, not a word at a time**, so the kerning between a word and
  the space beside it is the font's. A line's glyphs that follow one another in a run are
  drawn as one piece of text with its spaces in it, which is what lets a PDF reader give the
  text back with its spaces.
- **Where a line may end**: at a space, after a hyphen or an en dash between letters, after an
  em dash, and after a slash before a letter. A word wider than a whole line is cut where
  the line is full, since nothing may reach outside the column. Chromium's book let such a
  word overflow.
- **Code in a line of text is one box (a "chip")** that a line does not end inside while the
  box fits on a line. Where it does not, it is cut after a space if it has one. Its text
  stands on the line's baseline, at 0.9 of the size of the text round it; `print.css` set no
  size, and Chromium's chip stood a little lower than the text.
- **A line of a code block too long for the block goes on in marked lines** (owner,
  2026-12-23). Each line it goes on as begins with a mark, a hooked arrow in grey, where the
  line's own text begins, and its text stands after the mark; without it such a line read
  as a new line of the code. The line's own indent counts for no more than half the
  block's width, and a line and what it goes on as stay on one page. **The mark is a shape
  and no text** (owner, the same day), so that code copied out of the PDF has nothing added
  to it: a path, drawn as a line, that `code.wrap` in `style.mjs` holds with its size, its
  colour and the space after it. It was first a glyph, Inter's U+21AA, which a reader
  copied with the code. On the book of that day 1,040 lines are so marked, and the book is
  no page longer for it. (The first count, 1,044, took in four such arrows that are in
  the pictures' own text.)
- **A line is as tall as its block's style says**, whatever fonts are on it, so the lines of a
  paragraph are evenly spaced. Only a picture in a line makes the line taller.
- **A table's columns** are found as CSS finds them: from the narrowest each can be (its
  widest word) and the widest it need be (its longest line). A table is as wide as its
  column of text. Its head is placed again on each page it goes on to: a row names the rows
  it `repeat`s, and the paginator places them when the row begins a page.
- **A character no face has is reported, but for the two the design names** (owner,
  2026-12-23): `missing` in `style.mjs` lists U+2714 and U+22EE, which Authoring Pages prints
  as examples of characters the fonts lack. Each is drawn as the mark for a missing glyph, a
  small box with a cross in it, which is what that page says a reader sees where no font has them. The book
  embeds no font for them. The other two the book had, a clock emoji and a braille grip that
  stood for things the IDE draws, were replaced by words on their pages. So a new character
  no face has is a page to change, not a font to add.
- **A list's indent grows where a number is too wide for it**, as in a list of a hundred items.
- **A page's own list of contents is left out** (owner, 2026-12-23): the list the build
  writes of a page's headings where the page says `{:toc}`, which the reader knows by its
  id, the page's own and `markdown-toc`, and gives the role `contents`. The bookmarks list
  the same headings beside every page. The Keyboard Shortcuts page's command index is that
  list in a wrapper that sets it in columns on the website, and is left out with the rest.
  A list of links that an author wrote stays. The ids in a list left out are placed
  nowhere, so none is a named destination, and a link to one would be reported: the book
  has no such link. On the book of that day: 523 lists, and **4,956 pages where there were
  5,073**.
- **A drawing is read by `svg.mjs`, which reads no more of SVG than the book's drawings
  use**: groups with a transform of scaling and moving, paths, polygons, text and links. So
  it draws a callout's icon and the Graphviz diagrams, and reports an element, a transform
  or a colour beyond that. A path's data is read in full (relative commands, the short
  forms, arcs), since the icons use all of it. A diagram's text is set by the typesetter in
  Inter, at the place and with the anchor the drawing gives; Graphviz sized its boxes with
  Inter's widths ([WIP.Typography.md](WIP.Typography.md#diagrams)), so the labels fit. A
  diagram is drawn at 10.5/12 of its size, as `print.css`'s `zoom` did, and a box that is a
  link in the drawing is a link in the PDF. The build's Gantt chart is drawn as any diagram
  is, in the form written for paper ([Next](#next), item 0a).
- **The book is set in one pass, section after section.** A link into the book is joined to
  its place after the last page; the reader has already checked that every such link names
  an id, so a link the layout cannot place is the layout having lost an id, and is reported.
  A place is the top of the row its id is on.
- **The layout checks itself**: every
  row is placed once and inside the page's text, and no line or box reaches outside the
  column. A fault is a reported problem, not a thrown error, so one run lists them all.

**Measured on 2026-12-23, before the tightening**, the book of that day (1,847 sections),
one thread, every section starting a page:

- **6,177 pages** before the diagrams were drawn, which add four. November's Chromium book
  has 3,715, and the difference is the book having
  grown: for the 1,184 running heads the two share, Chromium's has 3,591 pages and the
  typesetter's 3,759, which is 1.05 times as many, and the 541 heads only the new book has
  take 2,418 pages. So the layout is as dense as Chromium's was, and no denser: the
  whitespace the owner wants gone is still there, in `style.mjs`. 765 sections are one page
  long and 424 are two.
- **About 10 s to set and write the book without its pictures**, and 30 to 53 s with the PNGs
  (two runs), nearly all of the difference being the pictures read, split into colour and
  transparency, and deflated on the one thread. The file is 64.8 MB with them, 32.7 MB
  without.

### The tightening so far

Owner, 2026-12-23: sections that do not each start a page, less space round headings, and
slightly smaller margins. Each was measured on the book of that day, with its PNG pictures,
on top of the one before:

| Change | Pages |
|---|---|
| As `print.css` had it | 6,182 |
| A section goes on from the one before it (a space of 2.4 em, and 40 mm of room asked for) | 5,500 |
| A heading's space before 1.6 em to 1 em and after 0.5 em to 0.3 em, of its own size; a title's after 0.8 em (0.7 em on a sub-page) to 0.5 em | 5,289 |
| Margins 22 mm top and bottom and 20 mm at the sides to 18 mm all round; the head and the number 2 mm nearer the edges | 5,076 |
| The room asked for at a section's start, 40 mm to 30 mm | 5,067 |

The sizes of the type, the leading, and the spaces round paragraphs, lists, code, tables and
callouts are as they were. Not done, and the owner's to ask for: a part's and a chapter's
divider still take a page each (97 pages). The text's column is now 174 mm wide, a long line
for 10.5pt type, which the two columns of the long-term plan ([Rules](#rules)) will answer.

**What two columns will ask of the layout**, noted for when the work is taken up: a row's
width is the column's, which `BlockSetter` takes from the page once, so the blocks are set
as now in a narrower column; the paginator fills two columns to a page where it fills one;
and a table, a picture, a diagram or a line of code wider than a column needs a rule of its
own (spanning both, or made smaller), which is the part to decide.

### Not set yet

- **A WebP picture.** The typesetter reads none, reports one and leaves its place empty.
  The book has none now (owner, 2026-12-24): the one it had,
  `Tutorials/WebView2/Images/tbWebView2InAForm.webp`, is an animation of 155 frames, and
  the book's build names an animation as its still, the PNG of the same name beside it
  ([WIP.Build.md](WIP.Build.md#an-animations-still)). So a reader of WebP was not the
  answer: paper shows one frame, and the first is an empty form. **The book of that day
  reports no problem**, and is 30.1 MB with the still, 0.3 MB more.
- **`tabular-nums`** on a callout's label, and Inter's contextual alternates, as before.
- **Footnotes** are set as a numbered list where the page has them, with no rule above.

## Pictures

**The book's pictures are drawn from their SVGs** (owner, 2026-12-23): the typesetter
on the tree `build.bat` makes, whose book names each picture's SVG, draws every one by the
PDF's own operators, with its text as text. A picture that has no SVG is still its PNG.
On the book of that day: 5,073 pages, **47.5 MB against 67.9 MB with the PNGs**, set in 36
to 42 s; the pictures themselves are 11.9 MB, where the book's PNGs were about 32 MB.
**With the pictures' fonts joined** (owner, the same day;
[below](#the-pictures-fonts-are-joined)) **the book is 41.2 MB and the pictures 5.7 MB.**

- `book/typeset/picture.mjs` (`PictureDrawer`) draws a picture as a form of the PDF. The
  comment at its top says how each construct is drawn; [How a picture is drawn](#how-a-picture-is-drawn)
  says why.
- `book/typeset/picture-bake.mjs` works out what a PDF has no operator for: a filter that
  changes colours as a function of a colour, and a blurred shape as a picture of the blur.
- `book/typeset/bitmap.mjs` reads the bitmaps a picture embeds: a PNG of any kind, and a GIF.
  `scripts/lib/png.mjs` reads the 8-bit PNGs the screenshot tools write and refuses the rest
  on purpose; an icon of the IDE may be one bit to a pixel or 16 bits to a channel.
- `book/typeset/woff2.mjs` unpacks a WOFF2 file as the font file it packs, which `font.mjs`
  reads: a picture's SVG embeds a WOFF2 subset of each font its text is drawn in. It puts
  back the three tables WOFF2 packs in a form of its own (glyf, loca, hmtx).
  `python modules/twinDocs/perf/check-woff2.py <dir>` compares what it unpacks with what fontTools unpacks,
  table by table and glyph by glyph: on 2026-12-23, the same for all 812 fonts of the
  pictures. fontTools packs hmtx only when asked, so no picture's font has it packed;
  `modules/twinDocs/test/fixtures/typeset/inter-few.woff2` (`python modules/twinDocs/perf/make-woff2-fixture.py`) is a font
  that has, for the unit test.
- `book/typeset/joined-font.mjs` (`JoinedFonts`) makes one font of the PDF of the subsets
  of a face that the pictures embed ([The pictures' fonts are joined](#the-pictures-fonts-are-joined)).
  The same script writes `inter-more.woff2`, a second cut of the same face that numbers
  its glyphs otherwise, for its test.
- `node modules/twinDocs/perf/inventory-pictures.mjs docs/_site-pdf` says what the pictures ask of something
  that draws them. Its figures of 2026-12-23 are under
  [What an SVG picture holds](#what-an-svg-picture-holds).
- `node modules/twinDocs/perf/pictures-pdf.mjs docs/_site-pdf docs -o <out.pdf> --list <out.json>` draws
  every picture on a page of its own, and `python modules/twinDocs/perf/compare-pictures.py <out.pdf>
  <out.json> <dir>` renders each page and compares it with the picture's PNG
  ([The pictures against their PNGs](#the-pictures-against-their-pngs)). **Run both after
  any change to the three modules**, and after pictures are retaken.

### How a picture is drawn

- **The drawer reads a closed list, and reports the rest.** The SVGs are the ones
  `scripts/svgshot/snapshot-svg.mjs` writes, so what they hold is known. An element, an
  attribute, a style, a transform, a colour or a filter the drawer has no rule for is
  reported once for the picture and left out, as the book's reader refuses a tag. A
  converter change that writes something new shows up as a report here.
- **What a picture does not show is not in the PDF.** A picture holds its whole page and
  shows a part. Every shape, text and nested picture is tried against the picture's view
  and the clips round it before it is written, text above all: a search of the book would
  otherwise find text no page shows.
- **A picture is a form, drawn with y downwards.** The form's matrix turns the picture
  over, and each run of text and each bitmap is turned back. So every coordinate of the
  SVG is written as it is, and nothing converts one but the matrix.
- **A picture nested as SVG is a form kept by its text and its filter.** An icon the IDE
  shows in every picture is in the book once. It is a document of its own: its style rules
  are its own (some are inside a CDATA section), and `currentColor` is black there.
- **Each font a picture embeds is read once, kept by its bytes** (812 for 1,246 uses),
  **and the subsets of one face are one font of the PDF**
  ([below](#the-pictures-fonts-are-joined)).
- **`textLength` is honoured as SVG says**: the difference between it and the width the
  run has in the embedded font is shared among the gaps between the glyphs.
- **A face asked to be bold or italic that is neither is thickened or slanted**, as
  Chromium does it: the converter writes `font-weight: bold` only where Chromium did so
  (`fonts.mjs`'s `css`). Thickened is the glyph's outline drawn as well as filled, a 24th
  of the size wide at 9 px and a 32nd at 36 px, which are Skia's figures; slanted is a
  skew of a quarter.
- **Opacity round one thing drawn in one go is that thing's own opacity.** A group of
  more, a blended group and a masked one are each a form of their own, composed as one:
  two shapes that overlap in a half-transparent group must not show through each other.
- **A filter that changes colours is applied, not drawn.** It is a function of a colour:
  every colour under it goes through the function, and so does every pixel of a bitmap
  under it, which is then another bitmap of the PDF.
- **A blurred shape is a picture of the blur**: how much of each pixel the shape covers,
  blurred, as the opacity of one colour. Two pixels to a unit for a blur under 2, one
  under 8, half above: a blur has nothing finer in it. Only the part the picture shows is
  worked out.
- **A gradient that starts again is a pattern**: one turn of it as a tile, laid along the
  gradient's line. Writing every turn into one function does not work: MuPDF refuses a
  function of that many pieces, and a viewer reads a gradient's colours at a few hundred
  places along it whatever its length, so 300 turns come out as noise. A pattern is placed
  in the coordinates of the form it is in, not of the shape it fills, which is why the
  drawer keeps the matrix to the form (`toForm`) beside the one to the picture (`toRoot`).
- **A gradient with transparent stops is drawn through a mask of greys**, a second
  gradient of the stops' opacities.

**Drawn otherwise than the SVG means, by decision of this work, and not reported** (the
owner's to change):

- **A shadow of text or of a group** (`feGaussianBlur > feOffset > feFlood > feComposite`,
  11 uses in 5 pictures). Nothing here works out the blur of text and pictures. A shadow
  blurred by no more than one unit is the thing itself in the shadow's colour, moved, its
  text with an outline half as strong for the soft edge: that is the IDE's icon glyphs.
  A softer one is left out: the one picture that has such, `Designer_GridOptions`, has a
  white glow on a light ground.
- **An outline drawn with a gradient** is drawn in the mean of the gradient's stops (one
  small mark in `Help_Search`).
- **A text that names no face of its picture but a kind of face** (`monospace`, in the hex
  editor's own icon) is set in the book's face of that kind.
- **A picture of no bytes** (`data:image/png;base64,` and nothing more, in 14 pictures: the
  converter writes it for a canvas it could not read) draws nothing.

### The pictures' fonts are joined

Owner, 2026-12-23: the pictures' fonts "get merged and aren't repeated in the pdf". A
picture embeds a subset of each font its text is drawn in, cut for that picture's
characters, and a subset numbers its glyphs anew. Embedded as they came, Segoe UI was 225
fonts of the book, each with the letters its picture shows and the face's hinting programs.
`joined-font.mjs` makes one font of the subsets of a face; the comment at its top is the
contract.

- **Two subsets are of one face when they have the same name, measures and hinting
  programs** (`fpgm`, `prep`, `cvt`). A glyph's own instructions call those programs, so a
  glyph goes only into a font that has the ones it was cut with. The name alone is not
  enough: the converter cuts the variable Inter at each weight it was drawn at, and every
  cut is called `InterVariable`. The box round a font's glyphs is not a measure: the joined
  font's holds each subset's.
- **A glyph is known by its bytes, its advance and its left side bearing.**
  `subset_font.py` leaves a glyph's bytes as the font has them, so the same glyph is the
  same bytes in every subset. A glyph composed of others names them by number, so its bytes
  are compared once they name the joined font's numbers. The bearing is part of it because
  a viewer places an outline by it (`subset_font.py` says so of codicon).
- **A glyph stands for one text.** Two glyphs of a face that are drawn alike (a Latin and
  a Cyrillic letter of one shape) stay two in the joined font, so each gives back its own
  character. One glyph that a subset draws several characters with stands for the lowest
  of them, as in a font of the book's own, and a no-break space stands for a space,
  whether its subset draws it with the space's glyph or with one of its own.
- **Only what a picture draws is taken**, with the glyphs a drawn glyph is composed of, as
  before: a subset holds the characters of its whole page.
- **A text set in a face of the book's own** (a picture that asks for any monospaced face)
  is drawn in that face as it is, not in a joined font.
- **The joined font keeps the hinting programs.** They are the same bytes in every subset
  of a face, so joining needs nothing left out, and Poppler, which follows them, draws
  every picture as it did.

Measured on 2026-12-23, on the book of that day, `perf/pictures-pdf.mjs`'s file before and
after:

- **812 font programs became 34**: the pictures' 33 faces, and the book's own bold
  Cascadia Mono for one icon's text. They were 5.40 MB deflated and are 0.26 MB.
- **The pictures' file went from 11.95 MB to 5.72 MB and the book from 47.46 MB to 41.22
  MB**: the programs, and the widths, descriptor and text map each font brought.
- **Poppler draws all 352 pictures the same**, pixel for pixel at 96 dots an inch. It
  follows the hinting programs, so this is the check that a glyph still meets the
  programs it was cut with.
- **MuPDF draws 350 the same** at two pixels to a unit. In the other two
  (`IDE/AddIns/Images/DataExplorer.light` and `DataExplorer_Settings.light`) one line of
  text in Tahoma, "of 12 records", differs by at most 4 levels of 255 in some hundreds of
  samples, which is not to be seen. Tahoma has one subset, so its joined font is that
  subset's program with the same glyphs, byte for byte, in another order; a descriptor's
  flags do not change the result. Why MuPDF draws the two otherwise was not found.
- **The pictures against their PNGs are as they were** ([below](#the-pictures-against-their-pngs)):
  351 of 352 within the bar in MuPDF.
- **The text a reader gets back is the same**, but for 1,277 no-break spaces in 38
  pictures, which MuPDF now gives back as spaces. Each is drawn with a glyph its subset
  also draws the space with, and was a no-break space only where its picture showed no
  space in that font. `pdftotext` gives the same text for the whole book before and after.

### The pictures against their PNGs

`python modules/twinDocs/perf/compare-pictures.py` renders each page of `perf/pictures-pdf.mjs`'s file at
its PNG's size and counts the pixels whose lightness is 96 levels or more from the PNG's
at the same place and at the eight places round it, which is how `diffSvg` judges an SVG
against its PNG; the bar there is a quarter of a percent. On 2026-12-23, 352 pictures:

- **MuPDF: 351 within the bar**, 312 of them under a twentieth of a percent. The one over,
  `Documentation/Images/confirm-merge.light`, at 0.34%, is the picture and not the drawing:
  **its SVG has "Staging3" in the commit message's field where its PNG has "Document BETA
  1045: tbIDE additions, ..."**. The website shows the SVG.
- **Poppler** (`--poppler`): 25 over the bar, the worst at 2.5%. The two looked at are
  Poppler's own drawing: it follows the fonts' hinting programs, which moves a stroke of
  the bold text by a pixel, and it enlarges a small bitmap otherwise. Nothing is missing
  or misplaced in them.
- **Firefox**: two pictures with much in them (a gradient laid as a pattern, a shadow,
  icons under filters) were looked at in its viewer and are drawn as meant.
- **PDFium** (`--pdfium`, 2026-12-24, PDFium 151 through pypdfium2): 348 within the bar.
  The four over are `confirm-merge.light`, as in MuPDF, and three that are PDFium's own
  drawing, with nothing missing or misplaced: `IDE/Code/Images/SignatureHelp.light` (0.36%)
  and `IDE/Troubleshooting/Images/Native_Exception.light` (0.31%), where long lines of
  text in Consolas stand a pixel or two to the left by their ends, and
  `Reference/Images/Toolbox/QRCode.light` (0.43%), a picture of 48 pixels whose bitmap
  differs in ten pixels of its last row.
- Acrobat was not tried.

**Text a PDF cannot hold as the picture means** is reported of each picture that has it,
unless the design accepts it of that picture: `acceptedPictures` in `style.mjs` names a
picture by the address the book gives it, with `colours` or `variable`.

- **Text in Segoe UI Emoji, whose glyphs have colours**: a PDF's font holds outlines of
  one colour, so the emoji is drawn as its outline in the colour of the text round it. A
  yellow waving hand in a line of blue code is a blue hand drawn in lines. Twelve pictures
  of the book have one: the waving hand, U+1F44B, of the sample text "Grüße 👋 こんにちは"
  in `Features/Images/IDE-FeatureMap.light`, `IDE/Code/Images/Hints.light` and
  `Object_Browser.light`, and in `IDE/Debugging/Images/` `Breakpoint_Glyphs.light`,
  `Console_Menu.light`, `Console_Run.light`, `Paused_Line.light`, `Paused_Panels.light`,
  `Variables_Edit.light` and `Variables_Tooltip.light`; and a grinning face, U+1F601, in
  `IDE/Menu/Images/Menu_Window_KeyboardShortcuts_ManageKeyboardShortcuts.light` and
  `..._ManageKeyboardShortcuts_1.light`.
- **Text in Segoe UI Variable**, cut with its variation tables, which a PDF draws as the
  font is by default: `Miscellaneous/Images/94490c87-fafe-4d5b-ae39-d3cedba1c21d`.

**The owner accepted every one of them as drawn on 2026-12-23**, and `acceptedPictures`
names them all, so the book reports none. They were accepted in two goes: first
`IDE-FeatureMap.light`, `..._ManageKeyboardShortcuts.light` and `94490c87-...`, the three
the book reported then; and then the other ten, which a fault of the drawer had hidden. A
font is read once however many pictures embed the same subset, and what a PDF cannot hold
of it was said only where it was read, so of the first picture alone. It is said of each
picture now. **A picture taken later with an emoji in it is reported until it is named
there too**, which is the owner's to say each time.

### What an SVG picture holds

`node modules/twinDocs/perf/inventory-pictures.mjs docs/_site-pdf`, on 2026-12-23: 352 pictures (the other
SVG files of the tree are diagrams, which the book has inline), and 76 distinct pictures
nested in them as SVG of their own.

- **A picture holds the whole page it was taken from**, and its `viewBox` shows a part: a
  picture of one 16-pixel button has every layer of the IDE's window in it. So whatever
  draws it must leave out what the `viewBox` and the clips do not show, text above all,
  which would otherwise be in the PDF for a search to find.
- **Fonts**: 1,246 embedded, 812 of them distinct, 6.5 MB packed and 14.0 MB unpacked. All
  have TrueType outlines, and `font.mjs` reads every one. Most are Segoe UI in its weights,
  Consolas and the IDE's icon font (codicon). One keeps its variation tables (Segoe UI
  Variable), three have colour glyphs (Segoe UI Emoji), one has bitmaps. The layout features
  are `kern` and, off by default, fractions; Inter has `calt`.
- **Text** is a `text` element with a class and one run of characters, no `tspan`. Most
  have `textLength` with `lengthAdjust="spacing"`: the width the IDE gave the run, which
  the spaces between the glyphs are to make up. A class names up to three faces, and one
  class in four names a face the file does not hold (no character needed it). A class may
  ask for `font-weight: bold` or an italic style of a face that is neither: the converter
  writes that where Chromium thickened or slanted the face itself (`fonts.mjs`'s `css`).
  The annotation layer's text is anchored (`text-anchor`, `dominant-baseline="central"`).
- **Shapes**: `rect` (some rounded), `path`, `polygon`, `circle`, `ellipse`, `line`,
  `polyline`; colours as `rgb()`, `rgba()`, hexadecimal, a few names, `currentColor`.
  Transforms are `translate`, `scale`, `matrix` and, three times, `rotate`.
- **Clips**: 13,000 uses, of rectangles, paths and polygons, some with a `clip-rule`.
- **`use`**: of an `image` (6,018), of a filtered group that holds a `use` (2,651), of a
  `rect`, a `path` and a `symbol`. An image is one unit square, placed by the `use`'s
  transform; its data is PNG (1,718 in all the files), SVG (1,135), one JPEG and one GIF.
- **Group opacity** on 1,867 groups; `mix-blend-mode: hard-light` with `isolation` on 176;
  13 masks, all of the alpha kind, each holding a `use`.
- **Gradients**: linear, 37 of them repeating, and five radial with a focus; in the nested
  pictures also with `gradientTransform`, with one gradient taking its stops from another,
  and in the units of the shape's box.
- **Filters that change colours** are round a group that holds a `use` of a PNG (1,010
  uses) or of an SVG (815): chains of one to three of `feComponentTransfer` (linear and
  table functions of red, green and blue) and `feColorMatrix` (a matrix).
- **Blurs**: `feGaussianBlur` alone on a `rect` or a `path` with a plain fill and no
  outline (403 uses; a shadow), of 0.5 to 35 pixels; and a shadow's chain of four steps
  round a group, 11 times.
- **Nested pictures** style themselves with a `style` element of class rules, `style`
  attributes and inherited attributes (`fill` on the root, `color` with `currentColor`).

### The rest, from the asset inventory

`node modules/twinDocs/perf/inventory-assets.mjs docs/_site-pdf`, on 2026-12-23:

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

The layout is set aside (owner, 2026-12-23); the named destinations and the SVG pictures
were asked for the same day and are done, and the typesetter makes the book since
2026-12-24. What is open:

0. The tags, the XMP metadata and the PDF/UA identifier are done ([The tags](#the-tags)).
   **PAC's check** (the owner, 2026-12-24, on the book before the metadata; "I'd say we're
   doing pretty good"):
   - PDF/UA: *lack of metadata*, which the XMP packet answers; and *four characters not
     expressible as Unicode*, **accepted** (owner: "Those 4 'unmapped' glyphs are those we
     use to show invalid Unicode - in precisely 4 locations"): U+2714 and U+22EE, twice
     each, on Authoring Pages, which `missing` in `style.mjs` names and which are drawn as
     the `.notdef` glyph, whose map to Unicode is empty. An `ActualText` span would give a
     reader the character without changing what is drawn; not done, and offered.
   - WCAG: *low contrast* in the text of some screenshots, which is the IDE's own look and
     is left as it is; and *30 pieces of tagged text that are only white space*, fixed
     (above).
   - **Noise, by the owner's word**: text that looks like a web address and is no link. Not
     every address in the book is to be a link, and every one that is to be is one.
   Not tried: Acrobat's accessibility check, veraPDF. The screenshots' icon font (codicon)
   draws 2,126 glyphs whose map to Unicode is in the private use area; PAC said nothing of
   them.

0a. **The build's Gantt chart in the book** (owner, 2026-12-24: "the book includes an empty
   'build info' page. We should probably include the Gantt just for completeness' sake, since
   it's referred to elsewhere in the text"; then "The book still doesn't have a gantt chart
   at the end"). **Done.** The chart exists only once every task has ended, so
   `injectGanttChart` (`builder/tbdocs.mjs`) puts it into the trees after the build; it now
   also replaces the placeholder in `_site-pdf/book.html` (`injectBookGantt`), which was an
   SVG one unit high that the layout drew as nothing.
   - **The book's chart is a form written for paper** (`renderGantt(grouped, { paper: true })`,
     `builder/gantt.mjs`), not the website's: `svg.mjs` reads paths, text and colours on each
     element, and the website's chart is `rect`, `line`, classes, a `<style>` element for
     the two themes, `opacity`, and band names turned on their side. On paper a bar is a
     path with rounded corners, a grid line a path, every colour the light palette's, a faded
     bar its colour over white, and a band's name is set across a margin of 60 units where
     the website's is 24. So `svg.mjs` is unchanged, and nothing new is drawn by it. The
     website's chart is the same bytes as before (checked against the committed renderer
     with made-up timings). `modules/twinDocs/test/typeset.test.mjs` reads a paper chart with `readDrawing`
     and wants no report.
   - **It fits the column**: 900 units wide, drawn at about 0.55, so its labels are about
     6pt. One page, Build Info, at the book's end. A page of its own, turned, was not done.
   - `compare_trees.mjs` hides the chart in `book.html` as it does in `BuildInfo.html`.
   - The chart is the build's whose `book.html` it is, as on the website. Since the build
     sets the book, it is the build up to the chart's volume ([In the build](#in-the-build)).

1. Two columns, the long-term plan, and whatever else the owner asks to tighten in `style.mjs`.
2. Nothing more of the WebP picture: the book shows its still
   ([Not set yet](#not-set-yet)).
3. Nothing more of the pictures' fonts: they are joined, and are 0.26 MB of the book.
   Leaving out their hinting programs would save little now, and would change how Poppler
   draws the text.
4. A look at the pictures in Acrobat, and at the file with its object streams; a capture
   of a PDF in Acrobat on a private desktop, which the owner allows. PDFium has seen both
   ([The pictures against their PNGs](#the-pictures-against-their-pngs)).
5. Page labels in the writer. The object streams are done ([The PDF writer](#the-pdf-writer)).
6. Done on 2026-12-24: the tagged PDF.

**Where the book's length is**, measured on 2026-12-23 for when the layout is taken up
again. The pages are full: 4,545 of 5,073 were filled to nine tenths or more, and all
the blank space at the feet of pages came to 308 pages, the dividers' included. Set in
one column of 84 mm, which is one of two with 6 mm between, the book was 7,924 pages,
so two columns are about 4,000 pages at the same sizes, and about 3,800 with the leading
at 1.35. Of the height of the pages' blocks, each set by itself: paragraphs 32%, headings
16% (17,095 of them, 448 pages of their rows and up to 320 of the space round them),
code 14%, tables 14%, lists 9%, definition lists 7%, callouts 4%, pictures 3%. At 84 mm a
line of code holds about 42 characters, so most blocks of code would have lines that go
on.

**The dividers**, measured on 2026-12-24 on the book of 4,957 pages. The blank space at
the feet of pages is 314 pages: 180 spread over the ordinary pages, and the rest round the
dividers. A chapter's divider is a page with its title and, on 43 of the 88, a subtitle;
65 pages' worth of those 88 is blank, and the pages before them have 39 pages of blank
between them, so **the chapters' dividers cost about 127 pages**. 74 of the 88 are
followed by a page whose first heading is the divider's title, word for word, six more
by one that differs in case or wording, and eight by a page that begins with a
paragraph. The nine parts' dividers cost about 14 pages the same way.

**Where the time goes**, the same day, one run of 35 s under the profiler: the blur of
the pictures' shadows 5.4 s (`blur` in `picture-bake.mjs`, a plain convolution), deflate
3.7 s, the garbage collector 3.5 s, numbers written as text 1.6 s, and the PNGs read
about 3 s; the text's shaping and line breaking are under 4 s together.

**The page contents would be about 7% smaller** (1.3 MB of the book) with each piece of
text placed by a move from the one before (`Td`) where it is now placed by a whole matrix
(`Tm`), and numbers of two decimals: every tenth page's content rewritten so and
deflated, the same day. Not done.
