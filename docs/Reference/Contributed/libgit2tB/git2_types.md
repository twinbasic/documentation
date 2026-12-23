---
title: git2_types
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_types
has_toc: false
---

# git2_types module
{: .no_toc }

The handles and basic types that the other modules share: repositories, objects, references, signatures and times.

The declarations of libgit2's header `git2/types.h`. libgit2's reference documents each name in C, under [git2/types.h](https://libgit2.org/docs/reference/v1.9.1/types/index.html), and a name below links to its page there.

* TOC
{:toc}

## Callbacks

| Name | Description |
|------|-------------|
| **git_writestream_close_cb**{: #git_writestream_close_cb } | The type of **git_writestream.close**: ends the stream after its last write. |
| **git_writestream_free_cb**{: #git_writestream_free_cb } | The type of **git_writestream.free**: frees the stream. |
| **git_writestream_write_cb**{: #git_writestream_write_cb } | The type of **git_writestream.write**: writes the *len* bytes at *buffer* to the stream. |

## Types

| Name | Description |
|------|-------------|
| [**git_signature**](https://libgit2.org/docs/reference/v1.9.1/signature/git_signature.html){: #git_signature } | Who did something, such as the author of a commit, and when: **name** and **email**, the addresses of their text in UTF-8, and **when**, a **git_time**. |
| [**git_time**](https://libgit2.org/docs/reference/v1.9.1/types/git_time.html){: #git_time } | A time in a signature: **time**, the seconds since 1 January 1970 (UTC), **offset**, the time zone's difference from UTC in minutes, and **sign**, the character `+` or `-` of the offset as written, which tells `-0000` from `+0000`. |
| [**git_writestream**](https://libgit2.org/docs/reference/v1.9.1/types/git_writestream.html){: #git_writestream } | A stream that data is written to in parts, such as the input of a filter: three callbacks, **write**, **close** and **free**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_branch_t**](https://libgit2.org/docs/reference/v1.9.1/branch/git_branch_t.html){: #git_branch_t } | The kinds of branch: **GIT_BRANCH_LOCAL** (1), **GIT_BRANCH_REMOTE** (2) for a remote-tracking branch, and **GIT_BRANCH_ALL** (3) for both. |
| [**git_filemode_t**](https://libgit2.org/docs/reference/v1.9.1/tree/git_filemode_t.html){: #git_filemode_t } | The modes of an entry of a tree or of the index, which Git writes in octal: **GIT_FILEMODE_TREE** (16384, octal `040000`) for a folder, **GIT_FILEMODE_BLOB** (33188, `100644`) for a file, **GIT_FILEMODE_BLOB_EXECUTABLE** (33261, `100755`), **GIT_FILEMODE_LINK** (40960, `120000`) for a symbolic link, and **GIT_FILEMODE_COMMIT** (57344, `160000`) for a submodule. |
| [**git_object_t**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_t.html){: #git_object_t } | The kinds of Git object: **GIT_OBJECT_COMMIT** (1), **GIT_OBJECT_TREE** (2), **GIT_OBJECT_BLOB** (3) and **GIT_OBJECT_TAG** (4), and the two kinds of delta that pack files hold (6 and 7). **GIT_OBJECT_ANY** (-2) accepts any kind where a function asks for one, and **GIT_OBJECT_INVALID** (-1) is no kind. |
| [**git_reference_t**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference_t.html){: #git_reference_t } | The kinds of reference: **GIT_REFERENCE_DIRECT** (1) points to an object by its id, and **GIT_REFERENCE_SYMBOLIC** (2) to another reference by its name. **GIT_REFERENCE_ALL** (3) is both, and **GIT_REFERENCE_INVALID** (0) neither. |
| [**git_submodule_ignore_t**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_ignore_t.html){: #git_submodule_ignore_t } | The values of a submodule's `submodule.<name>.ignore` setting, which say what makes the submodule count as changed: **GIT_SUBMODULE_IGNORE_NONE** (1) any change, untracked files included, **GIT_SUBMODULE_IGNORE_UNTRACKED** (2) changes to tracked files, **GIT_SUBMODULE_IGNORE_DIRTY** (3) only a move of its HEAD, and **GIT_SUBMODULE_IGNORE_ALL** (4) nothing. **GIT_SUBMODULE_IGNORE_UNSPECIFIED** (-1) takes the submodule's configuration. |
| [**git_submodule_recurse_t**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_recurse_t.html){: #git_submodule_recurse_t } | The values of a submodule's `submodule.<name>.fetchRecurseSubmodules` setting, whether a fetch goes into the submodule: **GIT_SUBMODULE_RECURSE_NO** (0), **GIT_SUBMODULE_RECURSE_YES** (1), or **GIT_SUBMODULE_RECURSE_ONDEMAND** (2), only when the commit is not already in the local clone. |
| [**git_submodule_update_t**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_update_t.html){: #git_submodule_update_t } | The values of a submodule's `submodule.<name>.update` setting, which say how an update changes the submodule: **GIT_SUBMODULE_UPDATE_CHECKOUT** (1), the default, checks out the new commit, **GIT_SUBMODULE_UPDATE_REBASE** (2) and **GIT_SUBMODULE_UPDATE_MERGE** (3) rebase or merge the submodule's branch, and **GIT_SUBMODULE_UPDATE_NONE** (4) leaves it as it is. **GIT_SUBMODULE_UPDATE_DEFAULT** (0) sets no value. |

## Aliases

| Name | Type | Description |
|------|------|-------------|
| [**git_annotated_commit**](https://libgit2.org/docs/reference/v1.9.1/annotated_commit/git_annotated_commit.html){: #git_annotated_commit } | **LongPtr** | A commit together with how it was found, such as through a reference, as merges and rebases take it: a handle freed with **git_annotated_commit_free**. |
| [**git_blob**](https://libgit2.org/docs/reference/v1.9.1/blob/git_blob.html){: #git_blob } | **LongPtr** | A blob, the content of a file in a repository: a handle freed with **git_blob_free**. |
| [**git_commit**](https://libgit2.org/docs/reference/v1.9.1/commit/git_commit.html){: #git_commit } | **LongPtr** | A commit: a handle freed with **git_commit_free**. |
| [**git_commit_graph**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph.html){: #git_commit_graph } | **LongPtr** | The commit-graph file of a repository: a handle freed with **git_commit_graph_free**. |
| [**git_commit_graph_writer**](https://libgit2.org/docs/reference/v1.9.1/sys/commit_graph/git_commit_graph_writer.html){: #git_commit_graph_writer } | **LongPtr** | A writer of commit-graph files: a handle freed with **git_commit_graph_writer_free**. |
| [**git_config**](https://libgit2.org/docs/reference/v1.9.1/config/git_config.html){: #git_config } | **LongPtr** | A set of configuration files, read and written as one: a handle freed with **git_config_free**. |
| [**git_index**](https://libgit2.org/docs/reference/v1.9.1/index/git_index.html){: #git_index } | **LongPtr** | An index, the staging area of a repository: a handle freed with **git_index_free**. |
| [**git_index_conflict_iterator**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_conflict_iterator.html){: #git_index_conflict_iterator } | **LongPtr** | An iterator over the conflicts of an index: a handle freed with **git_index_conflict_iterator_free**. |
| [**git_index_iterator**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_iterator.html){: #git_index_iterator } | **LongPtr** | An iterator over the entries of an index: a handle freed with **git_index_iterator_free**. |
| [**git_mailmap**](https://libgit2.org/docs/reference/v1.9.1/mailmap/git_mailmap.html){: #git_mailmap } | **LongPtr** | The content of `.mailmap` files, which map names and email addresses to the ones to show: a handle freed with **git_mailmap_free**. |
| [**git_midx_writer**](https://libgit2.org/docs/reference/v1.9.1/sys/midx/git_midx_writer.html){: #git_midx_writer } | **LongPtr** | A writer of multi-pack-index files: a handle freed with **git_midx_writer_free**. |
| [**git_note**](https://libgit2.org/docs/reference/v1.9.1/notes/git_note.html){: #git_note } | **LongPtr** | A note attached to an object: a handle freed with **git_note_free**. |
| [**git_object**](https://libgit2.org/docs/reference/v1.9.1/object/git_object.html){: #git_object } | **LongPtr** | An object of any kind, a commit, a tree, a blob or a tag: a handle freed with **git_object_free**. |
| [**git_object_size_t**](https://libgit2.org/docs/reference/v1.9.1/object/git_object_size_t.html){: #git_object_size_t } | **LongLong** | The size of an object in bytes, a 64-bit number. |
| [**git_odb**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb.html){: #git_odb } | **LongPtr** | An object database, where the objects of a repository are stored: a handle freed with **git_odb_free**. |
| [**git_odb_object**](https://libgit2.org/docs/reference/v1.9.1/odb/git_odb_object.html){: #git_odb_object } | **LongPtr** | An object as read from an object database, its kind and its raw data: a handle freed with **git_odb_object_free**. |
| [**git_off_t**](https://libgit2.org/docs/reference/v1.9.1/types/git_off_t.html){: #git_off_t } | **LongLong** | A size or a position in a file, in bytes, as a signed 64-bit number. |
| [**git_packbuilder**](https://libgit2.org/docs/reference/v1.9.1/pack/git_packbuilder.html){: #git_packbuilder } | **LongPtr** | A builder of pack files: a handle freed with **git_packbuilder_free**. |
| [**git_push**](https://libgit2.org/docs/reference/v1.9.1/remote/git_push.html){: #git_push } | **LongPtr** | A push in progress, which the **push** callback of a custom transport receives: a handle that belongs to libgit2. |
| [**git_rebase**](https://libgit2.org/docs/reference/v1.9.1/rebase/git_rebase.html){: #git_rebase } | **LongPtr** | A rebase: a handle freed with **git_rebase_free**. |
| [**git_refdb**](https://libgit2.org/docs/reference/v1.9.1/refdb/git_refdb.html){: #git_refdb } | **LongPtr** | A reference database, where the references of a repository are stored: a handle freed with **git_refdb_free**. |
| [**git_reference**](https://libgit2.org/docs/reference/v1.9.1/refs/git_reference.html){: #git_reference } | **LongPtr** | A reference, such as a branch or a tag: a handle freed with **git_reference_free**. |
| [**git_reflog**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog.html){: #git_reflog } | **LongPtr** | The reflog of a reference, the log of its changes: a handle freed with **git_reflog_free**. |
| [**git_reflog_entry**](https://libgit2.org/docs/reference/v1.9.1/reflog/git_reflog_entry.html){: #git_reflog_entry } | **LongPtr** | One entry of a reflog: a handle that belongs to its **git_reflog**. |
| [**git_refspec**](https://libgit2.org/docs/reference/v1.9.1/refspec/git_refspec.html){: #git_refspec } | **LongPtr** | A refspec, which maps the names of a remote's references to local names: a handle. One from **git_refspec_parse** is freed with **git_refspec_free**; one from **git_remote_get_refspec** belongs to the remote. |
| [**git_remote**](https://libgit2.org/docs/reference/v1.9.1/remote/git_remote.html){: #git_remote } | **LongPtr** | A remote repository: a handle freed with **git_remote_free**. |
| [**git_repository**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository.html){: #git_repository } | **LongPtr** | An open repository: a handle freed with **git_repository_free**. |
| [**git_revwalk**](https://libgit2.org/docs/reference/v1.9.1/revwalk/git_revwalk.html){: #git_revwalk } | **LongPtr** | An iteration over the commits of a history: a handle freed with **git_revwalk_free**. |
| [**git_status_list**](https://libgit2.org/docs/reference/v1.9.1/status/git_status_list.html){: #git_status_list } | **LongPtr** | The status of the files of a repository, as a list: a handle freed with **git_status_list_free**. |
| [**git_submodule**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule.html){: #git_submodule } | **LongPtr** | A submodule: a handle freed with **git_submodule_free**. |
| [**git_tag**](https://libgit2.org/docs/reference/v1.9.1/tag/git_tag.html){: #git_tag } | **LongPtr** | An annotated tag: a handle freed with **git_tag_free**. |
| [**git_time_t**](https://libgit2.org/docs/reference/v1.9.1/types/git_time_t.html){: #git_time_t } | **LongLong** | A time, in seconds since 1 January 1970 (UTC), as a 64-bit number. |
| [**git_transaction**](https://libgit2.org/docs/reference/v1.9.1/transaction/git_transaction.html){: #git_transaction } | **LongPtr** | A transaction, which locks references or a configuration file and writes their changes together: a handle freed with **git_transaction_free**. |
| [**git_tree**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree.html){: #git_tree } | **LongPtr** | A tree, the content of a folder in a repository: a handle freed with **git_tree_free**. |
| [**git_tree_entry**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry.html){: #git_tree_entry } | **LongPtr** | An entry of a tree: a handle. One from **git_tree_entry_bypath** or **git_tree_entry_dup** is freed with **git_tree_entry_free**; one from **git_tree_entry_byindex** belongs to its tree. |
| [**git_treebuilder**](https://libgit2.org/docs/reference/v1.9.1/tree/git_treebuilder.html){: #git_treebuilder } | **LongPtr** | A builder of a new tree: a handle freed with **git_treebuilder_free**. |
| [**git_worktree**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree.html){: #git_worktree } | **LongPtr** | A worktree, a further working folder linked to a repository: a handle freed with **git_worktree_free**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
