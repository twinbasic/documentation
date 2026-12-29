---
title: Tools and Gates
permalink: /Tools
nav_order: 2
---

# Tools and Gates

Each command is run from the root of the repository. The lists are those of `twindocs.site.mjs`, and `check_gate_lists.mjs` fails when this page and that file disagree.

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

1. [`scripts/check_tree_fresh.mjs`](#checkbat) --- refuses a tree older than the sources that produced it.
2. [`scripts/check_dot_fit.mjs`](#checkbat) --- draws every diagram with the real webfont and fails if a label sits outside its box.
3. [`scripts/pick_a11y_sample.mjs --check`](#checkbat) --- verifies the accessibility sample covers every markup construct the site uses.
4. [`scripts/check_a11y.mjs`](#checkbat) --- the accessibility scan, with axe-core in a browser.

### test.bat

    test.bat

The tests the engine has to pass. Twenty-two steps:

1. [`scripts/check_publish_policy.mjs`](#testbat) --- verifies the publish allowlist still refuses the types it should.
2. [`scripts/check_gate_lists.mjs`](#testbat) --- verifies the two gate lists on this page.
3. [`scripts/check_ci_workflows.mjs`](#testbat) --- verifies the CI workflow runs every gate and builds as `build.bat` does.
4. [`scripts/check_lint.mjs`](#testbat) --- runs Biome's linter and formatter check.
5. [`test/search.test.mjs`](#testbat) --- the site search: what its entries hold, and how the page queries the index.
6. [`test/search-index.test.mjs`](#testbat) --- the search index written on several threads is the one lunr makes on one.
7. [`test/render.test.mjs`](#testbat) --- the markdown-it plug-ins.
8. [`test/plugins.test.mjs`](#testbat) --- the interface to a site's plug-ins.
9. [`test/theme.test.mjs`](#testbat) --- the interface to a site's theme.
10. [`test/source-watch.test.mjs`](#testbat) --- how the development server hears of an edit.
11. [`test/serve.test.mjs`](#testbat) --- what the development server sends.
12. [`test/strftime.test.mjs`](#testbat) --- the date formatter.
13. [`test/discover.test.mjs`](#testbat) --- the inventory of the source folder.
14. [`test/build-speed.test.mjs`](#testbat) --- the tools that measure the build.
15. [`test/typeset.test.mjs`](#testbat) --- the typesetter of the PDF book.
16. [`test/run-gates.test.mjs`](#testbat) --- the program that runs these gates.
17. [`scripts/check_regex_safety.mjs`](#testbat) --- refuses a regular expression that can take exponential time.
18. [`scripts/check_code_regions.mjs`](#testbat) --- verifies no rewrite of the markdown source changes a code sample.
19. [`scripts/check_page_baseline.mjs`](#testbat) --- verifies the build still refuses a fall in the number of pages.
20. [`scripts/check_book_coverage.mjs`](#testbat) --- verifies the build still warns about a page the book does not mention.
21. [`scripts/check_cli.mjs`](#testbat) --- the command-line parser, and each tool's command-line errors.
22. [`scripts/check_axe_patch_equiv.mjs`](#testbat) --- verifies the patched axe-core computes the same colours as the original.
