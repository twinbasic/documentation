---
title: git2_tree
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_tree
has_toc: false
---

# git2_tree module
{: .no_toc }

Reading trees and their entries, and making new trees.

The declarations of libgit2's header `git2/tree.h`. libgit2's reference documents each name in C, under [git2/tree.h](https://libgit2.org/docs/reference/v1.9.1/tree/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_tree_create_updated**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_create_updated.html){: #git_tree_create_updated } | Writes a new tree, *baseline* with the *nupdates* changes of an array of **git_tree_update** that starts at *updates*, and gives its id in *out*. Faster than a change through a **git_index**, it adds, replaces and removes entries, but cannot turn a tree into a blob or a blob into a tree. |
| [**git_tree_dup**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_dup.html){: #git_tree_dup } | Gives a copy of a **git_tree** in *out*, freed with **git_tree_free**. |
| [**git_tree_entry_byid**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry_byid.html){: #git_tree_entry_byid } | Returns the entry of the tree that points at the object *id*, or 0 when there is none. It reads every entry. The entry belongs to the tree, and is no longer valid once the tree is freed. |
| [**git_tree_entry_byindex**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry_byindex.html){: #git_tree_entry_byindex } | Returns the entry at position *idx* of the tree, or 0 when there is none. The entry belongs to the tree, and is no longer valid once the tree is freed. |
| [**git_tree_entry_byname**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry_byname.html){: #git_tree_entry_byname } | Returns the entry of the tree named *filename*, or 0 when there is none. The entry belongs to the tree, and is no longer valid once the tree is freed. |
| [**git_tree_entry_bypath**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry_bypath.html){: #git_tree_entry_bypath } | Gives in *out* the entry at *path* in the tree or one of its subtrees: a new **git_tree_entry**, freed with **git_tree_entry_free**. Returns **GIT_ENOTFOUND** when there is no such path. |
| [**git_tree_entry_cmp**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry_cmp.html){: #git_tree_entry_cmp } | Compares two tree entries: returns a negative value when *e1* comes before *e2*, 0 when they are equal, and a positive value when *e1* comes after *e2*. |
| [**git_tree_entry_dup**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry_dup.html){: #git_tree_entry_dup } | Gives a copy of a **git_tree_entry** in *dest*, freed with **git_tree_entry_free**. |
| [**git_tree_entry_filemode**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry_filemode.html){: #git_tree_entry_filemode } | Returns the file mode of a tree entry, a **git_filemode_t** value. |
| [**git_tree_entry_filemode_raw**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry_filemode_raw.html){: #git_tree_entry_filemode_raw } | Returns the file mode of a tree entry as the tree stores it, unchanged, to write the same tree again. |
| [**git_tree_entry_free**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry_free.html){: #git_tree_entry_free } | Frees a **git_tree_entry** that the program owns, one from **git_tree_entry_bypath** or **git_tree_entry_dup**. |
| [**git_tree_entry_id**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry_id.html){: #git_tree_entry_id } | Returns the address of the id of the object that the entry points at, a **git_oid**. |
| [**git_tree_entry_name**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry_name.html){: #git_tree_entry_name } | Returns the address of the entry's file name in UTF-8. |
| [**git_tree_entry_to_object**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry_to_object.html){: #git_tree_entry_to_object } | Gives in *object_out* the object that the entry points at: a new **git_object**, freed with **git_object_free**. |
| [**git_tree_entry_type**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entry_type.html){: #git_tree_entry_type } | Returns the type of the object that the entry points at, a **git_object_t** value. |
| [**git_tree_entrycount**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_entrycount.html){: #git_tree_entrycount } | Returns the number of entries of the tree. |
| [**git_tree_free**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_free.html){: #git_tree_free } | Frees a **git_tree**. |
| [**git_tree_id**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_id.html){: #git_tree_id } | Returns the address of the tree's id, a **git_oid**. |
| [**git_tree_lookup**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_lookup.html){: #git_tree_lookup } | Looks up the tree of an id in a repository: gives a new **git_tree** in *out*, freed with **git_tree_free**. |
| [**git_tree_lookup_prefix**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_lookup_prefix.html){: #git_tree_lookup_prefix } | Looks up a tree by the first *len* hexadecimal digits of its id: gives a new **git_tree** in *out*, freed with **git_tree_free**. |
| [**git_tree_owner**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_owner.html){: #git_tree_owner } | Returns the **git_repository** that holds the tree. |
| [**git_tree_walk**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_walk.html){: #git_tree_walk } | Calls *callback* with *payload* for each entry of the tree and of its subtrees, in the order *mode* gives, a **git_treewalk_mode** value. |
| [**git_treebuilder_clear**](https://libgit2.org/docs/reference/v1.9.1/tree/git_treebuilder_clear.html){: #git_treebuilder_clear } | Removes every entry of a tree builder. |
| [**git_treebuilder_entrycount**](https://libgit2.org/docs/reference/v1.9.1/tree/git_treebuilder_entrycount.html){: #git_treebuilder_entrycount } | Returns the number of entries of a tree builder. |
| [**git_treebuilder_filter**](https://libgit2.org/docs/reference/v1.9.1/tree/git_treebuilder_filter.html){: #git_treebuilder_filter } | Calls *filter* with *payload* for each entry of a tree builder, and removes the entries for which it returns a value other than 0. |
| [**git_treebuilder_free**](https://libgit2.org/docs/reference/v1.9.1/tree/git_treebuilder_free.html){: #git_treebuilder_free } | Frees a **git_treebuilder** and its entries. |
| [**git_treebuilder_get**](https://libgit2.org/docs/reference/v1.9.1/tree/git_treebuilder_get.html){: #git_treebuilder_get } | Returns the entry of the tree builder named *filename*, or 0 when there is none. The entry belongs to the builder. |
| [**git_treebuilder_insert**](https://libgit2.org/docs/reference/v1.9.1/tree/git_treebuilder_insert.html){: #git_treebuilder_insert } | Adds an entry named *filename* to a tree builder, or changes the entry of that name, with the object id *id* and the mode *filemode*, a **git_filemode_t** value. Gives the entry in *out*, valid until the next change to the builder. By default, the object must be in the object database, with the type that the mode gives. |
| [**git_treebuilder_new**](https://libgit2.org/docs/reference/v1.9.1/tree/git_treebuilder_new.html){: #git_treebuilder_new } | Gives a new **git_treebuilder** in *out*, freed with **git_treebuilder_free**, which makes a tree in memory: with the entries of the tree *source*, or empty when *source* is 0. |
| [**git_treebuilder_remove**](https://libgit2.org/docs/reference/v1.9.1/tree/git_treebuilder_remove.html){: #git_treebuilder_remove } | Removes the entry named *filename* from a tree builder. |
| [**git_treebuilder_write**](https://libgit2.org/docs/reference/v1.9.1/tree/git_treebuilder_write.html){: #git_treebuilder_write } | Writes the entries of a tree builder to the repository as a tree, and gives its id in *id*. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_treebuilder_filter_cb**](https://libgit2.org/docs/reference/v1.9.1/tree/git_treebuilder_filter_cb.html){: #git_treebuilder_filter_cb } | The callback that **git_treebuilder_filter** calls for each entry, with the entry and the payload: a result other than 0 removes the entry. |
| [**git_treewalk_cb**](https://libgit2.org/docs/reference/v1.9.1/tree/git_treewalk_cb.html){: #git_treewalk_cb } | The callback that **git_tree_walk** calls for each entry, with the path of the entry's folder in UTF-8, relative to the tree, the entry and the payload. A positive result skips the entry's subtree in pre-order; a negative result stops the iteration. |

## Types

| Name | Description |
|------|-------------|
| [**git_tree_update**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_update.html){: #git_tree_update } | One change for **git_tree_create_updated**. **action** is a **git_tree_update_t** value, and **path** is the address of the entry's full path in UTF-8. An addition also sets **id** and **filemode**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_tree_update_t**](https://libgit2.org/docs/reference/v1.9.1/tree/git_tree_update_t.html){: #git_tree_update_t } | The kinds of change of **git_tree_update.action**: **GIT_TREE_UPDATE_UPSERT** (0) adds or replaces an entry, and **GIT_TREE_UPDATE_REMOVE** (1) removes it. |
| [**git_treewalk_mode**](https://libgit2.org/docs/reference/v1.9.1/tree/git_treewalk_mode.html){: #git_treewalk_mode } | The orders of **git_tree_walk**: **GIT_TREEWALK_PRE** (0) calls the callback for a subtree before its entries, and **GIT_TREEWALK_POST** (1) after them. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
