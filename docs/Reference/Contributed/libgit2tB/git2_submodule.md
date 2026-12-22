---
title: git2_submodule
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_submodule
has_toc: false
---

# git2_submodule module
{: .no_toc }

Submodules: looking up, adding, configuring and updating the repositories that a repository includes at given commits.

The declarations of libgit2's header `git2/submodule.h`. libgit2's reference documents each name in C, under [git2/submodule.h](https://libgit2.org/docs/reference/v1.9.1/submodule/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_submodule_add_finalize**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_add_finalize.html){: #git_submodule_add_finalize } | Finishes adding a submodule after **git_submodule_add_setup** and its clone: adds `.gitmodules` and the submodule to the index, ready for a commit. |
| [**git_submodule_add_setup**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_add_setup.html){: #git_submodule_add_setup } | Starts adding a submodule, as `git submodule add` does up to its fetch. It gives a new **git_submodule** in *out*, freed with **git_submodule_free**, for the remote at *url* and the path *path*, adds it to `.gitmodules` and creates an empty repository for it. If *use_gitlink* is not 0, the repository goes into `.git/modules` and the working folder gets a link to it. Returns **GIT_EEXISTS** if the submodule exists already. |
| [**git_submodule_add_to_index**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_add_to_index.html){: #git_submodule_add_to_index } | Adds the submodule's HEAD commit to the index of the parent repository. If *write_index* is not 0, it also writes the index file. |
| [**git_submodule_branch**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_branch.html){: #git_submodule_branch } | Returns the address of the submodule's branch, in UTF-8. |
| [**git_submodule_clone**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_clone.html){: #git_submodule_clone } | Clones the remote of a submodule that **git_submodule_add_setup** set up, with the options *opts*, and gives the new **git_repository** in *out*, freed with **git_repository_free**. |
| [**git_submodule_dup**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_dup.html){: #git_submodule_dup } | Gives a copy of the submodule *source* in *out*, freed with **git_submodule_free**. |
| [**git_submodule_fetch_recurse_submodules**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_fetch_recurse_submodules.html){: #git_submodule_fetch_recurse_submodules } | Returns the submodule's `fetchRecurseSubmodules` setting, a **git_submodule_recurse_t** value. libgit2's own fetch does not follow it. |
| [**git_submodule_foreach**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_foreach.html){: #git_submodule_foreach } | Calls *callback* for each submodule that the repository tracks, and stops when the callback returns a value other than 0, which it then returns. |
| [**git_submodule_free**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_free.html){: #git_submodule_free } | Frees a **git_submodule**. |
| [**git_submodule_head_id**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_head_id.html){: #git_submodule_head_id } | Returns the address of the **git_oid** that the tree of HEAD records for the submodule, or 0 if HEAD has none. |
| [**git_submodule_ignore**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_ignore.html){: #git_submodule_ignore } | Returns the submodule's ignore rule, a **git_submodule_ignore_t** value, which sets how far **git_submodule_status** looks into its working folder. |
| [**git_submodule_index_id**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_index_id.html){: #git_submodule_index_id } | Returns the address of the **git_oid** that the index records for the submodule, or 0 if the index has none. |
| [**git_submodule_init**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_init.html){: #git_submodule_init } | Copies the submodule's information into the parent repository's `.git/config`, as `git submodule init` does. If *overwrite* is not 0, it replaces the entries already there. |
| [**git_submodule_location**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_location.html){: #git_submodule_location } | Gives in *location_status* the four **git_submodule_status_t** flags that say where the submodule is recorded: HEAD, the index, the configuration and the working folder. |
| [**git_submodule_lookup**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_lookup.html){: #git_submodule_lookup } | Gives a new **git_submodule** in *out* for the submodule whose name or path is *name*, freed with **git_submodule_free**. Returns **GIT_ENOTFOUND** if there is none, and **GIT_EEXISTS** if only a repository in the working folder matches. |
| [**git_submodule_name**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_name.html){: #git_submodule_name } | Returns the address of the submodule's name, in UTF-8. |
| [**git_submodule_open**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_open.html){: #git_submodule_open } | Opens the repository of a checked-out submodule and gives a new **git_repository** in *repo*, freed with **git_repository_free**. Each call gives a new handle. |
| [**git_submodule_owner**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_owner.html){: #git_submodule_owner } | Returns the **git_repository** that contains the submodule: the handle it was looked up in, which must stay open. |
| [**git_submodule_path**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_path.html){: #git_submodule_path } | Returns the address of the submodule's path in the working folder, in UTF-8. It is usually the same as the name. |
| [**git_submodule_reload**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_reload.html){: #git_submodule_reload } | Reads the submodule's information again from the configuration, the index and HEAD. If *force* is not 0, it reads it even when it seems current. |
| [**git_submodule_repo_init**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_repo_init.html){: #git_submodule_repo_init } | Creates the repository of the submodule *sm*, ready for a clone, and gives it in *out* as a new **git_repository**, freed with **git_repository_free**. If *use_gitlink* is not 0, the repository goes into `.git/modules`, with a link in the working folder. |
| [**git_submodule_resolve_url**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_resolve_url.html){: #git_submodule_resolve_url } | Gives in *out* the absolute URL that *url* stands for, relative to the repository *repo*. The **git_buf** is freed with **git_buf_dispose**. |
| [**git_submodule_set_branch**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_set_branch.html){: #git_submodule_set_branch } | Sets the branch of the submodule *name* in `.gitmodules` to *branch*. **git_submodule_sync** copies it into the submodule's repository. |
| [**git_submodule_set_fetch_recurse_submodules**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_set_fetch_recurse_submodules.html){: #git_submodule_set_fetch_recurse_submodules } | Sets the `fetchRecurseSubmodules` setting of the submodule *name* in `.gitmodules`. A **git_submodule** already looked up keeps its old value. |
| [**git_submodule_set_ignore**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_set_ignore.html){: #git_submodule_set_ignore } | Sets the ignore rule of the submodule *name* in `.gitmodules` to *ignore*. A **git_submodule** already looked up keeps its old rule. |
| [**git_submodule_set_update**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_set_update.html){: #git_submodule_set_update } | Sets the update rule of the submodule *name* in `.gitmodules` to *update*. A **git_submodule** already looked up keeps its old rule. |
| [**git_submodule_set_url**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_set_url.html){: #git_submodule_set_url } | Sets the URL of the submodule *name* in `.gitmodules` to *url*. **git_submodule_sync** copies it into the submodule's repository. |
| [**git_submodule_status**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_status.html){: #git_submodule_status } | Gives the status of the submodule *name* in *status*, as **git_submodule_status_t** flags, looking as far as the ignore rule *ignore* allows. |
| [**git_submodule_sync**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_sync.html){: #git_submodule_sync } | Copies the submodule's URL into the configuration of its checked-out repository, as `git submodule sync` does. |
| [**git_submodule_update**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_update.html){: #git_submodule_update } | Updates the submodule: clones it if it is missing and checks out the commit that the parent repository's index records, fetching that commit if needed, with the options *options*. If *init* is not 0, it first initializes a submodule not yet initialized; if *init* is 0, such a submodule is an error. |
| [**git_submodule_update_options_init**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_update_options_init.html){: #git_submodule_update_options_init } | Fills *opts* with the default options; *version* is **GIT_SUBMODULE_UPDATE_OPTIONS_VERSION**. |
| [**git_submodule_update_strategy**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_update_strategy.html){: #git_submodule_update_strategy } | Returns the submodule's update rule, a **git_submodule_update_t** value, which says how `git submodule update` updates it. |
| [**git_submodule_url**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_url.html){: #git_submodule_url } | Returns the address of the submodule's URL, in UTF-8. |
| [**git_submodule_wd_id**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_wd_id.html){: #git_submodule_wd_id } | Returns the address of the **git_oid** of HEAD in the submodule's checked-out repository, or 0 if it is not checked out. It does not see changes not yet committed there; **git_submodule_status** does. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_submodule_cb**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_cb.html){: #git_submodule_cb } | The callback that **git_submodule_foreach** calls for each submodule *sm*, with its *name* in UTF-8. A result other than 0 stops it. |

## Types

| Name | Description |
|------|-------------|
| [**git_submodule_update_options**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_update_options.html){: #git_submodule_update_options } | The options of **git_submodule_update** and **git_submodule_clone**: **checkout_opts** for the checkout, **fetch_opts** for the fetch, and **allow_fetch**, not 0 to fetch from the submodule's remote when the commit is missing. **git_submodule_update_options_init** fills it. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_submodule_status_t**](https://libgit2.org/docs/reference/v1.9.1/submodule/git_submodule_status_t.html){: #git_submodule_status_t } | The status of a submodule, as bit flags: where it is recorded, such as **GIT_SUBMODULE_STATUS_IN_HEAD** (1) and **GIT_SUBMODULE_STATUS_IN_WD** (8), how the index differs from HEAD, such as **GIT_SUBMODULE_STATUS_INDEX_MODIFIED** (64), and how the working folder differs, such as **GIT_SUBMODULE_STATUS_WD_MODIFIED** (1024). The submodule's ignore rule decides which of the last two kinds can be set. |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_SUBMODULE_STATUS__IN_FLAGS**](https://libgit2.org/docs/reference/v1.9.1/submodule/GIT_SUBMODULE_STATUS__IN_FLAGS.html){: #GIT_SUBMODULE_STATUS__IN_FLAGS } | `15` | The mask of the four **git_submodule_status_t** flags that say where the submodule is recorded, **GIT_SUBMODULE_STATUS_IN_HEAD** to **GIT_SUBMODULE_STATUS_IN_WD**. |
| [**GIT_SUBMODULE_STATUS__INDEX_FLAGS**](https://libgit2.org/docs/reference/v1.9.1/submodule/GIT_SUBMODULE_STATUS__INDEX_FLAGS.html){: #GIT_SUBMODULE_STATUS__INDEX_FLAGS } | `112` | The mask of the **git_submodule_status_t** flags that compare the index with HEAD, **GIT_SUBMODULE_STATUS_INDEX_ADDED** to **GIT_SUBMODULE_STATUS_INDEX_MODIFIED**. |
| [**GIT_SUBMODULE_STATUS__WD_FLAGS**](https://libgit2.org/docs/reference/v1.9.1/submodule/GIT_SUBMODULE_STATUS__WD_FLAGS.html){: #GIT_SUBMODULE_STATUS__WD_FLAGS } | `16256` | The mask of the **git_submodule_status_t** flags about the working folder, **GIT_SUBMODULE_STATUS_WD_UNINITIALIZED** to **GIT_SUBMODULE_STATUS_WD_UNTRACKED**. |
| [**GIT_SUBMODULE_UPDATE_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/submodule/GIT_SUBMODULE_UPDATE_OPTIONS_VERSION.html){: #GIT_SUBMODULE_UPDATE_OPTIONS_VERSION } | `1` | The version of **git_submodule_update_options**, to give **git_submodule_update_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
