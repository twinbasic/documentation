---
title: git2_sys_commit_graph
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_commit_graph
has_toc: false
---

# git2_sys_commit_graph module
{: .no_toc }

Opening and writing commit-graph files, which hold the history of a repository's commits in a form that is fast to read.

The declarations of libgit2's header `git2/sys/commit_graph.h`. libgit2's reference documents each name in C, under [git2/sys/commit_graph.h](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

<!-- test: ExportTests.git_commit_graph_open_options_init_IsExported, ExportTests.UnexportedFunction_CallRaisesAnError -->
> [!NOTE] 0.0.0.1
> libgit2 1.9.1's DLL does not export [**git_commit_graph_open_options_init**](#git_commit_graph_open_options_init), which the package declares: a program that calls it compiles, and the call raises a run-time error. [Functions the DLL does not export](Calling#functions-the-dll-does-not-export) lists them all.

{{table:declares}}

## Types

{{table:types}}

## Enumerations

{{table:enums}}

## Constants

{{table:consts}}

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
