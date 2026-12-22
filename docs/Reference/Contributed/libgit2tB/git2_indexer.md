---
title: git2_indexer
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_indexer
has_toc: false
---

# git2_indexer module
{: .no_toc }

Indexing a packfile: writing a pack and its index from the pack's data, and reporting the progress.

The declarations of libgit2's header `git2/indexer.h`. libgit2's reference documents each name in C, under [git2/indexer.h](https://libgit2.org/docs/reference/v1.9.1/indexer/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_indexer_append**](https://libgit2.org/docs/reference/v1.9.1/indexer/git_indexer_append.html){: #git_indexer_append } | Gives the indexer the next *size* bytes of the pack, at *data*, and updates *stats*. |
| [**git_indexer_commit**](https://libgit2.org/docs/reference/v1.9.1/indexer/git_indexer_commit.html){: #git_indexer_commit } | Finishes the pack: resolves the deltas still open, writes the index file and updates *stats*. |
| [**git_indexer_free**](https://libgit2.org/docs/reference/v1.9.1/indexer/git_indexer_free.html){: #git_indexer_free } | Frees a **git_indexer**. |
| [**git_indexer_hash**](https://libgit2.org/docs/reference/v1.9.1/indexer/git_indexer_hash.html){: #git_indexer_hash } | Returns the address of the **git_oid** that names the packfile, once **git_indexer_commit** has finished. libgit2 deprecates it for **git_indexer_name**. |
| [**git_indexer_name**](https://libgit2.org/docs/reference/v1.9.1/indexer/git_indexer_name.html){: #git_indexer_name } | Returns the address of the packfile's name, in UTF-8, which comes from the pack's content, once **git_indexer_commit** has finished. |
| [**git_indexer_new**](https://libgit2.org/docs/reference/v1.9.1/indexer/git_indexer_new.html){: #git_indexer_new } | Gives a new **git_indexer** in *out* that writes a packfile and its index into the folder *path*, freed with **git_indexer_free**. *mode* is the files' permissions, or 0 for the default; *odb*, which can be 0, is the object database that gives the base objects of a thin pack. |
| [**git_indexer_options_init**](https://libgit2.org/docs/reference/v1.9.1/indexer/git_indexer_options_init.html){: #git_indexer_options_init } | Fills *opts* with the default options; *version* is **GIT_INDEXER_OPTIONS_VERSION**. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_indexer_progress_cb**](https://libgit2.org/docs/reference/v1.9.1/indexer/git_indexer_progress_cb.html){: #git_indexer_progress_cb } | The callback that reports the progress of indexing a packfile in *stats*, alone or during a fetch or clone. A negative result cancels the indexing or the download. |

## Types

| Name | Description |
|------|-------------|
| [**git_indexer_options**](https://libgit2.org/docs/reference/v1.9.1/indexer/git_indexer_options.html){: #git_indexer_options } | The options of **git_indexer_new**: **progress_cb**, a **git_indexer_progress_cb** that receives **progress_cb_payload**, and **verify**, not 0 to check the connectivity of the received pack. Fill it with **git_indexer_options_init**. |
| [**git_indexer_progress**](https://libgit2.org/docs/reference/v1.9.1/indexer/git_indexer_progress.html){: #git_indexer_progress } | The progress of indexing a packfile: **total_objects**, **received_objects** and **indexed_objects**, the same counts of deltas, and **received_bytes**, the size of the pack received so far. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_INDEXER_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/indexer/GIT_INDEXER_OPTIONS_VERSION.html){: #GIT_INDEXER_OPTIONS_VERSION } | `1` | The version of **git_indexer_options**, to give **git_indexer_options_init**. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_indexer**](https://libgit2.org/docs/reference/v1.9.1/indexer/git_indexer.html){: #git_indexer } | **LongPtr** | An indexer, which writes a packfile and its index from the pack's data: a handle freed with **git_indexer_free**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
