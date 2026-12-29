---
title: Page Features
parent: Documentation Development
nav_order: 4
permalink: /Documentation/Development/Page-Features
---

# Page Features
{: .no_toc }

Describes what `tbdocs` offers to the author of a page, beyond plain markdown: the files that may sit beside the pages, index entries for the search, counts the build fills in, page shortcuts, diagrams and pictures. [Running a Build](Running-Builds) describes what a build does with the pages.

`docs/` stands for the site's source folder on this page, and `_config.yml` is the configuration file in it. Paths that start with `builder/`, `lib/`, `book/`, `perf/`, `scripts/` or `test/` are in the build engine's folder, [twinDocs](https://github.com/twinbasic/documentation/tree/main/modules/twinDocs), which a site's repository holds as `modules/twinDocs/`.

* TOC goes here
{:toc}

## What may live in docs/

Anything under `docs/` that is not a page is copied into the published site
unchanged, at a URL matching its path. That is how images, fonts and stylesheets
get published. The build refuses anything that is not a publishable type (a
`.bak` beside a page, a scratch `.md`, a `Thumbs.db`), names the file, and stops
before writing:

```
1 file would be published from docs but is not a publishable type:
  Guide/NOTES.md
      from docs\Guide\NOTES.md
      markdown with no frontmatter block -- it would be served as raw
      markdown (the opening `---` must be the first line)
```

The types a source file may use: `.html`, `.png`, `.jpg`, `.jpeg`, `.gif`,
`.webp`, `.svg`, `.woff2`, `.css`, `.js`, `.txt`, and `CNAME` at the site root.
An animation is an animated `.webp`, a fraction of the size of the same `.gif`. Pages
(`.md` with frontmatter) are rendered rather than copied.

**A file you do not want published does not belong under `docs/`,** unless a
pattern in `_config.yml`'s `exclude:` covers it. A site excludes at least its
underscore-prefixed files and folders at the root of `docs/`: `_config.yml` and
`_book.yml`, and the build's output trees (`_site/`, `_site-offline/`, `_serve/` and
their variants). If its pages use diagrams, it excludes their `.dot` sources too. Keep
scratch notes, editor backups and working documents outside the tree.

The root-level underscore rule is two patterns --- `_*` for the root's own
files, `_*/**` for the contents of its folders. `*` does not cross a directory
separator, so `_*/**` reaches into a folder only when the underscore sits at the
top level. An underscore-prefixed page or folder deeper in the tree is untouched. Do
not widen the rule to `**/_*/**`: every page under any underscore-named folder then
disappears without a message.

**A `.md` the build reports as unpublishable has no frontmatter block.** Either
it has none --- a scratch note, a README --- or something precedes the opening
`---`, which must be the first line. A blank line before it is enough. Without
the refusal, the file would be served as raw markdown, frontmatter keys and all.

Two neighbouring faults are *not* this:

- **A UTF-8 BOM is handled.** Windows editors add one without asking. The build
  strips it before parsing, so a BOM'd page renders normally.
- **Malformed YAML inside the block reports itself.** The build aborts with
  `Failed to parse frontmatter in <file>` and the parser's own line and column.

**If a file belongs on the published site,** there are two ways to allow it, and
the wrong one quietly undoes the allowlist. Decide whether you are adding a
*type* or a *file*.

