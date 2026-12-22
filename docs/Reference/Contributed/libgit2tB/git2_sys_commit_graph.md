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

| Name | Description |
|------|-------------|
| [**git_commit_graph_free**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_free.html){: #git_commit_graph_free } | Frees a **git_commit_graph** that **git_commit_graph_open** gave, when it was not passed to **git_odb_set_commit_graph**. |
| [**git_commit_graph_open**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_open.html){: #git_commit_graph_open } | Opens and checks the `commit-graph` file of the objects folder *objects_dir*, and gives a new **git_commit_graph** in *cgraph_out*, freed with **git_commit_graph_free**. |
| [**git_commit_graph_open_options_init**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_open_options_init.html){: #git_commit_graph_open_options_init } | Fills a **git_commit_graph_open_options** with the default values; *version* is **GIT_COMMIT_GRAPH_OPEN_OPTIONS_VERSION**. |
| [**git_commit_graph_writer_add_index_file**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_writer_add_index_file.html){: #git_commit_graph_writer_add_index_file } | Adds to a commit-graph writer the commits of a pack of *repo*, given by the path *idx_path* of its `.idx` file. |
| [**git_commit_graph_writer_add_revwalk**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_writer_add_revwalk.html){: #git_commit_graph_writer_add_revwalk } | Adds to a commit-graph writer every commit that the **git_revwalk** *walk* gives. |
| [**git_commit_graph_writer_commit**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_writer_commit.html){: #git_commit_graph_writer_commit } | Writes the `commit-graph` file of a commit-graph writer. |
| [**git_commit_graph_writer_dump**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_writer_dump.html){: #git_commit_graph_writer_dump } | Fills *buffer* with the content of the `commit-graph` file, instead of writing the file, freed with **git_buf_dispose**. |
| [**git_commit_graph_writer_free**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_writer_free.html){: #git_commit_graph_writer_free } | Frees a **git_commit_graph_writer**. |
| [**git_commit_graph_writer_new**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_writer_new.html){: #git_commit_graph_writer_new } | Gives in *out* a new **git_commit_graph_writer** that writes into the `objects/info` folder *objects_info_dir*, with the options *options*; it is freed with **git_commit_graph_writer_free**. |
| [**git_commit_graph_writer_options_init**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_writer_options_init.html){: #git_commit_graph_writer_options_init } | Fills a **git_commit_graph_writer_options** with the default values; *version* is **GIT_COMMIT_GRAPH_WRITER_OPTIONS_VERSION**. |

## Types

| Name | Description |
|------|-------------|
| [**git_commit_graph_open_options**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_open_options.html){: #git_commit_graph_open_options } | The options of opening a commit-graph, which hold only **version**. No function of the package takes it but **git_commit_graph_open_options_init**. |
| [**git_commit_graph_writer_options**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_writer_options.html){: #git_commit_graph_writer_options } | The options of **git_commit_graph_writer_new**: **split_strategy**, a **git_commit_graph_split_strategy_t** value, and **size_multiple** and **max_commits**, the limits between the levels of a commit-graph split into several files. **git_commit_graph_writer_options_init** fills it. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_commit_graph_split_strategy_t**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_split_strategy_t.html){: #git_commit_graph_split_strategy_t } | How a commit-graph writer adds commits to an existing chain of commit-graph files. Its one value, **GIT_COMMIT_GRAPH_SPLIT_STRATEGY_SINGLE_FILE** (0), writes a single file. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_COMMIT_GRAPH_OPEN_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/GIT_COMMIT_GRAPH_OPEN_OPTIONS_VERSION.html){: #GIT_COMMIT_GRAPH_OPEN_OPTIONS_VERSION } | `1` | The version of **git_commit_graph_open_options**, to give **git_commit_graph_open_options_init**. |
| [**GIT_COMMIT_GRAPH_WRITER_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/GIT_COMMIT_GRAPH_WRITER_OPTIONS_VERSION.html){: #GIT_COMMIT_GRAPH_WRITER_OPTIONS_VERSION } | `1` | The version of **git_commit_graph_writer_options**, to give **git_commit_graph_writer_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
