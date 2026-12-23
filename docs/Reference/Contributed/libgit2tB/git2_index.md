---
title: git2_index
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_index
has_toc: false
---

# git2_index module
{: .no_toc }

The index: the staging area between the working folder and the next commit, with its entries and conflicts.

The declarations of libgit2's header `git2/index.h`. libgit2's reference documents each name in C, under [git2/index.h](https://libgit2.org/docs/reference/v1.9.1/index/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_index_add**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_add.html){: #git_index_add } | Adds a copy of the entry *source_entry*, its path included, or replaces the entry that has the same path and stage. |
| [**git_index_add_all**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_add_all.html){: #git_index_add_all } | Adds or updates the entries of the working folder's files that match the patterns of *pathspec*, as `git add` does, with *flags* from **git_index_add_option_t**. A file that an ignore rule matches is left out, unless it is already in the index or *flags* has **GIT_INDEX_ADD_FORCE**. *callback*, which can be `vbNullPtr`, is called before each file: 0 adds it, a positive result skips it, and a negative one stops the function, which returns it. |
| [**git_index_add_bypath**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_add_bypath.html){: #git_index_add_bypath } | Adds or updates the entry of the file *path*, relative to the working folder, from the file on disk, even if an ignore rule matches it. A conflict on the file ends, and its entries move to the index's resolve-undo data. |
| [**git_index_add_from_buffer**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_add_from_buffer.html){: #git_index_add_from_buffer } | Writes the *len* bytes at *buffer* as a blob into the index's repository and adds or replaces the entry *entry* for it, its path relative to the repository's root. A conflict on the path ends. |
| [**git_index_caps**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_caps.html){: #git_index_caps } | Returns the index's capabilities, a combination of **git_index_capability_t** flags. |
| [**git_index_checksum**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_checksum.html){: #git_index_checksum } | Returns the address of a **git_oid** that holds the SHA-1 checksum of the index file, all zeros for an index not on disk. libgit2 deprecates it, with no replacement. |
| [**git_index_clear**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_clear.html){: #git_index_clear } | Removes every entry of the index in memory; **git_index_write** writes the change to the file. |
| [**git_index_conflict_add**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_conflict_add.html){: #git_index_conflict_add } | Adds the entries of a conflict on one path, the common ancestor's in *ancestor_entry*, ours in *our_entry* and theirs in *their_entry*, and removes the path's entries of stage 0. A side that has no version of the file, such as the ancestor of a file both sides added, is given as `ByVal vbNullPtr`. |
| [**git_index_conflict_cleanup**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_conflict_cleanup.html){: #git_index_conflict_cleanup } | Removes every conflict from the index: each entry whose stage is above 0. |
| [**git_index_conflict_get**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_conflict_get.html){: #git_index_conflict_get } | Gives the addresses of the **git_index_entry** structures of the conflict on the path *path* in *ancestor_out*, *our_out* and *their_out*. The entries belong to the index and are read-only. |
| [**git_index_conflict_iterator_free**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_conflict_iterator_free.html){: #git_index_conflict_iterator_free } | Frees a **git_index_conflict_iterator**. |
| [**git_index_conflict_iterator_new**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_conflict_iterator_new.html){: #git_index_conflict_iterator_new } | Gives a new **git_index_conflict_iterator** in *iterator_out* over the conflicts of the index, freed with **git_index_conflict_iterator_free**. The index must not change while the iterator is in use. |
| [**git_index_conflict_next**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_conflict_next.html){: #git_index_conflict_next } | Gives the addresses of the three entries of the next conflict in *ancestor_out*, *our_out* and *their_out*. Returns **GIT_ITEROVER** after the last conflict. |
| [**git_index_conflict_remove**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_conflict_remove.html){: #git_index_conflict_remove } | Removes the entries of the conflict on the path *path*. |
| [**git_index_entry_is_conflict**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_entry_is_conflict.html){: #git_index_entry_is_conflict } | Returns 1 if the entry *entry* is a side of a conflict (its stage is above 0), 0 if not. |
| [**git_index_entry_stage**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_entry_stage.html){: #git_index_entry_stage } | Returns the stage of the entry *entry*, read from its **flags**: 0 for an entry with no conflict, or the side of a conflict, a **git_index_stage_t** value. |
| [**git_index_entrycount**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_entrycount.html){: #git_index_entrycount } | Returns the number of entries in the index. |
| [**git_index_find**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_find.html){: #git_index_find } | Gives in *at_pos* the position of the first entry of the path *path*. Returns **GIT_ENOTFOUND** if the index has none. |
| [**git_index_find_prefix**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_find_prefix.html){: #git_index_find_prefix } | Gives in *at_pos* the position of the first entry whose path starts with *prefix*. A prefix that ends in `/` finds the first path in that folder. |
| [**git_index_free**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_free.html){: #git_index_free } | Frees a **git_index**. |
| [**git_index_get_byindex**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_get_byindex.html){: #git_index_get_byindex } | Returns the address of the **git_index_entry** at the position *n*, counted from 0, or 0 past the last one. The entry belongs to the index and is read-only. |
| [**git_index_get_bypath**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_get_bypath.html){: #git_index_get_bypath } | Returns the address of the **git_index_entry** of the path *path* at the stage *stage*, a **git_index_stage_t** value, or 0 if there is none. The entry belongs to the index and is read-only. |
| [**git_index_has_conflicts**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_has_conflicts.html){: #git_index_has_conflicts } | Returns 1 if the index has at least one conflict, 0 if not. |
| [**git_index_iterator_free**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_iterator_free.html){: #git_index_iterator_free } | Frees a **git_index_iterator**. |
| [**git_index_iterator_new**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_iterator_new.html){: #git_index_iterator_new } | Gives a new **git_index_iterator** in *iterator_out* over the entries the index has now, in the order of their paths, freed with **git_index_iterator_free**. Later changes to the index do not affect it. |
| [**git_index_iterator_next**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_iterator_next.html){: #git_index_iterator_next } | Gives the address of the next **git_index_entry** in *out*. Returns **GIT_ITEROVER** after the last entry. |
| [**git_index_new**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_new.html){: #git_index_new } | Gives a new **git_index** in *index_out* that exists only in memory, with no file to read or write, freed with **git_index_free**. |
| [**git_index_open**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_open.html){: #git_index_open } | Gives a new **git_index** in *index_out* for the index file at the path *index_path*, with no repository, freed with **git_index_free**. A function that needs a repository's objects or working folder fails on it; **git_repository_index** gives the index of a repository. |
| [**git_index_owner**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_owner.html){: #git_index_owner } | Returns the **git_repository** that the index belongs to. |
| [**git_index_path**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_path.html){: #git_index_path } | Returns the address of the full path of the index file, in UTF-8, or 0 for an index in memory only. |
| [**git_index_read**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_read.html){: #git_index_read } | Reads the index again from its file. If *force* is not 0, it always reads the file and discards changes not yet written; if it is 0, it reads the file only if the file changed since the last read. |
| [**git_index_read_tree**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_read_tree.html){: #git_index_read_tree } | Replaces the entries of the index with those of the tree *tree*. |
| [**git_index_remove**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_remove.html){: #git_index_remove } | Removes the entry of the path *path* at the stage *stage*. |
| [**git_index_remove_all**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_remove_all.html){: #git_index_remove_all } | Removes the entries that match the patterns of *pathspec*. *callback*, which can be `vbNullPtr`, is called before each removal: 0 removes the entry, a positive result skips it, and a negative one stops the function, which returns it. |
| [**git_index_remove_bypath**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_remove_bypath.html){: #git_index_remove_bypath } | Removes the entry of the file *path*, relative to the working folder, whether or not the file exists. A conflict on the file ends, and its entries move to the index's resolve-undo data. |
| [**git_index_remove_directory**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_remove_directory.html){: #git_index_remove_directory } | Removes the entries of every path in the folder *dir* at the stage *stage*. |
| [**git_index_set_caps**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_set_caps.html){: #git_index_set_caps } | Sets the index's capabilities to *caps*, a combination of **git_index_capability_t** flags. **GIT_INDEX_CAPABILITY_FROM_OWNER** reads them from the repository's configuration. |
| [**git_index_set_version**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_set_version.html){: #git_index_set_version } | Sets the version of the index file's format, 2, 3 or 4, that **git_index_write** writes. |
| [**git_index_update_all**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_update_all.html){: #git_index_update_all } | Updates the entries that match the patterns of *pathspec* from the files of the working folder, and removes those whose file is gone. *callback*, which can be `vbNullPtr`, is called before each entry: 0 updates it, a positive result skips it, and a negative one stops the function, which returns it. |
| [**git_index_version**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_version.html){: #git_index_version } | Returns the version of the index file's format: 2, 3 or 4. |
| [**git_index_write**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_write.html){: #git_index_write } | Writes the index to its file, which it locks while it writes. |
| [**git_index_write_tree**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_write_tree.html){: #git_index_write_tree } | Writes the index as trees into its repository and gives the id of the root tree in *out*, which a new commit can use. Returns **GIT_EUNMERGED** if the index has a conflict. |
| [**git_index_write_tree_to**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_write_tree_to.html){: #git_index_write_tree_to } | Does as **git_index_write_tree**, but writes the trees into the repository *repo*. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_index_matched_path_cb**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_matched_path_cb.html){: #git_index_matched_path_cb } | The callback that **git_index_add_all**, **git_index_remove_all** and **git_index_update_all** call for each *path* that matches, with the pattern it matched, *matched_pathspec*. A result of 0 goes on with the path, a positive one skips it, and a negative one stops the function. |

## Types

| Name | Description |
|------|-------------|
| [**git_index_entry**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_entry.html){: #git_index_entry } | An entry of the index, one file: its **path** (the address of its text in UTF-8), the **id** of its blob, its **mode** and **file_size**, its times **ctime** and **mtime**, and its **flags**, which hold its stage. The times and the size keep only 32 bits. |
| [**git_index_time**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_time.html){: #git_index_time } | A time of a **git_index_entry**: **seconds** and **nanoseconds**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_index_add_option_t**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_add_option_t.html){: #git_index_add_option_t } | The flags of **git_index_add_all**: **GIT_INDEX_ADD_FORCE** (1) adds ignored files too, **GIT_INDEX_ADD_DISABLE_PATHSPEC_MATCH** (2) takes the patterns as exact paths, and **GIT_INDEX_ADD_CHECK_PATHSPEC** (4) fails on the exact path of an ignored file. |
| [**git_index_capability_t**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_capability_t.html){: #git_index_capability_t } | The capabilities of the file system that affect the index, for **git_index_caps** and **git_index_set_caps**: **GIT_INDEX_CAPABILITY_IGNORE_CASE** (1), **GIT_INDEX_CAPABILITY_NO_FILEMODE** (2) and **GIT_INDEX_CAPABILITY_NO_SYMLINKS** (4). **GIT_INDEX_CAPABILITY_FROM_OWNER** (-1) takes them from the repository's configuration. |
| [**git_index_entry_extended_flag_t**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_entry_extended_flag_t.html){: #git_index_entry_extended_flag_t } | The flags of **git_index_entry.flags_extended**: **GIT_INDEX_ENTRY_INTENT_TO_ADD** (8192) and **GIT_INDEX_ENTRY_SKIP_WORKTREE** (16384), which the index file keeps, their mask **GIT_INDEX_ENTRY_EXTENDED_FLAGS**, and **GIT_INDEX_ENTRY_UPTODATE** (4), which libgit2 uses in memory only. |
| [**git_index_entry_flag_t**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_entry_flag_t.html){: #git_index_entry_flag_t } | The flags of **git_index_entry.flags** above its stage: **GIT_INDEX_ENTRY_EXTENDED** (16384) and **GIT_INDEX_ENTRY_VALID** (32768). |
| [**git_index_stage_t**](https://libgit2.org/docs/reference/v1.9.1/index/git_index_stage_t.html){: #git_index_stage_t } | The stages of an index entry: **GIT_INDEX_STAGE_NORMAL** (0) for an entry with no conflict, and **GIT_INDEX_STAGE_ANCESTOR** (1), **GIT_INDEX_STAGE_OURS** (2) and **GIT_INDEX_STAGE_THEIRS** (3) for the sides of a conflict. **GIT_INDEX_STAGE_ANY** (-1) matches any stage in a search. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_INDEX_ENTRY_NAMEMASK**](https://libgit2.org/docs/reference/v1.9.1/index/GIT_INDEX_ENTRY_NAMEMASK.html){: #GIT_INDEX_ENTRY_NAMEMASK } | `4095` | The bits of **git_index_entry.flags** that hold the length of the entry's path. |
| [**GIT_INDEX_ENTRY_STAGEMASK**](https://libgit2.org/docs/reference/v1.9.1/index/GIT_INDEX_ENTRY_STAGEMASK.html){: #GIT_INDEX_ENTRY_STAGEMASK } | `12288` | The bits of **git_index_entry.flags** that hold the entry's stage. |
| [**GIT_INDEX_ENTRY_STAGESHIFT**](https://libgit2.org/docs/reference/v1.9.1/index/GIT_INDEX_ENTRY_STAGESHIFT.html){: #GIT_INDEX_ENTRY_STAGESHIFT } | `12` | The position of the stage in **git_index_entry.flags**: the stage is `(flags And GIT_INDEX_ENTRY_STAGEMASK) >> GIT_INDEX_ENTRY_STAGESHIFT`, which **git_index_entry_stage** returns. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
