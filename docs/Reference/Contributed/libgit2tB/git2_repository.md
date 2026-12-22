---
title: git2_repository
parent: libgit2tB Package
permalink: /tB/Packages/Contributed/libgit2tB/git2_repository
has_toc: false
---

# git2_repository module
{: .no_toc }

Opening, creating and inspecting a repository, and changing what its HEAD points at.

The declarations of libgit2's header `git2/repository.h`. libgit2's reference documents each name in C, under [git2/repository.h](https://libgit2.org/docs/reference/v1.9.1/repository/index.html), and a name below links to its page there.

* TOC
{:toc}

## Functions

| Name | Description |
|------|-------------|
| [**git_repository_commit_parents**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_commit_parents.html){: #git_repository_commit_parents } | Fills *commits* with the parents that the next commit will have: the HEAD commit, or the commits being merged during a merge. Free it with **git_commitarray_dispose**. |
| [**git_repository_commondir**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_commondir.html){: #git_repository_commondir } | Returns the address of the path of the repository's common folder in UTF-8, the folder that the repository shares with its worktrees. |
| [**git_repository_config**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_config.html){: #git_repository_config } | Gives in *out* the repository's configuration, the global and system configurations included: a new **git_config**, freed with **git_config_free**. |
| [**git_repository_config_snapshot**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_config_snapshot.html){: #git_repository_config_snapshot } | Gives in *out* a snapshot of the repository's configuration, which does not change when its files do: a new **git_config**, freed with **git_config_free**. |
| [**git_repository_detach_head**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_detach_head.html){: #git_repository_detach_head } | Detaches HEAD at the commit it leads to. Returns **GIT_EUNBORNBRANCH** when HEAD names a branch that has no commit yet. |
| [**git_repository_discover**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_discover.html){: #git_repository_discover } | Looks for a repository at *start_path* and then in its parent folders, and fills *out* with the repository's path, to be freed with **git_buf_dispose**. The search stops at a folder of *ceiling_dirs*, a list of paths separated by `;`, and at a change of file system unless *across_fs* is not 0. |
| [**git_repository_fetchhead_foreach**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_fetchhead_foreach.html){: #git_repository_fetchhead_foreach } | Calls *callback* for each entry of the repository's `FETCH_HEAD` file, with *payload*. Returns the callback's result when it is not 0, which stops the iteration, and **GIT_ENOTFOUND** when there is no such file. |
| [**git_repository_free**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_free.html){: #git_repository_free } | Frees a **git_repository**. Does nothing when *repo* is 0. The objects taken from the repository still have to be freed, but reading them once it is freed gives undefined results. |
| [**git_repository_get_namespace**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_get_namespace.html){: #git_repository_get_namespace } | Returns the address of the repository's namespace in UTF-8, or 0 when it has none. |
| [**git_repository_hashfile**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_hashfile.html){: #git_repository_hashfile } | Gives in *out* the id that the file at *path* would have as an object of type *type*, after the filters that the repository applies to the path *as_path*. An empty *as_path* applies no filter, and 0 uses *path*. |
| [**git_repository_head**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_head.html){: #git_repository_head } | Gives in *out* the reference that HEAD points at, resolved: a new **git_reference**, freed with **git_reference_free**. Returns **GIT_EUNBORNBRANCH** when HEAD names a branch that has no commit yet, **GIT_ENOTFOUND** when there is no HEAD. |
| [**git_repository_head_detached**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_head_detached.html){: #git_repository_head_detached } | Returns 1 when HEAD points at a commit rather than at a branch, 0 when it does not. |
| [**git_repository_head_detached_for_worktree**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_head_detached_for_worktree.html){: #git_repository_head_detached_for_worktree } | Returns 1 when the HEAD of the worktree *name* points at a commit rather than at a branch, 0 when it does not. |
| [**git_repository_head_for_worktree**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_head_for_worktree.html){: #git_repository_head_for_worktree } | Gives in *out* the reference that the HEAD of the worktree *name* points at: a new **git_reference**, freed with **git_reference_free**. |
| [**git_repository_head_unborn**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_head_unborn.html){: #git_repository_head_unborn } | Returns 1 when HEAD names a branch that has no commit yet, 0 when it does not. |
| [**git_repository_ident**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_ident.html){: #git_repository_ident } | Gives in *name* and *email* the addresses of the name and email in UTF-8 that the repository writes in reflogs. The text belongs to the repository. |
| [**git_repository_index**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_index.html){: #git_repository_index } | Gives in *out* the repository's index: a **git_index**, freed with **git_index_free**. |
| [**git_repository_init**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_init.html){: #git_repository_init } | Creates a repository at *path*: a bare repository when *is_bare* is not 0, otherwise a `.git` folder in the working folder *path*. Gives a new **git_repository** in *out*, freed with **git_repository_free**. |
| [**git_repository_init_ext**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_init_ext.html){: #git_repository_init_ext } | Creates a repository at *repo_path* with the options of *opts*: gives a new **git_repository** in *out*, freed with **git_repository_free**. |
| [**git_repository_init_options_init**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_init_options_init.html){: #git_repository_init_options_init } | Fills a **git_repository_init_options** with its default values; *version* is **GIT_REPOSITORY_INIT_OPTIONS_VERSION**. |
| [**git_repository_is_bare**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_is_bare.html){: #git_repository_is_bare } | Returns 1 when the repository is bare, 0 when it is not. |
| [**git_repository_is_empty**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_is_empty.html){: #git_repository_is_empty } | Returns 1 when the repository is new: HEAD names the default branch, which has no commit yet, and there is no other reference. Returns 0 when it is not. |
| [**git_repository_is_shallow**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_is_shallow.html){: #git_repository_is_shallow } | Returns 1 when the repository is a shallow clone, 0 when it is not. |
| [**git_repository_is_worktree**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_is_worktree.html){: #git_repository_is_worktree } | Returns 1 when the repository is a linked worktree, 0 when it is not. |
| [**git_repository_item_path**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_item_path.html){: #git_repository_item_path } | Fills *out* with the path of one item of the repository's layout, a **git_repository_item_t** value, to be freed with **git_buf_dispose**. Returns **GIT_ENOTFOUND** when the item cannot have a path, such as the working folder of a bare repository. |
| [**git_repository_mergehead_foreach**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_mergehead_foreach.html){: #git_repository_mergehead_foreach } | Calls *callback* for each commit id of the repository's `MERGE_HEAD` file, with *payload*. Returns the callback's result when it is not 0, which stops the iteration, and **GIT_ENOTFOUND** when there is no such file. |
| [**git_repository_message**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_message.html){: #git_repository_message } | Fills *out* with the prepared commit message that a merge, revert or cherry-pick left in `.git/MERGE_MSG`, to be freed with **git_buf_dispose**. Returns **GIT_ENOTFOUND** when there is none. |
| [**git_repository_message_remove**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_message_remove.html){: #git_repository_message_remove } | Removes the prepared commit message that **git_repository_message** reads. |
| [**git_repository_odb**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_odb.html){: #git_repository_odb } | Gives in *out* the repository's object database: a **git_odb**, freed with **git_odb_free**. |
| [**git_repository_oid_type**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_oid_type.html){: #git_repository_oid_type } | Returns the kind of object id that the repository uses, a **git_oid_t** value. |
| [**git_repository_open**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_open.html){: #git_repository_open } | Opens the repository at *path*, the repository's folder or its working folder: gives a new **git_repository** in *out*, freed with **git_repository_free**. |
| [**git_repository_open_bare**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_open_bare.html){: #git_repository_open_bare } | Opens the bare repository at *bare_path*, faster than **git_repository_open**: gives a new **git_repository** in *out*, freed with **git_repository_free**. |
| [**git_repository_open_ext**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_open_ext.html){: #git_repository_open_ext } | Opens a repository with the options of *flags*, a combination of **git_repository_open_flag_t** values: gives a new **git_repository** in *out*, freed with **git_repository_free**. A search for the repository stops at a folder of *ceiling_dirs*, a list of paths separated by `;`. Returns **GIT_ENOTFOUND** when there is no repository. |
| [**git_repository_open_from_worktree**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_open_from_worktree.html){: #git_repository_open_from_worktree } | Opens the working folder of a **git_worktree** as a repository: gives a new **git_repository** in *out*, freed with **git_repository_free**. |
| [**git_repository_path**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_path.html){: #git_repository_path } | Returns the address of the repository's path in UTF-8: its `.git` folder, or the repository itself when it is bare. |
| [**git_repository_refdb**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_refdb.html){: #git_repository_refdb } | Gives in *out* the repository's reference database: a **git_refdb**, freed with **git_refdb_free**. |
| [**git_repository_set_head**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_set_head.html){: #git_repository_set_head } | Makes HEAD point at the reference *refname*. HEAD stays attached to a branch, even one that has no commit yet, and is detached at the commit of any other reference. |
| [**git_repository_set_head_detached**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_set_head_detached.html){: #git_repository_set_head_detached } | Detaches HEAD at the commit that the object *committish* leads to. Returns **GIT_ENOTFOUND** when there is no such object. |
| [**git_repository_set_head_detached_from_annotated**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_set_head_detached_from_annotated.html){: #git_repository_set_head_detached_from_annotated } | Detaches HEAD as **git_repository_set_head_detached** does, at a **git_annotated_commit**, which gives the reflog a more exact message. |
| [**git_repository_set_ident**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_set_ident.html){: #git_repository_set_ident } | Sets the name and email that the repository writes in reflogs. With 0, the repository's configuration gives them. |
| [**git_repository_set_namespace**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_set_namespace.html){: #git_repository_set_namespace } | Sets the namespace of every reference operation on the repository: *nmspace* is `foo` for the references under `refs/namespaces/foo/`. |
| [**git_repository_set_workdir**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_set_workdir.html){: #git_repository_set_workdir } | Sets the repository's working folder, which gives a bare repository one. An *update_gitlink* other than 0 also writes a `.git` file in the folder and the `core.worktree` setting. |
| [**git_repository_state**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_state.html){: #git_repository_state } | Returns the operation in progress in the repository, a **git_repository_state_t** value. |
| [**git_repository_state_cleanup**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_state_cleanup.html){: #git_repository_state_cleanup } | Removes the files that an operation in progress, such as a merge, revert or cherry-pick, keeps in the repository, such as `MERGE_HEAD` and `MERGE_MSG`. |
| [**git_repository_workdir**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_workdir.html){: #git_repository_workdir } | Returns the address of the working folder's path in UTF-8, or 0 when the repository is bare. |
| [**git_repository_wrap_odb**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_wrap_odb.html){: #git_repository_wrap_odb } | Gives in *out* a new **git_repository** that has only the object database *odb* and no path, freed with **git_repository_free**. |

## Callbacks

| Name | Description |
|------|-------------|
| [**git_repository_fetchhead_foreach_cb**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_fetchhead_foreach_cb.html){: #git_repository_fetchhead_foreach_cb } | The callback that **git_repository_fetchhead_foreach** calls for each entry of `FETCH_HEAD`, with the entry's reference name, remote URL, id and *is_merge*, and the payload; a result other than 0 stops it. The name and the URL are addresses of text in UTF-8, and *is_merge* is not 0 for an entry to merge. |
| [**git_repository_mergehead_foreach_cb**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_mergehead_foreach_cb.html){: #git_repository_mergehead_foreach_cb } | The callback that **git_repository_mergehead_foreach** calls for each commit id of `MERGE_HEAD`, with the payload; a result other than 0 stops it. |

## Types

| Name | Description |
|------|-------------|
| [**git_repository_init_options**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_init_options.html){: #git_repository_init_options } | The options of **git_repository_init_ext**, filled by **git_repository_init_options_init**. **flags** is a combination of **git_repository_init_flag_t** values, and **mode** a **git_repository_init_mode_t** value. Its other fields are addresses of text in UTF-8: among them, **workdir_path** is the working folder, **initial_head** names the first branch, and **origin_url** is the URL of an `origin` remote to add. |

## Enumerations

| Name | Description |
|------|-------------|
| [**git_repository_init_flag_t**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_init_flag_t.html){: #git_repository_init_flag_t } | The flags of **git_repository_init_options.flags**, such as **GIT_REPOSITORY_INIT_BARE** (1), **GIT_REPOSITORY_INIT_NO_REINIT** (2), which returns **GIT_EEXISTS** when a repository is already there, and **GIT_REPOSITORY_INIT_MKPATH** (16), which creates every missing folder of the paths. |
| [**git_repository_init_mode_t**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_init_mode_t.html){: #git_repository_init_mode_t } | The permissions of a new repository, in **git_repository_init_options.mode**: **GIT_REPOSITORY_INIT_SHARED_UMASK** (0), the default, **GIT_REPOSITORY_INIT_SHARED_GROUP** (1533, octal 2775) or **GIT_REPOSITORY_INIT_SHARED_ALL** (1535, octal 2777), as `git init --shared` sets them. Any other value is used as the mode itself. |
| [**git_repository_item_t**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_item_t.html){: #git_repository_item_t } | The files and folders of a repository's layout whose path **git_repository_item_path** gives, such as **GIT_REPOSITORY_ITEM_GITDIR** (0), **GIT_REPOSITORY_ITEM_WORKDIR** (1) and **GIT_REPOSITORY_ITEM_CONFIG** (8). **GIT_REPOSITORY_ITEM__LAST** (15) is their count. |
| [**git_repository_open_flag_t**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_open_flag_t.html){: #git_repository_open_flag_t } | The flags of **git_repository_open_ext**, such as **GIT_REPOSITORY_OPEN_NO_SEARCH** (1), which does not look in parent folders, and **GIT_REPOSITORY_OPEN_FROM_ENV** (16), which follows Git's environment variables. C's **GIT_REPOSITORY_OPEN_BARE** (4), which opens the repository as a bare one, is **GIT_REPOSITORY_OPEN_BARE_** in the package: twinBASIC's names are not case-sensitive, and C's name differs only in case from **git_repository_open_bare**. |
| [**git_repository_state_t**](https://libgit2.org/docs/reference/v1.9.1/repository/git_repository_state_t.html){: #git_repository_state_t } | The operation in progress in a repository, as **git_repository_state** returns it: **GIT_REPOSITORY_STATE_NONE** (0) for none, or one such as **GIT_REPOSITORY_STATE_MERGE** (1), **GIT_REPOSITORY_STATE_BISECT** (6) or **GIT_REPOSITORY_STATE_REBASE** (7). |

## Constants

| Name | Value | Description |
|------|-------|-------------|
| [**GIT_REPOSITORY_INIT_OPTIONS_VERSION**](https://libgit2.org/docs/reference/v1.9.1/repository/GIT_REPOSITORY_INIT_OPTIONS_VERSION.html){: #GIT_REPOSITORY_INIT_OPTIONS_VERSION } | `1` | The version of **git_repository_init_options**, to give **git_repository_init_options_init**. |

## See Also

- [Calling libgit2](Calling) -- how the declarations take strings, handles, structures and callbacks, and report errors
- [libgit2tB Package](.) -- the other modules
