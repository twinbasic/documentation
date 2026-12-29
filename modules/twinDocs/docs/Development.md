---
title: Documentation Development
nav_order: 2
has_children: true
has_toc: false
permalink: /Documentation/Development/
---

# Documentation Development

How to write pages for a site that twinDocs builds, how to run and check a build, and how the engine works.

- [Page Features](Page-Features) --- what the builder offers a page beyond plain markdown: diagrams, pictures in two themes, index entries, counts and page shortcuts.
- [Running a Build](Running-Builds) --- how to read a build that stops, what the build refuses to publish, the check on the number of pages, and the markdown copies.
- [Tools and Scripts](Tools) --- the wrappers, the gates they run, and the pages that describe each tool.
- [tbdocs Builder](Builder) --- the static site generator:
    - [Pipeline Stages](Pipeline-Stages) --- each task of the build, and the functions it calls.
    - [Book Configuration](Book-Configuration) --- the keys of `_book.yml`, which chooses the book's chapters.
    - [Extending the Builder](Extending) --- how to write a plug-in, a theme, a build task or a gate.
- [PDF Generation](PDF-Generation) --- the typesetter that makes the PDF book.
- [Build Info](BuildInfo) --- the timeline of the build that made this site.
