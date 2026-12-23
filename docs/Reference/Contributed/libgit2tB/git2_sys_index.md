---
title: git2_sys_index
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_sys_index
has_toc: false
---

# git2_sys_index module
{: .no_toc }

Two kinds of index entry about merge conflicts: the paths of a file in a rename conflict, and resolve-undo entries, which keep the sides of a resolved conflict.

The declarations of libgit2's header `git2/sys/index.h`. libgit2's reference documents each name in C, under [git2/sys/index.h](https://libgit2.org/docs/reference/v1.9.1/sys/index/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_index_name_add**](https://libgit2.org/docs/reference/v1.9.1/sys/index/git_index_name_add.html){: #git_index_name_add } | Adds a rename-conflict entry: the paths of a file in the common ancestor (*ancestor*), in our tree (*ours*) and in their tree (*theirs*). |
| [**git_index_name_clear**](https://libgit2.org/docs/reference/v1.9.1/sys/index/git_index_name_clear.html){: #git_index_name_clear } | Removes every rename-conflict entry from the index. |
| [**git_index_name_entrycount**](https://libgit2.org/docs/reference/v1.9.1/sys/index/git_index_name_entrycount.html){: #git_index_name_entrycount } | Returns the number of rename-conflict entries in the index. |
| [**git_index_name_get_byindex**](https://libgit2.org/docs/reference/v1.9.1/sys/index/git_index_name_get_byindex.html){: #git_index_name_get_byindex } | Returns the address of the rename-conflict entry at position *n*, a **git_index_name_entry** that belongs to the index, or 0 if *n* is out of range. |
| [**git_index_reuc_add**](https://libgit2.org/docs/reference/v1.9.1/sys/index/git_index_reuc_add.html){: #git_index_reuc_add } | Adds a resolve-undo entry for *path*, with the mode and the id of the file in the ancestor, in our tree and in their tree; it replaces any entry *path* already has. |
| [**git_index_reuc_clear**](https://libgit2.org/docs/reference/v1.9.1/sys/index/git_index_reuc_clear.html){: #git_index_reuc_clear } | Removes every resolve-undo entry from the index. |
| [**git_index_reuc_entrycount**](https://libgit2.org/docs/reference/v1.9.1/sys/index/git_index_reuc_entrycount.html){: #git_index_reuc_entrycount } | Returns the number of resolve-undo entries in the index. |
| [**git_index_reuc_find**](https://libgit2.org/docs/reference/v1.9.1/sys/index/git_index_reuc_find.html){: #git_index_reuc_find } | Finds the resolve-undo entry of *path* and sets *at_pos* to its position; returns **GIT_ENOTFOUND** if there is none. |
| [**git_index_reuc_get_byindex**](https://libgit2.org/docs/reference/v1.9.1/sys/index/git_index_reuc_get_byindex.html){: #git_index_reuc_get_byindex } | Returns the address of the resolve-undo entry at position *n*, a **git_index_reuc_entry** that belongs to the index, or 0 if *n* is out of range. |
| [**git_index_reuc_get_bypath**](https://libgit2.org/docs/reference/v1.9.1/sys/index/git_index_reuc_get_bypath.html){: #git_index_reuc_get_bypath } | Returns the address of the resolve-undo entry of *path*, a **git_index_reuc_entry** that belongs to the index, or 0 if there is none. |
| [**git_index_reuc_remove**](https://libgit2.org/docs/reference/v1.9.1/sys/index/git_index_reuc_remove.html){: #git_index_reuc_remove } | Removes the resolve-undo entry at position *n*. |

## Types

| Name | Description |
|------|-------------|
| [**git_index_name_entry**](https://libgit2.org/docs/reference/v1.9.1/sys/index/git_index_name_entry.html){: #git_index_name_entry } | A rename-conflict entry: the addresses, in UTF-8, of the paths of a file in the ancestor (**ancestor**), in our tree (**ours**) and in their tree (**theirs**). |
| [**git_index_reuc_entry**](https://libgit2.org/docs/reference/v1.9.1/sys/index/git_index_reuc_entry.html){: #git_index_reuc_entry } | A resolve-undo entry, which keeps the three sides of a resolved conflict: **mode** and **oid**, arrays of three for the ancestor, ours and theirs, and **path**, the address of the file's path in UTF-8. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
