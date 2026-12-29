---
title: Documentation Development
nav_order: 14
has_children: true
has_toc: false
permalink: /Documentation/Development/
---

# Documentation Development
{: .no_toc }

This section covers the twinBASIC documentation's own tooling: the URL contract the compiler and IDE rely on, how to author a page in the house style, the build / preview / deploy workflow, every script and batch file in the repository, and the internals of the `tbdocs` static site generator.

## Toolchain overview

Two commands build and verify a content change:

- `build.bat` produces three output trees from the markdown source, sets the PDF book from the third, and link-checks the trees in the same pass.
- `check.bat` runs the further gates that read those trees, from the freshness check to the accessibility scan.

A third wrapper, `test.bat`, tests the toolchain rather than the site; run it when a change reaches outside `docs/`. [Tools and Scripts](Development/Tools) names the gates each wrapper runs, in order.

`examples.bat` sits outside this workflow and outside CI. It compiles the twinBASIC code samples in the pages, which needs a twinBASIC install and Windows --- see [Checking that a sample compiles](Authoring#checking-that-a-sample-compiles).

![A flow chart running top to bottom from the docs/ source tree. One branch goes through serve.bat to the _serve/ tree and a local browser; the other goes through build.bat to three output trees: _site/ for the online HTML, _site-offline/ for the file:// mirror, and _site-pdf/ for the book source. check.bat reads the built trees, and build.bat's typeset tasks turn the book source into the finished PDFs, one per volume, beside it. Each box but the browser links to the entry for its tool or to the section that explains it.](/assets/images/dot/toolchain-overview.svg)

Run `build.bat` before `check.bat`: `check.bat` audits `_site-offline/` and refuses a tree older than its sources. A clean `build.bat && check.bat` is the bar for "ready to commit".

## Build pipeline

A `build.bat` run executes `tbdocs` against a shared task graph. Workers and the main thread pull ready tasks from a SharedArrayBuffer-based scheduler; there is no central dispatcher and no fixed phase sequence. The graph is organised into five sections (**Seeds**, **Spine**, **Render**, **Write**, **Check**) that also label the timeline on the [Build Info](Development/BuildInfo) page. The [tbdocs Builder](Development/Builder) page documents the full graph, the scheduler and each task's interface contract.

## Sub-pages

- [Permanent Links](Development/Permanent-Links) --- the stable `/tB/` URL contract under which the IDE help system and external references resolve.
- [Authoring Pages](Development/Authoring) --- how to write or edit a page so it matches the rest of the site: frontmatter and permalinks, heading levels, formatting, plain-English prose, attribution, and cross-section links.
- [Building and Deployment](Development/Building) --- the day-to-day workflow for editing content: requirements, building, serving locally, link checking, Graphviz diagrams, screenshots, and the GitHub Pages deployment.
- [Page Features](Development/Page-Features) --- what `tbdocs` offers beyond plain markdown: files beside the pages, index entries, counts the build fills in, page shortcuts, diagrams and pictures.
- [Running a Build](Development/Running-Builds) --- how to read a build that stops, what the build refuses to publish, the page-count drift guard, and the markdown copies for agents.
- [Updating a Contributed Package](Development/Contributed-Packages) --- the steps that bring a contributed package's section up to a new version of the package: its snapshot, pages, samples and test cases, and the runs that check them.
- [Tools and Scripts](Development/Tools) --- reference for every script, batch file, and CLI flag exposed by the documentation toolchain, on a landing page for the batch wrappers and pages of tools grouped by what they work on (intended audience: doc contributors).
- [tbdocs Builder](Development/Builder) --- detailed technical documentation for the `tbdocs` static site generator that lives under [`builder/`](https://github.com/twinbasic/documentation/tree/main/modules/twinDocs/builder). Read this when modifying the build pipeline itself. Sub-pages:
    - [Pipeline Stages](Development/Pipeline-Stages) --- complete interface reference: per-task signatures and per-module export tables, plus the scheduler-level concepts (flag bits, task lifecycle, SAB layout).
    - [Book Configuration](Development/Book-Configuration) --- `_book.yml` key reference for the PDF chapter manifest.
    - [Extending the Builder](Development/Extending) --- tutorial for adding a new pipeline task, markdown-it plugin, render-worker sub-stage, or verification gate.
- [Wisdom](Development/Wisdom) --- the Discord knowledge harvester: a three-phase tool (export, process, extract) that mines the twinBASIC Discord for actionable technical knowledge and drafts documentation additions for human review.
- [PDF Generation](Development/PDF-Generation) --- internals of the book's typesetter, `book/typeset/`, which the build runs: its reader of `book.html`, its design table, its layout, its fonts and pictures, and its PDF writer.
