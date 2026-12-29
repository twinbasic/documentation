---
title: Tools and Scripts
parent: Documentation Development
nav_order: 6
has_children: true
has_toc: false
permalink: /Documentation/Development/Tools
---

# Tools and Scripts

Each command is run from the root of the repository. The lists are those of `twindocs.site.mjs`, and `check_gate_lists.mjs` fails when this page and that file disagree. The tools have pages of their own:

- [Build and Generation Tools](Tools-Build) --- the build itself, the build comparison, and the generators of committed files.
- [Site Checks](Tools-Site-Checks) --- the link, freshness, diagram and accessibility checks over a built site.
- [Toolchain Tests](Tools-Toolchain-Tests) --- the gates that test the engine rather than the pages.

## Command-line conventions

Every Node tool answers `--help` or `-h` by printing its usage to standard output and exiting 0, without doing any work.

Every Node tool refuses an unusable command line the same way: it reports the problem on standard error and exits **2**, before doing any work. A crash also exits 2. The refused cases are:

- an unknown flag, a flag without its value or with an empty one, and an unexpected argument;
- a number that is not a number, is out of range, or is a fraction where a whole number is needed;
- a regular expression that does not compile;
- a URL that is not an absolute `http` or `https` one;
- a date that is not ISO 8601;
- a value outside a fixed set;
- options that exclude each other.

A tool that reads its command line through `lib/cli.mjs` and takes search terms, file names or folder names accepts one that starts with a dash after `--`.

## The wrappers

### build.bat

    build.bat

Builds the site in `docs/`, checks its links, and compares the files written with the build's own list of them.

### check.bat

    check.bat

The gates that read the built site; run `build.bat` first. Four steps:

1. [`scripts/check_tree_fresh.mjs`](Tools-Site-Checks#check-tree-fresh) --- refuses a tree older than the sources that produced it.
2. [`scripts/check_dot_fit.mjs`](Tools-Site-Checks#check-dot-fit) --- draws every diagram with the real webfont and fails if a label sits outside its box.
3. [`scripts/pick_a11y_sample.mjs --check`](Tools-Site-Checks#pick-a11y-sample) --- verifies the accessibility sample covers every markup construct the site uses.
4. [`scripts/check_a11y.mjs`](Tools-Site-Checks#check-a11y) --- the accessibility scan, with axe-core in a browser.

### test.bat

    test.bat

The tests the engine has to pass. Twenty-two steps:

1. [`scripts/check_publish_policy.mjs`](Tools-Toolchain-Tests#check-publish-policy) --- verifies the publish allowlist still refuses the types it should.
2. [`scripts/check_gate_lists.mjs`](Tools-Toolchain-Tests#check-gate-lists) --- verifies the two gate lists on this page.
3. [`scripts/check_ci_workflows.mjs`](Tools-Toolchain-Tests#check-ci-workflows) --- verifies the CI workflow runs every gate and builds as `build.bat` does.
4. [`scripts/check_lint.mjs`](Tools-Toolchain-Tests#check-lint) --- runs Biome's linter and formatter check.
5. [`test/search.test.mjs`](Tools-Toolchain-Tests#search-test) --- the site search: what its entries hold, and how the page queries the index.
6. [`test/search-index.test.mjs`](Tools-Toolchain-Tests#search-index-test) --- the search index written on several threads is the one lunr makes on one.
7. [`test/render.test.mjs`](Tools-Toolchain-Tests#render-test) --- the markdown-it plug-ins.
8. [`test/plugins.test.mjs`](Tools-Toolchain-Tests#plugins-test) --- the interface to a site's plug-ins.
9. [`test/theme.test.mjs`](Tools-Toolchain-Tests#theme-test) --- the interface to a site's theme.
10. [`test/source-watch.test.mjs`](Tools-Toolchain-Tests#source-watch-test) --- how the development server hears of an edit.
11. [`test/serve.test.mjs`](Tools-Toolchain-Tests#serve-test) --- what the development server sends.
12. [`test/strftime.test.mjs`](Tools-Toolchain-Tests#strftime-test) --- the date formatter.
13. [`test/discover.test.mjs`](Tools-Toolchain-Tests#discover-test) --- the inventory of the source folder.
14. [`test/build-speed.test.mjs`](Tools-Toolchain-Tests#build-speed-test) --- the tools that measure the build.
15. [`test/typeset.test.mjs`](Tools-Toolchain-Tests#typeset-test) --- the typesetter of the PDF book.
16. [`test/run-gates.test.mjs`](Tools-Toolchain-Tests#run-gates-test) --- the program that runs these gates.
17. [`scripts/check_regex_safety.mjs`](Tools-Toolchain-Tests#check-regex-safety) --- refuses a regular expression that can take exponential time.
18. [`scripts/check_code_regions.mjs`](Tools-Toolchain-Tests#check-code-regions) --- verifies no rewrite of the markdown source changes a code sample.
19. [`scripts/check_page_baseline.mjs`](Tools-Toolchain-Tests#check-page-baseline) --- verifies the build still refuses a fall in the number of pages.
20. [`scripts/check_book_coverage.mjs`](Tools-Toolchain-Tests#check-book-coverage) --- verifies the build still warns about a page the book does not mention.
21. [`scripts/check_cli.mjs`](Tools-Toolchain-Tests#check-cli) --- the command-line parser, and each tool's command-line errors.
22. [`scripts/check_axe_patch_equiv.mjs`](Tools-Toolchain-Tests#check-axe-patch-equiv) --- verifies the patched axe-core computes the same colours as the original.
