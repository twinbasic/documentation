---
title: git2_worktree
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_worktree
has_toc: false
---

# git2_worktree module
{: .no_toc }

Linked worktrees: further working folders that share one repository, each with its own HEAD.

The declarations of libgit2's header `git2/worktree.h`. libgit2's reference documents each name in C, under [git2/worktree.h](https://libgit2.org/docs/reference/v1.9.1/worktree/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_worktree_add**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_add.html){: #git_worktree_add } | Adds a worktree named *name* at the path *path*: creates its data in the repository and checks out HEAD there, with the options *opts*. Gives the new **git_worktree** in *out*, freed with **git_worktree_free**. |
| [**git_worktree_add_options_init**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_add_options_init.html){: #git_worktree_add_options_init } | Fills *opts* with the default options; *version* is **GIT_WORKTREE_ADD_OPTIONS_VERSION**. |
| [**git_worktree_free**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_free.html){: #git_worktree_free } | Frees a **git_worktree**; 0 does nothing. |
| [**git_worktree_is_locked**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_is_locked.html){: #git_worktree_is_locked } | Returns a positive value if the worktree is locked, 0 if not, or a negative error code, and gives the reason for the lock in *reason*. The **git_buf** is freed with **git_buf_dispose**. |
| [**git_worktree_is_prunable**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_is_prunable.html){: #git_worktree_is_prunable } | Returns 1 if the worktree can be pruned with the options *opts*, 0 if not, or a negative error code. A valid or locked worktree cannot be, unless the flags of *opts* allow it; **git_error_last** then says why. |
| [**git_worktree_list**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_list.html){: #git_worktree_list } | Gives the names of the repository's linked worktrees in *out*, freed with **git_strarray_dispose**. |
| [**git_worktree_lock**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_lock.html){: #git_worktree_lock } | Locks the worktree, with the reason *reason*, which can be 0. |
| [**git_worktree_lookup**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_lookup.html){: #git_worktree_lookup } | Gives a new **git_worktree** in *out* for the worktree named *name*, freed with **git_worktree_free**. |
| [**git_worktree_name**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_name.html){: #git_worktree_name } | Returns the address of the worktree's name, in UTF-8, which stays valid until the **git_worktree** is freed. |
| [**git_worktree_open_from_repository**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_open_from_repository.html){: #git_worktree_open_from_repository } | Gives a new **git_worktree** in *out* for the repository *repo*, opened in a linked worktree rather than the main working folder, freed with **git_worktree_free**. |
| [**git_worktree_path**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_path.html){: #git_worktree_path } | Returns the address of the worktree's path, in UTF-8, which stays valid until the **git_worktree** is freed. |
| [**git_worktree_prune**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_prune.html){: #git_worktree_prune } | Prunes the worktree, which removes its data from the repository, if **git_worktree_is_prunable** allows it with the options *opts*. |
| [**git_worktree_prune_options_init**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_prune_options_init.html){: #git_worktree_prune_options_init } | Fills *opts* with the default options; *version* is **GIT_WORKTREE_PRUNE_OPTIONS_VERSION**. |
| [**git_worktree_unlock**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_unlock.html){: #git_worktree_unlock } | Unlocks the worktree. Returns 1 if it was not locked. |
| [**git_worktree_validate**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_validate.html){: #git_worktree_validate } | Returns 0 if the worktree is valid, with both its data in the parent repository and its working folder present, or an error code if not. |

## Types

| Name | Description |
|------|-------------|
| [**git_worktree_add_options**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_add_options.html){: #git_worktree_add_options } | The options of **git_worktree_add**: **lock**, not 0 to lock the new worktree, **checkout_existing**, not 0 to allow checking out an existing branch of the worktree's name, **ref**, the reference for its HEAD, and **checkout_options**. Fill it with **git_worktree_add_options_init**. |
| [**git_worktree_prune_options**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_prune_options.html){: #git_worktree_prune_options } | The options of **git_worktree_prune** and **git_worktree_is_prunable**: **flags**, of **git_worktree_prune_t**. Fill it with **git_worktree_prune_options_init**. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_worktree_prune_t**](https://libgit2.org/docs/reference/v1.9.1/worktree/git_worktree_prune_t.html){: #git_worktree_prune_t } | The flags of **git_worktree_prune_options.flags**: **GIT_WORKTREE_PRUNE_VALID** (1) prunes a worktree that is still valid, **GIT_WORKTREE_PRUNE_LOCKED** (2) one that is locked, and **GIT_WORKTREE_PRUNE_WORKING_TREE** (4) also removes its working folder. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_WORKTREE_ADD_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/worktree/GIT_WORKTREE_ADD_OPTIONS_VERSION.html){: #GIT_WORKTREE_ADD_OPTIONS_VERSION } | `1` | The version of **git_worktree_add_options**, to give **git_worktree_add_options_init**. |
| [**GIT_WORKTREE_PRUNE_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/worktree/GIT_WORKTREE_PRUNE_OPTIONS_VERSION.html){: #GIT_WORKTREE_PRUNE_OPTIONS_VERSION } | `1` | The version of **git_worktree_prune_options**, to give **git_worktree_prune_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