A **type** is an extension the site will go on using --- a new image format, a new
font format --- so the next file of that kind publishes without further thought.
Add the extension to `SOURCE_EXTENSIONS` in
[`builder/publish-policy.mjs`](https://github.com/twinbasic/documentation/blob/main/modules/twinDocs/builder/publish-policy.mjs)
in the same commit as the file.

A **file** is one particular download or sample whose extension you would not
want allowed everywhere --- a `.py` script, a `.json` data file, a `.zip`.
Declare it in `_config.yml`'s `bundle_extra`, which gives a source and a
published path and exempts that exact path rather than the extension:

```yaml
bundle_extra:
  - src: ../scripts/report.py
    dest: Guide/downloads/report.py
```

`src` is resolved against `docs/`, so it may point outside the tree, to where the
file is maintained, with no second copy under `docs/`. `dest` is the path in the
built site, and the page links to it. A `src` that does not exist aborts the build.

**Prefer `bundle_extra` unless you are adding a type.** Widening
`SOURCE_EXTENSIONS` to `.json` for one download makes every stray `.json` under
`docs/` publishable again --- a `docs/secrets.json` would reach a public URL.
`scripts/check_publish_policy.mjs` asserts that a `bundle_extra` exemption stays
pinned to its declared path and never leaks to the extension.

How the refusal is enforced is in
[What the build refuses to publish](Running-Builds#what-the-build-refuses-to-publish).

## Index entries for the site search

The search finds a page by the words in it. That fails for a term the right page never uses: a reader searching for *dark mode* should find the page on themes, whose text never says those words. An index entry names such a term, as a book's index does, and a search for the whole term then finds that page first.

A page takes entries in its frontmatter, as one term or a list:

```yaml
---
title: Themes
permalink: /Guide/Themes
index: dark mode
---
```

A section takes them on its heading, with terms separated by `;`, on the line directly below it, where a pinned id (`{: #id }`) goes too:

    ## Colours
    {: index="contrast; palette" }

**`index`** is the main entry: the page a reader searching for the term wants first. **`index_also`** is a strong second answer that ranks right behind it. A term has one main entry across the site; the build stops, naming every page that claims it, if two do. Any number of pages may take it as `index_also`.

A term matches a search that names all of it, alone or among other words: *dark mode* and *dark mode in print* find the entry, *dark* on its own does not. Capitals, hyphens and word endings do not matter. The entries never appear on the page. The build fails on `index` written on anything but a heading.

**A term may hold optional and alternative words in square brackets**, so that the spellings a reader types need not be written out one by one. `hide [a] panel` stands for `hide panel` and `hide a panel`, and `hide [a|the] panel` for `hide panel`, `hide a panel` and `hide the panel`. A group is whole words between spaces, never part of a word (`customi[s|z]e` is refused), a term has at most two groups, and every alternative must have a word in it. The build writes out the terms before it uses them, so each spelling is still its own term, and the rule of one main entry per term applies to each of them. In front matter, quote a term that starts with a bracket (`index: "[the] debugger"`), since YAML reads an unquoted one as a list.

**A bold label can find itself.** `search.term_entries` in `_config.yml` lists permalink prefixes. A page under one of them gets a search entry for each definition term, each list item that starts with bold, and each table row whose first cell starts with bold and has two or more words or is all capitals, and a result links to that item on the page. Any other bold name of two to four words on such a page can be searched for as a whole. So a label written as the others are needs no index entry. An index entry there is for the reader's own words, and a label that is a main index entry gets no entry of its own, since the index entry says where it goes.

Mark a term only where the page's own words cannot find it, and name the page a reader wants for that term. Before adding one, search for the term on a built site and see where it leads.

## Counts the build fills in
{: #counts }

A count written by hand goes stale without any gate noticing. Write the numbers
the build already knows as names:

    The site has {{tbdocs:pages}} pages.

renders with the current figure. The names are derived on every build, and every
site has these:

| name | is |
|---|---|
| `pages` | every page the build found |
| `staticFiles` | everything else under `docs/`, copied verbatim |
| `redirectStubs` | whole-page stubs emitted for `redirect_from:` entries |

A site's plug-in adds names of its own; see
[Adding a build-time count](Extending#adding-a-build-time-count).

**A name is always derived from the build.** A number that cannot be derived
does not get a name; an assertion that needs a person to check it belongs in
prose.

Two consequences:

- **A misspelled name fails the build**, before any page renders, naming the
  file, the line and the nearest match.
- **Code needs no escaping.** A placeholder inside backticks or a fence is left
  alone. To *show* the syntax, put it in backticks. A placeholder inside a raw
  HTML block fails the build.

`{{tbdocs:size:<site path>}}` gives text rather than a number: the size of a file the
online tree publishes, such as `43 KB` or `1.2 MB`. It works in a raw HTML block and on a
table line as well. The path is relative to the site root, and may name a static file
under `docs/`, a `bundle_extra` file or a file a plug-in packs. The build fails, naming
the file and the line, on any other path, and on one whose size cannot be known before
the pages render, such as a stylesheet or an SVG.

A substitution always yields digits. A number that a sentence spells as a word, because
it counts something in the text beside it, stays a word.

## Page shortcuts

A page that many pages link to can be given a short name, its **shortcut**, with `shortcut: <Name>` in its frontmatter. `markdown.shortcut_scheme` in `_config.yml` names the scheme of a link to one; a site without that key has no shortcuts. With the scheme `tb`, any page links to the page as `[text](tb:<Name>)`, or to an anchor in it as `[text](tb:<Name>#anchor)`, from any folder and with no `../`. The build writes the page's real URL in its place, so the link keeps working when the page's file moves.

A shortcut is a single word of letters, digits, `_` and `-`, starting with a letter, and no two pages may share one. The build fails on a shortcut link whose name no page has, and the link check reports an anchor the page does not have. A shortcut link inside code is left as written. A plain markdown preview, such as GitHub's, shows a shortcut link as broken; the built site does not.

## Diagrams

A diagram is a Graphviz `.dot` file. Put it in `docs/assets/images/dot/` if more than one page uses it, or in the `Images/` folder beside the page if only one does. The build renders an `.svg` next to it, inlines that into the page, and gives it the zoom and export controls. Commit both files.

```
docs/Guide/Images/Upload.dot     <-- you write this
docs/Guide/Images/Upload.svg     <-- the build writes this
```

**Reference the `.svg`, never the `.dot`**, and use the markdown image form rather
than a raw `<img>` tag, as under [Images](#images) below:

```markdown
![A browser sends a file to the server, which stores it and returns its
address.](Images/Upload.svg)
```

Name the font in the diagram's `node` block, and let the build measure it:

```
node [
    shape=box
    style="rounded,filled"
    fontname="Inter,system-ui,-apple-system,Segoe UI,sans-serif"
    fontsize=12
    margin="0.12,0.06"
]
```

Nothing special is needed for Inter: `builder/dot-metrics.mjs` installs its real widths into Graphviz before layout, and `check.bat` asserts that nothing overflowed.

**Do not hand-edit the `.svg`.** It is a build artifact, and the next build overwrites your edit.

Leave node text alone: it is dark against each node's light fill in both themes. Only the cluster and edge labels follow the page's text colour, because they sit on the page background. A diagram needs alt text like any other image. The whole diagram gets one accessible name, so describe what it shows, not what shapes it contains, and never `![Diagram]`.

A box can link somewhere: give its node, or its cluster, a `URL`, relative to the page that shows the diagram (`URL="Setup#first-run"`). Give the box a `tooltip` as well: a pointer shows it on hover, and without one Graphviz shows the label, `<BR/>` and all. The diagram is then a group of links rather than one image, and the build moves each cluster's label just before the first box inside it, so the Tab key takes each label and then its boxes. Declare the nodes in reading order and set `outputorder=nodesfirst` on the graph, so the boxes come in that order too. The link check reports a link that leads nowhere.

## Images

Reference an image by a path relative to the page:

```markdown
![The settings window, with an arrow pointing at the Save button](Images/Settings.png)
```

**The text in the square brackets is the image's alt text, and every image needs one.** Write what a reader who cannot see the picture would otherwise miss. No gate checks what it says: the accessibility scan's `image-alt` rule asks only whether an accessible name *exists*, so `![image](…)` passes it.

Use the markdown form. A raw `<img>` tag with a page-relative `src` is **not** rewritten when the PDF book is assembled. The book flattens every page into one document, so a path like `Images/x.png` resolves against the book root and the render aborts with `pdf: missing image`. The markdown form is rewritten to a section-qualified path and works in all three outputs.

**A finished page never *renders* an image from a remote URL.** Pasting a screenshot into a GitHub issue or pull request produces a `https://github.com/user-attachments/assets/...` link, and pasting that into a page is fine. The next local build downloads the file to `assets/attachments/gh-<uuid>.<ext>` and substitutes that path while rendering, so the published HTML, the offline mirror and the PDF all point at the local copy. Your markdown keeps the remote URL, so commit the downloaded file with your edit: it is the only copy the site has. Any *other* remote host has no such handling --- download the image, commit it beside the page, and reference that path.

A remote image does harm in three ways, in increasing order of severity:

- **Every page view pays a network round trip.** A GitHub attachment URL answers with a redirect to S3, so a single image costs two requests --- up to about a second on a cold connection.
- **The offline mirror stops being self-contained.** `_site-offline/` is meant to be browsable from a `file://` URL with no network. A remote image renders as a broken placeholder there.
- **The PDF book cannot show it.** The book's typesetter reads each picture from the built tree and fetches nothing from the network.

The [link check](Tools-Site-Checks#check-links) enforces this. A remote `<img>` --- `http://`, `https://`, or protocol-relative `//host/...` --- is reported as `remote-asset:` and fails the run.

### A figure's buttons

An image that stands alone in its paragraph is shown as a *figure*: the image with a bar of buttons to download it, copy it and zoom it. That holds for a diagram, a picture in both themes and any other PNG, JPEG, GIF or WebP. An image inside a sentence, or inside a link, is a plain image with no bar, so put an image you want to be zoomable on a line of its own.

Give a picture its `{:width="..." height="..."}`. A figure at least as tall as the bar stood on end gets the bar beside it, in the margin of a wide window and in view while the figure scrolls past. A shorter figure gets the bar above it or at its top right. A picture with no stated size is treated as short, however tall it is.

A picture of something the page mentions only in passing can be shown smaller: put `secondary` in its attribute block, `{:width="1016" height="723" secondary}`. The page keeps the picture's own size, and the build shows it at three quarters of the size it would otherwise have in the column. **Zoom** shows it as large as it would show it without the word. The build takes the word out of the page.

### A picture in both themes

A screenshot of a program often shows one theme, and the site has two. To give a picture a version for the light theme, save it beside the first one under the same name with `.light` before the extension:

```text
docs/Guide/Images/Settings.png         <-- the dark picture: the page names this one
docs/Guide/Images/Settings.light.png   <-- the light picture: the page never names it
```

The page keeps naming `Settings.png` with its `{:width height}`. The build finds the light picture by its name and puts both into the page: a reader sees the light one in the light theme and the dark one in the dark theme, whether the theme was chosen with the toggle or follows the operating system, and the browser downloads only the one it shows. The PDF book has the light picture only.

Three rules:

- **Never name the `.light.png` in a page**, in an image, a link or raw HTML. The build stops and names the page, because that picture would then show in both themes.
- **Take the two pictures at the same scale.** The width and height in the page are for the dark picture, and the build shows the light one at the same scale: a light picture 8 pixels narrower is shown 4 pixels narrower when the page halves the dark one. The two need not be exactly the same size.
- **A `.light.png` needs its dark picture beside it.** One without stops the build.

The alt text and the prose around a picture serve both themes, so describe it in words true in both: "The Run button", not "the white Run button".

### A picture as SVG

A picture can also be kept as SVG, beside its PNG under the same name:

```text
docs/Guide/Images/Settings.png         <-- the page names this one
docs/Guide/Images/Settings.svg         <-- shown in its place
docs/Guide/Images/Settings.light.png
docs/Guide/Images/Settings.light.svg   <-- shown in the light theme
```

An SVG whose text is real text stays sharp at any zoom, and in the PDF book its text can be selected and searched. The page still names `Settings.png`, and the build shows the SVG in its place in each theme. The PDF book draws only the elements and attributes its typesetter knows, and reports the others ([Pictures](PDF-Generation#pictures)).

- **Name the PNG, never the SVG.** The PNG stays in the repository, and an output that shows PNGs uses it. `picture_svg` in `_config.yml` decides which outputs show the SVGs: `online`, `offline` and `book` are each `true` unless set to `false`.
- **To keep one picture's PNG everywhere**, put `png` in its attribute block: `![The settings window](Images/Settings.png){:width="190" height="337" png}`. The build takes the word out of the page.

### An animation

An animation is an animated `.webp`. Paper shows one picture of it, so save that picture beside the animation, as a PNG of the same name:

```text
docs/Guide/Images/Upload.webp   <-- the animation: the page names this one
docs/Guide/Images/Upload.png    <-- its still: the PDF book shows this one
```

The page keeps naming the animation, and the website shows it. The PDF book shows the still in its place, at the size the page gives the animation.

- **Choose the frame that shows the most.** An animation often begins with nothing done yet. Any image program that opens the animation can save one of its frames.
- **Make the still the animation's size**, so that the page's `{:width height}` is right for both.
- **Write the alt text for both.** It describes the animation on the website and the still in the book: say what the animation shows, not that something moves.

### Videos

Link the video and mark it `.video`:

```markdown
[A tour of the program](https://www.youtube.com/watch?v=<video-id>){: .video }
```

The build renders that as a poster frame with a play button, linking out to the video page. The link text becomes the image's accessible name, so write the real title.

The poster frame is downloaded once to `assets/thumbnails/yt-<video-id>.jpg` and committed; the build never re-fetches it. Do **not** hotlink `img.youtube.com`: the link check fails the run, as it does for any remote `<img>`.

The pages do not embed YouTube players. An `<iframe>` embed contacts Google and sets third-party cookies as soon as the page is viewed. A local thumbnail contacts nobody until the reader clicks.

### Committing downloaded assets

A pasted GitHub attachment and a video's poster frame are downloaded into the source tree on a **local** build, and the result must be committed. CI never downloads anything: if an asset is referenced but not committed, the CI build fails.

When you add a video or paste a screenshot, build locally once, then commit the new file under `docs/assets/thumbnails/` or `docs/assets/attachments/` with your page edit. `git status` after a build shows what to add.

## See Also

- [Running a Build](Running-Builds) -- what stops a build, what it refuses, and the files it writes beside the pages.
- [Extending the Builder](Extending) -- how to add a feature of your own.
- [Book Configuration](Book-Configuration) -- page breaks and text for the PDF book alone.
