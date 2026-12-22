---
title: git2_pack
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_pack
has_toc: false
---

# git2_pack module
{: .no_toc }

Building pack files, the compressed files in which Git stores and sends objects.

The declarations of libgit2's header `git2/pack.h`. libgit2's reference documents each name in C, under [git2/pack.h](https://libgit2.org/docs/reference/v1.9.1/pack/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_packbuilder_foreach**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_foreach.html){: #git_packbuilder_foreach } | Builds the pack and calls *cb* with the data of each packed object in turn, instead of writing a file. |
| [**git_packbuilder_free**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_free.html){: #git_packbuilder_free } | Frees a **git_packbuilder** and all it holds. |
| [**git_packbuilder_hash**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_hash.html){: #git_packbuilder_hash } | Returns the address of the **git_oid** of the pack's hash, correct once the pack is written. **git_packbuilder_name** replaces it. |
| [**git_packbuilder_insert**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_insert.html){: #git_packbuilder_insert } | Adds one object, *id*, to the pack, with *name*, which can be 0. |
| [**git_packbuilder_insert_commit**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_insert_commit.html){: #git_packbuilder_insert_commit } | Adds a commit to the pack, with its tree and all the tree holds. |
| [**git_packbuilder_insert_recur**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_insert_recur.html){: #git_packbuilder_insert_recur } | Adds an object to the pack, with every object it refers to, directly or not; *name* can be 0. |
| [**git_packbuilder_insert_tree**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_insert_tree.html){: #git_packbuilder_insert_tree } | Adds a tree to the pack, with the trees and blobs it holds. |
| [**git_packbuilder_insert_walk**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_insert_walk.html){: #git_packbuilder_insert_walk } | Adds to the pack the commits that the **git_revwalk** *walk* gives, with every object they refer to. |
| [**git_packbuilder_name**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_name.html){: #git_packbuilder_name } | Returns the address of the pack's name in UTF-8, which comes from its content and is correct once the pack is written. |
| [**git_packbuilder_new**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_new.html){: #git_packbuilder_new } | Gives in *out* a new **git_packbuilder** for the repository *repo*, freed with **git_packbuilder_free**. |
| [**git_packbuilder_object_count**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_object_count.html){: #git_packbuilder_object_count } | Returns the number of objects the pack holds. |
| [**git_packbuilder_set_callbacks**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_set_callbacks.html){: #git_packbuilder_set_callbacks } | Sets *progress_cb*, the callback that reports how the building goes, and its *progress_cb_payload*. An error it returns stops the building, and the **git_packbuilder** must then be freed. |
| [**git_packbuilder_set_threads**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_set_threads.html){: #git_packbuilder_set_threads } | Sets how many threads build the pack, 0 for as many as there are processors, and returns the number of threads to be used. |
| [**git_packbuilder_write**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_write.html){: #git_packbuilder_write } | Writes the pack and its index file to the folder *path* (0 for the repository's own), with the file permissions *mode* (0 for the default), and calls *progress_cb*, a **git_indexer_progress_cb**, as it goes. |
| [**git_packbuilder_write_buf**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_write_buf.html){: #git_packbuilder_write_buf } | Fills *buf* with the data of the pack, with no index, to be freed with **git_buf_dispose**. |
| [**git_packbuilder_written**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_written.html){: #git_packbuilder_written } | Returns the number of objects already written. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_packbuilder_foreach_cb**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_foreach_cb.html){: #git_packbuilder_foreach_cb } | The callback that **git_packbuilder_foreach** calls for each packed object, with the address *buf* of its *size* bytes; a result other than 0 stops it. |
| [**git_packbuilder_progress**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_progress.html){: #git_packbuilder_progress } | The callback that **git_packbuilder_set_callbacks** sets, called while the pack is built with *stage*, a **git_packbuilder_stage_t** value, and the counts *current* and *total*. An error code stops the building. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_packbuilder_stage_t**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder_stage_t.html){: #git_packbuilder_stage_t } | The stage of building a pack that **git_packbuilder_progress** reports: **GIT_PACKBUILDER_ADDING_OBJECTS** (0), and **GIT_PACKBUILDER_DELTAFICATION** (1), the computing of deltas between objects. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
