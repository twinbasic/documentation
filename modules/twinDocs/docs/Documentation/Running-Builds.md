---
title: Running a Build
parent: Documentation Development
nav_order: 5
permalink: /Documentation/Development/Running-Builds
---

# Running a Build
{: .no_toc }

Describes how a `tbdocs` build behaves for the person who runs it: how to read a build that stops, what it refuses to publish, how it notices lost pages, and the markdown it writes for agents. [Build and Generation Tools](Tools-Build#tbdocs) lists the command's flags, and [Page Features](Page-Features) describes what a page may use.

`docs/` stands for the site's source folder on this page, and `_config.yml` is the configuration file in it. Paths that start with `builder/`, `lib/`, `book/`, `perf/`, `scripts/` or `test/` are in the build engine's folder, [twinDocs](https://github.com/twinbasic/documentation/tree/main/modules/twinDocs), which a site's repository holds as `modules/twinDocs/`.

* TOC goes here
{:toc}

## When a build stops instead of failing
{: #when-a-build-stops }

A build that *fails* says so and sets an exit code. A build that **stops** prints its last progress line and sits there, because a worker is inside a handler that never returns: an unbounded loop, a promise that never settles, or a [regex backtracking exponentially](Extending#regex-refused).

A watchdog catches this. When no task has completed for two minutes, it abandons the run, prints what was outstanding, and exits 2:

    BUILD STALLED -- no task completed for 121s.
    13 of 335 tasks outstanding.

    Claimed by a worker that never returned -- start here:
      render:19
        Guide/Setup.md
        Guide/Settings.md
        Guide/Upload.md

    Blocked on a predecessor (consequence, not cause):
      renderJoin  <- render:19
      flushJoin  <- flush:19
      flush:19  <- render:19
      ... and 9 more

**Read the first list and ignore the rest.** A task is *claimed* while a worker is inside its handler, so that list is the cause. Everything under *Blocked on a predecessor* is the consequence. A third list, *Runnable, but nothing picked it up*, appears when a task is ready and no lane took it.

For a `render:` or `flush:` chunk the report prints the source pages the chunk covers. Act on those: the fault is nearly always one page's content meeting a pattern in the build. Bisect by moving pages out of `docs/` and rebuilding.

If **nothing** is claimed, the task graph itself is wedged: a task's `expected` list names a predecessor that never submits. That is a builder change; [Extending the Builder](Extending#adding-a-pipeline-task) covers the declaration.

`--stall-timeout <seconds>` moves the limit; `--stall-timeout 0` disables the watchdog. Raise the limit rather than disabling it. Two minutes is generous, since the longest single task in a normal build is worker startup, under two seconds.

Under `--serve` a stall also replaces the whole worker pool before the next rebuild, so a wedged worker does not fail every later build.

## What the build refuses to publish

Every file under `docs/` that is not a page is copied into the published site unchanged. The build refuses any type not on an allowlist, [`builder/publish-policy.mjs`](Builder#module-map), so a stray `.bak`, `.pem`, `secrets.json` or frontmatter-less `.md` cannot reach the site. It checks at two points, and `--no-check` does not skip them:

- the source inventory, before anything is written, naming the file on disk;
- the inventory each output tree will receive, which covers redirect stubs, the theme's assets and files, and the generated `sitemap.xml` and `search-data.json`.

Unlike the link check, **a finding here aborts the build**. A broken link leaves a tree worth inspecting; a tree with a private key in it does not.

When the first check refuses a file of yours, the message names three ways forward, in the order to consider them:

1. Remove the file from `docs/`, or add an `exclude:` pattern for it in `_config.yml`.
2. Declare that one file in `_config.yml` under `bundle_extra:`.
3. Add its extension to `SOURCE_EXTENSIONS`. Do this only when the site is gaining a whole asset type, because every file of that type is then published.

[What may live in docs/](Page-Features#what-may-live-in-docs) gives the `bundle_extra` syntax. A refusal from the second check means nothing in `docs/` produced that file, and the message names `BUILD_EXTENSIONS` instead.

`test.bat` runs [`scripts/check_publish_policy.mjs`](Tools-Toolchain-Tests#check-publish-policy) first. It asserts against named probes that a `.bak`, a `.pem`, a `.docx` and a frontmatter-less `.md` are refused and that a `.png`, a `.woff2` and `CNAME` still publish. A clean build alone cannot show this, since an allowlist widened until it refuses nothing also builds clean.

## The page-count drift guard
{: #the-page-count-drift-guard }

The build counts the pages it discovered and the static files it copied, and compares both against a committed file, the same two numbers from the last committed build. `page_baseline:` in `_config.yml` names the file, and a site without that key has no guard. The examples here call it `docs/_page-baseline.json`. Fewer than last time is an error:

    ERROR: fewer than the last committed build -- pages 871, was 908 (-37)
           Something stopped being discovered, or content was removed on purpose.
           If the removal is intended, record it in the same commit:
             build.bat --update-page-baseline
             node <engine>/builder/tbdocs.mjs --src docs --check-audit-index --update-page-baseline

Where `<engine>` stands here, the message has the path from the root of the site's repository to the engine's folder. Run either command in that root.

A **rise** needs nothing: an ordinary local build rewrites the file and says so, and you commit it with the pages. Only a **fall** needs the flag. Both printed forms are a full build with the link and integrity check, so nothing needs rebuilding afterwards.

### Why a committed number and not a constant

A fixed minimum goes stale as the site grows. Suppose the build refused fewer than 836 pages, and the site now has 908. A pattern in `exclude:` that matches one folder too many then loses 37 pages, and nothing reports it, because 871 is still above 836. A minimum is not a drift check.

A tight constant would fail on every legitimate removal, and a gate that fails on ordinary work gets switched off. So the number is a committed artifact that moves with the tree.

### Where it compares but does not write

- **CI**, recognised by the `CI` environment variable. A run there that rewrote the baseline would accept the drop it was asked to catch. A missing baseline file is an error in CI, not a first run.
- **`--serve`.** Its watcher rebuilds on every save, so a half-deleted page would lower the baseline. The comparison still runs and the console says what happened.
- **`--dry-run`**, which writes no tree.
- **A build into another `--dest`.** Only a build into `docs/_site`, the tree `build.bat` writes, records a rise. A build into a folder of your own, so as to keep a second copy of the site or to build beside someone else, leaves the committed file alone and says what a build into `docs/_site` would record:

      page baseline not raised: pages 1259 -> 1267 (built into .claude/my-site; a build into docs/_site records it)

  A fall fails such a build as it fails any other. `--update-page-baseline` writes the file whatever the destination, because it is asked for.

[`scripts/check_tree_fresh.mjs`](Tools-Site-Checks#check-tree-fresh) skips this file, or the build writing a raised baseline would make the tree it just produced report as stale.

## Markdown for agents
{: #markdown-for-agents }

Each page is also published as markdown, beside its HTML in the online tree, unless `markdown_copies: false` in `_config.yml` turns that off. The page at `/Guide/Setup` has `/Guide/Setup.md`, and a page whose URL ends in `/` has `index.md` in that folder. The docs theme names each page's copy directly after `<meta charset>`, as `<link rel="alternate" type="text/markdown" href="...">`, so an agent that reads only the start of a page finds it. [`builder/markdown-copy.mjs`](Builder#module-map) makes the copies.

A copy is the page's source, changed only where the source says something differently from the page a reader sees:

- the front matter goes, and a page that does not start with a level-1 heading gets one from its `title:`;
- the `{{tbdocs:...}}` placeholders are expanded;
- HTML comments go;
- a fence marked with one of the words of `markdown.hidden_fences` in `_config.yml` goes, as it goes from the page;
- a link to another page goes to that page's copy, with its fragment: `[Setup](Setup#first-run)` on a page beside it becomes `[Setup](/Guide/Setup.md#first-run)`, so a reader of the copies stays in markdown. The page a link goes to is the one the page's HTML reaches, whether the build resolved the link (a [page shortcut](Page-Features#page-shortcuts), or a path from the source file's folder) or a browser resolves it against the page's URL, through a `redirect_from:` alias included;
- a link to a file, such as an image, becomes the URL the page's HTML has;
- what a plug-in's `markdown` module changes with its `copy` function (see [Writing a plug-in](Extending#writing-a-plug-in)).

Code is never changed: fences, code spans and indented code blocks are masked before any of these rewrites run, and [`check_code_regions.mjs`](Tools-Toolchain-Tests#check-code-regions) compares every page's copy with its source. A copy sits in the folder its page is served from, so a relative link to anything else resolves from the copy as it does from the page. The offline tree holds no copies, and its pages name the website's.

The build also writes `/llms.txt`, an index for language models in the form [llmstxt.org](https://llmstxt.org/) proposes: the site's summary, then a list of links to the copies for each top-level part of the navigation, each with the page's first sentence. `llms_txt` in `_config.yml` holds the summary and names the parts listed last, under `## Optional`, which a reader short of room may skip. A name there that is not the title of a top-level page fails the build. `llms_txt: false` turns the file off. [`builder/llms-txt.mjs`](Builder#module-map) writes it. It also has the notes of the site's plug-ins, and that of the docs theme, which names `/nav.html`.

The docs theme writes the HTML pages for the same readers. A page's first sentence is its `<meta name="description">`. A page holds only the part of the navigation that shows when it opens, so its content comes near the start of the file, not after the whole nav tree. The whole tree is `/nav.html`, a page of its own, which each page's "Contents" link opens and its script grafts in. [The tbdocs Builder](Builder#render-fan-out-in-detail) describes both halves.

## See Also

- [Build and Generation Tools](Tools-Build) -- every flag of `tbdocs`, and its exit codes.
- [Page Features](Page-Features) -- what a page may use beyond plain markdown.
- [Site Checks](Tools-Site-Checks) -- the checks of a built site.
- [tbdocs Builder](Builder) -- how the build works inside.
